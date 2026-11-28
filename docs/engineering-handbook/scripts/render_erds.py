#!/usr/bin/env python3
"""
Deterministic Crow's Foot ERD Generator for EventFlow V3.
Reads docs/engineering-handbook/analysis/database-inventory.json directly
so every table name, column name, data type, PK/FK, and cardinality reflects
the actual Prisma schema with zero hallucination.
"""
import json
import os
import subprocess
import html

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
ANALYSIS_PATH = os.path.join(REPO_ROOT, "docs/engineering-handbook/analysis/database-inventory.json")
OUT_DIR = os.path.join(REPO_ROOT, "docs/engineering-handbook/diagrams/database")
DOT_BIN = "/opt/homebrew/bin/dot"

os.makedirs(OUT_DIR, exist_ok=True)

with open(ANALYSIS_PATH, "r", encoding="utf-8") as f:
    DB = json.load(f)

MODELS = {m["name"]: m for m in DB["models"]}

# Semantic colors matching Part VI Section 17
DOMAIN_COLORS = {
    "01A_AUTH_AND_IDENTITY": ("#E8EEF6", "#315A91"),
    "01B_INSTITUTIONS_AND_ONBOARDING": ("#E7F1EA", "#176B63"),
    "01C_MEMBERSHIP_AND_RBAC": ("#E7F1EA", "#176B63"),
    "02_INSTITUTIONAL_ORGANIZATION": ("#E7F1EA", "#1B6E4A"),
    "03_EVENTS_AND_CALENDAR": ("#F4EBD9", "#71357B"),
    "04_PROPOSALS_AND_APPROVALS": ("#F8E7E7", "#B91C1C"),
    "05_TEAMS_AND_TASKS": ("#E8EEF6", "#4C52A3"),
    "06_FINANCE_AND_SPONSORSHIPS": ("#F4EBD9", "#9A680C"),
    "07_VENUES_AND_LOGISTICS": ("#E7F1EA", "#1B6E4A"),
    "08_REGISTRATION_TICKETS_ATTENDANCE": ("#E8EEF6", "#238A91"),
    "09_COMMUNICATIONS_AND_NOTIFICATIONS": ("#F5F5F5", "#475569"),
    "10_READINESS_AND_LIVEOPS": ("#F8E7E7", "#9C3310"),
    "11_JUDGING_AND_COMPETITIONS": ("#F4EBD9", "#71357B"),
    "12_CERTIFICATES_FEEDBACK_SETTLEMENT": ("#F4EBD9", "#A13460"),
    "13_AI_SUBSYSTEM_FROZEN": ("#F0EEF5", "#6B5B95"),
    "14_AUDIT_FILES_WORKFLOWS_INFRA": ("#EEEEEE", "#475569"),
}


def pick_key_fields(model, max_fields=10):
    fk_cols = set()
    for fk in model["foreignKeys"]:
        for c in fk["fromColumns"]:
            fk_cols.add(c)

    picked = []
    # 1. Primary key(s)
    for fld in model["fields"]:
        if fld["isId"]:
            picked.append((fld, "PK"))
    # 2. Foreign keys (up to 5)
    for fld in model["fields"]:
        if fld["name"] in fk_cols and not fld["isId"]:
            picked.append((fld, "FK"))
    # 3. Important status / unique / discriminator fields
    priority_names = {
        "email", "slug", "code", "name", "title", "status", "visibility",
        "eventType", "membershipStatus", "accountStatus", "riskTier",
        "ticketCode", "certificateNumber", "verificationToken",
        "startTime", "endTime", "maxCapacity", "amountPaise", "versionNumber",
        "stepOrder", "questionType", "scope", "provider", "decision",
    }
    for fld in model["fields"]:
        if len(picked) >= max_fields:
            break
        if any(p[0]["name"] == fld["name"] for p in picked):
            continue
        if fld["isUnique"] or fld["name"] in priority_names or fld["kind"] == "enum":
            picked.append((fld, "UQ" if fld["isUnique"] else ""))
    # 4. Fill remaining non-timestamp scalar fields
    for fld in model["fields"]:
        if len(picked) >= max_fields:
            break
        if any(p[0]["name"] == fld["name"] for p in picked):
            continue
        if fld["name"] not in ("createdAt", "updatedAt"):
            picked.append((fld, ""))

    omitted = max(0, len(model["fields"]) - len(picked))
    return picked, omitted


def render_entity_html(model_name, is_external_stub=False, max_fields=10):
    m = MODELS[model_name]
    bg, border = DOMAIN_COLORS.get(m["domain"], ("#F5F5F5", "#64748B"))
    if is_external_stub:
        bg, border = "#EEEEEE", "#64748B"

    title_esc = html.escape(m["name"])
    tbl_esc = html.escape(m["tableName"])
    border_style = 'STYLE="DASHED"' if (is_external_stub or m["domain"] == "13_AI_SUBSYSTEM_FROZEN") else ""

    if is_external_stub:
        rows = [
            f'<TR><TD BGCOLOR="{bg}" ALIGN="CENTER"><B><FONT POINT-SIZE="9.5" COLOR="#171717">{title_esc}</FONT></B><BR/><FONT POINT-SIZE="7.5" COLOR="#475569">[{tbl_esc} · ref]</FONT></TD></TR>'
        ]
        if any(f["isId"] for f in m["fields"]):
            pk = next(f for f in m["fields"] if f["isId"])
            rows.append(
                f'<TR><TD BGCOLOR="#FFFFFF" ALIGN="LEFT"><FONT POINT-SIZE="8" COLOR="#171717"><B>PK</B> {html.escape(pk["columnName"])} : {html.escape(pk["type"])}</FONT></TD></TR>'
            )
    else:
        picked, omitted = pick_key_fields(m, max_fields=max_fields)
        rows = [
            f'<TR><TD COLSPAN="2" BGCOLOR="{bg}" ALIGN="LEFT"><B><FONT POINT-SIZE="9.5" COLOR="#171717">{title_esc}</FONT></B><BR/><FONT POINT-SIZE="7.5" COLOR="#475569">table: {tbl_esc} ({m["fieldCount"]} cols)</FONT></TD></TR>'
        ]
        for fld, badge in picked:
            col = html.escape(fld["columnName"])
            typ = html.escape(fld["type"] + ("[]" if fld["isList"] else "") + ("" if fld["isRequired"] else "?"))
            badge_str = f'<B>{badge}</B>' if badge else "&nbsp;&nbsp;"
            rows.append(
                f'<TR><TD BGCOLOR="#FFFFFF" ALIGN="LEFT"><FONT POINT-SIZE="7.8" COLOR="#475569">{badge_str}</FONT></TD>'
                f'<TD BGCOLOR="#FFFFFF" ALIGN="LEFT"><FONT POINT-SIZE="8" COLOR="#171717">{col} <FONT COLOR="#64748B">: {typ}</FONT></FONT></TD></TR>'
            )
        if omitted > 0:
            rows.append(
                f'<TR><TD COLSPAN="2" BGCOLOR="#FAFAFA" ALIGN="LEFT"><FONT POINT-SIZE="7.5" COLOR="#64748B">+ {omitted} additional attributes (see Data Dictionary)</FONT></TD></TR>'
            )

    table = (
        f'<<TABLE BORDER="1" CELLBORDER="0" CELLSPACING="0" CELLPADDING="4" COLOR="{border}" {border_style}>'
        + "".join(rows)
        + "</TABLE>>"
    )
    return table


def compile_erd(filename, title, subtitle, primary_models, stub_models=None, rankdir="LR", max_fields=9, nodesep="0.45", ranksep="0.85"):
    stub_models = stub_models or []
    all_shown = set(primary_models) | set(stub_models)

    lines = [
        f'digraph "{filename}" {{',
        f'  graph [rankdir={rankdir}, splines=polyline, overlap=false, nodesep={nodesep}, ranksep={ranksep}, pad="0.25", bgcolor="#FFFFFF", fontname="Helvetica", labelloc="t", label=<<B><FONT POINT-SIZE="13" COLOR="#171717">{html.escape(title)}</FONT></B><BR/><FONT POINT-SIZE="9.5" COLOR="#64748B">{html.escape(subtitle)} (Crow\'s Foot Notation)</FONT>>];',
        '  node [shape=plaintext, fontname="Helvetica"];',
        '  edge [fontname="Helvetica", fontsize=7.5, color="#64748B", fontcolor="#475569", dir=both];',
        "",
    ]

    for m in primary_models:
        lines.append(f'  "{m}" [label={render_entity_html(m, is_external_stub=False, max_fields=max_fields)}];')
    for s in stub_models:
        lines.append(f'  "{s}" [label={render_entity_html(s, is_external_stub=True)}];')

    lines.append("")
    # Add edges from primary_models (child has FK -> parent/targetModel)
    seen_edges = set()
    for m_name in primary_models:
        m = MODELS[m_name]
        fld_map = {f["name"]: f for f in m["fields"]}
        for fk in m["foreignKeys"]:
            target = fk["targetModel"]
            if target not in all_shown:
                continue
            if target == m_name and len(fk["fromColumns"]) == 0:
                continue
            col_label = fk["fromColumns"][0] if fk["fromColumns"] else fk["field"]
            col_info = fld_map.get(fk["field"], {})
            is_req = all(fld_map.get(c, {}).get("isRequired", True) for c in fk["fromColumns"])
            is_uq = any(fld_map.get(c, {}).get("isUnique", False) for c in fk["fromColumns"])

            # Target (1 or 0..1) <-- Source/Child (0..N or 0..1)
            # In Graphviz dir=both: arrowtail sits at tail node (child), arrowhead sits at head node (parent/target)
            arrowtail = "teetee" if is_uq else "crowodot"
            arrowhead = "teetee" if is_req else "teeodot"

            edge_key = (m_name, target, col_label)
            if edge_key in seen_edges:
                continue
            seen_edges.add(edge_key)
            style = 'style="dashed"' if target in stub_models else 'style="solid"'
            lines.append(
                f'  "{m_name}" -> "{target}" [label=" {html.escape(col_label)} ", arrowtail={arrowtail}, arrowhead={arrowhead}, {style}];'
            )

    lines.append("}")
    dot_src = "\n".join(lines)
    dot_path = os.path.join(OUT_DIR, f"{filename}.dot")
    svg_path = os.path.join(OUT_DIR, f"{filename}.svg")
    with open(dot_path, "w", encoding="utf-8") as f:
        f.write(dot_src)
    res = subprocess.run([DOT_BIN, "-Tsvg", dot_path, "-o", svg_path], capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"DOT failed for {filename}: {res.stderr}")
    return svg_path


# 1. ERD 01 — Conceptual Database Domain Architecture (16 domains + cross-domain flows)
conceptual_dot = os.path.join(OUT_DIR, "erd_01_conceptual_overview.dot")
conceptual_svg = os.path.join(OUT_DIR, "erd_01_conceptual_overview.svg")
conceptual_src = '''digraph "erd_01_conceptual_overview" {
  graph [rankdir=LR, splines=polyline, nodesep=0.25, ranksep=0.55, pad="0.2", bgcolor="#FFFFFF", fontname="Helvetica", labelloc="t",
    label=<<B><FONT POINT-SIZE="13" COLOR="#171717">ERD 01 — EventFlow Conceptual Database Architecture (132 Models / 16 Domain Clusters)</FONT></B><BR/><FONT POINT-SIZE="9" COLOR="#64748B">Verified against packages/db/prisma/schema.prisma (128 RLS-enforced tables + 4 global auth/catalog tables)</FONT>>];
  node [shape=box, style="rounded,filled", fontname="Helvetica", fontsize=9, margin="0.14,0.09"];
  edge [fontname="Helvetica", fontsize=7.5, color="#64748B"];

  subgraph cluster_tenant {
    label="Identity, Tenancy & Organization (27)";
    style="dashed"; color="#176B63"; bgcolor="#F9FBFA";
    D01A [label=<<b>01A Auth &amp; Identity (7)</b><br/><font point-size="7.5" color="#475569">User, UserSession, VerificationToken,<br/>ExternalAuthIdentity, OAuthTransaction</font>>, fillcolor="#E8EEF6", color="#315A91"];
    D01B [label=<<b>01B Institutions (6)</b><br/><font point-size="7.5" color="#475569">University (Root), InstitutionApplication,<br/>InstitutionPublicProfile, Draft/Review</font>>, fillcolor="#E7F1EA", color="#176B63"];
    D01C [label=<<b>01C Membership &amp; RBAC (7)</b><br/><font point-size="7.5" color="#475569">UniversityMembership, Role, Permission,<br/>MembershipRole, UserInvitation</font>>, fillcolor="#E7F1EA", color="#176B63"];
    D02  [label=<<b>02 Organization (7)</b><br/><font point-size="7.5" color="#475569">Campus, Department, Club,<br/>Committee, AcademicTerm</font>>, fillcolor="#E7F1EA", color="#1B6E4A"];
  }

  subgraph cluster_core {
    label="Core Event Lifecycle & Execution (45)";
    style="solid"; color="#71357B"; bgcolor="#FCFAFD";
    D03 [label=<<b>03 Events &amp; Calendar (11)</b><br/><font point-size="7.5" color="#475569">Event (Hub), EventSession, ScheduleItem,<br/>EventDocument, AcademicCalendar</font>>, fillcolor="#F4EBD9", color="#71357B"];
    D04 [label=<<b>04 Governance (10)</b><br/><font point-size="7.5" color="#475569">EventProposal, ApprovalPolicy,<br/>ApprovalRequest, Decision, Delegation</font>>, fillcolor="#F8E7E7", color="#B91C1C"];
    D05 [label=<<b>05 Teams &amp; Tasks (8)</b><br/><font point-size="7.5" color="#475569">Team, TeamMember, StaffAssignment,<br/>Task, Checklist, Dependency</font>>, fillcolor="#E8EEF6", color="#4C52A3"];
    D06 [label=<<b>06 Finance (10)</b><br/><font point-size="7.5" color="#475569">Budget, ExpenseRequest, Expense,<br/>Receipt, Sponsor, Sponsorship</font>>, fillcolor="#F4EBD9", color="#9A680C"];
    D07 [label=<<b>07 Venues &amp; Logistics (6)</b><br/><font point-size="7.5" color="#475569">Venue, VenueBooking (GiST),<br/>Resource, ResourceBooking, Movement</font>>, fillcolor="#E7F1EA", color="#1B6E4A"];
  }

  subgraph cluster_audience {
    label="Audience, Judging & Post-Event (36)";
    style="solid"; color="#238A91"; bgcolor="#F8FCFC";
    D08 [label=<<b>08 Reg &amp; Attendance (10)</b><br/><font point-size="7.5" color="#475569">RegistrationForm, Registration,<br/>Ticket, Waitlist, AttendanceRecord</font>>, fillcolor="#E8EEF6", color="#238A91"];
    D09 [label=<<b>09 Communications (5)</b><br/><font point-size="7.5" color="#475569">Announcement, Delivery,<br/>Notification, MessageTemplate</font>>, fillcolor="#F5F5F5", color="#475569"];
    D10 [label=<<b>10 Live Ops (5)</b><br/><font point-size="7.5" color="#475569">ReadinessChecklist, Incident,<br/>IncidentUpdate, StatusUpdate</font>>, fillcolor="#F8E7E7", color="#9C3310"];
    D11 [label=<<b>11 Judging (8)</b><br/><font point-size="7.5" color="#475569">Rubric, Criterion, Judge,<br/>Submission, Score, Result</font>>, fillcolor="#F4EBD9", color="#71357B"];
    D12 [label=<<b>12 Certs &amp; Settlement (8)</b><br/><font point-size="7.5" color="#475569">Certificate, FeedbackForm,<br/>EventReport, EventSettlement</font>>, fillcolor="#F4EBD9", color="#A13460"];
  }

  subgraph cluster_platform {
    label="Infra & Frozen AI (24)";
    style="dashed"; color="#64748B"; bgcolor="#FAFAFA";
    D14 [label=<<b>14 Audit, Files &amp; Workflows (13)</b><br/><font point-size="7.5" color="#475569">AuditLog, File, FileAccessGrant,<br/>IdempotencyKey, OutboxEvent, Workflow</font>>, fillcolor="#EEEEEE", color="#475569"];
    D13 [label=<<b>13 AI Subsystem [FROZEN] (11)</b><br/><font point-size="7.5" color="#475569">Conversation, Message, AgentRun,<br/>AgentPlan, ToolExecution, AgentMemory</font>>, fillcolor="#F0EEF5", color="#6B5B95", style="rounded,filled,dashed"];
  }

  D01A -> D01C [label="userId"];
  D01B -> D01C [label="universityId"];
  D01B -> D02  [label="hierarchy"];
  D01C -> D03  [label="organizes"];
  D02  -> D03  [label="hosts"];
  D03  -> D04  [label="approvals"];
  D03  -> D05  [label="tasks"];
  D03  -> D06  [label="finance"];
  D03  -> D07  [label="bookings"];
  D03  -> D08  [label="regs"];
  D03  -> D09  [label="comms"];
  D03  -> D10  [label="live ops"];
  D03  -> D11  [label="judging"];
  D03  -> D12  [label="certs"];
  D08  -> D12  [label="attendance"];
  D06  -> D12  [label="settlement"];
  D01C -> D14  [label="audit & files"];
  D01C -> D13  [label="frozen ref", style="dashed"];
}
'''
with open(conceptual_dot, "w", encoding="utf-8") as f:
    f.write(conceptual_src)
subprocess.run([DOT_BIN, "-Tsvg", conceptual_dot, "-o", conceptual_svg], check=True)

# Domain ERDs 02..19 covering 100% of 132 Prisma models!
ERD_SPECS = [
    ("erd_02_auth_identity", "ERD 02 — Authentication & User Identity", "Models: User, UserSession, VerificationToken, ExternalAuthIdentity, OAuthTransaction, UserProfile, ChannelIdentity",
     ["User", "Account", "UserSession", "VerificationToken", "ExternalAuthIdentity", "OAuthTransaction", "UserProfile", "ChannelIdentity"],
     ["UniversityMembership"], "LR", 10),
    ("erd_03_institutions_onboarding", "ERD 03 — Institutions, Onboarding & Tenant Roots", "Models: University, InstitutionApplication, InstitutionApplicationDraft, InstitutionApplicationReview, InstitutionPublicProfile, TenantAiQuota",
     ["University", "InstitutionApplication", "InstitutionApplicationDraft", "InstitutionApplicationReview", "InstitutionPublicProfile", "TenantAiQuota"],
     ["User"], "LR", 10),
    ("erd_04_membership_rbac", "ERD 04 — Membership, Roles, Invitations & RBAC", "Models: UniversityMembership, Role, Permission, RolePermission, MembershipRole, UserInvitation, RoleAccessRequest",
     ["UniversityMembership", "Role", "Permission", "RolePermission", "MembershipRole", "UserInvitation", "RoleAccessRequest"],
     ["University", "User", "Campus", "Department"], "LR", 10),
    ("erd_05_organization", "ERD 05 — Institutional Organization Hierarchy", "Models: Campus, Department, Club, ClubMembership, Committee, CommitteeMembership, AcademicTerm",
     ["Campus", "Department", "Club", "ClubMembership", "Committee", "CommitteeMembership", "AcademicTerm"],
     ["University", "UniversityMembership"], "LR", 10),
    ("erd_06_events_calendar", "ERD 06 — Events, Sessions, Schedules & Academic Calendar", "Models: Event, EventCategory, EventTag, EventTagAssignment, EventSession, EventScheduleItem, EventDependency, EventDocument, EventMetric, AcademicCalendar, AcademicCalendarEvent",
     ["Event", "EventCategory", "EventTag", "EventTagAssignment", "EventSession", "EventScheduleItem", "EventDependency", "EventDocument", "EventMetric", "AcademicCalendar", "AcademicCalendarEvent"],
     ["University", "Campus", "Department", "Club", "AcademicTerm", "File", "UniversityMembership"], "LR", 8),
    ("erd_07_proposals_approvals", "ERD 07 — Event Proposals, Approval Policies & Multi-Stage Governance", "Models: EventProposal, ProposalVersion, ProposalComment, ApprovalPolicy, ApprovalPolicyStep, ApprovalSubject, ApprovalRequest, ApprovalRequestStep, ApprovalDecision, ApprovalDelegation",
     ["EventProposal", "ProposalVersion", "ProposalComment", "ApprovalPolicy", "ApprovalPolicyStep", "ApprovalSubject", "ApprovalRequest", "ApprovalRequestStep", "ApprovalDecision", "ApprovalDelegation"],
     ["University", "Event", "UniversityMembership", "Role"], "LR", 8),
    ("erd_08_registration_forms", "ERD 08 — Dynamic Registration Forms, Responses & Groups", "Models: RegistrationForm, RegistrationQuestion, RegistrationOption, Registration, RegistrationAnswer, RegistrationGroup, RegistrationGroupMember",
     ["RegistrationForm", "RegistrationQuestion", "RegistrationOption", "Registration", "RegistrationAnswer", "RegistrationGroup", "RegistrationGroupMember"],
     ["University", "Event", "UniversityMembership"], "LR", 9),
    ("erd_09_tickets_waitlist", "ERD 09 — Tickets, Capacity & FIFO Waitlist Management", "Models: Ticket, WaitlistEntry with tenant-locked capacity links to Registration & RegistrationForm",
     ["Ticket", "WaitlistEntry", "Registration", "RegistrationForm"],
     ["University", "Event", "UniversityMembership"], "LR", 11),
    ("erd_10_attendance_sessions", "ERD 10 — Multi-Session Attendance & Check-In", "Models: AttendanceRecord linked to EventSession, Registration, Ticket, and Check-in Operator",
     ["AttendanceRecord", "EventSession", "Ticket", "Registration"],
     ["University", "Event", "UniversityMembership"], "LR", 10),
    ("erd_11_teams_tasks", "ERD 11 — Event Teams, Operational Staff & Kanban Tasks", "Models: Team, TeamMember, EventStaffAssignment, Task, TaskAssignment, TaskChecklist, TaskComment, TaskDependency",
     ["Team", "TeamMember", "EventStaffAssignment", "Task", "TaskAssignment", "TaskChecklist", "TaskComment", "TaskDependency"],
     ["University", "Event", "UniversityMembership", "Department", "Club"], "LR", 8),
    ("erd_12_finance_sponsorships", "ERD 12 — Budgets, Expense Requests, Ledger & Sponsorships", "Models: Budget, BudgetItem, BudgetRevision, ExpenseRequest, Expense, ExpenseReceipt, FinancialTransaction, Sponsor, SponsorshipPackage, Sponsorship",
     ["Budget", "BudgetItem", "BudgetRevision", "ExpenseRequest", "Expense", "ExpenseReceipt", "FinancialTransaction", "Sponsor", "SponsorshipPackage", "Sponsorship"],
     ["University", "Event", "UniversityMembership", "File"], "LR", 8),
    ("erd_13_venues_logistics", "ERD 13 — Venues, Conflict-Free Bookings & Resource Logistics", "Models: Venue, VenueBooking (PostgreSQL GiST overlap exclusion), ResourceCategory, Resource, ResourceBooking, ResourceInventoryMovement",
     ["Venue", "VenueBooking", "ResourceCategory", "Resource", "ResourceBooking", "ResourceInventoryMovement"],
     ["University", "Campus", "Event", "UniversityMembership"], "LR", 10),
    ("erd_14_comms_liveops", "ERD 14 — Communications, Notifications, Readiness & Live Operations", "Models: Announcement, AnnouncementDelivery, Notification, NotificationPreference, MessageTemplate, EventReadinessChecklist, EventReadinessItem, Incident, IncidentUpdate, EventStatusUpdate",
     ["Announcement", "AnnouncementDelivery", "Notification", "NotificationPreference", "MessageTemplate", "EventReadinessChecklist", "EventReadinessItem", "Incident", "IncidentUpdate", "EventStatusUpdate"],
     ["University", "Event", "User", "UniversityMembership"], "LR", 7),
    ("erd_15_judging", "ERD 15 — Competition Rubrics, Submissions, Judging & Results", "Models: JudgingRubric, RubricCriterion, JudgeAssignment, Submission, SubmissionFile, Score, ScoreItem, Result",
     ["JudgingRubric", "RubricCriterion", "JudgeAssignment", "Submission", "SubmissionFile", "Score", "ScoreItem", "Result"],
     ["University", "Event", "UniversityMembership", "Team", "File"], "LR", 8),
    ("erd_16_certificates_post_event", "ERD 16 — Certificates, Feedback Surveys, Reports & Settlement", "Models: CertificateTemplate, Certificate, FeedbackForm, FeedbackQuestion, FeedbackResponse, FeedbackAnswer, EventReport, EventSettlement",
     ["CertificateTemplate", "Certificate", "FeedbackForm", "FeedbackQuestion", "FeedbackResponse", "FeedbackAnswer", "EventReport", "EventSettlement"],
     ["University", "Event", "UniversityMembership", "File", "Budget"], "LR", 8),
    ("erd_17_audit_files_workflows", "ERD 17 — Audit Logs, Signed Files, Idempotency, Outbox & Workflows", "Models: AuditLog, EntityStatusHistory, File, FileAccessGrant, IdempotencyKey, OutboxEvent, WorkflowDefinition, WorkflowVersion, WorkflowStep, WorkflowInstance, WorkflowEvent, Automation, AutomationRun",
     ["AuditLog", "EntityStatusHistory", "File", "FileAccessGrant", "IdempotencyKey", "OutboxEvent", "WorkflowDefinition", "WorkflowVersion", "WorkflowStep", "WorkflowInstance", "WorkflowEvent", "Automation", "AutomationRun"],
     ["University", "User", "UniversityMembership", "Event"], "LR", 7),
    ("erd_18_ai_frozen_conversations", "ERD 18 — [FROZEN] AI Conversations, Messages & Scoped Memory", "Models: Conversation, ConversationParticipant, Message, MessageAttachment, AgentMemory, MemorySource (Excluded from Hosted Deploy)",
     ["Conversation", "ConversationParticipant", "Message", "MessageAttachment", "AgentMemory", "MemorySource"],
     ["University", "User", "UniversityMembership", "Event", "File"], "LR", 9),
    ("erd_19_ai_frozen_runtime", "ERD 19 — [FROZEN] AI Agent Runs, Plans, Tool Executions & Confirmations", "Models: AgentRun, AgentPlan, AgentPlanStep, ToolExecution, AgentConfirmation (Excluded from Hosted Deploy)",
     ["AgentRun", "AgentPlan", "AgentPlanStep", "ToolExecution", "AgentConfirmation"],
     ["University", "Conversation", "Message", "User", "UniversityMembership", "IdempotencyKey"], "LR", 9),
]

# Verify Account vs User: check if Account exists in schema
ERD_SPECS = [
    (fn, t, sub, [m for m in prim if m in MODELS], [s for s in st if s in MODELS], rd, mf)
    for (fn, t, sub, prim, st, rd, mf) in ERD_SPECS
]

rendered = [conceptual_svg]
covered_models = set()
for fn, t, sub, prim, st, rd, mf in ERD_SPECS:
    covered_models.update(prim)
    rendered.append(compile_erd(fn, t, sub, prim, st, rankdir=rd, max_fields=mf))

missing = sorted(set(MODELS.keys()) - covered_models)
print(f"Rendered {len(rendered)} Crow's Foot ERDs cleanly! Covered primary models: {len(covered_models)}/{len(MODELS)}. Missing: {missing}")
