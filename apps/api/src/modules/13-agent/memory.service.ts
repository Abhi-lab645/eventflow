import crypto from "node:crypto";
import pino from "pino";
import {
  withTenantContext,
  Prisma,
  MemoryScope,
  MembershipStatus,
  type AgentMemory,
  type MemorySource,
} from "@eventflow/db";
import type { SessionPrincipal } from "../../core/identity.resolver";
import { AuditService } from "../../core/audit.service";
import {
  type SaveMemoryInput,
  type UpdateMemoryInput,
  type MemoryQueryFilter,
  type MemoryRecordDto,
  type MemoryServiceOptions,
} from "./memory.types";
import {
  SaveMemoryInputSchema,
  UpdateMemoryInputSchema,
  MemoryQueryFilterSchema,
  normalizeMemoryKey,
} from "./memory.schemas";

const logger = pino({
  name: "memory-service",
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === "test" ? "silent" : "info"),
});

// =============================================================
// DOMAIN ERRORS
// =============================================================

export class MemoryServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MemoryServiceError";
  }
}

export class MemoryNotFoundError extends MemoryServiceError {
  public readonly memoryId: string;

  constructor(memoryId: string) {
    super(`Memory record '${memoryId}' not found.`);
    this.name = "MemoryNotFoundError";
    this.memoryId = memoryId;
  }
}

export class MemoryAccessDeniedError extends MemoryServiceError {
  public readonly memoryId?: string;

  constructor(
    message = "You do not have permission to perform this memory operation.",
    memoryId?: string,
  ) {
    super(message);
    this.name = "MemoryAccessDeniedError";
    this.memoryId = memoryId;
  }
}

export class MemoryValidationError extends MemoryServiceError {
  public readonly errors: string[];

  constructor(message: string, errors: string[] = []) {
    super(message);
    this.name = "MemoryValidationError";
    this.errors = errors;
  }
}

export class MemoryConcurrencyError extends MemoryServiceError {
  constructor(message = "Memory operation failed due to a concurrent modification. Please retry.") {
    super(message);
    this.name = "MemoryConcurrencyError";
  }
}

// =============================================================
// HELPER: HASH LOGICAL KEY TO BIGINT ADVISORY LOCK
// =============================================================

/**
 * Computes a deterministic 64-bit BigInt hash for PostgreSQL transaction-scoped advisory locks.
 * Serializes concurrent writes for the exact same logical memory identity.
 */
export function computeMemoryLockKey(
  universityId: string,
  scope: MemoryScope,
  agentType: string,
  memoryKey: string,
  discriminator?: string | null,
): bigint {
  const composite = `${universityId.toLowerCase()}:${scope}:${discriminator || ""}:${agentType.toLowerCase()}:${memoryKey.toLowerCase()}`;
  const hash = crypto.createHash("sha256").update(composite).digest();
  return hash.readBigInt64BE(0);
}

// =============================================================
// MEMORY SERVICE IMPLEMENTATION
// =============================================================

export class MemoryService {
  /**
   * Stores a durable memory record under strict scope and tenant validation.
   * Uses PostgreSQL transaction-scoped advisory locking to serialize concurrent writes
   * and prevent duplicates across all scopes.
   */
  async save(
    principal: SessionPrincipal,
    input: SaveMemoryInput,
    options?: MemoryServiceOptions,
  ): Promise<MemoryRecordDto> {
    this.assertActiveMembership(principal);

    // 1. Validate payload schema
    const parsed = SaveMemoryInputSchema.safeParse(input);
    if (!parsed.success) {
      const errMsgs = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
      throw new MemoryValidationError(`Invalid memory input: ${errMsgs.join("; ")}`, errMsgs);
    }
    const data = parsed.data;

    // 2. Validate scope-specific authorization & ownership
    const targetEventId = data.scope === MemoryScope.EVENT ? data.eventId! : null;
    await this.validateScopeSavePermissions(principal, data.scope, targetEventId);

    // 3. Validate source provenance if provided
    if (data.source) {
      await this.validateSourceProvenance(
        principal,
        data.scope,
        data.source.sourceType,
        data.source.sourceId,
      );
    }

    // 4. Compute deterministic advisory lock key for concurrency safety
    const lockDiscriminator =
      data.scope === MemoryScope.USER
        ? principal.membershipId
        : data.scope === MemoryScope.EVENT
          ? targetEventId
          : null;

    const lockKey = computeMemoryLockKey(
      principal.universityId,
      data.scope,
      data.agentType,
      data.memoryKey,
      lockDiscriminator,
    );

    // 5. Execute in tenant transaction guarded by advisory lock
    return await withTenantContext(
      principal.universityId,
      async (tx) => {
        // Acquire PostgreSQL transaction advisory lock (released automatically on commit/rollback)
        let acquired = false;
        for (let attempt = 0; attempt < 50; attempt++) {
          const lockRes = await tx.$queryRaw<{ locked: boolean }[]>`
          SELECT pg_try_advisory_xact_lock(${lockKey}) as locked
        `;
          if (lockRes[0]?.locked) {
            acquired = true;
            break;
          }
          await new Promise((resolve) => setTimeout(resolve, 20));
        }
        if (!acquired) {
          throw new MemoryConcurrencyError(
            `Could not acquire advisory lock for memory key '${data.memoryKey}'. Please retry.`,
          );
        }

        // Check for existing record matching logical identity
        let existing: (AgentMemory & { sources: MemorySource[] }) | null = null;

        if (data.scope === MemoryScope.USER) {
          existing = await tx.agentMemory.findFirst({
            where: {
              universityId: principal.universityId,
              scope: MemoryScope.USER,
              membershipId: principal.membershipId,
              agentType: data.agentType,
              memoryKey: data.memoryKey,
            },
            include: { sources: true },
          });
        } else if (data.scope === MemoryScope.EVENT) {
          existing = await tx.agentMemory.findFirst({
            where: {
              universityId: principal.universityId,
              scope: MemoryScope.EVENT,
              entityType: "Event",
              entityId: targetEventId,
              agentType: data.agentType,
              memoryKey: data.memoryKey,
            },
            include: { sources: true },
          });
        } else {
          // TENANT scope
          existing = await tx.agentMemory.findFirst({
            where: {
              universityId: principal.universityId,
              scope: MemoryScope.TENANT,
              agentType: data.agentType,
              memoryKey: data.memoryKey,
            },
            include: { sources: true },
          });
        }

        let savedRecord: AgentMemory & { sources: MemorySource[] };

        if (existing) {
          // Update existing record
          savedRecord = await tx.agentMemory.update({
            where: { id: existing.id },
            data: {
              memoryValue: data.memoryValue,
              confidenceScore:
                data.confidenceScore !== undefined
                  ? data.confidenceScore
                  : existing.confidenceScore,
              expiresAt: data.expiresAt !== undefined ? data.expiresAt : existing.expiresAt,
            },
            include: { sources: true },
          });

          // Add source provenance if new
          if (data.source) {
            const alreadyLinked = existing.sources.some(
              (s) =>
                s.sourceType === data.source!.sourceType &&
                s.sourceId === (data.source!.sourceId ?? null),
            );
            if (!alreadyLinked) {
              const newSource = await tx.memorySource.create({
                data: {
                  agentMemoryId: existing.id,
                  sourceType: data.source.sourceType,
                  sourceId: data.source.sourceId ?? null,
                },
              });
              savedRecord.sources.push(newSource);
            }
          }
        } else {
          // Create new record
          savedRecord = await tx.agentMemory.create({
            data: {
              universityId: principal.universityId,
              membershipId: data.scope === MemoryScope.USER ? principal.membershipId : null,
              scope: data.scope,
              agentType: data.agentType,
              entityType: data.scope === MemoryScope.EVENT ? "Event" : null,
              entityId: data.scope === MemoryScope.EVENT ? targetEventId : null,
              memoryKey: data.memoryKey,
              memoryValue: data.memoryValue,
              confidenceScore: data.confidenceScore ?? null,
              expiresAt: data.expiresAt ?? null,
              sources: data.source
                ? {
                    create: [
                      {
                        sourceType: data.source.sourceType,
                        sourceId: data.source.sourceId ?? null,
                      },
                    ],
                  }
                : undefined,
            },
            include: { sources: true },
          });
        }

        // Record audit log
        await AuditService.record({
          action: existing ? "memory.update" : "memory.create",
          entityType: "AgentMemory",
          entityId: savedRecord.id,
          principal,
          correlationId: options?.correlationId,
          newValues: {
            scope: savedRecord.scope,
            agentType: savedRecord.agentType,
            memoryKey: savedRecord.memoryKey,
            expiresAt: savedRecord.expiresAt,
          },
          tx,
        });

        return this.serializeMemory(savedRecord);
      },
      { userId: principal.userId, eventId: targetEventId ?? undefined },
    );
  }

  /**
   * Retrieves an authorized memory record by ID.
   * Enforces scope isolation:
   * - USER: must match principal.membershipId
   * - EVENT: must be authorized to access event
   * - TENANT: must be active member of university
   * Filters out expired memories automatically.
   */
  async get(
    principal: SessionPrincipal,
    memoryId: string,
    options?: MemoryServiceOptions,
  ): Promise<MemoryRecordDto | null> {
    this.assertActiveMembership(principal);

    const memory = await withTenantContext(
      principal.universityId,
      (tx) =>
        tx.agentMemory.findFirst({
          where: {
            id: memoryId,
            universityId: principal.universityId,
          },
          include: { sources: true },
        }),
      { userId: principal.userId, eventId: options?.eventId },
    );

    if (!memory) {
      return null;
    }

    // Check expiration
    if (memory.expiresAt && memory.expiresAt.getTime() <= Date.now()) {
      return null;
    }

    // Check scope authorization
    const isAuthorized = await this.checkReadAuthorization(principal, memory);
    if (!isAuthorized) {
      return null;
    }

    return this.serializeMemory(memory);
  }

  /**
   * Lists authorized memory records under strict database WHERE predicates.
   * Expired records are filtered out at the database level by default.
   */
  async list(
    principal: SessionPrincipal,
    filter: MemoryQueryFilter = {},
    options?: MemoryServiceOptions,
  ): Promise<MemoryRecordDto[]> {
    this.assertActiveMembership(principal);

    const parsedFilter = MemoryQueryFilterSchema.parse(filter);
    const now = new Date();

    const where: Prisma.AgentMemoryWhereInput = {
      universityId: principal.universityId,
    };

    // Filter expired memories unless explicitly requested
    if (!parsedFilter.includeExpired) {
      where.OR = [{ expiresAt: null }, { expiresAt: { gt: now } }];
    }

    if (parsedFilter.agentType) {
      where.agentType = parsedFilter.agentType;
    }

    if (parsedFilter.memoryKey) {
      where.memoryKey = normalizeMemoryKey(parsedFilter.memoryKey);
    }

    if (parsedFilter.search) {
      where.memoryValue = {
        contains: parsedFilter.search,
        mode: "insensitive",
      };
    }

    // Apply strict scope predicates
    if (parsedFilter.scope === MemoryScope.USER) {
      where.scope = MemoryScope.USER;
      where.membershipId = principal.membershipId;
    } else if (parsedFilter.scope === MemoryScope.EVENT) {
      where.scope = MemoryScope.EVENT;
      if (parsedFilter.eventId) {
        const canAccess = await this.canAccessEvent(principal, parsedFilter.eventId);
        if (!canAccess) {
          return [];
        }
        where.entityType = "Event";
        where.entityId = parsedFilter.eventId;
      }
    } else if (parsedFilter.scope === MemoryScope.TENANT) {
      where.scope = MemoryScope.TENANT;
    } else {
      // General list: union of USER memories + TENANT memories + authorized EVENT memories
      const scopeOrConditions: Prisma.AgentMemoryWhereInput[] = [
        { scope: MemoryScope.USER, membershipId: principal.membershipId },
        { scope: MemoryScope.TENANT },
      ];

      if (parsedFilter.eventId) {
        const canAccess = await this.canAccessEvent(principal, parsedFilter.eventId);
        if (canAccess) {
          scopeOrConditions.push({
            scope: MemoryScope.EVENT,
            entityType: "Event",
            entityId: parsedFilter.eventId,
          });
        }
      }

      // Combine with expiration filter if present
      if (where.OR) {
        where.AND = [{ OR: where.OR }, { OR: scopeOrConditions }];
        delete where.OR;
      } else {
        where.OR = scopeOrConditions;
      }
    }

    const records = await withTenantContext(
      principal.universityId,
      (tx) =>
        tx.agentMemory.findMany({
          where,
          include: { sources: true },
          orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
          take: parsedFilter.limit || 50,
          skip: parsedFilter.offset || 0,
        }),
      { userId: principal.userId, eventId: parsedFilter.eventId ?? undefined },
    );

    return records.map((r) => this.serializeMemory(r));
  }

  /**
   * Updates an existing authorized memory record.
   * Does not permit changing memory scope (USER -> TENANT or USER -> EVENT).
   */
  async update(
    principal: SessionPrincipal,
    memoryId: string,
    input: UpdateMemoryInput,
    options?: MemoryServiceOptions,
  ): Promise<MemoryRecordDto> {
    this.assertActiveMembership(principal);

    const parsed = UpdateMemoryInputSchema.safeParse(input);
    if (!parsed.success) {
      const errMsgs = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
      throw new MemoryValidationError(`Invalid memory update: ${errMsgs.join("; ")}`, errMsgs);
    }
    const data = parsed.data;

    const memory = await withTenantContext(
      principal.universityId,
      (tx) =>
        tx.agentMemory.findFirst({
          where: {
            id: memoryId,
            universityId: principal.universityId,
          },
          include: { sources: true },
        }),
      { userId: principal.userId, eventId: options?.eventId },
    );

    if (!memory) {
      throw new MemoryNotFoundError(memoryId);
    }

    // Check scope write permissions
    await this.assertWriteAuthorization(principal, memory);

    // Validate source provenance if provided
    if (data.source) {
      await this.validateSourceProvenance(
        principal,
        memory.scope,
        data.source.sourceType,
        data.source.sourceId,
      );
    }

    return await withTenantContext(
      principal.universityId,
      async (tx) => {
        const updated = await tx.agentMemory.update({
          where: { id: memoryId },
          data: {
            memoryValue: data.memoryValue ?? memory.memoryValue,
            confidenceScore:
              data.confidenceScore !== undefined ? data.confidenceScore : memory.confidenceScore,
            expiresAt: data.expiresAt !== undefined ? data.expiresAt : memory.expiresAt,
          },
          include: { sources: true },
        });

        if (data.source) {
          const alreadyLinked = memory.sources.some(
            (s) =>
              s.sourceType === data.source!.sourceType &&
              s.sourceId === (data.source!.sourceId ?? null),
          );
          if (!alreadyLinked) {
            const newSource = await tx.memorySource.create({
              data: {
                agentMemoryId: memory.id,
                sourceType: data.source.sourceType,
                sourceId: data.source.sourceId ?? null,
              },
            });
            updated.sources.push(newSource);
          }
        }

        await AuditService.record({
          action: "memory.update",
          entityType: "AgentMemory",
          entityId: memory.id,
          principal,
          correlationId: options?.correlationId,
          oldValues: { memoryValue: memory.memoryValue, expiresAt: memory.expiresAt },
          newValues: { memoryValue: updated.memoryValue, expiresAt: updated.expiresAt },
          tx,
        });

        return this.serializeMemory(updated);
      },
      {
        userId: principal.userId,
        eventId:
          memory.scope === MemoryScope.EVENT
            ? (options?.eventId ?? memory.entityId ?? undefined)
            : undefined,
      },
    );
  }

  /**
   * Removes an authorized memory record.
   * Cascade deletes associated MemorySource records automatically.
   */
  async remove(
    principal: SessionPrincipal,
    memoryId: string,
    options?: MemoryServiceOptions,
  ): Promise<boolean> {
    this.assertActiveMembership(principal);

    const memory = await withTenantContext(
      principal.universityId,
      (tx) =>
        tx.agentMemory.findFirst({
          where: {
            id: memoryId,
            universityId: principal.universityId,
          },
        }),
      { userId: principal.userId, eventId: options?.eventId },
    );

    if (!memory) {
      throw new MemoryNotFoundError(memoryId);
    }

    // Check scope write/delete permissions
    await this.assertWriteAuthorization(principal, memory);

    await withTenantContext(
      principal.universityId,
      async (tx) => {
        await tx.agentMemory.delete({
          where: { id: memoryId },
        });

        await AuditService.record({
          action: "memory.delete",
          entityType: "AgentMemory",
          entityId: memoryId,
          principal,
          correlationId: options?.correlationId,
          oldValues: {
            scope: memory.scope,
            agentType: memory.agentType,
            memoryKey: memory.memoryKey,
          },
          tx,
        });
      },
      {
        userId: principal.userId,
        eventId:
          memory.scope === MemoryScope.EVENT
            ? (options?.eventId ?? memory.entityId ?? undefined)
            : undefined,
      },
    );

    return true;
  }

  /**
   * Cleans up expired memories within the caller's university tenant scope.
   */
  async cleanupExpired(
    principal: SessionPrincipal,
    options?: MemoryServiceOptions,
  ): Promise<number> {
    this.assertActiveMembership(principal);

    const result = await withTenantContext(
      principal.universityId,
      (tx) =>
        tx.agentMemory.deleteMany({
          where: {
            universityId: principal.universityId,
            expiresAt: {
              not: null,
              lte: new Date(),
            },
          },
        }),
      { userId: principal.userId },
    );

    logger.info(
      {
        universityId: principal.universityId,
        deletedCount: result.count,
        correlationId: options?.correlationId,
      },
      "Expired agent memories cleaned up",
    );

    return result.count;
  }

  // =============================================================
  // AUTHORIZATION & VALIDATION HELPERS
  // =============================================================

  private assertActiveMembership(principal: SessionPrincipal): void {
    if (!principal || !principal.universityId || !principal.membershipId) {
      throw new MemoryAccessDeniedError("Unauthenticated: valid session principal is required.");
    }
    if (principal.membershipStatus !== MembershipStatus.ACTIVE) {
      throw new MemoryAccessDeniedError(
        `University membership is not active (status: ${principal.membershipStatus}).`,
      );
    }
  }

  private async validateScopeSavePermissions(
    principal: SessionPrincipal,
    scope: MemoryScope,
    eventId: string | null,
  ): Promise<void> {
    if (scope === MemoryScope.USER) {
      // Any active member can store their own USER preferences
      return;
    }

    if (scope === MemoryScope.EVENT) {
      if (!eventId) {
        throw new MemoryValidationError("eventId is required for EVENT scope memory.");
      }
      const canManage = await this.canManageEvent(principal, eventId);
      if (!canManage) {
        throw new MemoryAccessDeniedError(
          "You do not have permission to manage memories for this event.",
        );
      }
      return;
    }

    if (scope === MemoryScope.TENANT) {
      // Tenant-wide operational memory requires administrative privileges
      const isAuthorized =
        principal.isSuperAdmin ||
        principal.hasRole("ADMIN") ||
        principal.hasRole("SUPER_ADMIN") ||
        principal.hasPermission("admin.tenant.manage") ||
        principal.hasPermission("policy.manage");

      if (!isAuthorized) {
        throw new MemoryAccessDeniedError(
          "You do not have permission to publish tenant-wide operational memory.",
        );
      }
    }
  }

  private async checkReadAuthorization(
    principal: SessionPrincipal,
    memory: AgentMemory,
  ): Promise<boolean> {
    if (memory.scope === MemoryScope.USER) {
      // Strictly owned by the specific university membership
      return memory.membershipId === principal.membershipId;
    }

    if (memory.scope === MemoryScope.EVENT) {
      if (!memory.entityId) return false;
      return await this.canAccessEvent(principal, memory.entityId);
    }

    if (memory.scope === MemoryScope.TENANT) {
      // Active members of this university can read tenant operational memory
      return memory.universityId === principal.universityId;
    }

    return false;
  }

  private async assertWriteAuthorization(
    principal: SessionPrincipal,
    memory: AgentMemory,
  ): Promise<void> {
    if (memory.scope === MemoryScope.USER) {
      if (memory.membershipId !== principal.membershipId) {
        throw new MemoryAccessDeniedError(
          "You cannot modify another user's private memory.",
          memory.id,
        );
      }
      return;
    }

    if (memory.scope === MemoryScope.EVENT) {
      if (!memory.entityId) {
        throw new MemoryAccessDeniedError("Invalid event memory record.", memory.id);
      }
      const canManage = await this.canManageEvent(principal, memory.entityId);
      if (!canManage) {
        throw new MemoryAccessDeniedError(
          "You do not have permission to modify this event's memory.",
          memory.id,
        );
      }
      return;
    }

    if (memory.scope === MemoryScope.TENANT) {
      const isAuthorized =
        principal.isSuperAdmin ||
        principal.hasRole("ADMIN") ||
        principal.hasRole("SUPER_ADMIN") ||
        principal.hasPermission("admin.tenant.manage") ||
        principal.hasPermission("policy.manage");

      if (!isAuthorized) {
        throw new MemoryAccessDeniedError(
          "You do not have permission to modify tenant-wide operational memory.",
          memory.id,
        );
      }
    }
  }

  private async canAccessEvent(principal: SessionPrincipal, eventId: string): Promise<boolean> {
    const event = await withTenantContext(
      principal.universityId,
      (tx) =>
        tx.event.findFirst({
          where: {
            id: eventId,
            universityId: principal.universityId,
            deletedAt: null,
          },
          select: {
            id: true,
            clubId: true,
            status: true,
            visibility: true,
          },
        }),
      { userId: principal.userId, membershipId: principal.membershipId, eventId },
    );

    if (!event) {
      return false;
    }

    if (principal.isSuperAdmin) {
      return true;
    }

    // Public or internal university events are accessible to members
    if (event.visibility === "PUBLIC" || event.visibility === "INTERNAL") {
      return true;
    }

    // If caller has event.read permission or belongs to event's club
    if (principal.hasPermission("event.read") || principal.hasPermission("event.manage")) {
      return true;
    }

    if (event.clubId && principal.clubMemberships.some((cm) => cm.clubId === event.clubId)) {
      return true;
    }

    return false;
  }

  private async canManageEvent(principal: SessionPrincipal, eventId: string): Promise<boolean> {
    const event = await withTenantContext(
      principal.universityId,
      (tx) =>
        tx.event.findFirst({
          where: {
            id: eventId,
            universityId: principal.universityId,
            deletedAt: null,
          },
          select: {
            id: true,
            clubId: true,
          },
        }),
      { userId: principal.userId, membershipId: principal.membershipId, eventId },
    );

    if (!event) {
      return false;
    }

    if (principal.isSuperAdmin) {
      return true;
    }

    if (principal.hasPermission("event.manage")) {
      return true;
    }

    if (
      event.clubId &&
      (principal.isClubAdmin(event.clubId) ||
        principal.clubMemberships.some((cm) => cm.clubId === event.clubId))
    ) {
      return true;
    }

    return false;
  }

  private async validateSourceProvenance(
    principal: SessionPrincipal,
    scope: MemoryScope,
    sourceType: string,
    sourceId?: string | null,
  ): Promise<void> {
    // If source is a conversation message, ensure it belongs to the current university
    if (sourceType === "CONVERSATION_MESSAGE" && sourceId) {
      const message = await withTenantContext(
        principal.universityId,
        (tx) =>
          tx.message.findFirst({
            where: {
              id: sourceId,
              conversation: {
                universityId: principal.universityId,
              },
            },
            include: {
              conversation: true,
            },
          }),
        { userId: principal.userId, membershipId: principal.membershipId },
      );

      if (!message) {
        throw new MemoryValidationError(
          `Referenced conversation message '${sourceId}' does not exist or belongs to another university.`,
        );
      }

      // If scope is TENANT, disallow linking a private conversation message as public tenant provenance
      if (scope === MemoryScope.TENANT) {
        throw new MemoryValidationError(
          "Private conversation messages cannot be attached as provenance to TENANT-wide memory to protect user privacy.",
        );
      }
    }
  }

  private serializeMemory(record: AgentMemory & { sources?: MemorySource[] }): MemoryRecordDto {
    return {
      id: record.id,
      universityId: record.universityId,
      membershipId: record.membershipId,
      scope: record.scope,
      agentType: record.agentType,
      entityType: record.entityType,
      entityId: record.entityId,
      memoryKey: record.memoryKey,
      memoryValue: record.memoryValue,
      confidenceScore: record.confidenceScore,
      expiresAt: record.expiresAt ? record.expiresAt.toISOString() : null,
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
      sources: (record.sources || []).map((s) => ({
        id: s.id,
        sourceType: s.sourceType,
        sourceId: s.sourceId,
        createdAt: s.createdAt.toISOString(),
      })),
    };
  }
}

// Global default singleton instance
export const memoryService = new MemoryService();

// Re-export types and schemas
export * from "./memory.types";
export * from "./memory.schemas";
