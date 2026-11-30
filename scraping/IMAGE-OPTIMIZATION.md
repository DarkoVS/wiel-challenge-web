# Local image optimization - DAT-05

The optimizer creates WebP and AVIF research copies without changing source
images or activating them in the application. All derivatives and their detailed
manifest stay in the Git-ignored `scraping/output/optimized/` directory. This task
does not grant source/derivative publication rights or publish images.

## Commands

Run from the repository root with Node.js 24. On Windows use `npm.cmd`; on other
platforms use `npm` with the same arguments:

```powershell
npm.cmd --prefix scraping ci --ignore-scripts --no-fund
npm.cmd --prefix scraping run test:images
npm.cmd --prefix scraping run check:images
npm.cmd --prefix scraping run optimize:images
```

`ci` installs the pinned tooling dependencies from the lockfile and replaces an
existing `scraping/node_modules/` directory; it does not change source images.
Install scripts are disabled; the official npm packages supply the native image
codecs. `test:images` uses in-memory generated fixtures, so no private originals
are required. `check:images` performs JavaScript syntax checks. The optimizer
reads local originals and writes only local derivatives and its manifest; no
network requests, public asset copies, or database updates are performed.

The tooling dependency is `sharp` 0.35.6 in a private scraping-only package. The
lockfile pins dependencies and integrity checks. It adds no dependency to the
future Next.js application or Python backend. The dependency audit reported no
known vulnerabilities at this installation; this is not a guarantee of future
dependency safety. Official API references: [installation](https://sharp.pixelplumbing.com/install/),
[resizing](https://sharp.pixelplumbing.com/api-resize/), and
[output formats](https://sharp.pixelplumbing.com/api-output/).

## Behavior and safeguards

- Inputs are the 30 already collected Fudo photo files and the four audited
  Instagram photos when present locally. Missing local Instagram originals are
  reported as skipped; they are never downloaded automatically. Unexpected source
  paths, duplicates, or photo hashes differing from the DAT-02 audit stop the run.
- Logos are excluded: logo sourcing/vectorization belong to the LOGO tasks.
- Requested widths are 320, 640, and 1280 pixels. Widths are capped at the original
  oriented width and duplicates removed. A 500-pixel original therefore produces
  widths 320 and 500, not enlarged 640/1280 images. Aspect ratio is preserved.
- EXIF orientation is applied before resizing; EXIF/GPS, ICC, and other source
  metadata are not retained. Inputs are limited to 40 million pixels and a single
  frame. WebP uses quality 80/effort 4; AVIF uses quality 50/effort 2. These quality
  scales differ and are starting settings, not a visual quality guarantee.
- Output names include source identity, actual width, and format. Existing outputs
  are retained if their hashes match. A differing existing output stops processing
  rather than being replaced; preserve/review that run before changing settings.
  The generated manifest is refreshed after a successful run. No files are deleted.
- The manifest records source/variant fingerprints, sizes, dimensions, formats,
  skipped inputs, and `publicationAllowed: false`. `smallerThanSource` marks whether
  each candidate is actually smaller; a future image-selection step must not assume
  every converted file is a byte saving.
- Usage rights remain unconfirmed. Do not move these files into `frontend/public/`
  or upload/commit them before permission is documented. Existing seed image paths
  remain null. Git exclusions do not grant licenses or remove previously tracked
  Fudo originals from repository history.

## Local result - 2026-11-30

- 34 source photos produced 144 variants: 30 menu photos at two widths in both
  formats, and four Instagram photos at three widths in both formats.
- All 144 files were decoded and checked against recorded hashes, dimensions,
  aspect ratios, formats, and absent EXIF/orientation metadata.
- All 36 originals (including two unprocessed logos) retained their recorded
  fingerprints. No source file was modified, deleted, or re-downloaded.
- The sources total 2,572,074 bytes. Selecting the 320-pixel candidate for each
  source totals 539,040 bytes in WebP or 311,152 bytes in AVIF. These compare a
  smaller delivery size to original resolution, not equal-resolution quality.
- Eleven candidates are at least as large as their sources and are explicitly
  flagged. No blanket compression saving is claimed.
- Four short functional tests, JavaScript syntax checks, dependency audit, and
  real-output decoding/integrity/Git-exclusion checks passed. No screenshot or
  snapshot tests were added. Visual acceptance and site delivery integration have
  not been performed; publication remains gated by source permissions.

The exact local per-file report is `scraping/output/optimized/manifest.json`.
Only tooling, lockfile, and documentation belong in this task's commit/PR.
