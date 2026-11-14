import { describe, it, expect, beforeEach } from "vitest";
import { prisma, AccountStatus, MembershipStatus, ClubRole, CommonStatus } from "@eventflow/db";
import {
  IdentityResolver,
  SessionPrincipalImpl,
  AuthenticationError,
  SessionExpiredError,
  SessionRevokedError,
  UserInactiveError,
  type ClubMembershipGrant,
  type ApprovalDelegationGrant,
} from "../../src/core/identity.resolver";

describe("IdentityResolver Unit & Integration Tests", () => {
  beforeEach(() => {
    IdentityResolver.clearCache();
  });

  // =============================================================
  // PART 1: UNIT TESTS: SESSION PRINCIPAL PREDICATES
  // =============================================================

  describe("SessionPrincipal Predicates & Helpers", () => {
    it("evaluates permission checks accurately", () => {
      const principal = new SessionPrincipalImpl({
        sessionId: "s-1",
        userId: "u-1",
        membershipId: "m-1",
        universityId: "univ-1",
        universitySlug: "iit-bengaluru",
        email: "aarav@iitb.ac.in",
        fullName: "Aarav Sharma",
        isSuperAdmin: false,
        membershipStatus: MembershipStatus.ACTIVE,
        roles: ["ORGANIZER"],
        permissions: ["event.create", "proposal.submit", "venue.book"],
        clubMemberships: [],
        teamMemberIds: [],
        teamIds: [],
        delegations: [],
      });

      expect(principal.hasPermission("event.create")).toBe(true);
      expect(principal.hasPermission("budget.manage")).toBe(false);

      expect(principal.hasAnyPermission(["budget.manage", "proposal.submit"])).toBe(true);
      expect(principal.hasAnyPermission(["audit.view", "budget.manage"])).toBe(false);

      expect(principal.hasAllPermissions(["event.create", "venue.book"])).toBe(true);
      expect(principal.hasAllPermissions(["event.create", "budget.manage"])).toBe(false);

      expect(principal.hasRole("ORGANIZER")).toBe(true);
      expect(principal.hasRole("HOD")).toBe(false);
    });

    it("evaluates club admin, team membership, and approval delegation predicates", () => {
      const now = new Date();
      const clubGrants: ClubMembershipGrant[] = [
        {
          id: "cm-1",
          clubId: "club-tech",
          role: "PRESIDENT" as ClubRole,
          status: CommonStatus.ACTIVE,
        },
        {
          id: "cm-2",
          clubId: "club-dance",
          role: "MEMBER" as ClubRole,
          status: CommonStatus.ACTIVE,
        },
      ];

      const delegationGrants: ApprovalDelegationGrant[] = [
        {
          id: "del-1",
          delegatorMembershipId: "hod-membership-123",
          startTime: new Date(now.getTime() - 3600000), // 1 hour ago
          endTime: new Date(now.getTime() + 3600000), // in 1 hour
          reason: "HOD medical leave",
        },
      ];

      const principal = new SessionPrincipalImpl({
        sessionId: "s-2",
        userId: "u-2",
        membershipId: "m-2",
        universityId: "univ-1",
        universitySlug: "iit-bengaluru",
        email: "student@iitb.ac.in",
        fullName: "Student Lead",
        isSuperAdmin: false,
        membershipStatus: MembershipStatus.ACTIVE,
        roles: ["STUDENT"],
        permissions: ["event.create"],
        clubMemberships: clubGrants,
        teamMemberIds: ["tm-member-1"],
        teamIds: ["team-logistics-1"],
        delegations: delegationGrants,
      });

      // Club admin checks
      expect(principal.isClubAdmin("club-tech")).toBe(true);
      expect(principal.isClubAdmin("club-dance")).toBe(false); // regular MEMBER is not club admin

      // Team membership check
      expect(principal.isTeamMember("team-logistics-1")).toBe(true);
      expect(principal.isTeamMember("team-marketing-2")).toBe(false);

      // Approval delegation check
      expect(principal.isDelegateFor("hod-membership-123")).toBe(true);
      expect(principal.isDelegateFor("other-membership-456")).toBe(false);
    });

    it("grants all permissions and roles to superadmins", () => {
      const superAdminPrincipal = new SessionPrincipalImpl({
        sessionId: "s-super",
        userId: "u-super",
        membershipId: "m-super",
        universityId: "univ-1",
        universitySlug: "iit-bengaluru",
        email: "superadmin@eventflow.dev",
        fullName: "Super Admin",
        isSuperAdmin: true,
        membershipStatus: MembershipStatus.ACTIVE,
        roles: ["SUPERADMIN"],
        permissions: ["*"],
        clubMemberships: [],
        teamMemberIds: [],
        teamIds: [],
        delegations: [],
      });

      expect(superAdminPrincipal.hasPermission("any.unregistered.permission")).toBe(true);
      expect(superAdminPrincipal.hasRole("SUPERADMIN")).toBe(true);
      expect(superAdminPrincipal.isClubAdmin("any-club")).toBe(true);
      expect(superAdminPrincipal.isTeamMember("any-team")).toBe(true);
      expect(superAdminPrincipal.isDelegateFor("any-delegator")).toBe(true);
    });
  });

  // =============================================================
  // PART 2: DATABASE RESOLUTION & CACHING INTEGRATION TESTS
  // =============================================================

  describe("Integration Tests: Database Resolution & In-Memory Caching", () => {
    it("resolves a session token to active User, active UniversityMembership, and caches effective permissions", async () => {
      // 1. Fetch seed user
      const user = await prisma.user.findFirstOrThrow({
        where: { email: "organizer.aarav@iitb.ac.in" },
        include: { memberships: true },
      });
      const membership = user.memberships[0];
      expect(membership).toBeDefined();

      // 2. Create session using IdentityResolver helper
      const { rawToken, principal: initialPrincipal } = await IdentityResolver.createSession({
        userId: user.id,
        activeMembershipId: membership!.id,
      });

      expect(rawToken).toBeDefined();
      expect(initialPrincipal.userId).toBe(user.id);
      expect(initialPrincipal.membershipId).toBe(membership!.id);
      expect(initialPrincipal.universitySlug).toBe("iit-bengaluru");
      expect(initialPrincipal.roles).toContain("ORGANIZER");

      // Verify effective permissions seeded for ORGANIZER role
      expect(initialPrincipal.hasPermission("event.create")).toBe(true);
      expect(initialPrincipal.hasPermission("proposal.submit")).toBe(true);
      expect(initialPrincipal.hasPermission("venue.book")).toBe(true);

      // 3. Verify caching: Subsequent resolve should hit in-memory cache
      expect(IdentityResolver.getCacheSize()).toBeGreaterThanOrEqual(1);

      const cachedPrincipal = await IdentityResolver.resolve(rawToken);
      expect(cachedPrincipal.sessionId).toBe(initialPrincipal.sessionId);
      expect(cachedPrincipal).toBe(initialPrincipal); // Exact same object reference from cache!

      // 4. Invalidation
      IdentityResolver.invalidate(rawToken);
      expect(IdentityResolver.getCacheSize()).toBe(0);

      // Re-resolves from DB after cache invalidation
      const reResolved = await IdentityResolver.resolve(rawToken);
      expect(reResolved.userId).toBe(user.id);
    });

    it("resolves club memberships, team member IDs, and approval delegations for a membership", async () => {
      const university = await prisma.university.findFirstOrThrow({
        where: { slug: "iit-bengaluru" },
      });
      const hod = await prisma.user.findFirstOrThrow({
        where: { email: "hod.cse@iitb.ac.in" },
        include: { memberships: true },
      });
      const hodMembership = hod.memberships[0];

      const faculty = await prisma.user.findFirstOrThrow({
        where: { email: "faculty.advisor@iitb.ac.in" },
        include: { memberships: true },
      });
      const facultyMembership = faculty.memberships[0];

      // Create an active approval delegation from HOD to Faculty Advisor
      const delegation = await prisma.approvalDelegation.create({
        data: {
          universityId: university.id,
          delegatorMembershipId: hodMembership!.id,
          delegateeMembershipId: facultyMembership!.id,
          startTime: new Date(Date.now() - 3600000),
          endTime: new Date(Date.now() + 86400000), // active for 24h
          reason: "HOD attending academic conference",
          isActive: true,
        },
      });

      // Resolve Faculty Advisor principal
      const facultyPrincipal = await IdentityResolver.resolveByUserId(faculty.id, university.id, {
        skipCache: true,
      });

      expect(facultyPrincipal.delegations.length).toBeGreaterThanOrEqual(1);
      const foundDelegation = facultyPrincipal.delegations.find((d) => d.id === delegation.id);
      expect(foundDelegation).toBeDefined();
      expect(foundDelegation?.delegatorMembershipId).toBe(hodMembership!.id);
      expect(facultyPrincipal.isDelegateFor(hodMembership!.id)).toBe(true);

      // Clean up delegation
      await prisma.approvalDelegation.delete({ where: { id: delegation.id } });
    });

    it("throws SessionExpiredError when session has passed expiresAt", async () => {
      const user = await prisma.user.findFirstOrThrow({
        where: { email: "student.rohan@iitb.ac.in" },
        include: { memberships: true },
      });

      const expiredToken = `expired_test_token_${Date.now()}`;
      const tokenHash = IdentityResolver.hashToken(expiredToken);

      const session = await prisma.userSession.create({
        data: {
          userId: user.id,
          sessionTokenHash: tokenHash,
          activeMembershipId: user.memberships[0]?.id,
          expiresAt: new Date(Date.now() - 10000), // 10s in the past
        },
      });

      await expect(IdentityResolver.resolve(expiredToken)).rejects.toThrow(SessionExpiredError);

      // Clean up test session
      await prisma.userSession.delete({ where: { id: session.id } });
    });

    it("throws SessionRevokedError when session has revokedAt set", async () => {
      const user = await prisma.user.findFirstOrThrow({
        where: { email: "student.rohan@iitb.ac.in" },
        include: { memberships: true },
      });

      const { rawToken, session } = await IdentityResolver.createSession({
        userId: user.id,
        activeMembershipId: user.memberships[0]?.id,
      });

      // Revoke session
      await IdentityResolver.revokeSession(session.id);

      await expect(IdentityResolver.resolve(rawToken)).rejects.toThrow(SessionRevokedError);
    });

    it("throws AuthenticationError when token is non-existent", async () => {
      await expect(IdentityResolver.resolve("completely_invalid_token_999999")).rejects.toThrow(
        AuthenticationError,
      );
    });

    it("enforces permissions in Express authMiddleware", async () => {
      const user = await prisma.user.findFirstOrThrow({
        where: { email: "organizer.aarav@iitb.ac.in" },
        include: { memberships: true },
      });

      const { rawToken } = await IdentityResolver.createSession({
        userId: user.id,
        activeMembershipId: user.memberships[0]?.id,
      });

      // Middleware requiring "event.create" (organizer has this)
      const middlewareAllowed = IdentityResolver.authMiddleware({
        requiredPermissions: ["event.create"],
      });

      const reqAllowed: any = {
        headers: { authorization: `Bearer ${rawToken}` },
      };
      let nextCalledAllowed = false;
      const resAllowed: any = {
        status: () => resAllowed,
        json: () => resAllowed,
      };

      await middlewareAllowed(reqAllowed, resAllowed, () => {
        nextCalledAllowed = true;
      });

      expect(nextCalledAllowed).toBe(true);
      expect(reqAllowed.principal).toBeDefined();
      expect(reqAllowed.principal.userId).toBe(user.id);

      // Middleware requiring "finance.audit" (organizer does NOT have this)
      const middlewareForbidden = IdentityResolver.authMiddleware({
        requiredPermissions: ["finance.audit"],
      });

      const reqForbidden: any = {
        headers: { authorization: `Bearer ${rawToken}` },
      };
      let nextCalledForbidden = false;
      let sentStatus = 0;
      let sentBody: any;
      const resForbidden: any = {
        status: (code: number) => {
          sentStatus = code;
          return resForbidden;
        },
        json: (body: any) => {
          sentBody = body;
          return resForbidden;
        },
      };

      await middlewareForbidden(reqForbidden, resForbidden, () => {
        nextCalledForbidden = true;
      });

      expect(nextCalledForbidden).toBe(false);
      expect(sentStatus).toBe(403);
      expect(sentBody.error).toBe("Forbidden");
    });
  });
});
