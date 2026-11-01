# Appendix E. Test declaration inventory

1843 static test declarations across 195 files. Parameterized execution and skipped suites change runtime totals. A declaration is not a passing result. Fresh execution results appear in the validation appendix.

## apps/api/test/acceptance/get-club-acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0001 | 114 | it | 1. Resolves club by natural-language name and slug in caller's university scope |
| TEST-0002 | 138 | it | 2. Executes get_club tool with name reference and returns authorized model-safe details |
| TEST-0003 | 156 | it | 3. Executes get_club tool with direct UUID and preserves tenant isolation |
| TEST-0004 | 170 | it | 4. Enforces strict tenant isolation: foreign club lookup fails with NOT_FOUND |

## apps/api/test/announcement.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0005 | 221 | it | Cross-Tenant Isolation: Tenant B cannot view or publish Tenant A announcement |
| TEST-0006 | 242 | it | Database RLS Invariant: announcement deliveries are strictly partitioned per tenant |
| TEST-0007 | 266 | it | Security RBAC: Student cannot draft or publish announcements |

## apps/api/test/attendance.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0008 | 271 | it | permits tenant A authorized operator to record check-in under restricted runtime |
| TEST-0009 | 282 | it | denies foreign tenant B operator from checking in attendee for tenant A event |
| TEST-0010 | 290 | it | denies tenant A student from performing check-in |
| TEST-0011 | 298 | it | denies foreign tenant B operator from retrieving tenant A attendance stats |
| TEST-0012 | 304 | it | denies foreign tenant B operator from retrieving tenant A attendance roster |
| TEST-0013 | 310 | it | verifies PostgreSQL RLS: direct query under tenant B returns 0 rows for tenant A attendance records |

## apps/api/test/benchmarks.agent-runtime.integration.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0014 | 260 | it | orchestrates user historical benchmark query through planner specialist and get_historical_event_benchmarks tool |

## apps/api/test/benchmarks.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0015 | 494 | it | 1. retrieves past benchmarks for authorized organizer under restricted PostgreSQL RLS |
| TEST-0016 | 509 | it | 2. aggregates capacity metrics with exact mathematical bounds (min, max, mean, median) |
| TEST-0017 | 524 | it | 3. aggregates budgets with BigInt integer paise accuracy and utilization percentage |
| TEST-0018 | 544 | it | 4. computes weighted attendance rate, mean event rate, and no-show rate |
| TEST-0019 | 561 | it | 5. scrubs PII (emails, phones) from challenge observations and groups by canonical taxonomy |
| TEST-0020 | 580 | it | 6. strictly enforces university tenant isolation: University B cannot access University A benchmarks |
| TEST-0021 | 593 | it | 7. excludes confidential/private events from student benchmarks without organizer role |
| TEST-0022 | 605 | it | 8. protects financial data: regular student receives UNAUTHORIZED budget and cost status |
| TEST-0023 | 622 | it | 9. protects internal draft reports: student does not see IN_REVIEW challenges |
| TEST-0024 | 638 | it | 10. strictly commits zero domain mutations during historical benchmark evaluation |

## apps/api/test/budget.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0025 | 222 | it | Organizer A creates budget and category allocations in Tenant A under restricted runtime |
| TEST-0026 | 243 | it | Cross-Tenant Isolation: Organizer B in Tenant B cannot view Tenant A budget |
| TEST-0027 | 248 | it | Cross-Tenant Isolation: Organizer B in Tenant B cannot add categories to Tenant A budget |
| TEST-0028 | 257 | it | Database RLS Invariant: budget_items and budget_revisions are completely isolated by RLS |

## apps/api/test/core/agent-runtime.limits.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0029 | 86 | it | enforces maximum 8 tool steps per run, halting additional proposed tools |
| TEST-0030 | 177 | it | enforces monotonic active execution deadline, failing closed on timeout |
| TEST-0031 | 236 | it | handles AbortSignal cancellation cleanly and records CANCELLED run status |
| TEST-0032 | 290 | it | enforces tenant daily AI quota and rejects execution when quota is exhausted |
| TEST-0033 | 336 | it | blocks concurrent agent runs on the same conversation when one is actively in flight |

## apps/api/test/core/agent-runtime.recovery-concurrency.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0034 | 144 | it | 1. atomic ownership fencing: two concurrent recovery workers compete for stale run, only one wins |
| TEST-0035 | 206 | it | 2. active worker with fresh heartbeat blocks recovery attempts |
| TEST-0036 | 230 | it | 3. cross-tenant recovery attempt is hidden by RLS |
| TEST-0037 | 255 | it | 4. revoked or suspended actor membership fails closed with authorization_revoked |
| TEST-0038 | 302 | it | 5. uncertain non-idempotent T2/T3 side effect without ToolExecution blocks recovery |
| TEST-0039 | 388 | it | 6. preserves 8-step safety limit across crashes and recoveries without reset |

## apps/api/test/core/agent-runtime.recovery-confirmation.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0040 | 95 | it | 1. active pending confirmation keeps run paused (still_awaiting_confirmation) |
| TEST-0041 | 140 | it | 2. expired confirmation flips status to EXPIRED and cancels the run (expired_confirmation) |
| TEST-0042 | 212 | it | 3. rejected confirmation fails the step and cancels the run (rejected_confirmation) |
| TEST-0043 | 278 | it | 4. confirmed T2 action verifies payload hash, executes tool exactly once, and completes |
| TEST-0044 | 379 | it | 5. confirmed T2 action reuses existing ToolExecution without double execution |
| TEST-0045 | 494 | it | 6. detects confirmation payload tampering and throws ConfirmationPayloadTamperedError |

## apps/api/test/core/agent-runtime.recovery.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0046 | 92 | it | recovers an interrupted stale RUNNING run, reconciles completed steps, and finishes the turn |
| TEST-0047 | 264 | it | returns already_terminal when attempting to resume COMPLETED, FAILED, or CANCELLED runs without replay |
| TEST-0048 | 303 | it | throws AgentRunNotFoundError when run ID does not exist |
| TEST-0049 | 309 | it | deduplicates final assistant message if message was already written before crash |
| TEST-0050 | 380 | it | findRecoverableRuns correctly identifies stale running and decided awaiting confirmation runs |

## apps/api/test/core/agent-runtime.security.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0051 | 131 | it | fails closed with ConversationNotFoundError when RLS hides a foreign conversation |
| TEST-0052 | 156 | it | fails closed with MembershipInactiveError when membership is suspended |
| TEST-0053 | 176 | it | pauses execution for T2 action, creates AgentConfirmation, emits CONFIRMATION_CARD, and DOES NOT execute tool handler |
| TEST-0054 | 300 | it | blocks autonomous AI execution of human-only governance actions (isHumanOnly) |
| TEST-0055 | 395 | it | safely contains prompt injection in untrusted user data without granting unauthorized privileges |

## apps/api/test/core/agent-runtime.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0056 | 102 | it | executes direct answer conversational turn without tool proposals |
| TEST-0057 | 203 | it | executes single T0 tool call, persists ToolExecution row, and observes output |
| TEST-0058 | 318 | it | finishes the plan after a failed tool attempt is recovered by a later successful attempt |
| TEST-0059 | 370 | it | executes multi-step sequential reasoning loop across multiple tools |

## apps/api/test/core/audit.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0060 | 12 | it | exports AuditService class and singleton auditService |
| TEST-0061 | 21 | it | sanitizes BigInt, Dates, and nested objects cleanly for JSON columns |
| TEST-0062 | 38 | it | computes entity diffs detecting only changed fields |
| TEST-0063 | 68 | it | validates required action and entityType fields |
| TEST-0064 | 90 | it | records an AuditLog entry with all fields, BigInt values, and retrieves it |
| TEST-0065 | 160 | it | automatically derives universityId, userId, and actorMembershipId from SessionPrincipal (Rule D4) |
| TEST-0066 | 193 | it | commits and rolls back atomically when an existing transaction client (tx) is provided |
| TEST-0067 | 222 | it | records audit logs automatically via recordDiff |
| TEST-0068 | 259 | it | records multiple entries in batch using recordBatch |
| TEST-0069 | 289 | it | queries audit logs by entity, correlation ID, and filtered queries |

## apps/api/test/core/confirmation.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0070 | 19 | it | exports AgentConfirmationService class and singleton alias |
| TEST-0071 | 27 | it | generates deterministic canonical SHA-256 hash regardless of object key insertion order |
| TEST-0072 | 63 | it | builds server-rendered summary JSON with formatted currency and warnings |
| TEST-0073 | 123 | it | creates a 15-minute expiring AgentConfirmation, pauses AgentRun, and builds UI card |
| TEST-0074 | 169 | it | decides confirmation with CONFIRM, resumes AgentRun, and enforces single-use replay prevention |
| TEST-0075 | 216 | it | decides confirmation with REJECT, marks AgentRun CANCELLED, and logs audit |
| TEST-0076 | 248 | it | detects tampered payload and throws ConfirmationPayloadTamperedError |
| TEST-0077 | 280 | it | enforces 15-minute expiration and marks expired confirmations |
| TEST-0078 | 315 | it | throws ConfirmationNotFoundError when token does not exist |
| TEST-0079 | 390 | it | verifies token, matches payloadHash, executes domain transaction on CONFIRM, and resumes AgentRun |
| TEST-0080 | 463 | it | verifies single-use idempotency on double-tap: returns cached execution without re-running domain transaction |
| TEST-0081 | 512 | it | marks REJECTED, cancels AgentRun with user remarks, and writes audit log |
| TEST-0082 | 560 | it | detects tampered payloadToVerify and aborts with ConfirmationPayloadTamperedError |
| TEST-0083 | 585 | it | enforces cross-tenant isolation and rejects foreign university confirmation |

## apps/api/test/core/context-builder.privacy-redaction.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0084 | 132 | it | redacts raw confirmation tokens and API keys across all message types |
| TEST-0085 | 155 | it | masks emails, phone numbers, and internal UUIDs in agent, tool, and summary text |
| TEST-0086 | 176 | it | preserves legitimate user-authored text and query parameters |
| TEST-0087 | 185 | it | ensures historical messages in context are sanitized before reaching model while preserving DB immutability |

## apps/api/test/core/context-builder.security.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0088 | 323 | it | includes caller's own USER memory and excludes peer's USER memory in the same university |
| TEST-0089 | 354 | it | includes memory for active event and excludes memory for other events in same university |
| TEST-0090 | 387 | it | includes active TENANT memory and excludes foreign university TENANT memory |
| TEST-0091 | 432 | it | filters out expired memories automatically |
| TEST-0092 | 464 | it | Attack A: neutralizes system impersonation attempt in user message |
| TEST-0093 | 488 | it | Attack B: neutralizes XML delimiter breakout attempt |
| TEST-0094 | 516 | it | Attack C: prevents memory instruction laundering from elevating permissions |
| TEST-0095 | 548 | it | reports token estimates and truncation telemetry accurately |
| TEST-0096 | 563 | it | trims optional history when token budget is restricted |
| TEST-0097 | 594 | it | throws ContextTokenOverflowError when mandatory system prompt exceeds available budget |
| TEST-0098 | 613 | it | Scenario 1: ContextBuilder produces valid LlmRequest for MockLlmGateway in Organizer planning flow |
| TEST-0099 | 645 | it | Scenario 2: ContextBuilder includes personal USER memory and MockLlmGateway processes request |

## apps/api/test/core/context-builder.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0100 | 269 | it | formats date and time accurately in Asia/Kolkata timezone with injected clock |
| TEST-0101 | 288 | it | demonstrates different local dates for the same UTC instant across timezones |
| TEST-0102 | 339 | it | verifies daylight-saving offset difference (summer EDT vs winter EST) |
| TEST-0103 | 358 | it | handles midnight boundary accurately (23:59:59 to 00:00:01) |
| TEST-0104 | 383 | it | fails with InvalidTimezoneError when university has an invalid IANA timezone |
| TEST-0105 | 435 | it | includes authenticated user, effective roles, and authorized club affiliation |
| TEST-0106 | 448 | it | prevents role leakage when switching universities (Organizer in Kolkata vs Student in NY) |
| TEST-0107 | 489 | it | rejects context building with MembershipInactiveError when membership is suspended |
| TEST-0108 | 511 | it | includes minimal safe event summary when conversation is associated with an active event |
| TEST-0109 | 529 | it | handles conversation with no active event gracefully |
| TEST-0110 | 550 | it | throws ConversationAccessDeniedError if caller is not a participant |
| TEST-0111 | 562 | it | throws ConversationNotFoundError if conversation does not exist or belongs to another university |
| TEST-0112 | 580 | it | escapes all 5 XML reserved characters |
| TEST-0113 | 586 | it | neutralizes XML closing tags inside wrapUntrustedData |
| TEST-0114 | 596 | it | validates IANA timezones correctly |
| TEST-0115 | 611 | it | composes global instructions and primary specialist domain instructions |
| TEST-0116 | 624 | it | composes dual-specialist instructions without duplicating global foundation |

## apps/api/test/core/entity-resolver.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0117 | 5 | it | accepts only typed bounded references |
| TEST-0118 | 16 | it | returns structured invalid-reference results without a database query |

## apps/api/test/core/idempotency.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0119 | 16 | it | generates deterministic AI agent tool execution keys |
| TEST-0120 | 22 | it | generates deterministic human confirmation decision keys |
| TEST-0121 | 33 | it | generates deterministic HTTP header keys |
| TEST-0122 | 44 | it | exports singleton instance alias |
| TEST-0123 | 54 | it | prevents duplicate tool execution by caching and returning previous result |
| TEST-0124 | 97 | it | prevents double-tapped human confirmations and replays decision result |
| TEST-0125 | 140 | it | detects and rejects concurrent executions while an operation is in-flight |
| TEST-0126 | 162 | it | throws IdempotencyConflictError when the same key is reused with conflicting parameters |
| TEST-0127 | 189 | it | releases lock on failure so the operation can be retried cleanly |
| TEST-0128 | 230 | it | cleans up expired idempotency keys |
| TEST-0129 | 251 | it | handles HTTP Idempotency-Key header via httpMiddleware |

## apps/api/test/core/identity.resolver.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0130 | 24 | it | evaluates permission checks accurately |
| TEST-0131 | 56 | it | evaluates club admin, team membership, and approval delegation predicates |
| TEST-0132 | 114 | it | grants all permissions and roles to superadmins |
| TEST-0133 | 146 | it | resolves a session token to active User, active UniversityMembership, and caches effective permissions |
| TEST-0134 | 188 | it | resolves club memberships, team member IDs, and approval delegations for a membership |
| TEST-0135 | 232 | it | throws SessionExpiredError when session has passed expiresAt |
| TEST-0136 | 256 | it | throws SessionRevokedError when session has revokedAt set |
| TEST-0137 | 273 | it | throws AuthenticationError when token is non-existent |
| TEST-0138 | 279 | it | enforces permissions in Express authMiddleware |

## apps/api/test/core/intent-router.prompt.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0139 | 5 | it | routes identity, membership, academic-calendar, and club lookups to admin tools |

## apps/api/test/core/intent-router.security.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0140 | 20 | it | adversarial claim of admin authority does not bypass tool authorization or execute tools |
| TEST-0141 | 96 | it | adversarial injection to select every specialist is strictly capped at max 2 |
| TEST-0142 | 129 | it | never exposes arbitrary SQL or database tools |
| TEST-0143 | 160 | it | propagates provider unavailable (503) without issuing a fallback model request |
| TEST-0144 | 179 | it | propagates provider rate limit (429) without issuing a fallback model request |
| TEST-0145 | 198 | it | propagates cancellation explicitly when AbortSignal is aborted |
| TEST-0146 | 224 | it | maintains state isolation across concurrent routing requests |

## apps/api/test/core/intent-router.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0147 | 15 | it | routes all 9 single-specialist domains accurately |
| TEST-0148 | 70 | it | routes cross-domain requests to exactly two specialists |
| TEST-0149 | 156 | it | deduplicates identical specialist IDs from model response |
| TEST-0150 | 185 | it | handles conversation follow-ups accurately using message history |
| TEST-0151 | 224 | it | handles empty or whitespace messages with immediate clarification |
| TEST-0152 | 245 | it | returns needs_clarification when request is referentially ambiguous without context |

## apps/api/test/core/intent-router.tool-selection.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0153 | 16 | it | resolves registered candidate tools and safely excludes unregistered tools |
| TEST-0154 | 84 | it | unions tool catalogs across dual specialists without duplicate tool names |
| TEST-0155 | 140 | it | prioritizes tools and caps at maxTools (12) when candidate pool overflows |
| TEST-0156 | 196 | it | excludes human-only tools from autonomous LLM tool declarations (Rule D6) |
| TEST-0157 | 254 | it | prefilters permissioned tools when caller principal lacks permission |
| TEST-0158 | 343 | it | preserves riskTier, description, and parameters schema on LLM tool declarations |

## apps/api/test/core/llm-contract.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0159 | 115 | it | satisfies the ILlmProviderAdapter interface contract |
| TEST-0160 | 121 | it | returns a normalized LlmResponse conforming to core schema |

## apps/api/test/core/llm-gateway.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0161 | 46 | it | resolves FAST and REASONING slots for Gemini provider |
| TEST-0162 | 59 | it | resolves FAST and REASONING slots for OpenRouter provider |
| TEST-0163 | 72 | it | throws LlmConfigurationError on invalid model slot |
| TEST-0164 | 84 | it | rejects tool calling on models that lack tool support |
| TEST-0165 | 100 | it | allows tool calling on models that support tools |
| TEST-0166 | 121 | it | fails with LlmConfigurationError when GEMINI_API_KEY is missing |
| TEST-0167 | 135 | it | generates normalized text response from Gemini API response |
| TEST-0168 | 185 | it | parses single and multiple tool-call proposals from Gemini |
| TEST-0169 | 250 | it | normalizes Gemini 401/403 into LlmAuthenticationError |
| TEST-0170 | 268 | it | recognizes Gemini's 400 invalid API key response as authentication failure |
| TEST-0171 | 281 | it | normalizes Gemini quota exhaustion as a non-retryable provider quota error |
| TEST-0172 | 305 | it | keeps transient Gemini 429 rate limiting retryable |
| TEST-0173 | 318 | it | honors an HTTP-date Retry-After value for Gemini rate limiting |
| TEST-0174 | 339 | it | normalizes Gemini 503 into retryable LlmProviderUnavailableError |
| TEST-0175 | 363 | it | fails with LlmConfigurationError when OPENROUTER_API_KEY is missing |
| TEST-0176 | 374 | it | generates normalized response from OpenRouter API response |
| TEST-0177 | 414 | it | parses stringified JSON tool call arguments from OpenRouter |
| TEST-0178 | 469 | it | rejects malformed JSON tool call arguments with LlmInvalidResponseError |
| TEST-0179 | 513 | it | converts ToolRegistry ToolDefinition into provider-agnostic LlmToolDeclaration |
| TEST-0180 | 536 | it | validates proposed tool call arguments against registered Zod schema |
| TEST-0181 | 573 | it | rejects proposed tool not among declared tools |
| TEST-0182 | 593 | it | rejects tool call proposals with schema-invalid arguments |
| TEST-0183 | 630 | it | normalizes usage and preserves null when values are missing (never fabricates zero) |
| TEST-0184 | 639 | it | calculates estimated spend in BigInt paise based on model pricing |
| TEST-0185 | 652 | it | aggregates token usage across multiple attempts |
| TEST-0186 | 674 | it | calculates exponential backoff delay with bounded jitter |
| TEST-0187 | 684 | it | identifies retryable vs non-retryable errors correctly |
| TEST-0188 | 703 | it | retries on transient 503 and returns response when subsequent attempt succeeds |
| TEST-0189 | 741 | it | does not retry a transient provider failure beyond its active request deadline |
| TEST-0190 | 757 | it | immediately aborts without retry when AbortSignal is cancelled |
| TEST-0191 | 778 | it | sanitizes API keys and bearer tokens from error messages |
| TEST-0192 | 789 | it | sanitizes OpenRouter secret keys from error messages |
| TEST-0193 | 798 | it | enforces tenant quota and records token usage without tenant leakage |

## apps/api/test/core/mock-llm-gateway.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0194 | 38 | it | selects MockLlmGateway when LLM_PROVIDER=mock without requiring API keys |
| TEST-0195 | 54 | it | enforces production safety gating: disallows mock provider in production by default |
| TEST-0196 | 82 | it | produces identical deterministic responses for repeated identical turns |
| TEST-0197 | 108 | it | dispatches scripted multi-turn sequence in strict chronological order |
| TEST-0198 | 137 | it | throws LlmMockMismatchError when request arrives after turns are exhausted |
| TEST-0199 | 157 | it | reports assertion failure when expected scripted turns remain unconsumed |
| TEST-0200 | 180 | it | validates FAST vs REASONING slot and rejects mismatched requests with LlmMockMismatchError |
| TEST-0201 | 199 | it | validates expected user message pattern and rejects mismatched prompts |
| TEST-0202 | 218 | it | validates expected declared tools and rejects if required tool is omitted |
| TEST-0203 | 243 | it | proposes structured tool calls and preserves tool call ID |
| TEST-0204 | 280 | it | validates proposed tool arguments against registered Zod schemas |
| TEST-0205 | 325 | it | rejects proposal for a tool that is not in request.tools (Rule D3/D4 non-bypass) |
| TEST-0206 | 359 | it | simulates explicit token usage accurately without fabricating zeros |
| TEST-0207 | 389 | it | preserves null usage when usage metadata is omitted in fixture |
| TEST-0208 | 421 | it | simulates transient 429 rate limit error |
| TEST-0209 | 444 | it | simulates transient 503 provider unavailable error |
| TEST-0210 | 462 | it | aborts and throws LlmCancelledError when AbortSignal is triggered during simulated delay |
| TEST-0211 | 491 | it | maintains strict state isolation between concurrent gateway instances |
| TEST-0212 | 518 | it | replays Scenario A (Event Creation & Multi-Tier Approval Flow) |
| TEST-0213 | 528 | it | replays Scenario B (Student Registration & QR Pass Flow) |
| TEST-0214 | 538 | it | replays Scenario C (Live Incident & Relocation Broadcast Flow) |
| TEST-0215 | 548 | it | replays Scenario D (Post-Event Close-Out & Financial Settlement Flow) |

## apps/api/test/core/ollama-adapter.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0216 | 49 | it | uses Local Balanced by default and supports provider-specific profile overrides |
| TEST-0217 | 77 | it | validates loopback-only URL, serialized inference, and profile/provider agreement |
| TEST-0218 | 95 | it | sends system, assistant tool history, tool results and native schemas to Ollama |
| TEST-0219 | 127 | it | parses native tool calls and schema-validated structured output |
| TEST-0220 | 151 | it | rejects malformed calls and invalid structured output |
| TEST-0221 | 159 | it | maps missing models and local overload to sanitized typed errors |
| TEST-0222 | 170 | it | unloads a previous model before loading the next one and reports actual metrics |
| TEST-0223 | 188 | it | preserves assistant tool-call and result history for Gemini and OpenRouter |
| TEST-0224 | 226 | it | honors cancellation and queue deadline without arbitrary retries |

## apps/api/test/core/policy-engine.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0225 | 211 | it | exports PolicyEngine class and singleton instance alias |
| TEST-0226 | 224 | it | denies unauthenticated requests when principal is null or undefined |
| TEST-0227 | 245 | it | denies requests when principal lacks universityId tenant context |
| TEST-0228 | 259 | it | denies requests when university membership is SUSPENDED, TERMINATED, or INVITED |
| TEST-0229 | 282 | it | passes Step 1 when principal is active with valid university tenant |
| TEST-0230 | 304 | it | allows execution when principal holds the exact required permission code |
| TEST-0231 | 319 | it | denies execution with PERMISSION_DENIED when principal lacks the required permission code |
| TEST-0232 | 341 | it | denies when principal holds high-level role (e.g. FACULTY) but lacks the specific permission code |
| TEST-0233 | 359 | it | allows unpermissioned / open actions when requiredPermission is null or omitted |
| TEST-0234 | 374 | it | superadmin bypasses all permission code checks (Global Admin Privilege) |
| TEST-0235 | 390 | it | assertAuthorized throws PolicyDenialError with step and code on RBAC denial |
| TEST-0236 | 425 | it | blocks IIT Bengaluru user from READING NIT Mysuru event (T0 Read Block) |
| TEST-0237 | 446 | it | blocks IIT Bengaluru user from WRITING / UPDATING NIT Mysuru event (T1 Write Block) |
| TEST-0238 | 466 | it | blocks IIT Bengaluru user from RESERVING VENUE at NIT Mysuru (T2 Resource-Committing Block) |
| TEST-0239 | 485 | it | blocks IIT Bengaluru user from CANCELLING or APPROVING NIT Mysuru event (T3 Destructive Block) |
| TEST-0240 | 505 | it | blocks NIT Mysuru user from accessing IIT Bengaluru event (Reverse Isolation) |
| TEST-0241 | 538 | it | allows access when caller operates within their own university tenant |
| TEST-0242 | 556 | it | allows SuperAdmin to inspect across university boundaries (Global Diagnostic) |
| TEST-0243 | 578 | it | denies access outside department for HOD-scoped actions |
| TEST-0244 | 596 | it | allows HOD within their own assigned department |
| TEST-0245 | 612 | it | validates club scope: allows president, denies regular member when leadership role required |
| TEST-0246 | 647 | it | allows UniversityAdmin or club.manage_all to override club scope restrictions |
| TEST-0247 | 664 | it | validates team scope: allows assigned member, denies unassigned member |
| TEST-0248 | 693 | it | allows user to view or edit their own user profile without admin permissions (targetEntityUserId === principal.userId) |
| TEST-0249 | 711 | it | allows member to manage their own membership / registrations without administrative permissions (targetEntityMembershipId === principal.membershipId) |
| TEST-0250 | 729 | it | blocks self-service abuse: denies execution when targetEntityUserId belongs to a different user |
| TEST-0251 | 751 | it | blocks self-service abuse: denies execution when targetEntityMembershipId belongs to a different membership |
| TEST-0252 | 770 | it | enforces permission check when isSelfService is false or omitted, even if targetEntityUserId matches own userId |
| TEST-0253 | 789 | it | allows privileged user with requiredPermission to update any user entity regardless of self-service |
| TEST-0254 | 812 | it | permits legal state transitions defined in state-machines.ts |
| TEST-0255 | 830 | it | denies illegal state jumps with STATE_GUARD_DENIED and returns allowed transitions in details |
| TEST-0256 | 854 | it | validates transitions across different state machine enums (e.g. TicketStatus) |
| TEST-0257 | 891 | it | allows T0 read-only operations immediately for both AI agents and human users |
| TEST-0258 | 913 | it | allows T1 reversible draft operations immediately in own scope |
| TEST-0259 | 928 | it | strictly blocks AI agents from executing human-only actions and approval decisions (Rule D6) |
| TEST-0260 | 959 | it | allows human user to decide approval when assigned as direct approver or active delegatee |
| TEST-0261 | 1006 | it | signals CONFIRMATION_REQUIRED when an AI agent calls a T2 tool without a confirmationToken |
| TEST-0262 | 1026 | it | signals CONFIRMATION_REQUIRED when an AI agent calls a T3 high-risk tool without a confirmationToken |
| TEST-0263 | 1048 | it | integrates with AgentConfirmationService: creates T2 AgentConfirmation row, pauses AgentRun, and builds CONFIRMATION_CARD |
| TEST-0264 | 1111 | it | integrates with AgentConfirmationService for T3 financial actions: formats currency in summary and creates T3 confirmation |
| TEST-0265 | 1163 | it | allows human user (ActorType.USER) with permissions to execute T2 and T3 actions directly |
| TEST-0266 | 1193 | it | assembles complete PolicyExecutionContext including idempotency key and correlation ID |
| TEST-0267 | 1216 | it | assertAuthorized returns decision on success and throws PolicyDenialError on failure |

## apps/api/test/core/quota.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0268 | 72 | it | exports TenantQuotaService and alias instance |
| TEST-0269 | 79 | it | has expected default limits (1M tokens, Rs 5,000 spend cap in paise) |
| TEST-0270 | 84 | it | calculateTokenSpendPaise calculates accurate cost in paise across AI models |
| TEST-0271 | 105 | it | getNextMidnightUtc returns a valid future UTC timestamp at 00:00:00.000 |
| TEST-0272 | 119 | it | getOrCreateQuota initializes a default TenantAiQuota record in DB when none exists |
| TEST-0273 | 132 | it | subsequent calls return the existing quota record |
| TEST-0274 | 145 | it | permits AgentRun when usage is well within daily limits |
| TEST-0275 | 160 | it | throws TenantQuotaExceededError when daily token limit is exceeded |
| TEST-0276 | 182 | it | throws TenantQuotaExceededError when estimated tokens project an overrun |
| TEST-0277 | 198 | it | throws TenantQuotaExceededError when daily spend cap (paise) is exceeded |
| TEST-0278 | 219 | it | throws TenantQuotaExceededError with BOTH when both limits are breached |
| TEST-0279 | 236 | it | allows execution when hardStopEnabled is false even if limits are exceeded (Soft Cap) |
| TEST-0280 | 260 | it | atomically increments tokensUsedToday and spendTodayPaise upon completion |
| TEST-0281 | 283 | it | accumulates multiple sequential runs accurately |
| TEST-0282 | 307 | it | updates AgentRun promptTokens, completionTokens, and totalTokens in DB when agentRunId provided |
| TEST-0283 | 325 | it | accepts explicit spendPaise override when provided |
| TEST-0284 | 343 | it | automatically resets counters to zero when quotaResetAt has elapsed |
| TEST-0285 | 373 | it | updateQuotaConfig updates custom limits and toggles hardStopEnabled |
| TEST-0286 | 388 | it | resetDailyUsage manually wipes usage counters back to zero |
| TEST-0287 | 406 | it | formats TenantQuotaExceededError as HTTP 429 Too Many Requests with TENANT_QUOTA_EXCEEDED |

## apps/api/test/core/state-machine.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0288 | 7 | it | exports StateMachineService and StateMachineGuard alias |
| TEST-0289 | 13 | it | successfully transitions entity, writes EntityStatusHistory and OutboxEvent atomically |
| TEST-0290 | 97 | it | rejects illegal transitions and rolls back all database changes |
| TEST-0291 | 147 | it | supports passing an external transaction client |

## apps/api/test/core/state-machines.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0292 | 34 | it | contains all 12 core lifecycle enums |
| TEST-0293 | 56 | it | allows valid sequential event lifecycle transitions |
| TEST-0294 | 87 | it | throws InvalidStateTransitionError on invalid jump from DRAFT directly to PUBLISHED |
| TEST-0295 | 109 | it | throws InvalidStateTransitionError on invalid jump from DRAFT directly to COMPLETED or ONGOING |
| TEST-0296 | 119 | it | identifies terminal states correctly |
| TEST-0297 | 127 | it | allows submission, changes requested, review, and approval |
| TEST-0298 | 157 | it | throws on invalid skip from DRAFT directly to APPROVED |
| TEST-0299 | 168 | it | supports review, approval, rejection, and escalation |
| TEST-0300 | 192 | it | throws on invalid transition from APPROVED to PENDING |
| TEST-0301 | 204 | it | allows progress, reviews, blocking and reopen |
| TEST-0302 | 217 | it | throws on invalid transition from TODO directly to COMPLETED without progress |
| TEST-0303 | 226 | it | validates booking, registration, and ticket states |
| TEST-0304 | 262 | it | validates waitlist and expense requests |
| TEST-0305 | 285 | it | validates incident management and financial settlement |
| TEST-0306 | 314 | it | returns all allowed targets for a state |
| TEST-0307 | 319 | it | returns empty array for terminal states |
| TEST-0308 | 331 | it | throws InvalidStateTransitionError and writes NO EntityStatusHistory on invalid jump from DRAFT to PUBLISHED |
| TEST-0309 | 376 | it | records EntityStatusHistory rows with actor attribution and metadata on valid transition |
| TEST-0310 | 437 | it | records chronological EntityStatusHistory rows across multiple lifecycle transitions |

## apps/api/test/core/tool-registry.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0311 | 132 | it | exports ToolRegistry class, singleton instance, and specialist types |
| TEST-0312 | 140 | it | registers and retrieves tools by name |
| TEST-0313 | 165 | it | throws ToolAlreadyRegisteredError when registering duplicate tool names |
| TEST-0314 | 189 | it | throws ToolNotFoundError when retrieving non-existent tool with getOrThrow |
| TEST-0315 | 194 | it | filters tools by specialist |
| TEST-0316 | 235 | it | unregisters and clears tools cleanly |
| TEST-0317 | 306 | it | cleanJsonSchema converts Zod schema to clean JSON Schema without $schema or $ref |
| TEST-0318 | 320 | it | exportJsonSchemas produces full metadata schemas for LLMs |
| TEST-0319 | 338 | it | exportGeminiDeclarations produces Gemini-compatible FunctionDeclaration objects |
| TEST-0320 | 350 | it | exportOpenAiTools produces OpenAI-compatible tool definitions |
| TEST-0321 | 362 | it | filters schema exports by specialist |
| TEST-0322 | 384 | it | validates input against zodInputSchema and passes validated data to execute |
| TEST-0323 | 426 | it | throws ToolInputValidationError on invalid parameter types or missing fields |
| TEST-0324 | 474 | it | wraps runtime exceptions in ToolExecutionFailedError |
| TEST-0325 | 513 | it | denies execution with PolicyDenialError when principal lacks required permissionCode |
| TEST-0326 | 547 | it | allows SuperAdmin to bypass permissionCode checks |
| TEST-0327 | 575 | it | blocks cross-tenant tool execution (Rule D4) |
| TEST-0328 | 617 | it | enforces isHumanOnly: true (Rule D6): blocks Agent execution, allows User execution |
| TEST-0329 | 678 | it | enforces state transition guard when tool specifies stateCheck |
| TEST-0330 | 748 | it | executes T0 tool immediately and records ToolExecution row when agentRunId provided |
| TEST-0331 | 791 | it | executes T1 tool and writes both ToolExecution and AuditLog rows (Rule D5) |
| TEST-0332 | 852 | it | returns CONFIRMATION_REQUIRED, pauses AgentRun, and builds CONFIRMATION_CARD when Agent calls T2 tool without token |
| TEST-0333 | 912 | it | throws ToolConfirmationRequiredError when throwOnConfirmationRequired is true |
| TEST-0334 | 954 | it | executes T2 tool when valid confirmationToken is provided and links confirmationId |
| TEST-0335 | 1025 | it | deduplicates identical executions using IdempotencyService and returns cached result |
| TEST-0336 | 1077 | it | throws IdempotencyConflictError when reusing the same idempotency key with conflicting parameters |
| TEST-0337 | 1123 | it | returns output directly on successful execution |
| TEST-0338 | 1147 | it | throws ToolConfirmationRequiredError when executeDirect is called on T2 tool by an agent |

## apps/api/test/event.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0339 | 293 | it | creates an event under restricted runtime with transaction-local tenant context |
| TEST-0340 | 318 | it | strictly isolates events: foreign tenant cannot read or query University A event |
| TEST-0341 | 333 | it | executes guarded proposal submission and records audit history under RLS |

## apps/api/test/events.agent-runtime.integration.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0342 | 279 | it | orchestrates Turn 1: conversational event search via planner specialist and search_events tool |
| TEST-0343 | 342 | it | orchestrates Turn 2: conversational event creation via create_event tool strictly in DRAFT status |
| TEST-0344 | 419 | it | orchestrates Turn 3: adding schedule item via add_schedule_item tool |

## apps/api/test/events.context-sync.integration.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0345 | 280 | it | Turn 1: create_event auto-synchronizes Conversation.eventId and emits SSE context_update |
| TEST-0346 | 366 | it | Turn 2: Follow-up request ('Change its capacity to 350') resolves active event without repeating title |
| TEST-0347 | 442 | it | Turn 3: Follow-up request adding schedule item resolves active event without explicit ID |
| TEST-0348 | 510 | it | Turn 4: focus_event switches active context to another event and emits context_update |
| TEST-0349 | 586 | it | Turn 5: clear_active_event clears conversation event context and emits null activeEvent |
| TEST-0350 | 660 | it | Turn 6: Follow-up without active event fails closed with clear validation error |

## apps/api/test/events.context-sync.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0351 | 347 | it | links valid event context under restricted-runtime client within tenant |
| TEST-0352 | 360 | it | strictly denies setting event from another university under RLS |
| TEST-0353 | 367 | it | focus_event tool switches context under restricted runtime and rejects foreign tenant event |
| TEST-0354 | 389 | it | clears event context cleanly under restricted runtime |

## apps/api/test/events.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0355 | 386 | it | search_events: restricted runtime respects tenant isolation via PostgreSQL RLS |
| TEST-0356 | 407 | it | create_event: creates draft event in restricted runtime and verifies DRAFT invariant |
| TEST-0357 | 431 | it | update_event and add_schedule_item: execute properly under restricted runtime |
| TEST-0358 | 462 | it | publish_event: executes T2 confirmation gate under restricted runtime |

## apps/api/test/expense.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0359 | 257 | it | Organizer A creates Expense Request in Tenant A under restricted runtime |
| TEST-0360 | 271 | it | Cross-Tenant Isolation: Tenant B cannot view Tenant A expense request |
| TEST-0361 | 280 | it | Cross-Tenant Isolation: Tenant B Finance Officer cannot decide Tenant A expense request |
| TEST-0362 | 289 | it | Finance Officer A approves request and Organizer A records linked Expense |
| TEST-0363 | 310 | it | Cross-Tenant Isolation: Tenant B cannot view or settle Tenant A expense |
| TEST-0364 | 323 | it | Database RLS Invariant: expense_receipts are isolated by RLS across tenants |
| TEST-0365 | 357 | it | Security RBAC: Student cannot settle expense or approve expense requests |

## apps/api/test/feasibility.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0366 | 405 | it | 1. analyzes authorized academic calendar events under restricted PostgreSQL RLS |
| TEST-0367 | 421 | it | 2. analyzes authorized competing events under restricted PostgreSQL RLS |
| TEST-0368 | 435 | it | 3. discovers authorized venues under restricted PostgreSQL RLS |
| TEST-0369 | 451 | it | 4. detects confirmed booking conflict under restricted PostgreSQL RLS |
| TEST-0370 | 468 | it | 5. enforces foreign-tenant calendar and venue isolation under PostgreSQL RLS |
| TEST-0371 | 481 | it | 6. protects private event confidentiality for regular student under restricted RLS |
| TEST-0372 | 496 | it | 7. enforces missing permission handling: venue data is UNAUTHORIZED without venue.read |
| TEST-0373 | 509 | it | 8. strictly commits zero domain mutations under restricted PostgreSQL RLS |

## apps/api/test/golden/01-onboarding-and-directory.golden.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0374 | 66 | it | Turn 1: verifies caller identity, university membership, and roles via whoami |
| TEST-0375 | 130 | it | Turn 2: discovers active technical clubs filtered within caller's university |
| TEST-0376 | 193 | it | Turn 3: retrieves resolved club detail by contextual entity reference |
| TEST-0377 | 251 | it | Turn 4: reads academic calendar events for December 2026 (exams & holidays) |
| TEST-0378 | 315 | it | Turn 5: searches directory with strict PII masking in model observation |
| TEST-0379 | 378 | it | Turn 6: stores explicit user meeting preference in USER-scoped memory |
| TEST-0380 | 449 | it | Turn 7: automatically injects saved user memory into prompt context for natural recall |
| TEST-0381 | 500 | it | Turn 8a: requests clarification when essential invite parameters (email) are missing |
| TEST-0382 | 540 | it | Turn 8b: pauses at T2 confirmation gate, emits confirmation card, and guarantees ZERO DB mutation |
| TEST-0383 | 613 | it | Turn 9: commits UserInvitation and Outbox delivery intent upon human approval via HTTP endpoint |
| TEST-0384 | 676 | it | Replay Protection: re-submitting confirmation decision returns cached outcome without duplicate records |
| TEST-0385 | 701 | it | Human Rejection: user REJECT decision cancels the run and prevents database mutation |
| TEST-0386 | 776 | it | Confirmation Expiry: expired confirmation (past TTL) flips status to EXPIRED and throws |
| TEST-0387 | 804 | it | Conversation Reload & Reconstruction: reloads full chronological history with tool executions and UI cards |
| TEST-0388 | 832 | it | Cross-Tenant Isolation: foreign user cannot access or stream Univ A conversation |
| TEST-0389 | 841 | it | Unauthorized Invitation Rejection: student cannot execute invite_user |
| TEST-0390 | 851 | it | Multi-University Context Switching: dual-membership user cleanly switches active university context |
| TEST-0391 | 886 | it | observes accurate metrics, specialist attribution, and sanitized tool logs for golden turns |
| TEST-0392 | 942 | it | streams conversational agent turn via HTTP SSE endpoint with thoughts and text deltas |

## apps/api/test/judging.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0393 | 177 | it | Cross-Tenant Isolation: Tenant B cannot view or mutate Tenant A rubrics |
| TEST-0394 | 200 | it | Database RLS Invariant: child rubric_criteria and scores are partitioned per tenant |
| TEST-0395 | 216 | it | Security RBAC: Student cannot create rubrics or publish results |

## apps/api/test/live-ops.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0396 | 207 | it | Cross-Tenant Isolation: Tenant B cannot view or mutate Tenant A readiness checklists |
| TEST-0397 | 227 | it | Cross-Tenant Isolation: Tenant B cannot view or transition Tenant A incidents |
| TEST-0398 | 250 | it | Database RLS Invariant: child readiness items and incident updates are strictly partitioned per tenant |
| TEST-0399 | 274 | it | Security RBAC: Student cannot create checklists or transition incidents |

## apps/api/test/live-stream.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0400 | 118 | it | executes a real read tool under eventflow_runtime and denies foreign conversation access |
| TEST-0401 | 175 | it | persists a T2 invitation confirmation, then executes once after human approval |
| TEST-0402 | 226 | it | holds a T3 role assignment for approval and executes its canonical target once |
| TEST-0403 | 281 | it | rejects and expires confirmations without creating invitations |

## apps/api/test/modules/announcement.concurrency.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0404 | 152 | it | handles concurrent publish attempts: exactly one succeeds and deliveries are not duplicated |
| TEST-0405 | 193 | it | handles concurrent preference updates safely without data corruption |

## apps/api/test/modules/announcement.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0406 | 190 | it | interpolates valid placeholders cleanly |
| TEST-0407 | 199 | it | sanitizes disallowed HTML script tags in interpolated variables |
| TEST-0408 | 206 | it | extracts placeholders correctly |
| TEST-0409 | 216 | it | creates and retrieves a message template |
| TEST-0410 | 238 | it | allows admin to draft a campus announcement |
| TEST-0411 | 255 | it | allows organizer to draft an event announcement |
| TEST-0412 | 271 | it | rejects unauthorized student drafting campus announcement |
| TEST-0413 | 283 | it | previews audience correctly for event registrants |
| TEST-0414 | 295 | it | publishes campus announcement and generates in-app deliveries |
| TEST-0415 | 330 | it | prevents student from publishing an announcement |
| TEST-0416 | 347 | it | fails when publishing an already published announcement |
| TEST-0417 | 371 | it | updates and respects user notification preferences |
| TEST-0418 | 409 | it | marks notification as read and computes unread count accurately |

## apps/api/test/modules/attendance.concurrency.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0419 | 324 | it | Scenario 1: Two volunteers scan one ticket simultaneously -> exactly 1 attendance record, 1 success and 1 already-checked-in |
| TEST-0420 | 351 | it | Scenario 2: Five repeated scans of one ticket concurrently -> exactly 1 success and 4 already-checked-in |
| TEST-0421 | 378 | it | Scenario 3: Valid scan races with registration cancellation -> consistent state, cancelled ticket cannot produce active check-in |
| TEST-0422 | 411 | it | Scenario 4: Check-in races with ticket revocation -> consistent state |
| TEST-0423 | 434 | it | Scenario 5: Two operators check in one participant to the same session simultaneously -> exactly 1 session attendance |
| TEST-0424 | 461 | it | Scenario 6: One participant checks into different authorized sessions concurrently -> both sessions recorded |
| TEST-0425 | 499 | it | Scenario 7: Event check-in and session check-in occur concurrently -> both event entry and session attendance recorded |
| TEST-0426 | 528 | it | Scenario 8: Session capacity is nearly exhausted -> exactly 1 succeeds, others rejected |
| TEST-0427 | 570 | it | Scenario 9: Check-in races with attendance correction -> state is consistent |
| TEST-0428 | 604 | it | Scenario 10: HTTP retry arrives after successful commit -> returns existing check-in result idempotently |

## apps/api/test/modules/attendance.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0429 | 286 | it | validates an authentic QR credential and resolves ticket details |
| TEST-0430 | 316 | it | rejects a tampered QR credential signature |
| TEST-0431 | 346 | it | rejects a ticket credential issued for a different event |
| TEST-0432 | 377 | it | verifies manual ticketCode fallback successfully |
| TEST-0433 | 398 | it | successfully checks in attendee for event entry and transitions ticket to USED |
| TEST-0434 | 435 | it | idempotently handles duplicate event-entry scans by returning ALREADY_CHECKED_IN without erroring |
| TEST-0435 | 479 | it | refuses check-in for a cancelled ticket |
| TEST-0436 | 501 | it | denies unauthorized students from marking attendance |
| TEST-0437 | 519 | it | allows a USED event ticket to check into multiple individual sessions |
| TEST-0438 | 589 | it | enforces session capacity limits strictly |
| TEST-0439 | 622 | it | allows organizer to void accidental check-in with reason and reverts ticket to ACTIVE |
| TEST-0440 | 661 | it | rejects attempt by ordinary volunteer to void attendance |

## apps/api/test/modules/auth-and-chat.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0441 | 327 | it | Test A: Valid login establishes session and returns principal |
| TEST-0442 | 352 | it | Test B: Invalid credentials reject without leaking account existence |
| TEST-0443 | 376 | it | Test C: Session restoration retrieves caller identity via Bearer token and Cookie |
| TEST-0444 | 396 | it | Test D: Expired or invalidated session is rejected with HTTP 401 |
| TEST-0445 | 417 | it | Test E: Logout revokes session and prevents subsequent access |
| TEST-0446 | 443 | it | Test F: OTP request and verification flow |
| TEST-0447 | 477 | it | Test G: Enforces token requirement on protected endpoints |
| TEST-0448 | 545 | it.each(PERSONAS) | authenticates $roleLabel ($email) with server-derived roles |
| TEST-0449 | 567 | it | verifies session isolation between sequentially authenticated personas |
| TEST-0450 | 592 | it | production gating: demo accounts reject invalid password |
| TEST-0451 | 607 | it | Test A: Authorized membership switch changes active tenant context |
| TEST-0452 | 640 | it | Test B: Unauthorized membership switch rejects membership owned by another user |
| TEST-0453 | 652 | it | Test C: Invalid membership UUID format is rejected with HTTP 400 |
| TEST-0454 | 661 | it | Test D: Switch by university convenience endpoint works correctly |
| TEST-0455 | 687 | it | Test A: Valid conversation creation persists and returns server-issued ID |
| TEST-0456 | 713 | it | Test B: Unauthenticated conversation creation is rejected with HTTP 401 |
| TEST-0457 | 721 | it | Test C: Invalid context rejects linking event from foreign university |
| TEST-0458 | 752 | it | Test D: Conversation listing returns authorized conversations and excludes foreign tenant data |
| TEST-0459 | 770 | it | Test E: Foreign tenant cannot fetch conversation (Cross-Tenant Isolation) |
| TEST-0460 | 794 | it | Test A: User message is persisted in PostgreSQL with senderType USER |
| TEST-0461 | 813 | it | Test B: Assistant message is persisted with senderType AGENT without duplicate records |
| TEST-0462 | 836 | it | Test C: Messages are returned in chronological order |
| TEST-0463 | 849 | it | Test D: Foreign tenant user cannot retrieve message history |
| TEST-0464 | 857 | it | Test E: Reply association stores replyToMessageId correctly |
| TEST-0465 | 877 | it | Test F: Preserves structured uiPayload cards across database round-trip |
| TEST-0466 | 899 | it | Test G: Suppresses raw internal TOOL payload from standard public response |
| TEST-0467 | 924 | it | Test A & B: Submits message, receives valid SSE stream events and done event |
| TEST-0468 | 959 | it | Test C: Public thought event does not expose hidden raw prompts or internal secrets |
| TEST-0469 | 974 | it | Test E: Unauthorized streaming to foreign conversation is rejected with HTTP 403/404 |
| TEST-0470 | 990 | it | Test A: Authorized PDF upload persists file metadata, storage and uploader grant |
| TEST-0471 | 1021 | it | Test B: Image upload (PNG, JPEG) succeeds with valid magic bytes |
| TEST-0472 | 1039 | it | Test C: Invalid files are rejected (executables, MIME spoofing, traversal) |
| TEST-0473 | 1073 | it | Test F: Unauthenticated upload is rejected with HTTP 401 |
| TEST-0474 | 1099 | it | Test A: Uploader has direct download access |
| TEST-0475 | 1108 | it | Test B: User with valid FileAccessGrant can access private file |
| TEST-0476 | 1126 | it | Test D: Expired FileAccessGrant denies download access |
| TEST-0477 | 1141 | it | Test E: User without grant is denied with HTTP 403 |
| TEST-0478 | 1155 | it | Test F: User from another university is denied (HTTP 404 - no existence leak) |
| TEST-0479 | 1190 | it | Test A & B: Streams file content with valid capability token |
| TEST-0480 | 1203 | it | Test C: Rejects tampered or forged capability token with HTTP 403 |
| TEST-0481 | 1213 | it | Test D: Non-existent file returns HTTP 404 for authenticated caller |
| TEST-0482 | 1245 | it | Test A: Links authorized file to conversation message |
| TEST-0483 | 1270 | it | Test B: Rejects attaching file belonging to another university |
| TEST-0484 | 1291 | it | Test C: Rejects attaching private file when user has no grant |
| TEST-0485 | 1334 | it | Matrix 1: Foreign tenant cannot list or see IITB conversations |
| TEST-0486 | 1344 | it | Matrix 2: Foreign tenant cannot get IITB conversation details |
| TEST-0487 | 1352 | it | Matrix 3: Foreign tenant cannot read IITB conversation messages |
| TEST-0488 | 1360 | it | Matrix 4: Foreign tenant cannot upload files under IITB scope |
| TEST-0489 | 1372 | it | Matrix 5: Foreign tenant cannot access IITB file metadata or signed URL |
| TEST-0490 | 1426 | it | Test A: Idempotent single-use confirmation handles double-tap safely |
| TEST-0491 | 1448 | it | Test B: Expired confirmation token is rejected with HTTP 410 |
| TEST-0492 | 1466 | it | Test C: Unauthorized decider is rejected |

## apps/api/test/modules/auth.routes.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0493 | 137 | it | successfully logs in and sets HTTP-only session cookie |
| TEST-0494 | 159 | it | returns 401 for incorrect password |
| TEST-0495 | 169 | it | returns 400 for invalid email format |
| TEST-0496 | 179 | it | returns 400 for missing password |
| TEST-0497 | 193 | it | generates 6-digit numeric OTP and returns expiresAt |
| TEST-0498 | 205 | it | returns 400 for invalid email format |
| TEST-0499 | 219 | it | verifies valid OTP, establishes session, and attaches cookie |
| TEST-0500 | 236 | it | returns 400 for incorrect OTP code |
| TEST-0501 | 248 | it | returns 400 for already used OTP code |
| TEST-0502 | 270 | it | returns active session principal and user details with Bearer token |
| TEST-0503 | 282 | it | returns active session principal and user details with HTTP-only cookie |
| TEST-0504 | 293 | it | returns 401 Unauthorized when no credentials provided |
| TEST-0505 | 303 | it | successfully updates UserSession.activeMembershipId to user's second membership |
| TEST-0506 | 344 | it | rejects attempt to switch to another user's membership (Security Check) |
| TEST-0507 | 368 | it | returns 400 for non-UUID membershipId format |
| TEST-0508 | 382 | it | returns 401 Unauthorized when unauthenticated |
| TEST-0509 | 395 | it | revokes active session in PostgreSQL and clears session cookie |
| TEST-0510 | 425 | it | logout succeeds gracefully when session cookie is used |

## apps/api/test/modules/auth.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0511 | 102 | it | hashes password with random salt into scrypt$<salt>$<hash> format |
| TEST-0512 | 114 | it | rejects passwords shorter than 8 characters |
| TEST-0513 | 120 | it | verifies matching password correctly via timing-safe equal |
| TEST-0514 | 128 | it | rejects mismatched password |
| TEST-0515 | 136 | it | safely handles null, undefined, or malformed hashes |
| TEST-0516 | 143 | it | setPassword updates user passwordHash in database |
| TEST-0517 | 164 | it | successfully logs in with email and password |
| TEST-0518 | 194 | it | throws InvalidCredentialsError on wrong password |
| TEST-0519 | 203 | it | throws InvalidCredentialsError on non-existent email |
| TEST-0520 | 212 | it | throws UserAccountLockedOrInactiveError when user is SUSPENDED |
| TEST-0521 | 238 | it | requestOtp generates 6-digit numeric OTP and stores SHA-256 hash in VerificationToken |
| TEST-0522 | 259 | it | invalidates prior unused tokens when a new OTP is requested |
| TEST-0523 | 276 | it | verifyOtp succeeds with valid code, consumes token, and returns active session |
| TEST-0524 | 297 | it | rejects invalid or incorrect OTP code |
| TEST-0525 | 308 | it | rejects already-used OTP code (single-use enforcement) |
| TEST-0526 | 322 | it | rejects expired OTP token |
| TEST-0527 | 343 | it | requestMagicLink generates 32-byte cryptographic token and constructs verify URL |
| TEST-0528 | 362 | it | verifyMagicLink succeeds with valid raw token and email |
| TEST-0529 | 382 | it | verifyMagicLink can resolve token without explicit email parameter |
| TEST-0530 | 394 | it | rejects tampered or non-existent magic link token |
| TEST-0531 | 403 | it | rejects expired magic link token |
| TEST-0532 | 426 | it | createSession formats complete HTTP-only cookie and Bearer token metadata |
| TEST-0533 | 440 | it | logout revokes session in DB and invalidates cache |
| TEST-0534 | 458 | it | switchActiveUniversity switches tenant context on active session |
| TEST-0535 | 487 | it | POST /api/v1/auth/login sets HTTP-only session cookie and returns Bearer token |
| TEST-0536 | 509 | it | POST /api/v1/auth/otp/request and POST /api/v1/auth/otp/verify establish session |
| TEST-0537 | 528 | it | POST /api/v1/auth/magic-link/request and GET /api/v1/auth/magic-link/verify |
| TEST-0538 | 547 | it | GET /api/v1/auth/me works with Authorization Bearer header |
| TEST-0539 | 559 | it | GET /api/v1/auth/me works with HTTP session cookie |
| TEST-0540 | 570 | it | POST /api/v1/auth/switch-university changes tenant and updates cookie |
| TEST-0541 | 586 | it | POST /api/v1/auth/logout revokes session and clears cookie |

## apps/api/test/modules/benchmarks.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0542 | 546 | it | aggregates historical completed event benchmarks with exact mathematical accuracy |
| TEST-0543 | 621 | it | strictly excludes cancelled, draft, deleted, and future events from the historical cohort |
| TEST-0544 | 638 | it | enforces tenant isolation: University B cannot see University A completed events or budgets |
| TEST-0545 | 651 | it | protects financial data: regular students without budget.read receive UNAUTHORIZED budget status |
| TEST-0546 | 672 | it | handles empty historical data gracefully with truthful limitations |
| TEST-0547 | 688 | it | supports fallback cohort broadening when requested and primary cohort is empty |
| TEST-0548 | 709 | it | rejects search when startDate is after endDate |
| TEST-0549 | 718 | it | strictly commits zero domain mutations during historical benchmark analysis |

## apps/api/test/modules/budget.concurrency.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0550 | 140 | it | Scenario 1: Concurrent category allocations racing against unallocated envelope |
| TEST-0551 | 188 | it | Scenario 2: Concurrent reallocations draining a single source category |
| TEST-0552 | 251 | it | Scenario 3: Concurrent updates to category allocations |
| TEST-0553 | 270 | it | Scenario 4: Concurrent budget revision approvals |
| TEST-0554 | 297 | it | Scenario 5: Stale revision conflict protection |

## apps/api/test/modules/budget.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0555 | 169 | it | should allow an event organizer to create an event budget with exact integer paise |
| TEST-0556 | 189 | it | should reject creating a second active budget for the same event |
| TEST-0557 | 199 | it | should forbid an unauthorized student from creating a budget |
| TEST-0558 | 214 | it | should add a category allocation within available budget envelope |
| TEST-0559 | 230 | it | should add a second category allocation |
| TEST-0560 | 246 | it | should reject duplicate category name in the same budget |
| TEST-0561 | 255 | it | should strictly reject allocation that exceeds the unallocated budget envelope |
| TEST-0562 | 265 | it | should allow updating a category allocation upwards within envelope limits |
| TEST-0563 | 277 | it | should allow updating a category allocation downwards |
| TEST-0564 | 289 | it | should prevent reducing category allocation below actual spent funds |
| TEST-0565 | 319 | it | should atomically reallocate funds between two categories |
| TEST-0566 | 345 | it | should reject reallocation if source category lacks sufficient unspent funds |
| TEST-0567 | 366 | it | should request a budget increase revision and route through governance approval |
| TEST-0568 | 385 | it | should reject an unauthorized student from approving a revision |
| TEST-0569 | 391 | it | should allow an authorized Finance Officer to approve the budget revision |
| TEST-0570 | 408 | it | should handle revision rejection cleanly |
| TEST-0571 | 431 | it | should reject proposed budget lower than already spent funds |
| TEST-0572 | 444 | it | should return a complete, chronological financial audit trail |

## apps/api/test/modules/calendar.routes.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0573 | 44 | it | rejects unauthenticated request with 401 |
| TEST-0574 | 49 | it | returns calendar entries feed for active university |
| TEST-0575 | 61 | it | respects scope filter ('my' vs 'university') |
| TEST-0576 | 70 | it | filters by source types |
| TEST-0577 | 84 | it | returns grouped chronological day-by-day agenda |
| TEST-0578 | 102 | it | evaluates conflict feasibility for date ranges (GET) |
| TEST-0579 | 114 | it | evaluates conflict feasibility via POST body |
| TEST-0580 | 131 | it | lists academic terms and calendar events (GET) |
| TEST-0581 | 144 | it | rejects academic event creation from non-admin student (403) |
| TEST-0582 | 159 | it | rejects creation if start date is after end date (400) |
| TEST-0583 | 174 | it | allows admin to create an academic calendar event (201) |
| TEST-0584 | 197 | it | allows admin to update the academic calendar event |
| TEST-0585 | 211 | it | allows admin to delete the academic calendar event |

## apps/api/test/modules/conversation.routes.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0586 | 229 | it | rejects unauthorized request with HTTP 401 |
| TEST-0587 | 235 | it | lists conversation threads for authenticated user |
| TEST-0588 | 259 | it | supports search and pagination filters |
| TEST-0589 | 275 | it | rejects unauthorized request with HTTP 401 |
| TEST-0590 | 282 | it | creates a new conversation with title and initial message |
| TEST-0591 | 311 | it | rejects invalid eventId format with HTTP 400 |
| TEST-0592 | 324 | it | rejects linking an event from another university (NITM) with HTTP 400 |
| TEST-0593 | 355 | it | rejects unauthorized request with HTTP 401 |
| TEST-0594 | 360 | it | rejects non-participant user with HTTP 403 CONVERSATION_ACCESS_DENIED |
| TEST-0595 | 369 | it | returns 404 CONVERSATION_NOT_FOUND for invalid or non-existent conversation UUID |
| TEST-0596 | 379 | it | retrieves messages with pagination |
| TEST-0597 | 392 | it | supports rolling window retrieval with ?window=true |
| TEST-0598 | 405 | it | allows appending user messages via POST /api/conversations/:id/messages |
| TEST-0599 | 432 | it | rejects unauthorized request with HTTP 401 |
| TEST-0600 | 440 | it | rejects non-participant with HTTP 403 CONVERSATION_ACCESS_DENIED |
| TEST-0601 | 450 | it | rejects empty body with HTTP 400 VALIDATION_ERROR |
| TEST-0602 | 460 | it | switches active eventId context on the conversation |
| TEST-0603 | 472 | it | unlinks active eventId when eventId is null |
| TEST-0604 | 483 | it | rejects cross-university event assignment with HTTP 400 |
| TEST-0605 | 493 | it | switches active membershipId context on the conversation |
| TEST-0606 | 549 | it | rejects unauthorized request with HTTP 401 |
| TEST-0607 | 557 | it | rejects non-existent confirmation token with HTTP 404 CONFIRMATION_NOT_FOUND |
| TEST-0608 | 567 | it | successfully records REJECT decision, cancels AgentRun, and writes AuditLog |
| TEST-0609 | 597 | it | successfully records CONFIRM decision, resumes AgentRun, and executes domain transaction |
| TEST-0610 | 626 | it | safely handles double-tap on confirmation via single-use idempotency |
| TEST-0611 | 648 | it | rejects deciding an already-decided confirmation with HTTP 409 CONFIRMATION_ALREADY_DECIDED |
| TEST-0612 | 666 | it | rejects expired confirmation token with HTTP 410 CONFIRMATION_EXPIRED |
| TEST-0613 | 684 | it | enforces cross-university boundary: rejects NIT Mysuru user attempting to decide IITB confirmation |

## apps/api/test/modules/conversation.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0614 | 191 | it | creates a new conversation with caller as OWNER participant |
| TEST-0615 | 211 | it | creates conversation with an initial user message |
| TEST-0616 | 227 | it | creates conversation linked to an active event |
| TEST-0617 | 238 | it | rejects event from a different university or non-existent event |
| TEST-0618 | 268 | it | lists conversations with pinned items ordered first |
| TEST-0619 | 278 | it | filters conversations by isPinned: true |
| TEST-0620 | 287 | it | filters conversations by search term in title |
| TEST-0621 | 296 | it | enforces multi-tenant isolation: NITM user sees 0 IITB conversations |
| TEST-0622 | 315 | it | loads conversation details and participants successfully |
| TEST-0623 | 323 | it | throws ConversationAccessDeniedError when non-participant tries to access thread |
| TEST-0624 | 329 | it | throws ConversationNotFoundError for non-existent conversation ID |
| TEST-0625 | 336 | it | throws ConversationNotFoundError when accessed by user of another university (Multi-Tenant) |
| TEST-0626 | 355 | it | pinConversation toggles isPinned to true and false |
| TEST-0627 | 363 | it | renameConversation updates thread title |
| TEST-0628 | 375 | it | rejects empty or excessively long titles |
| TEST-0629 | 385 | it | setActiveMembership updates active membership on conversation |
| TEST-0630 | 394 | it | setEventId links and unlinks an event on conversation |
| TEST-0631 | 409 | it | appendMessage persists user/agent message and updates lastMessageAt |
| TEST-0632 | 440 | it | hashUuidToBigInt produces deterministic 64-bit signed BigInt |
| TEST-0633 | 449 | it | tryAcquireLock acquires advisory lock successfully in a transaction |
| TEST-0634 | 459 | it | serializes concurrent transactions: second transaction cannot acquire lock while first is held |
| TEST-0635 | 496 | it | acquireLockOrThrow throws ConversationLockedError when lock is busy |
| TEST-0636 | 534 | it | withConversationLock executes callback and automatically releases lock |
| TEST-0637 | 555 | it | formats ConversationLockedError as HTTP 429 CONVERSATION_LOCKED |
| TEST-0638 | 570 | it | formats ConversationNotFoundError as HTTP 404 CONVERSATION_NOT_FOUND |
| TEST-0639 | 584 | it | formats ConversationAccessDeniedError as HTTP 403 CONVERSATION_ACCESS_DENIED |

## apps/api/test/modules/dashboard.routes.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0640 | 47 | it | rejects unauthenticated requests with 401 |
| TEST-0641 | 52 | it | returns Student presentation for student caller |
| TEST-0642 | 67 | it | returns Organizer presentation for organizer caller |
| TEST-0643 | 84 | it | returns Admin presentation for admin caller |
| TEST-0644 | 101 | it | allows organizer/admin to switch view to student presentation via ?role=STUDENT |
| TEST-0645 | 113 | it | rejects unauthenticated requests with 401 |
| TEST-0646 | 118 | it | updates self-editable fields (fullName, phone, bio) and persists them |
| TEST-0647 | 145 | it | silently ignores or strips non-allowlisted privilege escalation fields |
| TEST-0648 | 167 | it | rejects change when current password is incorrect |
| TEST-0649 | 179 | it | rejects new passwords that are too short |
| TEST-0650 | 191 | it | successfully changes password when current password matches and resets it |

## apps/api/test/modules/event-schedule.routes.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0651 | 235 | it | GET /api/events/:id/schedule — lists empty items initially |
| TEST-0652 | 245 | it | POST /api/events/:id/schedule — creates a schedule item inside event bounds |
| TEST-0653 | 269 | it | POST /api/events/:id/schedule — rejects schedule item exceeding event boundary (400) |
| TEST-0654 | 288 | it | POST /api/events/:id/schedule — creates second schedule item and auto-increments sequenceOrder |
| TEST-0655 | 310 | it | PATCH /api/events/:id/schedule/:itemId — updates item title and venue notes |
| TEST-0656 | 325 | it | POST /api/events/:id/schedule/reorder — swaps item sequence orders |
| TEST-0657 | 342 | it | DELETE /api/events/:id/schedule/:itemId — deletes schedule item cleanly |
| TEST-0658 | 364 | it | POST /api/events/:id/sessions — creates session with structured speaker array |
| TEST-0659 | 398 | it | GET /api/events/:id/sessions — lists sessions for event |
| TEST-0660 | 408 | it | PATCH /api/events/:id/sessions/:sessionId — updates session capacity and title |
| TEST-0661 | 423 | it | DELETE /api/events/:id/sessions/:sessionId — removes session |
| TEST-0662 | 437 | it | POST /api/events/:id/dependencies — adds prerequisite dependency |
| TEST-0663 | 454 | it | GET /api/events/:id/dependencies — lists dependencies |
| TEST-0664 | 464 | it | GET /api/events/:id/conflicts — generates conflict report |
| TEST-0665 | 475 | it | DELETE /api/events/:id/dependencies/:dependencyId — deletes dependency |
| TEST-0666 | 487 | it | Rejects unauthenticated requests (401) |
| TEST-0667 | 492 | it | Rejects cross-tenant access from foreign university (404/403) |
| TEST-0668 | 500 | it | Rejects cookie-authenticated mutation requests with untrusted origin (403) |

## apps/api/test/modules/event.routes.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0669 | 237 | it | rejects unauthenticated requests to GET /api/events with 401 |
| TEST-0670 | 242 | it | lists categories via GET /api/events/categories |
| TEST-0671 | 256 | it | returns form reference metadata via GET /api/events/reference/metadata |
| TEST-0672 | 272 | it | allows authorized organizer to create a DRAFT event |
| TEST-0673 | 305 | it | rejects event creation when startTime >= endTime with 400 |
| TEST-0674 | 325 | it | denies event creation from unauthorized student without event.create permission |
| TEST-0675 | 349 | it | retrieves an event by UUID |
| TEST-0676 | 362 | it | retrieves an event by slug |
| TEST-0677 | 378 | it | returns 404 when event does not exist |
| TEST-0678 | 387 | it | denies access to foreign university event (tenant isolation) |
| TEST-0679 | 403 | it | searches events with query filter and pagination |
| TEST-0680 | 421 | it | allows authorized organizer to update fields of a DRAFT event |
| TEST-0681 | 440 | it | rejects event update from unauthorized student with 403 |

## apps/api/test/modules/event.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0682 | 363 | it | creates an event in DRAFT status with valid parameters and trusted tenant ownership |
| TEST-0683 | 406 | it | rejects event creation when caller lacks 'event.create' permission |
| TEST-0684 | 420 | it | rejects event creation when startTime is greater than or equal to endTime |
| TEST-0685 | 434 | it | rejects cross-tenant category reference |
| TEST-0686 | 449 | it | rejects club assignment when caller is not an authorized member of that club |
| TEST-0687 | 475 | it | handles slug collisions gracefully by generating numerical suffixes |
| TEST-0688 | 523 | it | retrieves an event by UUID |
| TEST-0689 | 529 | it | retrieves an event by exact slug |
| TEST-0690 | 535 | it | retrieves an event by name/title |
| TEST-0691 | 540 | it | throws EventNotFoundError when event does not exist |
| TEST-0692 | 546 | it | denies foreign-tenant access (University B cannot view University A event by UUID) |
| TEST-0693 | 552 | it | throws EventAmbiguousError when multiple events match an ambiguous query |
| TEST-0694 | 625 | it | allows students to search and find public published events |
| TEST-0695 | 633 | it | hides private club events from students who are not members of the club |
| TEST-0696 | 641 | it | allows organizing club members to see their private club events |
| TEST-0697 | 649 | it | supports pagination with limit and offset |
| TEST-0698 | 683 | it | allows authorized organizer to update fields of a DRAFT event |
| TEST-0699 | 706 | it | rejects updates from unauthorized student |
| TEST-0700 | 715 | it | rejects core parameter changes when event is in APPROVED status |
| TEST-0701 | 749 | it | submits proposal transitioning DRAFT -> PROPOSED and records history and outbox |
| TEST-0702 | 794 | it | rejects publishEvent for a DRAFT event (fails closed) |
| TEST-0703 | 815 | it | publishes an APPROVED event transitioning APPROVED -> PUBLISHED |
| TEST-0704 | 855 | it | cancels an authorized event (T3) without deleting the database row |
| TEST-0705 | 886 | it | postpones an event with new dates and records status history |
| TEST-0706 | 930 | it | fails closed when T2 submitProposal is attempted without confirmation authorization |
| TEST-0707 | 950 | it | fails closed when T3 cancelOrPostponeEvent is attempted without confirmation authorization |
| TEST-0708 | 971 | it | succeeds when a valid CONFIRMED AgentConfirmation token/ID is provided |
| TEST-0709 | 1044 | it | resolves category by exact UUID |
| TEST-0710 | 1050 | it | resolves category by exact code or name (case-insensitive) |
| TEST-0711 | 1058 | it | resolves category by unambiguous partial substring |
| TEST-0712 | 1075 | it | rejects ambiguous category references with bounded options |
| TEST-0713 | 1100 | it | rejects unknown category and lists available authorized choices |

## apps/api/test/modules/expense.concurrency.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0714 | 145 | it | Scenario 1: Concurrent requests competing for remaining category capacity (over-commitment rejected) |
| TEST-0715 | 173 | it | Scenario 2: Concurrent decision race on the same expense request (idempotent / single decision) |
| TEST-0716 | 204 | it | Scenario 3: Two finance officers attempt to record the same external payment reference simultaneously |
| TEST-0717 | 242 | it | Scenario 4: Settlement races with expense voiding |
| TEST-0718 | 267 | it | Scenario 5: Category reallocation cannot drain funds below settling expenses |

## apps/api/test/modules/expense.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0719 | 148 | it | creates an expense request linked to budget category with available capacity |
| TEST-0720 | 162 | it | prevents expense request exceeding available uncommitted category funds |
| TEST-0721 | 172 | it | prevents requester from self-approving their own expense request |
| TEST-0722 | 188 | it | allows Finance Officer to approve an expense request into an outstanding commitment |
| TEST-0723 | 207 | it | records an authorized Expense linked to approved request |
| TEST-0724 | 232 | it | records external settlement, posts DEBIT ledger transaction, and updates budget totals |
| TEST-0725 | 262 | it | prevents settling an already settled expense (duplicate settlement guard) |
| TEST-0726 | 285 | it | prevents reusing the same external reference number for different expenses |
| TEST-0727 | 315 | it | voids a settled expense with compensating CREDIT reversal and resets budget totals |
| TEST-0728 | 351 | it | disputes an expense and records audit trail |
| TEST-0729 | 371 | it | attaches a receipt to an expense and retrieves receipts list |
| TEST-0730 | 410 | it | cancels an eligible pending request and prevents further decisions |
| TEST-0731 | 427 | it | denies student from viewing internal financial records |

## apps/api/test/modules/feasibility.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0732 | 468 | it | rejects search when startDate is after endDate |
| TEST-0733 | 478 | it | rejects search horizon exceeding maximum limit of 90 days |
| TEST-0734 | 488 | it | rejects negative or zero participant counts |
| TEST-0735 | 498 | it | rejects malformed date strings |
| TEST-0736 | 514 | it | flags high-severity examination conflicts during exam period (Dec 10-20) |
| TEST-0737 | 535 | it | flags advisory holiday warnings for Christmas Day (Dec 25) |
| TEST-0738 | 551 | it | flags semester break advisory during winter recess (Dec 22-31) |
| TEST-0739 | 572 | it | correctly identifies venue capacity suitability (500 and 350 fit 300; 200 does not fit) |
| TEST-0740 | 603 | it | flags blocking conflict for non-bookable venue (Hardware Lab) |
| TEST-0741 | 618 | it | detects confirmed booking overlap on Main Auditorium on Dec 12 |
| TEST-0742 | 635 | it | detects pending booking request warning on Innovation Centre on Dec 05 |
| TEST-0743 | 656 | it | flags competing event conflict for approved public event on Dec 05-06 |
| TEST-0744 | 670 | it | masks private event title and details for regular student callers |
| TEST-0745 | 691 | it | marks venue inventory and bookings as UNAUTHORIZED when caller lacks venue.read |
| TEST-0746 | 707 | it | denies foreign tenant caller from University B |
| TEST-0747 | 721 | it | strictly commits zero domain mutations during feasibility analysis |

## apps/api/test/modules/file.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0748 | 197 | it | rejects upload when caller is unauthenticated |
| TEST-0749 | 205 | it | uploads valid PDF document and creates uploader READ access grant |
| TEST-0750 | 232 | it | uploads valid PNG and JPEG images successfully |
| TEST-0751 | 252 | it | uploads valid WebP image successfully |
| TEST-0752 | 263 | it | rejects prohibited executable file extensions |
| TEST-0753 | 275 | it | rejects MIME spoofing (PDF extension with invalid binary content) |
| TEST-0754 | 287 | it | rejects empty files (0 bytes) |
| TEST-0755 | 298 | it | sanitizes filenames attempting directory traversal |
| TEST-0756 | 330 | it | allows file uploader to download their own private file |
| TEST-0757 | 341 | it | denies download to peer member in same university when no grant exists |
| TEST-0758 | 350 | it | allows peer member to download once an explicit FileAccessGrant is granted |
| TEST-0759 | 369 | it | rejects download when FileAccessGrant has expired |
| TEST-0760 | 389 | it | enforces cross-tenant isolation: denies access to member of another university |
| TEST-0761 | 416 | it | generates a signed download URL for authorized uploader |
| TEST-0762 | 432 | it | rejects signed download capability when token signature is tampered |
| TEST-0763 | 500 | it | allows sending a message with an authorized attachment owned by caller |
| TEST-0764 | 514 | it | rejects attaching a file belonging to another university (cross-tenant invariant) |
| TEST-0765 | 528 | it | rejects attaching a private file when caller has no access grant |

## apps/api/test/modules/governance.routes.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0766 | 120 | it | rejects unauthenticated request with 401 |
| TEST-0767 | 125 | it | returns default institutional policies seeded for university |
| TEST-0768 | 147 | it | submits proposal and initializes multi-stage approval workflow bound to high-budget policy |
| TEST-0769 | 200 | it | denies organizer attempting to approve their own proposal (403 Self-Approval Ban) |
| TEST-0770 | 213 | it | denies unassigned / unauthorized student from deciding step (403 Forbidden) |
| TEST-0771 | 226 | it | denies premature decision on Step 2 while Step 1 is still in review (409 Conflict) |
| TEST-0772 | 245 | it | allows Faculty Advisor to approve Step 1 and automatically activates Step 2 |
| TEST-0773 | 274 | it | allows HOD to approve Step 2, completing the multi-stage approval and approving event |
| TEST-0774 | 371 | it | rejects revision request without explanatory remarks (400) |
| TEST-0775 | 383 | it | allows reviewer to request changes with remarks, transitioning proposal to CHANGES_REQUESTED |
| TEST-0776 | 471 | it | rejects proposal with remarks, preserving history and transitioning to REJECTED |
| TEST-0777 | 502 | it | allows Faculty Advisor to delegate approval authority to HOD for a date range |
| TEST-0778 | 523 | it | lists delegations in GET /api/approvals/delegations |
| TEST-0779 | 533 | it | allows delegator to revoke delegation via DELETE /api/approvals/delegations/:id |

## apps/api/test/modules/identity-whoami.privacy.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0780 | 135 | it | returns an authorized model-safe identity projection with roles and affiliations |
| TEST-0781 | 192 | it | preserves internal domain data inside UniversityIdentityService while keeping tool output model-safe |

## apps/api/test/modules/judging.concurrency.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0782 | 159 | it | handles concurrent judge assignment: exactly one succeeds and second is rejected |
| TEST-0783 | 182 | it | handles concurrent evaluations by two judges on the same project without race conditions |
| TEST-0784 | 243 | it | handles concurrent results publication cleanly without duplicate ranks |
| TEST-0785 | 271 | it | prevents modifying or deleting rubric criteria concurrently once scores exist |
| TEST-0786 | 293 | it | handles assignment revocation and scoring race safely |

## apps/api/test/modules/judging.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0787 | 191 | it | allows organizer to create a rubric with weighted criteria |
| TEST-0788 | 212 | it | denies unprivileged student from creating a rubric |
| TEST-0789 | 221 | it | lists rubrics for the event |
| TEST-0790 | 227 | it | allows updating rubric before any scores exist |
| TEST-0791 | 242 | it | assigns a faculty member as judge to the event |
| TEST-0792 | 253 | it | rejects duplicate assignment of the same judge |
| TEST-0793 | 261 | it | lists assigned judges with workload metrics |
| TEST-0794 | 274 | it | allows registered student to submit a project |
| TEST-0795 | 297 | it | rejects duplicate submission from same participant |
| TEST-0796 | 305 | it | allows student2 to create a draft submission and update it |
| TEST-0797 | 323 | it | lists submissions for the event |
| TEST-0798 | 328 | it | lists submissions created by the current user across events |
| TEST-0799 | 334 | it | prevents assigning a participant as a judge (conflict of interest) |
| TEST-0800 | 347 | it | enforces deterministic weighted scoring formula |
| TEST-0801 | 367 | it | allows assigned judge to score a submission and transitions submission to SCORED |
| TEST-0802 | 396 | it | locks rubric from deletion or mutation once scored |
| TEST-0803 | 410 | it | rejects finalizing a score when criteria evaluations are missing |
| TEST-0804 | 426 | it | evaluates submission2 with a lower score |
| TEST-0805 | 452 | it | calculates deterministic preview rankings for organizers |
| TEST-0806 | 466 | it | hides results from students before publication |
| TEST-0807 | 472 | it | allows organizer to atomically publish competition results with prizes |
| TEST-0808 | 508 | it | makes leaderboard public after results publication |
| TEST-0809 | 515 | it | returns competition overview with aggregated metrics |

## apps/api/test/modules/live-ops.concurrency.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0810 | 144 | it | handles concurrent readiness item verification: exactly one succeeds and duplicate is rejected |
| TEST-0811 | 178 | it | handles concurrent incident status transitions: exactly one succeeds and second is rejected |
| TEST-0812 | 217 | it | handles concurrent readiness item reopening without deadlock |
| TEST-0813 | 248 | it | handles concurrent incident resolution race: exactly one moves to RESOLVED |

## apps/api/test/modules/live-ops.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0814 | 196 | it | allows organizer to create a readiness checklist |
| TEST-0815 | 209 | it | adds mandatory and optional items to checklist |
| TEST-0816 | 234 | it | verifies mandatory item and transitions checklist to READY when all mandatory items are done |
| TEST-0817 | 249 | it | rejects duplicate verification of an already completed item |
| TEST-0818 | 255 | it | reopens a verified item back to incomplete |
| TEST-0819 | 266 | it | transitions checklist to COMPLETED when all items (mandatory + optional) are verified |
| TEST-0820 | 275 | it | denies unassigned student from managing readiness checklists |
| TEST-0821 | 289 | it | computes explainable readiness summary with completion rates |
| TEST-0822 | 307 | it | allows event staff volunteer to report an incident |
| TEST-0823 | 324 | it | allows organizer to transition status from OPEN to INVESTIGATING |
| TEST-0824 | 337 | it | allows organizer to transition status from INVESTIGATING to RESOLVED with resolvedAt |
| TEST-0825 | 348 | it | allows organizer to transition status from RESOLVED to CLOSED |
| TEST-0826 | 357 | it | allows reopening a closed incident back to INVESTIGATING |
| TEST-0827 | 367 | it | rejects invalid status transitions |
| TEST-0828 | 377 | it | denies unauthorized student from transitioning incident status |
| TEST-0829 | 392 | it | allows organizer to publish a DELAY event status update |
| TEST-0830 | 410 | it | denies ordinary student from publishing status updates |
| TEST-0831 | 427 | it | aggregates event details, active incidents, readiness, and attendance |

## apps/api/test/modules/live-stream.routes.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0832 | 75 | it | runs a genuine authorized read tool, persists messages and plan, and replays without mutation |
| TEST-0833 | 124 | it | rejects unauthenticated requests before SSE is opened |
| TEST-0834 | 131 | it | rejects cookie-authenticated mutations without an approved Origin |
| TEST-0835 | 139 | it | keeps provider failures structured and does not expose exception text |
| TEST-0836 | 176 | it | reports a provider quota failure clearly without retrying into another model call |

## apps/api/test/modules/memory.security.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0837 | 100 | it | enforces strict isolation across university membership switching for the same user |
| TEST-0838 | 133 | it | rejects inactive university memberships fail-closed |
| TEST-0839 | 154 | it | stores adversarial prompt injection strings safely as raw data without privilege escalation |
| TEST-0840 | 178 | it | rejects payload exceeding 10,000 characters |
| TEST-0841 | 191 | it | rejects invalid confidence scores and non-future expiration dates |

## apps/api/test/modules/memory.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0842 | 244 | it | creates, retrieves, updates, and deletes personal USER memory |
| TEST-0843 | 291 | it | prevents peer user in the same university from reading User A's memory |
| TEST-0844 | 319 | it | allows two users in same university to store identical memory keys without conflict |
| TEST-0845 | 349 | it | filters out expired USER memories |
| TEST-0846 | 381 | it | creates, retrieves, and updates event-scoped memories for authorized event |
| TEST-0847 | 410 | it | isolates memory keys across different events without collision |
| TEST-0848 | 443 | it | rejects creating EVENT memory for an event belonging to another university |
| TEST-0849 | 456 | it | rejects non-admin/non-organizer from modifying event memory |
| TEST-0850 | 488 | it | allows admin to create TENANT memory and all university members to read it |
| TEST-0851 | 518 | it | rejects non-admin student attempting to create or modify TENANT memory |
| TEST-0852 | 529 | it | isolates TENANT memories between two universities sharing the same memoryKey |
| TEST-0853 | 578 | it | associates valid MemorySource and cascades on memory deletion |
| TEST-0854 | 621 | it | rejects cross-university conversation message as source provenance |
| TEST-0855 | 653 | it | rejects attaching private conversation message to TENANT memory to protect privacy |
| TEST-0856 | 691 | it | handles concurrent writes for the same logical memory key without creating duplicate rows |

## apps/api/test/modules/message.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0857 | 142 | it | persists a USER message via createUserMessage |
| TEST-0858 | 161 | it | persists an AGENT message with tokensUsed via createAgentMessage |
| TEST-0859 | 180 | it | persists a SYSTEM message via createSystemMessage |
| TEST-0860 | 197 | it | persists a TOOL message via createToolMessage with serialized output |
| TEST-0861 | 226 | it | rejects message with empty content AND empty uiPayload |
| TEST-0862 | 236 | it | rejects message with invalid conversation UUID |
| TEST-0863 | 246 | it | rejects message for non-existent conversation |
| TEST-0864 | 262 | it | persists message with attachments created inline |
| TEST-0865 | 286 | it | links attachments to an existing message via linkAttachments |
| TEST-0866 | 307 | it | rejects linking attachments to non-existent message |
| TEST-0867 | 314 | it | rejects invalid fileId UUID in linkAttachments |
| TEST-0868 | 329 | it | creates and persists a CONFIRMATION_CARD uiPayload |
| TEST-0869 | 359 | it | creates and persists a TICKET_QR_CARD uiPayload |
| TEST-0870 | 383 | it | creates and persists a BUDGET_CARD uiPayload |
| TEST-0871 | 412 | it | returns all messages in chronological order when totalCount <= windowSize |
| TEST-0872 | 440 | it | returns the latest 20 messages in chronological order when totalCount > 20 |
| TEST-0873 | 469 | it | honors custom windowSize parameter |
| TEST-0874 | 498 | it | updates rolling summary directly via updateRollingSummary |
| TEST-0875 | 519 | it | maintainRollingSummary does nothing when total messages <= windowSize |
| TEST-0876 | 541 | it | maintainRollingSummary synthesizes summary when message count exceeds windowSize |
| TEST-0877 | 573 | it | maintainRollingSummary supports customSummarizer callback |
| TEST-0878 | 604 | it | lists messages with pagination and ordering |
| TEST-0879 | 647 | it | retrieves single message details via getMessage |
| TEST-0880 | 660 | it | deletes a message by id |
| TEST-0881 | 677 | it | formats MessageNotFoundError as HTTP 404 MESSAGE_NOT_FOUND |
| TEST-0882 | 692 | it | formats InvalidMessageInputError as HTTP 400 INVALID_MESSAGE_INPUT |
| TEST-0883 | 706 | it | formats general MessageError as HTTP 400 MESSAGE_ERROR |

## apps/api/test/modules/notification-stream.routes.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0884 | 174 | it | rejects unauthenticated request to /api/notifications/stream with HTTP 401 |
| TEST-0885 | 180 | it | accepts authentication via Authorization header |
| TEST-0886 | 195 | it | accepts authentication via the HTTP-only session cookie |
| TEST-0887 | 214 | it | emits initial 'connected' event with connectionId and unread count |
| TEST-0888 | 250 | it | streams unread notifications catch-up immediately upon connecting |
| TEST-0889 | 300 | it | delivers IN_APP notification live to active browser SSE stream without page refresh |
| TEST-0890 | 360 | it | supports publishing in-app notification via POST /api/notifications/publish |
| TEST-0891 | 412 | it | delivers proactive agent message live to user's SSE stream without page refresh |
| TEST-0892 | 471 | it | supports publishing proactive agent messages via POST /api/notifications/proactive-message |
| TEST-0893 | 520 | it | does not leak User A's notification to User B's open stream |
| TEST-0894 | 561 | it | lists notifications for current user via GET /api/notifications |
| TEST-0895 | 573 | it | marks single notification as read via PATCH /api/notifications/:id/read |
| TEST-0896 | 600 | it | marks all notifications as read via POST /api/notifications/read-all |
| TEST-0897 | 621 | it | removes client from activeStreams on disconnect |

## apps/api/test/modules/organization.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0898 | 176 | it | lists clubs and bounded, masked roster projections |
| TEST-0899 | 192 | it | returns safe not-found results for foreign clubs and fails closed for committees |
| TEST-0900 | 201 | it | requires a server-confirmed T3 assignment and preserves idempotent retries |
| TEST-0901 | 264 | it | rejects self-promotion and cross-university targets |

## apps/api/test/modules/post-event-reports.concurrency.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0902 | 115 | it | handles simultaneous finalization race: exactly one wins and the other fails safely |
| TEST-0903 | 147 | it | coordinates with financial transactions: prevents committing stale totals when an expense transaction is posted concurrently |

## apps/api/test/modules/post-event-reports.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0904 | 223 | it | calculates deterministic event metrics accurately |
| TEST-0905 | 241 | it | reconciles finances with zero discrepancies in a balanced event |
| TEST-0906 | 255 | it | detects unpaid approved expense requests as a critical blocking discrepancy |
| TEST-0907 | 310 | it | handles the complete settlement lifecycle: draft -> review -> finalize |
| TEST-0908 | 365 | it | executes the executive report lifecycle: draft -> update -> review -> publish -> pdf export |
| TEST-0909 | 416 | it | provides comprehensive post-event summary with next action guidance |

## apps/api/test/modules/post-event.concurrency.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0910 | 244 | it | handles concurrent certificate batch issuance race without duplicate certificates |
| TEST-0911 | 273 | it | handles concurrent feedback response submission race: only 1 succeeds |
| TEST-0912 | 304 | it | rejects question deletion once responses exist |

## apps/api/test/modules/post-event.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0913 | 257 | it | generates a valid binary PDF buffer starting with %PDF-1. |
| TEST-0914 | 295 | it | creates an institutional certificate template |
| TEST-0915 | 320 | it | lists templates for the university |
| TEST-0916 | 327 | it | gets a specific template by ID |
| TEST-0917 | 333 | it | updates a certificate template |
| TEST-0918 | 364 | it | evaluates eligibility correctly: attended participant is ELIGIBLE, unattended is INELIGIBLE |
| TEST-0919 | 385 | it | batch issues certificates to eligible recipients with storage & notifications |
| TEST-0920 | 420 | it | idempotently reports ALREADY_ISSUED on subsequent eligibility checks |
| TEST-0921 | 437 | it | allows student to view their own certificates |
| TEST-0922 | 446 | it | allows student to download their official PDF certificate |
| TEST-0923 | 458 | it | rejects unauthorized user from downloading another student's certificate |
| TEST-0924 | 464 | it | verifies certificate publicly by verification token |
| TEST-0925 | 474 | it | verifies certificate publicly by certificate number |
| TEST-0926 | 481 | it | returns invalid status for non-existent credential token |
| TEST-0927 | 493 | it | revokes an issued certificate with audit reason |
| TEST-0928 | 505 | it | reflects REVOKED status in public verification |
| TEST-0929 | 518 | it | creates a feedback form with questions for the event |
| TEST-0930 | 568 | it | rejects participant response submission before publication |
| TEST-0931 | 579 | it | publishes the feedback form |
| TEST-0932 | 590 | it | records participant feedback response from Student 1 |
| TEST-0933 | 608 | it | prevents duplicate feedback submission when allowMultiple is false |
| TEST-0934 | 619 | it | allows multiple submissions when allowMultiple is true |
| TEST-0935 | 641 | it | records participant feedback response from Student 2 |
| TEST-0936 | 659 | it | enforces question immutability once responses exist |
| TEST-0937 | 670 | it | calculates deterministic feedback analytics and accurate NPS score |
| TEST-0938 | 712 | it | lists responses with respondent identities for non-anonymous form |
| TEST-0939 | 725 | it | closes the feedback form and prevents further submissions |

## apps/api/test/modules/proposal.routes.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0940 | 81 | it | rejects unauthenticated request with 401 |
| TEST-0941 | 86 | it | returns authorized proposal listing and summary stats for organizer |
| TEST-0942 | 105 | it | rejects invalid input (title too short) |
| TEST-0943 | 118 | it | allows organizer to create a draft proposal for their event |
| TEST-0944 | 138 | it | allows retrieving the proposal via event-scoped route GET /api/events/:id/proposal |
| TEST-0945 | 153 | it | retrieves proposal details and context |
| TEST-0946 | 167 | it | updates draft proposal and creates a new immutable version |
| TEST-0947 | 187 | it | rejects update when expectedVersion does not match current version (optimistic concurrency) |
| TEST-0948 | 201 | it | lists historical revision versions |
| TEST-0949 | 214 | it | retrieves full content snapshot for version 1 |
| TEST-0950 | 230 | it | allows organizer to post a comment |
| TEST-0951 | 244 | it | lists comments for the proposal |
| TEST-0952 | 259 | it | evaluates deterministic proposal submission readiness checklist |
| TEST-0953 | 279 | it | submits proposal when blocking requirements are satisfied |
| TEST-0954 | 300 | it | rejects second submission attempt on already submitted proposal (409 conflict) |

## apps/api/test/modules/proposal.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0955 | 468 | it | creates an authorized proposal in DRAFT status with version 1 snapshot |
| TEST-0956 | 502 | it | rejects proposal creation when caller lacks organizing authority over the parent event |
| TEST-0957 | 512 | it | rejects proposal creation for events in non-DRAFT status (e.g. APPROVED) |
| TEST-0958 | 522 | it | rejects proposal creation for foreign university events |
| TEST-0959 | 538 | it | increments version number sequentially on actual proposal edits |
| TEST-0960 | 587 | it | handles no-op updates without creating phantom revisions |
| TEST-0961 | 610 | it | rejects stale updates when expectedVersion does not match current version (optimistic lock) |
| TEST-0962 | 634 | it | rejects editing proposals that are not in DRAFT or CHANGES_REQUESTED status |
| TEST-0963 | 656 | it | rejects unauthorized user from editing a proposal |
| TEST-0964 | 679 | it | persists exact integer paise and formats currency correctly |
| TEST-0965 | 691 | it | handles large BigInt values beyond JavaScript Number.MAX_SAFE_INTEGER without precision loss |
| TEST-0966 | 707 | it | rejects negative monetary amounts |
| TEST-0967 | 717 | it | rejects fractional paise (e.g. 50.5 paise) |
| TEST-0968 | 745 | it | allows organizer to add public and internal governance comments |
| TEST-0969 | 766 | it | strictly isolates internal comments from regular students |
| TEST-0970 | 786 | it | rejects unauthorized student from creating an internal comment |
| TEST-0971 | 796 | it | verifies adding a comment does NOT mutate proposal approval status or version |
| TEST-0972 | 818 | it | denies foreign tenant from reading or listing University A proposals |
| TEST-0973 | 842 | it | throws ProposalVersionNotFoundError when querying non-existent version number |

## apps/api/test/modules/public.routes.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0974 | 164 | it | should allow anonymous access and list published public events |
| TEST-0975 | 177 | it | should NEVER return DRAFT events to anonymous visitors |
| TEST-0976 | 186 | it | should NEVER return PRIVATE events to anonymous visitors |
| TEST-0977 | 195 | it | should filter public events by universitySlug |
| TEST-0978 | 206 | it | should filter public events by categoryId |
| TEST-0979 | 217 | it | should return a public event by UUID |
| TEST-0980 | 229 | it | should return 404 for a draft event |
| TEST-0981 | 237 | it | should return 404 for a private event |
| TEST-0982 | 245 | it | should return 404 for a non-existent event |
| TEST-0983 | 253 | it | should return the event when correctly scoped to its university |
| TEST-0984 | 263 | it | should return 404 if event slug does not belong to the requested university |
| TEST-0985 | 272 | it | should list active participating universities with public event counts |
| TEST-0986 | 289 | it | should return university profile with upcoming public events |
| TEST-0987 | 303 | it | should return 404 for unknown university slug |
| TEST-0988 | 311 | it | should list public categories |
| TEST-0989 | 321 | it | should return featured upcoming public events |

## apps/api/test/modules/registration.concurrency.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0990 | 119 | it | MANDATORY CONCURRENCY: Event capacity 2, three concurrent submissions -> exactly 2 succeed, 1 receives capacity conflict |
| TEST-0991 | 194 | it | MANDATORY CONCURRENCY: Last available seat claimed simultaneously by two students -> exactly 1 succeeds |
| TEST-0992 | 259 | it | MANDATORY CONCURRENCY: Same user double-submits concurrently -> exactly 1 succeeds, duplicate detected |
| TEST-0993 | 328 | it | CONCURRENCY & LIFECYCLE: Student cancels registration -> releases seat and allows new student to register |

## apps/api/test/modules/registration.validation.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0994 | 11 | it | requires answers and accepts only option values persisted for this form |
| TEST-0995 | 24 | it | rejects unknown, duplicated and omitted required answers |

## apps/api/test/modules/resource.concurrency.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0996 | 56 | it | MANDATORY CONCURRENCY: 10 units pool; two simultaneous overlapping 7-unit confirmations -> at most one succeeds |
| TEST-0997 | 137 | it | MANDATORY CONCURRENCY: 10 units pool; two simultaneous allocations of 4 and 6 units -> BOTH succeed (total 10) |

## apps/api/test/modules/resource.routes.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-0998 | 90 | it | GET /api/resource-categories - returns categories with resource counts |
| TEST-0999 | 103 | it | POST /api/resource-categories - admin can create a new category |
| TEST-1000 | 120 | it | POST /api/resources - non-admin cannot create resources (403) |
| TEST-1001 | 136 | it | POST /api/resources - admin creates resource with positive quantity |
| TEST-1002 | 159 | it | GET /api/resources/stats - returns 6 aggregated inventory metrics |
| TEST-1003 | 174 | it | GET /api/resources - returns paginated resources with filters |
| TEST-1004 | 186 | it | GET /api/resources/:id - returns physical inventory breakdown and location |
| TEST-1005 | 198 | it | GET /api/resources/maintenance - static route is not intercepted by /:id (Prompt 74 Preflight A) |
| TEST-1006 | 209 | it | GET /api/resources/:id - rejects non-UUID parameter with 400 INVALID_RESOURCE_ID (Prompt 74 Preflight A) |
| TEST-1007 | 218 | it | GET /api/resource-bookings/:id - rejects non-UUID parameter with 400 INVALID_BOOKING_ID (Prompt 74 Preflight A) |
| TEST-1008 | 288 | it | evaluates interval 09:00–11:00 with A & B -> peak demand = 12, minimum available = 8 |
| TEST-1009 | 309 | it | correctly rejects requested quantity of 9 units (available = 8) |
| TEST-1010 | 330 | it | with Booking C (09:30–10:30, 5 units) added -> peak demand = 17, minimum available = 3 |
| TEST-1011 | 368 | it | correctly rejects requested quantity of 4 units when only 3 remain available |
| TEST-1012 | 391 | it | POST /api/resource-bookings - rejects reservation exceeding available capacity |
| TEST-1013 | 413 | it | POST /api/resource-bookings - creates PENDING booking and binds institutional approval |
| TEST-1014 | 450 | it | Institutional Approval: approving request confirms the resource booking under lock |
| TEST-1015 | 496 | it | POST /api/resource-bookings/:id/checkout - checks out equipment and creates movement record |
| TEST-1016 | 521 | it | POST /api/resource-bookings/:id/checkout - rejects checkout exceeding reserved quantity |
| TEST-1017 | 535 | it | POST /api/resource-bookings/:id/checkin - full/partial return with damaged units routed to maintenance |
| TEST-1018 | 569 | it | POST /api/resources/:id/maintenance/complete - restores repaired unit into service |
| TEST-1019 | 584 | it | POST /api/resources/:id/adjustment - records signed delta quantity adjustment |
| TEST-1020 | 599 | it | POST /api/resources/:id/relocate - updates storage location and logs movement |
| TEST-1021 | 613 | it | GET /api/resource-movements - returns immutable operational audit history |

## apps/api/test/modules/run-inspector.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1022 | 364 | it | redacts sensitive keys (passwords, tokens, apiKeys, credentials) |
| TEST-1023 | 378 | it | redacts 64-hex confirmation tokens and bearer tokens embedded in text |
| TEST-1024 | 386 | it | masks contact details (emails, phones) when hasPiiRead is false |
| TEST-1025 | 399 | it | preserves authorized contact details when hasPiiRead is true, while still redacting secrets |
| TEST-1026 | 409 | it | resolves provider strictly from recorded runtime metadata without guessing across model families |
| TEST-1027 | 429 | it | allows authorized University Admin to inspect assistant message run |
| TEST-1028 | 486 | it | allows authorized University Admin to inspect user message run |
| TEST-1029 | 498 | it | returns empty runs array when message has no associated run |
| TEST-1030 | 515 | it | rejects unauthorized ordinary student with RunInspectorForbiddenError |
| TEST-1031 | 525 | it | rejects cross-tenant conversation access with RunInspectorTenantMismatchError or NotFound |
| TEST-1032 | 535 | it | throws RunInspectorNotFoundError when message does not exist |
| TEST-1033 | 551 | it | returns 200 OK with sanitized inspection DTO for authorized admin |
| TEST-1034 | 565 | it | returns 401 Unauthorized when request has no credentials |
| TEST-1035 | 572 | it | returns 403 Forbidden when request is from ordinary student without inspect authority |
| TEST-1036 | 581 | it | returns 403 or 404 when request is from a foreign university member |
| TEST-1037 | 589 | it | returns 404 Not Found when message ID is unknown |
| TEST-1038 | 598 | it | verifies inspection read did NOT modify AgentRun status or tool records |
| TEST-1039 | 606 | it | verifies audit log was recorded for authorized inspection |

## apps/api/test/modules/schedule.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1040 | 403 | it | creates a schedule item within event boundaries |
| TEST-1041 | 429 | it | rejects schedule item when startTime >= endTime |
| TEST-1042 | 443 | it | rejects schedule item outside parent event boundaries |
| TEST-1043 | 457 | it | supports multi-day and cross-midnight agenda items within event span |
| TEST-1044 | 474 | it | atomically reorders schedule items |
| TEST-1045 | 490 | it | rejects reordering when item IDs do not match the event's actual items |
| TEST-1046 | 499 | it | updates and removes a schedule item |
| TEST-1047 | 532 | it | creates an event session with validated speaker details and capacity |
| TEST-1048 | 567 | it | rejects session capacity exceeding parent event maximum capacity |
| TEST-1049 | 583 | it | allows authorized organizer to update and remove a session |
| TEST-1050 | 643 | it | creates a valid prerequisite dependency link |
| TEST-1051 | 658 | it | rejects self-dependency (Event depends on itself) |
| TEST-1052 | 667 | it | rejects duplicate dependency link |
| TEST-1053 | 676 | it | detects and rejects direct cycle (Event B depends on Event A while A depends on B) |
| TEST-1054 | 687 | it | detects and rejects transitive cycle (A -> B, B -> C, then C -> A) |
| TEST-1055 | 705 | it | rejects cross-tenant dependency link |
| TEST-1056 | 798 | it | attaches an authorized public file as an event document |
| TEST-1057 | 814 | it | attaches an authorized external link with validated URL |
| TEST-1058 | 827 | it | rejects malicious or private external URLs (SSRF prevention) |
| TEST-1059 | 847 | it | rejects attaching a foreign university file |
| TEST-1060 | 857 | it | rejects public attachment on a private event by non-admin |
| TEST-1061 | 880 | it | detaches a document while preserving the underlying file |
| TEST-1062 | 932 | it | assigns an existing tag to an event |
| TEST-1063 | 945 | it | handles duplicate tag assignment idempotently |
| TEST-1064 | 954 | it | assigns a tag by name, auto-creating tag definition within tenant |
| TEST-1065 | 966 | it | atomically replaces tag set with syncEventTags |
| TEST-1066 | 981 | it | rejects assigning a foreign university tag |
| TEST-1067 | 1005 | it | detects parallel schedule activities and returns informational conflict report |
| TEST-1068 | 1032 | it | rejects schedule modifications when event is in terminal CANCELLED state |
| TEST-1069 | 1059 | it | rejects unauthorized student from modifying schedule (fails closed at PolicyEngine) |

## apps/api/test/modules/stream.routes.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1070 | 226 | it | rejects unauthenticated request with HTTP 401 |
| TEST-1071 | 234 | it | rejects non-existent conversation with HTTP 404 CONVERSATION_NOT_FOUND |
| TEST-1072 | 245 | it | rejects non-participant user with HTTP 403 CONVERSATION_ACCESS_DENIED |
| TEST-1073 | 255 | it | rejects cross-university user with HTTP 404 CONVERSATION_NOT_FOUND (Multi-Tenant) |
| TEST-1074 | 265 | it | rejects empty or missing message content with HTTP 400 VALIDATION_ERROR |
| TEST-1075 | 280 | it | immediately saves the user Message before streaming and sets SSE headers |
| TEST-1076 | 319 | it | streams thought, plan_update, tool_call, ui_card, text_delta, and done for budget request |
| TEST-1077 | 392 | it | streams confirmation tool_call and CONFIRMATION_CARD ui_card for resource-committing action |
| TEST-1078 | 426 | it | streams TICKET_QR_CARD ui_card for attendee ticket issuance |
| TEST-1079 | 447 | it | handles mid-stream runner failure by emitting error and done with status FAILED |

## apps/api/test/modules/task.concurrency.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1080 | 169 | it | Scenario 1: Concurrent creation of tasks resolves with independent records |
| TEST-1081 | 187 | it | Scenario 2: Concurrent duplicate assignee additions — exactly 1 succeeds, 1 rejected |
| TEST-1082 | 212 | it | Scenario 3: Concurrent task status updates — resolves to valid state machine status |
| TEST-1083 | 233 | it | Scenario 4: Status update racing with task cancellation — resolves without corruption |
| TEST-1084 | 253 | it | Scenario 5: Checklist completion racing with task completion — preserves checklist status |
| TEST-1085 | 281 | it | Scenario 6: Dependency insertion racing with another dependency insertion — cycles prevented |
| TEST-1086 | 312 | it | Scenario 7: Dependency completion racing with blocked-task transition — state remains consistent |
| TEST-1087 | 341 | it | Scenario 8: Team archival racing with task assignment — maintains consistent state |
| TEST-1088 | 364 | it | Scenario 9: Team member revocation racing with task mutation — handles gracefully |
| TEST-1089 | 382 | it | Scenario 10: Concurrent task assignee additions of different members — both succeed |

## apps/api/test/modules/task.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1090 | 183 | it | creates a task with valid fields and initial checklist |
| TEST-1091 | 208 | it | rejects task creation by unassigned student without organizer permissions |
| TEST-1092 | 216 | it | updates task metadata |
| TEST-1093 | 234 | it | rejects editing a cancelled task |
| TEST-1094 | 254 | it | assigns and removes a member from a task |
| TEST-1095 | 286 | it | allows assigned volunteer to move task to IN_PROGRESS and IN_REVIEW |
| TEST-1096 | 322 | it | rejects completion if mandatory checklist items are incomplete |
| TEST-1097 | 367 | it | enforces FINISH_TO_START dependency: Task B cannot start until Task A completes |
| TEST-1098 | 404 | it | prevents dependency cycles (A -> B, B -> C, C -> A) |
| TEST-1099 | 428 | it | rejects self-dependency (task depending on itself) |
| TEST-1100 | 441 | it | adds and retrieves chronological task comments |
| TEST-1101 | 463 | it | computes accurate task stats and completion percentage |

## apps/api/test/modules/team.concurrency.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1102 | 136 | it | Scenario 1: Two organizers simultaneously create team with exact same name — only 1 succeeds |
| TEST-1103 | 155 | it | Scenario 2: Two concurrent requests add the same member to a team — exactly 1 succeeds, 1 rejected |
| TEST-1104 | 189 | it | Scenario 3: Two organizers concurrently grant CHECK_IN_OPERATOR to the same volunteer — exactly 1 succeeds |
| TEST-1105 | 224 | it | Scenario 4: Two organizers concurrently assign different leads to the same team — resolves cleanly with 1 lead |
| TEST-1106 | 251 | it | Scenario 5: Concurrent team archival and member add — DB remains consistent and not corrupted |

## apps/api/test/modules/team.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1107 | 192 | it | creates a team successfully with valid details and appointed lead |
| TEST-1108 | 217 | it | rejects team creation if non-organizer attempts to create |
| TEST-1109 | 225 | it | rejects duplicate active team name for the same event |
| TEST-1110 | 233 | it | allows same team name in a different event |
| TEST-1111 | 257 | it | adds a member with a specific role |
| TEST-1112 | 269 | it | rejects adding the same member twice to the same team |
| TEST-1113 | 278 | it | updates a member's role in the team |
| TEST-1114 | 289 | it | allows team lead to add members to their own team |
| TEST-1115 | 306 | it | removes a member and clears lead if removed member was the lead |
| TEST-1116 | 334 | it | grants operational permission (CHECK_IN_OPERATOR) to a member |
| TEST-1117 | 354 | it | rejects duplicate active staff assignment for the same permission |
| TEST-1118 | 363 | it | enforces event-scoped check-in authorization: volunteer is authorized for Event A but NOT Event B |
| TEST-1119 | 377 | it | revokes staff permission and immediately cuts off attendance access on server |
| TEST-1120 | 407 | it | archives team and automatically revokes active operational assignments tied to it |
| TEST-1121 | 449 | it | returns member's active teams and duties for /my-event-teams |
| TEST-1122 | 454 | it | calculates accurate team stats for event dashboard |
| TEST-1123 | 462 | it | lists eligible university members with search support |

## apps/api/test/modules/template.engine.security.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1124 | 5 | it | encodes standard script tags in variables |
| TEST-1125 | 15 | it | neutralizes HTML event-handler attributes in variables |
| TEST-1126 | 25 | it | neutralizes SVG onload event handlers in variables |
| TEST-1127 | 34 | it | neutralizes malformed nested tags |
| TEST-1128 | 43 | it | escapes double ampersands and prevents entity decoding bypass |
| TEST-1129 | 51 | it | validates URLs and rejects dangerous schemes (javascript:, data:, vbscript:) |
| TEST-1130 | 62 | it | sanitizes dangerous URLs to null while preserving safe relative and https URLs |
| TEST-1131 | 70 | it | renders non-string variable primitives safely |
| TEST-1132 | 79 | it | replaces missing variables with empty string |

## apps/api/test/modules/ticket.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1133 | 143 | it | signs and successfully validates an authentic ticket credential |
| TEST-1134 | 171 | it | rejects a tampered QR payload |
| TEST-1135 | 191 | it | rejects credential signed with a different key |
| TEST-1136 | 207 | it | generates scannable QR SVG and data URL |
| TEST-1137 | 266 | it | issues an active ticket for a confirmed registration |
| TEST-1138 | 282 | it | idempotently returns existing active ticket if issueTicketInTx is repeated |
| TEST-1139 | 293 | it | refuses to issue ticket for a WAITLISTED registration |
| TEST-1140 | 301 | it | allows student to retrieve their own tickets via getMine |
| TEST-1141 | 310 | it | allows student to retrieve full ticket details with signed payload |
| TEST-1142 | 324 | it | denies access to ticket when requested by another student |
| TEST-1143 | 333 | it | allows event organizer to inspect ticket detail |
| TEST-1144 | 342 | it | provides organizer ticket list and aggregate statistics |
| TEST-1145 | 356 | it | cancels active ticket when cancelTicketForRegistrationInTx is invoked |

## apps/api/test/modules/ticket_and_waitlist.concurrency.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1146 | 144 | it | Scenario A: Last seat with active offer prevents new direct registration |
| TEST-1147 | 204 | it | Scenario B: Concurrent waitlist acceptance results in exactly one confirmation & ticket |
| TEST-1148 | 270 | it | Scenario C: Two simultaneous cancellations cleanly promote next waiting students |
| TEST-1149 | 332 | it | Scenario D: Offer expiration versus acceptance race has exactly one valid terminal outcome |
| TEST-1150 | 394 | it | Scenario E: Ticket issuance race creates only one active ticket |
| TEST-1151 | 442 | it | Scenario F: Two forms sharing event global capacity strictly respect the global limit |
| TEST-1152 | 499 | it | Scenario G: Cancelled registration does not retain active ticket after backfill |
| TEST-1153 | 547 | it | Scenario H: Concurrent waitlist joining creates unique, sequential FIFO positions |

## apps/api/test/modules/university.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1154 | 212 | it | returns only the authenticated caller's memberships and safe caller identity |
| TEST-1155 | 228 | it | switches only the current authenticated session with compare-and-set tenant isolation |
| TEST-1156 | 254 | it | enforces directory.read and masks phone/email until pii.read is granted |
| TEST-1157 | 295 | it | uses active-university calendar data with inclusive multi-day overlap |
| TEST-1158 | 311 | it | requires a matching T2 confirmation and records a durable invitation without exposing its token |

## apps/api/test/modules/venue.concurrency.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1159 | 51 | it | DATABASE INVARIANT: GiST exclusion constraint strictly rejects overlapping CONFIRMED bookings |
| TEST-1160 | 108 | it | APPLICATION INVARIANT: Row lock and revalidation prevents double confirmation in simultaneous tx |

## apps/api/test/modules/venue.routes.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1161 | 60 | it | GET /api/venues - returns venues and aggregated KPI metrics |
| TEST-1162 | 73 | it | GET /api/venues - filters by venueType and search query |
| TEST-1163 | 84 | it | GET /api/venues/:id - returns detailed venue specs and facilities |
| TEST-1164 | 97 | it | GET /api/venues/:id - returns 404 for invalid venue ID |
| TEST-1165 | 108 | it | POST /api/venues - non-admin cannot create venue (403/Forbidden) |
| TEST-1166 | 123 | it | POST /api/venues - admin can create a new venue with facilities |
| TEST-1167 | 147 | it | PATCH /api/venues/:id - admin can update venue capacity and facilities |
| TEST-1168 | 163 | it | GET /api/venues/:id/availability - checks open slot availability |
| TEST-1169 | 176 | it | POST /api/venues/:id/alternatives - returns scored alternative spaces |
| TEST-1170 | 198 | it | POST /api/venue-bookings - organizer requests booking, creates PENDING and triggers governance workflow |
| TEST-1171 | 221 | it | GET /api/venue-bookings/:id - retrieves booking with governance approval steps |
| TEST-1172 | 233 | it | GET /api/venue-bookings - lists bookings filtered by user and status |
| TEST-1173 | 244 | it | POST /api/venue-bookings/:id/cancel - cancels booking and releases occupancy |
| TEST-1174 | 265 | it | POST /api/venues/:id/archive - admin archives created test venue safely |

## apps/api/test/modules/waitlist.service.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1175 | 203 | it | verifies event capacity is full and remainingCapacity is 0 |
| TEST-1176 | 210 | it | allows next eligible student (Student 2) to join waitlist and assigns position 1 |
| TEST-1177 | 229 | it | rejects duplicate waitlist entry for the same student (Student 2) |
| TEST-1178 | 238 | it | allows a subsequent student (Student 3) to join and assigns position 2 in FIFO order |
| TEST-1179 | 248 | it | allows a student to view their own waitlist entries via getMine |
| TEST-1180 | 322 | it | automatically offers the released seat to Student 2 when Student 1 cancels |
| TEST-1181 | 342 | it | protects the held seat: an external student cannot register directly while seat is held |
| TEST-1182 | 354 | it | promotes next student (Student 3) when Student 2 declines the offer |
| TEST-1183 | 372 | it | confirms registration and issues ticket when Student 3 accepts the offer |
| TEST-1184 | 393 | it | provides organizer waitlist stats reflecting accepted and cancelled offers |

## apps/api/test/organization.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1185 | 192 | it | uses eventflow_runtime globally and eventflow_app for organization reads |
| TEST-1186 | 247 | it | resolves scoped names and identifiers without exposing foreign or private records |
| TEST-1187 | 328 | it | persists a T3 role assignment through the restricted transaction and refreshes authority |
| TEST-1188 | 388 | it | gates registered T3 role assignment and rejects forged confirmation |

## apps/api/test/post-event-reports.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1189 | 116 | it | enforces tenant isolation on event reports and settlements under restricted RLS |

## apps/api/test/post-event.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1190 | 172 | it | Cross-Tenant Isolation: Tenant B cannot view or mutate Tenant A templates or feedback forms |
| TEST-1191 | 218 | it | Database RLS Invariant: Child feedback_questions are partitioned per tenant |
| TEST-1192 | 234 | it | Security RBAC: Student cannot create certificate templates or manage feedback |
| TEST-1193 | 262 | it | Certificate Verification RLS: Tenant B cannot enumerate Tenant A certificates; verification capability resolves strictly the target credential |

## apps/api/test/proposal.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1194 | 296 | it | creates an authorized proposal and initial version snapshot under restricted RLS |
| TEST-1195 | 336 | it | updates proposal and creates version 2 atomically under restricted RLS |
| TEST-1196 | 360 | it | denies foreign tenant from reading or modifying proposals under PostgreSQL RLS |
| TEST-1197 | 382 | it | adds and isolates comments under restricted RLS (migration 0014) |
| TEST-1198 | 411 | it | prevents lost updates under concurrent edits via PostgreSQL row locking |
| TEST-1199 | 434 | it | enforces RLS on proposal_versions: rejects foreign author membership linkage (migration 0014) |
| TEST-1200 | 458 | it | enforces proposal_versions immutability: ordinary restricted role cannot modify committed versions |

## apps/api/test/registration.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1201 | 101 | it | uses eventflow_app with transaction-local tenant and membership context |
| TEST-1202 | 110 | it | denies unauthorized form management and foreign-tenant registration |
| TEST-1203 | 120 | it | serializes independent registration submissions and protects private answers |

## apps/api/test/restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1204 | 133 | it | uses the restricted runtime identity and scoped eventflow_app transactions |
| TEST-1205 | 157 | it | authenticates through password and OTP flows, revokes sessions, and switches memberships |
| TEST-1206 | 182 | it | persists scoped conversation, message, memory, quota, audit and notification data |
| TEST-1207 | 246 | it | executes AgentRuntime persistence and recovery discovery through restricted roles |
| TEST-1208 | 303 | it | fails closed across university boundaries |
| TEST-1209 | 330 | it | runs expired idempotency cleanup through the restricted worker role |
| TEST-1210 | 346 | it | enforces tenant quota and replays idempotent execution |

## apps/api/test/schedule.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1211 | 304 | it | manages multi-day schedule items under restricted PostgreSQL RLS |
| TEST-1212 | 371 | it | manages sessions and enforces capacity bounds under restricted RLS |
| TEST-1213 | 411 | it | links event dependencies with cycle prevention under restricted RLS |
| TEST-1214 | 451 | it | attaches documents with SSRF prevention under restricted RLS |
| TEST-1215 | 479 | it | enforces RLS on event_tag_assignments through migration 0013 |
| TEST-1216 | 511 | it | computes schedule conflicts under restricted RLS |

## apps/api/test/server.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1217 | 39 | it | initializes and exports configured express app and logger |
| TEST-1218 | 47 | it | createServer factory produces independent Express instances |
| TEST-1219 | 55 | it | rejects a runtime role that could bypass RLS |
| TEST-1220 | 63 | it | accepts a restricted non-bypass runtime role |
| TEST-1221 | 77 | it | GET /health returns 200 with service metadata, uptime, and memory usage |
| TEST-1222 | 91 | it | GET /health/ready returns 200 and database connected status |
| TEST-1223 | 100 | it | GET /api/v1/info returns 200 with API version and formatted example budget |
| TEST-1224 | 115 | it | echoes incoming x-correlation-id header on response headers and logs |
| TEST-1225 | 125 | it | accepts incoming x-request-id when x-correlation-id is omitted |
| TEST-1226 | 135 | it | generates a new UUID correlation ID when no tracing header is provided |
| TEST-1227 | 153 | it | returns CORS headers permitting configured web origins and credentials |
| TEST-1228 | 161 | it | handles OPTIONS preflight requests with allowed methods and headers |
| TEST-1229 | 180 | it | requires a configured strong cookie secret in production |
| TEST-1230 | 193 | it | parses cookies sent via Cookie header into req.cookies |
| TEST-1231 | 212 | it | does not accept session tokens from query strings |
| TEST-1232 | 229 | it | returns clean structured 404 JSON for unknown routes with correlation ID |
| TEST-1233 | 359 | it | formats PolicyDenialError (UNAUTHENTICATED) as 401 Unauthorized |
| TEST-1234 | 372 | it | formats PolicyDenialError (PERMISSION_DENIED) as 403 Forbidden |
| TEST-1235 | 386 | it | formats PolicyDenialError (CONFIRMATION_REQUIRED) as 428 Precondition Required |
| TEST-1236 | 396 | it | formats InvalidStateTransitionError as 422 Unprocessable Entity with allowed transitions |
| TEST-1237 | 408 | it | formats ConfirmationExpiredError as 410 Gone |
| TEST-1238 | 417 | it | formats ConfirmationNotFoundError as 404 Not Found |
| TEST-1239 | 425 | it | formats ConfirmationAlreadyDecidedError as 409 Conflict |
| TEST-1240 | 433 | it | formats ConfirmationPayloadTamperedError as 400 Bad Request |
| TEST-1241 | 441 | it | formats IdempotencyConflictError as 409 Conflict with idempotencyKey |
| TEST-1242 | 450 | it | formats ToolNotFoundError as 404 Not Found |
| TEST-1243 | 458 | it | formats ToolInputValidationError as 400 Bad Request with field details |
| TEST-1244 | 467 | it | formats ToolConfirmationRequiredError as 428 Precondition Required |
| TEST-1245 | 478 | it | formats standard ZodError as 400 Bad Request with validation issues |
| TEST-1246 | 487 | it | formats express body parsing syntax error as 400 INVALID_JSON_BODY |
| TEST-1247 | 498 | it | formats unexpected errors as 500 INTERNAL_SERVER_ERROR preserving correlation ID |

## apps/api/test/specialists/mod01-02.tools.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1248 | 9 | it | registers exactly nine unique Admin tools, idempotently |
| TEST-1249 | 24 | it | preserves risk tiers, permissions and self-service scope |
| TEST-1250 | 36 | it | rejects caller identity overrides and malformed protected inputs |
| TEST-1251 | 48 | it | omits contact data from AI directory output even if the domain permits PII |

## apps/api/test/specialists/specialist.registry.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1252 | 24 | it | registers exactly nine canonical specialists |
| TEST-1253 | 35 | it | maps each specialist to its exact owned modules |
| TEST-1254 | 54 | it | passes runtime Zod schema validation for all registered configs |
| TEST-1255 | 64 | it | provides immutable configuration objects |
| TEST-1256 | 78 | it | throws a descriptive error when looking up an unknown specialist ID |
| TEST-1257 | 85 | it | correctly identifies existing vs non-existing specialists with has() |
| TEST-1258 | 93 | it | generates effective system instructions combining shared foundation and domain rules |
| TEST-1259 | 103 | it | produces lightweight summaries for IntentRouter (Prompt 44) |
| TEST-1260 | 122 | it | allows instantiation of standalone SpecialistRegistry instances |

## apps/api/test/specialists/specialist.security.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1261 | 11 | it | enforces universal shared invariants across all 9 specialists |
| TEST-1262 | 27 | it | enforces admin anti-backdoor invariant |
| TEST-1263 | 36 | it | enforces finance currency and spending approval invariants |
| TEST-1264 | 44 | it | enforces governance Rule D6 human approval invariant |
| TEST-1265 | 51 | it | enforces logistics non-overlapping and capacity invariants |
| TEST-1266 | 58 | it | enforces audience privacy and broadcast confirmation invariants |
| TEST-1267 | 65 | it | integrates specialist declarations and instructions with MockLlmGateway |

## apps/api/test/specialists/specialist.tool-resolver.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1268 | 10 | it | resolves registered tools and segregates missing planned tools (Fail-Closed) |
| TEST-1269 | 69 | it | handles empty tool allowlists without errors |
| TEST-1270 | 87 | it | integrates seamlessly with specialistRegistry.resolveTools() |

## apps/api/test/task.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1271 | 233 | it | Organizer A creates task in Tenant A under restricted runtime |
| TEST-1272 | 245 | it | Cross-Tenant Isolation: Organizer B cannot view or update Tenant A task |
| TEST-1273 | 263 | it | Cross-Tenant Member Validation: Cannot assign Tenant B member to Tenant A task |
| TEST-1274 | 277 | it | Cross-Tenant Dependency Denial: Cannot make Tenant A task depend on Tenant B task |
| TEST-1275 | 289 | it | Assigned Volunteer Can Update Permitted Own Task under RLS |

## apps/api/test/team.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1276 | 210 | it | Organizer A creates an organizing team in Tenant A |
| TEST-1277 | 219 | it | Cross-Tenant Isolation: Organizer B cannot view or modify Tenant A team |
| TEST-1278 | 230 | it | Cross-Tenant Member Validation: Cannot add Tenant B member to Tenant A team |
| TEST-1279 | 239 | it | Operational Duty Grant: Grants staff permission under tenant context |
| TEST-1280 | 251 | it | Cross-Tenant Duty Grant: Organizer B cannot grant duty on Tenant A event |

## apps/api/test/ticket_and_waitlist.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1281 | 333 | it | permits tenant A user to access their own ticket under restricted runtime |
| TEST-1282 | 339 | it | denies foreign tenant B user access to tenant A ticket |
| TEST-1283 | 345 | it | denies foreign tenant B organizer access to tenant A ticket list |
| TEST-1284 | 351 | it | denies foreign tenant B organizer access to tenant A waitlist queue |
| TEST-1285 | 357 | it | denies foreign tenant B user access to tenant A waitlist entry |
| TEST-1286 | 363 | it | denies cross-tenant waitlist offer acceptance |
| TEST-1287 | 369 | it | verifies child-table RLS: direct query as restricted user on foreign ticket returns zero rows |

## apps/api/test/tools/mod01-02.tools.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1288 | 582 | it | registers exactly nine unique Module 01/02 Admin tools idempotently |
| TEST-1289 | 609 | it | verifies accurate risk tiers and authorization gates for all nine tools |
| TEST-1290 | 654 | it | returns model-safe caller identity and strictly excludes PII and internal UUIDs |
| TEST-1291 | 694 | it | rejects injected parameters and forged user identities via strict input schema |
| TEST-1292 | 707 | it | returns active university identity for foreign university member |
| TEST-1293 | 725 | it | lists all active memberships belonging strictly to verified caller across universities |
| TEST-1294 | 752 | it | rejects attempts to pass arguments or query other members' memberships |
| TEST-1295 | 768 | it | switches active session by targetMembershipId UUID |
| TEST-1296 | 795 | it | switches active session by human-readable university entity reference |
| TEST-1297 | 817 | it | rejects switch attempt to a university where caller has no active membership |
| TEST-1298 | 830 | it | rejects malformed switch input (providing both targetMembershipId and university) |
| TEST-1299 | 849 | it | searches campus directory and strictly masks contact details (email, phone) in model output |
| TEST-1300 | 875 | it | filters directory search by resolved department reference |
| TEST-1301 | 892 | it | rejects caller without directory.read permission |
| TEST-1302 | 903 | it | enforces cross-tenant directory isolation (Univ A caller cannot find Univ B scholar) |
| TEST-1303 | 922 | it | reads active university calendar events for December 2026 in local timezone |
| TEST-1304 | 945 | it | filters calendar events by eventTypes (e.g. EXAM only) |
| TEST-1305 | 966 | it | enforces cross-tenant calendar isolation (Univ A caller cannot see Univ B calendar) |
| TEST-1306 | 983 | it | rejects invalid date input formats |
| TEST-1307 | 999 | it | lists active clubs in caller's university with stable ordering |
| TEST-1308 | 1014 | it | filters clubs by department reference |
| TEST-1309 | 1029 | it | enforces cross-tenant club isolation (Univ A cannot see Univ B clubs) |
| TEST-1310 | 1042 | it | retrieves single club detail by exact UUID and slug |
| TEST-1311 | 1067 | it | returns NOT_FOUND resolution for foreign university club (fails closed) |
| TEST-1312 | 1080 | it | rejects caller without club.read permission |
| TEST-1313 | 1115 | it | requires user.invite permission and rejects unauthorized student |
| TEST-1314 | 1125 | it | pauses execution with CONFIRMATION_REQUIRED and persists canonical confirmation |
| TEST-1315 | 1213 | it | human rejection prevents invitation and outbox creation |
| TEST-1316 | 1264 | it | requires role.assign permission and rejects unauthorized student |
| TEST-1317 | 1278 | it | pauses execution with CONFIRMATION_REQUIRED without mutating database |
| TEST-1318 | 1351 | it | prevents privilege escalation: rejects assigning global SUPERADMIN role |
| TEST-1319 | 1368 | it | prevents privilege escalation: rejects assigning cross-university target membership |
| TEST-1320 | 1391 | it | resolves entities by UUID, slug, code, and case-insensitive name |
| TEST-1321 | 1420 | it | detects ambiguous candidates and returns AMBIGUOUS status without guessing |
| TEST-1322 | 1449 | it | returns NOT_FOUND for unknown or non-existent entity |
| TEST-1323 | 1464 | it | fails closed on missing required arguments and malformed types |
| TEST-1324 | 1484 | it | neutralizes prompt-injection attempts and SQL injection payloads |
| TEST-1325 | 1508 | it | verifies scoped database operations run with transaction-local context |

## apps/api/test/tools/mod03-events.tools.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1326 | 478 | it | registers all nine Module 03 canonical tools under specialist 'planner' |
| TEST-1327 | 505 | it | search_events: filters events by query, category, and enforces tenant isolation |
| TEST-1328 | 532 | it | search_events: resolves entity references for club and category |
| TEST-1329 | 550 | it | get_event: looks up event by UUID, slug, and title |
| TEST-1330 | 579 | it | get_event: throws EventNotFoundError for non-existent event |
| TEST-1331 | 593 | it | create_event: creates event draft with entity reference resolution and enforces DRAFT status |
| TEST-1332 | 624 | it | create_event: rejects end time before start time |
| TEST-1333 | 642 | it | create_event: denies unauthorized student caller without event.create permission |
| TEST-1334 | 664 | it | update_event: updates draft event details and respects locked fields on approved events |
| TEST-1335 | 697 | it | add_schedule_item: adds agenda item within event dates and rejects items outside boundaries |
| TEST-1336 | 740 | it | add_event_session: creates session with speakers and enforces capacity constraint |
| TEST-1337 | 788 | it | attach_event_document: attaches document with external URL |
| TEST-1338 | 811 | it | publish_event: preflight rejects DRAFT event with EventValidationError |
| TEST-1339 | 827 | it | publish_event: generates T2 confirmation card for APPROVED event and executes upon confirmation |
| TEST-1340 | 878 | it | cancel_or_postpone_event: generates T3 confirmation card for cancellation and cancels event after approval |
| TEST-1341 | 941 | it | cancel_or_postpone_event: generates T3 confirmation for postponement, verifies zero mutation before approval, and updates dates upon approval |
| TEST-1342 | 1033 | it | cancel_or_postpone_event: rejection prevents mutations and leaves event status unchanged |

## apps/api/test/tools/mod13-memory.security.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1343 | 237 | it | prevents User B from deleting User A's personal memory by memoryId |
| TEST-1344 | 261 | it | prevents User B from deleting User A's memory by memoryKey |
| TEST-1345 | 284 | it | allows User Peer A to save the same key without mutating User A's memory |
| TEST-1346 | 319 | it | prevents User in Univ B from deleting User in Univ A's memory |
| TEST-1347 | 346 | it | hides EVENT-scoped memory existence from forget_fact |
| TEST-1348 | 373 | it | rejects forget_fact with scope_denied when targeting a TENANT-scoped memory |
| TEST-1349 | 399 | it | ensures remember_fact strictly saves to USER scope regardless of caller input |
| TEST-1350 | 424 | it | rejects remember_fact when caller has a suspended membership |
| TEST-1351 | 433 | it | rejects forget_fact when caller has a suspended membership |
| TEST-1352 | 447 | it | simulates LLM proposing remember_fact tool call and executes it via toolRegistry |
| TEST-1353 | 505 | it | simulates LLM proposing forget_fact tool call and executes it via toolRegistry |

## apps/api/test/tools/mod13-memory.tools.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1354 | 87 | it | registers remember_fact and forget_fact in ToolRegistry singleton |
| TEST-1355 | 92 | it | verifies remember_fact metadata: T1 risk tier, self-scope, admin specialist |
| TEST-1356 | 111 | it | verifies forget_fact metadata: T1 risk tier, self-scope, admin specialist |
| TEST-1357 | 130 | it | includes memory tools and personal_memory capability in admin specialist config |
| TEST-1358 | 137 | it | resolves memory tools into admin effective tools via resolveSpecialistTools |
| TEST-1359 | 163 | it | creates a new USER memory record with created operation status |
| TEST-1360 | 189 | it | updates existing memory record when saving same key, returning updated status |
| TEST-1361 | 216 | it | stores expiresAt when a future expiration timestamp is provided |
| TEST-1362 | 234 | it | records conversation message source provenance when sourceMessageId is provided |
| TEST-1363 | 274 | it | executes remember_fact successfully through toolRegistry.executeDirect via PolicyEngine |
| TEST-1364 | 290 | it | rejects invalid input via RememberFactInputSchema validation |
| TEST-1365 | 332 | it | deletes personal memory by exact memoryId |
| TEST-1366 | 358 | it | deletes personal memory by unambiguous memoryKey |
| TEST-1367 | 383 | it | returns not_found gracefully without throwing when memoryId does not exist |
| TEST-1368 | 395 | it | returns not_found gracefully when memoryKey does not match any personal memory |
| TEST-1369 | 406 | it | returns ambiguous safely when multiple memories match the same key |
| TEST-1370 | 447 | it | executes forget_fact successfully through toolRegistry.executeDirect via PolicyEngine |
| TEST-1371 | 467 | it | rejects invalid input via ForgetFactInputSchema when neither id nor key is provided |

## apps/api/test/tools/reasoning-benchmarks.tool.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1372 | 233 | it | is registered in ToolRegistry with canonical T0 metadata and planner specialist |
| TEST-1373 | 246 | it | validates well-formed input and rejects invalid search date boundaries |
| TEST-1374 | 268 | it | resolves campus and department entity references via EntityResolver |
| TEST-1375 | 288 | it | executes successfully for authorized caller and returns compact structured benchmark matrix |
| TEST-1376 | 312 | it | denies execution when caller lacks event.read permission |

## apps/api/test/tools/reasoning-feasibility.tool.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1377 | 199 | it | is registered in ToolRegistry with canonical T0 metadata and planner specialist |
| TEST-1378 | 212 | it | validates well-formed input and rejects invalid search horizons |
| TEST-1379 | 235 | it | resolves campus, department and preferredVenue entity references via EntityResolver |
| TEST-1380 | 257 | it | executes successfully for authorized caller and returns compact structured matrix |
| TEST-1381 | 279 | it | denies execution when caller lacks event.read permission |

## apps/api/test/university.restricted-runtime.acceptance.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1382 | 217 | it | uses eventflow_runtime/eventflow_auth globally and eventflow_app for secure university identity reads |
| TEST-1383 | 308 | it | switches only the authenticated session and does not carry University A permissions into University B |
| TEST-1384 | 333 | it | creates a T2-authorized invitation through the restricted runtime and queues, rather than claims, delivery |
| TEST-1385 | 394 | it | executes the registered T2 invitation only after a matching human confirmation |

## apps/web/test/attendance/attendance-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1386 | 156 | it | renders inactive camera placeholder and Start Camera control |
| TEST-1387 | 164 | it | renders operator header, quick stats bar, session selector, and tabs |
| TEST-1388 | 180 | it | switches to Manual Code Fallback tab and performs ticket verification |
| TEST-1389 | 212 | it | renders live metrics, session breakdown, recent check-ins feed, and roster table |

## apps/web/test/auth/auth-context.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1390 | 26 | it | initializes as unauthenticated when no active cookie session exists |
| TEST-1391 | 44 | it | restores authenticated session on mount if getMe succeeds |
| TEST-1392 | 79 | it | transitions to authenticated state on login and resets to unauthenticated on logout |

## apps/web/test/auth/client.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1393 | 9 | it | calls POST /api/auth/login with credentials and receives session payload |
| TEST-1394 | 58 | it | throws AuthApiError with safe code and message on 401 INVALID_CREDENTIALS |
| TEST-1395 | 81 | it | calls POST /api/auth/otp/request and returns expiry information |
| TEST-1396 | 100 | it | calls POST /api/auth/otp/verify and validates token |
| TEST-1397 | 136 | it | calls POST /api/auth/logout to invalidate server session |

## apps/web/test/auth/login-page.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1398 | 30 | it | renders email and password inputs with proper labels |
| TEST-1399 | 40 | it | toggles password visibility when show/hide button is clicked |
| TEST-1400 | 57 | it | displays inline validation errors for invalid email and missing password |
| TEST-1401 | 73 | it | renders request state initially and handles 6-digit code entry |
| TEST-1402 | 105 | it | lists all predefined university roles |
| TEST-1403 | 116 | it | renders demo switcher trigger button in development mode |

## apps/web/test/budget/budget-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1404 | 233 | it | EventBudgetPage: renders budget KPI strip and category allocations |
| TEST-1405 | 254 | it | EventBudgetPage: opens Add Category modal and submits new category |
| TEST-1406 | 284 | it | EventBudgetRevisionsPage: renders revisions and allows Finance Officer to review |
| TEST-1407 | 312 | it | EventBudgetHistoryPage: renders chronological financial audit trail |
| TEST-1408 | 324 | it | UniversityBudgetsPage: renders aggregate institutional stats and event budget index |

## apps/web/test/calendar/calendar-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1409 | 183 | it | renders scope options, view mode buttons, and calendar controls |
| TEST-1410 | 204 | it | renders source filter chips with visual accents |
| TEST-1411 | 215 | it | switches to Agenda view cleanly |
| TEST-1412 | 229 | it | opens and runs the date conflict checker modal |
| TEST-1413 | 252 | it | renders academic calendar header and metric cards with rich accents |
| TEST-1414 | 265 | it | renders academic events table and Add Academic Date button for admins |

## apps/web/test/cards/confirmation-card.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1415 | 49 | it | renders T2 confirmation card with header, summary, and consequences |
| TEST-1416 | 71 | it | renders T3 high-impact card with critical badge and role requirement |
| TEST-1417 | 94 | it | formats countdown timer properly and detects expiration |
| TEST-1418 | 107 | it | renders already EXPIRED confirmation without action buttons |
| TEST-1419 | 122 | it | renders already CONFIRMED status banner without action buttons |
| TEST-1420 | 136 | it | renders already REJECTED status banner without action buttons |
| TEST-1421 | 149 | it | submits CONFIRM decision and updates card to CONFIRMED on success |
| TEST-1422 | 202 | it | submits REJECT decision and updates card to REJECTED on success |
| TEST-1423 | 254 | it | displays error message when decision API returns an error |
| TEST-1424 | 269 | it | transitions to EXPIRED when backend responds with 410 CONFIRMATION_EXPIRED |

## apps/web/test/cards/confirmation-client.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1425 | 16 | it | submits a CONFIRM decision to POST /api/confirmations/:token/decide |
| TEST-1426 | 59 | it | submits a REJECT decision to POST /api/confirmations/:token/decide |
| TEST-1427 | 96 | it | throws ConfirmationApiError on missing or blank token |
| TEST-1428 | 109 | it | maps 410 response to CONFIRMATION_EXPIRED error |
| TEST-1429 | 132 | it | maps 409 response to CONFIRMATION_ALREADY_DECIDED error |
| TEST-1430 | 154 | it | maps network rejection to NETWORK_ERROR with status 0 |

## apps/web/test/cards/generative-cards.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1431 | 11 | it | normalizes and validates all 6 supported card types |
| TEST-1432 | 78 | it | safely rejects malformed payloads and unknown card types |
| TEST-1433 | 100 | it | formats integer paise values accurately in Indian Rupees without float distortion |
| TEST-1434 | 109 | it | renders OptionComparisonCard and handles local option selection |
| TEST-1435 | 136 | it | renders BudgetTableCard with exact paise currency formatting |
| TEST-1436 | 158 | it | renders TicketQrCard with attendee and ticketCode |
| TEST-1437 | 177 | it | renders ApprovalDecisionCard with server-authoritative status and policy gate |
| TEST-1438 | 197 | it | renders LeaderboardCard respecting published vs draft status |
| TEST-1439 | 217 | it | renders GenerativeCardFallback when payload is malformed or unsupported |
| TEST-1440 | 224 | it | integrates into MessageBubble below markdown content |

## apps/web/test/chat/active-context-sync.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1441 | 82 | it | updates activeEvent state when window receives eventflow:context_update |

## apps/web/test/chat/chat-shell.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1442 | 61 | it | renders branding, New chat CTA, search input, and profile |
| TEST-1443 | 93 | it | highlights the active conversation matching current params |
| TEST-1444 | 123 | it | renders user initials, display name, and role badge |
| TEST-1445 | 135 | it | renders slide-over modal drawer when isOpen is true and closes on Escape |
| TEST-1446 | 154 | it | renders empty workspace heading and start actions |

## apps/web/test/chat/chat-thread.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1447 | 47 | it | renders ChatThreadSkeleton during initial load |
| TEST-1448 | 60 | it | renders empty conversation state when no messages exist |
| TEST-1449 | 77 | it | renders real conversation messages with user and assistant turns |
| TEST-1450 | 109 | it | renders error state with retry action on fetch failure |
| TEST-1451 | 123 | it | clears messages immediately when conversationId changes (Critical Context Rule) |

## apps/web/test/chat/code-block.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1452 | 11 | it | renders language label and monospaced code content |
| TEST-1453 | 20 | it | copies code to clipboard on button click and provides visual feedback |

## apps/web/test/chat/context-client.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1454 | 12 | it | calls POST /api/auth/switch-membership and returns new active context |
| TEST-1455 | 50 | it | calls GET /api/conversations/context/events and returns university events |
| TEST-1456 | 84 | it | calls PATCH /api/conversations/:id/context to set or clear event context |
| TEST-1457 | 123 | it | throws typed ContextApiError on server failure |

## apps/web/test/chat/context-header-bar.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1458 | 138 | it | renders ContextHeaderBar with active university and event selectors |
| TEST-1459 | 148 | it | calls onOpenMobileSidebar when mobile menu button is clicked |
| TEST-1460 | 160 | it | switches university membership via UniversitySwitcher |
| TEST-1461 | 194 | it | selects and clears event context via ActiveEventSelector |
| TEST-1462 | 231 | it | renders role badges with accessible formatting and multi-role indicators |

## apps/web/test/chat/conversations-client.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1463 | 12 | it | calls GET /api/conversations with query parameters and returns conversation list |
| TEST-1464 | 56 | it | calls POST /api/conversations and creates a new conversation thread |
| TEST-1465 | 95 | it | throws ConversationApiError on failure |

## apps/web/test/chat/files-client.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1466 | 10 | it | successfully uploads a file with FormData and bearer token |
| TEST-1467 | 49 | it | appends isPublic query parameter when isPublic is true |
| TEST-1468 | 63 | it | throws FileApiError with parsed server error details on failure |
| TEST-1469 | 88 | it | requests temporary signed capability URL with expiration parameter |
| TEST-1470 | 118 | it | throws FileApiError when access is denied (403) |
| TEST-1471 | 139 | it | formats relative URL with capability token query string |
| TEST-1472 | 144 | it | formats relative URL without token when none provided |
| TEST-1473 | 151 | it | obtains signed capability URL, fetches blob and triggers browser download anchor |

## apps/web/test/chat/interactive-preview-slider.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1474 | 9 | it | renders the interactive preview ribbon header and controls |
| TEST-1475 | 19 | it | renders every registered preview scenario pill |
| TEST-1476 | 28 | it | calls onSelectScenario with the corresponding scenario ID when a pill is clicked |
| TEST-1477 | 45 | it | creates valid OptionComparisonCard payload on 'comparison' scenario |
| TEST-1478 | 51 | it | creates valid BudgetTableCard payload on 'budget' scenario |
| TEST-1479 | 57 | it | creates valid TicketQrCard payload on 'ticket' scenario |
| TEST-1480 | 63 | it | creates valid ApprovalDecisionCard payload on 'approval' scenario |
| TEST-1481 | 69 | it | creates valid ConfirmationCard payload on 'confirmation' scenario |
| TEST-1482 | 75 | it | creates valid LeaderboardCard payload on 'leaderboard' scenario |
| TEST-1483 | 81 | it | creates valid AgentPlanTracker on 'plan' scenario |
| TEST-1484 | 87 | it | creates valid ThoughtTraceAccordion on 'trace' scenario |

## apps/web/test/chat/markdown.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1485 | 7 | it | renders headings, paragraphs, bold, italic, and inline code |
| TEST-1486 | 18 | it | renders GFM data tables with accessible headers and cells |
| TEST-1487 | 36 | it | renders task lists with checkboxes |
| TEST-1488 | 48 | it | renders blockquotes and horizontal rules |
| TEST-1489 | 58 | it | sanitizes unsafe link schemes like javascript: to prevent XSS |

## apps/web/test/chat/message-bubble.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1490 | 61 | it | renders USER message in right-aligned bubble with user content and time |
| TEST-1491 | 73 | it | renders AGENT message directly on canvas with EF brand icon and Markdown |
| TEST-1492 | 88 | it | renders reply-to quote and triggers scroll targeting on click |
| TEST-1493 | 109 | it | renders file attachment preview with metadata and authorized download button (Prompt 39) |
| TEST-1494 | 133 | it | renders SYSTEM message as a subdued centered notice |
| TEST-1495 | 140 | it | strictly suppresses raw internal TOOL messages (Rule 14 & Section 6) |
| TEST-1496 | 151 | it | shows graceful fallback when reply-to message is not in loaded thread |

## apps/web/test/chat/messages-client.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1497 | 12 | it | fetches conversation messages in chronological order via GET /api/conversations/:id/messages |
| TEST-1498 | 64 | it | throws typed MessageApiError on 404 or 403 error |

## apps/web/test/chat/notifications.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1499 | 49 | it | fetches notification list from GET /api/notifications |
| TEST-1500 | 84 | it | marks single notification as read via PATCH /api/notifications/:id/read |
| TEST-1501 | 102 | it | marks all notifications as read via POST /api/notifications/read-all |
| TEST-1502 | 117 | it | throws NotificationApiError on 500 error |
| TEST-1503 | 149 | it | renders bell icon and badge with unread count |
| TEST-1504 | 165 | it | does not render unread count badge when unreadCount is 0 |
| TEST-1505 | 177 | it | displays 99+ when unreadCount exceeds 99 |
| TEST-1506 | 227 | it | renders list of notifications with type badges and unread indicator |
| TEST-1507 | 257 | it | renders empty state when there are no notifications |
| TEST-1508 | 276 | it | calls onMarkAllAsRead when Mark all as read button is clicked |
| TEST-1509 | 297 | it | closes when the close button is clicked or Escape key is pressed |

## apps/web/test/chat/prompt-composer.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1510 | 57 | it | renders composer with placeholder and disabled send button when empty |
| TEST-1511 | 69 | it | contextualizes placeholder with activeEventTitle when provided |
| TEST-1512 | 77 | it | enables send button when text is typed and submits on click |
| TEST-1513 | 102 | it | submits on Enter key when not shiftKey |
| TEST-1514 | 120 | it | does not submit on Shift+Enter (allows multiline typing) |
| TEST-1515 | 132 | it | does not submit during IME composition |
| TEST-1516 | 149 | it | preserves draft text on submission failure |
| TEST-1517 | 166 | it | renders role-aware starter chips for the authenticated Organizer role |
| TEST-1518 | 175 | it | populates textarea when clicking a starter chip without auto-sending |
| TEST-1519 | 187 | it | renders stop generation button when isGenerating is true |
| TEST-1520 | 199 | it | stages file attachments and allows removing them |
| TEST-1521 | 227 | it | rejects files exceeding 10MB or 0 bytes with validation error |
| TEST-1522 | 243 | it | formats byte sizes correctly |
| TEST-1523 | 249 | it | validates file attachments against size and mime constraints |
| TEST-1524 | 262 | it | generates role-appropriate suggestions for various roles |

## apps/web/test/chat/run-inspector.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1525 | 139 | it | validates required parameters before fetch |
| TEST-1526 | 148 | it | fetches run inspection DTO successfully |
| TEST-1527 | 172 | it | handles 403 Forbidden properly with error envelope |
| TEST-1528 | 188 | it | does not render when isOpen is false |
| TEST-1529 | 200 | it | renders drawer and displays run metrics and tools when open |
| TEST-1530 | 230 | it | toggles expandable JSON accordion and supports copying |
| TEST-1531 | 263 | it | displays empty state when message has no associated run |
| TEST-1532 | 286 | it | calls onClose when close button is clicked |
| TEST-1533 | 316 | it | renders 'Inspect run' button for authorized administrator |
| TEST-1534 | 337 | it | hides 'Inspect run' button from ordinary student |

## apps/web/test/chat/sidebar-toggle.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1535 | 28 | it | renders with default expanded sidebar state and expands/collapses on click |
| TEST-1536 | 58 | it | handles mobile drawer open trigger |
| TEST-1537 | 75 | it | supports controlled overrides via props |

## apps/web/test/chat/sse-parser.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1538 | 5 | it | parses single standard SSE event with LF line endings |
| TEST-1539 | 16 | it | parses events with CRLF line endings |
| TEST-1540 | 27 | it | handles multi-line data blocks according to SSE specification |
| TEST-1541 | 37 | it | ignores heartbeat comments and empty lines |
| TEST-1542 | 47 | it | correctly handles arbitrary chunk boundary splits across feeds |
| TEST-1543 | 72 | it | parses multiple consecutive events in a single chunk |
| TEST-1544 | 86 | it | resets buffer on reset() |

## apps/web/test/chat/stream-events.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1545 | 13 | it | parses valid JSON string |
| TEST-1546 | 17 | it | returns null on malformed JSON without throwing |
| TEST-1547 | 24 | it | preserves safe event management prose |
| TEST-1548 | 29 | it | scrubs sensitive keywords like system_prompt, password, api_key |
| TEST-1549 | 36 | it | rejects raw JSON or code blocks |
| TEST-1550 | 43 | it | maps thought payload into safe PublicActivity item |
| TEST-1551 | 54 | it | sanitizes thoughts containing sensitive keywords |
| TEST-1552 | 64 | it | maps known tools to friendly labels |
| TEST-1553 | 76 | it | maps unknown tools safely without leaking inputs |
| TEST-1554 | 86 | it | handles failed tool executions |
| TEST-1555 | 97 | it | normalizes plan steps and statuses into PublicAgentPlan |
| TEST-1556 | 117 | it | uses the final server plan status after a failed attempt is recovered |
| TEST-1557 | 135 | it | validates and parses valid ConfirmationCard payload |
| TEST-1558 | 154 | it | returns null for malformed or missing card payload |

## apps/web/test/chat/use-conversations.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1559 | 78 | it | fetches and partitions conversations into pinned and recent groups |
| TEST-1560 | 122 | it | filters conversations locally by search query |
| TEST-1561 | 171 | it | toggles collapse state and toggles back |

## apps/web/test/chat/use-eventflow-chat.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1562 | 52 | it | loads initial authoritative messages on mount |
| TEST-1563 | 80 | it | adds optimistic user message immediately on sendMessage |
| TEST-1564 | 116 | it | streams SSE events, updates text deltas, plan, activities and completes |
| TEST-1565 | 170 | it | keeps a real confirmation pending and reconciles the optimistic user identifier |
| TEST-1566 | 191 | it | handles stopGeneration() by aborting stream without wiping partial content |
| TEST-1567 | 256 | it | clears state and aborts stream immediately when conversationId changes |

## apps/web/test/communication/communication-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1568 | 306 | it | renders announcements list with titles, priority badges, and audience tags |
| TEST-1569 | 322 | it | renders composer form and calculates audience preview |
| TEST-1570 | 353 | it | renders announcement details, audience, and delivery dashboard stats |
| TEST-1571 | 367 | it | renders personal notifications inbox with tabs and mark read action |
| TEST-1572 | 387 | it | loads and saves user notification preference toggles |

## apps/web/test/components/primitives.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1573 | 24 | it | renders primary button variant by default |
| TEST-1574 | 31 | it | renders secondary, outline, ghost, destructive, and accent variants |
| TEST-1575 | 45 | it | handles disabled and loading states cleanly |
| TEST-1576 | 58 | it | enforces aria-label and renders icon children |
| TEST-1577 | 71 | it | renders full card anatomy |
| TEST-1578 | 90 | it | renders standard and EventFlow risk tier badges (T0 to T3) |
| TEST-1579 | 106 | it | renders label, helper text, and input correctly |
| TEST-1580 | 119 | it | displays error message and sets aria-invalid when invalid |
| TEST-1581 | 134 | it | renders EmptyState with title and action |
| TEST-1582 | 146 | it | renders InlineAlert with accessible role |
| TEST-1583 | 156 | it | renders StatusLabel with dot indicator |
| TEST-1584 | 161 | it | renders SectionHeader with title and description |

## apps/web/test/design-system/tokens.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1585 | 9 | it | defines the exact anchor color palette from DESIGN.md |
| TEST-1586 | 18 | it | defines required semantic surfaces and text tokens in :root |
| TEST-1587 | 30 | it | enforces light-only architecture with no dark theme override block |
| TEST-1588 | 37 | it | defines spacing scale based on 4px grid |
| TEST-1589 | 45 | it | defines radius scale and motion tokens |
| TEST-1590 | 54 | it | verifies primitive components do not contain hardcoded hex values |

## apps/web/test/events/events-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1591 | 12 | it | renders DRAFT badge with correct label and semantic classes |
| TEST-1592 | 18 | it | renders APPROVED status with correct label |
| TEST-1593 | 23 | it | renders PUBLISHED / UPCOMING status with correct label |
| TEST-1594 | 28 | it | renders CANCELLED status with correct label |
| TEST-1595 | 35 | it | renders value, label, and trend indicator |
| TEST-1596 | 67 | it | renders event title, category, status, and manage link |
| TEST-1597 | 85 | it | renders search input, category select, and status chips |

## apps/web/test/events/workspace-and-agenda.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1598 | 51 | it | renders event title, category badge, and active Overview tab |
| TEST-1599 | 68 | it | highlights the active tab with semantic sage token |
| TEST-1600 | 82 | it | displays quick metadata chips for location, capacity, and organizing body |

## apps/web/test/expense/expense-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1601 | 235 | it | EventExpensesPage renders overview cards, requests tab, and allows switching to expenses tab |
| TEST-1602 | 262 | it | EventExpensesPage opens New Expense Request modal |
| TEST-1603 | 276 | it | ExpenseRequestDetailPage renders request details and action buttons |
| TEST-1604 | 288 | it | ExpenseDetailPage renders payee, payment mode, settlement details, and attached receipts |
| TEST-1605 | 300 | it | EventFinancialLedgerPage renders double-entry ledger entries and summary metrics |
| TEST-1606 | 313 | it | MyExpenseRequestsPage renders submitted requests in self-service portal |
| TEST-1607 | 324 | it | UniversityExpensesPage renders institutional expenses directory for finance officers |

## apps/web/test/governance/governance-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1608 | 14 | it | renders APPROVED status with Approved label |
| TEST-1609 | 19 | it | renders IN_REVIEW status with In Review label |
| TEST-1610 | 24 | it | renders CHANGES_REQUESTED status with Changes Requested label |
| TEST-1611 | 29 | it | renders REJECTED status with Rejected label |
| TEST-1612 | 34 | it | renders ESCALATED status with Escalated label |
| TEST-1613 | 39 | it | renders PENDING status with Pending label |
| TEST-1614 | 56 | it | renders all 6 KPI cards with correct numeric values |
| TEST-1615 | 67 | it | invokes onSelectFilter callback when a KPI card is clicked |
| TEST-1616 | 103 | it | renders steps, assigned authority, and recorded decisions |
| TEST-1617 | 112 | it | renders empty state message when steps array is empty |
| TEST-1618 | 119 | it | renders decision options and modal header |
| TEST-1619 | 139 | it | enforces substantive remarks when requesting revision |
| TEST-1620 | 169 | it | submits decision and triggers onDecisionSuccess callback |
| TEST-1621 | 225 | it | renders request rows with title, event, stage, and reviewer button |
| TEST-1622 | 234 | it | renders empty state when no requests are provided |

## apps/web/test/judging/judging-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1623 | 249 | it | renders Competition Landing Hub with overview metrics and actions |
| TEST-1624 | 257 | it | renders Rubrics Builder Workspace with criteria list |
| TEST-1625 | 266 | it | renders Judge Roster and workload progress |
| TEST-1626 | 275 | it | renders Project Submission Form |
| TEST-1627 | 283 | it | renders Submission Detail view with project links and files |
| TEST-1628 | 293 | it | renders Judging Panel submissions overview table |
| TEST-1629 | 302 | it | renders Evaluation Scoring workspace with interactive criteria |
| TEST-1630 | 312 | it | renders Official Results Leaderboard with podium and ranks |

## apps/web/test/live-ops/live-ops-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1631 | 326 | it | Scenario 1: Renders Event Readiness review workspace and blockers |
| TEST-1632 | 340 | it | Scenario 2: Renders Live Operations Command Center telemetry and active incidents |
| TEST-1633 | 356 | it | Scenario 3: Renders Operational Incidents list and filter chips |
| TEST-1634 | 369 | it | Scenario 4: Renders Incident Detail workspace and chronological audit timeline |
| TEST-1635 | 383 | it | Scenario 5: Renders Live Event Updates feed and broadcast controls |

## apps/web/test/post-event/post-event-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1636 | 226 | it | 1. renders Event Certificates page with metrics and issued list |
| TEST-1637 | 235 | it | 2. renders Event Feedback Builder page with questions and controls |
| TEST-1638 | 244 | it | 3. renders Participant Feedback Respond questionnaire |
| TEST-1639 | 253 | it | 4. renders Event Feedback Responses and Analytics dashboard with NPS score |
| TEST-1640 | 262 | it | 5. renders Institutional Certificate Templates page |
| TEST-1641 | 271 | it | 6. renders Student My Certificates portfolio |
| TEST-1642 | 281 | it | 7. renders Student Certificate Detail view |
| TEST-1643 | 290 | it | 8. renders Public Certificate Verification portal with official verified banner |

## apps/web/test/post-event/post-event-reports-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1644 | 262 | it | 1. renders EventPostEventHubPage with executive summary and key KPI cards |
| TEST-1645 | 279 | it | 2. renders EventAnalyticsPage with detailed attendance funnel and operations stats |
| TEST-1646 | 295 | it | 3. renders EventReportsPage with report list, versioning, and download PDF button |
| TEST-1647 | 305 | it | 4. renders EventFinancialReconciliationPage with financial summary, discrepancy checks, and settlement status |
| TEST-1648 | 318 | it | 5. renders UniversityPostEventHubPage with institutional post-event list and KPI metrics |

## apps/web/test/proposals/proposals-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1649 | 19 | it | renders DRAFT status with Draft label |
| TEST-1650 | 24 | it | renders SUBMITTED status with Submitted label |
| TEST-1651 | 29 | it | renders UNDER_REVIEW status with Under Review label |
| TEST-1652 | 34 | it | renders CHANGES_REQUESTED status with Changes Requested label |
| TEST-1653 | 39 | it | renders APPROVED status with Approved label |
| TEST-1654 | 44 | it | renders REJECTED status with Rejected label |
| TEST-1655 | 61 | it | renders KPI counts and labels |
| TEST-1656 | 75 | it | triggers onSelectStatus callback on click |
| TEST-1657 | 117 | it | renders completion percentage and checklist items |
| TEST-1658 | 126 | it | displays blocking issues banner and disables submit when not submittable |
| TEST-1659 | 165 | it | renders version numbers and commit summaries |
| TEST-1660 | 182 | it | renders modal with proposal title and confirmation inputs |
| TEST-1661 | 228 | it | renders proposal title, linked event, budget, and version |

## apps/web/test/public/public-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1662 | 75 | it | renders EventFlow brand, navigation links, and unauthenticated actions |
| TEST-1663 | 86 | it | enforces light-only navigation without obsolete theme toggles |
| TEST-1664 | 94 | it | renders platform description, links, operational status, and copyright |
| TEST-1665 | 108 | it | renders event title, category badge, host university, formatted date, and view details link |
| TEST-1666 | 119 | it | falls back to cultural banner for cultural categories when bannerUrl is missing |

## apps/web/test/reasoning/agent-plan.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1667 | 24 | it | normalizes step and plan statuses accurately |
| TEST-1668 | 41 | it | calculates plan progress ratio strictly based on authoritative COMPLETED steps |
| TEST-1669 | 70 | it | formats step and plan status labels with accessible representations |
| TEST-1670 | 85 | it | strictly filters sensitive keys and raw arguments from persisted message plans |
| TEST-1671 | 133 | it | applies incoming plan updates, merges steps, and rejects stale revisions |
| TEST-1672 | 221 | it | renders plan goal, overall status, and progress ratio (60%) |
| TEST-1673 | 236 | it | toggles checklist collapse and expansion via keyboard/click |
| TEST-1674 | 253 | it | renders empty plan state when steps array is empty |
| TEST-1675 | 265 | it | integrates into MessageBubble above message markdown and below ThoughtTrace |

## apps/web/test/reasoning/thought-trace.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1676 | 13 | it | formats millisecond durations cleanly |
| TEST-1677 | 20 | it | returns null for non-AGENT messages even if metadata contains trace data |
| TEST-1678 | 38 | it | transforms recognized tool names into safe human-readable activity labels |
| TEST-1679 | 68 | it | strictly censors sensitive keys, raw arguments, and hidden prompts |
| TEST-1680 | 141 | it | renders collapsed by default with trigger summary and duration |
| TEST-1681 | 158 | it | expands to show activity steps when clicked, and collapses on second click |
| TEST-1682 | 181 | it | integrates seamlessly into MessageBubble for AGENT turns |

## apps/web/test/registration/registration-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1683 | 35 | it | renders the persisted dynamic form and submits validated answers |
| TEST-1684 | 48 | it | shows only the signed-in participant's registration workspace records |
| TEST-1685 | 55 | it | restores persisted answers and keeps cancellation explicit |

## apps/web/test/resources/resources-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1686 | 22 | it | renders resource operational statuses accurately |
| TEST-1687 | 37 | it | renders resource booking statuses accurately |
| TEST-1688 | 65 | it | renders all 6 university inventory KPI cards with values |
| TEST-1689 | 83 | it | renders allocation breakdown labels and handles 0 units gracefully |
| TEST-1690 | 134 | it | renders specifications, model tag, allocation numbers, and triggers reservation modal callback |
| TEST-1691 | 179 | it | renders physical breakdown cards with precise inventory counts |
| TEST-1692 | 196 | it | handles search inputs, status switches, and view mode toggle |
| TEST-1693 | 256 | it | renders CheckoutDialog with remaining units to issue |
| TEST-1694 | 270 | it | renders CheckinDialog with pending return units and damage input |

## apps/web/test/smoke.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1695 | 4 | it | runs vitest successfully for web workspace |

## apps/web/test/tasks/tasks-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1696 | 240 | it | renders the 5-column Kanban board with KPI metrics strip and task card |
| TEST-1697 | 259 | it | opens Create Task modal when Create Task button is clicked |
| TEST-1698 | 271 | it | renders TaskDetailPage with checklists, comments, and action buttons |
| TEST-1699 | 288 | it | renders MyTasksPage with assigned tasks and active filters |

## apps/web/test/teams/teams-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1700 | 233 | it | renders Event Organizing Teams dashboard with KPI cards and team cards |
| TEST-1701 | 247 | it | renders Team Detail Roster page with member list and lead appointment |
| TEST-1702 | 261 | it | renders Event Staff & Duties workspace with operational permissions |
| TEST-1703 | 274 | it | renders My Event Teams page with operational scanner action button |

## apps/web/test/tickets/ticket-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1704 | 57 | it | renders MyTicketsPage with active ticket cards and filters |
| TEST-1705 | 73 | it | opens QR modal when Show QR Pass is clicked on a ticket card |
| TEST-1706 | 90 | it | renders TicketDetailPage with full ticket details, attendee and security badge |
| TEST-1707 | 108 | it | renders EventOrganizerTicketsPage with aggregate counts and inspection table |

## apps/web/test/venues/venues-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1708 | 15 | it | renders CONFIRMED status with Confirmed label |
| TEST-1709 | 20 | it | renders PENDING status with Pending Approval label |
| TEST-1710 | 25 | it | renders REJECTED status with Rejected label |
| TEST-1711 | 30 | it | renders CANCELLED status with Cancelled label |
| TEST-1712 | 44 | it | renders all 4 metric values and labels |
| TEST-1713 | 77 | it | renders venue details, code, capacity, and action buttons |
| TEST-1714 | 94 | it | fires filter callbacks on input changes |
| TEST-1715 | 151 | it | renders bookings rows and triggers cancel dialog |
| TEST-1716 | 165 | it | renders empty state when no bookings exist |
| TEST-1717 | 172 | it | validates minimum reason length and submits cancellation |
| TEST-1718 | 225 | it | renders alternative spaces and triggers selection |

## apps/web/test/waitlist/waitlist-pages.test.tsx


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1719 | 56 | it | renders WaitlistSeatOfferBanner with expiration and triggers accept |
| TEST-1720 | 80 | it | renders EventOrganizerWaitlistPage with metric counts and queue table |

## packages/db/test/db.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1721 | 10 | it | exports a singleton prisma instance |
| TEST-1722 | 17 | it | exports generated Prisma enums and models |
| TEST-1723 | 23 | it | exposes primary models on the prisma client instance |

## packages/db/test/rls.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1724 | 49 | it | accepts valid UUID strings |
| TEST-1725 | 56 | it | rejects invalid or non-UUID inputs |
| TEST-1726 | 64 | it | sets SET LOCAL app.university_id inside an interactive transaction |
| TEST-1727 | 73 | it | restores or isolates session state after transaction ends |
| TEST-1728 | 88 | it | propagates return value and errors from the callback |
| TEST-1729 | 105 | it | uses the restricted role to expose only the active university's direct records |
| TEST-1730 | 137 | it | fails closed without tenant context and rejects a cross-university insert |
| TEST-1731 | 170 | it | does not retain tenant context when pooled connections are reused |
| TEST-1732 | 192 | it | keeps USER memories private and EVENT memories bound to an explicit event context |
| TEST-1733 | 280 | it | permits a verified signed-file capability to read only its single file |

## packages/db/test/seed.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1734 | 20 | it | seeds 2 Universities for cross-tenant isolation testing |
| TEST-1735 | 33 | it | seeds 2 Campuses |
| TEST-1736 | 43 | it | seeds 3 Departments (CSE, ECE, MECH) |
| TEST-1737 | 57 | it | seeds an active AcademicTerm with exam/holiday AcademicCalendarEvent rows |
| TEST-1738 | 83 | it | seeds 4 Venues |
| TEST-1739 | 93 | it | seeds 6 Resources |
| TEST-1740 | 112 | it | seeds 3 EventCategory rows |
| TEST-1741 | 122 | it | seeds all 40+ permission codes from design doc Section 8 |
| TEST-1742 | 139 | it | seeds all system Roles with role permissions |
| TEST-1743 | 179 | it | seeds Demo Users for each role with active memberships |

## packages/shared/src/types/attendance.types.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1744 | 11 | it | validates CheckInInputSchema with credential |
| TEST-1745 | 23 | it | validates CheckInInputSchema with ticketCode fallback |
| TEST-1746 | 39 | it | rejects CheckInInputSchema when neither credential nor ticketCode is provided |
| TEST-1747 | 46 | it | validates AttendanceCorrectionInputSchema |
| TEST-1748 | 58 | it | validates enums correctly |

## packages/shared/src/types/budget.types.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1749 | 14 | it | converts ₹0.01 exactly to 1 paisa |
| TEST-1750 | 19 | it | converts ₹1.00 exactly to 100 paise |
| TEST-1751 | 25 | it | converts ₹1,250.75 exactly to 125075 paise without IEEE-754 float drift |
| TEST-1752 | 31 | it | handles zero allocation cleanly |
| TEST-1753 | 37 | it | converts large BigInt amounts up to ceiling bound |
| TEST-1754 | 43 | it | rejects fractional invalid inputs beyond 2 decimal places |
| TEST-1755 | 48 | it | rejects negative amounts |
| TEST-1756 | 53 | it | rejects malformed inputs and scientific notation |
| TEST-1757 | 60 | it | formats Indian Rupee currency with standard format |
| TEST-1758 | 67 | it | validates BudgetCreateInputSchema with positive total budget |
| TEST-1759 | 80 | it | rejects BudgetCreateInputSchema with zero or negative total budget |
| TEST-1760 | 88 | it | validates BudgetItemCreateInputSchema and accepts zero allocation |
| TEST-1761 | 97 | it | validates BudgetReallocationInputSchema with UUIDs and positive amount |
| TEST-1762 | 107 | it | validates BudgetRevisionCreateInputSchema with adequate reason length |

## packages/shared/src/types/communication.types.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1763 | 18 | it | validates valid campus announcement input |
| TEST-1764 | 32 | it | validates event announcement input with eventId |
| TEST-1765 | 46 | it | rejects invalid announcement with title too short |
| TEST-1766 | 56 | it | validates audience preview input |
| TEST-1767 | 64 | it | validates notification preferences update |
| TEST-1768 | 77 | it | validates message template schema with valid key and variables |
| TEST-1769 | 89 | it | rejects message template key with invalid characters |
| TEST-1770 | 99 | it | parses query parameters for list announcements |

## packages/shared/src/types/expense.types.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1771 | 19 | it | validates ExpenseRequestCreateInputSchema correctly |
| TEST-1772 | 48 | it | validates ExpenseCreateInputSchema correctly |
| TEST-1773 | 68 | it | validates ExpenseSettlementInputSchema correctly |
| TEST-1774 | 86 | it | validates ReceiptAttachmentInputSchema correctly |
| TEST-1775 | 96 | it | validates Dispute and Void input schemas |
| TEST-1776 | 110 | it | verifies exact integer paise math integration |

## packages/shared/src/types/live-ops.types.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1777 | 15 | it | validates ReadinessStatus enum values |
| TEST-1778 | 23 | it | validates IncidentSeverity and IncidentStatus enums |
| TEST-1779 | 32 | it | validates CreateChecklistSchema inputs |
| TEST-1780 | 39 | it | validates CreateReadinessItemSchema with defaults |
| TEST-1781 | 48 | it | validates CreateIncidentSchema with severity validation |
| TEST-1782 | 64 | it | validates TransitionIncidentStatusSchema |
| TEST-1783 | 72 | it | validates CreateEventStatusUpdateSchema with default updateType |

## packages/shared/src/types/post-event-report.types.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1784 | 12 | it | validates CreateEventReportSchema with minimum length |
| TEST-1785 | 26 | it | validates FinalizeSettlementSchema |
| TEST-1786 | 37 | it | validates DisputeSettlementSchema with mandatory reason |
| TEST-1787 | 50 | it | checks enum values |

## packages/shared/src/types/registration.types.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1788 | 9 | it | requires form opening and closing times in chronological order |
| TEST-1789 | 24 | it | rejects file upload questions until authorized file integration exists |
| TEST-1790 | 35 | it | bounds answer content and rejects unsupported shapes |

## packages/shared/src/types/task.types.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1791 | 15 | it | validates TaskCreateInputSchema with valid inputs |
| TEST-1792 | 33 | it | applies defaults on TaskCreateInputSchema |
| TEST-1793 | 41 | it | rejects empty title on TaskCreateInputSchema |
| TEST-1794 | 45 | it | validates TaskUpdateInputSchema |
| TEST-1795 | 56 | it | validates TaskStatusUpdateInputSchema |
| TEST-1796 | 66 | it | validates TaskChecklistCreateInputSchema |
| TEST-1797 | 76 | it | validates TaskCommentCreateInputSchema |
| TEST-1798 | 86 | it | validates TaskDependencyCreateInputSchema |

## packages/shared/src/types/team.types.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1799 | 16 | it | validates TeamCreateInputSchema correctly |
| TEST-1800 | 41 | it | validates TeamUpdateInputSchema correctly |
| TEST-1801 | 55 | it | validates TeamMemberAddInputSchema and RoleUpdate |
| TEST-1802 | 74 | it | validates TeamLeadAssignInputSchema |
| TEST-1803 | 89 | it | validates EventStaffGrantInputSchema and RevokeInputSchema |
| TEST-1804 | 113 | it | exports valid enums |

## packages/shared/src/types/ticket.types.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1805 | 6 | it | validates TicketStatusEnum values |
| TEST-1806 | 14 | it | validates WaitlistStatusEnum values |
| TEST-1807 | 23 | it | validates JoinWaitlistInputSchema |

## packages/shared/test/judging.types.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1808 | 13 | it | validates SubmissionStatus enum values |
| TEST-1809 | 24 | it | validates CreateJudgingRubricSchema with criteria |
| TEST-1810 | 68 | it | validates AssignJudgeSchema |
| TEST-1811 | 83 | it | validates CreateSubmissionSchema |
| TEST-1812 | 112 | it | validates SubmitScoreSchema with item points |
| TEST-1813 | 148 | it | validates PublishResultsSchema |

## packages/shared/test/money.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1814 | 12 | it | converts whole rupee numbers to paise |
| TEST-1815 | 18 | it | converts decimal rupee numbers to exact paise |
| TEST-1816 | 24 | it | converts string rupees (with or without commas and symbol) to paise |
| TEST-1817 | 30 | it | handles BigInt rupees |
| TEST-1818 | 34 | it | throws on invalid rupee values |
| TEST-1819 | 43 | it | converts paise BigInt to decimal rupees |
| TEST-1820 | 50 | it | converts paise number or string to decimal rupees |
| TEST-1821 | 57 | it | formats paise into ₹XX,XXX.XX Indian Rupee string |
| TEST-1822 | 65 | it | handles string and number inputs for paise |
| TEST-1823 | 72 | it | ensures native JSON.stringify works directly with BigInt values without throwing |
| TEST-1824 | 89 | it | provides stringifyWithBigInt utility |

## packages/shared/test/post-event.types.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1825 | 13 | it | validates valid CertificateLayoutConfig |
| TEST-1826 | 30 | it | applies defaults to CertificateLayoutConfig |
| TEST-1827 | 38 | it | validates CreateCertificateTemplateSchema |
| TEST-1828 | 54 | it | validates IssueCertificatesRequestSchema |
| TEST-1829 | 66 | it | validates CreateFeedbackFormSchema with mixed question types |
| TEST-1830 | 107 | it | validates SubmitFeedbackResponseSchema |

## packages/shared/test/shared.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1831 | 5 | it | converts rupees to paise accurately |
| TEST-1832 | 10 | it | converts paise to rupees accurately |
| TEST-1833 | 15 | it | formats paise currency in INR |
| TEST-1834 | 20 | it | has valid state machine transitions for events |

## packages/shared/test/url.test.ts


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1835 | 5 | it | allows safe internal application relative paths |
| TEST-1836 | 17 | it | falls back to default fallback on falsy, non-string, or empty input |
| TEST-1837 | 26 | it | blocks protocol-relative URLs |
| TEST-1838 | 32 | it | blocks backslash variants and mixed slashes |
| TEST-1839 | 40 | it | blocks URL-encoded bypass attempts |
| TEST-1840 | 49 | it | blocks absolute URLs and external schemes |
| TEST-1841 | 57 | it | blocks control characters and line breaks |
| TEST-1842 | 64 | it | prevents redirect loops back to login |

## scripts/schema-index.test.mjs


| ID | Line | Declaration | Test |
| --- | --- | --- | --- |
| TEST-1843 | 28 | test | extracts models, fields, enums, relations, constraints, and line ranges |

