# Appendix G. Complete owning relationship index

One row per owning Prisma relation (300); inverse list properties are not double counted. Optionality is the foreign-key-bearing relation requirement. Uniqueness on FK fields can make reverse cardinality one-to-one; inspect model dictionary and catalog constraints.


| Source | FK columns | Target / references | Required | Delete |
| --- | --- | --- | --- | --- |
| Campus | universityId | University / id | True | Cascade |
| Department | universityId | University / id | True | Cascade |
| Department | universityId, campusId | Campus / universityId, id | False | SetNull |
| AcademicTerm | universityId | University / id | True | Cascade |
| AcademicCalendar | universityId | University / id | True | Cascade |
| AcademicCalendar | universityId, academicTermId | AcademicTerm / universityId, id | True | Cascade |
| AcademicCalendarEvent | universityId | University / id | True | Cascade |
| AcademicCalendarEvent | universityId, academicCalendarId | AcademicCalendar / universityId, id | True | Cascade |
| UserSession | userId | User / id | True | Cascade |
| UserSession | activeMembershipId | UniversityMembership / id | False | SetNull |
| VerificationToken | userId | User / id | False | Cascade |
| UniversityMembership | universityId | University / id | True | Cascade |
| UniversityMembership | userId | User / id | True | Cascade |
| UniversityMembership | universityId, campusId | Campus / universityId, id | False | SetNull |
| UniversityMembership | universityId, departmentId | Department / universityId, id | False | SetNull |
| UserInvitation | universityId | University / id | True | Cascade |
| UserInvitation | universityId, invitedByMembershipId | UniversityMembership / universityId, id | False | SetNull |
| UserProfile | userId | User / id | True | Cascade |
| Role | universityId | University / id | False | Cascade |
| RolePermission | roleId | Role / id | True | Cascade |
| RolePermission | permissionId | Permission / id | True | Cascade |
| MembershipRole | universityMembershipId | UniversityMembership / id | True | Cascade |
| MembershipRole | roleId | Role / id | True | Cascade |
| Club | universityId | University / id | True | Cascade |
| Club | universityId, campusId | Campus / universityId, id | False | SetNull |
| Club | universityId, departmentId | Department / universityId, id | False | SetNull |
| ClubMembership | clubId | Club / id | True | Cascade |
| ClubMembership | universityMembershipId | UniversityMembership / id | True | Cascade |
| Committee | universityId | University / id | True | Cascade |
| CommitteeMembership | committeeId | Committee / id | True | Cascade |
| CommitteeMembership | universityMembershipId | UniversityMembership / id | True | Cascade |
| EventCategory | universityId | University / id | True | Cascade |
| Event | universityId | University / id | True | Cascade |
| Event | universityId, campusId | Campus / universityId, id | False | SetNull |
| Event | universityId, departmentId | Department / universityId, id | False | SetNull |
| Event | universityId, clubId | Club / universityId, id | False | SetNull |
| Event | universityId, categoryId | EventCategory / universityId, id | True | Restrict |
| EventProposal | universityId | University / id | True | Cascade |
| EventProposal | universityId, eventId | Event / universityId, id | True | Cascade |
| EventProposal | universityId, proposedByMembershipId | UniversityMembership / universityId, id | True | Restrict |
| ProposalVersion | eventProposalId | EventProposal / id | True | Cascade |
| ProposalVersion | createdByMembershipId | UniversityMembership / id | True | Restrict |
| ProposalComment | eventProposalId | EventProposal / id | True | Cascade |
| ProposalComment | authorMembershipId | UniversityMembership / id | True | Cascade |
| EventScheduleItem | universityId | University / id | True | Cascade |
| EventScheduleItem | universityId, eventId | Event / universityId, id | True | Cascade |
| EventSession | universityId | University / id | True | Cascade |
| EventSession | universityId, eventId | Event / universityId, id | True | Cascade |
| EventDependency | universityId | University / id | True | Cascade |
| EventDependency | universityId, eventId | Event / universityId, id | True | Cascade |
| EventDependency | universityId, dependsOnEventId | Event / universityId, id | True | Restrict |
| EventDocument | universityId | University / id | True | Cascade |
| EventDocument | universityId, eventId | Event / universityId, id | True | Cascade |
| EventDocument | fileId | File / id | False | SetNull |
| EventTag | universityId | University / id | True | Cascade |
| EventTagAssignment | eventId | Event / id | True | Cascade |
| EventTagAssignment | eventTagId | EventTag / id | True | Cascade |
| ApprovalPolicy | universityId | University / id | True | Cascade |
| ApprovalPolicyStep | approvalPolicyId | ApprovalPolicy / id | True | Cascade |
| ApprovalPolicyStep | approverRoleId | Role / id | False | SetNull |
| ApprovalPolicyStep | specificMembershipId | UniversityMembership / id | False | SetNull |
| ApprovalSubject | universityId | University / id | True | Cascade |
| ApprovalSubject | universityId, eventId | Event / universityId, id | False | Cascade |
| ApprovalSubject | universityId, eventProposalId | EventProposal / universityId, id | False | Cascade |
| ApprovalSubject | universityId, expenseRequestId | ExpenseRequest / universityId, id | False | Cascade |
| ApprovalSubject | universityId, venueBookingId | VenueBooking / universityId, id | False | Cascade |
| ApprovalSubject | universityId, resourceBookingId | ResourceBooking / universityId, id | False | Cascade |
| ApprovalSubject | budgetRevisionId | BudgetRevision / id | False | Cascade |
| ApprovalRequest | universityId | University / id | True | Cascade |
| ApprovalRequest | universityId, approvalSubjectId | ApprovalSubject / universityId, id | True | Cascade |
| ApprovalRequest | universityId, approvalPolicyId | ApprovalPolicy / universityId, id | False | SetNull |
| ApprovalRequest | universityId, requestedByMembershipId | UniversityMembership / universityId, id | True | Restrict |
| ApprovalRequestStep | approvalRequestId | ApprovalRequest / id | True | Cascade |
| ApprovalRequestStep | assignedMembershipId | UniversityMembership / id | False | SetNull |
| ApprovalRequestStep | assignedRoleId | Role / id | False | SetNull |
| ApprovalDecision | approvalRequestStepId | ApprovalRequestStep / id | True | Cascade |
| ApprovalDecision | decidedByMembershipId | UniversityMembership / id | True | Restrict |
| ApprovalDelegation | universityId | University / id | True | Cascade |
| ApprovalDelegation | universityId, delegatorMembershipId | UniversityMembership / universityId, id | True | Cascade |
| ApprovalDelegation | universityId, delegateeMembershipId | UniversityMembership / universityId, id | True | Cascade |
| Team | universityId | University / id | True | Cascade |
| Team | universityId, eventId | Event / universityId, id | True | Cascade |
| Team | universityId, teamLeadMembershipId | UniversityMembership / universityId, id | False | SetNull |
| Team | universityId, archivedByMembershipId | UniversityMembership / universityId, id | False | SetNull |
| TeamMember | teamId | Team / id | True | Cascade |
| TeamMember | universityMembershipId | UniversityMembership / id | True | Cascade |
| EventStaffAssignment | universityId | University / id | True | Cascade |
| EventStaffAssignment | universityId, eventId | Event / universityId, id | True | Cascade |
| EventStaffAssignment | universityMembershipId | UniversityMembership / id | True | Cascade |
| EventStaffAssignment | teamId | Team / id | False | SetNull |
| EventStaffAssignment | assignedByMembershipId | UniversityMembership / id | True | Restrict |
| EventStaffAssignment | revokedByMembershipId | UniversityMembership / id | False | SetNull |
| Task | universityId | University / id | True | Cascade |
| Task | universityId, eventId | Event / universityId, id | True | Cascade |
| Task | universityId, teamId | Team / universityId, id | False | SetNull |
| Task | universityId, createdByMembershipId | UniversityMembership / universityId, id | True | Restrict |
| TaskAssignment | taskId | Task / id | True | Cascade |
| TaskAssignment | universityMembershipId | UniversityMembership / id | True | Cascade |
| TaskComment | taskId | Task / id | True | Cascade |
| TaskComment | authorMembershipId | UniversityMembership / id | True | Cascade |
| TaskDependency | taskId | Task / id | True | Cascade |
| TaskDependency | dependsOnTaskId | Task / id | True | Cascade |
| TaskChecklist | taskId | Task / id | True | Cascade |
| TaskChecklist | completedByMembershipId | UniversityMembership / id | False | SetNull |
| Budget | universityId | University / id | True | Cascade |
| Budget | universityId, eventId | Event / universityId, id | True | Cascade |
| BudgetItem | budgetId | Budget / id | True | Cascade |
| BudgetRevision | budgetId | Budget / id | True | Cascade |
| BudgetRevision | requestedByMembershipId | UniversityMembership / id | True | Restrict |
| ExpenseRequest | universityId | University / id | True | Cascade |
| ExpenseRequest | universityId, eventId | Event / universityId, id | True | Cascade |
| ExpenseRequest | budgetItemId | BudgetItem / id | False | SetNull |
| ExpenseRequest | universityId, requestedByMembershipId | UniversityMembership / universityId, id | True | Restrict |
| Expense | universityId | University / id | True | Cascade |
| Expense | universityId, eventId | Event / universityId, id | True | Cascade |
| Expense | universityId, expenseRequestId | ExpenseRequest / universityId, id | False | SetNull |
| Expense | budgetItemId | BudgetItem / id | False | SetNull |
| ExpenseReceipt | expenseId | Expense / id | True | Cascade |
| ExpenseReceipt | fileId | File / id | False | SetNull |
| Sponsor | universityId | University / id | True | Cascade |
| SponsorshipPackage | universityId | University / id | True | Cascade |
| SponsorshipPackage | universityId, eventId | Event / universityId, id | False | SetNull |
| Sponsorship | universityId | University / id | True | Cascade |
| Sponsorship | universityId, eventId | Event / universityId, id | True | Cascade |
| Sponsorship | universityId, sponsorId | Sponsor / universityId, id | True | Restrict |
| Sponsorship | universityId, sponsorshipPackageId | SponsorshipPackage / universityId, id | False | SetNull |
| FinancialTransaction | universityId | University / id | True | Cascade |
| FinancialTransaction | universityId, eventId | Event / universityId, id | True | Cascade |
| Venue | universityId | University / id | True | Cascade |
| Venue | universityId, campusId | Campus / universityId, id | True | Cascade |
| VenueBooking | universityId | University / id | True | Cascade |
| VenueBooking | universityId, eventId | Event / universityId, id | True | Cascade |
| VenueBooking | universityId, venueId | Venue / universityId, id | True | Cascade |
| VenueBooking | universityId, bookedByMembershipId | UniversityMembership / universityId, id | True | Restrict |
| ResourceCategory | universityId | University / id | True | Cascade |
| Resource | universityId | University / id | True | Cascade |
| Resource | universityId, campusId | Campus / universityId, id | True | Cascade |
| Resource | universityId, categoryId | ResourceCategory / universityId, id | True | Restrict |
| ResourceBooking | universityId | University / id | True | Cascade |
| ResourceBooking | universityId, eventId | Event / universityId, id | True | Cascade |
| ResourceBooking | universityId, resourceId | Resource / universityId, id | True | Cascade |
| ResourceBooking | universityId, bookedByMembershipId | UniversityMembership / universityId, id | True | Restrict |
| ResourceInventoryMovement | resourceId | Resource / id | True | Cascade |
| ResourceInventoryMovement | bookingId | ResourceBooking / id | False | SetNull |
| ResourceInventoryMovement | handledByMembershipId | UniversityMembership / id | True | Restrict |
| RegistrationForm | universityId | University / id | True | Cascade |
| RegistrationForm | universityId, eventId | Event / universityId, id | True | Cascade |
| RegistrationQuestion | registrationFormId | RegistrationForm / id | True | Cascade |
| RegistrationOption | registrationQuestionId | RegistrationQuestion / id | True | Cascade |
| Registration | universityId | University / id | True | Cascade |
| Registration | universityId, eventId | Event / universityId, id | True | Cascade |
| Registration | userId | User / id | False | SetNull |
| Registration | universityId, universityMembershipId | UniversityMembership / universityId, id | False | SetNull |
| Registration | universityId, registrationFormId | RegistrationForm / universityId, id | False | SetNull |
| RegistrationAnswer | registrationId | Registration / id | True | Cascade |
| RegistrationAnswer | registrationQuestionId | RegistrationQuestion / id | True | Cascade |
| Ticket | registrationId | Registration / id | True | Cascade |
| WaitlistEntry | universityId | University / id | True | Cascade |
| WaitlistEntry | universityId, eventId | Event / universityId, id | True | Cascade |
| WaitlistEntry | userId | User / id | False | SetNull |
| WaitlistEntry | universityId, universityMembershipId | UniversityMembership / universityId, id | False | SetNull |
| WaitlistEntry | registrationId | Registration / id | False | SetNull |
| WaitlistEntry | universityId, registrationFormId | RegistrationForm / universityId, id | False | SetNull |
| AttendanceRecord | universityId | University / id | True | Cascade |
| AttendanceRecord | universityId, eventId | Event / universityId, id | True | Cascade |
| AttendanceRecord | eventSessionId | EventSession / id | False | SetNull |
| AttendanceRecord | universityId, registrationId | Registration / universityId, id | False | SetNull |
| AttendanceRecord | ticketId | Ticket / id | False | SetNull |
| AttendanceRecord | participantUserId | User / id | False | SetNull |
| AttendanceRecord | universityId, checkedInByMembershipId | UniversityMembership / universityId, id | True | Restrict |
| AttendanceRecord | universityId, invalidatedByMembershipId | UniversityMembership / universityId, id | False | SetNull |
| RegistrationGroup | universityId | University / id | True | Cascade |
| RegistrationGroup | universityId, eventId | Event / universityId, id | True | Cascade |
| RegistrationGroup | universityId, leaderMembershipId | UniversityMembership / universityId, id | False | SetNull |
| RegistrationGroupMember | registrationGroupId | RegistrationGroup / id | True | Cascade |
| RegistrationGroupMember | registrationId | Registration / id | True | Cascade |
| Announcement | universityId | University / id | True | Cascade |
| Announcement | universityId, eventId | Event / universityId, id | False | SetNull |
| Announcement | universityId, templateId | MessageTemplate / universityId, id | False | SetNull |
| Announcement | universityId, createdByMembershipId | UniversityMembership / universityId, id | True | Restrict |
| AnnouncementDelivery | announcementId | Announcement / id | True | Cascade |
| AnnouncementDelivery | recipientUserId | User / id | True | Cascade |
| Notification | userId | User / id | True | Cascade |
| NotificationPreference | userId | User / id | True | Cascade |
| MessageTemplate | universityId | University / id | True | Cascade |
| EventReadinessChecklist | universityId | University / id | True | Cascade |
| EventReadinessChecklist | universityId, eventId | Event / universityId, id | True | Cascade |
| EventReadinessItem | checklistId | EventReadinessChecklist / id | True | Cascade |
| EventReadinessItem | verifiedByMembershipId | UniversityMembership / id | False | SetNull |
| Incident | universityId | University / id | True | Cascade |
| Incident | universityId, eventId | Event / universityId, id | True | Cascade |
| Incident | universityId, reportedByMembershipId | UniversityMembership / universityId, id | True | Restrict |
| IncidentUpdate | incidentId | Incident / id | True | Cascade |
| IncidentUpdate | updatedByMembershipId | UniversityMembership / id | True | Restrict |
| EventStatusUpdate | universityId | University / id | True | Cascade |
| EventStatusUpdate | universityId, eventId | Event / universityId, id | True | Cascade |
| EventStatusUpdate | universityId, authorMembershipId | UniversityMembership / universityId, id | True | Restrict |
| JudgingRubric | universityId | University / id | True | Cascade |
| JudgingRubric | universityId, eventId | Event / universityId, id | True | Cascade |
| RubricCriterion | rubricId | JudgingRubric / id | True | Cascade |
| JudgeAssignment | universityId | University / id | True | Cascade |
| JudgeAssignment | universityId, eventId | Event / universityId, id | True | Cascade |
| JudgeAssignment | universityId, judgeMembershipId | UniversityMembership / universityId, id | True | Cascade |
| JudgeAssignment | universityId, rubricId | JudgingRubric / universityId, id | False | SetNull |
| Submission | universityId | University / id | True | Cascade |
| Submission | universityId, eventId | Event / universityId, id | True | Cascade |
| Submission | universityId, registrationId | Registration / universityId, id | False | SetNull |
| Submission | universityId, teamId | Team / universityId, id | False | SetNull |
| Submission | universityId, registrationGroupId | RegistrationGroup / universityId, id | False | SetNull |
| SubmissionFile | submissionId | Submission / id | True | Cascade |
| SubmissionFile | fileId | File / id | False | SetNull |
| Score | rubricId | JudgingRubric / id | True | Cascade |
| Score | judgeAssignmentId | JudgeAssignment / id | True | Cascade |
| Score | submissionId | Submission / id | True | Cascade |
| ScoreItem | scoreId | Score / id | True | Cascade |
| ScoreItem | rubricCriterionId | RubricCriterion / id | True | Cascade |
| Result | universityId | University / id | True | Cascade |
| Result | universityId, eventId | Event / universityId, id | True | Cascade |
| Result | universityId, submissionId | Submission / universityId, id | True | Cascade |
| CertificateTemplate | universityId | University / id | True | Cascade |
| CertificateTemplate | backgroundFileId | File / id | False | SetNull |
| Certificate | universityId | University / id | True | Cascade |
| Certificate | universityId, eventId | Event / universityId, id | True | Cascade |
| Certificate | universityId, certificateTemplateId | CertificateTemplate / universityId, id | True | Restrict |
| Certificate | recipientUserId | User / id | False | SetNull |
| Certificate | universityId, recipientMembershipId | UniversityMembership / universityId, id | False | SetNull |
| Certificate | fileId | File / id | False | SetNull |
| FeedbackForm | universityId | University / id | True | Cascade |
| FeedbackForm | universityId, eventId | Event / universityId, id | True | Cascade |
| FeedbackQuestion | feedbackFormId | FeedbackForm / id | True | Cascade |
| FeedbackResponse | feedbackFormId | FeedbackForm / id | True | Cascade |
| FeedbackResponse | userId | User / id | False | SetNull |
| FeedbackAnswer | feedbackResponseId | FeedbackResponse / id | True | Cascade |
| FeedbackAnswer | feedbackQuestionId | FeedbackQuestion / id | True | Cascade |
| EventReport | universityId | University / id | True | Cascade |
| EventReport | universityId, eventId | Event / universityId, id | True | Cascade |
| EventReport | universityId, generatedByMembershipId | UniversityMembership / universityId, id | False | SetNull |
| EventReport | universityId, publishedByMembershipId | UniversityMembership / universityId, id | False | SetNull |
| EventMetric | universityId | University / id | True | Cascade |
| EventMetric | universityId, eventId | Event / universityId, id | True | Cascade |
| EventSettlement | universityId | University / id | True | Cascade |
| EventSettlement | universityId, eventId | Event / universityId, id | True | Cascade |
| EventSettlement | universityId, settledByMembershipId | UniversityMembership / universityId, id | False | SetNull |
| EventSettlement | universityId, disputedByMembershipId | UniversityMembership / universityId, id | False | SetNull |
| Conversation | universityId | University / id | True | Cascade |
| Conversation | universityId, activeMembershipId | UniversityMembership / universityId, id | False | SetNull |
| Conversation | universityId, eventId | Event / universityId, id | False | SetNull |
| ConversationParticipant | conversationId | Conversation / id | True | Cascade |
| ConversationParticipant | userId | User / id | False | SetNull |
| ConversationParticipant | universityMembershipId | UniversityMembership / id | False | SetNull |
| Message | conversationId | Conversation / id | True | Cascade |
| Message | replyToMessageId | Message / id | False | SetNull |
| Message | senderUserId | User / id | False | SetNull |
| Message | senderMembershipId | UniversityMembership / id | False | SetNull |
| MessageAttachment | messageId | Message / id | True | Cascade |
| MessageAttachment | fileId | File / id | True | Cascade |
| AgentRun | universityId | University / id | True | Cascade |
| AgentRun | universityId, conversationId | Conversation / universityId, id | False | SetNull |
| AgentRun | actorUserId | User / id | False | SetNull |
| AgentRun | universityId, actorMembershipId | UniversityMembership / universityId, id | False | SetNull |
| AgentPlan | agentRunId | AgentRun / id | True | Cascade |
| AgentPlanStep | agentPlanId | AgentPlan / id | True | Cascade |
| AgentConfirmation | universityId | University / id | True | Cascade |
| AgentConfirmation | universityId, conversationId | Conversation / universityId, id | True | Cascade |
| AgentConfirmation | universityId, agentRunId | AgentRun / universityId, id | True | Cascade |
| AgentConfirmation | stepId | AgentPlanStep / id | False | SetNull |
| AgentConfirmation | universityId, decidedByMembershipId | UniversityMembership / universityId, id | False | SetNull |
| ToolExecution | universityId | University / id | True | Cascade |
| ToolExecution | universityId, agentRunId | AgentRun / universityId, id | True | Cascade |
| ToolExecution | stepId | AgentPlanStep / id | False | SetNull |
| ToolExecution | confirmationId | AgentConfirmation / id | False | SetNull |
| AgentMemory | universityId | University / id | True | Cascade |
| AgentMemory | universityId, membershipId | UniversityMembership / universityId, id | False | Cascade |
| MemorySource | agentMemoryId | AgentMemory / id | True | Cascade |
| TenantAiQuota | universityId | University / id | True | Cascade |
| WorkflowDefinition | universityId | University / id | True | Cascade |
| WorkflowVersion | workflowDefinitionId | WorkflowDefinition / id | True | Cascade |
| WorkflowInstance | workflowVersionId | WorkflowVersion / id | True | Cascade |
| WorkflowInstance | universityId | University / id | True | Cascade |
| WorkflowStep | workflowInstanceId | WorkflowInstance / id | True | Cascade |
| WorkflowEvent | workflowInstanceId | WorkflowInstance / id | True | Cascade |
| Automation | universityId | University / id | True | Cascade |
| Automation | universityId, eventId | Event / universityId, id | False | SetNull |
| AutomationRun | automationId | Automation / id | True | Cascade |
| ChannelIdentity | userId | User / id | True | Cascade |
| ChannelIdentity | universityId | University / id | False | SetNull |
| AuditLog | universityId | University / id | False | Cascade |
| AuditLog | userId | User / id | False | SetNull |
| AuditLog | actorMembershipId | UniversityMembership / id | False | SetNull |
| AuditLog | agentRunId | AgentRun / id | False | SetNull |
| EntityStatusHistory | universityId | University / id | True | Cascade |
| EntityStatusHistory | universityId, actorMembershipId | UniversityMembership / universityId, id | False | SetNull |
| EntityStatusHistory | universityId, agentRunId | AgentRun / universityId, id | False | SetNull |
| IdempotencyKey | userId | User / id | False | Cascade |
| File | universityId | University / id | True | Cascade |
| File | uploadedByUserId | User / id | False | SetNull |
| FileAccessGrant | fileId | File / id | True | Cascade |
| FileAccessGrant | userId | User / id | False | Cascade |
| FileAccessGrant | universityMembershipId | UniversityMembership / id | False | Cascade |
| OutboxEvent | universityId | University / id | False | Cascade |

