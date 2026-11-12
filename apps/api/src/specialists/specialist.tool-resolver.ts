import type { ToolRegistry, ToolDefinition } from "../core/tool-registry";
import { toolDefinitionToLlmDeclaration } from "../core/llm/tool-schema";
import type { LlmToolDeclaration } from "../core/llm/types";
import type { SpecialistConfig, ResolvedSpecialistTools } from "./specialist.types";

/**
 * Resolves a specialist's declared tool allowlist against an authoritative ToolRegistry instance.
 *
 * Enforces Fail-Closed Tool Exposure (Section 6 & 20):
 * - Tools that are registered in ToolRegistry are returned as effectiveTools.
 * - Tools in the catalog that are not yet implemented are reported as missingPlannedTools
 *   and NEVER exposed to the LLM.
 * - Converts effective tools into provider-agnostic LlmToolDeclaration objects.
 */
export function resolveSpecialistTools(
  config: SpecialistConfig,
  registry: ToolRegistry,
): ResolvedSpecialistTools {
  const effectiveTools: ToolDefinition<any, any>[] = [];
  const missingPlannedTools: string[] = [];

  for (const toolName of config.toolNames) {
    const registered = registry.get(toolName);
    if (registered) {
      effectiveTools.push(registered);
    } else {
      missingPlannedTools.push(toolName);
    }
  }

  const providerDeclarations: LlmToolDeclaration[] = effectiveTools.map(
    toolDefinitionToLlmDeclaration,
  );

  return {
    specialistId: config.id,
    effectiveTools,
    missingPlannedTools,
    providerDeclarations,
  };
}

