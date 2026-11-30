# Evidence-based palette proposal - DES-01

`palette.json` contains representative colors and proposed roles for Phase 2
design review. It is not an approved brand standard or production token export.
No source photos, logos, sampled raster copies, CSS, or frontend assets are added
by this task. All existing image permissions and source-link blockers still apply.

## Sources and method

- The local Fudo logo (450 x 441) and Instagram profile logo (150 x 150) are both
  sampled. The higher-resolution Fudo version provides the proposed primary green
  and near-black background; this does not claim it is the maximum available logo.
- All four local Instagram atmosphere photos are sampled. The warm decorative
  accent comes specifically from `draft-beer.jpg`. Exact photo post URLs and image
  publication/adaptation rights remain unconfirmed; metadata retains that limit.
- `fudo-style-evidence.json` records the public account's configured `grey` theme
  and the matching selector in its public stylesheet, observed 2026-11-30. Only
  selected appearance/color metadata is saved, not the complete account response.
  This supports the neutral colors; the root template's default orange is not
  treated as this account's configured brand color. These CSS values are evidence
  of the configured theme, not a claim about every rendered component.
- Each local source is converted to oriented sRGB RGBA samples no larger than
  128 x 128, using nearest-neighbor sampling. Pixels with alpha below 128 are
  excluded. RGB channels are grouped into 16-level buckets, represented by their
  mean values and pixel fractions. These are reproducible representative estimates,
  not exact official color specifications. No sampled image is saved.
- Source-file hashes, dimensions, sample sizes, the twelve most frequent buckets,
  and each chosen role's source/bucket or CSS variable are recorded. No private
  image EXIF/IPTC metadata is copied into the result.

## Proposed roles

| Role | Color | Evidence / intended use |
|---|---|---|
| `brand` | `#83c555` | Fudo-logo green; proposed brand emphasis |
| `onBrand` | `#0c090c` | Logo near-black; dark text over brand green |
| `background` | `#0c090c` | Logo near-black; proposed dark background |
| `surface` | `#2f2e2c` | Configured Fudo primary; proposed charcoal surface |
| `onSurface` | `#ffffff` | Configured Fudo contrast color |
| `text` | `#f4f7f5` | Fudo pale neutral, repurposed for dark-background text |
| `lightBackground` | `#f4f7f5` | Configured Fudo background |
| `onLight` | `#474747` | Configured Fudo text color |
| `atmosphereAccent` | `#aa7349` | Beer-photo warm bucket; decoration only |

Role assignments are design proposals. In particular, the dark-background use of
the pale neutral is a new semantic assignment, not a claim that Fudo uses that
exact layout. The photo accent has no text-contrast approval. Do not apply this
palette to traced/polished logos or frontend components without design review.

## Contrast checks

The four tested normal-text pairs pass an unrounded 4.5:1 threshold:

| Foreground / background | Calculated ratio (display rounded) |
|---|---|
| `onBrand` / `brand` | 9.51:1 |
| `text` / `background` | 18.37:1 |
| `onSurface` / `surface` | 13.57:1 |
| `onLight` / `lightBackground` | 8.61:1 |

The numeric check follows the [WCAG contrast minimum guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
It does not establish overall application accessibility: final typography,
controls, focus states, transparency, and actual use must be reviewed later.

## Reproduce locally

Use the existing private scraping-tools package (Node.js 24, pinned sharp
dependency). From the repository root:

```powershell
npm.cmd --prefix scraping run extract:palette
npm.cmd --prefix scraping run test:palette
npm.cmd --prefix scraping run check:palette
```

On non-Windows systems use `npm` instead of `npm.cmd`. If dependencies are not
installed, follow `scraping/IMAGE-OPTIMIZATION.md`. No new dependency is introduced
for this task. Tests use synthetic numeric pixel fixtures, not private images or
screenshots. Extraction requires the six local originals; if required source
evidence is missing, it fails for manual review instead of inventing a color.

Extraction reads the saved website evidence and local originals without network
requests, then replaces only `design/brand/palette.json`. Originals and optimized
image copies are unchanged. The saved website evidence is a dated snapshot, not
automatically refreshed by the extractor. No files are uploaded or deleted.

Phase 2 still needs design approval, Figma layouts, and production token export.
LOGO-01 and the vector-logo tasks are separate. DES-01 extraction can be reviewed
without publishing image assets or declaring any outstanding requirement complete.
