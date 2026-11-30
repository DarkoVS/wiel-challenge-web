# Logo source audit - LOGO-01

The two original raster logos remain local and ignored by Git. This directory's
tracked files are only this README and `manifest.json`; no image bytes are included.
Publication/adaptation permission is unconfirmed for both assets.

## Verified local sources - 2026-11-30

| File | Actual format | Dimensions | Bytes | Provenance check |
|---|---|---|---|---|
| `fudo-logo-original` | WebP | 450 x 441 | 4,702 | Current public Fudo logo URL returned HTTP 200; downloaded response bytes exactly match the existing local original |
| `instagram-logo-150x150.jpg` | JPEG | 150 x 150 | 3,198 | Previously collected manually; fingerprint matches the DAT-02 manifest |

Both files were fully decoded using the existing pinned sharp dependency. Exact
SHA-256 fingerprints and dimensions are recorded in `manifest.json`. The Fudo
filename has no extension, but the decoder confirms WebP content. It has not been
renamed or re-encoded, so existing palette provenance and local references remain
valid. The Instagram logo has not been enlarged or presented as a higher-resolution
original.

The Fudo URL is taken directly from `account.settings.logo.url` in the bar's
[public menu account data](https://integrations.fu.do/fudo/account/?a=holandeserrante).
The URL and request result are saved in the manifest. Only selected public
provenance metadata is persisted; no complete account response, credentials,
EXIF/IPTC metadata, or image bytes are copied into tracked files. The existing
local Fudo original was retained instead of creating a duplicate download.

## Resolution and access limitations

The 450 x 441 Fudo logo is the largest verified **among these two local sources**.
It is the currently advertised Fudo menu logo; this does not establish a global
maximum or rule out an owner-held larger raster/vector original. Both manifest
entries therefore keep `maximumAvailableResolutionConfirmed: false`.

A plain, unauthenticated HTTPS request to the documented Instagram profile
returned HTTP 302 to `/unsupportedbrowser`. It did not expose a larger logo or
an exact image URL to this client. No private endpoint, login workaround, CDN URL
guessing, or resolution-query manipulation was used. This records the observed
client response, not a claim that the profile cannot be opened manually in a
normal browser.

The existing Instagram profile URL is known; its exact original image URL and
relevant logo-post URLs remain missing. A higher-resolution/owner-provided source
or accessible source evidence is needed before claiming the maximum-resolution
part of LOGO-01 is complete. Upscaling would add pixels, not prove a higher-quality
original, so no upscaling was performed.

## Selected local working source and next steps

`fudo-logo-original` is the provisional working source because it is larger than
the Instagram file and its advertised-source byte equality is verified. This is
not a final-design approval, usage-rights grant, or completed vector logo.

Remaining inputs:

- An owner-provided original/vector or higher-resolution official URL, or evidence
  establishing which publicly available sizes are authoritative.
- Exact Instagram logo image/post URLs where available.
- Evidence of permission to publish and adapt the photo/logo assets.

LOGO-01 remains partially complete. The local originals and all earlier research
assets/backups are preserved. Raster-to-vector tracing (LOGO-02), cleanup/SVGO
(LOGO-03/04), and variants/public-copy work (LOGO-05/06/07) are separate tasks and
were not performed here. Unapproved originals and any later derivatives must
stay local; do not copy them into `frontend/public/brand/` or upload them.

## Checks performed

- Parsed both files with the existing sharp decoder and verified full pixel decoding.
- Matched Fudo's advertised HTTPS response to the original bytes and the Instagram
  logo to its previously recorded DAT-02 fingerprint.
- Recorded format, dimensions, size, source precision, resolution uncertainty,
  observed access limitation, and unconfirmed rights without inventing data.
- Checked original/optimized-asset and backup fingerprints, Git exclusions, and
  the metadata-only commit scope. No application/tool logic changed, so no new
  unit-test script or unrelated suite was introduced for this data/documentation task.

Review the manifest alongside the local images. This metadata report is not a
standalone download tool and does not automatically grant permission to use a logo.

LOGO-02 now provides a provisional local trace from this audited working source;
see [TRACE.md](../TRACE.md). This does not resolve maximum-resolution or usage-rights
uncertainty and does not change this source-audit evidence.
