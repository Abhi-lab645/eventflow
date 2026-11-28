#!/usr/bin/env python3
"""
Deterministic Architecture, Behavioral, State Machine, Security, Deployment,
and Frozen-AI Diagram Generator for EventFlow V3 (Graphviz DOT -> SVG).
Every entity, state transition, permission, and port matches the inspected codebase.
"""
import os
import subprocess

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
DIAGRAMS_ROOT = os.path.join(REPO_ROOT, "docs/engineering-handbook/diagrams")
DOT_BIN = "/opt/homebrew/bin/dot"

DIAGRAMS = {}

def add(cat, name, dot):
    DIAGRAMS[f"{cat}/{name}"] = dot

HEADER = '  graph [bgcolor="#FFFFFF", fontname="Helvetica", pad="0.25", splines=polyline];\n  node [fontname="Helvetica", fontsize=9.5, shape=box, style="rounded,filled", margin="0.16,0.1"];\n  edge [fontname="Helvetica", fontsize=8, color="#64748B", fontcolor="#475569"];\n'

# =============================================================
# ARCHITECTURE (10)
# =============================================================

add("architecture", "arch_01_problem_to_solution", f'''digraph arch_01 {{
  rankdir=LR; nodesep=0.3; ranksep=0.7;
  labelloc="t"; label=<<b>Figure 1.1 — Collegiate Event Pain Points to EventFlow Architectural Solutions</b><br/><font point-size="9" color="#64748B">As-Built Capability Mapping Across 16 Backend Modules</font>>;
{HEADER}
  subgraph cluster_prob {{
    label="Fragmented Campus Legacy Process"; style="dashed"; color="#B91C1C"; bgcolor="#FEF8F8";
    P1 [label="Siloed Spreadsheets &amp;\nMessaging Chats", fillcolor="#F8E7E7", color="#B91C1C"];
    P2 [label="Manual Paper Approval\nSignatures (Weeks Delay)", fillcolor="#F8E7E7", color="#B91C1C"];
    P3 [label="Double-Booked Venues &\nEquipment Collisions", fillcolor="#F8E7E7", color="#B91C1C"];
    P4 [label="Oversold Seats &amp;\nForged PDF Passes", fillcolor="#F8E7E7", color="#B91C1C"];
    P5 [label="Unaudited Cash Advances\n&amp; Manual Certificates", fillcolor="#F8E7E7", color="#B91C1C"];
  }}
  subgraph cluster_sol {{
    label="EventFlow V3 Deterministic Platform"; style="solid"; color="#176B63"; bgcolor="#F7FBF9";
    S1 [label="Multi-Tenant PG Workspace\n(128 RLS-Protected Tables)", fillcolor="#E7F1EA", color="#176B63"];
    S2 [label="Policy-Matched Multi-Stage\nGovernance &amp; SoD Guard", fillcolor="#E7F1EA", color="#176B63"];
    S3 [label="PostgreSQL GiST Overlap\nExclusion Constraint (0017)", fillcolor="#F4EBD9", color="#9A680C"];
    S4 [label="FOR UPDATE Capacity Lock +\nHMAC-SHA256 Signed QR", fillcolor="#E8EEF6", color="#315A91"];
    S5 [label="Ledger &amp; Settlement Seal +\npdf-lib Verifiable Certs", fillcolor="#F4EBD9", color="#9A680C"];
  }}
  P1 -> S1 [label="unifies"];
  P2 -> S2 [label="automates"];
  P3 -> S3 [label="eliminates"];
  P4 -> S4 [label="enforces"];
  P5 -> S5 [label="reconciles"];
}}''')

add("architecture", "arch_02_product_ecosystem", f'''digraph arch_02 {{
  rankdir=TB; nodesep=0.45; ranksep=0.55;
  labelloc="t"; label=<<b>Figure 3.1 — EventFlow V3 Product Ecosystem &amp; Scope Boundaries</b><br/><font point-size="9" color="#64748B">Four Delivered Experiences vs Excluded/Frozen Scope</font>>;
{HEADER}
  subgraph cluster_live {{
    label="Active Delivered Website Experiences (@eventflow/web + @eventflow/api)"; style="solid"; color="#176B63"; bgcolor="#F8FCFA";
    E1 [label=<<b>Experience 1: Product Website</b><br/><font point-size="8">/ , /for-institutions<br/>Marketing &amp; Capabilities</font>>, fillcolor="#E8EEF6", color="#315A91"];
    E2 [label=<<b>Experience 2: Entry &amp; Onboarding</b><br/><font point-size="8">/management, /login, /register,<br/>/onboarding/institution</font>>, fillcolor="#E8EEF6", color="#315A91"];
    E3 [label=<<b>Experience 3: Management App</b><br/><font point-size="8">/dashboard, /events, /approvals,<br/>/venues, /budgets, /platform-admin</font>>, fillcolor="#E7F1EA", color="#176B63"];
    E4 [label=<<b>Experience 4: EventFlow Discover</b><br/><font point-size="8">/discover, /universities,<br/>/join-event, /verify/certificate</font>>, fillcolor="#F4EBD9", color="#9A680C"];
  }}
  subgraph cluster_excl {{
    label="Explicitly Excluded / Frozen Scope"; style="dashed"; color="#6B5B95"; bgcolor="#F9F8FC";
    X1 [label=<<b>AI Copilot (/chat) [FROZEN]</b><br/><font point-size="8">HTTP 307 / 404 in hosted mode<br/>Preserved in repo; not deployed</font>>, fillcolor="#F0EEF5", color="#6B5B95", style="rounded,filled,dashed"];
    X2 [label=<<b>Independent College Builders</b><br/><font point-size="8">EventFlow Campus excluded<br/>from target architecture</font>>, fillcolor="#EEEEEE", color="#64748B", style="rounded,filled,dashed"];
    X3 [label=<<b>EventFlow Connect [PLANNED]</b><br/><font point-size="8">Unstop / Devfolio / Sheets sync<br/>Future post-V3 scope</font>>, fillcolor="#EEEEEE", color="#64748B", style="rounded,filled,dashed"];
  }}
  Core [label=<<b>Shared Multi-Tenant Backend Core</b><br/><font point-size="8">non-ai-server.ts (364 Active Endpoints) + Neon PostgreSQL 16 (132 Tables, RLS)</font>>, fillcolor="#F4EBD9", color="#9A680C"];
  E1 -> E2 [label="Join / Sign In"];
  E2 -> E3 [label="Provisioned Member"];
  E1 -> E4 [label="Explore Events"];
  E3 -> Core [label="Tenant-Scoped API"];
  E4 -> Core [label="withPublicDiscoveryContext"];
  Core -> X1 [label="disabled via AI_ENABLED=false", style="dashed"];
}}''')

add("architecture", "arch_03_c4_l1_context", f'''digraph arch_03 {{
  rankdir=TB; nodesep=0.4; ranksep=0.6;
  labelloc="t"; label=<<b>Figure 6.1 — C4 Level 1: EventFlow System Context Diagram</b><br/><font point-size="9" color="#64748B">Current Non-AI Platform Context (Zero Production Dependency on LLM Providers)</font>>;
{HEADER}
  subgraph cluster_actors {{
    label="System Users & Stakeholders"; style="dashed"; color="#94A3B8"; bgcolor="#FAFAFA";
    Vis [label="Public Visitor / Student\n[Person]\nDiscovers public events,\nverifies certificates", fillcolor="#E8EEF6", color="#315A91"];
    Org [label="Organizer / Club Lead\n[Person]\nManages events, forms,\nbudgets, teams & tickets", fillcolor="#E8EEF6", color="#315A91"];
    Gov [label="HOD / Dean / Finance\n[Person]\nDecides approvals,\nbudgets & settlements", fillcolor="#E8EEF6", color="#315A91"];
    Plat [label="Platform Admin\n[Person]\nReviews institution apps\n(isSuperadmin)", fillcolor="#F8E7E7", color="#B91C1C"];
  }}
  EF [label=<<b>EventFlow V3 Platform [Software System]</b><br/><font point-size="8">Multi-tenant university SaaS (Next.js + Express + PG RLS)<br/>Deterministic REST APIs; AI_ENABLED=false</font>>, fillcolor="#176B63", fontcolor="#FFFFFF", color="#10483F"];
  subgraph cluster_ext {{
    label="External Systems & Dependencies"; style="dashed"; color="#94A3B8"; bgcolor="#FAFAFA";
    Google [label="Google OAuth 2.0 / OIDC\n[External IdP]\naccounts.google.com PKCE", fillcolor="#EEEEEE", color="#475569"];
    Resend [label="Resend Email API\n[External HTTPS]\nVerification & Login OTP", fillcolor="#EEEEEE", color="#475569"];
    LLM [label="Ollama / Gemini / OpenRouter\n[FROZEN / NOT CONNECTED]\nExcluded from cloud runtime", fillcolor="#F0EEF5", color="#6B5B95", style="rounded,filled,dashed"];
  }}
  Vis -> EF [label="HTTPS /discover, register"];
  Org -> EF [label="HTTPS /events, /proposals"];
  Gov -> EF [label="HTTPS /approvals, /finance"];
  Plat -> EF [label="HTTPS /platform-admin"];
  EF -> Google [label="OIDC Auth Code + ID Token"];
  EF -> Resend [label="POST /emails"];
  EF -> LLM [label="excluded (AI_ENABLED=false)", style="dashed"];
}}''')

add("architecture", "arch_04_c4_l2_containers", f'''digraph arch_04 {{
  rankdir=TB; nodesep=0.45; ranksep=0.6;
  labelloc="t"; label=<<b>Figure 6.2 — C4 Level 2: Container Architecture Diagram</b><br/><font point-size="9" color="#64748B">Deployable Runnables &amp; Data Stores (Note: C4 Containers = Deployable Units, Not Exclusively Docker)</font>>;
{HEADER}
  Browser [label="Web Browser\n[HTTPS Client]\nFirst-party session_token cookie", fillcolor="#E8EEF6", color="#315A91"];
  Web [label=<<b>Web Application (@eventflow/web)</b><br/><font point-size="8">[Container: Next.js 15.1.7 / Vercel Hobby]<br/>136 App Router pages, same-origin /api/* proxy,<br/>middleware.ts (/chat -&gt; 307 /dashboard)</font>>, fillcolor="#E8EEF6", color="#315A91"];
  Api [label=<<b>Non-AI API Server (@eventflow/api)</b><br/><font point-size="8">[Container: Express 4.21.2 / Render Docker Free]<br/>server.non-ai.mjs (132 bundled files)<br/>364 active routes + 13 404 AI stubs</font>>, fillcolor="#E7F1EA", color="#176B63"];
  Db [label=<<b>Relational Database (@eventflow/db)</b><br/><font point-size="8">[Data Store: Neon / PG 16-17 + btree_gist]<br/>132 tables, 43 migrations, 128 RLS tables<br/>eventflow_runtime -&gt; eventflow_app</font>>, fillcolor="#F4EBD9", color="#9A680C"];
  Disk [label=<<b>Container Filesystem Storage</b><br/><font point-size="8">[LocalStorageAdapter: .storage/]<br/>Receipts &amp; PDFs (Ephemeral on Free Render)</font>>, fillcolor="#EEEEEE", color="#475569"];
  Ext [label="External APIs\n[Google OIDC + Resend HTTPS]\nAuth & OTP delivery", fillcolor="#EEEEEE", color="#475569"];
  Redis [label="Redis 7 Alpine [Local Compose Only]\nNot provisioned or imported by API in prod", fillcolor="#F5F5F5", color="#94A3B8", style="rounded,filled,dashed"];

  Browser -> Web [label="HTTPS (:443)"];
  Web -> Api [label="/api/* rewrite (HTTPS JSON &amp; SSE)"];
  Api -> Db [label="Prisma $transaction + SET LOCAL ROLE"];
  Api -> Disk [label="HMAC capability read/write"];
  Api -> Ext [label="PKCE OIDC &amp; Email API"];
  Api -> Redis [label="unused in v3 non-ai", style="dashed"];
}}''')

add("architecture", "arch_05_c4_l3_api_components", f'''digraph arch_05 {{
  rankdir=LR; nodesep=0.25; ranksep=0.55;
  labelloc="t"; label=<<b>Figure 7.1 — C4 Level 3: Backend Express Component Architecture</b><br/><font point-size="9" color="#64748B">Verified Composition in apps/api/src/non-ai-server.ts vs Excluded Frozen AI Modules</font>>;
{HEADER}
  subgraph cluster_pipe {{
    label="Transport & Security Core"; style="solid"; color="#176B63"; bgcolor="#F7FBF9";
    HTTP [label="Trust Proxy, Helmet-like Headers,\nCORS & Correlation ID", fillcolor="#E7F1EA", color="#176B63"];
    ORIG [label="requireTrustedMutationOrigin\n(Origin / Referer CSRF Guard)", fillcolor="#F8E7E7", color="#B91C1C"];
    ID [label="IdentityResolver\n(SessionPrincipal + Grants)", fillcolor="#E7F1EA", color="#176B63"];
    POL [label="PolicyEngine (8-Step Check)\n& StateMachineGuard", fillcolor="#F8E7E7", color="#B91C1C"];
    RLS [label="withTenantContext / withUserContext\n(@eventflow/db RLS Helpers)", fillcolor="#F4EBD9", color="#9A680C"];
  }}
  subgraph cluster_mods {{
    label="Active Non-AI Domain Modules (15)"; style="solid"; color="#315A91"; bgcolor="#F8FAFC";
    M00 [label="00 Public Discover", fillcolor="#E8EEF6", color="#315A91"];
    M01 [label="01 Identity, OAuth &amp;\nInstitution Onboarding", fillcolor="#E8EEF6", color="#315A91"];
    M02 [label="02 Organization &amp;\n04 Dashboard", fillcolor="#E8EEF6", color="#315A91"];
    M03 [label="03 Events, Calendar &\nProposals", fillcolor="#E8EEF6", color="#315A91"];
    M04 [label="04 Governance &\nMulti-Stage Approvals", fillcolor="#E8EEF6", color="#315A91"];
    M05 [label="05 Teams &amp; Kanban\n06 Budgets &amp; Expenses", fillcolor="#E8EEF6", color="#315A91"];
    M07 [label="07 Venues &amp; Resources\n08 Reg, Tickets, Waitlist, Att", fillcolor="#E8EEF6", color="#315A91"];
    M09 [label="09 Comms/SSE  10 LiveOps\n11 Judging   12 Certs/Post-Event\n14 Signed Files", fillcolor="#E8EEF6", color="#315A91"];
  }}
  M13 [label="13-agent &amp; specialists/*\n[FROZEN — Excluded by build-non-ai.mjs]\nReturns 404 AI_SUBSYSTEM_DISABLED", fillcolor="#F0EEF5", color="#6B5B95", style="rounded,filled,dashed"];
  HTTP -> ORIG -> ID -> POL -> M03 -> RLS;
  ID -> M01; ID -> M04; ID -> M05; ID -> M07; ID -> M09;
  M00 -> RLS [label="withPublicDiscovery"];
  HTTP -> M13 [label="stubbed 404", style="dashed"];
}}''')

add("architecture", "arch_06_c4_l3_web_components", f'''digraph arch_06 {{
  rankdir=TB; nodesep=0.35; ranksep=0.55;
  labelloc="t"; label=<<b>Figure 9.1 — C4 Level 3: Frontend Next.js 15 Application Architecture</b><br/><font point-size="9" color="#64748B">apps/web/src/ — Soft Modern Workspace Tokens, Auth Context, Same-Origin /api/* Rewrite</font>>;
{HEADER}
  MW [label="middleware.ts\nBlocks /chat* -&gt; 307 /dashboard\nwhen NEXT_PUBLIC_AI_ENABLED=false", fillcolor="#F8E7E7", color="#B91C1C"];
  subgraph cluster_routes {{
    label="App Router Pages (136 page.tsx routes)"; style="solid"; color="#315A91"; bgcolor="#F8FAFC";
    R_PUB [label="Marketing &amp; Discover\n/, /discover, /universities,\n/verify/certificate/[credential]", fillcolor="#E8EEF6", color="#315A91"];
    R_AUTH [label="Auth &amp; Onboarding\n/management, /login, /register,\n/onboarding/institution/[stage]", fillcolor="#E8EEF6", color="#315A91"];
    R_APP [label="Institutional Workspace\n/dashboard, /events/[id]/*,\n/approvals, /venues, /budgets", fillcolor="#E7F1EA", color="#176B63"];
    R_CHAT [label="/chat [Preserved Frozen Route]\nUnreachable behind middleware", fillcolor="#F0EEF5", color="#6B5B95", style="rounded,filled,dashed"];
  }}
  SH [label="Shared Providers &amp; Design System\nAuthContext (useAuth.ts), WorkspaceShell,\neventflow-v3-tokens.css (Light Only #176B63)", fillcolor="#F5F5F5", color="#475569"];
  CLI [label="Domain API Clients + lib/api-base.ts\nSame-origin '' base -&gt; /api/* rewrite", fillcolor="#E7F1EA", color="#176B63"];
  PRX [label="next.config.mjs rewrites()\n/api/:path* -&gt; $API_URL/api/:path*", fillcolor="#EEEEEE", color="#475569"];

  MW -> R_APP; MW -> R_CHAT [style="dashed"];
  R_PUB -> SH; R_AUTH -> SH; R_APP -> SH;
  SH -> CLI -> PRX;
}}''')

add("architecture", "arch_07_layered_architecture", f'''digraph arch_07 {{
  rankdir=TB; nodesep=0.2; ranksep=0.38;
  labelloc="t"; label=<<b>Figure 8.1 — Monorepo 5-Layer Architecture &amp; Dependency Direction</b><br/><font point-size="9" color="#64748B">Verified Workspace Topology: apps/web + apps/api -&gt; packages/shared + packages/db</font>>;
{HEADER}
  L1 [label=<<b>Layer 1: Presentation (@eventflow/web)</b><br/><font point-size="8">Next.js 15 App Router, React 19, Tailwind CSS, Radix UI, Lucide Icons (136 pages, 130 components)</font>>, fillcolor="#E8EEF6", color="#315A91", width=6.8];
  L2 [label=<<b>Layer 2: HTTP Transport &amp; Validation (@eventflow/api routers)</b><br/><font point-size="8">Express 4.21, CORS, cookie-parser, pino-http, Origin guard, Zod schema parsing (364 active endpoints)</font>>, fillcolor="#E7F1EA", color="#176B63", width=6.8];
  L3 [label=<<b>Layer 3: Security, Governance &amp; State Core (apps/api/src/core)</b><br/><font point-size="8">IdentityResolver, PolicyEngine (T0-T3), StateMachineGuard (13 machines), AuditService, Idempotency</font>>, fillcolor="#F8E7E7", color="#B91C1C", width=6.8];
  L4 [label=<<b>Layer 4: Deterministic Domain Services (apps/api/src/modules/00..12,14)</b><br/><font point-size="8">AuthService, GoogleOAuthService, EventService, GovernanceService, VenueService, RegistrationService, Ticket/Cert</font>>, fillcolor="#E7F1EA", color="#176B63", width=6.8];
  L5 [label=<<b>Layer 5: Shared Contracts &amp; RLS Data Access (@eventflow/shared + @eventflow/db)</b><br/><font point-size="8">Prisma 6 Client (132 models, 72 enums), withTenantContext/SET LOCAL ROLE eventflow_app, 43 PG Migrations</font>>, fillcolor="#F4EBD9", color="#9A680C", width=6.8];
  L1 -> L2 -> L3 -> L4 -> L5;
}}''')

add("architecture", "arch_08_milestone_timeline", f'''digraph arch_08 {{
  rankdir=LR; nodesep=0.3; ranksep=0.45;
  labelloc="t"; label=<<b>Figure 2.1 — Verified Repository Evolution Timeline (Git Commits 1cc6eae .. 0b1518c)</b><br/><font point-size="9" color="#64748B">Reconstructed Strictly from Actual Git History &amp; Migration Sequence (Nov 2026)</font>>;
{HEADER}
  T1 [label=<<b>Phase A: Foundation &amp; AI</b><br/><font point-size="8">Nov 13-16, 2026 | M0001-0010<br/>PG RLS roles, Core Identity,<br/>AgentRuntime &amp; 24 AI tools</font>>, fillcolor="#F0EEF5", color="#6B5B95"];
  T2 [label=<<b>Phase B: AI Freeze Pivot</b><br/><font point-size="8">Nov 16 (8d3630c) | AGENTS.md<br/>Website-First V3 Decision;<br/>Freeze AI, hide /chat nav</font>>, fillcolor="#F8E7E7", color="#B91C1C"];
  T3 [label=<<b>Phase C: Domain SaaS</b><br/><font point-size="8">Nov 16-19 (c3648d8..1e51e66)<br/>Prompts 69-85: Calendar, Proposals,<br/>Venues, Finance, QR, Judging, Certs</font>>, fillcolor="#E7F1EA", color="#176B63"];
  T4 [label=<<b>Phase D: Hardening &amp; OAuth</b><br/><font point-size="8">Nov 19-27 (f046638..25c9c69)<br/>Prompt 86 Audit, Google OIDC PKCE,<br/>Institution Onboarding (M0031-0043)</font>>, fillcolor="#E8EEF6", color="#315A91"];
  T5 [label=<<b>Phase E: Non-AI Cloud</b><br/><font point-size="8">Nov 28 (be4cdb8..0b1518c)<br/>server.non-ai.mjs, Neon, Render,<br/>Vercel, Demo Persona Stripping</font>>, fillcolor="#F4EBD9", color="#9A680C"];
  T1 -> T2 -> T3 -> T4 -> T5;
}}''')

add("architecture", "arch_09_test_pyramid", f'''digraph arch_09 {{
  rankdir=TB; nodesep=0.2; ranksep=0.35;
  labelloc="t"; label=<<b>Figure 28.1 — Verification Test Pyramid (239 Test Files / 1,978 Static Test Declarations)</b><br/><font point-size="9" color="#64748B">Measured Across apps/api/test &amp; apps/web/test at Commit 0b1518c</font>>;
{HEADER}
  E2E [label="Hosted Smoke &amp; Browser Verification (Manual / Scripted Chromium 390/1440px)\nLogin, OAuth Redirect, Discover Catalog, /chat -&gt; 307", fillcolor="#F4EBD9", color="#9A680C", width=3.8];
  WEB [label="Web UI &amp; Client Tests (@eventflow/web — Vitest + React Testing Library)\n70 files / 394 runtime assertions PASSED (2026-11-28)", fillcolor="#E8EEF6", color="#315A91", width=5.0];
  API [label="API Domain, Auth, RLS Isolation &amp; Concurrency (@eventflow/api — Vitest + Supertest)\nNon-AI Server Exclusion (3/3 passed) + Full PG Integration Suites (Owner DB required)", fillcolor="#E7F1EA", color="#176B63", width=6.2];
  AIF [label="Frozen AI Suites (agent-runtime, intent-router, memory, ollama benchmark)\n283 test declarations preserved intact; not executed for cloud deploy", fillcolor="#F0EEF5", color="#6B5B95", style="rounded,filled,dashed", width=6.2];
  E2E -> WEB -> API -> AIF [style="invis"];
}}''')

add("architecture", "arch_10_testing_arch", f'''digraph arch_10 {{
  rankdir=LR; nodesep=0.35; ranksep=0.55;
  labelloc="t"; label=<<b>Figure 28.2 — Test Execution &amp; Restricted Runtime Isolation Architecture</b><br/><font point-size="9" color="#64748B">Explaining Web jsdom Mocks vs Restricted-Role DB Integration Tests</font>>;
{HEADER}
  WV [label="Vitest (@eventflow/web)\njsdom + Testing Library\n70 files / 394 tests (PASS)", fillcolor="#E8EEF6", color="#315A91"];
  AV_N [label="Vitest Non-AI Guard\nai-exclusion.non-ai-server.test.ts\n3 tests (PASS without DB)", fillcolor="#E7F1EA", color="#176B63"];
  AV_I [label="Vitest API Integration Suites\nSupertest + Real PG RLS\nTests cross-tenant 403/42501", fillcolor="#F8E7E7", color="#B91C1C"];
  DB_O [label="Local PG (Owner / Migrated DB)\nRequired for test setup\nseed &amp; cleanup", fillcolor="#F4EBD9", color="#9A680C"];
  DB_R [label="Restricted Runtime DB\n(eventflow_runtime)\nBlocks unscoped setup SQL!", fillcolor="#F8E7E7", color="#B91C1C"];
  AV_I -> DB_O [label="passes when clean &amp; seeded"];
  AV_I -> DB_R [label="fails without fixture bypass", style="dashed"];
}}''')

# =============================================================
# BEHAVIORAL & STATE MACHINES (12)
# =============================================================

add("behavioral", "beh_01_user_entry_navigation", f'''digraph beh_01 {{
  rankdir=TB; nodesep=0.3; ranksep=0.5;
  labelloc="t"; label=<<b>Figure 3.2 — Four-Experience Entry &amp; Post-Auth Navigation Flow</b><br/><font point-size="9" color="#64748B">Verified in apps/web/src/app/management, /login, /onboarding, /discover</font>>;
{HEADER}
  Home [label="Product Landing (/)", fillcolor="#E8EEF6", color="#315A91"];
  Portal [label="Management Portal (/management)\nSelect Join vs Sign In + Intended Role", fillcolor="#E8EEF6", color="#315A91"];
  Disc [label="EventFlow Discover (/discover)\nPublic Catalog &amp; /universities", fillcolor="#F4EBD9", color="#9A680C"];
  Login [label="/login (Email/Pw, OTP, Google OIDC)", fillcolor="#E7F1EA", color="#176B63"];
  Reg [label="/register (New Account)", fillcolor="#E7F1EA", color="#176B63"];
  Check [label="Server Resolves\nUserSession Memberships?", shape=diamond, fillcolor="#F5F5F5", color="#475569"];
  Work [label="Operational Workspace (/dashboard)\nEvents, Approvals, Venues, Finance", fillcolor="#E7F1EA", color="#176B63"];
  Sw [label="/management/select-workspace\nSwitch Tenant Context", fillcolor="#E8EEF6", color="#315A91"];
  Onb [label="/onboarding/institution\nEstablish or Join Institution", fillcolor="#F4EBD9", color="#9A680C"];

  Home -> Portal [label="Get Started / Join"];
  Home -> Disc [label="Explore Events"];
  Portal -> Login [label="Sign In"];
  Portal -> Reg [label="Join EventFlow"];
  Login -> Check;
  Reg -> Onb;
  Check -> Work [label="1 active membership"];
  Check -> Sw [label="&gt;1 memberships"];
  Check -> Onb [label="0 memberships"];
  Sw -> Work;
  Onb -> Work [label="after provision / join"];
}}''')

add("behavioral", "beh_02_onboarding_flowchart", f'''digraph beh_02 {{
  rankdir=TB; nodesep=0.3; ranksep=0.45;
  labelloc="t"; label=<<b>Figure 12.1 — Institutional Onboarding &amp; Membership Joining Flowchart</b><br/><font point-size="9" color="#64748B">Distinguishing New College Provisioning vs Joining an Existing College</font>>;
{HEADER}
  Start [label="Verified User Account\n(Email Verified or Google OIDC)", fillcolor="#E8EEF6", color="#315A91"];
  Choice [label="Create New Institution\nor Join Existing?", shape=diamond, fillcolor="#F5F5F5", color="#475569"];
  Draft [label="Save Wizard Draft\nPUT /institution-applications/draft", fillcolor="#E7F1EA", color="#176B63"];
  Submit [label="Submit Application\nPOST /institution-applications\n(Reserve UnivUUID + DNS Challenge)", fillcolor="#E7F1EA", color="#176B63"];
  Review [label="Platform Superadmin Review\nPreview (Token) -&gt; Confirm VERIFIED", fillcolor="#F8E7E7", color="#B91C1C"];
  Prov [label="Atomic Workspace Provisioning\nPOST .../provision\n(University + 9 Roles + 44 Perms + Admin)", fillcolor="#F4EBD9", color="#9A680C"];
  Join [label="Accept Invite (/accept-invitation)\nor Request Role Access", fillcolor="#E7F1EA", color="#176B63"];
  Launch [label="Launch Institutional Workspace\n/institution &amp; /dashboard", fillcolor="#E7F1EA", color="#176B63"];

  Start -> Choice;
  Choice -> Draft [label="Set up new college"];
  Choice -> Join [label="Join existing"];
  Draft -> Submit -> Review -> Prov -> Launch;
  Join -> Launch [label="Approved / Accepted"];
}}''')

add("behavioral", "beh_03_institution_verification_fsm", f'''digraph beh_03 {{
  rankdir=LR; nodesep=0.4; ranksep=0.6;
  labelloc="t"; label=<<b>Figure 12.3 — InstitutionApplication &amp; University Tenant State Machines</b><br/><font point-size="9" color="#64748B">Verified in institution-application.service.ts &amp; state-machines.ts</font>>;
{HEADER}
  subgraph cluster_app {{
    label="InstitutionApplicationStatus"; style="solid"; color="#176B63"; bgcolor="#F7FBF9";
    SUBMITTED [label="SUBMITTED", fillcolor="#E8EEF6", color="#315A91"];
    NEEDS_INFO [label="NEEDS_INFORMATION", fillcolor="#F4EBD9", color="#9A680C"];
    VERIFIED [label="VERIFIED\n(domain + authority)", fillcolor="#E7F1EA", color="#176B63"];
    REJECTED [label="REJECTED", fillcolor="#F8E7E7", color="#B91C1C"];
    PROVISIONED [label="PROVISIONED", fillcolor="#E7F1EA", color="#176B63", peripheries=2];
    SUBMITTED -> VERIFIED [label="Confirm VERIFY"];
    SUBMITTED -> NEEDS_INFO [label="NEEDS_INFORMATION"];
    SUBMITTED -> REJECTED [label="REJECT"];
    NEEDS_INFO -> SUBMITTED [label="resubmit()"];
    VERIFIED -> PROVISIONED [label="provision()"];
  }}
  subgraph cluster_univ {{
    label="UniversityStatusTransitions"; style="solid"; color="#315A91"; bgcolor="#F8FAFC";
    PENDING [label="PENDING", fillcolor="#F5F5F5", color="#475569"];
    ACTIVE [label="ACTIVE", fillcolor="#E7F1EA", color="#176B63"];
    SUSPENDED [label="SUSPENDED", fillcolor="#F8E7E7", color="#B91C1C"];
    ARCHIVED [label="ARCHIVED", fillcolor="#EEEEEE", color="#475569", peripheries=2];
    PENDING -> ACTIVE; PENDING -> ARCHIVED;
    ACTIVE -> SUSPENDED; ACTIVE -> ARCHIVED;
    SUSPENDED -> ACTIVE; SUSPENDED -> ARCHIVED;
  }}
}}''')

add("behavioral", "beh_04_org_hierarchy", f'''digraph beh_04 {{
  rankdir=TB; nodesep=0.35; ranksep=0.55;
  labelloc="t"; label=<<b>Figure 14.1 — Institutional Organization Hierarchy &amp; Scope Affiliations</b><br/><font point-size="9" color="#64748B">Domain 02 Organization Entities &amp; Scope Ownership</font>>;
{HEADER}
  Univ [label="University (Tenant Root)\nslug, timezone, currency", fillcolor="#F4EBD9", color="#9A680C"];
  Camp [label="Campus (1..N)\nMulti-campus locations", fillcolor="#E7F1EA", color="#176B63"];
  Dept [label="Department (0..N)\nAcademic units (per campus or univ)", fillcolor="#E7F1EA", color="#176B63"];
  Club [label="Club (0..N)\nStudent societies + ClubMemberships", fillcolor="#E8EEF6", color="#315A91"];
  Comm [label="Committee (0..N)\nFaculty / Institutional Committees", fillcolor="#E8EEF6", color="#315A91"];
  Term [label="AcademicTerm &amp;\nAcademicCalendar", fillcolor="#F5F5F5", color="#475569"];
  Ev [label="Event\nScoped to Campus, Dept, Club", fillcolor="#F4EBD9", color="#71357B"];
  Ven [label="Venue\nPhysical / Virtual Spaces", fillcolor="#E7F1EA", color="#1B6E4A"];

  Univ -> Camp; Univ -> Dept; Univ -> Club; Univ -> Comm; Univ -> Term;
  Camp -> Dept [style="dashed"]; Camp -> Ven;
  Dept -> Club [style="dashed"];
  Club -> Ev [label="hosts"]; Dept -> Ev [label="sponsors"]; Camp -> Ev [label="locates"];
}}''')

add("behavioral", "beh_05_event_lifecycle_fsm", f'''digraph beh_05 {{
  rankdir=LR; nodesep=0.35; ranksep=0.55;
  labelloc="t"; label=<<b>Figure 15.1 — EventStatusTransitions State Machine (11 States)</b><br/><font point-size="9" color="#64748B">Exact Transition Map Verified in apps/api/src/core/state-machines.ts:39-71</font>>;
{HEADER}
  DRAFT [label="DRAFT", fillcolor="#F5F5F5", color="#475569"];
  PROPOSED [label="PROPOSED", fillcolor="#E8EEF6", color="#315A91"];
  UNDER_REVIEW [label="UNDER_REVIEW", fillcolor="#F4EBD9", color="#9A680C"];
  APPROVED [label="APPROVED", fillcolor="#E7F1EA", color="#176B63"];
  PUBLISHED [label="PUBLISHED", fillcolor="#E7F1EA", color="#176B63"];
  REG_OPEN [label="REGISTRATION_OPEN", fillcolor="#E7F1EA", color="#176B63"];
  REG_CLOSED [label="REGISTRATION_CLOSED", fillcolor="#F4EBD9", color="#9A680C"];
  ONGOING [label="ONGOING", fillcolor="#E8EEF6", color="#238A91"];
  COMPLETED [label="COMPLETED", fillcolor="#E7F1EA", color="#1B6E4A", peripheries=2];
  POSTPONED [label="POSTPONED", fillcolor="#F4EBD9", color="#9A680C"];
  CANCELLED [label="CANCELLED", fillcolor="#F8E7E7", color="#B91C1C", peripheries=2];

  DRAFT -> PROPOSED; DRAFT -> CANCELLED;
  PROPOSED -> UNDER_REVIEW; PROPOSED -> DRAFT; PROPOSED -> CANCELLED;
  UNDER_REVIEW -> APPROVED; UNDER_REVIEW -> DRAFT; UNDER_REVIEW -> CANCELLED;
  APPROVED -> PUBLISHED; APPROVED -> REG_OPEN; APPROVED -> POSTPONED; APPROVED -> CANCELLED;
  PUBLISHED -> REG_OPEN; PUBLISHED -> ONGOING; PUBLISHED -> POSTPONED; PUBLISHED -> CANCELLED;
  REG_OPEN -> REG_CLOSED; REG_OPEN -> ONGOING; REG_OPEN -> POSTPONED; REG_OPEN -> CANCELLED;
  REG_CLOSED -> REG_OPEN; REG_CLOSED -> ONGOING; REG_CLOSED -> POSTPONED; REG_CLOSED -> CANCELLED;
  ONGOING -> COMPLETED; ONGOING -> CANCELLED;
  POSTPONED -> DRAFT; POSTPONED -> APPROVED; POSTPONED -> CANCELLED;
}}''')

add("behavioral", "beh_06_proposal_lifecycle_fsm", f'''digraph beh_06 {{
  rankdir=LR; nodesep=0.4; ranksep=0.6;
  labelloc="t"; label=<<b>Figure 16.1 — ProposalStatus &amp; ApprovalRequestStatus State Machines</b><br/><font point-size="9" color="#64748B">Exact Transition Maps Verified in apps/api/src/core/state-machines.ts:77-123</font>>;
{HEADER}
  subgraph cluster_prop {{
    label="ProposalStatusTransitions"; style="solid"; color="#315A91"; bgcolor="#F8FAFC";
    P_DRAFT [label="DRAFT", fillcolor="#F5F5F5", color="#475569"];
    P_SUB [label="SUBMITTED", fillcolor="#E8EEF6", color="#315A91"];
    P_REV [label="UNDER_REVIEW", fillcolor="#F4EBD9", color="#9A680C"];
    P_CHG [label="CHANGES_REQUESTED", fillcolor="#F4EBD9", color="#9A680C"];
    P_APP [label="APPROVED", fillcolor="#E7F1EA", color="#176B63", peripheries=2];
    P_REJ [label="REJECTED", fillcolor="#F8E7E7", color="#B91C1C"];
    P_DRAFT -> P_SUB;
    P_SUB -> P_REV; P_SUB -> P_DRAFT;
    P_REV -> P_CHG; P_REV -> P_APP; P_REV -> P_REJ;
    P_CHG -> P_SUB; P_CHG -> P_DRAFT;
    P_REJ -> P_DRAFT;
  }}
  subgraph cluster_apr {{
    label="ApprovalRequestStatusTransitions"; style="solid"; color="#B91C1C"; bgcolor="#FEF8F8";
    A_PEND [label="PENDING", fillcolor="#F5F5F5", color="#475569"];
    A_REV [label="IN_REVIEW", fillcolor="#E8EEF6", color="#315A91"];
    A_ESC [label="ESCALATED", fillcolor="#F4EBD9", color="#9A680C"];
    A_CHG [label="CHANGES_REQUESTED", fillcolor="#F4EBD9", color="#9A680C"];
    A_APP [label="APPROVED", fillcolor="#E7F1EA", color="#176B63", peripheries=2];
    A_REJ [label="REJECTED", fillcolor="#F8E7E7", color="#B91C1C", peripheries=2];
    A_CAN [label="CANCELLED", fillcolor="#EEEEEE", color="#475569", peripheries=2];
    A_PEND -> A_REV; A_PEND -> A_ESC; A_PEND -> A_CAN;
    A_REV -> A_APP; A_REV -> A_REJ; A_REV -> A_CHG; A_REV -> A_ESC; A_REV -> A_CAN;
    A_ESC -> A_REV; A_ESC -> A_APP; A_ESC -> A_REJ; A_ESC -> A_CAN;
    A_CHG -> A_REV; A_CHG -> A_CAN;
  }}
}}''')

add("behavioral", "beh_07_public_visibility_tree", f'''digraph beh_07 {{
  rankdir=TB; nodesep=0.35; ranksep=0.45;
  labelloc="t"; label=<<b>Figure 17.1 — Public Event Eligibility &amp; RLS Discovery Filter Tree</b><br/><font point-size="9" color="#64748B">Source: public.service.ts + migrations/0015 &amp; 0038_public_event_institution_status</font>>;
{HEADER}
  Req [label="GET /api/public/events\n(withPublicDiscoveryContext)", fillcolor="#E8EEF6", color="#315A91"];
  UCheck [label="University.status == ACTIVE?", shape=diamond, fillcolor="#F5F5F5", color="#475569"];
  VisCheck [label="Event.visibility == PUBLIC\nAND deletedAt IS NULL?", shape=diamond, fillcolor="#F5F5F5", color="#475569"];
  StCheck [label="Event.status IN\n(PUBLISHED, REGISTRATION_OPEN,\nONGOING, COMPLETED)?", shape=diamond, fillcolor="#F5F5F5", color="#475569"];
  Allow [label="Returned via PublicEventSummaryDTO\n(Explicit Allowlist; Zero Budgets/PII)", fillcolor="#E7F1EA", color="#176B63"];
  Deny [label="Hidden by PostgreSQL RLS\n(Zero rows leaked)", fillcolor="#F8E7E7", color="#B91C1C"];

  Req -> UCheck;
  UCheck -> VisCheck [label="Yes"]; UCheck -> Deny [label="No (SUSPENDED/ARCHIVED)"];
  VisCheck -> StCheck [label="Yes"]; VisCheck -> Deny [label="No (CAMPUS/CLUB/PRIVATE)"];
  StCheck -> Allow [label="Yes"]; StCheck -> Deny [label="No (DRAFT/PROPOSED)"];
}}''')

add("behavioral", "beh_08_registration_waitlist_fsm", f'''digraph beh_08 {{
  rankdir=LR; nodesep=0.35; ranksep=0.55;
  labelloc="t"; label=<<b>Figure 18.1 — Registration, Ticket &amp; Waitlist State Machines</b><br/><font point-size="9" color="#64748B">Exact Transition Maps Verified in apps/api/src/core/state-machines.ts:163-209</font>>;
{HEADER}
  subgraph cluster_reg {{
    label="RegistrationStatus"; style="solid"; color="#315A91"; bgcolor="#F8FAFC";
    R_PP [label="PENDING_PAYMENT", fillcolor="#F4EBD9", color="#9A680C"];
    R_WL [label="WAITLISTED", fillcolor="#F4EBD9", color="#9A680C"];
    R_CF [label="CONFIRMED", fillcolor="#E7F1EA", color="#176B63"];
    R_CN [label="CANCELLED", fillcolor="#EEEEEE", color="#475569", peripheries=2];
    R_RJ [label="REJECTED", fillcolor="#F8E7E7", color="#B91C1C", peripheries=2];
    R_PP -> R_CF; R_PP -> R_WL; R_PP -> R_CN; R_PP -> R_RJ;
    R_WL -> R_PP; R_WL -> R_CF; R_WL -> R_CN; R_WL -> R_RJ;
    R_CF -> R_CN;
  }}
  subgraph cluster_wl {{
    label="WaitlistStatus"; style="solid"; color="#9A680C"; bgcolor="#FCF9F4";
    W_WT [label="WAITING", fillcolor="#F5F5F5", color="#475569"];
    W_OF [label="OFFERED", fillcolor="#E8EEF6", color="#315A91"];
    W_AC [label="ACCEPTED", fillcolor="#E7F1EA", color="#176B63", peripheries=2];
    W_EX [label="EXPIRED", fillcolor="#F4EBD9", color="#9A680C"];
    W_CN [label="CANCELLED", fillcolor="#EEEEEE", color="#475569", peripheries=2];
    W_WT -> W_OF; W_WT -> W_CN;
    W_OF -> W_AC; W_OF -> W_EX; W_OF -> W_CN;
    W_EX -> W_WT; W_EX -> W_CN;
  }}
  subgraph cluster_tk {{
    label="TicketStatus"; style="solid"; color="#176B63"; bgcolor="#F7FBF9";
    T_ACT [label="ACTIVE", fillcolor="#E7F1EA", color="#176B63"];
    T_TRN [label="TRANSFERRED", fillcolor="#E8EEF6", color="#315A91"];
    T_USE [label="USED", fillcolor="#EEEEEE", color="#475569", peripheries=2];
    T_CAN [label="CANCELLED", fillcolor="#F8E7E7", color="#B91C1C", peripheries=2];
    T_ACT -> T_USE; T_ACT -> T_CAN; T_ACT -> T_TRN;
    T_TRN -> T_USE; T_TRN -> T_CAN;
  }}
}}''')

add("behavioral", "beh_09_waitlist_promotion_flow", f'''digraph beh_09 {{
  rankdir=TB; nodesep=0.3; ranksep=0.45;
  labelloc="t"; label=<<b>Figure 18.3 — Waitlist FIFO Promotion &amp; Stale Offer Expiry Flow</b><br/><font point-size="9" color="#64748B">Source: waitlist.service.ts inside withTenantContext() + lockEvent()</font>>;
{HEADER}
  A [label="Trigger: Registration Cancelled\nor Waitlist Sweep / Join", fillcolor="#E8EEF6", color="#315A91"];
  B [label="Acquire PG Row Lock on events (FOR UPDATE)\n+ expireStaleOffersInTx()", fillcolor="#F4EBD9", color="#9A680C"];
  C [label="Available Capacity &gt; 0?", shape=diamond, fillcolor="#F5F5F5", color="#475569"];
  D [label="Pick earliest WAITING entry\n(ORDER BY position ASC, createdAt ASC)", fillcolor="#E7F1EA", color="#176B63"];
  E [label="Transition WaitlistEntry -&gt; OFFERED\nSet offerExpiresAt + Notification", fillcolor="#E7F1EA", color="#176B63"];
  F [label="Waitlist stays WAITING", fillcolor="#EEEEEE", color="#475569"];
  G [label="Student accepts before expiry?\nPOST /waitlist/offers/:id/accept", shape=diamond, fillcolor="#F5F5F5", color="#475569"];
  H [label="Confirm Registration +\nIssue Signed QR Ticket", fillcolor="#E7F1EA", color="#176B63"];

  A -> B -> C;
  C -> D [label="Yes"]; C -> F [label="No"];
  D -> E -> G;
  G -> H [label="Accepted"]; G -> B [label="Expired -&gt; Next FIFO", style="dashed"];
}}''')

add("behavioral", "beh_10_attendance_decision_tree", f'''digraph beh_10 {{
  rankdir=TB; nodesep=0.3; ranksep=0.45;
  labelloc="t"; label=<<b>Figure 19.1 — Check-In Operator Authorization &amp; QR Validation Decision Tree</b><br/><font point-size="9" color="#64748B">Source: attendance.service.ts &amp; ticket.service.ts</font>>;
{HEADER}
  S [label="Check-In Scan Request\n(qrPayload / ticketCode, sessionId?)", fillcolor="#E8EEF6", color="#315A91"];
  Op [label="Admin, Event Organizer, Club Admin,\nor Active CHECK_IN_OPERATOR?", shape=diamond, fillcolor="#F8E7E7", color="#B91C1C"];
  Sig [label="verifyQrPayload(): 8 parts &amp;\ntimingSafeEqual HMAC-SHA256?", shape=diamond, fillcolor="#F8E7E7", color="#B91C1C"];
  Dup [label="Existing AttendanceRecord\nfor (registrationId, sessionId)?", shape=diamond, fillcolor="#F5F5F5", color="#475569"];
  Rec [label="INSERT AttendanceRecord (PRESENT)\n+ AuditLog + Mark General Ticket USED", fillcolor="#E7F1EA", color="#176B63"];
  Err [label="403 / 400 / 409 Structured Error", fillcolor="#F8E7E7", color="#B91C1C"];

  S -> Op;
  Op -> Sig [label="Authorized"]; Op -> Err [label="403 Forbidden"];
  Sig -> Dup [label="Valid"]; Sig -> Err [label="Invalid Credential"];
  Dup -> Err [label="Duplicate Check-In"]; Dup -> Rec [label="Not Checked In"];
}}''')

add("behavioral", "beh_11_task_expense_incident_fsm", f'''digraph beh_11 {{
  rankdir=LR; nodesep=0.35; ranksep=0.5;
  labelloc="t"; label=<<b>Figure 15.2 — Task, Venue/Resource Booking, Expense &amp; Settlement State Machines</b><br/><font point-size="9" color="#64748B">Exact Transition Maps Verified in apps/api/src/core/state-machines.ts:129-279</font>>;
{HEADER}
  subgraph cluster_tsk {{
    label="TaskStatus"; color="#4C52A3";
    TODO -> IN_PROGRESS -> IN_REVIEW -> COMPLETED;
    IN_PROGRESS -> COMPLETED; IN_PROGRESS -> BLOCKED -> IN_PROGRESS;
    IN_REVIEW -> IN_PROGRESS; COMPLETED -> IN_PROGRESS;
  }}
  subgraph cluster_exp {{
    label="ExpenseRequestStatus"; color="#9A680C";
    EXP_P [label="PENDING"]; EXP_A [label="APPROVED"]; EXP_D [label="DISBURSED", peripheries=2]; EXP_R [label="REJECTED", peripheries=2];
    EXP_P -> EXP_A -> EXP_D; EXP_P -> EXP_R;
  }}
  subgraph cluster_stl {{
    label="SettlementStatus"; color="#176B63";
    STL_D [label="DRAFT"]; STL_R [label="IN_REVIEW"]; STL_S [label="SETTLED"]; STL_X [label="DISPUTED"];
    STL_D -> STL_R -> STL_S; STL_R -> STL_X -> STL_R; STL_S -> STL_X;
  }}
}}''')

add("behavioral", "beh_12_file_upload_download_flow", f'''digraph beh_12 {{
  rankdir=TB; nodesep=0.3; ranksep=0.45;
  labelloc="t"; label=<<b>Figure 20.1 — File Upload Validation &amp; Capability-Signed Download Architecture</b><br/><font point-size="9" color="#64748B">Source: file.routes.ts, file.service.ts, file.schemas.ts, rls.ts (withFileCapabilityContext)</font>>;
{HEADER}
  Up [label="Multipart Upload (POST /api/files/upload)\nMax size check + sanitizeFileName", fillcolor="#E8EEF6", color="#315A91"];
  Val [label="Magic-Byte Signature Check &amp;\nProhibited Extension Block (.exe/.sh/.js)", fillcolor="#F8E7E7", color="#B91C1C"];
  Store [label="LocalStorageAdapter Write\n(.storage/) + File + FileAccessGrant", fillcolor="#F4EBD9", color="#9A680C"];
  Tok [label="Issue HMAC Signed Download Token\n(FILE_SIGNING_SECRET, expiry)", fillcolor="#E7F1EA", color="#176B63"];
  Dl [label="GET /api/files/:id/download\nwithFileCapabilityContext(fileId)", fillcolor="#E7F1EA", color="#176B63"];
  RLS [label="PG RLS: SET LOCAL app.file_id\nAllows ONLY granted file row", fillcolor="#F4EBD9", color="#9A680C"];

  Up -> Val -> Store -> Tok -> Dl -> RLS;
}}''')

# =============================================================
# SECURITY & MULTI-TENANCY (6)
# =============================================================

add("security", "sec_01_rbac_hierarchy", f'''digraph sec_01 {{
  rankdir=TB; nodesep=0.35; ranksep=0.5;
  labelloc="t"; label=<<b>Figure 5.1 — RBAC, Membership Scoping &amp; 8-Step PolicyEngine Gate</b><br/><font point-size="9" color="#64748B">Sources: identity.resolver.ts, role-configs.ts (9 System Roles), seed.ts (44 Permissions)</font>>;
{HEADER}
  Usr [label="Global User Account\n(users.isSuperadmin: boolean)", fillcolor="#E8EEF6", color="#315A91"];
  Mem [label="UniversityMembership (Tenant Link)\nuniversityId, campusId, departmentId, status", fillcolor="#E7F1EA", color="#176B63"];
  Roles [label="9 Tenant Role Templates\nSUPERADMIN, UNIVERSITY_ADMIN, HOD, FACULTY_ADVISOR,\nORGANIZER, FINANCE_OFFICER, JUDGE, VOLUNTEER, STUDENT", fillcolor="#F4EBD9", color="#9A680C"];
  Perms [label="44 Permission Codes\n(e.g., event.create, approval.decide, pii.read, expense.record)", fillcolor="#F4EBD9", color="#9A680C"];
  Ext [label="Contextual Grants\nClubMembership + TeamMember + ApprovalDelegation", fillcolor="#E8EEF6", color="#315A91"];
  Pol [label="PolicyEngine.evaluate() — 8 Ordered Steps\n1.Principal 2-3.Perm 4.Tenant/Scope 5.StateGuard 6.RiskTier 7.Idempotency", fillcolor="#F8E7E7", color="#B91C1C"];

  Usr -> Mem [label="1:N"];
  Mem -> Roles [label="MembershipRole"];
  Roles -> Perms [label="RolePermission"];
  Mem -> Ext;
  Perms -> Pol; Ext -> Pol;
}}''')

add("security", "sec_02_tenant_isolation_layers", f'''digraph sec_02 {{
  rankdir=LR; nodesep=0.35; ranksep=0.55;
  labelloc="t"; label=<<b>Figure 13.1 — Multi-Tenant Defense-in-Depth: Tenant A vs Tenant B Isolation</b><br/><font point-size="9" color="#64748B">Zero Cross-Tenant Leakage Across Authenticated API &amp; PostgreSQL Layers</font>>;
{HEADER}
  subgraph cluster_req {{
    label="Tenant A Request (Inst A Member)"; color="#315A91"; bgcolor="#F8FAFC";
    A1 [label="Cookie: session_token\nNo universityId trusted from body", fillcolor="#E8EEF6", color="#315A91"];
    A2 [label="IdentityResolver\nSessionPrincipal.universityId = U_A", fillcolor="#E7F1EA", color="#176B63"];
    A3 [label="PolicyEngine Step 4\ntargetUniv != U_A -&gt; 403", fillcolor="#F8E7E7", color="#B91C1C"];
  }}
  subgraph cluster_pg {{
    label="PostgreSQL RLS Engine"; color="#9A680C"; bgcolor="#FCF9F4";
    TX [label="SET LOCAL ROLE eventflow_app\nset_config('app.university_id', U_A, true)", fillcolor="#F4EBD9", color="#9A680C"];
    TA [label="Tenant A Rows\nuniversity_id = U_A\n[VISIBLE]", fillcolor="#E7F1EA", color="#176B63"];
    TB [label="Tenant B Rows\nuniversity_id = U_B\n[BLOCKED BY RLS]", fillcolor="#F8E7E7", color="#B91C1C"];
  }}
  A1 -> A2 -> A3 -> TX;
  TX -> TA [label="USING (true)"];
  TX -> TB [label="USING (false)", style="dashed", color="#B91C1C"];
}}''')

add("security", "sec_03_db_role_privileges", f'''digraph sec_03 {{
  rankdir=TB; nodesep=0.4; ranksep=0.5;
  labelloc="t"; label=<<b>Figure 13.2 — PostgreSQL Role Separation &amp; Privilege Boundaries</b><br/><font point-size="9" color="#64748B">Migrations 0002, 0006, 0007, 0010 &amp; Startup Check assertRestrictedRuntimeDatabaseRole()</font>>;
{HEADER}
  Owner [label="Migration Owner Role (neondb_owner / postgres)\nMIGRATION_DATABASE_URL ONLY — Never in Render Runtime", fillcolor="#F8E7E7", color="#B91C1C"];
  Runtime [label="eventflow_runtime (LOGIN)\nNOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS\nDefault SET ROLE eventflow_auth", fillcolor="#F4EBD9", color="#9A680C"];
  AuthR [label="eventflow_auth (NOLOGIN)\nMinimal auth bootstrap: SELECT users/sessions\nDenied direct SELECT on tenant tables (42501)", fillcolor="#E8EEF6", color="#315A91"];
  AppR [label="eventflow_app (NOLOGIN)\nActivated via SET LOCAL ROLE inside $transaction\nSubject to FORCE ROW LEVEL SECURITY (128 tables)", fillcolor="#E7F1EA", color="#176B63"];
  WorkR [label="eventflow_worker (NOLOGIN)\nNarrow job/idempotency cleanup only\nCannot read tenant event/finance rows", fillcolor="#EEEEEE", color="#475569"];

  Owner -> Runtime [label="GRANT roles + schema usage", style="dashed"];
  Runtime -> AuthR [label="Default connection role"];
  Runtime -> AppR [label="SET LOCAL ROLE (rls.ts)"];
  Runtime -> WorkR [label="SET LOCAL ROLE (workers)"];
}}''')

add("security", "sec_04_trust_boundaries", f'''digraph sec_04 {{
  rankdir=LR; nodesep=0.35; ranksep=0.6;
  labelloc="t"; label=<<b>Figure 23.1 — Platform Security Architecture &amp; Trust Boundaries</b><br/><font point-size="9" color="#64748B">Verified Trust Zone Crossings from Public Browser to Neon PostgreSQL</font>>;
{HEADER}
  subgraph cluster_tb1 {{
    label="TB-1: Untrusted Public Browser"; style="dashed"; color="#B91C1C"; bgcolor="#FEF8F8";
    Br [label="Browser / Client\nUntrusted inputs, URL params", fillcolor="#F8E7E7", color="#B91C1C"];
  }}
  subgraph cluster_tb2 {{
    label="TB-2: Same-Origin Edge Proxy"; style="solid"; color="#315A91"; bgcolor="#F8FAFC";
    Vx [label="Vercel Edge / Next.js\n/api/* Proxy + /chat Block", fillcolor="#E8EEF6", color="#315A91"];
  }}
  subgraph cluster_tb3 {{
    label="TB-3: API Application Boundary"; style="solid"; color="#176B63"; bgcolor="#F7FBF9";
    Ex [label="Express Server (Render)\nOrigin Guard, Rate Limit, Zod,\nSessionPrincipal, PolicyEngine", fillcolor="#E7F1EA", color="#176B63"];
  }}
  subgraph cluster_tb4 {{
    label="TB-4: Persistent Data Boundary"; style="solid"; color="#9A680C"; bgcolor="#FCF9F4";
    Pg [label="Neon PostgreSQL 16\nFORCE RLS (128 tables),\neventflow_runtime (NOBYPASSRLS)", fillcolor="#F4EBD9", color="#9A680C"];
  }}
  Br -> Vx [label="TLS 1.3 + Cookies"];
  Vx -> Ex [label="Forward Origin + Cookie"];
  Ex -> Pg [label="SSL + SET LOCAL ROLE"];
}}''')

add("security", "sec_05_stride_threat_model", f'''digraph sec_05 {{
  rankdir=LR; nodesep=0.25; ranksep=0.55;
  labelloc="t"; label=<<b>Figure 23.2 — STRIDE Threat Model Mapping Controls &amp; Residual Risks</b><br/><font point-size="9" color="#64748B">Traceable Security Controls Verified Across Auth, API &amp; Database</font>>;
{HEADER}
  S [label="Spoofing (Identity)", fillcolor="#F8E7E7", color="#B91C1C"];
  T [label="Tampering (Data / QR)", fillcolor="#F8E7E7", color="#B91C1C"];
  R [label="Repudiation (Approvals)", fillcolor="#F8E7E7", color="#B91C1C"];
  I [label="Info Disclosure (Tenants)", fillcolor="#F8E7E7", color="#B91C1C"];
  D [label="Denial of Service", fillcolor="#F8E7E7", color="#B91C1C"];
  E [label="Elevation of Privilege", fillcolor="#F8E7E7", color="#B91C1C"];

  CS [label="scrypt + OIDC PKCE + State/Nonce +\nOpaque HttpOnly session_token", fillcolor="#E7F1EA", color="#176B63"];
  CT [label="Zod strict schemas + HMAC QR +\nOrigin Guard + StateMachineGuard", fillcolor="#E7F1EA", color="#176B63"];
  CR [label="Immutable AuditLog +\nApprovalDecision + EntityStatusHistory", fillcolor="#E7F1EA", color="#176B63"];
  CI [label="128 FORCE RLS Tables +\nPublic DTO Allowlist + Pino Redaction", fillcolor="#E7F1EA", color="#176B63"];
  CD [label="Auth Rate Limiters (In-Memory Map) +\nRender Limits (Residual Single-Instance)", fillcolor="#F4EBD9", color="#9A680C"];
  CE [label="PolicyEngine + Self-Approval Guard +\neventflow_runtime NOBYPASSRLS", fillcolor="#E7F1EA", color="#176B63"];

  S -> CS; T -> CT; R -> CR; I -> CI; D -> CD; E -> CE;
}}''')

add("security", "sec_06_rls_context_switch", f'''digraph sec_06 {{
  rankdir=TB; nodesep=0.3; ranksep=0.42;
  labelloc="t"; label=<<b>Figure 13.3 — Transaction-Local Context Variable Evaluation (Pool-Safe RLS)</b><br/><font point-size="9" color="#64748B">Source: packages/db/src/rls.ts &amp; migrations/0002_tenant_rls (fail-closed app.current_*)</font>>;
{HEADER}
  Open [label="Prisma acquires pooled connection\nDefault role: eventflow_auth", fillcolor="#EEEEEE", color="#475569"];
  Begin [label="BEGIN; SET LOCAL ROLE eventflow_app", fillcolor="#E7F1EA", color="#176B63"];
  Set [label="SELECT set_config('app.university_id', uuid, true)\n+ optional app.user_id / app.file_id", fillcolor="#F4EBD9", color="#9A680C"];
  Exec [label="SQL evaluates app.current_university_id()\nInvalid/empty -&gt; EXCEPTION -&gt; RETURN NULL (Fail Closed)", fillcolor="#F8E7E7", color="#B91C1C"];
  End [label="COMMIT / ROLLBACK\nSET LOCAL &amp; GUC state automatically cleared before pool return", fillcolor="#E7F1EA", color="#176B63"];
  Open -> Begin -> Set -> Exec -> End;
}}''')

# =============================================================
# DEPLOYMENT (5)
# =============================================================

add("deployment", "dep_01_local_docker", f'''digraph dep_01 {{
  rankdir=LR; nodesep=0.4; ranksep=0.55;
  labelloc="t"; label=<<b>Figure 25.1 — Local Development &amp; Docker Compose Infrastructure</b><br/><font point-size="9" color="#64748B">Verified against docker-compose.yml &amp; package.json dev scripts</font>>;
{HEADER}
  subgraph cluster_host {{
    label="Developer Workstation (macOS / Linux)"; color="#315A91"; bgcolor="#F8FAFC";
    WebDev [label="pnpm --filter @eventflow/web dev\nNext.js Dev (:3000)", fillcolor="#E8EEF6", color="#315A91"];
    ApiDev [label="pnpm --filter @eventflow/api dev\ntsx watch src/server.ts (:4000)\nFull routes (AI enabled locally if set)", fillcolor="#E7F1EA", color="#176B63"];
  }}
  subgraph cluster_dc {{
    label="Docker Compose Network (docker-compose.yml)"; color="#9A680C"; bgcolor="#FCF9F4";
    PG [label="pgvector/pgvector:pg16\nContainer: eventflow-postgres (:5432)\nVolume: postgres_data", fillcolor="#F4EBD9", color="#9A680C"];
    RD [label="redis:7-alpine\nContainer: eventflow-redis (:6379)\nVolume: redis_data (currently unused by API)", fillcolor="#EEEEEE", color="#475569", style="rounded,filled,dashed"];
  }}
  WebDev -> ApiDev [label="proxy /api/*"];
  ApiDev -> PG [label="DATABASE_URL"];
}}''')

add("deployment", "dep_02_cloud_production_c4", f'''digraph dep_02 {{
  rankdir=TB; nodesep=0.4; ranksep=0.55;
  labelloc="t"; label=<<b>Figure 26.1 — Verified Hosted Free-Tier Non-AI Cloud Architecture</b><br/><font point-size="9" color="#64748B">Deployed &amp; Live Verified on 2026-11-28 (Commits 038f755 .. 0b1518c)</font>>;
{HEADER}
  Usr [label="Public &amp; Institutional Users\n(HTTPS Browser / Mobile)", fillcolor="#E8EEF6", color="#315A91"];
  Vrc [label=<<b>Vercel Hobby (@eventflow/web)</b><br/><font point-size="8">https://eventflow-web-two.vercel.app<br/>NEXT_PUBLIC_AI_ENABLED=false<br/>NEXT_PUBLIC_DEMO_AUTH_ENABLED=false</font>>, fillcolor="#E8EEF6", color="#315A91"];
  Rnd [label=<<b>Render Free Docker (@eventflow/api)</b><br/><font point-size="8">https://eventflow-api-27or.onrender.com (srv-dc55g9...)<br/>node apps/api/dist/server.non-ai.mjs (AI_ENABLED=false)<br/>Trust Proxy=1 + Local Ephemeral Disk (.storage/)</font>>, fillcolor="#E7F1EA", color="#176B63"];
  Neon [label=<<b>Neon Free PostgreSQL (aws-ap-southeast-1)</b><br/><font point-size="8">Project: eventflow-demo (PG 16/17)<br/>43 migrations + 44 perms + eventflow_runtime role</font>>, fillcolor="#F4EBD9", color="#9A680C"];
  Goo [label="Google OAuth 2.0\nRedirect: vercel.app/api/v1/auth/google/callback", fillcolor="#EEEEEE", color="#475569"];
  Res [label="Resend Free Tier\nOTP &amp; Verification Email API", fillcolor="#EEEEEE", color="#475569"];
  Frz [label="AI Subsystem [FROZEN &amp; EXCLUDED]\nZero LLM keys, zero AI modules in Render image", fillcolor="#F0EEF5", color="#6B5B95", style="rounded,filled,dashed"];

  Usr -> Vrc [label="HTTPS (:443)"];
  Vrc -> Rnd [label="Same-Origin Rewrite /api/* -&gt; API_URL"];
  Rnd -> Neon [label="SSL + SET LOCAL ROLE eventflow_app"];
  Rnd -> Goo [label="OIDC Token Exchange"];
  Rnd -> Res [label="HTTPS POST /emails"];
  Rnd -> Frz [label="strictly excluded", style="dashed"];
}}''')

add("deployment", "dep_03_same_origin_proxy", f'''digraph dep_03 {{
  rankdir=LR; nodesep=0.35; ranksep=0.6;
  labelloc="t"; label=<<b>Figure 26.2 — First-Party Cookie &amp; Same-Origin /api/* Rewrite Flow</b><br/><font point-size="9" color="#64748B">Eliminates Third-Party Cookie Blocking Between Vercel Domain and Render Domain</font>>;
{HEADER}
  Br [label="Browser at\neventflow-web-two.vercel.app\nOrigin: eventflow-web-two.vercel.app", fillcolor="#E8EEF6", color="#315A91"];
  Nx [label="Next.js Server Rewrite\napps/web/next.config.mjs\nAPI_URL baked at build time", fillcolor="#E8EEF6", color="#315A91"];
  Ex [label="Render Express API\nCORS_ORIGIN + TRUST_PROXY=1\nSets HttpOnly; Secure; SameSite=Lax", fillcolor="#E7F1EA", color="#176B63"];
  Br -> Nx [label="1. POST /api/auth/login (First-party)"];
  Nx -> Ex [label="2. Forwarded to Render /api/auth/login"];
  Ex -> Nx [label="3. Set-Cookie: session_token"];
  Nx -> Br [label="4. Cookie stored on vercel.app domain"];
}}''')

add("deployment", "dep_04_ai_exclusion_boundary", f'''digraph dep_04 {{
  rankdir=TB; nodesep=0.35; ranksep=0.5;
  labelloc="t"; label=<<b>Figure 26.3 — Physical Artifact &amp; Runtime AI Exclusion Boundary</b><br/><font point-size="9" color="#64748B">Multi-Layer Isolation: Repo Preservation vs Non-AI Bundle vs Middleware &amp; 404 Stubs</font>>;
{HEADER}
  subgraph cluster_repo {{
    label="Source Git Repository (Abhi-lab645/eventflow main)"; color="#475569"; bgcolor="#FAFAFA";
    R_N [label="Non-AI Application Code\nserver.non-ai.ts, non-ai-server.ts", fillcolor="#E7F1EA", color="#176B63"];
    R_AI [label="Preserved Frozen AI Code\nagent-runtime.ts, modules/13-agent, /chat", fillcolor="#F0EEF5", color="#6B5B95", style="rounded,filled,dashed"];
  }}
  Build [label="Deploy Snapshot &amp; esbuild Gate\n(deploy repo excludes ~102 AI files +\nbuild-non-ai.mjs fails if any AI import leaks)", fillcolor="#F8E7E7", color="#B91C1C"];
  Art [label="Production Docker Artifact\ndist/server.non-ai.mjs (132 files)\n0 LLM Adapters | 0 AgentRuntime", fillcolor="#E7F1EA", color="#176B63"];
  Run [label="Hosted Cloud Runtime\nAPI: 404 AI_SUBSYSTEM_DISABLED\nWeb middleware.ts: /chat -&gt; 307 /dashboard", fillcolor="#E8EEF6", color="#315A91"];

  R_N -> Build -> Art -> Run;
  R_AI -> Build [label="blocked / stripped", style="dashed", color="#B91C1C"];
}}''')

add("deployment", "dep_05_local_vs_cloud_matrix", f'''digraph dep_05 {{
  rankdir=LR; nodesep=0.3; ranksep=0.55;
  labelloc="t"; label=<<b>Figure 25.2 — Local Docker Development vs Cloud Non-AI Topology Delta</b><br/><font point-size="9" color="#64748B">Documenting Genuine Architectural Differences Without Misleading Claims</font>>;
{HEADER}
  L [label=<<b>Local Development</b><br/><font point-size="8">- Docker Compose PG16 + Redis container<br/>- API: tsx watch src/server.ts (AI optional)<br/>- Login: Demo Persona Switcher visible<br/>- File Disk: Persistent local .storage/<br/>- Email: Local console / test stub or Resend</font>>, fillcolor="#E8EEF6", color="#315A91"];
  C [label=<<b>Hosted Free Cloud (Live)</b><br/><font point-size="8">- Neon PG Serverless (No Redis provisioned)<br/>- API: Docker server.non-ai.mjs (AI stripped)<br/>- Login: Demo Persona Switcher stripped in prod<br/>- File Disk: Ephemeral Render container disk<br/>- Email: Resend HTTPS API (verified/sandbox)</font>>, fillcolor="#E7F1EA", color="#176B63"];
  L -> C [label="stabilized &amp; isolated"];
}}''')

# =============================================================
# FROZEN AI SUBSYSTEM (4)
# =============================================================

add("ai-frozen", "ai_01_component_architecture", f'''digraph ai_01 {{
  rankdir=TB; nodesep=0.35; ranksep=0.5;
  labelloc="t"; label=<<b>Figure 24.1 — [FROZEN] EventFlow AI Subsystem Component Architecture</b><br/><font point-size="9" color="#64748B">Preserved in Source Repository — Excluded from Hosted Deployment via AI_ENABLED=false</font>>;
{HEADER}
  UI [label="/chat &amp; Generative UI Cards [Frozen]\nuseEventFlowChat.ts, ChatThread.tsx", fillcolor="#F0EEF5", color="#6B5B95", style="rounded,filled,dashed"];
  RT [label="ConversationRouter + AgentRuntime\n45s Wall-Clock Deadline | Max 8 Steps | Recovery", fillcolor="#F0EEF5", color="#6B5B95", style="rounded,filled,dashed"];
  IR [label="IntentRouter (FAST)\nMatches 1 of 9 Specialists", fillcolor="#F0EEF5", color="#6B5B95", style="rounded,filled,dashed"];
  CB [label="ContextBuilder &amp; MemoryService\nInjects Active Context + Untrusted Wrapping", fillcolor="#F0EEF5", color="#6B5B95", style="rounded,filled,dashed"];
  GW [label="LlmGateway &amp; MockLlmGateway\nOllamaAdapter | GeminiAdapter | OpenRouterAdapter", fillcolor="#F0EEF5", color="#6B5B95", style="rounded,filled,dashed"];
  TR [label="ToolRegistry + PolicyEngine\n24 Registered Tools (of 75 Listed Names)\nT0-T3 Risk Tier Confirmation Gate", fillcolor="#F8E7E7", color="#B91C1C"];
  DOM [label="Deterministic Domain Services\n(EventService, OrganizationService, etc.)", fillcolor="#E7F1EA", color="#176B63"];

  UI -> RT [style="dashed"];
  RT -> IR [style="dashed"]; RT -> CB [style="dashed"]; RT -> GW [style="dashed"]; RT -> TR [style="dashed"];
  TR -> DOM [label="authorized execution", style="dashed"];
}}''')

add("ai-frozen", "ai_02_agent_lifecycle_fsm", f'''digraph ai_02 {{
  rankdir=LR; nodesep=0.35; ranksep=0.5;
  labelloc="t"; label=<<b>Figure 24.2 — [FROZEN] AgentRunStatus &amp; AgentConfirmation Lifecycles</b><br/><font point-size="9" color="#64748B">Source: schema.prisma (AgentRunStatus, ConfirmationStatus) &amp; agent-runtime.ts</font>>;
{HEADER}
  PENDING -> RUNNING -> WAITING_CONFIRMATION -> RUNNING;
  RUNNING -> COMPLETED; RUNNING -> FAILED; RUNNING -> CANCELLED; RUNNING -> TIMED_OUT;
  subgraph cluster_conf {{
    label="ConfirmationStatus (T2 / T3 Tool Gates)"; color="#6B5B95"; style="dashed";
    C_P [label="PENDING", fillcolor="#F0EEF5", color="#6B5B95"];
    C_A [label="APPROVED", fillcolor="#E7F1EA", color="#176B63"];
    C_D [label="DENIED", fillcolor="#F8E7E7", color="#B91C1C"];
    C_E [label="EXPIRED", fillcolor="#EEEEEE", color="#475569"];
    C_P -> C_A; C_P -> C_D; C_P -> C_E;
  }}
}}''')

add("ai-frozen", "ai_03_tool_registry_gap", f'''digraph ai_03 {{
  rankdir=LR; nodesep=0.25; ranksep=0.55;
  labelloc="t"; label=<<b>Figure 24.5 — [FROZEN] Specialist Configs (9) vs Physically Registered Tools (24)</b><br/><font point-size="9" color="#64748B">Empirical Code Audit: specialist.registry.ts Lists 75 Planned Tools; 24 Are Implemented &amp; Registered</font>>;
{HEADER}
  subgraph cluster_reg {{
    label="Implemented &amp; Registered Tool Files (24 Tools)"; style="solid"; color="#6B5B95"; bgcolor="#F9F8FC";
    F1 [label="mod01-02.tools.ts (9 tools)\nwhoami, list_memberships, switch_university,\nfind_people, check_academic_calendar,\ninvite_user (T2), assign_role (T3), list_clubs, get_club", fillcolor="#F0EEF5", color="#6B5B95"];
    F2 [label="mod03-events.tools.ts (11 tools)\nsearch_events, get_event, focus_event,\nclear_active_event, create_event, update_event,\nadd_schedule_item, add_event_session,\nattach_event_document, publish_event (T2),\ncancel_or_postpone_event (T3)", fillcolor="#F0EEF5", color="#6B5B95"];
    F3 [label="reasoning-*.tool.ts + mod13-memory.tools.ts (4)\nanalyze_date_and_venue_feasibility (T0),\nget_historical_event_benchmarks (T0),\nremember_fact (T1), forget_fact (T1)", fillcolor="#F0EEF5", color="#6B5B95"];
  }}
  Planned [label="6 Other Specialist Domains Configured\n(governance, work, finance, logistics,\naudience, liveops, postevent, admin)\n51 Listed Tool Names Unimplemented -&gt; Frozen", fillcolor="#EEEEEE", color="#64748B", style="rounded,filled,dashed"];
  F1 -> Planned [style="invis"];
}}''')

rendered = []
for rel_key, dot_src in DIAGRAMS.items():
    dot_path = os.path.join(DIAGRAMS_ROOT, f"{rel_key}.dot")
    svg_path = os.path.join(DIAGRAMS_ROOT, f"{rel_key}.svg")
    os.makedirs(os.path.dirname(dot_path), exist_ok=True)
    with open(dot_path, "w", encoding="utf-8") as f:
        f.write(dot_src)
    res = subprocess.run([DOT_BIN, "-Tsvg", dot_path, "-o", svg_path], capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"DOT failed for {rel_key}: {res.stderr}")
    rendered.append(svg_path)

print(f"Rendered {len(rendered)} Architecture/Behavioral/Security/Deployment/AI SVGs cleanly!")
