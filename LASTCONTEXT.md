# LASTCONTEXT - Last Session Summary

> Read with AGENTS.md and PENDING.md at the start of every session.
> Update before every task commit; earlier states remain in Git history.

## Current state

- Date: 2026-11-30.
- Branch: `feature/DAT-03-google-observation`, created from synchronized `develop` at `4294c6d04c39274cd33bff3414711a5d1fa6b039`.
- Phase: 1 - Research & Data. One task and feature branch at a time; no extra worktrees.
- DAT-01 and the DAT-02 metadata/tooling are merged. DAT-02 image publication/adaptation rights and exact post URLs remain pending.
- DAT-04 seed JSON preparation PR #6 is merged; database loading still awaits Phase 3/API-06.
- DAT-03 aggregate rating/count are recorded from the user's manual observation. Individual reviews and reuse permissions remain pending; full DAT-03 is not complete.

## Work completed

### DAT-04 synchronization and local branch cleanup

- GitHub confirmed the user's manual merge of PR #6 into `DarkoVS/wiel-challenge-web:develop` as `4294c6d`, including task commit `35a41f3`.
- Fetched origin, switched to develop, and fast-forwarded to origin/develop without creating a merge commit or merging a PR.
- Verified ancestry and deleted the merged local DAT-04 branch with non-force deletion. Remote feature branches were not deleted/pushed without approval.
- Rechecked fingerprints for all six local image files. They remain unchanged and ignored by Git. All earlier backup folders were preserved.
- Created only `feature/DAT-03-google-observation` from the updated develop branch; no new worktree.

### DAT-03 user-observed Google aggregate data

- The user supplied the business name, Maps URL, rating 4.5/5, review count 3,165, observation date 2026-11-30, and source method: manually observed on Google Maps by the user.
- Saved these exact facts in `scraping/output/google-business.json`, retaining manual-user provenance and `independentlyVerifiedByAgent: false`.
- Updated the README Maps reference and added `scraping/GOOGLE-DATA.md` explaining the evidence and remaining review/permission blockers.
- Integrated the aggregate values into `menu-seed.json`. Individual review entries remain empty, with collection and reuse permission explicitly pending. Empty entries do not mean the business has zero reviews.
- Added validation for rating/count types and ranges, real calendar dates, source URL/provenance, and unsupported review text/permission claims. The CLI reads local files only; no Google requests, database access, or image publication.
- The pure converter still returns unverified/null aggregate values if no observation is supplied. Existing category/product prices, option choices, and image gates remain unchanged.
- Found and fixed text-fingerprint portability across Windows/Linux line endings. Hashing normalizes CRLF to LF only in memory and labels the fingerprint encoding as `utf8-lf`; original data files are not rewritten.
- Validation: 12 short functional tests passed, including unchanged menu data and cross-platform line endings; both JavaScript syntax checks passed. Final nine-file scope, source/asset/backup integrity, credential-pattern, and whitespace checks passed before committing. No lint/type-check toolchain or CI exists yet.

## Blockers and missing inputs

- DAT-02: four exact Instagram post URLs and evidence of photo/logo publication/adaptation rights. Originals remain local and ignored.
- DAT-03: individual Google reviews, their source/attribution details, and reuse permission evidence. Do not invent review text/authors/dates or mark the task fully done.
- DAT-04/API-06: Phase 3 database schema, Python backend/importer, and real Postgres import checks. No database has been seeded.
- Required CI branch checks, Figma link, confirmed checkout WhatsApp number, and confirmed demo admin credentials remain pending for their respective tasks.
- Python and Docker are not installed locally; the planned Python/FastAPI/Postgres backend is unchanged.

## Next step

1. Review and record DAT-03 as one local task commit. Ask for explicit approval before pushing or opening its PR to `DarkoVS/wiel-challenge-web:develop`.
2. The user performs all PR merges manually. Do not merge a PR, deploy, or publish images with unconfirmed rights.
3. Keep work sequential and in English. Do not start another branch/task while DAT-03 review is pending.

## History

- 2026-11-29 - Initial project setup and DAT-01 Fudo collection: five categories, 34 product/option records, 30 images.
- 2026-11-30 - Repository setup PRs #1-#3 and DAT-01 PR #4 manually merged; earlier branches/worktrees cleaned up.
- 2026-11-30 - DAT-02 audit committed as `22ca1cb`; PR #5 manually merged as `d69cfe0`. Metadata is public; local photos/logo rights remain unconfirmed.
- 2026-11-30 - DAT-04 JSON preparation committed as `35a41f3`; PR #6 manually merged as `4294c6d`. All local image assets preserved.
- 2026-11-30 - DAT-03 resumed with the user's dated Google aggregate observation; individual reviews and reuse permissions remain pending.
