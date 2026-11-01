# Appendix B. Complete enum dictionary

## UniversityStatus

Evidence: `packages/db/prisma/schema.prisma:14`. Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT.

`PENDING`, `ACTIVE`, `SUSPENDED`, `ARCHIVED`.

## CommonStatus

Evidence: `packages/db/prisma/schema.prisma:21`. Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT.

`ACTIVE`, `INACTIVE`, `ARCHIVED`.

## AccountStatus

Evidence: `packages/db/prisma/schema.prisma:27`. Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT.

`PENDING_VERIFICATION`, `ACTIVE`, `SUSPENDED`, `DEACTIVATED`.

## MembershipStatus

Evidence: `packages/db/prisma/schema.prisma:34`. Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT.

`INVITED`, `ACTIVE`, `ON_LEAVE`, `ALUMNI`, `SUSPENDED`, `TERMINATED`.

## CalendarEventType

Evidence: `packages/db/prisma/schema.prisma:43`. Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT.

`HOLIDAY`, `EXAM`, `ACADEMIC_DEADLINE`, `REGISTRATION_PERIOD`, `SEMESTER_BREAK`, `OTHER`.

## InvitationStatus

Evidence: `packages/db/prisma/schema.prisma:52`. Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT.

`PENDING`, `ACCEPTED`, `EXPIRED`, `REVOKED`.

## VerificationPurpose

Evidence: `packages/db/prisma/schema.prisma:59`. Domain: UNIVERSITY, IDENTITY & WEB SESSION MANAGEMENT.

`EMAIL_VERIFY`, `LOGIN_OTP`, `PASSWORD_RESET`, `CHANNEL_LINK`.

## ClubRole

Evidence: `packages/db/prisma/schema.prisma:533`. Domain: ROLES, PERMISSIONS AND ORGANIZATION.

`PRESIDENT`, `VICE_PRESIDENT`, `SECRETARY`, `TREASURER`, `FACULTY_COORDINATOR`, `LEAD`, `CORE_MEMBER`, `MEMBER`, `ALUMNI_MENTOR`.

## EventType

Evidence: `packages/db/prisma/schema.prisma:702`. Domain: EVENT MANAGEMENT AND PLANNING.

`IN_PERSON`, `ONLINE`, `HYBRID`.

## EventStatus

Evidence: `packages/db/prisma/schema.prisma:708`. Domain: EVENT MANAGEMENT AND PLANNING.

`DRAFT`, `PROPOSED`, `UNDER_REVIEW`, `APPROVED`, `PUBLISHED`, `REGISTRATION_OPEN`, `REGISTRATION_CLOSED`, `ONGOING`, `COMPLETED`, `CANCELLED`, `POSTPONED`.

## EventVisibility

Evidence: `packages/db/prisma/schema.prisma:722`. Domain: EVENT MANAGEMENT AND PLANNING.

`PUBLIC`, `INTERNAL`, `PRIVATE`.

## ProposalStatus

Evidence: `packages/db/prisma/schema.prisma:728`. Domain: EVENT MANAGEMENT AND PLANNING.

`DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `CHANGES_REQUESTED`, `APPROVED`, `REJECTED`.

## ApprovalSubjectType

Evidence: `packages/db/prisma/schema.prisma:1042`. Domain: APPROVAL AND GOVERNANCE.

`EVENT_PROPOSAL`, `EXPENSE_REQUEST`, `VENUE_BOOKING`, `RESOURCE_BOOKING`, `BUDGET_REVISION`.

## ApprovalRequestStatus

Evidence: `packages/db/prisma/schema.prisma:1050`. Domain: APPROVAL AND GOVERNANCE.

`PENDING`, `IN_REVIEW`, `APPROVED`, `REJECTED`, `CHANGES_REQUESTED`, `CANCELLED`, `ESCALATED`.

## ApprovalStepStatus

Evidence: `packages/db/prisma/schema.prisma:1060`. Domain: APPROVAL AND GOVERNANCE.

`PENDING`, `IN_REVIEW`, `APPROVED`, `REJECTED`, `CHANGES_REQUESTED`, `SKIPPED`.

## ApprovalDecisionType

Evidence: `packages/db/prisma/schema.prisma:1069`. Domain: APPROVAL AND GOVERNANCE.

`APPROVE`, `REJECT`, `REQUEST_REVISION`, `DELEGATE`.

## TaskPriority

Evidence: `packages/db/prisma/schema.prisma:1246`. Domain: TEAM AND TASK MANAGEMENT.

`LOW`, `MEDIUM`, `HIGH`, `URGENT`.

## TaskStatus

Evidence: `packages/db/prisma/schema.prisma:1253`. Domain: TEAM AND TASK MANAGEMENT.

`TODO`, `IN_PROGRESS`, `IN_REVIEW`, `BLOCKED`, `COMPLETED`, `CANCELLED`.

## TaskDependencyType

Evidence: `packages/db/prisma/schema.prisma:1262`. Domain: TEAM AND TASK MANAGEMENT.

`FINISH_TO_START`, `START_TO_START`, `FINISH_TO_FINISH`.

## EventStaffStatus

Evidence: `packages/db/prisma/schema.prisma:1319`. Domain: TEAM AND TASK MANAGEMENT.

`ACTIVE`, `REVOKED`, `EXPIRED`.

## EventStaffPermission

Evidence: `packages/db/prisma/schema.prisma:1325`. Domain: TEAM AND TASK MANAGEMENT.

`CHECK_IN_OPERATOR`, `SESSION_OPERATOR`, `REGISTRATION_DESK`, `LOGISTICS_SUPPORT`, `HOSPITALITY_LIAISON`, `TECHNICAL_SUPPORT`.

## ExpenseRequestStatus

Evidence: `packages/db/prisma/schema.prisma:1472`. Domain: FINANCE AND SPONSORSHIP.

`PENDING`, `APPROVED`, `REJECTED`, `DISBURSED`, `CANCELLED`.

## ExpenseStatus

Evidence: `packages/db/prisma/schema.prisma:1480`. Domain: FINANCE AND SPONSORSHIP.

`RECORDED`, `SETTLED`, `DISPUTED`, `VOIDED`.

## PaymentMode

Evidence: `packages/db/prisma/schema.prisma:1487`. Domain: FINANCE AND SPONSORSHIP.

`BANK_TRANSFER`, `UPI`, `CASH`, `CARD`, `CHEQUE`, `REIMBURSEMENT`.

## SponsorshipStatus

Evidence: `packages/db/prisma/schema.prisma:1496`. Domain: FINANCE AND SPONSORSHIP.

`PLEDGED`, `CONTRACTED`, `INVOICED`, `PAID`, `CANCELLED`.

## TransactionType

Evidence: `packages/db/prisma/schema.prisma:1504`. Domain: FINANCE AND SPONSORSHIP.

`CREDIT`, `DEBIT`.

## TransactionSourceType

Evidence: `packages/db/prisma/schema.prisma:1509`. Domain: FINANCE AND SPONSORSHIP.

`SPONSORSHIP`, `TICKET_SALE`, `EXPENSE`, `REIMBURSEMENT`, `GRANT`, `REFUND`.

## TransactionStatus

Evidence: `packages/db/prisma/schema.prisma:1518`. Domain: FINANCE AND SPONSORSHIP.

`PENDING`, `COMPLETED`, `FAILED`, `REVERSED`.

## VenueType

Evidence: `packages/db/prisma/schema.prisma:1756`. Domain: VENUE AND RESOURCE MANAGEMENT.

`AUDITORIUM`, `CLASSROOM`, `LAB`, `SEMINAR_HALL`, `OPEN_GROUND`, `SPORTS_COMPLEX`, `MEETING_ROOM`, `OTHER`.

## BookingStatus

Evidence: `packages/db/prisma/schema.prisma:1767`. Domain: VENUE AND RESOURCE MANAGEMENT.

`PENDING`, `CONFIRMED`, `REJECTED`, `CANCELLED`.

## ResourceStatus

Evidence: `packages/db/prisma/schema.prisma:1774`. Domain: VENUE AND RESOURCE MANAGEMENT.

`AVAILABLE`, `IN_USE`, `UNDER_MAINTENANCE`, `RETIRED`.

## InventoryMovementType

Evidence: `packages/db/prisma/schema.prisma:1781`. Domain: VENUE AND RESOURCE MANAGEMENT.

`CHECKOUT`, `CHECKIN`, `MAINTENANCE`, `RELOCATION`, `AUDIT_ADJUSTMENT`.

## QuestionType

Evidence: `packages/db/prisma/schema.prisma:1949`. Domain: REGISTRATION AND ATTENDANCE.

`TEXT`, `TEXTAREA`, `NUMBER`, `SINGLE_SELECT`, `MULTI_SELECT`, `FILE_UPLOAD`, `BOOLEAN`.

## RegistrationStatus

Evidence: `packages/db/prisma/schema.prisma:1959`. Domain: REGISTRATION AND ATTENDANCE.

`PENDING_PAYMENT`, `CONFIRMED`, `WAITLISTED`, `CANCELLED`, `REJECTED`.

## TicketStatus

Evidence: `packages/db/prisma/schema.prisma:1967`. Domain: REGISTRATION AND ATTENDANCE.

`ACTIVE`, `USED`, `CANCELLED`, `TRANSFERRED`.

## WaitlistStatus

Evidence: `packages/db/prisma/schema.prisma:1974`. Domain: REGISTRATION AND ATTENDANCE.

`WAITING`, `OFFERED`, `ACCEPTED`, `EXPIRED`, `CANCELLED`.

## CheckInMethod

Evidence: `packages/db/prisma/schema.prisma:1982`. Domain: REGISTRATION AND ATTENDANCE.

`QR_SCAN`, `MANUAL_SEARCH`, `RFID_NFC`, `FACIAL_RECOGNITION`, `CODE_ENTRY`.

## AttendanceStatus

Evidence: `packages/db/prisma/schema.prisma:1990`. Domain: REGISTRATION AND ATTENDANCE.

`ACTIVE`, `VOIDED`.

## AnnouncementAudience

Evidence: `packages/db/prisma/schema.prisma:2233`. Domain: COMMUNICATION AND NOTIFICATIONS.

`ALL`, `STUDENTS`, `FACULTY`, `EVENT_REGISTRANTS`, `CLUB_MEMBERS`, `COMMITTEE_MEMBERS`.

## AnnouncementPriority

Evidence: `packages/db/prisma/schema.prisma:2242`. Domain: COMMUNICATION AND NOTIFICATIONS.

`LOW`, `NORMAL`, `HIGH`, `CRITICAL`.

## DeliveryChannel

Evidence: `packages/db/prisma/schema.prisma:2249`. Domain: COMMUNICATION AND NOTIFICATIONS.

`IN_APP`, `EMAIL`, `WHATSAPP`, `SLACK`, `TELEGRAM`, `SMS`, `PUSH`.

## DeliveryStatus

Evidence: `packages/db/prisma/schema.prisma:2259`. Domain: COMMUNICATION AND NOTIFICATIONS.

`PENDING`, `SENT`, `DELIVERED`, `FAILED`, `RETRYING`.

## NotificationType

Evidence: `packages/db/prisma/schema.prisma:2267`. Domain: COMMUNICATION AND NOTIFICATIONS.

`GENERAL`, `EVENT_UPDATE`, `TASK_ASSIGNED`, `APPROVAL_REQUIRED`, `APPROVAL_RESULT`, `SYSTEM_ALERT`.

## ReadinessStatus

Evidence: `packages/db/prisma/schema.prisma:2385`. Domain: LIVE EVENT OPERATIONS.

`DRAFT`, `IN_PROGRESS`, `READY`, `BLOCKED`, `COMPLETED`.

## IncidentSeverity

Evidence: `packages/db/prisma/schema.prisma:2393`. Domain: LIVE EVENT OPERATIONS.

`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`.

## IncidentStatus

Evidence: `packages/db/prisma/schema.prisma:2400`. Domain: LIVE EVENT OPERATIONS.

`OPEN`, `INVESTIGATING`, `MITIGATED`, `RESOLVED`, `CLOSED`.

## LiveUpdateType

Evidence: `packages/db/prisma/schema.prisma:2408`. Domain: LIVE EVENT OPERATIONS.

`GENERAL`, `DELAY`, `VENUE_CHANGE`, `EMERGENCY`, `ANNOUNCEMENT`, `RESULTS`.

## SubmissionStatus

Evidence: `packages/db/prisma/schema.prisma:2523`. Domain: JUDGING AND RESULTS.

`DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `SCORED`, `DISQUALIFIED`.

## FeedbackQuestionType

Evidence: `packages/db/prisma/schema.prisma:2716`. Domain: POST-EVENT MANAGEMENT.

`RATING`, `TEXT`, `MULTIPLE_CHOICE`, `NPS`.

## ReportStatus

Evidence: `packages/db/prisma/schema.prisma:2723`. Domain: POST-EVENT MANAGEMENT.

`DRAFT`, `IN_REVIEW`, `PUBLISHED`, `ARCHIVED`.

## SettlementStatus

Evidence: `packages/db/prisma/schema.prisma:2730`. Domain: POST-EVENT MANAGEMENT.

`DRAFT`, `IN_REVIEW`, `SETTLED`, `DISPUTED`.

## ChannelType

Evidence: `packages/db/prisma/schema.prisma:2958`. Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE.

`WEB`, `API`, `WHATSAPP`, `SLACK`, `TELEGRAM`, `INTERNAL`.

## MessageSenderType

Evidence: `packages/db/prisma/schema.prisma:2967`. Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE.

`USER`, `AGENT`, `SYSTEM`, `TOOL`.

## AgentRunTriggerType

Evidence: `packages/db/prisma/schema.prisma:2974`. Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE.

`USER_MESSAGE`, `CONFIRMATION_CALLBACK`, `WORKFLOW`, `AUTOMATION`, `SCHEDULE`.

## AgentRunStatus

Evidence: `packages/db/prisma/schema.prisma:2982`. Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE.

`PENDING`, `RUNNING`, `AWAITING_CONFIRMATION`, `COMPLETED`, `FAILED`, `CANCELLED`.

## RiskTier

Evidence: `packages/db/prisma/schema.prisma:2991`. Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE.

`T0`, `T1`, `T2`, `T3`.

## ConfirmationStatus

Evidence: `packages/db/prisma/schema.prisma:2998`. Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE.

`PENDING`, `CONFIRMED`, `REJECTED`, `EXPIRED`.

## MemoryScope

Evidence: `packages/db/prisma/schema.prisma:3005`. Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE.

`TENANT`, `EVENT`, `USER`.

## PlanStatus

Evidence: `packages/db/prisma/schema.prisma:3011`. Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE.

`DRAFT`, `IN_PROGRESS`, `COMPLETED`, `FAILED`, `REVISED`.

## StepStatus

Evidence: `packages/db/prisma/schema.prisma:3019`. Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE.

`PENDING`, `RUNNING`, `AWAITING_CONFIRMATION`, `COMPLETED`, `FAILED`, `SKIPPED`.

## WorkflowTriggerType

Evidence: `packages/db/prisma/schema.prisma:3028`. Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE.

`EVENT_CREATED`, `PROPOSAL_SUBMITTED`, `REGISTRATION_RECEIVED`, `INCIDENT_REPORTED`, `SCHEDULE_CRON`, `MANUAL`.

## WorkflowInstanceStatus

Evidence: `packages/db/prisma/schema.prisma:3037`. Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE.

`PENDING`, `RUNNING`, `PAUSED`, `COMPLETED`, `FAILED`, `CANCELLED`.

## AutomationRunStatus

Evidence: `packages/db/prisma/schema.prisma:3046`. Domain: AI AGENT, WEB CHAT CONVERSATIONS & WORKFLOW ENGINE.

`SUCCESS`, `FAILED`, `SKIPPED`.

## ActorType

Evidence: `packages/db/prisma/schema.prisma:3482`. Domain: SECURITY, AUDIT, STATUS HISTORY & INFRASTRUCTURE.

`USER`, `AGENT`, `SYSTEM`, `WORKFLOW`, `SCHEDULER`.

## StorageProvider

Evidence: `packages/db/prisma/schema.prisma:3490`. Domain: SECURITY, AUDIT, STATUS HISTORY & INFRASTRUCTURE.

`LOCAL`, `S3`, `GCS`, `AZURE`.

## FilePermission

Evidence: `packages/db/prisma/schema.prisma:3497`. Domain: SECURITY, AUDIT, STATUS HISTORY & INFRASTRUCTURE.

`READ`, `WRITE`, `ADMIN`.

## OutboxStatus

Evidence: `packages/db/prisma/schema.prisma:3503`. Domain: SECURITY, AUDIT, STATUS HISTORY & INFRASTRUCTURE.

`PENDING`, `PUBLISHED`, `FAILED`, `RETRYING`.

