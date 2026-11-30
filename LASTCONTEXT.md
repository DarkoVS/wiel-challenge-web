
# LASTCONTEXT — Last Session Summary

> Read with AGENTS.md and PENDING.md at the start of every session.
> Overwrite this file before every task commit.

## Current state

- Date: 2026-11-30
- Branch: `feature/DAT-02-collect-images`
- Phase: 1 — Research & Data.
- REPO-01: Complete.
- REPO-05: Partially complete; required CI checks pending Phase 3.
- Task 0.6: Complete; default branch confirmed by user.
- DAT-01: Completed and merged into the personal fork's develop branch.
- DAT-02: Local collection and verification complete. Full completion is blocked by missing post URLs and unconfirmed publication/adaptation rights; only metadata and audit tooling are eligible for the local commit.

## What was done in the last session

### Repository cleanup

- Synchronized local develop with origin/develop.
- Removed merged feature branches locally and remotely.
- Removed temporary Git worktrees.
- Preserved all merged work in develop.

### DAT-02 — Instagram asset collection

- Created `feature/DAT-02-collect-images` from develop.
- Located the official Instagram profile in README.md.
- Manually collected four photographs using browser developer tools.
- Saved photographs in `scraping/output/instagram/`:
  - `dj.jpg`
  - `draft-beer.jpg`
  - `outside-group.jpg`
  - `terrace-2.jpg`
- Saved the Instagram profile logo in:
  `design/logo/source/instagram-logo-150x150.jpg`.
- Documented asset provenance in
  `scraping/output/instagram/README.md`.
- Updated DAT-02 status in PENDING.md.
- No application code was modified.
- No image optimization or logo vectorization was performed.
- Added `scraping/audit-instagram.mjs`, three short offline checks, and `scraping/output/instagram/manifest.json`. The manifest records dimensions, byte sizes, SHA-256 fingerprints, source precision, and unconfirmed rights; no source URLs or permissions were invented.
- All four photos and the 150x150 logo decoded locally with Windows System.Drawing. The repeatable Node.js audit checks headers/dimensions/hashes only; it does not claim to decode pixels or verify permission.
- Added `.gitignore` rules for the local Instagram images and logo source files. No new image bytes are eligible for this commit. Already tracked Fudo images from DAT-01 are not removed or republished.
- Original working files were backed up and checked byte for byte in the sibling `PHASE-1-local-20261130/backup/` folder; earlier DAT-01 backups remain untouched.
- No additional branches or worktrees were created. Work remains on the existing DAT-02 feature branch. An earlier research download, `design/logo/source/fudo-logo-original`, is local and ignored; it is outside this DAT-02 commit.
- Validation: three DAT-02 tests, audit regeneration, JavaScript syntax checks, real-image decoding, and Git exclusion/whitespace checks. No lint/type-check configuration or CI exists yet; those checks are unavailable, not claimed as passed.
- Full DAT-02 completion and public image use remain blocked by missing photo post URLs and unconfirmed publication/adaptation rights.

## Key decisions

- Gitflow and one commit per task.
- Frontend on Vercel, backend on Render, database on Neon.
- Python + FastAPI backend; dependency-free Node.js handles DAT-01 collection and DAT-02 auditing because Python is not installed locally.
- Uploaded media stored in Cloudinary or Supabase Storage.
- Functional and numeric tests only.
- Short test suites locally; heavy suites on GitHub Actions.
- Deploy only when the project is complete (Phase 9).
- Image optimization deferred to DAT-05.
- Higher-resolution logo collection and vectorization deferred to LOGO tasks.

## Open questions / missing inputs

- Google Maps / Business profile link.
- Figma file link.
- Confirm WhatsApp number for checkout.
- Confirm demo admin credentials.
- Confirm rights to redistribute collected images publicly.
- Individual Instagram post URLs remain unrecorded.
- Required CI branch protection checks remain pending.

## Next step

1. Finish one local metadata/tooling commit on `feature/DAT-02-collect-images`; keep all local photos/logo bytes out of Git.
2. Present the exact commit and metadata-only PR scope. Obtain explicit user approval before pushing or opening a PR into `DarkoVS/wiel-challenge-web:develop`.
3. The user merges manually on GitHub. Do not merge or deploy.
4. Obtain the four exact Instagram post URLs and permission evidence before considering public image use or full DAT-02 completion.
5. Work sequentially, one task and feature branch at a time. Do not start DAT-03 or create another worktree without need. Use English for communication, code, documentation, commits, and PRs.

## History

- 2026-11-29 — Phase 0 setup.
- 2026-11-29 — DAT-01: Fudo collection completed.
  Five categories, 30 standalone items, four burger options,
  30 images and six passing offline tests.
- 2026-11-30 — REPO-01, REPO-05 and REPO-02 documentation merged.
- 2026-11-30 — DAT-01 PR merged into personal fork's develop.
- 2026-11-30 — Merged branches and temporary worktrees cleaned up.
- 2026-11-30 — DAT-02 Instagram assets collected locally.
- 2026-11-30 — DAT-02 asset verification and metadata preparation completed; image publication remains blocked.
