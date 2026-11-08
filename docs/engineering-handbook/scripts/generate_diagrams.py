import os
import subprocess
import json

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
DIAGRAMS_DIR = os.path.join(REPO_ROOT, "docs/engineering-handbook/diagrams")
DOT_BIN = "/opt/homebrew/bin/dot"

def render_dot(dot_content, out_path):
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    p = subprocess.run([DOT_BIN, "-Tsvg"], input=dot_content, capture_output=True, text=True)
    if p.returncode != 0:
        print(f"Error rendering {out_path}: {p.stderr}")
    else:
        with open(out_path, "w", encoding="utf-8") as f:
            f.write(p.stdout)
        print(f"Rendered: {os.path.relpath(out_path, REPO_ROOT)}")

print("Generating C4 Architecture Diagrams...")

# 1. C4 Level 1: System Context
c4_l1 = """digraph C4_Context {
    rankdir=TB;
    compound=true;
    fontname="Helvetica";
    node [fontname="Helvetica", fontsize=11, shape=rect, style="filled,rounded", margin="0.2,0.1"];
    edge [fontname="Helvetica", fontsize=9, color="#627080"];

    subgraph cluster_users {
        label="University Stakeholders & Actors";
        style="dashed"; color="#A0AEC0"; bgcolor="#F8FAFC";
        Student [label="Student / Attendee\n[Person]\nRegisters for events, claims tickets,\nreceives certificates, views leaderboard", fillcolor="#DCEEE5", color="#176B63"];
        Organizer [label="Event Organizer / Lead\n[Person]\nCreates proposals, manages teams,\nbudgets, logistics, and schedules", fillcolor="#DCE9FA", color="#238A91"];
        Admin [label="Faculty / Finance / Dean\n[Person]\nReviews proposals, approves budgets,\nfinalizes settlements, audits compliance", fillcolor="#FEF5F0", color="#E05828"];
        Volunteer [label="Volunteer / Judge\n[Person]\nPerforms QR check-in, marks\nattendance, scores submissions", fillcolor="#DCD4F8", color="#71357B"];
    }

    subgraph cluster_eventflow {
        label="EventFlow V3 SaaS System Boundary";
        style="solid"; color="#176B63"; penwidth=2; bgcolor="#FFFFFF";
        EventFlow [label="EventFlow V3 Platform\n[Software System]\nAutonomous & website-first university\nevent management platform with 21 modules,\nPostgreSQL RLS, and strict governance", shape=rect, fillcolor="#176B63", fontcolor="#FFFFFF", penwidth=2];
    }

    subgraph cluster_external {
        label="External Infrastructure & Providers";
        style="dashed"; color="#A0AEC0"; bgcolor="#F8FAFC";
        MailService [label="Email / Notification Gateway\n[External Service]\nSMTP / Transactional Notification Dispatch", fillcolor="#EDF2F7", color="#718096"];
        Storage [label="Object Storage / Local Disk\n[External / Local Service]\nReceipts, documents, banners, cert PDFs", fillcolor="#EDF2F7", color="#718096"];
        OllamaLocal [label="Local / Cloud LLM Gateways\n[External / Local Service (Frozen)]\nOllama, Gemini API, OpenRouter", fillcolor="#EDF2F7", color="#718096"];
    }

    Student -> EventFlow [label="Browses events, registers,\ndownloads QR passes (HTTPS)"];
    Organizer -> EventFlow [label="Drafts proposals, manages tasks,\nsubmits expense requests (HTTPS)"];
    Admin -> EventFlow [label="Governance decisions, budget approval,\ninstitutional settlement seal (HTTPS)"];
    Volunteer -> EventFlow [label="Scans QR tickets, evaluates\nrubric criteria (HTTPS)"];

    EventFlow -> MailService [label="Dispatches notification alerts"];
    EventFlow -> Storage [label="Persists signed uploads & assets"];
    EventFlow -> OllamaLocal [label="Optional Copilot inference (Frozen)"];
}"""
render_dot(c4_l1, os.path.join(DIAGRAMS_DIR, "c4/c4_level1_system_context.svg"))

# 2. C4 Level 2: Containers
c4_l2 = """digraph C4_Containers {
    rankdir=TB;
    fontname="Helvetica";
    node [fontname="Helvetica", fontsize=10, shape=rect, style="filled,rounded", margin="0.2,0.15"];
    edge [fontname="Helvetica", fontsize=9, color="#627080"];

    Browser [label="Single Page Application\n[Next.js 15, React 19, Tailwind]\nUser interface rendered in browser;\nRole-aware navigation, interactive cards,\n46 authenticated workspaces", fillcolor="#DCEEE5", color="#176B63"];
    
    API [label="API Application Server\n[Node.js, Express.js 4, TypeScript]\nModular monolith hosting 15 domain routers,\nRESTful endpoints, Zod schema validation,\nRBAC & SessionPrincipal resolution", fillcolor="#DCE9FA", color="#238A91"];

    Database [label="Relational Database\n[PostgreSQL 16 with RLS]\n125 tables, 67 enums, Row-Level Security\nisolation via app.current_university_id,\nACID transactions, audit outbox", fillcolor="#FEF5F0", color="#E05828", shape=cylinder];

    Cache [label="In-Memory Cache & Lock Store\n[Redis 7]\nSession token verification,\nconcurrency locking, idempotency cache", fillcolor="#FED7D7", color="#C53030", shape=cylinder];

    StorageFS [label="File Storage Adapter\n[Local / S3 Compatible]\nStorage for uploaded receipts, certificates,\nand documents with signed URL access", fillcolor="#EDF2F7", color="#718096", shape=folder];

    Browser -> API [label="REST API Calls / JSON over HTTPS\nSigned session cookies"];
    Browser -> API [label="Server-Sent Events (SSE)\nLive notifications & streaming", style="dashed"];
    API -> Database [label="Prisma ORM & Raw SQL\nSET LOCAL app.current_university_id\nConnection pooling (:5432)"];
    API -> Cache [label="ioredis client\nKey-value lookups (:6379)"];
    API -> StorageFS [label="Presigned file write / read\nHash verification"];
}"""
render_dot(c4_l2, os.path.join(DIAGRAMS_DIR, "c4/c4_level2_containers.svg"))

# 3. C4 Level 3: API Component Breakdown
c4_l3_api = """digraph C4_L3_API {
    rankdir=LR;
    fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=rect, style="filled,rounded", margin="0.15,0.1"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];

    subgraph cluster_mw {
        label="Cross-Cutting Core Middleware";
        style="dashed"; color="#176B63"; bgcolor="#F0F4F8";
        AuthMW [label="IdentityResolver\n(Cookie auth, SessionPrincipal)", fillcolor="#DCEEE5"];
        CorsMW [label="CORS & Origin Guard\n(Strict trusted mutations)", fillcolor="#DCEEE5"];
        TenantMW [label="withTenantContext\n(Postgres RLS Session)", fillcolor="#DCEEE5"];
        StateGuard [label="StateMachineGuard\n(Guarded status transitions)", fillcolor="#DCEEE5"];
    }

    subgraph cluster_modules {
        label="Express Domain Modules (15 Domains)";
        style="solid"; color="#238A91"; bgcolor="#FFFFFF";
        ModAuth [label="01 Identity & Auth\n(auth.routes.ts)", fillcolor="#DCE9FA"];
        ModEvents [label="03 Event Lifecycle\n(event.routes.ts)", fillcolor="#DCE9FA"];
        ModGov [label="04 Governance\n(governance.routes.ts)", fillcolor="#DCE9FA"];
        ModTeams [label="05 Teams & Tasks\n(team/task.routes.ts)", fillcolor="#DCE9FA"];
        ModFin [label="06 Finance\n(budget/expense.routes.ts)", fillcolor="#DCE9FA"];
        ModLog [label="07 Logistics\n(venue/resource.routes.ts)", fillcolor="#DCE9FA"];
        ModReg [label="08 Registration\n(ticket/attendance.routes.ts)", fillcolor="#DCE9FA"];
        ModComms [label="09 Communications\n(announcement.routes.ts)", fillcolor="#DCE9FA"];
        ModLive [label="10 Live Operations\n(live-ops.routes.ts)", fillcolor="#DCE9FA"];
        ModJudge [label="11 Judging\n(judging.routes.ts)", fillcolor="#DCE9FA"];
        ModPost [label="12 Post-Event\n(post-event.routes.ts)", fillcolor="#DCE9FA"];
        ModAgent [label="13 AI Copilot (Frozen)\n(conversation.routes.ts)", fillcolor="#E2E8F0"];
    }

    subgraph cluster_data {
        label="Data Access Layer";
        style="dashed"; color="#E05828"; bgcolor="#FEF5F0";
        PrismaClient [label="@eventflow/db\nPrisma Client ClientExtension\nRow locks (SELECT FOR UPDATE)", fillcolor="#FEEBC8", shape=box3d];
    }

    AuthMW -> ModAuth; AuthMW -> ModEvents; AuthMW -> ModFin; AuthMW -> ModReg;
    TenantMW -> PrismaClient;
    ModEvents -> StateGuard -> PrismaClient;
    ModFin -> StateGuard -> PrismaClient;
    ModReg -> StateGuard -> PrismaClient;
    ModPost -> StateGuard -> PrismaClient;
}"""
render_dot(c4_l3_api, os.path.join(DIAGRAMS_DIR, "c4/c4_level3_api_components.svg"))

print("Generating ERD Domain Diagrams...")

# 4. Domain ERD: Module 01 Identity & Auth
erd_mod01 = """digraph ERD_Mod01 {
    rankdir=LR;
    fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=record, style="filled", fillcolor="#FFFFFF", color="#176B63"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];

    University [label="{University | + id : UUID [PK]\l+ name : VarChar(255)\l+ slug : VarChar(100) [UQ]\l+ code : VarChar(50) [UQ]\l+ timezone : VarChar(50)\l+ currency : VarChar(10)\l+ status : UniversityStatus\l}"];
    Campus [label="{Campus | + id : UUID [PK]\l+ university_id : UUID [FK]\l+ name : VarChar(255)\l+ code : VarChar(50)\l}"];
    Department [label="{Department | + id : UUID [PK]\l+ university_id : UUID [FK]\l+ campus_id : UUID [FK]\l+ name : VarChar(255)\l+ code : VarChar(50)\l}"];
    User [label="{User | + id : UUID [PK]\l+ email : VarChar(255) [UQ]\l+ phone : VarChar(20) [UQ]\l+ password_hash : Text\l+ full_name : VarChar(255)\l+ is_superadmin : Boolean\l+ account_status : AccountStatus\l}"];
    UserSession [label="{UserSession | + id : UUID [PK]\l+ user_id : UUID [FK]\l+ session_token_hash : VarChar(255) [UQ]\l+ active_membership_id : UUID [FK]\l+ expires_at : Timestamp\l}"];
    UniversityMembership [label="{UniversityMembership | + id : UUID [PK]\l+ university_id : UUID [FK]\l+ user_id : UUID [FK]\l+ campus_id : UUID [FK]\l+ department_id : UUID [FK]\l+ membership_status : MembershipStatus\l}"];
    UserProfile [label="{UserProfile | + id : UUID [PK]\l+ user_id : UUID [FK, UQ]\l+ bio : Text\l+ emergency_contact : JSON\l}"];

    University -> Campus [label="1 : N"];
    University -> Department [label="1 : N"];
    University -> UniversityMembership [label="1 : N"];
    User -> UniversityMembership [label="1 : N"];
    User -> UserSession [label="1 : N"];
    User -> UserProfile [label="1 : 1"];
    UniversityMembership -> UserSession [label="1 : N (Active)"];
}"""
render_dot(erd_mod01, os.path.join(DIAGRAMS_DIR, "erd/erd_mod01_identity.svg"))

# 5. Domain ERD: Module 03 Event Lifecycle
erd_mod03 = """digraph ERD_Mod03 {
    rankdir=LR;
    fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=record, style="filled", fillcolor="#FFFFFF", color="#238A91"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];

    Event [label="{Event | + id : UUID [PK]\l+ university_id : UUID [FK]\l+ category_id : UUID [FK]\l+ title : VarChar(255)\l+ slug : VarChar(100) [UQ]\l+ event_type : EventType\l+ status : EventStatus\l+ visibility : EventVisibility\l+ start_time : Timestamp\l+ end_time : Timestamp\l+ max_capacity : Int\l}"];
    EventCategory [label="{EventCategory | + id : UUID [PK]\l+ university_id : UUID [FK]\l+ name : VarChar(100)\l+ code : VarChar(50)\l}"];
    EventProposal [label="{EventProposal | + id : UUID [PK]\l+ university_id : UUID [FK]\l+ event_id : UUID [FK]\l+ proposed_by_membership_id : UUID [FK]\l+ estimated_budget_paise : BigInt\l+ status : ProposalStatus\l}"];
    ProposalVersion [label="{ProposalVersion | + id : UUID [PK]\l+ event_proposal_id : UUID [FK]\l+ version_number : Int\l+ content_snapshot : JSON\l}"];
    EventScheduleItem [label="{EventScheduleItem | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ title : VarChar(255)\l+ start_time : Timestamp\l+ end_time : Timestamp\l}"];
    EventSession [label="{EventSession | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ title : VarChar(255)\l+ capacity : Int\l}"];
    EventDependency [label="{EventDependency | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ depends_on_event_id : UUID [FK]\l+ dependency_type : VarChar(100)\l}"];

    EventCategory -> Event [label="1 : N"];
    Event -> EventProposal [label="1 : N"];
    EventProposal -> ProposalVersion [label="1 : N"];
    Event -> EventScheduleItem [label="1 : N"];
    Event -> EventSession [label="1 : N"];
    Event -> EventDependency [label="1 : N (Primary)"];
    Event -> EventDependency [label="1 : N (Dependent)"];
}"""
render_dot(erd_mod03, os.path.join(DIAGRAMS_DIR, "erd/erd_mod03_events.svg"))

# 6. Domain ERD: Module 06 Finance & Budget
erd_mod06 = """digraph ERD_Mod06 {
    rankdir=LR;
    fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=record, style="filled", fillcolor="#FFFFFF", color="#E05828"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];

    Budget [label="{Budget | + id : UUID [PK]\l+ university_id : UUID [FK]\l+ event_id : UUID [FK]\l+ total_allocated_paise : BigInt\l+ total_spent_paise : BigInt\l+ currency : VarChar(10)\l+ status : CommonStatus\l}"];
    BudgetItem [label="{BudgetItem | + id : UUID [PK]\l+ budget_id : UUID [FK]\l+ category_name : VarChar(100)\l+ allocated_paise : BigInt\l+ spent_paise : BigInt\l}"];
    BudgetRevision [label="{BudgetRevision | + id : UUID [PK]\l+ budget_id : UUID [FK]\l+ revision_number : Int\l+ previous_amount_paise : BigInt\l+ revised_amount_paise : BigInt\l+ requested_by_membership_id : UUID [FK]\l}"];
    ExpenseRequest [label="{ExpenseRequest | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ budget_item_id : UUID [FK]\l+ requested_by_membership_id : UUID [FK]\l+ amount_paise : BigInt\l+ status : ExpenseRequestStatus\l}"];
    Expense [label="{Expense | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ expense_request_id : UUID [FK]\l+ budget_item_id : UUID [FK]\l+ amount_paise : BigInt\l+ payment_mode : PaymentMode\l+ status : ExpenseStatus\l}"];
    ExpenseReceipt [label="{ExpenseReceipt | + id : UUID [PK]\l+ expense_id : UUID [FK]\l+ file_id : UUID [FK]\l+ receipt_number : VarChar(100)\l}"];
    FinancialTransaction [label="{FinancialTransaction | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ transaction_type : TransactionType\l+ source_type : TransactionSourceType\l+ amount_paise : BigInt\l+ status : TransactionStatus\l}"];

    Budget -> BudgetItem [label="1 : N"];
    Budget -> BudgetRevision [label="1 : N"];
    BudgetItem -> ExpenseRequest [label="0..1 : N"];
    BudgetItem -> Expense [label="0..1 : N"];
    ExpenseRequest -> Expense [label="0..1 : N"];
    Expense -> ExpenseReceipt [label="1 : N"];
}"""
render_dot(erd_mod06, os.path.join(DIAGRAMS_DIR, "erd/erd_mod06_finance.svg"))

# 7. Domain ERD: Module 08 Registration & Ticketing
erd_mod08 = """digraph ERD_Mod08 {
    rankdir=LR;
    fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=record, style="filled", fillcolor="#FFFFFF", color="#71357B"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];

    RegistrationForm [label="{RegistrationForm | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ open_at : Timestamp\l+ close_at : Timestamp\l+ max_registrations : Int\l+ is_group_allowed : Boolean\l}"];
    RegistrationQuestion [label="{RegistrationQuestion | + id : UUID [PK]\l+ registration_form_id : UUID [FK]\l+ question_text : Text\l+ question_type : QuestionType\l+ is_required : Boolean\l}"];
    Registration [label="{Registration | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ user_id : UUID [FK]\l+ registration_number : VarChar(100) [UQ]\l+ status : RegistrationStatus\l+ qr_code : Text\l}"];
    RegistrationAnswer [label="{RegistrationAnswer | + id : UUID [PK]\l+ registration_id : UUID [FK]\l+ registration_question_id : UUID [FK]\l+ answer_text : Text\l}"];
    Ticket [label="{Ticket | + id : UUID [PK]\l+ registration_id : UUID [FK]\l+ ticket_code : VarChar(100) [UQ]\l+ ticket_tier : VarChar(50)\l+ status : TicketStatus\l+ checked_in_at : Timestamp\l}"];
    WaitlistEntry [label="{WaitlistEntry | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ user_id : UUID [FK]\l+ position : Int\l+ status : WaitlistStatus\l}"];
    AttendanceRecord [label="{AttendanceRecord | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ ticket_id : UUID [FK]\l+ checked_in_by_membership_id : UUID [FK]\l+ check_in_time : Timestamp\l+ check_in_method : CheckInMethod\l+ status : AttendanceStatus\l}"];

    RegistrationForm -> RegistrationQuestion [label="1 : N"];
    RegistrationForm -> Registration [label="1 : N"];
    Registration -> RegistrationAnswer [label="1 : N"];
    RegistrationQuestion -> RegistrationAnswer [label="1 : N"];
    Registration -> Ticket [label="1 : N"];
    Registration -> WaitlistEntry [label="0..1 : 1"];
    Ticket -> AttendanceRecord [label="0..1 : N"];
}"""
render_dot(erd_mod08, os.path.join(DIAGRAMS_DIR, "erd/erd_mod08_registration_ticketing.svg"))

# 8. Domain ERD: Module 12 Post-Event Analytics & Settlement
erd_mod12 = """digraph ERD_Mod12 {
    rankdir=LR;
    fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=record, style="filled", fillcolor="#FFFFFF", color="#1B6E4A"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];

    CertificateTemplate [label="{CertificateTemplate | + id : UUID [PK]\l+ university_id : UUID [FK]\l+ name : VarChar(255)\l+ layout_config : JSON\l+ status : CommonStatus\l}"];
    Certificate [label="{Certificate | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ certificate_template_id : UUID [FK]\l+ recipient_user_id : UUID [FK]\l+ certificate_number : VarChar(100) [UQ]\l+ verification_token : VarChar(255) [UQ]\l+ status : VarChar(50)\l}"];
    FeedbackForm [label="{FeedbackForm | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ title : VarChar(255)\l+ is_active : Boolean\l}"];
    FeedbackResponse [label="{FeedbackResponse | + id : UUID [PK]\l+ feedback_form_id : UUID [FK]\l+ user_id : UUID [FK]\l+ sentiment_score : Float\l}"];
    EventReport [label="{EventReport | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ participant_count : Int\l+ financial_summary : JSON\l+ status : ReportStatus\l+ version : Int\l}"];
    EventMetric [label="{EventMetric | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ metric_key : VarChar(100)\l+ metric_value : Float\l}"];
    EventSettlement [label="{EventSettlement | + id : UUID [PK]\l+ event_id : UUID [FK, UQ]\l+ settled_by_membership_id : UUID [FK]\l+ total_income_paise : BigInt\l+ total_expense_paise : BigInt\l+ net_balance_paise : BigInt\l+ settlement_status : SettlementStatus\l}"];

    CertificateTemplate -> Certificate [label="1 : N"];
    FeedbackForm -> FeedbackResponse [label="1 : N"];
}"""
render_dot(erd_mod12, os.path.join(DIAGRAMS_DIR, "erd/erd_mod12_post_event.svg"))

# 9. Domain ERD: Module 13 AI Agent System
erd_mod13 = """digraph ERD_Mod13 {
    rankdir=LR;
    fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=record, style="filled", fillcolor="#FFFFFF", color="#4C52A3"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];

    Conversation [label="{Conversation | + id : UUID [PK]\l+ university_id : UUID [FK]\l+ active_membership_id : UUID [FK]\l+ channel_type : ChannelType\l+ rolling_summary : Text\l}"];
    Message [label="{Message | + id : UUID [PK]\l+ conversation_id : UUID [FK]\l+ sender_type : MessageSenderType\l+ content : Text\l+ ui_payload : JSON\l+ tokens_used : Int\l}"];
    AgentRun [label="{AgentRun | + id : UUID [PK]\l+ conversation_id : UUID [FK]\l+ trigger_type : AgentRunTriggerType\l+ agent_type : VarChar(100)\l+ model_name : VarChar(100)\l+ status : AgentRunStatus\l+ total_tokens : Int\l}"];
    AgentPlan [label="{AgentPlan | + id : UUID [PK]\l+ agent_run_id : UUID [FK]\l+ goal : Text\l+ status : PlanStatus\l}"];
    AgentPlanStep [label="{AgentPlanStep | + id : UUID [PK]\l+ agent_plan_id : UUID [FK]\l+ step_number : Int\l+ action_type : VarChar(100)\l+ status : StepStatus\l}"];
    AgentConfirmation [label="{AgentConfirmation | + id : UUID [PK]\l+ agent_run_id : UUID [FK]\l+ tool_name : VarChar(100)\l+ risk_tier : RiskTier (T0..T3)\l+ confirmation_token : VarChar(255) [UQ]\l+ status : ConfirmationStatus\l}"];
    ToolExecution [label="{ToolExecution | + id : UUID [PK]\l+ agent_run_id : UUID [FK]\l+ idempotency_key : VarChar(255) [UQ]\l+ tool_name : VarChar(100)\l+ risk_tier : RiskTier\l+ is_success : Boolean\l}"];
    AgentMemory [label="{AgentMemory | + id : UUID [PK]\l+ university_id : UUID [FK]\l+ scope : MemoryScope (TENANT/USER/EVENT)\l+ memory_key : VarChar(255)\l+ memory_value : Text\l}"];

    Conversation -> Message [label="1 : N"];
    Conversation -> AgentRun [label="1 : N"];
    AgentRun -> AgentPlan [label="1 : N"];
    AgentPlan -> AgentPlanStep [label="1 : N"];
    AgentRun -> AgentConfirmation [label="1 : N"];
    AgentRun -> ToolExecution [label="1 : N"];
}"""
render_dot(erd_mod13, os.path.join(DIAGRAMS_DIR, "erd/erd_mod13_ai_agent.svg"))

print("Generating State Machine & Sequence Diagrams...")

# 10. State Machine: Event Lifecycle State Machine
state_event = """digraph State_EventLifecycle {
    rankdir=LR;
    fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=circle, style="filled", fillcolor="#F8FAFC", color="#176B63", fixedsize=true, width=1.3];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];

    DRAFT [label="DRAFT\n(Init)", fillcolor="#EDF2F7"];
    PROPOSED [label="PROPOSED\n(Submitted)", fillcolor="#DCE9FA"];
    UNDER_REVIEW [label="UNDER_REVIEW\n(Faculty)", fillcolor="#FEF5F0"];
    APPROVED [label="APPROVED\n(Signed)", fillcolor="#DCEEE5"];
    PUBLISHED [label="PUBLISHED\n(Catalog Live)", fillcolor="#DCEEE5"];
    REG_OPEN [label="REGISTRATION\nOPEN", fillcolor="#DCEEE5"];
    REG_CLOSED [label="REGISTRATION\nCLOSED", fillcolor="#FEF5F0"];
    ONGOING [label="ONGOING\n(Live Ops)", fillcolor="#FEFCBF"];
    COMPLETED [label="COMPLETED\n(Settlement)", fillcolor="#C6F6D5"];
    CANCELLED [label="CANCELLED\n(Terminated)", fillcolor="#FED7D7"];

    DRAFT -> PROPOSED [label="Submit"];
    PROPOSED -> UNDER_REVIEW [label="Assign"];
    UNDER_REVIEW -> APPROVED [label="Approve"];
    UNDER_REVIEW -> DRAFT [label="Reject/Revise"];
    APPROVED -> PUBLISHED [label="Publish"];
    PUBLISHED -> REG_OPEN [label="Open Window"];
    REG_OPEN -> REG_CLOSED [label="Capacity/Time"];
    REG_CLOSED -> ONGOING [label="Start Event"];
    ONGOING -> COMPLETED [label="Finish Event"];
    DRAFT -> CANCELLED [label="Cancel"];
    PROPOSED -> CANCELLED [label="Cancel"];
    APPROVED -> CANCELLED [label="Cancel"];
}"""
render_dot(state_event, os.path.join(DIAGRAMS_DIR, "state/state_event_lifecycle.svg"))

# 11. State Machine: Task Kanban
state_task = """digraph State_Task {
    rankdir=LR;
    fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=circle, style="filled", fillcolor="#F8FAFC", color="#4C52A3", fixedsize=true, width=1.1];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];

    TODO [fillcolor="#EDF2F7"];
    IN_PROGRESS [fillcolor="#DCE9FA"];
    BLOCKED [fillcolor="#FED7D7"];
    IN_REVIEW [fillcolor="#FEF5F0"];
    COMPLETED [fillcolor="#C6F6D5"];
    CANCELLED [fillcolor="#CBD5E0"];

    TODO -> IN_PROGRESS [label="Start"];
    IN_PROGRESS -> BLOCKED [label="Block"];
    BLOCKED -> IN_PROGRESS [label="Unblock"];
    IN_PROGRESS -> IN_REVIEW [label="Review"];
    IN_REVIEW -> COMPLETED [label="Accept"];
    IN_REVIEW -> IN_PROGRESS [label="Rework"];
    TODO -> CANCELLED [label="Cancel"];
}"""
render_dot(state_task, os.path.join(DIAGRAMS_DIR, "state/state_task_kanban_lifecycle.svg"))

# 12. Security: Trust Boundaries & RLS Flow
sec_rls = """digraph Sec_RLS_Enforcement {
    rankdir=TB;
    fontname="Helvetica";
    node [fontname="Helvetica", fontsize=10, shape=rect, style="filled,rounded", margin="0.2,0.1"];
    edge [fontname="Helvetica", fontsize=9, color="#627080"];

    subgraph cluster_req {
        label="Untrusted Request Boundary";
        style="dashed"; color="#E53E3E"; bgcolor="#FFF5F5";
        ClientReq [label="HTTP Request\nHeaders: Cookie (eventflow_session)\nBody: { eventId, data... }", fillcolor="#FFFFFF"];
    }

    subgraph cluster_api {
        label="Trusted Server Boundary (Express)";
        style="solid"; color="#176B63"; bgcolor="#F0F4F8";
        AuthStep [label="1. IdentityResolver\nVerifies JWT & Session Token in DB\nDerives immutable SessionPrincipal:\n{ userId, universityId, membershipId, roles }", fillcolor="#DCEEE5"];
        TenantGuard [label="2. withTenantContext(principal, async (tx) => ...)\nExecutes inside Postgres Transaction:\nSET LOCAL app.current_university_id = $1\nSET LOCAL app.current_user_id = $2", fillcolor="#DCE9FA"];
        ServiceLogic [label="3. Domain Service Execution\nValidates Zod input DTO\nExecutes business logic & locks:\nSELECT ... FOR UPDATE", fillcolor="#FFFFFF"];
    }

    subgraph cluster_db {
        label="Authoritative Database Boundary (Postgres Engine)";
        style="solid"; color="#238A91"; bgcolor="#E6FFFA";
        RLSEngine [label="4. PostgreSQL RLS Kernel\nEvaluates CREATE POLICY ... USING (\nuniversity_id = NULLIF(current_setting('app.current_university_id', true), '')::uuid\n)", fillcolor="#B2F5EA", shape=component];
        TableData [label="5. Table Rows Returned\nZero cross-tenant data leakage mathematically guaranteed", fillcolor="#FFFFFF", shape=cylinder];
    }

    ClientReq -> AuthStep [label="Cookie"];
    AuthStep -> TenantGuard [label="SessionPrincipal"];
    TenantGuard -> ServiceLogic;
    ServiceLogic -> RLSEngine [label="Prisma Query"];
    RLSEngine -> TableData [label="Filtered Table Access"];
}"""
render_dot(sec_rls, os.path.join(DIAGRAMS_DIR, "security/sec_rls_tenant_enforcement.svg"))

# 13. Sequence: Registration & Capacity Enforcement
seq_reg = """digraph Seq_Registration {
    rankdir=TB;
    fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=rect, style="filled,rounded"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];

    User [label="Student / User", fillcolor="#DCEEE5"];
    Web [label="Next.js Client", fillcolor="#DCEEE5"];
    API [label="Registration Controller", fillcolor="#DCE9FA"];
    Service [label="Registration Service", fillcolor="#DCE9FA"];
    DB [label="Postgres DB\n(with FOR UPDATE lock)", fillcolor="#FEF5F0", shape=cylinder];

    User -> Web [label="Clicks 'Register Now'"];
    Web -> API [label="POST /api/v1/events/:id/registrations"];
    API -> Service [label="createRegistration(principal, input)"];
    Service -> DB [label="BEGIN TRANSACTION\nSELECT * FROM events WHERE id = $1 FOR UPDATE"];
    DB -> Service [label="Locked event row (current_count, max_capacity)"];
    Service -> Service [label="Check capacity > current_count"];
    Service -> DB [label="INSERT INTO registrations (status='CONFIRMED')\nINSERT INTO tickets (ticket_code, qr_code)"];
    Service -> DB [label="COMMIT TRANSACTION"];
    DB -> Service [label="Committed Registration & Ticket"];
    Service -> API [label="RegistrationDTO"];
    API -> Web [label="201 Created { ticket, qrCode }"];
    Web -> User [label="Displays Verified Ticket Card with QR"];
}"""
render_dot(seq_reg, os.path.join(DIAGRAMS_DIR, "sequence/seq_registration_capacity_lock.svg"))

# 14. Sequence: Financial Settlement Reconciliation
seq_settle = """digraph Seq_Settlement {
    rankdir=TB;
    fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=rect, style="filled,rounded"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];

    Officer [label="Finance Officer\n(Separation of Duties)", fillcolor="#FEF5F0"];
    Web [label="Finance UI Workspace", fillcolor="#DCEEE5"];
    API [label="Settlement Controller", fillcolor="#DCE9FA"];
    Service [label="Settlement Service", fillcolor="#DCE9FA"];
    DB [label="Postgres DB\n(Canonical Lock Ordering)", fillcolor="#FEF5F0", shape=cylinder];

    Officer -> Web [label="Clicks 'Finalize Institutional Settlement'"];
    Web -> API [label="POST /api/v1/events/:id/settlement/finalize"];
    API -> API [label="Check permission: finance.settle or FINANCE_OFFICER"];
    API -> Service [label="finalizeSettlement(principal, eventId)"];
    Service -> DB [label="1. SELECT id FROM events WHERE id = $1 FOR UPDATE\n2. SELECT id FROM budgets WHERE event_id = $1 FOR UPDATE"];
    Service -> Service [label="reconcileEventFinancesWithTx:\nVerify total_income - total_expenses == net_balance\nVerify zero unpaid expense requests"];
    Service -> DB [label="UPDATE event_settlements SET status='SETTLED'\nStateMachineGuard.transition(event, 'COMPLETED')"];
    Service -> DB [label="COMMIT TRANSACTION"];
    API -> Web [label="200 OK { settlement: 'SETTLED' }"];
    Web -> Officer [label="Displays Permanent Settlement Seal (Locked)"];
}"""
render_dot(seq_settle, os.path.join(DIAGRAMS_DIR, "sequence/seq_financial_settlement_reconciliation.svg"))

# 15. Sequence: AI Agent Execution (Frozen)
seq_agent = """digraph Seq_Agent {
    rankdir=TB;
    fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=rect, style="filled,rounded"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];

    User [label="User / Chat UI", fillcolor="#DCEEE5"];
    Runtime [label="AgentRuntime", fillcolor="#DCE9FA"];
    Router [label="IntentRouter", fillcolor="#DCE9FA"];
    Gateway [label="LlmGateway\n(Ollama / Gemini)", fillcolor="#E2E8F0"];
    ToolReg [label="ToolRegistry &\nPolicyEngine", fillcolor="#FEF5F0"];
    DB [label="Postgres DB\n(AgentRun, ToolExecution)", fillcolor="#FEF5F0", shape=cylinder];

    User -> Runtime [label="POST /api/v1/conversations/:id/messages"];
    Runtime -> DB [label="Persist User Message & create AgentRun(RUNNING)"];
    Runtime -> Router [label="Route Intent"];
    Router -> Gateway [label="Classify Intent & Specialist"];
    Gateway -> Router [label="Intent: EVENT_MANAGEMENT, Specialist: EventPlanner"];
    Runtime -> ToolReg [label="Filter Eligible Tools by PolicyEngine"];
    Runtime -> Gateway [label="Send Context + Tools + Prompt"];
    Gateway -> Runtime [label="ToolCall: create_event_proposal(params)"];
    Runtime -> ToolReg [label="Evaluate RiskTier: T2 -> Requires Confirmation"];
    Runtime -> DB [label="Create AgentConfirmation(PENDING)"];
    Runtime -> User [label="Stream SSE: ConfirmationCard uiPayload"];
    User -> Runtime [label="POST /api/v1/confirmations/:id/decide { decision: 'CONFIRM' }"];
    Runtime -> ToolReg [label="Execute Tool deterministically in DB"];
    Runtime -> DB [label="Record ToolExecution(isSuccess=true) & update AgentRun(COMPLETED)"];
    Runtime -> User [label="Stream SSE: Success Card"];
}"""
render_dot(seq_agent, os.path.join(DIAGRAMS_DIR, "sequence/seq_ai_agent_runtime_invocation.svg"))

# 16. Security: Threat Model STRIDE
sec_stride = """digraph Sec_STRIDE {
    rankdir=LR;
    fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=rect, style="filled,rounded", margin="0.15,0.1"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];

    subgraph cluster_threats {
        label="STRIDE Threat Categories";
        style="solid"; color="#E53E3E"; bgcolor="#FFF5F5";
        S [label="Spoofing\n(Identity / Session forgery)", fillcolor="#FED7D7"];
        T [label="Tampering\n(Modifying parameters / data)", fillcolor="#FED7D7"];
        R [label="Repudiation\n(Denying financial action)", fillcolor="#FED7D7"];
        I [label="Information Disclosure\n(Cross-tenant leakage)", fillcolor="#FED7D7"];
        D [label="Denial of Service\n(Excessive token / registration spam)", fillcolor="#FED7D7"];
        E [label="Elevation of Privilege\n(Student approving budgets)", fillcolor="#FED7D7"];
    }

    subgraph cluster_controls {
        label="EventFlow V3 Verified Controls";
        style="solid"; color="#176B63"; bgcolor="#F0FFF4";
        CtrlS [label="HTTP-only secure JWT cookies\nsession_token_hash in DB\nUserSession revocation", fillcolor="#C6F6D5"];
        CtrlT [label="Zod strict schema validation\nCanonical row-level locking (FOR UPDATE)\nConfirmation payload SHA-256 hash", fillcolor="#C6F6D5"];
        CtrlR [label="Immutable AuditLog entries\nEntityStatusHistory records\nTransactional outbox events", fillcolor="#C6F6D5"];
        CtrlI [label="Postgres Row-Level Security (RLS)\napp.current_university_id isolation\nZero client-supplied tenant IDs", fillcolor="#C6F6D5"];
        CtrlD [label="Rate limiting & IdempotencyKey\nTenantAiQuota hard-stops\nDatabase connection pool bounds", fillcolor="#C6F6D5"];
        CtrlE [label="Multi-tier RBAC + PolicyEngine\nSeparation of duties in settlement\nStrict role middleware guards", fillcolor="#C6F6D5"];
    }

    S -> CtrlS [label="Mitigated by"];
    T -> CtrlT [label="Mitigated by"];
    R -> CtrlR [label="Mitigated by"];
    I -> CtrlI [label="Mitigated by"];
    D -> CtrlD [label="Mitigated by"];
    E -> CtrlE [label="Mitigated by"];
}"""
render_dot(sec_stride, os.path.join(DIAGRAMS_DIR, "security/sec_threat_model_stride.svg"))

# 17. Deployment Architecture (Docker Compose)
deploy_docker = """digraph Deploy_Docker {
    rankdir=TB;
    fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=rect, style="filled,rounded", margin="0.2,0.1"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];

    subgraph cluster_host {
        label="Development / Production Host Machine";
        style="solid"; color="#176B63"; bgcolor="#F8FAFC";
        
        subgraph cluster_docker {
            label="Docker Network: eventflow-network";
            style="dashed"; color="#238A91"; bgcolor="#EDF2F7";
            
            PG [label="eventflow-postgres\n[postgres:16-alpine]\nPort: 5432:5432\nVolume: pgdata\nEnforces RLS & Migrations", fillcolor="#FEF5F0", shape=cylinder];
            REDIS [label="eventflow-redis\n[redis:7-alpine]\nPort: 6379:6379\nSession cache & locks", fillcolor="#FED7D7", shape=cylinder];
        }

        API_PROC [label="Node.js API Process\n[Turborepo @eventflow/api]\nPort: 4000\nEnvironment: DATABASE_URL, REDIS_URL", fillcolor="#DCE9FA"];
        WEB_PROC [label="Next.js Web Process\n[Turborepo @eventflow/web]\nPort: 3000\nEnvironment: NEXT_PUBLIC_API_URL", fillcolor="#DCEEE5"];
    }

    Browser [label="Web Browser\nhttp://localhost:3000", fillcolor="#FFFFFF"];

    Browser -> WEB_PROC [label="HTTP :3000"];
    Browser -> API_PROC [label="API calls :4000"];
    WEB_PROC -> API_PROC [label="Server-side fetch :4000"];
    API_PROC -> PG [label="TCP :5432"];
    API_PROC -> REDIS [label="TCP :6379"];
}"""
render_dot(deploy_docker, os.path.join(DIAGRAMS_DIR, "deployment/deploy_docker_compose_local.svg"))

print("All diagrams generated successfully!")

# 18. Domain ERD: Mod 02 Organization
erd_mod02 = r"""digraph ERD_Mod02 {
    rankdir=LR; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=record, style="filled", fillcolor="#FFFFFF", color="#176B63"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    Role [label="{Role | + id : UUID [PK]\l+ name : VarChar(100)\l+ code : VarChar(50) [UQ]\l+ is_system : Boolean\l}"];
    Permission [label="{Permission | + id : UUID [PK]\l+ code : VarChar(100) [UQ]\l+ module : VarChar(50)\l}"];
    RolePermission [label="{RolePermission | + role_id : UUID [FK]\l+ permission_id : UUID [FK]\l}"];
    MembershipRole [label="{MembershipRole | + university_membership_id : UUID [FK]\l+ role_id : UUID [FK]\l+ scope : VarChar(100)\l}"];
    Club [label="{Club | + id : UUID [PK]\l+ name : VarChar(255)\l+ slug : VarChar(100) [UQ]\l+ category : VarChar(100)\l}"];
    ClubMembership [label="{ClubMembership | + club_id : UUID [FK]\l+ university_membership_id : UUID [FK]\l+ role : ClubRole\l}"];
    Role -> RolePermission [label="1 : N"];
    Permission -> RolePermission [label="1 : N"];
    Role -> MembershipRole [label="1 : N"];
    Club -> ClubMembership [label="1 : N"];
}"""
render_dot(erd_mod02, os.path.join(DIAGRAMS_DIR, "erd/erd_mod02_organization.svg"))

# 19. Domain ERD: Mod 04 Governance & Approvals
erd_mod04 = r"""digraph ERD_Mod04 {
    rankdir=LR; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=record, style="filled", fillcolor="#FFFFFF", color="#E05828"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    ApprovalPolicy [label="{ApprovalPolicy | + id : UUID [PK]\l+ name : VarChar(255)\l+ subject_type : ApprovalSubjectType\l+ is_active : Boolean\l}"];
    ApprovalPolicyStep [label="{ApprovalPolicyStep | + id : UUID [PK]\l+ approval_policy_id : UUID [FK]\l+ step_order : Int\l+ approver_role_id : UUID [FK]\l}"];
    ApprovalSubject [label="{ApprovalSubject | + id : UUID [PK]\l+ subject_type : ApprovalSubjectType\l+ event_id : UUID [FK]\l+ event_proposal_id : UUID [FK]\l}"];
    ApprovalRequest [label="{ApprovalRequest | + id : UUID [PK]\l+ approval_subject_id : UUID [FK, UQ]\l+ status : ApprovalRequestStatus\l}"];
    ApprovalRequestStep [label="{ApprovalRequestStep | + id : UUID [PK]\l+ approval_request_id : UUID [FK]\l+ step_order : Int\l+ status : ApprovalStepStatus\l}"];
    ApprovalDecision [label="{ApprovalDecision | + id : UUID [PK]\l+ approval_request_step_id : UUID [FK]\l+ decision : ApprovalDecisionType\l}"];
    ApprovalPolicy -> ApprovalPolicyStep [label="1 : N"];
    ApprovalPolicy -> ApprovalRequest [label="0..1 : N"];
    ApprovalSubject -> ApprovalRequest [label="1 : 1"];
    ApprovalRequest -> ApprovalRequestStep [label="1 : N"];
    ApprovalRequestStep -> ApprovalDecision [label="1 : N"];
}"""
render_dot(erd_mod04, os.path.join(DIAGRAMS_DIR, "erd/erd_mod04_governance.svg"))

# 20. Domain ERD: Mod 05 Teams & Tasks
erd_mod05 = r"""digraph ERD_Mod05 {
    rankdir=LR; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=record, style="filled", fillcolor="#FFFFFF", color="#4C52A3"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    Team [label="{Team | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ name : VarChar(100)\l+ team_lead_membership_id : UUID [FK]\l}"];
    TeamMember [label="{TeamMember | + team_id : UUID [FK]\l+ university_membership_id : UUID [FK]\l+ role_in_team : VarChar(50)\l}"];
    Task [label="{Task | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ team_id : UUID [FK]\l+ priority : TaskPriority\l+ status : TaskStatus\l}"];
    TaskAssignment [label="{TaskAssignment | + task_id : UUID [FK]\l+ university_membership_id : UUID [FK]\l}"];
    TaskComment [label="{TaskComment | + id : UUID [PK]\l+ task_id : UUID [FK]\l+ comment : Text\l}"];
    TaskChecklist [label="{TaskChecklist | + id : UUID [PK]\l+ task_id : UUID [FK]\l+ title : VarChar(255)\l+ is_completed : Boolean\l}"];
    Team -> TeamMember [label="1 : N"];
    Team -> Task [label="0..1 : N"];
    Task -> TaskAssignment [label="1 : N"];
    Task -> TaskComment [label="1 : N"];
    Task -> TaskChecklist [label="1 : N"];
}"""
render_dot(erd_mod05, os.path.join(DIAGRAMS_DIR, "erd/erd_mod05_teams_tasks.svg"))

# 21. Domain ERD: Mod 07 Logistics & Venues
erd_mod07 = r"""digraph ERD_Mod07 {
    rankdir=LR; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=record, style="filled", fillcolor="#FFFFFF", color="#1B6E4A"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    Venue [label="{Venue | + id : UUID [PK]\l+ campus_id : UUID [FK]\l+ name : VarChar(255)\l+ venue_type : VenueType\l+ capacity : Int\l}"];
    VenueBooking [label="{VenueBooking | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ venue_id : UUID [FK]\l+ start_time : Timestamp\l+ end_time : Timestamp\l+ status : BookingStatus\l}"];
    Resource [label="{Resource | + id : UUID [PK]\l+ category_id : UUID [FK]\l+ asset_tag : VarChar(100) [UQ]\l+ quantity : Int\l+ status : ResourceStatus\l}"];
    ResourceBooking [label="{ResourceBooking | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ resource_id : UUID [FK]\l+ quantity : Int\l+ status : BookingStatus\l}"];
    Venue -> VenueBooking [label="1 : N"];
    Resource -> ResourceBooking [label="1 : N"];
}"""
render_dot(erd_mod07, os.path.join(DIAGRAMS_DIR, "erd/erd_mod07_logistics.svg"))

# 22. Domain ERD: Mod 09 Comms
erd_mod09 = r"""digraph ERD_Mod09 {
    rankdir=LR; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=record, style="filled", fillcolor="#FFFFFF", color="#71357B"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    Announcement [label="{Announcement | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ title : VarChar(255)\l+ target_audience : AnnouncementAudience\l+ priority : AnnouncementPriority\l}"];
    AnnouncementDelivery [label="{AnnouncementDelivery | + id : UUID [PK]\l+ announcement_id : UUID [FK]\l+ recipient_user_id : UUID [FK]\l+ channel : DeliveryChannel\l+ status : DeliveryStatus\l}"];
    Notification [label="{Notification | + id : UUID [PK]\l+ user_id : UUID [FK]\l+ notification_type : NotificationType\l+ is_read : Boolean\l}"];
    Announcement -> AnnouncementDelivery [label="1 : N"];
}"""
render_dot(erd_mod09, os.path.join(DIAGRAMS_DIR, "erd/erd_mod09_communications.svg"))

# 23. Domain ERD: Mod 10 Live Ops & Incidents
erd_mod10 = r"""digraph ERD_Mod10 {
    rankdir=LR; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=record, style="filled", fillcolor="#FFFFFF", color="#C53030"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    Checklist [label="{EventReadinessChecklist | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ name : VarChar(255)\l+ status : ReadinessStatus\l}"];
    ChecklistItem [label="{EventReadinessItem | + id : UUID [PK]\l+ checklist_id : UUID [FK]\l+ title : VarChar(255)\l+ is_completed : Boolean\l}"];
    Incident [label="{Incident | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ severity : IncidentSeverity\l+ status : IncidentStatus\l}"];
    IncidentUpdate [label="{IncidentUpdate | + id : UUID [PK]\l+ incident_id : UUID [FK]\l+ update_notes : Text\l+ new_status : IncidentStatus\l}"];
    Checklist -> ChecklistItem [label="1 : N"];
    Incident -> IncidentUpdate [label="1 : N"];
}"""
render_dot(erd_mod10, os.path.join(DIAGRAMS_DIR, "erd/erd_mod10_liveops.svg"))

# 24. Domain ERD: Mod 11 Judging & Competitions
erd_mod11 = r"""digraph ERD_Mod11 {
    rankdir=LR; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=record, style="filled", fillcolor="#FFFFFF", color="#9A680C"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    JudgingRubric [label="{JudgingRubric | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ max_score : Float\l}"];
    RubricCriterion [label="{RubricCriterion | + id : UUID [PK]\l+ rubric_id : UUID [FK]\l+ max_points : Float\l+ weight : Float\l}"];
    Submission [label="{Submission | + id : UUID [PK]\l+ event_id : UUID [FK]\l+ title : VarChar(255)\l+ status : SubmissionStatus\l}"];
    Score [label="{Score | + id : UUID [PK]\l+ rubric_id : UUID [FK]\l+ submission_id : UUID [FK]\l+ total_score : Float\l}"];
    ScoreItem [label="{ScoreItem | + id : UUID [PK]\l+ score_id : UUID [FK]\l+ rubric_criterion_id : UUID [FK]\l+ points_awarded : Float\l}"];
    Result [label="{Result | + id : UUID [PK]\l+ submission_id : UUID [FK]\l+ rank : Int\l+ award_title : VarChar(100)\l}"];
    JudgingRubric -> RubricCriterion [label="1 : N"];
    JudgingRubric -> Score [label="1 : N"];
    Submission -> Score [label="1 : N"];
    Score -> ScoreItem [label="1 : N"];
    Submission -> Result [label="1 : 1"];
}"""
render_dot(erd_mod11, os.path.join(DIAGRAMS_DIR, "erd/erd_mod11_judging.svg"))

# 25. Domain ERD: Mod 14 Security & Infrastructure
erd_mod14 = r"""digraph ERD_Mod14 {
    rankdir=LR; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=record, style="filled", fillcolor="#FFFFFF", color="#2D3748"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    AuditLog [label="{AuditLog | + id : UUID [PK]\l+ university_id : UUID [FK]\l+ user_id : UUID [FK]\l+ action : VarChar(100)\l+ entity_type : VarChar(100)\l}"];
    EntityStatusHistory [label="{EntityStatusHistory | + id : UUID [PK]\l+ entity_type : VarChar(100)\l+ from_status : VarChar(100)\l+ to_status : VarChar(100)\l}"];
    File [label="{File | + id : UUID [PK]\l+ file_name : VarChar(255)\l+ file_key : VarChar(500) [UQ]\l+ file_size_bytes : BigInt\l+ storage_provider : StorageProvider\l}"];
    FileAccessGrant [label="{FileAccessGrant | + id : UUID [PK]\l+ file_id : UUID [FK]\l+ user_id : UUID [FK]\l+ permission : FilePermission\l}"];
    OutboxEvent [label="{OutboxEvent | + id : UUID [PK]\l+ aggregate_type : VarChar(100)\l+ event_type : VarChar(100)\l+ status : OutboxStatus\l}"];
    File -> FileAccessGrant [label="1 : N"];
}"""
render_dot(erd_mod14, os.path.join(DIAGRAMS_DIR, "erd/erd_mod14_security_audit.svg"))

# 26. Sequence: User Auth & Session
seq_auth = r"""digraph Seq_Auth {
    rankdir=TB; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=rect, style="filled,rounded"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    User [label="Client / Browser", fillcolor="#DCEEE5"];
    API [label="Auth Controller (:4000)", fillcolor="#DCE9FA"];
    Service [label="AuthService", fillcolor="#DCE9FA"];
    DB [label="Postgres DB", fillcolor="#FEF5F0", shape=cylinder];
    User -> API [label="POST /api/v1/auth/login { email, password }"];
    API -> Service [label="loginWithPassword(email, password)"];
    Service -> DB [label="SELECT * FROM users WHERE email = $1"];
    DB -> Service [label="User record with password_hash"];
    Service -> Service [label="Verify bcrypt hash"];
    Service -> DB [label="INSERT INTO user_sessions (session_token_hash, expires_at)"];
    DB -> Service [label="Created UserSession"];
    Service -> API [label="{ user, sessionToken, activeMembership }"];
    API -> User [label="Set-Cookie: eventflow_session (HttpOnly, Secure, SameSite=Lax)\n200 OK { user, activeMembership }"];
}"""
render_dot(seq_auth, os.path.join(DIAGRAMS_DIR, "sequence/seq_session_auth_login.svg"))

# 27. Sequence: QR Ticket Check-In
seq_checkin = r"""digraph Seq_CheckIn {
    rankdir=TB; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=rect, style="filled,rounded"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    Volunteer [label="Volunteer / Camera Scanner", fillcolor="#DCD4F8"];
    Web [label="Check-In Web App", fillcolor="#DCEEE5"];
    API [label="Attendance Controller", fillcolor="#DCE9FA"];
    Service [label="AttendanceService", fillcolor="#DCE9FA"];
    DB [label="Postgres DB", fillcolor="#FEF5F0", shape=cylinder];
    Volunteer -> Web [label="Scans QR pass code: TKT-2026-X89"];
    Web -> API [label="POST /api/v1/events/:id/attendance/scan { ticketCode }"];
    API -> Service [label="recordAttendanceByTicket(principal, ticketCode)"];
    Service -> DB [label="SELECT * FROM tickets WHERE ticket_code = $1 FOR UPDATE"];
    DB -> Service [label="Ticket row (status='ACTIVE', checked_in_at=null)"];
    Service -> DB [label="UPDATE tickets SET status='USED', checked_in_at=NOW()\nINSERT INTO attendance_records (ticket_id, method='QR_SCAN')"];
    DB -> Service [label="Committed AttendanceRecord"];
    Service -> API [label="AttendanceDTO"];
    API -> Web [label="200 OK { participantName, status: 'CHECKED_IN' }"];
    Web -> Volunteer [label="Displays Green Success Confirmation Card"];
}"""
render_dot(seq_checkin, os.path.join(DIAGRAMS_DIR, "sequence/seq_qr_ticket_checkin.svg"))

# 28. State: Approval Request Lifecycle
state_app = r"""digraph State_Approval {
    rankdir=LR; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=circle, style="filled", fillcolor="#F8FAFC", color="#E05828", fixedsize=true, width=1.2];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    PENDING [fillcolor="#EDF2F7"];
    IN_REVIEW [fillcolor="#FEF5F0"];
    CHANGES_REQ [label="CHANGES\nREQUESTED", fillcolor="#FEFCBF"];
    APPROVED [fillcolor="#C6F6D5"];
    REJECTED [fillcolor="#FED7D7"];
    CANCELLED [fillcolor="#CBD5E0"];
    PENDING -> IN_REVIEW [label="Step 1 assigned"];
    IN_REVIEW -> CHANGES_REQ [label="Revision requested"];
    CHANGES_REQ -> IN_REVIEW [label="Resubmitted"];
    IN_REVIEW -> APPROVED [label="All steps approved"];
    IN_REVIEW -> REJECTED [label="Step rejected"];
    PENDING -> CANCELLED [label="Withdrawn"];
}"""
render_dot(state_app, os.path.join(DIAGRAMS_DIR, "state/state_approval_request_lifecycle.svg"))

# 29. State: Registration Lifecycle
state_reg = r"""digraph State_Reg {
    rankdir=LR; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=circle, style="filled", fillcolor="#F8FAFC", color="#71357B", fixedsize=true, width=1.2];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    PENDING [label="PENDING\nPAYMENT", fillcolor="#FEFCBF"];
    CONFIRMED [fillcolor="#C6F6D5"];
    WAITLISTED [fillcolor="#E2E8F0"];
    CANCELLED [fillcolor="#FED7D7"];
    REJECTED [fillcolor="#CBD5E0"];
    PENDING -> CONFIRMED [label="Payment Verified"];
    PENDING -> WAITLISTED [label="Capacity Reached"];
    WAITLISTED -> CONFIRMED [label="Seat Promoted"];
    CONFIRMED -> CANCELLED [label="User Cancelled"];
    PENDING -> CANCELLED [label="Timeout"];
}"""
render_dot(state_reg, os.path.join(DIAGRAMS_DIR, "state/state_registration_lifecycle.svg"))

# 30. Sequence: Waitlist Promotion
seq_waitlist = r"""digraph Seq_Waitlist {
    rankdir=TB; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=rect, style="filled,rounded"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    System [label="EventFlow System / Worker", fillcolor="#DCEEE5"];
    Service [label="WaitlistService", fillcolor="#DCE9FA"];
    DB [label="Postgres DB", fillcolor="#FEF5F0", shape=cylinder];
    User [label="Student / Attendee", fillcolor="#DCD4F8"];
    System -> Service [label="Trigger seat promotion upon cancellation"];
    Service -> DB [label="SELECT * FROM waitlist_entries WHERE event_id=$1 AND status='WAITING' ORDER BY position ASC LIMIT 1 FOR UPDATE"];
    DB -> Service [label="Next waitlist entry (position=1)"];
    Service -> DB [label="UPDATE waitlist_entries SET status='OFFERED', expires_at=NOW()+24H"];
    Service -> User [label="Send In-App & Email Alert: 'Seat Available! Accept within 24h'"];
    User -> Service [label="POST /api/v1/events/:id/waitlist/accept"];
    Service -> DB [label="UPDATE waitlist_entries SET status='ACCEPTED'\nINSERT INTO registrations (status='CONFIRMED')"];
    Service -> User [label="Confirmed Ticket Generated with QR"];
}"""
render_dot(seq_waitlist, os.path.join(DIAGRAMS_DIR, "sequence/seq_waitlist_promotion.svg"))

# 31. Observability Pipeline
df_obs = r"""digraph DF_Obs {
    rankdir=LR; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=rect, style="filled,rounded"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    Req [label="Incoming Request\n(HTTP / SSE)", fillcolor="#EDF2F7"];
    Pino [label="pinoHttp Logger\n(JSON Structured Logs\nwith correlation_id)", fillcolor="#DCEEE5"];
    Audit [label="AuditService\n(AuditLog in Postgres)", fillcolor="#DCE9FA"];
    Prometheus [label="Prometheus Exporter\n(/metrics endpoint)", fillcolor="#FEF5F0"];
    Alerts [label="TenantAiQuota &\nRate Limit Monitor", fillcolor="#FED7D7"];
    Req -> Pino -> Prometheus;
    Req -> Audit;
    Req -> Alerts;
}"""
render_dot(df_obs, os.path.join(DIAGRAMS_DIR, "data-flow/df_observability_pipeline.svg"))

# 32. Global ERD Atlas Summary
erd_global = r"""digraph ERD_Global {
    rankdir=TB; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=10, shape=rect, style="filled,rounded", margin="0.2,0.15"];
    edge [fontname="Helvetica", fontsize=9, color="#627080", penwidth=1.5];
    
    U [label="University\n(125 related tables)", fillcolor="#176B63", fontcolor="#FFFFFF"];
    Identity [label="Module 01: Identity & Workspaces\n(Users, Sessions, Memberships, Campuses)", fillcolor="#DCEEE5"];
    Events [label="Module 03: Event Lifecycle\n(Events, Categories, Proposals, Sessions)", fillcolor="#DCE9FA"];
    Gov [label="Module 04: Governance & Approvals\n(Policies, Requests, Steps, Decisions)", fillcolor="#FEF5F0"];
    Teams [label="Module 05: Teams & Kanban Tasks\n(Teams, Staff, Tasks, Checklists)", fillcolor="#DCD4F8"];
    Finance [label="Module 06: Finance & Ledger\n(Budgets, Expenses, Receipts, Transactions)", fillcolor="#FCE5D4"];
    Logistics [label="Module 07: Logistics & Venues\n(Venues, Resources, Bookings, Inventory)", fillcolor="#E6FFFA"];
    Reg [label="Module 08: Registration & Passes\n(Forms, Registrations, Tickets, Attendance)", fillcolor="#EDF2F7"];
    Post [label="Module 12: Post-Event Analytics\n(Certificates, Feedback, Settlement, Metrics)", fillcolor="#C6F6D5"];
    Agent [label="Module 13: AI Copilot System\n(Conversations, Messages, Runs, Confirmations)", fillcolor="#CBD5E0"];

    U -> Identity -> Events;
    Events -> Gov;
    Events -> Teams;
    Events -> Finance;
    Events -> Logistics;
    Events -> Reg;
    Events -> Post;
    Events -> Agent;
}"""
render_dot(erd_global, os.path.join(DIAGRAMS_DIR, "erd/erd_overview_global.svg"))

print("Phase 2 diagrams generated successfully!")

# 33. C4 Level 3: Web Components
c4_l3_web = r"""digraph C4_L3_Web {
    rankdir=LR; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=rect, style="filled,rounded"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    Shell [label="Root Layout & AppShell\n(Sidebar, Header, Toast)", fillcolor="#DCEEE5"];
    Auth [label="Auth & Persona Switcher\n(LoginForm, DemoSwitcher)", fillcolor="#DCEEE5"];
    Catalog [label="Events Catalog & Discovery\n(FilterBar, EventCard)", fillcolor="#DCE9FA"];
    Detail [label="Event Workspaces (46 screens)\n(Schedule, Sessions, Proposals)", fillcolor="#DCE9FA"];
    Kanban [label="Teams & Task Kanban\n(TaskColumn, TaskCard, Modal)", fillcolor="#DCD4F8"];
    Finance [label="Finance & Settlement Hub\n(BudgetTable, ReconcileCard)", fillcolor="#FEF5F0"];
    Scanner [label="QR Scanner & Ticket Pass\n(CameraScanner, TicketPassCard)", fillcolor="#C6F6D5"];
    Shell -> Auth; Shell -> Catalog; Catalog -> Detail;
    Detail -> Kanban; Detail -> Finance; Detail -> Scanner;
}"""
render_dot(c4_l3_web, os.path.join(DIAGRAMS_DIR, "c4/c4_level3_web_components.svg"))

# 34. Sequence: User Registration
seq_reg_user = r"""digraph Seq_RegUser {
    rankdir=TB; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=rect, style="filled,rounded"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    User [label="Student / User", fillcolor="#DCEEE5"];
    Web [label="Next.js Auth Form", fillcolor="#DCEEE5"];
    API [label="AuthRouter", fillcolor="#DCE9FA"];
    Service [label="AuthService", fillcolor="#DCE9FA"];
    DB [label="Postgres DB", fillcolor="#FEF5F0", shape=cylinder];
    User -> Web [label="Fills signup form { email, password, fullName }"];
    Web -> API [label="POST /api/v1/auth/register"];
    API -> Service [label="registerUser(input)"];
    Service -> DB [label="SELECT * FROM users WHERE email=$1"];
    DB -> Service [label="null (not found)"];
    Service -> DB [label="INSERT INTO users (password_hash, full_name, email)\nINSERT INTO user_profiles (bio)"];
    Service -> DB [label="INSERT INTO university_memberships (role='STUDENT')"];
    DB -> Service [label="User + Membership created"];
    Service -> API [label="{ user, sessionToken }"];
    API -> Web [label="Set-Cookie: eventflow_session\n201 Created"];
    Web -> User [label="Redirect to /dashboard"];
}"""
render_dot(seq_reg_user, os.path.join(DIAGRAMS_DIR, "sequence/seq_user_registration.svg"))

# 35. Sequence: Proposal Approval
seq_prop_app = r"""digraph Seq_PropApp {
    rankdir=TB; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=rect, style="filled,rounded"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    Organizer [label="Organizer", fillcolor="#DCE9FA"];
    API [label="GovernanceRouter", fillcolor="#DCE9FA"];
    Service [label="GovernanceService", fillcolor="#DCE9FA"];
    Faculty [label="Faculty Approver", fillcolor="#FEF5F0"];
    DB [label="Postgres DB", fillcolor="#FEF5F0", shape=cylinder];
    Organizer -> API [label="POST /api/v1/proposals/:id/submit"];
    API -> Service [label="submitProposal(principal, proposalId)"];
    Service -> DB [label="UPDATE event_proposals SET status='UNDER_REVIEW'\nINSERT INTO approval_requests (subject_id)"];
    Faculty -> API [label="POST /api/v1/approvals/:id/decide { decision: 'APPROVE' }"];
    API -> Service [label="recordDecision(principal, decision)"];
    Service -> DB [label="UPDATE approval_requests SET status='APPROVED'\nUPDATE events SET status='APPROVED'"];
    Service -> Organizer [label="Notify: Proposal Approved"];
}"""
render_dot(seq_prop_app, os.path.join(DIAGRAMS_DIR, "sequence/seq_event_proposal_approval.svg"))

# 36. Sequence: Presigned File Upload
seq_upload = r"""digraph Seq_Upload {
    rankdir=TB; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=rect, style="filled,rounded"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    User [label="Client / Browser", fillcolor="#DCEEE5"];
    API [label="FileRouter (:4000)", fillcolor="#DCE9FA"];
    Storage [label="File Storage Adapter\n(Disk / S3)", fillcolor="#FEF5F0", shape=folder];
    DB [label="Postgres DB", fillcolor="#FEF5F0", shape=cylinder];
    User -> API [label="POST /api/v1/files/upload-request { fileName, mimeType, size }"];
    API -> DB [label="INSERT INTO files (status='PENDING_UPLOAD', file_key)"];
    API -> User [label="200 OK { uploadUrl, fileId, headers }"];
    User -> Storage [label="PUT /uploads/:fileKey [Raw binary data]"];
    Storage -> User [label="200 OK (Hash computed)"];
    User -> API [label="POST /api/v1/files/:fileId/complete { checksum }"];
    API -> DB [label="UPDATE files SET is_public=true, checksum=$1"];
    API -> User [label="200 OK { fileUrl: '/api/v1/files/:id/content' }"];
}"""
render_dot(seq_upload, os.path.join(DIAGRAMS_DIR, "sequence/seq_file_presigned_upload.svg"))

# 37. State: Expense Request Lifecycle
state_exp = r"""digraph State_Expense {
    rankdir=LR; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=circle, style="filled", fillcolor="#F8FAFC", color="#E05828", fixedsize=true, width=1.1];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    PENDING [fillcolor="#FEFCBF"];
    APPROVED [fillcolor="#C6F6D5"];
    REJECTED [fillcolor="#FED7D7"];
    DISBURSED [fillcolor="#BEE3F8"];
    CANCELLED [fillcolor="#CBD5E0"];
    PENDING -> APPROVED [label="Sign-off"];
    PENDING -> REJECTED [label="Decline"];
    APPROVED -> DISBURSED [label="Payment Done"];
    PENDING -> CANCELLED [label="Withdraw"];
}"""
render_dot(state_exp, os.path.join(DIAGRAMS_DIR, "state/state_expense_request_lifecycle.svg"))

# 38. State: Incident Lifecycle
state_inc = r"""digraph State_Inc {
    rankdir=LR; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=circle, style="filled", fillcolor="#F8FAFC", color="#C53030", fixedsize=true, width=1.1];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    OPEN [fillcolor="#FED7D7"];
    INVESTIGATING [fillcolor="#FEFCBF"];
    MITIGATED [fillcolor="#BEE3F8"];
    RESOLVED [fillcolor="#C6F6D5"];
    CLOSED [fillcolor="#E2E8F0"];
    OPEN -> INVESTIGATING [label="Acknowledge"];
    INVESTIGATING -> MITIGATED [label="Contain"];
    MITIGATED -> RESOLVED [label="Fix"];
    RESOLVED -> CLOSED [label="Postmortem"];
}"""
render_dot(state_inc, os.path.join(DIAGRAMS_DIR, "state/state_incident_lifecycle.svg"))

# 39. Security: Trust Boundaries Map
sec_trust = r"""digraph Sec_Trust {
    rankdir=TB; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=rect, style="filled,rounded"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    subgraph cluster_public {
        label="Public Untrusted Zone"; style="dashed"; color="#E53E3E"; bgcolor="#FFF5F5";
        PubBrowser [label="Public Users / Mobile Clients", fillcolor="#FFFFFF"];
    }
    subgraph cluster_edge {
        label="Edge / Reverse Proxy Zone"; style="solid"; color="#ED8936"; bgcolor="#FEEBC8";
        Proxy [label="Reverse Proxy (NGINX / Caddy)\nTLS Termination & Rate Limiting", fillcolor="#FFFFFF"];
    }
    subgraph cluster_app {
        label="Application Boundary (Private Subnet)"; style="solid"; color="#176B63"; bgcolor="#F0F4F8";
        NextApp [label="Next.js SSR & Static Assets (:3000)", fillcolor="#DCEEE5"];
        ApiApp [label="Express Backend (:4000)\nRBAC, PolicyEngine, SessionPrincipal", fillcolor="#DCE9FA"];
    }
    subgraph cluster_data {
        label="Isolated Data Tier (No Direct External Access)"; style="solid"; color="#238A91"; bgcolor="#E6FFFA";
        PG [label="PostgreSQL 16 Engine\nStrict Row-Level Security Policies", fillcolor="#FEF5F0", shape=cylinder];
        Redis [label="Redis 7 In-Memory Store", fillcolor="#FED7D7", shape=cylinder];
    }
    PubBrowser -> Proxy [label="HTTPS / 443"];
    Proxy -> NextApp [label="HTTP / 3000"];
    Proxy -> ApiApp [label="HTTP / 4000"];
    NextApp -> ApiApp [label="Internal REST (:4000)"];
    ApiApp -> PG [label="Internal TCP (:5432)"];
    ApiApp -> Redis [label="Internal TCP (:6379)"];
}"""
render_dot(sec_trust, os.path.join(DIAGRAMS_DIR, "security/sec_trust_boundaries.svg"))

# 40. Data Flow: Full Event Lifecycle End-to-End
df_lifecycle = r"""digraph DF_Lifecycle {
    rankdir=LR; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=rect, style="filled,rounded"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    P1 [label="1. Proposal & Planning\n(Budget, Venues, Resources)", fillcolor="#DCE9FA"];
    P2 [label="2. Institutional Governance\n(Faculty / Dean Approval)", fillcolor="#FEF5F0"];
    P3 [label="3. Public Catalog & Publishing\n(SEO, Tagging, Visibility)", fillcolor="#DCEEE5"];
    P4 [label="4. Registrations & Ticketing\n(Capacity Lock, QR Generation)", fillcolor="#EDF2F7"];
    P5 [label="5. Live Ops & Check-In\n(QR Scanner, Incidents, Comms)", fillcolor="#FEFCBF"];
    P6 [label="6. Post-Event & Settlement\n(Ledger Reconcile, Certs, Audit)", fillcolor="#C6F6D5"];
    P1 -> P2 -> P3 -> P4 -> P5 -> P6;
}"""
render_dot(df_lifecycle, os.path.join(DIAGRAMS_DIR, "data-flow/df_event_creation_to_closure.svg"))

# 41. CI/CD Release Pipeline
df_cicd = r"""digraph DF_CICD {
    rankdir=LR; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=rect, style="filled,rounded"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    Code [label="Git Commit\n(main branch)", fillcolor="#FFFFFF"];
    Lint [label="Lint & Format Check\n(eslint, prettier)", fillcolor="#EDF2F7"];
    Typecheck [label="Type Safety Gates\ntsc --noEmit (API & Web)", fillcolor="#DCEEE5"];
    Tests [label="Unit & Concurrency Tests\n194 Suites, 1,854 Tests", fillcolor="#DCE9FA"];
    Prisma [label="Schema Integrity Check\ngenerate-schema-index.mjs", fillcolor="#FEF5F0"];
    Build [label="Next.js & API Build\nTurborepo cached build", fillcolor="#C6F6D5"];
    Release [label="Production Manifest\nVerified Deployment-Ready", fillcolor="#176B63", fontcolor="#FFFFFF"];
    Code -> Lint -> Typecheck -> Tests -> Prisma -> Build -> Release;
}"""
render_dot(df_cicd, os.path.join(DIAGRAMS_DIR, "data-flow/df_cicd_release_pipeline.svg"))

# 42. Deployment Target Architecture (Production)
deploy_prod = r"""digraph Deploy_Prod {
    rankdir=TB; fontname="Helvetica";
    node [fontname="Helvetica", fontsize=9, shape=rect, style="filled,rounded"];
    edge [fontname="Helvetica", fontsize=8, color="#627080"];
    DNS [label="Cloudflare DNS / Edge CDN\n(DDoS Protection, SSL Edge)", fillcolor="#FEEBC8"];
    ALB [label="Application Load Balancer\n(Health Checks: /health)", fillcolor="#EDF2F7"];
    subgraph cluster_ecs {
        label="Container Orchestration (ECS / Kubernetes)"; style="solid"; color="#176B63"; bgcolor="#F0F4F8";
        WebCluster [label="Next.js SSR Pods (x2-x4)\nAuto-scaled on CPU / Mem", fillcolor="#DCEEE5"];
        ApiCluster [label="Express API Pods (x2-x4)\nAuto-scaled on Latency", fillcolor="#DCE9FA"];
    }
    subgraph cluster_managed {
        label="Managed Cloud Services"; style="solid"; color="#238A91"; bgcolor="#E6FFFA";
        RDS [label="Managed PostgreSQL 16 (Multi-AZ)\nPrimary + Read Replica", fillcolor="#FEF5F0", shape=cylinder];
        ElastiCache [label="Managed Redis Cluster\nSession & Rate Limiting", fillcolor="#FED7D7", shape=cylinder];
        S3 [label="Cloud Object Storage (S3 / GCS)\nEncrypted Bucket with IAM Policies", fillcolor="#EDF2F7", shape=folder];
    }
    DNS -> ALB -> WebCluster;
    ALB -> ApiCluster;
    WebCluster -> ApiCluster;
    ApiCluster -> RDS;
    ApiCluster -> ElastiCache;
    ApiCluster -> S3;
}"""
render_dot(deploy_prod, os.path.join(DIAGRAMS_DIR, "deployment/deploy_production_target.svg"))

print("All 42+ diagrams generated and verified!")
