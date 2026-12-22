# Picons website

The website is built from this repository and published on GitHub Pages by
`.github/workflows/pages.yml` on every push to `main`:

- `/` — landing page (`site/index.html`); its preview panel shows real icons, and a Packs section
  lists every pack with its status, styles and sizes (from each `pack.json`)
- `/icons/` — catalogue (`site/icons/index.html`): search, filter by pack, pick a style and a size,
  click an icon to download its SVG. The choices stay in the address (`?pack=…&style=…&size=…`).
- `/icons/<pack>/<style>/<size>/<name>.svg` — every icon file, copied from `packs/<pack>/svg/<style>/<size>/`

Both pages share a light/dark theme: it follows the visitor's device setting until they press the
switch, then remembers their choice.

## Getting an icon onto the site

1. Drop the SVG into `packs/<pack>/svg/<style>/<size>/` (pack structure: see the main README).
2. Optional search words: `packs/<pack>/tags.json`, e.g. `{ "co2": ["carbon dioxide", "air quality"] }`.
3. Push to `main`. The site updates in a minute or two.

The catalogue shows an icon at the chosen size (drawn at 2×, a whole-number scale so pixel-aligned
paths stay crisp) in the chosen style — "Default" means each pack's own `defaultStyle`. Downloads
are named `<name>-<size>.svg`, or `<name>-<style>-<size>.svg` when the pack has several styles.

The build stops with a list of problems if a pack has no valid `pack.json`, a style or size folder
isn't listed in it, a name isn't lowercase kebab-case, a file isn't an SVG or is over 100 KB, or
`tags.json` names an icon that doesn't exist. Icons missing from some style/size are only listed.

Icons are shown with a CSS mask in the current text colour, so they switch with the theme. That
suits single-colour icons; multi-colour artwork would show as one colour in the catalogue (the
downloaded file is unchanged).

## One-time GitHub setup

Settings → Pages → Build and deployment → Source: **GitHub Actions**.

## Run it locally

```bash
node scripts/build.mjs
python3 -m http.server 8775 --directory _site
```

Then open http://localhost:8775. (`_site/` is generated and not committed.)

## Files

- `site/index.html`, `site/icons/index.html` — the two pages (text, links)
- `site/assets/` — `site.css` (all styles, both themes), `theme.js` (light/dark switch),
  `home.js` (landing preview), `catalogue.js` (search, filter, download), `favicon.svg`
- `scripts/build.mjs` — checks the packs and builds `_site/` with `icons.json`
- `scripts/pack.mjs` — creates a pack, or adds the folders for new styles/sizes in its `pack.json`
