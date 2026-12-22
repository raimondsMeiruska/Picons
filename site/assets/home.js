// Landing page: fills the preview panel with real icons from the library,
// so it never goes out of date. Each icon opens the catalogue searched for it.
const list = document.getElementById("preview");
const meta = document.getElementById("preview-count");
const SHOW = 24;

try {
  const res = await fetch("icons.json", { cache: "no-cache" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const { icons } = await res.json();
  if (!icons.length) {
    meta.textContent = "First icons coming soon";
    list.classList.add("is-empty");
  } else {
    showIcons(icons);
  }
} catch {
  list.closest(".preview").hidden = true;
}

function showIcons(icons) {
  const categories = new Set(icons.map((i) => i.category)).size;
  meta.textContent = `${icons.length} icons · ${categories} ${categories === 1 ? "pack" : "packs"}`;

  // Spread the picks across the whole set rather than taking the first category only.
  const step = Math.max(1, icons.length / SHOW);
  const picks = Array.from({ length: Math.min(SHOW, icons.length) }, (_, n) => icons[Math.floor(n * step)]);

  list.replaceChildren(
    ...picks.map((icon) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = `icons/?q=${encodeURIComponent(icon.name)}`;
      a.title = icon.name;
      a.setAttribute("aria-label", `${icon.name} — open in the catalogue`);
      const ico = document.createElement("span");
      ico.className = "ico";
      // Full address: a relative url() inside a CSS variable would resolve against site.css.
      ico.style.setProperty("--src", `url("${new URL(icon.path, location.href)}")`);
      a.append(ico);
      li.append(a);
      return li;
    })
  );
}
