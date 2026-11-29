# Git Workflow — Gitflow + One Commit per Task

## Branches

```
main      ●───────────────────────────────●──────────►  (production, deploy at the end)
           \                             /
develop     ●────●────────●────────●────●────────────►  (integration)
                  \      / \      /
feature/...        ●────●   ●────●                      (one task each, PR to develop)
```

| Branch | From | PR into | Who merges | When |
|---|---|---|---|---|
| `feature/<REQ-ID>-<slug>` | `develop` | `develop` | Agent or human | Tests and CI pass |
| `fix/<slug>` | `develop` | `develop` | Agent or human | Tests and CI pass |
| `release/<x.y.z>` | `develop` | `main`, then back into `develop` | Human | A block of work is complete and tested on `develop` |
| `hotfix/<slug>` | `main` | `main` + `develop` | Human | Urgent production fix |

Examples: `feature/CART-03-promo-engine`, `feature/SRCH-01-product-search`, `fix/hours-timezone`.

## Commit per task

- **One task = one commit** on its feature branch. The commit includes the code, the tests, `PENDING.md`, and `LASTCONTEXT.md`.
- Format: [Conventional Commits](https://www.conventionalcommits.org/) + requirement ID:
  ```
  feat(cart): add promo engine with 2x1 and % rules [CART-03]
  test(auth): cover login, logout and expired session [TEST-06]
  docs: update PENDING and LASTCONTEXT
  ```
- Types: `feat`, `fix`, `test`, `refactor`, `docs`, `chore`, `ci`, `style`, `perf`.

## Task flow (step by step)

1. Read `AGENTS.md`, `LASTCONTEXT.md`, `PENDING.md`.
2. `git checkout develop && git pull`
3. `git checkout -b feature/<REQ-ID>-<slug>`
4. Implement the task and its tests.
5. Run the tests, lint, and type check.
6. Update `PENDING.md` + `LASTCONTEXT.md`.
7. Make one commit and push the branch.
8. Open a PR to `develop`, with the requirement IDs and the test results in the description.
9. Merge (agent or human) once CI passes; delete the branch.

## Rules

- No direct commits to `main` or `develop` (enforce with branch protection).
- `main` only receives `release/*` and `hotfix/*` PRs.
- **No deploy until the project is finished** (Phase 9). See [`deployment.md`](./deployment.md).
