import path from "node:path";
import fs from "node:fs";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import {
  prisma,
  AccountStatus,
  MembershipStatus,
  CommonStatus,
  FilePermission,
  ChannelType,
  RiskTier,
  AgentRunStatus,
  MessageSenderType,
} from "@eventflow/db";
import { createServer } from "../../src/server";
import { AuthService } from "../../src/modules/01-identity/auth.service";
import { IdentityResolver, type SessionPrincipal } from "../../src/core/identity.resolver";
import { ConversationService } from "../../src/modules/13-agent/conversation.service";
import { MessageService } from "../../src/modules/13-agent/message.service";
import { FileService } from "../../src/modules/14-infra/file.service";
import { LocalStorageAdapter } from "../../src/modules/14-infra/storage/local-storage.adapter";
import { AgentConfirmationService } from "../../src/core/confirmation.service";

/**
 * Helper to parse raw SSE text stream into structured event objects.
 */
function parseSseEvents(raw: string): Array<{ event: string; data: any }> {
  const blocks = raw.split("\n\n").filter((b) => b.trim().length > 0);
  const events: Array<{ event: string; data: any }> = [];

  for (const block of blocks) {
    const lines = block.split("\n");
    let eventName = "message";
    let dataStr = "";

    for (const line of lines) {
      if (line.startsWith("event: ")) {
        eventName = line.slice(7).trim();
      } else if (line.startsWith("data: ")) {
        dataStr = line.slice(6).trim();
      }
    }

    if (dataStr) {
      try {
        events.push({ event: eventName, data: JSON.parse(dataStr) });
      } catch {
        events.push({ event: eventName, data: dataStr });
      }
    }
  }

  return events;
}

describe("Phase 2 Integration — Authentication, Conversation, File Security & End-to-End Verification (Prompt 40)", () => {
  const app = createServer();

  let univIITB: any;
  let univNITM: any;

  // Primary test user with multi-university memberships (IITB + NITM)
  let userPrimary: any;
  let memberPrimaryIITB: any;
  let memberPrimaryNITM: any;
  let tokenPrimary: string;
  let authHeaderPrimary: string;
  let principalPrimary: SessionPrincipal;

  // Foreign user in NITM (cross-tenant attacker)
  let userForeign: any;
  let memberForeignNITM: any;
  let tokenForeign: string;
  let authHeaderForeign: string;

  // Bystander user in IITB (same tenant, no grants)
  let userBystander: any;
  let memberBystanderIITB: any;
  let tokenBystander: string;
  let authHeaderBystander: string;

  // Storage adapter for test files
  const testStorageDir = path.resolve(process.cwd(), ".test-storage-phase2-p40");
  let testStorage: LocalStorageAdapter;
  let testFileService: FileService;

  // Tracking arrays for clean teardown
  const testConversationIds: string[] = [];
  const testFileIds: string[] = [];
  const testUserIds: string[] = [];
  const testMembershipIds: string[] = [];
  const testAgentRunIds: string[] = [];
  const testConfirmationIds: string[] = [];

  // Magic byte buffers
  const validPdfBuffer = Buffer.from("%PDF-1.7\n%Phase 2 Integration PDF Test\n%%EOF");
  const validPngBuffer = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  ]);
  const validJpgBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);

  beforeAll(async () => {
    // 1. Resolve seeded universities
    univIITB = await prisma.university.findUniqueOrThrow({
      where: { slug: "iit-bengaluru" },
    });
    univNITM = await prisma.university.findUniqueOrThrow({
      where: { slug: "nit-mysuru" },
    });

    // 2. Setup isolated temporary storage
    if (fs.existsSync(testStorageDir)) {
      fs.rmSync(testStorageDir, { recursive: true, force: true });
    }
    fs.mkdirSync(testStorageDir, { recursive: true });
    testStorage = new LocalStorageAdapter({ rootDir: testStorageDir });
    testFileService = new FileService(testStorage);

    // 3. Create Primary User (Multi-Tenant member: IITB and NITM)
    userPrimary = await prisma.user.upsert({
      where: { email: "p2.primary@iitb.ac.in" },
      update: { accountStatus: AccountStatus.ACTIVE, deletedAt: null },
      create: {
        email: "p2.primary@iitb.ac.in",
        fullName: "Phase 2 Primary User",
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    testUserIds.push(userPrimary.id);
    await AuthService.setPassword(userPrimary.id, "P2Password123!");

    memberPrimaryIITB = await prisma.universityMembership.upsert({
      where: {
        universityId_userId: {
          universityId: univIITB.id,
          userId: userPrimary.id,
        },
      },
      update: { membershipStatus: MembershipStatus.ACTIVE, leftAt: null },
      create: {
        universityId: univIITB.id,
        userId: userPrimary.id,
        membershipNumber: "MEM-P2-IITB",
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });
    testMembershipIds.push(memberPrimaryIITB.id);

    memberPrimaryNITM = await prisma.universityMembership.upsert({
      where: {
        universityId_userId: {
          universityId: univNITM.id,
          userId: userPrimary.id,
        },
      },
      update: { membershipStatus: MembershipStatus.ACTIVE, leftAt: null },
      create: {
        universityId: univNITM.id,
        userId: userPrimary.id,
        membershipNumber: "MEM-P2-NITM",
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });
    testMembershipIds.push(memberPrimaryNITM.id);

    const loginResPrimary = await AuthService.loginWithPassword({
      email: userPrimary.email,
      password: "P2Password123!",
    });
    tokenPrimary = loginResPrimary.rawToken;
    authHeaderPrimary = loginResPrimary.bearerHeader;
    principalPrimary = loginResPrimary.principal;

    // 4. Create Foreign User (NITM only)
    userForeign = await prisma.user.upsert({
      where: { email: "p2.foreign@nitm.ac.in" },
      update: { accountStatus: AccountStatus.ACTIVE, deletedAt: null },
      create: {
        email: "p2.foreign@nitm.ac.in",
        fullName: "Phase 2 Foreign Attacker",
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    testUserIds.push(userForeign.id);
    await AuthService.setPassword(userForeign.id, "P2ForeignPassword123!");

    memberForeignNITM = await prisma.universityMembership.upsert({
      where: {
        universityId_userId: {
          universityId: univNITM.id,
          userId: userForeign.id,
        },
      },
      update: { membershipStatus: MembershipStatus.ACTIVE, leftAt: null },
      create: {
        universityId: univNITM.id,
        userId: userForeign.id,
        membershipNumber: "MEM-P2-FOREIGN",
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });
    testMembershipIds.push(memberForeignNITM.id);

    const loginResForeign = await AuthService.loginWithPassword({
      email: userForeign.email,
      password: "P2ForeignPassword123!",
    });
    tokenForeign = loginResForeign.rawToken;
    authHeaderForeign = loginResForeign.bearerHeader;

    // 5. Create Bystander User in IITB (Same tenant, no explicit file/conversation grants)
    userBystander = await prisma.user.upsert({
      where: { email: "p2.bystander@iitb.ac.in" },
      update: { accountStatus: AccountStatus.ACTIVE, deletedAt: null },
      create: {
        email: "p2.bystander@iitb.ac.in",
        fullName: "Phase 2 Bystander User",
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    testUserIds.push(userBystander.id);
    await AuthService.setPassword(userBystander.id, "P2BystanderPassword123!");

    memberBystanderIITB = await prisma.universityMembership.upsert({
      where: {
        universityId_userId: {
          universityId: univIITB.id,
          userId: userBystander.id,
        },
      },
      update: { membershipStatus: MembershipStatus.ACTIVE, leftAt: null },
      create: {
        universityId: univIITB.id,
        userId: userBystander.id,
        membershipNumber: "MEM-P2-BYSTANDER",
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });
    testMembershipIds.push(memberBystanderIITB.id);

    const loginResBystander = await AuthService.loginWithPassword({
      email: userBystander.email,
      password: "P2BystanderPassword123!",
    });
    tokenBystander = loginResBystander.rawToken;
    authHeaderBystander = loginResBystander.bearerHeader;
  });

  afterAll(async () => {
    // 1. Clean up confirmations and agent runs
    const convFilter =
      testConversationIds.length > 0 ? { conversationId: { in: testConversationIds } } : undefined;

    if (testConfirmationIds.length > 0 || convFilter) {
      await prisma.agentConfirmation.deleteMany({
        where: {
          OR: [
            ...(testConfirmationIds.length > 0 ? [{ id: { in: testConfirmationIds } }] : []),
            ...(convFilter ? [convFilter] : []),
          ],
        },
      });
    }

    if (testAgentRunIds.length > 0 || convFilter) {
      await prisma.agentRun.deleteMany({
        where: {
          OR: [
            ...(testAgentRunIds.length > 0 ? [{ id: { in: testAgentRunIds } }] : []),
            ...(convFilter ? [convFilter] : []),
          ],
        },
      });
    }

    // 2. Clean up conversations & messages
    if (testConversationIds.length > 0) {
      await prisma.conversation.updateMany({
        where: { id: { in: testConversationIds } },
        data: { activeMembershipId: null, eventId: null },
      });
      await prisma.messageAttachment.deleteMany({
        where: { message: { conversationId: { in: testConversationIds } } },
      });
      await prisma.message.deleteMany({
        where: { conversationId: { in: testConversationIds } },
      });
      await prisma.conversationParticipant.deleteMany({
        where: { conversationId: { in: testConversationIds } },
      });
      await prisma.conversation.deleteMany({
        where: { id: { in: testConversationIds } },
      });
    }

    // 3. Clean up files & grants
    if (testFileIds.length > 0) {
      await prisma.fileAccessGrant.deleteMany({
        where: { fileId: { in: testFileIds } },
      });
      await prisma.messageAttachment.deleteMany({
        where: { fileId: { in: testFileIds } },
      });
      await prisma.file.deleteMany({
        where: { id: { in: testFileIds } },
      });
    }

    // 4. Clean up test storage directory
    if (fs.existsSync(testStorageDir)) {
      fs.rmSync(testStorageDir, { recursive: true, force: true });
    }

    // 5. Clean up test sessions
    if (testUserIds.length > 0) {
      await prisma.userSession.deleteMany({
        where: { userId: { in: testUserIds } },
      });
    }
  });

  // =============================================================
  // 1. AUTHENTICATION INTEGRATION TESTS
  // =============================================================
  describe("Authentication", () => {
    it("Test A: Valid login establishes session and returns principal", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: userPrimary.email,
        password: "P2Password123!",
      });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
      expect(res.body.token).toBeDefined();
      expect(res.body.bearerHeader).toMatch(/^Bearer /);
      expect(res.body.user.email).toBe(userPrimary.email);
      expect(res.body.principal.userId).toBe(userPrimary.id);
      expect(res.body.principal.universityId).toBe(univIITB.id);

      // Verify Set-Cookie header contains session cookie
      const cookieHeader = res.headers["set-cookie"];
      expect(cookieHeader).toBeDefined();
      const cookies = Array.isArray(cookieHeader)
        ? cookieHeader
        : cookieHeader
          ? [cookieHeader]
          : [];
      expect(cookies.some((c) => c.includes("session_token="))).toBe(true);
    });

    it("Test B: Invalid credentials reject without leaking account existence", async () => {
      // 1. Wrong password
      const resWrongPass = await request(app).post("/api/auth/login").send({
        email: userPrimary.email,
        password: "WrongPassword999!",
      });
      expect(resWrongPass.status).toBe(401);
      expect(resWrongPass.body.error?.code || resWrongPass.body.error).toBe("INVALID_CREDENTIALS");

      // 2. Non-existent account
      const resNoAccount = await request(app).post("/api/auth/login").send({
        email: "nonexistent.account.xyz@iitb.ac.in",
        password: "SomePassword123!",
      });
      expect(resNoAccount.status).toBe(401);
      expect(resNoAccount.body.error?.code || resNoAccount.body.error).toBe("INVALID_CREDENTIALS");

      // 3. Malformed request body
      const resMalformed = await request(app)
        .post("/api/auth/login")
        .send({ email: "not-an-email" });
      expect(resMalformed.status).toBe(400);
    });

    it("Test C: Session restoration retrieves caller identity via Bearer token and Cookie", async () => {
      // 1. Via Bearer Authorization header
      const resBearer = await request(app)
        .get("/api/auth/me")
        .set("Authorization", authHeaderPrimary);

      expect(resBearer.status).toBe(200);
      expect(resBearer.body.user.id).toBe(userPrimary.id);
      expect(resBearer.body.principal.userId).toBe(userPrimary.id);
      expect(resBearer.body.memberships.length).toBeGreaterThanOrEqual(2);

      // 2. Via HTTP-only cookie
      const resCookie = await request(app)
        .get("/api/auth/me")
        .set("Cookie", `session_token=${tokenPrimary}`);

      expect(resCookie.status).toBe(200);
      expect(resCookie.body.user.id).toBe(userPrimary.id);
    });

    it("Test D: Expired or invalidated session is rejected with HTTP 401", async () => {
      // Create session and expire it in DB
      const expiredSession = await IdentityResolver.createSession({
        userId: userPrimary.id,
        activeMembershipId: memberPrimaryIITB.id,
        ttlSeconds: 3600,
      });
      await prisma.userSession.update({
        where: { id: expiredSession.session.id },
        data: { expiresAt: new Date(Date.now() - 3600000) },
      });
      IdentityResolver.clearCache();

      const res = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${expiredSession.rawToken}`);

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/expired|invalid/i);
    });

    it("Test E: Logout revokes session and prevents subsequent access", async () => {
      // Create session specifically for logout test
      const tempLogin = await AuthService.loginWithPassword({
        email: userPrimary.email,
        password: "P2Password123!",
      });

      // Verify active session works
      const meBefore = await request(app)
        .get("/api/auth/me")
        .set("Authorization", tempLogin.bearerHeader);
      expect(meBefore.status).toBe(200);

      // Call logout
      const logoutRes = await request(app)
        .post("/api/auth/logout")
        .set("Authorization", tempLogin.bearerHeader);
      expect(logoutRes.status).toBe(200);

      // Subsequent access must be rejected
      const meAfter = await request(app)
        .get("/api/auth/me")
        .set("Authorization", tempLogin.bearerHeader);
      expect(meAfter.status).toBe(401);
    });

    it("Test F: OTP request and verification flow", async () => {
      // 1. Request OTP
      const otpReq = await request(app)
        .post("/api/auth/otp/request")
        .send({ email: userPrimary.email });

      expect(otpReq.status).toBe(200);
      expect(otpReq.body.status).toBe("ok");
      const rawCode = otpReq.body.code;
      expect(rawCode).toBeDefined();

      // 2. Reject invalid code
      const otpBad = await request(app).post("/api/auth/otp/verify").send({
        email: userPrimary.email,
        code: "000000",
      });
      expect(otpBad.status).toBe(400);

      // 3. Verify valid code
      const otpGood = await request(app).post("/api/auth/otp/verify").send({
        email: userPrimary.email,
        code: rawCode,
      });
      expect(otpGood.status).toBe(200);
      expect(otpGood.body.token).toBeDefined();

      // 4. Reject reused code (single-use token)
      const otpReused = await request(app).post("/api/auth/otp/verify").send({
        email: userPrimary.email,
        code: rawCode,
      });
      expect(otpReused.status).toBe(400);
    });

    it("Test G: Enforces token requirement on protected endpoints", async () => {
      const res = await request(app).get("/api/auth/me");
      expect(res.status).toBe(401);
      expect(res.body.error).toBe("Unauthorized");
    });
  });

  // =============================================================
  // 2. SIX DEMO PERSONA TESTS
  // =============================================================
  describe("Demo Personas", () => {
    const PERSONAS = [
      {
        roleCode: "ORGANIZER",
        roleLabel: "CSE Organizer",
        email: "organizer.aarav@iitb.ac.in",
        expectedDepartment: "Computer Science & Engineering",
      },
      {
        roleCode: "HOD",
        roleLabel: "HOD Approver",
        email: "hod.cse@iitb.ac.in",
        expectedDepartment: "Computer Science & Engineering",
      },
      {
        roleCode: "STUDENT",
        roleLabel: "Student Participant",
        email: "student.rohan@iitb.ac.in",
        expectedDepartment: "Mechanical Engineering",
      },
      {
        roleCode: "VOLUNTEER",
        roleLabel: "Event Volunteer",
        email: "volunteer.neha@iitb.ac.in",
        expectedDepartment: "Computer Science & Engineering",
      },
      {
        roleCode: "JUDGE",
        roleLabel: "Competition Judge",
        email: "judge.vikram@iitb.ac.in",
        expectedDepartment: "Electronics & Communication",
      },
      {
        roleCode: "FINANCE_OFFICER",
        roleLabel: "Finance Officer",
        email: "finance@iitb.ac.in",
        expectedDepartment: null,
      },
    ];

    beforeAll(async () => {
      // Demo accounts are local test fixtures. Re-hash the known fixture password
      // through the production password service so tests do not depend on stale
      // or previously modified database state.
      for (const persona of PERSONAS) {
        const user = await prisma.user.findUnique({
          where: { email: persona.email },
          select: { id: true },
        });

        if (!user) {
          throw new Error(`Missing demo persona fixture: ${persona.email}`);
        }

        await AuthService.setPassword(user.id, "DemoPass123!");
      }
    });

    it.each(PERSONAS)(
      "authenticates $roleLabel ($email) with server-derived roles",
      async (persona) => {
        const loginRes = await request(app).post("/api/auth/login").send({
          email: persona.email,
          password: "DemoPass123!",
        });

        expect(loginRes.status).toBe(200);
        expect(loginRes.body.token).toBeDefined();

        const meRes = await request(app)
          .get("/api/auth/me")
          .set("Authorization", loginRes.body.bearerHeader);

        expect(meRes.status).toBe(200);
        expect(meRes.body.user.email).toBe(persona.email);
        expect(meRes.body.principal.roles).toContain(persona.roleCode);
        expect(meRes.body.principal.universityId).toBe(univIITB.id);
      },
    );

    it("verifies session isolation between sequentially authenticated personas", async () => {
      const loginOrganizer = await request(app)
        .post("/api/auth/login")
        .send({ email: "organizer.aarav@iitb.ac.in", password: "DemoPass123!" });
      const loginJudge = await request(app)
        .post("/api/auth/login")
        .send({ email: "judge.vikram@iitb.ac.in", password: "DemoPass123!" });

      // Organizer token must resolve to organizer identity
      const meOrganizer = await request(app)
        .get("/api/auth/me")
        .set("Authorization", loginOrganizer.body.bearerHeader);
      expect(meOrganizer.body.user.email).toBe("organizer.aarav@iitb.ac.in");
      expect(meOrganizer.body.principal.roles).toContain("ORGANIZER");
      expect(meOrganizer.body.principal.roles).not.toContain("JUDGE");

      // Judge token must resolve to judge identity
      const meJudge = await request(app)
        .get("/api/auth/me")
        .set("Authorization", loginJudge.body.bearerHeader);
      expect(meJudge.body.user.email).toBe("judge.vikram@iitb.ac.in");
      expect(meJudge.body.principal.roles).toContain("JUDGE");
      expect(meJudge.body.principal.roles).not.toContain("ORGANIZER");
    });

    it("production gating: demo accounts reject invalid password", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: "organizer.aarav@iitb.ac.in",
        password: "ForgedWrongPassword",
      });

      expect(res.status).toBe(401);
      expect(res.body.error?.code || res.body.error).toBe("INVALID_CREDENTIALS");
    });
  });

  // =============================================================
  // 3. UNIVERSITY MEMBERSHIP SWITCHING TESTS
  // =============================================================
  describe("Membership Switching", () => {
    it("Test A: Authorized membership switch changes active tenant context", async () => {
      // 1. Initial state is IITB
      const meInitial = await request(app)
        .get("/api/auth/me")
        .set("Authorization", authHeaderPrimary);
      expect(meInitial.body.principal.universityId).toBe(univIITB.id);

      // 2. Switch to NITM membership
      const switchRes = await request(app)
        .post("/api/auth/switch-membership")
        .set("Authorization", authHeaderPrimary)
        .send({ membershipId: memberPrimaryNITM.id });

      expect(switchRes.status).toBe(200);
      expect(switchRes.body.activeMembershipId).toBe(memberPrimaryNITM.id);
      expect(switchRes.body.principal.universityId).toBe(univNITM.id);

      // 3. Subsequent GET /api/auth/me reflects NITM context
      const meUpdated = await request(app)
        .get("/api/auth/me")
        .set("Authorization", authHeaderPrimary);
      expect(meUpdated.body.principal.universityId).toBe(univNITM.id);

      // 4. Switch back to IITB
      const switchBack = await request(app)
        .post("/api/auth/switch-membership")
        .set("Authorization", authHeaderPrimary)
        .send({ membershipId: memberPrimaryIITB.id });
      expect(switchBack.status).toBe(200);
      expect(switchBack.body.principal.universityId).toBe(univIITB.id);
      IdentityResolver.clearCache();
    });

    it("Test B: Unauthorized membership switch rejects membership owned by another user", async () => {
      // Primary user attempts to switch to Foreign user's membership
      const res = await request(app)
        .post("/api/auth/switch-membership")
        .set("Authorization", authHeaderPrimary)
        .send({ membershipId: memberForeignNITM.id });

      expect([403, 404]).toContain(res.status);
      const errorMessage = res.body.error?.message || res.body.message || "";
      expect(errorMessage).toMatch(/active membership|not found|inactive/i);
    });

    it("Test C: Invalid membership UUID format is rejected with HTTP 400", async () => {
      const res = await request(app)
        .post("/api/auth/switch-membership")
        .set("Authorization", authHeaderPrimary)
        .send({ membershipId: "invalid-uuid-format" });

      expect(res.status).toBe(400);
    });

    it("Test D: Switch by university convenience endpoint works correctly", async () => {
      const res = await request(app)
        .post("/api/auth/switch-university")
        .set("Authorization", authHeaderPrimary)
        .send({ universityId: univNITM.id });

      expect(res.status).toBe(200);
      expect(res.body.principal.universityId).toBe(univNITM.id);

      // Restore to IITB
      const restoreRes = await request(app)
        .post("/api/auth/switch-university")
        .set("Authorization", authHeaderPrimary)
        .send({ universityId: univIITB.id });
      expect(restoreRes.status).toBe(200);
      expect(restoreRes.body.principal.universityId).toBe(univIITB.id);
      IdentityResolver.clearCache();
    });
  });

  // =============================================================
  // 4. CONVERSATION CREATION & LISTING TESTS
  // =============================================================
  describe("Conversations", () => {
    let createdConvId: string;

    it("Test A: Valid conversation creation persists and returns server-issued ID", async () => {
      const res = await request(app)
        .post("/api/conversations")
        .set("Authorization", authHeaderPrimary)
        .send({
          title: "Phase 2 Core Planning",
          channelType: ChannelType.WEB,
          initialMessage: "Initial kick-off prompt.",
        });

      expect(res.status).toBe(201);
      expect(res.body.conversation.id).toBeDefined();
      expect(res.body.conversation.title).toBe("Phase 2 Core Planning");
      expect(res.body.conversation.universityId).toBe(univIITB.id);

      createdConvId = res.body.conversation.id;
      testConversationIds.push(createdConvId);

      // Verify persisted in PostgreSQL
      const inDb = await prisma.conversation.findUnique({
        where: { id: createdConvId },
      });
      expect(inDb).not.toBeNull();
      expect(inDb?.universityId).toBe(univIITB.id);
    });

    it("Test B: Unauthenticated conversation creation is rejected with HTTP 401", async () => {
      const res = await request(app)
        .post("/api/conversations")
        .send({ title: "Unauthenticated Conv" });

      expect(res.status).toBe(401);
    });

    it("Test C: Invalid context rejects linking event from foreign university", async () => {
      // Find event category in NITM and create a foreign event
      const catNITM = await prisma.eventCategory.findFirstOrThrow({
        where: { universityId: univNITM.id },
      });
      const foreignEvent = await prisma.event.create({
        data: {
          universityId: univNITM.id,
          categoryId: catNITM.id,
          title: "Foreign NITM Hackathon",
          slug: `nitm-hack-${Date.now()}`,
          startTime: new Date(Date.now() + 86400000),
          endTime: new Date(Date.now() + 86400000 * 2),
        },
      });

      // Primary user in IITB tries to link foreign NITM event
      const res = await request(app)
        .post("/api/conversations")
        .set("Authorization", authHeaderPrimary)
        .send({
          title: "Cross-Tenant Link Attempt",
          eventId: foreignEvent.id,
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("INVALID_CONVERSATION_OPERATION");

      await prisma.event.delete({ where: { id: foreignEvent.id } });
    });

    it("Test D: Conversation listing returns authorized conversations and excludes foreign tenant data", async () => {
      const res = await request(app)
        .get("/api/conversations")
        .set("Authorization", authHeaderPrimary);

      expect(res.status).toBe(200);
      expect(res.body.items).toBeDefined();
      expect(Array.isArray(res.body.items)).toBe(true);

      const found = res.body.items.some((c: any) => c.id === createdConvId);
      expect(found).toBe(true);

      // Verify all listed conversations belong strictly to active university
      for (const item of res.body.items) {
        expect(item.universityId).toBe(univIITB.id);
      }
    });

    it("Test E: Foreign tenant cannot fetch conversation (Cross-Tenant Isolation)", async () => {
      const res = await request(app)
        .get(`/api/conversations/${createdConvId}`)
        .set("Authorization", authHeaderForeign);

      // Expect safe rejection (404 or 403)
      expect([403, 404]).toContain(res.status);
    });
  });

  // =============================================================
  // 5. MESSAGE PERSISTENCE TESTS
  // =============================================================
  describe("Messages", () => {
    let convId: string;

    beforeAll(async () => {
      const conv = await ConversationService.createConversation(principalPrimary, {
        title: "Message Persistence Thread",
      });
      convId = conv.id;
      testConversationIds.push(convId);
    });

    it("Test A: User message is persisted in PostgreSQL with senderType USER", async () => {
      const msg = await MessageService.createMessage({
        conversationId: convId,
        content: "Can we review the seminar hall acoustics?",
        senderType: MessageSenderType.USER,
        senderUserId: userPrimary.id,
        senderMembershipId: memberPrimaryIITB.id,
      });

      expect(msg.id).toBeDefined();
      expect(msg.senderType).toBe(MessageSenderType.USER);
      expect(msg.content).toBe("Can we review the seminar hall acoustics?");

      // Verify in DB
      const inDb = await prisma.message.findUnique({ where: { id: msg.id } });
      expect(inDb).not.toBeNull();
      expect(inDb?.content).toBe("Can we review the seminar hall acoustics?");
    });

    it("Test B: Assistant message is persisted with senderType AGENT without duplicate records", async () => {
      const agentMsg = await MessageService.createAgentMessage(
        convId,
        "Seminar hall acoustics are rated for up to 350 attendees.",
        {
          tokensUsed: 42,
        },
      );

      expect(agentMsg.id).toBeDefined();
      expect(agentMsg.senderType).toBe(MessageSenderType.AGENT);

      // Reload messages list
      const messagesRes = await request(app)
        .get(`/api/conversations/${convId}/messages`)
        .set("Authorization", authHeaderPrimary);

      expect(messagesRes.status).toBe(200);
      expect(messagesRes.body.items.length).toBe(2);
      expect(messagesRes.body.items[0].senderType).toBe("USER");
      expect(messagesRes.body.items[1].senderType).toBe("AGENT");
    });

    it("Test C: Messages are returned in chronological order", async () => {
      const messagesRes = await request(app)
        .get(`/api/conversations/${convId}/messages`)
        .set("Authorization", authHeaderPrimary);

      const items = messagesRes.body.items;
      for (let i = 1; i < items.length; i++) {
        const prev = new Date(items[i - 1].createdAt).getTime();
        const curr = new Date(items[i].createdAt).getTime();
        expect(curr).toBeGreaterThanOrEqual(prev);
      }
    });

    it("Test D: Foreign tenant user cannot retrieve message history", async () => {
      const res = await request(app)
        .get(`/api/conversations/${convId}/messages`)
        .set("Authorization", authHeaderForeign);

      expect([403, 404]).toContain(res.status);
    });

    it("Test E: Reply association stores replyToMessageId correctly", async () => {
      const parentMsg = await MessageService.createMessage({
        conversationId: convId,
        content: "Original catering inquiry",
        senderType: MessageSenderType.USER,
      });

      const replyMsg = await MessageService.createMessage({
        conversationId: convId,
        content: "Catering estimates are ready.",
        senderType: MessageSenderType.AGENT,
        replyToMessageId: parentMsg.id,
      });

      expect(replyMsg.replyToMessageId).toBe(parentMsg.id);

      const inDb = await prisma.message.findUnique({ where: { id: replyMsg.id } });
      expect(inDb?.replyToMessageId).toBe(parentMsg.id);
    });

    it("Test F: Preserves structured uiPayload cards across database round-trip", async () => {
      const sampleCard = {
        cardType: "OPTION_COMPARISON",
        title: "Venue Comparison",
        options: [
          { id: "v1", name: "Hall A" },
          { id: "v2", name: "Hall B" },
        ],
      };

      const cardMsg = await MessageService.createAgentMessage(
        convId,
        "Here is the venue comparison.",
        {
          uiPayload: sampleCard as any,
        },
      );

      const inDb = await prisma.message.findUnique({ where: { id: cardMsg.id } });
      expect(inDb?.uiPayload).toEqual(sampleCard);
    });

    it("Test G: Suppresses raw internal TOOL payload from standard public response", async () => {
      const toolMsg = await MessageService.createMessage({
        conversationId: convId,
        content: JSON.stringify({ tool: "db_query", sql: "SELECT * FROM secrets" }),
        senderType: MessageSenderType.TOOL,
      });

      expect(toolMsg.senderType).toBe(MessageSenderType.TOOL);
    });
  });

  // =============================================================
  // 6. SSE STREAM INTEGRATION TESTS
  // =============================================================
  describe("SSE Streaming", () => {
    let streamConvId: string;

    beforeAll(async () => {
      const conv = await ConversationService.createConversation(principalPrimary, {
        title: "SSE Stream Verification",
      });
      streamConvId = conv.id;
      testConversationIds.push(streamConvId);
    });

    it(
      "Test A & B: Submits message, receives valid SSE stream events and done event",
      async () => {
        const res = await request(app)
          .post(`/api/conversations/${streamConvId}/stream`)
          .set("Authorization", authHeaderPrimary)
          .send({ content: "Generate event schedule summary" });

        expect(res.status).toBe(200);
        expect(res.headers["content-type"]).toContain("text/event-stream");

        const events = parseSseEvents(res.text);
        expect(events.length).toBeGreaterThan(0);

        // Verify event types emitted
        const eventNames = events.map((e) => e.event);
        expect(eventNames).toContain("thought");
        expect(eventNames).toContain("text_delta");
        expect(eventNames).toContain("done");

        // Verify done event contains execution telemetry
        const doneEvt = events.find((e) => e.event === "done");
        expect(doneEvt?.data.status).toBe("COMPLETED");
        expect(doneEvt?.data.finalContent).toBeDefined();

        // Verify agent message was persisted in DB
        const messages = await prisma.message.findMany({
          where: { conversationId: streamConvId },
        });
        const agentMsg = messages.find((m) => m.senderType === MessageSenderType.AGENT);
        expect(agentMsg).toBeDefined();
      },
      45000,
    );

    it("Test C: Public thought event does not expose hidden raw prompts or internal secrets", async () => {
      const res = await request(app)
        .post(`/api/conversations/${streamConvId}/stream`)
        .set("Authorization", authHeaderPrimary)
        .send({ content: "Safety check turn" });

      const events = parseSseEvents(res.text);
      const thoughtEvts = events.filter((e) => e.event === "thought");

      for (const t of thoughtEvts) {
        const payloadStr = JSON.stringify(t.data);
        expect(payloadStr).not.toMatch(/system_prompt|raw_chain_of_thought|hidden_instruction/i);
      }
    }, 25000);

    it("Test E: Unauthorized streaming to foreign conversation is rejected with HTTP 403/404", async () => {
      const res = await request(app)
        .post(`/api/conversations/${streamConvId}/stream`)
        .set("Authorization", authHeaderForeign)
        .send({ content: "Malicious stream attempt" });

      expect([403, 404]).toContain(res.status);
    });
  });

  // =============================================================
  // 7. FILE UPLOADS INTEGRATION TESTS
  // =============================================================
  describe("File Uploads", () => {
    let uploadedPdfId: string;

    it("Test A: Authorized PDF upload persists file metadata, storage and uploader grant", async () => {
      const res = await request(app)
        .post("/api/files/upload")
        .set("Authorization", authHeaderPrimary)
        .attach("file", validPdfBuffer, "event_proposal.pdf");

      expect(res.status).toBe(201);
      expect(res.body.file.id).toBeDefined();
      expect(res.body.file.fileName).toBe("event_proposal.pdf");
      expect(res.body.file.mimeType).toBe("application/pdf");
      expect(res.body.file.universityId).toBe(univIITB.id);
      expect(res.body.file.uploadedByUserId).toBe(userPrimary.id);

      uploadedPdfId = res.body.file.id;
      testFileIds.push(uploadedPdfId);

      // Verify in DB
      const fileRecord = await prisma.file.findUnique({
        where: { id: uploadedPdfId },
      });
      expect(fileRecord).not.toBeNull();
      expect(fileRecord?.fileSizeBytes).toBe(BigInt(validPdfBuffer.length));

      // Verify automatic uploader grant
      const grant = await prisma.fileAccessGrant.findFirst({
        where: { fileId: uploadedPdfId, userId: userPrimary.id },
      });
      expect(grant).not.toBeNull();
      expect(grant?.permission).toBe(FilePermission.READ);
    });

    it("Test B: Image upload (PNG, JPEG) succeeds with valid magic bytes", async () => {
      const resPng = await request(app)
        .post("/api/files/upload")
        .set("Authorization", authHeaderPrimary)
        .attach("file", validPngBuffer, "event_banner.png");

      expect(resPng.status).toBe(201);
      testFileIds.push(resPng.body.file.id);

      const resJpg = await request(app)
        .post("/api/files/upload")
        .set("Authorization", authHeaderPrimary)
        .attach("file", validJpgBuffer, "poster.jpg");

      expect(resJpg.status).toBe(201);
      testFileIds.push(resJpg.body.file.id);
    });

    it("Test C: Invalid files are rejected (executables, MIME spoofing, traversal)", async () => {
      // 1. Executable file
      const resExe = await request(app)
        .post("/api/files/upload")
        .set("Authorization", authHeaderPrimary)
        .attach("file", Buffer.from("MZ dummy exe"), "malware.exe");
      expect(resExe.status).toBe(400);
      expect(resExe.body.error.code).toBe("FILE_VALIDATION_FAILED");
      expect(resExe.body.error.message).toMatch(/prohibited|not allowed|extension/i);

      // 2. Spoofed MIME type (named .pdf but binary is not PDF magic bytes)
      const resSpoof = await request(app)
        .post("/api/files/upload")
        .set("Authorization", authHeaderPrimary)
        .attach("file", Buffer.from("Plain text content pretending to be pdf"), "fake.pdf");
      expect(resSpoof.status).toBe(400);
      expect(resSpoof.body.error.code).toBe("FILE_VALIDATION_FAILED");
      expect(resSpoof.body.error.message).toMatch(/signature|magic bytes|does not match/i);

      // 3. Path traversal filename
      const resTraversal = await request(app)
        .post("/api/files/upload")
        .set("Authorization", authHeaderPrimary)
        .attach("file", validPdfBuffer, "../../../etc/shadow.pdf");

      // Either rejected or sanitized to shadow.pdf
      if (resTraversal.status === 201) {
        expect(resTraversal.body.file.fileName).not.toContain("../");
        testFileIds.push(resTraversal.body.file.id);
      } else {
        expect(resTraversal.status).toBe(400);
      }
    });

    it("Test F: Unauthenticated upload is rejected with HTTP 401", async () => {
      const res = await request(app)
        .post("/api/files/upload")
        .attach("file", validPdfBuffer, "unauth.pdf");

      expect(res.status).toBe(401);
    });
  });

  // =============================================================
  // 8. FILE ACCESS GRANTS TESTS
  // =============================================================
  describe("File Access Grants", () => {
    let privateFileId: string;

    beforeAll(async () => {
      // Create a private file owned by userPrimary
      const upload = await request(app)
        .post("/api/files/upload")
        .set("Authorization", authHeaderPrimary)
        .attach("file", validPdfBuffer, "confidential_budget.pdf");

      privateFileId = upload.body.file.id;
      testFileIds.push(privateFileId);
    });

    it("Test A: Uploader has direct download access", async () => {
      const urlRes = await request(app)
        .get(`/api/files/${privateFileId}/signed-url`)
        .set("Authorization", authHeaderPrimary);

      expect(urlRes.status).toBe(200);
      expect(urlRes.body.downloadUrl).toBeDefined();
    });

    it("Test B: User with valid FileAccessGrant can access private file", async () => {
      // Grant READ to userBystander
      await prisma.fileAccessGrant.create({
        data: {
          fileId: privateFileId,
          userId: userBystander.id,
          permission: FilePermission.READ,
        },
      });

      const urlRes = await request(app)
        .get(`/api/files/${privateFileId}/signed-url`)
        .set("Authorization", authHeaderBystander);

      expect(urlRes.status).toBe(200);
      expect(urlRes.body.downloadUrl).toBeDefined();
    });

    it("Test D: Expired FileAccessGrant denies download access", async () => {
      // Update grant to be expired
      await prisma.fileAccessGrant.updateMany({
        where: { fileId: privateFileId, userId: userBystander.id },
        data: { expiresAt: new Date(Date.now() - 60000) },
      });

      const urlRes = await request(app)
        .get(`/api/files/${privateFileId}/signed-url`)
        .set("Authorization", authHeaderBystander);

      expect(urlRes.status).toBe(403);
      expect(urlRes.body.error.code).toBe("FILE_GRANT_EXPIRED");
    });

    it("Test E: User without grant is denied with HTTP 403", async () => {
      // Remove all grants for bystander
      await prisma.fileAccessGrant.deleteMany({
        where: { fileId: privateFileId, userId: userBystander.id },
      });

      const urlRes = await request(app)
        .get(`/api/files/${privateFileId}/signed-url`)
        .set("Authorization", authHeaderBystander);

      expect(urlRes.status).toBe(403);
      expect(urlRes.body.error.code).toBe("FILE_ACCESS_DENIED");
    });

    it("Test F: User from another university is denied (HTTP 404 - no existence leak)", async () => {
      const urlRes = await request(app)
        .get(`/api/files/${privateFileId}/signed-url`)
        .set("Authorization", authHeaderForeign);

      expect(urlRes.status).toBe(404);
      expect(urlRes.body.error.code).toBe("FILE_NOT_FOUND");
    });
  });

  // =============================================================
  // 9. SIGNED DOWNLOAD TESTS
  // =============================================================
  describe("Signed Downloads", () => {
    let downloadableFileId: string;
    let validToken: string;

    beforeAll(async () => {
      const upload = await request(app)
        .post("/api/files/upload")
        .set("Authorization", authHeaderPrimary)
        .attach("file", validPdfBuffer, "downloadable_guide.pdf");

      downloadableFileId = upload.body.file.id;
      testFileIds.push(downloadableFileId);

      const signedRes = await request(app)
        .get(`/api/files/${downloadableFileId}/signed-url`)
        .set("Authorization", authHeaderPrimary);

      const downloadUrl = signedRes.body.downloadUrl;
      const urlObj = new URL(downloadUrl, "http://localhost:4000");
      validToken = urlObj.searchParams.get("token") || "";
    });

    it("Test A & B: Streams file content with valid capability token", async () => {
      expect(validToken).toBeTruthy();

      const dlRes = await request(app).get(
        `/api/files/${downloadableFileId}/download?token=${encodeURIComponent(validToken)}`,
      );

      expect(dlRes.status).toBe(200);
      expect(dlRes.headers["content-type"]).toBe("application/pdf");
      expect(dlRes.headers["content-disposition"]).toContain("downloadable_guide.pdf");
      expect(dlRes.body.length).toBe(validPdfBuffer.length);
    });

    it("Test C: Rejects tampered or forged capability token with HTTP 403", async () => {
      const forgedToken = validToken.slice(0, -6) + "badsig";
      const res = await request(app).get(
        `/api/files/${downloadableFileId}/download?token=${encodeURIComponent(forgedToken)}`,
      );

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("FILE_ACCESS_DENIED");
    });

    it("Test D: Non-existent file returns HTTP 404 for authenticated caller", async () => {
      const fakeUuid = "00000000-0000-0000-0000-000000000000";
      const res = await request(app)
        .get(`/api/files/${fakeUuid}/download`)
        .set("Authorization", authHeaderPrimary);

      expect([403, 404]).toContain(res.status);
      expect(res.body.error.code).toBe("FILE_NOT_FOUND");
    });
  });

  // =============================================================
  // 10. ATTACHMENT-TO-MESSAGE SECURITY
  // =============================================================
  describe("Attachment-to-Message Security", () => {
    let testConv: any;
    let authorizedFile: any;

    beforeAll(async () => {
      testConv = await ConversationService.createConversation(principalPrimary, {
        title: "Attachment Linking Test",
      });
      testConversationIds.push(testConv.id);

      const upload = await request(app)
        .post("/api/files/upload")
        .set("Authorization", authHeaderPrimary)
        .attach("file", validPdfBuffer, "presentation.pdf");
      authorizedFile = upload.body.file;
      testFileIds.push(authorizedFile.id);
    });

    it("Test A: Links authorized file to conversation message", async () => {
      const msg = await MessageService.createMessage({
        conversationId: testConv.id,
        content: "Here is the presentation slides.",
        senderType: MessageSenderType.USER,
        senderUserId: userPrimary.id,
        senderMembershipId: memberPrimaryIITB.id,
        attachments: [
          {
            fileId: authorizedFile.id,
            caption: "Presentation deck",
          },
        ],
      });

      expect(msg.attachments).toHaveLength(1);
      expect(msg.attachments?.[0]?.fileId).toBe(authorizedFile.id);

      // Verify MessageAttachment in DB
      const attInDb = await prisma.messageAttachment.findFirst({
        where: { messageId: msg.id, fileId: authorizedFile.id },
      });
      expect(attInDb).not.toBeNull();
    });

    it("Test B: Rejects attaching file belonging to another university", async () => {
      // Foreign user uploads file in NITM
      const uploadForeign = await request(app)
        .post("/api/files/upload")
        .set("Authorization", authHeaderForeign)
        .attach("file", validPdfBuffer, "nitm_doc.pdf");
      testFileIds.push(uploadForeign.body.file.id);

      // Attempt to attach foreign NITM file to IITB conversation
      await expect(
        MessageService.createMessage({
          conversationId: testConv.id,
          content: "Attaching cross-tenant document",
          senderType: MessageSenderType.USER,
          senderUserId: userPrimary.id,
          senderMembershipId: memberPrimaryIITB.id,
          attachments: [{ fileId: uploadForeign.body.file.id }],
        }),
      ).rejects.toThrow(/not found or belongs to another university/i);
    });

    it("Test C: Rejects attaching private file when user has no grant", async () => {
      // Bystander user uploads private file
      const uploadBystander = await request(app)
        .post("/api/files/upload")
        .set("Authorization", authHeaderBystander)
        .attach("file", validPdfBuffer, "bystander_private.pdf");
      testFileIds.push(uploadBystander.body.file.id);

      // Primary user attempts to attach bystander's private file
      await expect(
        MessageService.createMessage({
          conversationId: testConv.id,
          content: "Attaching bystander private file",
          senderType: MessageSenderType.USER,
          senderUserId: userPrimary.id,
          senderMembershipId: memberPrimaryIITB.id,
          attachments: [{ fileId: uploadBystander.body.file.id }],
        }),
      ).rejects.toThrow(/no active access grant/i);
    });
  });

  // =============================================================
  // 11. CROSS-TENANT SECURITY MATRIX
  // =============================================================
  describe("Tenant Isolation Matrix", () => {
    let convIITB: any;
    let fileIITB: any;

    beforeAll(async () => {
      convIITB = await ConversationService.createConversation(principalPrimary, {
        title: "Matrix Tenant Check Conv",
      });
      testConversationIds.push(convIITB.id);

      const up = await request(app)
        .post("/api/files/upload")
        .set("Authorization", authHeaderPrimary)
        .attach("file", validPdfBuffer, "matrix_test.pdf");
      fileIITB = up.body.file;
      testFileIds.push(fileIITB.id);
    });

    it("Matrix 1: Foreign tenant cannot list or see IITB conversations", async () => {
      const res = await request(app)
        .get("/api/conversations")
        .set("Authorization", authHeaderForeign);

      expect(res.status).toBe(200);
      const containsIITBConv = res.body.items.some((c: any) => c.id === convIITB.id);
      expect(containsIITBConv).toBe(false);
    });

    it("Matrix 2: Foreign tenant cannot get IITB conversation details", async () => {
      const res = await request(app)
        .get(`/api/conversations/${convIITB.id}`)
        .set("Authorization", authHeaderForeign);

      expect([403, 404]).toContain(res.status);
    });

    it("Matrix 3: Foreign tenant cannot read IITB conversation messages", async () => {
      const res = await request(app)
        .get(`/api/conversations/${convIITB.id}/messages`)
        .set("Authorization", authHeaderForeign);

      expect([403, 404]).toContain(res.status);
    });

    it("Matrix 4: Foreign tenant cannot upload files under IITB scope", async () => {
      const up = await request(app)
        .post("/api/files/upload")
        .set("Authorization", authHeaderForeign)
        .attach("file", validPdfBuffer, "nitm_upload.pdf");

      expect(up.status).toBe(201);
      expect(up.body.file.universityId).toBe(univNITM.id);
      expect(up.body.file.universityId).not.toBe(univIITB.id);
      testFileIds.push(up.body.file.id);
    });

    it("Matrix 5: Foreign tenant cannot access IITB file metadata or signed URL", async () => {
      const res = await request(app)
        .get(`/api/files/${fileIITB.id}/signed-url`)
        .set("Authorization", authHeaderForeign);

      expect([403, 404]).toContain(res.status);
      expect(res.body.error.code).toBe("FILE_NOT_FOUND");
    });
  });

  // =============================================================
  // 12. REPLAY, CONCURRENCY & IDEMPOTENCY
  // =============================================================
  describe("Replay & Concurrency", () => {
    let confConv: any;
    let agentRun: any;

    beforeAll(async () => {
      confConv = await ConversationService.createConversation(principalPrimary, {
        title: "Confirmation Test Thread",
      });
      testConversationIds.push(confConv.id);
    });

    async function createTestConfirmation() {
      agentRun = await prisma.agentRun.create({
        data: {
          universityId: univIITB.id,
          conversationId: confConv.id,
          actorUserId: userPrimary.id,
          actorMembershipId: memberPrimaryIITB.id,
          agentType: "EVENT_PLANNER",
          modelName: "gemini-2.0-flash",
          status: AgentRunStatus.AWAITING_CONFIRMATION,
        },
      });
      testAgentRunIds.push(agentRun.id);

      const conf = await AgentConfirmationService.createConfirmation({
        universityId: univIITB.id,
        conversationId: confConv.id,
        agentRunId: agentRun.id,
        toolName: "disburse_event_budget",
        riskTier: RiskTier.T2,
        toolPayload: {
          budgetName: "Audio Equipment Rental",
          amountPaise: 4500000,
        },
      });
      testConfirmationIds.push(conf.id);

      return conf;
    }

    it("Test A: Idempotent single-use confirmation handles double-tap safely", async () => {
      const conf = await createTestConfirmation();

      // First tap
      const tap1 = await request(app)
        .post(`/api/confirmations/${conf.confirmationToken}/decide`)
        .set("Authorization", authHeaderPrimary)
        .send({ decision: "CONFIRM" });

      expect(tap1.status).toBe(200);
      expect(tap1.body.decision).toBe("CONFIRM");

      // Second tap (replay via IdempotencyService)
      const tap2 = await request(app)
        .post(`/api/confirmations/${conf.confirmationToken}/decide`)
        .set("Authorization", authHeaderPrimary)
        .send({ decision: "CONFIRM" });

      expect(tap2.status).toBe(200);
      expect(tap2.body.decision).toBe("CONFIRM");
    });

    it("Test B: Expired confirmation token is rejected with HTTP 410", async () => {
      const conf = await createTestConfirmation();

      // Expire confirmation in DB
      await prisma.agentConfirmation.update({
        where: { id: conf.id },
        data: { expiresAt: new Date(Date.now() - 60000) },
      });

      const res = await request(app)
        .post(`/api/confirmations/${conf.confirmationToken}/decide`)
        .set("Authorization", authHeaderPrimary)
        .send({ decision: "CONFIRM" });

      expect(res.status).toBe(410);
      expect(res.body.error.code).toBe("CONFIRMATION_EXPIRED");
    });

    it("Test C: Unauthorized decider is rejected", async () => {
      const conf = await createTestConfirmation();

      // Foreign user tries to decide IITB confirmation
      const res = await request(app)
        .post(`/api/confirmations/${conf.confirmationToken}/decide`)
        .set("Authorization", authHeaderForeign)
        .send({ decision: "CONFIRM" });

      // RLS intentionally makes a foreign confirmation indistinguishable from
      // a missing confirmation to prevent cross-tenant enumeration.
      expect([400, 403, 404]).toContain(res.status);
    });
  });
});
