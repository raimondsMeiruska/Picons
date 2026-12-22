# Picons website

The website is built from this repository and published on GitHub Pages by
`.github/workflows/pages.yml` on every push to `main`:

- `/` — landing page (`site/index.html`); its preview panel shows real icons from the packs
- `/icons/` — catalogue (`site/icons/index.html`): search, filter by pack, click an icon to download its SVG
- `/icons/<pack>/<name>.svg` — the icon files, taken from `packs/<pack>/svg/24/` (the default size)

Both pages share a light/dark theme: it follows the visitor's device setting until they press the
switch, then remembers their choice.

## Getting an icon onto the site

1. Drop the SVG into `packs/<pack>/svg/24/` (and the same name into `20/`, `28/`, `32/` — see the pack README).
2. Optional search words: `packs/<pack>/tags.json`, e.g. `{ "co2": ["carbon dioxide", "air quality"] }`.
3. Push to `main`. The site updates in a minute or two.

Each pack is one filter on the catalogue. The build stops with a list of problems if a pack or file
name is not lowercase kebab-case, two icons share a name (across packs), a file is not an SVG or is
over 100 KB, or `tags.json` names an icon that is not in `svg/24/`.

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
- `scripts/build.mjs` — checks the icons and builds `_site/` with `icons.json`
