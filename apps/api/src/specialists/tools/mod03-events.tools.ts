import { z } from "zod";
import {
  RiskTier,
  EventStatus,
  EventVisibility,
  EventType,
  CommonStatus,
  withTenantContext,
  type Prisma,
} from "@eventflow/db";
import {
  toolRegistry,
  type ToolDefinition,
  type ToolRegistry,
  type ExecuteToolOptions,
} from "../../core/tool-registry";
import type { SessionPrincipal } from "../../core/identity.resolver";
import {
  EntityReferenceSchema,
  EntityResolver,
  requireResolved,
  type EntityReference,
  type EntityType,
  type ResolutionPurpose,
} from "../../core/entity-resolver";
import {
  EventService,
  EventValidationError,
  EventSearchInputSchema,
  EventLookupInputSchema,
  CreateEventInputSchema,
  UpdateEventInputSchema,
  PublishEventInputSchema,
  CancelOrPostponeEventInputSchema,
  type EventDetailDto,
  type EventSummaryDto,
  type EventPage,
} from "../../modules/03-events/event.service";
import {
  EventScheduleService,
  CreateScheduleItemInputSchema,
  CreateEventSessionInputSchema,
  AttachEventDocumentInputSchema,
  SpeakerDetailSchema,
  type EventScheduleItemDto,
  type EventSessionDto,
  type EventDocumentDto,
} from "../../modules/03-events/schedule.service";

// =============================================================
// SCHEMAS & HELPERS
// =============================================================

const idReference = (id: string): EntityReference => ({ kind: "id", id });

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isUuid(val?: string | null): boolean {
  return typeof val === "string" && UUID_REGEX.test(val);
}

async function resolveId(
  principal: SessionPrincipal,
  entityType: EntityType,
  reference: EntityReference,
  purpose: ResolutionPurpose,
  qualifiers?: { campus?: EntityReference; department?: EntityReference },
) {
  return requireResolved(
    await EntityResolver.resolve(principal, {
      entityType,
      reference,
      purpose,
      qualifiers,
    }),
  );
}

const PRONOUN_REGEX =
  /^(it|this|that|the event|this event|current event|active event|current|active)$/i;

async function resolveEventIdentifier(
  principal: SessionPrincipal,
  identifierOrRef: {
    id?: string;
    eventId?: string;
    slug?: string;
    name?: string;
    title?: string;
    event?: EntityReference;
  },
  options?: ExecuteToolOptions,
): Promise<string> {
  const directId = identifierOrRef.eventId ?? identifierOrRef.id;
  if (directId && isUuid(directId)) {
    return directId;
  }
  if (identifierOrRef.event) {
    if (identifierOrRef.event.kind === "id" && isUuid(identifierOrRef.event.id)) {
      return identifierOrRef.event.id;
    }
    const rawLookup =
      identifierOrRef.event.kind === "slug"
        ? identifierOrRef.event.slug
        : identifierOrRef.event.kind === "code"
          ? identifierOrRef.event.code
          : identifierOrRef.event.kind === "name"
            ? identifierOrRef.event.name
            : undefined;
    const trimmed = rawLookup?.trim();
    if (trimmed && !PRONOUN_REGEX.test(trimmed)) {
      const resolved = await EventService.getEventBySlugOrName(principal, trimmed);
      return resolved.id;
    }
  }
  const fallback =
    directId ?? identifierOrRef.slug ?? identifierOrRef.name ?? identifierOrRef.title;
  const trimmedFallback = fallback?.trim();
  if (trimmedFallback && !PRONOUN_REGEX.test(trimmedFallback)) {
    const resolved = await EventService.getEventBySlugOrName(principal, trimmedFallback);
    return resolved.id;
  }

  // Active event context fallback
  if (options?.conversationId) {
    const conv = await withTenantContext(
      principal.universityId,
      (tx) =>
        tx.conversation.findUnique({
          where: { id: options.conversationId },
          select: { eventId: true },
        }),
      { userId: principal.userId },
    );
    if (conv?.eventId) {
      return conv.eventId;
    }
  }

  throw new EventValidationError(
    "No event identifier provided and no active event is selected in the conversation context. Please specify an event name or select an active event.",
  );
}

async function resolveCategoryReference(
  principal: SessionPrincipal,
  category?: EntityReference | string,
): Promise<string | undefined> {
  if (!category) return undefined;
  if (typeof category === "string") {
    const resolved = await EventService.resolveCategory(principal, category);
    return resolved.id;
  }
  if (category.kind === "id") return category.id;
  const lookupKey =
    category.kind === "code"
      ? category.code
      : category.kind === "name"
        ? category.name
        : category.slug;
  const resolved = await EventService.resolveCategory(principal, lookupKey);
  return resolved.id;
}

const tenantScope = (_input: unknown, principal: SessionPrincipal) => ({
  targetUniversityId: principal.universityId,
});

// Tool Input Schemas

export const SearchEventsToolSchema = z
  .object({
    query: z.string().trim().max(200).optional(),
    title: z.string().trim().max(200).optional(),
    categoryId: z.string().uuid().optional(),
    category: z.union([EntityReferenceSchema, z.string().trim().min(1)]).optional(),
    campusId: z.string().uuid().optional(),
    campus: EntityReferenceSchema.optional(),
    departmentId: z.string().uuid().optional(),
    department: EntityReferenceSchema.optional(),
    clubId: z.string().uuid().optional(),
    club: EntityReferenceSchema.optional(),
    status: z
      .union([z.nativeEnum(EventStatus), z.array(z.nativeEnum(EventStatus))])
      .optional(),
    visibility: z.nativeEnum(EventVisibility).optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    limit: z.number().int().min(1).max(100).default(20),
    offset: z.number().int().min(0).default(0),
  })
  .strict();

export const GetEventToolSchema = z
  .object({
    id: z.string().uuid().optional(),
    eventId: z.string().uuid().optional(),
    slug: z.string().trim().min(1).max(220).optional(),
    name: z.string().trim().min(1).max(200).optional(),
    title: z.string().trim().min(1).max(200).optional(),
    event: EntityReferenceSchema.optional(),
    focus: z.boolean().optional(),
  })
  .strict();

export const FocusEventToolSchema = z
  .object({
    id: z.string().uuid().optional(),
    eventId: z.string().uuid().optional(),
    slug: z.string().trim().min(1).max(220).optional(),
    name: z.string().trim().min(1).max(200).optional(),
    title: z.string().trim().min(1).max(200).optional(),
    event: EntityReferenceSchema.optional(),
  })
  .strict()
  .refine(
    (input) =>
      Boolean(input.id || input.eventId || input.slug || input.name || input.title || input.event),
    {
      message:
        "At least one identifier (id, eventId, slug, name, title, or event reference) must be provided to focus an event.",
    },
  );

export const ClearActiveEventToolSchema = z.object({}).strict();

export const CreateEventToolSchema = z
  .object({
    title: z.string().trim().min(2, "Title must be at least 2 characters").max(200),
    shortDescription: z.string().trim().max(500).nullable().optional(),
    fullDescription: z.string().trim().nullable().optional(),
    bannerUrl: z.string().trim().url().max(500).nullable().optional(),
    categoryId: z.string().uuid().optional(),
    category: z.union([EntityReferenceSchema, z.string().trim().min(1)]).optional(),
    campusId: z.string().uuid().nullable().optional(),
    campus: EntityReferenceSchema.optional(),
    departmentId: z.string().uuid().nullable().optional(),
    department: EntityReferenceSchema.optional(),
    clubId: z.string().uuid().nullable().optional(),
    club: EntityReferenceSchema.optional(),
    eventType: z.nativeEnum(EventType).default(EventType.IN_PERSON),
    visibility: z.nativeEnum(EventVisibility).default(EventVisibility.PUBLIC),
    startTime: z.coerce.date(),
    endTime: z.coerce.date(),
    timezone: z.string().trim().min(1).max(50).default("UTC"),
    maxCapacity: z.number().int().min(1).max(1_000_000).nullable().optional(),
  })
  .strict()
  .refine((data) => data.startTime < data.endTime, {
    message: "Event start time must be before end time.",
    path: ["endTime"],
  })
  .refine((data) => Boolean(data.categoryId || data.category), {
    message: "Either categoryId or category reference must be provided.",
    path: ["categoryId"],
  });

export const UpdateEventToolSchema = z
  .object({
    id: z.string().uuid().optional(),
    eventId: z.string().uuid().optional(),
    event: EntityReferenceSchema.optional(),
    title: z.string().trim().min(2).max(200).optional(),
    shortDescription: z.string().trim().max(500).nullable().optional(),
    fullDescription: z.string().trim().nullable().optional(),
    bannerUrl: z.string().trim().url().max(500).nullable().optional(),
    categoryId: z.string().uuid().optional(),
    category: z.union([EntityReferenceSchema, z.string().trim().min(1)]).optional(),
    campusId: z.string().uuid().nullable().optional(),
    campus: EntityReferenceSchema.optional(),
    departmentId: z.string().uuid().nullable().optional(),
    department: EntityReferenceSchema.optional(),
    clubId: z.string().uuid().nullable().optional(),
    club: EntityReferenceSchema.optional(),
    eventType: z.nativeEnum(EventType).optional(),
    visibility: z.nativeEnum(EventVisibility).optional(),
    startTime: z.coerce.date().optional(),
    endTime: z.coerce.date().optional(),
    timezone: z.string().trim().min(1).max(50).optional(),
    maxCapacity: z.number().int().min(1).max(1_000_000).nullable().optional(),
  })
  .strict()
  .refine(
    (data) => {
      if (data.startTime && data.endTime) {
        return data.startTime < data.endTime;
      }
      return true;
    },
    { message: "Event start time must be before end time.", path: ["endTime"] },
  );

export const AddScheduleItemToolSchema = z
  .object({
    eventId: z.string().uuid().optional(),
    event: EntityReferenceSchema.optional(),
    title: z.string().min(1, "Title is required").max(200).trim(),
    description: z.string().max(2000).optional().nullable(),
    startTime: z.coerce.date(),
    endTime: z.coerce.date(),
    venueNotes: z.string().max(500).optional().nullable(),
    sequenceOrder: z.number().int().min(1).optional(),
  })
  .strict()
  .refine((data) => data.startTime < data.endTime, {
    message: "Schedule item start time must be before end time.",
    path: ["endTime"],
  });

export const AddEventSessionToolSchema = z
  .object({
    eventId: z.string().uuid().optional(),
    event: EntityReferenceSchema.optional(),
    title: z.string().min(1, "Session title is required").max(200).trim(),
    speakerDetails: z.array(SpeakerDetailSchema).max(50).optional().nullable(),
    startTime: z.coerce.date(),
    endTime: z.coerce.date(),
    capacity: z.number().int().positive().optional().nullable(),
    sessionType: z.string().max(100).optional().nullable(),
    status: z.nativeEnum(CommonStatus).default(CommonStatus.ACTIVE),
  })
  .strict()
  .refine((data) => data.startTime < data.endTime, {
    message: "Session start time must be before end time.",
    path: ["endTime"],
  });

export const AttachEventDocumentToolSchema = z
  .object({
    eventId: z.string().uuid().optional(),
    event: EntityReferenceSchema.optional(),
    fileId: z.string().uuid().optional().nullable(),
    documentUrl: z.string().url().max(1000).optional().nullable(),
    documentType: z.string().min(1).max(100).default("ATTACHMENT"),
    title: z.string().min(1, "Title is required").max(200).trim(),
    isPublic: z.boolean().default(false),
  })
  .strict()
  .refine((data) => Boolean(data.fileId || data.documentUrl), {
    message: "Either fileId or documentUrl must be provided.",
    path: ["fileId"],
  });

export const PublishEventToolSchema = z
  .object({
    eventId: z.string().uuid().optional(),
    event: EntityReferenceSchema.optional(),
    publicationNotes: z.string().trim().max(1000).optional(),
  })
  .strict();

export const CancelOrPostponeEventToolSchema = z
  .object({
    eventId: z.string().uuid().optional(),
    event: EntityReferenceSchema.optional(),
    action: z.enum(["CANCEL", "POSTPONE"]),
    reason: z.string().trim().min(3, "Reason must be at least 3 characters").max(500),
    newStartTime: z.coerce.date().optional(),
    newEndTime: z.coerce.date().optional(),
  })
  .strict()
  .refine(
    (data) => {
      if (data.action === "CANCEL" && (data.newStartTime || data.newEndTime)) {
        return false;
      }
      return true;
    },
    { message: "New dates cannot be provided when cancelling an event.", path: ["newStartTime"] },
  )
  .refine(
    (data) => {
      if (data.action === "POSTPONE") {
        if (!data.newStartTime || !data.newEndTime) return false;
        return data.newStartTime < data.newEndTime;
      }
      return true;
    },
    {
      message: "Postponing an event requires valid new start and end times (start < end).",
      path: ["newEndTime"],
    },
  );

// =============================================================
// NINE CANONICAL MODULE 03 EVENT MANAGEMENT TOOLS
// =============================================================

export const module03EventsTools: ToolDefinition[] = [
  // 1. search_events (T0 - event.read)
  {
    name: "search_events",
    specialist: "planner",
    description:
      "Search, browse, find, and filter university events, workshops, hackathons, and campus activities by keyword, status, category, club, campus, department, or date range.",
    zodInputSchema: SearchEventsToolSchema,
    canonicalInputSchema: EventSearchInputSchema,
    permissionCode: "event.read",
    riskTier: RiskTier.T0,
    scopeResolver: tenantScope,
    resolveInput: async (principal, input) => {
      const { campus, department, club, category, ...rest } = input;
      const campusId =
        campus || input.campusId
          ? (await resolveId(principal, "CAMPUS", campus ?? idReference(input.campusId!), "lookup")).id
          : undefined;

      const departmentId =
        department || input.departmentId
          ? (
              await resolveId(
                principal,
                "DEPARTMENT",
                department ?? idReference(input.departmentId!),
                "lookup",
                campusId ? { campus: idReference(campusId) } : undefined,
              )
            ).id
          : undefined;

      const clubId =
        club || input.clubId
          ? (await resolveId(principal, "CLUB", club ?? idReference(input.clubId!), "club")).id
          : undefined;

      const categoryId = category
        ? await resolveCategoryReference(principal, category)
        : input.categoryId;

      return {
        ...rest,
        ...(campusId ? { campusId } : {}),
        ...(departmentId ? { departmentId } : {}),
        ...(clubId ? { clubId } : {}),
        ...(categoryId ? { categoryId } : {}),
      };
    },
    execute: (principal, input): Promise<EventPage<EventSummaryDto>> =>
      EventService.searchEvents(principal, input),
  },

  // 2. get_event (T0 - event.read)
  {
    name: "get_event",
    specialist: "planner",
    description:
      "Get detailed information about a university event by UUID, slug, or title.",
    zodInputSchema: GetEventToolSchema,
    canonicalInputSchema: EventLookupInputSchema,
    permissionCode: "event.read",
    riskTier: RiskTier.T0,
    scopeResolver: tenantScope,
    resolveInput: async (principal, input, options) => {
      if (input.event) {
        if (input.event.kind === "id") return { id: input.event.id };
        if (input.event.kind === "slug") return { slug: input.event.slug };
        if (input.event.kind === "code") return { slug: input.event.code };
        return { title: input.event.name };
      }
      const directId = input.id ?? input.eventId;
      if (directId && isUuid(directId)) {
        return { id: directId };
      }
      if (input.slug) {
        return { slug: input.slug };
      }
      if (input.name) {
        return { name: input.name };
      }
      if (input.title) {
        return { title: input.title };
      }
      if (directId) {
        return { name: directId };
      }
      if (options?.conversationId) {
        const activeId = await resolveEventIdentifier(principal, {}, options);
        return { id: activeId };
      }
      return {};
    },
    execute: (principal, input): Promise<EventDetailDto> =>
      EventService.getEventBySlugOrName(principal, input),
  },

  // 2b. focus_event (T0 - event.read)
  {
    name: "focus_event",
    specialist: "planner",
    description:
      "Focus or select a specific university event as the active conversation context. Future questions, updates, and schedule management actions in this conversation will operate on this event.",
    zodInputSchema: FocusEventToolSchema,
    canonicalInputSchema: EventLookupInputSchema,
    permissionCode: "event.read",
    riskTier: RiskTier.T0,
    scopeResolver: tenantScope,
    resolveInput: async (principal, input, options) => {
      const targetId = await resolveEventIdentifier(
        principal,
        {
          id: input.id ?? input.eventId,
          slug: input.slug,
          name: input.name,
          title: input.title,
          event: input.event,
        },
        options,
      );
      return { id: targetId };
    },
    execute: (principal, input): Promise<EventDetailDto> =>
      EventService.getEventBySlugOrName(principal, input),
  },

  // 2c. clear_active_event (T0 - event.read)
  {
    name: "clear_active_event",
    specialist: "planner",
    description:
      "Clear or deselect the active event context from the current conversation thread.",
    zodInputSchema: ClearActiveEventToolSchema,
    permissionCode: "event.read",
    riskTier: RiskTier.T0,
    scopeResolver: tenantScope,
    execute: async (_principal, _input) => {
      return {
        cleared: true,
        message: "Active event context has been cleared from this conversation.",
      };
    },
  },

  // 3. create_event (T1 - event.create) -> strictly creates in DRAFT status
  {
    name: "create_event",
    specialist: "planner",
    description:
      "Create a new university event draft. Events are always created in DRAFT status. Requires event.create permission.",
    zodInputSchema: CreateEventToolSchema,
    canonicalInputSchema: CreateEventInputSchema,
    permissionCode: "event.create",
    riskTier: RiskTier.T1,
    scopeResolver: (input, principal) => ({
      targetUniversityId: principal.universityId,
      targetClubId: input.clubId ?? null,
    }),
    resolveInput: async (principal, input) => {
      const { campus, department, club, category, ...rest } = input;

      const campusId =
        campus || input.campusId
          ? (await resolveId(principal, "CAMPUS", campus ?? idReference(input.campusId!), "lookup")).id
          : (input.campusId ?? null);

      const departmentId =
        department || input.departmentId
          ? (
              await resolveId(
                principal,
                "DEPARTMENT",
                department ?? idReference(input.departmentId!),
                "lookup",
                campusId ? { campus: idReference(campusId) } : undefined,
              )
            ).id
          : (input.departmentId ?? null);

      const clubId =
        club || input.clubId
          ? (await resolveId(principal, "CLUB", club ?? idReference(input.clubId!), "club")).id
          : (input.clubId ?? null);

      const categoryId = category
        ? await resolveCategoryReference(principal, category)
        : input.categoryId;

      if (!categoryId) {
        throw new EventValidationError("Event category is required.");
      }

      return {
        ...rest,
        categoryId,
        campusId,
        departmentId,
        clubId,
      };
    },
    execute: (principal, input): Promise<EventDetailDto> =>
      EventService.createEvent(principal, input),
  },

  // 4. update_event (T1 - event.update)
  {
    name: "update_event",
    specialist: "planner",
    description:
      "Update an existing event's details, descriptions, or parameters subject to lifecycle state rules. Requires event.update permission.",
    zodInputSchema: UpdateEventToolSchema,
    canonicalInputSchema: UpdateEventInputSchema,
    permissionCode: "event.update",
    riskTier: RiskTier.T1,
    scopeResolver: (input, principal) => ({
      targetUniversityId: principal.universityId,
      targetEventId: input.id ?? input.eventId,
    }),
    resolveInput: async (principal, input, options) => {
      const { campus, department, club, category, event, eventId, id, ...rest } = input;

      const targetId = await resolveEventIdentifier(
        principal,
        {
          id,
          eventId,
          event,
        },
        options,
      );

      const campusId =
        campus || input.campusId
          ? (await resolveId(principal, "CAMPUS", campus ?? idReference(input.campusId!), "lookup")).id
          : input.campusId;

      const departmentId =
        department || input.departmentId
          ? (
              await resolveId(
                principal,
                "DEPARTMENT",
                department ?? idReference(input.departmentId!),
                "lookup",
                campusId ? { campus: idReference(campusId) } : undefined,
              )
            ).id
          : input.departmentId;

      const clubId =
        club || input.clubId
          ? (await resolveId(principal, "CLUB", club ?? idReference(input.clubId!), "club")).id
          : input.clubId;

      const categoryId = category
        ? await resolveCategoryReference(principal, category)
        : input.categoryId;

      return {
        ...rest,
        id: targetId,
        ...(campusId !== undefined ? { campusId } : {}),
        ...(departmentId !== undefined ? { departmentId } : {}),
        ...(clubId !== undefined ? { clubId } : {}),
        ...(categoryId !== undefined ? { categoryId } : {}),
      };
    },
    execute: (principal, input): Promise<EventDetailDto> =>
      EventService.updateEvent(principal, input),
  },

  // 5. add_schedule_item (T1 - event.update)
  {
    name: "add_schedule_item",
    specialist: "planner",
    description:
      "Add a schedule or agenda item to an event. Must fall within event date boundaries. Requires event.update permission.",
    zodInputSchema: AddScheduleItemToolSchema,
    canonicalInputSchema: CreateScheduleItemInputSchema,
    permissionCode: "event.update",
    riskTier: RiskTier.T1,
    scopeResolver: (input, principal) => ({
      targetUniversityId: principal.universityId,
      targetEventId: input.eventId,
    }),
    resolveInput: async (principal, input, options) => {
      const eventId = await resolveEventIdentifier(
        principal,
        {
          eventId: input.eventId,
          event: input.event,
        },
        options,
      );
      const { event, ...rest } = input;
      return { ...rest, eventId };
    },
    execute: (principal, input): Promise<EventScheduleItemDto> =>
      EventScheduleService.addScheduleItem(principal, input),
  },

  // 6. add_event_session (T1 - event.update)
  {
    name: "add_event_session",
    specialist: "planner",
    description:
      "Add a dedicated session with speakers and capacity limits to an event. Requires event.update permission.",
    zodInputSchema: AddEventSessionToolSchema,
    canonicalInputSchema: CreateEventSessionInputSchema,
    permissionCode: "event.update",
    riskTier: RiskTier.T1,
    scopeResolver: (input, principal) => ({
      targetUniversityId: principal.universityId,
      targetEventId: input.eventId,
    }),
    resolveInput: async (principal, input, options) => {
      const eventId = await resolveEventIdentifier(
        principal,
        {
          eventId: input.eventId,
          event: input.event,
        },
        options,
      );
      const { event, ...rest } = input;
      return { ...rest, eventId };
    },
    execute: (principal, input): Promise<EventSessionDto> =>
      EventScheduleService.addEventSession(principal, input),
  },

  // 7. attach_event_document (T1 - event.update)
  {
    name: "attach_event_document",
    specialist: "planner",
    description:
      "Attach an internal file or external document link to an event. Requires event.update permission.",
    zodInputSchema: AttachEventDocumentToolSchema,
    canonicalInputSchema: AttachEventDocumentInputSchema,
    permissionCode: "event.update",
    riskTier: RiskTier.T1,
    scopeResolver: (input, principal) => ({
      targetUniversityId: principal.universityId,
      targetEventId: input.eventId,
    }),
    resolveInput: async (principal, input, options) => {
      const eventId = await resolveEventIdentifier(
        principal,
        {
          eventId: input.eventId,
          event: input.event,
        },
        options,
      );
      const { event, ...rest } = input;
      return { ...rest, eventId };
    },
    execute: (principal, input): Promise<EventDocumentDto> =>
      EventScheduleService.attachEventDocument(principal, input),
  },

  // 8. publish_event (T2 - event.publish) -> APPROVED to PUBLISHED (Human Confirmation Gated)
  {
    name: "publish_event",
    specialist: "planner",
    description:
      "Publish an APPROVED event to make it visible. Tier 2 operation requiring human confirmation. Only APPROVED events can be published.",
    zodInputSchema: PublishEventToolSchema,
    canonicalInputSchema: PublishEventInputSchema,
    permissionCode: "event.publish",
    riskTier: RiskTier.T2,
    scopeResolver: (input, principal) => ({
      targetUniversityId: principal.universityId,
      targetEventId: input.eventId,
    }),
    resolveInput: async (principal, input, options) => {
      const eventId = await resolveEventIdentifier(
        principal,
        {
          eventId: input.eventId,
          event: input.event,
        },
        options,
      );
      return {
        eventId,
        ...(input.publicationNotes ? { publicationNotes: input.publicationNotes } : {}),
      };
    },
    beforeConfirmation: async (principal, input) => {
      const event = await EventService.getEventBySlugOrName(principal, input.eventId);
      EventService.assertEventUpdateAuthority(event, principal);
      if (event.status !== EventStatus.APPROVED) {
        throw new EventValidationError(
          `Cannot publish event in status '${event.status}'. Only APPROVED events can be published.`,
        );
      }
    },
    summaryBuilder: (input) => ({
      title: "Confirm Event Publication",
      description: "Publish approved event to the university community.",
      details: {
        eventId: input.eventId,
        publicationNotes: input.publicationNotes ?? null,
      },
    }),
    execute: (
      principal,
      input,
      tx: Prisma.TransactionClient | undefined,
      context,
    ): Promise<EventDetailDto> => {
      if (!context?.confirmationId) {
        throw new Error("A server-confirmed event publication is required.");
      }
      return EventService.publishEvent(principal, input, {
        confirmationId: context.confirmationId,
        tx,
      });
    },
  },

  // 9. cancel_or_postpone_event (T3 - event.cancel) -> High Risk Human Confirmation Gated
  {
    name: "cancel_or_postpone_event",
    specialist: "planner",
    description:
      "Cancel or postpone an event. High-risk Tier 3 operation requiring human confirmation. Never permanently deletes event records.",
    zodInputSchema: CancelOrPostponeEventToolSchema,
    canonicalInputSchema: CancelOrPostponeEventInputSchema,
    permissionCode: "event.cancel",
    riskTier: RiskTier.T3,
    scopeResolver: (input, principal) => ({
      targetUniversityId: principal.universityId,
      targetEventId: input.eventId,
    }),
    resolveInput: async (principal, input, options) => {
      const eventId = await resolveEventIdentifier(
        principal,
        {
          eventId: input.eventId,
          event: input.event,
        },
        options,
      );
      return {
        eventId,
        action: input.action,
        reason: input.reason,
        ...(input.newStartTime
          ? {
              newStartTime:
                input.newStartTime instanceof Date
                  ? input.newStartTime.toISOString()
                  : input.newStartTime,
            }
          : {}),
        ...(input.newEndTime
          ? {
              newEndTime:
                input.newEndTime instanceof Date
                  ? input.newEndTime.toISOString()
                  : input.newEndTime,
            }
          : {}),
      };
    },
    beforeConfirmation: async (principal, input) => {
      const event = await EventService.getEventBySlugOrName(principal, input.eventId);
      EventService.assertEventUpdateAuthority(event, principal);
      if (event.status === EventStatus.CANCELLED || event.status === EventStatus.COMPLETED) {
        throw new EventValidationError(
          `Cannot ${input.action.toLowerCase()} event in terminal status '${event.status}'.`,
        );
      }
    },
    summaryBuilder: (input) => ({
      title:
        input.action === "CANCEL"
          ? "Confirm Event Cancellation"
          : "Confirm Event Postponement",
      description:
        input.action === "CANCEL"
          ? "Permanently cancel this event. This action cannot be reversed."
          : "Postpone event and update schedule boundaries.",
      details: {
        eventId: input.eventId,
        action: input.action,
        reason: input.reason,
        newStartTime: input.newStartTime ? input.newStartTime.toISOString() : null,
        newEndTime: input.newEndTime ? input.newEndTime.toISOString() : null,
      },
      requiresApprovalFromRole: "event.cancel",
    }),
    execute: (
      principal,
      input,
      tx: Prisma.TransactionClient | undefined,
      context,
    ): Promise<EventDetailDto> => {
      if (!context?.confirmationId) {
        throw new Error("A server-confirmed cancellation or postponement is required.");
      }
      return EventService.cancelOrPostponeEvent(principal, input, {
        confirmationId: context.confirmationId,
        tx,
      });
    },
  },
];

export function registerModule03EventsTools(registry: ToolRegistry = toolRegistry): void {
  for (const tool of module03EventsTools) {
    if (!registry.has(tool.name)) registry.register(tool);
  }
}

registerModule03EventsTools();
