# Appendix H. Migration and database-only object inventory

SQL is source evidence; catalog snapshot confirms the isolated rehearsal only. No rollback scripts are inferred.

## 0001_init

Evidence: `packages/db/prisma/migrations/0001_init/migration.sql`. SHA-256: `77e75f7159f958d1159e2ca30849818ec85508bfcc5e30e17211508fbd457746`.


| Line | Database object statement |
| --- | --- |
| 197 | CREATE TABLE "universities" ( |
| 216 | CREATE TABLE "campuses" ( |
| 235 | CREATE TABLE "departments" ( |
| 251 | CREATE TABLE "academic_terms" ( |
| 267 | CREATE TABLE "academic_calendars" ( |
| 281 | CREATE TABLE "academic_calendar_events" ( |
| 298 | CREATE TABLE "users" ( |
| 316 | CREATE TABLE "user_sessions" ( |
| 332 | CREATE TABLE "verification_tokens" ( |
| 346 | CREATE TABLE "university_memberships" ( |
| 363 | CREATE TABLE "user_invitations" ( |
| 380 | CREATE TABLE "user_profiles" ( |
| 396 | CREATE TABLE "roles" ( |
| 410 | CREATE TABLE "permissions" ( |
| 423 | CREATE TABLE "role_permissions" ( |
| 433 | CREATE TABLE "membership_roles" ( |
| 444 | CREATE TABLE "clubs" ( |
| 463 | CREATE TABLE "club_memberships" ( |
| 478 | CREATE TABLE "committees" ( |
| 493 | CREATE TABLE "committee_memberships" ( |
| 507 | CREATE TABLE "event_categories" ( |
| 521 | CREATE TABLE "events" ( |
| 548 | CREATE TABLE "event_proposals" ( |
| 568 | CREATE TABLE "proposal_versions" ( |
| 581 | CREATE TABLE "proposal_comments" ( |
| 594 | CREATE TABLE "event_schedule_items" ( |
| 611 | CREATE TABLE "event_sessions" ( |
| 629 | CREATE TABLE "event_dependencies" ( |
| 642 | CREATE TABLE "event_documents" ( |
| 658 | CREATE TABLE "event_tags" ( |
| 670 | CREATE TABLE "event_tag_assignments" ( |
| 680 | CREATE TABLE "approval_policies" ( |
| 696 | CREATE TABLE "approval_policy_steps" ( |
| 712 | CREATE TABLE "approval_subjects" ( |
| 728 | CREATE TABLE "approval_requests" ( |
| 745 | CREATE TABLE "approval_request_steps" ( |
| 761 | CREATE TABLE "approval_decisions" ( |
| 774 | CREATE TABLE "approval_delegations" ( |
| 790 | CREATE TABLE "teams" ( |
| 805 | CREATE TABLE "team_members" ( |
| 818 | CREATE TABLE "tasks" ( |
| 837 | CREATE TABLE "task_assignments" ( |
| 848 | CREATE TABLE "task_comments" ( |
| 860 | CREATE TABLE "task_dependencies" ( |
| 871 | CREATE TABLE "task_checklists" ( |
| 886 | CREATE TABLE "budgets" ( |
| 901 | CREATE TABLE "budget_items" ( |
| 915 | CREATE TABLE "budget_revisions" ( |
| 930 | CREATE TABLE "expense_requests" ( |
| 947 | CREATE TABLE "expenses" ( |
| 965 | CREATE TABLE "expense_receipts" ( |
| 978 | CREATE TABLE "sponsors" ( |
| 996 | CREATE TABLE "sponsorship_packages" ( |
| 1012 | CREATE TABLE "sponsorships" ( |
| 1028 | CREATE TABLE "financial_transactions" ( |
| 1047 | CREATE TABLE "venues" ( |
| 1068 | CREATE TABLE "venue_bookings" ( |
| 1086 | CREATE TABLE "resource_categories" ( |
| 1099 | CREATE TABLE "resources" ( |
| 1117 | CREATE TABLE "resource_bookings" ( |
| 1135 | CREATE TABLE "resource_inventory_movements" ( |
| 1150 | CREATE TABLE "registration_forms" ( |
| 1170 | CREATE TABLE "registration_questions" ( |
| 1184 | CREATE TABLE "registration_options" ( |
| 1196 | CREATE TABLE "registrations" ( |
| 1213 | CREATE TABLE "registration_answers" ( |
| 1225 | CREATE TABLE "tickets" ( |
| 1241 | CREATE TABLE "waitlist_entries" ( |
| 1257 | CREATE TABLE "attendance_records" ( |
| 1274 | CREATE TABLE "registration_groups" ( |
| 1288 | CREATE TABLE "registration_group_members" ( |
| 1299 | CREATE TABLE "announcements" ( |
| 1317 | CREATE TABLE "announcement_deliveries" ( |
| 1335 | CREATE TABLE "notifications" ( |
| 1351 | CREATE TABLE "notification_preferences" ( |
| 1365 | CREATE TABLE "message_templates" ( |
| 1380 | CREATE TABLE "event_readiness_checklists" ( |
| 1393 | CREATE TABLE "event_readiness_items" ( |
| 1410 | CREATE TABLE "incidents" ( |
| 1427 | CREATE TABLE "incident_updates" ( |
| 1440 | CREATE TABLE "event_status_updates" ( |
| 1454 | CREATE TABLE "judging_rubrics" ( |
| 1469 | CREATE TABLE "rubric_criteria" ( |
| 1484 | CREATE TABLE "judge_assignments" ( |
| 1499 | CREATE TABLE "submissions" ( |
| 1520 | CREATE TABLE "submission_files" ( |
| 1533 | CREATE TABLE "scores" ( |
| 1549 | CREATE TABLE "score_items" ( |
| 1561 | CREATE TABLE "results" ( |
| 1577 | CREATE TABLE "certificate_templates" ( |
| 1592 | CREATE TABLE "certificates" ( |
| 1613 | CREATE TABLE "feedback_forms" ( |
| 1627 | CREATE TABLE "feedback_questions" ( |
| 1642 | CREATE TABLE "feedback_responses" ( |
| 1654 | CREATE TABLE "feedback_answers" ( |
| 1667 | CREATE TABLE "event_reports" ( |
| 1686 | CREATE TABLE "event_metrics" ( |
| 1699 | CREATE TABLE "event_settlements" ( |
| 1717 | CREATE TABLE "conversations" ( |
| 1736 | CREATE TABLE "conversation_participants" ( |
| 1748 | CREATE TABLE "messages" ( |
| 1766 | CREATE TABLE "message_attachments" ( |
| 1777 | CREATE TABLE "agent_runs" ( |
| 1804 | CREATE TABLE "agent_plans" ( |
| 1817 | CREATE TABLE "agent_plan_steps" ( |
| 1834 | CREATE TABLE "agent_confirmations" ( |
| 1856 | CREATE TABLE "tool_executions" ( |
| 1876 | CREATE TABLE "agent_memories" ( |
| 1895 | CREATE TABLE "memory_sources" ( |
| 1906 | CREATE TABLE "tenant_ai_quotas" ( |
| 1922 | CREATE TABLE "workflow_definitions" ( |
| 1937 | CREATE TABLE "workflow_versions" ( |
| 1951 | CREATE TABLE "workflow_instances" ( |
| 1968 | CREATE TABLE "workflow_steps" ( |
| 1987 | CREATE TABLE "workflow_events" ( |
| 1998 | CREATE TABLE "automations" ( |
| 2015 | CREATE TABLE "automation_runs" ( |
| 2028 | CREATE TABLE "channel_identities" ( |
| 2045 | CREATE TABLE "audit_logs" ( |
| 2066 | CREATE TABLE "entity_status_histories" ( |
| 2084 | CREATE TABLE "idempotency_keys" ( |
| 2099 | CREATE TABLE "files" ( |
| 2119 | CREATE TABLE "file_access_grants" ( |
| 2132 | CREATE TABLE "outbox_events" ( |
| 2150 | CREATE UNIQUE INDEX "universities_slug_key" ON "universities"("slug"); |
| 2153 | CREATE UNIQUE INDEX "universities_code_key" ON "universities"("code"); |
| 2156 | CREATE INDEX "campuses_university_id_idx" ON "campuses"("university_id"); |
| 2159 | CREATE UNIQUE INDEX "campuses_university_id_code_key" ON "campuses"("university_id", "code"); |
| 2162 | CREATE UNIQUE INDEX "campuses_university_id_id_key" ON "campuses"("university_id", "id"); |
| 2165 | CREATE INDEX "departments_university_id_idx" ON "departments"("university_id"); |
| 2168 | CREATE INDEX "departments_campus_id_idx" ON "departments"("campus_id"); |
| 2171 | CREATE UNIQUE INDEX "departments_university_id_code_key" ON "departments"("university_id", "code"); |
| 2174 | CREATE UNIQUE INDEX "departments_university_id_id_key" ON "departments"("university_id", "id"); |
| 2177 | CREATE INDEX "academic_terms_university_id_idx" ON "academic_terms"("university_id"); |
| 2180 | CREATE UNIQUE INDEX "academic_terms_university_id_code_key" ON "academic_terms"("university_id", "code"); |
| 2183 | CREATE UNIQUE INDEX "academic_terms_university_id_id_key" ON "academic_terms"("university_id", "id"); |
| 2186 | CREATE INDEX "academic_calendars_university_id_idx" ON "academic_calendars"("university_id"); |
| 2189 | CREATE INDEX "academic_calendars_academic_term_id_idx" ON "academic_calendars"("academic_term_id"); |
| 2192 | CREATE UNIQUE INDEX "academic_calendars_university_id_id_key" ON "academic_calendars"("university_id", "id"); |
| 2195 | CREATE INDEX "academic_calendar_events_university_id_idx" ON "academic_calendar_events"("university_id"); |
| 2198 | CREATE INDEX "academic_calendar_events_academic_calendar_id_idx" ON "academic_calendar_events"("academic_calendar_id"); |
| 2201 | CREATE UNIQUE INDEX "users_email_key" ON "users"("email"); |
| 2204 | CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone"); |
| 2207 | CREATE UNIQUE INDEX "user_sessions_session_token_hash_key" ON "user_sessions"("session_token_hash"); |
| 2210 | CREATE INDEX "user_sessions_user_id_idx" ON "user_sessions"("user_id"); |
| 2213 | CREATE INDEX "user_sessions_expires_at_idx" ON "user_sessions"("expires_at"); |
| 2216 | CREATE UNIQUE INDEX "verification_tokens_code_hash_key" ON "verification_tokens"("code_hash"); |
| 2219 | CREATE INDEX "verification_tokens_email_purpose_idx" ON "verification_tokens"("email", "purpose"); |
| 2222 | CREATE INDEX "verification_tokens_user_id_idx" ON "verification_tokens"("user_id"); |
| 2225 | CREATE INDEX "university_memberships_university_id_idx" ON "university_memberships"("university_id"); |
| 2228 | CREATE INDEX "university_memberships_user_id_idx" ON "university_memberships"("user_id"); |
| 2231 | CREATE INDEX "university_memberships_campus_id_idx" ON "university_memberships"("campus_id"); |
| 2234 | CREATE INDEX "university_memberships_department_id_idx" ON "university_memberships"("department_id"); |
| 2237 | CREATE UNIQUE INDEX "university_memberships_university_id_user_id_key" ON "university_memberships"("university_id", "user_id"); |
| 2240 | CREATE UNIQUE INDEX "university_memberships_university_id_id_key" ON "university_memberships"("university_id", "id"); |
| 2243 | CREATE UNIQUE INDEX "user_invitations_token_key" ON "user_invitations"("token"); |
| 2246 | CREATE INDEX "user_invitations_university_id_idx" ON "user_invitations"("university_id"); |
| 2249 | CREATE INDEX "user_invitations_email_idx" ON "user_invitations"("email"); |
| 2252 | CREATE UNIQUE INDEX "user_profiles_user_id_key" ON "user_profiles"("user_id"); |
| 2255 | CREATE INDEX "roles_university_id_idx" ON "roles"("university_id"); |
| 2258 | CREATE UNIQUE INDEX "roles_university_id_code_key" ON "roles"("university_id", "code"); |
| 2261 | CREATE UNIQUE INDEX "permissions_code_key" ON "permissions"("code"); |
| 2264 | CREATE INDEX "role_permissions_role_id_idx" ON "role_permissions"("role_id"); |
| 2267 | CREATE INDEX "role_permissions_permission_id_idx" ON "role_permissions"("permission_id"); |
| 2270 | CREATE UNIQUE INDEX "role_permissions_role_id_permission_id_key" ON "role_permissions"("role_id", "permission_id"); |
| 2273 | CREATE INDEX "membership_roles_university_membership_id_idx" ON "membership_roles"("university_membership_id"); |
| 2276 | CREATE INDEX "membership_roles_role_id_idx" ON "membership_roles"("role_id"); |
| 2279 | CREATE UNIQUE INDEX "membership_roles_university_membership_id_role_id_scope_key" ON "membership_roles"("university_membership_id", "role_id", "scope"); |
| 2282 | CREATE INDEX "clubs_university_id_idx" ON "clubs"("university_id"); |
| 2285 | CREATE INDEX "clubs_campus_id_idx" ON "clubs"("campus_id"); |
| 2288 | CREATE INDEX "clubs_department_id_idx" ON "clubs"("department_id"); |
| 2291 | CREATE UNIQUE INDEX "clubs_university_id_slug_key" ON "clubs"("university_id", "slug"); |
| 2294 | CREATE UNIQUE INDEX "clubs_university_id_id_key" ON "clubs"("university_id", "id"); |
| 2297 | CREATE INDEX "club_memberships_club_id_idx" ON "club_memberships"("club_id"); |
| 2300 | CREATE INDEX "club_memberships_university_membership_id_idx" ON "club_memberships"("university_membership_id"); |
| 2303 | CREATE UNIQUE INDEX "club_memberships_club_id_university_membership_id_key" ON "club_memberships"("club_id", "university_membership_id"); |
| 2306 | CREATE INDEX "committees_university_id_idx" ON "committees"("university_id"); |
| 2309 | CREATE UNIQUE INDEX "committees_university_id_id_key" ON "committees"("university_id", "id"); |
| 2312 | CREATE INDEX "committee_memberships_committee_id_idx" ON "committee_memberships"("committee_id"); |
| 2315 | CREATE INDEX "committee_memberships_university_membership_id_idx" ON "committee_memberships"("university_membership_id"); |
| 2318 | CREATE UNIQUE INDEX "committee_memberships_committee_id_university_membership_id_key" ON "committee_memberships"("committee_id", "university_membership_id"); |
| 2321 | CREATE INDEX "event_categories_university_id_idx" ON "event_categories"("university_id"); |
| 2324 | CREATE UNIQUE INDEX "event_categories_university_id_code_key" ON "event_categories"("university_id", "code"); |
| 2327 | CREATE UNIQUE INDEX "event_categories_university_id_id_key" ON "event_categories"("university_id", "id"); |
| 2330 | CREATE INDEX "events_university_id_idx" ON "events"("university_id"); |
| 2333 | CREATE INDEX "events_campus_id_idx" ON "events"("campus_id"); |
| 2336 | CREATE INDEX "events_department_id_idx" ON "events"("department_id"); |
| 2339 | CREATE INDEX "events_club_id_idx" ON "events"("club_id"); |
| 2342 | CREATE INDEX "events_category_id_idx" ON "events"("category_id"); |
| 2345 | CREATE INDEX "events_start_time_end_time_idx" ON "events"("start_time", "end_time"); |
| 2348 | CREATE UNIQUE INDEX "events_university_id_slug_key" ON "events"("university_id", "slug"); |
| 2351 | CREATE UNIQUE INDEX "events_university_id_id_key" ON "events"("university_id", "id"); |
| 2354 | CREATE INDEX "event_proposals_university_id_idx" ON "event_proposals"("university_id"); |
| 2357 | CREATE INDEX "event_proposals_event_id_idx" ON "event_proposals"("event_id"); |
| 2360 | CREATE INDEX "event_proposals_proposed_by_membership_id_idx" ON "event_proposals"("proposed_by_membership_id"); |
| 2363 | CREATE UNIQUE INDEX "event_proposals_university_id_id_key" ON "event_proposals"("university_id", "id"); |
| 2366 | CREATE INDEX "proposal_versions_event_proposal_id_idx" ON "proposal_versions"("event_proposal_id"); |
| 2369 | CREATE UNIQUE INDEX "proposal_versions_event_proposal_id_version_number_key" ON "proposal_versions"("event_proposal_id", "version_number"); |
| 2372 | CREATE INDEX "proposal_comments_event_proposal_id_idx" ON "proposal_comments"("event_proposal_id"); |
| 2375 | CREATE INDEX "proposal_comments_author_membership_id_idx" ON "proposal_comments"("author_membership_id"); |
| 2378 | CREATE INDEX "event_schedule_items_university_id_idx" ON "event_schedule_items"("university_id"); |
| 2381 | CREATE INDEX "event_schedule_items_event_id_idx" ON "event_schedule_items"("event_id"); |
| 2384 | CREATE INDEX "event_sessions_university_id_idx" ON "event_sessions"("university_id"); |
| 2387 | CREATE INDEX "event_sessions_event_id_idx" ON "event_sessions"("event_id"); |
| 2390 | CREATE INDEX "event_dependencies_university_id_idx" ON "event_dependencies"("university_id"); |
| 2393 | CREATE INDEX "event_dependencies_event_id_idx" ON "event_dependencies"("event_id"); |
| 2396 | CREATE INDEX "event_dependencies_depends_on_event_id_idx" ON "event_dependencies"("depends_on_event_id"); |
| 2399 | CREATE UNIQUE INDEX "event_dependencies_event_id_depends_on_event_id_key" ON "event_dependencies"("event_id", "depends_on_event_id"); |
| 2402 | CREATE INDEX "event_documents_university_id_idx" ON "event_documents"("university_id"); |
| 2405 | CREATE INDEX "event_documents_event_id_idx" ON "event_documents"("event_id"); |
| 2408 | CREATE INDEX "event_documents_file_id_idx" ON "event_documents"("file_id"); |
| 2411 | CREATE INDEX "event_tags_university_id_idx" ON "event_tags"("university_id"); |
| 2414 | CREATE UNIQUE INDEX "event_tags_university_id_slug_key" ON "event_tags"("university_id", "slug"); |
| 2417 | CREATE INDEX "event_tag_assignments_event_id_idx" ON "event_tag_assignments"("event_id"); |
| 2420 | CREATE INDEX "event_tag_assignments_event_tag_id_idx" ON "event_tag_assignments"("event_tag_id"); |
| 2423 | CREATE UNIQUE INDEX "event_tag_assignments_event_id_event_tag_id_key" ON "event_tag_assignments"("event_id", "event_tag_id"); |
| 2426 | CREATE INDEX "approval_policies_university_id_idx" ON "approval_policies"("university_id"); |
| 2429 | CREATE INDEX "approval_policies_subject_type_idx" ON "approval_policies"("subject_type"); |
| 2432 | CREATE UNIQUE INDEX "approval_policies_university_id_id_key" ON "approval_policies"("university_id", "id"); |
| 2435 | CREATE INDEX "approval_policy_steps_approval_policy_id_idx" ON "approval_policy_steps"("approval_policy_id"); |
| 2438 | CREATE UNIQUE INDEX "approval_policy_steps_approval_policy_id_step_order_key" ON "approval_policy_steps"("approval_policy_id", "step_order"); |
| 2441 | CREATE INDEX "approval_subjects_university_id_idx" ON "approval_subjects"("university_id"); |
| 2444 | CREATE INDEX "approval_subjects_event_id_idx" ON "approval_subjects"("event_id"); |
| 2447 | CREATE INDEX "approval_subjects_event_proposal_id_idx" ON "approval_subjects"("event_proposal_id"); |
| 2450 | CREATE INDEX "approval_subjects_expense_request_id_idx" ON "approval_subjects"("expense_request_id"); |
| 2453 | CREATE INDEX "approval_subjects_venue_booking_id_idx" ON "approval_subjects"("venue_booking_id"); |
| 2456 | CREATE INDEX "approval_subjects_resource_booking_id_idx" ON "approval_subjects"("resource_booking_id"); |
| 2459 | CREATE INDEX "approval_subjects_budget_revision_id_idx" ON "approval_subjects"("budget_revision_id"); |
| 2462 | CREATE UNIQUE INDEX "approval_subjects_university_id_id_key" ON "approval_subjects"("university_id", "id"); |
| 2465 | CREATE UNIQUE INDEX "approval_requests_approval_subject_id_key" ON "approval_requests"("approval_subject_id"); |
| 2468 | CREATE INDEX "approval_requests_university_id_idx" ON "approval_requests"("university_id"); |
| 2471 | CREATE INDEX "approval_requests_approval_policy_id_idx" ON "approval_requests"("approval_policy_id"); |
| 2474 | CREATE INDEX "approval_requests_requested_by_membership_id_idx" ON "approval_requests"("requested_by_membership_id"); |
| 2477 | CREATE INDEX "approval_requests_status_idx" ON "approval_requests"("status"); |
| 2480 | CREATE UNIQUE INDEX "approval_requests_university_id_approval_subject_id_key" ON "approval_requests"("university_id", "approval_subject_id"); |
| 2483 | CREATE INDEX "approval_request_steps_approval_request_id_idx" ON "approval_request_steps"("approval_request_id"); |
| 2486 | CREATE INDEX "approval_request_steps_assigned_membership_id_idx" ON "approval_request_steps"("assigned_membership_id"); |
| 2489 | CREATE INDEX "approval_request_steps_assigned_role_id_idx" ON "approval_request_steps"("assigned_role_id"); |
| 2492 | CREATE UNIQUE INDEX "approval_request_steps_approval_request_id_step_order_key" ON "approval_request_steps"("approval_request_id", "step_order"); |
| 2495 | CREATE INDEX "approval_decisions_approval_request_step_id_idx" ON "approval_decisions"("approval_request_step_id"); |
| 2498 | CREATE INDEX "approval_decisions_decided_by_membership_id_idx" ON "approval_decisions"("decided_by_membership_id"); |
| 2501 | CREATE INDEX "approval_delegations_university_id_idx" ON "approval_delegations"("university_id"); |
| 2504 | CREATE INDEX "approval_delegations_delegator_membership_id_idx" ON "approval_delegations"("delegator_membership_id"); |
| 2507 | CREATE INDEX "approval_delegations_delegatee_membership_id_idx" ON "approval_delegations"("delegatee_membership_id"); |
| 2510 | CREATE INDEX "teams_university_id_idx" ON "teams"("university_id"); |
| 2513 | CREATE INDEX "teams_event_id_idx" ON "teams"("event_id"); |
| 2516 | CREATE INDEX "teams_team_lead_membership_id_idx" ON "teams"("team_lead_membership_id"); |
| 2519 | CREATE UNIQUE INDEX "teams_event_id_name_key" ON "teams"("event_id", "name"); |
| 2522 | CREATE UNIQUE INDEX "teams_university_id_id_key" ON "teams"("university_id", "id"); |
| 2525 | CREATE INDEX "team_members_team_id_idx" ON "team_members"("team_id"); |
| 2528 | CREATE INDEX "team_members_university_membership_id_idx" ON "team_members"("university_membership_id"); |
| 2531 | CREATE UNIQUE INDEX "team_members_team_id_university_membership_id_key" ON "team_members"("team_id", "university_membership_id"); |
| 2534 | CREATE INDEX "tasks_university_id_idx" ON "tasks"("university_id"); |
| 2537 | CREATE INDEX "tasks_event_id_idx" ON "tasks"("event_id"); |
| 2540 | CREATE INDEX "tasks_team_id_idx" ON "tasks"("team_id"); |
| 2543 | CREATE INDEX "tasks_status_idx" ON "tasks"("status"); |
| 2546 | CREATE INDEX "tasks_priority_idx" ON "tasks"("priority"); |
| 2549 | CREATE UNIQUE INDEX "tasks_university_id_id_key" ON "tasks"("university_id", "id"); |
| 2552 | CREATE INDEX "task_assignments_task_id_idx" ON "task_assignments"("task_id"); |
| 2555 | CREATE INDEX "task_assignments_university_membership_id_idx" ON "task_assignments"("university_membership_id"); |
| 2558 | CREATE UNIQUE INDEX "task_assignments_task_id_university_membership_id_key" ON "task_assignments"("task_id", "university_membership_id"); |
| 2561 | CREATE INDEX "task_comments_task_id_idx" ON "task_comments"("task_id"); |
| 2564 | CREATE INDEX "task_comments_author_membership_id_idx" ON "task_comments"("author_membership_id"); |
| 2567 | CREATE INDEX "task_dependencies_task_id_idx" ON "task_dependencies"("task_id"); |
| 2570 | CREATE INDEX "task_dependencies_depends_on_task_id_idx" ON "task_dependencies"("depends_on_task_id"); |
| 2573 | CREATE UNIQUE INDEX "task_dependencies_task_id_depends_on_task_id_key" ON "task_dependencies"("task_id", "depends_on_task_id"); |
| 2576 | CREATE INDEX "task_checklists_task_id_idx" ON "task_checklists"("task_id"); |
| 2579 | CREATE INDEX "budgets_university_id_idx" ON "budgets"("university_id"); |
| 2582 | CREATE INDEX "budgets_event_id_idx" ON "budgets"("event_id"); |
| 2585 | CREATE UNIQUE INDEX "budgets_university_id_id_key" ON "budgets"("university_id", "id"); |
| 2588 | CREATE INDEX "budget_items_budget_id_idx" ON "budget_items"("budget_id"); |
| 2591 | CREATE INDEX "budget_revisions_budget_id_idx" ON "budget_revisions"("budget_id"); |
| 2594 | CREATE UNIQUE INDEX "budget_revisions_budget_id_revision_number_key" ON "budget_revisions"("budget_id", "revision_number"); |
| 2597 | CREATE INDEX "expense_requests_university_id_idx" ON "expense_requests"("university_id"); |
| 2600 | CREATE INDEX "expense_requests_event_id_idx" ON "expense_requests"("event_id"); |
| 2603 | CREATE INDEX "expense_requests_budget_item_id_idx" ON "expense_requests"("budget_item_id"); |
| 2606 | CREATE INDEX "expense_requests_requested_by_membership_id_idx" ON "expense_requests"("requested_by_membership_id"); |
| 2609 | CREATE INDEX "expense_requests_status_idx" ON "expense_requests"("status"); |
| 2612 | CREATE UNIQUE INDEX "expense_requests_university_id_id_key" ON "expense_requests"("university_id", "id"); |
| 2615 | CREATE INDEX "expenses_university_id_idx" ON "expenses"("university_id"); |
| 2618 | CREATE INDEX "expenses_event_id_idx" ON "expenses"("event_id"); |
| 2621 | CREATE INDEX "expenses_expense_request_id_idx" ON "expenses"("expense_request_id"); |
| 2624 | CREATE INDEX "expenses_budget_item_id_idx" ON "expenses"("budget_item_id"); |
| 2627 | CREATE UNIQUE INDEX "expenses_university_id_id_key" ON "expenses"("university_id", "id"); |
| 2630 | CREATE INDEX "expense_receipts_expense_id_idx" ON "expense_receipts"("expense_id"); |
| 2633 | CREATE INDEX "expense_receipts_file_id_idx" ON "expense_receipts"("file_id"); |
| 2636 | CREATE INDEX "sponsors_university_id_idx" ON "sponsors"("university_id"); |
| 2639 | CREATE UNIQUE INDEX "sponsors_university_id_id_key" ON "sponsors"("university_id", "id"); |
| 2642 | CREATE INDEX "sponsorship_packages_university_id_idx" ON "sponsorship_packages"("university_id"); |
| 2645 | CREATE INDEX "sponsorship_packages_event_id_idx" ON "sponsorship_packages"("event_id"); |
| 2648 | CREATE UNIQUE INDEX "sponsorship_packages_university_id_id_key" ON "sponsorship_packages"("university_id", "id"); |
| 2651 | CREATE INDEX "sponsorships_university_id_idx" ON "sponsorships"("university_id"); |
| 2654 | CREATE INDEX "sponsorships_event_id_idx" ON "sponsorships"("event_id"); |
| 2657 | CREATE INDEX "sponsorships_sponsor_id_idx" ON "sponsorships"("sponsor_id"); |
| 2660 | CREATE UNIQUE INDEX "sponsorships_event_id_sponsor_id_key" ON "sponsorships"("event_id", "sponsor_id"); |
| 2663 | CREATE INDEX "financial_transactions_university_id_idx" ON "financial_transactions"("university_id"); |
| 2666 | CREATE INDEX "financial_transactions_event_id_idx" ON "financial_transactions"("event_id"); |
| 2669 | CREATE INDEX "financial_transactions_transaction_type_idx" ON "financial_transactions"("transaction_type"); |
| 2672 | CREATE INDEX "financial_transactions_source_type_source_id_idx" ON "financial_transactions"("source_type", "source_id"); |
| 2675 | CREATE INDEX "venues_university_id_idx" ON "venues"("university_id"); |
| 2678 | CREATE INDEX "venues_campus_id_idx" ON "venues"("campus_id"); |
| 2681 | CREATE UNIQUE INDEX "venues_campus_id_code_key" ON "venues"("campus_id", "code"); |
| 2684 | CREATE UNIQUE INDEX "venues_university_id_id_key" ON "venues"("university_id", "id"); |
| 2687 | CREATE INDEX "venue_bookings_university_id_idx" ON "venue_bookings"("university_id"); |
| 2690 | CREATE INDEX "venue_bookings_event_id_idx" ON "venue_bookings"("event_id"); |
| 2693 | CREATE INDEX "venue_bookings_venue_id_idx" ON "venue_bookings"("venue_id"); |
| 2696 | CREATE INDEX "venue_bookings_venue_id_start_time_end_time_idx" ON "venue_bookings"("venue_id", "start_time", "end_time"); |
| 2699 | CREATE UNIQUE INDEX "venue_bookings_university_id_id_key" ON "venue_bookings"("university_id", "id"); |
| 2702 | CREATE INDEX "resource_categories_university_id_idx" ON "resource_categories"("university_id"); |
| 2705 | CREATE UNIQUE INDEX "resource_categories_university_id_code_key" ON "resource_categories"("university_id", "code"); |
| 2708 | CREATE UNIQUE INDEX "resource_categories_university_id_id_key" ON "resource_categories"("university_id", "id"); |
| 2711 | CREATE UNIQUE INDEX "resources_asset_tag_key" ON "resources"("asset_tag"); |
| 2714 | CREATE INDEX "resources_university_id_idx" ON "resources"("university_id"); |
| 2717 | CREATE INDEX "resources_campus_id_idx" ON "resources"("campus_id"); |
| 2720 | CREATE INDEX "resources_category_id_idx" ON "resources"("category_id"); |
| 2723 | CREATE UNIQUE INDEX "resources_university_id_id_key" ON "resources"("university_id", "id"); |
| 2726 | CREATE INDEX "resource_bookings_university_id_idx" ON "resource_bookings"("university_id"); |
| 2729 | CREATE INDEX "resource_bookings_event_id_idx" ON "resource_bookings"("event_id"); |
| 2732 | CREATE INDEX "resource_bookings_resource_id_idx" ON "resource_bookings"("resource_id"); |
| 2735 | CREATE INDEX "resource_bookings_resource_id_start_time_end_time_idx" ON "resource_bookings"("resource_id", "start_time", "end_time"); |
| 2738 | CREATE UNIQUE INDEX "resource_bookings_university_id_id_key" ON "resource_bookings"("university_id", "id"); |
| 2741 | CREATE INDEX "resource_inventory_movements_resource_id_idx" ON "resource_inventory_movements"("resource_id"); |
| 2744 | CREATE INDEX "resource_inventory_movements_handled_by_membership_id_idx" ON "resource_inventory_movements"("handled_by_membership_id"); |
| 2747 | CREATE INDEX "registration_forms_university_id_idx" ON "registration_forms"("university_id"); |
| 2750 | CREATE INDEX "registration_forms_event_id_idx" ON "registration_forms"("event_id"); |
| 2753 | CREATE UNIQUE INDEX "registration_forms_university_id_id_key" ON "registration_forms"("university_id", "id"); |
| 2756 | CREATE INDEX "registration_questions_registration_form_id_idx" ON "registration_questions"("registration_form_id"); |
| 2759 | CREATE INDEX "registration_options_registration_question_id_idx" ON "registration_options"("registration_question_id"); |
| 2762 | CREATE UNIQUE INDEX "registrations_registration_number_key" ON "registrations"("registration_number"); |
| 2765 | CREATE INDEX "registrations_university_id_idx" ON "registrations"("university_id"); |
| 2768 | CREATE INDEX "registrations_event_id_idx" ON "registrations"("event_id"); |
| 2771 | CREATE INDEX "registrations_user_id_idx" ON "registrations"("user_id"); |
| 2774 | CREATE INDEX "registrations_university_membership_id_idx" ON "registrations"("university_membership_id"); |
| 2777 | CREATE UNIQUE INDEX "registrations_university_id_id_key" ON "registrations"("university_id", "id"); |
| 2780 | CREATE INDEX "registration_answers_registration_id_idx" ON "registration_answers"("registration_id"); |
| 2783 | CREATE INDEX "registration_answers_registration_question_id_idx" ON "registration_answers"("registration_question_id"); |
| 2786 | CREATE UNIQUE INDEX "registration_answers_registration_id_registration_question__key" ON "registration_answers"("registration_id", "registration_question_id"); |
| 2789 | CREATE UNIQUE INDEX "tickets_ticket_code_key" ON "tickets"("ticket_code"); |
| 2792 | CREATE INDEX "tickets_registration_id_idx" ON "tickets"("registration_id"); |
| 2795 | CREATE INDEX "waitlist_entries_university_id_idx" ON "waitlist_entries"("university_id"); |
| 2798 | CREATE INDEX "waitlist_entries_event_id_idx" ON "waitlist_entries"("event_id"); |
| 2801 | CREATE INDEX "waitlist_entries_user_id_idx" ON "waitlist_entries"("user_id"); |
| 2804 | CREATE INDEX "attendance_records_university_id_idx" ON "attendance_records"("university_id"); |
| 2807 | CREATE INDEX "attendance_records_event_id_idx" ON "attendance_records"("event_id"); |
| 2810 | CREATE INDEX "attendance_records_registration_id_idx" ON "attendance_records"("registration_id"); |
| 2813 | CREATE INDEX "attendance_records_ticket_id_idx" ON "attendance_records"("ticket_id"); |
| 2816 | CREATE INDEX "attendance_records_participant_user_id_idx" ON "attendance_records"("participant_user_id"); |
| 2819 | CREATE UNIQUE INDEX "registration_groups_join_code_key" ON "registration_groups"("join_code"); |
| 2822 | CREATE INDEX "registration_groups_university_id_idx" ON "registration_groups"("university_id"); |
| 2825 | CREATE INDEX "registration_groups_event_id_idx" ON "registration_groups"("event_id"); |
| 2828 | CREATE UNIQUE INDEX "registration_groups_university_id_id_key" ON "registration_groups"("university_id", "id"); |
| 2831 | CREATE UNIQUE INDEX "registration_group_members_registration_id_key" ON "registration_group_members"("registration_id"); |
| 2834 | CREATE INDEX "registration_group_members_registration_group_id_idx" ON "registration_group_members"("registration_group_id"); |
| 2837 | CREATE INDEX "announcements_university_id_idx" ON "announcements"("university_id"); |
| 2840 | CREATE INDEX "announcements_event_id_idx" ON "announcements"("event_id"); |
| 2843 | CREATE INDEX "announcements_target_audience_idx" ON "announcements"("target_audience"); |
| 2846 | CREATE INDEX "announcement_deliveries_announcement_id_idx" ON "announcement_deliveries"("announcement_id"); |
| 2849 | CREATE INDEX "announcement_deliveries_recipient_user_id_idx" ON "announcement_deliveries"("recipient_user_id"); |
| 2852 | CREATE INDEX "announcement_deliveries_channel_status_idx" ON "announcement_deliveries"("channel", "status"); |
| 2855 | CREATE INDEX "notifications_user_id_idx" ON "notifications"("user_id"); |
| 2858 | CREATE INDEX "notifications_is_read_idx" ON "notifications"("is_read"); |
| 2861 | CREATE INDEX "notification_preferences_user_id_idx" ON "notification_preferences"("user_id"); |
| 2864 | CREATE UNIQUE INDEX "notification_preferences_user_id_channel_key" ON "notification_preferences"("user_id", "channel"); |
| 2867 | CREATE INDEX "message_templates_university_id_idx" ON "message_templates"("university_id"); |
| 2870 | CREATE UNIQUE INDEX "message_templates_university_id_template_key_key" ON "message_templates"("university_id", "template_key"); |
| 2873 | CREATE UNIQUE INDEX "message_templates_university_id_id_key" ON "message_templates"("university_id", "id"); |
| 2876 | CREATE INDEX "event_readiness_checklists_university_id_idx" ON "event_readiness_checklists"("university_id"); |
| 2879 | CREATE INDEX "event_readiness_checklists_event_id_idx" ON "event_readiness_checklists"("event_id"); |
| 2882 | CREATE INDEX "event_readiness_items_checklist_id_idx" ON "event_readiness_items"("checklist_id"); |
| 2885 | CREATE INDEX "event_readiness_items_verified_by_membership_id_idx" ON "event_readiness_items"("verified_by_membership_id"); |
| 2888 | CREATE INDEX "incidents_university_id_idx" ON "incidents"("university_id"); |
| 2891 | CREATE INDEX "incidents_event_id_idx" ON "incidents"("event_id"); |
| 2894 | CREATE INDEX "incidents_reported_by_membership_id_idx" ON "incidents"("reported_by_membership_id"); |
| 2897 | CREATE INDEX "incidents_severity_idx" ON "incidents"("severity"); |
| 2900 | CREATE INDEX "incidents_status_idx" ON "incidents"("status"); |
| 2903 | CREATE INDEX "incident_updates_incident_id_idx" ON "incident_updates"("incident_id"); |
| 2906 | CREATE INDEX "incident_updates_updated_by_membership_id_idx" ON "incident_updates"("updated_by_membership_id"); |
| 2909 | CREATE INDEX "event_status_updates_university_id_idx" ON "event_status_updates"("university_id"); |
| 2912 | CREATE INDEX "event_status_updates_event_id_idx" ON "event_status_updates"("event_id"); |
| 2915 | CREATE INDEX "event_status_updates_created_at_idx" ON "event_status_updates"("created_at"); |
| 2918 | CREATE INDEX "judging_rubrics_university_id_idx" ON "judging_rubrics"("university_id"); |
| 2921 | CREATE INDEX "judging_rubrics_event_id_idx" ON "judging_rubrics"("event_id"); |
| 2924 | CREATE UNIQUE INDEX "judging_rubrics_university_id_id_key" ON "judging_rubrics"("university_id", "id"); |
| 2927 | CREATE INDEX "rubric_criteria_rubric_id_idx" ON "rubric_criteria"("rubric_id"); |
| 2930 | CREATE INDEX "judge_assignments_university_id_idx" ON "judge_assignments"("university_id"); |
| 2933 | CREATE INDEX "judge_assignments_event_id_idx" ON "judge_assignments"("event_id"); |
| 2936 | CREATE INDEX "judge_assignments_judge_membership_id_idx" ON "judge_assignments"("judge_membership_id"); |
| 2939 | CREATE UNIQUE INDEX "judge_assignments_event_id_judge_membership_id_key" ON "judge_assignments"("event_id", "judge_membership_id"); |
| 2942 | CREATE INDEX "submissions_university_id_idx" ON "submissions"("university_id"); |
| 2945 | CREATE INDEX "submissions_event_id_idx" ON "submissions"("event_id"); |
| 2948 | CREATE INDEX "submissions_registration_id_idx" ON "submissions"("registration_id"); |
| 2951 | CREATE INDEX "submissions_team_id_idx" ON "submissions"("team_id"); |
| 2954 | CREATE INDEX "submissions_registration_group_id_idx" ON "submissions"("registration_group_id"); |
| 2957 | CREATE UNIQUE INDEX "submissions_university_id_id_key" ON "submissions"("university_id", "id"); |
| 2960 | CREATE INDEX "submission_files_submission_id_idx" ON "submission_files"("submission_id"); |
| 2963 | CREATE INDEX "submission_files_file_id_idx" ON "submission_files"("file_id"); |
| 2966 | CREATE INDEX "scores_rubric_id_idx" ON "scores"("rubric_id"); |
| 2969 | CREATE INDEX "scores_judge_assignment_id_idx" ON "scores"("judge_assignment_id"); |
| 2972 | CREATE INDEX "scores_submission_id_idx" ON "scores"("submission_id"); |
| 2975 | CREATE UNIQUE INDEX "scores_judge_assignment_id_submission_id_key" ON "scores"("judge_assignment_id", "submission_id"); |
| 2978 | CREATE INDEX "score_items_score_id_idx" ON "score_items"("score_id"); |
| 2981 | CREATE INDEX "score_items_rubric_criterion_id_idx" ON "score_items"("rubric_criterion_id"); |
| 2984 | CREATE UNIQUE INDEX "score_items_score_id_rubric_criterion_id_key" ON "score_items"("score_id", "rubric_criterion_id"); |
| 2987 | CREATE INDEX "results_university_id_idx" ON "results"("university_id"); |
| 2990 | CREATE INDEX "results_event_id_idx" ON "results"("event_id"); |
| 2993 | CREATE INDEX "results_submission_id_idx" ON "results"("submission_id"); |
| 2996 | CREATE INDEX "certificate_templates_university_id_idx" ON "certificate_templates"("university_id"); |
| 2999 | CREATE UNIQUE INDEX "certificate_templates_university_id_id_key" ON "certificate_templates"("university_id", "id"); |
| 3002 | CREATE UNIQUE INDEX "certificates_certificate_number_key" ON "certificates"("certificate_number"); |
| 3005 | CREATE INDEX "certificates_university_id_idx" ON "certificates"("university_id"); |
| 3008 | CREATE INDEX "certificates_event_id_idx" ON "certificates"("event_id"); |
| 3011 | CREATE INDEX "certificates_certificate_template_id_idx" ON "certificates"("certificate_template_id"); |
| 3014 | CREATE INDEX "certificates_recipient_user_id_idx" ON "certificates"("recipient_user_id"); |
| 3017 | CREATE INDEX "certificates_recipient_membership_id_idx" ON "certificates"("recipient_membership_id"); |
| 3020 | CREATE INDEX "feedback_forms_university_id_idx" ON "feedback_forms"("university_id"); |
| 3023 | CREATE INDEX "feedback_forms_event_id_idx" ON "feedback_forms"("event_id"); |
| 3026 | CREATE INDEX "feedback_questions_feedback_form_id_idx" ON "feedback_questions"("feedback_form_id"); |
| 3029 | CREATE INDEX "feedback_responses_feedback_form_id_idx" ON "feedback_responses"("feedback_form_id"); |
| 3032 | CREATE INDEX "feedback_responses_user_id_idx" ON "feedback_responses"("user_id"); |
| 3035 | CREATE INDEX "feedback_answers_feedback_response_id_idx" ON "feedback_answers"("feedback_response_id"); |
| 3038 | CREATE INDEX "feedback_answers_feedback_question_id_idx" ON "feedback_answers"("feedback_question_id"); |
| 3041 | CREATE UNIQUE INDEX "feedback_answers_feedback_response_id_feedback_question_id_key" ON "feedback_answers"("feedback_response_id", "feedback_question_id"); |
| 3044 | CREATE INDEX "event_reports_university_id_idx" ON "event_reports"("university_id"); |
| 3047 | CREATE INDEX "event_reports_event_id_idx" ON "event_reports"("event_id"); |
| 3050 | CREATE INDEX "event_reports_generated_by_membership_id_idx" ON "event_reports"("generated_by_membership_id"); |
| 3053 | CREATE INDEX "event_metrics_university_id_idx" ON "event_metrics"("university_id"); |
| 3056 | CREATE INDEX "event_metrics_event_id_idx" ON "event_metrics"("event_id"); |
| 3059 | CREATE UNIQUE INDEX "event_metrics_event_id_metric_key_key" ON "event_metrics"("event_id", "metric_key"); |
| 3062 | CREATE UNIQUE INDEX "event_settlements_event_id_key" ON "event_settlements"("event_id"); |
| 3065 | CREATE INDEX "event_settlements_university_id_idx" ON "event_settlements"("university_id"); |
| 3068 | CREATE INDEX "event_settlements_settled_by_membership_id_idx" ON "event_settlements"("settled_by_membership_id"); |
| 3071 | CREATE UNIQUE INDEX "event_settlements_university_id_event_id_key" ON "event_settlements"("university_id", "event_id"); |
| 3074 | CREATE INDEX "conversations_university_id_idx" ON "conversations"("university_id"); |
| 3077 | CREATE INDEX "conversations_active_membership_id_idx" ON "conversations"("active_membership_id"); |
| 3080 | CREATE INDEX "conversations_event_id_idx" ON "conversations"("event_id"); |
| 3083 | CREATE INDEX "conversations_last_message_at_idx" ON "conversations"("last_message_at"); |
| 3086 | CREATE UNIQUE INDEX "conversations_university_id_id_key" ON "conversations"("university_id", "id"); |
| 3089 | CREATE UNIQUE INDEX "conversations_channel_type_external_chat_id_key" ON "conversations"("channel_type", "external_chat_id"); |
| 3092 | CREATE INDEX "conversation_participants_conversation_id_idx" ON "conversation_participants"("conversation_id"); |
| 3095 | CREATE INDEX "conversation_participants_user_id_idx" ON "conversation_participants"("user_id"); |
| 3098 | CREATE INDEX "conversation_participants_university_membership_id_idx" ON "conversation_participants"("university_membership_id"); |
| 3101 | CREATE UNIQUE INDEX "conversation_participants_conversation_id_user_id_key" ON "conversation_participants"("conversation_id", "user_id"); |
| 3104 | CREATE INDEX "messages_conversation_id_created_at_idx" ON "messages"("conversation_id", "created_at"); |
| 3107 | CREATE INDEX "messages_sender_user_id_idx" ON "messages"("sender_user_id"); |
| 3110 | CREATE INDEX "messages_sender_membership_id_idx" ON "messages"("sender_membership_id"); |
| 3113 | CREATE INDEX "messages_reply_to_message_id_idx" ON "messages"("reply_to_message_id"); |
| 3116 | CREATE INDEX "message_attachments_message_id_idx" ON "message_attachments"("message_id"); |
| 3119 | CREATE INDEX "message_attachments_file_id_idx" ON "message_attachments"("file_id"); |
| 3122 | CREATE UNIQUE INDEX "message_attachments_message_id_file_id_key" ON "message_attachments"("message_id", "file_id"); |
| 3125 | CREATE INDEX "agent_runs_university_id_idx" ON "agent_runs"("university_id"); |
| 3128 | CREATE INDEX "agent_runs_conversation_id_idx" ON "agent_runs"("conversation_id"); |
| 3131 | CREATE INDEX "agent_runs_actor_membership_id_idx" ON "agent_runs"("actor_membership_id"); |
| 3134 | CREATE INDEX "agent_runs_agent_type_idx" ON "agent_runs"("agent_type"); |
| 3137 | CREATE INDEX "agent_runs_status_idx" ON "agent_runs"("status"); |
| 3140 | CREATE UNIQUE INDEX "agent_runs_university_id_id_key" ON "agent_runs"("university_id", "id"); |
| 3143 | CREATE INDEX "agent_plans_agent_run_id_idx" ON "agent_plans"("agent_run_id"); |
| 3146 | CREATE INDEX "agent_plan_steps_agent_plan_id_idx" ON "agent_plan_steps"("agent_plan_id"); |
| 3149 | CREATE UNIQUE INDEX "agent_plan_steps_agent_plan_id_step_number_key" ON "agent_plan_steps"("agent_plan_id", "step_number"); |
| 3152 | CREATE UNIQUE INDEX "agent_confirmations_confirmation_token_key" ON "agent_confirmations"("confirmation_token"); |
| 3155 | CREATE INDEX "agent_confirmations_university_id_idx" ON "agent_confirmations"("university_id"); |
| 3158 | CREATE INDEX "agent_confirmations_conversation_id_idx" ON "agent_confirmations"("conversation_id"); |
| 3161 | CREATE INDEX "agent_confirmations_agent_run_id_idx" ON "agent_confirmations"("agent_run_id"); |
| 3164 | CREATE INDEX "agent_confirmations_status_expires_at_idx" ON "agent_confirmations"("status", "expires_at"); |
| 3167 | CREATE UNIQUE INDEX "tool_executions_idempotency_key_key" ON "tool_executions"("idempotency_key"); |
| 3170 | CREATE INDEX "tool_executions_university_id_idx" ON "tool_executions"("university_id"); |
| 3173 | CREATE INDEX "tool_executions_agent_run_id_idx" ON "tool_executions"("agent_run_id"); |
| 3176 | CREATE INDEX "tool_executions_step_id_idx" ON "tool_executions"("step_id"); |
| 3179 | CREATE INDEX "tool_executions_tool_name_idx" ON "tool_executions"("tool_name"); |
| 3182 | CREATE INDEX "agent_memories_university_id_idx" ON "agent_memories"("university_id"); |
| 3185 | CREATE INDEX "agent_memories_membership_id_idx" ON "agent_memories"("membership_id"); |
| 3188 | CREATE INDEX "agent_memories_agent_type_idx" ON "agent_memories"("agent_type"); |
| 3191 | CREATE INDEX "agent_memories_entity_type_entity_id_idx" ON "agent_memories"("entity_type", "entity_id"); |
| 3194 | CREATE UNIQUE INDEX "agent_memories_university_id_scope_membership_id_agent_type_key" ON "agent_memories"("university_id", "scope", "membership_id", "agent_type", "memory_key"); |
| 3197 | CREATE INDEX "memory_sources_agent_memory_id_idx" ON "memory_sources"("agent_memory_id"); |
| 3200 | CREATE UNIQUE INDEX "tenant_ai_quotas_university_id_key" ON "tenant_ai_quotas"("university_id"); |
| 3203 | CREATE INDEX "workflow_definitions_university_id_idx" ON "workflow_definitions"("university_id"); |
| 3206 | CREATE UNIQUE INDEX "workflow_definitions_university_id_code_key" ON "workflow_definitions"("university_id", "code"); |
| 3209 | CREATE INDEX "workflow_versions_workflow_definition_id_idx" ON "workflow_versions"("workflow_definition_id"); |
| 3212 | CREATE UNIQUE INDEX "workflow_versions_workflow_definition_id_version_number_key" ON "workflow_versions"("workflow_definition_id", "version_number"); |
| 3215 | CREATE INDEX "workflow_instances_university_id_idx" ON "workflow_instances"("university_id"); |
| 3218 | CREATE INDEX "workflow_instances_workflow_version_id_idx" ON "workflow_instances"("workflow_version_id"); |
| 3221 | CREATE INDEX "workflow_instances_status_idx" ON "workflow_instances"("status"); |
| 3224 | CREATE INDEX "workflow_instances_trigger_entity_type_trigger_entity_id_idx" ON "workflow_instances"("trigger_entity_type", "trigger_entity_id"); |
| 3227 | CREATE INDEX "workflow_steps_workflow_instance_id_idx" ON "workflow_steps"("workflow_instance_id"); |
| 3230 | CREATE UNIQUE INDEX "workflow_steps_workflow_instance_id_step_key_key" ON "workflow_steps"("workflow_instance_id", "step_key"); |
| 3233 | CREATE INDEX "workflow_events_workflow_instance_id_idx" ON "workflow_events"("workflow_instance_id"); |
| 3236 | CREATE INDEX "automations_university_id_idx" ON "automations"("university_id"); |
| 3239 | CREATE INDEX "automations_event_id_idx" ON "automations"("event_id"); |
| 3242 | CREATE INDEX "automation_runs_automation_id_idx" ON "automation_runs"("automation_id"); |
| 3245 | CREATE INDEX "channel_identities_user_id_idx" ON "channel_identities"("user_id"); |
| 3248 | CREATE INDEX "channel_identities_university_id_idx" ON "channel_identities"("university_id"); |
| 3251 | CREATE UNIQUE INDEX "channel_identities_channel_type_external_user_id_key" ON "channel_identities"("channel_type", "external_user_id"); |
| 3254 | CREATE INDEX "audit_logs_university_id_idx" ON "audit_logs"("university_id"); |
| 3257 | CREATE INDEX "audit_logs_user_id_idx" ON "audit_logs"("user_id"); |
| 3260 | CREATE INDEX "audit_logs_actor_membership_id_idx" ON "audit_logs"("actor_membership_id"); |
| 3263 | CREATE INDEX "audit_logs_agent_run_id_idx" ON "audit_logs"("agent_run_id"); |
| 3266 | CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id"); |
| 3269 | CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action"); |
| 3272 | CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at"); |
| 3275 | CREATE INDEX "entity_status_histories_university_id_idx" ON "entity_status_histories"("university_id"); |
| 3278 | CREATE INDEX "entity_status_histories_entity_type_entity_id_created_at_idx" ON "entity_status_histories"("entity_type", "entity_id", "created_at"); |
| 3281 | CREATE INDEX "entity_status_histories_actor_membership_id_idx" ON "entity_status_histories"("actor_membership_id"); |
| 3284 | CREATE INDEX "entity_status_histories_agent_run_id_idx" ON "entity_status_histories"("agent_run_id"); |
| 3287 | CREATE UNIQUE INDEX "idempotency_keys_idempotency_key_key" ON "idempotency_keys"("idempotency_key"); |
| 3290 | CREATE INDEX "idempotency_keys_user_id_idx" ON "idempotency_keys"("user_id"); |
| 3293 | CREATE INDEX "idempotency_keys_expires_at_idx" ON "idempotency_keys"("expires_at"); |
| 3296 | CREATE UNIQUE INDEX "files_file_key_key" ON "files"("file_key"); |
| 3299 | CREATE INDEX "files_university_id_idx" ON "files"("university_id"); |
| 3302 | CREATE INDEX "files_uploaded_by_user_id_idx" ON "files"("uploaded_by_user_id"); |
| 3305 | CREATE INDEX "files_mime_type_idx" ON "files"("mime_type"); |
| 3308 | CREATE UNIQUE INDEX "files_university_id_id_key" ON "files"("university_id", "id"); |
| 3311 | CREATE INDEX "file_access_grants_file_id_idx" ON "file_access_grants"("file_id"); |
| 3314 | CREATE INDEX "file_access_grants_user_id_idx" ON "file_access_grants"("user_id"); |
| 3317 | CREATE INDEX "file_access_grants_university_membership_id_idx" ON "file_access_grants"("university_membership_id"); |
| 3320 | CREATE INDEX "outbox_events_university_id_idx" ON "outbox_events"("university_id"); |
| 3323 | CREATE INDEX "outbox_events_status_scheduled_for_idx" ON "outbox_events"("status", "scheduled_for"); |
| 3326 | CREATE INDEX "outbox_events_aggregate_type_aggregate_id_idx" ON "outbox_events"("aggregate_type", "aggregate_id"); |

## 0002_tenant_rls

Evidence: `packages/db/prisma/migrations/0002_tenant_rls/migration.sql`. SHA-256: `2d87f7d7e2fd952f53fb00d129a18c3e15661f534c28e7c59d29ffd1465e58b9`.


| Line | Database object statement |
| --- | --- |
| 18 | CREATE ROLE eventflow_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS; |
| 24 | REVOKE ALL ON SCHEMA app FROM PUBLIC; |
| 25 | GRANT USAGE ON SCHEMA app TO eventflow_app; |
| 27 | CREATE OR REPLACE FUNCTION app.current_university_id() |
| 46 | CREATE OR REPLACE FUNCTION app.current_user_id() |
| 64 | REVOKE ALL ON FUNCTION app.current_university_id() FROM PUBLIC; |
| 65 | REVOKE ALL ON FUNCTION app.current_user_id() FROM PUBLIC; |
| 66 | GRANT EXECUTE ON FUNCTION app.current_university_id() TO eventflow_app; |
| 67 | GRANT EXECUTE ON FUNCTION app.current_user_id() TO eventflow_app; |
| 71 | GRANT USAGE ON SCHEMA public TO eventflow_app; |
| 72 | GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO eventflow_app; |
| 88 | EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tenant_table); |
| 89 | EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', tenant_table); |
| 103 | ALTER TABLE public.universities ENABLE ROW LEVEL SECURITY; |
| 104 | ALTER TABLE public.universities FORCE ROW LEVEL SECURITY; |
| 110 | ALTER TABLE public.university_memberships ENABLE ROW LEVEL SECURITY; |
| 111 | ALTER TABLE public.university_memberships FORCE ROW LEVEL SECURITY; |
| 128 | ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY; |
| 129 | ALTER TABLE public.conversation_participants FORCE ROW LEVEL SECURITY; |
| 134 | ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY; |
| 135 | ALTER TABLE public.messages FORCE ROW LEVEL SECURITY; |
| 140 | ALTER TABLE public.message_attachments ENABLE ROW LEVEL SECURITY; |
| 141 | ALTER TABLE public.message_attachments FORCE ROW LEVEL SECURITY; |
| 146 | ALTER TABLE public.agent_plans ENABLE ROW LEVEL SECURITY; |
| 147 | ALTER TABLE public.agent_plans FORCE ROW LEVEL SECURITY; |
| 152 | ALTER TABLE public.agent_plan_steps ENABLE ROW LEVEL SECURITY; |
| 153 | ALTER TABLE public.agent_plan_steps FORCE ROW LEVEL SECURITY; |
| 158 | ALTER TABLE public.memory_sources ENABLE ROW LEVEL SECURITY; |
| 159 | ALTER TABLE public.memory_sources FORCE ROW LEVEL SECURITY; |
| 164 | ALTER TABLE public.file_access_grants ENABLE ROW LEVEL SECURITY; |
| 165 | ALTER TABLE public.file_access_grants FORCE ROW LEVEL SECURITY; |
| 170 | ALTER TABLE public.membership_roles ENABLE ROW LEVEL SECURITY; |
| 171 | ALTER TABLE public.membership_roles FORCE ROW LEVEL SECURITY; |
| 176 | ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY; |
| 177 | ALTER TABLE public.role_permissions FORCE ROW LEVEL SECURITY; |
| 185 | ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY; |
| 186 | ALTER TABLE public.user_profiles FORCE ROW LEVEL SECURITY; |
| 190 | ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY; |
| 191 | ALTER TABLE public.notifications FORCE ROW LEVEL SECURITY; |
| 195 | ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY; |
| 196 | ALTER TABLE public.notification_preferences FORCE ROW LEVEL SECURITY; |
| 200 | ALTER TABLE public.idempotency_keys ENABLE ROW LEVEL SECURITY; |
| 201 | ALTER TABLE public.idempotency_keys FORCE ROW LEVEL SECURITY; |
| 227 | EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', protected_table); |
| 228 | EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', protected_table); |

## 0003_memory_scope_rls

Evidence: `packages/db/prisma/migrations/0003_memory_scope_rls/migration.sql`. SHA-256: `6bfb5b5d1a01059b603139fe18b454a134ae6df734994480beb3bcbd76b1e933`.


| Line | Database object statement |
| --- | --- |
| 7 | CREATE OR REPLACE FUNCTION app.current_event_id() |
| 25 | REVOKE ALL ON FUNCTION app.current_event_id() FROM PUBLIC; |
| 26 | GRANT EXECUTE ON FUNCTION app.current_event_id() TO eventflow_app; |

## 0004_signed_file_capability_rls

Evidence: `packages/db/prisma/migrations/0004_signed_file_capability_rls/migration.sql`. SHA-256: `c0071405c72daca60ab2f1f2529889e36c7e617ac3dd81464bf4921142126b83`.


| Line | Database object statement |
| --- | --- |
| 6 | CREATE OR REPLACE FUNCTION app.current_file_id() |
| 24 | REVOKE ALL ON FUNCTION app.current_file_id() FROM PUBLIC; |
| 25 | GRANT EXECUTE ON FUNCTION app.current_file_id() TO eventflow_app; |

## 0005_active_membership_memory_rls

Evidence: `packages/db/prisma/migrations/0005_active_membership_memory_rls/migration.sql`. SHA-256: `6461f60669365ed741fd13fa57ed6465610e8db5b5bb0de73b16d3c5f753efba`.


| Line | Database object statement |
| --- | --- |

## 0006_restricted_auth_bootstrap

Evidence: `packages/db/prisma/migrations/0006_restricted_auth_bootstrap/migration.sql`. SHA-256: `632a8e116dc5b23afdac61889dba5606e99e84a89e204ff8a1e48140c6610855`.


| Line | Database object statement |
| --- | --- |
| 9 | CREATE ROLE eventflow_auth NOLOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE NOINHERIT; |
| 14 | GRANT USAGE ON SCHEMA public TO eventflow_auth; |
| 15 | GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.users TO eventflow_auth; |
| 16 | GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_sessions TO eventflow_auth; |
| 17 | GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.verification_tokens TO eventflow_auth; |
| 18 | GRANT SELECT ON TABLE public.permissions TO eventflow_auth; |
| 26 | GRANT eventflow_auth TO eventflow_runtime; |

## 0007_worker_discovery_role

Evidence: `packages/db/prisma/migrations/0007_worker_discovery_role/migration.sql`. SHA-256: `bee5d545ff2b0e0b61ee9c1b21a918457f170d34452bcc0f367129568a400792`.


| Line | Database object statement |
| --- | --- |
| 8 | CREATE ROLE eventflow_worker NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS; |
| 13 | GRANT USAGE ON SCHEMA public TO eventflow_worker; |
| 14 | GRANT SELECT ON TABLE public.agent_runs, public.agent_confirmations TO eventflow_worker; |
| 15 | GRANT eventflow_worker TO eventflow_auth; |
| 17 | ALTER TABLE public.agent_runs ENABLE ROW LEVEL SECURITY; |
| 18 | ALTER TABLE public.agent_runs FORCE ROW LEVEL SECURITY; |
| 24 | ALTER TABLE public.agent_confirmations ENABLE ROW LEVEL SECURITY; |
| 25 | ALTER TABLE public.agent_confirmations FORCE ROW LEVEL SECURITY; |
| 34 | GRANT eventflow_auth TO eventflow_runtime; |

## 0008_worker_idempotency_cleanup

Evidence: `packages/db/prisma/migrations/0008_worker_idempotency_cleanup/migration.sql`. SHA-256: `eb29c4f5f6a4f48d3c470dfaea2d09b96faebfb9c2e234510830005b00fbba1a`.


| Line | Database object statement |
| --- | --- |
| 4 | GRANT DELETE ON TABLE public.idempotency_keys TO eventflow_worker; |
| 6 | ALTER TABLE public.idempotency_keys ENABLE ROW LEVEL SECURITY; |
| 7 | ALTER TABLE public.idempotency_keys FORCE ROW LEVEL SECURITY; |

## 0009_worker_idempotency_cleanup_visibility

Evidence: `packages/db/prisma/migrations/0009_worker_idempotency_cleanup_visibility/migration.sql`. SHA-256: `fd0886cfff79cb0a0b211d8dc72f51c8842d8728a1ef812fcf07e71ca602a9c7`.


| Line | Database object statement |
| --- | --- |
| 4 | GRANT SELECT ON TABLE public.idempotency_keys TO eventflow_worker; |

## 0010_minimize_auth_bootstrap_privileges

Evidence: `packages/db/prisma/migrations/0010_minimize_auth_bootstrap_privileges/migration.sql`. SHA-256: `2fbf1d313093d7bd5b41798099c77bdece73f8a835b9ba6a32cb06a1f6918810`.


| Line | Database object statement |
| --- | --- |
| 4 | REVOKE SELECT ON TABLE public.permissions FROM eventflow_auth; |

## 0011_pending_invitation_uniqueness

Evidence: `packages/db/prisma/migrations/0011_pending_invitation_uniqueness/migration.sql`. SHA-256: `2d4756ac14e86a20f9c5432cfe9f13975a534e0674d1ed73b3ce0bc3e107faf5`.


| Line | Database object statement |
| --- | --- |
| 4 | CREATE UNIQUE INDEX IF NOT EXISTS "user_invitations_pending_university_email_key" |

## 0012_organization_role_security

Evidence: `packages/db/prisma/migrations/0012_organization_role_security/migration.sql`. SHA-256: `a912b8fbdca4c8f4baac1f34bd78455c7d70e20da3ae963c904c602d42bc0091`.


| Line | Database object statement |
| --- | --- |
| 4 | ALTER TABLE public.club_memberships ENABLE ROW LEVEL SECURITY; |
| 5 | ALTER TABLE public.club_memberships FORCE ROW LEVEL SECURITY; |
| 27 | ALTER TABLE public.committee_memberships ENABLE ROW LEVEL SECURITY; |
| 28 | ALTER TABLE public.committee_memberships FORCE ROW LEVEL SECURITY; |
| 52 | CREATE UNIQUE INDEX IF NOT EXISTS "membership_roles_global_scope_key" |

## 0013_event_tag_assignment_rls

Evidence: `packages/db/prisma/migrations/0013_event_tag_assignment_rls/migration.sql`. SHA-256: `9004df79379364133b9aae4683d939dfa5f25f6972df7d586b21345772757f27`.


| Line | Database object statement |
| --- | --- |
| 3 | ALTER TABLE public.event_tag_assignments ENABLE ROW LEVEL SECURITY; |
| 4 | ALTER TABLE public.event_tag_assignments FORCE ROW LEVEL SECURITY; |

## 0014_proposal_child_tables_rls

Evidence: `packages/db/prisma/migrations/0014_proposal_child_tables_rls/migration.sql`. SHA-256: `a404cfbe8388a93234becb1c4057f27e3b6672b82573b6837a4ab4cb2a5bc387`.


| Line | Database object statement |
| --- | --- |
| 4 | ALTER TABLE public.proposal_versions ENABLE ROW LEVEL SECURITY; |
| 5 | ALTER TABLE public.proposal_versions FORCE ROW LEVEL SECURITY; |
| 34 | REVOKE UPDATE, DELETE ON public.proposal_versions FROM eventflow_app; |
| 36 | ALTER TABLE public.proposal_comments ENABLE ROW LEVEL SECURITY; |
| 37 | ALTER TABLE public.proposal_comments FORCE ROW LEVEL SECURITY; |

## 0015_public_discovery_rls

Evidence: `packages/db/prisma/migrations/0015_public_discovery_rls/migration.sql`. SHA-256: `89f9f40627a78171e52f22b00a768dd23f7f50b23b7a3b68c16dc642fb28c578`.


| Line | Database object statement |
| --- | --- |

## 0016_governance_child_tables_rls

Evidence: `packages/db/prisma/migrations/0016_governance_child_tables_rls/migration.sql`. SHA-256: `36ae30b88c16bd1f4c247066c3a86bd3229b59e35d1b11c18f2567c988487d1e`.


| Line | Database object statement |
| --- | --- |
| 6 | ALTER TABLE public.approval_policy_steps ENABLE ROW LEVEL SECURITY; |
| 7 | ALTER TABLE public.approval_policy_steps FORCE ROW LEVEL SECURITY; |
| 27 | ALTER TABLE public.approval_request_steps ENABLE ROW LEVEL SECURITY; |
| 28 | ALTER TABLE public.approval_request_steps FORCE ROW LEVEL SECURITY; |
| 48 | ALTER TABLE public.approval_decisions ENABLE ROW LEVEL SECURITY; |
| 49 | ALTER TABLE public.approval_decisions FORCE ROW LEVEL SECURITY; |
| 76 | REVOKE UPDATE, DELETE ON public.approval_decisions FROM eventflow_app; |

## 0017_venue_booking_concurrency_exclusion

Evidence: `packages/db/prisma/migrations/0017_venue_booking_concurrency_exclusion/migration.sql`. SHA-256: `bb9a876180ee45c4f7cfbf555e45b8b8bbd58982bbec006dcecbccf879edcb37`.


| Line | Database object statement |
| --- | --- |
| 5 | CREATE EXTENSION IF NOT EXISTS btree_gist; |
| 13 | EXCLUDE USING gist ( |

## 0018_resource_inventory_tracking

Evidence: `packages/db/prisma/migrations/0018_resource_inventory_tracking/migration.sql`. SHA-256: `b404cec14c05f4667fcc6dc3d06f10ca0fe89115e9b35c5db68c1535b5c73b27`.


| Line | Database object statement |
| --- | --- |
| 17 | CREATE INDEX IF NOT EXISTS "resource_inventory_movements_booking_id_idx" ON "resource_inventory_movements"("booking_id"); |
| 23 | ALTER TABLE public.resource_inventory_movements ENABLE ROW LEVEL SECURITY; |
| 24 | ALTER TABLE public.resource_inventory_movements FORCE ROW LEVEL SECURITY; |
| 50 | REVOKE UPDATE, DELETE ON public.resource_inventory_movements FROM eventflow_app; |

## 0019_registration_child_rls

Evidence: `packages/db/prisma/migrations/0019_registration_child_rls/migration.sql`. SHA-256: `53c821807112e0b022462f3a7b1ffbf1930842ab245fae50b5c22e3ed7d8366f`.


| Line | Database object statement |
| --- | --- |
| 4 | CREATE OR REPLACE FUNCTION app.current_membership_id() |
| 17 | REVOKE ALL ON FUNCTION app.current_membership_id() FROM PUBLIC; |
| 18 | GRANT EXECUTE ON FUNCTION app.current_membership_id() TO eventflow_app; |
| 20 | ALTER TABLE public.registration_questions ENABLE ROW LEVEL SECURITY; |
| 21 | ALTER TABLE public.registration_questions FORCE ROW LEVEL SECURITY; |
| 33 | ALTER TABLE public.registration_options ENABLE ROW LEVEL SECURITY; |
| 34 | ALTER TABLE public.registration_options FORCE ROW LEVEL SECURITY; |
| 48 | ALTER TABLE public.registration_answers ENABLE ROW LEVEL SECURITY; |
| 49 | ALTER TABLE public.registration_answers FORCE ROW LEVEL SECURITY; |
| 76 | ALTER TABLE public.registration_group_members ENABLE ROW LEVEL SECURITY; |
| 77 | ALTER TABLE public.registration_group_members FORCE ROW LEVEL SECURITY; |

## 0020_ticket_and_waitlist_enhancements

Evidence: `packages/db/prisma/migrations/0020_ticket_and_waitlist_enhancements/migration.sql`. SHA-256: `4c6f8c6d3f358911f668f007d370aec408317690db8f10c30b5730a92f37a6c8`.


| Line | Database object statement |
| --- | --- |
| 7 | CREATE INDEX IF NOT EXISTS "waitlist_entries_registration_id_idx" ON "waitlist_entries"("registration_id"); |
| 8 | CREATE INDEX IF NOT EXISTS "waitlist_entries_registration_form_id_idx" ON "waitlist_entries"("registration_form_id"); |
| 9 | CREATE INDEX IF NOT EXISTS "waitlist_entries_status_idx" ON "waitlist_entries"("status"); |
| 29 | ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY; |
| 30 | ALTER TABLE public.tickets FORCE ROW LEVEL SECURITY; |

## 0021_attendance_session_and_correction

Evidence: `packages/db/prisma/migrations/0021_attendance_session_and_correction/migration.sql`. SHA-256: `ecf5db43820c530c354b93cc33db424ca4b87a80fe8fd26ecec887008794c7ba`.


| Line | Database object statement |
| --- | --- |
| 44 | CREATE INDEX IF NOT EXISTS "attendance_records_event_session_id_idx" ON "attendance_records"("event_session_id"); |
| 45 | CREATE INDEX IF NOT EXISTS "attendance_records_status_idx" ON "attendance_records"("status"); |
| 48 | CREATE UNIQUE INDEX IF NOT EXISTS "idx_unique_active_event_attendance_registration" |
| 52 | CREATE UNIQUE INDEX IF NOT EXISTS "idx_unique_active_event_attendance_ticket" |
| 57 | CREATE UNIQUE INDEX IF NOT EXISTS "idx_unique_active_session_attendance_registration" |
| 61 | CREATE UNIQUE INDEX IF NOT EXISTS "idx_unique_active_session_attendance_ticket" |

## 0022_event_teams_and_staff_rls

Evidence: `packages/db/prisma/migrations/0022_event_teams_and_staff_rls/migration.sql`. SHA-256: `8c94250007b7826247288c82124c73305d023b04344952bf612d88c01a8727e1`.


| Line | Database object statement |
| --- | --- |
| 7 | CREATE INDEX IF NOT EXISTS "teams_is_archived_idx" ON "teams"("is_archived"); |
| 8 | CREATE INDEX IF NOT EXISTS "teams_event_id_is_archived_idx" ON "teams"("event_id", "is_archived"); |
| 41 | CREATE TABLE IF NOT EXISTS "event_staff_assignments" ( |
| 61 | CREATE UNIQUE INDEX IF NOT EXISTS "idx_unique_active_event_staff_perm" |
| 66 | CREATE INDEX IF NOT EXISTS "event_staff_assignments_university_id_idx" ON "event_staff_assignments"("university_id"); |
| 67 | CREATE INDEX IF NOT EXISTS "event_staff_assignments_event_id_idx" ON "event_staff_assignments"("event_id"); |
| 68 | CREATE INDEX IF NOT EXISTS "event_staff_assignments_university_membership_id_idx" ON "event_staff_assignments"("university_membership_id"); |
| 69 | CREATE INDEX IF NOT EXISTS "event_staff_assignments_team_id_idx" ON "event_staff_assignments"("team_id"); |
| 70 | CREATE INDEX IF NOT EXISTS "event_staff_assignments_status_idx" ON "event_staff_assignments"("status"); |
| 119 | ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY; |
| 120 | ALTER TABLE public.team_members FORCE ROW LEVEL SECURITY; |
| 132 | ALTER TABLE public.event_staff_assignments ENABLE ROW LEVEL SECURITY; |
| 133 | ALTER TABLE public.event_staff_assignments FORCE ROW LEVEL SECURITY; |
| 140 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_members TO eventflow_app; |
| 141 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_staff_assignments TO eventflow_app; |
| 142 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.teams TO eventflow_app; |

## 0023_task_child_rls

Evidence: `packages/db/prisma/migrations/0023_task_child_rls/migration.sql`. SHA-256: `d6b0ec0b8ca9bf05b82e042349c6038d3e8803725baf3f7ec03d02b2629099ea`.


| Line | Database object statement |
| --- | --- |
| 5 | ALTER TABLE public.task_assignments ENABLE ROW LEVEL SECURITY; |
| 6 | ALTER TABLE public.task_assignments FORCE ROW LEVEL SECURITY; |
| 20 | ALTER TABLE public.task_comments ENABLE ROW LEVEL SECURITY; |
| 21 | ALTER TABLE public.task_comments FORCE ROW LEVEL SECURITY; |
| 35 | ALTER TABLE public.task_checklists ENABLE ROW LEVEL SECURITY; |
| 36 | ALTER TABLE public.task_checklists FORCE ROW LEVEL SECURITY; |
| 50 | ALTER TABLE public.task_dependencies ENABLE ROW LEVEL SECURITY; |
| 51 | ALTER TABLE public.task_dependencies FORCE ROW LEVEL SECURITY; |
| 71 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO eventflow_app; |
| 72 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.task_assignments TO eventflow_app; |
| 73 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.task_comments TO eventflow_app; |
| 74 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.task_checklists TO eventflow_app; |
| 75 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.task_dependencies TO eventflow_app; |

## 0024_budget_child_rls

Evidence: `packages/db/prisma/migrations/0024_budget_child_rls/migration.sql`. SHA-256: `a931871c5b267d08acec67b0c06306af5411141b03c0c4432c2af1305c22d5fc`.


| Line | Database object statement |
| --- | --- |
| 6 | CREATE UNIQUE INDEX IF NOT EXISTS uq_budgets_active_event |
| 11 | ALTER TABLE public.budget_items ENABLE ROW LEVEL SECURITY; |
| 12 | ALTER TABLE public.budget_items FORCE ROW LEVEL SECURITY; |
| 26 | ALTER TABLE public.budget_revisions ENABLE ROW LEVEL SECURITY; |
| 27 | ALTER TABLE public.budget_revisions FORCE ROW LEVEL SECURITY; |
| 41 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.budgets TO eventflow_app; |
| 42 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.budget_items TO eventflow_app; |
| 43 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.budget_revisions TO eventflow_app; |

## 0025_expense_and_receipt_rls

Evidence: `packages/db/prisma/migrations/0025_expense_and_receipt_rls/migration.sql`. SHA-256: `c7aaeea20b1fce1f0872774e4375bb6187662708a079fdbd9080c7fbf5b6e9a8`.


| Line | Database object statement |
| --- | --- |
| 6 | ALTER TABLE public.expense_receipts ENABLE ROW LEVEL SECURITY; |
| 7 | ALTER TABLE public.expense_receipts FORCE ROW LEVEL SECURITY; |
| 30 | CREATE UNIQUE INDEX IF NOT EXISTS uq_financial_tx_source_debit |
| 36 | CREATE UNIQUE INDEX IF NOT EXISTS uq_financial_tx_reference |
| 41 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.expense_requests TO eventflow_app; |
| 42 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.expenses TO eventflow_app; |
| 43 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.expense_receipts TO eventflow_app; |
| 44 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.financial_transactions TO eventflow_app; |

## 0026_announcement_delivery_rls

Evidence: `packages/db/prisma/migrations/0026_announcement_delivery_rls/migration.sql`. SHA-256: `a8b53f60ddfd889f5f5d98cd5d7263c0fe417234ab487d332f2f53883db3f7a7`.


| Line | Database object statement |
| --- | --- |
| 6 | ALTER TABLE public.announcement_deliveries ENABLE ROW LEVEL SECURITY; |
| 7 | ALTER TABLE public.announcement_deliveries FORCE ROW LEVEL SECURITY; |
| 31 | CREATE UNIQUE INDEX IF NOT EXISTS uq_announcement_delivery_recipient_channel |
| 35 | CREATE INDEX IF NOT EXISTS idx_announcements_published_at |
| 39 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.announcements TO eventflow_app; |
| 40 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.announcement_deliveries TO eventflow_app; |
| 41 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO eventflow_app; |
| 42 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.notification_preferences TO eventflow_app; |
| 43 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.message_templates TO eventflow_app; |
| 44 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.outbox_events TO eventflow_app; |

## 0027_live_ops_child_rls

Evidence: `packages/db/prisma/migrations/0027_live_ops_child_rls/migration.sql`. SHA-256: `3fb7b8fc59d43aeb08bfc82b8708e4a87c9e1d06af9aa5cab26fb5b432afc237`.


| Line | Database object statement |
| --- | --- |
| 6 | ALTER TABLE public.event_readiness_items ENABLE ROW LEVEL SECURITY; |
| 7 | ALTER TABLE public.event_readiness_items FORCE ROW LEVEL SECURITY; |
| 29 | ALTER TABLE public.incident_updates ENABLE ROW LEVEL SECURITY; |
| 30 | ALTER TABLE public.incident_updates FORCE ROW LEVEL SECURITY; |
| 52 | CREATE INDEX IF NOT EXISTS idx_event_readiness_items_mandatory |
| 55 | CREATE INDEX IF NOT EXISTS idx_incidents_active |
| 58 | CREATE INDEX IF NOT EXISTS idx_event_status_updates_event |
| 62 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_readiness_checklists TO eventflow_app; |
| 63 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_readiness_items TO eventflow_app; |
| 64 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.incidents TO eventflow_app; |
| 65 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.incident_updates TO eventflow_app; |
| 66 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_status_updates TO eventflow_app; |

## 0028_judging_child_rls

Evidence: `packages/db/prisma/migrations/0028_judging_child_rls/migration.sql`. SHA-256: `d67a970898de809741f08b717306e35508f76d725b3dcbfc29105d18e3105552`.


| Line | Database object statement |
| --- | --- |
| 6 | ALTER TABLE public.rubric_criteria ENABLE ROW LEVEL SECURITY; |
| 7 | ALTER TABLE public.rubric_criteria FORCE ROW LEVEL SECURITY; |
| 29 | ALTER TABLE public.submission_files ENABLE ROW LEVEL SECURITY; |
| 30 | ALTER TABLE public.submission_files FORCE ROW LEVEL SECURITY; |
| 52 | ALTER TABLE public.scores ENABLE ROW LEVEL SECURITY; |
| 53 | ALTER TABLE public.scores FORCE ROW LEVEL SECURITY; |
| 75 | ALTER TABLE public.score_items ENABLE ROW LEVEL SECURITY; |
| 76 | ALTER TABLE public.score_items FORCE ROW LEVEL SECURITY; |
| 100 | CREATE INDEX IF NOT EXISTS idx_judge_assignments_event |
| 103 | CREATE INDEX IF NOT EXISTS idx_submissions_event_status |
| 106 | CREATE INDEX IF NOT EXISTS idx_submissions_registration |
| 109 | CREATE INDEX IF NOT EXISTS idx_scores_submission_finalized |
| 112 | CREATE INDEX IF NOT EXISTS idx_scores_assignment |
| 115 | CREATE INDEX IF NOT EXISTS idx_results_event_rank |
| 118 | CREATE INDEX IF NOT EXISTS idx_rubric_criteria_rubric_seq |
| 122 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.judging_rubrics TO eventflow_app; |
| 123 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.rubric_criteria TO eventflow_app; |
| 124 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.judge_assignments TO eventflow_app; |
| 125 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.submissions TO eventflow_app; |
| 126 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.submission_files TO eventflow_app; |
| 127 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.scores TO eventflow_app; |
| 128 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.score_items TO eventflow_app; |
| 129 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.results TO eventflow_app; |

## 0029_post_event_certificates_and_feedback

Evidence: `packages/db/prisma/migrations/0029_post_event_certificates_and_feedback/migration.sql`. SHA-256: `62f4e55205d63f1ce9415fb63c4987c8fdf9c46552b08526817c2a3e27781127`.


| Line | Database object statement |
| --- | --- |
| 20 | CREATE UNIQUE INDEX IF NOT EXISTS certificates_verification_token_key ON public.certificates (verification_token) WHERE verification_token IS NOT NULL; |
| 21 | CREATE UNIQUE INDEX IF NOT EXISTS idx_certificates_unique_active_user ON public.certificates (event_id, recipient_user_id, certificate_type) WHERE recipient_user_id IS NOT NULL AND status = 'ISSUED'; |
| 22 | CREATE INDEX IF NOT EXISTS idx_certificates_type ON public.certificates (certificate_type); |
| 23 | CREATE INDEX IF NOT EXISTS idx_certificates_status ON public.certificates (status); |
| 24 | CREATE INDEX IF NOT EXISTS idx_feedback_forms_published ON public.feedback_forms (is_published, is_active); |
| 25 | CREATE UNIQUE INDEX IF NOT EXISTS idx_feedback_response_user_form ON public.feedback_responses (feedback_form_id, user_id) WHERE user_id IS NOT NULL; |
| 28 | ALTER TABLE public.feedback_questions ENABLE ROW LEVEL SECURITY; |
| 29 | ALTER TABLE public.feedback_questions FORCE ROW LEVEL SECURITY; |
| 51 | ALTER TABLE public.feedback_responses ENABLE ROW LEVEL SECURITY; |
| 52 | ALTER TABLE public.feedback_responses FORCE ROW LEVEL SECURITY; |
| 74 | ALTER TABLE public.feedback_answers ENABLE ROW LEVEL SECURITY; |
| 75 | ALTER TABLE public.feedback_answers FORCE ROW LEVEL SECURITY; |
| 99 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.certificate_templates TO eventflow_app; |
| 100 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.certificates TO eventflow_app; |
| 101 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.feedback_forms TO eventflow_app; |
| 102 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.feedback_questions TO eventflow_app; |
| 103 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.feedback_responses TO eventflow_app; |
| 104 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.feedback_answers TO eventflow_app; |
| 106 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.certificate_templates TO eventflow_runtime; |
| 107 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.certificates TO eventflow_runtime; |
| 108 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.feedback_forms TO eventflow_runtime; |
| 109 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.feedback_questions TO eventflow_runtime; |
| 110 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.feedback_responses TO eventflow_runtime; |
| 111 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.feedback_answers TO eventflow_runtime; |

## 0030_post_event_reports_settlement_and_security_hardening

Evidence: `packages/db/prisma/migrations/0030_post_event_reports_settlement_and_security_hardening/migration.sql`. SHA-256: `71ae1195ae306ae5bd7dfb81df83e6c9ea48064a6cd533847f697be61fd87bfd`.


| Line | Database object statement |
| --- | --- |
| 10 | CREATE INDEX IF NOT EXISTS event_reports_published_by_membership_id_idx ON public.event_reports (published_by_membership_id); |
| 32 | CREATE INDEX IF NOT EXISTS event_settlements_disputed_by_membership_id_idx ON public.event_settlements (disputed_by_membership_id); |
| 48 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_reports TO eventflow_app; |
| 49 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_settlements TO eventflow_app; |
| 50 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_metrics TO eventflow_app; |
| 52 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_reports TO eventflow_runtime; |
| 53 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_settlements TO eventflow_runtime; |
| 54 | GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_metrics TO eventflow_runtime; |
| 57 | CREATE OR REPLACE FUNCTION app.current_certificate_verify_token() |
| 77 | CREATE INDEX IF NOT EXISTS idx_feedback_response_form_user ON public.feedback_responses (feedback_form_id, user_id) WHERE user_id IS NOT NULL; |

