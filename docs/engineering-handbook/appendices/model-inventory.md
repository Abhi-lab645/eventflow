# Appendix A. Complete model and field dictionary

All 125 Prisma models are documented below. This is a schema reference, not proof that every modeled capability has a completed user workflow. DMMF metadata was cross-checked by name, type, field count, list and required flags against the schema index. PostgreSQL catalog observations refer exclusively to the disposable migration rehearsal (PostgreSQL 18.6 (Homebrew)), not a production database.

Relation fields are virtual Prisma navigation properties, not physical columns. Every scalar mapping, default and native type is shown. Referential actions not written in DMMF must be checked in the physical constraint inventory. Related implementation files are lexical delegate matches, useful navigation rather than proof of runtime use.

## DATA-001: University

Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT. Physical table: `universities`. Schema evidence: `packages/db/prisma/schema.prisma:66-181`.

Ownership: University tenant root. Rehearsal RLS enabled/forced: True/True. Policies: `public_university_read`, `university_tenant_read`.

Primary key: ['id']. Unique constraints: slug; code. Indexes: none declared.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 67 |
| name | String | name | @db.VarChar(255) | 68 |
| slug | String | slug | @unique @db.VarChar(100) | 69 |
| code | String | code | @unique @db.VarChar(50) | 70 |
| logoUrl | String? | logo_url | @map("logo_url") @db.Text | 71 |
| website | String? | website | @db.VarChar(255) | 72 |
| address | String? | address | @db.Text | 73 |
| timezone | String | timezone | @default("Asia/Kolkata") @db.VarChar(50) | 74 |
| currency | String | currency | @default("INR") @db.VarChar(10) | 75 |
| status | UniversityStatus | status | @default(ACTIVE) | 76 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 77 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 78 |
| deletedAt | DateTime? | deleted_at | @map("deleted_at") | 79 |
| campuses | Campus[] | virtual | - | 82 |
| departments | Department[] | virtual | - | 83 |
| academicTerms | AcademicTerm[] | virtual | - | 84 |
| academicCalendars | AcademicCalendar[] | virtual | - | 85 |
| calendarEvents | AcademicCalendarEvent[] | virtual | - | 86 |
| memberships | UniversityMembership[] | virtual | - | 87 |
| invitations | UserInvitation[] | virtual | - | 88 |
| roles | Role[] | virtual | - | 91 |
| clubs | Club[] | virtual | - | 92 |
| committees | Committee[] | virtual | - | 93 |
| eventCategories | EventCategory[] | virtual | - | 96 |
| events | Event[] | virtual | - | 97 |
| eventProposals | EventProposal[] | virtual | - | 98 |
| eventScheduleItems | EventScheduleItem[] | virtual | - | 99 |
| eventSessions | EventSession[] | virtual | - | 100 |
| eventDependencies | EventDependency[] | virtual | - | 101 |
| eventDocuments | EventDocument[] | virtual | - | 102 |
| eventTags | EventTag[] | virtual | - | 103 |
| approvalPolicies | ApprovalPolicy[] | virtual | - | 106 |
| approvalSubjects | ApprovalSubject[] | virtual | - | 107 |
| approvalRequests | ApprovalRequest[] | virtual | - | 108 |
| approvalDelegations | ApprovalDelegation[] | virtual | - | 109 |
| teams | Team[] | virtual | - | 112 |
| tasks | Task[] | virtual | - | 113 |
| staffAssignments | EventStaffAssignment[] | virtual | - | 114 |
| budgets | Budget[] | virtual | - | 117 |
| expenseRequests | ExpenseRequest[] | virtual | - | 118 |
| expenses | Expense[] | virtual | - | 119 |
| sponsors | Sponsor[] | virtual | - | 120 |
| sponsorshipPackages | SponsorshipPackage[] | virtual | - | 121 |
| sponsorships | Sponsorship[] | virtual | - | 122 |
| financialTransactions | FinancialTransaction[] | virtual | - | 123 |
| venues | Venue[] | virtual | - | 126 |
| venueBookings | VenueBooking[] | virtual | - | 127 |
| resourceCategories | ResourceCategory[] | virtual | - | 128 |
| resources | Resource[] | virtual | - | 129 |
| resourceBookings | ResourceBooking[] | virtual | - | 130 |
| registrationForms | RegistrationForm[] | virtual | - | 133 |
| registrations | Registration[] | virtual | - | 134 |
| waitlistEntries | WaitlistEntry[] | virtual | - | 135 |
| attendanceRecords | AttendanceRecord[] | virtual | - | 136 |
| registrationGroups | RegistrationGroup[] | virtual | - | 137 |
| announcements | Announcement[] | virtual | - | 140 |
| messageTemplates | MessageTemplate[] | virtual | - | 141 |
| readinessChecklists | EventReadinessChecklist[] | virtual | - | 144 |
| incidents | Incident[] | virtual | - | 145 |
| eventStatusUpdates | EventStatusUpdate[] | virtual | - | 146 |
| judgingRubrics | JudgingRubric[] | virtual | - | 149 |
| judgeAssignments | JudgeAssignment[] | virtual | - | 150 |
| submissions | Submission[] | virtual | - | 151 |
| results | Result[] | virtual | - | 152 |
| certificateTemplates | CertificateTemplate[] | virtual | - | 155 |
| certificates | Certificate[] | virtual | - | 156 |
| feedbackForms | FeedbackForm[] | virtual | - | 157 |
| eventReports | EventReport[] | virtual | - | 158 |
| eventMetrics | EventMetric[] | virtual | - | 159 |
| eventSettlements | EventSettlement[] | virtual | - | 160 |
| conversations | Conversation[] | virtual | - | 163 |
| agentRuns | AgentRun[] | virtual | - | 164 |
| toolExecutions | ToolExecution[] | virtual | - | 165 |
| agentConfirmations | AgentConfirmation[] | virtual | - | 166 |
| agentMemories | AgentMemory[] | virtual | - | 167 |
| workflowDefinitions | WorkflowDefinition[] | virtual | - | 168 |
| workflowInstances | WorkflowInstance[] | virtual | - | 169 |
| automations | Automation[] | virtual | - | 170 |
| aiQuota | TenantAiQuota? | virtual | - | 171 |
| files | File[] | virtual | - | 174 |
| auditLogs | AuditLog[] | virtual | - | 175 |
| statusHistories | EntityStatusHistory[] | virtual | - | 176 |
| outboxEvents | OutboxEvent[] | virtual | - | 177 |
| channelIdentities | ChannelIdentity[] | virtual | - | 178 |

Owning foreign keys: none; see inverse relation fields above.

Enum dependencies: UniversityStatus.

Implementation navigation: `apps/api/src/core/context-builder.ts`; `apps/api/src/core/entity-resolver.ts`; `apps/api/src/core/identity.resolver.ts`; `apps/api/src/modules/00-public/public.routes.ts`; `apps/api/src/modules/00-public/public.service.ts`; `apps/api/src/modules/01-identity/university.service.ts`; `apps/api/src/modules/03-events/calendar.service.ts`; `apps/api/src/modules/03-events/feasibility.service.ts`; `apps/api/src/modules/04-dashboard/dashboard.service.ts`; `apps/api/src/modules/06-finance/budget.service.ts`; `apps/api/src/modules/12-post-event/certificate.service.ts`; `apps/api/src/modules/12-post-event/event-report.service.ts`; `apps/api/src/specialists/tools/mod01-02.tools.ts`.

Integrity review: Soft-deletion marker exists; query filtering must be checked per service. Global identity/root rows require explicit service authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-002: Campus

Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT. Physical table: `campuses`. Schema evidence: `packages/db/prisma/schema.prisma:183-210`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `public_campus_read`, `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, code; universityId, id. Indexes: universityId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 184 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 185 |
| name | String | name | @db.VarChar(255) | 186 |
| code | String | code | @db.VarChar(50) | 187 |
| address | String? | address | @db.Text | 188 |
| city | String? | city | @db.VarChar(100) | 189 |
| state | String? | state | @db.VarChar(100) | 190 |
| country | String? | country | @default("India") @db.VarChar(100) | 191 |
| timezone | String | timezone | @default("Asia/Kolkata") @db.VarChar(50) | 192 |
| status | CommonStatus | status | @default(ACTIVE) | 193 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 194 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 195 |
| deletedAt | DateTime? | deleted_at | @map("deleted_at") | 196 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 198 |
| departments | Department[] | virtual | - | 199 |
| memberships | UniversityMembership[] | virtual | - | 200 |
| clubs | Club[] | virtual | - | 201 |
| events | Event[] | virtual | - | 202 |
| venues | Venue[] | virtual | - | 203 |
| resources | Resource[] | virtual | - | 204 |

Owning foreign keys: universityId -> University(id); delete=Cascade.

Enum dependencies: CommonStatus.

Implementation navigation: `apps/api/src/core/entity-resolver.ts`; `apps/api/src/modules/00-public/public.service.ts`; `apps/api/src/modules/01-identity/university.service.ts`; `apps/api/src/modules/02-organization/organization.service.ts`; `apps/api/src/modules/03-events/calendar.service.ts`; `apps/api/src/modules/03-events/event.routes.ts`; `apps/api/src/modules/03-events/event.service.ts`; `apps/api/src/modules/03-events/feasibility.service.ts`; `apps/api/src/modules/04-dashboard/dashboard.service.ts`; `apps/api/src/modules/07-logistics/resource.service.ts`; `apps/api/src/modules/07-logistics/venue.service.ts`; `apps/api/src/specialists/tools/mod01-02.tools.ts`; `apps/api/src/specialists/tools/reasoning-benchmarks.tool.ts`; `apps/api/src/specialists/tools/reasoning-feasibility.tool.ts`.

Integrity review: Soft-deletion marker exists; query filtering must be checked per service. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-003: Department

Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT. Physical table: `departments`. Schema evidence: `packages/db/prisma/schema.prisma:212-235`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, code; universityId, id. Indexes: universityId; campusId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 213 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 214 |
| campusId | String? | campus_id | @map("campus_id") @db.Uuid | 215 |
| name | String | name | @db.VarChar(255) | 216 |
| code | String | code | @db.VarChar(50) | 217 |
| description | String? | description | @db.Text | 218 |
| status | CommonStatus | status | @default(ACTIVE) | 219 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 220 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 221 |
| deletedAt | DateTime? | deleted_at | @map("deleted_at") | 222 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 224 |
| campus | Campus? | virtual | @relation(fields: [universityId, campusId], references: [universityId, id], onDelete: SetNull) | 225 |
| memberships | UniversityMembership[] | virtual | - | 226 |
| clubs | Club[] | virtual | - | 227 |
| events | Event[] | virtual | - | 228 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,campusId -> Campus(universityId,id); delete=SetNull.

Enum dependencies: CommonStatus.

Implementation navigation: `apps/api/src/core/entity-resolver.ts`; `apps/api/src/modules/01-identity/university.service.ts`; `apps/api/src/modules/02-organization/organization.service.ts`; `apps/api/src/modules/03-events/benchmarks.service.ts`; `apps/api/src/modules/03-events/event.routes.ts`; `apps/api/src/modules/03-events/event.service.ts`; `apps/api/src/modules/03-events/proposal.service.ts`; `apps/api/src/modules/04-dashboard/dashboard.service.ts`; `apps/api/src/modules/04-governance/governance.service.ts`; `apps/api/src/modules/05-teams/team.service.ts`; `apps/api/src/modules/07-logistics/venue.service.ts`; `apps/api/src/specialists/tools/mod01-02.tools.ts`; `apps/api/src/specialists/tools/reasoning-benchmarks.tool.ts`; `apps/api/src/specialists/tools/reasoning-feasibility.tool.ts`.

Integrity review: Soft-deletion marker exists; query filtering must be checked per service. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-004: AcademicTerm

Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT. Physical table: `academic_terms`. Schema evidence: `packages/db/prisma/schema.prisma:237-256`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, code; universityId, id. Indexes: universityId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 238 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 239 |
| name | String | name | @db.VarChar(100) | 240 |
| code | String | code | @db.VarChar(50) | 241 |
| startDate | DateTime | start_date | @map("start_date") @db.Date | 242 |
| endDate | DateTime | end_date | @map("end_date") @db.Date | 243 |
| isCurrent | Boolean | is_current | @default(false) @map("is_current") | 244 |
| status | CommonStatus | status | @default(ACTIVE) | 245 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 246 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 247 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 249 |
| academicCalendars | AcademicCalendar[] | virtual | - | 250 |

Owning foreign keys: universityId -> University(id); delete=Cascade.

Enum dependencies: CommonStatus.

Implementation navigation: `apps/api/src/modules/01-identity/university.service.ts`; `apps/api/src/modules/03-events/calendar.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-005: AcademicCalendar

Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT. Physical table: `academic_calendars`. Schema evidence: `packages/db/prisma/schema.prisma:258-276`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, id. Indexes: universityId; academicTermId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 259 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 260 |
| academicTermId | String | academic_term_id | @map("academic_term_id") @db.Uuid | 261 |
| name | String | name | @db.VarChar(255) | 262 |
| version | Int | version | @default(1) | 263 |
| status | CommonStatus | status | @default(ACTIVE) | 264 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 265 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 266 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 268 |
| academicTerm | AcademicTerm | virtual | @relation(fields: [universityId, academicTermId], references: [universityId, id], onDelete: Cascade) | 269 |
| events | AcademicCalendarEvent[] | virtual | - | 270 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,academicTermId -> AcademicTerm(universityId,id); delete=Cascade.

Enum dependencies: CommonStatus.

Implementation navigation: `apps/api/src/modules/01-identity/university.service.ts`; `apps/api/src/modules/03-events/calendar.service.ts`; `apps/api/src/modules/03-events/feasibility.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-006: AcademicCalendarEvent

Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT. Physical table: `academic_calendar_events`. Schema evidence: `packages/db/prisma/schema.prisma:278-297`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; academicCalendarId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 279 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 280 |
| academicCalendarId | String | academic_calendar_id | @map("academic_calendar_id") @db.Uuid | 281 |
| title | String | title | @db.VarChar(255) | 282 |
| description | String? | description | @db.Text | 283 |
| eventType | CalendarEventType | event_type | @default(HOLIDAY) @map("event_type") | 284 |
| startDate | DateTime | start_date | @map("start_date") | 285 |
| endDate | DateTime | end_date | @map("end_date") | 286 |
| affectsClasses | Boolean | affects_classes | @default(false) @map("affects_classes") | 287 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 288 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 289 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 291 |
| academicCalendar | AcademicCalendar | virtual | @relation(fields: [universityId, academicCalendarId], references: [universityId, id], onDelete: Cascade) | 292 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,academicCalendarId -> AcademicCalendar(universityId,id); delete=Cascade.

Enum dependencies: CalendarEventType.

Implementation navigation: `apps/api/src/modules/01-identity/university.service.ts`; `apps/api/src/modules/03-events/calendar.service.ts`; `apps/api/src/modules/03-events/feasibility.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-007: User

Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT. Physical table: `users`. Schema evidence: `packages/db/prisma/schema.prisma:299-345`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: False/False. Policies: none.

Primary key: ['id']. Unique constraints: email; phone. Indexes: none declared.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 300 |
| email | String | email | @unique @db.VarChar(255) | 301 |
| phone | String? | phone | @unique @db.VarChar(20) | 302 |
| passwordHash | String? | password_hash | @map("password_hash") @db.Text | 303 |
| fullName | String | full_name | @map("full_name") @db.VarChar(255) | 304 |
| avatarUrl | String? | avatar_url | @map("avatar_url") @db.Text | 305 |
| accountStatus | AccountStatus | account_status | @default(ACTIVE) @map("account_status") | 306 |
| isSuperadmin | Boolean | is_superadmin | @default(false) @map("is_superadmin") | 307 |
| lastLoginAt | DateTime? | last_login_at | @map("last_login_at") | 308 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 309 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 310 |
| deletedAt | DateTime? | deleted_at | @map("deleted_at") | 311 |
| profile | UserProfile? | virtual | - | 313 |
| sessions | UserSession[] | virtual | - | 314 |
| verificationTokens | VerificationToken[] | virtual | - | 315 |
| channelIdentities | ChannelIdentity[] | virtual | - | 316 |
| memberships | UniversityMembership[] | virtual | - | 317 |
| registrations | Registration[] | virtual | - | 320 |
| waitlistEntries | WaitlistEntry[] | virtual | - | 321 |
| attendances | AttendanceRecord[] | virtual | - | 322 |
| deliveries | AnnouncementDelivery[] | virtual | - | 325 |
| notifications | Notification[] | virtual | - | 326 |
| notificationPreferences | NotificationPreference[] | virtual | - | 327 |
| certificates | Certificate[] | virtual | - | 330 |
| feedbackResponses | FeedbackResponse[] | virtual | - | 331 |
| conversationParticipants | ConversationParticipant[] | virtual | - | 334 |
| messagesSent | Message[] | virtual | - | 335 |
| agentRunsTriggered | AgentRun[] | virtual | @relation("AgentRunActorUser") | 336 |
| auditLogs | AuditLog[] | virtual | - | 339 |
| idempotencyKeys | IdempotencyKey[] | virtual | - | 340 |
| filesUploaded | File[] | virtual | @relation("FileUploader") | 341 |
| fileAccessGrants | FileAccessGrant[] | virtual | - | 342 |

Owning foreign keys: none; see inverse relation fields above.

Enum dependencies: AccountStatus.

Implementation navigation: `apps/api/src/core/entity-resolver.ts`; `apps/api/src/core/idempotency.service.ts`; `apps/api/src/core/identity.resolver.ts`; `apps/api/src/modules/01-identity/auth.routes.ts`; `apps/api/src/modules/01-identity/auth.service.ts`; `apps/api/src/modules/01-identity/university.service.ts`; `apps/api/src/modules/02-organization/organization.service.ts`; `apps/api/src/modules/03-events/event.service.ts`; `apps/api/src/modules/03-events/proposal.service.ts`; `apps/api/src/modules/04-governance/governance.service.ts`; `apps/api/src/modules/05-teams/staff.service.ts`; `apps/api/src/modules/05-teams/task.service.ts`; `apps/api/src/modules/05-teams/team.service.ts`; `apps/api/src/modules/06-finance/budget.service.ts`; `apps/api/src/modules/06-finance/expense.service.ts`; `apps/api/src/modules/07-logistics/resource.service.ts`; `apps/api/src/modules/07-logistics/venue.service.ts`; `apps/api/src/modules/08-registration/attendance.service.ts`; `apps/api/src/modules/08-registration/registration.service.ts`; `apps/api/src/modules/08-registration/ticket.service.ts`; `apps/api/src/modules/08-registration/waitlist.service.ts`; `apps/api/src/modules/09-comms/announcement.service.ts`; `apps/api/src/modules/10-liveops/event-status-update.service.ts`; `apps/api/src/modules/10-liveops/incident.service.ts`; `apps/api/src/modules/10-liveops/readiness.service.ts`; `apps/api/src/modules/11-judging/judge-assignment.service.ts`; `apps/api/src/modules/11-judging/results.service.ts`; `apps/api/src/modules/11-judging/scoring.service.ts`; `apps/api/src/modules/11-judging/submission.service.ts`; `apps/api/src/modules/12-post-event/certificate-eligibility.service.ts`; `apps/api/src/modules/12-post-event/event-report.service.ts`; `apps/api/src/modules/12-post-event/event-settlement.service.ts`; `apps/api/src/modules/12-post-event/feedback.service.ts`.

Integrity review: Soft-deletion marker exists; query filtering must be checked per service. Global identity/root rows require explicit service authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-008: UserSession

Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT. Physical table: `user_sessions`. Schema evidence: `packages/db/prisma/schema.prisma:347-365`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: False/False. Policies: none.

Primary key: ['id']. Unique constraints: sessionTokenHash. Indexes: userId; expiresAt.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 348 |
| userId | String | user_id | @map("user_id") @db.Uuid | 349 |
| sessionTokenHash | String | session_token_hash | @unique @map("session_token_hash") @db.VarChar(255) | 350 |
| activeMembershipId | String? | active_membership_id | @map("active_membership_id") @db.Uuid | 351 |
| ipAddress | String? | ip_address | @map("ip_address") @db.VarChar(50) | 352 |
| userAgent | String? | user_agent | @map("user_agent") @db.VarChar(500) | 353 |
| expiresAt | DateTime | expires_at | @map("expires_at") | 354 |
| revokedAt | DateTime? | revoked_at | @map("revoked_at") | 355 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 356 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 357 |
| user | User | virtual | @relation(fields: [userId], references: [id], onDelete: Cascade) | 359 |
| activeMembership | UniversityMembership? | virtual | @relation("SessionActiveMembership", fields: [activeMembershipId], references: [id], onDelete: SetNull) | 360 |

Owning foreign keys: userId -> User(id); delete=Cascade; activeMembershipId -> UniversityMembership(id); delete=SetNull.

Enum dependencies: none.

Implementation navigation: `apps/api/src/core/identity.resolver.ts`; `apps/api/src/modules/01-identity/auth.service.ts`; `apps/api/src/modules/01-identity/university.service.ts`; `apps/api/src/modules/02-organization/organization.service.ts`; `apps/api/src/modules/03-events/event.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-009: VerificationToken

Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT. Physical table: `verification_tokens`. Schema evidence: `packages/db/prisma/schema.prisma:367-382`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: False/False. Policies: none.

Primary key: ['id']. Unique constraints: codeHash. Indexes: email, purpose; userId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 368 |
| userId | String? | user_id | @map("user_id") @db.Uuid | 369 |
| email | String | email | @db.VarChar(255) | 370 |
| codeHash | String | code_hash | @unique @map("code_hash") @db.VarChar(255) | 371 |
| purpose | VerificationPurpose | purpose | @default(LOGIN_OTP) | 372 |
| expiresAt | DateTime | expires_at | @map("expires_at") | 373 |
| usedAt | DateTime? | used_at | @map("used_at") | 374 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 375 |
| user | User? | virtual | @relation(fields: [userId], references: [id], onDelete: Cascade) | 377 |

Owning foreign keys: userId -> User(id); delete=Cascade.

Enum dependencies: VerificationPurpose.

Implementation navigation: `apps/api/src/modules/01-identity/auth.service.ts`; `apps/api/src/modules/12-post-event/certificate.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-010: UniversityMembership

Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT. Physical table: `university_memberships`. Schema evidence: `packages/db/prisma/schema.prisma:384-489`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `membership_tenant_delete`, `membership_tenant_insert`, `membership_tenant_or_self_read`, `membership_tenant_update`.

Primary key: ['id']. Unique constraints: universityId, userId; universityId, id. Indexes: universityId; userId; campusId; departmentId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 385 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 386 |
| userId | String | user_id | @map("user_id") @db.Uuid | 387 |
| campusId | String? | campus_id | @map("campus_id") @db.Uuid | 388 |
| departmentId | String? | department_id | @map("department_id") @db.Uuid | 389 |
| membershipNumber | String? | membership_number | @map("membership_number") @db.VarChar(100) | 390 |
| membershipStatus | MembershipStatus | membership_status | @default(ACTIVE) @map("membership_status") | 391 |
| joinedAt | DateTime | joined_at | @default(now()) @map("joined_at") | 392 |
| leftAt | DateTime? | left_at | @map("left_at") | 393 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 394 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 395 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 397 |
| user | User | virtual | @relation(fields: [userId], references: [id], onDelete: Cascade) | 398 |
| campus | Campus? | virtual | @relation(fields: [universityId, campusId], references: [universityId, id], onDelete: SetNull) | 399 |
| department | Department? | virtual | @relation(fields: [universityId, departmentId], references: [universityId, id], onDelete: SetNull) | 400 |
| invitations | UserInvitation[] | virtual | @relation("InvitedByMembership") | 401 |
| activeSessions | UserSession[] | virtual | @relation("SessionActiveMembership") | 402 |
| roles | MembershipRole[] | virtual | - | 405 |
| clubMemberships | ClubMembership[] | virtual | - | 406 |
| committeeMemberships | CommitteeMembership[] | virtual | - | 407 |
| proposalsCreated | ProposalVersion[] | virtual | @relation("ProposalVersionCreator") | 410 |
| proposedEvents | EventProposal[] | virtual | @relation("ProposedByMembership") | 411 |
| proposalComments | ProposalComment[] | virtual | - | 412 |
| requestedApprovals | ApprovalRequest[] | virtual | @relation("ApprovalRequester") | 415 |
| assignedApprovalSteps | ApprovalRequestStep[] | virtual | @relation("AssignedStepApprover") | 416 |
| approvalDecisions | ApprovalDecision[] | virtual | - | 417 |
| delegationsGiven | ApprovalDelegation[] | virtual | @relation("DelegatorMembership") | 418 |
| delegationsReceived | ApprovalDelegation[] | virtual | @relation("DelegateeMembership") | 419 |
| specificPolicySteps | ApprovalPolicyStep[] | virtual | @relation("SpecificPolicyStepApprover") | 420 |
| teamsLed | Team[] | virtual | @relation("TeamLeadMembership") | 423 |
| teamsArchived | Team[] | virtual | @relation("TeamArchivedBy") | 424 |
| teamMemberships | TeamMember[] | virtual | - | 425 |
| tasksCreated | Task[] | virtual | @relation("TaskCreator") | 426 |
| taskAssignments | TaskAssignment[] | virtual | - | 427 |
| taskComments | TaskComment[] | virtual | - | 428 |
| taskChecklistCompletions | TaskChecklist[] | virtual | @relation("TaskChecklistCompletedBy") | 429 |
| staffAssignments | EventStaffAssignment[] | virtual | @relation("StaffMembership") | 430 |
| staffAssigned | EventStaffAssignment[] | virtual | @relation("StaffAssignedBy") | 431 |
| staffRevoked | EventStaffAssignment[] | virtual | @relation("StaffRevokedBy") | 432 |
| budgetRevisionsRequested | BudgetRevision[] | virtual | @relation("BudgetRevisionRequester") | 435 |
| expenseRequestsCreated | ExpenseRequest[] | virtual | @relation("ExpenseRequestCreator") | 436 |
| venueBookings | VenueBooking[] | virtual | - | 439 |
| resourceBookings | ResourceBooking[] | virtual | - | 440 |
| inventoryMovements | ResourceInventoryMovement[] | virtual | - | 441 |
| registrations | Registration[] | virtual | - | 444 |
| waitlistEntries | WaitlistEntry[] | virtual | - | 445 |
| attendancesMarked | AttendanceRecord[] | virtual | @relation("AttendanceChecker") | 446 |
| attendancesInvalidated | AttendanceRecord[] | virtual | @relation("AttendanceInvalidator") | 447 |
| registrationGroupsLed | RegistrationGroup[] | virtual | @relation("GroupLeader") | 448 |
| announcementsCreated | Announcement[] | virtual | @relation("AnnouncementAuthor") | 451 |
| readinessItemsVerified | EventReadinessItem[] | virtual | - | 454 |
| incidentsReported | Incident[] | virtual | @relation("IncidentReporter") | 455 |
| incidentUpdatesMade | IncidentUpdate[] | virtual | @relation("IncidentUpdater") | 456 |
| statusUpdatesAuthored | EventStatusUpdate[] | virtual | @relation("StatusUpdateAuthor") | 457 |
| judgeAssignments | JudgeAssignment[] | virtual | - | 460 |
| certificatesReceived | Certificate[] | virtual | @relation("CertificateRecipient") | 463 |
| reportsGenerated | EventReport[] | virtual | @relation("ReportGenerator") | 464 |
| reportsPublished | EventReport[] | virtual | @relation("ReportPublisher") | 465 |
| settlementsCreated | EventSettlement[] | virtual | @relation("SettlementOfficer") | 466 |
| settlementsDisputed | EventSettlement[] | virtual | @relation("SettlementDisputer") | 467 |
| activeInConversations | Conversation[] | virtual | @relation("ConversationActiveMembership") | 470 |
| conversationParticipants | ConversationParticipant[] | virtual | - | 471 |
| messagesSent | Message[] | virtual | - | 472 |
| agentRunsTriggered | AgentRun[] | virtual | @relation("AgentRunActorMembership") | 473 |
| confirmationsDecided | AgentConfirmation[] | virtual | @relation("ConfirmationDecider") | 474 |
| memories | AgentMemory[] | virtual | - | 475 |
| fileAccessGrants | FileAccessGrant[] | virtual | - | 478 |
| auditLogs | AuditLog[] | virtual | @relation("AuditActorMembership") | 479 |
| statusHistories | EntityStatusHistory[] | virtual | @relation("StatusHistoryActor") | 480 |

Owning foreign keys: universityId -> University(id); delete=Cascade; userId -> User(id); delete=Cascade; universityId,campusId -> Campus(universityId,id); delete=SetNull; universityId,departmentId -> Department(universityId,id); delete=SetNull.

Enum dependencies: MembershipStatus.

Implementation navigation: `apps/api/src/core/entity-resolver.ts`; `apps/api/src/core/identity.resolver.ts`; `apps/api/src/modules/01-identity/auth.routes.ts`; `apps/api/src/modules/01-identity/auth.service.ts`; `apps/api/src/modules/01-identity/university.service.ts`; `apps/api/src/modules/02-organization/organization.service.ts`; `apps/api/src/modules/03-events/event.service.ts`; `apps/api/src/modules/04-dashboard/dashboard.service.ts`; `apps/api/src/modules/04-governance/governance.service.ts`; `apps/api/src/modules/05-teams/staff.service.ts`; `apps/api/src/modules/05-teams/task.service.ts`; `apps/api/src/modules/05-teams/team.service.ts`; `apps/api/src/modules/08-registration/attendance.service.ts`; `apps/api/src/modules/08-registration/registration.service.ts`; `apps/api/src/modules/08-registration/ticket.service.ts`; `apps/api/src/modules/08-registration/waitlist.service.ts`; `apps/api/src/modules/09-comms/audience.resolver.ts`; `apps/api/src/modules/11-judging/judge-assignment.service.ts`; `apps/api/src/modules/12-post-event/certificate.service.ts`; `apps/api/src/modules/13-agent/conversation.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-011: UserInvitation

Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT. Physical table: `user_invitations`. Schema evidence: `packages/db/prisma/schema.prisma:491-510`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: token. Indexes: universityId; email.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 492 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 493 |
| email | String | email | @db.VarChar(255) | 494 |
| role | String | role | @db.VarChar(100) | 495 |
| token | String | token | @unique @db.VarChar(255) | 496 |
| invitedByMembershipId | String? | invited_by_membership_id | @map("invited_by_membership_id") @db.Uuid | 497 |
| status | InvitationStatus | status | @default(PENDING) | 498 |
| expiresAt | DateTime | expires_at | @map("expires_at") | 499 |
| acceptedAt | DateTime? | accepted_at | @map("accepted_at") | 500 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 501 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 502 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 504 |
| invitedByMembership | UniversityMembership? | virtual | @relation("InvitedByMembership", fields: [universityId, invitedByMembershipId], references: [universityId, id], onDelete: SetNull) | 505 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,invitedByMembershipId -> UniversityMembership(universityId,id); delete=SetNull.

Enum dependencies: InvitationStatus.

Implementation navigation: `apps/api/src/modules/01-identity/university.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-012: UserProfile

Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT. Physical table: `user_profiles`. Schema evidence: `packages/db/prisma/schema.prisma:512-527`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `user_profile_private`.

Primary key: ['id']. Unique constraints: userId. Indexes: none declared.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 513 |
| userId | String | user_id | @unique @map("user_id") @db.Uuid | 514 |
| bio | String? | bio | @db.Text | 515 |
| gender | String? | gender | @db.VarChar(50) | 516 |
| dateOfBirth | DateTime? | date_of_birth | @map("date_of_birth") @db.Date | 517 |
| emergencyContact | Json? | emergency_contact | @map("emergency_contact") | 518 |
| address | Json? | address | - | 519 |
| metadata | Json? | metadata | - | 520 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 521 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 522 |
| user | User | virtual | @relation(fields: [userId], references: [id], onDelete: Cascade) | 524 |

Owning foreign keys: userId -> User(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/01-identity/auth.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-013: Role

Domain: ROLES, PERMISSIONS AND ORGANIZATION. Physical table: `roles`. Schema evidence: `packages/db/prisma/schema.prisma:545-564`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, code. Indexes: universityId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 546 |
| universityId | String? | university_id | @map("university_id") @db.Uuid | 547 |
| name | String | name | @db.VarChar(100) | 548 |
| code | String | code | @db.VarChar(50) | 549 |
| description | String? | description | @db.Text | 550 |
| isSystem | Boolean | is_system | @default(false) @map("is_system") | 551 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 552 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 553 |
| university | University? | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 555 |
| rolePermissions | RolePermission[] | virtual | - | 556 |
| membershipRoles | MembershipRole[] | virtual | - | 557 |
| approvalPolicySteps | ApprovalPolicyStep[] | virtual | - | 558 |
| approvalRequestSteps | ApprovalRequestStep[] | virtual | - | 559 |

Owning foreign keys: universityId -> University(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/core/context-builder.ts`; `apps/api/src/core/entity-resolver.ts`; `apps/api/src/core/identity.resolver.ts`; `apps/api/src/core/intent-router.ts`; `apps/api/src/core/llm/gemini.adapter.ts`; `apps/api/src/core/llm/ollama.adapter.ts`; `apps/api/src/core/llm/openrouter.adapter.ts`; `apps/api/src/core/mock-llm-gateway.ts`; `apps/api/src/core/policy-engine.ts`; `apps/api/src/modules/01-identity/university.service.ts`; `apps/api/src/modules/02-organization/organization.service.ts`; `apps/api/src/modules/03-events/proposal.service.ts`; `apps/api/src/modules/04-dashboard/dashboard.routes.ts`; `apps/api/src/modules/04-governance/governance.service.ts`; `apps/api/src/modules/05-teams/task.service.ts`; `apps/api/src/modules/05-teams/team.service.ts`; `apps/api/src/modules/06-finance/budget.service.ts`; `apps/api/src/modules/06-finance/expense.service.ts`; `apps/api/src/modules/07-logistics/resource.service.ts`; `apps/api/src/modules/07-logistics/venue.service.ts`; `apps/api/src/specialists/tools/mod01-02.tools.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-014: Permission

Domain: ROLES, PERMISSIONS AND ORGANIZATION. Physical table: `permissions`. Schema evidence: `packages/db/prisma/schema.prisma:566-578`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: False/False. Policies: none.

Primary key: ['id']. Unique constraints: code. Indexes: none declared.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 567 |
| code | String | code | @unique @db.VarChar(100) | 568 |
| name | String | name | @db.VarChar(100) | 569 |
| module | String | module | @db.VarChar(50) | 570 |
| description | String? | description | @db.Text | 571 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 572 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 573 |
| rolePermissions | RolePermission[] | virtual | - | 575 |

Owning foreign keys: none; see inverse relation fields above.

Enum dependencies: none.

Implementation navigation: `apps/api/src/core/entity-resolver.ts`; `apps/api/src/core/identity.resolver.ts`; `apps/api/src/modules/01-identity/university.service.ts`; `apps/api/src/modules/02-organization/organization.service.ts`; `apps/api/src/modules/05-teams/staff.service.ts`; `apps/api/src/modules/05-teams/team.service.ts`; `apps/api/src/modules/10-liveops/live-ops.service.ts`; `apps/api/src/modules/10-liveops/readiness.service.ts`; `apps/api/src/modules/12-post-event/certificate-eligibility.service.ts`.

Integrity review: Global identity/root rows require explicit service authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-015: RolePermission

Domain: ROLES, PERMISSIONS AND ORGANIZATION. Physical table: `role_permissions`. Schema evidence: `packages/db/prisma/schema.prisma:580-593`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `role_permission_tenant`.

Primary key: ['id']. Unique constraints: roleId, permissionId. Indexes: roleId; permissionId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 581 |
| roleId | String | role_id | @map("role_id") @db.Uuid | 582 |
| permissionId | String | permission_id | @map("permission_id") @db.Uuid | 583 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 584 |
| role | Role | virtual | @relation(fields: [roleId], references: [id], onDelete: Cascade) | 586 |
| permission | Permission | virtual | @relation(fields: [permissionId], references: [id], onDelete: Cascade) | 587 |

Owning foreign keys: roleId -> Role(id); delete=Cascade; permissionId -> Permission(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: No direct delegate reference located in API source; schema-only capability needs follow-up.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-016: MembershipRole

Domain: ROLES, PERMISSIONS AND ORGANIZATION. Physical table: `membership_roles`. Schema evidence: `packages/db/prisma/schema.prisma:595-609`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `membership_role_tenant`.

Primary key: ['id']. Unique constraints: universityMembershipId, roleId, scope. Indexes: universityMembershipId; roleId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 596 |
| universityMembershipId | String | university_membership_id | @map("university_membership_id") @db.Uuid | 597 |
| roleId | String | role_id | @map("role_id") @db.Uuid | 598 |
| scope | String? | scope | @db.VarChar(100) | 599 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 600 |
| membership | UniversityMembership | virtual | @relation(fields: [universityMembershipId], references: [id], onDelete: Cascade) | 602 |
| role | Role | virtual | @relation(fields: [roleId], references: [id], onDelete: Cascade) | 603 |

Owning foreign keys: universityMembershipId -> UniversityMembership(id); delete=Cascade; roleId -> Role(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/core/entity-resolver.ts`; `apps/api/src/core/identity.resolver.ts`; `apps/api/src/modules/02-organization/organization.service.ts`; `apps/api/src/modules/04-governance/governance.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-017: Club

Domain: ROLES, PERMISSIONS AND ORGANIZATION. Physical table: `clubs`. Schema evidence: `packages/db/prisma/schema.prisma:611-638`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `public_club_read`, `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, slug; universityId, id. Indexes: universityId; campusId; departmentId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 612 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 613 |
| campusId | String? | campus_id | @map("campus_id") @db.Uuid | 614 |
| departmentId | String? | department_id | @map("department_id") @db.Uuid | 615 |
| name | String | name | @db.VarChar(255) | 616 |
| slug | String | slug | @db.VarChar(100) | 617 |
| description | String? | description | @db.Text | 618 |
| category | String? | category | @db.VarChar(100) | 619 |
| logoUrl | String? | logo_url | @map("logo_url") @db.Text | 620 |
| status | CommonStatus | status | @default(ACTIVE) | 621 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 622 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 623 |
| deletedAt | DateTime? | deleted_at | @map("deleted_at") | 624 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 626 |
| campus | Campus? | virtual | @relation(fields: [universityId, campusId], references: [universityId, id], onDelete: SetNull) | 627 |
| department | Department? | virtual | @relation(fields: [universityId, departmentId], references: [universityId, id], onDelete: SetNull) | 628 |
| memberships | ClubMembership[] | virtual | - | 629 |
| events | Event[] | virtual | - | 630 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,campusId -> Campus(universityId,id); delete=SetNull; universityId,departmentId -> Department(universityId,id); delete=SetNull.

Enum dependencies: CommonStatus.

Implementation navigation: `apps/api/src/core/context-builder.ts`; `apps/api/src/core/entity-resolver.ts`; `apps/api/src/modules/00-public/public.service.ts`; `apps/api/src/modules/01-identity/university.service.ts`; `apps/api/src/modules/02-organization/organization.service.ts`; `apps/api/src/modules/03-events/event.service.ts`; `apps/api/src/modules/03-events/proposal.service.ts`; `apps/api/src/modules/04-dashboard/dashboard.service.ts`; `apps/api/src/modules/04-governance/governance.service.ts`; `apps/api/src/modules/07-logistics/venue.service.ts`; `apps/api/src/specialists/tools/mod01-02.tools.ts`; `apps/api/src/specialists/tools/reasoning-benchmarks.tool.ts`.

Integrity review: Soft-deletion marker exists; query filtering must be checked per service. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-018: ClubMembership

Domain: ROLES, PERMISSIONS AND ORGANIZATION. Physical table: `club_memberships`. Schema evidence: `packages/db/prisma/schema.prisma:640-658`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `club_membership_tenant`, `deny_unclassified_tenant_access`.

Primary key: ['id']. Unique constraints: clubId, universityMembershipId. Indexes: clubId; universityMembershipId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 641 |
| clubId | String | club_id | @map("club_id") @db.Uuid | 642 |
| universityMembershipId | String | university_membership_id | @map("university_membership_id") @db.Uuid | 643 |
| role | ClubRole | role | @default(MEMBER) | 644 |
| status | CommonStatus | status | @default(ACTIVE) | 645 |
| joinedAt | DateTime | joined_at | @default(now()) @map("joined_at") | 646 |
| leftAt | DateTime? | left_at | @map("left_at") | 647 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 648 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 649 |
| club | Club | virtual | @relation(fields: [clubId], references: [id], onDelete: Cascade) | 651 |
| membership | UniversityMembership | virtual | @relation(fields: [universityMembershipId], references: [id], onDelete: Cascade) | 652 |

Owning foreign keys: clubId -> Club(id); delete=Cascade; universityMembershipId -> UniversityMembership(id); delete=Cascade.

Enum dependencies: ClubRole, CommonStatus.

Implementation navigation: `apps/api/src/core/identity.resolver.ts`; `apps/api/src/modules/02-organization/organization.service.ts`; `apps/api/src/modules/09-comms/audience.resolver.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-019: Committee

Domain: ROLES, PERMISSIONS AND ORGANIZATION. Physical table: `committees`. Schema evidence: `packages/db/prisma/schema.prisma:660-677`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, id. Indexes: universityId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 661 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 662 |
| name | String | name | @db.VarChar(255) | 663 |
| description | String? | description | @db.Text | 664 |
| committeeType | String | committee_type | @map("committee_type") @db.VarChar(100) | 665 |
| status | CommonStatus | status | @default(ACTIVE) | 666 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 667 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 668 |
| deletedAt | DateTime? | deleted_at | @map("deleted_at") | 669 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 671 |
| memberships | CommitteeMembership[] | virtual | - | 672 |

Owning foreign keys: universityId -> University(id); delete=Cascade.

Enum dependencies: CommonStatus.

Implementation navigation: No direct delegate reference located in API source; schema-only capability needs follow-up.

Integrity review: Soft-deletion marker exists; query filtering must be checked per service. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-020: CommitteeMembership

Domain: ROLES, PERMISSIONS AND ORGANIZATION. Physical table: `committee_memberships`. Schema evidence: `packages/db/prisma/schema.prisma:679-696`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `committee_membership_tenant`, `deny_unclassified_tenant_access`.

Primary key: ['id']. Unique constraints: committeeId, universityMembershipId. Indexes: committeeId; universityMembershipId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 680 |
| committeeId | String | committee_id | @map("committee_id") @db.Uuid | 681 |
| universityMembershipId | String | university_membership_id | @map("university_membership_id") @db.Uuid | 682 |
| designation | String | designation | @db.VarChar(100) | 683 |
| joinedAt | DateTime | joined_at | @default(now()) @map("joined_at") | 684 |
| leftAt | DateTime? | left_at | @map("left_at") | 685 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 686 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 687 |
| committee | Committee | virtual | @relation(fields: [committeeId], references: [id], onDelete: Cascade) | 689 |
| membership | UniversityMembership | virtual | @relation(fields: [universityMembershipId], references: [id], onDelete: Cascade) | 690 |

Owning foreign keys: committeeId -> Committee(id); delete=Cascade; universityMembershipId -> UniversityMembership(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/09-comms/audience.resolver.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-021: EventCategory

Domain: EVENT MANAGEMENT AND PLANNING. Physical table: `event_categories`. Schema evidence: `packages/db/prisma/schema.prisma:737-754`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `public_category_read`, `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, code; universityId, id. Indexes: universityId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 738 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 739 |
| name | String | name | @db.VarChar(100) | 740 |
| code | String | code | @db.VarChar(50) | 741 |
| description | String? | description | @db.Text | 742 |
| iconUrl | String? | icon_url | @map("icon_url") @db.Text | 743 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 744 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 745 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 747 |
| events | Event[] | virtual | - | 748 |

Owning foreign keys: universityId -> University(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/00-public/public.service.ts`; `apps/api/src/modules/03-events/benchmarks.service.ts`; `apps/api/src/modules/03-events/event.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-022: Event

Domain: EVENT MANAGEMENT AND PLANNING. Physical table: `events`. Schema evidence: `packages/db/prisma/schema.prisma:756-855`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `public_event_read`, `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, slug; universityId, id. Indexes: universityId; campusId; departmentId; clubId; categoryId; startTime, endTime.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 757 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 758 |
| campusId | String? | campus_id | @map("campus_id") @db.Uuid | 759 |
| departmentId | String? | department_id | @map("department_id") @db.Uuid | 760 |
| clubId | String? | club_id | @map("club_id") @db.Uuid | 761 |
| categoryId | String | category_id | @map("category_id") @db.Uuid | 762 |
| title | String | title | @db.VarChar(255) | 763 |
| slug | String | slug | @db.VarChar(100) | 764 |
| shortDescription | String? | short_description | @map("short_description") @db.VarChar(500) | 765 |
| fullDescription | String? | full_description | @map("full_description") @db.Text | 766 |
| bannerUrl | String? | banner_url | @map("banner_url") @db.Text | 767 |
| eventType | EventType | event_type | @default(IN_PERSON) @map("event_type") | 768 |
| status | EventStatus | status | @default(DRAFT) | 769 |
| visibility | EventVisibility | visibility | @default(PUBLIC) | 770 |
| startTime | DateTime | start_time | @map("start_time") | 771 |
| endTime | DateTime | end_time | @map("end_time") | 772 |
| timezone | String | timezone | @default("Asia/Kolkata") @db.VarChar(50) | 773 |
| maxCapacity | Int? | max_capacity | @map("max_capacity") | 774 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 775 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 776 |
| deletedAt | DateTime? | deleted_at | @map("deleted_at") | 777 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 780 |
| campus | Campus? | virtual | @relation(fields: [universityId, campusId], references: [universityId, id], onDelete: SetNull) | 781 |
| department | Department? | virtual | @relation(fields: [universityId, departmentId], references: [universityId, id], onDelete: SetNull) | 782 |
| club | Club? | virtual | @relation(fields: [universityId, clubId], references: [universityId, id], onDelete: SetNull) | 783 |
| category | EventCategory | virtual | @relation(fields: [universityId, categoryId], references: [universityId, id], onDelete: Restrict) | 784 |
| proposals | EventProposal[] | virtual | - | 786 |
| scheduleItems | EventScheduleItem[] | virtual | - | 787 |
| sessions | EventSession[] | virtual | - | 788 |
| tagAssignments | EventTagAssignment[] | virtual | - | 789 |
| documents | EventDocument[] | virtual | - | 790 |
| dependencies | EventDependency[] | virtual | @relation("PrimaryEventDependencies") | 791 |
| dependentEvents | EventDependency[] | virtual | @relation("DependentOnEvents") | 792 |
| approvalSubjects | ApprovalSubject[] | virtual | - | 795 |
| teams | Team[] | virtual | - | 798 |
| tasks | Task[] | virtual | - | 799 |
| staffAssignments | EventStaffAssignment[] | virtual | - | 800 |
| budgets | Budget[] | virtual | - | 803 |
| expenseRequests | ExpenseRequest[] | virtual | - | 804 |
| expenses | Expense[] | virtual | - | 805 |
| sponsorshipPackages | SponsorshipPackage[] | virtual | - | 806 |
| sponsorships | Sponsorship[] | virtual | - | 807 |
| financialTransactions | FinancialTransaction[] | virtual | - | 808 |
| venueBookings | VenueBooking[] | virtual | - | 811 |
| resourceBookings | ResourceBooking[] | virtual | - | 812 |
| registrationForms | RegistrationForm[] | virtual | - | 815 |
| registrations | Registration[] | virtual | - | 816 |
| waitlistEntries | WaitlistEntry[] | virtual | - | 817 |
| attendanceRecords | AttendanceRecord[] | virtual | - | 818 |
| registrationGroups | RegistrationGroup[] | virtual | - | 819 |
| announcements | Announcement[] | virtual | - | 822 |
| readinessChecklists | EventReadinessChecklist[] | virtual | - | 825 |
| incidents | Incident[] | virtual | - | 826 |
| statusUpdates | EventStatusUpdate[] | virtual | - | 827 |
| judgingRubrics | JudgingRubric[] | virtual | - | 830 |
| judgeAssignments | JudgeAssignment[] | virtual | - | 831 |
| submissions | Submission[] | virtual | - | 832 |
| results | Result[] | virtual | - | 833 |
| certificates | Certificate[] | virtual | - | 836 |
| feedbackForms | FeedbackForm[] | virtual | - | 837 |
| eventReports | EventReport[] | virtual | - | 838 |
| eventMetrics | EventMetric[] | virtual | - | 839 |
| settlement | EventSettlement? | virtual | - | 840 |
| conversations | Conversation[] | virtual | - | 843 |
| automations | Automation[] | virtual | - | 844 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,campusId -> Campus(universityId,id); delete=SetNull; universityId,departmentId -> Department(universityId,id); delete=SetNull; universityId,clubId -> Club(universityId,id); delete=SetNull; universityId,categoryId -> EventCategory(universityId,id); delete=Restrict.

Enum dependencies: EventStatus, EventType, EventVisibility.

Implementation navigation: `apps/api/src/core/context-builder.ts`; `apps/api/src/core/state-machine.service.ts`; `apps/api/src/modules/00-public/public.service.ts`; `apps/api/src/modules/03-events/benchmarks.service.ts`; `apps/api/src/modules/03-events/calendar.service.ts`; `apps/api/src/modules/03-events/event.service.ts`; `apps/api/src/modules/03-events/feasibility.service.ts`; `apps/api/src/modules/03-events/proposal.service.ts`; `apps/api/src/modules/03-events/schedule.service.ts`; `apps/api/src/modules/04-dashboard/dashboard.service.ts`; `apps/api/src/modules/04-governance/governance.service.ts`; `apps/api/src/modules/05-teams/staff.service.ts`; `apps/api/src/modules/05-teams/task.service.ts`; `apps/api/src/modules/05-teams/team.service.ts`; `apps/api/src/modules/06-finance/budget.routes.ts`; `apps/api/src/modules/06-finance/budget.service.ts`; `apps/api/src/modules/06-finance/expense.service.ts`; `apps/api/src/modules/07-logistics/resource.service.ts`; `apps/api/src/modules/07-logistics/venue.service.ts`; `apps/api/src/modules/08-registration/attendance.service.ts`; `apps/api/src/modules/08-registration/registration.service.ts`; `apps/api/src/modules/08-registration/ticket.service.ts`; `apps/api/src/modules/08-registration/waitlist.service.ts`; `apps/api/src/modules/09-comms/announcement.service.ts`; `apps/api/src/modules/09-comms/audience.resolver.ts`; `apps/api/src/modules/10-liveops/live-ops.service.ts`; `apps/api/src/modules/11-judging/judging.routes.ts`; `apps/api/src/modules/11-judging/results.service.ts`; `apps/api/src/modules/12-post-event/certificate.service.ts`; `apps/api/src/modules/12-post-event/event-metrics.service.ts`; `apps/api/src/modules/12-post-event/event-report.service.ts`; `apps/api/src/modules/12-post-event/feedback.service.ts`; `apps/api/src/modules/12-post-event/financial-reconciliation.service.ts`; `apps/api/src/modules/12-post-event/post-event-summary.service.ts`; `apps/api/src/modules/12-post-event/post-event.routes.ts`; `apps/api/src/modules/13-agent/conversation.routes.ts`; `apps/api/src/modules/13-agent/conversation.service.ts`; `apps/api/src/modules/13-agent/memory.service.ts`; `apps/api/src/specialists/tools/mod03-events.tools.ts`.

Integrity review: Soft-deletion marker exists; query filtering must be checked per service. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-023: EventProposal

Domain: EVENT MANAGEMENT AND PLANNING. Physical table: `event_proposals`. Schema evidence: `packages/db/prisma/schema.prisma:857-885`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, id. Indexes: universityId; eventId; proposedByMembershipId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 858 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 859 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 860 |
| proposedByMembershipId | String | proposed_by_membership_id | @map("proposed_by_membership_id") @db.Uuid | 861 |
| title | String | title | @db.VarChar(255) | 862 |
| rationale | String? | rationale | @db.Text | 863 |
| expectedOutcomes | String? | expected_outcomes | @map("expected_outcomes") @db.Text | 864 |
| estimatedBudgetPaise | BigInt | estimated_budget_paise | @default(0) @map("estimated_budget_paise") | 865 |
| status | ProposalStatus | status | @default(DRAFT) | 866 |
| submittedAt | DateTime? | submitted_at | @map("submitted_at") | 867 |
| approvedAt | DateTime? | approved_at | @map("approved_at") | 868 |
| rejectedAt | DateTime? | rejected_at | @map("rejected_at") | 869 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 870 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 871 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 873 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 874 |
| proposedByMembership | UniversityMembership | virtual | @relation("ProposedByMembership", fields: [universityId, proposedByMembershipId], references: [universityId, id], onDelete: Restrict) | 875 |
| versions | ProposalVersion[] | virtual | - | 876 |
| comments | ProposalComment[] | virtual | - | 877 |
| approvalSubjects | ApprovalSubject[] | virtual | - | 878 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityId,proposedByMembershipId -> UniversityMembership(universityId,id); delete=Restrict.

Enum dependencies: ProposalStatus.

Implementation navigation: `apps/api/src/core/state-machine.service.ts`; `apps/api/src/modules/03-events/event.service.ts`; `apps/api/src/modules/03-events/proposal.service.ts`; `apps/api/src/modules/04-governance/governance.service.ts`.

Integrity review: Monetary/count BigInt values require safe JSON serialization. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-024: ProposalVersion

Domain: EVENT MANAGEMENT AND PLANNING. Physical table: `proposal_versions`. Schema evidence: `packages/db/prisma/schema.prisma:887-902`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `proposal_version_tenant`.

Primary key: ['id']. Unique constraints: eventProposalId, versionNumber. Indexes: eventProposalId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 888 |
| eventProposalId | String | event_proposal_id | @map("event_proposal_id") @db.Uuid | 889 |
| versionNumber | Int | version_number | @map("version_number") | 890 |
| changesSummary | String? | changes_summary | @map("changes_summary") @db.Text | 891 |
| contentSnapshot | Json | content_snapshot | @map("content_snapshot") | 892 |
| createdByMembershipId | String | created_by_membership_id | @map("created_by_membership_id") @db.Uuid | 893 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 894 |
| proposal | EventProposal | virtual | @relation(fields: [eventProposalId], references: [id], onDelete: Cascade) | 896 |
| createdByMembership | UniversityMembership | virtual | @relation("ProposalVersionCreator", fields: [createdByMembershipId], references: [id], onDelete: Restrict) | 897 |

Owning foreign keys: eventProposalId -> EventProposal(id); delete=Cascade; createdByMembershipId -> UniversityMembership(id); delete=Restrict.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/03-events/event.service.ts`; `apps/api/src/modules/03-events/proposal.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-025: ProposalComment

Domain: EVENT MANAGEMENT AND PLANNING. Physical table: `proposal_comments`. Schema evidence: `packages/db/prisma/schema.prisma:904-919`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `proposal_comment_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: eventProposalId; authorMembershipId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 905 |
| eventProposalId | String | event_proposal_id | @map("event_proposal_id") @db.Uuid | 906 |
| authorMembershipId | String | author_membership_id | @map("author_membership_id") @db.Uuid | 907 |
| comment | String | comment | @db.Text | 908 |
| isInternal | Boolean | is_internal | @default(false) @map("is_internal") | 909 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 910 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 911 |
| proposal | EventProposal | virtual | @relation(fields: [eventProposalId], references: [id], onDelete: Cascade) | 913 |
| authorMembership | UniversityMembership | virtual | @relation(fields: [authorMembershipId], references: [id], onDelete: Cascade) | 914 |

Owning foreign keys: eventProposalId -> EventProposal(id); delete=Cascade; authorMembershipId -> UniversityMembership(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/03-events/proposal.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-026: EventScheduleItem

Domain: EVENT MANAGEMENT AND PLANNING. Physical table: `event_schedule_items`. Schema evidence: `packages/db/prisma/schema.prisma:921-940`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `public_schedule_item_read`, `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; eventId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 922 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 923 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 924 |
| title | String | title | @db.VarChar(255) | 925 |
| description | String? | description | @db.Text | 926 |
| startTime | DateTime | start_time | @map("start_time") | 927 |
| endTime | DateTime | end_time | @map("end_time") | 928 |
| venueNotes | String? | venue_notes | @map("venue_notes") @db.VarChar(255) | 929 |
| sequenceOrder | Int | sequence_order | @default(0) @map("sequence_order") | 930 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 931 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 932 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 934 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 935 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/03-events/event.service.ts`; `apps/api/src/modules/03-events/schedule.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-027: EventSession

Domain: EVENT MANAGEMENT AND PLANNING. Physical table: `event_sessions`. Schema evidence: `packages/db/prisma/schema.prisma:942-963`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `public_session_read`, `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; eventId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 943 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 944 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 945 |
| title | String | title | @db.VarChar(255) | 946 |
| speakerDetails | Json? | speaker_details | @map("speaker_details") | 947 |
| startTime | DateTime | start_time | @map("start_time") | 948 |
| endTime | DateTime | end_time | @map("end_time") | 949 |
| capacity | Int? | capacity | - | 950 |
| sessionType | String? | session_type | @map("session_type") @db.VarChar(100) | 951 |
| status | CommonStatus | status | @default(ACTIVE) | 952 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 953 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 954 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 956 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 957 |
| attendanceRecords | AttendanceRecord[] | virtual | - | 958 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade.

Enum dependencies: CommonStatus.

Implementation navigation: `apps/api/src/modules/03-events/calendar.service.ts`; `apps/api/src/modules/03-events/event.service.ts`; `apps/api/src/modules/03-events/schedule.service.ts`; `apps/api/src/modules/08-registration/attendance.service.ts`; `apps/api/src/modules/10-liveops/live-ops.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-028: EventDependency

Domain: EVENT MANAGEMENT AND PLANNING. Physical table: `event_dependencies`. Schema evidence: `packages/db/prisma/schema.prisma:965-983`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: eventId, dependsOnEventId. Indexes: universityId; eventId; dependsOnEventId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 966 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 967 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 968 |
| dependsOnEventId | String | depends_on_event_id | @map("depends_on_event_id") @db.Uuid | 969 |
| dependencyType | String | dependency_type | @map("dependency_type") @db.VarChar(100) | 970 |
| notes | String? | notes | @db.Text | 971 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 972 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 974 |
| event | Event | virtual | @relation("PrimaryEventDependencies", fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 975 |
| dependsOnEvent | Event | virtual | @relation("DependentOnEvents", fields: [universityId, dependsOnEventId], references: [universityId, id], onDelete: Restrict) | 976 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityId,dependsOnEventId -> Event(universityId,id); delete=Restrict.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/03-events/schedule.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-029: EventDocument

Domain: EVENT MANAGEMENT AND PLANNING. Physical table: `event_documents`. Schema evidence: `packages/db/prisma/schema.prisma:985-1005`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; eventId; fileId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 986 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 987 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 988 |
| fileId | String? | file_id | @map("file_id") @db.Uuid | 989 |
| documentType | String | document_type | @map("document_type") @db.VarChar(100) | 990 |
| title | String | title | @db.VarChar(255) | 991 |
| documentUrl | String? | document_url | @map("document_url") @db.Text | 992 |
| isPublic | Boolean | is_public | @default(true) @map("is_public") | 993 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 994 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 995 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 997 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 998 |
| file | File? | virtual | @relation("EventDocumentFile", fields: [fileId], references: [id], onDelete: SetNull) | 999 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; fileId -> File(id); delete=SetNull.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/03-events/schedule.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-030: EventTag

Domain: EVENT MANAGEMENT AND PLANNING. Physical table: `event_tags`. Schema evidence: `packages/db/prisma/schema.prisma:1007-1021`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, slug. Indexes: universityId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1008 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1009 |
| name | String | name | @db.VarChar(100) | 1010 |
| slug | String | slug | @db.VarChar(100) | 1011 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1012 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1013 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1015 |
| assignments | EventTagAssignment[] | virtual | - | 1016 |

Owning foreign keys: universityId -> University(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/03-events/schedule.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-031: EventTagAssignment

Domain: EVENT MANAGEMENT AND PLANNING. Physical table: `event_tag_assignments`. Schema evidence: `packages/db/prisma/schema.prisma:1023-1036`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `event_tag_assignment_tenant`.

Primary key: ['id']. Unique constraints: eventId, eventTagId. Indexes: eventId; eventTagId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1024 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 1025 |
| eventTagId | String | event_tag_id | @map("event_tag_id") @db.Uuid | 1026 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1027 |
| event | Event | virtual | @relation(fields: [eventId], references: [id], onDelete: Cascade) | 1029 |
| tag | EventTag | virtual | @relation(fields: [eventTagId], references: [id], onDelete: Cascade) | 1030 |

Owning foreign keys: eventId -> Event(id); delete=Cascade; eventTagId -> EventTag(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/03-events/schedule.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-032: ApprovalPolicy

Domain: APPROVAL AND GOVERNANCE. Physical table: `approval_policies`. Schema evidence: `packages/db/prisma/schema.prisma:1076-1096`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, id. Indexes: universityId; subjectType.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1077 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1078 |
| name | String | name | @db.VarChar(255) | 1079 |
| description | String? | description | @db.Text | 1080 |
| subjectType | ApprovalSubjectType | subject_type | @map("subject_type") | 1081 |
| minAmountPaise | BigInt? | min_amount_paise | @map("min_amount_paise") | 1082 |
| maxAmountPaise | BigInt? | max_amount_paise | @map("max_amount_paise") | 1083 |
| isActive | Boolean | is_active | @default(true) @map("is_active") | 1084 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1085 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1086 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1088 |
| steps | ApprovalPolicyStep[] | virtual | - | 1089 |
| requests | ApprovalRequest[] | virtual | - | 1090 |

Owning foreign keys: universityId -> University(id); delete=Cascade.

Enum dependencies: ApprovalSubjectType.

Implementation navigation: `apps/api/src/modules/04-governance/governance.service.ts`; `apps/api/src/modules/06-finance/budget.service.ts`; `apps/api/src/modules/06-finance/expense.service.ts`; `apps/api/src/modules/07-logistics/resource.service.ts`; `apps/api/src/modules/07-logistics/venue.service.ts`.

Integrity review: Monetary/count BigInt values require safe JSON serialization. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-033: ApprovalPolicyStep

Domain: APPROVAL AND GOVERNANCE. Physical table: `approval_policy_steps`. Schema evidence: `packages/db/prisma/schema.prisma:1098-1117`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `approval_policy_step_tenant`.

Primary key: ['id']. Unique constraints: approvalPolicyId, stepOrder. Indexes: approvalPolicyId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1099 |
| approvalPolicyId | String | approval_policy_id | @map("approval_policy_id") @db.Uuid | 1100 |
| stepOrder | Int | step_order | @map("step_order") | 1101 |
| stepName | String | step_name | @map("step_name") @db.VarChar(100) | 1102 |
| approverRoleId | String? | approver_role_id | @map("approver_role_id") @db.Uuid | 1103 |
| specificMembershipId | String? | specific_membership_id | @map("specific_membership_id") @db.Uuid | 1104 |
| isRequired | Boolean | is_required | @default(true) @map("is_required") | 1105 |
| escalationTimeoutHours | Int? | escalation_timeout_hours | @map("escalation_timeout_hours") | 1106 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1107 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1108 |
| policy | ApprovalPolicy | virtual | @relation(fields: [approvalPolicyId], references: [id], onDelete: Cascade) | 1110 |
| approverRole | Role? | virtual | @relation(fields: [approverRoleId], references: [id], onDelete: SetNull) | 1111 |
| specificMembership | UniversityMembership? | virtual | @relation("SpecificPolicyStepApprover", fields: [specificMembershipId], references: [id], onDelete: SetNull) | 1112 |

Owning foreign keys: approvalPolicyId -> ApprovalPolicy(id); delete=Cascade; approverRoleId -> Role(id); delete=SetNull; specificMembershipId -> UniversityMembership(id); delete=SetNull.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/04-governance/governance.service.ts`; `apps/api/src/modules/07-logistics/venue.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-034: ApprovalSubject

Domain: APPROVAL AND GOVERNANCE. Physical table: `approval_subjects`. Schema evidence: `packages/db/prisma/schema.prisma:1119-1150`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, id. Indexes: universityId; eventId; eventProposalId; expenseRequestId; venueBookingId; resourceBookingId; budgetRevisionId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1120 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1121 |
| subjectType | ApprovalSubjectType | subject_type | @map("subject_type") | 1122 |
| eventId | String? | event_id | @map("event_id") @db.Uuid | 1123 |
| eventProposalId | String? | event_proposal_id | @map("event_proposal_id") @db.Uuid | 1124 |
| expenseRequestId | String? | expense_request_id | @map("expense_request_id") @db.Uuid | 1125 |
| venueBookingId | String? | venue_booking_id | @map("venue_booking_id") @db.Uuid | 1126 |
| resourceBookingId | String? | resource_booking_id | @map("resource_booking_id") @db.Uuid | 1127 |
| budgetRevisionId | String? | budget_revision_id | @map("budget_revision_id") @db.Uuid | 1128 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1129 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1132 |
| event | Event? | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 1133 |
| eventProposal | EventProposal? | virtual | @relation(fields: [universityId, eventProposalId], references: [universityId, id], onDelete: Cascade) | 1134 |
| expenseRequest | ExpenseRequest? | virtual | @relation(fields: [universityId, expenseRequestId], references: [universityId, id], onDelete: Cascade) | 1135 |
| venueBooking | VenueBooking? | virtual | @relation(fields: [universityId, venueBookingId], references: [universityId, id], onDelete: Cascade) | 1136 |
| resourceBooking | ResourceBooking? | virtual | @relation(fields: [universityId, resourceBookingId], references: [universityId, id], onDelete: Cascade) | 1137 |
| budgetRevision | BudgetRevision? | virtual | @relation(fields: [budgetRevisionId], references: [id], onDelete: Cascade) | 1138 |
| request | ApprovalRequest? | virtual | - | 1139 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityId,eventProposalId -> EventProposal(universityId,id); delete=Cascade; universityId,expenseRequestId -> ExpenseRequest(universityId,id); delete=Cascade; universityId,venueBookingId -> VenueBooking(universityId,id); delete=Cascade; universityId,resourceBookingId -> ResourceBooking(universityId,id); delete=Cascade; budgetRevisionId -> BudgetRevision(id); delete=Cascade.

Enum dependencies: ApprovalSubjectType.

Implementation navigation: `apps/api/src/modules/04-governance/governance.service.ts`; `apps/api/src/modules/06-finance/budget.service.ts`; `apps/api/src/modules/06-finance/expense.service.ts`; `apps/api/src/modules/07-logistics/resource.service.ts`; `apps/api/src/modules/07-logistics/venue.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-035: ApprovalRequest

Domain: APPROVAL AND GOVERNANCE. Physical table: `approval_requests`. Schema evidence: `packages/db/prisma/schema.prisma:1152-1177`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: approvalSubjectId; universityId, approvalSubjectId. Indexes: universityId; approvalPolicyId; requestedByMembershipId; status.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1153 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1154 |
| approvalSubjectId | String | approval_subject_id | @unique @map("approval_subject_id") @db.Uuid | 1155 |
| approvalPolicyId | String? | approval_policy_id | @map("approval_policy_id") @db.Uuid | 1156 |
| requestedByMembershipId | String | requested_by_membership_id | @map("requested_by_membership_id") @db.Uuid | 1157 |
| status | ApprovalRequestStatus | status | @default(PENDING) | 1158 |
| submittedAt | DateTime | submitted_at | @default(now()) @map("submitted_at") | 1159 |
| resolvedAt | DateTime? | resolved_at | @map("resolved_at") | 1160 |
| notes | String? | notes | @db.Text | 1161 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1162 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1163 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1165 |
| subject | ApprovalSubject | virtual | @relation(fields: [universityId, approvalSubjectId], references: [universityId, id], onDelete: Cascade) | 1166 |
| policy | ApprovalPolicy? | virtual | @relation(fields: [universityId, approvalPolicyId], references: [universityId, id], onDelete: SetNull) | 1167 |
| requestedByMembership | UniversityMembership | virtual | @relation("ApprovalRequester", fields: [universityId, requestedByMembershipId], references: [universityId, id], onDelete: Restrict) | 1168 |
| steps | ApprovalRequestStep[] | virtual | - | 1169 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,approvalSubjectId -> ApprovalSubject(universityId,id); delete=Cascade; universityId,approvalPolicyId -> ApprovalPolicy(universityId,id); delete=SetNull; universityId,requestedByMembershipId -> UniversityMembership(universityId,id); delete=Restrict.

Enum dependencies: ApprovalRequestStatus.

Implementation navigation: `apps/api/src/core/state-machine.service.ts`; `apps/api/src/modules/04-governance/governance.service.ts`; `apps/api/src/modules/06-finance/budget.service.ts`; `apps/api/src/modules/06-finance/expense.service.ts`; `apps/api/src/modules/07-logistics/resource.service.ts`; `apps/api/src/modules/07-logistics/venue.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-036: ApprovalRequestStep

Domain: APPROVAL AND GOVERNANCE. Physical table: `approval_request_steps`. Schema evidence: `packages/db/prisma/schema.prisma:1179-1201`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `approval_request_step_tenant`.

Primary key: ['id']. Unique constraints: approvalRequestId, stepOrder. Indexes: approvalRequestId; assignedMembershipId; assignedRoleId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1180 |
| approvalRequestId | String | approval_request_id | @map("approval_request_id") @db.Uuid | 1181 |
| stepOrder | Int | step_order | @map("step_order") | 1182 |
| stepName | String | step_name | @map("step_name") @db.VarChar(100) | 1183 |
| assignedMembershipId | String? | assigned_membership_id | @map("assigned_membership_id") @db.Uuid | 1184 |
| assignedRoleId | String? | assigned_role_id | @map("assigned_role_id") @db.Uuid | 1185 |
| status | ApprovalStepStatus | status | @default(PENDING) | 1186 |
| dueDate | DateTime? | due_date | @map("due_date") | 1187 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1188 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1189 |
| request | ApprovalRequest | virtual | @relation(fields: [approvalRequestId], references: [id], onDelete: Cascade) | 1191 |
| assignedMembership | UniversityMembership? | virtual | @relation("AssignedStepApprover", fields: [assignedMembershipId], references: [id], onDelete: SetNull) | 1192 |
| assignedRole | Role? | virtual | @relation(fields: [assignedRoleId], references: [id], onDelete: SetNull) | 1193 |
| decisions | ApprovalDecision[] | virtual | - | 1194 |

Owning foreign keys: approvalRequestId -> ApprovalRequest(id); delete=Cascade; assignedMembershipId -> UniversityMembership(id); delete=SetNull; assignedRoleId -> Role(id); delete=SetNull.

Enum dependencies: ApprovalStepStatus.

Implementation navigation: `apps/api/src/modules/04-governance/governance.service.ts`; `apps/api/src/modules/06-finance/budget.service.ts`; `apps/api/src/modules/06-finance/expense.service.ts`; `apps/api/src/modules/07-logistics/resource.service.ts`; `apps/api/src/modules/07-logistics/venue.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-037: ApprovalDecision

Domain: APPROVAL AND GOVERNANCE. Physical table: `approval_decisions`. Schema evidence: `packages/db/prisma/schema.prisma:1203-1218`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `approval_decision_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: approvalRequestStepId; decidedByMembershipId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1204 |
| approvalRequestStepId | String | approval_request_step_id | @map("approval_request_step_id") @db.Uuid | 1205 |
| decidedByMembershipId | String | decided_by_membership_id | @map("decided_by_membership_id") @db.Uuid | 1206 |
| decision | ApprovalDecisionType | decision | - | 1207 |
| remarks | String? | remarks | @db.Text | 1208 |
| decidedAt | DateTime | decided_at | @default(now()) @map("decided_at") | 1209 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1210 |
| step | ApprovalRequestStep | virtual | @relation(fields: [approvalRequestStepId], references: [id], onDelete: Cascade) | 1212 |
| decidedByMembership | UniversityMembership | virtual | @relation(fields: [decidedByMembershipId], references: [id], onDelete: Restrict) | 1213 |

Owning foreign keys: approvalRequestStepId -> ApprovalRequestStep(id); delete=Cascade; decidedByMembershipId -> UniversityMembership(id); delete=Restrict.

Enum dependencies: ApprovalDecisionType.

Implementation navigation: `apps/api/src/modules/04-governance/governance.service.ts`; `apps/api/src/modules/06-finance/budget.service.ts`; `apps/api/src/modules/06-finance/expense.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-038: ApprovalDelegation

Domain: APPROVAL AND GOVERNANCE. Physical table: `approval_delegations`. Schema evidence: `packages/db/prisma/schema.prisma:1220-1240`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; delegatorMembershipId; delegateeMembershipId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1221 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1222 |
| delegatorMembershipId | String | delegator_membership_id | @map("delegator_membership_id") @db.Uuid | 1223 |
| delegateeMembershipId | String | delegatee_membership_id | @map("delegatee_membership_id") @db.Uuid | 1224 |
| startTime | DateTime | start_time | @map("start_time") | 1225 |
| endTime | DateTime | end_time | @map("end_time") | 1226 |
| reason | String? | reason | @db.Text | 1227 |
| isActive | Boolean | is_active | @default(true) @map("is_active") | 1228 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1229 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1230 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1232 |
| delegatorMembership | UniversityMembership | virtual | @relation("DelegatorMembership", fields: [universityId, delegatorMembershipId], references: [universityId, id], onDelete: Cascade) | 1233 |
| delegateeMembership | UniversityMembership | virtual | @relation("DelegateeMembership", fields: [universityId, delegateeMembershipId], references: [universityId, id], onDelete: Cascade) | 1234 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,delegatorMembershipId -> UniversityMembership(universityId,id); delete=Cascade; universityId,delegateeMembershipId -> UniversityMembership(universityId,id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/core/identity.resolver.ts`; `apps/api/src/modules/04-governance/governance.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-039: Team

Domain: TEAM AND TASK MANAGEMENT. Physical table: `teams`. Schema evidence: `packages/db/prisma/schema.prisma:1268-1299`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: eventId, name; universityId, id. Indexes: universityId; eventId; teamLeadMembershipId; isArchived; eventId, isArchived.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1269 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1270 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 1271 |
| name | String | name | @db.VarChar(100) | 1272 |
| code | String? | code | @db.VarChar(50) | 1273 |
| description | String? | description | @db.Text | 1274 |
| teamLeadMembershipId | String? | team_lead_membership_id | @map("team_lead_membership_id") @db.Uuid | 1275 |
| isArchived | Boolean | is_archived | @default(false) @map("is_archived") | 1276 |
| archivedAt | DateTime? | archived_at | @map("archived_at") | 1277 |
| archivedByMembershipId | String? | archived_by_membership_id | @map("archived_by_membership_id") @db.Uuid | 1278 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1279 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1280 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1282 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 1283 |
| teamLead | UniversityMembership? | virtual | @relation("TeamLeadMembership", fields: [universityId, teamLeadMembershipId], references: [universityId, id], onDelete: SetNull) | 1284 |
| archivedBy | UniversityMembership? | virtual | @relation("TeamArchivedBy", fields: [universityId, archivedByMembershipId], references: [universityId, id], onDelete: SetNull) | 1285 |
| members | TeamMember[] | virtual | - | 1286 |
| tasks | Task[] | virtual | - | 1287 |
| submissions | Submission[] | virtual | - | 1288 |
| staffAssignments | EventStaffAssignment[] | virtual | - | 1289 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityId,teamLeadMembershipId -> UniversityMembership(universityId,id); delete=SetNull; universityId,archivedByMembershipId -> UniversityMembership(universityId,id); delete=SetNull.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/05-teams/staff.service.ts`; `apps/api/src/modules/05-teams/task.service.ts`; `apps/api/src/modules/05-teams/team.service.ts`; `apps/api/src/modules/10-liveops/readiness.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-040: TeamMember

Domain: TEAM AND TASK MANAGEMENT. Physical table: `team_members`. Schema evidence: `packages/db/prisma/schema.prisma:1301-1317`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `deny_unclassified_tenant_access`, `team_member_tenant`.

Primary key: ['id']. Unique constraints: teamId, universityMembershipId. Indexes: teamId; universityMembershipId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1302 |
| teamId | String | team_id | @map("team_id") @db.Uuid | 1303 |
| universityMembershipId | String | university_membership_id | @map("university_membership_id") @db.Uuid | 1304 |
| roleInTeam | String | role_in_team | @default("MEMBER") @map("role_in_team") @db.VarChar(50) | 1305 |
| joinedAt | DateTime | joined_at | @default(now()) @map("joined_at") | 1306 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1307 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1308 |
| team | Team | virtual | @relation(fields: [teamId], references: [id], onDelete: Cascade) | 1310 |
| membership | UniversityMembership | virtual | @relation(fields: [universityMembershipId], references: [id], onDelete: Cascade) | 1311 |

Owning foreign keys: teamId -> Team(id); delete=Cascade; universityMembershipId -> UniversityMembership(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/core/identity.resolver.ts`; `apps/api/src/modules/05-teams/staff.service.ts`; `apps/api/src/modules/05-teams/team.service.ts`; `apps/api/src/modules/06-finance/budget.service.ts`; `apps/api/src/modules/06-finance/expense.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-041: EventStaffAssignment

Domain: TEAM AND TASK MANAGEMENT. Physical table: `event_staff_assignments`. Schema evidence: `packages/db/prisma/schema.prisma:1334-1365`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `event_staff_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; eventId; universityMembershipId; teamId; status.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1335 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1336 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 1337 |
| universityMembershipId | String | university_membership_id | @map("university_membership_id") @db.Uuid | 1338 |
| teamId | String? | team_id | @map("team_id") @db.Uuid | 1339 |
| permission | EventStaffPermission | permission | @map("permission") | 1340 |
| status | EventStaffStatus | status | @default(ACTIVE) @map("status") | 1341 |
| notes | String? | notes | @db.VarChar(255) | 1342 |
| assignedByMembershipId | String | assigned_by_membership_id | @map("assigned_by_membership_id") @db.Uuid | 1343 |
| assignedAt | DateTime | assigned_at | @default(now()) @map("assigned_at") | 1344 |
| revokedAt | DateTime? | revoked_at | @map("revoked_at") | 1345 |
| revokedByMembershipId | String? | revoked_by_membership_id | @map("revoked_by_membership_id") @db.Uuid | 1346 |
| revocationReason | String? | revocation_reason | @map("revocation_reason") @db.VarChar(255) | 1347 |
| expiresAt | DateTime? | expires_at | @map("expires_at") | 1348 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1349 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1350 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1352 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 1353 |
| membership | UniversityMembership | virtual | @relation("StaffMembership", fields: [universityMembershipId], references: [id], onDelete: Cascade) | 1354 |
| team | Team? | virtual | @relation(fields: [teamId], references: [id], onDelete: SetNull) | 1355 |
| assignedBy | UniversityMembership | virtual | @relation("StaffAssignedBy", fields: [assignedByMembershipId], references: [id], onDelete: Restrict) | 1356 |
| revokedBy | UniversityMembership? | virtual | @relation("StaffRevokedBy", fields: [revokedByMembershipId], references: [id], onDelete: SetNull) | 1357 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityMembershipId -> UniversityMembership(id); delete=Cascade; teamId -> Team(id); delete=SetNull; assignedByMembershipId -> UniversityMembership(id); delete=Restrict; revokedByMembershipId -> UniversityMembership(id); delete=SetNull.

Enum dependencies: EventStaffPermission, EventStaffStatus.

Implementation navigation: `apps/api/src/modules/05-teams/staff.service.ts`; `apps/api/src/modules/05-teams/team.service.ts`; `apps/api/src/modules/08-registration/attendance.service.ts`; `apps/api/src/modules/10-liveops/live-ops.service.ts`; `apps/api/src/modules/10-liveops/readiness.service.ts`; `apps/api/src/modules/12-post-event/certificate-eligibility.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-042: Task

Domain: TEAM AND TASK MANAGEMENT. Physical table: `tasks`. Schema evidence: `packages/db/prisma/schema.prisma:1367-1400`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, id. Indexes: universityId; eventId; teamId; status; priority.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1368 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1369 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 1370 |
| teamId | String? | team_id | @map("team_id") @db.Uuid | 1371 |
| title | String | title | @db.VarChar(255) | 1372 |
| description | String? | description | @db.Text | 1373 |
| priority | TaskPriority | priority | @default(MEDIUM) | 1374 |
| status | TaskStatus | status | @default(TODO) | 1375 |
| dueDate | DateTime? | due_date | @map("due_date") | 1376 |
| estimatedHours | Int? | estimated_hours | @default(0) @map("estimated_hours") | 1377 |
| createdByMembershipId | String | created_by_membership_id | @map("created_by_membership_id") @db.Uuid | 1378 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1379 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1380 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1382 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 1383 |
| team | Team? | virtual | @relation(fields: [universityId, teamId], references: [universityId, id], onDelete: SetNull) | 1384 |
| creator | UniversityMembership | virtual | @relation("TaskCreator", fields: [universityId, createdByMembershipId], references: [universityId, id], onDelete: Restrict) | 1385 |
| assignments | TaskAssignment[] | virtual | - | 1386 |
| comments | TaskComment[] | virtual | - | 1387 |
| checklists | TaskChecklist[] | virtual | - | 1388 |
| dependencies | TaskDependency[] | virtual | @relation("PrimaryTaskDependencies") | 1390 |
| dependents | TaskDependency[] | virtual | @relation("DependentTasks") | 1391 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityId,teamId -> Team(universityId,id); delete=SetNull; universityId,createdByMembershipId -> UniversityMembership(universityId,id); delete=Restrict.

Enum dependencies: TaskPriority, TaskStatus.

Implementation navigation: `apps/api/src/core/state-machine.service.ts`; `apps/api/src/modules/05-teams/task.service.ts`; `apps/api/src/modules/10-liveops/readiness.service.ts`; `apps/api/src/modules/12-post-event/event-metrics.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-043: TaskAssignment

Domain: TEAM AND TASK MANAGEMENT. Physical table: `task_assignments`. Schema evidence: `packages/db/prisma/schema.prisma:1402-1416`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `task_assignment_tenant`.

Primary key: ['id']. Unique constraints: taskId, universityMembershipId. Indexes: taskId; universityMembershipId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1403 |
| taskId | String | task_id | @map("task_id") @db.Uuid | 1404 |
| universityMembershipId | String | university_membership_id | @map("university_membership_id") @db.Uuid | 1405 |
| assignedAt | DateTime | assigned_at | @default(now()) @map("assigned_at") | 1406 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1407 |
| task | Task | virtual | @relation(fields: [taskId], references: [id], onDelete: Cascade) | 1409 |
| membership | UniversityMembership | virtual | @relation(fields: [universityMembershipId], references: [id], onDelete: Cascade) | 1410 |

Owning foreign keys: taskId -> Task(id); delete=Cascade; universityMembershipId -> UniversityMembership(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/05-teams/task.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-044: TaskComment

Domain: TEAM AND TASK MANAGEMENT. Physical table: `task_comments`. Schema evidence: `packages/db/prisma/schema.prisma:1418-1432`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `task_comment_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: taskId; authorMembershipId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1419 |
| taskId | String | task_id | @map("task_id") @db.Uuid | 1420 |
| authorMembershipId | String | author_membership_id | @map("author_membership_id") @db.Uuid | 1421 |
| comment | String | comment | @db.Text | 1422 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1423 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1424 |
| task | Task | virtual | @relation(fields: [taskId], references: [id], onDelete: Cascade) | 1426 |
| authorMembership | UniversityMembership | virtual | @relation(fields: [authorMembershipId], references: [id], onDelete: Cascade) | 1427 |

Owning foreign keys: taskId -> Task(id); delete=Cascade; authorMembershipId -> UniversityMembership(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/05-teams/task.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-045: TaskDependency

Domain: TEAM AND TASK MANAGEMENT. Physical table: `task_dependencies`. Schema evidence: `packages/db/prisma/schema.prisma:1434-1448`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `task_dependency_tenant`.

Primary key: ['id']. Unique constraints: taskId, dependsOnTaskId. Indexes: taskId; dependsOnTaskId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1435 |
| taskId | String | task_id | @map("task_id") @db.Uuid | 1436 |
| dependsOnTaskId | String | depends_on_task_id | @map("depends_on_task_id") @db.Uuid | 1437 |
| dependencyType | TaskDependencyType | dependency_type | @default(FINISH_TO_START) @map("dependency_type") | 1438 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1439 |
| task | Task | virtual | @relation("PrimaryTaskDependencies", fields: [taskId], references: [id], onDelete: Cascade) | 1441 |
| dependsOnTask | Task | virtual | @relation("DependentTasks", fields: [dependsOnTaskId], references: [id], onDelete: Cascade) | 1442 |

Owning foreign keys: taskId -> Task(id); delete=Cascade; dependsOnTaskId -> Task(id); delete=Cascade.

Enum dependencies: TaskDependencyType.

Implementation navigation: `apps/api/src/modules/05-teams/task.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-046: TaskChecklist

Domain: TEAM AND TASK MANAGEMENT. Physical table: `task_checklists`. Schema evidence: `packages/db/prisma/schema.prisma:1450-1466`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `task_checklist_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: taskId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1451 |
| taskId | String | task_id | @map("task_id") @db.Uuid | 1452 |
| title | String | title | @db.VarChar(255) | 1453 |
| isCompleted | Boolean | is_completed | @default(false) @map("is_completed") | 1454 |
| completedByMembershipId | String? | completed_by_membership_id | @map("completed_by_membership_id") @db.Uuid | 1455 |
| completedAt | DateTime? | completed_at | @map("completed_at") | 1456 |
| position | Int | position | @default(0) | 1457 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1458 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1459 |
| task | Task | virtual | @relation(fields: [taskId], references: [id], onDelete: Cascade) | 1461 |
| completedBy | UniversityMembership? | virtual | @relation("TaskChecklistCompletedBy", fields: [completedByMembershipId], references: [id], onDelete: SetNull) | 1462 |

Owning foreign keys: taskId -> Task(id); delete=Cascade; completedByMembershipId -> UniversityMembership(id); delete=SetNull.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/05-teams/task.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-047: Budget

Domain: FINANCE AND SPONSORSHIP. Physical table: `budgets`. Schema evidence: `packages/db/prisma/schema.prisma:1525-1545`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, id. Indexes: universityId; eventId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1526 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1527 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 1528 |
| totalAllocatedPaise | BigInt | total_allocated_paise | @default(0) @map("total_allocated_paise") | 1529 |
| totalSpentPaise | BigInt | total_spent_paise | @default(0) @map("total_spent_paise") | 1530 |
| currency | String | currency | @default("INR") @db.VarChar(10) | 1531 |
| status | CommonStatus | status | @default(ACTIVE) | 1532 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1533 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1534 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1536 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 1537 |
| items | BudgetItem[] | virtual | - | 1538 |
| revisions | BudgetRevision[] | virtual | - | 1539 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade.

Enum dependencies: CommonStatus.

Implementation navigation: `apps/api/src/modules/03-events/benchmarks.service.ts`; `apps/api/src/modules/06-finance/budget.routes.ts`; `apps/api/src/modules/06-finance/budget.service.ts`; `apps/api/src/modules/06-finance/expense.service.ts`; `apps/api/src/modules/12-post-event/event-metrics.service.ts`; `apps/api/src/modules/12-post-event/financial-reconciliation.service.ts`.

Integrity review: Monetary/count BigInt values require safe JSON serialization. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-048: BudgetItem

Domain: FINANCE AND SPONSORSHIP. Physical table: `budget_items`. Schema evidence: `packages/db/prisma/schema.prisma:1547-1563`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `budget_item_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: budgetId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1548 |
| budgetId | String | budget_id | @map("budget_id") @db.Uuid | 1549 |
| categoryName | String | category_name | @map("category_name") @db.VarChar(100) | 1550 |
| description | String? | description | @db.Text | 1551 |
| allocatedPaise | BigInt | allocated_paise | @default(0) @map("allocated_paise") | 1552 |
| spentPaise | BigInt | spent_paise | @default(0) @map("spent_paise") | 1553 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1554 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1555 |
| budget | Budget | virtual | @relation(fields: [budgetId], references: [id], onDelete: Cascade) | 1557 |
| expenseRequests | ExpenseRequest[] | virtual | - | 1558 |
| expenses | Expense[] | virtual | - | 1559 |

Owning foreign keys: budgetId -> Budget(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/06-finance/budget.service.ts`; `apps/api/src/modules/06-finance/expense.service.ts`.

Integrity review: Monetary/count BigInt values require safe JSON serialization. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-049: BudgetRevision

Domain: FINANCE AND SPONSORSHIP. Physical table: `budget_revisions`. Schema evidence: `packages/db/prisma/schema.prisma:1565-1583`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `budget_revision_tenant`.

Primary key: ['id']. Unique constraints: budgetId, revisionNumber. Indexes: budgetId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1566 |
| budgetId | String | budget_id | @map("budget_id") @db.Uuid | 1567 |
| revisionNumber | Int | revision_number | @map("revision_number") | 1568 |
| previousAmountPaise | BigInt | previous_amount_paise | @map("previous_amount_paise") | 1569 |
| revisedAmountPaise | BigInt | revised_amount_paise | @map("revised_amount_paise") | 1570 |
| reason | String | reason | @db.Text | 1571 |
| requestedByMembershipId | String | requested_by_membership_id | @map("requested_by_membership_id") @db.Uuid | 1572 |
| approvedAt | DateTime? | approved_at | @map("approved_at") | 1573 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1574 |
| budget | Budget | virtual | @relation(fields: [budgetId], references: [id], onDelete: Cascade) | 1576 |
| requestedByMembership | UniversityMembership | virtual | @relation("BudgetRevisionRequester", fields: [requestedByMembershipId], references: [id], onDelete: Restrict) | 1577 |
| approvalSubjects | ApprovalSubject[] | virtual | - | 1578 |

Owning foreign keys: budgetId -> Budget(id); delete=Cascade; requestedByMembershipId -> UniversityMembership(id); delete=Restrict.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/06-finance/budget.service.ts`.

Integrity review: Monetary/count BigInt values require safe JSON serialization. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-050: ExpenseRequest

Domain: FINANCE AND SPONSORSHIP. Physical table: `expense_requests`. Schema evidence: `packages/db/prisma/schema.prisma:1585-1612`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, id. Indexes: universityId; eventId; budgetItemId; requestedByMembershipId; status.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1586 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1587 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 1588 |
| budgetItemId | String? | budget_item_id | @map("budget_item_id") @db.Uuid | 1589 |
| requestedByMembershipId | String | requested_by_membership_id | @map("requested_by_membership_id") @db.Uuid | 1590 |
| title | String | title | @db.VarChar(255) | 1591 |
| description | String? | description | @db.Text | 1592 |
| amountPaise | BigInt | amount_paise | @map("amount_paise") | 1593 |
| status | ExpenseRequestStatus | status | @default(PENDING) | 1594 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1595 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1596 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1598 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 1599 |
| budgetItem | BudgetItem? | virtual | @relation(fields: [budgetItemId], references: [id], onDelete: SetNull) | 1600 |
| requestedByMembership | UniversityMembership | virtual | @relation("ExpenseRequestCreator", fields: [universityId, requestedByMembershipId], references: [universityId, id], onDelete: Restrict) | 1601 |
| expenses | Expense[] | virtual | - | 1602 |
| approvalSubjects | ApprovalSubject[] | virtual | - | 1603 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; budgetItemId -> BudgetItem(id); delete=SetNull; universityId,requestedByMembershipId -> UniversityMembership(universityId,id); delete=Restrict.

Enum dependencies: ExpenseRequestStatus.

Implementation navigation: `apps/api/src/core/state-machine.service.ts`; `apps/api/src/modules/06-finance/expense.service.ts`; `apps/api/src/modules/12-post-event/financial-reconciliation.service.ts`.

Integrity review: Monetary/count BigInt values require safe JSON serialization. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-051: Expense

Domain: FINANCE AND SPONSORSHIP. Physical table: `expenses`. Schema evidence: `packages/db/prisma/schema.prisma:1614-1640`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, id. Indexes: universityId; eventId; expenseRequestId; budgetItemId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1615 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1616 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 1617 |
| expenseRequestId | String? | expense_request_id | @map("expense_request_id") @db.Uuid | 1618 |
| budgetItemId | String? | budget_item_id | @map("budget_item_id") @db.Uuid | 1619 |
| payeeName | String | payee_name | @map("payee_name") @db.VarChar(255) | 1620 |
| amountPaise | BigInt | amount_paise | @map("amount_paise") | 1621 |
| paymentMode | PaymentMode | payment_mode | @default(BANK_TRANSFER) @map("payment_mode") | 1622 |
| paidAt | DateTime? | paid_at | @map("paid_at") | 1623 |
| status | ExpenseStatus | status | @default(RECORDED) | 1624 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1625 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1626 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1628 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 1629 |
| expenseRequest | ExpenseRequest? | virtual | @relation(fields: [universityId, expenseRequestId], references: [universityId, id], onDelete: SetNull) | 1630 |
| budgetItem | BudgetItem? | virtual | @relation(fields: [budgetItemId], references: [id], onDelete: SetNull) | 1631 |
| receipts | ExpenseReceipt[] | virtual | - | 1632 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityId,expenseRequestId -> ExpenseRequest(universityId,id); delete=SetNull; budgetItemId -> BudgetItem(id); delete=SetNull.

Enum dependencies: ExpenseStatus, PaymentMode.

Implementation navigation: `apps/api/src/core/state-machine.service.ts`; `apps/api/src/modules/06-finance/expense.service.ts`; `apps/api/src/modules/12-post-event/event-metrics.service.ts`; `apps/api/src/modules/12-post-event/financial-reconciliation.service.ts`.

Integrity review: Monetary/count BigInt values require safe JSON serialization. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-052: ExpenseReceipt

Domain: FINANCE AND SPONSORSHIP. Physical table: `expense_receipts`. Schema evidence: `packages/db/prisma/schema.prisma:1642-1657`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `expense_receipt_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: expenseId; fileId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1643 |
| expenseId | String | expense_id | @map("expense_id") @db.Uuid | 1644 |
| fileId | String? | file_id | @map("file_id") @db.Uuid | 1645 |
| receiptNumber | String? | receipt_number | @map("receipt_number") @db.VarChar(100) | 1646 |
| receiptUrl | String? | receipt_url | @map("receipt_url") @db.Text | 1647 |
| notes | String? | notes | @db.Text | 1648 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1649 |
| expense | Expense | virtual | @relation(fields: [expenseId], references: [id], onDelete: Cascade) | 1651 |
| file | File? | virtual | @relation("ExpenseReceiptFile", fields: [fileId], references: [id], onDelete: SetNull) | 1652 |

Owning foreign keys: expenseId -> Expense(id); delete=Cascade; fileId -> File(id); delete=SetNull.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/06-finance/expense.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-053: Sponsor

Domain: FINANCE AND SPONSORSHIP. Physical table: `sponsors`. Schema evidence: `packages/db/prisma/schema.prisma:1659-1679`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, id. Indexes: universityId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1660 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1661 |
| name | String | name | @db.VarChar(255) | 1662 |
| companyName | String? | company_name | @map("company_name") @db.VarChar(255) | 1663 |
| contactPerson | String? | contact_person | @map("contact_person") @db.VarChar(255) | 1664 |
| email | String? | email | @db.VarChar(255) | 1665 |
| phone | String? | phone | @db.VarChar(50) | 1666 |
| website | String? | website | @db.VarChar(255) | 1667 |
| logoUrl | String? | logo_url | @map("logo_url") @db.Text | 1668 |
| status | CommonStatus | status | @default(ACTIVE) | 1669 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1670 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1671 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1673 |
| sponsorships | Sponsorship[] | virtual | - | 1674 |

Owning foreign keys: universityId -> University(id); delete=Cascade.

Enum dependencies: CommonStatus.

Implementation navigation: No direct delegate reference located in API source; schema-only capability needs follow-up.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-054: SponsorshipPackage

Domain: FINANCE AND SPONSORSHIP. Physical table: `sponsorship_packages`. Schema evidence: `packages/db/prisma/schema.prisma:1681-1701`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, id. Indexes: universityId; eventId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1682 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1683 |
| eventId | String? | event_id | @map("event_id") @db.Uuid | 1684 |
| name | String | name | @db.VarChar(100) | 1685 |
| tier | String? | tier | @db.VarChar(50) | 1686 |
| amountPaise | BigInt | amount_paise | @map("amount_paise") | 1687 |
| benefitsSummary | String? | benefits_summary | @map("benefits_summary") @db.Text | 1688 |
| maxSlots | Int? | max_slots | @map("max_slots") | 1689 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1690 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1691 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1693 |
| event | Event? | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: SetNull) | 1694 |
| sponsorships | Sponsorship[] | virtual | - | 1695 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=SetNull.

Enum dependencies: none.

Implementation navigation: No direct delegate reference located in API source; schema-only capability needs follow-up.

Integrity review: Monetary/count BigInt values require safe JSON serialization. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-055: Sponsorship

Domain: FINANCE AND SPONSORSHIP. Physical table: `sponsorships`. Schema evidence: `packages/db/prisma/schema.prisma:1703-1725`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: eventId, sponsorId. Indexes: universityId; eventId; sponsorId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1704 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1705 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 1706 |
| sponsorId | String | sponsor_id | @map("sponsor_id") @db.Uuid | 1707 |
| sponsorshipPackageId | String? | sponsorship_package_id | @map("sponsorship_package_id") @db.Uuid | 1708 |
| agreedAmountPaise | BigInt | agreed_amount_paise | @map("agreed_amount_paise") | 1709 |
| status | SponsorshipStatus | status | @default(PLEDGED) | 1710 |
| signedAt | DateTime? | signed_at | @map("signed_at") | 1711 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1712 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1713 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1715 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 1716 |
| sponsor | Sponsor | virtual | @relation(fields: [universityId, sponsorId], references: [universityId, id], onDelete: Restrict) | 1717 |
| package | SponsorshipPackage? | virtual | @relation(fields: [universityId, sponsorshipPackageId], references: [universityId, id], onDelete: SetNull) | 1718 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityId,sponsorId -> Sponsor(universityId,id); delete=Restrict; universityId,sponsorshipPackageId -> SponsorshipPackage(universityId,id); delete=SetNull.

Enum dependencies: SponsorshipStatus.

Implementation navigation: No direct delegate reference located in API source; schema-only capability needs follow-up.

Integrity review: Monetary/count BigInt values require safe JSON serialization. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-056: FinancialTransaction

Domain: FINANCE AND SPONSORSHIP. Physical table: `financial_transactions`. Schema evidence: `packages/db/prisma/schema.prisma:1727-1750`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; eventId; transactionType; sourceType, sourceId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1728 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1729 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 1730 |
| transactionType | TransactionType | transaction_type | @map("transaction_type") | 1731 |
| sourceType | TransactionSourceType | source_type | @map("source_type") | 1732 |
| sourceId | String? | source_id | @map("source_id") @db.Uuid | 1733 |
| amountPaise | BigInt | amount_paise | @map("amount_paise") | 1734 |
| currency | String | currency | @default("INR") @db.VarChar(10) | 1735 |
| referenceNumber | String? | reference_number | @map("reference_number") @db.VarChar(100) | 1736 |
| status | TransactionStatus | status | @default(COMPLETED) | 1737 |
| transactionTime | DateTime | transaction_time | @default(now()) @map("transaction_time") | 1738 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1739 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1740 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1742 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 1743 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade.

Enum dependencies: TransactionSourceType, TransactionStatus, TransactionType.

Implementation navigation: `apps/api/src/modules/06-finance/expense.service.ts`; `apps/api/src/modules/12-post-event/event-metrics.service.ts`; `apps/api/src/modules/12-post-event/financial-reconciliation.service.ts`.

Integrity review: Monetary/count BigInt values require safe JSON serialization. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-057: Venue

Domain: VENUE AND RESOURCE MANAGEMENT. Physical table: `venues`. Schema evidence: `packages/db/prisma/schema.prisma:1789-1815`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `public_venue_read`, `tenant_isolation`.

Primary key: ['id']. Unique constraints: campusId, code; universityId, id. Indexes: universityId; campusId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1790 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1791 |
| campusId | String | campus_id | @map("campus_id") @db.Uuid | 1792 |
| name | String | name | @db.VarChar(255) | 1793 |
| code | String | code | @db.VarChar(50) | 1794 |
| venueType | VenueType | venue_type | @default(AUDITORIUM) @map("venue_type") | 1795 |
| building | String? | building | @db.VarChar(100) | 1796 |
| floor | String? | floor | @db.VarChar(50) | 1797 |
| capacity | Int | capacity | - | 1798 |
| facilities | Json? | facilities | - | 1799 |
| isBookable | Boolean | is_bookable | @default(true) @map("is_bookable") | 1800 |
| status | CommonStatus | status | @default(ACTIVE) | 1801 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1802 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1803 |
| deletedAt | DateTime? | deleted_at | @map("deleted_at") | 1804 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1806 |
| campus | Campus | virtual | @relation(fields: [universityId, campusId], references: [universityId, id], onDelete: Cascade) | 1807 |
| bookings | VenueBooking[] | virtual | - | 1808 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,campusId -> Campus(universityId,id); delete=Cascade.

Enum dependencies: CommonStatus, VenueType.

Implementation navigation: `apps/api/src/core/entity-resolver.ts`; `apps/api/src/modules/03-events/calendar.service.ts`; `apps/api/src/modules/03-events/feasibility.service.ts`; `apps/api/src/modules/04-governance/governance.service.ts`; `apps/api/src/modules/07-logistics/venue.service.ts`; `apps/api/src/modules/10-liveops/live-ops.service.ts`; `apps/api/src/modules/10-liveops/readiness.service.ts`.

Integrity review: Soft-deletion marker exists; query filtering must be checked per service. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-058: VenueBooking

Domain: VENUE AND RESOURCE MANAGEMENT. Physical table: `venue_bookings`. Schema evidence: `packages/db/prisma/schema.prisma:1817-1843`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, id. Indexes: universityId; eventId; venueId; venueId, startTime, endTime.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1818 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1819 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 1820 |
| venueId | String | venue_id | @map("venue_id") @db.Uuid | 1821 |
| bookedByMembershipId | String | booked_by_membership_id | @map("booked_by_membership_id") @db.Uuid | 1822 |
| startTime | DateTime | start_time | @map("start_time") | 1823 |
| endTime | DateTime | end_time | @map("end_time") | 1824 |
| status | BookingStatus | status | @default(PENDING) | 1825 |
| purpose | String? | purpose | @db.VarChar(255) | 1826 |
| setupNotes | String? | setup_notes | @map("setup_notes") @db.Text | 1827 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1828 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1829 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1831 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 1832 |
| venue | Venue | virtual | @relation(fields: [universityId, venueId], references: [universityId, id], onDelete: Cascade) | 1833 |
| bookedBy | UniversityMembership | virtual | @relation(fields: [universityId, bookedByMembershipId], references: [universityId, id], onDelete: Restrict) | 1834 |
| approvalSubjects | ApprovalSubject[] | virtual | - | 1835 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityId,venueId -> Venue(universityId,id); delete=Cascade; universityId,bookedByMembershipId -> UniversityMembership(universityId,id); delete=Restrict.

Enum dependencies: BookingStatus.

Implementation navigation: `apps/api/src/core/state-machine.service.ts`; `apps/api/src/modules/03-events/feasibility.service.ts`; `apps/api/src/modules/04-governance/governance.service.ts`; `apps/api/src/modules/07-logistics/venue.service.ts`; `apps/api/src/modules/10-liveops/live-ops.service.ts`; `apps/api/src/modules/10-liveops/readiness.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-059: ResourceCategory

Domain: VENUE AND RESOURCE MANAGEMENT. Physical table: `resource_categories`. Schema evidence: `packages/db/prisma/schema.prisma:1845-1861`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, code; universityId, id. Indexes: universityId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1846 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1847 |
| name | String | name | @db.VarChar(100) | 1848 |
| code | String | code | @db.VarChar(50) | 1849 |
| description | String? | description | @db.Text | 1850 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1851 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1852 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1854 |
| resources | Resource[] | virtual | - | 1855 |

Owning foreign keys: universityId -> University(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/07-logistics/resource.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-060: Resource

Domain: VENUE AND RESOURCE MANAGEMENT. Physical table: `resources`. Schema evidence: `packages/db/prisma/schema.prisma:1863-1890`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: assetTag; universityId, id. Indexes: universityId; campusId; categoryId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1864 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1865 |
| campusId | String | campus_id | @map("campus_id") @db.Uuid | 1866 |
| categoryId | String | category_id | @map("category_id") @db.Uuid | 1867 |
| name | String | name | @db.VarChar(255) | 1868 |
| assetTag | String | asset_tag | @unique @map("asset_tag") @db.VarChar(100) | 1869 |
| serialNumber | String? | serial_number | @map("serial_number") @db.VarChar(100) | 1870 |
| quantity | Int | quantity | @default(1) | 1871 |
| location | String? | location | @db.VarChar(255) | 1872 |
| maintenanceQuantity | Int | maintenance_quantity | @default(0) @map("maintenance_quantity") | 1873 |
| isBookable | Boolean | is_bookable | @default(true) @map("is_bookable") | 1874 |
| status | ResourceStatus | status | @default(AVAILABLE) | 1875 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1876 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1877 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1879 |
| campus | Campus | virtual | @relation(fields: [universityId, campusId], references: [universityId, id], onDelete: Cascade) | 1880 |
| category | ResourceCategory | virtual | @relation(fields: [universityId, categoryId], references: [universityId, id], onDelete: Restrict) | 1881 |
| bookings | ResourceBooking[] | virtual | - | 1882 |
| movements | ResourceInventoryMovement[] | virtual | - | 1883 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,campusId -> Campus(universityId,id); delete=Cascade; universityId,categoryId -> ResourceCategory(universityId,id); delete=Restrict.

Enum dependencies: ResourceStatus.

Implementation navigation: `apps/api/src/modules/04-governance/governance.service.ts`; `apps/api/src/modules/07-logistics/resource.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-061: ResourceBooking

Domain: VENUE AND RESOURCE MANAGEMENT. Physical table: `resource_bookings`. Schema evidence: `packages/db/prisma/schema.prisma:1892-1921`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, id. Indexes: universityId; eventId; resourceId; resourceId, startTime, endTime.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1893 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1894 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 1895 |
| resourceId | String | resource_id | @map("resource_id") @db.Uuid | 1896 |
| bookedByMembershipId | String | booked_by_membership_id | @map("booked_by_membership_id") @db.Uuid | 1897 |
| quantity | Int | quantity | @default(1) | 1898 |
| checkedOutQuantity | Int | checked_out_quantity | @default(0) @map("checked_out_quantity") | 1899 |
| returnedQuantity | Int | returned_quantity | @default(0) @map("returned_quantity") | 1900 |
| startTime | DateTime | start_time | @map("start_time") | 1901 |
| endTime | DateTime | end_time | @map("end_time") | 1902 |
| status | BookingStatus | status | @default(PENDING) | 1903 |
| purpose | String? | purpose | @db.VarChar(255) | 1904 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1905 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 1906 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 1908 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 1909 |
| resource | Resource | virtual | @relation(fields: [universityId, resourceId], references: [universityId, id], onDelete: Cascade) | 1910 |
| bookedBy | UniversityMembership | virtual | @relation(fields: [universityId, bookedByMembershipId], references: [universityId, id], onDelete: Restrict) | 1911 |
| approvalSubjects | ApprovalSubject[] | virtual | - | 1912 |
| movements | ResourceInventoryMovement[] | virtual | - | 1913 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityId,resourceId -> Resource(universityId,id); delete=Cascade; universityId,bookedByMembershipId -> UniversityMembership(universityId,id); delete=Restrict.

Enum dependencies: BookingStatus.

Implementation navigation: `apps/api/src/core/state-machine.service.ts`; `apps/api/src/modules/04-governance/governance.service.ts`; `apps/api/src/modules/07-logistics/resource.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-062: ResourceInventoryMovement

Domain: VENUE AND RESOURCE MANAGEMENT. Physical table: `resource_inventory_movements`. Schema evidence: `packages/db/prisma/schema.prisma:1923-1943`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `resource_inventory_movement_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: resourceId; bookingId; handledByMembershipId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1924 |
| resourceId | String | resource_id | @map("resource_id") @db.Uuid | 1925 |
| bookingId | String? | booking_id | @map("booking_id") @db.Uuid | 1926 |
| movementType | InventoryMovementType | movement_type | @map("movement_type") | 1927 |
| quantity | Int | quantity | - | 1928 |
| fromLocation | String? | from_location | @map("from_location") @db.VarChar(255) | 1929 |
| toLocation | String? | to_location | @map("to_location") @db.VarChar(255) | 1930 |
| handledByMembershipId | String | handled_by_membership_id | @map("handled_by_membership_id") @db.Uuid | 1931 |
| notes | String? | notes | @db.Text | 1932 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 1933 |
| resource | Resource | virtual | @relation(fields: [resourceId], references: [id], onDelete: Cascade) | 1935 |
| booking | ResourceBooking? | virtual | @relation(fields: [bookingId], references: [id], onDelete: SetNull) | 1936 |
| handledBy | UniversityMembership | virtual | @relation(fields: [handledByMembershipId], references: [id], onDelete: Restrict) | 1937 |

Owning foreign keys: resourceId -> Resource(id); delete=Cascade; bookingId -> ResourceBooking(id); delete=SetNull; handledByMembershipId -> UniversityMembership(id); delete=Restrict.

Enum dependencies: InventoryMovementType.

Implementation navigation: `apps/api/src/modules/07-logistics/resource.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-063: RegistrationForm

Domain: REGISTRATION AND ATTENDANCE. Physical table: `registration_forms`. Schema evidence: `packages/db/prisma/schema.prisma:1995-2021`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, id. Indexes: universityId; eventId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 1996 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 1997 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 1998 |
| title | String | title | @db.VarChar(255) | 1999 |
| description | String? | description | @db.Text | 2000 |
| isPublished | Boolean | is_published | @default(true) @map("is_published") | 2001 |
| openAt | DateTime | open_at | @map("open_at") | 2002 |
| closeAt | DateTime | close_at | @map("close_at") | 2003 |
| maxRegistrations | Int? | max_registrations | @map("max_registrations") | 2004 |
| isGroupRegistrationAllowed | Boolean | is_group_registration_allowed | @default(false) @map("is_group_registration_allowed") | 2005 |
| minGroupSize | Int | min_group_size | @default(1) @map("min_group_size") | 2006 |
| maxGroupSize | Int | max_group_size | @default(1) @map("max_group_size") | 2007 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2008 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2009 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2011 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 2012 |
| questions | RegistrationQuestion[] | virtual | - | 2013 |
| registrations | Registration[] | virtual | - | 2014 |
| waitlistEntries | WaitlistEntry[] | virtual | - | 2015 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/08-registration/registration.service.ts`; `apps/api/src/modules/08-registration/waitlist.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-064: RegistrationQuestion

Domain: REGISTRATION AND ATTENDANCE. Physical table: `registration_questions`. Schema evidence: `packages/db/prisma/schema.prisma:2023-2039`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `registration_question_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: registrationFormId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2024 |
| registrationFormId | String | registration_form_id | @map("registration_form_id") @db.Uuid | 2025 |
| questionText | String | question_text | @map("question_text") @db.Text | 2026 |
| questionType | QuestionType | question_type | @default(TEXT) @map("question_type") | 2027 |
| isRequired | Boolean | is_required | @default(true) @map("is_required") | 2028 |
| sequenceOrder | Int | sequence_order | @default(0) @map("sequence_order") | 2029 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2030 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2031 |
| form | RegistrationForm | virtual | @relation(fields: [registrationFormId], references: [id], onDelete: Cascade) | 2033 |
| options | RegistrationOption[] | virtual | - | 2034 |
| answers | RegistrationAnswer[] | virtual | - | 2035 |

Owning foreign keys: registrationFormId -> RegistrationForm(id); delete=Cascade.

Enum dependencies: QuestionType.

Implementation navigation: `apps/api/src/modules/08-registration/registration.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-065: RegistrationOption

Domain: REGISTRATION AND ATTENDANCE. Physical table: `registration_options`. Schema evidence: `packages/db/prisma/schema.prisma:2041-2053`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `registration_option_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: registrationQuestionId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2042 |
| registrationQuestionId | String | registration_question_id | @map("registration_question_id") @db.Uuid | 2043 |
| optionLabel | String | option_label | @map("option_label") @db.VarChar(255) | 2044 |
| optionValue | String | option_value | @map("option_value") @db.VarChar(255) | 2045 |
| sequenceOrder | Int | sequence_order | @default(0) @map("sequence_order") | 2046 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2047 |
| question | RegistrationQuestion | virtual | @relation(fields: [registrationQuestionId], references: [id], onDelete: Cascade) | 2049 |

Owning foreign keys: registrationQuestionId -> RegistrationQuestion(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/08-registration/registration.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-066: Registration

Domain: REGISTRATION AND ATTENDANCE. Physical table: `registrations`. Schema evidence: `packages/db/prisma/schema.prisma:2055-2087`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: registrationNumber; universityId, id. Indexes: universityId; eventId; userId; universityMembershipId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2056 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2057 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 2058 |
| userId | String? | user_id | @map("user_id") @db.Uuid | 2059 |
| universityMembershipId | String? | university_membership_id | @map("university_membership_id") @db.Uuid | 2060 |
| registrationFormId | String? | registration_form_id | @map("registration_form_id") @db.Uuid | 2061 |
| registrationNumber | String | registration_number | @unique @map("registration_number") @db.VarChar(100) | 2062 |
| status | RegistrationStatus | status | @default(CONFIRMED) | 2063 |
| qrCode | String? | qr_code | @map("qr_code") @db.Text | 2064 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2065 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2066 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2068 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 2069 |
| user | User? | virtual | @relation(fields: [userId], references: [id], onDelete: SetNull) | 2070 |
| membership | UniversityMembership? | virtual | @relation(fields: [universityId, universityMembershipId], references: [universityId, id], onDelete: SetNull) | 2071 |
| form | RegistrationForm? | virtual | @relation(fields: [universityId, registrationFormId], references: [universityId, id], onDelete: SetNull) | 2072 |
| answers | RegistrationAnswer[] | virtual | - | 2074 |
| tickets | Ticket[] | virtual | - | 2075 |
| waitlistEntries | WaitlistEntry[] | virtual | - | 2076 |
| attendanceRecords | AttendanceRecord[] | virtual | - | 2077 |
| groupMembership | RegistrationGroupMember? | virtual | - | 2078 |
| submissions | Submission[] | virtual | - | 2079 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; userId -> User(id); delete=SetNull; universityId,universityMembershipId -> UniversityMembership(universityId,id); delete=SetNull; universityId,registrationFormId -> RegistrationForm(universityId,id); delete=SetNull.

Enum dependencies: RegistrationStatus.

Implementation navigation: `apps/api/src/core/state-machine.service.ts`; `apps/api/src/modules/03-events/benchmarks.service.ts`; `apps/api/src/modules/04-dashboard/dashboard.service.ts`; `apps/api/src/modules/08-registration/attendance.service.ts`; `apps/api/src/modules/08-registration/registration.service.ts`; `apps/api/src/modules/08-registration/ticket.service.ts`; `apps/api/src/modules/08-registration/waitlist.service.ts`; `apps/api/src/modules/09-comms/audience.resolver.ts`; `apps/api/src/modules/10-liveops/readiness.service.ts`; `apps/api/src/modules/11-judging/results.service.ts`; `apps/api/src/modules/11-judging/scoring.service.ts`; `apps/api/src/modules/11-judging/submission.service.ts`; `apps/api/src/modules/12-post-event/certificate-eligibility.service.ts`; `apps/api/src/modules/12-post-event/event-metrics.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-067: RegistrationAnswer

Domain: REGISTRATION AND ATTENDANCE. Physical table: `registration_answers`. Schema evidence: `packages/db/prisma/schema.prisma:2089-2104`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `registration_answer_owner_insert`, `registration_answer_owner_read`.

Primary key: ['id']. Unique constraints: registrationId, registrationQuestionId. Indexes: registrationId; registrationQuestionId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2090 |
| registrationId | String | registration_id | @map("registration_id") @db.Uuid | 2091 |
| registrationQuestionId | String | registration_question_id | @map("registration_question_id") @db.Uuid | 2092 |
| answerText | String? | answer_text | @map("answer_text") @db.Text | 2093 |
| answerJson | Json? | answer_json | @map("answer_json") | 2094 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2095 |
| registration | Registration | virtual | @relation(fields: [registrationId], references: [id], onDelete: Cascade) | 2097 |
| question | RegistrationQuestion | virtual | @relation(fields: [registrationQuestionId], references: [id], onDelete: Cascade) | 2098 |

Owning foreign keys: registrationId -> Registration(id); delete=Cascade; registrationQuestionId -> RegistrationQuestion(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: No direct delegate reference located in API source; schema-only capability needs follow-up.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-068: Ticket

Domain: REGISTRATION AND ATTENDANCE. Physical table: `tickets`. Schema evidence: `packages/db/prisma/schema.prisma:2106-2123`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `ticket_tenant`.

Primary key: ['id']. Unique constraints: ticketCode. Indexes: registrationId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2107 |
| registrationId | String | registration_id | @map("registration_id") @db.Uuid | 2108 |
| ticketCode | String | ticket_code | @unique @map("ticket_code") @db.VarChar(100) | 2109 |
| ticketTier | String | ticket_tier | @default("GENERAL") @map("ticket_tier") @db.VarChar(50) | 2110 |
| pricePaise | BigInt | price_paise | @default(0) @map("price_paise") | 2111 |
| status | TicketStatus | status | @default(ACTIVE) | 2112 |
| qrCodeUrl | String? | qr_code_url | @map("qr_code_url") @db.Text | 2113 |
| checkedInAt | DateTime? | checked_in_at | @map("checked_in_at") | 2114 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2115 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2116 |
| registration | Registration | virtual | @relation(fields: [registrationId], references: [id], onDelete: Cascade) | 2118 |
| attendanceRecords | AttendanceRecord[] | virtual | - | 2119 |

Owning foreign keys: registrationId -> Registration(id); delete=Cascade.

Enum dependencies: TicketStatus.

Implementation navigation: `apps/api/src/core/state-machine.service.ts`; `apps/api/src/modules/08-registration/attendance.service.ts`; `apps/api/src/modules/08-registration/ticket.service.ts`; `apps/api/src/modules/08-registration/waitlist.service.ts`.

Integrity review: Monetary/count BigInt values require safe JSON serialization. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-069: WaitlistEntry

Domain: REGISTRATION AND ATTENDANCE. Physical table: `waitlist_entries`. Schema evidence: `packages/db/prisma/schema.prisma:2125-2154`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; eventId; userId; registrationId; registrationFormId; status.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2126 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2127 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 2128 |
| userId | String? | user_id | @map("user_id") @db.Uuid | 2129 |
| universityMembershipId | String? | university_membership_id | @map("university_membership_id") @db.Uuid | 2130 |
| registrationId | String? | registration_id | @map("registration_id") @db.Uuid | 2131 |
| registrationFormId | String? | registration_form_id | @map("registration_form_id") @db.Uuid | 2132 |
| position | Int | position | - | 2133 |
| status | WaitlistStatus | status | @default(WAITING) | 2134 |
| offeredAt | DateTime? | offered_at | @map("offered_at") | 2135 |
| expiresAt | DateTime? | expires_at | @map("expires_at") | 2136 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2137 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2138 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2140 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 2141 |
| user | User? | virtual | @relation(fields: [userId], references: [id], onDelete: SetNull) | 2142 |
| membership | UniversityMembership? | virtual | @relation(fields: [universityId, universityMembershipId], references: [universityId, id], onDelete: SetNull) | 2143 |
| registration | Registration? | virtual | @relation(fields: [registrationId], references: [id], onDelete: SetNull) | 2144 |
| form | RegistrationForm? | virtual | @relation(fields: [universityId, registrationFormId], references: [universityId, id], onDelete: SetNull) | 2145 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; userId -> User(id); delete=SetNull; universityId,universityMembershipId -> UniversityMembership(universityId,id); delete=SetNull; registrationId -> Registration(id); delete=SetNull; universityId,registrationFormId -> RegistrationForm(universityId,id); delete=SetNull.

Enum dependencies: WaitlistStatus.

Implementation navigation: `apps/api/src/core/state-machine.service.ts`; `apps/api/src/modules/08-registration/registration.service.ts`; `apps/api/src/modules/08-registration/waitlist.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-070: AttendanceRecord

Domain: REGISTRATION AND ATTENDANCE. Physical table: `attendance_records`. Schema evidence: `packages/db/prisma/schema.prisma:2156-2191`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; eventId; eventSessionId; registrationId; ticketId; participantUserId; status.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2157 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2158 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 2159 |
| eventSessionId | String? | event_session_id | @map("event_session_id") @db.Uuid | 2160 |
| registrationId | String? | registration_id | @map("registration_id") @db.Uuid | 2161 |
| ticketId | String? | ticket_id | @map("ticket_id") @db.Uuid | 2162 |
| participantUserId | String? | participant_user_id | @map("participant_user_id") @db.Uuid | 2163 |
| checkedInByMembershipId | String | checked_in_by_membership_id | @map("checked_in_by_membership_id") @db.Uuid | 2164 |
| checkInTime | DateTime | check_in_time | @default(now()) @map("check_in_time") | 2165 |
| checkInMethod | CheckInMethod | check_in_method | @default(QR_SCAN) @map("check_in_method") | 2166 |
| status | AttendanceStatus | status | @default(ACTIVE) @map("status") | 2167 |
| locationNotes | String? | location_notes | @map("location_notes") @db.VarChar(255) | 2168 |
| invalidatedAt | DateTime? | invalidated_at | @map("invalidated_at") | 2169 |
| invalidationReason | String? | invalidation_reason | @map("invalidation_reason") @db.VarChar(255) | 2170 |
| invalidatedByMembershipId | String? | invalidated_by_membership_id | @map("invalidated_by_membership_id") @db.Uuid | 2171 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2172 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2174 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 2175 |
| eventSession | EventSession? | virtual | @relation(fields: [eventSessionId], references: [id], onDelete: SetNull) | 2176 |
| registration | Registration? | virtual | @relation(fields: [universityId, registrationId], references: [universityId, id], onDelete: SetNull) | 2177 |
| ticket | Ticket? | virtual | @relation(fields: [ticketId], references: [id], onDelete: SetNull) | 2178 |
| participant | User? | virtual | @relation(fields: [participantUserId], references: [id], onDelete: SetNull) | 2179 |
| checkedInBy | UniversityMembership | virtual | @relation("AttendanceChecker", fields: [universityId, checkedInByMembershipId], references: [universityId, id], onDelete: Restrict) | 2180 |
| invalidatedBy | UniversityMembership? | virtual | @relation("AttendanceInvalidator", fields: [universityId, invalidatedByMembershipId], references: [universityId, id], onDelete: SetNull) | 2181 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; eventSessionId -> EventSession(id); delete=SetNull; universityId,registrationId -> Registration(universityId,id); delete=SetNull; ticketId -> Ticket(id); delete=SetNull; participantUserId -> User(id); delete=SetNull; universityId,checkedInByMembershipId -> UniversityMembership(universityId,id); delete=Restrict; universityId,invalidatedByMembershipId -> UniversityMembership(universityId,id); delete=SetNull.

Enum dependencies: AttendanceStatus, CheckInMethod.

Implementation navigation: `apps/api/src/modules/03-events/benchmarks.service.ts`; `apps/api/src/modules/08-registration/attendance.service.ts`; `apps/api/src/modules/10-liveops/readiness.service.ts`; `apps/api/src/modules/12-post-event/certificate-eligibility.service.ts`; `apps/api/src/modules/12-post-event/event-metrics.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-071: RegistrationGroup

Domain: REGISTRATION AND ATTENDANCE. Physical table: `registration_groups`. Schema evidence: `packages/db/prisma/schema.prisma:2193-2213`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: joinCode; universityId, id. Indexes: universityId; eventId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2194 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2195 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 2196 |
| name | String | name | @db.VarChar(255) | 2197 |
| joinCode | String | join_code | @unique @map("join_code") @db.VarChar(50) | 2198 |
| leaderMembershipId | String? | leader_membership_id | @map("leader_membership_id") @db.Uuid | 2199 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2200 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2201 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2203 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 2204 |
| leader | UniversityMembership? | virtual | @relation("GroupLeader", fields: [universityId, leaderMembershipId], references: [universityId, id], onDelete: SetNull) | 2205 |
| members | RegistrationGroupMember[] | virtual | - | 2206 |
| submissions | Submission[] | virtual | - | 2207 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityId,leaderMembershipId -> UniversityMembership(universityId,id); delete=SetNull.

Enum dependencies: none.

Implementation navigation: No direct delegate reference located in API source; schema-only capability needs follow-up.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-072: RegistrationGroupMember

Domain: REGISTRATION AND ATTENDANCE. Physical table: `registration_group_members`. Schema evidence: `packages/db/prisma/schema.prisma:2215-2227`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `registration_group_member_owner`.

Primary key: ['id']. Unique constraints: registrationId. Indexes: registrationGroupId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2216 |
| registrationGroupId | String | registration_group_id | @map("registration_group_id") @db.Uuid | 2217 |
| registrationId | String | registration_id | @unique @map("registration_id") @db.Uuid | 2218 |
| role | String | role | @default("MEMBER") @db.VarChar(50) | 2219 |
| joinedAt | DateTime | joined_at | @default(now()) @map("joined_at") | 2220 |
| group | RegistrationGroup | virtual | @relation(fields: [registrationGroupId], references: [id], onDelete: Cascade) | 2222 |
| registration | Registration | virtual | @relation(fields: [registrationId], references: [id], onDelete: Cascade) | 2223 |

Owning foreign keys: registrationGroupId -> RegistrationGroup(id); delete=Cascade; registrationId -> Registration(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: No direct delegate reference located in API source; schema-only capability needs follow-up.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-073: Announcement

Domain: COMMUNICATION AND NOTIFICATIONS. Physical table: `announcements`. Schema evidence: `packages/db/prisma/schema.prisma:2276-2300`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; eventId; targetAudience.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2277 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2278 |
| eventId | String? | event_id | @map("event_id") @db.Uuid | 2279 |
| templateId | String? | template_id | @map("template_id") @db.Uuid | 2280 |
| title | String | title | @db.VarChar(255) | 2281 |
| content | String | content | @db.Text | 2282 |
| targetAudience | AnnouncementAudience | target_audience | @default(ALL) @map("target_audience") | 2283 |
| priority | AnnouncementPriority | priority | @default(NORMAL) | 2284 |
| publishedAt | DateTime? | published_at | @map("published_at") | 2285 |
| createdByMembershipId | String | created_by_membership_id | @map("created_by_membership_id") @db.Uuid | 2286 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2287 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2288 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2290 |
| event | Event? | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: SetNull) | 2291 |
| template | MessageTemplate? | virtual | @relation(fields: [universityId, templateId], references: [universityId, id], onDelete: SetNull) | 2292 |
| author | UniversityMembership | virtual | @relation("AnnouncementAuthor", fields: [universityId, createdByMembershipId], references: [universityId, id], onDelete: Restrict) | 2293 |
| deliveries | AnnouncementDelivery[] | virtual | - | 2294 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=SetNull; universityId,templateId -> MessageTemplate(universityId,id); delete=SetNull; universityId,createdByMembershipId -> UniversityMembership(universityId,id); delete=Restrict.

Enum dependencies: AnnouncementAudience, AnnouncementPriority.

Implementation navigation: `apps/api/src/modules/09-comms/announcement.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-074: AnnouncementDelivery

Domain: COMMUNICATION AND NOTIFICATIONS. Physical table: `announcement_deliveries`. Schema evidence: `packages/db/prisma/schema.prisma:2302-2323`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `announcement_delivery_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: announcementId; recipientUserId; channel, status.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2303 |
| announcementId | String | announcement_id | @map("announcement_id") @db.Uuid | 2304 |
| recipientUserId | String | recipient_user_id | @map("recipient_user_id") @db.Uuid | 2305 |
| channel | DeliveryChannel | channel | @default(IN_APP) | 2306 |
| status | DeliveryStatus | status | @default(PENDING) | 2307 |
| retryCount | Int | retry_count | @default(0) @map("retry_count") | 2308 |
| sentAt | DateTime? | sent_at | @map("sent_at") | 2309 |
| deliveredAt | DateTime? | delivered_at | @map("delivered_at") | 2310 |
| failedAt | DateTime? | failed_at | @map("failed_at") | 2311 |
| errorMessage | String? | error_message | @map("error_message") @db.Text | 2312 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2313 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2314 |
| announcement | Announcement | virtual | @relation(fields: [announcementId], references: [id], onDelete: Cascade) | 2316 |
| recipient | User | virtual | @relation(fields: [recipientUserId], references: [id], onDelete: Cascade) | 2317 |

Owning foreign keys: announcementId -> Announcement(id); delete=Cascade; recipientUserId -> User(id); delete=Cascade.

Enum dependencies: DeliveryChannel, DeliveryStatus.

Implementation navigation: `apps/api/src/modules/09-comms/announcement.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-075: Notification

Domain: COMMUNICATION AND NOTIFICATIONS. Physical table: `notifications`. Schema evidence: `packages/db/prisma/schema.prisma:2325-2342`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `notification_recipient_delete`, `notification_recipient_select`, `notification_recipient_update`, `notification_tenant_insert`.

Primary key: ['id']. Unique constraints: none declared. Indexes: userId; isRead.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2326 |
| userId | String | user_id | @map("user_id") @db.Uuid | 2327 |
| title | String | title | @db.VarChar(255) | 2328 |
| message | String | message | @db.Text | 2329 |
| notificationType | NotificationType | notification_type | @default(GENERAL) @map("notification_type") | 2330 |
| actionUrl | String? | action_url | @map("action_url") @db.VarChar(500) | 2331 |
| metadata | Json? | metadata | - | 2332 |
| isRead | Boolean | is_read | @default(false) @map("is_read") | 2333 |
| readAt | DateTime? | read_at | @map("read_at") | 2334 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2335 |
| user | User | virtual | @relation(fields: [userId], references: [id], onDelete: Cascade) | 2337 |

Owning foreign keys: userId -> User(id); delete=Cascade.

Enum dependencies: NotificationType.

Implementation navigation: `apps/api/src/modules/09-comms/announcement.service.ts`; `apps/api/src/modules/09-comms/notification-stream.routes.ts`; `apps/api/src/modules/09-comms/notification.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-076: NotificationPreference

Domain: COMMUNICATION AND NOTIFICATIONS. Physical table: `notification_preferences`. Schema evidence: `packages/db/prisma/schema.prisma:2344-2359`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `notification_preference_select`, `notification_preference_write`.

Primary key: ['id']. Unique constraints: userId, channel. Indexes: userId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2345 |
| userId | String | user_id | @map("user_id") @db.Uuid | 2346 |
| channel | DeliveryChannel | channel | - | 2347 |
| eventReminders | Boolean | event_reminders | @default(true) @map("event_reminders") | 2348 |
| taskUpdates | Boolean | task_updates | @default(true) @map("task_updates") | 2349 |
| approvalRequests | Boolean | approval_requests | @default(true) @map("approval_requests") | 2350 |
| generalAnnouncements | Boolean | general_announcements | @default(true) @map("general_announcements") | 2351 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2352 |
| user | User | virtual | @relation(fields: [userId], references: [id], onDelete: Cascade) | 2354 |

Owning foreign keys: userId -> User(id); delete=Cascade.

Enum dependencies: DeliveryChannel.

Implementation navigation: `apps/api/src/modules/09-comms/announcement.service.ts`; `apps/api/src/modules/09-comms/notification.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-077: MessageTemplate

Domain: COMMUNICATION AND NOTIFICATIONS. Physical table: `message_templates`. Schema evidence: `packages/db/prisma/schema.prisma:2361-2379`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, templateKey; universityId, id. Indexes: universityId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2362 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2363 |
| templateKey | String | template_key | @map("template_key") @db.VarChar(100) | 2364 |
| title | String | title | @db.VarChar(255) | 2365 |
| body | String | body | @db.Text | 2366 |
| channel | DeliveryChannel | channel | @default(IN_APP) | 2367 |
| variables | Json? | variables | - | 2368 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2369 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2370 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2372 |
| announcements | Announcement[] | virtual | - | 2373 |

Owning foreign keys: universityId -> University(id); delete=Cascade.

Enum dependencies: DeliveryChannel.

Implementation navigation: `apps/api/src/modules/09-comms/announcement.service.ts`; `apps/api/src/modules/09-comms/message-template.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-078: EventReadinessChecklist

Domain: LIVE EVENT OPERATIONS. Physical table: `event_readiness_checklists`. Schema evidence: `packages/db/prisma/schema.prisma:2417-2433`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; eventId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2418 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2419 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 2420 |
| name | String | name | @db.VarChar(255) | 2421 |
| status | ReadinessStatus | status | @default(IN_PROGRESS) | 2422 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2423 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2424 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2426 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 2427 |
| items | EventReadinessItem[] | virtual | - | 2428 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade.

Enum dependencies: ReadinessStatus.

Implementation navigation: `apps/api/src/modules/10-liveops/readiness.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-079: EventReadinessItem

Domain: LIVE EVENT OPERATIONS. Physical table: `event_readiness_items`. Schema evidence: `packages/db/prisma/schema.prisma:2435-2454`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `event_readiness_items_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: checklistId; verifiedByMembershipId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2436 |
| checklistId | String | checklist_id | @map("checklist_id") @db.Uuid | 2437 |
| title | String | title | @db.VarChar(255) | 2438 |
| description | String? | description | @db.Text | 2439 |
| category | String? | category | @db.VarChar(100) | 2440 |
| isMandatory | Boolean | is_mandatory | @default(true) @map("is_mandatory") | 2441 |
| isCompleted | Boolean | is_completed | @default(false) @map("is_completed") | 2442 |
| verifiedByMembershipId | String? | verified_by_membership_id | @map("verified_by_membership_id") @db.Uuid | 2443 |
| verifiedAt | DateTime? | verified_at | @map("verified_at") | 2444 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2445 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2446 |
| checklist | EventReadinessChecklist | virtual | @relation(fields: [checklistId], references: [id], onDelete: Cascade) | 2448 |
| verifiedBy | UniversityMembership? | virtual | @relation(fields: [verifiedByMembershipId], references: [id], onDelete: SetNull) | 2449 |

Owning foreign keys: checklistId -> EventReadinessChecklist(id); delete=Cascade; verifiedByMembershipId -> UniversityMembership(id); delete=SetNull.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/10-liveops/readiness.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-080: Incident

Domain: LIVE EVENT OPERATIONS. Physical table: `incidents`. Schema evidence: `packages/db/prisma/schema.prisma:2456-2480`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; eventId; reportedByMembershipId; severity; status.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2457 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2458 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 2459 |
| reportedByMembershipId | String | reported_by_membership_id | @map("reported_by_membership_id") @db.Uuid | 2460 |
| title | String | title | @db.VarChar(255) | 2461 |
| description | String | description | @db.Text | 2462 |
| severity | IncidentSeverity | severity | @default(MEDIUM) | 2463 |
| status | IncidentStatus | status | @default(OPEN) | 2464 |
| resolvedAt | DateTime? | resolved_at | @map("resolved_at") | 2465 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2466 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2467 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2469 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 2470 |
| reporter | UniversityMembership | virtual | @relation("IncidentReporter", fields: [universityId, reportedByMembershipId], references: [universityId, id], onDelete: Restrict) | 2471 |
| updates | IncidentUpdate[] | virtual | - | 2472 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityId,reportedByMembershipId -> UniversityMembership(universityId,id); delete=Restrict.

Enum dependencies: IncidentSeverity, IncidentStatus.

Implementation navigation: `apps/api/src/core/state-machine.service.ts`; `apps/api/src/modules/10-liveops/incident.service.ts`; `apps/api/src/modules/10-liveops/readiness.service.ts`; `apps/api/src/modules/12-post-event/event-metrics.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-081: IncidentUpdate

Domain: LIVE EVENT OPERATIONS. Physical table: `incident_updates`. Schema evidence: `packages/db/prisma/schema.prisma:2482-2497`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `incident_updates_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: incidentId; updatedByMembershipId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2483 |
| incidentId | String | incident_id | @map("incident_id") @db.Uuid | 2484 |
| updatedByMembershipId | String | updated_by_membership_id | @map("updated_by_membership_id") @db.Uuid | 2485 |
| updateNotes | String | update_notes | @map("update_notes") @db.Text | 2486 |
| previousStatus | IncidentStatus? | previous_status | @map("previous_status") | 2487 |
| newStatus | IncidentStatus | new_status | @map("new_status") | 2488 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2489 |
| incident | Incident | virtual | @relation(fields: [incidentId], references: [id], onDelete: Cascade) | 2491 |
| updatedBy | UniversityMembership | virtual | @relation("IncidentUpdater", fields: [updatedByMembershipId], references: [id], onDelete: Restrict) | 2492 |

Owning foreign keys: incidentId -> Incident(id); delete=Cascade; updatedByMembershipId -> UniversityMembership(id); delete=Restrict.

Enum dependencies: IncidentStatus.

Implementation navigation: `apps/api/src/modules/10-liveops/incident.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-082: EventStatusUpdate

Domain: LIVE EVENT OPERATIONS. Physical table: `event_status_updates`. Schema evidence: `packages/db/prisma/schema.prisma:2499-2517`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; eventId; createdAt.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2500 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2501 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 2502 |
| authorMembershipId | String | author_membership_id | @map("author_membership_id") @db.Uuid | 2503 |
| title | String | title | @db.VarChar(255) | 2504 |
| message | String | message | @db.Text | 2505 |
| updateType | LiveUpdateType | update_type | @default(GENERAL) @map("update_type") | 2506 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2507 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2509 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 2510 |
| author | UniversityMembership | virtual | @relation("StatusUpdateAuthor", fields: [universityId, authorMembershipId], references: [universityId, id], onDelete: Restrict) | 2511 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityId,authorMembershipId -> UniversityMembership(universityId,id); delete=Restrict.

Enum dependencies: LiveUpdateType.

Implementation navigation: `apps/api/src/modules/10-liveops/event-status-update.service.ts`; `apps/api/src/modules/11-judging/results.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-083: JudgingRubric

Domain: JUDGING AND RESULTS. Physical table: `judging_rubrics`. Schema evidence: `packages/db/prisma/schema.prisma:2531-2552`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, id. Indexes: universityId; eventId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2532 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2533 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 2534 |
| name | String | name | @db.VarChar(255) | 2535 |
| description | String? | description | @db.Text | 2536 |
| maxScore | Float | max_score | @default(100.0) @map("max_score") | 2537 |
| isActive | Boolean | is_active | @default(true) @map("is_active") | 2538 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2539 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2540 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2542 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 2543 |
| criteria | RubricCriterion[] | virtual | - | 2544 |
| assignments | JudgeAssignment[] | virtual | - | 2545 |
| scores | Score[] | virtual | - | 2546 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/11-judging/judge-assignment.service.ts`; `apps/api/src/modules/11-judging/judging-rubric.service.ts`; `apps/api/src/modules/11-judging/results.service.ts`; `apps/api/src/modules/11-judging/scoring.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-084: RubricCriterion

Domain: JUDGING AND RESULTS. Physical table: `rubric_criteria`. Schema evidence: `packages/db/prisma/schema.prisma:2554-2570`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `rubric_criteria_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: rubricId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2555 |
| rubricId | String | rubric_id | @map("rubric_id") @db.Uuid | 2556 |
| name | String | name | @db.VarChar(255) | 2557 |
| description | String? | description | @db.Text | 2558 |
| maxPoints | Float | max_points | @map("max_points") | 2559 |
| weight | Float | weight | @default(1.0) | 2560 |
| sequenceOrder | Int | sequence_order | @default(0) @map("sequence_order") | 2561 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2562 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2563 |
| rubric | JudgingRubric | virtual | @relation(fields: [rubricId], references: [id], onDelete: Cascade) | 2565 |
| scoreItems | ScoreItem[] | virtual | - | 2566 |

Owning foreign keys: rubricId -> JudgingRubric(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/11-judging/judging-rubric.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-085: JudgeAssignment

Domain: JUDGING AND RESULTS. Physical table: `judge_assignments`. Schema evidence: `packages/db/prisma/schema.prisma:2572-2594`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: eventId, judgeMembershipId. Indexes: universityId; eventId; judgeMembershipId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2573 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2574 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 2575 |
| judgeMembershipId | String | judge_membership_id | @map("judge_membership_id") @db.Uuid | 2576 |
| rubricId | String? | rubric_id | @map("rubric_id") @db.Uuid | 2577 |
| trackOrCategory | String? | track_or_category | @map("track_or_category") @db.VarChar(100) | 2578 |
| status | CommonStatus | status | @default(ACTIVE) | 2579 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2580 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2581 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2583 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 2584 |
| judge | UniversityMembership | virtual | @relation(fields: [universityId, judgeMembershipId], references: [universityId, id], onDelete: Cascade) | 2585 |
| rubric | JudgingRubric? | virtual | @relation(fields: [universityId, rubricId], references: [universityId, id], onDelete: SetNull) | 2586 |
| scores | Score[] | virtual | - | 2587 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityId,judgeMembershipId -> UniversityMembership(universityId,id); delete=Cascade; universityId,rubricId -> JudgingRubric(universityId,id); delete=SetNull.

Enum dependencies: CommonStatus.

Implementation navigation: `apps/api/src/modules/11-judging/judge-assignment.service.ts`; `apps/api/src/modules/11-judging/judging.routes.ts`; `apps/api/src/modules/11-judging/results.service.ts`; `apps/api/src/modules/11-judging/scoring.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-086: Submission

Domain: JUDGING AND RESULTS. Physical table: `submissions`. Schema evidence: `packages/db/prisma/schema.prisma:2596-2630`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, id. Indexes: universityId; eventId; registrationId; teamId; registrationGroupId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2597 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2598 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 2599 |
| registrationId | String? | registration_id | @map("registration_id") @db.Uuid | 2600 |
| teamId | String? | team_id | @map("team_id") @db.Uuid | 2601 |
| registrationGroupId | String? | registration_group_id | @map("registration_group_id") @db.Uuid | 2602 |
| title | String | title | @db.VarChar(255) | 2603 |
| abstract | String? | abstract | @db.Text | 2604 |
| repositoryUrl | String? | repository_url | @map("repository_url") @db.VarChar(500) | 2605 |
| liveDemoUrl | String? | live_demo_url | @map("live_demo_url") @db.VarChar(500) | 2606 |
| videoUrl | String? | video_url | @map("video_url") @db.VarChar(500) | 2607 |
| status | SubmissionStatus | status | @default(SUBMITTED) | 2608 |
| submittedAt | DateTime | submitted_at | @default(now()) @map("submitted_at") | 2609 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2610 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2611 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2613 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 2614 |
| registration | Registration? | virtual | @relation(fields: [universityId, registrationId], references: [universityId, id], onDelete: SetNull) | 2615 |
| team | Team? | virtual | @relation(fields: [universityId, teamId], references: [universityId, id], onDelete: SetNull) | 2616 |
| group | RegistrationGroup? | virtual | @relation(fields: [universityId, registrationGroupId], references: [universityId, id], onDelete: SetNull) | 2617 |
| files | SubmissionFile[] | virtual | - | 2619 |
| scores | Score[] | virtual | - | 2620 |
| results | Result[] | virtual | - | 2621 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityId,registrationId -> Registration(universityId,id); delete=SetNull; universityId,teamId -> Team(universityId,id); delete=SetNull; universityId,registrationGroupId -> RegistrationGroup(universityId,id); delete=SetNull.

Enum dependencies: SubmissionStatus.

Implementation navigation: `apps/api/src/modules/11-judging/judge-assignment.service.ts`; `apps/api/src/modules/11-judging/judging.routes.ts`; `apps/api/src/modules/11-judging/results.service.ts`; `apps/api/src/modules/11-judging/scoring.service.ts`; `apps/api/src/modules/11-judging/submission.service.ts`; `apps/api/src/modules/12-post-event/certificate-eligibility.service.ts`; `apps/api/src/modules/12-post-event/event-metrics.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-087: SubmissionFile

Domain: JUDGING AND RESULTS. Physical table: `submission_files`. Schema evidence: `packages/db/prisma/schema.prisma:2632-2647`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `submission_files_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: submissionId; fileId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2633 |
| submissionId | String | submission_id | @map("submission_id") @db.Uuid | 2634 |
| fileId | String? | file_id | @map("file_id") @db.Uuid | 2635 |
| fileName | String | file_name | @map("file_name") @db.VarChar(255) | 2636 |
| fileUrl | String | file_url | @map("file_url") @db.Text | 2637 |
| fileType | String? | file_type | @map("file_type") @db.VarChar(100) | 2638 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2639 |
| submission | Submission | virtual | @relation(fields: [submissionId], references: [id], onDelete: Cascade) | 2641 |
| file | File? | virtual | @relation("SubmissionAttachmentFile", fields: [fileId], references: [id], onDelete: SetNull) | 2642 |

Owning foreign keys: submissionId -> Submission(id); delete=Cascade; fileId -> File(id); delete=SetNull.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/11-judging/submission.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-088: Score

Domain: JUDGING AND RESULTS. Physical table: `scores`. Schema evidence: `packages/db/prisma/schema.prisma:2649-2671`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `scores_tenant`.

Primary key: ['id']. Unique constraints: judgeAssignmentId, submissionId. Indexes: rubricId; judgeAssignmentId; submissionId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2650 |
| rubricId | String | rubric_id | @map("rubric_id") @db.Uuid | 2651 |
| judgeAssignmentId | String | judge_assignment_id | @map("judge_assignment_id") @db.Uuid | 2652 |
| submissionId | String | submission_id | @map("submission_id") @db.Uuid | 2653 |
| totalScore | Float | total_score | @default(0.0) @map("total_score") | 2654 |
| feedback | String? | feedback | @db.Text | 2655 |
| isFinalized | Boolean | is_finalized | @default(false) @map("is_finalized") | 2656 |
| submittedAt | DateTime? | submitted_at | @map("submitted_at") | 2657 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2658 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2659 |
| rubric | JudgingRubric | virtual | @relation(fields: [rubricId], references: [id], onDelete: Cascade) | 2661 |
| assignment | JudgeAssignment | virtual | @relation(fields: [judgeAssignmentId], references: [id], onDelete: Cascade) | 2662 |
| submission | Submission | virtual | @relation(fields: [submissionId], references: [id], onDelete: Cascade) | 2663 |
| items | ScoreItem[] | virtual | - | 2664 |

Owning foreign keys: rubricId -> JudgingRubric(id); delete=Cascade; judgeAssignmentId -> JudgeAssignment(id); delete=Cascade; submissionId -> Submission(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/core/intent-router.ts`; `apps/api/src/modules/03-events/feasibility.service.ts`; `apps/api/src/modules/11-judging/results.service.ts`; `apps/api/src/modules/11-judging/scoring.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-089: ScoreItem

Domain: JUDGING AND RESULTS. Physical table: `score_items`. Schema evidence: `packages/db/prisma/schema.prisma:2673-2688`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `score_items_tenant`.

Primary key: ['id']. Unique constraints: scoreId, rubricCriterionId. Indexes: scoreId; rubricCriterionId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2674 |
| scoreId | String | score_id | @map("score_id") @db.Uuid | 2675 |
| rubricCriterionId | String | rubric_criterion_id | @map("rubric_criterion_id") @db.Uuid | 2676 |
| pointsAwarded | Float | points_awarded | @map("points_awarded") | 2677 |
| comments | String? | comments | @db.Text | 2678 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2679 |
| score | Score | virtual | @relation(fields: [scoreId], references: [id], onDelete: Cascade) | 2681 |
| criterion | RubricCriterion | virtual | @relation(fields: [rubricCriterionId], references: [id], onDelete: Cascade) | 2682 |

Owning foreign keys: scoreId -> Score(id); delete=Cascade; rubricCriterionId -> RubricCriterion(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/11-judging/scoring.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-090: Result

Domain: JUDGING AND RESULTS. Physical table: `results`. Schema evidence: `packages/db/prisma/schema.prisma:2690-2710`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; eventId; submissionId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2691 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2692 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 2693 |
| submissionId | String | submission_id | @map("submission_id") @db.Uuid | 2694 |
| rank | Int? | rank | - | 2695 |
| awardTitle | String | award_title | @map("award_title") @db.VarChar(100) | 2696 |
| prizePaise | BigInt | prize_paise | @default(0) @map("prize_paise") | 2697 |
| announcedAt | DateTime? | announced_at | @map("announced_at") | 2698 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2699 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2700 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2702 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 2703 |
| submission | Submission | virtual | @relation(fields: [universityId, submissionId], references: [universityId, id], onDelete: Cascade) | 2704 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityId,submissionId -> Submission(universityId,id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/core/confirmation.service.ts`; `apps/api/src/core/llm-gateway.ts`; `apps/api/src/core/llm/ollama.adapter.ts`; `apps/api/src/core/tool-registry.ts`; `apps/api/src/modules/04-governance/governance.routes.ts`; `apps/api/src/modules/08-registration/registration.routes.ts`; `apps/api/src/modules/09-comms/announcement.routes.ts`; `apps/api/src/modules/10-liveops/live-ops.routes.ts`; `apps/api/src/modules/11-judging/results.service.ts`; `apps/api/src/modules/12-post-event/certificate-eligibility.service.ts`; `apps/api/src/modules/12-post-event/event-metrics.service.ts`; `apps/api/src/specialists/tools/mod01-02.tools.ts`.

Integrity review: Monetary/count BigInt values require safe JSON serialization. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-091: CertificateTemplate

Domain: POST-EVENT MANAGEMENT. Physical table: `certificate_templates`. Schema evidence: `packages/db/prisma/schema.prisma:2737-2755`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, id. Indexes: universityId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2738 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2739 |
| name | String | name | @db.VarChar(255) | 2740 |
| description | String? | description | @db.Text | 2741 |
| layoutConfig | Json | layout_config | @map("layout_config") | 2742 |
| backgroundFileId | String? | background_file_id | @map("background_file_id") @db.Uuid | 2743 |
| status | CommonStatus | status | @default(ACTIVE) | 2744 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2745 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2746 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2748 |
| backgroundFile | File? | virtual | @relation("CertificateBackgroundFile", fields: [backgroundFileId], references: [id], onDelete: SetNull) | 2749 |
| certificates | Certificate[] | virtual | - | 2750 |

Owning foreign keys: universityId -> University(id); delete=Cascade; backgroundFileId -> File(id); delete=SetNull.

Enum dependencies: CommonStatus.

Implementation navigation: `apps/api/src/modules/12-post-event/certificate.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-092: Certificate

Domain: POST-EVENT MANAGEMENT. Physical table: `certificates`. Schema evidence: `packages/db/prisma/schema.prisma:2757-2795`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `certificate_verify_capability_read`, `tenant_isolation`.

Primary key: ['id']. Unique constraints: certificateNumber; verificationToken. Indexes: universityId; eventId; certificateTemplateId; recipientUserId; recipientMembershipId; certificateType; status.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2758 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2759 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 2760 |
| certificateTemplateId | String | certificate_template_id | @map("certificate_template_id") @db.Uuid | 2761 |
| recipientUserId | String? | recipient_user_id | @map("recipient_user_id") @db.Uuid | 2762 |
| recipientMembershipId | String? | recipient_membership_id | @map("recipient_membership_id") @db.Uuid | 2763 |
| recipientName | String | recipient_name | @map("recipient_name") @db.VarChar(255) | 2764 |
| certificateNumber | String | certificate_number | @unique @map("certificate_number") @db.VarChar(100) | 2765 |
| certificateType | String | certificate_type | @default("PARTICIPATION") @map("certificate_type") @db.VarChar(50) | 2766 |
| status | String | status | @default("ISSUED") @db.VarChar(50) | 2767 |
| verificationToken | String? | verification_token | @unique @map("verification_token") @db.VarChar(255) | 2768 |
| revokedAt | DateTime? | revoked_at | @map("revoked_at") | 2769 |
| revocationReason | String? | revocation_reason | @map("revocation_reason") @db.Text | 2770 |
| revokedByMembershipId | String? | revoked_by_membership_id | @map("revoked_by_membership_id") @db.Uuid | 2771 |
| issueDate | DateTime | issue_date | @default(now()) @map("issue_date") | 2772 |
| fileId | String? | file_id | @map("file_id") @db.Uuid | 2773 |
| fileUrl | String? | file_url | @map("file_url") @db.Text | 2774 |
| qrVerificationUrl | String? | qr_verification_url | @map("qr_verification_url") @db.VarChar(500) | 2775 |
| metadata | Json? | metadata | - | 2776 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2777 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2778 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2780 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 2781 |
| template | CertificateTemplate | virtual | @relation(fields: [universityId, certificateTemplateId], references: [universityId, id], onDelete: Restrict) | 2782 |
| user | User? | virtual | @relation(fields: [recipientUserId], references: [id], onDelete: SetNull) | 2783 |
| membership | UniversityMembership? | virtual | @relation("CertificateRecipient", fields: [universityId, recipientMembershipId], references: [universityId, id], onDelete: SetNull) | 2784 |
| file | File? | virtual | @relation("IssuedCertificateFile", fields: [fileId], references: [id], onDelete: SetNull) | 2785 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityId,certificateTemplateId -> CertificateTemplate(universityId,id); delete=Restrict; recipientUserId -> User(id); delete=SetNull; universityId,recipientMembershipId -> UniversityMembership(universityId,id); delete=SetNull; fileId -> File(id); delete=SetNull.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/12-post-event/certificate-eligibility.service.ts`; `apps/api/src/modules/12-post-event/certificate.service.ts`; `apps/api/src/modules/12-post-event/event-metrics.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-093: FeedbackForm

Domain: POST-EVENT MANAGEMENT. Physical table: `feedback_forms`. Schema evidence: `packages/db/prisma/schema.prisma:2797-2820`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; eventId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2798 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2799 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 2800 |
| title | String | title | @db.VarChar(255) | 2801 |
| description | String? | description | @db.Text | 2802 |
| isActive | Boolean | is_active | @default(true) @map("is_active") | 2803 |
| isPublished | Boolean | is_published | @default(false) @map("is_published") | 2804 |
| isAnonymous | Boolean | is_anonymous | @default(false) @map("is_anonymous") | 2805 |
| allowMultiple | Boolean | allow_multiple | @default(false) @map("allow_multiple") | 2806 |
| publishedAt | DateTime? | published_at | @map("published_at") | 2807 |
| closedAt | DateTime? | closed_at | @map("closed_at") | 2808 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2809 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2810 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2812 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 2813 |
| questions | FeedbackQuestion[] | virtual | - | 2814 |
| responses | FeedbackResponse[] | virtual | - | 2815 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/12-post-event/feedback.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-094: FeedbackQuestion

Domain: POST-EVENT MANAGEMENT. Physical table: `feedback_questions`. Schema evidence: `packages/db/prisma/schema.prisma:2822-2838`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `feedback_questions_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: feedbackFormId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2823 |
| feedbackFormId | String | feedback_form_id | @map("feedback_form_id") @db.Uuid | 2824 |
| questionText | String | question_text | @map("question_text") @db.VarChar(500) | 2825 |
| questionType | FeedbackQuestionType | question_type | @default(RATING) @map("question_type") | 2826 |
| isRequired | Boolean | is_required | @default(true) @map("is_required") | 2827 |
| sequenceOrder | Int | sequence_order | @default(0) @map("sequence_order") | 2828 |
| options | Json? | options | - | 2829 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2830 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2831 |
| form | FeedbackForm | virtual | @relation(fields: [feedbackFormId], references: [id], onDelete: Cascade) | 2833 |
| answers | FeedbackAnswer[] | virtual | - | 2834 |

Owning foreign keys: feedbackFormId -> FeedbackForm(id); delete=Cascade.

Enum dependencies: FeedbackQuestionType.

Implementation navigation: `apps/api/src/modules/12-post-event/feedback.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-095: FeedbackResponse

Domain: POST-EVENT MANAGEMENT. Physical table: `feedback_responses`. Schema evidence: `packages/db/prisma/schema.prisma:2840-2855`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `feedback_responses_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: feedbackFormId; userId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2841 |
| feedbackFormId | String | feedback_form_id | @map("feedback_form_id") @db.Uuid | 2842 |
| userId | String? | user_id | @map("user_id") @db.Uuid | 2843 |
| sentimentScore | Float? | sentiment_score | @map("sentiment_score") | 2844 |
| submittedAt | DateTime | submitted_at | @default(now()) @map("submitted_at") | 2845 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2846 |
| form | FeedbackForm | virtual | @relation(fields: [feedbackFormId], references: [id], onDelete: Cascade) | 2848 |
| user | User? | virtual | @relation(fields: [userId], references: [id], onDelete: SetNull) | 2849 |
| answers | FeedbackAnswer[] | virtual | - | 2850 |

Owning foreign keys: feedbackFormId -> FeedbackForm(id); delete=Cascade; userId -> User(id); delete=SetNull.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/12-post-event/event-metrics.service.ts`; `apps/api/src/modules/12-post-event/feedback.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-096: FeedbackAnswer

Domain: POST-EVENT MANAGEMENT. Physical table: `feedback_answers`. Schema evidence: `packages/db/prisma/schema.prisma:2857-2873`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `feedback_answers_tenant`.

Primary key: ['id']. Unique constraints: feedbackResponseId, feedbackQuestionId. Indexes: feedbackResponseId; feedbackQuestionId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2858 |
| feedbackResponseId | String | feedback_response_id | @map("feedback_response_id") @db.Uuid | 2859 |
| feedbackQuestionId | String | feedback_question_id | @map("feedback_question_id") @db.Uuid | 2860 |
| answerText | String? | answer_text | @map("answer_text") @db.Text | 2861 |
| ratingValue | Float? | rating_value | @map("rating_value") | 2862 |
| selectedOptions | Json? | selected_options | @map("selected_options") | 2863 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2864 |
| response | FeedbackResponse | virtual | @relation(fields: [feedbackResponseId], references: [id], onDelete: Cascade) | 2866 |
| question | FeedbackQuestion | virtual | @relation(fields: [feedbackQuestionId], references: [id], onDelete: Cascade) | 2867 |

Owning foreign keys: feedbackResponseId -> FeedbackResponse(id); delete=Cascade; feedbackQuestionId -> FeedbackQuestion(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/12-post-event/feedback.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-097: EventReport

Domain: POST-EVENT MANAGEMENT. Physical table: `event_reports`. Schema evidence: `packages/db/prisma/schema.prisma:2875-2903`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; eventId; generatedByMembershipId; publishedByMembershipId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2876 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2877 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 2878 |
| generatedByMembershipId | String? | generated_by_membership_id | @map("generated_by_membership_id") @db.Uuid | 2879 |
| publishedByMembershipId | String? | published_by_membership_id | @map("published_by_membership_id") @db.Uuid | 2880 |
| summary | String | summary | @db.Text | 2881 |
| participantCount | Int | participant_count | @default(0) @map("participant_count") | 2882 |
| financialSummary | Json? | financial_summary | @map("financial_summary") | 2883 |
| challenges | String? | challenges | @db.Text | 2884 |
| recommendations | String? | recommendations | @db.Text | 2885 |
| status | ReportStatus | status | @default(DRAFT) | 2886 |
| version | Int | version | @default(1) | 2887 |
| sourceSnapshot | Json? | source_snapshot | @map("source_snapshot") | 2888 |
| publishedAt | DateTime? | published_at | @map("published_at") | 2889 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2890 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2891 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2893 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 2894 |
| generatedBy | UniversityMembership? | virtual | @relation("ReportGenerator", fields: [universityId, generatedByMembershipId], references: [universityId, id], onDelete: SetNull) | 2895 |
| publishedBy | UniversityMembership? | virtual | @relation("ReportPublisher", fields: [universityId, publishedByMembershipId], references: [universityId, id], onDelete: SetNull) | 2896 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityId,generatedByMembershipId -> UniversityMembership(universityId,id); delete=SetNull; universityId,publishedByMembershipId -> UniversityMembership(universityId,id); delete=SetNull.

Enum dependencies: ReportStatus.

Implementation navigation: `apps/api/src/modules/03-events/benchmarks.service.ts`; `apps/api/src/modules/12-post-event/event-report.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-098: EventMetric

Domain: POST-EVENT MANAGEMENT. Physical table: `event_metrics`. Schema evidence: `packages/db/prisma/schema.prisma:2905-2921`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: eventId, metricKey. Indexes: universityId; eventId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2906 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2907 |
| eventId | String | event_id | @map("event_id") @db.Uuid | 2908 |
| metricKey | String | metric_key | @map("metric_key") @db.VarChar(100) | 2909 |
| metricValue | Float | metric_value | @map("metric_value") | 2910 |
| metricType | String? | metric_type | @map("metric_type") @db.VarChar(50) | 2911 |
| calculatedAt | DateTime | calculated_at | @default(now()) @map("calculated_at") | 2912 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2914 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 2915 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/03-events/benchmarks.service.ts`; `apps/api/src/modules/12-post-event/event-metrics.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-099: EventSettlement

Domain: POST-EVENT MANAGEMENT. Physical table: `event_settlements`. Schema evidence: `packages/db/prisma/schema.prisma:2923-2952`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: eventId; universityId, eventId. Indexes: universityId; settledByMembershipId; disputedByMembershipId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 2924 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 2925 |
| eventId | String | event_id | @unique @map("event_id") @db.Uuid | 2926 |
| settledByMembershipId | String? | settled_by_membership_id | @map("settled_by_membership_id") @db.Uuid | 2927 |
| disputedByMembershipId | String? | disputed_by_membership_id | @map("disputed_by_membership_id") @db.Uuid | 2928 |
| totalIncomePaise | BigInt | total_income_paise | @default(0) @map("total_income_paise") | 2929 |
| totalExpensePaise | BigInt | total_expense_paise | @default(0) @map("total_expense_paise") | 2930 |
| netBalancePaise | BigInt | net_balance_paise | @default(0) @map("net_balance_paise") | 2931 |
| settlementStatus | SettlementStatus | settlement_status | @default(DRAFT) @map("settlement_status") | 2932 |
| version | Int | version | @default(1) | 2933 |
| settledAt | DateTime? | settled_at | @map("settled_at") | 2934 |
| disputedAt | DateTime? | disputed_at | @map("disputed_at") | 2935 |
| disputeReason | String? | dispute_reason | @map("dispute_reason") @db.Text | 2936 |
| notes | String? | notes | @db.Text | 2937 |
| reconciliationSnapshot | Json? | reconciliation_snapshot | @map("reconciliation_snapshot") | 2938 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 2939 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 2940 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 2942 |
| event | Event | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: Cascade) | 2943 |
| settledBy | UniversityMembership? | virtual | @relation("SettlementOfficer", fields: [universityId, settledByMembershipId], references: [universityId, id], onDelete: SetNull) | 2944 |
| disputedBy | UniversityMembership? | virtual | @relation("SettlementDisputer", fields: [universityId, disputedByMembershipId], references: [universityId, id], onDelete: SetNull) | 2945 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=Cascade; universityId,settledByMembershipId -> UniversityMembership(universityId,id); delete=SetNull; universityId,disputedByMembershipId -> UniversityMembership(universityId,id); delete=SetNull.

Enum dependencies: SettlementStatus.

Implementation navigation: `apps/api/src/core/state-machine.service.ts`; `apps/api/src/modules/12-post-event/event-settlement.service.ts`.

Integrity review: Monetary/count BigInt values require safe JSON serialization. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-100: Conversation

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `conversations`. Schema evidence: `packages/db/prisma/schema.prisma:3052-3082`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, id; channelType, externalChatId. Indexes: universityId; activeMembershipId; eventId; lastMessageAt.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3053 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 3054 |
| activeMembershipId | String? | active_membership_id | @map("active_membership_id") @db.Uuid | 3055 |
| eventId | String? | event_id | @map("event_id") @db.Uuid | 3056 |
| title | String? | title | @db.VarChar(255) | 3057 |
| channelType | ChannelType | channel_type | @default(WEB) @map("channel_type") | 3058 |
| externalChatId | String? | external_chat_id | @map("external_chat_id") @db.VarChar(255) | 3059 |
| rollingSummary | String? | rolling_summary | @map("rolling_summary") @db.Text | 3060 |
| isPinned | Boolean | is_pinned | @default(false) @map("is_pinned") | 3061 |
| lastMessageAt | DateTime | last_message_at | @default(now()) @map("last_message_at") | 3062 |
| status | CommonStatus | status | @default(ACTIVE) | 3063 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3064 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 3065 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 3067 |
| activeMembership | UniversityMembership? | virtual | @relation("ConversationActiveMembership", fields: [universityId, activeMembershipId], references: [universityId, id], onDelete: SetNull) | 3068 |
| event | Event? | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: SetNull) | 3069 |
| participants | ConversationParticipant[] | virtual | - | 3070 |
| messages | Message[] | virtual | - | 3071 |
| agentRuns | AgentRun[] | virtual | - | 3072 |
| confirmations | AgentConfirmation[] | virtual | - | 3073 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,activeMembershipId -> UniversityMembership(universityId,id); delete=SetNull; universityId,eventId -> Event(universityId,id); delete=SetNull.

Enum dependencies: ChannelType, CommonStatus.

Implementation navigation: `apps/api/src/core/agent-runtime.ts`; `apps/api/src/core/context-builder.ts`; `apps/api/src/modules/13-agent/conversation.service.ts`; `apps/api/src/modules/13-agent/message.service.ts`; `apps/api/src/modules/13-agent/run-inspector.service.ts`; `apps/api/src/specialists/tools/mod03-events.tools.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-101: ConversationParticipant

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `conversation_participants`. Schema evidence: `packages/db/prisma/schema.prisma:3084-3101`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `conversation_participant_tenant`.

Primary key: ['id']. Unique constraints: conversationId, userId. Indexes: conversationId; userId; universityMembershipId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3085 |
| conversationId | String | conversation_id | @map("conversation_id") @db.Uuid | 3086 |
| userId | String? | user_id | @map("user_id") @db.Uuid | 3087 |
| universityMembershipId | String? | university_membership_id | @map("university_membership_id") @db.Uuid | 3088 |
| role | String | role | @default("USER") @db.VarChar(50) | 3089 |
| joinedAt | DateTime | joined_at | @default(now()) @map("joined_at") | 3090 |
| conversation | Conversation | virtual | @relation(fields: [conversationId], references: [id], onDelete: Cascade) | 3092 |
| user | User? | virtual | @relation(fields: [userId], references: [id], onDelete: SetNull) | 3093 |
| membership | UniversityMembership? | virtual | @relation(fields: [universityMembershipId], references: [id], onDelete: SetNull) | 3094 |

Owning foreign keys: conversationId -> Conversation(id); delete=Cascade; userId -> User(id); delete=SetNull; universityMembershipId -> UniversityMembership(id); delete=SetNull.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/13-agent/conversation.service.ts`; `apps/api/src/modules/13-agent/run-inspector.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-102: Message

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `messages`. Schema evidence: `packages/db/prisma/schema.prisma:3103-3129`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `message_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: conversationId, createdAt; senderUserId; senderMembershipId; replyToMessageId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3104 |
| conversationId | String | conversation_id | @map("conversation_id") @db.Uuid | 3105 |
| replyToMessageId | String? | reply_to_message_id | @map("reply_to_message_id") @db.Uuid | 3106 |
| externalMessageId | String? | external_message_id | @map("external_message_id") @db.VarChar(255) | 3107 |
| senderType | MessageSenderType | sender_type | @default(USER) @map("sender_type") | 3108 |
| senderUserId | String? | sender_user_id | @map("sender_user_id") @db.Uuid | 3109 |
| senderMembershipId | String? | sender_membership_id | @map("sender_membership_id") @db.Uuid | 3110 |
| content | String | content | @db.Text | 3111 |
| uiPayload | Json? | ui_payload | @map("ui_payload") | 3112 |
| messageMetadata | Json? | message_metadata | @map("message_metadata") | 3113 |
| tokensUsed | Int? | tokens_used | @map("tokens_used") | 3114 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3115 |
| conversation | Conversation | virtual | @relation(fields: [conversationId], references: [id], onDelete: Cascade) | 3117 |
| replyTo | Message? | virtual | @relation("MessageThreadReplies", fields: [replyToMessageId], references: [id], onDelete: SetNull) | 3118 |
| replies | Message[] | virtual | @relation("MessageThreadReplies") | 3119 |
| user | User? | virtual | @relation(fields: [senderUserId], references: [id], onDelete: SetNull) | 3120 |
| membership | UniversityMembership? | virtual | @relation(fields: [senderMembershipId], references: [id], onDelete: SetNull) | 3121 |
| attachments | MessageAttachment[] | virtual | - | 3122 |

Owning foreign keys: conversationId -> Conversation(id); delete=Cascade; replyToMessageId -> Message(id); delete=SetNull; senderUserId -> User(id); delete=SetNull; senderMembershipId -> UniversityMembership(id); delete=SetNull.

Enum dependencies: MessageSenderType.

Implementation navigation: `apps/api/src/core/agent-runtime.ts`; `apps/api/src/core/confirmation.service.ts`; `apps/api/src/core/context-builder.ts`; `apps/api/src/core/entity-resolver.ts`; `apps/api/src/core/idempotency.service.ts`; `apps/api/src/core/identity.resolver.ts`; `apps/api/src/core/intent-router.ts`; `apps/api/src/core/llm-gateway.ts`; `apps/api/src/core/llm/gemini.adapter.ts`; `apps/api/src/core/llm/model-config.ts`; `apps/api/src/core/llm/ollama.adapter.ts`; `apps/api/src/core/llm/openrouter.adapter.ts`; `apps/api/src/core/llm/retry.ts`; `apps/api/src/core/llm/tool-schema.ts`; `apps/api/src/core/policy-engine.ts`; `apps/api/src/core/tool-registry.ts`; `apps/api/src/modules/00-public/public.routes.ts`; `apps/api/src/modules/03-events/calendar.routes.ts`; `apps/api/src/modules/03-events/calendar.service.ts`; `apps/api/src/modules/03-events/proposal.service.ts`; `apps/api/src/modules/04-governance/governance.routes.ts`; `apps/api/src/modules/05-teams/task.routes.ts`; `apps/api/src/modules/05-teams/team.routes.ts`; `apps/api/src/modules/06-finance/budget.routes.ts`; `apps/api/src/modules/06-finance/expense.routes.ts`; `apps/api/src/modules/07-logistics/resource.routes.ts`; `apps/api/src/modules/07-logistics/venue.routes.ts`; `apps/api/src/modules/08-registration/attendance.routes.ts`; `apps/api/src/modules/08-registration/registration.routes.ts`; `apps/api/src/modules/08-registration/ticket.routes.ts`; `apps/api/src/modules/08-registration/ticket.service.ts`; `apps/api/src/modules/08-registration/waitlist.routes.ts`; `apps/api/src/modules/09-comms/announcement.service.ts`; `apps/api/src/modules/09-comms/notification-stream.routes.ts`; `apps/api/src/modules/09-comms/notification.service.ts`; `apps/api/src/modules/10-liveops/event-status-update.service.ts`; `apps/api/src/modules/10-liveops/live-ops.routes.ts`; `apps/api/src/modules/11-judging/judging.routes.ts`; `apps/api/src/modules/12-post-event/post-event.routes.ts`; `apps/api/src/modules/13-agent/conversation.service.ts`; `apps/api/src/modules/13-agent/memory.service.ts`; `apps/api/src/modules/13-agent/message.service.ts`; `apps/api/src/modules/13-agent/run-inspector.service.ts`; `apps/api/src/modules/13-agent/stream.routes.ts`; `apps/api/src/modules/14-infra/file.routes.ts`; `apps/api/src/modules/14-infra/file.service.ts`; `apps/api/src/server.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-103: MessageAttachment

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `message_attachments`. Schema evidence: `packages/db/prisma/schema.prisma:3131-3145`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `message_attachment_tenant`.

Primary key: ['id']. Unique constraints: messageId, fileId. Indexes: messageId; fileId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3132 |
| messageId | String | message_id | @map("message_id") @db.Uuid | 3133 |
| fileId | String | file_id | @map("file_id") @db.Uuid | 3134 |
| caption | String? | caption | @db.VarChar(255) | 3135 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3136 |
| message | Message | virtual | @relation(fields: [messageId], references: [id], onDelete: Cascade) | 3138 |
| file | File | virtual | @relation("ChatMessageAttachmentFile", fields: [fileId], references: [id], onDelete: Cascade) | 3139 |

Owning foreign keys: messageId -> Message(id); delete=Cascade; fileId -> File(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/13-agent/message.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-104: AgentRun

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `agent_runs`. Schema evidence: `packages/db/prisma/schema.prisma:3147-3187`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`, `worker_job_discovery`.

Primary key: ['id']. Unique constraints: universityId, id. Indexes: universityId; conversationId; actorMembershipId; agentType; status.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3148 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 3149 |
| conversationId | String? | conversation_id | @map("conversation_id") @db.Uuid | 3150 |
| actorUserId | String? | actor_user_id | @map("actor_user_id") @db.Uuid | 3151 |
| actorMembershipId | String? | actor_membership_id | @map("actor_membership_id") @db.Uuid | 3152 |
| triggerType | AgentRunTriggerType | trigger_type | @default(USER_MESSAGE) @map("trigger_type") | 3153 |
| agentType | String | agent_type | @map("agent_type") @db.VarChar(100) | 3154 |
| modelName | String | model_name | @map("model_name") @db.VarChar(100) | 3155 |
| promptVersion | String? | prompt_version | @map("prompt_version") @db.VarChar(50) | 3156 |
| toolsetVersion | String? | toolset_version | @map("toolset_version") @db.VarChar(50) | 3157 |
| status | AgentRunStatus | status | @default(PENDING) | 3158 |
| promptTokens | Int? | prompt_tokens | @map("prompt_tokens") | 3159 |
| completionTokens | Int? | completion_tokens | @map("completion_tokens") | 3160 |
| totalTokens | Int? | total_tokens | @map("total_tokens") | 3161 |
| executionTimeMs | Int? | execution_time_ms | @map("execution_time_ms") | 3162 |
| errorMessage | String? | error_message | @map("error_message") @db.Text | 3163 |
| heartbeatAt | DateTime? | heartbeat_at | @map("heartbeat_at") | 3164 |
| startedAt | DateTime? | started_at | @map("started_at") | 3165 |
| completedAt | DateTime? | completed_at | @map("completed_at") | 3166 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3167 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 3168 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 3170 |
| conversation | Conversation? | virtual | @relation(fields: [universityId, conversationId], references: [universityId, id], onDelete: SetNull) | 3171 |
| actorUser | User? | virtual | @relation("AgentRunActorUser", fields: [actorUserId], references: [id], onDelete: SetNull) | 3172 |
| actorMembership | UniversityMembership? | virtual | @relation("AgentRunActorMembership", fields: [universityId, actorMembershipId], references: [universityId, id], onDelete: SetNull) | 3173 |
| plans | AgentPlan[] | virtual | - | 3174 |
| toolExecutions | ToolExecution[] | virtual | - | 3175 |
| confirmations | AgentConfirmation[] | virtual | - | 3176 |
| auditLogs | AuditLog[] | virtual | - | 3177 |
| statusHistories | EntityStatusHistory[] | virtual | - | 3178 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,conversationId -> Conversation(universityId,id); delete=SetNull; actorUserId -> User(id); delete=SetNull; universityId,actorMembershipId -> UniversityMembership(universityId,id); delete=SetNull.

Enum dependencies: AgentRunStatus, AgentRunTriggerType.

Implementation navigation: `apps/api/src/core/agent-runtime.ts`; `apps/api/src/core/confirmation.service.ts`; `apps/api/src/core/quota.service.ts`; `apps/api/src/modules/13-agent/run-inspector.service.ts`; `apps/api/src/modules/13-agent/stream.routes.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-105: AgentPlan

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `agent_plans`. Schema evidence: `packages/db/prisma/schema.prisma:3189-3203`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `agent_plan_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: agentRunId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3190 |
| agentRunId | String | agent_run_id | @map("agent_run_id") @db.Uuid | 3191 |
| goal | String | goal | @db.Text | 3192 |
| planSummary | String? | plan_summary | @map("plan_summary") @db.Text | 3193 |
| status | PlanStatus | status | @default(DRAFT) | 3194 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3195 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 3196 |
| agentRun | AgentRun | virtual | @relation(fields: [agentRunId], references: [id], onDelete: Cascade) | 3198 |
| steps | AgentPlanStep[] | virtual | - | 3199 |

Owning foreign keys: agentRunId -> AgentRun(id); delete=Cascade.

Enum dependencies: PlanStatus.

Implementation navigation: `apps/api/src/core/agent-runtime.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-106: AgentPlanStep

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `agent_plan_steps`. Schema evidence: `packages/db/prisma/schema.prisma:3205-3225`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `agent_plan_step_tenant`.

Primary key: ['id']. Unique constraints: agentPlanId, stepNumber. Indexes: agentPlanId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3206 |
| agentPlanId | String | agent_plan_id | @map("agent_plan_id") @db.Uuid | 3207 |
| stepNumber | Int | step_number | @map("step_number") | 3208 |
| actionType | String | action_type | @map("action_type") @db.VarChar(100) | 3209 |
| description | String | description | @db.Text | 3210 |
| inputParams | Json? | input_params | @map("input_params") | 3211 |
| outputResult | Json? | output_result | @map("output_result") | 3212 |
| status | StepStatus | status | @default(PENDING) | 3213 |
| executedAt | DateTime? | executed_at | @map("executed_at") | 3214 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3215 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 3216 |
| plan | AgentPlan | virtual | @relation(fields: [agentPlanId], references: [id], onDelete: Cascade) | 3218 |
| toolExecutions | ToolExecution[] | virtual | - | 3219 |
| confirmations | AgentConfirmation[] | virtual | - | 3220 |

Owning foreign keys: agentPlanId -> AgentPlan(id); delete=Cascade.

Enum dependencies: StepStatus.

Implementation navigation: `apps/api/src/core/agent-runtime.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-107: AgentConfirmation

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `agent_confirmations`. Schema evidence: `packages/db/prisma/schema.prisma:3227-3257`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`, `worker_job_discovery`.

Primary key: ['id']. Unique constraints: confirmationToken. Indexes: universityId; conversationId; agentRunId; status, expiresAt.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3228 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 3229 |
| conversationId | String | conversation_id | @map("conversation_id") @db.Uuid | 3230 |
| agentRunId | String | agent_run_id | @map("agent_run_id") @db.Uuid | 3231 |
| stepId | String? | step_id | @map("step_id") @db.Uuid | 3232 |
| toolName | String | tool_name | @map("tool_name") @db.VarChar(100) | 3233 |
| riskTier | RiskTier | risk_tier | @map("risk_tier") | 3234 |
| summary | Json | summary | - | 3235 |
| toolPayload | Json | tool_payload | @map("tool_payload") | 3236 |
| payloadHash | String | payload_hash | @map("payload_hash") @db.VarChar(128) | 3237 |
| confirmationToken | String | confirmation_token | @unique @map("confirmation_token") @db.VarChar(255) | 3238 |
| status | ConfirmationStatus | status | @default(PENDING) | 3239 |
| decidedByMembershipId | String? | decided_by_membership_id | @map("decided_by_membership_id") @db.Uuid | 3240 |
| decidedAt | DateTime? | decided_at | @map("decided_at") | 3241 |
| expiresAt | DateTime | expires_at | @map("expires_at") | 3242 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3243 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 3245 |
| conversation | Conversation | virtual | @relation(fields: [universityId, conversationId], references: [universityId, id], onDelete: Cascade) | 3246 |
| agentRun | AgentRun | virtual | @relation(fields: [universityId, agentRunId], references: [universityId, id], onDelete: Cascade) | 3247 |
| step | AgentPlanStep? | virtual | @relation(fields: [stepId], references: [id], onDelete: SetNull) | 3248 |
| decidedBy | UniversityMembership? | virtual | @relation("ConfirmationDecider", fields: [universityId, decidedByMembershipId], references: [universityId, id], onDelete: SetNull) | 3249 |
| toolExecutions | ToolExecution[] | virtual | - | 3250 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,conversationId -> Conversation(universityId,id); delete=Cascade; universityId,agentRunId -> AgentRun(universityId,id); delete=Cascade; stepId -> AgentPlanStep(id); delete=SetNull; universityId,decidedByMembershipId -> UniversityMembership(universityId,id); delete=SetNull.

Enum dependencies: ConfirmationStatus, RiskTier.

Implementation navigation: `apps/api/src/core/agent-runtime.ts`; `apps/api/src/core/confirmation.service.ts`; `apps/api/src/core/tool-registry.ts`; `apps/api/src/modules/01-identity/university.service.ts`; `apps/api/src/modules/02-organization/organization.service.ts`; `apps/api/src/modules/03-events/event.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-108: ToolExecution

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `tool_executions`. Schema evidence: `packages/db/prisma/schema.prisma:3259-3285`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: idempotencyKey. Indexes: universityId; agentRunId; stepId; toolName.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3260 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 3261 |
| agentRunId | String | agent_run_id | @map("agent_run_id") @db.Uuid | 3262 |
| stepId | String? | step_id | @map("step_id") @db.Uuid | 3263 |
| confirmationId | String? | confirmation_id | @map("confirmation_id") @db.Uuid | 3264 |
| idempotencyKey | String | idempotency_key | @unique @map("idempotency_key") @db.VarChar(255) | 3265 |
| toolName | String | tool_name | @map("tool_name") @db.VarChar(100) | 3266 |
| riskTier | RiskTier | risk_tier | @default(T0) @map("risk_tier") | 3267 |
| toolInput | Json | tool_input | @map("tool_input") | 3268 |
| toolOutput | Json? | tool_output | @map("tool_output") | 3269 |
| isSuccess | Boolean | is_success | @default(true) @map("is_success") | 3270 |
| errorCode | String? | error_code | @map("error_code") @db.VarChar(100) | 3271 |
| durationMs | Int? | duration_ms | @map("duration_ms") | 3272 |
| executedAt | DateTime | executed_at | @default(now()) @map("executed_at") | 3273 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 3275 |
| agentRun | AgentRun | virtual | @relation(fields: [universityId, agentRunId], references: [universityId, id], onDelete: Cascade) | 3276 |
| step | AgentPlanStep? | virtual | @relation(fields: [stepId], references: [id], onDelete: SetNull) | 3277 |
| confirmation | AgentConfirmation? | virtual | @relation(fields: [confirmationId], references: [id], onDelete: SetNull) | 3278 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,agentRunId -> AgentRun(universityId,id); delete=Cascade; stepId -> AgentPlanStep(id); delete=SetNull; confirmationId -> AgentConfirmation(id); delete=SetNull.

Enum dependencies: RiskTier.

Implementation navigation: `apps/api/src/core/agent-runtime.ts`; `apps/api/src/core/confirmation.service.ts`; `apps/api/src/core/tool-registry.ts`; `apps/api/src/modules/13-agent/conversation.routes.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-109: AgentMemory

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `agent_memories`. Schema evidence: `packages/db/prisma/schema.prisma:3287-3312`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `agent_memory_scope`.

Primary key: ['id']. Unique constraints: universityId, scope, membershipId, agentType, memoryKey. Indexes: universityId; membershipId; agentType; entityType, entityId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3288 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 3289 |
| membershipId | String? | membership_id | @map("membership_id") @db.Uuid | 3290 |
| scope | MemoryScope | scope | @default(USER) | 3291 |
| agentType | String | agent_type | @map("agent_type") @db.VarChar(100) | 3292 |
| entityType | String? | entity_type | @map("entity_type") @db.VarChar(100) | 3293 |
| entityId | String? | entity_id | @map("entity_id") @db.Uuid | 3294 |
| memoryKey | String | memory_key | @map("memory_key") @db.VarChar(255) | 3295 |
| memoryValue | String | memory_value | @map("memory_value") @db.Text | 3296 |
| confidenceScore | Float? | confidence_score | @map("confidence_score") | 3297 |
| expiresAt | DateTime? | expires_at | @map("expires_at") | 3298 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3299 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 3300 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 3302 |
| membership | UniversityMembership? | virtual | @relation(fields: [universityId, membershipId], references: [universityId, id], onDelete: Cascade) | 3303 |
| sources | MemorySource[] | virtual | - | 3304 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,membershipId -> UniversityMembership(universityId,id); delete=Cascade.

Enum dependencies: MemoryScope.

Implementation navigation: `apps/api/src/modules/13-agent/memory.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-110: MemorySource

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `memory_sources`. Schema evidence: `packages/db/prisma/schema.prisma:3314-3325`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `memory_source_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: agentMemoryId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3315 |
| agentMemoryId | String | agent_memory_id | @map("agent_memory_id") @db.Uuid | 3316 |
| sourceType | String | source_type | @map("source_type") @db.VarChar(100) | 3317 |
| sourceId | String? | source_id | @map("source_id") @db.VarChar(255) | 3318 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3319 |
| memory | AgentMemory | virtual | @relation(fields: [agentMemoryId], references: [id], onDelete: Cascade) | 3321 |

Owning foreign keys: agentMemoryId -> AgentMemory(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/modules/13-agent/memory.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-111: TenantAiQuota

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `tenant_ai_quotas`. Schema evidence: `packages/db/prisma/schema.prisma:3327-3342`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId. Indexes: none declared.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3328 |
| universityId | String | university_id | @unique @map("university_id") @db.Uuid | 3329 |
| dailyTokenLimit | Int | daily_token_limit | @default(1000000) @map("daily_token_limit") | 3330 |
| dailySpendCapPaise | BigInt | daily_spend_cap_paise | @default(500000) @map("daily_spend_cap_paise") | 3331 |
| tokensUsedToday | Int | tokens_used_today | @default(0) @map("tokens_used_today") | 3332 |
| spendTodayPaise | BigInt | spend_today_paise | @default(0) @map("spend_today_paise") | 3333 |
| hardStopEnabled | Boolean | hard_stop_enabled | @default(true) @map("hard_stop_enabled") | 3334 |
| quotaResetAt | DateTime | quota_reset_at | @map("quota_reset_at") | 3335 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3336 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 3337 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 3339 |

Owning foreign keys: universityId -> University(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/core/quota.service.ts`.

Integrity review: Monetary/count BigInt values require safe JSON serialization. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-112: WorkflowDefinition

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `workflow_definitions`. Schema evidence: `packages/db/prisma/schema.prisma:3344-3361`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: universityId, code. Indexes: universityId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3345 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 3346 |
| name | String | name | @db.VarChar(255) | 3347 |
| code | String | code | @db.VarChar(100) | 3348 |
| description | String? | description | @db.Text | 3349 |
| triggerType | WorkflowTriggerType | trigger_type | @default(MANUAL) @map("trigger_type") | 3350 |
| isActive | Boolean | is_active | @default(true) @map("is_active") | 3351 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3352 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 3353 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 3355 |
| versions | WorkflowVersion[] | virtual | - | 3356 |

Owning foreign keys: universityId -> University(id); delete=Cascade.

Enum dependencies: WorkflowTriggerType.

Implementation navigation: No direct delegate reference located in API source; schema-only capability needs follow-up.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-113: WorkflowVersion

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `workflow_versions`. Schema evidence: `packages/db/prisma/schema.prisma:3363-3379`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `deny_unclassified_tenant_access`.

Primary key: ['id']. Unique constraints: workflowDefinitionId, versionNumber. Indexes: workflowDefinitionId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3364 |
| workflowDefinitionId | String | workflow_definition_id | @map("workflow_definition_id") @db.Uuid | 3365 |
| versionNumber | Int | version_number | @map("version_number") | 3366 |
| definitionGraph | Json | definition_graph | @map("definition_graph") | 3367 |
| isPublished | Boolean | is_published | @default(false) @map("is_published") | 3368 |
| publishedAt | DateTime? | published_at | @map("published_at") | 3369 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3370 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 3371 |
| definition | WorkflowDefinition | virtual | @relation(fields: [workflowDefinitionId], references: [id], onDelete: Cascade) | 3373 |
| instances | WorkflowInstance[] | virtual | - | 3374 |

Owning foreign keys: workflowDefinitionId -> WorkflowDefinition(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: No direct delegate reference located in API source; schema-only capability needs follow-up.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-114: WorkflowInstance

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `workflow_instances`. Schema evidence: `packages/db/prisma/schema.prisma:3381-3404`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; workflowVersionId; status; triggerEntityType, triggerEntityId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3382 |
| workflowVersionId | String | workflow_version_id | @map("workflow_version_id") @db.Uuid | 3383 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 3384 |
| triggerEntityType | String? | trigger_entity_type | @map("trigger_entity_type") @db.VarChar(100) | 3385 |
| triggerEntityId | String? | trigger_entity_id | @map("trigger_entity_id") @db.Uuid | 3386 |
| status | WorkflowInstanceStatus | status | @default(PENDING) | 3387 |
| contextData | Json? | context_data | @map("context_data") | 3388 |
| startedAt | DateTime? | started_at | @map("started_at") | 3389 |
| completedAt | DateTime? | completed_at | @map("completed_at") | 3390 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3391 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 3392 |
| version | WorkflowVersion | virtual | @relation(fields: [workflowVersionId], references: [id], onDelete: Cascade) | 3394 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 3395 |
| steps | WorkflowStep[] | virtual | - | 3396 |
| events | WorkflowEvent[] | virtual | - | 3397 |

Owning foreign keys: workflowVersionId -> WorkflowVersion(id); delete=Cascade; universityId -> University(id); delete=Cascade.

Enum dependencies: WorkflowInstanceStatus.

Implementation navigation: No direct delegate reference located in API source; schema-only capability needs follow-up.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-115: WorkflowStep

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `workflow_steps`. Schema evidence: `packages/db/prisma/schema.prisma:3406-3426`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `deny_unclassified_tenant_access`.

Primary key: ['id']. Unique constraints: workflowInstanceId, stepKey. Indexes: workflowInstanceId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3407 |
| workflowInstanceId | String | workflow_instance_id | @map("workflow_instance_id") @db.Uuid | 3408 |
| stepKey | String | step_key | @map("step_key") @db.VarChar(100) | 3409 |
| stepName | String | step_name | @map("step_name") @db.VarChar(255) | 3410 |
| stepType | String | step_type | @map("step_type") @db.VarChar(50) | 3411 |
| status | StepStatus | status | @default(PENDING) | 3412 |
| inputPayload | Json? | input_payload | @map("input_payload") | 3413 |
| outputPayload | Json? | output_payload | @map("output_payload") | 3414 |
| startedAt | DateTime? | started_at | @map("started_at") | 3415 |
| completedAt | DateTime? | completed_at | @map("completed_at") | 3416 |
| errorMessage | String? | error_message | @map("error_message") @db.Text | 3417 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3418 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 3419 |
| instance | WorkflowInstance | virtual | @relation(fields: [workflowInstanceId], references: [id], onDelete: Cascade) | 3421 |

Owning foreign keys: workflowInstanceId -> WorkflowInstance(id); delete=Cascade.

Enum dependencies: StepStatus.

Implementation navigation: No direct delegate reference located in API source; schema-only capability needs follow-up.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-116: WorkflowEvent

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `workflow_events`. Schema evidence: `packages/db/prisma/schema.prisma:3428-3439`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `deny_unclassified_tenant_access`.

Primary key: ['id']. Unique constraints: none declared. Indexes: workflowInstanceId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3429 |
| workflowInstanceId | String | workflow_instance_id | @map("workflow_instance_id") @db.Uuid | 3430 |
| eventName | String | event_name | @map("event_name") @db.VarChar(100) | 3431 |
| payload | Json? | payload | - | 3432 |
| emittedAt | DateTime | emitted_at | @default(now()) @map("emitted_at") | 3433 |
| instance | WorkflowInstance | virtual | @relation(fields: [workflowInstanceId], references: [id], onDelete: Cascade) | 3435 |

Owning foreign keys: workflowInstanceId -> WorkflowInstance(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: No direct delegate reference located in API source; schema-only capability needs follow-up.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-117: Automation

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `automations`. Schema evidence: `packages/db/prisma/schema.prisma:3441-3461`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; eventId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3442 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 3443 |
| eventId | String? | event_id | @map("event_id") @db.Uuid | 3444 |
| name | String | name | @db.VarChar(255) | 3445 |
| description | String? | description | @db.Text | 3446 |
| cronExpression | String? | cron_expression | @map("cron_expression") @db.VarChar(100) | 3447 |
| triggerConfig | Json | trigger_config | @map("trigger_config") | 3448 |
| actionConfig | Json | action_config | @map("action_config") | 3449 |
| isEnabled | Boolean | is_enabled | @default(true) @map("is_enabled") | 3450 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3451 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 3452 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 3454 |
| event | Event? | virtual | @relation(fields: [universityId, eventId], references: [universityId, id], onDelete: SetNull) | 3455 |
| runs | AutomationRun[] | virtual | - | 3456 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,eventId -> Event(universityId,id); delete=SetNull.

Enum dependencies: none.

Implementation navigation: No direct delegate reference located in API source; schema-only capability needs follow-up.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-118: AutomationRun

Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE. Physical table: `automation_runs`. Schema evidence: `packages/db/prisma/schema.prisma:3463-3476`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `deny_unclassified_tenant_access`.

Primary key: ['id']. Unique constraints: none declared. Indexes: automationId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3464 |
| automationId | String | automation_id | @map("automation_id") @db.Uuid | 3465 |
| status | AutomationRunStatus | status | @default(SUCCESS) | 3466 |
| triggerEvent | String? | trigger_event | @map("trigger_event") @db.VarChar(100) | 3467 |
| executionLog | Json? | execution_log | @map("execution_log") | 3468 |
| durationMs | Int? | duration_ms | @map("duration_ms") | 3469 |
| executedAt | DateTime | executed_at | @default(now()) @map("executed_at") | 3470 |
| automation | Automation | virtual | @relation(fields: [automationId], references: [id], onDelete: Cascade) | 3472 |

Owning foreign keys: automationId -> Automation(id); delete=Cascade.

Enum dependencies: AutomationRunStatus.

Implementation navigation: No direct delegate reference located in API source; schema-only capability needs follow-up.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-119: ChannelIdentity

Domain: SECURITY, AUDIT, STATUS HISTORY & INFRASTRUCTURE. Physical table: `channel_identities`. Schema evidence: `packages/db/prisma/schema.prisma:3510-3530`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: channelType, externalUserId. Indexes: userId; universityId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3511 |
| userId | String | user_id | @map("user_id") @db.Uuid | 3512 |
| universityId | String? | university_id | @map("university_id") @db.Uuid | 3513 |
| channelType | ChannelType | channel_type | @map("channel_type") | 3514 |
| externalUserId | String | external_user_id | @map("external_user_id") @db.VarChar(255) | 3515 |
| handle | String? | handle | @db.VarChar(100) | 3516 |
| isVerified | Boolean | is_verified | @default(false) @map("is_verified") | 3517 |
| metadata | Json? | metadata | - | 3518 |
| verifiedAt | DateTime? | verified_at | @map("verified_at") | 3519 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3520 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 3521 |
| user | User | virtual | @relation(fields: [userId], references: [id], onDelete: Cascade) | 3523 |
| university | University? | virtual | @relation(fields: [universityId], references: [id], onDelete: SetNull) | 3524 |

Owning foreign keys: userId -> User(id); delete=Cascade; universityId -> University(id); delete=SetNull.

Enum dependencies: ChannelType.

Implementation navigation: No direct delegate reference located in API source; schema-only capability needs follow-up.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-120: AuditLog

Domain: SECURITY, AUDIT, STATUS HISTORY & INFRASTRUCTURE. Physical table: `audit_logs`. Schema evidence: `packages/db/prisma/schema.prisma:3532-3562`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; userId; actorMembershipId; agentRunId; entityType, entityId; action; createdAt.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3533 |
| universityId | String? | university_id | @map("university_id") @db.Uuid | 3534 |
| userId | String? | user_id | @map("user_id") @db.Uuid | 3535 |
| actorMembershipId | String? | actor_membership_id | @map("actor_membership_id") @db.Uuid | 3536 |
| actorType | ActorType | actor_type | @default(USER) @map("actor_type") | 3537 |
| agentRunId | String? | agent_run_id | @map("agent_run_id") @db.Uuid | 3538 |
| correlationId | String? | correlation_id | @map("correlation_id") @db.VarChar(100) | 3539 |
| action | String | action | @db.VarChar(100) | 3540 |
| entityType | String | entity_type | @map("entity_type") @db.VarChar(100) | 3541 |
| entityId | String? | entity_id | @map("entity_id") @db.Uuid | 3542 |
| oldValues | Json? | old_values | @map("old_values") | 3543 |
| newValues | Json? | new_values | @map("new_values") | 3544 |
| ipAddress | String? | ip_address | @map("ip_address") @db.VarChar(50) | 3545 |
| userAgent | String? | user_agent | @map("user_agent") @db.VarChar(500) | 3546 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3547 |
| university | University? | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 3549 |
| user | User? | virtual | @relation(fields: [userId], references: [id], onDelete: SetNull) | 3550 |
| actorMembership | UniversityMembership? | virtual | @relation("AuditActorMembership", fields: [actorMembershipId], references: [id], onDelete: SetNull) | 3551 |
| agentRun | AgentRun? | virtual | @relation(fields: [agentRunId], references: [id], onDelete: SetNull) | 3552 |

Owning foreign keys: universityId -> University(id); delete=Cascade; userId -> User(id); delete=SetNull; actorMembershipId -> UniversityMembership(id); delete=SetNull; agentRunId -> AgentRun(id); delete=SetNull.

Enum dependencies: ActorType.

Implementation navigation: `apps/api/src/core/audit.service.ts`; `apps/api/src/modules/06-finance/budget.service.ts`; `apps/api/src/modules/06-finance/expense.service.ts`; `apps/api/src/modules/09-comms/announcement.service.ts`; `apps/api/src/modules/10-liveops/event-status-update.service.ts`; `apps/api/src/modules/10-liveops/incident.service.ts`; `apps/api/src/modules/11-judging/judge-assignment.service.ts`; `apps/api/src/modules/11-judging/judging-rubric.service.ts`; `apps/api/src/modules/11-judging/results.service.ts`; `apps/api/src/modules/11-judging/scoring.service.ts`; `apps/api/src/modules/11-judging/submission.service.ts`; `apps/api/src/modules/12-post-event/event-report.service.ts`; `apps/api/src/modules/12-post-event/event-settlement.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-121: EntityStatusHistory

Domain: SECURITY, AUDIT, STATUS HISTORY & INFRASTRUCTURE. Physical table: `entity_status_histories`. Schema evidence: `packages/db/prisma/schema.prisma:3564-3587`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; entityType, entityId, createdAt; actorMembershipId; agentRunId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3565 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 3566 |
| entityType | String | entity_type | @map("entity_type") @db.VarChar(100) | 3567 |
| entityId | String | entity_id | @map("entity_id") @db.Uuid | 3568 |
| fromStatus | String? | from_status | @map("from_status") @db.VarChar(100) | 3569 |
| toStatus | String | to_status | @map("to_status") @db.VarChar(100) | 3570 |
| actorType | ActorType | actor_type | @default(USER) @map("actor_type") | 3571 |
| actorMembershipId | String? | actor_membership_id | @map("actor_membership_id") @db.Uuid | 3572 |
| agentRunId | String? | agent_run_id | @map("agent_run_id") @db.Uuid | 3573 |
| reason | String? | reason | @db.Text | 3574 |
| metadata | Json? | metadata | - | 3575 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3576 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 3578 |
| actorMembership | UniversityMembership? | virtual | @relation("StatusHistoryActor", fields: [universityId, actorMembershipId], references: [universityId, id], onDelete: SetNull) | 3579 |
| agentRun | AgentRun? | virtual | @relation(fields: [universityId, agentRunId], references: [universityId, id], onDelete: SetNull) | 3580 |

Owning foreign keys: universityId -> University(id); delete=Cascade; universityId,actorMembershipId -> UniversityMembership(universityId,id); delete=SetNull; universityId,agentRunId -> AgentRun(universityId,id); delete=SetNull.

Enum dependencies: ActorType.

Implementation navigation: `apps/api/src/core/state-machine.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-122: IdempotencyKey

Domain: SECURITY, AUDIT, STATUS HISTORY & INFRASTRUCTURE. Physical table: `idempotency_keys`. Schema evidence: `packages/db/prisma/schema.prisma:3589-3605`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `idempotency_key_private`, `worker_expired_idempotency_cleanup`, `worker_expired_idempotency_visibility`.

Primary key: ['id']. Unique constraints: idempotencyKey. Indexes: userId; expiresAt.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3590 |
| userId | String? | user_id | @map("user_id") @db.Uuid | 3591 |
| idempotencyKey | String | idempotency_key | @unique @map("idempotency_key") @db.VarChar(255) | 3592 |
| requestPath | String | request_path | @map("request_path") @db.VarChar(255) | 3593 |
| requestParams | Json? | request_params | @map("request_params") | 3594 |
| responseStatus | Int? | response_status | @map("response_status") | 3595 |
| responseBody | Json? | response_body | @map("response_body") | 3596 |
| expiresAt | DateTime | expires_at | @map("expires_at") | 3597 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3598 |
| user | User? | virtual | @relation(fields: [userId], references: [id], onDelete: Cascade) | 3600 |

Owning foreign keys: userId -> User(id); delete=Cascade.

Enum dependencies: none.

Implementation navigation: `apps/api/src/core/confirmation.service.ts`; `apps/api/src/core/idempotency.service.ts`; `apps/api/src/core/policy-engine.ts`; `apps/api/src/core/tool-registry.ts`; `apps/api/src/server.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-123: File

Domain: SECURITY, AUDIT, STATUS HISTORY & INFRASTRUCTURE. Physical table: `files`. Schema evidence: `packages/db/prisma/schema.prisma:3607-3638`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `file_signed_capability_read`, `file_tenant_write`.

Primary key: ['id']. Unique constraints: fileKey; universityId, id. Indexes: universityId; uploadedByUserId; mimeType.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3608 |
| universityId | String | university_id | @map("university_id") @db.Uuid | 3609 |
| fileName | String | file_name | @map("file_name") @db.VarChar(255) | 3610 |
| fileKey | String | file_key | @unique @map("file_key") @db.VarChar(500) | 3611 |
| mimeType | String | mime_type | @map("mime_type") @db.VarChar(100) | 3612 |
| fileSizeBytes | BigInt | file_size_bytes | @map("file_size_bytes") | 3613 |
| storageProvider | StorageProvider | storage_provider | @default(LOCAL) @map("storage_provider") | 3614 |
| storagePath | String | storage_path | @map("storage_path") @db.Text | 3615 |
| bucketName | String? | bucket_name | @map("bucket_name") @db.VarChar(100) | 3616 |
| checksum | String? | checksum | @db.VarChar(100) | 3617 |
| isPublic | Boolean | is_public | @default(false) @map("is_public") | 3618 |
| uploadedByUserId | String? | uploaded_by_user_id | @map("uploaded_by_user_id") @db.Uuid | 3619 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3620 |
| updatedAt | DateTime | updated_at | @updatedAt @map("updated_at") | 3621 |
| university | University | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 3623 |
| uploadedBy | User? | virtual | @relation("FileUploader", fields: [uploadedByUserId], references: [id], onDelete: SetNull) | 3624 |
| accessGrants | FileAccessGrant[] | virtual | - | 3625 |
| messageAttachments | MessageAttachment[] | virtual | @relation("ChatMessageAttachmentFile") | 3626 |
| eventDocuments | EventDocument[] | virtual | @relation("EventDocumentFile") | 3627 |
| expenseReceipts | ExpenseReceipt[] | virtual | @relation("ExpenseReceiptFile") | 3628 |
| submissionFiles | SubmissionFile[] | virtual | @relation("SubmissionAttachmentFile") | 3629 |
| certificateTemplates | CertificateTemplate[] | virtual | @relation("CertificateBackgroundFile") | 3630 |
| issuedCertificates | Certificate[] | virtual | @relation("IssuedCertificateFile") | 3631 |

Owning foreign keys: universityId -> University(id); delete=Cascade; uploadedByUserId -> User(id); delete=SetNull.

Enum dependencies: StorageProvider.

Implementation navigation: `apps/api/src/modules/03-events/schedule.service.ts`; `apps/api/src/modules/06-finance/expense.service.ts`; `apps/api/src/modules/12-post-event/certificate.service.ts`; `apps/api/src/modules/13-agent/message.service.ts`; `apps/api/src/modules/14-infra/file.routes.ts`; `apps/api/src/modules/14-infra/file.service.ts`.

Integrity review: Monetary/count BigInt values require safe JSON serialization. Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-124: FileAccessGrant

Domain: SECURITY, AUDIT, STATUS HISTORY & INFRASTRUCTURE. Physical table: `file_access_grants`. Schema evidence: `packages/db/prisma/schema.prisma:3640-3657`.

Ownership: No direct universityId: inspect parent-derived, user-private or global/bootstrap policy. Rehearsal RLS enabled/forced: True/True. Policies: `file_access_grant_tenant`.

Primary key: ['id']. Unique constraints: none declared. Indexes: fileId; userId; universityMembershipId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3641 |
| fileId | String | file_id | @map("file_id") @db.Uuid | 3642 |
| userId | String? | user_id | @map("user_id") @db.Uuid | 3643 |
| universityMembershipId | String? | university_membership_id | @map("university_membership_id") @db.Uuid | 3644 |
| permission | FilePermission | permission | @default(READ) | 3645 |
| grantedAt | DateTime | granted_at | @default(now()) @map("granted_at") | 3646 |
| expiresAt | DateTime? | expires_at | @map("expires_at") | 3647 |
| file | File | virtual | @relation(fields: [fileId], references: [id], onDelete: Cascade) | 3649 |
| user | User? | virtual | @relation(fields: [userId], references: [id], onDelete: Cascade) | 3650 |
| membership | UniversityMembership? | virtual | @relation(fields: [universityMembershipId], references: [id], onDelete: Cascade) | 3651 |

Owning foreign keys: fileId -> File(id); delete=Cascade; userId -> User(id); delete=Cascade; universityMembershipId -> UniversityMembership(id); delete=Cascade.

Enum dependencies: FilePermission.

Implementation navigation: `apps/api/src/modules/03-events/schedule.service.ts`; `apps/api/src/modules/12-post-event/certificate.service.ts`; `apps/api/src/modules/13-agent/message.service.ts`; `apps/api/src/modules/14-infra/file.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.

## DATA-125: OutboxEvent

Domain: SECURITY, AUDIT, STATUS HISTORY & INFRASTRUCTURE. Physical table: `outbox_events`. Schema evidence: `packages/db/prisma/schema.prisma:3659-3679`.

Ownership: Direct university ownership via universityId. Rehearsal RLS enabled/forced: True/True. Policies: `tenant_isolation`.

Primary key: ['id']. Unique constraints: none declared. Indexes: universityId; status, scheduledFor; aggregateType, aggregateId.

| Field | Type | Column | Schema attributes | Line |
| --- | --- | --- | --- | --- |
| id | String | id | @id @default(uuid()) @db.Uuid | 3660 |
| universityId | String? | university_id | @map("university_id") @db.Uuid | 3661 |
| aggregateType | String | aggregate_type | @map("aggregate_type") @db.VarChar(100) | 3662 |
| aggregateId | String | aggregate_id | @map("aggregate_id") @db.Uuid | 3663 |
| eventType | String | event_type | @map("event_type") @db.VarChar(100) | 3664 |
| payload | Json | payload | - | 3665 |
| status | OutboxStatus | status | @default(PENDING) | 3666 |
| retryCount | Int | retry_count | @default(0) @map("retry_count") | 3667 |
| scheduledFor | DateTime | scheduled_for | @default(now()) @map("scheduled_for") | 3668 |
| processedAt | DateTime? | processed_at | @map("processed_at") | 3669 |
| errorMessage | String? | error_message | @map("error_message") @db.Text | 3670 |
| createdAt | DateTime | created_at | @default(now()) @map("created_at") | 3671 |
| university | University? | virtual | @relation(fields: [universityId], references: [id], onDelete: Cascade) | 3673 |

Owning foreign keys: universityId -> University(id); delete=Cascade.

Enum dependencies: OutboxStatus.

Implementation navigation: `apps/api/src/core/state-machine.service.ts`; `apps/api/src/modules/01-identity/university.service.ts`; `apps/api/src/modules/04-governance/governance.service.ts`; `apps/api/src/modules/07-logistics/resource.service.ts`; `apps/api/src/modules/07-logistics/venue.service.ts`; `apps/api/src/modules/09-comms/announcement.service.ts`.

Integrity review: Parent foreign keys define ownership; row visibility alone does not grant business authorization. Consult Appendix C for exact catalog policy predicates.
