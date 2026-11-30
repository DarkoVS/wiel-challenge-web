# Google Maps observation - DAT-03

The user manually observed the following on Google Maps and supplied it in this
project conversation. It is recorded in `output/google-business.json`:

| Field | User-observed value |
|---|---|
| Business | Holandés Errante Bar |
| Source | https://maps.app.goo.gl/c6UShGBzMUcmyoVEA |
| Rating | 4.5 out of 5 |
| Total reviews | 3,165 |
| Observation date | 2026-11-30 |

This is a dated manual observation, not a live query or an independent agent
verification. Earlier automated source checks reached Google consent and could
not read the values. The user subsequently supplied these values; no consent or
access restriction was bypassed and no third-party rating was substituted.

## Scope and remaining blocker

The aggregate rating and count are recorded. Individual reviews have not been
collected, and their reuse permissions are pending. An empty `items` array means
there are no collected, approved review entries; it does **not** mean the business
has zero Google reviews. DAT-03 remains partially complete because its review
carousel requirement still lacks sourced review entries and permission evidence.

Do not invent authors, dates, quotations, translations, review URLs, or permission
claims. Add review content only after those inputs and reuse scope are supplied
and reviewed in a follow-up task. This observation schema deliberately rejects
review text or a claim of confirmed review permissions.

## Seed preparation and verification

From the repository root:

```powershell
node scraping/prepare-seed.mjs
node --test scraping/prepare-seed.test.mjs
```

The first command reads the raw Fudo menu and the Google observation locally and
replaces only `output/menu-seed.json`. It makes no network requests and does not
change images or a database. The seed retains the Google source URL, observation
method/date, and source-file fingerprint. Fingerprints use `utf8-lf`: CRLF is
normalized to LF for hashing only, keeping Windows/Linux checkouts reproducible.
`reviews.verificationStatus` describes
the aggregate observation; individual review collection and reuse status remain
separate pending fields. The optional pure conversion API keeps aggregate values
null when no Google observation is supplied.

The tests cover the exact supplied figures, valid ranges/types, real calendar
dates, provenance, missing permissions/content, unchanged menu records, and
reproducibility. Future UI should attribute Google Maps, show the observation
date, and avoid describing the aggregate as live. No review quotation or image
is included in this task. The Phase 3 database importer remains pending.
