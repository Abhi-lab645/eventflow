import "./env";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";
import express, {
  type Express,
  type Request,
  type Response,
  type NextFunction,
  type RequestHandler,
} from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pino, { type Logger } from "pino";
import { pinoHttp } from "pino-http";
import { ZodError } from "zod";
import { prisma } from "@eventflow/db";
import { formatPaise } from "@eventflow/shared";

// Domain Errors
import { PolicyDenialError, PolicyDenialCode } from "./core/policy-engine";
import { InvalidStateTransitionError } from "./core/state-machines";
import {
  ConfirmationError,
  ConfirmationExpiredError,
  ConfirmationNotFoundError,
  ConfirmationAlreadyDecidedError,
  ConfirmationPayloadTamperedError,
} from "./core/confirmation.service";
import { IdempotencyConflictError, ConcurrentExecutionError } from "./core/idempotency.service";
import {
  ToolRegistryError,
  ToolNotFoundError,
  ToolAlreadyRegisteredError,
  ToolInputValidationError,
  ToolConfirmationRequiredError,
  ToolExecutionFailedError,
} from "./core/tool-registry";
import "./specialists/tools/mod13-memory.tools";
import "./specialists/tools/mod01-02.tools";
import "./specialists/tools/reasoning-feasibility.tool";
import "./specialists/tools/reasoning-benchmarks.tool";
import "./specialists/tools/mod03-events.tools";
import { TenantQuotaError, TenantQuotaExceededError } from "./core/quota.service";
import {
  AuthError,
  InvalidCredentialsError,
  UserAccountLockedOrInactiveError,
  VerificationTokenInvalidError,
  VerificationTokenExpiredError,
  UserNotFoundError,
  NoActiveMembershipError,
} from "./modules/01-identity/auth.service";
import { authRoutes, authRouter } from "./modules/01-identity/auth.routes";
import {
  ConversationError,
  ConversationNotFoundError,
  ConversationAccessDeniedError,
  ConversationLockedError,
  InvalidConversationOperationError,
} from "./modules/13-agent/conversation.service";
import {
  MessageError,
  MessageNotFoundError,
  InvalidMessageInputError,
} from "./modules/13-agent/message.service";
import {
  RunInspectorForbiddenError,
  RunInspectorNotFoundError,
  RunInspectorTenantMismatchError,
} from "./modules/13-agent/run-inspector.service";
import {
  conversationRoutes,
  conversationRouter,
  confirmationRouter,
} from "./modules/13-agent/conversation.routes";
import { eventRouter } from "./modules/03-events/event.routes";
import { registrationRouter } from "./modules/08-registration/registration.routes";
import { ticketRouter } from "./modules/08-registration/ticket.routes";
import { waitlistRouter } from "./modules/08-registration/waitlist.routes";
import { attendanceRouter } from "./modules/08-registration/attendance.routes";
import { teamRouter } from "./modules/05-teams/team.routes";
import { taskRouter } from "./modules/05-teams/task.routes";
import { budgetRouter } from "./modules/06-finance/budget.routes";
import { expenseRouter } from "./modules/06-finance/expense.routes";
import { announcementRouter } from "./modules/09-comms/announcement.routes";
import { CommunicationError } from "./modules/09-comms/communication.errors";
import { liveOpsRouter } from "./modules/10-liveops/live-ops.routes";
import { LiveOpsError } from "./modules/10-liveops/live-ops.errors";
import { judgingRouter } from "./modules/11-judging/judging.routes";
import { JudgingError } from "./modules/11-judging/judging.errors";
import { postEventRouter } from "./modules/12-post-event/post-event.routes";
import { PostEventError } from "./modules/12-post-event/post-event.errors";
import {
  EventServiceError,
  EventNotFoundError,
  EventAuthorizationError,
  EventValidationError,
  EventAmbiguousError,
  EventConfirmationRequiredError,
} from "./modules/03-events/event.service";
import {
  ScheduleServiceError,
  ScheduleValidationError,
  ScheduleItemNotFoundError,
  SessionNotFoundError,
  DocumentNotFoundError,
  TagNotFoundError,
  ScheduleLifecycleError,
  DependencyCycleError,
  DependencyValidationError,
  DocumentSecurityError,
} from "./modules/03-events/schedule.service";
import { notificationStreamRouter } from "./modules/09-comms/notification-stream.routes";
import { fileRouter } from "./modules/14-infra/file.routes";
import {
  FileServiceError,
  FileNotFoundError,
  FileAccessDeniedError,
  FileGrantExpiredError,
  FileValidationFailedError,
  StorageUnavailableError,
} from "./modules/14-infra/file.service";
import { publicRouter } from "./modules/00-public/public.routes";
import {
  PublicServiceError,
  PublicNotFoundError,
  PublicValidationError,
} from "./modules/00-public/public.service";
import { dashboardRouter } from "./modules/04-dashboard/dashboard.routes";
import { calendarRouter, academicCalendarRouter } from "./modules/03-events/calendar.routes";
import { proposalRouter } from "./modules/03-events/proposal.routes";
import { governanceRouter } from "./modules/04-governance/governance.routes";
import { venueRouter, venueBookingRouter } from "./modules/07-logistics/venue.routes";
import {
  resourceRouter,
  resourceCategoryRouter,
  resourceBookingRouter,
  resourceMovementRouter,
} from "./modules/07-logistics/resource.routes";
import {
  ProposalError,
  ProposalNotFoundError,
  ProposalVersionNotFoundError,
  ProposalValidationError,
  ProposalLifecycleError,
  ProposalConcurrencyError,
  ProposalCommentPrivacyError,
} from "./modules/03-events/proposal.service";

// =============================================================
// TYPES & EXPRESS REQUEST EXTENSIONS
// =============================================================

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      id?: string;
      correlationId?: string;
      rawBody?: Buffer;
    }
  }
}

export interface ErrorResponseEnvelope {
  error: {
    code: string;
    message: string;
    correlationId?: string;
    details?: Record<string, unknown> | unknown[];
    step?: number;
    stepName?: string;
    denialCode?: string;
    machineName?: string;
    from?: string;
    to?: string;
    allowedTransitions?: readonly string[];
    idempotencyKey?: string;
    issues?: unknown[];
  };
}

// =============================================================
// STRUCTURED PINO LOGGER CONFIGURATION
// =============================================================

export const logger: Logger = pino({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === "test" ? "silent" : "info"),
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: {
    level: (label) => ({ level: label }),
  },
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      'req.headers["set-cookie"]',
      "password",
      "token",
      "confirmationToken",
      "sessionToken",
    ],
    censor: "[REDACTED]",
  },
});

// =============================================================
// MIDDLEWARES
// =============================================================

/**
 * Attaches or extracts a correlation ID for request tracing.
 * Populates req.correlationId, req.id, and sets 'x-correlation-id' & 'x-request-id' response headers.
 */
export const correlationIdMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const incomingId =
    (req.headers["x-correlation-id"] as string) || (req.headers["x-request-id"] as string);

  const correlationId =
    incomingId && incomingId.trim().length > 0 ? incomingId.trim() : crypto.randomUUID();

  req.correlationId = correlationId;
  req.id = correlationId;

  res.setHeader("x-correlation-id", correlationId);
  res.setHeader("x-request-id", correlationId);

  next();
};

/**
 * Pino HTTP request logging middleware with automatic correlation ID injection.
 */
export const httpLoggingMiddleware: RequestHandler = pinoHttp({
  logger,
  serializers: {
    req: (req) => ({
      method: req.method,
      url: redactConfirmationUrl(req.url),
    }),
  },
  genReqId: (req) => (req as Request).correlationId || crypto.randomUUID(),
  customLogLevel: (_req, res, err) => {
    if (res.statusCode >= 500 || err) return "error";
    if (res.statusCode >= 400) return "warn";
    return "info";
  },
  autoLogging: {
    ignore: (req) => req.url === "/health" || req.url === "/favicon.ico",
  },
}) as unknown as RequestHandler;

function redactConfirmationUrl(url: string | undefined): string {
  return (url ?? "").replace(/(\/api\/confirmations\/)[^/]+(\/decide)/g, "$1[redacted]$2");
}

/**
 * Configured CORS middleware supporting web chat frontend and credentials.
 */
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((s) => s.trim())
  : [
      "http://localhost:3000",
      "http://localhost:3001",
      "http://127.0.0.1:3000",
      "http://127.0.0.1:3001",
    ];

export const corsMiddleware: RequestHandler = cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (
      allowedOrigins.includes("*") ||
      allowedOrigins.includes(origin) ||
      process.env.NODE_ENV !== "production"
    ) {
      return callback(null, true);
    }
    return callback(new Error(`Origin '${origin}' not allowed by CORS`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "x-correlation-id",
    "x-request-id",
    "Idempotency-Key",
    "Accept",
  ],
  exposedHeaders: ["x-correlation-id", "x-request-id", "Idempotency-Key"],
});

/**
 * Resolves the cookie-parser signing secret without ever falling back to a
 * predictable value in production. SESSION_SECRET remains supported for the
 * existing development configuration.
 */
export function resolveCookieSecret(env: NodeJS.ProcessEnv = process.env): string {
  const configuredSecret = env.COOKIE_SECRET ?? env.SESSION_SECRET;

  if (env.NODE_ENV === "production") {
    if (!configuredSecret || configuredSecret.length < 32) {
      throw new Error(
        "COOKIE_SECRET (or SESSION_SECRET) must be configured with at least 32 characters in production.",
      );
    }
    return configuredSecret;
  }

  // This value is deliberately restricted to non-production local/test use.
  return configuredSecret || "eventflow-development-cookie-secret-only";
}

/** Cookie parsing middleware with signing secret support. */
export const cookieMiddleware: RequestHandler = cookieParser(resolveCookieSecret());

// =============================================================
// GLOBAL ERROR HANDLER
// =============================================================

/**
 * Centralized error handler formatting all domain, RBAC, state machine,
 * validation, confirmation, and idempotency errors into clean JSON envelopes.
 */
export const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  const correlationId = req.correlationId || (req.headers["x-correlation-id"] as string);

  // 1. Policy & Authorization Errors (Section 9)
  if (err instanceof PolicyDenialError) {
    const isAuth = err.violation.code === PolicyDenialCode.UNAUTHENTICATED;
    const isConfirmation = err.violation.code === PolicyDenialCode.CONFIRMATION_REQUIRED;
    const statusCode = isAuth ? 401 : isConfirmation ? 428 : 403;

    res.status(statusCode).json({
      error: {
        code: "POLICY_DENIAL",
        message: err.message,
        step: err.violation.step,
        stepName: err.violation.stepName,
        denialCode: err.violation.code,
        details: err.violation.details,
        correlationId,
      },
    });
    return;
  }

  // 2. State Machine Violations (Section 8)
  if (err instanceof InvalidStateTransitionError) {
    res.status(422).json({
      error: {
        code: "INVALID_STATE_TRANSITION",
        message: err.message,
        entity: err.entity,
        from: err.from,
        to: err.to,
        allowedTransitions: err.allowed,
        correlationId,
      },
    });
    return;
  }

  // 3. Confirmation Lifecycle & Expiration Errors (Section 9 & Prompt 15/16)
  if (err instanceof ConfirmationExpiredError) {
    res.status(410).json({
      error: {
        code: "CONFIRMATION_EXPIRED",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ConfirmationNotFoundError) {
    res.status(404).json({
      error: {
        code: "CONFIRMATION_NOT_FOUND",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ConfirmationAlreadyDecidedError) {
    res.status(409).json({
      error: {
        code: "CONFIRMATION_ALREADY_DECIDED",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ConfirmationPayloadTamperedError) {
    res.status(400).json({
      error: {
        code: "CONFIRMATION_PAYLOAD_TAMPERED",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ConfirmationError) {
    res.status(400).json({
      error: {
        code: "CONFIRMATION_ERROR",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  // 4. Idempotency & Concurrency Errors (Prompt 12)
  if (err instanceof IdempotencyConflictError) {
    res.status(409).json({
      error: {
        code: "IDEMPOTENCY_CONFLICT",
        message: err.message,
        idempotencyKey: err.idempotencyKey,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ConcurrentExecutionError) {
    res.status(429).json({
      error: {
        code: "CONCURRENT_EXECUTION_CONFLICT",
        message: err.message,
        idempotencyKey: err.idempotencyKey,
        correlationId,
      },
    });
    return;
  }

  // 5. Tool Registry Errors (Prompt 17)
  if (err instanceof TenantQuotaExceededError) {
    res.status(429).json({
      error: {
        code: "TENANT_QUOTA_EXCEEDED",
        message: err.message,
        quotaType: err.quotaType,
        currentUsage: err.currentUsage.toString(),
        limit: err.limit.toString(),
        resetAt: err.resetAt.toISOString(),
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ToolNotFoundError) {
    res.status(404).json({
      error: {
        code: "TOOL_NOT_FOUND",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ToolAlreadyRegisteredError) {
    res.status(409).json({
      error: {
        code: "TOOL_ALREADY_REGISTERED",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ToolInputValidationError) {
    res.status(400).json({
      error: {
        code: "TOOL_INPUT_VALIDATION_ERROR",
        message: err.message,
        details: err.zodError.errors,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ToolConfirmationRequiredError) {
    res.status(428).json({
      error: {
        code: "CONFIRMATION_REQUIRED",
        message: err.message,
        details: {
          toolName: err.toolName,
          riskTier: err.riskTier,
          confirmationToken: err.confirmationToken,
          confirmationId: err.confirmationId,
        },
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ToolExecutionFailedError) {
    res.status(500).json({
      error: {
        code: "TOOL_EXECUTION_FAILED",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  // 6. Authentication & Identity Errors (Prompt 21)
  if (err instanceof InvalidCredentialsError) {
    res.status(401).json({
      error: {
        code: "INVALID_CREDENTIALS",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof UserAccountLockedOrInactiveError) {
    res.status(403).json({
      error: {
        code: "USER_ACCOUNT_INACTIVE",
        message: err.message,
        accountStatus: err.accountStatus,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof VerificationTokenExpiredError) {
    res.status(410).json({
      error: {
        code: "VERIFICATION_TOKEN_EXPIRED",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof VerificationTokenInvalidError) {
    res.status(400).json({
      error: {
        code: "VERIFICATION_TOKEN_INVALID",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof UserNotFoundError) {
    res.status(404).json({
      error: {
        code: "USER_NOT_FOUND",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof NoActiveMembershipError) {
    res.status(403).json({
      error: {
        code: "NO_ACTIVE_MEMBERSHIP",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof AuthError) {
    res.status(400).json({
      error: {
        code: "AUTHENTICATION_ERROR",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  // 7. Conversation & Agent Errors (Prompt 23)
  if (err instanceof ConversationLockedError) {
    res.status(429).json({
      error: {
        code: "CONVERSATION_LOCKED",
        message: err.message,
        conversationId: err.conversationId,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ConversationNotFoundError) {
    res.status(404).json({
      error: {
        code: "CONVERSATION_NOT_FOUND",
        message: err.message,
        conversationId: err.conversationId,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ConversationAccessDeniedError) {
    res.status(403).json({
      error: {
        code: "CONVERSATION_ACCESS_DENIED",
        message: err.message,
        conversationId: err.conversationId,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof InvalidConversationOperationError) {
    res.status(400).json({
      error: {
        code: "INVALID_CONVERSATION_OPERATION",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ConversationError) {
    res.status(400).json({
      error: {
        code: "CONVERSATION_ERROR",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  // 8. Message & Thread Errors (Prompt 24)
  if (err instanceof MessageNotFoundError) {
    res.status(404).json({
      error: {
        code: "MESSAGE_NOT_FOUND",
        message: err.message,
        messageId: err.messageId,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof InvalidMessageInputError) {
    res.status(400).json({
      error: {
        code: "INVALID_MESSAGE_INPUT",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof MessageError) {
    res.status(400).json({
      error: {
        code: "MESSAGE_ERROR",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  // 9. Run Inspector Errors (Prompt 55)
  if (err instanceof RunInspectorForbiddenError || err instanceof RunInspectorTenantMismatchError) {
    res.status(403).json({
      error: {
        code: err.code,
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof RunInspectorNotFoundError) {
    res.status(404).json({
      error: {
        code: err.code,
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  // 9. File Infrastructure & Storage Errors (Prompt 39)
  if (err instanceof FileNotFoundError) {
    res.status(404).json({
      error: {
        code: "FILE_NOT_FOUND",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof FileGrantExpiredError) {
    res.status(403).json({
      error: {
        code: "FILE_GRANT_EXPIRED",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof FileAccessDeniedError) {
    res.status(403).json({
      error: {
        code: "FILE_ACCESS_DENIED",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof FileValidationFailedError) {
    res.status(400).json({
      error: {
        code: "FILE_VALIDATION_FAILED",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof StorageUnavailableError) {
    res.status(500).json({
      error: {
        code: "STORAGE_UNAVAILABLE",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof FileServiceError) {
    res.status(400).json({
      error: {
        code: "FILE_SERVICE_ERROR",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  // 10. Event Domain Errors (Prompt 59 & Prompt 65.1)
  if (err instanceof EventNotFoundError) {
    res.status(404).json({
      error: {
        code: "EVENT_NOT_FOUND",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof EventConfirmationRequiredError) {
    res.status(428).json({
      error: {
        code: "CONFIRMATION_REQUIRED",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof EventAuthorizationError) {
    res.status(403).json({
      error: {
        code: "EVENT_AUTHORIZATION_DENIED",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof EventAmbiguousError) {
    res.status(409).json({
      error: {
        code: "EVENT_AMBIGUOUS",
        message: err.message,
        candidates: err.candidates,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof EventValidationError) {
    res.status(400).json({
      error: {
        code: "EVENT_VALIDATION_ERROR",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof EventServiceError) {
    res.status(400).json({
      error: {
        code: "EVENT_SERVICE_ERROR",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  // Schedule & Session Domain Errors (Prompt 68)
  if (
    err instanceof ScheduleItemNotFoundError ||
    err instanceof SessionNotFoundError ||
    err instanceof DocumentNotFoundError ||
    err instanceof TagNotFoundError
  ) {
    res.status(404).json({
      error: {
        code: "RESOURCE_NOT_FOUND",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof DependencyCycleError) {
    res.status(409).json({
      error: {
        code: "DEPENDENCY_CYCLE_ERROR",
        message: err.message,
        path: err.path,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ScheduleLifecycleError) {
    res.status(400).json({
      error: {
        code: "SCHEDULE_LIFECYCLE_ERROR",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (
    err instanceof ScheduleValidationError ||
    err instanceof DependencyValidationError ||
    err instanceof DocumentSecurityError
  ) {
    res.status(400).json({
      error: {
        code: "SCHEDULE_VALIDATION_ERROR",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ScheduleServiceError) {
    res.status(400).json({
      error: {
        code: "SCHEDULE_SERVICE_ERROR",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  // Public Discovery Errors (Prompt 66)
  if (err instanceof PublicNotFoundError) {
    res.status(404).json({
      error: {
        code: err.code || "PUBLIC_RESOURCE_NOT_FOUND",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof PublicValidationError) {
    res.status(400).json({
      error: {
        code: err.code || "PUBLIC_VALIDATION_ERROR",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof PublicServiceError) {
    res.status(err.statusCode || 500).json({
      error: {
        code: err.code || "PUBLIC_SERVICE_ERROR",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  // Event Proposal Domain Errors (Prompt 70)
  if (err instanceof ProposalNotFoundError || err instanceof ProposalVersionNotFoundError) {
    res.status(404).json({
      error: {
        code: "PROPOSAL_NOT_FOUND",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ProposalConcurrencyError || err instanceof ProposalLifecycleError) {
    res.status(409).json({
      error: {
        code: "PROPOSAL_CONFLICT",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ProposalCommentPrivacyError) {
    res.status(403).json({
      error: {
        code: "PROPOSAL_COMMENT_ACCESS_DENIED",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ProposalValidationError) {
    res.status(400).json({
      error: {
        code: "PROPOSAL_VALIDATION_ERROR",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  if (err instanceof ProposalError) {
    res.status(400).json({
      error: {
        code: "PROPOSAL_ERROR",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  // Communication & Notification Errors (Prompt 81)
  if (err instanceof CommunicationError) {
    res.status(err.statusCode || 400).json({
      error: {
        code: err.code || "COMMUNICATION_ERROR",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  // Live Operations & Incident Errors (Prompt 82)
  if (err instanceof LiveOpsError) {
    res.status(err.status || 400).json({
      error: {
        code: err.code || "LIVEOPS_ERROR",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  // Judging, Rubrics & Competition Errors (Prompt 83)
  if (err instanceof JudgingError) {
    res.status(err.status || 400).json({
      error: {
        code: err.code || "JUDGING_ERROR",
        message: err.message,
        correlationId,
      },
    });
    return;
  }

  // 6. Zod Validation Errors
  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid input parameters",
        issues: err.errors,
        correlationId,
      },
    });
    return;
  }

  // 7. Express JSON Body Syntax Error
  if (err.type === "entity.parse.failed") {
    res.status(400).json({
      error: {
        code: "INVALID_JSON_BODY",
        message: "Malformed JSON payload in request body",
        correlationId,
      },
    });
    return;
  }

  // 8. Unexpected Internal Server Error
  logger.error(
    { err, correlationId, url: redactConfirmationUrl(req.originalUrl), method: req.method },
    "Unhandled server error encountered",
  );

  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message:
        process.env.NODE_ENV === "production"
          ? "An unexpected internal server error occurred"
          : err.message || "Internal server error",
      correlationId,
    },
  });
};

// =============================================================
// SERVER FACTORY & BOOTSTRAP
// =============================================================

/**
 * Creates and configures the Express application with all middlewares, routes, and error handlers.
 */
export function createServer(): Express {
  const application: Express = express();

  // 1. Correlation ID Header & Tracing
  application.use(correlationIdMiddleware);

  // 2. Structured Logging
  application.use(httpLoggingMiddleware);

  // 3. CORS
  application.use(corsMiddleware);

  // 4. Cookie Parsing
  application.use(cookieMiddleware);

  // 5. Body Parsing
  application.use(express.json({ limit: "5mb" }));
  application.use(express.urlencoded({ extended: true, limit: "5mb" }));

  // =============================================================
  // CORE HEALTH & STATUS ENDPOINTS
  // =============================================================

  /**
   * Basic liveness check returning service name, status, uptime, and memory usage.
   */
  application.get("/health", (_req: Request, res: Response) => {
    const uptimeSeconds = process.uptime();
    const memoryUsage = process.memoryUsage();

    res.status(200).json({
      status: "ok",
      service: "@eventflow/api",
      timestamp: new Date().toISOString(),
      uptime: `${Math.floor(uptimeSeconds)}s`,
      uptimeSeconds,
      memory: {
        rssMb: Math.round(memoryUsage.rss / 1024 / 1024),
        heapUsedMb: Math.round(memoryUsage.heapUsed / 1024 / 1024),
      },
      environment: process.env.NODE_ENV || "development",
    });
  });

  /**
   * Readiness check verifying live database connection.
   */
  application.get("/health/ready", async (_req: Request, res: Response) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.status(200).json({
        status: "ready",
        database: "connected",
        timestamp: new Date().toISOString(),
      });
    } catch (dbErr: any) {
      logger.error({ err: dbErr }, "Readiness check failed: Database unreachable");
      res.status(503).json({
        status: "unready",
        database: "disconnected",
        error: dbErr.message,
        timestamp: new Date().toISOString(),
      });
    }
  });

  /**
   * Service info endpoint.
   */
  application.get("/api/v1/info", (_req: Request, res: Response) => {
    res.json({
      name: "EventFlow API",
      version: "0.1.0",
      exampleBudget: formatPaise(100000n),
    });
  });

  /**
   * Module 01: Authentication & Identity Routes (Prompt 21 & Prompt 22)
   * Mounted at /api/auth and /api/v1/auth
   */
  application.use("/api/auth", authRoutes);
  application.use("/api/v1/auth", authRoutes);

  /**
   * Module 13: Conversation & Human Confirmation Routes (Prompt 23, 24, 25)
   * Mounted at /api/conversations, /api/confirmations, and versioned /api/v1/*
   */
  application.use("/api/conversations", conversationRouter);
  application.use("/api/v1/conversations", conversationRouter);
  application.use("/api/confirmations", confirmationRouter);
  application.use("/api/v1/confirmations", confirmationRouter);

  /**
   * Module 09: Real-time User Notification SSE Stream & Comms (Prompt 27)
   * Mounted at /api/notifications and /api/v1/notifications
   */
  application.use("/api/notifications", notificationStreamRouter);
  application.use("/api/v1/notifications", notificationStreamRouter);

  /**
   * Module 14: Secure File Storage & Downloads (Prompt 39)
   * Mounted at /api/files and /api/v1/files
   */
  application.use("/api/files", fileRouter);
  application.use("/api/v1/files", fileRouter);

  /**
   * Module 03: Event Core & Management REST Routes (Prompt 65.1)
   * Mounted at /api/events and /api/v1/events
   */
  application.use("/api/events", eventRouter);
  application.use("/api/v1/events", eventRouter);
  application.use("/api", registrationRouter);
  application.use("/api/v1", registrationRouter);
  application.use("/api", ticketRouter);
  application.use("/api/v1", ticketRouter);
  application.use("/api", waitlistRouter);
  application.use("/api/v1", waitlistRouter);
  application.use("/api", attendanceRouter);
  application.use("/api/v1", attendanceRouter);
  application.use("/api", teamRouter);
  application.use("/api/v1", teamRouter);
  application.use("/api", taskRouter);
  application.use("/api/v1", taskRouter);
  application.use("/api", budgetRouter);
  application.use("/api/v1", budgetRouter);
  application.use("/api", expenseRouter);
  application.use("/api/v1", expenseRouter);
  application.use("/api", announcementRouter);
  application.use("/api/v1", announcementRouter);
  application.use("/api", liveOpsRouter);
  application.use("/api/v1", liveOpsRouter);
  application.use("/api", judgingRouter);
  application.use("/api/v1", judgingRouter);
  application.use("/api", postEventRouter);
  application.use("/api/v1", postEventRouter);

  /**
   * Module 00: Public Discovery REST Routes (Prompt 66)
   * Mounted at /api/public and /api/v1/public
   */
  application.use("/api/public", publicRouter);
  application.use("/api/v1/public", publicRouter);

  /**
   * Module 04: Role-Based Dashboard REST Routes (Prompt 67)
   * Mounted at /api/dashboard and /api/v1/dashboard
   */
  application.use("/api/dashboard", dashboardRouter);
  application.use("/api/v1/dashboard", dashboardRouter);

  /**
   * Module 03: Centralized University Calendar & Conflict REST Routes (Prompt 69)
   * Mounted at /api/calendar and /api/v1/calendar
   */
  application.use("/api/calendar", calendarRouter);
  application.use("/api/v1/calendar", calendarRouter);

  /**
   * Module 01/03: Academic Calendar Management REST Routes (Prompt 69)
   * Mounted at /api/academic-calendar and /api/v1/academic-calendar
   */
  application.use("/api/academic-calendar", academicCalendarRouter);
  application.use("/api/v1/academic-calendar", academicCalendarRouter);

  /**
   * Module 03: Event Proposal Management REST Routes (Prompt 70)
   * Mounted at /api/proposals and /api/v1/proposals
   */
  application.use("/api/proposals", proposalRouter);
  application.use("/api/v1/proposals", proposalRouter);

  /**
   * Module 04: Administrative Governance & Approvals REST Routes (Prompt 71)
   * Mounted at /api/approvals and /api/v1/approvals
   */
  application.use("/api/approvals", governanceRouter);
  application.use("/api/v1/approvals", governanceRouter);

  /**
   * Venue & Logistics Routes (Prompt 72)
   */
  application.use("/api/venues", venueRouter);
  application.use("/api/v1/venues", venueRouter);
  application.use("/api/venue-bookings", venueBookingRouter);
  application.use("/api/v1/venue-bookings", venueBookingRouter);

  /**
   * Equipment & Resource Inventory Management Routes (Prompt 73)
   */
  application.use("/api/resources", resourceRouter);
  application.use("/api/v1/resources", resourceRouter);
  application.use("/api/resource-categories", resourceCategoryRouter);
  application.use("/api/v1/resource-categories", resourceCategoryRouter);
  application.use("/api/resource-bookings", resourceBookingRouter);
  application.use("/api/v1/resource-bookings", resourceBookingRouter);
  application.use("/api/resource-movements", resourceMovementRouter);
  application.use("/api/v1/resource-movements", resourceMovementRouter);

  // =============================================================
  // 404 NOT FOUND HANDLER
  // =============================================================

  application.use((req: Request, res: Response) => {
    res.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: `Route '${req.method} ${redactConfirmationUrl(req.originalUrl)}' not found`,
        correlationId: req.correlationId,
      },
    });
  });

  // =============================================================
  // GLOBAL ERROR HANDLER
  // =============================================================

  application.use(globalErrorHandler);

  return application;
}

// Global Express application instance
export const app: Express = createServer();

// =============================================================
// SERVER RUNNER (CLI ENTRYPOINT)
// =============================================================

export interface RuntimeDatabaseRoleState {
  roleName: string;
  isSuperuser: boolean;
  canBypassRls: boolean;
}

export type RuntimeDatabaseRoleInspector = () => Promise<RuntimeDatabaseRoleState[]>;

/**
 * Production must not start with a privileged database account because such an
 * account would silently bypass tenant RLS. The migration/owner account is
 * intentionally separate from the ordinary runtime account.
 */
export async function assertRestrictedRuntimeDatabaseRole(
  inspect: RuntimeDatabaseRoleInspector = async () =>
    prisma.$queryRaw<RuntimeDatabaseRoleState[]>`
      SELECT
        current_user AS "roleName",
        rolsuper AS "isSuperuser",
        rolbypassrls AS "canBypassRls"
      FROM pg_roles
      WHERE rolname = current_user
    `,
): Promise<void> {
  const [role] = await inspect();
  if (!role) {
    throw new Error("Unable to verify the runtime PostgreSQL role.");
  }
  if (role.isSuperuser || role.canBypassRls) {
    throw new Error(
      `Unsafe runtime PostgreSQL role '${role.roleName}': superuser or BYPASSRLS privileges are not permitted in production.`,
    );
  }
}

export async function startServer(port = Number(process.env.PORT || 4000)) {
  if (process.env.NODE_ENV === "production") {
    await assertRestrictedRuntimeDatabaseRole();
  }

  const server = app.listen(port, () => {
    logger.info(
      { port, env: process.env.NODE_ENV || "development" },
      `EventFlow API server listening on port ${port}`,
    );
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "Received shutdown signal, closing server...");
    server.close(async () => {
      logger.info("HTTP server closed, disconnecting Prisma...");
      await prisma.$disconnect();
      logger.info("Prisma disconnected, process exiting cleanly.");
      process.exit(0);
    });
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  return server;
}

// Auto-start server only if this file is the direct CLI entrypoint
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain && process.env.NODE_ENV !== "test") {
  startServer().catch((err) => {
    logger.fatal({ err }, "Failed to start EventFlow API server");
    process.exit(1);
  });
}
