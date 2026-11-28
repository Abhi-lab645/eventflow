import { describe, it, expect } from "vitest";
import {
  prisma,
  EventStatus,
  ProposalStatus,
  ApprovalRequestStatus,
  TaskStatus,
  BookingStatus,
  RegistrationStatus,
  TicketStatus,
  WaitlistStatus,
  ExpenseRequestStatus,
  ExpenseStatus,
  IncidentStatus,
  SettlementStatus,
  ActorType,
} from "@eventflow/db";
import {
  StateMachineRegistry,
  isValidTransition,
  assertValidTransition,
  getAllowedTransitions,
  isTerminalState,
  InvalidStateTransitionError,
} from "../../src/core/state-machines";
import { StateMachineService } from "../../src/core/state-machine.service";

describe("Centralized State Machine Registry & Guard Tests", () => {
  // =============================================================
  // PART 1: UNIT TESTS
  // =============================================================

  describe("Unit Tests: State Machine Registry & Rules", () => {
    it("contains all 13 core lifecycle enums", () => {
      const keys = Object.keys(StateMachineRegistry);
      expect(keys).toHaveLength(13);
      expect(keys).toEqual(
        expect.arrayContaining([
          "UniversityStatus",
          "EventStatus",
          "ProposalStatus",
          "ApprovalRequestStatus",
          "TaskStatus",
          "BookingStatus",
          "RegistrationStatus",
          "TicketStatus",
          "WaitlistStatus",
          "ExpenseRequestStatus",
          "ExpenseStatus",
          "IncidentStatus",
          "SettlementStatus",
        ]),
      );
    });

    describe("EventStatus Transitions & Invalid Jumps", () => {
      it("allows valid sequential event lifecycle transitions", () => {
        expect(isValidTransition("EventStatus", EventStatus.DRAFT, EventStatus.PROPOSED)).toBe(
          true,
        );
        expect(
          isValidTransition("EventStatus", EventStatus.PROPOSED, EventStatus.UNDER_REVIEW),
        ).toBe(true);
        expect(
          isValidTransition("EventStatus", EventStatus.UNDER_REVIEW, EventStatus.APPROVED),
        ).toBe(true);
        expect(isValidTransition("EventStatus", EventStatus.APPROVED, EventStatus.PUBLISHED)).toBe(
          true,
        );
        expect(
          isValidTransition("EventStatus", EventStatus.PUBLISHED, EventStatus.REGISTRATION_OPEN),
        ).toBe(true);
        expect(
          isValidTransition(
            "EventStatus",
            EventStatus.REGISTRATION_OPEN,
            EventStatus.REGISTRATION_CLOSED,
          ),
        ).toBe(true);
        expect(
          isValidTransition("EventStatus", EventStatus.REGISTRATION_CLOSED, EventStatus.ONGOING),
        ).toBe(true);
        expect(isValidTransition("EventStatus", EventStatus.ONGOING, EventStatus.COMPLETED)).toBe(
          true,
        );
      });

      it("throws InvalidStateTransitionError on invalid jump from DRAFT directly to PUBLISHED", () => {
        expect(isValidTransition("EventStatus", EventStatus.DRAFT, EventStatus.PUBLISHED)).toBe(
          false,
        );

        expect(() =>
          assertValidTransition("EventStatus", EventStatus.DRAFT, EventStatus.PUBLISHED),
        ).toThrow(InvalidStateTransitionError);

        try {
          assertValidTransition("EventStatus", EventStatus.DRAFT, EventStatus.PUBLISHED);
        } catch (err) {
          expect(err).toBeInstanceOf(InvalidStateTransitionError);
          const e = err as InvalidStateTransitionError;
          expect(e.entity).toBe("EventStatus");
          expect(e.from).toBe("DRAFT");
          expect(e.to).toBe("PUBLISHED");
          expect(e.allowed).toContain("PROPOSED");
          expect(e.allowed).toContain("CANCELLED");
        }
      });

      it("throws InvalidStateTransitionError on invalid jump from DRAFT directly to COMPLETED or ONGOING", () => {
        expect(() =>
          assertValidTransition("EventStatus", EventStatus.DRAFT, EventStatus.COMPLETED),
        ).toThrow(InvalidStateTransitionError);

        expect(() =>
          assertValidTransition("EventStatus", EventStatus.DRAFT, EventStatus.ONGOING),
        ).toThrow(InvalidStateTransitionError);
      });

      it("identifies terminal states correctly", () => {
        expect(isTerminalState("EventStatus", EventStatus.COMPLETED)).toBe(true);
        expect(isTerminalState("EventStatus", EventStatus.CANCELLED)).toBe(true);
        expect(isTerminalState("EventStatus", EventStatus.DRAFT)).toBe(false);
      });
    });

    describe("ProposalStatus Transitions", () => {
      it("allows submission, changes requested, review, and approval", () => {
        expect(
          isValidTransition("ProposalStatus", ProposalStatus.DRAFT, ProposalStatus.SUBMITTED),
        ).toBe(true);
        expect(
          isValidTransition(
            "ProposalStatus",
            ProposalStatus.SUBMITTED,
            ProposalStatus.UNDER_REVIEW,
          ),
        ).toBe(true);
        expect(
          isValidTransition(
            "ProposalStatus",
            ProposalStatus.UNDER_REVIEW,
            ProposalStatus.CHANGES_REQUESTED,
          ),
        ).toBe(true);
        expect(
          isValidTransition(
            "ProposalStatus",
            ProposalStatus.CHANGES_REQUESTED,
            ProposalStatus.SUBMITTED,
          ),
        ).toBe(true);
        expect(
          isValidTransition("ProposalStatus", ProposalStatus.UNDER_REVIEW, ProposalStatus.APPROVED),
        ).toBe(true);
      });

      it("throws on invalid skip from DRAFT directly to APPROVED", () => {
        expect(
          isValidTransition("ProposalStatus", ProposalStatus.DRAFT, ProposalStatus.APPROVED),
        ).toBe(false);
        expect(() =>
          assertValidTransition("ProposalStatus", ProposalStatus.DRAFT, ProposalStatus.APPROVED),
        ).toThrow(InvalidStateTransitionError);
      });
    });

    describe("ApprovalRequestStatus Transitions", () => {
      it("supports review, approval, rejection, and escalation", () => {
        expect(
          isValidTransition(
            "ApprovalRequestStatus",
            ApprovalRequestStatus.PENDING,
            ApprovalRequestStatus.IN_REVIEW,
          ),
        ).toBe(true);
        expect(
          isValidTransition(
            "ApprovalRequestStatus",
            ApprovalRequestStatus.IN_REVIEW,
            ApprovalRequestStatus.APPROVED,
          ),
        ).toBe(true);
        expect(
          isValidTransition(
            "ApprovalRequestStatus",
            ApprovalRequestStatus.IN_REVIEW,
            ApprovalRequestStatus.ESCALATED,
          ),
        ).toBe(true);
      });

      it("throws on invalid transition from APPROVED to PENDING", () => {
        expect(() =>
          assertValidTransition(
            "ApprovalRequestStatus",
            ApprovalRequestStatus.APPROVED,
            ApprovalRequestStatus.PENDING,
          ),
        ).toThrow(InvalidStateTransitionError);
      });
    });

    describe("TaskStatus Transitions", () => {
      it("allows progress, reviews, blocking and reopen", () => {
        expect(isValidTransition("TaskStatus", TaskStatus.TODO, TaskStatus.IN_PROGRESS)).toBe(true);
        expect(isValidTransition("TaskStatus", TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW)).toBe(
          true,
        );
        expect(isValidTransition("TaskStatus", TaskStatus.IN_REVIEW, TaskStatus.COMPLETED)).toBe(
          true,
        );
        expect(isValidTransition("TaskStatus", TaskStatus.COMPLETED, TaskStatus.IN_PROGRESS)).toBe(
          true,
        );
      });

      it("throws on invalid transition from TODO directly to COMPLETED without progress", () => {
        expect(isValidTransition("TaskStatus", TaskStatus.TODO, TaskStatus.COMPLETED)).toBe(false);
        expect(() =>
          assertValidTransition("TaskStatus", TaskStatus.TODO, TaskStatus.COMPLETED),
        ).toThrow(InvalidStateTransitionError);
      });
    });

    describe("BookingStatus, RegistrationStatus & TicketStatus Transitions", () => {
      it("validates booking, registration, and ticket states", () => {
        expect(
          isValidTransition("BookingStatus", BookingStatus.PENDING, BookingStatus.CONFIRMED),
        ).toBe(true);
        expect(
          isValidTransition("BookingStatus", BookingStatus.CONFIRMED, BookingStatus.CANCELLED),
        ).toBe(true);
        expect(
          isValidTransition("BookingStatus", BookingStatus.CANCELLED, BookingStatus.CONFIRMED),
        ).toBe(false);

        expect(
          isValidTransition(
            "RegistrationStatus",
            RegistrationStatus.PENDING_PAYMENT,
            RegistrationStatus.CONFIRMED,
          ),
        ).toBe(true);
        expect(
          isValidTransition(
            "RegistrationStatus",
            RegistrationStatus.CONFIRMED,
            RegistrationStatus.CANCELLED,
          ),
        ).toBe(true);

        expect(isValidTransition("TicketStatus", TicketStatus.ACTIVE, TicketStatus.USED)).toBe(
          true,
        );
        expect(isValidTransition("TicketStatus", TicketStatus.USED, TicketStatus.ACTIVE)).toBe(
          false,
        );
      });
    });

    describe("Waitlist, Expense, Incident & Settlement Transitions", () => {
      it("validates waitlist and expense requests", () => {
        expect(
          isValidTransition("WaitlistStatus", WaitlistStatus.WAITING, WaitlistStatus.OFFERED),
        ).toBe(true);
        expect(
          isValidTransition("WaitlistStatus", WaitlistStatus.OFFERED, WaitlistStatus.ACCEPTED),
        ).toBe(true);
        expect(
          isValidTransition(
            "ExpenseRequestStatus",
            ExpenseRequestStatus.PENDING,
            ExpenseRequestStatus.APPROVED,
          ),
        ).toBe(true);
        expect(
          isValidTransition(
            "ExpenseRequestStatus",
            ExpenseRequestStatus.APPROVED,
            ExpenseRequestStatus.DISBURSED,
          ),
        ).toBe(true);
      });

      it("validates incident management and financial settlement", () => {
        expect(
          isValidTransition("IncidentStatus", IncidentStatus.OPEN, IncidentStatus.INVESTIGATING),
        ).toBe(true);
        expect(
          isValidTransition(
            "IncidentStatus",
            IncidentStatus.INVESTIGATING,
            IncidentStatus.RESOLVED,
          ),
        ).toBe(true);
        expect(
          isValidTransition("IncidentStatus", IncidentStatus.RESOLVED, IncidentStatus.CLOSED),
        ).toBe(true);

        expect(
          isValidTransition("SettlementStatus", SettlementStatus.DRAFT, SettlementStatus.IN_REVIEW),
        ).toBe(true);
        expect(
          isValidTransition(
            "SettlementStatus",
            SettlementStatus.IN_REVIEW,
            SettlementStatus.SETTLED,
          ),
        ).toBe(true);
      });
    });

    describe("Transition Query Utilities", () => {
      it("returns all allowed targets for a state", () => {
        const allowed = getAllowedTransitions("EventStatus", EventStatus.DRAFT);
        expect(allowed).toEqual([EventStatus.PROPOSED, EventStatus.CANCELLED]);
      });

      it("returns empty array for terminal states", () => {
        expect(getAllowedTransitions("EventStatus", EventStatus.COMPLETED)).toEqual([]);
        expect(getAllowedTransitions("TicketStatus", TicketStatus.USED)).toEqual([]);
      });
    });
  });

  // =============================================================
  // PART 2: INTEGRATION TESTS (DATABASE PERSISTENCE & AUDIT HISTORY)
  // =============================================================

  describe("Integration Tests: Database Enforcement & EntityStatusHistory Records", () => {
    it("throws InvalidStateTransitionError and writes NO EntityStatusHistory on invalid jump from DRAFT to PUBLISHED", async () => {
      const university = await prisma.university.findFirstOrThrow({
        where: { slug: "iit-bengaluru" },
      });
      const category = await prisma.eventCategory.findFirstOrThrow({
        where: { universityId: university.id },
      });

      const uniqueSlug = `test-jump-${Date.now()}`;

      // Create event in DRAFT status
      const event = await prisma.event.create({
        data: {
          universityId: university.id,
          categoryId: category.id,
          title: "Invalid Jump Test Event",
          slug: uniqueSlug,
          startTime: new Date("2026-11-01T10:00:00Z"),
          endTime: new Date("2026-11-01T18:00:00Z"),
          status: EventStatus.DRAFT,
        },
      });

      // Attempt invalid transition: DRAFT -> PUBLISHED
      await expect(
        StateMachineService.transition({
          universityId: university.id,
          entityType: "Event",
          entityId: event.id,
          machineName: "EventStatus",
          toStatus: EventStatus.PUBLISHED,
        }),
      ).rejects.toThrow(InvalidStateTransitionError);

      // Verify DB entity remains in DRAFT
      const currentEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(currentEvent.status).toBe(EventStatus.DRAFT);

      // Verify NO EntityStatusHistory rows were created
      const historyRows = await prisma.entityStatusHistory.findMany({
        where: { entityId: event.id },
      });
      expect(historyRows).toHaveLength(0);
    });

    it("records EntityStatusHistory rows with actor attribution and metadata on valid transition", async () => {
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

      const uniqueSlug = `valid-audit-${Date.now()}`;

      const event = await prisma.event.create({
        data: {
          universityId: university.id,
          categoryId: category.id,
          title: "Audited Valid Transition Event",
          slug: uniqueSlug,
          startTime: new Date("2026-11-10T10:00:00Z"),
          endTime: new Date("2026-11-10T18:00:00Z"),
          status: EventStatus.DRAFT,
        },
      });

      // Execute valid transition: DRAFT -> PROPOSED
      const result = await StateMachineService.transition({
        universityId: university.id,
        entityType: "Event",
        entityId: event.id,
        machineName: "EventStatus",
        toStatus: EventStatus.PROPOSED,
        actorType: ActorType.USER,
        actorMembershipId: membership?.id,
        reason: "Event proposal submitted for administrative review",
        metadata: { client: "web_chat", ip: "127.0.0.1" },
      });

      expect(result.entity.status).toBe(EventStatus.PROPOSED);

      // Query database directly to verify EntityStatusHistory row
      const historyRows = await prisma.entityStatusHistory.findMany({
        where: { entityId: event.id },
      });

      expect(historyRows).toHaveLength(1);
      const history = historyRows[0];
      expect(history?.universityId).toBe(university.id);
      expect(history?.entityType).toBe("Event");
      expect(history?.entityId).toBe(event.id);
      expect(history?.fromStatus).toBe(EventStatus.DRAFT);
      expect(history?.toStatus).toBe(EventStatus.PROPOSED);
      expect(history?.actorType).toBe(ActorType.USER);
      expect(history?.actorMembershipId).toBe(membership?.id);
      expect(history?.reason).toBe("Event proposal submitted for administrative review");
      expect(history?.metadata).toEqual({ client: "web_chat", ip: "127.0.0.1" });
    });

    it("records chronological EntityStatusHistory rows across multiple lifecycle transitions", async () => {
      const university = await prisma.university.findFirstOrThrow({
        where: { slug: "iit-bengaluru" },
      });
      const category = await prisma.eventCategory.findFirstOrThrow({
        where: { universityId: university.id },
      });
      const hod = await prisma.user.findFirstOrThrow({
        where: { email: "hod.cse@iitb.ac.in" },
        include: { memberships: true },
      });
      const hodMembership = hod.memberships[0];
      expect(hodMembership).toBeDefined();

      const uniqueSlug = `multi-lifecycle-${Date.now()}`;

      const event = await prisma.event.create({
        data: {
          universityId: university.id,
          categoryId: category.id,
          title: "Multi Lifecycle Event",
          slug: uniqueSlug,
          startTime: new Date("2026-11-20T10:00:00Z"),
          endTime: new Date("2026-11-20T18:00:00Z"),
          status: EventStatus.DRAFT,
        },
      });

      // Step 1: DRAFT -> PROPOSED
      await StateMachineService.transition({
        universityId: university.id,
        entityType: "Event",
        entityId: event.id,
        machineName: "EventStatus",
        toStatus: EventStatus.PROPOSED,
        reason: "Organizer submitted proposal",
      });

      // Step 2: PROPOSED -> UNDER_REVIEW
      await StateMachineService.transition({
        universityId: university.id,
        entityType: "Event",
        entityId: event.id,
        machineName: "EventStatus",
        toStatus: EventStatus.UNDER_REVIEW,
        reason: "Assigned to committee for review",
      });

      // Step 3: UNDER_REVIEW -> APPROVED
      await StateMachineService.transition({
        universityId: university.id,
        entityType: "Event",
        entityId: event.id,
        machineName: "EventStatus",
        toStatus: EventStatus.APPROVED,
        actorType: ActorType.USER,
        actorMembershipId: hodMembership?.id,
        reason: "Approved by HOD",
      });

      // Step 4: APPROVED -> PUBLISHED
      await StateMachineService.transition({
        universityId: university.id,
        entityType: "Event",
        entityId: event.id,
        machineName: "EventStatus",
        toStatus: EventStatus.PUBLISHED,
        reason: "Event published to university calendar",
      });

      // Step 5: Verify final event status
      const updatedEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(updatedEvent.status).toBe(EventStatus.PUBLISHED);

      // Step 6: Verify all 4 chronological EntityStatusHistory records
      const histories = await prisma.entityStatusHistory.findMany({
        where: { entityId: event.id },
        orderBy: { createdAt: "asc" },
      });

      expect(histories).toHaveLength(4);

      expect(histories[0]?.fromStatus).toBe(EventStatus.DRAFT);
      expect(histories[0]?.toStatus).toBe(EventStatus.PROPOSED);

      expect(histories[1]?.fromStatus).toBe(EventStatus.PROPOSED);
      expect(histories[1]?.toStatus).toBe(EventStatus.UNDER_REVIEW);

      expect(histories[2]?.fromStatus).toBe(EventStatus.UNDER_REVIEW);
      expect(histories[2]?.toStatus).toBe(EventStatus.APPROVED);
      expect(histories[2]?.actorMembershipId).toBe(hodMembership?.id);

      expect(histories[3]?.fromStatus).toBe(EventStatus.APPROVED);
      expect(histories[3]?.toStatus).toBe(EventStatus.PUBLISHED);
    });
  });
});
