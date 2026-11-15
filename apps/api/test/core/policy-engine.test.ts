import { describe, it, expect, beforeAll } from "vitest";
import {
  prisma,
  ActorType,
  MembershipStatus,
  RiskTier,
  CommonStatus,
  EventStatus,
  EventType,
  EventVisibility,
  AgentRunStatus,
  ConfirmationStatus,
  type ClubRole,
} from "@eventflow/db";
import { rupeesToPaise } from "@eventflow/shared";
import {
  PolicyEngine,
  policyEngine,
  PolicyDenialCode,
  PolicyDenialError,
  type PolicyCheckRequest,
} from "../../src/core/policy-engine";
import { SessionPrincipalImpl } from "../../src/core/identity.resolver";
import { AgentConfirmationService } from "../../src/core/confirmation.service";

describe("PolicyEngine 8-Step Authorization Check Tests (Section 9 & Prompt 18)", () => {
  // Real Database Context across two university tenants
  let iitbUnivId: string;
  let nitmUnivId: string;
  let iitbUser: any;
  let nitmUser: any;
  let iitbMembership: any;
  let nitmMembership: any;
  let iitbEventId: string;
  let nitmEventId: string;
  let testConversationId: string;
  let testAgentRunId: string;

  beforeAll(async () => {
    // 1. Fetch seeded universities
    const iitb = await prisma.university.findUniqueOrThrow({
      where: { slug: "iit-bengaluru" },
    });
    const nitm = await prisma.university.findUniqueOrThrow({
      where: { slug: "nit-mysuru" },
    });
    iitbUnivId = iitb.id;
    nitmUnivId = nitm.id;

    // 2. Fetch IIT Bengaluru user & active membership
    iitbUser = await prisma.user.findFirstOrThrow({
      where: { email: "organizer.aarav@iitb.ac.in" },
      include: { memberships: true },
    });
    iitbMembership =
      iitbUser.memberships.find((m: any) => m.universityId === iitb.id) ?? iitbUser.memberships[0]!;

    // 3. Upsert user & membership for NIT Mysuru
    nitmUser = await prisma.user.upsert({
      where: { email: "organizer.kavya@nitm.ac.in" },
      update: {},
      create: {
        email: "organizer.kavya@nitm.ac.in",
        fullName: "Kavya Gowda",
        accountStatus: "ACTIVE",
      },
    });

    nitmMembership = await prisma.universityMembership.upsert({
      where: {
        universityId_userId: {
          universityId: nitm.id,
          userId: nitmUser.id,
        },
      },
      update: { membershipStatus: MembershipStatus.ACTIVE },
      create: {
        universityId: nitm.id,
        userId: nitmUser.id,
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    // 4. Ensure categories exist for both universities
    const iitbCategory = await prisma.eventCategory.findFirstOrThrow({
      where: { universityId: iitb.id },
    });

    const nitmCategory = await prisma.eventCategory.upsert({
      where: {
        universityId_code: {
          universityId: nitm.id,
          code: "TECH_FEST",
        },
      },
      update: {},
      create: {
        universityId: nitm.id,
        name: "Technical Fest",
        code: "TECH_FEST",
      },
    });

    // 5. Create real events for both universities
    const iitbEvent = await prisma.event.create({
      data: {
        universityId: iitb.id,
        categoryId: iitbCategory.id,
        title: "IIT Bengaluru RoboWars 2026",
        slug: `iitb-robowars-${Date.now()}`,
        status: EventStatus.DRAFT,
        eventType: EventType.IN_PERSON,
        visibility: EventVisibility.PUBLIC,
        startTime: new Date("2026-11-20T09:00:00Z"),
        endTime: new Date("2026-11-20T17:00:00Z"),
      },
    });
    iitbEventId = iitbEvent.id;

    const nitmEvent = await prisma.event.create({
      data: {
        universityId: nitm.id,
        categoryId: nitmCategory.id,
        title: "NIT Mysuru Annual Tech Fest 2026",
        slug: `nitm-techfest-${Date.now()}`,
        status: EventStatus.DRAFT,
        eventType: EventType.IN_PERSON,
        visibility: EventVisibility.PUBLIC,
        startTime: new Date("2026-12-01T10:00:00Z"),
        endTime: new Date("2026-12-03T18:00:00Z"),
      },
    });
    nitmEventId = nitmEvent.id;

    // 6. Create conversation and agent run for confirmation integration tests
    const conversation = await prisma.conversation.create({
      data: {
        universityId: iitb.id,
        activeMembershipId: iitbMembership.id,
        title: `Policy Engine Test Chat ${Date.now()}`,
      },
    });
    testConversationId = conversation.id;

    const agentRun = await prisma.agentRun.create({
      data: {
        universityId: iitb.id,
        conversationId: conversation.id,
        actorUserId: iitbUser.id,
        actorMembershipId: iitbMembership.id,
        agentType: "EVENT_OPERATIONS_SPECIALIST",
        modelName: "gemini-2.5-pro",
        status: AgentRunStatus.RUNNING,
      },
    });
    testAgentRunId = agentRun.id;
  });

  // Helper to create test session principal
  function createTestPrincipal(
    overrides?: Partial<ConstructorParameters<typeof SessionPrincipalImpl>[0]>,
  ) {
    return new SessionPrincipalImpl({
      sessionId: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId: iitbUser?.id ?? "11111111-1111-4111-8111-111111111101",
      membershipId: iitbMembership?.id ?? "22222222-2222-4222-8222-222222222201",
      universityId: iitbUnivId ?? "33333333-3333-4333-8333-333333333301",
      universitySlug: "iit-bengaluru",
      email: "organizer.aarav@iitb.ac.in",
      fullName: "Aarav Sharma",
      isSuperAdmin: false,
      campusId: "campus-main",
      departmentId: "dept-cse",
      membershipStatus: MembershipStatus.ACTIVE,
      roles: ["ORGANIZER"],
      permissions: ["event.create", "proposal.submit", "venue.book", "event.update"],
      clubMemberships: [
        {
          id: "cm-1",
          clubId: "club-robotics",
          role: "PRESIDENT" as ClubRole,
          status: CommonStatus.ACTIVE,
        },
        {
          id: "cm-2",
          clubId: "club-music",
          role: "MEMBER" as ClubRole,
          status: CommonStatus.ACTIVE,
        },
      ],
      teamMemberIds: ["tm-1"],
      teamIds: ["team-logistics"],
      delegations: [
        {
          id: "del-1",
          delegatorMembershipId: "hod-membership-999",
          startTime: new Date(Date.now() - 3600000), // active
          endTime: new Date(Date.now() + 3600000),
          reason: "Dean leave",
        },
      ],
      ...overrides,
    });
  }

  // =============================================================
  // PART 1: EXPORTS & BASELINE
  // =============================================================

  describe("Part 1: Module Exports & Baseline", () => {
    it("exports PolicyEngine class and singleton instance alias", () => {
      expect(PolicyEngine).toBeDefined();
      expect(policyEngine).toBe(PolicyEngine);
      expect(typeof PolicyEngine.evaluate).toBe("function");
      expect(typeof PolicyEngine.assertAuthorized).toBe("function");
    });
  });

  // =============================================================
  // PART 2: STEP 1: PRINCIPAL & MEMBERSHIP INTEGRITY CHECKS
  // =============================================================

  describe("Part 2: Step 1: Principal & Membership Checks", () => {
    it("denies unauthenticated requests when principal is null or undefined", () => {
      const decisionNull = PolicyEngine.evaluate({
        principal: null,
        action: "event.create",
        riskTier: RiskTier.T1,
      });

      expect(decisionNull.allowed).toBe(false);
      expect(decisionNull.violation?.step).toBe(1);
      expect(decisionNull.violation?.code).toBe(PolicyDenialCode.UNAUTHENTICATED);

      const decisionUndefined = PolicyEngine.evaluate({
        principal: undefined,
        action: "event.create",
        riskTier: RiskTier.T1,
      });

      expect(decisionUndefined.allowed).toBe(false);
      expect(decisionUndefined.violation?.code).toBe(PolicyDenialCode.UNAUTHENTICATED);
    });

    it("denies requests when principal lacks universityId tenant context", () => {
      const principalWithoutUniv = createTestPrincipal({ universityId: "" });

      const decision = PolicyEngine.evaluate({
        principal: principalWithoutUniv,
        action: "event.create",
        riskTier: RiskTier.T1,
      });

      expect(decision.allowed).toBe(false);
      expect(decision.violation?.step).toBe(1);
      expect(decision.violation?.code).toBe(PolicyDenialCode.UNAUTHENTICATED);
    });

    it("denies requests when university membership is SUSPENDED, TERMINATED, or INVITED", () => {
      const statuses = [
        MembershipStatus.SUSPENDED,
        MembershipStatus.TERMINATED,
        MembershipStatus.INVITED,
      ];

      for (const status of statuses) {
        const principal = createTestPrincipal({ membershipStatus: status });

        const decision = PolicyEngine.evaluate({
          principal,
          action: "event.create",
          riskTier: RiskTier.T1,
        });

        expect(decision.allowed).toBe(false);
        expect(decision.violation?.step).toBe(1);
        expect(decision.violation?.code).toBe(PolicyDenialCode.MEMBERSHIP_INACTIVE);
        expect(decision.violation?.details?.membershipStatus).toBe(status);
      }
    });

    it("passes Step 1 when principal is active with valid university tenant", () => {
      const principal = createTestPrincipal();

      const decision = PolicyEngine.evaluate({
        principal,
        action: "event.create",
        requiredPermission: "event.create",
        riskTier: RiskTier.T1,
      });

      expect(decision.allowed).toBe(true);
      expect(decision.context?.universityId).toBe(principal.universityId);
      expect(decision.context?.userId).toBe(principal.userId);
      expect(decision.context?.membershipId).toBe(principal.membershipId);
    });
  });

  // =============================================================
  // PART 3: STEP 2 & 3: RBAC DENIALS & PERMISSION CHECKS
  // =============================================================

  describe("Part 3: Step 2 & 3: RBAC Denials & Permission Code Checks", () => {
    it("allows execution when principal holds the exact required permission code", () => {
      const principal = createTestPrincipal({
        permissions: ["event.create"],
      });

      const decision = PolicyEngine.evaluate({
        principal,
        action: "event.create",
        requiredPermission: "event.create",
        riskTier: RiskTier.T1,
      });

      expect(decision.allowed).toBe(true);
    });

    it("denies execution with PERMISSION_DENIED when principal lacks the required permission code", () => {
      const principal = createTestPrincipal({
        permissions: ["event.create", "proposal.submit"],
      });

      const decision = PolicyEngine.evaluate({
        principal,
        action: "budget.disburse",
        requiredPermission: "budget.disburse", // missing
        riskTier: RiskTier.T3,
      });

      expect(decision.allowed).toBe(false);
      expect(decision.violation?.step).toBe(3);
      expect(decision.violation?.code).toBe(PolicyDenialCode.PERMISSION_DENIED);
      expect(decision.violation?.details?.requiredPermission).toBe("budget.disburse");
      expect(decision.violation?.details?.heldPermissions).toEqual([
        "event.create",
        "proposal.submit",
      ]);
    });

    it("denies when principal holds high-level role (e.g. FACULTY) but lacks the specific permission code", () => {
      // Role exists, but explicit RBAC permission code is missing
      const facultyPrincipal = createTestPrincipal({
        roles: ["FACULTY"],
        permissions: ["event.view"], // lacks event.publish
      });

      const decision = PolicyEngine.evaluate({
        principal: facultyPrincipal,
        action: "event.publish",
        requiredPermission: "event.publish",
        riskTier: RiskTier.T2,
      });

      expect(decision.allowed).toBe(false);
      expect(decision.violation?.code).toBe(PolicyDenialCode.PERMISSION_DENIED);
    });

    it("allows unpermissioned / open actions when requiredPermission is null or omitted", () => {
      const principal = createTestPrincipal({
        permissions: [], // no permissions
      });

      const decision = PolicyEngine.evaluate({
        principal,
        action: "calendar.view_public",
        requiredPermission: null,
        riskTier: RiskTier.T0,
      });

      expect(decision.allowed).toBe(true);
    });

    it("superadmin bypasses all permission code checks (Global Admin Privilege)", () => {
      const superAdmin = createTestPrincipal({
        isSuperAdmin: true,
        permissions: [], // no individual permissions granted
      });

      const decision = PolicyEngine.evaluate({
        principal: superAdmin,
        action: "finance.emergency_settlement",
        requiredPermission: "finance.super_admin_only",
        riskTier: RiskTier.T3,
      });

      expect(decision.allowed).toBe(true);
    });

    it("assertAuthorized throws PolicyDenialError with step and code on RBAC denial", () => {
      const principal = createTestPrincipal({
        permissions: ["event.create"],
      });

      expect(() =>
        PolicyEngine.assertAuthorized({
          principal,
          action: "security.audit.wipe",
          requiredPermission: "security.admin",
          riskTier: RiskTier.T3,
        }),
      ).toThrow(PolicyDenialError);

      try {
        PolicyEngine.assertAuthorized({
          principal,
          action: "security.audit.wipe",
          requiredPermission: "security.admin",
          riskTier: RiskTier.T3,
        });
      } catch (err: any) {
        expect(err).toBeInstanceOf(PolicyDenialError);
        expect(err.violation.code).toBe(PolicyDenialCode.PERMISSION_DENIED);
        expect(err.violation.step).toBe(3);
        expect(err.message).toContain("Step 3: PERMISSION_DENIED");
      }
    });
  });

  // =============================================================
  // PART 4: STEP 4: CROSS-UNIVERSITY READ / WRITE BLOCKS (IITB vs NITM)
  // =============================================================

  describe("Part 4: Cross-University Read/Write Blocks (IIT Bengaluru vs NIT Mysuru)", () => {
    it("blocks IIT Bengaluru user from READING NIT Mysuru event (T0 Read Block)", () => {
      const iitbPrincipal = createTestPrincipal({
        universityId: iitbUnivId,
        universitySlug: "iit-bengaluru",
      });

      const decision = PolicyEngine.evaluate({
        principal: iitbPrincipal,
        action: "event.view",
        targetUniversityId: nitmUnivId, // NIT Mysuru target!
        targetEventId: nitmEventId,
        riskTier: RiskTier.T0,
      });

      expect(decision.allowed).toBe(false);
      expect(decision.violation?.step).toBe(4);
      expect(decision.violation?.code).toBe(PolicyDenialCode.CROSS_TENANT_VIOLATION);
      expect(decision.violation?.details?.targetUniversityId).toBe(nitmUnivId);
      expect(decision.violation?.details?.principalUniversityId).toBe(iitbUnivId);
    });

    it("blocks IIT Bengaluru user from WRITING / UPDATING NIT Mysuru event (T1 Write Block)", () => {
      const iitbPrincipal = createTestPrincipal({
        universityId: iitbUnivId,
        permissions: ["event.update"],
      });

      const decision = PolicyEngine.evaluate({
        principal: iitbPrincipal,
        action: "event.update",
        requiredPermission: "event.update",
        targetUniversityId: nitmUnivId, // Cross-tenant target
        targetEventId: nitmEventId,
        riskTier: RiskTier.T1,
      });

      expect(decision.allowed).toBe(false);
      expect(decision.violation?.step).toBe(4);
      expect(decision.violation?.code).toBe(PolicyDenialCode.CROSS_TENANT_VIOLATION);
    });

    it("blocks IIT Bengaluru user from RESERVING VENUE at NIT Mysuru (T2 Resource-Committing Block)", () => {
      const iitbPrincipal = createTestPrincipal({
        universityId: iitbUnivId,
        permissions: ["venue.book"],
      });

      const decision = PolicyEngine.evaluate({
        principal: iitbPrincipal,
        action: "venue.book",
        requiredPermission: "venue.book",
        targetUniversityId: nitmUnivId,
        riskTier: RiskTier.T2,
      });

      expect(decision.allowed).toBe(false);
      expect(decision.violation?.step).toBe(4);
      expect(decision.violation?.code).toBe(PolicyDenialCode.CROSS_TENANT_VIOLATION);
    });

    it("blocks IIT Bengaluru user from CANCELLING or APPROVING NIT Mysuru event (T3 Destructive Block)", () => {
      const iitbPrincipal = createTestPrincipal({
        universityId: iitbUnivId,
        permissions: ["event.cancel", "approval.decide"],
      });

      const decision = PolicyEngine.evaluate({
        principal: iitbPrincipal,
        action: "event.cancel",
        requiredPermission: "event.cancel",
        targetUniversityId: nitmUnivId,
        targetEventId: nitmEventId,
        riskTier: RiskTier.T3,
      });

      expect(decision.allowed).toBe(false);
      expect(decision.violation?.step).toBe(4);
      expect(decision.violation?.code).toBe(PolicyDenialCode.CROSS_TENANT_VIOLATION);
    });

    it("blocks NIT Mysuru user from accessing IIT Bengaluru event (Reverse Isolation)", () => {
      const nitmPrincipal = new SessionPrincipalImpl({
        sessionId: `sess-nitm-${Date.now()}`,
        userId: nitmUser.id,
        membershipId: nitmMembership.id,
        universityId: nitmUnivId,
        universitySlug: "nit-mysuru",
        email: nitmUser.email,
        fullName: nitmUser.fullName,
        isSuperAdmin: false,
        membershipStatus: MembershipStatus.ACTIVE,
        roles: ["ORGANIZER"],
        permissions: ["event.create", "event.update", "event.view"],
        clubMemberships: [],
        teamMemberIds: [],
        teamIds: [],
        delegations: [],
      });

      const decision = PolicyEngine.evaluate({
        principal: nitmPrincipal,
        action: "event.update",
        requiredPermission: "event.update",
        targetUniversityId: iitbUnivId, // IIT Bengaluru target
        targetEventId: iitbEventId,
        riskTier: RiskTier.T1,
      });

      expect(decision.allowed).toBe(false);
      expect(decision.violation?.step).toBe(4);
      expect(decision.violation?.code).toBe(PolicyDenialCode.CROSS_TENANT_VIOLATION);
    });

    it("allows access when caller operates within their own university tenant", () => {
      const iitbPrincipal = createTestPrincipal({
        universityId: iitbUnivId,
        permissions: ["event.update"],
      });

      const decision = PolicyEngine.evaluate({
        principal: iitbPrincipal,
        action: "event.update",
        requiredPermission: "event.update",
        targetUniversityId: iitbUnivId, // Same university
        targetEventId: iitbEventId,
        riskTier: RiskTier.T1,
      });

      expect(decision.allowed).toBe(true);
    });

    it("allows SuperAdmin to inspect across university boundaries (Global Diagnostic)", () => {
      const superAdmin = createTestPrincipal({
        isSuperAdmin: true,
        universityId: iitbUnivId,
      });

      const decision = PolicyEngine.evaluate({
        principal: superAdmin,
        action: "event.view_diagnostic",
        targetUniversityId: nitmUnivId, // Cross tenant, but SuperAdmin
        riskTier: RiskTier.T0,
      });

      expect(decision.allowed).toBe(true);
    });
  });

  // =============================================================
  // PART 5: STEP 4: DEPARTMENT, CLUB & TEAM SCOPE CHECKS
  // =============================================================

  describe("Part 5: Department, Club & Team Scope Checks", () => {
    it("denies access outside department for HOD-scoped actions", () => {
      const hodPrincipal = createTestPrincipal({
        roles: ["HOD"],
        departmentId: "dept-cse",
      });

      const decision = PolicyEngine.evaluate({
        principal: hodPrincipal,
        action: "department.curriculum.update",
        targetDepartmentId: "dept-mechanical", // different department
        riskTier: RiskTier.T1,
      });

      expect(decision.allowed).toBe(false);
      expect(decision.violation?.step).toBe(4);
      expect(decision.violation?.code).toBe(PolicyDenialCode.SCOPE_DENIED);
    });

    it("allows HOD within their own assigned department", () => {
      const hodPrincipal = createTestPrincipal({
        roles: ["HOD"],
        departmentId: "dept-cse",
      });

      const decision = PolicyEngine.evaluate({
        principal: hodPrincipal,
        action: "department.curriculum.update",
        targetDepartmentId: "dept-cse",
        riskTier: RiskTier.T1,
      });

      expect(decision.allowed).toBe(true);
    });

    it("validates club scope: allows president, denies regular member when leadership role required", () => {
      const principal = createTestPrincipal();

      // 1. Robotics club: principal is PRESIDENT -> allowed
      const allowedPresident = PolicyEngine.evaluate({
        principal,
        action: "club.event.propose",
        targetClubId: "club-robotics",
        requiredClubRoles: ["PRESIDENT", "VICE_PRESIDENT"] as ClubRole[],
        riskTier: RiskTier.T1,
      });
      expect(allowedPresident.allowed).toBe(true);

      // 2. Music club: principal is MEMBER -> denied because leadership role required
      const deniedMember = PolicyEngine.evaluate({
        principal,
        action: "club.event.propose",
        targetClubId: "club-music",
        requiredClubRoles: ["PRESIDENT", "VICE_PRESIDENT"] as ClubRole[],
        riskTier: RiskTier.T1,
      });
      expect(deniedMember.allowed).toBe(false);
      expect(deniedMember.violation?.code).toBe(PolicyDenialCode.SCOPE_DENIED);

      // 3. Unjoined club: principal is not a member -> denied
      const deniedNonMember = PolicyEngine.evaluate({
        principal,
        action: "club.view_internal",
        targetClubId: "club-astronomy",
        riskTier: RiskTier.T0,
      });
      expect(deniedNonMember.allowed).toBe(false);
      expect(deniedNonMember.violation?.code).toBe(PolicyDenialCode.SCOPE_DENIED);
    });

    it("allows UniversityAdmin or club.manage_all to override club scope restrictions", () => {
      const adminPrincipal = createTestPrincipal({
        roles: ["UNIVERSITY_ADMIN"],
        clubMemberships: [], // not a member of any club
      });

      const decision = PolicyEngine.evaluate({
        principal: adminPrincipal,
        action: "club.event.propose",
        targetClubId: "club-robotics",
        requiredClubRoles: ["PRESIDENT"],
        riskTier: RiskTier.T1,
      });

      expect(decision.allowed).toBe(true);
    });

    it("validates team scope: allows assigned member, denies unassigned member", () => {
      const principal = createTestPrincipal();

      // Assigned team
      const allowed = PolicyEngine.evaluate({
        principal,
        action: "team.task.reassign",
        targetTeamId: "team-logistics",
        riskTier: RiskTier.T1,
      });
      expect(allowed.allowed).toBe(true);

      // Unassigned team
      const denied = PolicyEngine.evaluate({
        principal,
        action: "team.task.reassign",
        targetTeamId: "team-finance",
        riskTier: RiskTier.T1,
      });
      expect(denied.allowed).toBe(false);
      expect(denied.violation?.code).toBe(PolicyDenialCode.SCOPE_DENIED);
    });
  });

  // =============================================================
  // PART 6: SELF-SERVICE TOOL RULES
  // =============================================================

  describe("Part 6: Self-Service Tool Rules", () => {
    it("allows user to view or edit their own user profile without admin permissions (targetEntityUserId === principal.userId)", () => {
      const principal = createTestPrincipal({
        permissions: [], // no user.manage permission
      });

      const decision = PolicyEngine.evaluate({
        principal,
        action: "user.profile.update",
        requiredPermission: "user.manage",
        isSelfService: true,
        targetEntityUserId: principal.userId, // own user ID
        riskTier: RiskTier.T0,
      });

      expect(decision.allowed).toBe(true);
      expect(decision.context?.userId).toBe(principal.userId);
    });

    it("allows member to manage their own membership / registrations without administrative permissions (targetEntityMembershipId === principal.membershipId)", () => {
      const principal = createTestPrincipal({
        permissions: [], // no membership.admin permission
      });

      const decision = PolicyEngine.evaluate({
        principal,
        action: "membership.preferences.update",
        requiredPermission: "membership.admin",
        isSelfService: true,
        targetEntityMembershipId: principal.membershipId, // own membership ID
        riskTier: RiskTier.T1,
      });

      expect(decision.allowed).toBe(true);
      expect(decision.context?.membershipId).toBe(principal.membershipId);
    });

    it("blocks self-service abuse: denies execution when targetEntityUserId belongs to a different user", () => {
      const principal = createTestPrincipal({
        permissions: [], // no user.manage permission
      });

      const decision = PolicyEngine.evaluate({
        principal,
        action: "user.profile.update",
        requiredPermission: "user.manage",
        isSelfService: true,
        targetEntityUserId: "different-user-uuid-9999", // someone else's account!
        riskTier: RiskTier.T1,
      });

      expect(decision.allowed).toBe(false);
      expect(decision.violation?.step).toBe(3);
      expect(decision.violation?.code).toBe(PolicyDenialCode.PERMISSION_DENIED);
      expect(decision.violation?.message).toContain(
        "Principal lacks required permission: 'user.manage'",
      );
    });

    it("blocks self-service abuse: denies execution when targetEntityMembershipId belongs to a different membership", () => {
      const principal = createTestPrincipal({
        permissions: [],
      });

      const decision = PolicyEngine.evaluate({
        principal,
        action: "membership.badge.update",
        requiredPermission: "membership.admin",
        isSelfService: true,
        targetEntityMembershipId: "different-membership-uuid-8888", // someone else's membership!
        riskTier: RiskTier.T1,
      });

      expect(decision.allowed).toBe(false);
      expect(decision.violation?.step).toBe(3);
      expect(decision.violation?.code).toBe(PolicyDenialCode.PERMISSION_DENIED);
    });

    it("enforces permission check when isSelfService is false or omitted, even if targetEntityUserId matches own userId", () => {
      const principal = createTestPrincipal({
        permissions: [], // lacks user.admin
      });

      // isSelfService: false
      const decision = PolicyEngine.evaluate({
        principal,
        action: "user.account.freeze",
        requiredPermission: "user.admin",
        isSelfService: false,
        targetEntityUserId: principal.userId,
        riskTier: RiskTier.T3,
      });

      expect(decision.allowed).toBe(false);
      expect(decision.violation?.code).toBe(PolicyDenialCode.PERMISSION_DENIED);
    });

    it("allows privileged user with requiredPermission to update any user entity regardless of self-service", () => {
      const adminPrincipal = createTestPrincipal({
        permissions: ["user.manage"],
      });

      const decision = PolicyEngine.evaluate({
        principal: adminPrincipal,
        action: "user.profile.update",
        requiredPermission: "user.manage",
        isSelfService: true,
        targetEntityUserId: "other-user-uuid-1234",
        riskTier: RiskTier.T1,
      });

      expect(decision.allowed).toBe(true);
    });
  });

  // =============================================================
  // PART 7: STEP 5: STATE TRANSITION GUARDS
  // =============================================================

  describe("Part 7: Step 5: State Transition Guards", () => {
    it("permits legal state transitions defined in state-machines.ts", () => {
      const principal = createTestPrincipal({ permissions: ["proposal.submit"] });

      const decision = PolicyEngine.evaluate({
        principal,
        action: "event.submit_proposal",
        requiredPermission: "proposal.submit",
        stateCheck: {
          machineName: "EventStatus",
          currentStatus: "DRAFT",
          targetStatus: "PROPOSED",
        },
        riskTier: RiskTier.T1,
      });

      expect(decision.allowed).toBe(true);
    });

    it("denies illegal state jumps with STATE_GUARD_DENIED and returns allowed transitions in details", () => {
      const principal = createTestPrincipal({ permissions: ["event.create"] });

      const decision = PolicyEngine.evaluate({
        principal,
        action: "event.publish",
        requiredPermission: "event.create",
        stateCheck: {
          machineName: "EventStatus",
          currentStatus: "DRAFT",
          targetStatus: "PUBLISHED", // illegal jump from DRAFT
        },
        riskTier: RiskTier.T2,
      });

      expect(decision.allowed).toBe(false);
      expect(decision.violation?.step).toBe(5);
      expect(decision.violation?.code).toBe(PolicyDenialCode.STATE_GUARD_DENIED);
      expect(decision.violation?.details?.machineName).toBe("EventStatus");
      expect(decision.violation?.details?.currentStatus).toBe("DRAFT");
      expect(decision.violation?.details?.targetStatus).toBe("PUBLISHED");
      expect(decision.violation?.details?.allowedTransitions).toEqual(["PROPOSED", "CANCELLED"]);
    });

    it("validates transitions across different state machine enums (e.g. TicketStatus)", () => {
      const principal = createTestPrincipal();

      // Legal: ACTIVE -> USED
      const legal = PolicyEngine.evaluate({
        principal,
        action: "ticket.check_in",
        stateCheck: {
          machineName: "TicketStatus",
          currentStatus: "ACTIVE",
          targetStatus: "USED",
        },
        riskTier: RiskTier.T1,
      });
      expect(legal.allowed).toBe(true);

      // Illegal: CANCELLED -> USED
      const illegal = PolicyEngine.evaluate({
        principal,
        action: "ticket.check_in",
        stateCheck: {
          machineName: "TicketStatus",
          currentStatus: "CANCELLED",
          targetStatus: "USED",
        },
        riskTier: RiskTier.T1,
      });
      expect(illegal.allowed).toBe(false);
      expect(illegal.violation?.code).toBe(PolicyDenialCode.STATE_GUARD_DENIED);
    });
  });

  // =============================================================
  // PART 8: STEP 6: RISK TIERS & HUMAN-ONLY GOVERNANCE (Rule D6)
  // =============================================================

  describe("Part 8: Step 6: Risk Tiers & Human-Only Governance", () => {
    it("allows T0 read-only operations immediately for both AI agents and human users", () => {
      const principal = createTestPrincipal();

      const userT0 = PolicyEngine.evaluate({
        principal,
        action: "event.list",
        actorType: ActorType.USER,
        riskTier: RiskTier.T0,
      });
      expect(userT0.allowed).toBe(true);
      expect(userT0.requiresConfirmation).toBe(false);

      const agentT0 = PolicyEngine.evaluate({
        principal,
        action: "event.list",
        actorType: ActorType.AGENT,
        riskTier: RiskTier.T0,
      });
      expect(agentT0.allowed).toBe(true);
      expect(agentT0.requiresConfirmation).toBe(false);
    });

    it("allows T1 reversible draft operations immediately in own scope", () => {
      const principal = createTestPrincipal({ permissions: ["event.create"] });

      const agentT1 = PolicyEngine.evaluate({
        principal,
        action: "event.create_draft",
        requiredPermission: "event.create",
        actorType: ActorType.AGENT,
        riskTier: RiskTier.T1,
      });

      expect(agentT1.allowed).toBe(true);
      expect(agentT1.requiresConfirmation).toBe(false);
    });

    it("strictly blocks AI agents from executing human-only actions and approval decisions (Rule D6)", () => {
      const principal = createTestPrincipal({ roles: ["HOD"], permissions: ["approval.decide"] });

      // AI Agent attempting decide_approval
      const agentApproval = PolicyEngine.evaluate({
        principal,
        action: "decide_approval",
        actorType: ActorType.AGENT,
        riskTier: RiskTier.T3,
      });

      expect(agentApproval.allowed).toBe(false);
      expect(agentApproval.violation?.step).toBe(6);
      expect(agentApproval.violation?.code).toBe(PolicyDenialCode.HUMAN_ONLY_ACTION);
      expect(agentApproval.violation?.message).toContain(
        "must never be performed autonomously by an AI agent",
      );

      // AI Agent attempting custom isHumanOnly tool
      const agentCustomHumanOnly = PolicyEngine.evaluate({
        principal,
        action: "audit.override_entry",
        isHumanOnly: true,
        actorType: ActorType.AGENT,
        riskTier: RiskTier.T2,
      });

      expect(agentCustomHumanOnly.allowed).toBe(false);
      expect(agentCustomHumanOnly.violation?.code).toBe(PolicyDenialCode.HUMAN_ONLY_ACTION);
    });

    it("allows human user to decide approval when assigned as direct approver or active delegatee", () => {
      const principal = createTestPrincipal();

      // 1. Direct assignee match
      const direct = PolicyEngine.evaluate({
        principal,
        action: "decide_approval",
        actorType: ActorType.USER,
        approvalCheck: {
          assignedMembershipId: principal.membershipId,
        },
        riskTier: RiskTier.T3,
      });
      expect(direct.allowed).toBe(true);

      // 2. Delegatee match (principal has active delegation from 'hod-membership-999')
      const delegated = PolicyEngine.evaluate({
        principal,
        action: "decide_approval",
        actorType: ActorType.USER,
        approvalCheck: {
          assignedMembershipId: "hod-membership-999",
        },
        riskTier: RiskTier.T3,
      });
      expect(delegated.allowed).toBe(true);

      // 3. Unassigned / unauthorized approver -> denied
      const unassigned = PolicyEngine.evaluate({
        principal,
        action: "decide_approval",
        actorType: ActorType.USER,
        approvalCheck: {
          assignedMembershipId: "stranger-membership-777",
        },
        riskTier: RiskTier.T3,
      });
      expect(unassigned.allowed).toBe(false);
      expect(unassigned.violation?.code).toBe(PolicyDenialCode.SCOPE_DENIED);
    });
  });

  // =============================================================
  // PART 9: T2 & T3 CONFIRMATION CREATION & INTEGRATION (Rule D5)
  // =============================================================

  describe("Part 9: T2 & T3 Confirmation Creation & Workflow Integration", () => {
    it("signals CONFIRMATION_REQUIRED when an AI agent calls a T2 tool without a confirmationToken", () => {
      const principal = createTestPrincipal({ permissions: ["venue.book"] });

      const decision = PolicyEngine.evaluate({
        principal,
        action: "venues_reserve_auditorium",
        requiredPermission: "venue.book",
        actorType: ActorType.AGENT,
        riskTier: RiskTier.T2,
        confirmationToken: null,
      });

      expect(decision.allowed).toBe(false);
      expect(decision.requiresConfirmation).toBe(true);
      expect(decision.violation?.step).toBe(6);
      expect(decision.violation?.code).toBe(PolicyDenialCode.CONFIRMATION_REQUIRED);
      expect(decision.confirmationDetails?.riskTier).toBe(RiskTier.T2);
      expect(decision.confirmationDetails?.action).toBe("venues_reserve_auditorium");
    });

    it("signals CONFIRMATION_REQUIRED when an AI agent calls a T3 high-risk tool without a confirmationToken", () => {
      const principal = createTestPrincipal({ permissions: ["budget.disburse"] });

      const decision = PolicyEngine.evaluate({
        principal,
        action: "budget_disburse_funds",
        requiredPermission: "budget.disburse",
        actorType: ActorType.AGENT,
        riskTier: RiskTier.T3,
        confirmationToken: null,
      });

      expect(decision.allowed).toBe(false);
      expect(decision.requiresConfirmation).toBe(true);
      expect(decision.violation?.step).toBe(6);
      expect(decision.violation?.code).toBe(PolicyDenialCode.CONFIRMATION_REQUIRED);
      expect(decision.confirmationDetails?.riskTier).toBe(RiskTier.T3);
      expect(decision.confirmationDetails?.reason).toContain(
        "Tier T3 operations (money, deletions, approvals, broadcasts)",
      );
    });

    it("integrates with AgentConfirmationService: creates T2 AgentConfirmation row, pauses AgentRun, and builds CONFIRMATION_CARD", async () => {
      const principal = createTestPrincipal({ permissions: ["venue.book"] });

      // 1. PolicyEngine evaluation checks requirements
      const decision = PolicyEngine.evaluate({
        principal,
        action: "venues_reserve_space",
        requiredPermission: "venue.book",
        actorType: ActorType.AGENT,
        riskTier: RiskTier.T2,
        confirmationToken: null,
      });

      expect(decision.requiresConfirmation).toBe(true);

      // 2. Create confirmation record in PostgreSQL
      const payload = {
        venueId: "123e4567-e89b-12d3-a456-426614174000",
        date: "2026-11-28",
        capacity: 450,
      };

      const confirmation = await AgentConfirmationService.createConfirmation({
        universityId: iitbUnivId,
        conversationId: testConversationId,
        agentRunId: testAgentRunId,
        toolName: "venues_reserve_space",
        riskTier: RiskTier.T2,
        toolPayload: payload,
      });

      expect(confirmation.id).toBeDefined();
      expect(confirmation.confirmationToken).toBeDefined();
      expect(confirmation.status).toBe(ConfirmationStatus.PENDING);
      expect(confirmation.payloadHash).toMatch(/^[a-f0-9]{64}$/); // SHA-256

      // 3. Verify AgentRun status was paused to AWAITING_CONFIRMATION
      const pausedRun = await prisma.agentRun.findUniqueOrThrow({
        where: { id: testAgentRunId },
      });
      expect(pausedRun.status).toBe(AgentRunStatus.AWAITING_CONFIRMATION);

      // 4. Verify UI Card streaming payload
      const card = AgentConfirmationService.buildUiCard(confirmation);
      expect(card.type).toBe("CONFIRMATION_CARD");
      expect(card.data.actionName).toBe("venues_reserve_space");
      expect(card.data.riskTier).toBe(RiskTier.T2);
      expect(card.data.payloadHash).toBe(confirmation.payloadHash);

      // 5. Subsequent PolicyEngine check with confirmationToken PASSES
      const resumeDecision = PolicyEngine.evaluate({
        principal,
        action: "venues_reserve_space",
        requiredPermission: "venue.book",
        actorType: ActorType.AGENT,
        riskTier: RiskTier.T2,
        confirmationToken: confirmation.confirmationToken,
      });

      expect(resumeDecision.allowed).toBe(true);
      expect(resumeDecision.requiresConfirmation).toBe(false);
    });

    it("integrates with AgentConfirmationService for T3 financial actions: formats currency in summary and creates T3 confirmation", async () => {
      const principal = createTestPrincipal({ permissions: ["budget.disburse"] });

      // 1. T3 Policy Check
      const decision = PolicyEngine.evaluate({
        principal,
        action: "finance_disburse_vendor",
        requiredPermission: "budget.disburse",
        actorType: ActorType.AGENT,
        riskTier: RiskTier.T3,
        confirmationToken: null,
      });

      expect(decision.requiresConfirmation).toBe(true);

      // 2. Create T3 confirmation with BigInt currency in paise
      const payload = {
        vendorId: "vendor-tech-sound-1",
        amountPaise: rupeesToPaise(125000), // 12500000n paise = ₹1,25,000.00
        invoiceNumber: "INV-2026-881",
      };

      const confirmation = await AgentConfirmationService.createConfirmation({
        universityId: iitbUnivId,
        conversationId: testConversationId,
        agentRunId: testAgentRunId,
        toolName: "finance_disburse_vendor",
        riskTier: RiskTier.T3,
        toolPayload: payload,
      });

      expect(confirmation.riskTier).toBe(RiskTier.T3);

      // Verify server-rendered summary JSON
      const summary = confirmation.summary as any;
      expect(summary.title).toBe("Confirm: Finance Disburse Vendor");
      expect(summary.details.amountPaise).toBe("₹1,25,000.00");
      expect(summary.warnings?.[0]).toContain("Tier T3 High-Risk Operation");

      // 3. Resuming with the confirmationToken succeeds
      const confirmedDecision = PolicyEngine.evaluate({
        principal,
        action: "finance_disburse_vendor",
        requiredPermission: "budget.disburse",
        actorType: ActorType.AGENT,
        riskTier: RiskTier.T3,
        confirmationToken: confirmation.confirmationToken,
      });

      expect(confirmedDecision.allowed).toBe(true);
    });

    it("allows human user (ActorType.USER) with permissions to execute T2 and T3 actions directly", () => {
      const principal = createTestPrincipal({ permissions: ["venue.book", "budget.disburse"] });

      const humanT2 = PolicyEngine.evaluate({
        principal,
        action: "venues_reserve_space",
        requiredPermission: "venue.book",
        actorType: ActorType.USER,
        riskTier: RiskTier.T2,
      });
      expect(humanT2.allowed).toBe(true);
      expect(humanT2.requiresConfirmation).toBe(false);

      const humanT3 = PolicyEngine.evaluate({
        principal,
        action: "finance_disburse_vendor",
        requiredPermission: "budget.disburse",
        actorType: ActorType.USER,
        riskTier: RiskTier.T3,
      });
      expect(humanT3.allowed).toBe(true);
      expect(humanT3.requiresConfirmation).toBe(false);
    });
  });

  // =============================================================
  // PART 10: STEP 7 & 8: EXECUTION CONTEXT & ASSERTIONS
  // =============================================================

  describe("Part 10: Step 7 & 8: Execution Context & Assertions", () => {
    it("assembles complete PolicyExecutionContext including idempotency key and correlation ID", () => {
      const principal = createTestPrincipal({ permissions: ["event.create"] });

      const decision = PolicyEngine.evaluate({
        principal,
        action: "event.create",
        requiredPermission: "event.create",
        riskTier: RiskTier.T1,
        idempotencyKey: "tool:run-123:step-1:event_create",
        correlationId: "trace-header-uuid-456",
      });

      expect(decision.allowed).toBe(true);
      expect(decision.context).toEqual({
        universityId: principal.universityId,
        userId: principal.userId,
        membershipId: principal.membershipId,
        actorType: ActorType.USER,
        idempotencyKey: "tool:run-123:step-1:event_create",
        correlationId: "trace-header-uuid-456",
      });
    });

    it("assertAuthorized returns decision on success and throws PolicyDenialError on failure", () => {
      const principal = createTestPrincipal({ permissions: ["event.create"] });

      // Success
      const success = PolicyEngine.assertAuthorized({
        principal,
        action: "event.create",
        requiredPermission: "event.create",
        riskTier: RiskTier.T1,
      });
      expect(success.allowed).toBe(true);

      // Failure
      expect(() =>
        PolicyEngine.assertAuthorized({
          principal,
          action: "unauthorized.tool",
          requiredPermission: "admin.super",
          riskTier: RiskTier.T1,
        }),
      ).toThrow(PolicyDenialError);
    });
  });
});
