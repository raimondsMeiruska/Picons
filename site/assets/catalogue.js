const grid = document.getElementById("grid");
const empty = document.getElementById("empty");
const count = document.getElementById("count");
const input = document.getElementById("q");
const cats = document.getElementById("cats");

const DL_ICON =
  '<svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>';

// This page lives at /icons/; icon paths in icons.json are relative to the site root.
const ROOT = "../";

const params = new URLSearchParams(location.search);
let query = params.get("q") ?? "";
let category = params.get("category") ?? "all";
let icons = [];

const label = (cat) => cat.charAt(0).toUpperCase() + cat.slice(1).replace(/-/g, " ");

function tile(icon) {
  const li = document.createElement("li");
  const a = document.createElement("a");
  a.className = "tile";
  a.href = ROOT + icon.path;
  a.setAttribute("download", `${icon.name}.svg`);
  a.setAttribute("aria-label", `Download ${icon.name}.svg`);
  a.title = `Download ${icon.name}.svg`;

  // Drawn as a mask so the icon follows the text colour in light and dark themes.
  const img = document.createElement("span");
  img.className = "ico";
  // Full address: a relative url() inside a CSS variable would resolve against site.css.
  img.style.setProperty("--src", `url("${new URL(ROOT + icon.path, location.href)}")`);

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
  const hay = [icon.name, icon.category, ...icon.tags].join(" ").toLowerCase();
  return words.every((w) => hay.includes(w));
}

function syncUrl() {
  const p = new URLSearchParams();
  if (query) p.set("q", query);
  if (category !== "all") p.set("category", category);
  const qs = p.toString();
  history.replaceState(null, "", qs ? `?${qs}` : location.pathname);
}

function render() {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = icons.filter((i) => (category === "all" || i.category === category) && matches(i, words));

  grid.replaceChildren(...shown.map(tile));
  empty.hidden = shown.length > 0;
  if (!shown.length) empty.textContent = !icons.length ? "No icons published yet — the first pack is on its way." : query ? `No icons match “${query}”.` : "No icons in this category.";

  count.textContent =
    shown.length === icons.length ? `${icons.length} icons` : `${shown.length} of ${icons.length} icons`;

  for (const btn of cats.querySelectorAll(".cat")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.cat === category));
  }
  syncUrl();
}

function buildCats() {
  const counts = new Map();
  for (const i of icons) counts.set(i.category, (counts.get(i.category) ?? 0) + 1);
  const entries = [["all", icons.length], ...[...counts].sort((a, b) => a[0].localeCompare(b[0]))];

  cats.replaceChildren(
    ...entries.map(([cat, n]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cat";
      b.dataset.cat = cat;
      b.textContent = cat === "all" ? "All" : label(cat);
      const s = document.createElement("span");
      s.textContent = n;
      b.append(s);
      b.addEventListener("click", () => {
        category = cat;
        render();
      });
      return b;
    })
  );
  if (!counts.has(category)) category = "all";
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
  icons = (await res.json()).icons;
  input.value = query;
  buildCats();
  render();
} catch (err) {
  count.textContent = "Could not load the icon list.";
  empty.hidden = false;
  empty.textContent = `The icon list (icons.json) did not load: ${err.message}. Reload the page to try again.`;
}
