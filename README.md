# Picons

Custom icons for IoT devices, true to the pixel.

SVG is the source of truth. Icons are sharp and pixel-aligned (`1` screen px ≈ `1` design point), then codegen’d into React, Rust, C, and similar for embedded graphics. Browse and pick icons later at [picons.dev](https://picons.dev).

## Packs

| Pack | Path | Styles | Sizes | Status |
|------|------|--------|-------|--------|
| Environment measurement | [`packs/environment`](packs/environment) | regular | 20, 24, 28, 32 | In progress — SVG sources pending |

### Structure

Every pack has the same layout. Styles and sizes are listed in the pack's `pack.json`; the folders
follow from it.

```
packs/
  <pack>/                       e.g. environment, lighting, connectivity
    pack.json                   name, description, status, styles, sizes, defaults
    README.md                   what the pack covers
    tags.json                   optional search words: { "co2": ["carbon dioxide"] }
    svg/                        source of truth — hand-authored SVGs
      <style>/                  e.g. regular, filled, duotone
        <size>/                 20, 24 (default), 28, 32 …
          <name>.svg
    generated/                  codegen output (do not hand-edit)
      react/  rust/  c/
```

`pack.json`:

```json
{
  "name": "Environment measurement",
  "description": "CO₂, TVOC, VWC, humidity, particulate matter, air, water and related measurements.",
  "status": "in-progress",
  "styles": ["regular"],
  "sizes": [20, 24, 28, 32],
  "defaultStyle": "regular",
  "defaultSize": 24
}
```

`status` is `planned`, `in-progress` or `stable`; the website shows it on each pack.

### Rules

- One file per icon, **kebab-case**, named after the measurement or concept (`co2`, `pm2-5`, `humidity`).
- The same name in every style and size folder of the pack (`co2.svg` in `regular/20/`, `regular/24/` …).
  Missing ones are listed when the site builds, but don't stop it, so a pack can go live while it grows.
- No size, style or pack in the file name — the folders say that.
- Draw each size separately on its own pixel grid (`1` screen px = `1` design point); don't scale.

### Adding a pack, style or size

```bash
node scripts/pack.mjs lighting "Lighting" --styles regular,filled --sizes 20,24,28,32
```

creates `packs/lighting/` with `pack.json`, a README and every empty folder. To add a style or size
to an existing pack, add it to that pack's `pack.json` and run `node scripts/pack.mjs <pack>` — it
creates the missing folders. Then fill in the table above.

## Website

Every push to `main` rebuilds and publishes [raimondsmeiruska.github.io/Picons](https://raimondsmeiruska.github.io/Picons/):
a landing page listing the packs, and a catalogue to filter by pack, style and size and download
single SVGs. See [`site/README.md`](site/README.md).
