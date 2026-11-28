# EventFlow GitHub Code Synchronization Plan

**Goal:** Publish the local EventFlow code missing from `Abhi-lab645/eventflow` while retaining files that exist only on GitHub.

**Source:** Local checkout `main` at `0b1518c` (2026-11-28).
**Target baseline:** GitHub `main` at `858d6ff` (2026-11-21).
**Integration branch:** `codex/sync-local-code`.

The histories have no merge base. The integration branch starts from the target baseline, so this is a file-level synchronization and not a Git merge. Initial inventory found 256 source-only tracked paths, 151 paths changed in both trees, and 171 target-only paths. Preserve the target-only paths. Do not copy local scratch files, credentials, `.env` files, temporary renders, or personal skill installations.

The target versions of `apps/api/test/core/llm-gateway.test.ts` and `apps/web/src/components/chat/NotificationBell.tsx` remain unchanged to respect the AI implementation freeze. The new non-AI server and website feature gate remain in scope because they keep conventional workflows independent of inference.

## Contributor work split

| Contributor | Ownership | Review before merge |
| --- | --- | --- |
| Nayan Raj (`@nayanraj864-cmyk`) | `apps/web/`, web tests, and shared browser-facing contracts | Role-aware navigation, responsive 390/1024/1440px layouts, registration and ticket journeys, production demo persona exclusion, and browser inspection. |
| Abhinav Kumar (`@Abhi-lab645`) | `apps/api/`, API tests, deployment configuration, and integration | Authenticated REST behavior, OAuth, deterministic workflows, tenant boundaries, secret scan, non-AI build, API typecheck/tests, and hosted release gates. |
| Ripunjay Roshan (`@krish29-RJ`) | `packages/db/`, Prisma schema, migrations, RLS, and seed scripts | Migration order, tenant policies, role grants, schema-index check, and non-destructive database package verification. |

The split assigns review responsibility; it does not claim that anyone has reviewed or authored the synchronized changes. `.github/CODEOWNERS` records the same ownership paths. GitHub issue creation returned HTTP 403 with the available token, so this checked-in plan is the assignment record until issues can be created.

## Integration steps

- [x] Copy source-only and changed tracked files from the local checkout into the branch, preserving target-only files.
- [x] Add the completed engineering handbook source and PDF deliverables, excluding temporary renders and scratch scripts.
- [x] Review changed file inventory and scan changed text for high-confidence secret patterns; findings were placeholders and test fixtures.
- [x] Run API and web typechecks, web/shared tests, and non-AI and web production builds.
- [ ] Complete database-backed API and DB suites in an isolated seeded PostgreSQL test environment. The current worktree has no `DATABASE_URL` or `MIGRATION_DATABASE_URL`; the Docker daemon is unavailable.
- [ ] Inspect the running website with browser tooling before claiming visual acceptance. Local browser access was unavailable in this chat.
- [x] Push `codex/sync-local-code` to `Abhi-lab645/eventflow`.
- [ ] Open a pull request. Both GraphQL and REST PR creation returned HTTP 403 for the available token; a repository token with pull request write permission or a signed-in GitHub UI is required.

No production database migration or deployment is part of this synchronization.
