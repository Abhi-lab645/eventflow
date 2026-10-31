import crypto from "node:crypto";
import {
  prisma,
  withTenantContext,
  ChannelType,
  CommonStatus,
  MessageSenderType,
  type Conversation,
  type ConversationParticipant,
  type Message,
  type Prisma,
} from "@eventflow/db";
import type { SessionPrincipal } from "../../core/identity.resolver";

// =============================================================
// DOMAIN ERRORS
// =============================================================

export class ConversationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConversationError";
  }
}

export class ConversationNotFoundError extends ConversationError {
  public readonly conversationId: string;

  constructor(conversationId: string) {
    super(`Conversation thread '${conversationId}' not found or access denied.`);
    this.name = "ConversationNotFoundError";
    this.conversationId = conversationId;
  }
}

export class ConversationAccessDeniedError extends ConversationError {
  public readonly conversationId: string;
  public readonly userId: string;

  constructor(conversationId: string, userId: string) {
    super(`User '${userId}' does not have permission to access conversation '${conversationId}'.`);
    this.name = "ConversationAccessDeniedError";
    this.conversationId = conversationId;
    this.userId = userId;
  }
}

export class ConversationLockedError extends ConversationError {
  public readonly conversationId: string;

  constructor(
    message = "Conversation is currently locked by an active agent run. Please wait.",
    conversationId: string,
  ) {
    super(message);
    this.name = "ConversationLockedError";
    this.conversationId = conversationId;
  }
}

export class InvalidConversationOperationError extends ConversationError {
  constructor(message: string) {
    super(message);
    this.name = "InvalidConversationOperationError";
  }
}

// =============================================================
// TYPES & INTERFACES
// =============================================================

export interface CreateConversationInput {
  title?: string;
  channelType?: ChannelType;
  externalChatId?: string;
  activeMembershipId?: string;
  eventId?: string;
  initialMessage?: string;
}

export interface ListConversationsFilter {
  status?: CommonStatus;
  channelType?: ChannelType;
  eventId?: string;
  isPinned?: boolean;
  search?: string;
  limit?: number;
  offset?: number;
}

export interface LoadConversationOptions {
  includeMessages?: boolean;
  messageLimit?: number;
  messageOrder?: "asc" | "desc";
}

export interface ConversationWithDetails extends Conversation {
  participants: (ConversationParticipant & {
    user?: {
      id: string;
      fullName: string;
      email: string;
      avatarUrl?: string | null;
    } | null;
  })[];
  event?: {
    id: string;
    title: string;
    slug: string;
    status: string;
  } | null;
  messages?: Message[];
  _count?: {
    messages: number;
    participants: number;
  };
}

// UUID validation regex
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (val: string): boolean => UUID_REGEX.test(val);

/**
 * Derives a deterministic 64-bit BigInt hash from a UUID string,
 * suitable for PostgreSQL transaction-scoped advisory locking (pg_try_advisory_xact_lock).
 */
export function hashUuidToBigInt(uuid: string): bigint {
  const hash = crypto.createHash("sha256").update(uuid.toLowerCase().trim()).digest();
  return hash.readBigInt64BE(0);
}

// =============================================================
// CONVERSATION SERVICE IMPLEMENTATION
// =============================================================

export class ConversationService {
  private static async withTenant<T>(
    principal: SessionPrincipal,
    callback: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return withTenantContext(principal.universityId, callback, { userId: principal.userId });
  }

  // -----------------------------------------------------------
  // 1. Create Conversation Thread
  // -----------------------------------------------------------

  /**
   * Creates a new Conversation thread scoped to the caller's university,
   * adds the caller as OWNER participant, and optionally records the first user message.
   */
  static async createConversation(
    principal: SessionPrincipal,
    input?: CreateConversationInput,
  ): Promise<ConversationWithDetails> {
    const universityId = principal.universityId;

    // 1. Resolve & Validate Active Membership
    const activeMembershipId = input?.activeMembershipId ?? principal.membershipId;
    if (activeMembershipId) {
      const membership = await this.withTenant(principal, (tx) => tx.universityMembership.findFirst({
        where: {
          id: activeMembershipId,
          universityId,
          userId: principal.userId,
          membershipStatus: "ACTIVE",
          leftAt: null,
        },
      }));

      if (!membership) {
        throw new InvalidConversationOperationError(
          `Membership '${activeMembershipId}' is invalid or does not belong to active university.`,
        );
      }
    }

    // 2. Validate Event (if specified)
    if (input?.eventId) {
      if (!isUuid(input.eventId)) {
        throw new InvalidConversationOperationError(`Invalid eventId format '${input.eventId}'.`);
      }

      const event = await this.withTenant(principal, (tx) => tx.event.findFirst({
        where: {
          id: input.eventId,
          universityId,
        },
      }));

      if (!event) {
        throw new InvalidConversationOperationError(
          `Event '${input.eventId}' not found in active university.`,
        );
      }
    }

    const title = input?.title?.trim() || "New Conversation";
    const channelType = input?.channelType ?? ChannelType.WEB;
    const externalChatId = input?.externalChatId?.trim() || null;

    // 3. Create Conversation & Participant in a transaction
    const conversation = await withTenantContext(universityId, async (tx) => {
      const created = await tx.conversation.create({
        data: {
          universityId,
          activeMembershipId,
          eventId: input?.eventId ?? null,
          title,
          channelType,
          externalChatId,
          isPinned: false,
          status: CommonStatus.ACTIVE,
          lastMessageAt: new Date(),
        },
      });

      // Add caller as conversation owner
      await tx.conversationParticipant.create({
        data: {
          conversationId: created.id,
          userId: principal.userId,
          universityMembershipId: activeMembershipId,
          role: "OWNER",
        },
      });

      // Optional initial message
      if (input?.initialMessage && input.initialMessage.trim().length > 0) {
        await tx.message.create({
          data: {
            conversationId: created.id,
            senderType: MessageSenderType.USER,
            senderUserId: principal.userId,
            senderMembershipId: activeMembershipId,
            content: input.initialMessage.trim(),
          },
        });
      }

      return created;
    }, { userId: principal.userId, eventId: input?.eventId });

    return (await this.loadConversation(principal, conversation.id)) as ConversationWithDetails;
  }

  // -----------------------------------------------------------
  // 2. List Conversations
  // -----------------------------------------------------------

  /**
   * Lists conversation threads for the caller in their current university context.
   * Pinned conversations are sorted first, followed by most recent activity.
   */
  static async listConversations(
    principal: SessionPrincipal,
    filter?: ListConversationsFilter,
  ): Promise<{ items: ConversationWithDetails[]; total: number }> {
    const universityId = principal.universityId;
    const status = filter?.status ?? CommonStatus.ACTIVE;
    const limit = Math.min(Math.max(filter?.limit ?? 20, 1), 100);
    const offset = Math.max(filter?.offset ?? 0, 0);

    const whereClause: Prisma.ConversationWhereInput = {
      universityId,
      status,
      // User must be a participant in the conversation
      participants: {
        some: {
          userId: principal.userId,
        },
      },
      ...(filter?.channelType ? { channelType: filter.channelType } : {}),
      ...(filter?.eventId ? { eventId: filter.eventId } : {}),
      ...(filter?.isPinned !== undefined ? { isPinned: filter.isPinned } : {}),
      ...(filter?.search
        ? {
            title: {
              contains: filter.search.trim(),
              mode: "insensitive",
            },
          }
        : {}),
    };

    const [total, items] = await this.withTenant(principal, (tx) => Promise.all([
      tx.conversation.count({ where: whereClause }),
      tx.conversation.findMany({
        where: whereClause,
        include: {
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                  avatarUrl: true,
                },
              },
            },
          },
          event: {
            select: {
              id: true,
              title: true,
              slug: true,
              status: true,
            },
          },
          _count: {
            select: {
              messages: true,
              participants: true,
            },
          },
        },
        orderBy: [{ isPinned: "desc" }, { lastMessageAt: "desc" }],
        take: limit,
        skip: offset,
      }),
    ]));

    return {
      items: items as unknown as ConversationWithDetails[],
      total,
    };
  }

  // -----------------------------------------------------------
  // 3. Load Conversation
  // -----------------------------------------------------------

  /**
   * Loads a specific conversation thread by ID with participants, active event,
   * and optional message history.
   */
  static async loadConversation(
    principal: SessionPrincipal,
    conversationId: string,
    options?: LoadConversationOptions,
  ): Promise<ConversationWithDetails> {
    if (!isUuid(conversationId)) {
      throw new ConversationNotFoundError(conversationId);
    }

    const conversation = await this.withTenant(principal, (tx) => tx.conversation.findFirst({
      where: {
        id: conversationId,
        universityId: principal.universityId,
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                avatarUrl: true,
              },
            },
          },
        },
        event: {
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
          },
        },
        _count: {
          select: {
            messages: true,
            participants: true,
          },
        },
      },
    }));

    if (!conversation) {
      throw new ConversationNotFoundError(conversationId);
    }

    // Verify caller participation
    const isParticipant = conversation.participants.some((p) => p.userId === principal.userId);
    if (!isParticipant && !principal.isSuperAdmin) {
      throw new ConversationAccessDeniedError(conversationId, principal.userId);
    }

    // Load messages if requested
    let messages: Message[] | undefined;
    if (options?.includeMessages) {
      const messageLimit = Math.min(Math.max(options.messageLimit ?? 50, 1), 200);
      const messageOrder = options.messageOrder ?? "asc";

      messages = await this.withTenant(principal, (tx) => tx.message.findMany({
        where: {
          conversationId,
        },
        include: {
          attachments: {
            include: {
              file: true,
            },
          },
        },
        orderBy: {
          createdAt: messageOrder,
        },
        take: messageLimit,
      }));
    }

    return {
      ...conversation,
      messages,
    } as unknown as ConversationWithDetails;
  }

  // -----------------------------------------------------------
  // 4. Pin / Unpin Conversation
  // -----------------------------------------------------------

  /**
   * Sets the isPinned status of a conversation.
   */
  static async pinConversation(
    principal: SessionPrincipal,
    conversationId: string,
    isPinned = true,
  ): Promise<Conversation> {
    await this.verifyCallerAccess(principal, conversationId);

    return await this.withTenant(principal, (tx) => tx.conversation.update({
      where: { id: conversationId },
      data: { isPinned },
    }));
  }

  // -----------------------------------------------------------
  // 5. Rename Conversation
  // -----------------------------------------------------------

  /**
   * Renames the title of a conversation thread.
   */
  static async renameConversation(
    principal: SessionPrincipal,
    conversationId: string,
    newTitle: string,
  ): Promise<Conversation> {
    const trimmedTitle = newTitle.trim();
    if (!trimmedTitle || trimmedTitle.length > 255) {
      throw new InvalidConversationOperationError(
        "Conversation title must be between 1 and 255 characters long.",
      );
    }

    await this.verifyCallerAccess(principal, conversationId);

    return await this.withTenant(principal, (tx) => tx.conversation.update({
      where: { id: conversationId },
      data: { title: trimmedTitle },
    }));
  }

  // -----------------------------------------------------------
  // 6. Set Active Membership on Conversation
  // -----------------------------------------------------------

  /**
   * Updates the active university membership associated with this conversation thread.
   */
  static async setActiveMembership(
    principal: SessionPrincipal,
    conversationId: string,
    membershipId: string,
  ): Promise<Conversation> {
    if (!isUuid(membershipId)) {
      throw new InvalidConversationOperationError("Invalid membershipId UUID format.");
    }

    await this.verifyCallerAccess(principal, conversationId);

    // Validate membership belongs to user and is in the same university
    const membership = await this.withTenant(principal, (tx) => tx.universityMembership.findFirst({
      where: {
        id: membershipId,
        universityId: principal.universityId,
        userId: principal.userId,
        membershipStatus: "ACTIVE",
        leftAt: null,
      },
    }));

    if (!membership) {
      throw new InvalidConversationOperationError(
        `Active membership '${membershipId}' not found for user in this university.`,
      );
    }

    return await this.withTenant(principal, (tx) => tx.conversation.update({
      where: { id: conversationId },
      data: { activeMembershipId: membership.id },
    }));
  }

  // -----------------------------------------------------------
  // 7. Set Event ID on Conversation
  // -----------------------------------------------------------

  /**
   * Links or unlinks an active Event to the conversation thread.
   */
  static async setEventId(
    principal: SessionPrincipal,
    conversationId: string,
    eventId: string | null,
  ): Promise<Conversation> {
    await this.verifyCallerAccess(principal, conversationId);

    if (eventId) {
      if (!isUuid(eventId)) {
        throw new InvalidConversationOperationError("Invalid eventId UUID format.");
      }

      const event = await this.withTenant(principal, (tx) => tx.event.findFirst({
        where: {
          id: eventId,
          universityId: principal.universityId,
        },
      }));

      if (!event) {
        throw new InvalidConversationOperationError(
          `Event '${eventId}' not found in active university.`,
        );
      }
    }

    return await this.withTenant(principal, (tx) => tx.conversation.update({
      where: { id: conversationId },
      data: { eventId },
    }));
  }

  // -----------------------------------------------------------
  // 8. Archive & Delete Conversation
  // -----------------------------------------------------------

  /**
   * Soft-archives a conversation thread.
   */
  static async archiveConversation(
    principal: SessionPrincipal,
    conversationId: string,
  ): Promise<Conversation> {
    await this.verifyCallerAccess(principal, conversationId);

    return await this.withTenant(principal, (tx) => tx.conversation.update({
      where: { id: conversationId },
      data: { status: CommonStatus.ARCHIVED },
    }));
  }

  /**
   * Permanently deletes a conversation thread and cascades its messages/participants.
   */
  static async deleteConversation(
    principal: SessionPrincipal,
    conversationId: string,
  ): Promise<void> {
    await this.verifyCallerAccess(principal, conversationId);

    await this.withTenant(principal, (tx) => tx.conversation.delete({
      where: { id: conversationId },
    }));
  }

  // -----------------------------------------------------------
  // 9. Append Message Helper
  // -----------------------------------------------------------

  /**
   * Appends a message to the conversation and updates `lastMessageAt`.
   */
  static async appendMessage(
    conversationId: string,
    params: {
      content: string;
      senderType?: MessageSenderType;
      senderUserId?: string | null;
      senderMembershipId?: string | null;
      uiPayload?: Prisma.InputJsonValue;
      messageMetadata?: Prisma.InputJsonValue;
      tokensUsed?: number | null;
      universityId?: string;
      userId?: string | null;
    },
  ): Promise<Message> {
    const senderType = params.senderType ?? MessageSenderType.USER;

    const transaction = async (tx: Prisma.TransactionClient) => {
      const msg = await tx.message.create({
        data: {
          conversationId,
          senderType,
          senderUserId: params.senderUserId ?? null,
          senderMembershipId: params.senderMembershipId ?? null,
          content: params.content,
          uiPayload: params.uiPayload ?? undefined,
          messageMetadata: params.messageMetadata ?? undefined,
          tokensUsed: params.tokensUsed ?? null,
        },
      });

      await tx.conversation.update({
        where: { id: conversationId },
        data: { lastMessageAt: new Date() },
      });

      return msg;
    };
    const message = params.universityId
      ? await withTenantContext(params.universityId, transaction, { userId: params.userId ?? undefined })
      : process.env.EVENTFLOW_ALLOW_ADMIN_TEST_CLIENT === "true"
        ? await prisma.$transaction(transaction)
        : (() => { throw new InvalidConversationOperationError("A trusted university context is required to append a message."); })();

    return message;
  }

  // -----------------------------------------------------------
  // 10. PostgreSQL Advisory Lock (pg_try_advisory_xact_lock)
  // -----------------------------------------------------------

  /**
   * Attempts to acquire an exclusive, transaction-scoped PostgreSQL advisory lock
   * on the given conversationId. Returns true if lock was acquired, false if held by another turn.
   */
  static async tryAcquireLock(
    tx: Prisma.TransactionClient,
    conversationId: string,
  ): Promise<boolean> {
    const lockKey = hashUuidToBigInt(conversationId);
    const result = await tx.$queryRaw<{ locked: boolean }[]>`
      SELECT pg_try_advisory_xact_lock(${lockKey}) as locked
    `;
    return result[0]?.locked === true;
  }

  /**
   * Acquires the advisory lock or throws ConversationLockedError if another turn is active.
   */
  static async acquireLockOrThrow(
    tx: Prisma.TransactionClient,
    conversationId: string,
  ): Promise<void> {
    const acquired = await this.tryAcquireLock(tx, conversationId);
    if (!acquired) {
      throw new ConversationLockedError(
        `Conversation '${conversationId}' is currently busy with an in-flight agent run. Please wait.`,
        conversationId,
      );
    }
  }

  /**
   * Executes a callback within a transactional scope guarded by the conversation's advisory lock.
   * Serializes agent runs on the conversation and automatically releases the lock upon completion/failure.
   */
  static async withConversationLock<T>(
    conversationId: string,
    callback: (tx: Prisma.TransactionClient) => Promise<T>,
    scope?: { universityId?: string; userId?: string | null },
  ): Promise<T> {
    const transaction = async (tx: Prisma.TransactionClient) => {
      await this.acquireLockOrThrow(tx, conversationId);
      return await callback(tx);
    };
    if (scope?.universityId) {
      return withTenantContext(scope.universityId, transaction, { userId: scope.userId ?? undefined });
    }
    if (process.env.EVENTFLOW_ALLOW_ADMIN_TEST_CLIENT === "true") return prisma.$transaction(transaction);
    throw new InvalidConversationOperationError("A trusted university context is required for conversation locks.");
  }

  // -----------------------------------------------------------
  // Helper: Verify Caller Access
  // -----------------------------------------------------------

  private static async verifyCallerAccess(
    principal: SessionPrincipal,
    conversationId: string,
  ): Promise<Conversation> {
    if (!isUuid(conversationId)) {
      throw new ConversationNotFoundError(conversationId);
    }

    const conversation = await this.withTenant(principal, (tx) => tx.conversation.findFirst({
      where: {
        id: conversationId,
        universityId: principal.universityId,
      },
      include: {
        participants: true,
      },
    }));

    if (!conversation) {
      throw new ConversationNotFoundError(conversationId);
    }

    const isParticipant = conversation.participants.some((p) => p.userId === principal.userId);

    if (!isParticipant && !principal.isSuperAdmin) {
      throw new ConversationAccessDeniedError(conversationId, principal.userId);
    }

    return conversation;
  }
}

export const conversationService = ConversationService;
export default ConversationService;
