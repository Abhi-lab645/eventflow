import type { SessionPrincipal } from "./identity.resolver";
import type { LlmToolDeclaration, LlmUsage } from "./llm/types";
import type { SpecialistId } from "../specialists/specialist.types";

// =============================================================
// ROUTING INPUT & CONTEXT TYPES
// =============================================================

export interface RoutingMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface IntentRouterContext {
  activeUniversityId: string;
  activeMembershipId: string;
  activeEventId?: string | null;
  recentMessages?: readonly RoutingMessage[];
  principal?: SessionPrincipal | null;
}

export interface IntentRouterInput {
  message: string;
  conversationId: string;
  context: IntentRouterContext;
}

export interface IntentRouterOptions {
  correlationId?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
  maxRetries?: number;
  maxTools?: number; // Target max budget, default 12
}

// =============================================================
// FAST MODEL STRUCTURED OUTPUT TYPES
// =============================================================

export interface IntentClassification {
  specialistIds: SpecialistId[];
  intent: string;
  needsClarification: boolean;
  clarificationQuestion?: string;
  confidence?: number;
  suggestedTools?: string[];
  publicSummary?: string;
}

// =============================================================
// ROUTE DIAGNOSTICS & TELEMETRY
// =============================================================

export interface RouteDiagnostics {
  correlationId?: string;
  modelSlot: "FAST";
  modelName: string;
  latencyMs: number;
  selectedSpecialists: SpecialistId[];
  candidateToolCount: number;
  filteredToolCount: number;
  effectiveToolCount: number;
  excludedTools?: string[];
}

// =============================================================
// FINAL ROUTED RESULT DISCRIMINATED UNION
// =============================================================

export interface RoutedOutcome {
  status: "routed";
  primarySpecialist: SpecialistId;
  secondarySpecialist?: SpecialistId;
  intent: string;
  toolNames: string[];
  toolDeclarations: LlmToolDeclaration[];
  confidence?: number;
  needsClarification: false;
  modelUsage?: LlmUsage;
  diagnostics: RouteDiagnostics;
}

export interface NeedsClarificationOutcome {
  status: "needs_clarification";
  clarificationQuestion: string;
  intent?: string;
  toolNames: [];
  toolDeclarations: [];
  confidence?: number;
  needsClarification: true;
  modelUsage?: LlmUsage;
  diagnostics: RouteDiagnostics;
}

export interface RouteUnavailableOutcome {
  status: "unavailable";
  errorCode: string;
  errorMessage: string;
  toolNames: [];
  toolDeclarations: [];
  needsClarification: false;
  modelUsage?: LlmUsage;
  diagnostics: RouteDiagnostics;
}

export type IntentRouteResult =
  | RoutedOutcome
  | NeedsClarificationOutcome
  | RouteUnavailableOutcome;

