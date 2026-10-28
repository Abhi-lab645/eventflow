import {
  prisma,
  EventStatus,
  MembershipStatus,
  withTenantContext,
} from "@eventflow/db";
import type { SessionPrincipal } from "@eventflow/shared";

export type DashboardRoleView = "STUDENT" | "ORGANIZER" | "ADMIN" | "HOD";

export interface StudentDashboardDto {
  role: "STUDENT";
  availableRoles: string[];
  university: { id: string; name: string; slug: string };
  metrics: {
    upcomingEventsCount: number;
    myRegistrationsCount: number;
  };
  upcomingEvents: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    eventType: string;
    startTime: Date;
    endTime: Date;
    location: string | null;
    maxCapacity: number | null;
    bannerUrl: string | null;
    category: { id: string; name: string; code: string } | null;
  }>;
  myRegistrations: Array<{
    id: string;
    status: string;
    registrationNumber: string;
    qrCode: string | null;
    createdAt: Date;
    event: {
      id: string;
      title: string;
      slug: string;
      startTime: Date;
      location: string | null;
      bannerUrl: string | null;
      category: { id: string; name: string; code: string } | null;
    };
  }>;
}

export interface OrganizerDashboardDto {
  role: "ORGANIZER";
  availableRoles: string[];
  university: { id: string; name: string; slug: string };
  metrics: {
    totalManagedEvents: number;
    upcomingEventsCount: number;
    draftEventsCount: number;
    publishedEventsCount: number;
  };
  managedEvents: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    eventType: string;
    startTime: Date;
    endTime: Date;
    location: string | null;
    maxCapacity: number | null;
    bannerUrl: string | null;
    category: { id: string; name: string; code: string } | null;
  }>;
  draftsNeedingAttention: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    updatedAt: Date;
    category: { id: string; name: string; code: string } | null;
  }>;
}

export interface AdminDashboardDto {
  role: "ADMIN";
  availableRoles: string[];
  university: { id: string; name: string; slug: string };
  metrics: {
    totalMembers: number;
    totalDepartments: number;
    totalClubs: number;
    totalEvents: number;
    publishedEvents: number;
    draftEvents: number;
    completedEvents: number;
  };
  eventStats: {
    total: number;
    published: number;
    draft: number;
    completed: number;
    cancelled: number;
  };
  recentEvents: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    eventType: string;
    startTime: Date;
    location: string | null;
    bannerUrl: string | null;
    category: { id: string; name: string; code: string } | null;
  }>;
}

export type DashboardResponseDto =
  | StudentDashboardDto
  | OrganizerDashboardDto
  | AdminDashboardDto;

export class DashboardService {
  /**
   * Resolves the effective presentation role for the dashboard view.
   */
  static resolvePresentationRole(
    principal: SessionPrincipal,
    requestedRole?: string,
  ): DashboardRoleView {
    const rolesUpper = (principal.roles || []).map((r) => r.toUpperCase());
    const reqUpper = requestedRole?.toUpperCase();

    const isAdmin = rolesUpper.some((r) =>
      ["ADMIN", "SUPERADMIN", "UNIVERSITY_ADMIN"].includes(r),
    );
    const isOrganizer = rolesUpper.some((r) =>
      ["ORGANIZER", "EVENT_MANAGER", "STAFF"].includes(r),
    );
    const isHod = rolesUpper.some((r) => ["HOD", "FACULTY", "DEAN"].includes(r));

    if (reqUpper === "ADMIN" && isAdmin) return "ADMIN";
    if (reqUpper === "ORGANIZER" && (isOrganizer || isAdmin)) return "ORGANIZER";
    if (reqUpper === "STUDENT") return "STUDENT";

    if (isAdmin) return "ADMIN";
    if (isOrganizer) return "ORGANIZER";
    if (isHod) return "ORGANIZER"; // HOD workspace presents organizer & review controls
    return "STUDENT";
  }

  /**
   * Retrieves deterministic dashboard analytics scoped strictly to the caller's active university.
   */
  static async getDashboardData(
    principal: SessionPrincipal,
    requestedRole?: string,
  ): Promise<DashboardResponseDto> {
    const activeUniversityId = principal.universityId;
    const effectiveRole = this.resolvePresentationRole(principal, requestedRole);

    return withTenantContext(
      activeUniversityId,
      async (tx) => {
        // Resolve University metadata
        const university = await tx.university.findUniqueOrThrow({
          where: { id: activeUniversityId },
          select: { id: true, name: true, slug: true },
        });

        // -------------------------------------------------------------------
        // 1. STUDENT PRESENTATION
        // -------------------------------------------------------------------
        if (effectiveRole === "STUDENT") {
          const rawUpcomingEvents = await tx.event.findMany({
            where: {
              universityId: activeUniversityId,
              visibility: "PUBLIC",
              status: {
                in: [
                  EventStatus.PUBLISHED,
                  EventStatus.REGISTRATION_OPEN,
                  EventStatus.REGISTRATION_CLOSED,
                  EventStatus.ONGOING,
                ],
              },
              deletedAt: null,
            },
            select: {
              id: true,
              title: true,
              slug: true,
              status: true,
              eventType: true,
              startTime: true,
              endTime: true,
              maxCapacity: true,
              bannerUrl: true,
              campus: { select: { name: true } },
              club: { select: { name: true } },
              category: { select: { id: true, name: true, code: true } },
            },
            orderBy: { startTime: "asc" },
            take: 6,
          });

          const upcomingEvents = rawUpcomingEvents.map((e) => ({
            id: e.id,
            title: e.title,
            slug: e.slug,
            status: e.status,
            eventType: e.eventType,
            startTime: e.startTime,
            endTime: e.endTime,
            location: e.campus?.name || e.club?.name || "Main Campus",
            maxCapacity: e.maxCapacity,
            bannerUrl: e.bannerUrl,
            category: e.category,
          }));

          const upcomingEventsCount = await tx.event.count({
            where: {
              universityId: activeUniversityId,
              visibility: "PUBLIC",
              status: {
                in: [
                  EventStatus.PUBLISHED,
                  EventStatus.REGISTRATION_OPEN,
                  EventStatus.REGISTRATION_CLOSED,
                  EventStatus.ONGOING,
                ],
              },
              deletedAt: null,
            },
          });

          const rawRegistrations = await tx.registration.findMany({
            where: {
              universityId: activeUniversityId,
              userId: principal.userId,
            },
            select: {
              id: true,
              status: true,
              registrationNumber: true,
              qrCode: true,
              createdAt: true,
              event: {
                select: {
                  id: true,
                  title: true,
                  slug: true,
                  startTime: true,
                  bannerUrl: true,
                  campus: { select: { name: true } },
                  club: { select: { name: true } },
                  category: { select: { id: true, name: true, code: true } },
                },
              },
            },
            orderBy: { createdAt: "desc" },
            take: 4,
          });

          const registrations = rawRegistrations.map((r) => ({
            id: r.id,
            status: r.status,
            registrationNumber: r.registrationNumber,
            qrCode: r.qrCode,
            createdAt: r.createdAt,
            event: {
              id: r.event.id,
              title: r.event.title,
              slug: r.event.slug,
              startTime: r.event.startTime,
              location: r.event.campus?.name || r.event.club?.name || "Main Campus",
              bannerUrl: r.event.bannerUrl,
              category: r.event.category,
            },
          }));

          const myRegistrationsCount = await tx.registration.count({
            where: {
              universityId: activeUniversityId,
              userId: principal.userId,
            },
          });

          return {
            role: "STUDENT",
            availableRoles: principal.roles,
            university,
            metrics: {
              upcomingEventsCount,
              myRegistrationsCount,
            },
            upcomingEvents,
            myRegistrations: registrations,
          };
        }

        // -------------------------------------------------------------------
        // 2. ORGANIZER PRESENTATION
        // -------------------------------------------------------------------
        if (effectiveRole === "ORGANIZER") {
          const totalManagedEvents = await tx.event.count({
            where: {
              universityId: activeUniversityId,
              deletedAt: null,
            },
          });

          const upcomingEventsCount = await tx.event.count({
            where: {
              universityId: activeUniversityId,
              status: {
                in: [
                  EventStatus.PUBLISHED,
                  EventStatus.REGISTRATION_OPEN,
                  EventStatus.REGISTRATION_CLOSED,
                  EventStatus.ONGOING,
                ],
              },
              deletedAt: null,
            },
          });

          const draftEventsCount = await tx.event.count({
            where: {
              universityId: activeUniversityId,
              status: {
                in: [
                  EventStatus.DRAFT,
                  EventStatus.PROPOSED,
                  EventStatus.UNDER_REVIEW,
                ],
              },
              deletedAt: null,
            },
          });

          const publishedEventsCount = await tx.event.count({
            where: {
              universityId: activeUniversityId,
              status: {
                in: [EventStatus.PUBLISHED, EventStatus.REGISTRATION_OPEN],
              },
              deletedAt: null,
            },
          });

          const rawManagedEvents = await tx.event.findMany({
            where: {
              universityId: activeUniversityId,
              deletedAt: null,
            },
            select: {
              id: true,
              title: true,
              slug: true,
              status: true,
              eventType: true,
              startTime: true,
              endTime: true,
              maxCapacity: true,
              bannerUrl: true,
              campus: { select: { name: true } },
              club: { select: { name: true } },
              category: { select: { id: true, name: true, code: true } },
            },
            orderBy: { startTime: "asc" },
            take: 6,
          });

          const managedEvents = rawManagedEvents.map((e) => ({
            id: e.id,
            title: e.title,
            slug: e.slug,
            status: e.status,
            eventType: e.eventType,
            startTime: e.startTime,
            endTime: e.endTime,
            location: e.campus?.name || e.club?.name || "Main Campus",
            maxCapacity: e.maxCapacity,
            bannerUrl: e.bannerUrl,
            category: e.category,
          }));

          const draftsNeedingAttention = await tx.event.findMany({
            where: {
              universityId: activeUniversityId,
              status: {
                in: [
                  EventStatus.DRAFT,
                  EventStatus.PROPOSED,
                  EventStatus.UNDER_REVIEW,
                ],
              },
              deletedAt: null,
            },
            select: {
              id: true,
              title: true,
              slug: true,
              status: true,
              updatedAt: true,
              category: { select: { id: true, name: true, code: true } },
            },
            orderBy: { updatedAt: "desc" },
            take: 4,
          });

          return {
            role: "ORGANIZER",
            availableRoles: principal.roles,
            university,
            metrics: {
              totalManagedEvents,
              upcomingEventsCount,
              draftEventsCount,
              publishedEventsCount,
            },
            managedEvents,
            draftsNeedingAttention,
          };
        }

        // -------------------------------------------------------------------
        // 3. ADMINISTRATOR PRESENTATION
        // -------------------------------------------------------------------
        const totalMembers = await tx.universityMembership.count({
          where: {
            universityId: activeUniversityId,
            membershipStatus: MembershipStatus.ACTIVE,
            leftAt: null,
          },
        });

        const totalDepartments = await tx.department.count({
          where: {
            universityId: activeUniversityId,
            deletedAt: null,
          },
        });

        const totalClubs = await tx.club.count({
          where: {
            universityId: activeUniversityId,
            deletedAt: null,
          },
        });

        const [
          totalEvents,
          publishedEvents,
          draftEvents,
          completedEvents,
          cancelledEvents,
        ] = await Promise.all([
          tx.event.count({ where: { universityId: activeUniversityId, deletedAt: null } }),
          tx.event.count({
            where: {
              universityId: activeUniversityId,
              status: { in: [EventStatus.PUBLISHED, EventStatus.REGISTRATION_OPEN] },
              deletedAt: null,
            },
          }),
          tx.event.count({
            where: {
              universityId: activeUniversityId,
              status: { in: [EventStatus.DRAFT, EventStatus.PROPOSED, EventStatus.UNDER_REVIEW] },
              deletedAt: null,
            },
          }),
          tx.event.count({
            where: {
              universityId: activeUniversityId,
              status: EventStatus.COMPLETED,
              deletedAt: null,
            },
          }),
          tx.event.count({
            where: {
              universityId: activeUniversityId,
              status: EventStatus.CANCELLED,
              deletedAt: null,
            },
          }),
        ]);

        const rawRecentEvents = await tx.event.findMany({
          where: {
            universityId: activeUniversityId,
            deletedAt: null,
          },
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            eventType: true,
            startTime: true,
            bannerUrl: true,
            campus: { select: { name: true } },
            club: { select: { name: true } },
            category: { select: { id: true, name: true, code: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 6,
        });

        const recentEvents = rawRecentEvents.map((e) => ({
          id: e.id,
          title: e.title,
          slug: e.slug,
          status: e.status,
          eventType: e.eventType,
          startTime: e.startTime,
          location: e.campus?.name || e.club?.name || "Main Campus",
          bannerUrl: e.bannerUrl,
          category: e.category,
        }));

        return {
          role: "ADMIN",
          availableRoles: principal.roles,
          university,
          metrics: {
            totalMembers,
            totalDepartments,
            totalClubs,
            totalEvents,
            publishedEvents,
            draftEvents,
            completedEvents,
          },
          eventStats: {
            total: totalEvents,
            published: publishedEvents,
            draft: draftEvents,
            completed: completedEvents,
            cancelled: cancelledEvents,
          },
          recentEvents,
        };
      },
      { userId: principal.userId, membershipId: principal.membershipId },
    );
  }
}
