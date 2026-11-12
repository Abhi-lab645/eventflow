import { toolRegistry as defaultToolRegistry, type ToolRegistry } from "../core/tool-registry";
import {
  type SpecialistId,
  type SpecialistConfig,
  type SpecialistSummary,
  type ResolvedSpecialistTools,
  SpecialistConfigSchema,
} from "./specialist.types";
import { SHARED_GLOBAL_INSTRUCTIONS } from "./prompts/shared.instructions";
import { PLANNER_INSTRUCTIONS } from "./prompts/planner.instructions";
import { GOVERNANCE_INSTRUCTIONS } from "./prompts/governance.instructions";
import { WORK_INSTRUCTIONS } from "./prompts/work.instructions";
import { FINANCE_INSTRUCTIONS } from "./prompts/finance.instructions";
import { LOGISTICS_INSTRUCTIONS } from "./prompts/logistics.instructions";
import { AUDIENCE_INSTRUCTIONS } from "./prompts/audience.instructions";
import { LIVEOPS_INSTRUCTIONS } from "./prompts/liveops.instructions";
import { POSTEVENT_INSTRUCTIONS } from "./prompts/postevent.instructions";
import { ADMIN_INSTRUCTIONS } from "./prompts/admin.instructions";
import { resolveSpecialistTools } from "./specialist.tool-resolver";
import "./tools/mod13-memory.tools";
import "./tools/mod01-02.tools";
import "./tools/reasoning-feasibility.tool";
import "./tools/reasoning-benchmarks.tool";
import "./tools/mod03-events.tools";

// =============================================================
// NINE CANONICAL SPECIALIST CONFIGURATIONS (SECTION 7 - 15)
// =============================================================

export const SPECIALIST_CONFIGS: Record<SpecialistId, SpecialistConfig> = {
  // 1. Planner — Module 03: Event Management and Planning
  planner: {
    id: "planner",
    name: "Event Planning Specialist",
    description:
      "Searches, discovers, plans, creates, structures, schedules, drafts, updates, publishes, and cancels university events, hackathons, workshops, and student activities.",
    modules: ["03"],
    systemInstructions: PLANNER_INSTRUCTIONS,
    toolNames: [
      "get_historical_event_benchmarks",
      "analyze_date_and_venue_feasibility",
      "search_events",
      "get_event",
      "focus_event",
      "clear_active_event",
      "create_event",
      "update_event",
      "add_schedule_item",
      "add_event_session",
      "attach_event_document",
      "publish_event",
      "cancel_or_postpone_event",
    ],
    version: "1.0.0",
    capabilityTags: [
      "event_search",
      "event_discovery",
      "event_planning",
      "event_focus",
      "context_selection",
      "drafting",
      "scheduling",
      "session_management",
      "proposals",
      "feasibility_analysis",
      "historical_benchmarks",
      "document_attachments",
      "event_lifecycle",
    ],
  },

  // 2. Governance — Module 04: Approval and Governance
  governance: {
    id: "governance",
    name: "Approval & Governance Specialist",
    description: "Inspects approval chains, tracks pending reviews, explains policies, and coordinates delegation.",
    modules: ["04"],
    systemInstructions: GOVERNANCE_INSTRUCTIONS,
    toolNames: [
      "list_my_pending_approvals",
      "get_approval_status",
      "decide_approval",
      "delegate_approval",
    ],
    version: "1.0.0",
    capabilityTags: ["governance", "approvals", "policy", "delegation", "status_tracking"],
  },

  // 3. Work — Module 05: Team and Task Management
  work: {
    id: "work",
    name: "Work & Task Coordination Specialist",
    description: "Organizes event operations into teams, assigns actionable tasks, and tracks completion checklists.",
    modules: ["05"],
    systemInstructions: WORK_INSTRUCTIONS,
    toolNames: [
      "create_team",
      "add_member",
      "create_task",
      "assign_task",
      "update_task_status",
      "list_my_tasks",
    ],
    version: "1.0.0",
    capabilityTags: ["tasks", "team_coordination", "checklists", "assignments"],
  },

  // 4. Finance — Module 06: Finance and Sponsorship
  finance: {
    id: "finance",
    name: "Finance & Sponsorship Specialist",
    description: "Reviews budgets, prepares financial proposals, tracks expense receipts, and manages sponsorship.",
    modules: ["06"],
    systemInstructions: FINANCE_INSTRUCTIONS,
    toolNames: [
      "get_budget_summary",
      "create_budget",
      "request_budget_revision",
      "create_expense_request",
      "record_expense",
      "manage_sponsorship",
      "financial_report",
    ],
    version: "1.0.0",
    capabilityTags: ["finance", "budgets", "expenses", "sponsorship", "reconciliation"],
  },

  // 5. Logistics — Module 07: Venue and Resource Management
  logistics: {
    id: "logistics",
    name: "Venue & Logistics Specialist",
    description: "Inspects venue capacities, checks non-overlapping schedule availability, and manages resource bookings.",
    modules: ["07"],
    systemInstructions: LOGISTICS_INSTRUCTIONS,
    toolNames: [
      "check_venue_availability",
      "book_venue",
      "check_resource_availability",
      "book_resource",
      "get_venue_status",
      "get_resource_status",
      "move_inventory",
    ],
    version: "1.0.0",
    capabilityTags: ["venues", "logistics", "equipment", "room_booking", "inventory"],
  },

  // 6. Audience — Modules 08 & 09: Registration & Attendance, Communication & Notifications
  audience: {
    id: "audience",
    name: "Audience & Participation Specialist",
    description: "Manages event registration, digital tickets, attendance check-in, announcements, and notification settings.",
    modules: ["08", "09"],
    systemInstructions: AUDIENCE_INSTRUCTIONS,
    toolNames: [
      "get_registration_form",
      "register_for_event",
      "cancel_registration",
      "get_my_ticket",
      "mark_attendance",
      "attendance_summary",
      "manage_waitlist",
      "draft_announcement",
      "send_announcement",
      "set_notification_prefs",
    ],
    version: "1.0.0",
    capabilityTags: ["registration", "tickets", "check_in", "announcements", "notifications"],
  },

  // 7. LiveOps — Modules 10 & 11: Live Event Operations, Judging and Results
  liveops: {
    id: "liveops",
    name: "Live Event Operations Specialist",
    description: "Tracks readiness checklists, coordinates live incident response, and manages competition judging and score submission.",
    modules: ["10", "11"],
    systemInstructions: LIVEOPS_INSTRUCTIONS,
    toolNames: [
      "update_readiness_item",
      "report_incident",
      "update_incident",
      "post_live_update",
      "assign_judges",
      "submit_score",
      "publish_results",
    ],
    version: "1.0.0",
    capabilityTags: ["liveops", "incidents", "judging", "scoring", "competition"],
  },

  // 8. PostEvent — Module 12: Post-Event Management
  postevent: {
    id: "postevent",
    name: "Post-Event Wrap-Up Specialist",
    description: "Distributes feedback surveys, issues digital certificates, generates post-event reports, and handles financial settlement.",
    modules: ["12"],
    systemInstructions: POSTEVENT_INSTRUCTIONS,
    toolNames: [
      "issue_certificates",
      "send_feedback_form",
      "generate_event_report",
      "create_settlement",
    ],
    version: "1.0.0",
    capabilityTags: ["post_event", "certificates", "feedback", "reporting", "settlement"],
  },

  // 9. Admin — Modules 01, 02, 13, 14: University & Identity, Permissions, Workflow & Security Infra
  admin: {
    id: "admin",
    name: "University Administration Specialist",
    description: "Handles university memberships, role assignments, directory lookups, club management, and platform automation.",
    modules: ["01", "02", "13", "14"],
    systemInstructions: ADMIN_INSTRUCTIONS,
    toolNames: [
      "whoami",
      "list_memberships",
      "switch_university",
      "find_people",
      "check_academic_calendar",
      "invite_user",
      "assign_role",
      "list_clubs",
      "get_club",
      "create_automation",
      "start_workflow",
      "remember_fact",
      "forget_fact",
    ],
    version: "1.0.0",
    capabilityTags: ["admin", "identity", "roles", "clubs", "memberships", "automation", "personal_memory"],
  },
};

// Validate all static configurations against Zod schema at module load
for (const [id, config] of Object.entries(SPECIALIST_CONFIGS)) {
  SpecialistConfigSchema.parse(config);
  if (config.id !== id) {
    throw new Error(`Specialist configuration ID mismatch: key '${id}' does not match config.id '${config.id}'.`);
  }
}

// =============================================================
// SPECIALIST REGISTRY CLASS
// =============================================================

export class SpecialistRegistry {
  private readonly configs: Map<SpecialistId, SpecialistConfig>;

  constructor() {
    this.configs = new Map();
    for (const config of Object.values(SPECIALIST_CONFIGS)) {
      this.configs.set(config.id, Object.freeze({ ...config }));
    }
  }

  /**
   * Retrieves a specialist configuration by ID.
   * Throws an error if the ID is unknown.
   */
  public get(id: SpecialistId): SpecialistConfig {
    const config = this.configs.get(id);
    if (!config) {
      throw new Error(`Specialist with ID '${id}' not found in SpecialistRegistry.`);
    }
    return config;
  }

  /**
   * Checks whether a specialist ID is registered.
   */
  public has(id: string): id is SpecialistId {
    return this.configs.has(id as SpecialistId);
  }

  /**
   * Returns all nine registered specialist configurations in deterministic order.
   */
  public list(): readonly SpecialistConfig[] {
    return Array.from(this.configs.values());
  }

  /**
   * Returns a lightweight summary of a specialist for the IntentRouter (Prompt 44).
   */
  public getSummary(id: SpecialistId): SpecialistSummary {
    const config = this.get(id);
    return {
      id: config.id,
      name: config.name,
      description: config.description,
      modules: config.modules,
      capabilityTags: config.capabilityTags || [],
      toolCount: config.toolNames.length,
    };
  }

  /**
   * Returns summaries for all nine specialists.
   */
  public listSummaries(): readonly SpecialistSummary[] {
    return this.list().map((c) => this.getSummary(c.id));
  }

  /**
   * Composes the full system instruction prompt for a specialist,
   * combining the shared global foundation with domain-specific rules.
   */
  public getEffectiveInstructions(id: SpecialistId): string {
    const config = this.get(id);
    return `${SHARED_GLOBAL_INSTRUCTIONS}\n\n=============================================================\nSPECIALIST DOMAIN INSTRUCTIONS: ${config.name.toUpperCase()}\n=============================================================\n${config.systemInstructions}`;
  }

  /**
   * Resolves a specialist's tool catalog against the authoritative ToolRegistry.
   * Enforces fail-closed tool exposure: only registered tools are returned.
   */
  public resolveTools(
    id: SpecialistId,
    registry: ToolRegistry = defaultToolRegistry,
  ): ResolvedSpecialistTools {
    const config = this.get(id);
    return resolveSpecialistTools(config, registry);
  }
}

// Global singleton instance
export const specialistRegistry = new SpecialistRegistry();

// Re-export types and utilities
export * from "./specialist.types";
export * from "./specialist.tool-resolver";
export * from "./prompts/shared.instructions";

