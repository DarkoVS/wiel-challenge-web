# LOGO-03/04: provisional local cleanup and SVG optimization

This work is an intermediate research artifact. The source logo, trace, and all
derived artwork remain local and ignored by Git until resolution, design, and
usage-rights questions are settled.

## What the tool does

The private Node tools pin SVGO 4.1.0 and optimize the audited LOGO-02 raw trace
with SVGO's default preset. The pipeline checks the audited source and trace
fingerprints, keeps the existing `viewBox`, and writes only
`design/logo/final/fudo-provisional.svg` plus a local manifest. It will preserve
an identical existing result and stop if a different result already exists.
The manifest sets `publicationAllowed` and `finalLogoApproved` to `false`.

It also rasterizes the raw and optimized SVGs at 16px and 512px and requires at
least 0.98 silhouette intersection-over-union at each size. These numeric checks
show the optimizer preserved the trace; they do not test design quality.

## Current local result

- SVGO reduced the file from 29,032 to 8,662 bytes and combined four paths into
  two.
- Raster silhouette overlap is 1.0 at both 16px and 512px.
- Manual inspection showed the monogram remains recognizable, while small trace
  artifacts on the outer flourish are still visible at 512px. Fine details are
  tiny at 16px. This is not final visual acceptance.
- No palette color, new lettering, or hand-drawn geometry was applied. The
  sampled palette is still a proposal, and the source is only 450x441.

## Remaining LOGO-03/04 work

Manual curve/noise cleanup, approved palette selection, a final viewBox, and any
decision about lettering need design review. The maximum available source size
and publication/adaptation rights also remain unconfirmed. Do not copy this
candidate to `frontend/public/brand/`, upload it, or treat it as an approved logo.

## Reproduce

From the repository root, with the private scraping dependencies installed:

```powershell
npm.cmd --prefix scraping run polish:logo
npm.cmd --prefix scraping run test:logo-polish
npm.cmd --prefix scraping run check:logo-polish
```

The test uses numeric SVG/raster fixtures only; no screenshot or snapshot tests
are used. Previews are generated locally for review and are ignored by Git.
