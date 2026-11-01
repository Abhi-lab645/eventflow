import {
  prisma,
  withTenantContext,
  MessageSenderType,
  type Message,
  type MessageAttachment,
  type Conversation,
  type Prisma,
} from "@eventflow/db";
import type { SessionPrincipal } from "../../core/identity.resolver";

// =============================================================
// DOMAIN ERRORS
// =============================================================

export class MessageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MessageError";
  }
}

export class MessageNotFoundError extends MessageError {
  public readonly messageId: string;

  constructor(messageId: string) {
    super(`Message '${messageId}' not found.`);
    this.name = "MessageNotFoundError";
    this.messageId = messageId;
  }
}

export class InvalidMessageInputError extends MessageError {
  constructor(message: string) {
    super(message);
    this.name = "InvalidMessageInputError";
  }
}

// =============================================================
// TYPES & INTERFACES
// =============================================================

export interface MessageAttachmentInput {
  fileId: string;
  caption?: string;
}

export interface CreateMessageInput {
  conversationId: string;
  /** Trusted server-side tenant context when a caller has an authenticated principal. */
  universityId?: string;
  senderType: MessageSenderType;
  content: string;
  senderUserId?: string | null;
  senderMembershipId?: string | null;
  replyToMessageId?: string | null;
  externalMessageId?: string | null;
  uiPayload?: Prisma.InputJsonValue | null;
  messageMetadata?: Prisma.InputJsonValue | null;
  tokensUsed?: number | null;
  attachments?: (string | MessageAttachmentInput)[];
  autoSummarize?: boolean;
}

export interface MessageWithDetails extends Message {
  attachments: (MessageAttachment & {
    file?: {
      id: string;
      fileName: string;
      mimeType: string;
      fileSizeBytes: bigint;
      isPublic: boolean;
    } | null;
  })[];
  user?: {
    id: string;
    fullName: string;
    email: string;
    avatarUrl?: string | null;
  } | null;
  membership?: {
    id: string;
    universityId: string;
    membershipNumber?: string | null;
  } | null;
}

export interface RollingWindowResult {
  messages: MessageWithDetails[];
  rollingSummary: string | null;
  totalCount: number;
  hasMore: boolean;
  windowSize: number;
}

export const DEFAULT_ROLLING_WINDOW_SIZE = 20;

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (val: string): boolean => UUID_REGEX.test(val);

// =============================================================
// MESSAGE SERVICE IMPLEMENTATION
// =============================================================

export class MessageService {
  private static async withTenant<T>(
    universityId: string | undefined,
    userId: string | null | undefined,
    callback: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    if (universityId) {
      return withTenantContext(universityId, callback, { userId: userId ?? undefined });
    }
    if (process.env.EVENTFLOW_ALLOW_ADMIN_TEST_CLIENT === "true") {
      return callback(prisma as unknown as Prisma.TransactionClient);
    }
    throw new InvalidMessageInputError(
      "A trusted university context is required for message persistence and reads.",
    );
  }

  // -----------------------------------------------------------
  // 1. Create & Persist Message
  // -----------------------------------------------------------

  /**
   * Persists a USER, AGENT, SYSTEM, or TOOL message into a conversation thread,
   * links any attachment files, stores uiPayload JSON cards, and updates lastMessageAt.
   */
  static async createMessage(input: CreateMessageInput): Promise<MessageWithDetails> {
    if (!isUuid(input.conversationId)) {
      throw new InvalidMessageInputError(`Invalid conversationId UUID: '${input.conversationId}'.`);
    }

    if (!input.content && !input.uiPayload) {
      throw new InvalidMessageInputError(
        "Message must contain either text content or a uiPayload.",
      );
    }

    // 1. Verify conversation exists
    const conversation = await this.withTenant(
      input.universityId,
      input.senderUserId,
      (tx) => tx.conversation.findUnique({ where: { id: input.conversationId } }),
    );

    if (!conversation) {
      throw new InvalidMessageInputError(`Conversation '${input.conversationId}' does not exist.`);
    }
    if (input.universityId && conversation.universityId !== input.universityId) {
      throw new InvalidMessageInputError(`Conversation '${input.conversationId}' is outside the active university.`);
    }
    const universityId = input.universityId ?? conversation.universityId;

    // 2. Prepare attachments input
    const normalizedAttachments: MessageAttachmentInput[] = (input.attachments ?? []).map((att) =>
      typeof att === "string" ? { fileId: att } : att,
    );

    // Validate attachment file IDs
    for (const att of normalizedAttachments) {
      if (!isUuid(att.fileId)) {
        throw new InvalidMessageInputError(`Invalid attachment fileId UUID: '${att.fileId}'.`);
      }
    }

    // Tenant & Access Validation for attachments (Prompt 39 Section 13)
    if (normalizedAttachments.length > 0) {
      for (const att of normalizedAttachments) {
          const file = await this.withTenant(universityId, input.senderUserId, (tx) => tx.file.findFirst({
            where: {
              id: att.fileId,
              universityId,
            },
          }));

          if (!file) {
            throw new InvalidMessageInputError(
              `Attachment file '${att.fileId}' not found or belongs to another university.`,
            );
          }

          if (
            !file.isPublic &&
            input.senderUserId &&
            file.uploadedByUserId !== input.senderUserId
          ) {
            const grant = await this.withTenant(universityId, input.senderUserId, (tx) => tx.fileAccessGrant.findFirst({
              where: {
                fileId: file.id,
                OR: [
                  { userId: input.senderUserId },
                  ...(input.senderMembershipId
                    ? [{ universityMembershipId: input.senderMembershipId }]
                    : []),
                ],
              },
            }));

            if (!grant) {
              throw new InvalidMessageInputError(
                `Cannot attach file '${att.fileId}': Caller has no active access grant.`,
              );
            }

            if (grant.expiresAt && grant.expiresAt < new Date()) {
              throw new InvalidMessageInputError(
                `Cannot attach file '${att.fileId}': Access grant has expired.`,
              );
            }
          }
      }
    }

    // 3. Persist Message & Attachments in transaction
    const message = await this.withTenant(universityId, input.senderUserId, async (tx) => {
      const created = await tx.message.create({
        data: {
          conversationId: input.conversationId,
          senderType: input.senderType,
          senderUserId: input.senderUserId ?? null,
          senderMembershipId: input.senderMembershipId ?? null,
          replyToMessageId: input.replyToMessageId ?? null,
          externalMessageId: input.externalMessageId ?? null,
          content: input.content ?? "",
          uiPayload: input.uiPayload ?? undefined,
          messageMetadata: input.messageMetadata ?? undefined,
          tokensUsed: input.tokensUsed ?? null,
        },
      });

      // Link attachments if provided
      if (normalizedAttachments.length > 0) {
        await tx.messageAttachment.createMany({
          data: normalizedAttachments.map((att) => ({
            messageId: created.id,
            fileId: att.fileId,
            caption: att.caption ?? null,
          })),
          skipDuplicates: true,
        });
      }

      // Update Conversation lastMessageAt
      await tx.conversation.update({
        where: { id: input.conversationId },
        data: { lastMessageAt: new Date() },
      });

      return created;
    });

    // 4. Optionally update rolling summary if threshold exceeded
    if (input.autoSummarize) {
      await this.maintainRollingSummary(input.conversationId, {
        universityId,
        userId: input.senderUserId,
      }).catch(() => {
        // Log & non-blocking fallback if auto-summary fails
      });
    }

    return (await this.getMessage(message.id, { universityId, userId: input.senderUserId })) as MessageWithDetails;
  }

  // -----------------------------------------------------------
  // 2. Specialized Message Factories
  // -----------------------------------------------------------

  /**
   * Persists an incoming USER message from an authenticated session principal.
   */
  static async createUserMessage(
    conversationId: string,
    content: string,
    principal: SessionPrincipal,
    options?: {
      replyToMessageId?: string;
      externalMessageId?: string;
      attachments?: (string | MessageAttachmentInput)[];
    },
  ): Promise<MessageWithDetails> {
    return await this.createMessage({
      conversationId,
      universityId: principal.universityId,
      senderType: MessageSenderType.USER,
      content,
      senderUserId: principal.userId,
      senderMembershipId: principal.membershipId,
      replyToMessageId: options?.replyToMessageId,
      externalMessageId: options?.externalMessageId,
      attachments: options?.attachments,
      autoSummarize: true,
    });
  }

  /**
   * Persists an outgoing AGENT message with optional uiPayload JSON cards.
   */
  static async createAgentMessage(
    conversationId: string,
    content: string,
    options?: {
      uiPayload?: Prisma.InputJsonValue | null;
      messageMetadata?: Prisma.InputJsonValue | null;
      tokensUsed?: number | null;
      replyToMessageId?: string;
      attachments?: (string | MessageAttachmentInput)[];
      universityId?: string;
    },
  ): Promise<MessageWithDetails> {
    return await this.createMessage({
      conversationId,
      senderType: MessageSenderType.AGENT,
      content,
      uiPayload: options?.uiPayload,
      messageMetadata: options?.messageMetadata,
      tokensUsed: options?.tokensUsed,
      replyToMessageId: options?.replyToMessageId,
      attachments: options?.attachments,
      universityId: options?.universityId,
      autoSummarize: true,
    });
  }

  /**
   * Persists a SYSTEM alert or notification message into the thread.
   */
  static async createSystemMessage(
    conversationId: string,
    content: string,
    options?: {
      uiPayload?: Prisma.InputJsonValue | null;
      messageMetadata?: Prisma.InputJsonValue | null;
      universityId?: string;
    },
  ): Promise<MessageWithDetails> {
    return await this.createMessage({
      conversationId,
      senderType: MessageSenderType.SYSTEM,
      content,
      uiPayload: options?.uiPayload,
      messageMetadata: options?.messageMetadata,
      universityId: options?.universityId,
    });
  }

  /**
   * Persists a TOOL output message recording execution results.
   */
  static async createToolMessage(
    conversationId: string,
    toolName: string,
    result: unknown,
    options?: {
      toolExecutionId?: string;
      uiPayload?: Prisma.InputJsonValue | null;
      tokensUsed?: number | null;
      universityId?: string;
    },
  ): Promise<MessageWithDetails> {
    const serializedResult = typeof result === "string" ? result : JSON.stringify(result, null, 2);

    return await this.createMessage({
      conversationId,
      senderType: MessageSenderType.TOOL,
      content: serializedResult,
      uiPayload: options?.uiPayload,
      messageMetadata: {
        toolName,
        toolExecutionId: options?.toolExecutionId,
      },
      tokensUsed: options?.tokensUsed,
      universityId: options?.universityId,
    });
  }

  // -----------------------------------------------------------
  // 3. Link Message Attachments
  // -----------------------------------------------------------

  /**
   * Links File records to an existing Message as attachments.
   */
  static async linkAttachments(
    messageId: string,
    attachments: MessageAttachmentInput[],
    scope?: { universityId?: string; userId?: string | null },
  ): Promise<
    (MessageAttachment & {
      file?: {
        id: string;
        fileName: string;
        mimeType: string;
        fileSizeBytes: bigint;
        isPublic: boolean;
      } | null;
    })[]
  > {
    if (!isUuid(messageId)) {
      throw new InvalidMessageInputError(`Invalid messageId: '${messageId}'.`);
    }

    for (const att of attachments) {
      if (!isUuid(att.fileId)) {
        throw new InvalidMessageInputError(`Invalid fileId: '${att.fileId}'.`);
      }
    }

    const message = await this.withTenant(scope?.universityId, scope?.userId, (tx) =>
      tx.message.findUnique({ where: { id: messageId } }),
    );

    if (!message) {
      throw new MessageNotFoundError(messageId);
    }

    return this.withTenant(scope?.universityId, scope?.userId, async (tx) => {
      await tx.messageAttachment.createMany({
        data: attachments.map((att) => ({
          messageId,
          fileId: att.fileId,
          caption: att.caption ?? null,
        })),
        skipDuplicates: true,
      });
      return tx.messageAttachment.findMany({
        where: { messageId },
        include: { file: true },
      });
    });
  }

  // -----------------------------------------------------------
  // 4. Rolling 20-Message Window & Rolling Summary
  // -----------------------------------------------------------

  /**
   * Retrieves the rolling N-message window (default 20) in chronological order
   * along with the conversation's rollingSummary for LLM context construction.
   */
  static async getRecentWindow(
    conversationId: string,
    windowSize = DEFAULT_ROLLING_WINDOW_SIZE,
    scope?: { universityId?: string; userId?: string | null },
  ): Promise<RollingWindowResult> {
    if (!isUuid(conversationId)) {
      throw new InvalidMessageInputError(`Invalid conversationId: '${conversationId}'.`);
    }

    const result = await this.withTenant(scope?.universityId, scope?.userId, async (tx) => {
      const conversation = await tx.conversation.findUnique({
        where: { id: conversationId },
        select: { rollingSummary: true },
      });

      if (!conversation) return null;

      const totalCount = await tx.message.count({ where: { conversationId } });
      const recentMessagesDesc = await tx.message.findMany({
        where: { conversationId },
        include: {
          attachments: { include: { file: { select: { id: true, fileName: true, mimeType: true, fileSizeBytes: true, isPublic: true } } } },
          user: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
          membership: { select: { id: true, universityId: true, membershipNumber: true } },
        },
        orderBy: { createdAt: "desc" },
        take: windowSize,
      });
      return { conversation, totalCount, recentMessagesDesc };
    });

    if (!result) {
      throw new InvalidMessageInputError(`Conversation '${conversationId}' not found.`);
    }
    const messages = (result.recentMessagesDesc as unknown as MessageWithDetails[]).reverse();

    return {
      messages,
      rollingSummary: result.conversation.rollingSummary,
      totalCount: result.totalCount,
      hasMore: result.totalCount > windowSize,
      windowSize,
    };
  }

  /**
   * Updates the rolling summary on a conversation thread.
   */
  static async updateRollingSummary(
    conversationId: string,
    rollingSummary: string,
    scope?: { universityId?: string; userId?: string | null },
  ): Promise<Conversation> {
    if (!isUuid(conversationId)) {
      throw new InvalidMessageInputError(`Invalid conversationId: '${conversationId}'.`);
    }

    return this.withTenant(scope?.universityId, scope?.userId, (tx) =>
      tx.conversation.update({
        where: { id: conversationId },
        data: { rollingSummary: rollingSummary.trim() },
      }),
    );
  }

  /**
   * Analyzes thread message count. If total messages exceed `windowSize` (default 20),
   * gathers older messages and updates `Conversation.rollingSummary` to keep the context window compact.
   */
  static async maintainRollingSummary(
    conversationId: string,
    options?: {
      windowSize?: number;
      customSummarizer?: (olderMessages: Message[]) => Promise<string>;
      universityId?: string;
      userId?: string | null;
    },
  ): Promise<string | null> {
    const windowSize = options?.windowSize ?? DEFAULT_ROLLING_WINDOW_SIZE;

    const scoped = await this.withTenant(options?.universityId, options?.userId, async (tx) => {
      const totalCount = await tx.message.count({ where: { conversationId } });
      if (totalCount <= windowSize) return { totalCount, olderMessages: [] as Message[] };
      const olderCount = totalCount - windowSize;
      const olderMessages = await tx.message.findMany({
        where: { conversationId },
        orderBy: { createdAt: "asc" },
        take: olderCount,
      });
      return { totalCount, olderMessages };
    });

    // If conversation is within the rolling window size, no summarization needed yet
    if (scoped.totalCount <= windowSize) {
      return null;
    }

    // Calculate how many older messages need summarization
    const olderMessages = scoped.olderMessages;

    if (olderMessages.length === 0) {
      return null;
    }

    let summaryText: string;

    if (options?.customSummarizer) {
      summaryText = await options.customSummarizer(olderMessages);
    } else {
      // Deterministic rolling summary generator
      const summaryLines: string[] = [
        `Summary of prior discussion (${olderMessages.length} messages):`,
      ];

      for (const msg of olderMessages) {
        const snippet = msg.content.length > 80 ? `${msg.content.slice(0, 80)}...` : msg.content;
        summaryLines.push(`- [${msg.senderType}] ${snippet}`);
      }

      summaryText = summaryLines.join("\n");
    }

    await this.updateRollingSummary(conversationId, summaryText, {
      universityId: options?.universityId,
      userId: options?.userId,
    });
    return summaryText;
  }

  // -----------------------------------------------------------
  // 5. Query & Manage Messages
  // -----------------------------------------------------------

  /**
   * Retrieves a single message with attachments and author details.
   */
  static async getMessage(
    messageId: string,
    scope?: { universityId?: string; userId?: string | null },
  ): Promise<MessageWithDetails> {
    if (!isUuid(messageId)) {
      throw new MessageNotFoundError(messageId);
    }

    const message = await this.withTenant(scope?.universityId, scope?.userId, (tx) => tx.message.findUnique({
      where: { id: messageId },
      include: {
        attachments: {
          include: {
            file: {
              select: {
                id: true,
                fileName: true,
                mimeType: true,
                fileSizeBytes: true,
                isPublic: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            avatarUrl: true,
          },
        },
        membership: {
          select: {
            id: true,
            universityId: true,
            membershipNumber: true,
          },
        },
      },
    }));

    if (!message) {
      throw new MessageNotFoundError(messageId);
    }

    return message as unknown as MessageWithDetails;
  }

  /**
   * Lists messages in a conversation with pagination.
   */
  static async listMessages(
    conversationId: string,
    options?: {
      limit?: number;
      offset?: number;
      order?: "asc" | "desc";
      universityId?: string;
      userId?: string | null;
    },
  ): Promise<{ items: MessageWithDetails[]; total: number }> {
    if (!isUuid(conversationId)) {
      throw new InvalidMessageInputError(`Invalid conversationId: '${conversationId}'.`);
    }

    const limit = Math.min(Math.max(options?.limit ?? 50, 1), 200);
    const offset = Math.max(options?.offset ?? 0, 0);
    const order = options?.order ?? "asc";

    const [total, items] = await this.withTenant(options?.universityId, options?.userId, (tx) => Promise.all([
      tx.message.count({ where: { conversationId } }),
      tx.message.findMany({
        where: { conversationId },
        include: {
          attachments: {
            include: {
              file: {
                select: {
                  id: true,
                  fileName: true,
                  mimeType: true,
                  fileSizeBytes: true,
                  isPublic: true,
                },
              },
            },
          },
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              avatarUrl: true,
            },
          },
          membership: {
            select: {
              id: true,
              universityId: true,
              membershipNumber: true,
            },
          },
        },
        orderBy: { createdAt: order },
        take: limit,
        skip: offset,
      }),
    ]));

    return {
      items: items as unknown as MessageWithDetails[],
      total,
    };
  }

  /**
   * Deletes a message by ID.
   */
  static async deleteMessage(messageId: string, scope?: { universityId?: string; userId?: string | null }): Promise<void> {
    if (!isUuid(messageId)) {
      throw new MessageNotFoundError(messageId);
    }

    await this.withTenant(scope?.universityId, scope?.userId, (tx) =>
      tx.message.delete({ where: { id: messageId } }),
    );
  }

  // -----------------------------------------------------------
  // 6. UI Payload JSON Card Builders
  // -----------------------------------------------------------

  /**
   * Formats a Confirmation Card uiPayload for T2/T3 tools awaiting user decision.
   */
  static createConfirmationCard(params: {
    confirmationToken: string;
    riskTier: "T2" | "T3";
    actionName: string;
    summary: Record<string, unknown>;
    expiresAt: Date;
  }): Prisma.InputJsonValue {
    return {
      type: "CONFIRMATION_CARD",
      confirmationToken: params.confirmationToken,
      riskTier: params.riskTier,
      actionName: params.actionName,
      summary: params.summary as unknown as Prisma.InputJsonObject,
      expiresAt: params.expiresAt.toISOString(),
    } as Prisma.InputJsonValue;
  }

  /**
   * Formats a Ticket QR Card uiPayload for registered event attendees.
   */
  static createTicketQrCard(params: {
    ticketId: string;
    ticketCode: string;
    eventTitle: string;
    attendeeName: string;
    qrData: string;
  }): Prisma.InputJsonValue {
    return {
      type: "TICKET_QR_CARD",
      ticketId: params.ticketId,
      ticketCode: params.ticketCode,
      eventTitle: params.eventTitle,
      attendeeName: params.attendeeName,
      qrData: params.qrData,
    };
  }

  /**
   * Formats a Budget Summary Card uiPayload for finance inquiries.
   */
  static createBudgetCard(params: {
    budgetId: string;
    eventTitle: string;
    allocatedPaise: string;
    spentPaise: string;
    remainingPaise: string;
  }): Prisma.InputJsonValue {
    return {
      type: "BUDGET_CARD",
      budgetId: params.budgetId,
      eventTitle: params.eventTitle,
      allocatedPaise: params.allocatedPaise,
      spentPaise: params.spentPaise,
      remainingPaise: params.remainingPaise,
    };
  }
}

export const messageService = MessageService;
export default MessageService;
