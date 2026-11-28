import "./env";
import { pathToFileURL } from "node:url";
import { type Express, type Request, type Response } from "express";
import { isAiEnabled } from "./core/ai-feature-flag";
import {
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
import { conversationRouter, confirmationRouter } from "./modules/13-agent/conversation.routes";
import {
  assertRestrictedRuntimeDatabaseRole,
  cookieMiddleware,
  correlationIdMiddleware,
  corsMiddleware,
  createGlobalErrorHandler,
  createNonAiServer,
  httpLoggingMiddleware,
  logger,
  resolveCookieSecret,
  startExpressServer,
  type ErrorResponseEnvelope,
  type ExtraErrorHandler,
  type RuntimeDatabaseRoleInspector,
  type RuntimeDatabaseRoleState,
} from "./non-ai-server";

export type { ErrorResponseEnvelope, RuntimeDatabaseRoleInspector, RuntimeDatabaseRoleState };
export {
  assertRestrictedRuntimeDatabaseRole,
  cookieMiddleware,
  correlationIdMiddleware,
  corsMiddleware,
  httpLoggingMiddleware,
  logger,
  resolveCookieSecret,
};

const handleAiErrors: ExtraErrorHandler = (
  err: any,
  _req: Request,
  res: Response,
  correlationId: string | undefined,
): boolean => {
  if (err instanceof ToolNotFoundError) {
    res.status(404).json({ error: { code: "TOOL_NOT_FOUND", message: err.message, correlationId } });
    return true;
  }
  if (err instanceof ToolAlreadyRegisteredError) {
    res.status(409).json({ error: { code: "TOOL_ALREADY_REGISTERED", message: err.message, correlationId } });
    return true;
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
    return true;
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
    return true;
  }
  if (err instanceof ToolExecutionFailedError) {
    res.status(500).json({ error: { code: "TOOL_EXECUTION_FAILED", message: err.message, correlationId } });
    return true;
  }

  if (err instanceof ConversationLockedError) {
    res.status(429).json({
      error: {
        code: "CONVERSATION_LOCKED",
        message: err.message,
        conversationId: err.conversationId,
        correlationId,
      },
    });
    return true;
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
    return true;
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
    return true;
  }
  if (err instanceof InvalidConversationOperationError) {
    res.status(400).json({ error: { code: "INVALID_CONVERSATION_OPERATION", message: err.message, correlationId } });
    return true;
  }
  if (err instanceof ConversationError) {
    res.status(400).json({ error: { code: "CONVERSATION_ERROR", message: err.message, correlationId } });
    return true;
  }

  if (err instanceof MessageNotFoundError) {
    res.status(404).json({
      error: {
        code: "MESSAGE_NOT_FOUND",
        message: err.message,
        messageId: err.messageId,
        correlationId,
      },
    });
    return true;
  }
  if (err instanceof InvalidMessageInputError) {
    res.status(400).json({ error: { code: "INVALID_MESSAGE_INPUT", message: err.message, correlationId } });
    return true;
  }
  if (err instanceof MessageError) {
    res.status(400).json({ error: { code: "MESSAGE_ERROR", message: err.message, correlationId } });
    return true;
  }

  if (err instanceof RunInspectorForbiddenError || err instanceof RunInspectorTenantMismatchError) {
    res.status(403).json({ error: { code: err.code, message: err.message, correlationId } });
    return true;
  }
  if (err instanceof RunInspectorNotFoundError) {
    res.status(404).json({ error: { code: err.code, message: err.message, correlationId } });
    return true;
  }

  return false;
};

export const globalErrorHandler = createGlobalErrorHandler(handleAiErrors);

export function createServer(): Express {
  const aiEnabled = isAiEnabled();
  return createNonAiServer({
    disableAiRoutes: !aiEnabled,
    mountAiRoutes: aiEnabled
      ? (application) => {
          application.use("/api/conversations", conversationRouter);
          application.use("/api/v1/conversations", conversationRouter);
          application.use("/api/confirmations", confirmationRouter);
          application.use("/api/v1/confirmations", confirmationRouter);
        }
      : undefined,
    extraErrorHandler: aiEnabled ? handleAiErrors : undefined,
  });
}

export const app: Express = createServer();

export async function startServer(port = Number(process.env.PORT || 4000)) {
  return startExpressServer(app, port);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain && process.env.NODE_ENV !== "test") {
  startServer().catch((err) => {
    logger.fatal({ err }, "Failed to start EventFlow API server");
    process.exit(1);
  });
}
