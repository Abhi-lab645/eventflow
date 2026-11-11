import { z } from "zod";
import type { ToolDefinition } from "../tool-registry";
import { cleanJsonSchema } from "../tool-registry";
import { LlmInvalidToolCallError } from "./errors";
import type {
  LlmToolDeclaration,
  LlmToolCall,
  ModelSlot,
  ProviderId,
} from "./types";

// =============================================================
// CONVERSION FROM TOOL REGISTRY
// =============================================================

/**
 * Converts a ToolRegistry ToolDefinition into a provider-agnostic LlmToolDeclaration.
 */
export function toolDefinitionToLlmDeclaration(
  tool: ToolDefinition<any, any>,
): LlmToolDeclaration {
  const parameters = cleanJsonSchema(tool.zodInputSchema);

  return {
    name: tool.name,
    description: tool.description,
    parameters,
    riskTier: tool.riskTier,
    permissionCode: tool.permissionCode ?? null,
    isHumanOnly: Boolean(tool.isHumanOnly),
  };
}

/**
 * Converts an array of ToolDefinitions into LlmToolDeclarations.
 */
export function toolDefinitionsToLlmDeclarations(
  tools: ToolDefinition<any, any>[],
): LlmToolDeclaration[] {
  return tools.map(toolDefinitionToLlmDeclaration);
}

// =============================================================
// PROPOSAL VALIDATION
// =============================================================

/**
 * Validates a model's proposed tool call against declared tools and Zod schemas.
 * Throws LlmInvalidToolCallError if the tool is undeclared or arguments fail validation.
 *
 * NOTE: Per Rule D3/D4, this only validates the structural proposal.
 * It NEVER executes the tool or accesses the database.
 */
export function validateProposedToolCall(
  proposal: LlmToolCall,
  declaredTools: LlmToolDeclaration[] | undefined,
  provider: ProviderId,
  modelSlot: ModelSlot,
  correlationId?: string,
  zodSchemas?: Map<string, z.ZodType<any>>,
): LlmToolCall {
  if (!declaredTools || declaredTools.length === 0) {
    throw new LlmInvalidToolCallError(
      `Model proposed tool '${proposal.name}', but no tools were declared in the request.`,
      proposal.name,
      provider,
      modelSlot,
      undefined,
      correlationId,
    );
  }

  const declared = declaredTools.find((t) => t.name === proposal.name);
  if (!declared) {
    throw new LlmInvalidToolCallError(
      `Model proposed unknown tool '${proposal.name}'. Tool is not among permitted declarations.`,
      proposal.name,
      provider,
      modelSlot,
      undefined,
      correlationId,
    );
  }

  // If a Zod schema is provided for this tool, validate the arguments
  if (zodSchemas && zodSchemas.has(proposal.name)) {
    const schema = zodSchemas.get(proposal.name)!;
    const result = schema.safeParse(proposal.arguments);
    if (!result.success) {
      const formattedErrors = result.error.errors.map(
        (e) => `${e.path.join(".") || "root"}: ${e.message}`,
      );
      throw new LlmInvalidToolCallError(
        `Tool call argument validation failed for '${proposal.name}': ${formattedErrors.join("; ")}`,
        proposal.name,
        provider,
        modelSlot,
        formattedErrors,
        correlationId,
      );
    }
    // Return sanitized parsed arguments
    return {
      id: proposal.id,
      name: proposal.name,
      arguments: result.data as Record<string, unknown>,
    };
  }

  return proposal;
}

