# Environment measurement pack

SVG sources for environment / IoT measurement icons (CO₂, TVOC/FAVOC, VWC, humidity, PM1, PM2.5, PM10, air, water, and related).

## Layout

```
environment/
  pack.json     # name, description, status, styles, sizes, defaults
  svg/          # source of truth — hand-authored SVGs
    regular/    # style
      20/
      24/       # default optical size
      28/
      32/
  generated/    # codegen output (do not hand-edit)
    react/
    rust/
    c/
```

To add a style (e.g. `filled`) or a size, add it to `pack.json` and run
`node scripts/pack.mjs environment` from the repository root — it creates the missing folders.

## Sizes

| Size | Folder            | Notes                          |
|------|-------------------|--------------------------------|
| 20   | `svg/<style>/20/` | Compact UI                     |
| 24   | `svg/<style>/24/` | **Default** viewBox / optical  |
| 28   | `svg/<style>/28/` | Mid                            |
| 32   | `svg/<style>/32/` | Larger / display               |

Smaller sizes may be added later. Design for sharp, pixel-aligned paths (`1` screen px ≈ `1` design point).

## Naming

- One file per icon, **kebab-case**, matching the measurement or concept.
- Same basename across every style and size folder (e.g. `co2.svg` in `regular/20/`, `regular/24/`, `regular/28/`, and `regular/32/`).
- Prefer ASCII identifiers: `co2`, `tvoc`, `vwc`, `humidity`, `pm1`, `pm2-5`, `pm10`, `air`, `water`.
- No size, style or pack prefix in the filename — style and size are folders; pack is the path.

## Where to put SVGs

Drop finished artwork into the matching `svg/<style>/<size>/` folder. Leave `generated/` empty until a codegen step writes React, Rust, or C artefacts there.
