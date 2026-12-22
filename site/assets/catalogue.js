// Catalogue (/icons/): filter by pack, pick a style and a size, search, click to download.
// Choices are kept in the address (?pack=…&style=…&size=…&q=…) so a view can be shared.
const grid = document.getElementById("grid");
const empty = document.getElementById("empty");
const count = document.getElementById("count");
const input = document.getElementById("q");
const packChips = document.getElementById("packs");
const styleRow = document.getElementById("style-row");
const styleChips = document.getElementById("styles");
const sizeChips = document.getElementById("sizes");

// This page lives at /icons/; file paths in icons.json are relative to the site root.
const ROOT = "../";
const DEFAULT = "default"; // style choice meaning "each pack's own default style"

const DL_ICON =
  '<svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>';

const params = new URLSearchParams(location.search);
let query = params.get("q") ?? "";
let pack = params.get("pack") ?? "all";
let style = params.get("style") ?? DEFAULT;
let size = Number(params.get("size")) || 24;
let packs = [];
let icons = [];
let byId = new Map();

const label = (s) => s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, " ");

// The file to show for an icon under the current style + size choice, or null if not drawn yet.
function fileFor(icon) {
  const p = byId.get(icon.pack);
  const st = style === DEFAULT ? p.defaultStyle : style;
  return icon.variants[st]?.[size] ? { path: icon.variants[st][size], style: st } : null;
}

function tile(icon, file) {
  const p = byId.get(icon.pack);
  // Style goes in the file name only when the pack has more than one.
  const fileName = `${icon.name}${p.styles.length > 1 ? `-${file.style}` : ""}-${size}.svg`;

  const li = document.createElement("li");
  const a = document.createElement("a");
  a.className = "tile";
  a.href = ROOT + file.path;
  a.setAttribute("download", fileName);
  a.setAttribute("aria-label", `Download ${fileName}`);
  a.title = `Download ${fileName}`;

  // Drawn as a mask so the icon follows the text colour in light and dark themes,
  // at twice its pixel size (a whole-number scale keeps pixel-aligned paths crisp).
  const img = document.createElement("span");
  img.className = "ico";
  img.style.setProperty("--src", `url("${new URL(ROOT + file.path, location.href)}")`);
  img.style.width = img.style.height = `${size * 2}px`;

  const name = document.createElement("span");
  name.className = "name";
  name.textContent = icon.name;

  const dl = document.createElement("span");
  dl.className = "dl";
  dl.innerHTML = DL_ICON;

  a.append(img, name, dl);
  li.append(a);
  return li;
}

function matches(icon, words) {
  const hay = [icon.name, icon.pack, byId.get(icon.pack).name, ...icon.tags].join(" ").toLowerCase();
  return words.every((w) => hay.includes(w));
}

function syncUrl() {
  const p = new URLSearchParams();
  if (pack !== "all") p.set("pack", pack);
  if (style !== DEFAULT) p.set("style", style);
  if (size !== 24) p.set("size", size);
  if (query) p.set("q", query);
  const qs = p.toString();
  history.replaceState(null, "", qs ? `?${qs}` : location.pathname);
}

function chip(text, n, pressed, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "cat";
  b.textContent = text;
  if (n !== null) {
    const s = document.createElement("span");
    s.textContent = n;
    b.append(s);
  }
  b.setAttribute("aria-pressed", String(pressed));
  b.addEventListener("click", onClick);
  return b;
}

function render() {
  const inPacks = pack === "all" ? packs : packs.filter((p) => p.id === pack);

  // Styles and sizes on offer come from the packs in view.
  const styles = [...new Set(inPacks.flatMap((p) => p.styles))];
  const sizes = [...new Set(inPacks.flatMap((p) => p.sizes))].sort((a, b) => a - b);
  if (style !== DEFAULT && !styles.includes(style)) style = DEFAULT;
  if (sizes.length && !sizes.includes(size)) size = sizes.includes(24) ? 24 : sizes[0];

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const inView = icons.filter((i) => (pack === "all" || i.pack === pack) && matches(i, words));
  const shown = inView.map((i) => [i, fileFor(i)]).filter(([, f]) => f);
  const total = pack === "all" ? icons.length : icons.filter((i) => i.pack === pack).length;

  packChips.replaceChildren(
    chip("All", icons.length, pack === "all", () => { pack = "all"; render(); }),
    ...packs.map((p) => chip(p.name, p.count, pack === p.id, () => { pack = p.id; render(); }))
  );
  styleRow.hidden = styles.length < 2;
  styleChips.replaceChildren(
    chip("Default", null, style === DEFAULT, () => { style = DEFAULT; render(); }),
    ...styles.map((s) => chip(label(s), null, style === s, () => { style = s; render(); }))
  );
  sizeChips.replaceChildren(...sizes.map((n) => chip(`${n} px`, null, size === n, () => { size = n; render(); })));

  grid.replaceChildren(...shown.map(([i, f]) => tile(i, f)));
  empty.hidden = shown.length > 0;
  if (!shown.length) {
    empty.textContent = !total
      ? "No icons in this pack yet — they're on their way."
      : inView.length
        ? `None of these icons is drawn at ${size} px${style === DEFAULT ? "" : ` in ${label(style)}`} yet.`
        : `No icons match “${query}”.`;
  }
  count.textContent = shown.length === total ? `${total} icons` : `${shown.length} of ${total} icons`;
  syncUrl();
}

let timer;
input.addEventListener("input", () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    query = input.value.trim();
    render();
  }, 80);
});

try {
  const res = await fetch(ROOT + "icons.json", { cache: "no-cache" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  ({ packs, icons } = await res.json());
  byId = new Map(packs.map((p) => [p.id, p]));
  if (pack !== "all" && !byId.has(pack)) pack = "all";
  input.value = query;
  render();
} catch (err) {
  count.textContent = "Could not load the icon list.";
  empty.hidden = false;
  empty.textContent = `The icon list (icons.json) did not load: ${err.message}. Reload the page to try again.`;
}
