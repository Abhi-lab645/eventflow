import { MemoryScope, type AgentMemory, type MemorySource } from "@eventflow/db";
import type { SessionPrincipal } from "../../core/identity.resolver";

export { MemoryScope };

// =============================================================
// SOURCE PROVENANCE
// =============================================================

export interface MemorySourceInput {
  sourceType: string;
  sourceId?: string | null;
}

export interface MemorySourceDto {
  id: string;
  sourceType: string;
  sourceId: string | null;
  createdAt: string;
}

// =============================================================
// SERVICE INPUT DTOs
// =============================================================

export interface SaveMemoryInput {
  scope: MemoryScope;
  agentType: string;
  memoryKey: string;
  memoryValue: string;
  eventId?: string | null;
  confidenceScore?: number | null;
  expiresAt?: Date | string | null;
  source?: MemorySourceInput | null;
}

export interface UpdateMemoryInput {
  memoryValue?: string;
  confidenceScore?: number | null;
  expiresAt?: Date | string | null;
  source?: MemorySourceInput | null;
}

export interface MemoryQueryFilter {
  scope?: MemoryScope;
  agentType?: string;
  memoryKey?: string;
  eventId?: string;
  search?: string;
  includeExpired?: boolean;
  limit?: number;
  offset?: number;
}

// =============================================================
// CLIENT-FACING RECORD DTO
// =============================================================

export interface MemoryRecordDto {
  id: string;
  universityId: string;
  membershipId: string | null;
  scope: MemoryScope;
  agentType: string;
  entityType: string | null;
  entityId: string | null;
  memoryKey: string;
  memoryValue: string;
  confidenceScore: number | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
  sources: MemorySourceDto[];
}

export interface MemoryServiceOptions {
  correlationId?: string;
  /** Required to read or mutate EVENT-scoped memories under PostgreSQL RLS. */
  eventId?: string;
}
