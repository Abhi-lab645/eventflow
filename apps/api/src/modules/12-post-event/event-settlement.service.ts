import { PrismaClient, SettlementStatus } from "@eventflow/db";
import { withTenantContext } from "@eventflow/db";
import {
  CreateSettlementDraftInput,
  DisputeSettlementInput,
  EventSettlementDto,
  FinalizeSettlementInput,
  SessionPrincipal,
} from "@eventflow/shared";
import { FinancialReconciliationService } from "./financial-reconciliation.service";
import {
  SettlementAlreadyFinalizedError,
  SettlementBlockedByDiscrepancyError,
  SettlementNotFoundError,
  UnauthorizedPostEventActionError,
} from "./post-event.errors";

export class EventSettlementService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly reconciliationService: FinancialReconciliationService
  ) {}

  private mapSettlementToDto(
    settlement: any,
    settledByName?: string | null,
    disputedByName?: string | null
  ): EventSettlementDto {
    return {
      id: settlement.id,
      universityId: settlement.universityId,
      eventId: settlement.eventId,
      settledByMembershipId: settlement.settledByMembershipId,
      settledByName: settledByName ?? settlement.settledBy?.user?.fullName ?? null,
      disputedByMembershipId: settlement.disputedByMembershipId,
      disputedByName: disputedByName ?? settlement.disputedBy?.user?.fullName ?? null,
      totalIncomePaise: settlement.totalIncomePaise.toString(),
      totalExpensePaise: settlement.totalExpensePaise.toString(),
      netBalancePaise: settlement.netBalancePaise.toString(),
      settlementStatus: settlement.settlementStatus as SettlementStatus,
      version: settlement.version ?? 1,
      settledAt: settlement.settledAt?.toISOString() ?? null,
      disputedAt: settlement.disputedAt?.toISOString() ?? null,
      disputeReason: settlement.disputeReason ?? null,
      notes: settlement.notes ?? null,
      reconciliationSnapshot: (settlement.reconciliationSnapshot as any) ?? null,
      createdAt: settlement.createdAt.toISOString(),
      updatedAt: settlement.updatedAt.toISOString(),
    };
  }

  async getSettlement(
    eventId: string,
    principal: SessionPrincipal
  ): Promise<EventSettlementDto | null> {
    return withTenantContext(principal.universityId, async (tx) => {
      const settlement = await tx.eventSettlement.findFirst({
        where: { eventId, universityId: principal.universityId },
        include: {
          settledBy: { include: { user: true } },
          disputedBy: { include: { user: true } },
        },
      });

      if (!settlement) {
        return null;
      }

      return this.mapSettlementToDto(settlement);
    });
  }

  async createOrUpdateDraft(
    eventId: string,
    input: CreateSettlementDraftInput,
    principal: SessionPrincipal
  ): Promise<EventSettlementDto> {
    const reconciliation = await this.reconciliationService.reconcileEventFinances(
      eventId,
      principal
    );

    return withTenantContext(principal.universityId, async (tx) => {
      const existing = await tx.eventSettlement.findFirst({
        where: { eventId, universityId: principal.universityId },
      });

      if (existing && existing.settlementStatus === SettlementStatus.SETTLED) {
        throw new SettlementAlreadyFinalizedError(eventId);
      }

      const totalIncomePaise = BigInt(reconciliation.totalIncomePaise);
      const totalExpensePaise = BigInt(reconciliation.totalExpensePaise);
      const netBalancePaise = BigInt(reconciliation.netBalancePaise);

      const settlement = await tx.eventSettlement.upsert({
        where: {
          universityId_eventId: {
            universityId: principal.universityId,
            eventId,
          },
        },
        create: {
          universityId: principal.universityId,
          eventId,
          totalIncomePaise,
          totalExpensePaise,
          netBalancePaise,
          settlementStatus: SettlementStatus.DRAFT,
          notes: input.notes,
          reconciliationSnapshot: reconciliation as any,
        },
        update: {
          totalIncomePaise,
          totalExpensePaise,
          netBalancePaise,
          settlementStatus: SettlementStatus.DRAFT,
          notes: input.notes ?? existing?.notes,
          reconciliationSnapshot: reconciliation as any,
          version: { increment: 1 },
        },
        include: {
          settledBy: { include: { user: true } },
          disputedBy: { include: { user: true } },
        },
      });

      return this.mapSettlementToDto(settlement);
    });
  }

  async submitForReview(
    eventId: string,
    principal: SessionPrincipal
  ): Promise<EventSettlementDto> {
    return withTenantContext(principal.universityId, async (tx) => {
      const settlement = await tx.eventSettlement.findFirst({
        where: { eventId, universityId: principal.universityId },
      });

      if (!settlement) {
        throw new SettlementNotFoundError(eventId);
      }

      if (settlement.settlementStatus === SettlementStatus.SETTLED) {
        throw new SettlementAlreadyFinalizedError(eventId);
      }

      const updated = await tx.eventSettlement.update({
        where: { id: settlement.id },
        data: {
          settlementStatus: SettlementStatus.IN_REVIEW,
          version: { increment: 1 },
        },
        include: {
          settledBy: { include: { user: true } },
          disputedBy: { include: { user: true } },
        },
      });

      return this.mapSettlementToDto(updated);
    });
  }

  async finalizeSettlement(
    eventId: string,
    input: FinalizeSettlementInput,
    principal: SessionPrincipal
  ): Promise<EventSettlementDto> {
    // 1. Authorization check: strictly institutional finance officers or university admins (separation of duties)
    const isAuthorized =
      principal.roles.includes("FINANCE_OFFICER") ||
      principal.roles.includes("UNIVERSITY_ADMIN") ||
      principal.roles.includes("SUPER_ADMIN") ||
      principal.permissions.includes("MANAGE_FINANCES") ||
      principal.permissions.includes("SETTLE_EVENT") ||
      principal.permissions.includes("finance.manage") ||
      principal.permissions.includes("finance.settle");

    if (!isAuthorized) {
      throw new UnauthorizedPostEventActionError(
        "finalize and settle event finances; requires Finance Officer or University Admin authorization"
      );
    }

    // 2. Atomically finalize within transaction with coordinated event & budget locking and fresh reconciliation
    return withTenantContext(principal.universityId, async (tx) => {
      // Canonical coordination lock ordering:
      // 1. Lock event row to serialize with any concurrent financial writers
      await tx.$queryRaw`
        SELECT id FROM public.events
        WHERE id = ${eventId}::uuid AND university_id = ${principal.universityId}::uuid
        FOR UPDATE;
      `;

      // 2. Lock budget row if one exists to coordinate with expense/budget transactions
      await tx.$queryRaw`
        SELECT id FROM public.budgets
        WHERE event_id = ${eventId}::uuid AND university_id = ${principal.universityId}::uuid
        FOR UPDATE;
      `;

      // 3. Perform authoritative reconciliation INSIDE the locked transaction to prevent stale snapshots
      const reconciliation = await this.reconciliationService.reconcileEventFinancesWithTx(
        eventId,
        principal.universityId,
        tx
      );

      if (!reconciliation.canSettle && reconciliation.blockingReasons.length > 0) {
        throw new SettlementBlockedByDiscrepancyError(
          reconciliation.blockingReasons
        );
      }

      const existing = await tx.eventSettlement.findFirst({
        where: { eventId, universityId: principal.universityId },
      });

      if (existing && existing.settlementStatus === SettlementStatus.SETTLED) {
        throw new SettlementAlreadyFinalizedError(eventId);
      }

      const totalIncomePaise = BigInt(reconciliation.totalIncomePaise);
      const totalExpensePaise = BigInt(reconciliation.totalExpensePaise);
      const netBalancePaise = BigInt(reconciliation.netBalancePaise);
      const now = new Date();

      let settled;
      if (existing) {
        settled = await tx.eventSettlement.update({
          where: { id: existing.id },
          data: {
            settlementStatus: SettlementStatus.SETTLED,
            totalIncomePaise,
            totalExpensePaise,
            netBalancePaise,
            settledAt: now,
            settledByMembershipId: principal.membershipId,
            notes: input.notes ?? existing.notes,
            reconciliationSnapshot: reconciliation as any,
            version: { increment: 1 },
          },
          include: {
            settledBy: { include: { user: true } },
            disputedBy: { include: { user: true } },
          },
        });
      } else {
        settled = await tx.eventSettlement.create({
          data: {
            universityId: principal.universityId,
            eventId,
            totalIncomePaise,
            totalExpensePaise,
            netBalancePaise,
            settlementStatus: SettlementStatus.SETTLED,
            settledAt: now,
            settledByMembershipId: principal.membershipId,
            notes: input.notes,
            reconciliationSnapshot: reconciliation as any,
          },
          include: {
            settledBy: { include: { user: true } },
            disputedBy: { include: { user: true } },
          },
        });
      }

      // Record audit log entry
      await tx.auditLog.create({
        data: {
          universityId: principal.universityId,
          userId: principal.userId,
          actorType: "USER",
          action: "SETTLEMENT_FINALIZED",
          entityType: "EventSettlement",
          entityId: settled.id,
          newValues: {
            eventId,
            totalIncomePaise: totalIncomePaise.toString(),
            totalExpensePaise: totalExpensePaise.toString(),
            netBalancePaise: netBalancePaise.toString(),
            settledAt: now.toISOString(),
            settledByMembershipId: principal.membershipId,
          },
        },
      });

      return this.mapSettlementToDto(settled);
    });
  }

  async disputeSettlement(
    eventId: string,
    input: DisputeSettlementInput,
    principal: SessionPrincipal
  ): Promise<EventSettlementDto> {
    return withTenantContext(principal.universityId, async (tx) => {
      const settlement = await tx.eventSettlement.findFirst({
        where: { eventId, universityId: principal.universityId },
      });

      if (!settlement) {
        throw new SettlementNotFoundError(eventId);
      }

      if (settlement.settlementStatus === SettlementStatus.SETTLED) {
        throw new SettlementAlreadyFinalizedError(eventId);
      }

      const now = new Date();
      const updated = await tx.eventSettlement.update({
        where: { id: settlement.id },
        data: {
          settlementStatus: SettlementStatus.DISPUTED,
          disputedAt: now,
          disputedByMembershipId: principal.membershipId,
          disputeReason: input.reason,
          notes: input.notes
            ? `${settlement.notes || ""}\n[Dispute note]: ${input.notes}`.trim()
            : settlement.notes,
          version: { increment: 1 },
        },
        include: {
          settledBy: { include: { user: true } },
          disputedBy: { include: { user: true } },
        },
      });

      await tx.auditLog.create({
        data: {
          universityId: principal.universityId,
          userId: principal.userId,
          actorType: "USER",
          action: "SETTLEMENT_DISPUTED",
          entityType: "EventSettlement",
          entityId: updated.id,
          newValues: {
            eventId,
            disputeReason: input.reason,
            disputedAt: now.toISOString(),
            disputedByMembershipId: principal.membershipId,
          },
        },
      });

      return this.mapSettlementToDto(updated);
    });
  }
}
