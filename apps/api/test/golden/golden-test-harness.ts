import "dotenv/config";
import {
  PrismaClient,
  AccountStatus,
  MembershipStatus,
  CommonStatus,
  UniversityStatus,
  RiskTier,
  ConfirmationStatus,
  AgentRunStatus,
  CalendarEventType,
  MemoryScope,
  withTenantContext,
  prisma,
} from "@eventflow/db";
import { ToolRegistry, toolRegistry } from "../../src/core/tool-registry";
import { registerModule01_02Tools } from "../../src/specialists/tools/mod01-02.tools";
import { registerMemoryTools } from "../../src/specialists/tools/mod13-memory.tools";
import { MockLlmGateway, type MockScriptedTurn } from "../../src/core/mock-llm-gateway";
import { AgentRuntime } from "../../src/core/agent-runtime";
import type {
  AgentEventSink,
  AgentTurnResult,
} from "../../src/core/agent-runtime.types";
import type { SpecialistId } from "../../src/specialists/specialist.types";
import {
  IdentityResolver,
  type SessionPrincipal,
} from "../../src/core/identity.resolver";
import { AgentConfirmationService } from "../../src/core/confirmation.service";
import { ConversationService } from "../../src/modules/13-agent/conversation.service";
import { createServer } from "../../src/server";
import {
  createRuntimeStreamRunner,
  setAgentStreamRunner,
  resetAgentStreamRunner,
} from "../../src/modules/13-agent/stream.routes";
import {
  setConfirmationRuntime,
  resetConfirmationRuntime,
} from "../../src/modules/13-agent/conversation.routes";
import type { Express } from "express";

export interface GoldenPersonas {
  admin: {
    user: any;
    membership: any;
    principal: SessionPrincipal;
    rawToken: string;
    bearerHeader: string;
  };
  student: {
    user: any;
    membership: any;
    principal: SessionPrincipal;
    rawToken: string;
    bearerHeader: string;
  };
  foreign: {
    user: any;
    membership: any;
    principal: SessionPrincipal;
    rawToken: string;
    bearerHeader: string;
  };
  dual: {
    user: any;
    membershipUnivA: any;
    membershipUnivB: any;
    principalUnivA: SessionPrincipal;
    principalUnivB: SessionPrincipal;
    rawTokenUnivA: string;
    bearerHeaderUnivA: string;
  };
  colleague: {
    user: any;
    membership: any;
    principal: SessionPrincipal;
  };
}

export interface GoldenEnvironment {
  suffix: string;
  adminPrisma: PrismaClient;
  univA: any;
  univB: any;
  campusA: any;
  deptCSE: any;
  deptME: any;
  termFall2026: any;
  calendarA: any;
  examEvent: any;
  holidayEvent: any;
  clubAiRobotics: any;
  clubCodingSociety: any;
  clubDesign: any;
  personas: GoldenPersonas;
}

export interface GoldenHarness {
  env: GoldenEnvironment;
  adminPrisma: PrismaClient;
  app: Express;
  gateway: MockLlmGateway;
  toolRegistry: ToolRegistry;
  runtime: AgentRuntime;
  createConversation: (principal: SessionPrincipal, title?: string) => Promise<any>;
  executeTurn: (
    params: {
      principal: SessionPrincipal;
      conversationId: string;
      userMessage: string;
      forceSpecialistId?: SpecialistId;
    },
    eventSinkOverrides?: Partial<AgentEventSink>,
  ) => Promise<{
    result: AgentTurnResult;
    finalText: string;
    events: {
      thoughts: any[];
      plans: any[];
      textDeltas: string[];
      uiCards: any[];
      doneEvent?: any;
    };
  }>;
  cleanup: () => Promise<void>;
}

export async function createGoldenHarness(): Promise<GoldenHarness> {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const adminPrisma = new PrismaClient({
    datasources: {
      db: {
        url:
          process.env.MIGRATION_DATABASE_URL ||
          process.env.DATABASE_URL ||
          "postgresql://postgres:password@localhost:5432/eventflow?schema=public",
      },
    },
  });

  const cleanupLists = {
    conversationIds: [] as string[],
    agentRunIds: [] as string[],
    agentConfirmationIds: [] as string[],
    userInvitationIds: [] as string[],
    memoryIds: [] as string[],
    sessionIds: [] as string[],
    clubMembershipIds: [] as string[],
    clubIds: [] as string[],
    calendarEventIds: [] as string[],
    calendarIds: [] as string[],
    termIds: [] as string[],
    membershipRoleIds: [] as string[],
    membershipIds: [] as string[],
    departmentIds: [] as string[],
    campusIds: [] as string[],
    roleIds: [] as string[],
    userIds: [] as string[],
    universityIds: [] as string[],
  };

  // 1. Universities
  const univA = await adminPrisma.university.create({
    data: {
      name: `IIT Bombay Golden Campus ${suffix}`,
      slug: `iitb-golden-${suffix}`,
      code: `IITB_G_${suffix.toUpperCase().slice(0, 8)}`,
      status: UniversityStatus.ACTIVE,
      timezone: "Asia/Kolkata",
      currency: "INR",
    },
  });
  cleanupLists.universityIds.push(univA.id);

  const univB = await adminPrisma.university.create({
    data: {
      name: `Foreign Technical University ${suffix}`,
      slug: `foreign-golden-${suffix}`,
      code: `FOREIGN_G_${suffix.toUpperCase().slice(0, 8)}`,
      status: UniversityStatus.ACTIVE,
      timezone: "America/New_York",
      currency: "USD",
    },
  });
  cleanupLists.universityIds.push(univB.id);

  // 2. Campus & Departments in Univ A
  const campusA = await adminPrisma.campus.create({
    data: {
      universityId: univA.id,
      name: "Powai Main Campus",
      code: "POWAI",
      status: CommonStatus.ACTIVE,
    },
  });
  cleanupLists.campusIds.push(campusA.id);

  const deptCSE = await adminPrisma.department.create({
    data: {
      universityId: univA.id,
      campusId: campusA.id,
      name: "Computer Science & Engineering",
      code: "CSE",
      status: CommonStatus.ACTIVE,
    },
  });
  cleanupLists.departmentIds.push(deptCSE.id);

  const deptME = await adminPrisma.department.create({
    data: {
      universityId: univA.id,
      campusId: campusA.id,
      name: "Mechanical Engineering",
      code: "ME",
      status: CommonStatus.ACTIVE,
    },
  });
  cleanupLists.departmentIds.push(deptME.id);

  // 3. Academic Term & Calendar in Univ A
  const termFall2026 = await adminPrisma.academicTerm.create({
    data: {
      universityId: univA.id,
      name: "Autumn Semester 2026",
      code: "TERM_2026_FALL",
      startDate: new Date("2026-08-01T00:00:00.000Z"),
      endDate: new Date("2026-12-31T23:59:59.999Z"),
      status: CommonStatus.ACTIVE,
    },
  });
  cleanupLists.termIds.push(termFall2026.id);

  const calendarA = await adminPrisma.academicCalendar.create({
    data: {
      universityId: univA.id,
      academicTermId: termFall2026.id,
      name: "Academic Calendar 2026-2027",
      version: 1,
      status: CommonStatus.ACTIVE,
    },
  });
  cleanupLists.calendarIds.push(calendarA.id);

  const examEvent = await adminPrisma.academicCalendarEvent.create({
    data: {
      universityId: univA.id,
      academicCalendarId: calendarA.id,
      title: "End Semester Examinations",
      description: "Final written examinations for Autumn Semester 2026",
      eventType: CalendarEventType.EXAM,
      startDate: new Date("2026-12-05T09:00:00.000Z"),
      endDate: new Date("2026-12-15T17:00:00.000Z"),
      affectsClasses: true,
    },
  });
  cleanupLists.calendarEventIds.push(examEvent.id);

  const holidayEvent = await adminPrisma.academicCalendarEvent.create({
    data: {
      universityId: univA.id,
      academicCalendarId: calendarA.id,
      title: "Winter Break & Christmas Holiday",
      description: "University winter recess",
      eventType: CalendarEventType.HOLIDAY,
      startDate: new Date("2026-12-20T00:00:00.000Z"),
      endDate: new Date("2026-12-31T23:59:59.000Z"),
      affectsClasses: true,
    },
  });
  cleanupLists.calendarEventIds.push(holidayEvent.id);

  // 4. Clubs in Univ A
  const clubAiRobotics = await adminPrisma.club.create({
    data: {
      universityId: univA.id,
      campusId: campusA.id,
      departmentId: deptCSE.id,
      name: "AI & Robotics Club",
      slug: "ai-robotics-club",
      description: "Premier student organization for Artificial Intelligence and Autonomous Robotics research.",
      category: "TECHNICAL",
      status: CommonStatus.ACTIVE,
    },
  });
  cleanupLists.clubIds.push(clubAiRobotics.id);

  const clubCodingSociety = await adminPrisma.club.create({
    data: {
      universityId: univA.id,
      campusId: campusA.id,
      departmentId: deptCSE.id,
      name: "Coding Society",
      slug: "coding-society",
      description: "Competitive programming and open-source software development club.",
      category: "TECHNICAL",
      status: CommonStatus.ACTIVE,
    },
  });
  cleanupLists.clubIds.push(clubCodingSociety.id);

  const clubDesign = await adminPrisma.club.create({
    data: {
      universityId: univA.id,
      campusId: campusA.id,
      departmentId: deptME.id,
      name: "Industrial Design Club",
      slug: "industrial-design-club",
      description: "Product design, prototyping and CAD modeling group.",
      category: "CULTURAL",
      status: CommonStatus.ACTIVE,
    },
  });
  cleanupLists.clubIds.push(clubDesign.id);

  // Univ B Foreign Club
  const clubForeign = await adminPrisma.club.create({
    data: {
      universityId: univB.id,
      name: "Foreign AI Lab",
      slug: "foreign-ai-lab",
      category: "TECHNICAL",
      status: CommonStatus.ACTIVE,
    },
  });
  cleanupLists.clubIds.push(clubForeign.id);

  // 5. Seed Roles & Permissions
  const permissionsList = [
    { code: "user.invite", name: "Invite User" },
    { code: "directory.read", name: "Read Directory" },
    { code: "club.read", name: "Read Clubs" },
    { code: "club.manage_all", name: "Manage All Clubs" },
    { code: "user.read", name: "Read Users" },
    { code: "academic.calendar.read", name: "Read Academic Calendar" },
    { code: "user.memory.manage", name: "Manage User Memory" },
    { code: "role.assign", name: "Assign Roles" },
    { code: "agent.inspect", name: "Inspect Agent Runs" },
    { code: "audit.read", name: "Read Audit Logs" },
  ];

  for (const perm of permissionsList) {
    await adminPrisma.permission.upsert({
      where: { code: perm.code },
      update: {},
      create: { code: perm.code, name: perm.name, description: perm.name, module: "system" },
    });
  }

  // Create Roles in Univ A
  const adminRoleA = await adminPrisma.role.create({
    data: {
      universityId: univA.id,
      name: "Golden Administrator",
      code: "UNIVERSITY_ADMIN",
      description: "Administrator role with full golden scenario capabilities",
      isSystem: false,
    },
  });
  cleanupLists.roleIds.push(adminRoleA.id);

  const studentRoleA = await adminPrisma.role.create({
    data: {
      universityId: univA.id,
      name: "Golden Student",
      code: "STUDENT",
      description: "Standard student role",
      isSystem: false,
    },
  });
  cleanupLists.roleIds.push(studentRoleA.id);

  const facultyRoleA = await adminPrisma.role.create({
    data: {
      universityId: univA.id,
      name: "Faculty Advisor",
      code: "FACULTY_ADVISOR",
      description: "Faculty advisor role",
      isSystem: false,
    },
  });
  cleanupLists.roleIds.push(facultyRoleA.id);

  // Create Role in Univ B
  const adminRoleB = await adminPrisma.role.create({
    data: {
      universityId: univB.id,
      name: "Foreign Admin",
      code: "UNIVERSITY_ADMIN",
      isSystem: false,
    },
  });
  cleanupLists.roleIds.push(adminRoleB.id);

  // Map permissions to adminRoleA and adminRoleB
  for (const perm of permissionsList) {
    const permRecord = await adminPrisma.permission.findUniqueOrThrow({ where: { code: perm.code } });
    await adminPrisma.rolePermission.create({
      data: {
        roleId: adminRoleA.id,
        permissionId: permRecord.id,
      },
    });
    await adminPrisma.rolePermission.create({
      data: {
        roleId: adminRoleB.id,
        permissionId: permRecord.id,
      },
    });
  }

  // Map permissions to studentRoleA (directory.read, club.read, user.read, academic.calendar.read, user.memory.manage - NO user.invite, NO role.assign)
  const studentPermCodes = ["directory.read", "club.read", "user.read", "academic.calendar.read", "user.memory.manage"];
  for (const code of studentPermCodes) {
    const permRecord = await adminPrisma.permission.findUniqueOrThrow({ where: { code } });
    await adminPrisma.rolePermission.create({
      data: {
        roleId: studentRoleA.id,
        permissionId: permRecord.id,
      },
    });
  }

  // 6. Users & Memberships
  // Persona A: Admin
  const userAdmin = await adminPrisma.user.create({
    data: {
      email: `priya.admin.${suffix}@univ-a.ac.in`,
      fullName: "Priya Admin",
      accountStatus: AccountStatus.ACTIVE,
    },
  });
  cleanupLists.userIds.push(userAdmin.id);

  const membershipAdminA = await adminPrisma.universityMembership.create({
    data: {
      universityId: univA.id,
      userId: userAdmin.id,
      departmentId: deptCSE.id,
      campusId: campusA.id,
      membershipNumber: `MEM-ADM-${suffix}`,
      membershipStatus: MembershipStatus.ACTIVE,
    },
  });
  cleanupLists.membershipIds.push(membershipAdminA.id);

  const memRoleAdminA = await adminPrisma.membershipRole.create({
    data: {
      universityMembershipId: membershipAdminA.id,
      roleId: adminRoleA.id,
    },
  });
  cleanupLists.membershipRoleIds.push(memRoleAdminA.id);

  // Persona B: Student
  const userStudent = await adminPrisma.user.create({
    data: {
      email: `aarav.student.${suffix}@univ-a.ac.in`,
      fullName: "Aarav Student",
      accountStatus: AccountStatus.ACTIVE,
    },
  });
  cleanupLists.userIds.push(userStudent.id);

  const membershipStudentA = await adminPrisma.universityMembership.create({
    data: {
      universityId: univA.id,
      userId: userStudent.id,
      departmentId: deptCSE.id,
      campusId: campusA.id,
      membershipNumber: `MEM-STU-${suffix}`,
      membershipStatus: MembershipStatus.ACTIVE,
    },
  });
  cleanupLists.membershipIds.push(membershipStudentA.id);

  const memRoleStudentA = await adminPrisma.membershipRole.create({
    data: {
      universityMembershipId: membershipStudentA.id,
      roleId: studentRoleA.id,
    },
  });
  cleanupLists.membershipRoleIds.push(memRoleStudentA.id);

  // Persona C: Foreign
  const userForeign = await adminPrisma.user.create({
    data: {
      email: `john.foreign.${suffix}@foreign.edu`,
      fullName: "John Foreign",
      accountStatus: AccountStatus.ACTIVE,
    },
  });
  cleanupLists.userIds.push(userForeign.id);

  const membershipForeignB = await adminPrisma.universityMembership.create({
    data: {
      universityId: univB.id,
      userId: userForeign.id,
      membershipNumber: `MEM-FOR-${suffix}`,
      membershipStatus: MembershipStatus.ACTIVE,
    },
  });
  cleanupLists.membershipIds.push(membershipForeignB.id);

  const memRoleForeignB = await adminPrisma.membershipRole.create({
    data: {
      universityMembershipId: membershipForeignB.id,
      roleId: adminRoleB.id,
    },
  });
  cleanupLists.membershipRoleIds.push(memRoleForeignB.id);

  // Persona D: Dual-membership
  const userDual = await adminPrisma.user.create({
    data: {
      email: `dev.dual.${suffix}@shared.ac.in`,
      fullName: "Dev Dual",
      accountStatus: AccountStatus.ACTIVE,
    },
  });
  cleanupLists.userIds.push(userDual.id);

  const membershipDualA = await adminPrisma.universityMembership.create({
    data: {
      universityId: univA.id,
      userId: userDual.id,
      departmentId: deptCSE.id,
      campusId: campusA.id,
      membershipNumber: `MEM-DUAL-A-${suffix}`,
      membershipStatus: MembershipStatus.ACTIVE,
    },
  });
  cleanupLists.membershipIds.push(membershipDualA.id);

  const memRoleDualA = await adminPrisma.membershipRole.create({
    data: {
      universityMembershipId: membershipDualA.id,
      roleId: studentRoleA.id,
    },
  });
  cleanupLists.membershipRoleIds.push(memRoleDualA.id);

  const membershipDualB = await adminPrisma.universityMembership.create({
    data: {
      universityId: univB.id,
      userId: userDual.id,
      membershipNumber: `MEM-DUAL-B-${suffix}`,
      membershipStatus: MembershipStatus.ACTIVE,
    },
  });
  cleanupLists.membershipIds.push(membershipDualB.id);

  const memRoleDualB = await adminPrisma.membershipRole.create({
    data: {
      universityMembershipId: membershipDualB.id,
      roleId: adminRoleB.id,
    },
  });
  cleanupLists.membershipRoleIds.push(memRoleDualB.id);

  // Directory Colleague in Univ A: Rahul Sharma
  const userRahul = await adminPrisma.user.create({
    data: {
      email: `rahul.sharma.${suffix}@univ-a.ac.in`,
      fullName: "Rahul Sharma",
      accountStatus: AccountStatus.ACTIVE,
    },
  });
  cleanupLists.userIds.push(userRahul.id);

  const membershipRahulA = await adminPrisma.universityMembership.create({
    data: {
      universityId: univA.id,
      userId: userRahul.id,
      departmentId: deptCSE.id,
      campusId: campusA.id,
      membershipNumber: `MEM-RAHUL-${suffix}`,
      membershipStatus: MembershipStatus.ACTIVE,
    },
  });
  cleanupLists.membershipIds.push(membershipRahulA.id);

  // Resolve Principals and Sessions
  const principalAdmin = await IdentityResolver.resolveByUserId(userAdmin.id, univA.id, { skipCache: true });
  const sessionAdmin = await IdentityResolver.createSession({ userId: userAdmin.id, activeMembershipId: membershipAdminA.id });
  cleanupLists.sessionIds.push(sessionAdmin.session.id);

  const principalStudent = await IdentityResolver.resolveByUserId(userStudent.id, univA.id, { skipCache: true });
  const sessionStudent = await IdentityResolver.createSession({ userId: userStudent.id, activeMembershipId: membershipStudentA.id });
  cleanupLists.sessionIds.push(sessionStudent.session.id);

  const principalForeign = await IdentityResolver.resolveByUserId(userForeign.id, univB.id, { skipCache: true });
  const sessionForeign = await IdentityResolver.createSession({ userId: userForeign.id, activeMembershipId: membershipForeignB.id });
  cleanupLists.sessionIds.push(sessionForeign.session.id);

  const principalDualA = await IdentityResolver.resolveByUserId(userDual.id, univA.id, { skipCache: true });
  const principalDualB = await IdentityResolver.resolveByUserId(userDual.id, univB.id, { skipCache: true });
  const sessionDualA = await IdentityResolver.createSession({ userId: userDual.id, activeMembershipId: membershipDualA.id });
  cleanupLists.sessionIds.push(sessionDualA.session.id);

  const principalRahul = await IdentityResolver.resolveByUserId(userRahul.id, univA.id, { skipCache: true });

  const personas: GoldenPersonas = {
    admin: {
      user: userAdmin,
      membership: membershipAdminA,
      principal: principalAdmin,
      rawToken: sessionAdmin.rawToken,
      bearerHeader: `Bearer ${sessionAdmin.rawToken}`,
    },
    student: {
      user: userStudent,
      membership: membershipStudentA,
      principal: principalStudent,
      rawToken: sessionStudent.rawToken,
      bearerHeader: `Bearer ${sessionStudent.rawToken}`,
    },
    foreign: {
      user: userForeign,
      membership: membershipForeignB,
      principal: principalForeign,
      rawToken: sessionForeign.rawToken,
      bearerHeader: `Bearer ${sessionForeign.rawToken}`,
    },
    dual: {
      user: userDual,
      membershipUnivA: membershipDualA,
      membershipUnivB: membershipDualB,
      principalUnivA: principalDualA,
      principalUnivB: principalDualB,
      rawTokenUnivA: sessionDualA.rawToken,
      bearerHeaderUnivA: `Bearer ${sessionDualA.rawToken}`,
    },
    colleague: {
      user: userRahul,
      membership: membershipRahulA,
      principal: principalRahul,
    },
  };

  const env: GoldenEnvironment = {
    suffix,
    adminPrisma,
    univA,
    univB,
    campusA,
    deptCSE,
    deptME,
    termFall2026,
    calendarA,
    examEvent,
    holidayEvent,
    clubAiRobotics,
    clubCodingSociety,
    clubDesign,
    personas,
  };

  // Wire up Tools & Runtime
  const customRegistry = new ToolRegistry();
  registerModule01_02Tools(customRegistry);
  registerMemoryTools(customRegistry);

  const gateway = new MockLlmGateway({ toolRegistry: customRegistry });
  const runtime = new AgentRuntime({
    llmGateway: gateway,
    toolRegistry: customRegistry,
  });

  const app = createServer();
  setAgentStreamRunner(createRuntimeStreamRunner(runtime));
  setConfirmationRuntime(runtime);

  const createConversation = async (principal: SessionPrincipal, title = "Golden Conversation Thread") => {
    const conv = await ConversationService.createConversation(principal, { title });
    cleanupLists.conversationIds.push(conv.id);
    return conv;
  };

  const executeTurn = async (
    params: {
      principal: SessionPrincipal;
      conversationId: string;
      userMessage: string;
      forceSpecialistId?: SpecialistId;
    },
    eventSinkOverrides?: Partial<AgentEventSink>,
  ) => {
    const events = {
      thoughts: [] as any[],
      plans: [] as any[],
      textDeltas: [] as string[],
      uiCards: [] as any[],
      doneEvent: undefined as any,
    };

    const eventSink: AgentEventSink = {
      sendThought: (thought: string, opts?: any) => {
        events.thoughts.push({ thought, ...opts });
        eventSinkOverrides?.sendThought?.(thought, opts);
      },
      sendPlanUpdate: (plan: any) => {
        events.plans.push(plan);
        eventSinkOverrides?.sendPlanUpdate?.(plan);
      },
      sendTextDelta: (delta: string) => {
        events.textDeltas.push(delta);
        eventSinkOverrides?.sendTextDelta?.(delta);
      },
      sendUiCard: (card: any) => {
        events.uiCards.push(card);
        eventSinkOverrides?.sendUiCard?.(card);
      },
      sendDone: (done: any) => {
        events.doneEvent = done;
        eventSinkOverrides?.sendDone?.(done);
      },
      sendToolCall: (call: any) => {
        eventSinkOverrides?.sendToolCall?.(call);
      },
      sendError: (code: string, message: string) => {
        eventSinkOverrides?.sendError?.(code, message);
      },
    };

    const result = await runtime.executeTurn(
      {
        principal: params.principal,
        conversationId: params.conversationId,
        userMessage: params.userMessage,
      },
      {
        eventSink,
        forceSpecialistId: params.forceSpecialistId,
      },
    );

    if (result.agentRunId) {
      cleanupLists.agentRunIds.push(result.agentRunId);
    }
    if (result.confirmationId) {
      cleanupLists.agentConfirmationIds.push(result.confirmationId);
    }

    const finalText = events.doneEvent?.finalContent || events.textDeltas.join("");

    return { result, finalText, events };
  };

  const cleanup = async () => {
    try {
      resetAgentStreamRunner();
      resetConfirmationRuntime();

      // Clean up outbox events for invitations created in this test
      await adminPrisma.outboxEvent.deleteMany({
        where: {
          universityId: { in: [univA.id, univB.id] },
        },
      });

      // Clean up invitations
      await adminPrisma.userInvitation.deleteMany({
        where: {
          universityId: { in: [univA.id, univB.id] },
        },
      });

      // Clean up confirmations
      await adminPrisma.agentConfirmation.deleteMany({
        where: {
          universityId: { in: [univA.id, univB.id] },
        },
      });

      // Clean up plan steps & plans
      await adminPrisma.agentPlanStep.deleteMany({
        where: {
          plan: {
            agentRun: {
              universityId: { in: [univA.id, univB.id] },
            },
          },
        },
      });

      await adminPrisma.agentPlan.deleteMany({
        where: {
          agentRun: {
            universityId: { in: [univA.id, univB.id] },
          },
        },
      });

      // Clean up tool executions
      await adminPrisma.toolExecution.deleteMany({
        where: {
          universityId: { in: [univA.id, univB.id] },
        },
      });

      // Clean up memories
      await adminPrisma.agentMemory.deleteMany({
        where: {
          universityId: { in: [univA.id, univB.id] },
        },
      });

      // Clean up messages
      await adminPrisma.message.deleteMany({
        where: {
          conversation: {
            universityId: { in: [univA.id, univB.id] },
          },
        },
      });

      // Clean up conversation participants
      await adminPrisma.conversationParticipant.deleteMany({
        where: {
          conversationId: { in: cleanupLists.conversationIds },
        },
      });

      // Clean up agent runs
      await adminPrisma.agentRun.deleteMany({
        where: {
          universityId: { in: [univA.id, univB.id] },
        },
      });

      // Clean up conversations
      await adminPrisma.conversation.deleteMany({
        where: {
          universityId: { in: [univA.id, univB.id] },
        },
      });

      // Clean up user sessions
      await adminPrisma.userSession.deleteMany({
        where: {
          userId: { in: cleanupLists.userIds },
        },
      });

      // Clean up club memberships & clubs
      await adminPrisma.clubMembership.deleteMany({
        where: {
          clubId: { in: cleanupLists.clubIds },
        },
      });
      await adminPrisma.club.deleteMany({
        where: {
          id: { in: cleanupLists.clubIds },
        },
      });

      // Clean up calendar events & calendars & terms
      await adminPrisma.academicCalendarEvent.deleteMany({
        where: {
          academicCalendarId: { in: cleanupLists.calendarIds },
        },
      });
      await adminPrisma.academicCalendar.deleteMany({
        where: {
          id: { in: cleanupLists.calendarIds },
        },
      });
      await adminPrisma.academicTerm.deleteMany({
        where: {
          id: { in: cleanupLists.termIds },
        },
      });

      // Clean up membership roles & memberships
      await adminPrisma.membershipRole.deleteMany({
        where: {
          universityMembershipId: { in: cleanupLists.membershipIds },
        },
      });

      await adminPrisma.universityMembership.deleteMany({
        where: {
          id: { in: cleanupLists.membershipIds },
        },
      });

      // Clean up role permissions & roles
      await adminPrisma.rolePermission.deleteMany({
        where: {
          roleId: { in: cleanupLists.roleIds },
        },
      });
      await adminPrisma.role.deleteMany({
        where: {
          id: { in: cleanupLists.roleIds },
        },
      });

      // Clean up departments & campuses
      await adminPrisma.department.deleteMany({
        where: {
          id: { in: cleanupLists.departmentIds },
        },
      });
      await adminPrisma.campus.deleteMany({
        where: {
          id: { in: cleanupLists.campusIds },
        },
      });

      // Clean up users & universities
      await adminPrisma.user.deleteMany({
        where: {
          id: { in: cleanupLists.userIds },
        },
      });
      await adminPrisma.university.deleteMany({
        where: {
          id: { in: cleanupLists.universityIds },
        },
      });

      await adminPrisma.$disconnect();
    } catch (cleanupErr) {
      console.warn("Golden harness cleanup encountered error:", cleanupErr);
    }
  };

  return {
    env,
    adminPrisma,
    app,
    gateway,
    toolRegistry: customRegistry,
    runtime,
    createConversation,
    executeTurn,
    cleanup,
  };
}
