#import "_theme.typ": *
#import "generated/tables.typ": *
#show: handbook-doc.with(
  title: "EventFlow — Software Architecture & System Design Handbook",
  short-title: "EventFlow V3 · Architecture Handbook",
)

#cover-page(
  badge: "SOFTWARE ARCHITECTURE & SYSTEM DESIGN",
  title: "EventFlow",
  subtitle: "Engineering Handbook",
  tagline: "A source-grounded guide to the website-first university event management platform, its security boundaries, workflows, deployment, and verification.",
  edition: "Project Evaluation Edition · v1.0 · 2026-11-28",
  hero-diagram: "/docs/engineering-handbook/diagrams/architecture/arch_04_c4_l2_containers.svg",
  metadata-rows: (
    ([*Repository snapshot*], [0b1518c · main · 2026-11-28]),
    ([*Applications*], [Next.js web and Express API in a pnpm workspace]),
    ([*Database*], [132 Prisma models, 72 enums, 43 migrations]),
    ([*API inventory*], [377 routes: 364 active non-AI, 13 excluded AI]),
    ([*Security*], [128 FORCE RLS tables; 44 permissions; 9 system roles]),
    ([*Companion volume*], [Database Schema, Physical Model & ERD Reference]),
  ),
)

#outline(title: "Contents", depth: 2, indent: 1.2em)
#pagebreak()

= 1. Purpose, Scope & Evidence

This handbook describes EventFlow V3 as implemented in the source snapshot identified on the cover. EventFlow is a website-first, multi-tenant university event management platform. The normal product is a conventional website backed by authenticated REST APIs and deterministic domain services. The AI subsystem is frozen and excluded from the non-AI production server. Inventory counts describe source declarations; they are not proof that every user journey passed live acceptance.

#callout("Status boundary", kind: "warn")[
The repository snapshot includes a live Neon database and a Vercel frontend deployment. The Render API and final same-origin API wiring were pending in the deployment report used for this volume. The full API regression suite had unresolved failures. Treat cloud deployment diagrams as the intended topology until the final hosted acceptance report records passing results.
]

== 1.1 System at a glance

#table(
  columns: (24%, 20%, 56%),
  table.header([*Layer*], [*Technology*], [*Responsibility*]),
  [Web], [Next.js 15 / React 19], [Public discovery, onboarding, role-scoped workspaces and forms.],
  [API], [Express / TypeScript], [Authenticated REST routing, validation and deterministic domain services.],
  [Persistence], [PostgreSQL / Prisma], [Transactional data, tenant isolation, guarded transitions and audit history.],
  [Cloud target], [Vercel + Render + Neon], [Same-origin web proxy, non-AI Docker API and restricted database role.],
  [Frozen subsystem], [AI runtime source], [Preserved in repository and database schema; excluded from non-AI runtime.],
)

#diag-figure("/docs/engineering-handbook/diagrams/architecture/arch_01_problem_to_solution.svg", "", "Problem-to-solution map", scope: "Product motivation", status: "Source-grounded overview", evidence: "DESIGN.md; doc/V3_CAPABILITY_MATRIX.md", max-height: 120mm)

== 1.2 Product surfaces

The public surface covers event discovery, university profiles, participant entry, and institution marketing. The authenticated surface covers events, proposals, approvals, scheduling, logistics, registrations, check-in, tasks, budgets, expenses, judging, certificates, and post-event work. Role-scoped navigation exposes only the actions justified by the authenticated membership and permissions.

#diag-figure("/docs/engineering-handbook/diagrams/architecture/arch_02_product_ecosystem.svg", "", "Product ecosystem and actors", scope: "Current product map", status: "Mixed implementation status", evidence: "apps/web/src/app; apps/api/src/modules", max-height: 120mm)

= 2. System Architecture

== 2.1 Context and trust boundary

The browser communicates with the Next.js web application. Browser API calls use the same-origin path /api and are rewritten to the Express service. The API resolves the session on the server and derives the active user, membership, and university. It never trusts a client-supplied tenant or role for authorization.

#diag-figure("/docs/engineering-handbook/diagrams/architecture/arch_03_c4_l1_context.svg", "", "C4 level 1: system context", scope: "Current architecture", evidence: "apps/web; apps/api; packages/db", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/architecture/arch_04_c4_l2_containers.svg", "", "C4 level 2: deployable containers", scope: "Target cloud topology", status: "Partially deployed", evidence: "Dockerfile; render.yaml; apps/web/next.config.mjs", max-height: 120mm)

== 2.2 Component responsibilities

Web pages and controllers stay thin. Web clients submit validated inputs to REST routes. Express routers validate schemas and call domain services; those services own transactions, authorization, state transitions, and persistence. The database package owns Prisma models, migrations, role configuration, and RLS context helpers.

#diag-figure("/docs/engineering-handbook/diagrams/architecture/arch_05_c4_l3_api_components.svg", "", "API component decomposition", evidence: "apps/api/src/non-ai-server.ts; apps/api/src/modules", max-height: 125mm)
#diag-figure("/docs/engineering-handbook/diagrams/architecture/arch_06_c4_l3_web_components.svg", "", "Web component decomposition", evidence: "apps/web/src/app; apps/web/src/lib", max-height: 125mm)
#diag-figure("/docs/engineering-handbook/diagrams/architecture/arch_07_layered_architecture.svg", "", "Layered call and data boundaries", evidence: "apps/web; apps/api; packages/db", max-height: 115mm)

== 2.3 Request lifecycle

Each protected request is authenticated, bound to a server-issued principal, authorized by policy, and executed under the correct tenant context. Mutations that move guarded statuses record history and outbox events within the transaction. Public discovery uses a restricted public read path and must exclude draft and internal records.

#diag-figure("/docs/engineering-handbook/diagrams/sequence/seq_05_tenant_request_lifecycle.svg", "", "Authenticated tenant request lifecycle", scope: "Protected REST request", evidence: "apps/api/src/core/identity.resolver.ts; packages/db/src/rls.ts", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/data-flow/dfd_01_main_functional.svg", "", "Main functional data flow", scope: "Non-AI website workflows", evidence: "apps/api/src/non-ai-server.ts; apps/web/src/lib", max-height: 120mm)

= 3. Identity, Onboarding & Institutional Access

== 3.1 Account entry

Participants can enter through password, one-time passcode, or Google OAuth when configured. The API issues an HTTP-only session cookie. The browser never creates a role or membership by choosing a visual persona. The production demo switcher is hidden, and production data initialization uses system permissions rather than demo people.

#diag-figure("/docs/engineering-handbook/diagrams/behavioral/beh_01_user_entry_navigation.svg", "", "Entry paths and destination decisions", evidence: "apps/web/src/components/auth; apps/api/src/modules/01-identity", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/sequence/seq_01_register_verify_email.svg", "", "Registration and email verification", evidence: "apps/api/src/modules/01-identity/auth.routes.ts", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/sequence/seq_02_password_login_session.svg", "", "Password login and session creation", evidence: "apps/api/src/modules/01-identity/auth.service.ts", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/sequence/seq_03_google_oauth_oidc.svg", "", "Google OAuth / OIDC flow", status: "Requires hosted client configuration", evidence: "apps/api/src/modules/01-identity/google-oauth.service.ts", max-height: 120mm)

== 3.2 Institution onboarding

An institution applicant submits an application and can save a draft. Platform review is a human governance action. Approved institutions receive their tenant and initial roles through the server. University switching is based on verified memberships, with no client-selected membership identifier accepted as authority.

#diag-figure("/docs/engineering-handbook/diagrams/behavioral/beh_02_onboarding_flowchart.svg", "", "Institution onboarding decision flow", evidence: "apps/api/src/modules/01-identity/institution-application.service.ts", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/behavioral/beh_03_institution_verification_fsm.svg", "", "Institution verification state machine", evidence: "apps/api/src/modules/01-identity/institution-application.service.ts", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/sequence/seq_04_institution_onboarding.svg", "", "Institution onboarding sequence", evidence: "apps/web/src/app/onboarding; apps/api/src/modules/01-identity", max-height: 120mm)

= 4. Core Event Lifecycle & Governance

== 4.1 Event planning and visibility

An organizer drafts an event, configures schedule and sessions, prepares a proposal, and submits it for review. Status transitions are guarded by the domain state machine. Public discovery shows only permitted published records. Calendar conflicts, venue overlap, and academic constraints use deterministic checks.

#diag-figure("/docs/engineering-handbook/diagrams/behavioral/beh_05_event_lifecycle_fsm.svg", "", "Event lifecycle states", evidence: "apps/api/src/core/state-machines.ts; apps/api/src/modules/03-events", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/behavioral/beh_07_public_visibility_tree.svg", "", "Public event visibility rules", evidence: "apps/api/src/modules/00-public/public.service.ts", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/data-flow/dfd_03_events_governance.svg", "", "Event and governance data flow", evidence: "apps/api/src/modules/03-events; apps/api/src/modules/04-governance", max-height: 120mm)

== 4.2 Proposals and approval policy

Policies choose reviewers by subject and monetary threshold. A proposal is not approved because an organizer submitted it. Review steps and decisions remain attributable to authorized humans. Shared resource commitments and financial approvals preserve confirmation and audit requirements.

#diag-figure("/docs/engineering-handbook/diagrams/behavioral/beh_06_proposal_lifecycle_fsm.svg", "", "Proposal lifecycle states", evidence: "apps/api/src/modules/04-governance/governance.service.ts", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/sequence/seq_06_proposal_governance_approval.svg", "", "Proposal submission and approval sequence", evidence: "apps/api/src/modules/04-governance", max-height: 120mm)

= 5. Registration, Ticketing & Attendance

The event registration path validates the configured form, capacity, eligibility, and status. A confirmed registration may receive a ticket and QR pass. Once capacity is exhausted, the waitlist records queue order and promotion remains a server transaction. Gate check-in validates the ticket and session before recording attendance.

#diag-figure("/docs/engineering-handbook/diagrams/behavioral/beh_08_registration_waitlist_fsm.svg", "", "Registration and waitlist states", evidence: "apps/api/src/modules/08-registration", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/behavioral/beh_09_waitlist_promotion_flow.svg", "", "Capacity release and waitlist promotion", evidence: "apps/api/src/modules/08-registration/waitlist.routes.ts", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/sequence/seq_07_concurrent_registration_lock.svg", "", "Concurrent seat reservation", evidence: "apps/api/src/modules/08-registration", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/sequence/seq_08_qr_ticket_checkin.svg", "", "QR ticket check-in", evidence: "apps/api/src/modules/08-registration/attendance.routes.ts", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/data-flow/dfd_04_registration_attendance_certs.svg", "", "Registration through certificates", evidence: "apps/api/src/modules/08-registration; apps/api/src/modules/12-post-event", max-height: 120mm)

= 6. Operations, Finance & Post-Event Work

Teams assign work and volunteers. Task dependencies, readiness lists, and incidents document operational state. Budgets and expenses use integer paise and institutional approvals. Judging separates assignments, rubrics, scoring, and published results. Certificates include verifiable identifiers and public verification routes.

#diag-figure("/docs/engineering-handbook/diagrams/behavioral/beh_11_task_expense_incident_fsm.svg", "", "Operational and finance state machines", evidence: "apps/api/src/modules/05-teams; apps/api/src/modules/06-finance; apps/api/src/modules/10-liveops", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/behavioral/beh_10_attendance_decision_tree.svg", "", "Attendance decision tree", evidence: "apps/api/src/modules/08-registration/attendance.routes.ts", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/sequence/seq_09_certificate_issue_verify.svg", "", "Certificate issue and public verification", evidence: "apps/api/src/modules/12-post-event/certificate.service.ts", max-height: 120mm)

= 7. Persistence & Data Contracts

The companion Database Schema and ERD Reference contains the complete 132-model data dictionary, 72 enum definitions, 43 migrations, 19 ERDs, and net active RLS policy inventory. This volume explains their architectural role. Data is partitioned by university where a table has a tenant key; child tables inherit scope through parent relationships and RLS predicates. Four global bootstrap and catalog tables remain outside tenant RLS.

#diag-figure("/docs/engineering-handbook/diagrams/database/erd_01_conceptual_overview.svg", "", "Conceptual data model", scope: "132-model repository schema", evidence: "packages/db/prisma/schema.prisma; companion database reference", max-height: 120mm)

== 7.1 Monetary and concurrency rules

Amounts are stored as integer minor units, avoiding floating-point accounting drift. Venue bookings use a PostgreSQL exclusion constraint for overlapping confirmed intervals. Registrations rely on row-level locking and transactional capacity checks. Guarded status changes write history and outbox records in the same transaction.

#callout("Database authority", kind: "security")[
The Next.js browser and the AI model never execute Prisma mutations directly. Domain services own database access. Runtime PostgreSQL credentials must use a restricted role with no superuser or BYPASSRLS privileges.
]

= 8. Security & Isolation

== 8.1 Authorization model

The API resolves a SessionPrincipal from the session. Permissions apply to the verified membership and university. Tenant context is set inside PostgreSQL transactions; RLS provides a second isolation boundary. Platform-only institution review is separate from ordinary university membership.

#role-permission-matrix
#diag-figure("/docs/engineering-handbook/diagrams/security/sec_01_rbac_hierarchy.svg", "", "Role and permission hierarchy", evidence: "packages/db/src/role-configs.ts; apps/api/src/core/policy-engine.ts", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/security/sec_02_tenant_isolation_layers.svg", "", "Defense-in-depth tenant isolation", evidence: "packages/db/src/rls.ts; packages/db/prisma/migrations", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/security/sec_06_rls_context_switch.svg", "", "Restricted database role context switch", evidence: "packages/db/src/rls.ts", max-height: 120mm)

== 8.2 Threats and trust boundaries

Authorization failures return explicit denial states. File access checks scope before issuing a signed capability. Session cookies are HTTP-only and secure in production. Origin checks and trust proxy settings must match the hosted reverse proxy. Third-party OAuth and email credentials remain server-side.

#diag-figure("/docs/engineering-handbook/diagrams/security/sec_04_trust_boundaries.svg", "", "Security trust boundaries", evidence: "apps/api/src/non-ai-server.ts; apps/web/next.config.mjs", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/security/sec_05_stride_threat_model.svg", "", "STRIDE threat model summary", evidence: "apps/api/src/core; docs/deployment/12-security-verification.md", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/behavioral/beh_12_file_upload_download_flow.svg", "", "File authorization flow", evidence: "apps/api/src/modules/14-infra", max-height: 120mm)

= 9. REST Interface

The route inventory identifies 377 unique endpoints in the source snapshot: 364 active conventional routes and 13 frozen AI endpoints excluded from the non-AI server. Authentication, public discovery, event planning, approval decisions, registration, attendance, finance, logistics, and certificates are served through REST. Counts describe registration in source, not live acceptance.

#api-module-summary-table

== 9.1 Endpoint catalogue

The following catalogue is generated from the repository route inventory. The HTTP method, path, module, and hosted status come from the same analysis data used to generate the figures.

#complete-api-index-table

= 10. Deployment Topology & Release State

== 10.1 Local and target cloud topology

Local development uses Docker PostgreSQL and the pnpm workspace. The target cloud arrangement uses Vercel for the website, Render for the Docker API, and Neon for PostgreSQL. The production API uses the dedicated non-AI bundle and verifies the restricted database role at startup. The browser uses a same-origin API rewrite to retain first-party cookie behavior.

#diag-figure("/docs/engineering-handbook/diagrams/deployment/dep_01_local_docker.svg", "", "Local development deployment", evidence: "docker-compose.yml; package.json", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/deployment/dep_02_cloud_production_c4.svg", "", "Target cloud deployment", status: "Partially deployed at snapshot", evidence: "Dockerfile; render.yaml; docs/deployment/16-final-deployment-report.md", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/deployment/dep_03_same_origin_proxy.svg", "", "Same-origin browser to API path", status: "Requires final Render URL wiring", evidence: "apps/web/next.config.mjs; apps/web/src/lib/api-base.ts", max-height: 120mm)

== 10.2 Deployment gates

The release sequence is: migrate the Neon schema with the owner connection; seed only system permissions; provision and verify a restricted runtime role; configure Render secrets; point Vercel API rewrites to Render; configure Google OAuth and email delivery; then run hosted acceptance tests. Demo personas and AI provider keys are not part of the production seed or runtime. Render's local container storage is ephemeral, so durable uploaded files need a separate storage adapter before production retention guarantees can be made.

#callout("Release classification", kind: "warn")[
The Vercel frontend and Neon database existing does not establish an end-to-end production release. The Render API, OAuth, email, and live workflow checks must pass before advertising the platform as production ready.
]

= 11. Frozen AI Subsystem

The AI architecture, specialist tools, prompts, conversation and confirmation infrastructure, database models, migrations, and tests are preserved for future development. Normal website routes run without an LLM key or inference process. The dedicated production build excludes AI runtime imports and returns AI_SUBSYSTEM_DISABLED for AI API routes. The chat page remains in source but is hidden from normal navigation and redirected when the web AI flag is false.

#diag-figure("/docs/engineering-handbook/diagrams/ai-frozen/ai_01_component_architecture.svg", "", "Preserved AI component architecture", scope: "Frozen source only", status: "Excluded from non-AI runtime", evidence: "apps/api/src/core; apps/api/src/specialists", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/deployment/dep_04_ai_exclusion_boundary.svg", "", "AI exclusion at build and route boundaries", scope: "Non-AI production bundle", evidence: "apps/api/scripts/build-non-ai.mjs; apps/api/src/non-ai-server.ts", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/ai-frozen/ai_03_tool_registry_gap.svg", "", "Registered tools versus specialist plans", scope: "Frozen implementation inventory", evidence: "docs/engineering-handbook/analysis/ai-inventory.json", max-height: 120mm)
#specialist-coverage-table

= 12. Verification, Risks & Decisions

== 12.1 What the evidence shows

Static inventory found 239 test files and 1,978 test declarations, including 283 declarations in preserved AI suites. Observed local web verification passed 70 test files and 394 test cases. The non-AI bundle built, and local production-mode smoke checks showed healthy API and disabled AI routes. The full API suite remained red on a migrated seeded local database, including governance and resource route failures and test fixture interference. These results must not be generalized to live hosted acceptance.

#test-summary-table
#diag-figure("/docs/engineering-handbook/diagrams/architecture/arch_09_test_pyramid.svg", "", "Verification levels", evidence: "apps/api/test; apps/web/test; tests/e2e", max-height: 120mm)
#diag-figure("/docs/engineering-handbook/diagrams/architecture/arch_10_testing_arch.svg", "", "Test architecture and evidence boundaries", evidence: "apps/api/vitest.config.ts; apps/web/vitest.config.ts; playwright.config.ts", max-height: 120mm)

== 12.2 Engineering decisions

#adr-box("ADR-01", "Website-first runtime", "Active", [The SaaS must operate without inference availability.], [Use REST plus deterministic domain services for normal workflows.], [Keep frozen AI as preserved source for future work.], [Independent operation, with a separate dormant AI code path.], "AGENTS.md; apps/api/src/server.non-ai.ts")
#adr-box("ADR-02", "Server-authenticated tenant context", "Active", [The browser can be modified by a user.], [Resolve user and university from SessionPrincipal on the server and apply PostgreSQL RLS.], [Client-supplied tenant identifiers.], [More transaction and role complexity, with stronger isolation.], "apps/api/src/core/identity.resolver.ts; packages/db/src/rls.ts")
#adr-box("ADR-03", "Same-origin API proxy", "Target", [Cross-site cookies can fail or be restricted.], [Rewrite browser /api calls through Next.js to Render.], [Direct browser calls to the Render origin.], [First-party cookies, but correct API URL wiring is required at build and deploy time.], "apps/web/next.config.mjs; docs/deployment/09-vercel-frontend.md")
#adr-box("ADR-04", "Separated migration and runtime roles", "Active", [A schema owner should not serve web requests.], [Use an owner connection for migrations and a restricted login for the application.], [Run the API with the database owner.], [Additional credential provisioning, with startup role checks and RLS enforcement.], "docs/deployment/06-neon-postgresql.md; apps/api/src/non-ai-server.ts")

== 12.3 Repository trace

The commit table and diagrams are keyed to snapshot 0b1518c. Later changes require regeneration and a new snapshot label. The companion database PDF is the authoritative field-level reference for the same snapshot.

#git-commit-table

= Appendix A. Environment Variable Index

This is a source-reference inventory, not a list of values. The production target should receive only the non-AI configuration and secrets it needs. Never publish database URLs, session secrets, OAuth secrets, or email provider keys in this volume.

#env-vars-table

= Appendix B. Source References

- Repository architecture rules: AGENTS.md and the four files under .agent/rules.
- Visual system: DESIGN.md and apps/web/src/styles/eventflow-v3-tokens.css.
- Capability map and roadmap: doc/V3_CAPABILITY_MATRIX.md and doc/EVENTFLOW_V3_WEBSITE_ROADMAP.md.
- Source inventories: docs/engineering-handbook/analysis.
- API and web implementations: apps/api/src and apps/web/src.
- Database model and migrations: packages/db/prisma.
- Deployment runbooks: docs/deployment/00 through 16.
- Detailed model reference: EventFlow Database Schema and ERD Reference, companion PDF.
