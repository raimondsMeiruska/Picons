// Builds the website into _site/ from the icon packs:
//   /                            landing page   (site/index.html)
//   /icons/                      catalogue      (site/icons/index.html)
//   /icons/<pack>/<name>.svg     icon files, taken from packs/<pack>/svg/24/ (the default size)
//   /icons.json                  the list both pages read
// Each pack is one category on the site. Optional search words per pack:
//   packs/<pack>/tags.json  →  { "co2": ["carbon dioxide", "air quality"] }
// Run: node scripts/build.mjs
import { readdir, readFile, writeFile, mkdir, cp, rm, stat } from "node:fs/promises";
import { join, basename, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const SIZE = "24"; // the size the site shows and downloads
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const packsDir = join(root, "packs");
const siteDir = join(root, "site");
const outDir = join(root, "_site");

const exists = (p) => stat(p).then(() => true, () => false);
const problems = [];
const seen = new Map();
const icons = [];
const copies = [];

const packs = (await readdir(packsDir, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);

for (const pack of packs) {
  if (!KEBAB.test(pack)) problems.push(`packs/${pack}: use a lowercase kebab-case pack folder name`);

  let tags = {};
  const tagsFile = join(packsDir, pack, "tags.json");
  if (await exists(tagsFile)) {
    try {
      tags = JSON.parse(await readFile(tagsFile, "utf8"));
    } catch (err) {
      problems.push(`packs/${pack}/tags.json is not valid JSON: ${err.message}`);
    }
  }

  const sizeDir = join(packsDir, pack, "svg", SIZE);
  const files = (await exists(sizeDir))
    ? (await readdir(sizeDir, { withFileTypes: true })).filter((f) => f.isFile() && extname(f.name).toLowerCase() === ".svg")
    : [];

  for (const f of files) {
    const rel = `packs/${pack}/svg/${SIZE}/${f.name}`;
    const name = basename(f.name, extname(f.name));
    const file = join(sizeDir, f.name);

    if (!KEBAB.test(name) || extname(f.name) !== ".svg") problems.push(`${rel}: use lowercase kebab-case names ending in .svg (e.g. pm2-5.svg)`);
    if (seen.has(name)) problems.push(`${rel}: same name as ${seen.get(name)} — downloads would clash`);
    seen.set(name, rel);

    const svg = await readFile(file, "utf8");
    if (!/<svg[\s>]/i.test(svg)) problems.push(`${rel}: does not look like an SVG file`);
    if ((await stat(file)).size > 100_000) problems.push(`${rel}: larger than 100 KB`);

    icons.push({ name, category: pack, tags: tags[name] ?? [], path: `icons/${pack}/${name}.svg` });
    copies.push([file, join(outDir, "icons", pack, `${name}.svg`)]);
  }

  for (const key of Object.keys(tags)) {
    if (!files.some((f) => basename(f.name, extname(f.name)) === key)) problems.push(`packs/${pack}/tags.json: "${key}" has no matching icon in svg/${SIZE}/`);
  }
}

if (problems.length) {
  console.error("Problems found:\n- " + problems.join("\n- "));
  process.exit(1);
}

icons.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });
await cp(siteDir, outDir, { recursive: true, filter: (src) => basename(src) !== "README.md" });
for (const [from, to] of copies) {
  await mkdir(dirname(to), { recursive: true });
  await cp(from, to);
}
await writeFile(
  join(outDir, "icons.json"),
  JSON.stringify({ count: icons.length, size: Number(SIZE), builtAt: new Date().toISOString(), icons }, null, 0)
);

const cats = [...new Set(icons.map((i) => i.category))];
console.log(`Built _site/ with ${icons.length} icons (${SIZE}px) from ${packs.length} pack(s)${cats.length ? ": " + cats.join(", ") : ""}`);
