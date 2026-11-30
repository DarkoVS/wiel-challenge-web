
# Instagram Asset Collection — DAT-02

## Source

- Profile: https://www.instagram.com/holandeserrantebar/
- Collection date: 2026-11-30
- Collection method: manual download using browser developer tools.

## Collected images

| File | Description |
|---|---|
| `dj.jpg` | DJ and live music atmosphere |
| `draft-beer.jpg` | Draft beer being served |
| `outside-group.jpg` | Outdoor seating and customers |
| `terrace-2.jpg` | Outdoor terrace and social atmosphere |

## Brand logo

- Path: `design/logo/source/instagram-logo-150x150.jpg`
- Resolution: 150 x 150 pixels.
- Source: Instagram profile picture.

## Intended use

- Homepage and promotional sections.
- Brand identity and visual references.
- Restaurant atmosphere and customer experience.

## Limitations

- Individual Instagram post URLs have not been recorded.
- Higher-resolution logo sources remain to be collected.
- Image optimization is pending DAT-05.
- Logo vectorization is pending the LOGO tasks.
- Permission to redistribute the images in a public repository
  has not been confirmed.

All collected assets are intended solely for the Wiel Studio
challenge. Publication requires confirmation of usage rights.

## Local verification — 2026-11-30

All four photos and the profile logo decoded locally using Windows System.Drawing.
Photo dimensions
are 1440 x 1919, except `draft-beer.jpg` (1440 x 1920). The logo is 150 x 150.
`manifest.json` records sizes, SHA-256 fingerprints, source limitations, and
unconfirmed publication/adaptation rights. No post URLs or permissions were invented.

From the repository root, `node scraping/audit-instagram.mjs` regenerates this
metadata from the five local originals; `node --test scraping/audit-instagram.test.mjs`
runs the offline parser and provenance checks. The script checks JPEG headers and
file fingerprints, not pixel decoding or usage rights. Regeneration conservatively
records permissions as unconfirmed; it is not a permissions-management tool.
It does not upload files. The local original images
are ignored by Git; only provenance metadata and tooling are eligible for the task
commit. Git ignoring an asset does not grant a license or remove previously tracked
images from repository history.

DAT-02 collection and local verification are complete for these five files.
Full task completion remains blocked by the four missing post URLs and permission
to redistribute/adapt the assets. A metadata-only PR can be reviewed separately;
it must not be described as approval to use the images. The user approves PR
creation and merges manually on GitHub.
