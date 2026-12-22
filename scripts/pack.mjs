// Creates a new icon pack, or brings an existing pack's folders in line with its pack.json.
//
//   New pack:        node scripts/pack.mjs lighting "Lighting"
//   With options:    node scripts/pack.mjs lighting "Lighting" --styles regular,filled --sizes 20,24,28,32
//   After editing a pack.json (e.g. you added a style or a size):
//                    node scripts/pack.mjs lighting
//
// Folders are created empty (with a .gitkeep so git keeps them). Nothing is ever deleted.
import { mkdir, readFile, writeFile, stat, readdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const GENERATED = ["react", "rust", "c"];
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const exists = (p) => stat(p).then(() => true, () => false);

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

const args = process.argv.slice(2);
const opt = (flag) => {
  const i = args.indexOf(flag);
  if (i === -1) return null;
  const value = args[i + 1];
  args.splice(i, 2);
  return value;
};
const stylesArg = opt("--styles");
const sizesArg = opt("--sizes");
const [id, name] = args;

if (!id) fail('Usage: node scripts/pack.mjs <pack-id> ["Pack name"] [--styles regular,filled] [--sizes 20,24,28,32]');
if (!KEBAB.test(id)) fail(`"${id}" — use a lowercase kebab-case pack id, e.g. "air-quality".`);

const packDir = join(root, "packs", id);
const packFile = join(packDir, "pack.json");
let pack;
let created = false;

if (await exists(packFile)) {
  pack = JSON.parse(await readFile(packFile, "utf8"));
  if (name || stylesArg || sizesArg) fail(`packs/${id} already exists. Edit packs/${id}/pack.json instead, then run: node scripts/pack.mjs ${id}`);
} else {
  if (!name) fail(`packs/${id} does not exist yet. Give it a display name: node scripts/pack.mjs ${id} "My pack"`);
  const styles = (stylesArg ?? "regular").split(",").map((s) => s.trim()).filter(Boolean);
  const sizes = (sizesArg ?? "24").split(",").map((s) => Number(s.trim())).filter(Boolean);
  pack = {
    name,
    description: "",
    status: "planned",
    styles,
    sizes,
    defaultStyle: styles[0],
    defaultSize: sizes.includes(24) ? 24 : sizes[0],
  };
  created = true;
}

for (const s of pack.styles) if (!KEBAB.test(s)) fail(`Style "${s}" — use lowercase kebab-case, e.g. "regular", "filled", "duotone".`);
for (const n of pack.sizes) if (!Number.isInteger(n) || n <= 0) fail(`Size "${n}" — sizes are whole pixel numbers, e.g. 24.`);

const made = [];
async function keep(dir) {
  await mkdir(dir, { recursive: true });
  const entries = await readdir(dir);
  if (!entries.length) {
    await writeFile(join(dir, ".gitkeep"), "");
    made.push(dir.slice(root.length + 1));
  }
}

for (const style of pack.styles) for (const size of pack.sizes) await keep(join(packDir, "svg", style, String(size)));
for (const target of GENERATED) await keep(join(packDir, "generated", target));

if (created) {
  await writeFile(packFile, JSON.stringify(pack, null, 2) + "\n");
  await writeFile(
    join(packDir, "README.md"),
    `# ${name} pack

<!-- One or two sentences on what this pack covers. -->

Settings (name, description, status, styles, sizes, defaults) live in [\`pack.json\`](pack.json).
Folder rules are the same for every pack — see [Packs in the main README](../../README.md#packs).
`
  );
  console.log(`Created packs/${id}: ${pack.styles.length} style(s) × ${pack.sizes.length} size(s).`);
  console.log(`Next: fill in "description" in packs/${id}/pack.json and the first line of its README.md.`);
} else {
  console.log(made.length ? `Added ${made.length} folder(s):\n- ${made.join("\n- ")}` : `packs/${id} already has every folder its pack.json lists.`);
}
