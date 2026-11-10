import { z } from "zod";

export const CANONICAL_SPECIALIST_IDS = [
  "planner",
  "governance",
  "work",
  "finance",
  "logistics",
  "audience",
  "liveops",
  "postevent",
  "admin",
] as const;

export const SpecialistIdEnum = z.enum(CANONICAL_SPECIALIST_IDS);

export const RoutingMessageSchema = z.object({
  role: z.enum(["user", "assistant", "system"]),
  content: z.string().max(4000),
});

export const IntentRouterContextSchema = z.object({
  activeUniversityId: z.string().uuid(),
  activeMembershipId: z.string().uuid(),
  activeEventId: z.string().uuid().nullable().optional(),
  recentMessages: z.array(RoutingMessageSchema).max(20).optional(),
});

export const IntentRouterInputSchema = z.object({
  message: z.string().min(1).max(4000),
  conversationId: z.string().uuid(),
  context: IntentRouterContextSchema,
});

/**
 * FAST Model Structured Classification Schema (Section 7).
 * Validates the raw JSON output from the FAST model.
 */
export const IntentClassificationSchema = z
  .object({
    specialistIds: z
      .array(SpecialistIdEnum)
      .max(2, "At most two specialists can be selected for a turn."),
    intent: z.string().min(1).max(500),
    needsClarification: z.boolean(),
    clarificationQuestion: z.string().max(500).optional(),
    confidence: z.number().min(0).max(1).optional(),
    suggestedTools: z.array(z.string().max(100)).max(12).optional(),
    publicSummary: z.string().max(500).optional(),
  })
  .refine(
    (data) => {
      // Disallow duplicate specialist IDs
      if (data.specialistIds.length === 2) {
        return data.specialistIds[0] !== data.specialistIds[1];
      }
      return true;
    },
    {
      message: "Duplicate specialist IDs are not allowed in routing classification.",
      path: ["specialistIds"],
    },
  )
  .refine(
    (data) => {
      // If needsClarification is true, clarificationQuestion should be provided
      if (data.needsClarification && !data.clarificationQuestion?.trim()) {
        return false;
      }
      return true;
    },
    {
      message: "A clarification question is required when needsClarification is true.",
      path: ["clarificationQuestion"],
    },
  );

