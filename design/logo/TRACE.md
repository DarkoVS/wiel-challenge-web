# Local raw vector trace - LOGO-02

The tracing pipeline uses the audited Fudo logo as a provisional local source.
It generates a monochrome SVG made of paths, not an embedded bitmap. All prepared
images, SVG artwork, and detailed manifests stay in Git-ignored `design/logo/traced/`.
No logo artwork is included in this task's commit or approved for publication.

## Run

From the repository root with Node.js 24 and scraping dependencies installed:

```powershell
npm.cmd --prefix scraping run trace:logo
npm.cmd --prefix scraping run test:logo
npm.cmd --prefix scraping run check:logo
```

Use `npm` instead of `npm.cmd` on other platforms. For a clean dependency install,
`npm.cmd --prefix scraping ci --ignore-scripts --no-fund` replaces only the local
scraping dependency directory according to its lockfile; it does not touch images.
The tracing command reads local files without network requests and writes only
the ignored trace directory. Matching existing artwork is retained; a differing
existing file stops the run rather than being overwritten. Its generated manifest
is refreshed after success. No source images or trial files are deleted.

## Method

1. Verify `source/manifest.json` selects `source/fudo-logo-original` and its bytes
   match the audited fingerprint. The original remains WebP, 450 x 441.
2. Apply source orientation and convert to sRGB RGBA. Select the green mark with
   alpha >=128, green >=60, and green exceeding red and blue by more than 12.
   This source-specific segmentation removes the dark background/noise; it is not
   a generic cleanup method for any future logo. Reject missing/excessive foreground.
3. Upscale the binary working mask by two, capped at 2048px, using Lanczos3 and
   threshold 128. Here the prepared mask is 900 x 882. This assists tracing; it
   does not recover source detail or establish a higher-resolution original.
4. Trace locally using [@neplex/vectorizer](https://github.com/neplextech/vectorizer),
   a VTracer wrapper pinned to 0.1.0. Use binary mode with **no contour
   simplification** and speckle filter 2. The full native configuration is saved
   in the local manifest. The package's optional SVG optimizer is not called;
   manual polish and the required SVGO step belong to LOGO-03/04.
5. Check generated output contains SVG paths and no embedded raster, scripts,
   event handlers, or resource references. Rasterize it locally and compare ink
   occupancy to the prepared mask. Require intersection/union >=0.95. This is
   a numeric geometry check, not a screenshot test or brand-quality approval.

The generated-SVG check is deliberately limited to this tool's output. It is not
a general sanitizer for future untrusted admin uploads.

## Local result - 2026-11-30

| Output | Result |
|---|---|
| `traced/fudo-prepared.png` | Binary working mask, 900 x 882 |
| `traced/fudo-traced-raw.svg` | Four paths, 29,032 bytes, transparent background |
| `traced/manifest.json` | Source/preparation/trace hashes, settings, dimensions, and pending approval flags |
| Numeric silhouette overlap | 1.0 against the prepared mask |

An initial spline trial changed a small synthetic ring too much (overlap below
0.95). Unsimplified contours fixed that test while preserving the hole/exterior.
The first real-logo spline trial and its manifest backup remain local as
`fudo-traced.svg` and `spline-trial-manifest.json`; they are not the selected result.

Five short functional tests passed: binary preparation/source preservation,
actual tracing with a hole and transparent exterior, numeric overlap, unsuitable
input rejection, and generated-SVG resource checks. Syntax checks passed. The
dependency audit reported no known vulnerabilities at installation; this is not
a guarantee of future safety. No application code or deployment is included.

## Remaining limits

Matching the prepared mask does not prove that foreground segmentation retained
every subtle feature of the source. Manual visual/design review is still needed.
The raw trace is black, retains unsimplified contours, and is not final artwork.
No recoloring, manual path polish, SVGO, logo variants, or public directory copy
was performed. The source's maximum available resolution and publication/adaptation
permissions remain unconfirmed. Owner-provided source material may require a new
reviewed trace. Keep both the source and all derived artwork local until rights
and design approvals are documented.
