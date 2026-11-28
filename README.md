# EventFlow V3 — Multi-Tenant Institutional Event Management Platform

[![Live Web (Vercel)](https://img.shields.io/badge/Live_App-Vercel-176B63?style=flat&logo=vercel)](https://eventflow-web-two.vercel.app)
[![Live API (Render)](https://img.shields.io/badge/Live_API-Render-238A91?style=flat&logo=render)](https://eventflow-api-27or.onrender.com/health)
[![Next.js 15](https://img.shields.io/badge/Frontend-Next.js%2015.1.7-black?logo=next.js)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/UI-React%2019-20232A?logo=react)](https://react.dev/)
[![Express 4](https://img.shields.io/badge/Backend-Express%204.21-176B63?logo=express)](https://expressjs.com/)
[![Prisma 6](https://img.shields.io/badge/ORM-Prisma%206-2D3748?logo=prisma)](https://www.prisma.io/)
[![PostgreSQL 16](https://img.shields.io/badge/Database-PostgreSQL%2016%20(RLS)-336791?logo=postgresql)](https://www.postgresql.org/)
[![TypeScript 5](https://img.shields.io/badge/Language-TypeScript%205.7-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Turborepo](https://img.shields.io/badge/Monorepo-Turborepo%20%2B%20pnpm%2011-EF4444?logo=turborepo)](https://turbo.build/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

**EventFlow V3** is a production-deployed, multi-tenant institutional event management SaaS platform for universities and colleges. It unifies institutional onboarding, multi-stage faculty governance and approvals, conflict-free venue and equipment reservations, dynamic registration forms with waitlists, HMAC-SHA256 signed QR ticketing, multi-session attendance check-in, team Kanban operations, paise-denominated budgets and expense ledgers, hackathon judging rubrics, cryptographically verifiable PDF certificates, and a centralized public event discovery catalog.

> **Website-First Operational Guarantee:** EventFlow operates deterministically through authenticated REST APIs, Zod schema validation, and transactional PostgreSQL Row-Level Security with **zero dependency** on LLM inference or AI runtime availability. The experimental AI Copilot subsystem (`/chat`, `AgentRuntime`) is **frozen locally in source** and excluded from cloud runtime and build artifacts (`AI_ENABLED=false`, `NEXT_PUBLIC_AI_ENABLED=false`).

---

## 🌐 Live Cloud Deployment (Non-AI Production Stack)

| Service / Experience | Live Endpoint / URL | Hosting & Stack |
| :--- | :--- | :--- |
| **Product Landing & Workspace** | https://eventflow-web-two.vercel.app | Vercel Hobby (`apps/web`, Next.js 15.1.7) |
| **Public Event Discovery (`/discover`)** | https://eventflow-web-two.vercel.app/discover | Vercel Hobby (`withPublicDiscoveryContext` RLS) |
| **Participating Universities Directory** | https://eventflow-web-two.vercel.app/universities | Vercel Hobby (`/api/public/universities`) |
| **Institutional Portal & Onboarding** | https://eventflow-web-two.vercel.app/management | Vercel Hobby (`/management`, `/onboarding/institution`) |
| **Sign In & Google OAuth 2.0 / OIDC** | https://eventflow-web-two.vercel.app/login | Same-origin `/api/*` first-party cookies |
| **Backend REST API (`@eventflow/api`)** | https://eventflow-api-27or.onrender.com | Render Free Docker (`dist/server.non-ai.mjs`) |
| **API Health & Readiness** | https://eventflow-api-27or.onrender.com/health | Returns `{ status: "ok", aiEnabled: false }` |
| **Managed PostgreSQL Database** | Neon Serverless (`aws-ap-southeast-1`) | PostgreSQL 16/17 (`btree_gist`, restricted `eventflow_runtime`) |
| **Clean Non-AI Deployment Repo** | https://github.com/Abhi-lab645/eventflow-deploy | Orphan non-AI snapshot (`0` secrets, `102` frozen AI files excluded) |

---

## 👥 Core Engineering Team

| Contributor | Role | Verified Scope & Engineering Contributions | GitHub Profile |
| :--- | :--- | :--- | :--- |
| **Nayan Raj** | **Frontend Lead** | Next.js 15 App Router architecture (136 pages, 130 components), EventFlow Soft Modern Workspace design tokens, role-aware navigation, attendee portal, ticket wallet, responsive views (390px–1440px) | [@nayanraj864-cmyk](https://github.com/nayanraj864-cmyk) |
| **Abhinav Kumar** | **Backend & Cloud Lead** | Express 4.21 modular monolith (16 modules, 364 active non-AI endpoints), opaque DB session & Google OAuth 2.0 PKCE authentication, institutional onboarding & governance, non-AI bundle isolation & Vercel/Render/Neon cloud deployment | [@Abhi-lab645](https://github.com/Abhi-lab645) |
| **Ripunjay Roshan** | **Database Lead** | Prisma 6 schema (132 models, 72 enums), 43 progressive SQL migrations, 128 FORCE RLS tables, `btree_gist` venue exclusion constraints, permission dictionary & seed scripts | [@krish29-RJ](https://github.com/krish29-RJ) |

---

## 🎯 Four Integrated Product Experiences

1. **Experience 1 — Product Marketing Website (`/`, `/for-institutions`):** Showcases the institutional platform value proposition, governance model, and direct pathways to institutional onboarding or public event discovery.
2. **Experience 2 — Management Entry Portal & Onboarding (`/management`, `/login`, `/register`, `/onboarding/institution`):** Guides institution administrators, faculty, organizers, and students cleanly into registration, password/OTP login, or Google OAuth 2.0 OIDC sign-in, followed by new institution application (`InstitutionApplication`), two-step platform review confirmation, and atomic tenant provisioning (`University` + 9 system roles + 44 permissions).
3. **Experience 3 — EventFlow Management (`/dashboard`, `/events`, `/proposals`, `/approvals`, `/venues`, `/resources`, `/budgets`, `/platform-admin`):** Private multi-tenant SaaS workspace scoped by PostgreSQL RLS across campuses, departments, clubs, committees, academic calendars, governance approvals, teams/Kanban, budgets/expenses, live operations, judging rubrics, certificates, and post-event settlement.
4. **Experience 4 — EventFlow Discover (`/discover`, `/universities`, `/join-event`, `/verify/certificate/[credential]`):** Centralized public catalog exposing only `ACTIVE` universities and `PUBLIC` events in `PUBLISHED`, `REGISTRATION_OPEN`, `ONGOING`, or `COMPLETED` states through explicit DTO allowlists and dedicated `withPublicDiscoveryContext` / `withCertificateVerificationContext` RLS scopes.

*(Note: Independent college site-builders (`EventFlow Campus`) are excluded from the current architecture, and external platform importers such as Unstop/Devfolio (`EventFlow Connect`) are planned future capabilities.)*

---

## 🏗️ Codebase Architecture & Verified Scale

Evaluated against repository snapshot `0b1518c` (`2026-11-28`):

| Layer / Metric | Verified Count / Technology | Source Evidence |
| :--- | :--- | :--- |
| **Monorepo Structure** | `2` apps (`@eventflow/api`, `@eventflow/web`), `2` packages (`@eventflow/db`, `@eventflow/shared`) | `pnpm-workspace.yaml`, `turbo.json` |
| **Source Codebase** | `827` tracked code files (`448` `.ts`, `328` `.tsx`), `253,560` lines across `apps/` & `packages/` | Git tracked sources |
| **Frontend (`@eventflow/web`)** | Next.js `15.1.7`, React `19.0.0`, Tailwind CSS `3.4.17`, `136` App Router pages, `130` components | `apps/web/src/app/`, `apps/web/src/components/` |
| **Backend (`@eventflow/api`)** | Express `4.21.2`, Zod `3.24.2`, `16` domain module directories (`00-public`..`14-infra`) | `apps/api/src/non-ai-server.ts`, `apps/api/src/modules/` |
| **REST Endpoints** | `377` unique route declarations (`364` active non-AI + `13` 404-stubbed AI routes), `/api` & `/api/v1` | `apps/api/src/modules/*/*.routes.ts` |
| **Database (`@eventflow/db`)** | Prisma `6` (`schema.prisma`), `132` models, `72` enums, `312` foreign keys, `43` SQL migrations | `packages/db/prisma/` |
| **Multi-Tenant RLS** | `128` `FORCE ROW LEVEL SECURITY` tables (`178` net active policies) + `4` global auth/catalog tables | `packages/db/src/rls.ts`, `migrations/0001..0043` |
| **RBAC Security** | `44` system permissions across `9` role templates + `8`-step `PolicyEngine` (`T0–T3`) | `packages/db/prisma/seed.ts`, `role-configs.ts`, `policy-engine.ts` |
| **State Machines** | `13` guarded lifecycle enums enforced via `StateMachineGuard.transition()` | `apps/api/src/core/state-machines.ts` |
| **Automated Test Suites** | `239` test files (`1,978` test declarations; Web Vitest: `70` files / `394` passing tests) | `apps/api/test/`, `apps/web/test/` |
| **Frozen AI Inventory** | `9` specialist definitions, `24` registered tools, `11` DB tables (excluded from prod deploy) | `apps/api/src/core/`, `apps/api/src/specialists/` |

```text
eventflow/
├── apps/
│   ├── api/                         # Express 4.21 TypeScript REST API & domain services
│   │   ├── scripts/
│   │   │   └── build-non-ai.mjs     # esbuild bundle gate (fails if frozen AI paths leak)
│   │   ├── src/
│   │   │   ├── core/                # IdentityResolver, PolicyEngine, StateMachines, Origin Guard, [Frozen AI Core]
│   │   │   ├── modules/             # 16 domain modules (00-public..12-post-event, 13-agent [frozen], 14-infra)
│   │   │   ├── specialists/         # [Frozen] 9 specialist configs & 24 registered AI tools
│   │   │   ├── non-ai-server.ts     # Shared deterministic Express app composition root
│   │   │   ├── server.non-ai.ts     # Cloud non-AI entrypoint (zero AI imports)
│   │   │   └── server.ts            # Local full entrypoint (mounts 13-agent only when AI_ENABLED != false)
│   │   └── test/                    # Vitest + Supertest API & RLS isolation test suites
│   └── web/                         # Next.js 15.1.7 App Router web application
│       ├── next.config.mjs          # Same-origin /api/:path* -> API_URL reverse rewrite
│       ├── vercel.json              # Vercel build & Node 22 runtime settings
│       └── src/
│           ├── middleware.ts        # Redirects /chat* -> 307 /dashboard when NEXT_PUBLIC_AI_ENABLED=false
│           ├── app/                 # 136 App Router pages across all 4 product experiences
│           ├── components/          # 130 Soft Modern Workspace & domain UI components
│           ├── lib/                 # api-base.ts, typed REST clients, auth & RBAC helpers
│           └── styles/              # eventflow-v3-tokens.css (Light-Only Design System)
├── packages/
│   ├── db/                          # Prisma 6 schema (132 models), 43 SQL migrations, seed-permissions.ts & RLS helpers
│   └── shared/                      # Shared Zod validation schemas, DTO contracts, paise helpers, sanitization utils
├── docs/
│   ├── deployment/                  # Cloud runbooks (00..16) covering Neon, Render, Vercel, OAuth & Resend
│   └── engineering-handbook/        # Reproducible Typst/Graphviz architecture handbook, ERDs, DFDs & inventories
├── Dockerfile                       # Multi-stage node:22-alpine non-root container (~dist/server.non-ai.mjs)
├── render.yaml                      # Render Free Docker service blueprint
└── docker-compose.yml               # Local PostgreSQL (pgvector:pg16) + Redis (unused by API in v3)
```

---

## 🔒 Security, Authentication & Multi-Tenancy Architecture

- **Password & Session Authentication (`auth.service.ts`, `auth.routes.ts`):**
  - Passwords hashed with Node `crypto.scrypt` (`N=16384, r=8, p=1`, random 16-byte salt) and compared using `crypto.timingSafeEqual`.
  - Opaque 256-bit sessions persisted as SHA-256 digests in `user_sessions` and delivered via `HttpOnly; SameSite=Lax; Secure` (`session_token`) first-party cookies proxied transparently through Vercel `/api/*` rewrites.
  - Supports **Email Verification & Login OTP** (`verification_tokens` + Resend HTTPS API), **Re-authentication** (`ef_reauth` cookie), and **Trusted Mutation Origin Checks** (`requireTrustedMutationOrigin` on state-changing routes).
- **Google OAuth 2.0 + OpenID Connect (`google-oauth.service.ts`):**
  - Custom `google-auth-library` (`OAuth2Client`) Authorization Code flow with **PKCE (`S256`)**, database-persisted `OAuthTransaction` state (`ef_oauth_tx` cookie, 10-minute TTL), replay detection, `verifyIdToken` cryptographic validation (`iss`, `aud`, `exp`/`iat` ±60s skew, constant-time `nonce`, `email_verified === true`), and safe explicit password/OTP linking (`ef_google_link`) that prevents silent pre-hijacking.
  - Domain match never auto-grants administrative roles; unlinked new users enter guided onboarding (`onboardingRequired: true`).
- **PostgreSQL Row-Level Security & Role Separation (`packages/db/src/rls.ts`, migrations `0002`, `0006`, `0010`):**
  - Runtime application connections run under restricted login role `eventflow_runtime` (`NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS`) defaulting to `eventflow_auth`, verified at startup by `assertRestrictedRuntimeDatabaseRole()`.
  - Tenant requests execute inside Prisma interactive `$transaction()` blocks via `withTenantContext()` (`SET LOCAL ROLE eventflow_app` + `SELECT set_config('app.university_id', $1, true)`), with fail-closed `app.current_university_id()` evaluation preventing pooled connection cross-tenant leakage.
- **Deterministic Business Safeguards:**
  - **Venue Concurrency:** PostgreSQL `btree_gist` exclusion constraint `no_overlapping_confirmed_venue_bookings` blocks double bookings at the database engine level.
  - **Registration & Waitlists:** Pessimistic row locking (`SELECT id FROM public.events ... FOR UPDATE`) serializes seat checks and automates FIFO waitlist promotion.
  - **QR Passes & Certificates:** HMAC-SHA256 signed 8-segment credentials (`v1.<ticketId>.<ticketCode>.<eventId>.<universityId>.<nonce>.<issuedAt>.<sig>`) and `pdf-lib` certificates verifiable anonymously through narrow `withCertificateVerificationContext` RLS capabilities.
  - **Governance Separation of Duties:** `GovernanceService` enforces `SelfApprovalForbiddenError` so proposal submitters cannot approve their own requests.

---

## ❄️ Frozen AI Subsystem & Cloud Exclusion Boundary

Per `AGENTS.md` and the EventFlow V3 Website-First directive:
1. **Preserved Locally:** All AI modules (`AgentRuntime`, `LlmGateway`, `MockLlmGateway`, `IntentRouter`, `ContextBuilder`, `ToolRegistry` with 24 implemented tools / 9 specialists, `modules/13-agent`, `apps/web/src/app/chat`, and 11 AI Prisma tables) remain unmodified in source control for future activation.
2. **Excluded from Production:**
   - Backend builds via `pnpm --filter @eventflow/api build:non-ai` (`apps/api/scripts/build-non-ai.mjs`), compiling `src/server.non-ai.ts` into `dist/server.non-ai.mjs` (`132` input files) and aborting the build if any frozen AI path is imported.
   - Hosted API sets `AI_ENABLED=false` and mounts `mountDisabledAiRoutes`, returning `404 { error: { code: "AI_SUBSYSTEM_DISABLED" } }` on `/api/conversations*` and `/api/confirmations*`.
   - Frontend sets `NEXT_PUBLIC_AI_ENABLED=false`, omits `/chat` navigation, strips `DemoPersonaSwitcher` in production bundles, and redirects `/chat*` via `apps/web/src/middleware.ts` (`307 -> /dashboard`).

---

## 🎨 Design System — EventFlow Soft Modern Workspace

Defined in [`DESIGN.md`](DESIGN.md) and [`apps/web/src/styles/eventflow-v3-tokens.css`](apps/web/src/styles/eventflow-v3-tokens.css) using a **Permanent Light-Only** (`color-scheme: light`) visual architecture:
- **Neutral Canvas (75–80%):** `#FFFFFF`, `#F6F8F9`, `#F0F3F5` with `#E2E7EB` crisp borders
- **Primary Brand Control:** Deep Teal `#176B63` (hover `#12574F`) & Soft Sage active nav `#DCEEE5` (`#245C4B`)
- **Typography:** Charcoal `#202A35` & muted slate `#627080`
- **Module Accents:** Royal Plum `#71357B` (Events), Aqua Blue `#238A91` (Calendars), Sunset Coral `#E05828` (Approvals), Golden Yellow `#9A680C` (Finance & Ticketing), Periwinkle `#4C52A3` (Teams & Kanban), Mint Green `#1B6E4A` (Venues & Logistics), Rose Pink `#A13460` (Certificates & Feedback)

---

## ⚡ Quickstart Guide (Local Development)

### Prerequisites
- **Node.js:** `v22.x` or `v24.x` (`node:22-alpine` in Docker)
- **pnpm:** `11.2.2`
- **Docker & Docker Compose:** Local PostgreSQL 16 container

### 1. Install Dependencies & Start Database
```bash
git clone https://github.com/Abhi-lab645/eventflow.git
cd eventflow
pnpm install
docker compose up -d
```

### 2. Configure Environment & Migrate Database
```bash
cp .env.example .env
# Edit .env with local DATABASE_URL & MIGRATION_DATABASE_URL
pnpm --filter @eventflow/shared build
pnpm --filter @eventflow/db exec prisma migrate deploy
pnpm --filter @eventflow/db build
pnpm --filter @eventflow/db db:seed-permissions
```

### 3. Run Local Servers
```bash
# Terminal 1 — API Server (http://localhost:4000)
source .env && pnpm --filter @eventflow/api dev

# Terminal 2 — Web Server (http://localhost:3000)
pnpm --filter @eventflow/web dev
```

### 4. Production Non-AI API Build Verification
```bash
pnpm --filter @eventflow/api build:non-ai
AI_ENABLED=false node apps/api/dist/server.non-ai.mjs
```

---

## 🧪 Testing, Verification & Known Limitations

- **Frontend Checks (`@eventflow/web`):** `pnpm --filter @eventflow/web typecheck` passes cleanly; `pnpm --filter @eventflow/web test` passed **`70` test files / `394` tests** on `2026-11-28`.
- **Non-AI API Guard:** `pnpm --filter @eventflow/api typecheck` passes cleanly; `test/modules/ai-exclusion.non-ai-server.test.ts` passed **`3/3`** assertions verifying `AI_ENABLED=false` behavior.
- **Full API Integration Suite:** Running the complete `@eventflow/api` integration suite (`1,458` static declarations) requires an owner-level, cleanly migrated local PostgreSQL test database (restricted `eventflow_runtime` accounts intentionally block unscoped test setup queries).
- **Documented Free-Tier Hosting Constraints:**
  1. **Ephemeral Render Disk:** Uploaded receipts and generated PDF certificates written to `LocalStorageAdapter` (`.storage/`) do not persist across Render Free container rebuilds/restarts until upgraded to S3/R2 object storage.
  2. **Resend Sandbox Domain:** Until a custom DNS domain is verified in Resend (`EVENTFLOW_EMAIL_FROM`), Resend delivers emails only to the Resend account owner's verified email address.
  3. **Render Cold Starts:** Free-tier backend instances sleep after 15 minutes of inactivity (~30–50s cold wake on first request).

---

## 📚 Documentation & Runbooks

- [`DESIGN.md`](DESIGN.md) — EventFlow Soft Modern Workspace visual specification
- [`AGENTS.md`](AGENTS.md) — Engineering invariants, security tiers & AI freeze agreement
- [`docs/deployment/`](docs/deployment/) — Complete 17-part cloud deployment runbooks (`00`–`16`)
- [`docs/engineering-handbook/`](docs/engineering-handbook/) — Typst/Graphviz technical handbook, ERDs, DFDs, and source inventories

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
