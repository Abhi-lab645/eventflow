#import "_theme.typ": *
#show: handbook-doc.with(
  title: "EventFlow — Complete Database Schema & ERD Reference",
  short-title: "EventFlow V3 · Database Schema & ERD Reference",
)

#cover-page(
  badge: "DATABASE ENGINEERING REFERENCE",
  title: "EventFlow",
  subtitle: "Database Schema, Physical Model & ERD Reference",
  tagline: "Complete Crow's Foot ERDs, 132-model data dictionary, 72 enum contracts, 43 SQL migrations, and PostgreSQL Row-Level Security matrix.",
  edition: "Project Evaluation Edition · v1.0 · Schema SHA-256: 21feab15a39c",
  hero-diagram: "/docs/engineering-handbook/diagrams/database/erd_01_conceptual_overview.svg",
  metadata-rows: (
    ([*Prisma Models*], [132 models across 16 domain clusters]),
    ([*Domain Enums*], [72 PostgreSQL native enum types]),
    ([*Foreign Keys*], [312 explicit relational foreign-key definitions]),
    ([*SQL Migrations*], [43 sequential migrations (`0001_init` .. `0043_role_access_withdraw_rls`)]),
    ([*RLS Coverage*], [128 FORCE RLS tables (178 active net policies) + 4 global bootstrap/catalog tables]),
    ([*Git Snapshot*], [`0b1518c` (`main`) · 2026-11-28]),
  ),
)

#outline(title: "Table of Contents", depth: 2, indent: 1.2em)
#pagebreak()

= 1. Database Architecture & Physical Modeling Summary

EventFlow's persistent storage layer runs on PostgreSQL 16+ (pgvector/pg16 in local Docker Compose; managed PostgreSQL 16/17 on Neon Free Tier for cloud production) accessed through Prisma ORM v6.19.3 (`packages/db/prisma/schema.prisma`). Every physical table name is mapped via `@@map(...)` to snake_case PostgreSQL identifiers under schema `public`.

== 1.1 Key Physical Modeling Decisions
- *UUID Primary Keys:* Every core entity uses `String @id @default(uuid()) @db.Uuid` mapped cleanly to PostgreSQL `uuid`.
- *Strict Multi-Tenant Partitioning:* 73 domain tables carry a non-null `university_id` column paired with composite tenant indexes; 55 child/derived tables inherit isolation via `EXISTS (...)` foreign-key RLS predicates; 4 tables (`users`, `user_sessions`, `verification_tokens`, `permissions`) remain outside tenant RLS for authentication bootstrap and global permission lookup.
- *Database-Level Concurrency Controls:* Migration `0017_venue_booking_concurrency_exclusion` enables `btree_gist` and enforces `EXCLUDE USING gist ("university_id" WITH =, "venue_id" WITH =, tsrange("start_time", "end_time", '[)') WITH &&) WHERE (status = 'CONFIRMED')` on `venue_bookings`. Ticket and seat registration paths acquire explicit row locks via `SELECT id FROM public.events ... FOR UPDATE`.
- *Monetary Representation:* All financial amounts (budgets, expenses, ledger transactions, settlements) are stored as integer minor currency units (`BigInt` / paise) rather than floating-point decimals.

#diag-figure("/docs/engineering-handbook/diagrams/database/erd_01_conceptual_overview.svg", "ERD 01", "Conceptual Database Architecture (16 Domain Clusters / 132 Models)", scope: "Complete Prisma Schema", status: "Active + 11 Frozen AI Models", evidence: "packages/db/prisma/schema.prisma", max-height: 100mm)

#pagebreak()
= 2. Complete Domain Entity-Relationship Diagram Atlas (ERD 02 – ERD 19)

All 18 detailed domain ERDs below are rendered deterministically from `database-inventory.json` using Crow's Foot notation. Portrait and landscape pages follow each diagram's aspect ratio to preserve readability.

#diag-figure("/docs/engineering-handbook/diagrams/database/erd_02_auth_identity.svg", "ERD 02", "Authentication & User Identity (01A)", scope: "Domain Physical Schema", status: "Active Identity Domain", evidence: "schema.prisma (User, UserSession, VerificationToken, ExternalAuthIdentity, OAuthTransaction, UserProfile, ChannelIdentity)", max-height: 145mm)
#portrait-erd("/docs/engineering-handbook/diagrams/database/erd_03_institutions_onboarding.svg", "ERD 03", "Institutions, Onboarding & Tenant Roots (01B)", scope: "Domain Physical Schema", status: "Active Tenant Domain", evidence: "schema.prisma (University, InstitutionApplication, Draft, Review, InstitutionPublicProfile, TenantAiQuota)")
#portrait-erd("/docs/engineering-handbook/diagrams/database/erd_04_membership_rbac.svg", "ERD 04", "Membership, Roles, Invitations & RBAC (01C)", scope: "Domain Physical Schema", status: "Active RBAC Domain", evidence: "schema.prisma (UniversityMembership, Role, Permission, RolePermission, MembershipRole, UserInvitation, RoleAccessRequest)")
#landscape-erd("/docs/engineering-handbook/diagrams/database/erd_05_organization.svg", "ERD 05", "Institutional Organization Hierarchy (02)", scope: "Domain Physical Schema", status: "Active Org Domain", evidence: "schema.prisma (Campus, Department, Club, ClubMembership, Committee, CommitteeMembership, AcademicTerm)")
#portrait-erd("/docs/engineering-handbook/diagrams/database/erd_06_events_calendar.svg", "ERD 06", "Events, Sessions, Schedules & Academic Calendar (03)", scope: "Domain Physical Schema", status: "Active Event Domain", evidence: "schema.prisma (11 models anchored on Event and AcademicCalendar)")
#landscape-erd("/docs/engineering-handbook/diagrams/database/erd_07_proposals_approvals.svg", "ERD 07", "Proposals, Approval Policies & Multi-Stage Governance (04)", scope: "Domain Physical Schema", status: "Active Governance Domain", evidence: "schema.prisma (10 models linking EventProposal -\> ApprovalRequest -\> ApprovalDecision)")
#landscape-erd("/docs/engineering-handbook/diagrams/database/erd_08_registration_forms.svg", "ERD 08", "Dynamic Registration Forms, Responses & Groups (08A)", scope: "Domain Physical Schema", status: "Active Registration Domain", evidence: "schema.prisma (RegistrationForm, Question, Option, Registration, Answer, Group)")
#landscape-erd("/docs/engineering-handbook/diagrams/database/erd_09_tickets_waitlist.svg", "ERD 09", "Tickets, Capacity & FIFO Waitlist Queue (08B)", scope: "Domain Physical Schema", status: "Active Ticketing Domain", evidence: "schema.prisma (Ticket, WaitlistEntry, Registration, RegistrationForm)")
#landscape-erd("/docs/engineering-handbook/diagrams/database/erd_10_attendance_sessions.svg", "ERD 10", "Multi-Session Attendance & Check-In (08C)", scope: "Domain Physical Schema", status: "Active Attendance Domain", evidence: "schema.prisma (AttendanceRecord linked to EventSession, Ticket, Registration)")
#portrait-erd("/docs/engineering-handbook/diagrams/database/erd_11_teams_tasks.svg", "ERD 11", "Event Teams, Operational Staff & Kanban Tasks (05)", scope: "Domain Physical Schema", status: "Active Operations Domain", evidence: "schema.prisma (8 models covering Team, EventStaffAssignment, Task, Checklists, Dependencies)")
#landscape-erd("/docs/engineering-handbook/diagrams/database/erd_12_finance_sponsorships.svg", "ERD 12", "Budgets, Expense Requests, Ledger & Sponsorships (06)", scope: "Domain Physical Schema", status: "Active Finance Domain", evidence: "schema.prisma (10 models tracking paise budgets, expenses, receipts, sponsors)")
#landscape-erd("/docs/engineering-handbook/diagrams/database/erd_13_venues_logistics.svg", "ERD 13", "Venues, Conflict-Free Bookings & Resource Logistics (07)", scope: "Domain Physical Schema", status: "Active Logistics Domain", evidence: "schema.prisma (Venue, VenueBooking (GiST exclusion), Resource, ResourceBooking, InventoryMovement)")
#landscape-erd("/docs/engineering-handbook/diagrams/database/erd_14_comms_liveops.svg", "ERD 14", "Communications, Notifications, Readiness & Live Ops (09 & 10)", scope: "Domain Physical Schema", status: "Active Comms & LiveOps", evidence: "schema.prisma (10 models covering Announcements, Notifications, Readiness Checklists, Incidents)")
#landscape-erd("/docs/engineering-handbook/diagrams/database/erd_15_judging.svg", "ERD 15", "Competition Rubrics, Submissions, Judging & Results (11)", scope: "Domain Physical Schema", status: "Active Judging Domain", evidence: "schema.prisma (8 models linking JudgingRubric, Submission, Score, Result)")
#portrait-erd("/docs/engineering-handbook/diagrams/database/erd_16_certificates_post_event.svg", "ERD 16", "Certificates, Feedback Surveys, Reports & Settlement (12)", scope: "Domain Physical Schema", status: "Active Post-Event Domain", evidence: "schema.prisma (8 models including CertificateTemplate, Certificate, FeedbackResponse, EventSettlement)")
#portrait-erd("/docs/engineering-handbook/diagrams/database/erd_17_audit_files_workflows.svg", "ERD 17", "Audit Logs, Signed Files, Idempotency, Outbox & Workflows (14)", scope: "Domain Physical Schema", status: "Active Infrastructure", evidence: "schema.prisma (13 models covering AuditLog, File, FileAccessGrant, IdempotencyKey, OutboxEvent, Workflow)")
#landscape-erd("/docs/engineering-handbook/diagrams/database/erd_18_ai_frozen_conversations.svg", "ERD 18", "\[FROZEN\] AI Conversations, Messages & Scoped Memory (13A)", scope: "Domain Physical Schema", status: "Frozen / Excluded from Deploy", evidence: "schema.prisma (Conversation, Participant, Message, Attachment, AgentMemory, MemorySource)")
#landscape-erd("/docs/engineering-handbook/diagrams/database/erd_19_ai_frozen_runtime.svg", "ERD 19", "\[FROZEN\] AI Agent Runs, Plans, Tools & Confirmations (13B)", scope: "Domain Physical Schema", status: "Frozen / Excluded from Deploy", evidence: "schema.prisma (AgentRun, AgentPlan, AgentPlanStep, ToolExecution, AgentConfirmation)")

= 3. Complete Data Dictionary (All 132 Models)

Every model declared in `packages/db/prisma/schema.prisma` is documented below by domain, with physical table mapping, tenant isolation policy, foreign-key references, indexes, and complete scalar attributes.

== 01A AUTH AND IDENTITY (7 Models)

=== ChannelIdentity (table: `channel_identities`)
*Domain:* 01A\_AUTH\_AND\_IDENTITY | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [user\_id], [String], [NO], [*FK*], [—], [User.id],
    [university\_id], [String], [YES], [*FK*], [—], [University.id],
    [channel\_type], [ChannelType], [NO], [*—*], [—], [—],
    [external\_user\_id], [String], [NO], [*—*], [—], [—],
    [handle], [String], [YES], [*—*], [—], [—],
    [is\_verified], [Boolean], [NO], [*—*], [False], [—],
    [metadata], [Json], [YES], [*—*], [—], [—],
    [verified\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== ExternalAuthIdentity (table: `external_auth_identities`)
*Domain:* 01A\_AUTH\_AND\_IDENTITY | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (external\_auth\_identity\_user\_private, external\_auth\_identity\_auth\_bootstrap) | *Indexes:* 2, *Uniques:* 2

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [user\_id], [String], [NO], [*FK*], [—], [User.id],
    [provider], [AuthProvider], [NO], [*—*], [—], [—],
    [provider\_subject], [String], [NO], [*—*], [—], [—],
    [provider\_email], [String], [YES], [*—*], [—], [—],
    [hosted\_domain], [String], [YES], [*—*], [—], [—],
    [email\_verified], [Boolean], [NO], [*—*], [False], [—],
    [linked\_at], [DateTime], [NO], [*—*], [now()], [—],
    [last\_used\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== OAuthTransaction (table: `oauth_transactions`)
*Domain:* 01A\_AUTH\_AND\_IDENTITY | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (oauth\_transaction\_user\_private, oauth\_transaction\_auth\_bootstrap) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [provider], [AuthProvider], [NO], [*—*], [—], [—],
    [purpose], [OAuthTransactionPurpose], [NO], [*—*], [LOGIN], [—],
    [status], [OAuthTransactionStatus], [NO], [*—*], [PENDING], [—],
    [state\_hash], [String], [NO], [*UQ*], [—], [—],
    [nonce], [String], [NO], [*—*], [—], [—],
    [code\_verifier], [String], [NO], [*—*], [—], [—],
    [browser\_binding\_hash], [String], [YES], [*—*], [—], [—],
    [return\_to], [String], [NO], [*—*], [/dashboard], [—],
    [initiating\_user\_id], [String], [YES], [*FK*], [—], [User.id],
    [pending\_subject], [String], [YES], [*—*], [—], [—],
    [pending\_email], [String], [YES], [*—*], [—], [—],
    [pending\_hosted\_domain], [String], [YES], [*—*], [—], [—],
    [pending\_full\_name], [String], [YES], [*—*], [—], [—],
    [pending\_avatar\_url], [String], [YES], [*—*], [—], [—],
    [pending\_email\_verified], [Boolean], [NO], [*—*], [False], [—],
    [link\_challenge\_hash], [String], [YES], [*UQ*], [—], [—],
    [expires\_at], [DateTime], [NO], [*—*], [—], [—],
    [consumed\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== User (table: `users`)
*Domain:* 01A\_AUTH\_AND\_IDENTITY | *Tenant Scope:* `Derived / Global` | *RLS:* Global Bootstrap/Catalog (Outside RLS) | *Indexes:* 0, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [email], [String], [NO], [*UQ*], [—], [—],
    [phone], [String], [YES], [*UQ*], [—], [—],
    [password\_hash], [String], [YES], [*—*], [—], [—],
    [full\_name], [String], [NO], [*—*], [—], [—],
    [avatar\_url], [String], [YES], [*—*], [—], [—],
    [account\_status], [AccountStatus], [NO], [*—*], [ACTIVE], [—],
    [email\_verified\_at], [DateTime], [YES], [*—*], [—], [—],
    [is\_superadmin], [Boolean], [NO], [*—*], [False], [—],
    [last\_login\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
    [deleted\_at], [DateTime], [YES], [*—*], [—], [—],
  )
}

=== UserProfile (table: `user_profiles`)
*Domain:* 01A\_AUTH\_AND\_IDENTITY | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (user\_profile\_private) | *Indexes:* 0, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [user\_id], [String], [NO], [*FK/UQ*], [—], [User.id],
    [bio], [String], [YES], [*—*], [—], [—],
    [gender], [String], [YES], [*—*], [—], [—],
    [date\_of\_birth], [DateTime], [YES], [*—*], [—], [—],
    [emergency\_contact], [Json], [YES], [*—*], [—], [—],
    [address], [Json], [YES], [*—*], [—], [—],
    [metadata], [Json], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== UserSession (table: `user_sessions`)
*Domain:* 01A\_AUTH\_AND\_IDENTITY | *Tenant Scope:* `Derived / Global` | *RLS:* Global Bootstrap/Catalog (Outside RLS) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [user\_id], [String], [NO], [*FK*], [—], [User.id],
    [session\_token\_hash], [String], [NO], [*UQ*], [—], [—],
    [active\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.id],
    [ip\_address], [String], [YES], [*—*], [—], [—],
    [user\_agent], [String], [YES], [*—*], [—], [—],
    [expires\_at], [DateTime], [NO], [*—*], [—], [—],
    [revoked\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== VerificationToken (table: `verification_tokens`)
*Domain:* 01A\_AUTH\_AND\_IDENTITY | *Tenant Scope:* `Derived / Global` | *RLS:* Global Bootstrap/Catalog (Outside RLS) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [user\_id], [String], [YES], [*FK*], [—], [User.id],
    [email], [String], [NO], [*—*], [—], [—],
    [code\_hash], [String], [NO], [*UQ*], [—], [—],
    [purpose], [VerificationPurpose], [NO], [*—*], [LOGIN\_OTP], [—],
    [expires\_at], [DateTime], [NO], [*—*], [—], [—],
    [used\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

== 01B INSTITUTIONS AND ONBOARDING (6 Models)

=== InstitutionApplication (table: `institution_applications`)
*Domain:* 01B\_INSTITUTIONS\_AND\_ONBOARDING | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (institution\_application\_applicant\_read, institution\_application\_platform\_read, institution\_application\_applicant\_insert...) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [applicant\_id], [String], [NO], [*FK*], [—], [User.id],
    [reserved\_university\_id], [String], [NO], [*UQ*], [—], [—],
    [official\_name], [String], [NO], [*—*], [—], [—],
    [normalized\_name], [String], [NO], [*—*], [—], [—],
    [slug], [String], [NO], [*—*], [—], [—],
    [website], [String], [NO], [*—*], [—], [—],
    [contact\_email], [String], [NO], [*—*], [—], [—],
    [claimed\_domain], [String], [NO], [*—*], [—], [—],
    [domain\_challenge], [String], [NO], [*UQ*], [—], [—],
    [country], [String], [NO], [*—*], [—], [—],
    [region], [String], [YES], [*—*], [—], [—],
    [city], [String], [YES], [*—*], [—], [—],
    [address], [String], [YES], [*—*], [—], [—],
    [timezone], [String], [NO], [*—*], [Asia/Kolkata], [—],
    [applicant\_title], [String], [NO], [*—*], [—], [—],
    [authority\_explanation], [String], [NO], [*—*], [—], [—],
    [status], [InstitutionApplicationStatus], [NO], [*—*], [SUBMITTED], [—],
    [review\_note], [String], [YES], [*—*], [—], [—],
    [reviewer\_id], [String], [YES], [*FK*], [—], [User.id],
    [domain\_verified\_at], [DateTime], [YES], [*—*], [—], [—],
    [authority\_verified\_at], [DateTime], [YES], [*—*], [—], [—],
    [reviewed\_at], [DateTime], [YES], [*—*], [—], [—],
    [provisioned\_university\_id], [String], [YES], [*FK/UQ*], [—], [University.id],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== InstitutionApplicationDraft (table: `institution_application_drafts`)
*Domain:* 01B\_INSTITUTIONS\_AND\_ONBOARDING | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (institution\_application\_draft\_self) | *Indexes:* 0, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [user\_id], [String], [NO], [*FK/UQ*], [—], [User.id],
    [content], [Json], [NO], [*—*], [—], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== InstitutionApplicationReview (table: `institution_application_reviews`)
*Domain:* 01B\_INSTITUTIONS\_AND\_ONBOARDING | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (institution\_review\_applicant\_read, institution\_review\_platform\_read, institution\_review\_platform\_insert) | *Indexes:* 1, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [application\_id], [String], [NO], [*FK*], [—], [InstitutionApplication.id],
    [reviewer\_id], [String], [NO], [*FK*], [—], [User.id],
    [decision], [String], [NO], [*—*], [—], [—],
    [note], [String], [NO], [*—*], [—], [—],
    [domain\_verified], [Boolean], [NO], [*—*], [—], [—],
    [authority\_verified], [Boolean], [NO], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== InstitutionPublicProfile (table: `institution_public_profiles`)
*Domain:* 01B\_INSTITUTIONS\_AND\_ONBOARDING | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (institution\_profile\_tenant\_read, institution\_profile\_public\_read, institution\_profile\_admin\_insert...) | *Indexes:* 0, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK/UQ*], [—], [University.id],
    [display\_name], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [website], [String], [YES], [*—*], [—], [—],
    [logo\_url], [String], [YES], [*—*], [—], [—],
    [banner\_url], [String], [YES], [*—*], [—], [—],
    [public\_address], [String], [YES], [*—*], [—], [—],
    [published\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== TenantAiQuota (table: `tenant_ai_quotas`)
*Domain:* 01B\_INSTITUTIONS\_AND\_ONBOARDING | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 0, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK/UQ*], [—], [University.id],
    [daily\_token\_limit], [Int], [NO], [*—*], [1000000], [—],
    [daily\_spend\_cap\_paise], [BigInt], [NO], [*—*], [500000], [—],
    [tokens\_used\_today], [Int], [NO], [*—*], [0], [—],
    [spend\_today\_paise], [BigInt], [NO], [*—*], [0], [—],
    [hard\_stop\_enabled], [Boolean], [NO], [*—*], [True], [—],
    [quota\_reset\_at], [DateTime], [NO], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== University (table: `universities`)
*Domain:* 01B\_INSTITUTIONS\_AND\_ONBOARDING | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (university\_tenant\_read, reviewed\_institution\_insert, public\_university\_read...) | *Indexes:* 0, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [name], [String], [NO], [*—*], [—], [—],
    [slug], [String], [NO], [*UQ*], [—], [—],
    [code], [String], [NO], [*UQ*], [—], [—],
    [logo\_url], [String], [YES], [*—*], [—], [—],
    [website], [String], [YES], [*—*], [—], [—],
    [address], [String], [YES], [*—*], [—], [—],
    [timezone], [String], [NO], [*—*], [Asia/Kolkata], [—],
    [currency], [String], [NO], [*—*], [INR], [—],
    [status], [UniversityStatus], [NO], [*—*], [ACTIVE], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
    [deleted\_at], [DateTime], [YES], [*—*], [—], [—],
  )
}

== 01C MEMBERSHIP AND RBAC (7 Models)

=== MembershipRole (table: `membership_roles`)
*Domain:* 01C\_MEMBERSHIP\_AND\_RBAC | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (membership\_role\_tenant) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.id],
    [role\_id], [String], [NO], [*FK*], [—], [Role.id],
    [scope], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== Permission (table: `permissions`)
*Domain:* 01C\_MEMBERSHIP\_AND\_RBAC | *Tenant Scope:* `Derived / Global` | *RLS:* Global Bootstrap/Catalog (Outside RLS) | *Indexes:* 0, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [code], [String], [NO], [*UQ*], [—], [—],
    [name], [String], [NO], [*—*], [—], [—],
    [module], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== Role (table: `roles`)
*Domain:* 01C\_MEMBERSHIP\_AND\_RBAC | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 1, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [YES], [*FK*], [—], [University.id],
    [name], [String], [NO], [*—*], [—], [—],
    [code], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [is\_system], [Boolean], [NO], [*—*], [False], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== RoleAccessRequest (table: `role_access_requests`)
*Domain:* 01C\_MEMBERSHIP\_AND\_RBAC | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (role\_access\_request\_self\_read, role\_access\_request\_self\_create, role\_access\_request\_admin\_read...) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [user\_id], [String], [NO], [*FK*], [—], [User.id],
    [role\_code], [String], [NO], [*—*], [—], [—],
    [status], [RoleAccessStatus], [NO], [*—*], [PENDING], [—],
    [request\_note], [String], [YES], [*—*], [—], [—],
    [review\_note], [String], [YES], [*—*], [—], [—],
    [reviewed\_by\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.universityId],
    [reviewed\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== RolePermission (table: `role_permissions`)
*Domain:* 01C\_MEMBERSHIP\_AND\_RBAC | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (role\_permission\_tenant) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [role\_id], [String], [NO], [*FK*], [—], [Role.id],
    [permission\_id], [String], [NO], [*FK*], [—], [Permission.id],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== UniversityMembership (table: `university_memberships`)
*Domain:* 01C\_MEMBERSHIP\_AND\_RBAC | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (membership\_tenant\_or\_self\_read, membership\_tenant\_insert, membership\_tenant\_update...) | *Indexes:* 4, *Uniques:* 2

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Department.universityId],
    [user\_id], [String], [NO], [*FK*], [—], [User.id],
    [campus\_id], [String], [YES], [*FK*], [—], [Campus.universityId],
    [department\_id], [String], [YES], [*FK*], [—], [Department.universityId],
    [membership\_number], [String], [YES], [*—*], [—], [—],
    [membership\_status], [MembershipStatus], [NO], [*—*], [ACTIVE], [—],
    [is\_external\_participant], [Boolean], [NO], [*—*], [False], [—],
    [joined\_at], [DateTime], [NO], [*—*], [now()], [—],
    [left\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== UserInvitation (table: `user_invitations`)
*Domain:* 01C\_MEMBERSHIP\_AND\_RBAC | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation, user\_invitation\_recipient\_read, user\_invitation\_auth\_bootstrap\_read) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [email], [String], [NO], [*—*], [—], [—],
    [role], [String], [NO], [*—*], [—], [—],
    [token], [String], [NO], [*UQ*], [—], [—],
    [invited\_by\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.universityId],
    [status], [InvitationStatus], [NO], [*—*], [PENDING], [—],
    [expires\_at], [DateTime], [NO], [*—*], [—], [—],
    [accepted\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

== 02 INSTITUTIONAL ORGANIZATION (7 Models)

=== AcademicTerm (table: `academic_terms`)
*Domain:* 02\_INSTITUTIONAL\_ORGANIZATION | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 1, *Uniques:* 2

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [University.id],
    [name], [String], [NO], [*—*], [—], [—],
    [code], [String], [NO], [*—*], [—], [—],
    [start\_date], [DateTime], [NO], [*—*], [—], [—],
    [end\_date], [DateTime], [NO], [*—*], [—], [—],
    [is\_current], [Boolean], [NO], [*—*], [False], [—],
    [status], [CommonStatus], [NO], [*—*], [ACTIVE], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== Campus (table: `campuses`)
*Domain:* 02\_INSTITUTIONAL\_ORGANIZATION | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation, public\_campus\_read) | *Indexes:* 1, *Uniques:* 2

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [University.id],
    [name], [String], [NO], [*—*], [—], [—],
    [code], [String], [NO], [*—*], [—], [—],
    [address], [String], [YES], [*—*], [—], [—],
    [city], [String], [YES], [*—*], [—], [—],
    [state], [String], [YES], [*—*], [—], [—],
    [country], [String], [YES], [*—*], [India], [—],
    [timezone], [String], [NO], [*—*], [Asia/Kolkata], [—],
    [status], [CommonStatus], [NO], [*—*], [ACTIVE], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
    [deleted\_at], [DateTime], [YES], [*—*], [—], [—],
  )
}

=== Club (table: `clubs`)
*Domain:* 02\_INSTITUTIONAL\_ORGANIZATION | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation, public\_club\_read) | *Indexes:* 3, *Uniques:* 2

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Department.universityId],
    [campus\_id], [String], [YES], [*FK*], [—], [Campus.universityId],
    [department\_id], [String], [YES], [*FK*], [—], [Department.universityId],
    [name], [String], [NO], [*—*], [—], [—],
    [slug], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [category], [String], [YES], [*—*], [—], [—],
    [logo\_url], [String], [YES], [*—*], [—], [—],
    [status], [CommonStatus], [NO], [*—*], [ACTIVE], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
    [deleted\_at], [DateTime], [YES], [*—*], [—], [—],
  )
}

=== ClubMembership (table: `club_memberships`)
*Domain:* 02\_INSTITUTIONAL\_ORGANIZATION | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (deny\_unclassified\_tenant\_access, club\_membership\_tenant) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [club\_id], [String], [NO], [*FK*], [—], [Club.id],
    [university\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.id],
    [role], [ClubRole], [NO], [*—*], [MEMBER], [—],
    [status], [CommonStatus], [NO], [*—*], [ACTIVE], [—],
    [joined\_at], [DateTime], [NO], [*—*], [now()], [—],
    [left\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== Committee (table: `committees`)
*Domain:* 02\_INSTITUTIONAL\_ORGANIZATION | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 1, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [University.id],
    [name], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [committee\_type], [String], [NO], [*—*], [—], [—],
    [status], [CommonStatus], [NO], [*—*], [ACTIVE], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
    [deleted\_at], [DateTime], [YES], [*—*], [—], [—],
  )
}

=== CommitteeMembership (table: `committee_memberships`)
*Domain:* 02\_INSTITUTIONAL\_ORGANIZATION | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (deny\_unclassified\_tenant\_access, committee\_membership\_tenant) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [committee\_id], [String], [NO], [*FK*], [—], [Committee.id],
    [university\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.id],
    [designation], [String], [NO], [*—*], [—], [—],
    [joined\_at], [DateTime], [NO], [*—*], [now()], [—],
    [left\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== Department (table: `departments`)
*Domain:* 02\_INSTITUTIONAL\_ORGANIZATION | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 2, *Uniques:* 2

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Campus.universityId],
    [campus\_id], [String], [YES], [*FK*], [—], [Campus.universityId],
    [name], [String], [NO], [*—*], [—], [—],
    [code], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [status], [CommonStatus], [NO], [*—*], [ACTIVE], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
    [deleted\_at], [DateTime], [YES], [*—*], [—], [—],
  )
}

== 03 EVENTS AND CALENDAR (11 Models)

=== AcademicCalendar (table: `academic_calendars`)
*Domain:* 03\_EVENTS\_AND\_CALENDAR | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [AcademicTerm.universityId],
    [academic\_term\_id], [String], [NO], [*FK*], [—], [AcademicTerm.universityId],
    [name], [String], [NO], [*—*], [—], [—],
    [version], [Int], [NO], [*—*], [1], [—],
    [status], [CommonStatus], [NO], [*—*], [ACTIVE], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== AcademicCalendarEvent (table: `academic_calendar_events`)
*Domain:* 03\_EVENTS\_AND\_CALENDAR | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [AcademicCalendar.universityId],
    [academic\_calendar\_id], [String], [NO], [*FK*], [—], [AcademicCalendar.universityId],
    [title], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [event\_type], [CalendarEventType], [NO], [*—*], [HOLIDAY], [—],
    [start\_date], [DateTime], [NO], [*—*], [—], [—],
    [end\_date], [DateTime], [NO], [*—*], [—], [—],
    [affects\_classes], [Boolean], [NO], [*—*], [False], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== Event (table: `events`)
*Domain:* 03\_EVENTS\_AND\_CALENDAR | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation, public\_event\_read) | *Indexes:* 6, *Uniques:* 2

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [EventCategory.universityId],
    [campus\_id], [String], [YES], [*FK*], [—], [Campus.universityId],
    [department\_id], [String], [YES], [*FK*], [—], [Department.universityId],
    [club\_id], [String], [YES], [*FK*], [—], [Club.universityId],
    [category\_id], [String], [NO], [*FK*], [—], [EventCategory.universityId],
    [title], [String], [NO], [*—*], [—], [—],
    [slug], [String], [NO], [*—*], [—], [—],
    [short\_description], [String], [YES], [*—*], [—], [—],
    [full\_description], [String], [YES], [*—*], [—], [—],
    [banner\_url], [String], [YES], [*—*], [—], [—],
    [event\_type], [EventType], [NO], [*—*], [IN\_PERSON], [—],
    [status], [EventStatus], [NO], [*—*], [DRAFT], [—],
    [visibility], [EventVisibility], [NO], [*—*], [PUBLIC], [—],
    [start\_time], [DateTime], [NO], [*—*], [—], [—],
    [end\_time], [DateTime], [NO], [*—*], [—], [—],
    [timezone], [String], [NO], [*—*], [Asia/Kolkata], [—],
    [max\_capacity], [Int], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
    [deleted\_at], [DateTime], [YES], [*—*], [—], [—],
  )
}

=== EventCategory (table: `event_categories`)
*Domain:* 03\_EVENTS\_AND\_CALENDAR | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation, public\_category\_read) | *Indexes:* 1, *Uniques:* 2

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [University.id],
    [name], [String], [NO], [*—*], [—], [—],
    [code], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [icon\_url], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== EventDependency (table: `event_dependencies`)
*Domain:* 03\_EVENTS\_AND\_CALENDAR | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 3, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [depends\_on\_event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [dependency\_type], [String], [NO], [*—*], [—], [—],
    [notes], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== EventDocument (table: `event_documents`)
*Domain:* 03\_EVENTS\_AND\_CALENDAR | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 3, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [file\_id], [String], [YES], [*FK*], [—], [File.id],
    [document\_type], [String], [NO], [*—*], [—], [—],
    [title], [String], [NO], [*—*], [—], [—],
    [document\_url], [String], [YES], [*—*], [—], [—],
    [is\_public], [Boolean], [NO], [*—*], [True], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== EventMetric (table: `event_metrics`)
*Domain:* 03\_EVENTS\_AND\_CALENDAR | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [metric\_key], [String], [NO], [*—*], [—], [—],
    [metric\_value], [Float], [NO], [*—*], [—], [—],
    [metric\_type], [String], [YES], [*—*], [—], [—],
    [calculated\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== EventScheduleItem (table: `event_schedule_items`)
*Domain:* 03\_EVENTS\_AND\_CALENDAR | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation, public\_schedule\_item\_read) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [title], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [start\_time], [DateTime], [NO], [*—*], [—], [—],
    [end\_time], [DateTime], [NO], [*—*], [—], [—],
    [venue\_notes], [String], [YES], [*—*], [—], [—],
    [sequence\_order], [Int], [NO], [*—*], [0], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== EventSession (table: `event_sessions`)
*Domain:* 03\_EVENTS\_AND\_CALENDAR | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation, public\_session\_read) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [title], [String], [NO], [*—*], [—], [—],
    [speaker\_details], [Json], [YES], [*—*], [—], [—],
    [start\_time], [DateTime], [NO], [*—*], [—], [—],
    [end\_time], [DateTime], [NO], [*—*], [—], [—],
    [capacity], [Int], [YES], [*—*], [—], [—],
    [session\_type], [String], [YES], [*—*], [—], [—],
    [status], [CommonStatus], [NO], [*—*], [ACTIVE], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== EventTag (table: `event_tags`)
*Domain:* 03\_EVENTS\_AND\_CALENDAR | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 1, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [University.id],
    [name], [String], [NO], [*—*], [—], [—],
    [slug], [String], [NO], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== EventTagAssignment (table: `event_tag_assignments`)
*Domain:* 03\_EVENTS\_AND\_CALENDAR | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (event\_tag\_assignment\_tenant) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [event\_id], [String], [NO], [*FK*], [—], [Event.id],
    [event\_tag\_id], [String], [NO], [*FK*], [—], [EventTag.id],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

== 04 PROPOSALS AND APPROVALS (10 Models)

=== ApprovalDecision (table: `approval_decisions`)
*Domain:* 04\_PROPOSALS\_AND\_APPROVALS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (approval\_decision\_tenant) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [approval\_request\_step\_id], [String], [NO], [*FK*], [—], [ApprovalRequestStep.id],
    [decided\_by\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.id],
    [decision], [ApprovalDecisionType], [NO], [*—*], [—], [—],
    [remarks], [String], [YES], [*—*], [—], [—],
    [decided\_at], [DateTime], [NO], [*—*], [now()], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== ApprovalDelegation (table: `approval_delegations`)
*Domain:* 04\_PROPOSALS\_AND\_APPROVALS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 3, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [delegator\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [delegatee\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [start\_time], [DateTime], [NO], [*—*], [—], [—],
    [end\_time], [DateTime], [NO], [*—*], [—], [—],
    [reason], [String], [YES], [*—*], [—], [—],
    [is\_active], [Boolean], [NO], [*—*], [True], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== ApprovalPolicy (table: `approval_policies`)
*Domain:* 04\_PROPOSALS\_AND\_APPROVALS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [University.id],
    [name], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [subject\_type], [ApprovalSubjectType], [NO], [*—*], [—], [—],
    [min\_amount\_paise], [BigInt], [YES], [*—*], [—], [—],
    [max\_amount\_paise], [BigInt], [YES], [*—*], [—], [—],
    [is\_active], [Boolean], [NO], [*—*], [True], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== ApprovalPolicyStep (table: `approval_policy_steps`)
*Domain:* 04\_PROPOSALS\_AND\_APPROVALS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (approval\_policy\_step\_tenant) | *Indexes:* 1, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [approval\_policy\_id], [String], [NO], [*FK*], [—], [ApprovalPolicy.id],
    [step\_order], [Int], [NO], [*—*], [—], [—],
    [step\_name], [String], [NO], [*—*], [—], [—],
    [approver\_role\_id], [String], [YES], [*FK*], [—], [Role.id],
    [specific\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.id],
    [is\_required], [Boolean], [NO], [*—*], [True], [—],
    [escalation\_timeout\_hours], [Int], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== ApprovalRequest (table: `approval_requests`)
*Domain:* 04\_PROPOSALS\_AND\_APPROVALS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 4, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [approval\_subject\_id], [String], [NO], [*FK/UQ*], [—], [ApprovalSubject.universityId],
    [approval\_policy\_id], [String], [YES], [*FK*], [—], [ApprovalPolicy.universityId],
    [requested\_by\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [status], [ApprovalRequestStatus], [NO], [*—*], [PENDING], [—],
    [submitted\_at], [DateTime], [NO], [*—*], [now()], [—],
    [resolved\_at], [DateTime], [YES], [*—*], [—], [—],
    [notes], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== ApprovalRequestStep (table: `approval_request_steps`)
*Domain:* 04\_PROPOSALS\_AND\_APPROVALS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (approval\_request\_step\_tenant) | *Indexes:* 3, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [approval\_request\_id], [String], [NO], [*FK*], [—], [ApprovalRequest.id],
    [step\_order], [Int], [NO], [*—*], [—], [—],
    [step\_name], [String], [NO], [*—*], [—], [—],
    [assigned\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.id],
    [assigned\_role\_id], [String], [YES], [*FK*], [—], [Role.id],
    [status], [ApprovalStepStatus], [NO], [*—*], [PENDING], [—],
    [due\_date], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== ApprovalSubject (table: `approval_subjects`)
*Domain:* 04\_PROPOSALS\_AND\_APPROVALS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 7, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [ResourceBooking.universityId],
    [subject\_type], [ApprovalSubjectType], [NO], [*—*], [—], [—],
    [event\_id], [String], [YES], [*FK*], [—], [Event.universityId],
    [event\_proposal\_id], [String], [YES], [*FK*], [—], [EventProposal.universityId],
    [expense\_request\_id], [String], [YES], [*FK*], [—], [ExpenseRequest.universityId],
    [venue\_booking\_id], [String], [YES], [*FK*], [—], [VenueBooking.universityId],
    [resource\_booking\_id], [String], [YES], [*FK*], [—], [ResourceBooking.universityId],
    [budget\_revision\_id], [String], [YES], [*FK*], [—], [BudgetRevision.id],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== EventProposal (table: `event_proposals`)
*Domain:* 04\_PROPOSALS\_AND\_APPROVALS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 3, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [proposed\_by\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [title], [String], [NO], [*—*], [—], [—],
    [rationale], [String], [YES], [*—*], [—], [—],
    [expected\_outcomes], [String], [YES], [*—*], [—], [—],
    [estimated\_budget\_paise], [BigInt], [NO], [*—*], [0], [—],
    [status], [ProposalStatus], [NO], [*—*], [DRAFT], [—],
    [submitted\_at], [DateTime], [YES], [*—*], [—], [—],
    [approved\_at], [DateTime], [YES], [*—*], [—], [—],
    [rejected\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== ProposalComment (table: `proposal_comments`)
*Domain:* 04\_PROPOSALS\_AND\_APPROVALS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (proposal\_comment\_tenant) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [event\_proposal\_id], [String], [NO], [*FK*], [—], [EventProposal.id],
    [author\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.id],
    [comment], [String], [NO], [*—*], [—], [—],
    [is\_internal], [Boolean], [NO], [*—*], [False], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== ProposalVersion (table: `proposal_versions`)
*Domain:* 04\_PROPOSALS\_AND\_APPROVALS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (proposal\_version\_tenant) | *Indexes:* 1, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [event\_proposal\_id], [String], [NO], [*FK*], [—], [EventProposal.id],
    [version\_number], [Int], [NO], [*—*], [—], [—],
    [changes\_summary], [String], [YES], [*—*], [—], [—],
    [content\_snapshot], [Json], [NO], [*—*], [—], [—],
    [created\_by\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.id],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

== 05 TEAMS AND TASKS (8 Models)

=== EventStaffAssignment (table: `event_staff_assignments`)
*Domain:* 05\_TEAMS\_AND\_TASKS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (event\_staff\_tenant) | *Indexes:* 5, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [university\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.id],
    [team\_id], [String], [YES], [*FK*], [—], [Team.id],
    [permission], [EventStaffPermission], [NO], [*—*], [—], [—],
    [status], [EventStaffStatus], [NO], [*—*], [ACTIVE], [—],
    [notes], [String], [YES], [*—*], [—], [—],
    [assigned\_by\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.id],
    [assigned\_at], [DateTime], [NO], [*—*], [now()], [—],
    [revoked\_at], [DateTime], [YES], [*—*], [—], [—],
    [revoked\_by\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.id],
    [revocation\_reason], [String], [YES], [*—*], [—], [—],
    [expires\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== Task (table: `tasks`)
*Domain:* 05\_TEAMS\_AND\_TASKS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 5, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [team\_id], [String], [YES], [*FK*], [—], [Team.universityId],
    [title], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [priority], [TaskPriority], [NO], [*—*], [MEDIUM], [—],
    [status], [TaskStatus], [NO], [*—*], [TODO], [—],
    [due\_date], [DateTime], [YES], [*—*], [—], [—],
    [estimated\_hours], [Int], [YES], [*—*], [0], [—],
    [created\_by\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== TaskAssignment (table: `task_assignments`)
*Domain:* 05\_TEAMS\_AND\_TASKS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (task\_assignment\_tenant) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [task\_id], [String], [NO], [*FK*], [—], [Task.id],
    [university\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.id],
    [assigned\_at], [DateTime], [NO], [*—*], [now()], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== TaskChecklist (table: `task_checklists`)
*Domain:* 05\_TEAMS\_AND\_TASKS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (task\_checklist\_tenant) | *Indexes:* 1, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [task\_id], [String], [NO], [*FK*], [—], [Task.id],
    [title], [String], [NO], [*—*], [—], [—],
    [is\_completed], [Boolean], [NO], [*—*], [False], [—],
    [completed\_by\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.id],
    [completed\_at], [DateTime], [YES], [*—*], [—], [—],
    [position], [Int], [NO], [*—*], [0], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== TaskComment (table: `task_comments`)
*Domain:* 05\_TEAMS\_AND\_TASKS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (task\_comment\_tenant) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [task\_id], [String], [NO], [*FK*], [—], [Task.id],
    [author\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.id],
    [comment], [String], [NO], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== TaskDependency (table: `task_dependencies`)
*Domain:* 05\_TEAMS\_AND\_TASKS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (task\_dependency\_tenant) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [task\_id], [String], [NO], [*FK*], [—], [Task.id],
    [depends\_on\_task\_id], [String], [NO], [*FK*], [—], [Task.id],
    [dependency\_type], [TaskDependencyType], [NO], [*—*], [FINISH\_TO\_START], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== Team (table: `teams`)
*Domain:* 05\_TEAMS\_AND\_TASKS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 5, *Uniques:* 2

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [name], [String], [NO], [*—*], [—], [—],
    [code], [String], [YES], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [team\_lead\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.universityId],
    [is\_archived], [Boolean], [NO], [*—*], [False], [—],
    [archived\_at], [DateTime], [YES], [*—*], [—], [—],
    [archived\_by\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.universityId],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== TeamMember (table: `team_members`)
*Domain:* 05\_TEAMS\_AND\_TASKS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (deny\_unclassified\_tenant\_access, team\_member\_tenant) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [team\_id], [String], [NO], [*FK*], [—], [Team.id],
    [university\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.id],
    [role\_in\_team], [String], [NO], [*—*], [MEMBER], [—],
    [joined\_at], [DateTime], [NO], [*—*], [now()], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

== 06 FINANCE AND SPONSORSHIPS (10 Models)

=== Budget (table: `budgets`)
*Domain:* 06\_FINANCE\_AND\_SPONSORSHIPS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [total\_allocated\_paise], [BigInt], [NO], [*—*], [0], [—],
    [total\_spent\_paise], [BigInt], [NO], [*—*], [0], [—],
    [currency], [String], [NO], [*—*], [INR], [—],
    [status], [CommonStatus], [NO], [*—*], [ACTIVE], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== BudgetItem (table: `budget_items`)
*Domain:* 06\_FINANCE\_AND\_SPONSORSHIPS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (budget\_item\_tenant) | *Indexes:* 1, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [budget\_id], [String], [NO], [*FK*], [—], [Budget.id],
    [category\_name], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [allocated\_paise], [BigInt], [NO], [*—*], [0], [—],
    [spent\_paise], [BigInt], [NO], [*—*], [0], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== BudgetRevision (table: `budget_revisions`)
*Domain:* 06\_FINANCE\_AND\_SPONSORSHIPS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (budget\_revision\_tenant) | *Indexes:* 1, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [budget\_id], [String], [NO], [*FK*], [—], [Budget.id],
    [revision\_number], [Int], [NO], [*—*], [—], [—],
    [previous\_amount\_paise], [BigInt], [NO], [*—*], [—], [—],
    [revised\_amount\_paise], [BigInt], [NO], [*—*], [—], [—],
    [reason], [String], [NO], [*—*], [—], [—],
    [requested\_by\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.id],
    [approved\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== Expense (table: `expenses`)
*Domain:* 06\_FINANCE\_AND\_SPONSORSHIPS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 4, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [ExpenseRequest.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [expense\_request\_id], [String], [YES], [*FK*], [—], [ExpenseRequest.universityId],
    [budget\_item\_id], [String], [YES], [*FK*], [—], [BudgetItem.id],
    [payee\_name], [String], [NO], [*—*], [—], [—],
    [amount\_paise], [BigInt], [NO], [*—*], [—], [—],
    [payment\_mode], [PaymentMode], [NO], [*—*], [BANK\_TRANSFER], [—],
    [paid\_at], [DateTime], [YES], [*—*], [—], [—],
    [status], [ExpenseStatus], [NO], [*—*], [RECORDED], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== ExpenseReceipt (table: `expense_receipts`)
*Domain:* 06\_FINANCE\_AND\_SPONSORSHIPS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (expense\_receipt\_tenant) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [expense\_id], [String], [NO], [*FK*], [—], [Expense.id],
    [file\_id], [String], [YES], [*FK*], [—], [File.id],
    [receipt\_number], [String], [YES], [*—*], [—], [—],
    [receipt\_url], [String], [YES], [*—*], [—], [—],
    [notes], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== ExpenseRequest (table: `expense_requests`)
*Domain:* 06\_FINANCE\_AND\_SPONSORSHIPS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 5, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [budget\_item\_id], [String], [YES], [*FK*], [—], [BudgetItem.id],
    [requested\_by\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [title], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [amount\_paise], [BigInt], [NO], [*—*], [—], [—],
    [status], [ExpenseRequestStatus], [NO], [*—*], [PENDING], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== FinancialTransaction (table: `financial_transactions`)
*Domain:* 06\_FINANCE\_AND\_SPONSORSHIPS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 4, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [transaction\_type], [TransactionType], [NO], [*—*], [—], [—],
    [source\_type], [TransactionSourceType], [NO], [*—*], [—], [—],
    [source\_id], [String], [YES], [*—*], [—], [—],
    [amount\_paise], [BigInt], [NO], [*—*], [—], [—],
    [currency], [String], [NO], [*—*], [INR], [—],
    [reference\_number], [String], [YES], [*—*], [—], [—],
    [status], [TransactionStatus], [NO], [*—*], [COMPLETED], [—],
    [transaction\_time], [DateTime], [NO], [*—*], [now()], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== Sponsor (table: `sponsors`)
*Domain:* 06\_FINANCE\_AND\_SPONSORSHIPS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 1, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [University.id],
    [name], [String], [NO], [*—*], [—], [—],
    [company\_name], [String], [YES], [*—*], [—], [—],
    [contact\_person], [String], [YES], [*—*], [—], [—],
    [email], [String], [YES], [*—*], [—], [—],
    [phone], [String], [YES], [*—*], [—], [—],
    [website], [String], [YES], [*—*], [—], [—],
    [logo\_url], [String], [YES], [*—*], [—], [—],
    [status], [CommonStatus], [NO], [*—*], [ACTIVE], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== Sponsorship (table: `sponsorships`)
*Domain:* 06\_FINANCE\_AND\_SPONSORSHIPS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 3, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [SponsorshipPackage.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [sponsor\_id], [String], [NO], [*FK*], [—], [Sponsor.universityId],
    [sponsorship\_package\_id], [String], [YES], [*FK*], [—], [SponsorshipPackage.universityId],
    [agreed\_amount\_paise], [BigInt], [NO], [*—*], [—], [—],
    [status], [SponsorshipStatus], [NO], [*—*], [PLEDGED], [—],
    [signed\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== SponsorshipPackage (table: `sponsorship_packages`)
*Domain:* 06\_FINANCE\_AND\_SPONSORSHIPS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [event\_id], [String], [YES], [*FK*], [—], [Event.universityId],
    [name], [String], [NO], [*—*], [—], [—],
    [tier], [String], [YES], [*—*], [—], [—],
    [amount\_paise], [BigInt], [NO], [*—*], [—], [—],
    [benefits\_summary], [String], [YES], [*—*], [—], [—],
    [max\_slots], [Int], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

== 07 VENUES AND LOGISTICS (6 Models)

=== Resource (table: `resources`)
*Domain:* 07\_VENUES\_AND\_LOGISTICS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 3, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [ResourceCategory.universityId],
    [campus\_id], [String], [NO], [*FK*], [—], [Campus.universityId],
    [category\_id], [String], [NO], [*FK*], [—], [ResourceCategory.universityId],
    [name], [String], [NO], [*—*], [—], [—],
    [asset\_tag], [String], [NO], [*UQ*], [—], [—],
    [serial\_number], [String], [YES], [*—*], [—], [—],
    [quantity], [Int], [NO], [*—*], [1], [—],
    [location], [String], [YES], [*—*], [—], [—],
    [maintenance\_quantity], [Int], [NO], [*—*], [0], [—],
    [is\_bookable], [Boolean], [NO], [*—*], [True], [—],
    [status], [ResourceStatus], [NO], [*—*], [AVAILABLE], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== ResourceBooking (table: `resource_bookings`)
*Domain:* 07\_VENUES\_AND\_LOGISTICS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 4, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [resource\_id], [String], [NO], [*FK*], [—], [Resource.universityId],
    [booked\_by\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [quantity], [Int], [NO], [*—*], [1], [—],
    [checked\_out\_quantity], [Int], [NO], [*—*], [0], [—],
    [returned\_quantity], [Int], [NO], [*—*], [0], [—],
    [start\_time], [DateTime], [NO], [*—*], [—], [—],
    [end\_time], [DateTime], [NO], [*—*], [—], [—],
    [status], [BookingStatus], [NO], [*—*], [PENDING], [—],
    [purpose], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== ResourceCategory (table: `resource_categories`)
*Domain:* 07\_VENUES\_AND\_LOGISTICS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 1, *Uniques:* 2

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [University.id],
    [name], [String], [NO], [*—*], [—], [—],
    [code], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== ResourceInventoryMovement (table: `resource_inventory_movements`)
*Domain:* 07\_VENUES\_AND\_LOGISTICS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (resource\_inventory\_movement\_tenant) | *Indexes:* 3, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [resource\_id], [String], [NO], [*FK*], [—], [Resource.id],
    [booking\_id], [String], [YES], [*FK*], [—], [ResourceBooking.id],
    [movement\_type], [InventoryMovementType], [NO], [*—*], [—], [—],
    [quantity], [Int], [NO], [*—*], [—], [—],
    [from\_location], [String], [YES], [*—*], [—], [—],
    [to\_location], [String], [YES], [*—*], [—], [—],
    [handled\_by\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.id],
    [notes], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== Venue (table: `venues`)
*Domain:* 07\_VENUES\_AND\_LOGISTICS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation, public\_venue\_read) | *Indexes:* 2, *Uniques:* 2

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Campus.universityId],
    [campus\_id], [String], [NO], [*FK*], [—], [Campus.universityId],
    [name], [String], [NO], [*—*], [—], [—],
    [code], [String], [NO], [*—*], [—], [—],
    [venue\_type], [VenueType], [NO], [*—*], [AUDITORIUM], [—],
    [building], [String], [YES], [*—*], [—], [—],
    [floor], [String], [YES], [*—*], [—], [—],
    [capacity], [Int], [NO], [*—*], [—], [—],
    [facilities], [Json], [YES], [*—*], [—], [—],
    [is\_bookable], [Boolean], [NO], [*—*], [True], [—],
    [status], [CommonStatus], [NO], [*—*], [ACTIVE], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
    [deleted\_at], [DateTime], [YES], [*—*], [—], [—],
  )
}

=== VenueBooking (table: `venue_bookings`)
*Domain:* 07\_VENUES\_AND\_LOGISTICS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 4, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [venue\_id], [String], [NO], [*FK*], [—], [Venue.universityId],
    [booked\_by\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [start\_time], [DateTime], [NO], [*—*], [—], [—],
    [end\_time], [DateTime], [NO], [*—*], [—], [—],
    [status], [BookingStatus], [NO], [*—*], [PENDING], [—],
    [purpose], [String], [YES], [*—*], [—], [—],
    [setup\_notes], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

== 08 REGISTRATION TICKETS ATTENDANCE (10 Models)

=== AttendanceRecord (table: `attendance_records`)
*Domain:* 08\_REGISTRATION\_TICKETS\_ATTENDANCE | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 7, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [event\_session\_id], [String], [YES], [*FK*], [—], [EventSession.id],
    [registration\_id], [String], [YES], [*FK*], [—], [Registration.universityId],
    [ticket\_id], [String], [YES], [*FK*], [—], [Ticket.id],
    [participant\_user\_id], [String], [YES], [*FK*], [—], [User.id],
    [checked\_in\_by\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [check\_in\_time], [DateTime], [NO], [*—*], [now()], [—],
    [check\_in\_method], [CheckInMethod], [NO], [*—*], [QR\_SCAN], [—],
    [status], [AttendanceStatus], [NO], [*—*], [ACTIVE], [—],
    [location\_notes], [String], [YES], [*—*], [—], [—],
    [invalidated\_at], [DateTime], [YES], [*—*], [—], [—],
    [invalidation\_reason], [String], [YES], [*—*], [—], [—],
    [invalidated\_by\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.universityId],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== Registration (table: `registrations`)
*Domain:* 08\_REGISTRATION\_TICKETS\_ATTENDANCE | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 4, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [RegistrationForm.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [user\_id], [String], [YES], [*FK*], [—], [User.id],
    [university\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.universityId],
    [registration\_form\_id], [String], [YES], [*FK*], [—], [RegistrationForm.universityId],
    [registration\_number], [String], [NO], [*UQ*], [—], [—],
    [status], [RegistrationStatus], [NO], [*—*], [CONFIRMED], [—],
    [qr\_code], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== RegistrationAnswer (table: `registration_answers`)
*Domain:* 08\_REGISTRATION\_TICKETS\_ATTENDANCE | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (registration\_answer\_owner\_read, registration\_answer\_owner\_insert) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [registration\_id], [String], [NO], [*FK*], [—], [Registration.id],
    [registration\_question\_id], [String], [NO], [*FK*], [—], [RegistrationQuestion.id],
    [answer\_text], [String], [YES], [*—*], [—], [—],
    [answer\_json], [Json], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== RegistrationForm (table: `registration_forms`)
*Domain:* 08\_REGISTRATION\_TICKETS\_ATTENDANCE | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [title], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [is\_published], [Boolean], [NO], [*—*], [True], [—],
    [open\_at], [DateTime], [NO], [*—*], [—], [—],
    [close\_at], [DateTime], [NO], [*—*], [—], [—],
    [max\_registrations], [Int], [YES], [*—*], [—], [—],
    [is\_group\_registration\_allowed], [Boolean], [NO], [*—*], [False], [—],
    [min\_group\_size], [Int], [NO], [*—*], [1], [—],
    [max\_group\_size], [Int], [NO], [*—*], [1], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== RegistrationGroup (table: `registration_groups`)
*Domain:* 08\_REGISTRATION\_TICKETS\_ATTENDANCE | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [name], [String], [NO], [*—*], [—], [—],
    [join\_code], [String], [NO], [*UQ*], [—], [—],
    [leader\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.universityId],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== RegistrationGroupMember (table: `registration_group_members`)
*Domain:* 08\_REGISTRATION\_TICKETS\_ATTENDANCE | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (registration\_group\_member\_owner) | *Indexes:* 1, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [registration\_group\_id], [String], [NO], [*FK*], [—], [RegistrationGroup.id],
    [registration\_id], [String], [NO], [*FK/UQ*], [—], [Registration.id],
    [role], [String], [NO], [*—*], [MEMBER], [—],
    [joined\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== RegistrationOption (table: `registration_options`)
*Domain:* 08\_REGISTRATION\_TICKETS\_ATTENDANCE | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (registration\_option\_tenant) | *Indexes:* 1, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [registration\_question\_id], [String], [NO], [*FK*], [—], [RegistrationQuestion.id],
    [option\_label], [String], [NO], [*—*], [—], [—],
    [option\_value], [String], [NO], [*—*], [—], [—],
    [sequence\_order], [Int], [NO], [*—*], [0], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== RegistrationQuestion (table: `registration_questions`)
*Domain:* 08\_REGISTRATION\_TICKETS\_ATTENDANCE | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (registration\_question\_tenant) | *Indexes:* 1, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [registration\_form\_id], [String], [NO], [*FK*], [—], [RegistrationForm.id],
    [question\_text], [String], [NO], [*—*], [—], [—],
    [question\_type], [QuestionType], [NO], [*—*], [TEXT], [—],
    [is\_required], [Boolean], [NO], [*—*], [True], [—],
    [sequence\_order], [Int], [NO], [*—*], [0], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== Ticket (table: `tickets`)
*Domain:* 08\_REGISTRATION\_TICKETS\_ATTENDANCE | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (ticket\_tenant) | *Indexes:* 1, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [registration\_id], [String], [NO], [*FK*], [—], [Registration.id],
    [ticket\_code], [String], [NO], [*UQ*], [—], [—],
    [ticket\_tier], [String], [NO], [*—*], [GENERAL], [—],
    [price\_paise], [BigInt], [NO], [*—*], [0], [—],
    [status], [TicketStatus], [NO], [*—*], [ACTIVE], [—],
    [qr\_code\_url], [String], [YES], [*—*], [—], [—],
    [checked\_in\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== WaitlistEntry (table: `waitlist_entries`)
*Domain:* 08\_REGISTRATION\_TICKETS\_ATTENDANCE | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 6, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [RegistrationForm.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [user\_id], [String], [YES], [*FK*], [—], [User.id],
    [university\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.universityId],
    [registration\_id], [String], [YES], [*FK*], [—], [Registration.id],
    [registration\_form\_id], [String], [YES], [*FK*], [—], [RegistrationForm.universityId],
    [position], [Int], [NO], [*—*], [—], [—],
    [status], [WaitlistStatus], [NO], [*—*], [WAITING], [—],
    [offered\_at], [DateTime], [YES], [*—*], [—], [—],
    [expires\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

== 09 COMMUNICATIONS AND NOTIFICATIONS (5 Models)

=== Announcement (table: `announcements`)
*Domain:* 09\_COMMUNICATIONS\_AND\_NOTIFICATIONS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 3, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [event\_id], [String], [YES], [*FK*], [—], [Event.universityId],
    [template\_id], [String], [YES], [*FK*], [—], [MessageTemplate.universityId],
    [title], [String], [NO], [*—*], [—], [—],
    [content], [String], [NO], [*—*], [—], [—],
    [target\_audience], [AnnouncementAudience], [NO], [*—*], [ALL], [—],
    [priority], [AnnouncementPriority], [NO], [*—*], [NORMAL], [—],
    [published\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_by\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== AnnouncementDelivery (table: `announcement_deliveries`)
*Domain:* 09\_COMMUNICATIONS\_AND\_NOTIFICATIONS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (announcement\_delivery\_tenant) | *Indexes:* 3, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [announcement\_id], [String], [NO], [*FK*], [—], [Announcement.id],
    [recipient\_user\_id], [String], [NO], [*FK*], [—], [User.id],
    [channel], [DeliveryChannel], [NO], [*—*], [IN\_APP], [—],
    [status], [DeliveryStatus], [NO], [*—*], [PENDING], [—],
    [retry\_count], [Int], [NO], [*—*], [0], [—],
    [sent\_at], [DateTime], [YES], [*—*], [—], [—],
    [delivered\_at], [DateTime], [YES], [*—*], [—], [—],
    [failed\_at], [DateTime], [YES], [*—*], [—], [—],
    [error\_message], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== MessageTemplate (table: `message_templates`)
*Domain:* 09\_COMMUNICATIONS\_AND\_NOTIFICATIONS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 1, *Uniques:* 2

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [University.id],
    [template\_key], [String], [NO], [*—*], [—], [—],
    [title], [String], [NO], [*—*], [—], [—],
    [body], [String], [NO], [*—*], [—], [—],
    [channel], [DeliveryChannel], [NO], [*—*], [IN\_APP], [—],
    [variables], [Json], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== Notification (table: `notifications`)
*Domain:* 09\_COMMUNICATIONS\_AND\_NOTIFICATIONS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (notification\_recipient\_select, notification\_recipient\_update, notification\_recipient\_delete...) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [user\_id], [String], [NO], [*FK*], [—], [User.id],
    [title], [String], [NO], [*—*], [—], [—],
    [message], [String], [NO], [*—*], [—], [—],
    [notification\_type], [NotificationType], [NO], [*—*], [GENERAL], [—],
    [action\_url], [String], [YES], [*—*], [—], [—],
    [metadata], [Json], [YES], [*—*], [—], [—],
    [is\_read], [Boolean], [NO], [*—*], [False], [—],
    [read\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== NotificationPreference (table: `notification_preferences`)
*Domain:* 09\_COMMUNICATIONS\_AND\_NOTIFICATIONS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (notification\_preference\_select, notification\_preference\_write) | *Indexes:* 1, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [user\_id], [String], [NO], [*FK*], [—], [User.id],
    [channel], [DeliveryChannel], [NO], [*—*], [—], [—],
    [event\_reminders], [Boolean], [NO], [*—*], [True], [—],
    [task\_updates], [Boolean], [NO], [*—*], [True], [—],
    [approval\_requests], [Boolean], [NO], [*—*], [True], [—],
    [general\_announcements], [Boolean], [NO], [*—*], [True], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

== 10 READINESS AND LIVEOPS (5 Models)

=== EventReadinessChecklist (table: `event_readiness_checklists`)
*Domain:* 10\_READINESS\_AND\_LIVEOPS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [name], [String], [NO], [*—*], [—], [—],
    [status], [ReadinessStatus], [NO], [*—*], [IN\_PROGRESS], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== EventReadinessItem (table: `event_readiness_items`)
*Domain:* 10\_READINESS\_AND\_LIVEOPS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (event\_readiness\_items\_tenant) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [checklist\_id], [String], [NO], [*FK*], [—], [EventReadinessChecklist.id],
    [title], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [category], [String], [YES], [*—*], [—], [—],
    [is\_mandatory], [Boolean], [NO], [*—*], [True], [—],
    [is\_completed], [Boolean], [NO], [*—*], [False], [—],
    [verified\_by\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.id],
    [verified\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== EventStatusUpdate (table: `event_status_updates`)
*Domain:* 10\_READINESS\_AND\_LIVEOPS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 3, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [author\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [title], [String], [NO], [*—*], [—], [—],
    [message], [String], [NO], [*—*], [—], [—],
    [update\_type], [LiveUpdateType], [NO], [*—*], [GENERAL], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== Incident (table: `incidents`)
*Domain:* 10\_READINESS\_AND\_LIVEOPS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 5, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [reported\_by\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [title], [String], [NO], [*—*], [—], [—],
    [description], [String], [NO], [*—*], [—], [—],
    [severity], [IncidentSeverity], [NO], [*—*], [MEDIUM], [—],
    [status], [IncidentStatus], [NO], [*—*], [OPEN], [—],
    [resolved\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== IncidentUpdate (table: `incident_updates`)
*Domain:* 10\_READINESS\_AND\_LIVEOPS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (incident\_updates\_tenant) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [incident\_id], [String], [NO], [*FK*], [—], [Incident.id],
    [updated\_by\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.id],
    [update\_notes], [String], [NO], [*—*], [—], [—],
    [previous\_status], [IncidentStatus], [YES], [*—*], [—], [—],
    [new\_status], [IncidentStatus], [NO], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

== 11 JUDGING AND COMPETITIONS (8 Models)

=== JudgeAssignment (table: `judge_assignments`)
*Domain:* 11\_JUDGING\_AND\_COMPETITIONS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 3, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [JudgingRubric.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [judge\_membership\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [rubric\_id], [String], [YES], [*FK*], [—], [JudgingRubric.universityId],
    [track\_or\_category], [String], [YES], [*—*], [—], [—],
    [status], [CommonStatus], [NO], [*—*], [ACTIVE], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== JudgingRubric (table: `judging_rubrics`)
*Domain:* 11\_JUDGING\_AND\_COMPETITIONS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [name], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [max\_score], [Float], [NO], [*—*], [100], [—],
    [is\_active], [Boolean], [NO], [*—*], [True], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== Result (table: `results`)
*Domain:* 11\_JUDGING\_AND\_COMPETITIONS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 3, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Submission.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [submission\_id], [String], [NO], [*FK*], [—], [Submission.universityId],
    [rank], [Int], [YES], [*—*], [—], [—],
    [award\_title], [String], [NO], [*—*], [—], [—],
    [prize\_paise], [BigInt], [NO], [*—*], [0], [—],
    [announced\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== RubricCriterion (table: `rubric_criteria`)
*Domain:* 11\_JUDGING\_AND\_COMPETITIONS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (rubric\_criteria\_tenant) | *Indexes:* 1, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [rubric\_id], [String], [NO], [*FK*], [—], [JudgingRubric.id],
    [name], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [max\_points], [Float], [NO], [*—*], [—], [—],
    [weight], [Float], [NO], [*—*], [1], [—],
    [sequence\_order], [Int], [NO], [*—*], [0], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== Score (table: `scores`)
*Domain:* 11\_JUDGING\_AND\_COMPETITIONS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (scores\_tenant) | *Indexes:* 3, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [rubric\_id], [String], [NO], [*FK*], [—], [JudgingRubric.id],
    [judge\_assignment\_id], [String], [NO], [*FK*], [—], [JudgeAssignment.id],
    [submission\_id], [String], [NO], [*FK*], [—], [Submission.id],
    [total\_score], [Float], [NO], [*—*], [0], [—],
    [feedback], [String], [YES], [*—*], [—], [—],
    [is\_finalized], [Boolean], [NO], [*—*], [False], [—],
    [submitted\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== ScoreItem (table: `score_items`)
*Domain:* 11\_JUDGING\_AND\_COMPETITIONS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (score\_items\_tenant) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [score\_id], [String], [NO], [*FK*], [—], [Score.id],
    [rubric\_criterion\_id], [String], [NO], [*FK*], [—], [RubricCriterion.id],
    [points\_awarded], [Float], [NO], [*—*], [—], [—],
    [comments], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== Submission (table: `submissions`)
*Domain:* 11\_JUDGING\_AND\_COMPETITIONS | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 5, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [RegistrationGroup.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [registration\_id], [String], [YES], [*FK*], [—], [Registration.universityId],
    [team\_id], [String], [YES], [*FK*], [—], [Team.universityId],
    [registration\_group\_id], [String], [YES], [*FK*], [—], [RegistrationGroup.universityId],
    [title], [String], [NO], [*—*], [—], [—],
    [abstract], [String], [YES], [*—*], [—], [—],
    [repository\_url], [String], [YES], [*—*], [—], [—],
    [live\_demo\_url], [String], [YES], [*—*], [—], [—],
    [video\_url], [String], [YES], [*—*], [—], [—],
    [status], [SubmissionStatus], [NO], [*—*], [SUBMITTED], [—],
    [submitted\_at], [DateTime], [NO], [*—*], [now()], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== SubmissionFile (table: `submission_files`)
*Domain:* 11\_JUDGING\_AND\_COMPETITIONS | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (submission\_files\_tenant) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [submission\_id], [String], [NO], [*FK*], [—], [Submission.id],
    [file\_id], [String], [YES], [*FK*], [—], [File.id],
    [file\_name], [String], [NO], [*—*], [—], [—],
    [file\_url], [String], [NO], [*—*], [—], [—],
    [file\_type], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

== 12 CERTIFICATES FEEDBACK SETTLEMENT (8 Models)

=== Certificate (table: `certificates`)
*Domain:* 12\_CERTIFICATES\_FEEDBACK\_SETTLEMENT | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation, certificate\_verify\_capability\_read) | *Indexes:* 7, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [certificate\_template\_id], [String], [NO], [*FK*], [—], [CertificateTemplate.universityId],
    [recipient\_user\_id], [String], [YES], [*FK*], [—], [User.id],
    [recipient\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.universityId],
    [recipient\_name], [String], [NO], [*—*], [—], [—],
    [certificate\_number], [String], [NO], [*UQ*], [—], [—],
    [certificate\_type], [String], [NO], [*—*], [PARTICIPATION], [—],
    [status], [String], [NO], [*—*], [ISSUED], [—],
    [verification\_token], [String], [YES], [*UQ*], [—], [—],
    [revoked\_at], [DateTime], [YES], [*—*], [—], [—],
    [revocation\_reason], [String], [YES], [*—*], [—], [—],
    [revoked\_by\_membership\_id], [String], [YES], [*—*], [—], [—],
    [issue\_date], [DateTime], [NO], [*—*], [now()], [—],
    [file\_id], [String], [YES], [*FK*], [—], [File.id],
    [file\_url], [String], [YES], [*—*], [—], [—],
    [qr\_verification\_url], [String], [YES], [*—*], [—], [—],
    [metadata], [Json], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== CertificateTemplate (table: `certificate_templates`)
*Domain:* 12\_CERTIFICATES\_FEEDBACK\_SETTLEMENT | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 1, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [University.id],
    [name], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [layout\_config], [Json], [NO], [*—*], [—], [—],
    [background\_file\_id], [String], [YES], [*FK*], [—], [File.id],
    [status], [CommonStatus], [NO], [*—*], [ACTIVE], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== EventReport (table: `event_reports`)
*Domain:* 12\_CERTIFICATES\_FEEDBACK\_SETTLEMENT | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 4, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [generated\_by\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.universityId],
    [published\_by\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.universityId],
    [summary], [String], [NO], [*—*], [—], [—],
    [participant\_count], [Int], [NO], [*—*], [0], [—],
    [financial\_summary], [Json], [YES], [*—*], [—], [—],
    [challenges], [String], [YES], [*—*], [—], [—],
    [recommendations], [String], [YES], [*—*], [—], [—],
    [status], [ReportStatus], [NO], [*—*], [DRAFT], [—],
    [version], [Int], [NO], [*—*], [1], [—],
    [source\_snapshot], [Json], [YES], [*—*], [—], [—],
    [published\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== EventSettlement (table: `event_settlements`)
*Domain:* 12\_CERTIFICATES\_FEEDBACK\_SETTLEMENT | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 3, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [event\_id], [String], [NO], [*FK/UQ*], [—], [Event.universityId],
    [settled\_by\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.universityId],
    [disputed\_by\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.universityId],
    [total\_income\_paise], [BigInt], [NO], [*—*], [0], [—],
    [total\_expense\_paise], [BigInt], [NO], [*—*], [0], [—],
    [net\_balance\_paise], [BigInt], [NO], [*—*], [0], [—],
    [settlement\_status], [SettlementStatus], [NO], [*—*], [DRAFT], [—],
    [version], [Int], [NO], [*—*], [1], [—],
    [settled\_at], [DateTime], [YES], [*—*], [—], [—],
    [disputed\_at], [DateTime], [YES], [*—*], [—], [—],
    [dispute\_reason], [String], [YES], [*—*], [—], [—],
    [notes], [String], [YES], [*—*], [—], [—],
    [reconciliation\_snapshot], [Json], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== FeedbackAnswer (table: `feedback_answers`)
*Domain:* 12\_CERTIFICATES\_FEEDBACK\_SETTLEMENT | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (feedback\_answers\_tenant) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [feedback\_response\_id], [String], [NO], [*FK*], [—], [FeedbackResponse.id],
    [feedback\_question\_id], [String], [NO], [*FK*], [—], [FeedbackQuestion.id],
    [answer\_text], [String], [YES], [*—*], [—], [—],
    [rating\_value], [Float], [YES], [*—*], [—], [—],
    [selected\_options], [Json], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== FeedbackForm (table: `feedback_forms`)
*Domain:* 12\_CERTIFICATES\_FEEDBACK\_SETTLEMENT | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [event\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [title], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [is\_active], [Boolean], [NO], [*—*], [True], [—],
    [is\_published], [Boolean], [NO], [*—*], [False], [—],
    [is\_anonymous], [Boolean], [NO], [*—*], [False], [—],
    [allow\_multiple], [Boolean], [NO], [*—*], [False], [—],
    [published\_at], [DateTime], [YES], [*—*], [—], [—],
    [closed\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== FeedbackQuestion (table: `feedback_questions`)
*Domain:* 12\_CERTIFICATES\_FEEDBACK\_SETTLEMENT | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (feedback\_questions\_tenant) | *Indexes:* 1, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [feedback\_form\_id], [String], [NO], [*FK*], [—], [FeedbackForm.id],
    [question\_text], [String], [NO], [*—*], [—], [—],
    [question\_type], [FeedbackQuestionType], [NO], [*—*], [RATING], [—],
    [is\_required], [Boolean], [NO], [*—*], [True], [—],
    [sequence\_order], [Int], [NO], [*—*], [0], [—],
    [options], [Json], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== FeedbackResponse (table: `feedback_responses`)
*Domain:* 12\_CERTIFICATES\_FEEDBACK\_SETTLEMENT | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (feedback\_responses\_tenant) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [feedback\_form\_id], [String], [NO], [*FK*], [—], [FeedbackForm.id],
    [user\_id], [String], [YES], [*FK*], [—], [User.id],
    [sentiment\_score], [Float], [YES], [*—*], [—], [—],
    [submitted\_at], [DateTime], [NO], [*—*], [now()], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

== 13 AI SUBSYSTEM FROZEN (11 Models)

=== AgentConfirmation (table: `agent_confirmations`)
*Domain:* 13\_AI\_SUBSYSTEM\_FROZEN | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation, worker\_job\_discovery) | *Indexes:* 4, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [conversation\_id], [String], [NO], [*FK*], [—], [Conversation.universityId],
    [agent\_run\_id], [String], [NO], [*FK*], [—], [AgentRun.universityId],
    [step\_id], [String], [YES], [*FK*], [—], [AgentPlanStep.id],
    [tool\_name], [String], [NO], [*—*], [—], [—],
    [risk\_tier], [RiskTier], [NO], [*—*], [—], [—],
    [summary], [Json], [NO], [*—*], [—], [—],
    [tool\_payload], [Json], [NO], [*—*], [—], [—],
    [payload\_hash], [String], [NO], [*—*], [—], [—],
    [confirmation\_token], [String], [NO], [*UQ*], [—], [—],
    [status], [ConfirmationStatus], [NO], [*—*], [PENDING], [—],
    [decided\_by\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.universityId],
    [decided\_at], [DateTime], [YES], [*—*], [—], [—],
    [expires\_at], [DateTime], [NO], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== AgentMemory (table: `agent_memories`)
*Domain:* 13\_AI\_SUBSYSTEM\_FROZEN | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (agent\_memory\_scope) | *Indexes:* 4, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.universityId],
    [scope], [MemoryScope], [NO], [*—*], [USER], [—],
    [agent\_type], [String], [NO], [*—*], [—], [—],
    [entity\_type], [String], [YES], [*—*], [—], [—],
    [entity\_id], [String], [YES], [*—*], [—], [—],
    [memory\_key], [String], [NO], [*—*], [—], [—],
    [memory\_value], [String], [NO], [*—*], [—], [—],
    [confidence\_score], [Float], [YES], [*—*], [—], [—],
    [expires\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== AgentPlan (table: `agent_plans`)
*Domain:* 13\_AI\_SUBSYSTEM\_FROZEN | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (agent\_plan\_tenant) | *Indexes:* 1, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [agent\_run\_id], [String], [NO], [*FK*], [—], [AgentRun.id],
    [goal], [String], [NO], [*—*], [—], [—],
    [plan\_summary], [String], [YES], [*—*], [—], [—],
    [status], [PlanStatus], [NO], [*—*], [DRAFT], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== AgentPlanStep (table: `agent_plan_steps`)
*Domain:* 13\_AI\_SUBSYSTEM\_FROZEN | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (agent\_plan\_step\_tenant) | *Indexes:* 1, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [agent\_plan\_id], [String], [NO], [*FK*], [—], [AgentPlan.id],
    [step\_number], [Int], [NO], [*—*], [—], [—],
    [action\_type], [String], [NO], [*—*], [—], [—],
    [description], [String], [NO], [*—*], [—], [—],
    [input\_params], [Json], [YES], [*—*], [—], [—],
    [output\_result], [Json], [YES], [*—*], [—], [—],
    [status], [StepStatus], [NO], [*—*], [PENDING], [—],
    [executed\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== AgentRun (table: `agent_runs`)
*Domain:* 13\_AI\_SUBSYSTEM\_FROZEN | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation, worker\_job\_discovery) | *Indexes:* 5, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [UniversityMembership.universityId],
    [conversation\_id], [String], [YES], [*FK*], [—], [Conversation.universityId],
    [actor\_user\_id], [String], [YES], [*FK*], [—], [User.id],
    [actor\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.universityId],
    [trigger\_type], [AgentRunTriggerType], [NO], [*—*], [USER\_MESSAGE], [—],
    [agent\_type], [String], [NO], [*—*], [—], [—],
    [model\_name], [String], [NO], [*—*], [—], [—],
    [prompt\_version], [String], [YES], [*—*], [—], [—],
    [toolset\_version], [String], [YES], [*—*], [—], [—],
    [status], [AgentRunStatus], [NO], [*—*], [PENDING], [—],
    [prompt\_tokens], [Int], [YES], [*—*], [—], [—],
    [completion\_tokens], [Int], [YES], [*—*], [—], [—],
    [total\_tokens], [Int], [YES], [*—*], [—], [—],
    [execution\_time\_ms], [Int], [YES], [*—*], [—], [—],
    [error\_message], [String], [YES], [*—*], [—], [—],
    [heartbeat\_at], [DateTime], [YES], [*—*], [—], [—],
    [started\_at], [DateTime], [YES], [*—*], [—], [—],
    [completed\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== Conversation (table: `conversations`)
*Domain:* 13\_AI\_SUBSYSTEM\_FROZEN | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 4, *Uniques:* 2

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [active\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.universityId],
    [event\_id], [String], [YES], [*FK*], [—], [Event.universityId],
    [title], [String], [YES], [*—*], [—], [—],
    [channel\_type], [ChannelType], [NO], [*—*], [WEB], [—],
    [external\_chat\_id], [String], [YES], [*—*], [—], [—],
    [rolling\_summary], [String], [YES], [*—*], [—], [—],
    [is\_pinned], [Boolean], [NO], [*—*], [False], [—],
    [last\_message\_at], [DateTime], [NO], [*—*], [now()], [—],
    [status], [CommonStatus], [NO], [*—*], [ACTIVE], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== ConversationParticipant (table: `conversation_participants`)
*Domain:* 13\_AI\_SUBSYSTEM\_FROZEN | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (conversation\_participant\_tenant) | *Indexes:* 3, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [conversation\_id], [String], [NO], [*FK*], [—], [Conversation.id],
    [user\_id], [String], [YES], [*FK*], [—], [User.id],
    [university\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.id],
    [role], [String], [NO], [*—*], [USER], [—],
    [joined\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== MemorySource (table: `memory_sources`)
*Domain:* 13\_AI\_SUBSYSTEM\_FROZEN | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (memory\_source\_tenant) | *Indexes:* 1, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [agent\_memory\_id], [String], [NO], [*FK*], [—], [AgentMemory.id],
    [source\_type], [String], [NO], [*—*], [—], [—],
    [source\_id], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== Message (table: `messages`)
*Domain:* 13\_AI\_SUBSYSTEM\_FROZEN | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (message\_tenant) | *Indexes:* 4, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [conversation\_id], [String], [NO], [*FK*], [—], [Conversation.id],
    [reply\_to\_message\_id], [String], [YES], [*FK*], [—], [Message.id],
    [external\_message\_id], [String], [YES], [*—*], [—], [—],
    [sender\_type], [MessageSenderType], [NO], [*—*], [USER], [—],
    [sender\_user\_id], [String], [YES], [*FK*], [—], [User.id],
    [sender\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.id],
    [content], [String], [NO], [*—*], [—], [—],
    [ui\_payload], [Json], [YES], [*—*], [—], [—],
    [message\_metadata], [Json], [YES], [*—*], [—], [—],
    [tokens\_used], [Int], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== MessageAttachment (table: `message_attachments`)
*Domain:* 13\_AI\_SUBSYSTEM\_FROZEN | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (message\_attachment\_tenant) | *Indexes:* 2, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [message\_id], [String], [NO], [*FK*], [—], [Message.id],
    [file\_id], [String], [NO], [*FK*], [—], [File.id],
    [caption], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== ToolExecution (table: `tool_executions`)
*Domain:* 13\_AI\_SUBSYSTEM\_FROZEN | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 4, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [AgentRun.universityId],
    [agent\_run\_id], [String], [NO], [*FK*], [—], [AgentRun.universityId],
    [step\_id], [String], [YES], [*FK*], [—], [AgentPlanStep.id],
    [confirmation\_id], [String], [YES], [*FK*], [—], [AgentConfirmation.id],
    [idempotency\_key], [String], [NO], [*UQ*], [—], [—],
    [tool\_name], [String], [NO], [*—*], [—], [—],
    [risk\_tier], [RiskTier], [NO], [*—*], [T0], [—],
    [tool\_input], [Json], [NO], [*—*], [—], [—],
    [tool\_output], [Json], [YES], [*—*], [—], [—],
    [is\_success], [Boolean], [NO], [*—*], [True], [—],
    [error\_code], [String], [YES], [*—*], [—], [—],
    [duration\_ms], [Int], [YES], [*—*], [—], [—],
    [executed\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

== 14 AUDIT FILES WORKFLOWS INFRA (13 Models)

=== AuditLog (table: `audit_logs`)
*Domain:* 14\_AUDIT\_FILES\_WORKFLOWS\_INFRA | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation, audit\_log\_user\_self\_insert, audit\_log\_auth\_bootstrap\_insert...) | *Indexes:* 7, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [YES], [*FK*], [—], [University.id],
    [user\_id], [String], [YES], [*FK*], [—], [User.id],
    [actor\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.id],
    [actor\_type], [ActorType], [NO], [*—*], [USER], [—],
    [agent\_run\_id], [String], [YES], [*FK*], [—], [AgentRun.id],
    [correlation\_id], [String], [YES], [*—*], [—], [—],
    [action], [String], [NO], [*—*], [—], [—],
    [entity\_type], [String], [NO], [*—*], [—], [—],
    [entity\_id], [String], [YES], [*—*], [—], [—],
    [old\_values], [Json], [YES], [*—*], [—], [—],
    [new\_values], [Json], [YES], [*—*], [—], [—],
    [ip\_address], [String], [YES], [*—*], [—], [—],
    [user\_agent], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== Automation (table: `automations`)
*Domain:* 14\_AUDIT\_FILES\_WORKFLOWS\_INFRA | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [Event.universityId],
    [event\_id], [String], [YES], [*FK*], [—], [Event.universityId],
    [name], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [cron\_expression], [String], [YES], [*—*], [—], [—],
    [trigger\_config], [Json], [NO], [*—*], [—], [—],
    [action\_config], [Json], [NO], [*—*], [—], [—],
    [is\_enabled], [Boolean], [NO], [*—*], [True], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== AutomationRun (table: `automation_runs`)
*Domain:* 14\_AUDIT\_FILES\_WORKFLOWS\_INFRA | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (deny\_unclassified\_tenant\_access) | *Indexes:* 1, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [automation\_id], [String], [NO], [*FK*], [—], [Automation.id],
    [status], [AutomationRunStatus], [NO], [*—*], [SUCCESS], [—],
    [trigger\_event], [String], [YES], [*—*], [—], [—],
    [execution\_log], [Json], [YES], [*—*], [—], [—],
    [duration\_ms], [Int], [YES], [*—*], [—], [—],
    [executed\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== EntityStatusHistory (table: `entity_status_histories`)
*Domain:* 14\_AUDIT\_FILES\_WORKFLOWS\_INFRA | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 4, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [AgentRun.universityId],
    [entity\_type], [String], [NO], [*—*], [—], [—],
    [entity\_id], [String], [NO], [*—*], [—], [—],
    [from\_status], [String], [YES], [*—*], [—], [—],
    [to\_status], [String], [NO], [*—*], [—], [—],
    [actor\_type], [ActorType], [NO], [*—*], [USER], [—],
    [actor\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.universityId],
    [agent\_run\_id], [String], [YES], [*FK*], [—], [AgentRun.universityId],
    [reason], [String], [YES], [*—*], [—], [—],
    [metadata], [Json], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== File (table: `files`)
*Domain:* 14\_AUDIT\_FILES\_WORKFLOWS\_INFRA | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (file\_tenant\_write, file\_signed\_capability\_read) | *Indexes:* 3, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [University.id],
    [file\_name], [String], [NO], [*—*], [—], [—],
    [file\_key], [String], [NO], [*UQ*], [—], [—],
    [mime\_type], [String], [NO], [*—*], [—], [—],
    [file\_size\_bytes], [BigInt], [NO], [*—*], [—], [—],
    [storage\_provider], [StorageProvider], [NO], [*—*], [LOCAL], [—],
    [storage\_path], [String], [NO], [*—*], [—], [—],
    [bucket\_name], [String], [YES], [*—*], [—], [—],
    [checksum], [String], [YES], [*—*], [—], [—],
    [is\_public], [Boolean], [NO], [*—*], [False], [—],
    [uploaded\_by\_user\_id], [String], [YES], [*FK*], [—], [User.id],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== FileAccessGrant (table: `file_access_grants`)
*Domain:* 14\_AUDIT\_FILES\_WORKFLOWS\_INFRA | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (file\_access\_grant\_tenant) | *Indexes:* 3, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [file\_id], [String], [NO], [*FK*], [—], [File.id],
    [user\_id], [String], [YES], [*FK*], [—], [User.id],
    [university\_membership\_id], [String], [YES], [*FK*], [—], [UniversityMembership.id],
    [permission], [FilePermission], [NO], [*—*], [READ], [—],
    [granted\_at], [DateTime], [NO], [*—*], [now()], [—],
    [expires\_at], [DateTime], [YES], [*—*], [—], [—],
  )
}

=== IdempotencyKey (table: `idempotency_keys`)
*Domain:* 14\_AUDIT\_FILES\_WORKFLOWS\_INFRA | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (idempotency\_key\_private, worker\_expired\_idempotency\_cleanup, worker\_expired\_idempotency\_visibility) | *Indexes:* 2, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [user\_id], [String], [YES], [*FK*], [—], [User.id],
    [idempotency\_key], [String], [NO], [*UQ*], [—], [—],
    [request\_path], [String], [NO], [*—*], [—], [—],
    [request\_params], [Json], [YES], [*—*], [—], [—],
    [response\_status], [Int], [YES], [*—*], [—], [—],
    [response\_body], [Json], [YES], [*—*], [—], [—],
    [expires\_at], [DateTime], [NO], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== OutboxEvent (table: `outbox_events`)
*Domain:* 14\_AUDIT\_FILES\_WORKFLOWS\_INFRA | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 3, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [YES], [*FK*], [—], [University.id],
    [aggregate\_type], [String], [NO], [*—*], [—], [—],
    [aggregate\_id], [String], [NO], [*—*], [—], [—],
    [event\_type], [String], [NO], [*—*], [—], [—],
    [payload], [Json], [NO], [*—*], [—], [—],
    [status], [OutboxStatus], [NO], [*—*], [PENDING], [—],
    [retry\_count], [Int], [NO], [*—*], [0], [—],
    [scheduled\_for], [DateTime], [NO], [*—*], [now()], [—],
    [processed\_at], [DateTime], [YES], [*—*], [—], [—],
    [error\_message], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== WorkflowDefinition (table: `workflow_definitions`)
*Domain:* 14\_AUDIT\_FILES\_WORKFLOWS\_INFRA | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 1, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [university\_id], [String], [NO], [*FK*], [—], [University.id],
    [name], [String], [NO], [*—*], [—], [—],
    [code], [String], [NO], [*—*], [—], [—],
    [description], [String], [YES], [*—*], [—], [—],
    [trigger\_type], [WorkflowTriggerType], [NO], [*—*], [MANUAL], [—],
    [is\_active], [Boolean], [NO], [*—*], [True], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== WorkflowEvent (table: `workflow_events`)
*Domain:* 14\_AUDIT\_FILES\_WORKFLOWS\_INFRA | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (deny\_unclassified\_tenant\_access) | *Indexes:* 1, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [workflow\_instance\_id], [String], [NO], [*FK*], [—], [WorkflowInstance.id],
    [event\_name], [String], [NO], [*—*], [—], [—],
    [payload], [Json], [YES], [*—*], [—], [—],
    [emitted\_at], [DateTime], [NO], [*—*], [now()], [—],
  )
}

=== WorkflowInstance (table: `workflow_instances`)
*Domain:* 14\_AUDIT\_FILES\_WORKFLOWS\_INFRA | *Tenant Scope:* `university_id` | *RLS:* FORCE RLS (tenant\_isolation) | *Indexes:* 4, *Uniques:* 0

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [workflow\_version\_id], [String], [NO], [*FK*], [—], [WorkflowVersion.id],
    [university\_id], [String], [NO], [*FK*], [—], [University.id],
    [trigger\_entity\_type], [String], [YES], [*—*], [—], [—],
    [trigger\_entity\_id], [String], [YES], [*—*], [—], [—],
    [status], [WorkflowInstanceStatus], [NO], [*—*], [PENDING], [—],
    [context\_data], [Json], [YES], [*—*], [—], [—],
    [started\_at], [DateTime], [YES], [*—*], [—], [—],
    [completed\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== WorkflowStep (table: `workflow_steps`)
*Domain:* 14\_AUDIT\_FILES\_WORKFLOWS\_INFRA | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (deny\_unclassified\_tenant\_access) | *Indexes:* 1, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [workflow\_instance\_id], [String], [NO], [*FK*], [—], [WorkflowInstance.id],
    [step\_key], [String], [NO], [*—*], [—], [—],
    [step\_name], [String], [NO], [*—*], [—], [—],
    [step\_type], [String], [NO], [*—*], [—], [—],
    [status], [StepStatus], [NO], [*—*], [PENDING], [—],
    [input\_payload], [Json], [YES], [*—*], [—], [—],
    [output\_payload], [Json], [YES], [*—*], [—], [—],
    [started\_at], [DateTime], [YES], [*—*], [—], [—],
    [completed\_at], [DateTime], [YES], [*—*], [—], [—],
    [error\_message], [String], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

=== WorkflowVersion (table: `workflow_versions`)
*Domain:* 14\_AUDIT\_FILES\_WORKFLOWS\_INFRA | *Tenant Scope:* `Derived / Global` | *RLS:* FORCE RLS (deny\_unclassified\_tenant\_access) | *Indexes:* 1, *Uniques:* 1

#{
  set text(size: 6.9pt)
  table(
    columns: (24%, 25%, 6%, 9%, 13%, 23%),
    table.header([*Column (`db`)*], [*Prisma Type*], [*Null*], [*Key*], [*Default*], [*FK Target / Notes*]),
    [id], [String], [NO], [*PK*], [uuid()], [—],
    [workflow\_definition\_id], [String], [NO], [*FK*], [—], [WorkflowDefinition.id],
    [version\_number], [Int], [NO], [*—*], [—], [—],
    [definition\_graph], [Json], [NO], [*—*], [—], [—],
    [is\_published], [Boolean], [NO], [*—*], [False], [—],
    [published\_at], [DateTime], [YES], [*—*], [—], [—],
    [created\_at], [DateTime], [NO], [*—*], [now()], [—],
    [updated\_at], [DateTime], [NO], [*—*], [—], [—],
  )
}

= 4. Complete Domain Enum Reference (72 Enums)

#{
  set text(size: 7.6pt)
  table(
    columns: (26%, 10%, 64%),
    table.header([*Enum Name*], [*Count*], [*Permitted Values*]),
    `AccountStatus`, [4], `PENDING_VERIFICATION, ACTIVE, SUSPENDED, DEACTIVATED`,
    `ActorType`, [5], `USER, AGENT, SYSTEM, WORKFLOW, SCHEDULER`,
    `AgentRunStatus`, [6], `PENDING, RUNNING, AWAITING_CONFIRMATION, COMPLETED, FAILED, CANCELLED`,
    `AgentRunTriggerType`, [5], `USER_MESSAGE, CONFIRMATION_CALLBACK, WORKFLOW, AUTOMATION, SCHEDULE`,
    `AnnouncementAudience`, [6], `ALL, STUDENTS, FACULTY, EVENT_REGISTRANTS, CLUB_MEMBERS, COMMITTEE_MEMBERS`,
    `AnnouncementPriority`, [4], `LOW, NORMAL, HIGH, CRITICAL`,
    `ApprovalDecisionType`, [4], `APPROVE, REJECT, REQUEST_REVISION, DELEGATE`,
    `ApprovalRequestStatus`, [7], `PENDING, IN_REVIEW, APPROVED, REJECTED, CHANGES_REQUESTED, CANCELLED, ESCALATED`,
    `ApprovalStepStatus`, [6], `PENDING, IN_REVIEW, APPROVED, REJECTED, CHANGES_REQUESTED, SKIPPED`,
    `ApprovalSubjectType`, [5], `EVENT_PROPOSAL, EXPENSE_REQUEST, VENUE_BOOKING, RESOURCE_BOOKING, BUDGET_REVISION`,
    `AttendanceStatus`, [2], `ACTIVE, VOIDED`,
    `AuthProvider`, [1], `GOOGLE`,
    `AutomationRunStatus`, [3], `SUCCESS, FAILED, SKIPPED`,
    `BookingStatus`, [4], `PENDING, CONFIRMED, REJECTED, CANCELLED`,
    `CalendarEventType`, [6], `HOLIDAY, EXAM, ACADEMIC_DEADLINE, REGISTRATION_PERIOD, SEMESTER_BREAK, OTHER`,
    `ChannelType`, [6], `WEB, API, WHATSAPP, SLACK, TELEGRAM, INTERNAL`,
    `CheckInMethod`, [5], `QR_SCAN, MANUAL_SEARCH, RFID_NFC, FACIAL_RECOGNITION, CODE_ENTRY`,
    `ClubRole`, [9], `PRESIDENT, VICE_PRESIDENT, SECRETARY, TREASURER, FACULTY_COORDINATOR, LEAD, CORE_MEMBER, MEMBER, ALUMNI_MENTOR`,
    `CommonStatus`, [3], `ACTIVE, INACTIVE, ARCHIVED`,
    `ConfirmationStatus`, [4], `PENDING, CONFIRMED, REJECTED, EXPIRED`,
    `DeliveryChannel`, [7], `IN_APP, EMAIL, WHATSAPP, SLACK, TELEGRAM, SMS, PUSH`,
    `DeliveryStatus`, [5], `PENDING, SENT, DELIVERED, FAILED, RETRYING`,
    `EventStaffPermission`, [6], `CHECK_IN_OPERATOR, SESSION_OPERATOR, REGISTRATION_DESK, LOGISTICS_SUPPORT, HOSPITALITY_LIAISON, TECHNICAL_SUPPORT`,
    `EventStaffStatus`, [3], `ACTIVE, REVOKED, EXPIRED`,
    `EventStatus`, [11], `DRAFT, PROPOSED, UNDER_REVIEW, APPROVED, PUBLISHED, REGISTRATION_OPEN, REGISTRATION_CLOSED, ONGOING, COMPLETED, CANCELLED, POSTPONED`,
    `EventType`, [3], `IN_PERSON, ONLINE, HYBRID`,
    `EventVisibility`, [3], `PUBLIC, INTERNAL, PRIVATE`,
    `ExpenseRequestStatus`, [5], `PENDING, APPROVED, REJECTED, DISBURSED, CANCELLED`,
    `ExpenseStatus`, [4], `RECORDED, SETTLED, DISPUTED, VOIDED`,
    `FeedbackQuestionType`, [4], `RATING, TEXT, MULTIPLE_CHOICE, NPS`,
    `FilePermission`, [3], `READ, WRITE, ADMIN`,
    `IncidentSeverity`, [4], `LOW, MEDIUM, HIGH, CRITICAL`,
    `IncidentStatus`, [5], `OPEN, INVESTIGATING, MITIGATED, RESOLVED, CLOSED`,
    `InstitutionApplicationStatus`, [5], `SUBMITTED, NEEDS_INFORMATION, VERIFIED, REJECTED, PROVISIONED`,
    `InventoryMovementType`, [5], `CHECKOUT, CHECKIN, MAINTENANCE, RELOCATION, AUDIT_ADJUSTMENT`,
    `InvitationStatus`, [4], `PENDING, ACCEPTED, EXPIRED, REVOKED`,
    `LiveUpdateType`, [6], `GENERAL, DELAY, VENUE_CHANGE, EMERGENCY, ANNOUNCEMENT, RESULTS`,
    `MembershipStatus`, [6], `INVITED, ACTIVE, ON_LEAVE, ALUMNI, SUSPENDED, TERMINATED`,
    `MemoryScope`, [3], `TENANT, EVENT, USER`,
    `MessageSenderType`, [4], `USER, AGENT, SYSTEM, TOOL`,
    `NotificationType`, [6], `GENERAL, EVENT_UPDATE, TASK_ASSIGNED, APPROVAL_REQUIRED, APPROVAL_RESULT, SYSTEM_ALERT`,
    `OAuthTransactionPurpose`, [3], `LOGIN, SIGNUP, LINK`,
    `OAuthTransactionStatus`, [4], `PENDING, CONSUMED, LINK_REQUIRED, EXPIRED`,
    `OutboxStatus`, [4], `PENDING, PUBLISHED, FAILED, RETRYING`,
    `PaymentMode`, [6], `BANK_TRANSFER, UPI, CASH, CARD, CHEQUE, REIMBURSEMENT`,
    `PlanStatus`, [5], `DRAFT, IN_PROGRESS, COMPLETED, FAILED, REVISED`,
    `ProposalStatus`, [6], `DRAFT, SUBMITTED, UNDER_REVIEW, CHANGES_REQUESTED, APPROVED, REJECTED`,
    `QuestionType`, [7], `TEXT, TEXTAREA, NUMBER, SINGLE_SELECT, MULTI_SELECT, FILE_UPLOAD, BOOLEAN`,
    `ReadinessStatus`, [5], `DRAFT, IN_PROGRESS, READY, BLOCKED, COMPLETED`,
    `RegistrationStatus`, [5], `PENDING_PAYMENT, CONFIRMED, WAITLISTED, CANCELLED, REJECTED`,
    `ReportStatus`, [4], `DRAFT, IN_REVIEW, PUBLISHED, ARCHIVED`,
    `ResourceStatus`, [4], `AVAILABLE, IN_USE, UNDER_MAINTENANCE, RETIRED`,
    `RiskTier`, [4], `T0, T1, T2, T3`,
    `RoleAccessStatus`, [4], `PENDING, APPROVED, REJECTED, WITHDRAWN`,
    `SettlementStatus`, [4], `DRAFT, IN_REVIEW, SETTLED, DISPUTED`,
    `SponsorshipStatus`, [5], `PLEDGED, CONTRACTED, INVOICED, PAID, CANCELLED`,
    `StepStatus`, [6], `PENDING, RUNNING, AWAITING_CONFIRMATION, COMPLETED, FAILED, SKIPPED`,
    `StorageProvider`, [4], `LOCAL, S3, GCS, AZURE`,
    `SubmissionStatus`, [5], `DRAFT, SUBMITTED, UNDER_REVIEW, SCORED, DISQUALIFIED`,
    `TaskDependencyType`, [3], `FINISH_TO_START, START_TO_START, FINISH_TO_FINISH`,
    `TaskPriority`, [4], `LOW, MEDIUM, HIGH, URGENT`,
    `TaskStatus`, [6], `TODO, IN_PROGRESS, IN_REVIEW, BLOCKED, COMPLETED, CANCELLED`,
    `TicketStatus`, [4], `ACTIVE, USED, CANCELLED, TRANSFERRED`,
    `TransactionSourceType`, [6], `SPONSORSHIP, TICKET_SALE, EXPENSE, REIMBURSEMENT, GRANT, REFUND`,
    `TransactionStatus`, [4], `PENDING, COMPLETED, FAILED, REVERSED`,
    `TransactionType`, [2], `CREDIT, DEBIT`,
    `UniversityStatus`, [4], `PENDING, ACTIVE, SUSPENDED, ARCHIVED`,
    `VenueType`, [8], `AUDITORIUM, CLASSROOM, LAB, SEMINAR_HALL, OPEN_GROUND, SPORTS_COMPLEX, MEETING_ROOM, OTHER`,
    `VerificationPurpose`, [4], `EMAIL_VERIFY, LOGIN_OTP, PASSWORD_RESET, CHANNEL_LINK`,
    `WaitlistStatus`, [5], `WAITING, OFFERED, ACCEPTED, EXPIRED, CANCELLED`,
    `WorkflowInstanceStatus`, [6], `PENDING, RUNNING, PAUSED, COMPLETED, FAILED, CANCELLED`,
    `WorkflowTriggerType`, [6], `EVENT_CREATED, PROPOSAL_SUBMITTED, REGISTRATION_RECEIVED, INCIDENT_REPORTED, SCHEDULE_CRON, MANUAL`,
  )
}

= 5. Migration History (43 SQL Migrations) & Net Active RLS Matrix

#{
  set text(size: 7.5pt)
  table(
    columns: (48%, 12%, 20%, 20%),
    table.header([*Migration Folder*], [*SQL Lines*], [*Extensions / Exclusions*], [*Roles Created*]),
    `0001_init`, [4186], [DDL / RLS], `—`,
    `0002_tenant_rls`, [233], [DDL / RLS], `eventflow_app`,
    `0003_memory_scope_rls`, [72], [DDL / RLS], `—`,
    `0004_signed_file_capability_rls`, [33], [DDL / RLS], `—`,
    `0005_active_membership_memory_rls`, [69], [DDL / RLS], `—`,
    `0006_restricted_auth_bootstrap`, [31], [DDL / RLS], `eventflow_auth`,
    `0007_worker_discovery_role`, [39], [DDL / RLS], `eventflow_worker`,
    `0008_worker_idempotency_cleanup`, [12], [DDL / RLS], `—`,
    `0009_worker_idempotency_cleanup_visibility`, [10], [DDL / RLS], `—`,
    `0010_minimize_auth_bootstrap_privileges`, [5], [DDL / RLS], `—`,
    `0011_pending_invitation_uniqueness`, [7], [DDL / RLS], `—`,
    `0012_organization_role_security`, [55], [DDL / RLS], `—`,
    `0013_event_tag_assignment_rls`, [26], [DDL / RLS], `—`,
    `0014_proposal_child_tables_rls`, [65], [DDL / RLS], `—`,
    `0015_public_discovery_rls`, [72], [DDL / RLS], `—`,
    `0016_governance_child_tables_rls`, [77], [DDL / RLS], `—`,
    `0017_venue_booking_concurrency_exclusion`, [19], [btree\_gist, EXCLUDE USING gist], `—`,
    `0018_resource_inventory_tracking`, [51], [DDL / RLS], `—`,
    `0019_registration_child_rls`, [98], [DDL / RLS], `—`,
    `0020_ticket_and_waitlist_enhancements`, [42], [DDL / RLS], `—`,
    `0021_attendance_session_and_correction`, [64], [DDL / RLS], `—`,
    `0022_event_teams_and_staff_rls`, [143], [DDL / RLS], `—`,
    `0023_task_child_rls`, [76], [DDL / RLS], `—`,
    `0024_budget_child_rls`, [44], [DDL / RLS], `—`,
    `0025_expense_and_receipt_rls`, [45], [DDL / RLS], `—`,
    `0026_announcement_delivery_rls`, [104], [DDL / RLS], `—`,
    `0027_live_ops_child_rls`, [67], [DDL / RLS], `—`,
    `0028_judging_child_rls`, [130], [DDL / RLS], `—`,
    `0029_post_event_certificates_and_feedback`, [118], [DDL / RLS], `—`,
    `0030_post_event_reports_settlement_and_security_hardening`, [78], [DDL / RLS], `—`,
    `0031_google_oauth_external_auth_identities`, [181], [DDL / RLS], `—`,
    `0032_role_access_requests`, [70], [DDL / RLS], `—`,
    `0033_external_event_participants`, [4], [DDL / RLS], `—`,
    `0034_institution_applications`, [97], [DDL / RLS], `—`,
    `0035_institution_review_history`, [38], [DDL / RLS], `—`,
    `0036_institution_public_profiles`, [73], [DDL / RLS], `—`,
    `0037_institution_application_drafts`, [14], [DDL / RLS], `—`,
    `0038_public_event_institution_status`, [13], [DDL / RLS], `—`,
    `0039_platform_institution_status`, [21], [DDL / RLS], `—`,
    `0040_platform_institution_audit_read`, [11], [DDL / RLS], `—`,
    `0041_public_certificate_display_names`, [26], [DDL / RLS], `—`,
    `0042_role_access_withdrawn`, [3], [DDL / RLS], `—`,
    `0043_role_access_withdraw_rls`, [7], [DDL / RLS], `—`,
  )
}

== 5.1 Complete Net Active PostgreSQL RLS Policy Inventory

#{
  set text(size: 7.0pt)
  table(
    columns: (24%, 30%, 25%, 21%),
    table.header([*Physical Table*], [*Policy Name*], [*Origin Migration*], [*Mechanism*]),
    `academic_​calendar_​events`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `academic_​calendars`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `academic_​terms`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `agent_​confirmations`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `agent_​confirmations`, `worker_​job_​discovery`, `0007_​worker_​discovery_​role`, [explicit],
    `agent_​memories`, `agent_​memory_​scope`, `0005_​active_​membership_​memory_​rls`, [explicit],
    `agent_​plan_​steps`, `agent_​plan_​step_​tenant`, `0002_​tenant_​rls`, [explicit],
    `agent_​plans`, `agent_​plan_​tenant`, `0002_​tenant_​rls`, [explicit],
    `agent_​runs`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `agent_​runs`, `worker_​job_​discovery`, `0007_​worker_​discovery_​role`, [explicit],
    `announcement_​deliveries`, `announcement_​delivery_​tenant`, `0026_​announcement_​delivery_​rls`, [explicit],
    `announcements`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `approval_​decisions`, `approval_​decision_​tenant`, `0016_​governance_​child_​tables_​rls`, [explicit],
    `approval_​delegations`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `approval_​policies`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `approval_​policy_​steps`, `approval_​policy_​step_​tenant`, `0016_​governance_​child_​tables_​rls`, [explicit],
    `approval_​request_​steps`, `approval_​request_​step_​tenant`, `0016_​governance_​child_​tables_​rls`, [explicit],
    `approval_​requests`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `approval_​subjects`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `attendance_​records`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `audit_​logs`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `audit_​logs`, `audit_​log_​user_​self_​insert`, `0031_​google_​oauth_​external_​auth_​identities`, [explicit],
    `audit_​logs`, `audit_​log_​auth_​bootstrap_​insert`, `0031_​google_​oauth_​external_​auth_​identities`, [explicit],
    `audit_​logs`, `audit_​log_​auth_​bootstrap_​select`, `0031_​google_​oauth_​external_​auth_​identities`, [explicit],
    `audit_​logs`, `platform_​institution_​audit_​read`, `0040_​platform_​institution_​audit_​read`, [explicit],
    `automation_​runs`, `deny_​unclassified_​tenant_​access`, `0002_​tenant_​rls`, [0002\_loop\_fail\_closed],
    `automations`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `budget_​items`, `budget_​item_​tenant`, `0024_​budget_​child_​rls`, [explicit],
    `budget_​revisions`, `budget_​revision_​tenant`, `0024_​budget_​child_​rls`, [explicit],
    `budgets`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `campuses`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `campuses`, `public_​campus_​read`, `0015_​public_​discovery_​rls`, [explicit],
    `certificate_​templates`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `certificates`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `certificates`, `certificate_​verify_​capability_​read`, `0030_​post_​event_​reports_​settlement_​and_​security_​hardening`, [explicit],
    `channel_​identities`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `club_​memberships`, `deny_​unclassified_​tenant_​access`, `0002_​tenant_​rls`, [0002\_loop\_fail\_closed],
    `club_​memberships`, `club_​membership_​tenant`, `0012_​organization_​role_​security`, [explicit],
    `clubs`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `clubs`, `public_​club_​read`, `0015_​public_​discovery_​rls`, [explicit],
    `committee_​memberships`, `deny_​unclassified_​tenant_​access`, `0002_​tenant_​rls`, [0002\_loop\_fail\_closed],
    `committee_​memberships`, `committee_​membership_​tenant`, `0012_​organization_​role_​security`, [explicit],
    `committees`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `conversation_​participants`, `conversation_​participant_​tenant`, `0002_​tenant_​rls`, [explicit],
    `conversations`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `departments`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `entity_​status_​histories`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `event_​categories`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `event_​categories`, `public_​category_​read`, `0015_​public_​discovery_​rls`, [explicit],
    `event_​dependencies`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `event_​documents`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `event_​metrics`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `event_​proposals`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `event_​readiness_​checklists`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `event_​readiness_​items`, `event_​readiness_​items_​tenant`, `0027_​live_​ops_​child_​rls`, [explicit],
    `event_​reports`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `event_​schedule_​items`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `event_​schedule_​items`, `public_​schedule_​item_​read`, `0015_​public_​discovery_​rls`, [explicit],
    `event_​sessions`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `event_​sessions`, `public_​session_​read`, `0015_​public_​discovery_​rls`, [explicit],
    `event_​settlements`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `event_​staff_​assignments`, `event_​staff_​tenant`, `0022_​event_​teams_​and_​staff_​rls`, [explicit],
    `event_​status_​updates`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `event_​tag_​assignments`, `event_​tag_​assignment_​tenant`, `0013_​event_​tag_​assignment_​rls`, [explicit],
    `event_​tags`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `events`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `events`, `public_​event_​read`, `0038_​public_​event_​institution_​status`, [explicit],
    `expense_​receipts`, `expense_​receipt_​tenant`, `0025_​expense_​and_​receipt_​rls`, [explicit],
    `expense_​requests`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `expenses`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `external_​auth_​identities`, `external_​auth_​identity_​user_​private`, `0031_​google_​oauth_​external_​auth_​identities`, [explicit],
    `external_​auth_​identities`, `external_​auth_​identity_​auth_​bootstrap`, `0031_​google_​oauth_​external_​auth_​identities`, [explicit],
    `feedback_​answers`, `feedback_​answers_​tenant`, `0029_​post_​event_​certificates_​and_​feedback`, [explicit],
    `feedback_​forms`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `feedback_​questions`, `feedback_​questions_​tenant`, `0029_​post_​event_​certificates_​and_​feedback`, [explicit],
    `feedback_​responses`, `feedback_​responses_​tenant`, `0029_​post_​event_​certificates_​and_​feedback`, [explicit],
    `file_​access_​grants`, `file_​access_​grant_​tenant`, `0002_​tenant_​rls`, [explicit],
    `files`, `file_​tenant_​write`, `0004_​signed_​file_​capability_​rls`, [explicit],
    `files`, `file_​signed_​capability_​read`, `0004_​signed_​file_​capability_​rls`, [explicit],
    `financial_​transactions`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `idempotency_​keys`, `idempotency_​key_​private`, `0002_​tenant_​rls`, [explicit],
    `idempotency_​keys`, `worker_​expired_​idempotency_​cleanup`, `0008_​worker_​idempotency_​cleanup`, [explicit],
    `idempotency_​keys`, `worker_​expired_​idempotency_​visibility`, `0009_​worker_​idempotency_​cleanup_​visibility`, [explicit],
    `incident_​updates`, `incident_​updates_​tenant`, `0027_​live_​ops_​child_​rls`, [explicit],
    `incidents`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `institution_​application_​drafts`, `institution_​application_​draft_​self`, `0037_​institution_​application_​drafts`, [explicit],
    `institution_​application_​reviews`, `institution_​review_​applicant_​read`, `0035_​institution_​review_​history`, [explicit],
    `institution_​application_​reviews`, `institution_​review_​platform_​read`, `0035_​institution_​review_​history`, [explicit],
    `institution_​application_​reviews`, `institution_​review_​platform_​insert`, `0035_​institution_​review_​history`, [explicit],
    `institution_​applications`, `institution_​application_​applicant_​read`, `0034_​institution_​applications`, [explicit],
    `institution_​applications`, `institution_​application_​platform_​read`, `0034_​institution_​applications`, [explicit],
    `institution_​applications`, `institution_​application_​applicant_​insert`, `0034_​institution_​applications`, [explicit],
    `institution_​applications`, `institution_​application_​platform_​update`, `0034_​institution_​applications`, [explicit],
    `institution_​applications`, `institution_​application_​applicant_​provision`, `0034_​institution_​applications`, [explicit],
    `institution_​applications`, `institution_​application_​applicant_​resubmit`, `0035_​institution_​review_​history`, [explicit],
    `institution_​public_​profiles`, `institution_​profile_​tenant_​read`, `0036_​institution_​public_​profiles`, [explicit],
    `institution_​public_​profiles`, `institution_​profile_​public_​read`, `0036_​institution_​public_​profiles`, [explicit],
    `institution_​public_​profiles`, `institution_​profile_​admin_​insert`, `0036_​institution_​public_​profiles`, [explicit],
    `institution_​public_​profiles`, `institution_​profile_​admin_​update`, `0036_​institution_​public_​profiles`, [explicit],
    `judge_​assignments`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `judging_​rubrics`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `membership_​roles`, `membership_​role_​tenant`, `0002_​tenant_​rls`, [explicit],
    `memory_​sources`, `memory_​source_​tenant`, `0002_​tenant_​rls`, [explicit],
    `message_​attachments`, `message_​attachment_​tenant`, `0002_​tenant_​rls`, [explicit],
    `message_​templates`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `messages`, `message_​tenant`, `0002_​tenant_​rls`, [explicit],
    `notification_​preferences`, `notification_​preference_​select`, `0026_​announcement_​delivery_​rls`, [explicit],
    `notification_​preferences`, `notification_​preference_​write`, `0026_​announcement_​delivery_​rls`, [explicit],
    `notifications`, `notification_​recipient_​select`, `0026_​announcement_​delivery_​rls`, [explicit],
    `notifications`, `notification_​recipient_​update`, `0026_​announcement_​delivery_​rls`, [explicit],
    `notifications`, `notification_​recipient_​delete`, `0026_​announcement_​delivery_​rls`, [explicit],
    `notifications`, `notification_​tenant_​insert`, `0026_​announcement_​delivery_​rls`, [explicit],
    `oauth_​transactions`, `oauth_​transaction_​user_​private`, `0031_​google_​oauth_​external_​auth_​identities`, [explicit],
    `oauth_​transactions`, `oauth_​transaction_​auth_​bootstrap`, `0031_​google_​oauth_​external_​auth_​identities`, [explicit],
    `outbox_​events`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `proposal_​comments`, `proposal_​comment_​tenant`, `0014_​proposal_​child_​tables_​rls`, [explicit],
    `proposal_​versions`, `proposal_​version_​tenant`, `0014_​proposal_​child_​tables_​rls`, [explicit],
    `registration_​answers`, `registration_​answer_​owner_​read`, `0019_​registration_​child_​rls`, [explicit],
    `registration_​answers`, `registration_​answer_​owner_​insert`, `0019_​registration_​child_​rls`, [explicit],
    `registration_​forms`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `registration_​group_​members`, `registration_​group_​member_​owner`, `0019_​registration_​child_​rls`, [explicit],
    `registration_​groups`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `registration_​options`, `registration_​option_​tenant`, `0019_​registration_​child_​rls`, [explicit],
    `registration_​questions`, `registration_​question_​tenant`, `0019_​registration_​child_​rls`, [explicit],
    `registrations`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `resource_​bookings`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `resource_​categories`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `resource_​inventory_​movements`, `resource_​inventory_​movement_​tenant`, `0018_​resource_​inventory_​tracking`, [explicit],
    `resources`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `results`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `role_​access_​requests`, `role_​access_​request_​self_​read`, `0032_​role_​access_​requests`, [explicit],
    `role_​access_​requests`, `role_​access_​request_​self_​create`, `0032_​role_​access_​requests`, [explicit],
    `role_​access_​requests`, `role_​access_​request_​admin_​read`, `0032_​role_​access_​requests`, [explicit],
    `role_​access_​requests`, `role_​access_​request_​admin_​update`, `0032_​role_​access_​requests`, [explicit],
    `role_​access_​requests`, `role_​access_​request_​self_​withdraw`, `0043_​role_​access_​withdraw_​rls`, [explicit],
    `role_​permissions`, `role_​permission_​tenant`, `0002_​tenant_​rls`, [explicit],
    `roles`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `rubric_​criteria`, `rubric_​criteria_​tenant`, `0028_​judging_​child_​rls`, [explicit],
    `score_​items`, `score_​items_​tenant`, `0028_​judging_​child_​rls`, [explicit],
    `scores`, `scores_​tenant`, `0028_​judging_​child_​rls`, [explicit],
    `sponsors`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `sponsorship_​packages`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `sponsorships`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `submission_​files`, `submission_​files_​tenant`, `0028_​judging_​child_​rls`, [explicit],
    `submissions`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `task_​assignments`, `task_​assignment_​tenant`, `0023_​task_​child_​rls`, [explicit],
    `task_​checklists`, `task_​checklist_​tenant`, `0023_​task_​child_​rls`, [explicit],
    `task_​comments`, `task_​comment_​tenant`, `0023_​task_​child_​rls`, [explicit],
    `task_​dependencies`, `task_​dependency_​tenant`, `0023_​task_​child_​rls`, [explicit],
    `tasks`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `team_​members`, `deny_​unclassified_​tenant_​access`, `0002_​tenant_​rls`, [0002\_loop\_fail\_closed],
    `team_​members`, `team_​member_​tenant`, `0022_​event_​teams_​and_​staff_​rls`, [explicit],
    `teams`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `tenant_​ai_​quotas`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `tickets`, `ticket_​tenant`, `0020_​ticket_​and_​waitlist_​enhancements`, [explicit],
    `tool_​executions`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `universities`, `university_​tenant_​read`, `0002_​tenant_​rls`, [explicit],
    `universities`, `reviewed_​institution_​insert`, `0034_​institution_​applications`, [explicit],
    `universities`, `public_​university_​read`, `0036_​institution_​public_​profiles`, [explicit],
    `universities`, `platform_​university_​read`, `0039_​platform_​institution_​status`, [explicit],
    `universities`, `platform_​university_​status_​update`, `0039_​platform_​institution_​status`, [explicit],
    `university_​memberships`, `membership_​tenant_​or_​self_​read`, `0002_​tenant_​rls`, [explicit],
    `university_​memberships`, `membership_​tenant_​insert`, `0002_​tenant_​rls`, [explicit],
    `university_​memberships`, `membership_​tenant_​update`, `0002_​tenant_​rls`, [explicit],
    `university_​memberships`, `membership_​tenant_​delete`, `0002_​tenant_​rls`, [explicit],
    `user_​invitations`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `user_​invitations`, `user_​invitation_​recipient_​read`, `0031_​google_​oauth_​external_​auth_​identities`, [explicit],
    `user_​invitations`, `user_​invitation_​auth_​bootstrap_​read`, `0031_​google_​oauth_​external_​auth_​identities`, [explicit],
    `user_​profiles`, `user_​profile_​private`, `0002_​tenant_​rls`, [explicit],
    `venue_​bookings`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `venues`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `venues`, `public_​venue_​read`, `0015_​public_​discovery_​rls`, [explicit],
    `waitlist_​entries`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `workflow_​definitions`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `workflow_​events`, `deny_​unclassified_​tenant_​access`, `0002_​tenant_​rls`, [0002\_loop\_fail\_closed],
    `workflow_​instances`, `tenant_​isolation`, `0002_​tenant_​rls`, [0002\_loop\_university\_id],
    `workflow_​steps`, `deny_​unclassified_​tenant_​access`, `0002_​tenant_​rls`, [0002\_loop\_fail\_closed],
    `workflow_​versions`, `deny_​unclassified_​tenant_​access`, `0002_​tenant_​rls`, [0002\_loop\_fail\_closed],
  )
}
