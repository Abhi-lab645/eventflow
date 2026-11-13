import { describe, it, expect } from "vitest";
import { prisma, ActorType } from "@eventflow/db";
import { rupeesToPaise, type SessionPrincipal } from "@eventflow/shared";
import { AuditService, auditService, sanitizeAuditJson } from "../../src/core/audit.service";

describe("AuditService Unit & Integration Tests", () => {
  // =============================================================
  // PART 1: UNIT TESTS
  // =============================================================

  describe("Unit Tests: Sanitization & Diff Computation", () => {
    it("exports AuditService class and singleton auditService", () => {
      expect(AuditService).toBeDefined();
      expect(auditService).toBeInstanceOf(AuditService);
      expect(typeof AuditService.record).toBe("function");
      expect(typeof AuditService.recordDiff).toBe("function");
      expect(typeof AuditService.recordBatch).toBe("function");
      expect(typeof AuditService.computeDiff).toBe("function");
    });

    it("sanitizes BigInt, Dates, and nested objects cleanly for JSON columns", () => {
      const complexObject = {
        amountPaise: 5000000n,
        eventDate: new Date("2026-12-25T10:00:00Z"),
        metadata: {
          tier: "T2",
          approvedPaise: 250000n,
        },
      };

      const sanitized = sanitizeAuditJson(complexObject) as Record<string, any>;
      expect(sanitized).toBeDefined();
      expect(sanitized.amountPaise).toBe("5000000");
      expect(sanitized.eventDate).toBe("2026-12-25T10:00:00.000Z");
      expect(sanitized.metadata.approvedPaise).toBe("250000");
    });

    it("computes entity diffs detecting only changed fields", () => {
      const oldEvent = {
        id: "evt-123",
        title: "Old Annual Tech Fest",
        budgetPaise: 500000n,
        status: "DRAFT",
        venueId: "v-1",
        updatedAt: new Date("2026-01-01"),
      };

      const updatedFields = {
        title: "New Annual Tech Fest 2026",
        budgetPaise: 750000n,
        status: "DRAFT", // Unchanged
        updatedAt: new Date("2026-02-01"), // Ignored by default
      };

      const diff = AuditService.computeDiff(oldEvent, updatedFields);

      expect(diff.changedKeys).toEqual(["title", "budgetPaise"]);
      expect(diff.oldValues).toEqual({
        title: "Old Annual Tech Fest",
        budgetPaise: 500000n,
      });
      expect(diff.newValues).toEqual({
        title: "New Annual Tech Fest 2026",
        budgetPaise: 750000n,
      });
    });

    it("validates required action and entityType fields", async () => {
      await expect(
        AuditService.record({
          action: "",
          entityType: "Event",
        }),
      ).rejects.toThrow("requires a non-empty 'action'");

      await expect(
        AuditService.record({
          action: "event.create",
          entityType: "   ",
        }),
      ).rejects.toThrow("requires a non-empty 'entityType'");
    });
  });

  // =============================================================
  // PART 2: INTEGRATION TESTS WITH POSTGRES DATABASE
  // =============================================================

  describe("Integration Tests: Database Persistence & Queries", () => {
    it("records an AuditLog entry with all fields, BigInt values, and retrieves it", async () => {
      const university = await prisma.university.findFirstOrThrow({
        where: { slug: "iit-bengaluru" },
      });
      const user = await prisma.user.findFirstOrThrow({
        where: { email: "organizer.aarav@iitb.ac.in" },
        include: { memberships: true },
      });
      const membership = user.memberships[0];
      expect(membership).toBeDefined();

      const correlationId = `corr-test-${Date.now()}`;
      const dummyEntityId = "00000000-0000-0000-0000-000000000001";

      const oldValues = {
        title: "Initial Tech Symposium",
        estimatedBudgetPaise: rupeesToPaise(50000), // 5000000n
        capacity: 200,
      };

      const newValues = {
        title: "Expanded Tech Symposium",
        estimatedBudgetPaise: rupeesToPaise(75000), // 7500000n
        capacity: 350,
      };

      // 1. Record AuditLog
      const log = await AuditService.record({
        universityId: university.id,
        userId: user.id,
        actorMembershipId: membership!.id,
        actorType: ActorType.USER,
        correlationId,
        action: "event.update",
        entityType: "Event",
        entityId: dummyEntityId,
        oldValues,
        newValues,
        ipAddress: "192.168.1.100",
        userAgent: "EventFlow-Agent/1.0",
      });

      expect(log.id).toBeDefined();
      expect(log.action).toBe("event.update");
      expect(log.entityType).toBe("Event");
      expect(log.entityId).toBe(dummyEntityId);
      expect(log.universityId).toBe(university.id);
      expect(log.userId).toBe(user.id);
      expect(log.actorMembershipId).toBe(membership!.id);
      expect(log.actorType).toBe(ActorType.USER);
      expect(log.correlationId).toBe(correlationId);
      expect(log.ipAddress).toBe("192.168.1.100");
      expect(log.userAgent).toBe("EventFlow-Agent/1.0");

      // Verify JSON storage of BigInts as strings
      const retrieved = await prisma.auditLog.findUniqueOrThrow({
        where: { id: log.id },
      });
      expect(retrieved.oldValues).toEqual({
        title: "Initial Tech Symposium",
        estimatedBudgetPaise: "5000000",
        capacity: 200,
      });
      expect(retrieved.newValues).toEqual({
        title: "Expanded Tech Symposium",
        estimatedBudgetPaise: "7500000",
        capacity: 350,
      });
    });

    it("automatically derives universityId, userId, and actorMembershipId from SessionPrincipal (Rule D4)", async () => {
      const university = await prisma.university.findFirstOrThrow({
        where: { slug: "iit-bengaluru" },
      });
      const user = await prisma.user.findFirstOrThrow({
        where: { email: "admin@iitb.ac.in" },
        include: { memberships: true },
      });
      const membership = user.memberships[0];
      expect(membership).toBeDefined();

      const principal: SessionPrincipal = {
        userId: user.id,
        membershipId: membership!.id,
        universityId: university.id,
        email: user.email,
        roles: ["UNIVERSITY_ADMIN"],
        permissions: ["event.create", "audit.view"],
      };

      const log = await AuditService.record({
        principal,
        action: "policy.update",
        entityType: "UniversityPolicy",
        newValues: { maxConcurrentEvents: 5 },
      });

      expect(log.universityId).toBe(university.id);
      expect(log.userId).toBe(user.id);
      expect(log.actorMembershipId).toBe(membership!.id);
      expect(log.action).toBe("policy.update");
    });

    it("commits and rolls back atomically when an existing transaction client (tx) is provided", async () => {
      const university = await prisma.university.findFirstOrThrow({
        where: { slug: "iit-bengaluru" },
      });

      const uniqueAction = `tx-rollback-test-${Date.now()}`;

      // Test rollback scenario
      await expect(
        prisma.$transaction(async (tx) => {
          await AuditService.record({
            universityId: university.id,
            action: uniqueAction,
            entityType: "TestEntity",
            tx,
          });

          // Simulate intentional error inside transaction
          throw new Error("Simulated failure to force transaction rollback");
        }),
      ).rejects.toThrow("Simulated failure to force transaction rollback");

      // Verify AuditLog was rolled back and NOT persisted
      const foundLog = await prisma.auditLog.findFirst({
        where: { action: uniqueAction },
      });
      expect(foundLog).toBeNull();
    });

    it("records audit logs automatically via recordDiff", async () => {
      const university = await prisma.university.findFirstOrThrow({
        where: { slug: "iit-bengaluru" },
      });

      const oldVenue = {
        id: "venue-test-1",
        name: "Old Main Auditorium",
        capacity: 500,
        hourlyRatePaise: 100000n,
      };

      const updatedVenue = {
        name: "Renovated Grand Auditorium",
        capacity: 750,
      };

      const log = await AuditService.recordDiff({
        universityId: university.id,
        action: "venue.update",
        entityType: "Venue",
        entityId: "00000000-0000-0000-0000-000000000002",
        oldEntity: oldVenue,
        newEntity: updatedVenue,
      });

      expect(log.action).toBe("venue.update");
      expect(log.oldValues).toEqual({
        name: "Old Main Auditorium",
        capacity: 500,
      });
      expect(log.newValues).toEqual({
        name: "Renovated Grand Auditorium",
        capacity: 750,
      });
    });

    it("records multiple entries in batch using recordBatch", async () => {
      const university = await prisma.university.findFirstOrThrow({
        where: { slug: "iit-bengaluru" },
      });
      const batchId = `batch-${Date.now()}`;

      const count = await AuditService.recordBatch([
        {
          universityId: university.id,
          action: "resource.allocate",
          entityType: "Resource",
          correlationId: batchId,
          newValues: { allocated: true, item: "Projector 4K" },
        },
        {
          universityId: university.id,
          action: "resource.allocate",
          entityType: "Resource",
          correlationId: batchId,
          newValues: { allocated: true, item: "PA System" },
        },
      ]);

      expect(count).toBe(2);

      const logs = await AuditService.findByCorrelationId(batchId);
      expect(logs).toHaveLength(2);
      expect(logs.map((l) => l.action)).toEqual(["resource.allocate", "resource.allocate"]);
    });

    it("queries audit logs by entity, correlation ID, and filtered queries", async () => {
      const university = await prisma.university.findFirstOrThrow({
        where: { slug: "iit-bengaluru" },
      });
      const testEntityId = "00000000-0000-0000-0000-000000000003";

      await AuditService.record({
        universityId: university.id,
        action: "entity.inspect",
        entityType: "AuditTestAggregate",
        entityId: testEntityId,
        actorType: ActorType.SYSTEM,
      });

      const byEntity = await AuditService.findByEntity({
        entityType: "AuditTestAggregate",
        entityId: testEntityId,
        universityId: university.id,
      });

      expect(byEntity.length).toBeGreaterThanOrEqual(1);
      expect(byEntity[0]?.entityType).toBe("AuditTestAggregate");
      expect(byEntity[0]?.entityId).toBe(testEntityId);

      const queryResult = await AuditService.query({
        universityId: university.id,
        entityType: "AuditTestAggregate",
        action: "entity.inspect",
        limit: 10,
      });

      expect(queryResult.total).toBeGreaterThanOrEqual(1);
      expect(queryResult.items[0]?.action).toBe("entity.inspect");
    });
  });
});
