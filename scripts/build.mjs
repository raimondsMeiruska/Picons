// Builds the website into _site/ from the icon packs:
//   /                                          landing page   (site/index.html)
//   /icons/                                    catalogue      (site/icons/index.html)
//   /icons/<pack>/<style>/<size>/<name>.svg    every icon file, copied from packs/<pack>/svg/<style>/<size>/
//   /icons.json                                the list both pages read
//
// Each pack is a folder in packs/ with a pack.json (name, description, status, styles, sizes,
// defaultStyle, defaultSize). Optional search words: packs/<pack>/tags.json → { "co2": ["carbon dioxide"] }.
// Folders whose name starts with "_" or "." are ignored.
// Run: node scripts/build.mjs
import { readdir, readFile, writeFile, mkdir, cp, rm, stat } from "node:fs/promises";
import { join, basename, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const STATUSES = ["planned", "in-progress", "stable"];

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const packsDir = join(root, "packs");
const siteDir = join(root, "site");
const outDir = join(root, "_site");

const exists = (p) => stat(p).then(() => true, () => false);
const dirs = async (p) =>
  (await exists(p)) ? (await readdir(p, { withFileTypes: true })).filter((d) => d.isDirectory() && !/^[._]/.test(d.name)).map((d) => d.name) : [];

const problems = [];
const warnings = [];
const packs = [];
const icons = [];
const copies = [];

for (const id of (await dirs(packsDir)).sort()) {
  const where = `packs/${id}`;
  if (!KEBAB.test(id)) problems.push(`${where}: use a lowercase kebab-case pack folder name`);

  // --- pack.json ---
  let meta;
  try {
    meta = JSON.parse(await readFile(join(packsDir, id, "pack.json"), "utf8"));
  } catch (err) {
    problems.push(err.code === "ENOENT" ? `${where}: missing pack.json (create packs with: node scripts/pack.mjs ${id} "Name")` : `${where}/pack.json is not valid JSON: ${err.message}`);
    continue;
  }
  const styles = Array.isArray(meta.styles) ? meta.styles.map(String) : [];
  const sizes = Array.isArray(meta.sizes) ? meta.sizes.map(Number) : [];
  if (!meta.name) problems.push(`${where}/pack.json: "name" is missing`);
  if (!styles.length) problems.push(`${where}/pack.json: "styles" needs at least one style, e.g. ["regular"]`);
  if (!sizes.length || sizes.some((n) => !Number.isInteger(n) || n <= 0)) problems.push(`${where}/pack.json: "sizes" must be whole pixel numbers, e.g. [24]`);
  for (const s of styles) if (!KEBAB.test(s)) problems.push(`${where}/pack.json: style "${s}" must be lowercase kebab-case`);
  if (meta.status && !STATUSES.includes(meta.status)) problems.push(`${where}/pack.json: "status" must be one of ${STATUSES.join(", ")}`);
  const defaultStyle = meta.defaultStyle ?? styles[0];
  const defaultSize = Number(meta.defaultSize ?? (sizes.includes(24) ? 24 : sizes[0]));
  if (!styles.includes(defaultStyle)) problems.push(`${where}/pack.json: "defaultStyle" "${defaultStyle}" is not in "styles"`);
  if (!sizes.includes(defaultSize)) problems.push(`${where}/pack.json: "defaultSize" ${defaultSize} is not in "sizes"`);

  // --- tags.json (optional) ---
  let tags = {};
  const tagsFile = join(packsDir, id, "tags.json");
  if (await exists(tagsFile)) {
    try {
      tags = JSON.parse(await readFile(tagsFile, "utf8"));
    } catch (err) {
      problems.push(`${where}/tags.json is not valid JSON: ${err.message}`);
    }
  }

  // --- svg/<style>/<size>/<name>.svg ---
  for (const s of await dirs(join(packsDir, id, "svg"))) {
    if (!styles.includes(s)) problems.push(`${where}/svg/${s}/: style "${s}" is not listed in pack.json "styles"`);
  }
  const byName = new Map();
  for (const style of styles) {
    for (const folder of await dirs(join(packsDir, id, "svg", style))) {
      if (!sizes.includes(Number(folder))) problems.push(`${where}/svg/${style}/${folder}/: size ${folder} is not listed in pack.json "sizes"`);
    }
    for (const size of sizes) {
      const sizeDir = join(packsDir, id, "svg", style, String(size));
      if (!(await exists(sizeDir))) continue;
      for (const f of await readdir(sizeDir, { withFileTypes: true })) {
        if (!f.isFile() || f.name.startsWith(".")) continue;
        const rel = `${where}/svg/${style}/${size}/${f.name}`;
        if (extname(f.name) !== ".svg") {
          problems.push(`${rel}: only .svg files belong here`);
          continue;
        }
        const name = basename(f.name, ".svg");
        if (!KEBAB.test(name)) problems.push(`${rel}: use lowercase kebab-case names (e.g. pm2-5.svg)`);
        const file = join(sizeDir, f.name);
        if (!/<svg[\s>]/i.test(await readFile(file, "utf8"))) problems.push(`${rel}: does not look like an SVG file`);
        if ((await stat(file)).size > 100_000) problems.push(`${rel}: larger than 100 KB`);

        const path = `icons/${id}/${style}/${size}/${name}.svg`;
        if (!byName.has(name)) byName.set(name, {});
        (byName.get(name)[style] ??= {})[size] = path;
        copies.push([file, join(outDir, path)]);
      }
    }
  }

  // Same name in every style and size the pack lists (warn only, so work in progress can publish).
  for (const [name, variants] of byName) {
    const missing = styles.flatMap((st) => sizes.filter((sz) => !variants[st]?.[sz]).map((sz) => `${st}/${sz}`));
    if (missing.length) warnings.push(`${where}: "${name}" is not drawn yet in ${missing.join(", ")}`);
  }
  for (const key of Object.keys(tags)) {
    if (!byName.has(key)) problems.push(`${where}/tags.json: "${key}" has no matching icon`);
  }

  for (const [name, variants] of byName) icons.push({ name, pack: id, tags: tags[name] ?? [], variants });
  packs.push({
    id,
    name: meta.name ?? id,
    description: meta.description ?? "",
    status: meta.status ?? "planned",
    styles,
    sizes,
    defaultStyle,
    defaultSize,
    count: byName.size,
  });
}

if (problems.length) {
  console.error("Problems found:\n- " + problems.join("\n- "));
  process.exit(1);
}
if (warnings.length) console.warn("Not finished yet (the site still builds):\n- " + warnings.join("\n- "));

icons.sort((a, b) => a.pack.localeCompare(b.pack) || a.name.localeCompare(b.name));

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });
await cp(siteDir, outDir, { recursive: true, filter: (src) => basename(src) !== "README.md" });
for (const [from, to] of copies) {
  await mkdir(dirname(to), { recursive: true });
  await cp(from, to);
}
await writeFile(join(outDir, "icons.json"), JSON.stringify({ builtAt: new Date().toISOString(), packs, icons }));

console.log(`Built _site/: ${packs.length} pack(s), ${icons.length} icon(s), ${copies.length} file(s)`);
for (const p of packs) console.log(`- ${p.id}: ${p.count} icon(s), styles ${p.styles.join("/")}, sizes ${p.sizes.join("/")}`);
