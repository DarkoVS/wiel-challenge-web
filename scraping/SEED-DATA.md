# Seed-data preparation — DAT-04

`output/menu-seed.json` is a proposed, versioned input contract for the future
Python database importer. It is not a database dump or a completed DB seed.

From the repository root, using Node.js 24 with no additional dependencies:

```powershell
node scraping/prepare-seed.mjs
node --test scraping/prepare-seed.test.mjs
```

The first command reads the existing `output/fudo-menu.json` and the user-observed
Google data in `output/google-business.json`, then replaces only
`output/menu-seed.json`. It does not request fresh data, download/publish images,
or connect to a database. Tests run offline and cover money, relationships,
provenance, option rules, missing values, and reproducibility. Syntax checks:
`node --check scraping/prepare-seed.mjs` and
`node --check scraping/prepare-seed.test.mjs`.

## Import contract

- All 5 public categories and 34 product records retain their Fudo `sourceId`.
  The future importer must map these IDs to DB IDs; they are not DB primary keys.
  Names and descriptions preserve Spanish text, including empty/null values.
  English values are `null` until translations are supplied.
- Thirty records have `sellAlone: true`; the four remaining records are burger
  choices. Their source category 47 is absent from the public categories, so
  `categorySourceId` is null while `sourceCategoryId` preserves 47. Do not invent
  a category or expose the choices as standalone menu entries.
- All amounts used by the importer are integer centavos in ARS. Original price
  and added `*Minor` fields must agree. An option's `surchargeMinor` belongs to
  its particular product group. For example, product 339 has a base price of
  250000 centavos, but selecting it in group 62 adds **0** centavos. Replacing
  the group surcharge with that base price would overcharge the customer.
- Selection limits and the current `SUM` aggregation are preserved. Unknown
  aggregation rules, duplicate groups/choices, invalid prices, and unresolved
  product references fail validation. Group IDs are scoped to each product.
- `availableAtCapture` is historical; the source stock count is not imported as
  live inventory. The source capture date and SHA-256 text fingerprint are retained.
  `sha256TextEncoding: utf8-lf` means UTF-8 text with CRLF normalized to LF for
  hashing, so Windows/Linux checkouts agree without rewriting original files.
- `imagePath` is always null. `sourceImage` records provenance and unconfirmed
  publication rights only; the importer/UI must never render it as a fallback.
  No image bytes are copied or added to this task.
- Google aggregate data is now `user-observed`: 4.5/5 and 3,165 reviews, observed
  by the user on 2026-11-30. Source/method/date and the normalized text fingerprint
  are retained; no independent agent verification is claimed. Individual review
  collection and reuse permissions remain pending, with no review text included.
  Calling the pure converter without Google data still produces null aggregate
  values; null must not be displayed as a zero rating/review count.

## Remaining work

DAT-04 remains partial until the Phase 3 schema/backend and API-06 importer exist
and real database import checks pass. The importer should load categories before
products, map relationships by source ID, then attach groups/choices in a
transaction. Its repeat-run behavior and constraints need tests against Postgres;
none have been claimed here. Keep this contract aligned with that eventual schema.

DAT-03 was researched before this task: Fudo's public account supplied Google
place ID `ChIJZ_ea-2C2vJURC01_y1NFJMQ`, so the issue is not simply a missing URL.
The corresponding Google Maps URL redirected to a consent page in the available
HTTPS environment on 2026-11-30; browsing could not verify rating, count, or reviews.
No consent/restriction was bypassed, and third-party figures were not substituted.
The user subsequently supplied a manual Google Maps observation. See
[GOOGLE-DATA.md](./GOOGLE-DATA.md) for the exact values and outstanding review
permissions. The earlier automated-access limitation does not invalidate this
separately attributed user observation.

The local DAT-02 images remain ignored while rights and exact Instagram post URLs
are pending. Database infrastructure, image optimization, and later phases are
not part of this task.
