# Appendix D. API declaration and contract evidence inventory

Inventory uses TypeScript AST call expressions and verified server mounts. A declaration is not automatically a reachable endpoint. Aliases are shown explicitly. Unresolved or unmounted declarations remain labeled. The JSON retains complete route declaration text for contract review; this reference lists exact validation symbols, handler calls, middleware and explicit status codes without inventing schemas. Inherited middleware and helper-produced errors require the referenced source.
## API-001: GET /events

Source: `apps/api/src/modules/00-public/public.routes.ts:59-80`. Receiver: `publicRouter`; factory: ``.

Mounted paths: `/api/public/events`; `/api/v1/public/events`.

Authentication evidence: inspect enclosing middleware; not inferred public. Middleware: none inline.

Validation symbols: EventSearchQuerySchema. Domain calls: PublicService.searchPublicEvents. Explicit status literals: 400, 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-002: GET /events/:eventSlugOrId

Source: `apps/api/src/modules/00-public/public.routes.ts:86-119`. Receiver: `publicRouter`; factory: ``.

Mounted paths: `/api/public/events/:eventSlugOrId`; `/api/v1/public/events/:eventSlugOrId`.

Authentication evidence: inspect enclosing middleware; not inferred public. Middleware: none inline.

Validation symbols: none directly extracted; inspect helper/service. Domain calls: PublicService.getPublicEvent. Explicit status literals: 400, 200, 404.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-003: GET /universities

Source: `apps/api/src/modules/00-public/public.routes.ts:125-146`. Receiver: `publicRouter`; factory: ``.

Mounted paths: `/api/public/universities`; `/api/v1/public/universities`.

Authentication evidence: inspect enclosing middleware; not inferred public. Middleware: none inline.

Validation symbols: UniversitySearchQuerySchema. Domain calls: PublicService.listPublicUniversities. Explicit status literals: 400, 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-004: GET /universities/:slug

Source: `apps/api/src/modules/00-public/public.routes.ts:152-182`. Receiver: `publicRouter`; factory: ``.

Mounted paths: `/api/public/universities/:slug`; `/api/v1/public/universities/:slug`.

Authentication evidence: inspect enclosing middleware; not inferred public. Middleware: none inline.

Validation symbols: none directly extracted; inspect helper/service. Domain calls: PublicService.getPublicUniversityProfile. Explicit status literals: 400, 200, 404.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-005: GET /universities/:universitySlug/events/:eventSlug

Source: `apps/api/src/modules/00-public/public.routes.ts:188-223`. Receiver: `publicRouter`; factory: ``.

Mounted paths: `/api/public/universities/:universitySlug/events/:eventSlug`; `/api/v1/public/universities/:universitySlug/events/:eventSlug`.

Authentication evidence: inspect enclosing middleware; not inferred public. Middleware: none inline.

Validation symbols: none directly extracted; inspect helper/service. Domain calls: PublicService.getPublicEvent. Explicit status literals: 400, 200, 404.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-006: GET /categories

Source: `apps/api/src/modules/00-public/public.routes.ts:229-239`. Receiver: `publicRouter`; factory: ``.

Mounted paths: `/api/public/categories`; `/api/v1/public/categories`.

Authentication evidence: inspect enclosing middleware; not inferred public. Middleware: none inline.

Validation symbols: none directly extracted; inspect helper/service. Domain calls: PublicService.listPublicCategories. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-007: GET /featured

Source: `apps/api/src/modules/00-public/public.routes.ts:245-256`. Receiver: `publicRouter`; factory: ``.

Mounted paths: `/api/public/featured`; `/api/v1/public/featured`.

Authentication evidence: inspect enclosing middleware; not inferred public. Middleware: none inline.

Validation symbols: none directly extracted; inspect helper/service. Domain calls: PublicService.getFeaturedEvents. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-008: POST /login

Source: `apps/api/src/modules/01-identity/auth.routes.ts:129-152`. Receiver: `router`; factory: `createAuthRoutes`.

Mounted paths: `/api/auth/login`; `/api/v1/auth/login`.

Authentication evidence: inspect enclosing middleware; not inferred public. Middleware: none inline.

Validation symbols: LoginInputSchema. Domain calls: AuthService.loginWithPassword, AuthService.attachSessionCookie. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-009: POST /otp/request

Source: `apps/api/src/modules/01-identity/auth.routes.ts:158-180`. Receiver: `router`; factory: `createAuthRoutes`.

Mounted paths: `/api/auth/otp/request`; `/api/v1/auth/otp/request`.

Authentication evidence: inspect enclosing middleware; not inferred public. Middleware: none inline.

Validation symbols: RequestOtpInputSchema. Domain calls: AuthService.requestOtp. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-010: POST /otp/verify

Source: `apps/api/src/modules/01-identity/auth.routes.ts:186-213`. Receiver: `router`; factory: `createAuthRoutes`.

Mounted paths: `/api/auth/otp/verify`; `/api/v1/auth/otp/verify`.

Authentication evidence: inspect enclosing middleware; not inferred public. Middleware: none inline.

Validation symbols: VerifyOtpInputSchema. Domain calls: AuthService.verifyOtp, AuthService.attachSessionCookie. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-011: POST /logout

Source: `apps/api/src/modules/01-identity/auth.routes.ts:220-235`. Receiver: `router`; factory: `createAuthRoutes`.

Mounted paths: `/api/auth/logout`; `/api/v1/auth/logout`.

Authentication evidence: inspect enclosing middleware; not inferred public. Middleware: none inline.

Validation symbols: none directly extracted; inspect helper/service. Domain calls: AuthService.logout, AuthService.clearSessionCookie. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-012: GET /me

Source: `apps/api/src/modules/01-identity/auth.routes.ts:241-297`. Receiver: `router`; factory: `createAuthRoutes`.

Mounted paths: `/api/auth/me`; `/api/v1/auth/me`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-013: POST /switch-membership

Source: `apps/api/src/modules/01-identity/auth.routes.ts:304-340`. Receiver: `router`; factory: `createAuthRoutes`.

Mounted paths: `/api/auth/switch-membership`; `/api/v1/auth/switch-membership`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: SwitchMembershipInputSchema. Domain calls: IdentityResolver.authMiddleware, AuthService.switchActiveMembership, AuthService.attachSessionCookie. Explicit status literals: 401, 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-014: POST /switch-university

Source: `apps/api/src/modules/01-identity/auth.routes.ts:346-382`. Receiver: `router`; factory: `createAuthRoutes`.

Mounted paths: `/api/auth/switch-university`; `/api/v1/auth/switch-university`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: SwitchUniversityInputSchema. Domain calls: IdentityResolver.authMiddleware, AuthService.switchActiveUniversity, AuthService.attachSessionCookie. Explicit status literals: 401, 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-015: POST /magic-link/request

Source: `apps/api/src/modules/01-identity/auth.routes.ts:388-412`. Receiver: `router`; factory: `createAuthRoutes`.

Mounted paths: `/api/auth/magic-link/request`; `/api/v1/auth/magic-link/request`.

Authentication evidence: inspect enclosing middleware; not inferred public. Middleware: none inline.

Validation symbols: RequestMagicLinkInputSchema. Domain calls: AuthService.requestMagicLink. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-016: GET /magic-link/verify

Source: `apps/api/src/modules/01-identity/auth.routes.ts:455-455`. Receiver: `router`; factory: `createAuthRoutes`.

Mounted paths: `/api/auth/magic-link/verify`; `/api/v1/auth/magic-link/verify`.

Authentication evidence: inspect enclosing middleware; not inferred public. Middleware: none inline.

Validation symbols: none directly extracted; inspect helper/service. Domain calls: handler/helper or direct operation; inspect source. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-017: POST /magic-link/verify

Source: `apps/api/src/modules/01-identity/auth.routes.ts:456-456`. Receiver: `router`; factory: `createAuthRoutes`.

Mounted paths: `/api/auth/magic-link/verify`; `/api/v1/auth/magic-link/verify`.

Authentication evidence: inspect enclosing middleware; not inferred public. Middleware: none inline.

Validation symbols: none directly extracted; inspect helper/service. Domain calls: handler/helper or direct operation; inspect source. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-018: PATCH /profile

Source: `apps/api/src/modules/01-identity/auth.routes.ts:462-481`. Receiver: `router`; factory: `createAuthRoutes`.

Mounted paths: `/api/auth/profile`; `/api/v1/auth/profile`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: UpdateProfileInputSchema. Domain calls: IdentityResolver.authMiddleware, AuthService.updateUserProfile. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-019: POST /change-password

Source: `apps/api/src/modules/01-identity/auth.routes.ts:487-509`. Receiver: `router`; factory: `createAuthRoutes`.

Mounted paths: `/api/auth/change-password`; `/api/v1/auth/change-password`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: ChangePasswordInputSchema. Domain calls: IdentityResolver.authMiddleware, AuthService.changePassword. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-020: GET /

Source: `apps/api/src/modules/03-events/calendar.routes.ts:64-76`. Receiver: `calendarRouter`; factory: ``.

Mounted paths: `/api/calendar`; `/api/v1/calendar`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, CalendarService.getCalendarEntries. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-021: GET /agenda

Source: `apps/api/src/modules/03-events/calendar.routes.ts:82-94`. Receiver: `calendarRouter`; factory: ``.

Mounted paths: `/api/calendar/agenda`; `/api/v1/calendar/agenda`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, CalendarService.getAgenda. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-022: GET /conflicts

Source: `apps/api/src/modules/03-events/calendar.routes.ts:100-112`. Receiver: `calendarRouter`; factory: ``.

Mounted paths: `/api/calendar/conflicts`; `/api/v1/calendar/conflicts`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, CalendarService.checkDateConflicts. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-023: POST /conflicts

Source: `apps/api/src/modules/03-events/calendar.routes.ts:118-130`. Receiver: `calendarRouter`; factory: ``.

Mounted paths: `/api/calendar/conflicts`; `/api/v1/calendar/conflicts`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, CalendarService.checkDateConflicts. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-024: GET /

Source: `apps/api/src/modules/03-events/calendar.routes.ts:140-153`. Receiver: `academicCalendarRouter`; factory: ``.

Mounted paths: `/api/academic-calendar`; `/api/v1/academic-calendar`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, CalendarService.getAcademicCalendar. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-025: POST /

Source: `apps/api/src/modules/03-events/calendar.routes.ts:159-172`. Receiver: `academicCalendarRouter`; factory: ``.

Mounted paths: `/api/academic-calendar`; `/api/v1/academic-calendar`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, CalendarService.createAcademicEvent. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-026: PATCH /:id

Source: `apps/api/src/modules/03-events/calendar.routes.ts:178-196`. Receiver: `academicCalendarRouter`; factory: ``.

Mounted paths: `/api/academic-calendar/:id`; `/api/v1/academic-calendar/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, CalendarService.updateAcademicEvent. Explicit status literals: 400.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-027: DELETE /:id

Source: `apps/api/src/modules/03-events/calendar.routes.ts:202-220`. Receiver: `academicCalendarRouter`; factory: ``.

Mounted paths: `/api/academic-calendar/:id`; `/api/v1/academic-calendar/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, CalendarService.deleteAcademicEvent. Explicit status literals: 400.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-028: GET /

Source: `apps/api/src/modules/03-events/event.routes.ts:157-191`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events`; `/api/v1/events`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: QueryEventsSchema. Domain calls: IdentityResolver.authMiddleware, EventService.searchEvents. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-029: GET /categories

Source: `apps/api/src/modules/03-events/event.routes.ts:197-209`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/categories`; `/api/v1/events/categories`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventService.listCategories. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-030: GET /reference/metadata

Source: `apps/api/src/modules/03-events/event.routes.ts:215-254`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/reference/metadata`; `/api/v1/events/reference/metadata`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventService.listCategories, OrganizationRoleService.listClubs, UniversityIdentityService.listMyMemberships. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-031: POST /

Source: `apps/api/src/modules/03-events/event.routes.ts:260-278`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events`; `/api/v1/events`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: CreateEventBodySchema. Domain calls: IdentityResolver.authMiddleware, EventService.createEvent. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-032: GET /:id

Source: `apps/api/src/modules/03-events/event.routes.ts:284-301`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id`; `/api/v1/events/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-033: PATCH /:id

Source: `apps/api/src/modules/03-events/event.routes.ts:307-329`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id`; `/api/v1/events/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: UpdateEventBodySchema. Domain calls: IdentityResolver.authMiddleware, EventService.updateEvent. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-034: GET /:id/schedule

Source: `apps/api/src/modules/03-events/event.routes.ts:339-352`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id/schedule`; `/api/v1/events/:id/schedule`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName, EventScheduleService.listScheduleItems. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-035: POST /:id/schedule

Source: `apps/api/src/modules/03-events/event.routes.ts:358-376`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id/schedule`; `/api/v1/events/:id/schedule`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: CreateScheduleItemBodySchema. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName, EventScheduleService.addScheduleItem. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-036: PATCH /:id/schedule/:itemId

Source: `apps/api/src/modules/03-events/event.routes.ts:382-401`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id/schedule/:itemId`; `/api/v1/events/:id/schedule/:itemId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: UpdateScheduleItemBodySchema. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName, EventScheduleService.updateScheduleItem. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-037: DELETE /:id/schedule/:itemId

Source: `apps/api/src/modules/03-events/event.routes.ts:407-421`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id/schedule/:itemId`; `/api/v1/events/:id/schedule/:itemId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName, EventScheduleService.removeScheduleItem. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-038: POST /:id/schedule/reorder

Source: `apps/api/src/modules/03-events/event.routes.ts:427-445`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id/schedule/reorder`; `/api/v1/events/:id/schedule/reorder`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: ReorderScheduleItemsBodySchema. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName, EventScheduleService.reorderScheduleItems. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-039: GET /:id/sessions

Source: `apps/api/src/modules/03-events/event.routes.ts:455-468`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id/sessions`; `/api/v1/events/:id/sessions`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName, EventScheduleService.listEventSessions. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-040: POST /:id/sessions

Source: `apps/api/src/modules/03-events/event.routes.ts:474-492`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id/sessions`; `/api/v1/events/:id/sessions`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: CreateEventSessionBodySchema. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName, EventScheduleService.addEventSession. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-041: PATCH /:id/sessions/:sessionId

Source: `apps/api/src/modules/03-events/event.routes.ts:498-517`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id/sessions/:sessionId`; `/api/v1/events/:id/sessions/:sessionId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: UpdateEventSessionBodySchema. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName, EventScheduleService.updateEventSession. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-042: DELETE /:id/sessions/:sessionId

Source: `apps/api/src/modules/03-events/event.routes.ts:523-537`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id/sessions/:sessionId`; `/api/v1/events/:id/sessions/:sessionId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName, EventScheduleService.removeEventSession. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-043: GET /:id/dependencies

Source: `apps/api/src/modules/03-events/event.routes.ts:547-560`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id/dependencies`; `/api/v1/events/:id/dependencies`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName, EventScheduleService.listEventDependencies. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-044: POST /:id/dependencies

Source: `apps/api/src/modules/03-events/event.routes.ts:566-584`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id/dependencies`; `/api/v1/events/:id/dependencies`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: CreateEventDependencyBodySchema. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName, EventScheduleService.addEventDependency. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-045: DELETE /:id/dependencies/:dependencyId

Source: `apps/api/src/modules/03-events/event.routes.ts:590-608`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id/dependencies/:dependencyId`; `/api/v1/events/:id/dependencies/:dependencyId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName, EventScheduleService.removeEventDependency. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-046: GET /:id/conflicts

Source: `apps/api/src/modules/03-events/event.routes.ts:614-627`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id/conflicts`; `/api/v1/events/:id/conflicts`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName, EventScheduleService.checkScheduleConflicts. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-047: GET /:id/proposal

Source: `apps/api/src/modules/03-events/event.routes.ts:637-650`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id/proposal`; `/api/v1/events/:id/proposal`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName, EventProposalService.getProposalByEvent. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-048: POST /:id/proposals

Source: `apps/api/src/modules/03-events/event.routes.ts:656-675`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id/proposals`; `/api/v1/events/:id/proposals`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: CreateProposalInputSchema. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName, EventProposalService.createProposal. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-049: GET /:id/documents

Source: `apps/api/src/modules/03-events/event.routes.ts:693-706`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id/documents`; `/api/v1/events/:id/documents`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName, EventScheduleService.listEventDocuments. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-050: POST /:id/documents

Source: `apps/api/src/modules/03-events/event.routes.ts:712-731`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id/documents`; `/api/v1/events/:id/documents`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: EventDocumentBodySchema. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName, EventScheduleService.attachEventDocument. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-051: DELETE /:id/documents/:documentId

Source: `apps/api/src/modules/03-events/event.routes.ts:737-755`. Receiver: `eventRouter`; factory: ``.

Mounted paths: `/api/events/:id/documents/:documentId`; `/api/v1/events/:id/documents/:documentId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventService.getEventBySlugOrName, EventScheduleService.detachEventDocument. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-052: GET /

Source: `apps/api/src/modules/03-events/proposal.routes.ts:27-49`. Receiver: `proposalRouter`; factory: ``.

Mounted paths: `/api/proposals`; `/api/v1/proposals`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: ProposalSearchFiltersSchema. Domain calls: IdentityResolver.authMiddleware, EventProposalService.listAllProposals. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-053: POST /

Source: `apps/api/src/modules/03-events/proposal.routes.ts:59-73`. Receiver: `proposalRouter`; factory: ``.

Mounted paths: `/api/proposals`; `/api/v1/proposals`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: CreateProposalInputSchema. Domain calls: IdentityResolver.authMiddleware, EventProposalService.createProposal. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-054: GET /:id

Source: `apps/api/src/modules/03-events/proposal.routes.ts:83-108`. Receiver: `proposalRouter`; factory: ``.

Mounted paths: `/api/proposals/:id`; `/api/v1/proposals/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventProposalService.getProposal, EventService.getEventBySlugOrName. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-055: PATCH /:id

Source: `apps/api/src/modules/03-events/proposal.routes.ts:118-137`. Receiver: `proposalRouter`; factory: ``.

Mounted paths: `/api/proposals/:id`; `/api/v1/proposals/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: UpdateProposalInputSchema. Domain calls: IdentityResolver.authMiddleware, EventProposalService.updateProposal. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-056: GET /:id/versions

Source: `apps/api/src/modules/03-events/proposal.routes.ts:147-162`. Receiver: `proposalRouter`; factory: ``.

Mounted paths: `/api/proposals/:id/versions`; `/api/v1/proposals/:id/versions`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: ProposalPaginationSchema. Domain calls: IdentityResolver.authMiddleware, EventProposalService.listProposalVersions. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-057: GET /:id/versions/:version

Source: `apps/api/src/modules/03-events/proposal.routes.ts:168-183`. Receiver: `proposalRouter`; factory: ``.

Mounted paths: `/api/proposals/:id/versions/:version`; `/api/v1/proposals/:id/versions/:version`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventProposalService.getProposalVersion. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-058: GET /:id/comments

Source: `apps/api/src/modules/03-events/proposal.routes.ts:193-208`. Receiver: `proposalRouter`; factory: ``.

Mounted paths: `/api/proposals/:id/comments`; `/api/v1/proposals/:id/comments`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: ProposalPaginationSchema. Domain calls: IdentityResolver.authMiddleware, EventProposalService.listProposalComments. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-059: POST /:id/comments

Source: `apps/api/src/modules/03-events/proposal.routes.ts:214-233`. Receiver: `proposalRouter`; factory: ``.

Mounted paths: `/api/proposals/:id/comments`; `/api/v1/proposals/:id/comments`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: AddProposalCommentInputSchema. Domain calls: IdentityResolver.authMiddleware, EventProposalService.addProposalComment. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-060: GET /:id/readiness

Source: `apps/api/src/modules/03-events/proposal.routes.ts:243-256`. Receiver: `proposalRouter`; factory: ``.

Mounted paths: `/api/proposals/:id/readiness`; `/api/v1/proposals/:id/readiness`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventProposalService.evaluateProposalReadiness. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-061: GET /:id/approval-status

Source: `apps/api/src/modules/03-events/proposal.routes.ts:262-275`. Receiver: `proposalRouter`; factory: ``.

Mounted paths: `/api/proposals/:id/approval-status`; `/api/v1/proposals/:id/approval-status`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ApprovalWorkflowService.getProposalApprovalTimeline. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-062: POST /:id/submit

Source: `apps/api/src/modules/03-events/proposal.routes.ts:281-300`. Receiver: `proposalRouter`; factory: ``.

Mounted paths: `/api/proposals/:id/submit`; `/api/v1/proposals/:id/submit`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventProposalService.submitProposal. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-063: GET /:id/documents

Source: `apps/api/src/modules/03-events/proposal.routes.ts:318-332`. Receiver: `proposalRouter`; factory: ``.

Mounted paths: `/api/proposals/:id/documents`; `/api/v1/proposals/:id/documents`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventProposalService.getProposal, EventScheduleService.listEventDocuments. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-064: POST /:id/documents

Source: `apps/api/src/modules/03-events/proposal.routes.ts:338-358`. Receiver: `proposalRouter`; factory: ``.

Mounted paths: `/api/proposals/:id/documents`; `/api/v1/proposals/:id/documents`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: CreateProposalDocumentBodySchema. Domain calls: IdentityResolver.authMiddleware, EventProposalService.getProposal, EventScheduleService.attachEventDocument. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-065: DELETE /:id/documents/:documentId

Source: `apps/api/src/modules/03-events/proposal.routes.ts:364-381`. Receiver: `proposalRouter`; factory: ``.

Mounted paths: `/api/proposals/:id/documents/:documentId`; `/api/v1/proposals/:id/documents/:documentId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventProposalService.getProposal, EventScheduleService.detachEventDocument. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-066: GET /

Source: `apps/api/src/modules/04-dashboard/dashboard.routes.ts:12-30`. Receiver: `router`; factory: `createDashboardRoutes`.

Mounted paths: `/api/dashboard`; `/api/v1/dashboard`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, DashboardService.getDashboardData. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-067: GET /inbox

Source: `apps/api/src/modules/04-governance/governance.routes.ts:49-63`. Receiver: `governanceRouter`; factory: ``.

Mounted paths: `/api/approvals/inbox`; `/api/v1/approvals/inbox`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: InboxQuerySchema. Domain calls: IdentityResolver.authMiddleware, ApprovalWorkflowService.listInbox. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-068: GET /requests/:requestId

Source: `apps/api/src/modules/04-governance/governance.routes.ts:69-87`. Receiver: `governanceRouter`; factory: ``.

Mounted paths: `/api/approvals/requests/:requestId`; `/api/v1/approvals/requests/:requestId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ApprovalWorkflowService.getRequestDetail. Explicit status literals: 404.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-069: POST /steps/:stepId/decide

Source: `apps/api/src/modules/04-governance/governance.routes.ts:93-132`. Receiver: `governanceRouter`; factory: ``.

Mounted paths: `/api/approvals/steps/:stepId/decide`; `/api/v1/approvals/steps/:stepId/decide`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: DecideApprovalStepSchema. Domain calls: IdentityResolver.authMiddleware, ApprovalWorkflowService.recordDecision. Explicit status literals: 403, 409, 404, 400.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-070: GET /policies

Source: `apps/api/src/modules/04-governance/governance.routes.ts:142-157`. Receiver: `governanceRouter`; factory: ``.

Mounted paths: `/api/approvals/policies`; `/api/v1/approvals/policies`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ApprovalPolicyService.listPolicies. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-071: GET /policies/:policyId

Source: `apps/api/src/modules/04-governance/governance.routes.ts:163-181`. Receiver: `governanceRouter`; factory: ``.

Mounted paths: `/api/approvals/policies/:policyId`; `/api/v1/approvals/policies/:policyId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ApprovalPolicyService.getPolicy. Explicit status literals: 404.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-072: POST /policies

Source: `apps/api/src/modules/04-governance/governance.routes.ts:187-206`. Receiver: `governanceRouter`; factory: ``.

Mounted paths: `/api/approvals/policies`; `/api/v1/approvals/policies`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: CreateApprovalPolicyInputSchema. Domain calls: IdentityResolver.authMiddleware, ApprovalPolicyService.createPolicy. Explicit status literals: 201, 400.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-073: PATCH /policies/:policyId

Source: `apps/api/src/modules/04-governance/governance.routes.ts:212-232`. Receiver: `governanceRouter`; factory: ``.

Mounted paths: `/api/approvals/policies/:policyId`; `/api/v1/approvals/policies/:policyId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: UpdateApprovalPolicyInputSchema. Domain calls: IdentityResolver.authMiddleware, ApprovalPolicyService.updatePolicy. Explicit status literals: 400.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-074: GET /delegations

Source: `apps/api/src/modules/04-governance/governance.routes.ts:242-259`. Receiver: `governanceRouter`; factory: ``.

Mounted paths: `/api/approvals/delegations`; `/api/v1/approvals/delegations`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ApprovalDelegationService.listDelegations. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-075: POST /delegations

Source: `apps/api/src/modules/04-governance/governance.routes.ts:265-284`. Receiver: `governanceRouter`; factory: ``.

Mounted paths: `/api/approvals/delegations`; `/api/v1/approvals/delegations`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: CreateApprovalDelegationInputSchema. Domain calls: IdentityResolver.authMiddleware, ApprovalDelegationService.createDelegation. Explicit status literals: 201, 400.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-076: DELETE /delegations/:id

Source: `apps/api/src/modules/04-governance/governance.routes.ts:290-309`. Receiver: `governanceRouter`; factory: ``.

Mounted paths: `/api/approvals/delegations/:id`; `/api/v1/approvals/delegations/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ApprovalDelegationService.revokeDelegation. Explicit status literals: 400.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-077: GET /proposals/:id/timeline

Source: `apps/api/src/modules/04-governance/governance.routes.ts:319-337`. Receiver: `governanceRouter`; factory: ``.

Mounted paths: `/api/approvals/proposals/:id/timeline`; `/api/v1/approvals/proposals/:id/timeline`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ApprovalWorkflowService.getProposalApprovalTimeline. Explicit status literals: 404.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-078: POST /escalate

Source: `apps/api/src/modules/04-governance/governance.routes.ts:343-356`. Receiver: `governanceRouter`; factory: ``.

Mounted paths: `/api/approvals/escalate`; `/api/v1/approvals/escalate`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ApprovalEscalationService.checkAndEscalateOverdue. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-079: GET /my-tasks

Source: `apps/api/src/modules/05-teams/task.routes.ts:62-83`. Receiver: `taskRouter`; factory: ``.

Mounted paths: `/api/my-tasks`; `/api/v1/my-tasks`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, TaskService.listMyTasks. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-080: GET /events/:eventId/tasks

Source: `apps/api/src/modules/05-teams/task.routes.ts:88-120`. Receiver: `taskRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/tasks`; `/api/v1/events/:eventId/tasks`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, TaskService.listEventTasks. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-081: POST /events/:eventId/tasks

Source: `apps/api/src/modules/05-teams/task.routes.ts:125-141`. Receiver: `taskRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/tasks`; `/api/v1/events/:eventId/tasks`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, TaskCreateInputSchema. Domain calls: IdentityResolver.authMiddleware, TaskService.createTask. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-082: GET /events/:eventId/task-stats

Source: `apps/api/src/modules/05-teams/task.routes.ts:146-160`. Receiver: `taskRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/task-stats`; `/api/v1/events/:eventId/task-stats`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, TaskService.getEventTaskStats. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-083: GET /events/:eventId/teams/:teamId/tasks

Source: `apps/api/src/modules/05-teams/task.routes.ts:165-180`. Receiver: `taskRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/teams/:teamId/tasks`; `/api/v1/events/:eventId/teams/:teamId/tasks`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid, Uuid. Domain calls: IdentityResolver.authMiddleware, TaskService.listTeamTasks. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-084: GET /events/:eventId/tasks/:taskId

Source: `apps/api/src/modules/05-teams/task.routes.ts:185-200`. Receiver: `taskRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/tasks/:taskId`; `/api/v1/events/:eventId/tasks/:taskId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid, Uuid. Domain calls: IdentityResolver.authMiddleware, TaskService.getTask. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-085: PATCH /events/:eventId/tasks/:taskId

Source: `apps/api/src/modules/05-teams/task.routes.ts:205-222`. Receiver: `taskRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/tasks/:taskId`; `/api/v1/events/:eventId/tasks/:taskId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, Uuid, TaskUpdateInputSchema. Domain calls: IdentityResolver.authMiddleware, TaskService.updateTask. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-086: POST /events/:eventId/tasks/:taskId/status

Source: `apps/api/src/modules/05-teams/task.routes.ts:227-244`. Receiver: `taskRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/tasks/:taskId/status`; `/api/v1/events/:eventId/tasks/:taskId/status`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, Uuid, TaskStatusUpdateInputSchema. Domain calls: IdentityResolver.authMiddleware, TaskService.changeTaskStatus. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-087: POST /events/:eventId/tasks/:taskId/cancel

Source: `apps/api/src/modules/05-teams/task.routes.ts:249-269`. Receiver: `taskRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/tasks/:taskId/cancel`; `/api/v1/events/:eventId/tasks/:taskId/cancel`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, Uuid. Domain calls: IdentityResolver.authMiddleware, TaskService.changeTaskStatus. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-088: POST /events/:eventId/tasks/:taskId/assignees

Source: `apps/api/src/modules/05-teams/task.routes.ts:274-291`. Receiver: `taskRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/tasks/:taskId/assignees`; `/api/v1/events/:eventId/tasks/:taskId/assignees`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, Uuid, TaskAssigneeAddInputSchema. Domain calls: IdentityResolver.authMiddleware, TaskService.assignMember. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-089: DELETE /events/:eventId/tasks/:taskId/assignees/:membershipId

Source: `apps/api/src/modules/05-teams/task.routes.ts:296-313`. Receiver: `taskRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/tasks/:taskId/assignees/:membershipId`; `/api/v1/events/:eventId/tasks/:taskId/assignees/:membershipId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, Uuid, Uuid. Domain calls: IdentityResolver.authMiddleware, TaskService.removeAssignee. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-090: POST /events/:eventId/tasks/:taskId/checklist

Source: `apps/api/src/modules/05-teams/task.routes.ts:318-335`. Receiver: `taskRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/tasks/:taskId/checklist`; `/api/v1/events/:eventId/tasks/:taskId/checklist`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, Uuid, TaskChecklistCreateInputSchema. Domain calls: IdentityResolver.authMiddleware, TaskService.addChecklistItem. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-091: PATCH /events/:eventId/tasks/:taskId/checklist/:itemId

Source: `apps/api/src/modules/05-teams/task.routes.ts:340-364`. Receiver: `taskRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/tasks/:taskId/checklist/:itemId`; `/api/v1/events/:eventId/tasks/:taskId/checklist/:itemId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, Uuid, Uuid, TaskChecklistUpdateInputSchema. Domain calls: IdentityResolver.authMiddleware, TaskService.updateChecklistItem. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-092: DELETE /events/:eventId/tasks/:taskId/checklist/:itemId

Source: `apps/api/src/modules/05-teams/task.routes.ts:369-386`. Receiver: `taskRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/tasks/:taskId/checklist/:itemId`; `/api/v1/events/:eventId/tasks/:taskId/checklist/:itemId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, Uuid, Uuid. Domain calls: IdentityResolver.authMiddleware, TaskService.deleteChecklistItem. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-093: POST /events/:eventId/tasks/:taskId/comments

Source: `apps/api/src/modules/05-teams/task.routes.ts:391-408`. Receiver: `taskRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/tasks/:taskId/comments`; `/api/v1/events/:eventId/tasks/:taskId/comments`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, Uuid, TaskCommentCreateInputSchema. Domain calls: IdentityResolver.authMiddleware, TaskService.addComment. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-094: GET /events/:eventId/tasks/:taskId/comments

Source: `apps/api/src/modules/05-teams/task.routes.ts:413-428`. Receiver: `taskRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/tasks/:taskId/comments`; `/api/v1/events/:eventId/tasks/:taskId/comments`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid, Uuid. Domain calls: IdentityResolver.authMiddleware, TaskService.listComments. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-095: POST /events/:eventId/tasks/:taskId/dependencies

Source: `apps/api/src/modules/05-teams/task.routes.ts:433-450`. Receiver: `taskRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/tasks/:taskId/dependencies`; `/api/v1/events/:eventId/tasks/:taskId/dependencies`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, Uuid, TaskDependencyCreateInputSchema. Domain calls: IdentityResolver.authMiddleware, TaskService.addDependency. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-096: DELETE /events/:eventId/tasks/:taskId/dependencies/:dependencyId

Source: `apps/api/src/modules/05-teams/task.routes.ts:455-477`. Receiver: `taskRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/tasks/:taskId/dependencies/:dependencyId`; `/api/v1/events/:eventId/tasks/:taskId/dependencies/:dependencyId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, Uuid, Uuid. Domain calls: IdentityResolver.authMiddleware, TaskService.removeDependency. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-097: GET /my/event-teams

Source: `apps/api/src/modules/05-teams/team.routes.ts:68-75`. Receiver: `teamRouter`; factory: ``.

Mounted paths: `/api/my/event-teams`; `/api/v1/my/event-teams`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, StaffService.getMyEventTeams. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-098: GET /my-event-teams

Source: `apps/api/src/modules/05-teams/team.routes.ts:77-84`. Receiver: `teamRouter`; factory: ``.

Mounted paths: `/api/my-event-teams`; `/api/v1/my-event-teams`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, StaffService.getMyEventTeams. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-099: GET /events/:eventId/teams/stats

Source: `apps/api/src/modules/05-teams/team.routes.ts:89-97`. Receiver: `teamRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/teams/stats`; `/api/v1/events/:eventId/teams/stats`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, StaffService.getTeamStats. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-100: GET /events/:eventId/teams/eligible-members

Source: `apps/api/src/modules/05-teams/team.routes.ts:99-108`. Receiver: `teamRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/teams/eligible-members`; `/api/v1/events/:eventId/teams/eligible-members`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, TeamService.listEligibleMembers. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-101: GET /events/:eventId/teams

Source: `apps/api/src/modules/05-teams/team.routes.ts:110-119`. Receiver: `teamRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/teams`; `/api/v1/events/:eventId/teams`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, TeamService.listEventTeams. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-102: POST /events/:eventId/teams

Source: `apps/api/src/modules/05-teams/team.routes.ts:121-131`. Receiver: `teamRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/teams`; `/api/v1/events/:eventId/teams`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, TeamCreateInputSchema. Domain calls: IdentityResolver.authMiddleware, TeamService.createTeam. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-103: GET /teams/:teamId

Source: `apps/api/src/modules/05-teams/team.routes.ts:136-144`. Receiver: `teamRouter`; factory: ``.

Mounted paths: `/api/teams/:teamId`; `/api/v1/teams/:teamId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, TeamService.getTeam. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-104: PATCH /teams/:teamId

Source: `apps/api/src/modules/05-teams/team.routes.ts:146-156`. Receiver: `teamRouter`; factory: ``.

Mounted paths: `/api/teams/:teamId`; `/api/v1/teams/:teamId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, TeamUpdateInputSchema. Domain calls: IdentityResolver.authMiddleware, TeamService.updateTeam. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-105: DELETE /teams/:teamId

Source: `apps/api/src/modules/05-teams/team.routes.ts:158-167`. Receiver: `teamRouter`; factory: ``.

Mounted paths: `/api/teams/:teamId`; `/api/v1/teams/:teamId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, TeamService.archiveTeam. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-106: POST /teams/:teamId/members

Source: `apps/api/src/modules/05-teams/team.routes.ts:172-182`. Receiver: `teamRouter`; factory: ``.

Mounted paths: `/api/teams/:teamId/members`; `/api/v1/teams/:teamId/members`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, TeamMemberAddInputSchema. Domain calls: IdentityResolver.authMiddleware, TeamService.addTeamMember. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-107: DELETE /teams/:teamId/members/:membershipId

Source: `apps/api/src/modules/05-teams/team.routes.ts:184-194`. Receiver: `teamRouter`; factory: ``.

Mounted paths: `/api/teams/:teamId/members/:membershipId`; `/api/v1/teams/:teamId/members/:membershipId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, Uuid. Domain calls: IdentityResolver.authMiddleware, TeamService.removeTeamMember. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-108: PATCH /teams/:teamId/members/:membershipId/role

Source: `apps/api/src/modules/05-teams/team.routes.ts:196-212`. Receiver: `teamRouter`; factory: ``.

Mounted paths: `/api/teams/:teamId/members/:membershipId/role`; `/api/v1/teams/:teamId/members/:membershipId/role`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, Uuid, TeamMemberRoleUpdateInputSchema. Domain calls: IdentityResolver.authMiddleware, TeamService.updateMemberRole. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-109: POST /teams/:teamId/lead

Source: `apps/api/src/modules/05-teams/team.routes.ts:217-231`. Receiver: `teamRouter`; factory: ``.

Mounted paths: `/api/teams/:teamId/lead`; `/api/v1/teams/:teamId/lead`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, TeamLeadAssignInputSchema. Domain calls: IdentityResolver.authMiddleware, TeamService.assignTeamLead. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-110: DELETE /teams/:teamId/lead

Source: `apps/api/src/modules/05-teams/team.routes.ts:233-242`. Receiver: `teamRouter`; factory: ``.

Mounted paths: `/api/teams/:teamId/lead`; `/api/v1/teams/:teamId/lead`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, TeamService.removeTeamLead. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-111: GET /events/:eventId/staff

Source: `apps/api/src/modules/05-teams/team.routes.ts:247-260`. Receiver: `teamRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/staff`; `/api/v1/events/:eventId/staff`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, StaffService.listEventStaff. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-112: POST /events/:eventId/staff

Source: `apps/api/src/modules/05-teams/team.routes.ts:262-276`. Receiver: `teamRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/staff`; `/api/v1/events/:eventId/staff`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, EventStaffGrantInputSchema. Domain calls: IdentityResolver.authMiddleware, StaffService.grantStaffPermission. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-113: POST /events/:eventId/staff/:assignmentId/revoke

Source: `apps/api/src/modules/05-teams/team.routes.ts:278-292`. Receiver: `teamRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/staff/:assignmentId/revoke`; `/api/v1/events/:eventId/staff/:assignmentId/revoke`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, EventStaffRevokeInputSchema. Domain calls: IdentityResolver.authMiddleware, StaffService.revokeStaffPermission. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-114: DELETE /events/:eventId/staff/:assignmentId

Source: `apps/api/src/modules/05-teams/team.routes.ts:294-308`. Receiver: `teamRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/staff/:assignmentId`; `/api/v1/events/:eventId/staff/:assignmentId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); requireTrustedMutationOrigin.

Validation symbols: Uuid, EventStaffRevokeInputSchema. Domain calls: IdentityResolver.authMiddleware, StaffService.revokeStaffPermission. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-115: GET /events/:eventId/budget

Source: `apps/api/src/modules/06-finance/budget.routes.ts:67-86`. Receiver: `budgetRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/budget`; `/api/v1/events/:eventId/budget`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, BudgetService.getEventBudget. Explicit status literals: 404, 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-116: POST /events/:eventId/budget

Source: `apps/api/src/modules/06-finance/budget.routes.ts:91-107`. Receiver: `budgetRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/budget`; `/api/v1/events/:eventId/budget`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid, BudgetCreateInputSchema. Domain calls: IdentityResolver.authMiddleware, BudgetService.createBudget. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-117: GET /events/:eventId/budget/stats

Source: `apps/api/src/modules/06-finance/budget.routes.ts:112-131`. Receiver: `budgetRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/budget/stats`; `/api/v1/events/:eventId/budget/stats`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, BudgetService.getEventBudget. Explicit status literals: 404, 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-118: POST /events/:eventId/budget/items

Source: `apps/api/src/modules/06-finance/budget.routes.ts:136-152`. Receiver: `budgetRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/budget/items`; `/api/v1/events/:eventId/budget/items`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid, BudgetItemCreateInputSchema. Domain calls: IdentityResolver.authMiddleware, BudgetService.addBudgetItem. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-119: PATCH /events/:eventId/budget/items/:itemId

Source: `apps/api/src/modules/06-finance/budget.routes.ts:157-174`. Receiver: `budgetRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/budget/items/:itemId`; `/api/v1/events/:eventId/budget/items/:itemId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid, Uuid, BudgetItemUpdateInputSchema. Domain calls: IdentityResolver.authMiddleware, BudgetService.updateBudgetItem. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-120: POST /events/:eventId/budget/items/reallocate

Source: `apps/api/src/modules/06-finance/budget.routes.ts:179-195`. Receiver: `budgetRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/budget/items/reallocate`; `/api/v1/events/:eventId/budget/items/reallocate`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid, BudgetReallocationInputSchema. Domain calls: IdentityResolver.authMiddleware, BudgetService.reallocateFunds. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-121: POST /events/:eventId/budget/revisions

Source: `apps/api/src/modules/06-finance/budget.routes.ts:200-216`. Receiver: `budgetRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/budget/revisions`; `/api/v1/events/:eventId/budget/revisions`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid, BudgetRevisionCreateInputSchema. Domain calls: IdentityResolver.authMiddleware, BudgetService.requestBudgetRevision. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-122: POST /events/:eventId/budget/revisions/:revisionId/approve

Source: `apps/api/src/modules/06-finance/budget.routes.ts:221-238`. Receiver: `budgetRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/budget/revisions/:revisionId/approve`; `/api/v1/events/:eventId/budget/revisions/:revisionId/approve`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid, Uuid. Domain calls: IdentityResolver.authMiddleware, BudgetService.approveBudgetRevision. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-123: POST /events/:eventId/budget/revisions/:revisionId/reject

Source: `apps/api/src/modules/06-finance/budget.routes.ts:243-260`. Receiver: `budgetRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/budget/revisions/:revisionId/reject`; `/api/v1/events/:eventId/budget/revisions/:revisionId/reject`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid, Uuid. Domain calls: IdentityResolver.authMiddleware, BudgetService.rejectBudgetRevision. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-124: GET /events/:eventId/budget/history

Source: `apps/api/src/modules/06-finance/budget.routes.ts:265-279`. Receiver: `budgetRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/budget/history`; `/api/v1/events/:eventId/budget/history`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, BudgetService.getBudgetHistory. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-125: GET /budgets

Source: `apps/api/src/modules/06-finance/budget.routes.ts:284-335`. Receiver: `budgetRouter`; factory: ``.

Mounted paths: `/api/budgets`; `/api/v1/budgets`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 403, 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-126: POST /events/:eventId/expense-requests

Source: `apps/api/src/modules/06-finance/expense.routes.ts:105-119`. Receiver: `expenseRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/expense-requests`; `/api/v1/events/:eventId/expense-requests`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid, ExpenseRequestCreateInputSchema. Domain calls: IdentityResolver.authMiddleware, ExpenseService.createExpenseRequest. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-127: GET /events/:eventId/expense-requests

Source: `apps/api/src/modules/06-finance/expense.routes.ts:121-139`. Receiver: `expenseRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/expense-requests`; `/api/v1/events/:eventId/expense-requests`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, ExpenseService.listEventExpenseRequests. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-128: POST /events/:eventId/expenses

Source: `apps/api/src/modules/06-finance/expense.routes.ts:191-205`. Receiver: `expenseRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/expenses`; `/api/v1/events/:eventId/expenses`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid, ExpenseCreateInputSchema. Domain calls: IdentityResolver.authMiddleware, ExpenseService.createExpense. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-129: GET /events/:eventId/expenses

Source: `apps/api/src/modules/06-finance/expense.routes.ts:207-225`. Receiver: `expenseRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/expenses`; `/api/v1/events/:eventId/expenses`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, ExpenseService.listEventExpenses. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-130: GET /events/:eventId/finance/ledger

Source: `apps/api/src/modules/06-finance/expense.routes.ts:334-347`. Receiver: `expenseRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/finance/ledger`; `/api/v1/events/:eventId/finance/ledger`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, ExpenseService.getEventFinancialLedger. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-131: GET /events/:eventId/finance/summary

Source: `apps/api/src/modules/06-finance/expense.routes.ts:349-362`. Receiver: `expenseRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/finance/summary`; `/api/v1/events/:eventId/finance/summary`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, ExpenseService.getEventFinanceSummary. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-132: GET /events/:eventId/finance/history

Source: `apps/api/src/modules/06-finance/expense.routes.ts:364-377`. Receiver: `expenseRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/finance/history`; `/api/v1/events/:eventId/finance/history`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, ExpenseService.getExpenseHistory. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-133: GET /

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:134-146`. Receiver: `resourceCategoryRouter`; factory: ``.

Mounted paths: `/api/resource-categories`; `/api/v1/resource-categories`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ResourceService.listResourceCategories. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-134: POST /

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:148-162`. Receiver: `resourceCategoryRouter`; factory: ``.

Mounted paths: `/api/resource-categories`; `/api/v1/resource-categories`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: CreateResourceCategoryInputSchema. Domain calls: IdentityResolver.authMiddleware, ResourceService.createResourceCategory. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-135: PATCH /:id

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:164-182`. Receiver: `resourceCategoryRouter`; factory: ``.

Mounted paths: `/api/resource-categories/:id`; `/api/v1/resource-categories/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: UpdateResourceCategoryInputSchema. Domain calls: IdentityResolver.authMiddleware, ResourceService.updateResourceCategory. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-136: GET /stats

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:189-201`. Receiver: `resourceRouter`; factory: ``.

Mounted paths: `/api/resources/stats`; `/api/v1/resources/stats`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ResourceService.getResourceStats. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-137: GET /

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:204-233`. Receiver: `resourceRouter`; factory: ``.

Mounted paths: `/api/resources`; `/api/v1/resources`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: ListResourcesQuerySchema. Domain calls: IdentityResolver.authMiddleware, ResourceService.listResources. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-138: GET /maintenance

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:236-257`. Receiver: `resourceRouter`; factory: ``.

Mounted paths: `/api/resources/maintenance`; `/api/v1/resources/maintenance`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ResourceService.listResources. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-139: GET /:id

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:260-285`. Receiver: `resourceRouter`; factory: ``.

Mounted paths: `/api/resources/:id`; `/api/v1/resources/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: UuidParamSchema. Domain calls: IdentityResolver.authMiddleware, ResourceService.getResource. Explicit status literals: 400.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-140: POST /

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:288-302`. Receiver: `resourceRouter`; factory: ``.

Mounted paths: `/api/resources`; `/api/v1/resources`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: CreateResourceInputSchema. Domain calls: IdentityResolver.authMiddleware, ResourceService.createResource. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-141: PATCH /:id

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:305-323`. Receiver: `resourceRouter`; factory: ``.

Mounted paths: `/api/resources/:id`; `/api/v1/resources/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: UpdateResourceInputSchema. Domain calls: IdentityResolver.authMiddleware, ResourceService.updateResource. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-142: POST /:id/retire

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:326-342`. Receiver: `resourceRouter`; factory: ``.

Mounted paths: `/api/resources/:id/retire`; `/api/v1/resources/:id/retire`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ResourceService.retireResource. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-143: GET /:id/availability

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:345-369`. Receiver: `resourceRouter`; factory: ``.

Mounted paths: `/api/resources/:id/availability`; `/api/v1/resources/:id/availability`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: AvailabilityQuerySchema. Domain calls: IdentityResolver.authMiddleware, ResourceService.checkResourceAvailability. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-144: POST /:id/maintenance

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:372-390`. Receiver: `resourceRouter`; factory: ``.

Mounted paths: `/api/resources/:id/maintenance`; `/api/v1/resources/:id/maintenance`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: ResourceMaintenanceInputSchema. Domain calls: IdentityResolver.authMiddleware, ResourceService.startMaintenance. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-145: POST /:id/maintenance/complete

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:393-411`. Receiver: `resourceRouter`; factory: ``.

Mounted paths: `/api/resources/:id/maintenance/complete`; `/api/v1/resources/:id/maintenance/complete`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: CompleteMaintenanceInputSchema. Domain calls: IdentityResolver.authMiddleware, ResourceService.completeMaintenance. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-146: POST /:id/adjustment

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:414-432`. Receiver: `resourceRouter`; factory: ``.

Mounted paths: `/api/resources/:id/adjustment`; `/api/v1/resources/:id/adjustment`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: InventoryAdjustmentInputSchema. Domain calls: IdentityResolver.authMiddleware, ResourceService.adjustInventory. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-147: POST /:id/relocate

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:435-453`. Receiver: `resourceRouter`; factory: ``.

Mounted paths: `/api/resources/:id/relocate`; `/api/v1/resources/:id/relocate`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: RelocateResourceInputSchema. Domain calls: IdentityResolver.authMiddleware, ResourceService.relocateResource. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-148: GET /

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:460-490`. Receiver: `resourceBookingRouter`; factory: ``.

Mounted paths: `/api/resource-bookings`; `/api/v1/resource-bookings`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: ListBookingsQuerySchema. Domain calls: IdentityResolver.authMiddleware, ResourceService.listResourceBookings. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-149: GET /:id

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:493-518`. Receiver: `resourceBookingRouter`; factory: ``.

Mounted paths: `/api/resource-bookings/:id`; `/api/v1/resource-bookings/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: UuidParamSchema. Domain calls: IdentityResolver.authMiddleware, ResourceService.getResourceBooking. Explicit status literals: 400.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-150: POST /

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:521-535`. Receiver: `resourceBookingRouter`; factory: ``.

Mounted paths: `/api/resource-bookings`; `/api/v1/resource-bookings`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: RequestResourceBookingInputSchema. Domain calls: IdentityResolver.authMiddleware, ResourceService.requestResourceBooking. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-151: POST /:id/cancel

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:538-556`. Receiver: `resourceBookingRouter`; factory: ``.

Mounted paths: `/api/resource-bookings/:id/cancel`; `/api/v1/resource-bookings/:id/cancel`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: CancelResourceBookingInputSchema. Domain calls: IdentityResolver.authMiddleware, ResourceService.cancelResourceBooking. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-152: POST /:id/checkout

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:559-577`. Receiver: `resourceBookingRouter`; factory: ``.

Mounted paths: `/api/resource-bookings/:id/checkout`; `/api/v1/resource-bookings/:id/checkout`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: CheckoutResourceInputSchema. Domain calls: IdentityResolver.authMiddleware, ResourceService.checkoutResource. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-153: POST /:id/checkin

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:580-598`. Receiver: `resourceBookingRouter`; factory: ``.

Mounted paths: `/api/resource-bookings/:id/checkin`; `/api/v1/resource-bookings/:id/checkin`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: CheckinResourceInputSchema. Domain calls: IdentityResolver.authMiddleware, ResourceService.checkinResource. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-154: GET /

Source: `apps/api/src/modules/07-logistics/resource.routes.ts:604-630`. Receiver: `resourceMovementRouter`; factory: ``.

Mounted paths: `/api/resource-movements`; `/api/v1/resource-movements`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: ListMovementsQuerySchema. Domain calls: IdentityResolver.authMiddleware, ResourceService.listInventoryMovements. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-155: GET /

Source: `apps/api/src/modules/07-logistics/venue.routes.ts:108-141`. Receiver: `venueRouter`; factory: ``.

Mounted paths: `/api/venues`; `/api/v1/venues`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: ListVenuesQuerySchema. Domain calls: IdentityResolver.authMiddleware, VenueService.listVenues. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-156: POST /

Source: `apps/api/src/modules/07-logistics/venue.routes.ts:147-161`. Receiver: `venueRouter`; factory: ``.

Mounted paths: `/api/venues`; `/api/v1/venues`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: CreateVenueInputSchema. Domain calls: IdentityResolver.authMiddleware, VenueService.createVenue. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-157: GET /:id

Source: `apps/api/src/modules/07-logistics/venue.routes.ts:167-180`. Receiver: `venueRouter`; factory: ``.

Mounted paths: `/api/venues/:id`; `/api/v1/venues/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, VenueService.getVenue. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-158: PATCH /:id

Source: `apps/api/src/modules/07-logistics/venue.routes.ts:186-201`. Receiver: `venueRouter`; factory: ``.

Mounted paths: `/api/venues/:id`; `/api/v1/venues/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: UpdateVenueInputSchema. Domain calls: IdentityResolver.authMiddleware, VenueService.updateVenue. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-159: POST /:id/archive

Source: `apps/api/src/modules/07-logistics/venue.routes.ts:207-221`. Receiver: `venueRouter`; factory: ``.

Mounted paths: `/api/venues/:id/archive`; `/api/v1/venues/:id/archive`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, VenueService.archiveVenue. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-160: GET /:id/availability

Source: `apps/api/src/modules/07-logistics/venue.routes.ts:227-246`. Receiver: `venueRouter`; factory: ``.

Mounted paths: `/api/venues/:id/availability`; `/api/v1/venues/:id/availability`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: AvailabilityQuerySchema. Domain calls: IdentityResolver.authMiddleware, VenueService.checkVenueAvailability. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-161: POST /:id/alternatives

Source: `apps/api/src/modules/07-logistics/venue.routes.ts:252-273`. Receiver: `venueRouter`; factory: ``.

Mounted paths: `/api/venues/:id/alternatives`; `/api/v1/venues/:id/alternatives`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: AlternativesBodySchema. Domain calls: IdentityResolver.authMiddleware, VenueService.findAlternativeVenues. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-162: GET /

Source: `apps/api/src/modules/07-logistics/venue.routes.ts:283-313`. Receiver: `venueBookingRouter`; factory: ``.

Mounted paths: `/api/venue-bookings`; `/api/v1/venue-bookings`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: ListBookingsQuerySchema. Domain calls: IdentityResolver.authMiddleware, VenueService.listVenueBookings. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-163: POST /

Source: `apps/api/src/modules/07-logistics/venue.routes.ts:320-334`. Receiver: `venueBookingRouter`; factory: ``.

Mounted paths: `/api/venue-bookings`; `/api/v1/venue-bookings`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: RequestVenueBookingInputSchema. Domain calls: IdentityResolver.authMiddleware, VenueService.requestVenueBooking. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-164: GET /:id

Source: `apps/api/src/modules/07-logistics/venue.routes.ts:340-353`. Receiver: `venueBookingRouter`; factory: ``.

Mounted paths: `/api/venue-bookings/:id`; `/api/v1/venue-bookings/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, VenueService.getVenueBooking. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-165: POST /:id/cancel

Source: `apps/api/src/modules/07-logistics/venue.routes.ts:359-374`. Receiver: `venueBookingRouter`; factory: ``.

Mounted paths: `/api/venue-bookings/:id/cancel`; `/api/v1/venue-bookings/:id/cancel`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: CancelVenueBookingInputSchema. Domain calls: IdentityResolver.authMiddleware, VenueService.cancelVenueBooking. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-166: GET /events/:id

Source: `apps/api/src/modules/07-logistics/venue.routes.ts:380-393`. Receiver: `venueBookingRouter`; factory: ``.

Mounted paths: `/api/venue-bookings/events/:id`; `/api/v1/venue-bookings/events/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, VenueService.listVenueBookings. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-167: GET /my-attendance

Source: `apps/api/src/modules/08-registration/attendance.routes.ts:60-68`. Receiver: `attendanceRouter`; factory: ``.

Mounted paths: `/api/my-attendance`; `/api/v1/my-attendance`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, AttendanceService.getMyAttendance. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-168: GET /events/:eventId/check-in/operator-context

Source: `apps/api/src/modules/08-registration/attendance.routes.ts:71-79`. Receiver: `attendanceRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/check-in/operator-context`; `/api/v1/events/:eventId/check-in/operator-context`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, AttendanceService.getOperatorContext. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-169: POST /events/:eventId/check-ins/verify

Source: `apps/api/src/modules/08-registration/attendance.routes.ts:82-96`. Receiver: `attendanceRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/check-ins/verify`; `/api/v1/events/:eventId/check-ins/verify`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid, CheckInInputSchema. Domain calls: IdentityResolver.authMiddleware, AttendanceService.verifyTicketForCheckIn. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-170: POST /events/:eventId/check-ins

Source: `apps/api/src/modules/08-registration/attendance.routes.ts:99-113`. Receiver: `attendanceRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/check-ins`; `/api/v1/events/:eventId/check-ins`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid, CheckInInputSchema. Domain calls: IdentityResolver.authMiddleware, AttendanceService.recordCheckIn. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-171: GET /events/:eventId/attendance/stats

Source: `apps/api/src/modules/08-registration/attendance.routes.ts:116-124`. Receiver: `attendanceRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/attendance/stats`; `/api/v1/events/:eventId/attendance/stats`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, AttendanceService.getAttendanceStats. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-172: GET /events/:eventId/attendance/recent

Source: `apps/api/src/modules/08-registration/attendance.routes.ts:127-136`. Receiver: `attendanceRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/attendance/recent`; `/api/v1/events/:eventId/attendance/recent`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, AttendanceService.getRecentCheckIns. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-173: GET /events/:eventId/attendance

Source: `apps/api/src/modules/08-registration/attendance.routes.ts:139-161`. Receiver: `attendanceRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/attendance`; `/api/v1/events/:eventId/attendance`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, AttendanceService.getAttendanceRoster. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-174: POST /events/:eventId/attendance/:attendanceId/correct

Source: `apps/api/src/modules/08-registration/attendance.routes.ts:164-180`. Receiver: `attendanceRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/attendance/:attendanceId/correct`; `/api/v1/events/:eventId/attendance/:attendanceId/correct`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid, Uuid, AttendanceCorrectionInputSchema. Domain calls: IdentityResolver.authMiddleware, AttendanceService.correctAttendance. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-175: GET /events/:eventId/registration-form

Source: `apps/api/src/modules/08-registration/registration.routes.ts:40-43`. Receiver: `registrationRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/registration-form`; `/api/v1/events/:eventId/registration-form`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, RegistrationFormService.getForEvent. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-176: POST /events/:eventId/registration-form

Source: `apps/api/src/modules/08-registration/registration.routes.ts:45-48`. Receiver: `registrationRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/registration-form`; `/api/v1/events/:eventId/registration-form`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, RegistrationFormService.saveForEvent. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-177: POST /registration-forms/:formId/questions

Source: `apps/api/src/modules/08-registration/registration.routes.ts:50-53`. Receiver: `registrationRouter`; factory: ``.

Mounted paths: `/api/registration-forms/:formId/questions`; `/api/v1/registration-forms/:formId/questions`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, RegistrationFormService.addQuestion. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-178: PATCH /registration-questions/:questionId

Source: `apps/api/src/modules/08-registration/registration.routes.ts:55-58`. Receiver: `registrationRouter`; factory: ``.

Mounted paths: `/api/registration-questions/:questionId`; `/api/v1/registration-questions/:questionId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, RegistrationFormService.updateQuestion. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-179: DELETE /registration-questions/:questionId

Source: `apps/api/src/modules/08-registration/registration.routes.ts:60-63`. Receiver: `registrationRouter`; factory: ``.

Mounted paths: `/api/registration-questions/:questionId`; `/api/v1/registration-questions/:questionId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, RegistrationFormService.removeQuestion. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-180: POST /registration-forms/:formId/questions/reorder

Source: `apps/api/src/modules/08-registration/registration.routes.ts:65-69`. Receiver: `registrationRouter`; factory: ``.

Mounted paths: `/api/registration-forms/:formId/questions/reorder`; `/api/v1/registration-forms/:formId/questions/reorder`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, RegistrationFormService.reorderQuestions. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-181: POST /registration-forms/:formId/publish

Source: `apps/api/src/modules/08-registration/registration.routes.ts:71-75`. Receiver: `registrationRouter`; factory: ``.

Mounted paths: `/api/registration-forms/:formId/publish`; `/api/v1/registration-forms/:formId/publish`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, RegistrationFormService.publish. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-182: GET /events/:eventId/registration-eligibility

Source: `apps/api/src/modules/08-registration/registration.routes.ts:77-80`. Receiver: `registrationRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/registration-eligibility`; `/api/v1/events/:eventId/registration-eligibility`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, RegistrationService.eligibility. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-183: POST /events/:eventId/register

Source: `apps/api/src/modules/08-registration/registration.routes.ts:82-102`. Receiver: `registrationRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/register`; `/api/v1/events/:eventId/register`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid, RegistrationSubmissionInputSchema. Domain calls: IdentityResolver.authMiddleware, IdempotencyService.execute, IdempotencyService.generateHttpKey, RegistrationService.register. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-184: GET /my-registrations

Source: `apps/api/src/modules/08-registration/registration.routes.ts:104-107`. Receiver: `registrationRouter`; factory: ``.

Mounted paths: `/api/my-registrations`; `/api/v1/my-registrations`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, RegistrationService.myRegistrations. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-185: GET /registrations/:registrationId

Source: `apps/api/src/modules/08-registration/registration.routes.ts:109-111`. Receiver: `registrationRouter`; factory: ``.

Mounted paths: `/api/registrations/:registrationId`; `/api/v1/registrations/:registrationId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, RegistrationService.getMine. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-186: POST /registrations/:registrationId/cancel

Source: `apps/api/src/modules/08-registration/registration.routes.ts:113-116`. Receiver: `registrationRouter`; factory: ``.

Mounted paths: `/api/registrations/:registrationId/cancel`; `/api/v1/registrations/:registrationId/cancel`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, RegistrationService.cancel. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-187: GET /events/:eventId/registrations

Source: `apps/api/src/modules/08-registration/registration.routes.ts:118-126`. Receiver: `registrationRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/registrations`; `/api/v1/events/:eventId/registrations`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, RegistrationService.listForOrganizer. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-188: GET /events/:eventId/registration-stats

Source: `apps/api/src/modules/08-registration/registration.routes.ts:128-130`. Receiver: `registrationRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/registration-stats`; `/api/v1/events/:eventId/registration-stats`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, RegistrationService.stats. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-189: GET /my-tickets

Source: `apps/api/src/modules/08-registration/ticket.routes.ts:53-66`. Receiver: `ticketRouter`; factory: ``.

Mounted paths: `/api/my-tickets`; `/api/v1/my-tickets`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, TicketService.getMine. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-190: GET /tickets/:ticketId

Source: `apps/api/src/modules/08-registration/ticket.routes.ts:69-79`. Receiver: `ticketRouter`; factory: ``.

Mounted paths: `/api/tickets/:ticketId`; `/api/v1/tickets/:ticketId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, TicketService.getTicketDetail. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-191: GET /tickets/:ticketId/qr

Source: `apps/api/src/modules/08-registration/ticket.routes.ts:82-92`. Receiver: `ticketRouter`; factory: ``.

Mounted paths: `/api/tickets/:ticketId/qr`; `/api/v1/tickets/:ticketId/qr`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, TicketService.getTicketQr. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-192: GET /events/:eventId/tickets

Source: `apps/api/src/modules/08-registration/ticket.routes.ts:95-114`. Receiver: `ticketRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/tickets`; `/api/v1/events/:eventId/tickets`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, TicketService.listForOrganizer. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-193: GET /events/:eventId/ticket-stats

Source: `apps/api/src/modules/08-registration/ticket.routes.ts:117-127`. Receiver: `ticketRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/ticket-stats`; `/api/v1/events/:eventId/ticket-stats`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, TicketService.getTicketStats. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-194: POST /events/:eventId/tickets/backfill

Source: `apps/api/src/modules/08-registration/ticket.routes.ts:130-141`. Receiver: `ticketRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/tickets/backfill`; `/api/v1/events/:eventId/tickets/backfill`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, TicketService.backfillExistingRegistrations. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-195: GET /my-waitlist

Source: `apps/api/src/modules/08-registration/waitlist.routes.ts:54-67`. Receiver: `waitlistRouter`; factory: ``.

Mounted paths: `/api/my-waitlist`; `/api/v1/my-waitlist`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, WaitlistService.getMine. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-196: POST /events/:eventId/waitlist

Source: `apps/api/src/modules/08-registration/waitlist.routes.ts:70-81`. Receiver: `waitlistRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/waitlist`; `/api/v1/events/:eventId/waitlist`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid, JoinWaitlistInputSchema. Domain calls: IdentityResolver.authMiddleware, WaitlistService.joinWaitlist. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-197: GET /waitlist/:entryId

Source: `apps/api/src/modules/08-registration/waitlist.routes.ts:84-94`. Receiver: `waitlistRouter`; factory: ``.

Mounted paths: `/api/waitlist/:entryId`; `/api/v1/waitlist/:entryId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, WaitlistService.getEntry. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-198: POST /waitlist/:entryId/cancel

Source: `apps/api/src/modules/08-registration/waitlist.routes.ts:97-108`. Receiver: `waitlistRouter`; factory: ``.

Mounted paths: `/api/waitlist/:entryId/cancel`; `/api/v1/waitlist/:entryId/cancel`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, WaitlistService.cancelEntry. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-199: POST /waitlist/:entryId/accept

Source: `apps/api/src/modules/08-registration/waitlist.routes.ts:111-122`. Receiver: `waitlistRouter`; factory: ``.

Mounted paths: `/api/waitlist/:entryId/accept`; `/api/v1/waitlist/:entryId/accept`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, WaitlistService.acceptOffer. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-200: POST /waitlist/:entryId/decline

Source: `apps/api/src/modules/08-registration/waitlist.routes.ts:125-136`. Receiver: `waitlistRouter`; factory: ``.

Mounted paths: `/api/waitlist/:entryId/decline`; `/api/v1/waitlist/:entryId/decline`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, WaitlistService.declineOffer. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-201: GET /events/:eventId/waitlist

Source: `apps/api/src/modules/08-registration/waitlist.routes.ts:139-158`. Receiver: `waitlistRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/waitlist`; `/api/v1/events/:eventId/waitlist`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, WaitlistService.listForOrganizer. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-202: GET /events/:eventId/waitlist-stats

Source: `apps/api/src/modules/08-registration/waitlist.routes.ts:161-171`. Receiver: `waitlistRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/waitlist-stats`; `/api/v1/events/:eventId/waitlist-stats`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: Uuid. Domain calls: IdentityResolver.authMiddleware, WaitlistService.getWaitlistStats. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-203: GET /announcements

Source: `apps/api/src/modules/09-comms/announcement.routes.ts:27-40`. Receiver: `announcementRouter`; factory: ``.

Mounted paths: `/api/announcements`; `/api/v1/announcements`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: ListAnnouncementsQuerySchema. Domain calls: IdentityResolver.authMiddleware, AnnouncementService.listAnnouncements. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-204: POST /announcements

Source: `apps/api/src/modules/09-comms/announcement.routes.ts:46-59`. Receiver: `announcementRouter`; factory: ``.

Mounted paths: `/api/announcements`; `/api/v1/announcements`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: CreateAnnouncementSchema. Domain calls: IdentityResolver.authMiddleware, AnnouncementService.createAnnouncement. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-205: POST /announcements/preview

Source: `apps/api/src/modules/09-comms/announcement.routes.ts:65-78`. Receiver: `announcementRouter`; factory: ``.

Mounted paths: `/api/announcements/preview`; `/api/v1/announcements/preview`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: PreviewAudienceSchema. Domain calls: IdentityResolver.authMiddleware, AnnouncementService.previewAudience. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-206: GET /announcements/:id

Source: `apps/api/src/modules/09-comms/announcement.routes.ts:84-97`. Receiver: `announcementRouter`; factory: ``.

Mounted paths: `/api/announcements/:id`; `/api/v1/announcements/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, AnnouncementService.getAnnouncement. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-207: PATCH /announcements/:id

Source: `apps/api/src/modules/09-comms/announcement.routes.ts:103-117`. Receiver: `announcementRouter`; factory: ``.

Mounted paths: `/api/announcements/:id`; `/api/v1/announcements/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: UpdateAnnouncementSchema. Domain calls: IdentityResolver.authMiddleware, AnnouncementService.updateAnnouncement. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-208: POST /announcements/:id/preview

Source: `apps/api/src/modules/09-comms/announcement.routes.ts:123-140`. Receiver: `announcementRouter`; factory: ``.

Mounted paths: `/api/announcements/:id/preview`; `/api/v1/announcements/:id/preview`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, AnnouncementService.getAnnouncement, AnnouncementService.previewAudience. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-209: POST /announcements/:id/publish

Source: `apps/api/src/modules/09-comms/announcement.routes.ts:146-160`. Receiver: `announcementRouter`; factory: ``.

Mounted paths: `/api/announcements/:id/publish`; `/api/v1/announcements/:id/publish`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: PublishAnnouncementSchema. Domain calls: IdentityResolver.authMiddleware, AnnouncementService.publishAnnouncement. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-210: POST /announcements/:id/cancel

Source: `apps/api/src/modules/09-comms/announcement.routes.ts:166-179`. Receiver: `announcementRouter`; factory: ``.

Mounted paths: `/api/announcements/:id/cancel`; `/api/v1/announcements/:id/cancel`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, AnnouncementService.cancelAnnouncement. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-211: GET /announcements/:id/deliveries

Source: `apps/api/src/modules/09-comms/announcement.routes.ts:185-200`. Receiver: `announcementRouter`; factory: ``.

Mounted paths: `/api/announcements/:id/deliveries`; `/api/v1/announcements/:id/deliveries`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, AnnouncementService.listDeliveries. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-212: POST /announcements/:id/deliveries/retry

Source: `apps/api/src/modules/09-comms/announcement.routes.ts:206-219`. Receiver: `announcementRouter`; factory: ``.

Mounted paths: `/api/announcements/:id/deliveries/retry`; `/api/v1/announcements/:id/deliveries/retry`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, AnnouncementService.retryFailedDeliveries. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-213: GET /events/:eventId/announcements

Source: `apps/api/src/modules/09-comms/announcement.routes.ts:229-243`. Receiver: `announcementRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/announcements`; `/api/v1/events/:eventId/announcements`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: ListAnnouncementsQuerySchema. Domain calls: IdentityResolver.authMiddleware, AnnouncementService.listAnnouncements. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-214: POST /events/:eventId/announcements

Source: `apps/api/src/modules/09-comms/announcement.routes.ts:249-263`. Receiver: `announcementRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/announcements`; `/api/v1/events/:eventId/announcements`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: CreateAnnouncementSchema. Domain calls: IdentityResolver.authMiddleware, AnnouncementService.createAnnouncement. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-215: GET /notification-preferences

Source: `apps/api/src/modules/09-comms/announcement.routes.ts:273-285`. Receiver: `announcementRouter`; factory: ``.

Mounted paths: `/api/notification-preferences`; `/api/v1/notification-preferences`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, NotificationService.getNotificationPreferences. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-216: PATCH /notification-preferences

Source: `apps/api/src/modules/09-comms/announcement.routes.ts:291-304`. Receiver: `announcementRouter`; factory: ``.

Mounted paths: `/api/notification-preferences`; `/api/v1/notification-preferences`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: UpdateNotificationPreferencesSchema. Domain calls: IdentityResolver.authMiddleware, NotificationService.updateNotificationPreferences. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-217: GET /notifications/unread-count

Source: `apps/api/src/modules/09-comms/announcement.routes.ts:314-326`. Receiver: `announcementRouter`; factory: ``.

Mounted paths: `/api/notifications/unread-count`; `/api/v1/notifications/unread-count`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, NotificationService.getUnreadCount. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-218: POST /notifications/:id/read

Source: `apps/api/src/modules/09-comms/announcement.routes.ts:332-345`. Receiver: `announcementRouter`; factory: ``.

Mounted paths: `/api/notifications/:id/read`; `/api/v1/notifications/:id/read`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, NotificationService.markAsRead. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-219: GET /message-templates

Source: `apps/api/src/modules/09-comms/announcement.routes.ts:355-367`. Receiver: `announcementRouter`; factory: ``.

Mounted paths: `/api/message-templates`; `/api/v1/message-templates`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, MessageTemplateService.listTemplates. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-220: POST /message-templates

Source: `apps/api/src/modules/09-comms/announcement.routes.ts:373-386`. Receiver: `announcementRouter`; factory: ``.

Mounted paths: `/api/message-templates`; `/api/v1/message-templates`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: CreateMessageTemplateSchema. Domain calls: IdentityResolver.authMiddleware, MessageTemplateService.createTemplate. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-221: GET /stream

Source: `apps/api/src/modules/09-comms/notification-stream.routes.ts:376-376`. Receiver: `router`; factory: `createNotificationStreamRouter`.

Mounted paths: `/api/notifications/stream`; `/api/v1/notifications/stream`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-222: GET /

Source: `apps/api/src/modules/09-comms/notification-stream.routes.ts:382-418`. Receiver: `router`; factory: `createNotificationStreamRouter`.

Mounted paths: `/api/notifications`; `/api/v1/notifications`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: ListNotificationsQuerySchema. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-223: PATCH /:id/read

Source: `apps/api/src/modules/09-comms/notification-stream.routes.ts:424-466`. Receiver: `router`; factory: `createNotificationStreamRouter`.

Mounted paths: `/api/notifications/:id/read`; `/api/v1/notifications/:id/read`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 404, 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-224: POST /read-all

Source: `apps/api/src/modules/09-comms/notification-stream.routes.ts:472-496`. Receiver: `router`; factory: `createNotificationStreamRouter`.

Mounted paths: `/api/notifications/read-all`; `/api/v1/notifications/read-all`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-225: POST /publish

Source: `apps/api/src/modules/09-comms/notification-stream.routes.ts:502-540`. Receiver: `router`; factory: `createNotificationStreamRouter`.

Mounted paths: `/api/notifications/publish`; `/api/v1/notifications/publish`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: PublishNotificationInputSchema. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 403, 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-226: POST /proactive-message

Source: `apps/api/src/modules/09-comms/notification-stream.routes.ts:546-585`. Receiver: `router`; factory: `createNotificationStreamRouter`.

Mounted paths: `/api/notifications/proactive-message`; `/api/v1/notifications/proactive-message`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: PublishProactiveMessageInputSchema. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 403, 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-227: GET /events/:eventId/live-ops

Source: `apps/api/src/modules/10-liveops/live-ops.routes.ts:28-41`. Receiver: `liveOpsRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/live-ops`; `/api/v1/events/:eventId/live-ops`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, LiveOpsService.getLiveOperationsDashboard. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-228: GET /events/:eventId/readiness

Source: `apps/api/src/modules/10-liveops/live-ops.routes.ts:51-67`. Receiver: `liveOpsRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/readiness`; `/api/v1/events/:eventId/readiness`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ReadinessService.getReadinessSummary, ReadinessService.listChecklists. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-229: POST /events/:eventId/readiness/checklists

Source: `apps/api/src/modules/10-liveops/live-ops.routes.ts:73-87`. Receiver: `liveOpsRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/readiness/checklists`; `/api/v1/events/:eventId/readiness/checklists`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: CreateChecklistSchema. Domain calls: IdentityResolver.authMiddleware, ReadinessService.createChecklist. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-230: GET /events/:eventId/readiness/checklists/:checklistId

Source: `apps/api/src/modules/10-liveops/live-ops.routes.ts:93-107`. Receiver: `liveOpsRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/readiness/checklists/:checklistId`; `/api/v1/events/:eventId/readiness/checklists/:checklistId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ReadinessService.getChecklist. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-231: POST /events/:eventId/readiness/checklists/:checklistId/items

Source: `apps/api/src/modules/10-liveops/live-ops.routes.ts:113-128`. Receiver: `liveOpsRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/readiness/checklists/:checklistId/items`; `/api/v1/events/:eventId/readiness/checklists/:checklistId/items`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: CreateReadinessItemSchema. Domain calls: IdentityResolver.authMiddleware, ReadinessService.addReadinessItem. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-232: PATCH /events/:eventId/readiness/items/:itemId

Source: `apps/api/src/modules/10-liveops/live-ops.routes.ts:134-149`. Receiver: `liveOpsRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/readiness/items/:itemId`; `/api/v1/events/:eventId/readiness/items/:itemId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: UpdateReadinessItemSchema. Domain calls: IdentityResolver.authMiddleware, ReadinessService.updateReadinessItem. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-233: DELETE /events/:eventId/readiness/items/:itemId

Source: `apps/api/src/modules/10-liveops/live-ops.routes.ts:155-169`. Receiver: `liveOpsRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/readiness/items/:itemId`; `/api/v1/events/:eventId/readiness/items/:itemId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ReadinessService.deleteReadinessItem. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-234: POST /events/:eventId/readiness/items/:itemId/verify

Source: `apps/api/src/modules/10-liveops/live-ops.routes.ts:175-190`. Receiver: `liveOpsRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/readiness/items/:itemId/verify`; `/api/v1/events/:eventId/readiness/items/:itemId/verify`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: VerifyReadinessItemSchema. Domain calls: IdentityResolver.authMiddleware, ReadinessService.verifyReadinessItem. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-235: POST /events/:eventId/readiness/items/:itemId/reopen

Source: `apps/api/src/modules/10-liveops/live-ops.routes.ts:196-210`. Receiver: `liveOpsRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/readiness/items/:itemId/reopen`; `/api/v1/events/:eventId/readiness/items/:itemId/reopen`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ReadinessService.reopenReadinessItem. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-236: GET /events/:eventId/incidents

Source: `apps/api/src/modules/10-liveops/live-ops.routes.ts:220-234`. Receiver: `liveOpsRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/incidents`; `/api/v1/events/:eventId/incidents`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, IncidentService.listIncidents. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-237: POST /events/:eventId/incidents

Source: `apps/api/src/modules/10-liveops/live-ops.routes.ts:240-254`. Receiver: `liveOpsRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/incidents`; `/api/v1/events/:eventId/incidents`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: CreateIncidentSchema. Domain calls: IdentityResolver.authMiddleware, IncidentService.createIncident. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-238: GET /events/:eventId/incidents/:incidentId

Source: `apps/api/src/modules/10-liveops/live-ops.routes.ts:260-274`. Receiver: `liveOpsRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/incidents/:incidentId`; `/api/v1/events/:eventId/incidents/:incidentId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, IncidentService.getIncident. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-239: POST /events/:eventId/incidents/:incidentId/transition

Source: `apps/api/src/modules/10-liveops/live-ops.routes.ts:280-295`. Receiver: `liveOpsRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/incidents/:incidentId/transition`; `/api/v1/events/:eventId/incidents/:incidentId/transition`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: TransitionIncidentStatusSchema. Domain calls: IdentityResolver.authMiddleware, IncidentService.transitionStatus. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-240: POST /events/:eventId/incidents/:incidentId/updates

Source: `apps/api/src/modules/10-liveops/live-ops.routes.ts:301-320`. Receiver: `liveOpsRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/incidents/:incidentId/updates`; `/api/v1/events/:eventId/incidents/:incidentId/updates`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, IncidentService.addUpdate. Explicit status literals: 400, 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-241: GET /events/:eventId/updates

Source: `apps/api/src/modules/10-liveops/live-ops.routes.ts:330-343`. Receiver: `liveOpsRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/updates`; `/api/v1/events/:eventId/updates`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, EventStatusUpdateService.listStatusUpdates. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-242: POST /events/:eventId/updates

Source: `apps/api/src/modules/10-liveops/live-ops.routes.ts:349-363`. Receiver: `liveOpsRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/updates`; `/api/v1/events/:eventId/updates`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: CreateEventStatusUpdateSchema. Domain calls: IdentityResolver.authMiddleware, EventStatusUpdateService.publishStatusUpdate. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-243: GET /events/:eventId/competition/overview

Source: `apps/api/src/modules/11-judging/judging.routes.ts:31-44`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/competition/overview`; `/api/v1/events/:eventId/competition/overview`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ResultsService.getCompetitionOverview. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-244: GET /my-submissions

Source: `apps/api/src/modules/11-judging/judging.routes.ts:49-61`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/my-submissions`; `/api/v1/my-submissions`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, SubmissionService.listMySubmissions. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-245: GET /my-judging

Source: `apps/api/src/modules/11-judging/judging.routes.ts:67-116`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/my-judging`; `/api/v1/my-judging`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-246: POST /events/:eventId/judging/rubrics

Source: `apps/api/src/modules/11-judging/judging.routes.ts:125-139`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/judging/rubrics`; `/api/v1/events/:eventId/judging/rubrics`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: CreateJudgingRubricSchema. Domain calls: IdentityResolver.authMiddleware, JudgingRubricService.createRubric. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-247: GET /events/:eventId/judging/rubrics

Source: `apps/api/src/modules/11-judging/judging.routes.ts:144-157`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/judging/rubrics`; `/api/v1/events/:eventId/judging/rubrics`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, JudgingRubricService.listRubrics. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-248: GET /events/:eventId/judging/rubrics/:rubricId

Source: `apps/api/src/modules/11-judging/judging.routes.ts:162-176`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/judging/rubrics/:rubricId`; `/api/v1/events/:eventId/judging/rubrics/:rubricId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, JudgingRubricService.getRubric. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-249: PUT /events/:eventId/judging/rubrics/:rubricId

Source: `apps/api/src/modules/11-judging/judging.routes.ts:181-196`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/judging/rubrics/:rubricId`; `/api/v1/events/:eventId/judging/rubrics/:rubricId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: UpdateJudgingRubricSchema. Domain calls: IdentityResolver.authMiddleware, JudgingRubricService.updateRubric. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-250: DELETE /events/:eventId/judging/rubrics/:rubricId

Source: `apps/api/src/modules/11-judging/judging.routes.ts:201-215`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/judging/rubrics/:rubricId`; `/api/v1/events/:eventId/judging/rubrics/:rubricId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, JudgingRubricService.deleteRubric. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-251: POST /events/:eventId/judging/judges

Source: `apps/api/src/modules/11-judging/judging.routes.ts:224-238`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/judging/judges`; `/api/v1/events/:eventId/judging/judges`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: AssignJudgeSchema. Domain calls: IdentityResolver.authMiddleware, JudgeAssignmentService.assignJudge. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-252: GET /events/:eventId/judging/judges

Source: `apps/api/src/modules/11-judging/judging.routes.ts:243-256`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/judging/judges`; `/api/v1/events/:eventId/judging/judges`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, JudgeAssignmentService.listJudges. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-253: PUT /events/:eventId/judging/judges/:assignmentId

Source: `apps/api/src/modules/11-judging/judging.routes.ts:261-276`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/judging/judges/:assignmentId`; `/api/v1/events/:eventId/judging/judges/:assignmentId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: UpdateJudgeAssignmentSchema. Domain calls: IdentityResolver.authMiddleware, JudgeAssignmentService.updateJudgeAssignment. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-254: DELETE /events/:eventId/judging/judges/:assignmentId

Source: `apps/api/src/modules/11-judging/judging.routes.ts:281-295`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/judging/judges/:assignmentId`; `/api/v1/events/:eventId/judging/judges/:assignmentId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, JudgeAssignmentService.removeJudge. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-255: POST /events/:eventId/submissions

Source: `apps/api/src/modules/11-judging/judging.routes.ts:304-318`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/submissions`; `/api/v1/events/:eventId/submissions`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: CreateSubmissionSchema. Domain calls: IdentityResolver.authMiddleware, SubmissionService.createSubmission. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-256: GET /events/:eventId/submissions

Source: `apps/api/src/modules/11-judging/judging.routes.ts:323-338`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/submissions`; `/api/v1/events/:eventId/submissions`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, SubmissionService.listSubmissions. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-257: GET /events/:eventId/submissions/:submissionId

Source: `apps/api/src/modules/11-judging/judging.routes.ts:343-357`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/submissions/:submissionId`; `/api/v1/events/:eventId/submissions/:submissionId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, SubmissionService.getSubmission. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-258: PUT /events/:eventId/submissions/:submissionId

Source: `apps/api/src/modules/11-judging/judging.routes.ts:362-377`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/submissions/:submissionId`; `/api/v1/events/:eventId/submissions/:submissionId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: UpdateSubmissionSchema. Domain calls: IdentityResolver.authMiddleware, SubmissionService.updateSubmission. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-259: POST /events/:eventId/submissions/:submissionId/disqualify

Source: `apps/api/src/modules/11-judging/judging.routes.ts:382-397`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/submissions/:submissionId/disqualify`; `/api/v1/events/:eventId/submissions/:submissionId/disqualify`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: DisqualifySubmissionSchema. Domain calls: IdentityResolver.authMiddleware, SubmissionService.disqualifySubmission. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-260: POST /events/:eventId/submissions/:submissionId/score

Source: `apps/api/src/modules/11-judging/judging.routes.ts:406-421`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/submissions/:submissionId/score`; `/api/v1/events/:eventId/submissions/:submissionId/score`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: SubmitScoreSchema. Domain calls: IdentityResolver.authMiddleware, ScoringService.submitScore. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-261: GET /events/:eventId/submissions/:submissionId/score

Source: `apps/api/src/modules/11-judging/judging.routes.ts:427-441`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/submissions/:submissionId/score`; `/api/v1/events/:eventId/submissions/:submissionId/score`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ScoringService.getScore. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-262: GET /events/:eventId/submissions/:submissionId/scores

Source: `apps/api/src/modules/11-judging/judging.routes.ts:447-461`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/submissions/:submissionId/scores`; `/api/v1/events/:eventId/submissions/:submissionId/scores`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ScoringService.listScoresForSubmission. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-263: GET /events/:eventId/judging/my-evaluations

Source: `apps/api/src/modules/11-judging/judging.routes.ts:466-479`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/judging/my-evaluations`; `/api/v1/events/:eventId/judging/my-evaluations`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ScoringService.listJudgeEvaluations. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-264: GET /events/:eventId/results

Source: `apps/api/src/modules/11-judging/judging.routes.ts:488-501`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/results`; `/api/v1/events/:eventId/results`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ResultsService.getResults. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-265: GET /events/:eventId/results/preview

Source: `apps/api/src/modules/11-judging/judging.routes.ts:507-520`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/results/preview`; `/api/v1/events/:eventId/results/preview`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ResultsService.calculateRankings. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-266: POST /events/:eventId/results/publish

Source: `apps/api/src/modules/11-judging/judging.routes.ts:525-539`. Receiver: `judgingRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/results/publish`; `/api/v1/events/:eventId/results/publish`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: PublishResultsSchema. Domain calls: IdentityResolver.authMiddleware, ResultsService.publishResults. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-267: GET /public/certificates/verify/:credential

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:51-62`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/public/certificates/verify/:credential`; `/api/v1/public/certificates/verify/:credential`.

Authentication evidence: inspect enclosing middleware; not inferred public. Middleware: none inline.

Validation symbols: none directly extracted; inspect helper/service. Domain calls: CertificateService.verifyPublicCertificate. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-268: POST /certificate-templates

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:72-85`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/certificate-templates`; `/api/v1/certificate-templates`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: CreateCertificateTemplateSchema. Domain calls: IdentityResolver.authMiddleware, CertificateService.createTemplate. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-269: GET /certificate-templates

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:91-103`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/certificate-templates`; `/api/v1/certificate-templates`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, CertificateService.listTemplates. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-270: GET /certificate-templates/:templateId

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:109-122`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/certificate-templates/:templateId`; `/api/v1/certificate-templates/:templateId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, CertificateService.getTemplate. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-271: PATCH /certificate-templates/:templateId

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:128-142`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/certificate-templates/:templateId`; `/api/v1/certificate-templates/:templateId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: UpdateCertificateTemplateSchema. Domain calls: IdentityResolver.authMiddleware, CertificateService.updateTemplate. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-272: GET /events/:eventId/certificates

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:152-165`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/certificates`; `/api/v1/events/:eventId/certificates`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, CertificateService.listEventCertificates. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-273: POST /events/:eventId/certificates/preview

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:171-189`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/certificates/preview`; `/api/v1/events/:eventId/certificates/preview`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: CertificateTypeEnum. Domain calls: IdentityResolver.authMiddleware, CertificateService.previewEligibility. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-274: POST /events/:eventId/certificates/issue

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:195-209`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/certificates/issue`; `/api/v1/events/:eventId/certificates/issue`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: IssueCertificatesRequestSchema. Domain calls: IdentityResolver.authMiddleware, CertificateService.issueCertificates. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-275: POST /events/:eventId/certificates/:certificateId/revoke

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:215-233`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/certificates/:certificateId/revoke`; `/api/v1/events/:eventId/certificates/:certificateId/revoke`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: RevokeCertificateSchema. Domain calls: IdentityResolver.authMiddleware, CertificateService.revokeCertificate. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-276: GET /my-certificates

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:243-255`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/my-certificates`; `/api/v1/my-certificates`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, CertificateService.listMyCertificates. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-277: GET /certificates/:certificateId

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:261-274`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/certificates/:certificateId`; `/api/v1/certificates/:certificateId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, CertificateService.getCertificate. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-278: GET /certificates/:certificateId/download

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:280-297`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/certificates/:certificateId/download`; `/api/v1/certificates/:certificateId/download`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, CertificateService.downloadCertificate. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-279: GET /events/:eventId/feedback

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:307-320`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/feedback`; `/api/v1/events/:eventId/feedback`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, FeedbackService.getFormForEvent. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-280: POST /events/:eventId/feedback

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:326-340`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/feedback`; `/api/v1/events/:eventId/feedback`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: CreateFeedbackFormSchema. Domain calls: IdentityResolver.authMiddleware, FeedbackService.createForm. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-281: GET /events/:eventId/feedback/:formId

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:346-360`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/feedback/:formId`; `/api/v1/events/:eventId/feedback/:formId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, FeedbackService.getForm. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-282: PATCH /events/:eventId/feedback/:formId

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:366-381`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/feedback/:formId`; `/api/v1/events/:eventId/feedback/:formId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: UpdateFeedbackFormSchema. Domain calls: IdentityResolver.authMiddleware, FeedbackService.updateForm. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-283: POST /events/:eventId/feedback/:formId/publish

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:387-401`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/feedback/:formId/publish`; `/api/v1/events/:eventId/feedback/:formId/publish`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, FeedbackService.publishForm. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-284: POST /events/:eventId/feedback/:formId/close

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:407-421`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/feedback/:formId/close`; `/api/v1/events/:eventId/feedback/:formId/close`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, FeedbackService.closeForm. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-285: POST /events/:eventId/feedback/:formId/questions

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:427-442`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/feedback/:formId/questions`; `/api/v1/events/:eventId/feedback/:formId/questions`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: CreateFeedbackQuestionSchema. Domain calls: IdentityResolver.authMiddleware, FeedbackService.addQuestion. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-286: DELETE /events/:eventId/feedback/:formId/questions/:questionId

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:448-468`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/feedback/:formId/questions/:questionId`; `/api/v1/events/:eventId/feedback/:formId/questions/:questionId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, FeedbackService.deleteQuestion. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-287: POST /events/:eventId/feedback/:formId/respond

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:478-498`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/feedback/:formId/respond`; `/api/v1/events/:eventId/feedback/:formId/respond`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: SubmitFeedbackResponseSchema. Domain calls: IdentityResolver.authMiddleware, FeedbackService.submitResponse. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-288: GET /events/:eventId/feedback/:formId/my-response

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:504-518`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/feedback/:formId/my-response`; `/api/v1/events/:eventId/feedback/:formId/my-response`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, FeedbackService.checkUserResponse. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-289: GET /events/:eventId/feedback/:formId/responses

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:524-538`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/feedback/:formId/responses`; `/api/v1/events/:eventId/feedback/:formId/responses`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, FeedbackService.listResponses. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-290: GET /events/:eventId/feedback/:formId/analytics

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:544-558`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/feedback/:formId/analytics`; `/api/v1/events/:eventId/feedback/:formId/analytics`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, FeedbackService.getFormAnalytics. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-291: GET /events/:eventId/post-event/summary

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:568-581`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/post-event/summary`; `/api/v1/events/:eventId/post-event/summary`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-292: GET /events/:eventId/metrics

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:587-600`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/metrics`; `/api/v1/events/:eventId/metrics`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-293: POST /events/:eventId/metrics/recalculate

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:606-619`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/metrics/recalculate`; `/api/v1/events/:eventId/metrics/recalculate`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-294: GET /events/:eventId/finance/reconciliation

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:629-645`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/finance/reconciliation`; `/api/v1/events/:eventId/finance/reconciliation`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-295: GET /events/:eventId/settlement

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:651-664`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/settlement`; `/api/v1/events/:eventId/settlement`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-296: POST /events/:eventId/settlement/draft

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:670-688`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/settlement/draft`; `/api/v1/events/:eventId/settlement/draft`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: CreateSettlementDraftSchema. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-297: POST /events/:eventId/settlement/review

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:694-707`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/settlement/review`; `/api/v1/events/:eventId/settlement/review`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-298: POST /events/:eventId/settlement/finalize

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:713-731`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/settlement/finalize`; `/api/v1/events/:eventId/settlement/finalize`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: FinalizeSettlementSchema. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-299: POST /events/:eventId/settlement/dispute

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:737-755`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/settlement/dispute`; `/api/v1/events/:eventId/settlement/dispute`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: DisputeSettlementSchema. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-300: GET /events/:eventId/reports

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:765-778`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/reports`; `/api/v1/events/:eventId/reports`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-301: POST /events/:eventId/reports

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:784-802`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/reports`; `/api/v1/events/:eventId/reports`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: CreateEventReportSchema. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-302: GET /events/:eventId/reports/:reportId

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:808-821`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/reports/:reportId`; `/api/v1/events/:eventId/reports/:reportId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-303: PUT /events/:eventId/reports/:reportId

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:827-841`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/reports/:reportId`; `/api/v1/events/:eventId/reports/:reportId`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: UpdateEventReportSchema. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-304: POST /events/:eventId/reports/:reportId/review

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:847-860`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/reports/:reportId/review`; `/api/v1/events/:eventId/reports/:reportId/review`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-305: POST /events/:eventId/reports/:reportId/publish

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:866-879`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/reports/:reportId/publish`; `/api/v1/events/:eventId/reports/:reportId/publish`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-306: GET /events/:eventId/reports/:reportId/download

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:885-903`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/events/:eventId/reports/:reportId/download`; `/api/v1/events/:eventId/reports/:reportId/download`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-307: GET /post-event/overview

Source: `apps/api/src/modules/12-post-event/post-event.routes.ts:913-982`. Receiver: `postEventRouter`; factory: ``.

Mounted paths: `/api/post-event/overview`; `/api/v1/post-event/overview`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-308: GET /

Source: `apps/api/src/modules/13-agent/conversation.routes.ts:118-146`. Receiver: `router`; factory: `createConversationRouter`.

Mounted paths: `/api/conversations`; `/api/v1/conversations`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: ListConversationsQuerySchema. Domain calls: IdentityResolver.authMiddleware, ConversationService.listConversations. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-309: POST /

Source: `apps/api/src/modules/13-agent/conversation.routes.ts:152-176`. Receiver: `router`; factory: `createConversationRouter`.

Mounted paths: `/api/conversations`; `/api/v1/conversations`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: CreateConversationInputSchema. Domain calls: IdentityResolver.authMiddleware, ConversationService.createConversation. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-310: GET /context/events

Source: `apps/api/src/modules/13-agent/conversation.routes.ts:182-212`. Receiver: `router`; factory: `createConversationRouter`.

Mounted paths: `/api/conversations/context/events`; `/api/v1/conversations/context/events`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-311: GET /:id

Source: `apps/api/src/modules/13-agent/conversation.routes.ts:218-236`. Receiver: `router`; factory: `createConversationRouter`.

Mounted paths: `/api/conversations/:id`; `/api/v1/conversations/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ConversationService.loadConversation. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-312: GET /:id/messages

Source: `apps/api/src/modules/13-agent/conversation.routes.ts:242-296`. Receiver: `router`; factory: `createConversationRouter`.

Mounted paths: `/api/conversations/:id/messages`; `/api/v1/conversations/:id/messages`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: ListMessagesQuerySchema. Domain calls: IdentityResolver.authMiddleware, ConversationService.loadConversation, MessageService.getRecentWindow, MessageService.listMessages. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-313: GET /:id/messages/:messageId/run-inspector

Source: `apps/api/src/modules/13-agent/conversation.routes.ts:303-323`. Receiver: `router`; factory: `createConversationRouter`.

Mounted paths: `/api/conversations/:id/messages/:messageId/run-inspector`; `/api/v1/conversations/:id/messages/:messageId/run-inspector`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, RunInspectorService.inspectMessageRun. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-314: POST /:id/messages

Source: `apps/api/src/modules/13-agent/conversation.routes.ts:329-360`. Receiver: `router`; factory: `createConversationRouter`.

Mounted paths: `/api/conversations/:id/messages`; `/api/v1/conversations/:id/messages`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: PostMessageInputSchema. Domain calls: IdentityResolver.authMiddleware, ConversationService.loadConversation, MessageService.createUserMessage. Explicit status literals: 201.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-315: POST /:id/stream

Source: `apps/api/src/modules/13-agent/conversation.routes.ts:367-367`. Receiver: `router`; factory: `createConversationRouter`.

Mounted paths: `/api/conversations/:id/stream`; `/api/v1/conversations/:id/stream`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-316: PATCH /:id/context

Source: `apps/api/src/modules/13-agent/conversation.routes.ts:373-411`. Receiver: `router`; factory: `createConversationRouter`.

Mounted paths: `/api/conversations/:id/context`; `/api/v1/conversations/:id/context`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: UpdateConversationContextInputSchema. Domain calls: IdentityResolver.authMiddleware, ConversationService.setEventId, ConversationService.setActiveMembership, ConversationService.loadConversation. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-317: PATCH /:id/pin

Source: `apps/api/src/modules/13-agent/conversation.routes.ts:417-440`. Receiver: `router`; factory: `createConversationRouter`.

Mounted paths: `/api/conversations/:id/pin`; `/api/v1/conversations/:id/pin`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware, ConversationService.pinConversation. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-318: POST /:token/decide

Source: `apps/api/src/modules/13-agent/conversation.routes.ts:456-533`. Receiver: `router`; factory: `createConfirmationRouter`.

Mounted paths: `/api/confirmations/:token/decide`; `/api/v1/confirmations/:token/decide`.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: DecideConfirmationInputSchema. Domain calls: IdentityResolver.authMiddleware, AgentConfirmationService.verifyAndExecuteConfirmation. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-319: POST /:id/stream

Source: `apps/api/src/modules/13-agent/stream.routes.ts:755-755`. Receiver: `router`; factory: `createStreamRouter`.

Mounted paths: UNRESOLVED / potentially unmounted; local path only.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-320: POST /conversations/:id/stream

Source: `apps/api/src/modules/13-agent/stream.routes.ts:758-763`. Receiver: `router`; factory: `createStreamRouter`.

Mounted paths: UNRESOLVED / potentially unmounted; local path only.

Authentication evidence: explicit auth middleware or resolver. Middleware: requireTrustedMutationOrigin; IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-321: POST /upload

Source: `apps/api/src/modules/14-infra/file.routes.ts:37-92`. Receiver: `fileRouter`; factory: ``.

Mounted paths: `/api/files/upload`; `/api/v1/files/upload`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware(); upload.single("file").

Validation symbols: UploadFileQuerySchema. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 201, 400.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-322: GET /:id/download

Source: `apps/api/src/modules/14-infra/file.routes.ts:99-172`. Receiver: `fileRouter`; factory: ``.

Mounted paths: `/api/files/:id/download`; `/api/v1/files/:id/download`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware({ optional: true }).

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 500, 404, 403.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-323: GET /:id/signed-url

Source: `apps/api/src/modules/14-infra/file.routes.ts:178-228`. Receiver: `fileRouter`; factory: ``.

Mounted paths: `/api/files/:id/signed-url`; `/api/v1/files/:id/signed-url`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: SignedUrlQuerySchema. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200, 404, 403.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-324: GET /:id

Source: `apps/api/src/modules/14-infra/file.routes.ts:234-257`. Receiver: `fileRouter`; factory: ``.

Mounted paths: `/api/files/:id`; `/api/v1/files/:id`.

Authentication evidence: explicit auth middleware or resolver. Middleware: IdentityResolver.authMiddleware().

Validation symbols: none directly extracted; inspect helper/service. Domain calls: IdentityResolver.authMiddleware. Explicit status literals: 200, 404.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-325: GET /health

Source: `apps/api/src/server.ts:1128-1144`. Receiver: `application`; factory: `createServer`.

Mounted paths: `/health`.

Authentication evidence: inspect enclosing middleware; not inferred public. Middleware: none inline.

Validation symbols: none directly extracted; inspect helper/service. Domain calls: handler/helper or direct operation; inspect source. Explicit status literals: 200.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-326: GET /health/ready

Source: `apps/api/src/server.ts:1149-1166`. Receiver: `application`; factory: `createServer`.

Mounted paths: `/health/ready`.

Authentication evidence: inspect enclosing middleware; not inferred public. Middleware: none inline.

Validation symbols: none directly extracted; inspect helper/service. Domain calls: handler/helper or direct operation; inspect source. Explicit status literals: 200, 503.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
## API-327: GET /api/v1/info

Source: `apps/api/src/server.ts:1171-1177`. Receiver: `application`; factory: `createServer`.

Mounted paths: `/api/v1/info`.

Authentication evidence: inspect enclosing middleware; not inferred public. Middleware: none inline.

Validation symbols: none directly extracted; inspect helper/service. Domain calls: handler/helper or direct operation; inspect source. Explicit status literals: none; response helper/default may apply.

Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.
