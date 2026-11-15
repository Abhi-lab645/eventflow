import { describe, it, expect } from "vitest";
import { prisma, EventStatus, ActorType, OutboxStatus } from "@eventflow/db";
import { StateMachineService, StateMachineGuard } from "../../src/core/state-machine.service";
import { InvalidStateTransitionError } from "../../src/core/state-machines";

describe("StateMachineService Integration Tests", () => {
  it("exports StateMachineService and StateMachineGuard alias", () => {
    expect(StateMachineService).toBeDefined();
    expect(StateMachineGuard).toBe(StateMachineService);
    expect(typeof StateMachineService.transition).toBe("function");
  });

  it("successfully transitions entity, writes EntityStatusHistory and OutboxEvent atomically", async () => {
    // 1. Fetch seed university and category
    const university = await prisma.university.findFirstOrThrow({
      where: { slug: "iit-bengaluru" },
    });
    const category = await prisma.eventCategory.findFirstOrThrow({
      where: { universityId: university.id },
    });
    const organizer = await prisma.user.findFirstOrThrow({
      where: { email: "organizer.aarav@iitb.ac.in" },
      include: { memberships: true },
    });
    const membership = organizer.memberships[0];
    expect(membership).toBeDefined();
    if (!membership) throw new Error("Membership not found for organizer");

    const uniqueSlug = `sm-integration-${Date.now()}`;

    // 2. Create a test event in DRAFT status
    const event = await prisma.event.create({
      data: {
        universityId: university.id,
        categoryId: category.id,
        title: "State Machine Integration Event",
        slug: uniqueSlug,
        startTime: new Date("2026-10-15T09:00:00Z"),
        endTime: new Date("2026-10-15T18:00:00Z"),
        status: EventStatus.DRAFT,
      },
    });

    expect(event.status).toBe(EventStatus.DRAFT);

    // 3. Execute guarded transition: DRAFT -> PROPOSED
    const result = await StateMachineService.transition({
      universityId: university.id,
      entityType: "Event",
      entityId: event.id,
      machineName: "EventStatus",
      toStatus: EventStatus.PROPOSED,
      actorType: ActorType.USER,
      actorMembershipId: membership.id,
      reason: "Formal proposal submitted by student organizer",
      metadata: { submissionSource: "web_chat" },
    });

    // 4. Assert entity updated
    expect(result.entity.status).toBe(EventStatus.PROPOSED);

    // 5. Assert EntityStatusHistory row created
    expect(result.history).toBeDefined();
    expect(result.history.entityType).toBe("Event");
    expect(result.history.entityId).toBe(event.id);
    expect(result.history.fromStatus).toBe(EventStatus.DRAFT);
    expect(result.history.toStatus).toBe(EventStatus.PROPOSED);
    expect(result.history.actorMembershipId).toBe(membership.id);
    expect(result.history.reason).toContain("Formal proposal");

    // 6. Assert OutboxEvent row created
    expect(result.outboxEvent).toBeDefined();
    expect(result.outboxEvent.aggregateType).toBe("Event");
    expect(result.outboxEvent.aggregateId).toBe(event.id);
    expect(result.outboxEvent.status).toBe(OutboxStatus.PENDING);
    expect(result.outboxEvent.eventType).toBe("event.proposed");

    const payload = result.outboxEvent.payload as Record<string, unknown>;
    expect(payload.fromStatus).toBe(EventStatus.DRAFT);
    expect(payload.toStatus).toBe(EventStatus.PROPOSED);

    // Verify in database directly
    const dbEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(dbEvent.status).toBe(EventStatus.PROPOSED);

    const dbHistory = await prisma.entityStatusHistory.findFirst({
      where: { entityId: event.id, toStatus: EventStatus.PROPOSED },
    });
    expect(dbHistory).toBeDefined();

    const dbOutbox = await prisma.outboxEvent.findFirst({
      where: { aggregateId: event.id, eventType: "event.proposed" },
    });
    expect(dbOutbox).toBeDefined();
  });

  it("rejects illegal transitions and rolls back all database changes", async () => {
    const university = await prisma.university.findFirstOrThrow({
      where: { slug: "iit-bengaluru" },
    });
    const category = await prisma.eventCategory.findFirstOrThrow({
      where: { universityId: university.id },
    });

    const uniqueSlug = `illegal-trans-${Date.now()}`;

    // Create event in DRAFT
    const event = await prisma.event.create({
      data: {
        universityId: university.id,
        categoryId: category.id,
        title: "Illegal Transition Test Event",
        slug: uniqueSlug,
        startTime: new Date("2026-10-20T09:00:00Z"),
        endTime: new Date("2026-10-20T18:00:00Z"),
        status: EventStatus.DRAFT,
      },
    });

    // Attempt illegal transition DRAFT -> COMPLETED
    await expect(
      StateMachineService.transition({
        universityId: university.id,
        entityType: "Event",
        entityId: event.id,
        machineName: "EventStatus",
        toStatus: EventStatus.COMPLETED,
      }),
    ).rejects.toThrow(InvalidStateTransitionError);

    // Verify entity status was NOT changed in database
    const dbEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(dbEvent.status).toBe(EventStatus.DRAFT);

    // Verify NO history or outbox was written
    const historyCount = await prisma.entityStatusHistory.count({
      where: { entityId: event.id },
    });
    expect(historyCount).toBe(0);

    const outboxCount = await prisma.outboxEvent.count({
      where: { aggregateId: event.id },
    });
    expect(outboxCount).toBe(0);
  });

  it("supports passing an external transaction client", async () => {
    const university = await prisma.university.findFirstOrThrow({
      where: { slug: "iit-bengaluru" },
    });
    const category = await prisma.eventCategory.findFirstOrThrow({
      where: { universityId: university.id },
    });

    const uniqueSlug = `ext-tx-${Date.now()}`;

    const event = await prisma.event.create({
      data: {
        universityId: university.id,
        categoryId: category.id,
        title: "External Tx Test Event",
        slug: uniqueSlug,
        startTime: new Date("2026-10-25T09:00:00Z"),
        endTime: new Date("2026-10-25T18:00:00Z"),
        status: EventStatus.DRAFT,
      },
    });

    // Run transition inside an explicit outer transaction
    await prisma.$transaction(async (tx) => {
      await StateMachineGuard.transition({
        universityId: university.id,
        entityType: "Event",
        entityId: event.id,
        machineName: "EventStatus",
        toStatus: EventStatus.PROPOSED,
        tx,
      });

      // Further transition within same transaction
      await StateMachineGuard.transition({
        universityId: university.id,
        entityType: "Event",
        entityId: event.id,
        machineName: "EventStatus",
        toStatus: EventStatus.UNDER_REVIEW,
        tx,
      });
    });

    const finalEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(finalEvent.status).toBe(EventStatus.UNDER_REVIEW);

    const histories = await prisma.entityStatusHistory.findMany({
      where: { entityId: event.id },
      orderBy: { createdAt: "asc" },
    });
    expect(histories).toHaveLength(2);
    expect(histories[0]?.toStatus).toBe(EventStatus.PROPOSED);
    expect(histories[1]?.toStatus).toBe(EventStatus.UNDER_REVIEW);
  });
});
