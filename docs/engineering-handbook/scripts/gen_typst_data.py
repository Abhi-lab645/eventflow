#!/usr/bin/env python3
"""
Deterministic Generator for Data-Driven Typst Includes & Deliverable B:
  1. docs/engineering-handbook/book/generated/tables.typ   (Metrics, Roles/Perms, API Summary, Tests, Migrations, Env, Git Milestones, AI Tools)
  2. docs/engineering-handbook/book/database-reference.typ (Deliverable B complete 132-model Data Dictionary + 72 Enums + 19 ERDs + RLS + Migrations)
"""
import json
import os
import re
import xml.etree.ElementTree as ET

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
ANALYSIS = os.path.join(REPO_ROOT, "docs/engineering-handbook/analysis")
BOOK_DIR = os.path.join(REPO_ROOT, "docs/engineering-handbook/book")
GEN_DIR = os.path.join(BOOK_DIR, "generated")
os.makedirs(GEN_DIR, exist_ok=True)


def load(name):
    with open(os.path.join(ANALYSIS, f"{name}.json"), "r", encoding="utf-8") as f:
        return json.load(f)


repo = load("repository-inventory")
db = load("database-inventory")
mig = load("migration-rls-inventory")
routes = load("route-inventory")
tests = load("test-inventory")
hist = load("history-inventory")
perms_roles = load("permission-role-inventory")
ai = load("ai-inventory")
envs = load("env-inventory")


def esc(s):
    if s is None:
        return "—"
    s = str(s)
    # Escape Typst markup tokens when placed inside [...]
    s = s.replace("\\", "\\\\")
    for ch in ["#", "$", "*", "_", "`", "[", "]", "<", ">", "@", "~"]:
        s = s.replace(ch, "\\" + ch)
    return s


def code_esc(s):
    s = str(s or "—").replace("`", "'")
    return f"`{s}`"


def breakable_code(s):
    """Allow long SQL identifiers to wrap at separators inside narrow table cells."""
    s = str(s or "—").replace("`", "'")
    s = s.replace("_", "_\u200b")
    return f"`{s}`"


# =============================================================
# 1. Parse exact role -> permission sets from packages/db/src/role-configs.ts
# =============================================================
with open(os.path.join(REPO_ROOT, "packages/db/src/role-configs.ts"), "r", encoding="utf-8") as f:
    rc_text = f.read()

all_perm_codes = [p["code"] for p in perms_roles["permissions"]]
role_perm_map = {}
role_perm_map["SUPERADMIN"] = set(all_perm_codes)
role_perm_map["UNIVERSITY_ADMIN"] = set(c for c in all_perm_codes if c != "pii.read")
for r_match in re.finditer(r'code:\s*"([A-Z_]+)"[\s\S]*?permissions:\s*\[([\s\S]*?)\]', rc_text):
    rcode = r_match.group(1)
    plist = re.findall(r'"([a-z0-9_.]+)"', r_match.group(2))
    if plist:
        role_perm_map[rcode] = set(plist)

role_codes_order = ["SUPERADMIN", "UNIVERSITY_ADMIN", "HOD", "FACULTY_ADVISOR", "ORGANIZER", "FINANCE_OFFICER", "JUDGE", "VOLUNTEER", "STUDENT"]
short_role_headers = ["SA", "UA", "HOD", "FA", "ORG", "FIN", "JDG", "VOL", "STU"]

lines_tables = ["// Auto-generated from verified JSON inventories (0b1518c)\n"]

# --- Role x Permission Matrix Table ---
lines_tables.append("#let role-permission-matrix = table(\n")
lines_tables.append("  columns: (24%, 13%, " + ", ".join(["7%"] * 9) + "),\n")
lines_tables.append("  align: (left, left, " + ", ".join(["center"] * 9) + "),\n")
lines_tables.append("  table.header(\n    [*Permission Code*], [*Module*], " + ", ".join(f"[*{h}*]" for h in short_role_headers) + "\n  ),\n")
for p in perms_roles["permissions"]:
    c = p["code"]
    m = p["module"]
    cells = [code_esc(c), f"[{esc(m)}]"] + ["[Y]" if c in role_perm_map.get(rc, set()) else "[·]" for rc in role_codes_order]
    lines_tables.append("  " + ", ".join(cells) + ",\n")
lines_tables.append(")\n\n")

# --- API Endpoint Summary by Module + Key Endpoint Catalog ---
by_mod = {}
for ep in routes["endpoints"]:
    m = ep["module"]
    by_mod.setdefault(m, {"GET": 0, "POST": 0, "PUT": 0, "PATCH": 0, "DELETE": 0, "total": 0, "status": ep["deploymentStatus"]})
    by_mod[m][ep["method"]] = by_mod[m].get(ep["method"], 0) + 1
    by_mod[m]["total"] += 1

lines_tables.append("#let api-module-summary-table = table(\n")
lines_tables.append("  columns: (22%, 10%, 10%, 10%, 10%, 10%, 11%, 17%),\n")
lines_tables.append("  align: (left, right, right, right, right, right, right, left),\n")
lines_tables.append("  table.header([*Module*], [*GET*], [*POST*], [*PUT*], [*PATCH*], [*DEL*], [*Total*], [*Hosted Status*]),\n")
for mod, st in sorted(by_mod.items()):
    status_lbl = "Excluded (404)" if st["status"] == "EXCLUDED_AI_404" else "Active Non-AI"
    lines_tables.append(f"  {code_esc(mod)}, [{st['GET']}], [{st['POST']}], [{st['PUT']}], [{st['PATCH']}], [{st['DELETE']}], [*{st['total']}*], [{esc(status_lbl)}],\n")
lines_tables.append(")\n\n")

# Complete 377-endpoint compact index for Appendix inside Handbook
lines_tables.append("#let complete-api-index-table = {\n  set text(size: 7.3pt)\n  table(\n")
lines_tables.append("    columns: (8%, 9%, 37%, 15%, 17%, 14%),\n")
lines_tables.append("    table.header([*ID*], [*Method*], [*Canonical Mounted Path(s)*], [*Module*], [*Service / Handler*], [*Auth / Status*]),\n")
for ep in routes["endpoints"]:
    cpath = ep["canonicalPaths"][0] if ep["canonicalPaths"] else ep["localPath"]
    svcs = ", ".join(ep["services"][:2]) if ep["services"] else "Router inline"
    auth_st = "404 Disabled" if ep["deploymentStatus"] == "EXCLUDED_AI_404" else ("Session + Origin" if (ep["authRequired"] and ep["originGuard"]) else ("Session Auth" if ep["authRequired"] else "Public / Bootstrap"))
    lines_tables.append(f"    [{ep['id']}], [*{ep['method']}*], {code_esc(cpath)}, {code_esc(ep['module'])}, {code_esc(svcs)}, [{esc(auth_st)}],\n")
lines_tables.append("  )\n}\n\n")

# --- AI Registered Tools Table ---
lines_tables.append("#let registered-ai-tools-table = table(\n")
lines_tables.append("  columns: (28%, 15%, 10%, 22%, 25%),\n")
lines_tables.append("  table.header([*Tool Name*], [*Specialist*], [*Tier*], [*Permission*], [*Source File*]),\n")
for t in ai["registeredTools"]:
    lines_tables.append(f"  {code_esc(t['name'])}, {code_esc(t['specialist'])}, [*{t['riskTier']}*], {code_esc(t['permissionCode'] or 'none')}, {code_esc(t['file'].replace('apps/api/src/specialists/tools/', ''))},\n")
lines_tables.append(")\n\n")

# --- Specialist Configs Coverage Table ---
lines_tables.append("#let specialist-coverage-table = table(\n")
lines_tables.append("  columns: (18%, 26%, 12%, 14%, 30%),\n")
lines_tables.append("  table.header([*Specialist ID*], [*Role Name*], [*Listed*], [*Registered*], [*Implementation Status*]),\n")
reg_set = {t["name"] for t in ai["registeredTools"]}
for sp in ai["specialists"]:
    impl_cnt = sum(1 for tn in sp["listedTools"] if tn in reg_set)
    st = "Complete (tools wired)" if impl_cnt == sp["listedToolCount"] else ("Partial (tools wired)" if impl_cnt > 0 else "Config & prompt only (0 tools)")
    lines_tables.append(f"  {code_esc(sp['id'])}, [{esc(sp['name'])}], [{sp['listedToolCount']}], [*{impl_cnt}*], [{esc(st)}],\n")
lines_tables.append(")\n\n")

# --- Git Commit Milestones Table ---
lines_tables.append("#let git-commit-table = {\n  set text(size: 7.6pt)\n  table(\n")
lines_tables.append("    columns: (12%, 14%, 74%),\n")
lines_tables.append("    table.header([*Commit*], [*Date*], [*Commit Message*]),\n")
for c in hist["commits"]:
    lines_tables.append(f"    {code_esc(c['shortSha'])}, [{c['date']}], [{esc(c['subject'])}],\n")
lines_tables.append("  )\n}\n\n")

# --- Test Suite Summary Table ---
by_cat = {}
for s in tests["suites"]:
    cat = s["category"]
    by_cat.setdefault(cat, {"files": 0, "cases": 0})
    by_cat[cat]["files"] += 1
    by_cat[cat]["cases"] += s["testCount"]

lines_tables.append("#let test-summary-table = table(\n")
lines_tables.append("  columns: (28%, 12%, 16%, 44%),\n")
lines_tables.append("  table.header([*Test Category*], [*Files*], [*Static Declarations*], [*2026-11-28 Observed Verification Status*]),\n")
cat_notes = {
    "WEB_COMPONENT_UNIT": "PASSED: Vitest runtime ran 70 files / 394 tests cleanly (including dynamic cases).",
    "API_DOMAIN_INTEGRATION": "PARTIAL RUN: Non-AI exclusion (3/3 passed). Full integration suite requires owner/migrated local DB.",
    "TENANT_ISOLATION": "Tested locally via withTenantContext(asRestrictedAppRole: true); Neon role verified 42501.",
    "AI_FROZEN_SUITE": "FROZEN: 283 test declarations preserved intact; not executed per AI freeze policy.",
}
for cat, st in sorted(by_cat.items()):
    lines_tables.append(f"  {code_esc(cat)}, [{st['files']}], [*{st['cases']}*], [{esc(cat_notes.get(cat, 'Inspected'))}],\n")
lines_tables.append(")\n\n")

# --- Env Var Inventory Table ---
lines_tables.append("#let env-vars-table = {\n  set text(size: 7.5pt)\n  table(\n")
lines_tables.append("    columns: (32%, 14%, 54%),\n")
lines_tables.append("    table.header([*Variable Name*], [*Refs*], [*Primary Source Usage*]),\n")
for ev in envs:
    sample = ", ".join(f.replace("apps/api/src/", "api:").replace("apps/web/src/", "web:") for f in ev["files"][:2])
    if len(ev["files"]) > 2:
        sample += f" (+{len(ev['files']) - 2})"
    lines_tables.append(f"    {code_esc(ev['name'])}, [{len(ev['files'])}], {code_esc(sample)},\n")
lines_tables.append("  )\n}\n")

with open(os.path.join(GEN_DIR, "tables.typ"), "w", encoding="utf-8") as f:
    f.write("".join(lines_tables))

# =============================================================
# 2. Generate Complete Deliverable B: book/database-reference.typ
# =============================================================
db_ref = [
    '#import "_theme.typ": *\n',
    '#show: handbook-doc.with(\n  title: "EventFlow — Complete Database Schema & ERD Reference",\n  short-title: "EventFlow V3 · Database Schema & ERD Reference",\n)\n\n',
    f'''#cover-page(
  badge: "DATABASE ENGINEERING REFERENCE",
  title: "EventFlow",
  subtitle: "Database Schema, Physical Model & ERD Reference",
  tagline: "Complete Crow's Foot ERDs, 132-model data dictionary, 72 enum contracts, 43 SQL migrations, and PostgreSQL Row-Level Security matrix.",
  edition: "Project Evaluation Edition · v1.0 · Schema SHA-256: {db['schemaSha256'][:12]}",
  hero-diagram: "/docs/engineering-handbook/diagrams/database/erd_01_conceptual_overview.svg",
  metadata-rows: (
    ([*Prisma Models*], [{repo['counts']['prismaModels']} models across 16 domain clusters]),
    ([*Domain Enums*], [{repo['counts']['prismaEnums']} PostgreSQL native enum types]),
    ([*Foreign Keys*], [{repo['counts']['prismaRelations']} explicit relational foreign-key definitions]),
    ([*SQL Migrations*], [{repo['counts']['sqlMigrations']} sequential migrations (`0001_init` .. `0043_role_access_withdraw_rls`)]),
    ([*RLS Coverage*], [{repo['counts']['rlsEnabledTables']} FORCE RLS tables ({repo['counts']['rlsPolicyCountNetActive']} active net policies) + 4 global bootstrap/catalog tables]),
    ([*Git Snapshot*], [`{repo['git']['headShort']}` (`{repo['git']['branch']}`) · {repo['git']['headDate'][:10]}]),
  ),
)\n\n''',
    "#outline(title: \"Table of Contents\", depth: 2, indent: 1.2em)\n#pagebreak()\n\n",
    "= 1. Database Architecture & Physical Modeling Summary\n\n",
    f"EventFlow's persistent storage layer runs on PostgreSQL 16+ (pgvector/pg16 in local Docker Compose; managed PostgreSQL 16/17 on Neon Free Tier for cloud production) accessed through Prisma ORM v6.19.3 (`{db['schemaPath']}`). Every physical table name is mapped via `@@map(...)` to snake_case PostgreSQL identifiers under schema `public`.\n\n",
    "== 1.1 Key Physical Modeling Decisions\n",
    "- *UUID Primary Keys:* Every core entity uses `String @id @default(uuid()) @db.Uuid` mapped cleanly to PostgreSQL `uuid`.\n",
    "- *Strict Multi-Tenant Partitioning:* 73 domain tables carry a non-null `university_id` column paired with composite tenant indexes; 55 child/derived tables inherit isolation via `EXISTS (...)` foreign-key RLS predicates; 4 tables (`users`, `user_sessions`, `verification_tokens`, `permissions`) remain outside tenant RLS for authentication bootstrap and global permission lookup.\n",
    "- *Database-Level Concurrency Controls:* Migration `0017_venue_booking_concurrency_exclusion` enables `btree_gist` and enforces `EXCLUDE USING gist (\"university_id\" WITH =, \"venue_id\" WITH =, tsrange(\"start_time\", \"end_time\", '[)') WITH &&) WHERE (status = 'CONFIRMED')` on `venue_bookings`. Ticket and seat registration paths acquire explicit row locks via `SELECT id FROM public.events ... FOR UPDATE`.\n",
    "- *Monetary Representation:* All financial amounts (budgets, expenses, ledger transactions, settlements) are stored as integer minor currency units (`BigInt` / paise) rather than floating-point decimals.\n\n",
    "#diag-figure(\"/docs/engineering-handbook/diagrams/database/erd_01_conceptual_overview.svg\", \"ERD 01\", \"Conceptual Database Architecture (16 Domain Clusters / 132 Models)\", scope: \"Complete Prisma Schema\", status: \"Active + 11 Frozen AI Models\", evidence: \"packages/db/prisma/schema.prisma\", max-height: 100mm)\n\n",
    "#pagebreak()\n= 2. Complete Domain Entity-Relationship Diagram Atlas (ERD 02 – ERD 19)\n\n",
    "All 18 detailed domain ERDs below are rendered deterministically from `database-inventory.json` using Crow's Foot notation. Portrait and landscape pages follow each diagram's aspect ratio to preserve readability.\n\n",
]

erd_list = [
    ("erd_02_auth_identity", "ERD 02", "Authentication & User Identity (01A)", "Active Identity Domain", "User, UserSession, VerificationToken, ExternalAuthIdentity, OAuthTransaction, UserProfile, ChannelIdentity"),
    ("erd_03_institutions_onboarding", "ERD 03", "Institutions, Onboarding & Tenant Roots (01B)", "Active Tenant Domain", "University, InstitutionApplication, Draft, Review, InstitutionPublicProfile, TenantAiQuota"),
    ("erd_04_membership_rbac", "ERD 04", "Membership, Roles, Invitations & RBAC (01C)", "Active RBAC Domain", "UniversityMembership, Role, Permission, RolePermission, MembershipRole, UserInvitation, RoleAccessRequest"),
    ("erd_05_organization", "ERD 05", "Institutional Organization Hierarchy (02)", "Active Org Domain", "Campus, Department, Club, ClubMembership, Committee, CommitteeMembership, AcademicTerm"),
    ("erd_06_events_calendar", "ERD 06", "Events, Sessions, Schedules & Academic Calendar (03)", "Active Event Domain", "11 models anchored on Event and AcademicCalendar"),
    ("erd_07_proposals_approvals", "ERD 07", "Proposals, Approval Policies & Multi-Stage Governance (04)", "Active Governance Domain", "10 models linking EventProposal -> ApprovalRequest -> ApprovalDecision"),
    ("erd_08_registration_forms", "ERD 08", "Dynamic Registration Forms, Responses & Groups (08A)", "Active Registration Domain", "RegistrationForm, Question, Option, Registration, Answer, Group"),
    ("erd_09_tickets_waitlist", "ERD 09", "Tickets, Capacity & FIFO Waitlist Queue (08B)", "Active Ticketing Domain", "Ticket, WaitlistEntry, Registration, RegistrationForm"),
    ("erd_10_attendance_sessions", "ERD 10", "Multi-Session Attendance & Check-In (08C)", "Active Attendance Domain", "AttendanceRecord linked to EventSession, Ticket, Registration"),
    ("erd_11_teams_tasks", "ERD 11", "Event Teams, Operational Staff & Kanban Tasks (05)", "Active Operations Domain", "8 models covering Team, EventStaffAssignment, Task, Checklists, Dependencies"),
    ("erd_12_finance_sponsorships", "ERD 12", "Budgets, Expense Requests, Ledger & Sponsorships (06)", "Active Finance Domain", "10 models tracking paise budgets, expenses, receipts, sponsors"),
    ("erd_13_venues_logistics", "ERD 13", "Venues, Conflict-Free Bookings & Resource Logistics (07)", "Active Logistics Domain", "Venue, VenueBooking (GiST exclusion), Resource, ResourceBooking, InventoryMovement"),
    ("erd_14_comms_liveops", "ERD 14", "Communications, Notifications, Readiness & Live Ops (09 & 10)", "Active Comms & LiveOps", "10 models covering Announcements, Notifications, Readiness Checklists, Incidents"),
    ("erd_15_judging", "ERD 15", "Competition Rubrics, Submissions, Judging & Results (11)", "Active Judging Domain", "8 models linking JudgingRubric, Submission, Score, Result"),
    ("erd_16_certificates_post_event", "ERD 16", "Certificates, Feedback Surveys, Reports & Settlement (12)", "Active Post-Event Domain", "8 models including CertificateTemplate, Certificate, FeedbackResponse, EventSettlement"),
    ("erd_17_audit_files_workflows", "ERD 17", "Audit Logs, Signed Files, Idempotency, Outbox & Workflows (14)", "Active Infrastructure", "13 models covering AuditLog, File, FileAccessGrant, IdempotencyKey, OutboxEvent, Workflow"),
    ("erd_18_ai_frozen_conversations", "ERD 18", "[FROZEN] AI Conversations, Messages & Scoped Memory (13A)", "Frozen / Excluded from Deploy", "Conversation, Participant, Message, Attachment, AgentMemory, MemorySource"),
    ("erd_19_ai_frozen_runtime", "ERD 19", "[FROZEN] AI Agent Runs, Plans, Tools & Confirmations (13B)", "Frozen / Excluded from Deploy", "AgentRun, AgentPlan, AgentPlanStep, ToolExecution, AgentConfirmation"),
]

for idx, (fn, num, ttl, st, ev) in enumerate(erd_list):
    svg_path = f"/docs/engineering-handbook/diagrams/database/{fn}.svg"
    if idx == 0:
        # The first tall ERD shares the section-opening portrait page.
        helper = "diag-figure"
        size_arg = ", max-height: 145mm"
    else:
        viewbox = ET.parse(os.path.join(REPO_ROOT, svg_path.lstrip("/"))).getroot().attrib["viewBox"].split()
        aspect = float(viewbox[2]) / float(viewbox[3])
        helper = "portrait-erd" if aspect < 0.95 else "landscape-erd"
        size_arg = ""
    db_ref.append(f'#{helper}("{svg_path}", "{num}", "{esc(ttl)}", scope: "Domain Physical Schema", status: "{esc(st)}", evidence: "schema.prisma ({esc(ev)})"{size_arg})\n')

# Section 3: Complete 132-Model Data Dictionary
rls_set = set(mig["rlsEnabledTables"])
net_pol_map = {}
for np in mig["netPolicies"]:
    net_pol_map.setdefault(np["tableName"], []).append(np["policyName"])

db_ref.append("\n= 3. Complete Data Dictionary (All 132 Models)\n\n")
db_ref.append("Every model declared in `packages/db/prisma/schema.prisma` is documented below by domain, with physical table mapping, tenant isolation policy, foreign-key references, indexes, and complete scalar attributes.\n\n")

models_by_dom = {}
for m in db["models"]:
    models_by_dom.setdefault(m["domain"], []).append(m)

for dom, mlist in sorted(models_by_dom.items()):
    db_ref.append(f"== {esc(dom.replace('_', ' '))} ({len(mlist)} Models)\n\n")
    for m in sorted(mlist, key=lambda x: x["name"]):
        tbl = m["tableName"]
        pols = net_pol_map.get(tbl, [])
        if tbl in rls_set:
            rls_note = f"FORCE RLS ({', '.join(pols[:3])}{'...' if len(pols) > 3 else ''})"
        else:
            rls_note = "Global Bootstrap/Catalog (Outside RLS)"
        fk_map = {}
        for fk in m["foreignKeys"]:
            for col in fk["fromColumns"]:
                fk_map[col] = f"{fk['targetModel']}.{fk['toColumns'][0] if fk['toColumns'] else 'id'}"

        db_ref.append(f"=== {esc(m['name'])} (table: `{tbl}`)\n")
        db_ref.append(f"*Domain:* {esc(dom)} | *Tenant Scope:* `{ 'university_id' if m['hasUniversityId'] else 'Derived / Global' }` | *RLS:* {esc(rls_note)} | *Indexes:* {len(m['indexes'])}, *Uniques:* {len(m['uniques'])}\n\n")
        db_ref.append("#{\n  set text(size: 6.9pt)\n  table(\n    columns: (24%, 25%, 6%, 9%, 13%, 23%),\n")
        db_ref.append("    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),\n")
        for fld in m["fields"]:
            colname = fld["columnName"]
            ptype = fld["type"] + ("[]" if fld["isList"] else "")
            nullable = "NO" if fld["isRequired"] else "YES"
            keys = []
            if fld["isId"]: keys.append("PK")
            if fld["name"] in fk_map or colname in fk_map: keys.append("FK")
            if fld["isUnique"]: keys.append("UQ")
            key_str = "/".join(keys) if keys else "—"
            dval = fld["defaultValue"]
            if isinstance(dval, dict):
                dstr = f"{dval.get('name', 'fn')}()"
            elif dval is None:
                dstr = "—"
            else:
                dstr = str(dval)
            fk_target = fk_map.get(fld["name"]) or fk_map.get(colname) or "—"
            db_ref.append(f"    [{esc(colname)}], [{esc(ptype)}], [{nullable}], [*{key_str}*], [{esc(dstr)}], [{esc(fk_target)}],\n")
        db_ref.append("  )\n}\n\n")

# Section 4: Complete 72 Enums
db_ref.append("= 4. Complete Domain Enum Reference (72 Enums)\n\n")
db_ref.append("#{\n  set text(size: 7.6pt)\n  table(\n    columns: (26%, 10%, 64%),\n    table.header([*Enum Name*], [*Count*], [*Permitted Values*]),\n")
for en in sorted(db["enums"], key=lambda x: x["name"]):
    vals = ", ".join(en["values"])
    db_ref.append(f"    {code_esc(en['name'])}, [{len(en['values'])}], {code_esc(vals)},\n")
db_ref.append("  )\n}\n\n")

# Section 5: Complete 43 SQL Migrations + RLS Summary
db_ref.append("= 5. Migration History (43 SQL Migrations) & Net Active RLS Matrix\n\n")
db_ref.append("#{\n  set text(size: 7.5pt)\n  table(\n    columns: (48%, 12%, 20%, 20%),\n    table.header([*Migration Folder*], [*SQL Lines*], [*Extensions / Exclusions*], [*Roles Created*]),\n")
for mg in mig["migrations"]:
    feats = []
    if mg["extensions"]: feats.extend(mg["extensions"])
    if mg["hasExcludeUsing"]: feats.append("EXCLUDE USING gist")
    feat_str = ", ".join(feats) if feats else "DDL / RLS"
    role_str = ", ".join(mg["rolesCreated"]) if mg["rolesCreated"] else "—"
    db_ref.append(f"    {code_esc(mg['id'])}, [{mg['lines']}], [{esc(feat_str)}], {code_esc(role_str)},\n")
db_ref.append("  )\n}\n\n")

db_ref.append("== 5.1 Complete Net Active PostgreSQL RLS Policy Inventory\n\n")
db_ref.append("#{\n  set text(size: 7.0pt)\n  table(\n    columns: (24%, 30%, 25%, 21%),\n    table.header([*Physical Table*], [*Policy Name*], [*Origin Migration*], [*Mechanism*]),\n")
for np in mig["netPolicies"]:
    db_ref.append(f"    {breakable_code(np['tableName'])}, {breakable_code(np['policyName'])}, {breakable_code(np['migration'])}, [{esc(np['kind'])}],\n")
db_ref.append("  )\n}\n")

with open(os.path.join(BOOK_DIR, "database-reference.typ"), "w", encoding="utf-8") as f:
    f.write("".join(db_ref))

print(f"Generated book/generated/tables.typ and book/database-reference.typ ({len(db['models'])} models, {len(db['enums'])} enums, {len(mig['migrations'])} migrations).")
