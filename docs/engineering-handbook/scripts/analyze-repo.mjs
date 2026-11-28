#!/usr/bin/env node
/**
 * Read-only, deterministic static analyzer for the EventFlow V3 repository.
 * Does NOT open any database connection or modify application source files.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const REPO_ROOT = path.resolve(import.meta.dirname, "../../..");
const HANDBOOK_DIR = path.join(REPO_ROOT, "docs/engineering-handbook");
const ANALYSIS_DIR = path.join(HANDBOOK_DIR, "analysis");
fs.mkdirSync(ANALYSIS_DIR, { recursive: true });
process.chdir(REPO_ROOT);

const require = createRequire(path.join(REPO_ROOT, "packages/db/package.json"));
const ts = require("typescript");
const { Prisma } = require("@prisma/client");

function writeJson(name, data) {
  const out = path.join(ANALYSIS_DIR, `${name}.json`);
  fs.writeFileSync(out, JSON.stringify(data, null, 2) + "\n", "utf8");
  return out;
}

function sha256(str) {
  return crypto.createHash("sha256").update(str).digest("hex");
}

function git(args) {
  return execFileSync("git", args, { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 }).trim();
}

// 1. Git & Workspace Metadata
const headSha = git(["rev-parse", "HEAD"]);
const headShort = git(["rev-parse", "--short", "HEAD"]);
const branch = git(["rev-parse", "--abbrev-ref", "HEAD"]);
const commitCount = Number(git(["rev-list", "--count", "HEAD"]));
const headDate = git(["log", "-1", "--format=%ci"]);
const firstCommit = git(["log", "--reverse", "--format=%h|%cs|%s"]).split("\n")[0];
const gitStatusShort = git(["status", "--short"]);
const rawLog = git(["log", "--format=%H|%h|%cs|%s", "--no-merges"]);
const commits = rawLog
  .split("\n")
  .filter(Boolean)
  .map((line) => {
    const [sha, shortSha, date, ...subjectParts] = line.split("|");
    return { sha, shortSha, date, subject: subjectParts.join("|") };
  });

const trackedFiles = git(["ls-files"]).split("\n").filter(Boolean);
const appPackageJsons = trackedFiles
  .filter((f) => /^(apps|packages)\/[^/]+\/package\.json$|^package\.json$/.test(f))
  .map((f) => ({ path: f, data: JSON.parse(fs.readFileSync(f, "utf8")) }));

// 2. Source Code Statistics (strictly apps/* and packages/* tracked source, excluding docs/)
const codeFiles = trackedFiles.filter(
  (f) =>
    (f.startsWith("apps/") || f.startsWith("packages/")) &&
    /\.(ts|tsx|js|jsx|mjs|cjs|css|prisma|sql)$/.test(f),
);

let tsFilesCount = 0;
let tsxFilesCount = 0;
let totalSourceLines = 0;
let apiSourceFiles = 0;
let apiTestFiles = 0;
let webSourceFiles = 0;
let webTestFiles = 0;
let nextPages = [];
let nextLayouts = [];
let reactComponentFiles = [];
const apiModuleDirs = new Set();

for (const f of codeFiles) {
  const content = fs.readFileSync(f, "utf8");
  const lines = content.split("\n").length;
  totalSourceLines += lines;

  if (f.endsWith(".ts")) tsFilesCount++;
  if (f.endsWith(".tsx")) tsxFilesCount++;

  const isTest = /\.(test|spec)\.[cm]?[jt]sx?$/.test(f) || f.includes("/test/");
  if (f.startsWith("apps/api/")) {
    if (isTest) apiTestFiles++;
    else if (/\.(ts|mjs|js)$/.test(f)) apiSourceFiles++;
    const modMatch = f.match(/^apps\/api\/src\/modules\/([^/]+)\//);
    if (modMatch) apiModuleDirs.add(modMatch[1]);
  }
  if (f.startsWith("apps/web/")) {
    if (isTest) webTestFiles++;
    else if (/\.(ts|tsx|mjs|js)$/.test(f)) webSourceFiles++;
    if (/^apps\/web\/src\/app\/.*\/page\.tsx$|^apps\/web\/src\/app\/page\.tsx$/.test(f)) {
      nextPages.push(f);
    }
    if (/^apps\/web\/src\/app\/.*\/layout\.tsx$|^apps\/web\/src\/app\/layout\.tsx$/.test(f)) {
      nextLayouts.push(f);
    }
    if (f.startsWith("apps/web/src/components/") && f.endsWith(".tsx") && !isTest) {
      reactComponentFiles.push(f);
    }
  }
}

// 3. Prisma Schema Extraction (DMMF + raw schema.prisma block parsing for @@map, @@index, @@unique)
const schemaPath = "packages/db/prisma/schema.prisma";
const schemaText = fs.readFileSync(schemaPath, "utf8");
const schemaHash = sha256(schemaText);
const dmmf = Prisma.dmmf.datamodel;

function parseRawModelAnnotations(raw) {
  const modelMap = new Map();
  const blocks = [...raw.matchAll(/^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm)];
  for (const [, modelName, body] of blocks) {
    const dbMapMatch = body.match(/@@map\("([^"]+)"\)/);
    const uniques = [...body.matchAll(/@@unique\(([^)]+)\)/g)].map((m) => m[1].trim());
    const indexes = [...body.matchAll(/@@index\(([^)]+)\)/g)].map((m) => m[1].trim());
    const compositeIdMatch = body.match(/@@id\(([^)]+)\)/);
    const fieldMaps = {};
    for (const line of body.split("\n")) {
      const fm = line.trim().match(/^(\w+)\s+[^@]+.*@map\("([^"]+)"\)/);
      if (fm) fieldMaps[fm[1]] = fm[2];
    }
    modelMap.set(modelName, {
      tableName: dbMapMatch ? dbMapMatch[1] : modelName,
      uniques,
      indexes,
      compositeId: compositeIdMatch ? compositeIdMatch[1].trim() : null,
      fieldMaps,
    });
  }
  return modelMap;
}

const rawModelAnnotations = parseRawModelAnnotations(schemaText);

function classifyModelDomain(name) {
  if (/^(User|Account|ExternalAuthIdentity|OAuthTransaction|UserSession|UserProfile|VerificationToken|ChannelIdentity)$/.test(name)) {
    return "01A_AUTH_AND_IDENTITY";
  }
  if (/^(University|InstitutionApplication|InstitutionApplicationDraft|InstitutionApplicationReview|InstitutionPublicProfile|TenantAiQuota)$/.test(name)) {
    return "01B_INSTITUTIONS_AND_ONBOARDING";
  }
  if (/^(UniversityMembership|Role|Permission|RolePermission|MembershipRole|UserInvitation|RoleAccessRequest)$/.test(name)) {
    return "01C_MEMBERSHIP_AND_RBAC";
  }
  if (/^(Campus|Department|Club|ClubMembership|Committee|CommitteeMembership|AcademicTerm)$/.test(name)) {
    return "02_INSTITUTIONAL_ORGANIZATION";
  }
  if (/^(Event|EventCategory|EventTag|EventTagAssignment|EventSession|EventScheduleItem|EventDependency|EventDocument|EventMetric|AcademicCalendar|AcademicCalendarEvent)$/.test(name)) {
    return "03_EVENTS_AND_CALENDAR";
  }
  if (/^(EventProposal|ProposalVersion|ProposalComment|ApprovalPolicy|ApprovalPolicyStep|ApprovalSubject|ApprovalRequest|ApprovalRequestStep|ApprovalDecision|ApprovalDelegation)$/.test(name)) {
    return "04_PROPOSALS_AND_APPROVALS";
  }
  if (/^(Team|TeamMember|EventStaffAssignment|Task|TaskAssignment|TaskChecklist|TaskComment|TaskDependency)$/.test(name)) {
    return "05_TEAMS_AND_TASKS";
  }
  if (/^(Budget|BudgetItem|BudgetRevision|Expense|ExpenseReceipt|ExpenseRequest|FinancialTransaction|Sponsor|Sponsorship|SponsorshipPackage)$/.test(name)) {
    return "06_FINANCE_AND_SPONSORSHIPS";
  }
  if (/^(Venue|VenueBooking|Resource|ResourceCategory|ResourceBooking|ResourceInventoryMovement)$/.test(name)) {
    return "07_VENUES_AND_LOGISTICS";
  }
  if (/^(RegistrationForm|RegistrationQuestion|RegistrationOption|Registration|RegistrationAnswer|RegistrationGroup|RegistrationGroupMember|Ticket|WaitlistEntry|AttendanceRecord)$/.test(name)) {
    return "08_REGISTRATION_TICKETS_ATTENDANCE";
  }
  if (/^(Announcement|AnnouncementDelivery|Notification|NotificationPreference|MessageTemplate)$/.test(name)) {
    return "09_COMMUNICATIONS_AND_NOTIFICATIONS";
  }
  if (/^(EventReadinessChecklist|EventReadinessItem|Incident|IncidentUpdate|EventStatusUpdate)$/.test(name)) {
    return "10_READINESS_AND_LIVEOPS";
  }
  if (/^(JudgingRubric|RubricCriterion|JudgeAssignment|Submission|SubmissionFile|Score|ScoreItem|Result)$/.test(name)) {
    return "11_JUDGING_AND_COMPETITIONS";
  }
  if (/^(CertificateTemplate|Certificate|FeedbackForm|FeedbackQuestion|FeedbackResponse|FeedbackAnswer|EventReport|EventSettlement)$/.test(name)) {
    return "12_CERTIFICATES_FEEDBACK_SETTLEMENT";
  }
  if (/^(Conversation|ConversationParticipant|Message|MessageAttachment|AgentRun|AgentPlan|AgentPlanStep|ToolExecution|AgentConfirmation|AgentMemory|MemorySource)$/.test(name)) {
    return "13_AI_SUBSYSTEM_FROZEN";
  }
  return "14_AUDIT_FILES_WORKFLOWS_INFRA";
}

const schemaModels = dmmf.models.map((m) => {
  const ann = rawModelAnnotations.get(m.name) || {
    tableName: m.dbName || m.name,
    uniques: [],
    indexes: [],
    compositeId: null,
    fieldMaps: {},
  };
  const scalarFields = m.fields.filter((f) => f.kind !== "object");
  const relationFields = m.fields.filter((f) => f.kind === "object");
  const hasUniversityId = scalarFields.some((f) => f.name === "universityId");
  const domain = classifyModelDomain(m.name);

  return {
    name: m.name,
    tableName: m.dbName || ann.tableName,
    domain,
    hasUniversityId,
    fieldCount: scalarFields.length,
    fields: scalarFields.map((f) => ({
      name: f.name,
      columnName: ann.fieldMaps[f.name] || f.dbName || f.name,
      type: f.type,
      kind: f.kind,
      isList: f.isList,
      isRequired: f.isRequired,
      isId: f.isId,
      isUnique: f.isUnique,
      hasDefaultValue: f.hasDefaultValue,
      defaultValue: f.default ?? null,
    })),
    foreignKeys: relationFields
      .filter((f) => f.relationFromFields && f.relationFromFields.length > 0)
      .map((f) => ({
        field: f.name,
        targetModel: f.type,
        fromColumns: f.relationFromFields,
        toColumns: f.relationToFields,
        onDelete: f.relationOnDelete || null,
        relationName: f.relationName || null,
      })),
    uniques: ann.uniques,
    indexes: ann.indexes,
    compositeId: ann.compositeId,
  };
});

const schemaEnums = dmmf.enums.map((e) => ({
  name: e.name,
  values: e.values.map((v) => v.name),
}));

// 4. SQL Migrations & RLS Policies
const migrationFiles = trackedFiles
  .filter((f) => /^packages\/db\/prisma\/migrations\/[^/]+\/migration\.sql$/.test(f))
  .sort();

const migrations = [];
const rlsPolicies = [];
const sqlRoles = new Set();
const sqlExtensions = [];
const rlsEnabledTables = new Set();
const rlsForcedTables = new Set();

for (const mf of migrationFiles) {
  const txt = fs.readFileSync(mf, "utf8");
  const folder = mf.split("/")[4];
  const extMatches = [...txt.matchAll(/CREATE\s+EXTENSION\s+(?:IF\s+NOT\s+EXISTS\s+)?["']?(\w+)["']?/gi)].map((m) => m[1]);
  for (const ex of extMatches) sqlExtensions.push({ extension: ex, migration: folder });

  const roleMatches = [...txt.matchAll(/CREATE\s+ROLE\s+["']?(\w+)["']?/gi)].map((m) => m[1]);
  for (const r of roleMatches) sqlRoles.add(r);

  const enableMatches = [...txt.matchAll(/ALTER\s+TABLE\s+(?:public\.|"public"\.)?["']?(\w+)["']?\s+ENABLE\s+ROW\s+LEVEL\s+SECURITY/gi)];
  for (const em of enableMatches) rlsEnabledTables.add(em[1]);

  const forceMatches = [...txt.matchAll(/ALTER\s+TABLE\s+(?:public\.|"public"\.)?["']?(\w+)["']?\s+FORCE\s+ROW\s+LEVEL\s+SECURITY/gi)];
  for (const fm of forceMatches) rlsForcedTables.add(fm[1]);

  // Explicit CREATE POLICY statements
  const policyMatches = [
    ...txt.matchAll(/CREATE\s+POLICY\s+["']?([^"'\s(]+)["']?\s+ON\s+(?:public\.|"public"\.)?["']?([^"'\s(]+)["']?([\s\S]*?);/gi),
  ];
  for (const pm of policyMatches) {
    const pName = pm[1];
    const tableName = pm[2];
    const body = pm[3].replace(/\s+/g, " ").trim();
    const isDynamicTemplate = pName.includes("%") || tableName.includes("%");
    if (!isDynamicTemplate) {
      const forCmd = (body.match(/FOR\s+(ALL|SELECT|INSERT|UPDATE|DELETE)/i) || [, "ALL"])[1].toUpperCase();
      const toRole = (body.match(/TO\s+([\w,\s]+?)(?:\s+USING|\s+WITH\s+CHECK|$)/i) || [, "PUBLIC"])[1].trim();
      rlsPolicies.push({
        kind: "static",
        migration: folder,
        policyName: pName,
        tableName,
        command: forCmd,
        roles: toRole,
        clausePreview: body.slice(0, 180),
      });
    }
  }

  // Dynamic DO-block array loops generating policies per table
  const loopRegex = /ARRAY\[([\s\S]*?)\]\s+LOOP([\s\S]*?)END\s+LOOP/gi;
  for (const lm of txt.matchAll(loopRegex)) {
    const arrBody = lm[1];
    const loopBody = lm[2];
    const tables = [...arrBody.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    for (const tbl of tables) {
      if (loopBody.includes("ENABLE ROW LEVEL SECURITY")) rlsEnabledTables.add(tbl);
      if (loopBody.includes("FORCE ROW LEVEL SECURITY")) rlsForcedTables.add(tbl);
      if (loopBody.includes("CREATE POLICY")) {
        const polMatch = loopBody.match(/CREATE\s+POLICY\s+([^\s]+)\s+ON/i);
        rlsPolicies.push({
          kind: "dynamic_migration_loop",
          migration: folder,
          policyName: (polMatch ? polMatch[1] : "tenant_isolation_%I").replace("%I", tbl),
          tableName: tbl,
          command: "ALL",
          roles: (loopBody.match(/TO\s+(\w+)/i) || [, "eventflow_app"])[1],
          clausePreview: loopBody.replace(/\s+/g, " ").trim().slice(0, 180),
        });
      }
    }
  }

  migrations.push({
    id: folder,
    path: mf,
    lines: txt.split("\n").length,
    extensions: extMatches,
    rolesCreated: roleMatches,
    hasExcludeUsing: /EXCLUDE\s+USING/i.test(txt),
  });
}

// 4B. Effective Net RLS State Across 0001..0043
const netPoliciesByTable = new Map();
const netRlsTables = new Set();
const m0001Sql = fs.readFileSync("packages/db/prisma/migrations/0001_init/migration.sql", "utf8");
const m0001InitTables = [...m0001Sql.matchAll(/CREATE TABLE "([^"]+)"/g)].map((m) => m[1]);

for (const mf of migrationFiles) {
  const sql = fs.readFileSync(mf, "utf8");
  const folder = mf.split("/")[4];
  for (const dm of sql.matchAll(/DROP POLICY IF EXISTS\s+["']?([^\s"']+)["']?\s+ON\s+(?:public\.|"public"\.)?["']?([^\s"';]+)["']?/gi)) {
    const t = dm[2], p = dm[1];
    if (netPoliciesByTable.has(t)) {
      for (const existing of [...netPoliciesByTable.get(t)]) {
        if (existing.policyName === p) netPoliciesByTable.get(t).delete(existing);
      }
    }
  }
  for (const pm of sql.matchAll(/CREATE POLICY\s+["']?([^\s"'(]+)["']?\s+ON\s+(?:public\.|"public"\.)?["']?([^\s"'(]+)["']?/gi)) {
    const p = pm[1], t = pm[2];
    if (!p.includes("%") && !t.includes("%")) {
      netRlsTables.add(t);
      if (!netPoliciesByTable.has(t)) netPoliciesByTable.set(t, new Set());
      netPoliciesByTable.get(t).add({ policyName: p, migration: folder, kind: "explicit" });
    }
  }
  if (folder === "0002_tenant_rls") {
    for (const block of m0001Sql.matchAll(/CREATE TABLE "([^"]+)"[\s\S]*?\);/g)) {
      const t = block[1];
      if (block[0].includes('"university_id"') && !["universities", "university_memberships"].includes(t)) {
        netRlsTables.add(t);
        if (!netPoliciesByTable.has(t)) netPoliciesByTable.set(t, new Set());
        netPoliciesByTable.get(t).add({ policyName: "tenant_isolation", migration: folder, kind: "0002_loop_university_id" });
      }
    }
    for (const t of m0001InitTables) {
      if (!["users", "user_sessions", "verification_tokens", "permissions"].includes(t) && !netPoliciesByTable.has(t)) {
        netRlsTables.add(t);
        netPoliciesByTable.set(t, new Set([{ policyName: "deny_unclassified_tenant_access", migration: folder, kind: "0002_loop_fail_closed" }]));
      }
    }
  }
}

const netPolicyList = [];
for (const [tableName, set] of [...netPoliciesByTable.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  for (const item of set) netPolicyList.push({ tableName, ...item });
}

// 5. Express API Route Discovery (AST across non-ai-server.ts, server.ts, and route files)
const nonAiServerPath = "apps/api/src/non-ai-server.ts";
const nonAiText = fs.readFileSync(nonAiServerPath, "utf8");
const fullServerText = fs.readFileSync("apps/api/src/server.ts", "utf8");

function parseMounts(filePath, content) {
  const mounts = [];
  const sf = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  function visit(node) {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.expression.name.text === "use" &&
      node.arguments.length >= 2 &&
      ts.isStringLiteralLike(node.arguments[0])
    ) {
      const mountPath = node.arguments[0].text;
      const target = node.arguments[1].getText(sf);
      mounts.push({ mountPath, target, line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1 });
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
  return mounts;
}

const serverMounts = parseMounts(nonAiServerPath, nonAiText);
const aiServerMounts = parseMounts("apps/api/src/server.ts", fullServerText);

// Map router symbol -> import path
const importMap = new Map();
for (const m of nonAiText.matchAll(/import\s+\{([^}]+)\}\s+from\s+"([^"]+)"/g)) {
  const syms = m[1].split(",").map((s) => s.trim().split(/\s+as\s+/));
  const modPath = m[2];
  for (const pair of syms) {
    const alias = pair[1] || pair[0];
    if (alias) importMap.set(alias, modPath);
  }
}
for (const m of fullServerText.matchAll(/import\s+\{([^}]+)\}\s+from\s+"([^"]+)"/g)) {
  const syms = m[1].split(",").map((s) => s.trim().split(/\s+as\s+/));
  const modPath = m[2];
  for (const pair of syms) {
    const alias = pair[1] || pair[0];
    if (alias) importMap.set(alias, modPath);
  }
}

const routeFiles = trackedFiles
  .filter((f) => /^apps\/api\/src\/.*\.routes\.ts$/.test(f))
  .sort();

const endpoints = [];
for (const rf of routeFiles) {
  const content = fs.readFileSync(rf, "utf8");
  const sf = ts.createSourceFile(rf, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const pos = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const relImport = "./" + path.relative("apps/api/src", rf).replace(/\.ts$/, "");
  const isAiFile = rf.includes("13-agent/");

  const matchingMountsNonAi = serverMounts.filter((m) => {
    const imp = importMap.get(m.target) || importMap.get(m.target.replace(/\(\)$/, ""));
    return imp === relImport;
  });
  const matchingMountsAi = aiServerMounts.filter((m) => {
    const imp = importMap.get(m.target) || importMap.get(m.target.replace(/\(\)$/, ""));
    return imp === relImport;
  });

  function joinPaths(base, sub) {
    if (sub === "/") return base;
    if (base === "/api" && sub.startsWith("/")) return `/api${sub}`;
    return `${base.replace(/\/$/, "")}${sub}`;
  }

  function visit(n) {
    if (
      ts.isCallExpression(n) &&
      ts.isPropertyAccessExpression(n.expression) &&
      n.arguments.length >= 2 &&
      ts.isStringLiteralLike(n.arguments[0])
    ) {
      const method = n.expression.name.text.toUpperCase();
      const receiver = n.expression.expression.getText(sf);
      const localPath = n.arguments[0].text;
      if (["GET", "POST", "PUT", "PATCH", "DELETE"].includes(method) && /router|routes/i.test(receiver)) {
        const stmtText = n.getText(sf);
        const startLine = pos(n);
        const isPublic = rf.includes("00-public") || localPath.includes("/google/status") || localPath.includes("/google/callback");
        const usesAuth = /IdentityResolver\.requireAuth|IdentityResolver\.resolve|requireAuth|extractSessionToken/.test(stmtText) || (!isPublic && !rf.includes("auth.routes"));
        const usesOriginGuard = /requireTrustedMutationOrigin/.test(stmtText);
        const validators = [...new Set([...stmtText.matchAll(/\b([A-Z]\w*Schema)\.(?:parse|safeParse)\b/g)].map((x) => x[1]))];
        const services = [...new Set([...stmtText.matchAll(/\b([A-Z]\w*Service)\.(\w+)\b/g)].map((x) => `${x[1]}.${x[2]}`))];

        const activeMountBases = matchingMountsNonAi
          .filter((m) => !m.mountPath.startsWith("/api/v1"))
          .map((m) => m.mountPath);
        const v1MountBases = matchingMountsNonAi
          .filter((m) => m.mountPath.startsWith("/api/v1"))
          .map((m) => m.mountPath);

        const aiMountBases = matchingMountsAi
          .filter((m) => !m.mountPath.startsWith("/api/v1"))
          .map((m) => m.mountPath);

        const canonicalPaths = (activeMountBases.length ? activeMountBases : aiMountBases).map((b) => joinPaths(b, localPath));
        const v1Paths = v1MountBases.map((b) => joinPaths(b, localPath));

        endpoints.push({
          id: `EP-${String(endpoints.length + 1).padStart(3, "0")}`,
          module: rf.split("/")[4] || "core",
          file: rf,
          line: startLine,
          method,
          localPath,
          canonicalPaths: canonicalPaths.length ? canonicalPaths : [localPath],
          v1AliasPaths: v1Paths,
          authRequired: usesAuth && !isPublic,
          originGuard: usesOriginGuard,
          validators,
          services,
          deploymentStatus: isAiFile ? "EXCLUDED_AI_404" : "ACTIVE_NON_AI",
        });
      }
    }
    ts.forEachChild(n, visit);
  }
  visit(sf);
}

// Add direct health/info endpoints from non-ai-server.ts
for (const direct of [
  { method: "GET", path: "/health", line: 707, auth: false, desc: "Liveness probe and AI_ENABLED flag status" },
  { method: "GET", path: "/health/ready", line: 730, auth: false, desc: "Readiness probe verifying PostgreSQL SELECT 1" },
  { method: "GET", path: "/api/v1/info", line: 750, auth: false, desc: "Service metadata and example currency formatter check" },
]) {
  endpoints.push({
    id: `EP-${String(endpoints.length + 1).padStart(3, "0")}`,
    module: "core-server",
    file: nonAiServerPath,
    line: direct.line,
    method: direct.method,
    localPath: direct.path,
    canonicalPaths: [direct.path],
    v1AliasPaths: [],
    authRequired: direct.auth,
    originGuard: false,
    validators: [],
    services: ["prisma.$queryRaw"],
    deploymentStatus: "ACTIVE_NON_AI",
    description: direct.desc,
  });
}

// 6. Test Suite Inventory
const testFilePaths = trackedFiles
  .filter((f) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(f))
  .sort();

const testSuites = [];
let totalTestCases = 0;
let aiTestCases = 0;
let apiTestCases = 0;
let webTestCases = 0;

for (const tf of testFilePaths) {
  const content = fs.readFileSync(tf, "utf8");
  const sf = ts.createSourceFile(tf, content, ts.ScriptTarget.Latest, true, tf.endsWith("tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const cases = [];
  function visit(n) {
    if (ts.isCallExpression(n)) {
      const exprName = n.expression.getText(sf);
      if (/^(it|test)(\.(only|skip|todo))?$/.test(exprName) && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0])) {
        cases.push(n.arguments[0].text);
      }
    }
    ts.forEachChild(n, visit);
  }
  visit(sf);

  const isAi = /(agent|llm|intent|context-builder|tool-registry|specialist|memory\.tools|conversation|benchmark-local-ollama)/i.test(tf);
  const pkg = tf.startsWith("apps/api") ? "@eventflow/api" : tf.startsWith("apps/web") ? "@eventflow/web" : "other";
  totalTestCases += cases.length;
  if (isAi) aiTestCases += cases.length;
  if (pkg === "@eventflow/api") apiTestCases += cases.length;
  if (pkg === "@eventflow/web") webTestCases += cases.length;

  testSuites.push({
    file: tf,
    package: pkg,
    category: isAi ? "AI_FROZEN_SUITE" : pkg === "@eventflow/web" ? "WEB_COMPONENT_UNIT" : tf.includes("rls") || tf.includes("isolation") ? "TENANT_ISOLATION" : "API_DOMAIN_INTEGRATION",
    testCount: cases.length,
  });
}

// 7. Registered AI Tools & Specialists
const toolFiles = trackedFiles.filter((f) => /^apps\/api\/src\/specialists\/tools\/.*\.ts$/.test(f)).sort();
const registeredTools = [];
for (const tf of toolFiles) {
  const txt = fs.readFileSync(tf, "utf8");
  for (const m of txt.matchAll(/name:\s*"([a-z0-9_]+)"[\s\S]{0,1600}?riskTier:\s*RiskTier\.(T[0-3])/g)) {
    const snippet = m[0];
    const specMatch = snippet.match(/specialist:\s*"([a-z]+)"/);
    const permMatch = snippet.match(/permissionCode:\s*"([^"]+)"/);
    registeredTools.push({
      name: m[1],
      specialist: specMatch ? specMatch[1] : "unknown",
      permissionCode: permMatch ? permMatch[1] : null,
      riskTier: m[2],
      file: tf,
    });
  }
}

// Parse SPECIALIST_CONFIGS from specialist.registry.ts
const specRegText = fs.readFileSync("apps/api/src/specialists/specialist.registry.ts", "utf8");
const specialists = [];
for (const m of specRegText.matchAll(/^\s{2}(\w+):\s*\{\s*\n\s*id:\s*"(\w+)",\s*\n\s*name:\s*"([^"]+)",[\s\S]*?toolNames:\s*\[([\s\S]*?)\]/gm)) {
  const listedTools = [...m[4].matchAll(/"([a-z0-9_]+)"/g)].map((t) => t[1]);
  specialists.push({ id: m[2], name: m[3], listedToolCount: listedTools.length, listedTools });
}

// Tracked env variables (excluding values)
const envVars = new Map();
for (const f of codeFiles) {
  if (!/\.(ts|tsx|mjs|js)$/.test(f)) continue;
  const txt = fs.readFileSync(f, "utf8");
  for (const m of txt.matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g)) {
    if (!envVars.has(m[1])) envVars.set(m[1], new Set());
    envVars.get(m[1]).add(f);
  }
}

// 8. Permissions & Roles
const seedText = fs.readFileSync("packages/db/prisma/seed.ts", "utf8");
const permMatches = [...seedText.matchAll(/\{\s*code:\s*"([^"]+)",\s*name:\s*"([^"]+)",\s*module:\s*"([^"]+)",\s*description:\s*"([^"]+)"/g)];
const permissions = permMatches.map((m) => ({ code: m[1], name: m[2], module: m[3], description: m[4] }));

const roleCfgText = fs.readFileSync("packages/db/src/role-configs.ts", "utf8");
const roleCodes = [...roleCfgText.matchAll(/code:\s*"([A-Z_]+)",\s*\n\s*name:\s*"([^"]+)"/g)].map((m) => ({ code: m[1], name: m[2] }));

// Write all inventories
writeJson("repository-inventory", {
  analyzedAt: new Date().toISOString(),
  git: {
    headSha,
    headShort,
    branch,
    headDate,
    commitCount,
    firstCommit,
    workingTreeDirty: Boolean(gitStatusShort),
  },
  counts: {
    applications: 2,
    packages: 2,
    tsFiles: tsFilesCount,
    tsxFiles: tsxFilesCount,
    totalCodeFiles: codeFiles.length,
    totalSourceLines,
    apiModules: apiModuleDirs.size,
    apiModuleNames: [...apiModuleDirs].sort(),
    nextPages: nextPages.length,
    nextLayouts: nextLayouts.length,
    reactComponentFiles: reactComponentFiles.length,
    prismaModels: schemaModels.length,
    prismaEnums: schemaEnums.length,
    prismaRelations: schemaModels.reduce((s, m) => s + m.foreignKeys.length, 0),
    sqlMigrations: migrations.length,
    rlsEnabledTables: netRlsTables.size,
    rlsForcedTables: netRlsTables.size,
    rlsPolicyCountStatic: rlsPolicies.filter((p) => p.kind === "static").length,
    rlsPolicyCountNetActive: netPolicyList.length,
    uniqueApiEndpoints: endpoints.length,
    activeNonAiEndpoints: endpoints.filter((e) => e.deploymentStatus === "ACTIVE_NON_AI").length,
    excludedAiEndpoints: endpoints.filter((e) => e.deploymentStatus === "EXCLUDED_AI_404").length,
    permissionsCount: permissions.length,
    systemRolesCount: roleCodes.length,
    testFiles: testSuites.length,
    totalTestCases,
    apiTestCases,
    webTestCases,
    aiTestCases,
    registeredAiTools: registeredTools.length,
  },
  packages: appPackageJsons.map((p) => ({
    path: p.path,
    name: p.data.name,
    version: p.data.version,
    dependencies: Object.keys(p.data.dependencies || {}),
    devDependencies: Object.keys(p.data.devDependencies || {}),
  })),
  nextPages,
  nextLayouts,
  reactComponentFiles,
});

writeJson("database-inventory", {
  schemaPath,
  schemaSha256: schemaHash,
  models: schemaModels,
  enums: schemaEnums,
});

writeJson("migration-rls-inventory", {
  extensions: sqlExtensions,
  roles: [...sqlRoles].sort(),
  rlsEnabledTables: [...netRlsTables].sort(),
  rlsForcedTables: [...netRlsTables].sort(),
  netPolicies: netPolicyList,
  policies: rlsPolicies,
  migrations,
});

writeJson("route-inventory", {
  nonAiMountsCount: serverMounts.length,
  aiMountsCount: aiServerMounts.length,
  endpoints,
});

writeJson("test-inventory", {
  totalSuites: testSuites.length,
  totalTestCases,
  apiTestCases,
  webTestCases,
  aiTestCases,
  suites: testSuites,
});

writeJson("history-inventory", {
  commitCount: commits.length,
  commits,
});

writeJson("permission-role-inventory", {
  permissions,
  systemRoles: roleCodes,
});

writeJson("ai-inventory", {
  status: "FROZEN_AND_EXCLUDED_FROM_CLOUD_DEPLOYMENT",
  specialistCount: specialists.length,
  specialists,
  registeredTools,
  toolFiles,
});

writeJson("env-inventory", [...envVars.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([name, filesSet]) => ({
  name,
  files: [...filesSet].sort(),
})));

const summary = JSON.parse(fs.readFileSync(path.join(ANALYSIS_DIR, "repository-inventory.json"), "utf8"));
console.log("VERIFIED REPOSITORY COUNTS:", JSON.stringify(summary.counts, null, 2));
