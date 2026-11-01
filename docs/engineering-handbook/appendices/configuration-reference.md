# Appendix F. Configuration name index

Only names and source locations are included. Secret values and local environment files are intentionally excluded. A variable referenced by a test may not be a production-supported setting.


| Variable | Source locations |
| --- | --- |
| LOG_LEVEL | apps/api/src/core/agent-runtime.ts:126; apps/api/src/core/context-builder.ts:52; apps/api/src/core/intent-router.ts:31; apps/api/src/core/llm-gateway.ts:34; apps/api/src/core/mock-llm-gateway.ts:22; apps/api/src/modules/13-agent/memory.service.ts:29; apps/api/src/server.ts:188 |
| NODE_ENV | apps/api/src/core/agent-runtime.ts:126; apps/api/src/core/context-builder.ts:52; apps/api/src/core/intent-router.ts:31; apps/api/src/core/llm-gateway.ts:34; apps/api/src/core/llm-gateway.ts:87; apps/api/src/core/mock-llm-gateway.ts:22; apps/api/src/env.ts:16; apps/api/src/modules/01-identity/auth.routes.ts:174; apps/api/src/modules/01-identity/auth.routes.ts:404; apps/api/src/modules/01-identity/auth.service.ts:596; apps/api/src/modules/01-identity/auth.service.ts:645; apps/api/src/modules/01-identity/auth.service.ts:709 |
| OLLAMA_RUN_TIMEOUT_MS | apps/api/src/core/agent-runtime.ts:148 |
| EVENTFLOW_ALLOW_ADMIN_TEST_CLIENT | apps/api/src/core/audit.service.ts:153; apps/api/src/core/audit.service.ts:210; apps/api/src/core/audit.service.ts:345; apps/api/src/core/confirmation.service.ts:463; apps/api/src/core/confirmation.service.ts:783; apps/api/src/core/confirmation.service.ts:800; apps/api/src/core/idempotency.service.ts:136; apps/api/src/core/idempotency.service.ts:380; apps/api/src/modules/09-comms/notification-stream.routes.ts:104; apps/api/src/modules/13-agent/conversation.service.ts:628; apps/api/src/modules/13-agent/conversation.service.ts:686; apps/api/src/modules/13-agent/message.service.ts:115 |
| CORS_ORIGIN | apps/api/src/core/http-origin.ts:15; apps/api/src/server.ts:260; apps/api/src/server.ts:261 |
| ALLOW_MOCK_LLM_IN_PRODUCTION | apps/api/src/core/llm-gateway.ts:87; apps/api/test/core/mock-llm-gateway.test.ts:58; apps/api/test/core/mock-llm-gateway.test.ts:64; apps/api/test/core/mock-llm-gateway.test.ts:72 |
| GEMINI_API_KEY | apps/api/src/core/llm/gemini.adapter.ts:34; apps/api/src/core/llm/model-config.ts:179 |
| LLM_PROVIDER | apps/api/src/core/llm/model-config.ts:130; apps/api/test/core/mock-llm-gateway.test.ts:39; apps/api/test/core/mock-llm-gateway.test.ts:42; apps/api/test/core/mock-llm-gateway.test.ts:49; apps/api/test/core/mock-llm-gateway.test.ts:55; apps/api/test/core/mock-llm-gateway.test.ts:61; apps/api/test/core/mock-llm-gateway.test.ts:68 |
| LLM_PROFILE | apps/api/src/core/llm/model-config.ts:132; apps/api/test/core/mock-llm-gateway.test.ts:40; apps/api/test/core/mock-llm-gateway.test.ts:43; apps/api/test/core/mock-llm-gateway.test.ts:50; apps/api/test/core/mock-llm-gateway.test.ts:56; apps/api/test/core/mock-llm-gateway.test.ts:62; apps/api/test/core/mock-llm-gateway.test.ts:69; apps/api/test/core/ollama-adapter.test.ts:60; scripts/verify-9b-and-dual.mjs:165 |
| LLM_FAST_MODEL | apps/api/src/core/llm/model-config.ts:148; apps/api/test/core/ollama-adapter.test.ts:66 |
| OLLAMA_FAST_MODEL | apps/api/src/core/llm/model-config.ts:149; apps/api/test/core/ollama-adapter.test.ts:64 |
| LLM_REASONING_MODEL | apps/api/src/core/llm/model-config.ts:152 |
| OLLAMA_REASONING_MODEL | apps/api/src/core/llm/model-config.ts:153 |
| LLM_TIMEOUT_MS | apps/api/src/core/llm/model-config.ts:159 |
| LLM_MAX_RETRIES | apps/api/src/core/llm/model-config.ts:160 |
| OLLAMA_MAX_CONCURRENT_REQUESTS | apps/api/src/core/llm/model-config.ts:166 |
| OLLAMA_KEEP_ALIVE | apps/api/src/core/llm/model-config.ts:170 |
| OLLAMA_BASE_URL | apps/api/src/core/llm/model-config.ts:174; scripts/benchmark-local-ollama.mjs:4 |
| OPENROUTER_API_KEY | apps/api/src/core/llm/model-config.ts:180; apps/api/src/core/llm/openrouter.adapter.ts:32 |
| OLLAMA_NUM_CTX | apps/api/src/core/llm/model-config.ts:186 |
| OLLAMA_MAX_QUEUE | apps/api/src/core/llm/model-config.ts:189 |
| OLLAMA_FAST_MAX_TOKENS | apps/api/src/core/llm/model-config.ts:190 |
| OLLAMA_REASONING_MAX_TOKENS | apps/api/src/core/llm/model-config.ts:191 |
| OLLAMA_ROUTING_THINK | apps/api/src/core/llm/model-config.ts:192 |
| OLLAMA_REASONING_THINK | apps/api/src/core/llm/model-config.ts:193 |
| VITEST | apps/api/src/env.ts:11 |
| API_URL | apps/api/src/modules/01-identity/auth.service.ts:460; apps/web/next.config.mjs:13; scripts/prompt54-acceptance-test.mjs:8; scripts/verify-9b-and-dual.mjs:3 |
| EVENTFLOW_QR_SECRET | apps/api/src/modules/08-registration/ticket.service.ts:27 |
| SESSION_SECRET | apps/api/src/modules/08-registration/ticket.service.ts:27; apps/api/src/modules/14-infra/storage/local-storage.adapter.ts:35 |
| APP_BASE_URL | apps/api/src/modules/12-post-event/certificate.service.ts:233 |
| EVENTFLOW_STORAGE_PATH | apps/api/src/modules/14-infra/storage/local-storage.adapter.ts:28 |
| STORAGE_PATH | apps/api/src/modules/14-infra/storage/local-storage.adapter.ts:29 |
| FILE_SIGNING_SECRET | apps/api/src/modules/14-infra/storage/local-storage.adapter.ts:34 |
| PORT | apps/api/src/server.ts:1367 |
| MIGRATION_DATABASE_URL | apps/api/test/acceptance/get-club-acceptance.test.ts:11; apps/api/test/announcement.restricted-runtime.acceptance.test.ts:29; apps/api/test/announcement.restricted-runtime.acceptance.test.ts:31; apps/api/test/announcement.restricted-runtime.acceptance.test.ts:39; apps/api/test/attendance.restricted-runtime.acceptance.test.ts:29; apps/api/test/attendance.restricted-runtime.acceptance.test.ts:31; apps/api/test/attendance.restricted-runtime.acceptance.test.ts:38; apps/api/test/benchmarks.agent-runtime.integration.test.ts:24; apps/api/test/benchmarks.restricted-runtime.acceptance.test.ts:22; apps/api/test/benchmarks.restricted-runtime.acceptance.test.ts:25; apps/api/test/benchmarks.restricted-runtime.acceptance.test.ts:31; apps/api/test/budget.restricted-runtime.acceptance.test.ts:25 |
| DATABASE_URL | apps/api/test/acceptance/get-club-acceptance.test.ts:11; apps/api/test/announcement.restricted-runtime.acceptance.test.ts:30; apps/api/test/announcement.restricted-runtime.acceptance.test.ts:31; apps/api/test/attendance.restricted-runtime.acceptance.test.ts:30; apps/api/test/attendance.restricted-runtime.acceptance.test.ts:31; apps/api/test/benchmarks.agent-runtime.integration.test.ts:24; apps/api/test/benchmarks.restricted-runtime.acceptance.test.ts:23; apps/api/test/benchmarks.restricted-runtime.acceptance.test.ts:25; apps/api/test/budget.restricted-runtime.acceptance.test.ts:26; apps/api/test/budget.restricted-runtime.acceptance.test.ts:27; apps/api/test/core/context-builder.privacy-redaction.test.ts:18; apps/api/test/event.restricted-runtime.acceptance.test.ts:26 |
| EVENTFLOW_DB_RLS_ROLE | apps/api/test/announcement.restricted-runtime.acceptance.test.ts:37; apps/api/test/announcement.restricted-runtime.acceptance.test.ts:189; apps/api/test/attendance.restricted-runtime.acceptance.test.ts:62; apps/api/test/budget.restricted-runtime.acceptance.test.ts:33; apps/api/test/budget.restricted-runtime.acceptance.test.ts:183; apps/api/test/budget.restricted-runtime.acceptance.test.ts:216; apps/api/test/budget.restricted-runtime.acceptance.test.ts:218; apps/api/test/expense.restricted-runtime.acceptance.test.ts:35; apps/api/test/expense.restricted-runtime.acceptance.test.ts:211; apps/api/test/expense.restricted-runtime.acceptance.test.ts:251; apps/api/test/expense.restricted-runtime.acceptance.test.ts:253; apps/api/test/judging.restricted-runtime.acceptance.test.ts:38 |
| NEXT_PUBLIC_API_URL | apps/web/next.config.mjs:13; apps/web/src/app/events/[eventId]/expenses/[expenseId]/page.tsx:179; apps/web/src/lib/attendance/client.ts:11; apps/web/src/lib/budget/client.ts:14; apps/web/src/lib/expense/client.ts:17; apps/web/src/lib/judging/client.ts:19; apps/web/src/lib/live-ops/client.ts:18; apps/web/src/lib/post-event/client.ts:28; apps/web/src/lib/public/client.ts:16; apps/web/src/lib/public/client.ts:19; apps/web/src/lib/tasks/client.ts:23; apps/web/src/lib/teams/client.ts:16 |
| NEXT_PUBLIC_DEMO_AUTH_ENABLED | apps/web/src/components/auth/DemoPersonaSwitcher.tsx:135 |
| INTERNAL_API_URL | apps/web/src/lib/public/client.ts:19 |
| OLLAMA_BENCHMARK_TIMEOUT_MS | scripts/benchmark-local-ollama.mjs:11 |
| WEB_URL | scripts/seed-prompt84-demo.ts:100; scripts/seed-prompt84-demo.ts:171 |

