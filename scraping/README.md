# Fudo menu collection — DAT-01

Run from the repository root with Node.js 24 (no additional packages):

```powershell
node scraping/fudo-menu.mjs
node --test scraping/fudo-menu.test.mjs
```

The first command downloads public menu data and original product images into
`scraping/output/`. It replaces the JSON and current image files on another run;
older image files are not deleted. The second command runs short offline tests
on price conversion, category/option links, source restrictions, and saved images.
Use `node --check scraping/fudo-menu.mjs` for a syntax check.

The documented page returns a JavaScript application shell. Its public client
loads `account/`, `product-categories/`, and `products/` from
`https://integrations.fu.do/fudo/`, using `a=holandeserrante`, the `fudo-app:
online-menu` header, and a base64 encoding of the public restaurant slug as
`fudo-account-id`. This identifier is not an authentication credential. No login,
private API, order submission, cookies, or access-control bypass is used.

The collector checks the menu's robots.txt and stops if restrictions appear.
Requests are sequential, time limited, and size limited. HTTP failures (including
access restrictions and rate limits) stop collection without retries or redirects.
TLS certificate verification stays enabled. Images retain their original bytes;
file signatures must match the image type. Fudo also serves images as generic
`application/octet-stream`; those require a recognized JPEG, PNG, or WebP signature.

`output/fudo-menu.json` records the source URL, endpoints, capture time, category
records, and original product fields. Added `priceMinor`, `priceDeliveryMinor`,
and `pricePickupMinor` contain integer centavos to avoid rounding errors in later
calculations. Original price fields and product-group option prices remain in
major currency units. Currency is ARS based on the public account's Argentina
country setting. Only the restaurant name and country are saved from the account
response.

The first collection contains 30 standalone menu items, 4 burger options, 5 public
categories, and 30 images. The options refer to category 47, which the public
category response omits; it is intentionally not invented. Thirteen records have
empty/null descriptions. Preserve missing content and original Spanish text;
translation belongs to a later task. Menu data and stock can change after capture.

Node.js is a scoped exception to the planned Python scraping tool: Python is not
installed on this workstation, and Node HTTPS works with certificate validation
while the Windows Schannel clients fail. The Python backend plan is unchanged.
Database seed integration (DAT-04/API-06) and image optimization (DAT-05) remain
pending. This data is collected solely for the challenge, as required by the
project specification.

DAT-04 now provides a checked intermediate `output/menu-seed.json`, generated
offline from the unchanged raw menu. See [SEED-DATA.md](./SEED-DATA.md) for commands,
the proposed importer contract, and the remaining database/permission blockers.
No database has been seeded yet.

DAT-05 provides local WebP/AVIF generation with multiple sizes. See
[IMAGE-OPTIMIZATION.md](./IMAGE-OPTIMIZATION.md) for dependency installation,
commands, verified results, and publication restrictions. Generated variants and
installed tooling dependencies are ignored by Git; no image rights are implied.

DES-01 reuses the installed sharp dependency to extract a traceable draft palette
from local logos/photos and saved public-menu style metadata. See
[the palette notes](../design/brand/README.md) for reproduction commands, proposed
roles, numeric contrast checks, and the pending design/rights approvals.
