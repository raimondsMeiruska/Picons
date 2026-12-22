// Landing page: fills the preview panel with real icons and lists every pack,
// all from icons.json, so the page never goes out of date.
const list = document.getElementById("preview");
const meta = document.getElementById("preview-count");
const sizesLabel = document.getElementById("preview-sizes");
const packList = document.getElementById("pack-list");
const SHOW = 24;

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const STATUS = { planned: "Planned", "in-progress": "In progress", stable: "Ready" };

try {
  const res = await fetch("icons.json", { cache: "no-cache" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const { packs, icons } = await res.json();

  const sizes = [...new Set(packs.flatMap((p) => p.sizes))].sort((a, b) => a - b);
  if (sizes.length) sizesLabel.textContent = `${sizes.join(" · ")} px`;

  if (!icons.length) {
    meta.textContent = "First icons coming soon";
    list.classList.add("is-empty");
  } else {
    meta.textContent = `${plural(icons.length, "icon")} · ${plural(packs.length, "pack")}`;
    showIcons(icons, packs);
  }
  showPacks(packs);
} catch {
  list.closest(".preview").hidden = true;
  packList.closest("section").hidden = true;
}

// The icon's file in its pack's default style and size (or the first one it has).
function defaultFile(icon, pack) {
  const v = icon.variants;
  const style = v[pack.defaultStyle] ? pack.defaultStyle : Object.keys(v)[0];
  return v[style][pack.defaultSize] ?? Object.values(v[style])[0];
}

function showIcons(icons, packs) {
  const byId = new Map(packs.map((p) => [p.id, p]));
  // Spread the picks across the whole set rather than taking the first pack only.
  const step = Math.max(1, icons.length / SHOW);
  const picks = Array.from({ length: Math.min(SHOW, icons.length) }, (_, n) => icons[Math.floor(n * step)]);

  list.replaceChildren(
    ...picks.map((icon) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = `icons/?pack=${icon.pack}&q=${encodeURIComponent(icon.name)}`;
      a.title = icon.name;
      a.setAttribute("aria-label", `${icon.name} — open in the catalogue`);
      const ico = document.createElement("span");
      ico.className = "ico";
      // Full address: a relative url() inside a CSS variable would resolve against site.css.
      ico.style.setProperty("--src", `url("${new URL(defaultFile(icon, byId.get(icon.pack)), location.href)}")`);
      a.append(ico);
      li.append(a);
      return li;
    })
  );
}

function showPacks(packs) {
  packList.replaceChildren(
    ...packs.map((p) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.className = "pack";
      a.href = `icons/?pack=${p.id}`;

      const head = document.createElement("div");
      head.className = "pack-head";
      const h3 = document.createElement("h3");
      h3.textContent = p.name;
      const badge = document.createElement("span");
      badge.className = `badge badge-${p.status}`;
      badge.textContent = STATUS[p.status] ?? p.status;
      head.append(h3, badge);

      const desc = document.createElement("p");
      desc.textContent = p.description;

      const facts = document.createElement("p");
      facts.className = "pack-facts";
      facts.textContent = [
        p.count ? plural(p.count, "icon") : "No icons yet",
        plural(p.styles.length, "style"),
        `${p.sizes.join(" · ")} px`,
      ].join("  ·  ");

      a.append(head);
      if (p.description) a.append(desc);
      a.append(facts);
      li.append(a);
      return li;
    })
  );
}
