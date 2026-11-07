"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Users,
  TrendingUp,
  Plus,
  ArrowRight,
  Sparkles,
  Loader2,
  Building2,
  GraduationCap,
  CheckCircle2,
  FileText,
  AlertCircle,
  Eye,
  Clock,
  Compass,
} from "lucide-react";
import { AppShell } from "../../components/layout/AppShell";
import { StatsCard } from "../../components/ui/StatsCard";
import { EventCard } from "../../components/ui/EventCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../hooks/useAuth";
import {
  fetchDashboardData,
  type DashboardData,
  type StudentDashboardData,
  type OrganizerDashboardData,
  type AdminDashboardData,
} from "../../lib/dashboard/client";
import { cn } from "../../lib/utils";

export default function DashboardPage() {
  const { user, principal, status } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [selectedRoleView, setSelectedRoleView] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async (role?: string) => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetchDashboardData(role);
      setData(res);
    } catch (err: any) {
      console.error("Failed to load dashboard data:", err);
      setError(err.message || "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === "authenticated") {
      loadData(selectedRoleView);
    }
  }, [status, selectedRoleView]);

  const rolesUpper = (principal?.roles || []).map((r) => r.toUpperCase());
  const canSwitchToAdmin = rolesUpper.some((r) =>
    ["ADMIN", "SUPERADMIN", "UNIVERSITY_ADMIN"].includes(r),
  );
  const canSwitchToOrganizer =
    canSwitchToAdmin ||
    rolesUpper.some((r) => ["ORGANIZER", "EVENT_MANAGER", "STAFF", "HOD", "FACULTY"].includes(r));

  return (
    <AppShell title="Dashboard">
      <div className="space-y-8">
        {/* Role View Switcher Tabs (if user has permissions) */}
        {(canSwitchToOrganizer || canSwitchToAdmin) && (
          <div className="flex items-center justify-between pb-1 flex-wrap gap-3">
            <div className="flex items-center gap-1.5 p-1 rounded-[12px] bg-ef-surface border border-ef-border shadow-xs">
              <button
                type="button"
                onClick={() => setSelectedRoleView("STUDENT")}
                className={cn(
                  "px-3 py-1.5 rounded-[9px] text-xs font-semibold transition-all",
                  data?.role === "STUDENT"
                    ? "bg-ef-sage text-ef-teal shadow-xs"
                    : "text-ef-textMuted hover:text-ef-text",
                )}
              >
                Student View
              </button>
              <button
                type="button"
                onClick={() => setSelectedRoleView("ORGANIZER")}
                className={cn(
                  "px-3 py-1.5 rounded-[9px] text-xs font-semibold transition-all",
                  data?.role === "ORGANIZER"
                    ? "bg-ef-sage text-ef-teal shadow-xs"
                    : "text-ef-textMuted hover:text-ef-text",
                )}
              >
                Organizer View
              </button>
              {canSwitchToAdmin && (
                <button
                  type="button"
                  onClick={() => setSelectedRoleView("ADMIN")}
                  className={cn(
                    "px-3 py-1.5 rounded-[9px] text-xs font-semibold transition-all",
                    data?.role === "ADMIN"
                      ? "bg-ef-sage text-ef-teal shadow-xs"
                      : "text-ef-textMuted hover:text-ef-text",
                  )}
                >
                  Administrator View
                </button>
              )}
            </div>

            <span className="text-xs text-ef-textMuted font-medium">
              Active Context: <strong className="text-ef-text">{data?.university.name}</strong>
            </span>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="space-y-6">
            <div className="h-44 rounded-[18px] bg-ef-surface border border-ef-border animate-pulse" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-32 rounded-[18px] bg-ef-surface border border-ef-border animate-pulse" />
              ))}
            </div>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="bg-ef-surface border border-ef-border rounded-[18px] p-8 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-ef-danger mx-auto" />
            <div>
              <h3 className="font-display font-bold text-lg text-ef-text">
                Unable to load dashboard
              </h3>
              <p className="text-xs text-ef-textMuted mt-1">{error}</p>
            </div>
            <Button variant="primary" size="sm" onClick={() => loadData(selectedRoleView)}>
              Retry Loading
            </Button>
          </div>
        )}

        {/* Loaded Data */}
        {!loading && !error && data && (
          <>
            {/* 1. STUDENT VIEW */}
            {data.role === "STUDENT" && (
              <StudentDashboardContent data={data as StudentDashboardData} user={user} />
            )}

            {/* 2. ORGANIZER VIEW */}
            {data.role === "ORGANIZER" && (
              <OrganizerDashboardContent data={data as OrganizerDashboardData} user={user} />
            )}

            {/* 3. ADMIN VIEW */}
            {data.role === "ADMIN" && (
              <AdminDashboardContent data={data as AdminDashboardData} user={user} />
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

// ===========================================================================
// SUB-COMPONENTS FOR EACH ROLE
// ===========================================================================

function StudentDashboardContent({
  data,
  user,
}: {
  data: StudentDashboardData;
  user: any;
}) {
  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-ef-surface border border-ef-border rounded-[18px] p-6 sm:p-8 shadow-[0_2px_8px_rgba(32,42,53,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-ef-sage text-ef-sageFg border border-ef-border/50">
              Student Workspace
            </span>
            <span className="text-xs text-ef-textMuted">{data.university.name}</span>
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-ef-text tracking-tight">
            Welcome back, {user?.fullName || "Student"}
          </h2>
          <p className="text-xs sm:text-sm text-ef-textMuted max-w-xl leading-relaxed">
            Discover upcoming campus competitions, symposiums, and cultural festivals. Track your registrations and stay connected with student life.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/discover"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-ef-primary text-ef-primaryText hover:bg-ef-primaryHover text-xs font-semibold shadow-xs transition-colors"
          >
            <Compass className="w-4 h-4" />
            <span>Discover Events</span>
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <StatsCard
          label="Upcoming Campus Events"
          value={data.metrics.upcomingEventsCount}
          icon={<Calendar className="w-5 h-5 text-ef-teal" />}
          iconVariant="sage"
        />
        <StatsCard
          label="My Registrations"
          value={data.metrics.myRegistrationsCount}
          icon={<CheckCircle2 className="w-5 h-5 text-ef-lavenderFg" />}
          iconVariant="lavender"
        />
        <StatsCard
          label="Campus Affiliation"
          value={data.university.name.split(" ")[0] || "University"}
          icon={<GraduationCap className="w-5 h-5 text-ef-blueFg" />}
          iconVariant="blue"
        />
      </div>

      {/* Upcoming Events Catalog */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-lg text-ef-text">
              Upcoming Campus Events
            </h3>
            <p className="text-xs text-ef-textMuted">
              Open registrations and scheduled symposiums across campus.
            </p>
          </div>
          <Link
            href="/discover"
            className="text-xs font-semibold text-ef-teal hover:underline flex items-center gap-1"
          >
            <span>Browse All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {data.upcomingEvents.length === 0 ? (
          <div className="p-8 rounded-[18px] bg-ef-surface border border-ef-border text-center space-y-2">
            <Calendar className="w-8 h-8 text-ef-textMuted mx-auto" />
            <div className="font-semibold text-sm text-ef-text">No upcoming events found</div>
            <p className="text-xs text-ef-textMuted">
              Check back soon as clubs and departments schedule new campus activities.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.upcomingEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </div>

      {/* My Registrations Section */}
      {data.myRegistrations.length > 0 && (
        <div className="space-y-4">
          <h3 className="font-display font-bold text-lg text-ef-text">
            My Event Registrations
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data.myRegistrations.map((reg) => (
              <div
                key={reg.id}
                className="p-5 rounded-[16px] bg-ef-surface border border-ef-border shadow-xs flex items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={reg.status} size="sm" />
                    <span className="text-[11px] font-mono text-ef-textMuted">
                      #{reg.registrationNumber}
                    </span>
                  </div>
                  <h4 className="font-display font-bold text-sm text-ef-text">
                    {reg.event.title}
                  </h4>
                  <div className="text-xs text-ef-textMuted">
                    {new Date(reg.event.startTime).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}{" "}
                    • {reg.event.location || "Campus Quad"}
                  </div>
                </div>

                <Link
                  href={`/events/${reg.event.id}`}
                  className="px-3 py-1.5 rounded-[10px] bg-ef-surfaceSecondary hover:bg-ef-border text-xs font-semibold text-ef-text transition-colors"
                >
                  View Pass
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function OrganizerDashboardContent({
  data,
  user,
}: {
  data: OrganizerDashboardData;
  user: any;
}) {
  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-ef-surface border border-ef-border rounded-[18px] p-6 sm:p-8 shadow-[0_2px_8px_rgba(32,42,53,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-ef-sage text-ef-sageFg border border-ef-border/50">
              Organizer Workspace
            </span>
            <span className="text-xs text-ef-textMuted">{data.university.name}</span>
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-ef-text tracking-tight">
            Welcome back, {user?.fullName || "Organizer"}
          </h2>
          <p className="text-xs sm:text-sm text-ef-textMuted max-w-xl leading-relaxed">
            Plan, coordinate, and publish university campus events with authorized governance,
            deterministic approvals, and real-time operations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            href="/events/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] bg-ef-primary text-ef-primaryText hover:bg-ef-primaryHover text-xs font-semibold shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create Event</span>
          </Link>

          <Link
            href="/calendar"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] bg-ef-aquaSubtle text-ef-aquaFg hover:bg-ef-aquaBorder/40 text-xs font-semibold transition-colors border border-ef-aquaBorder"
          >
            <Calendar className="w-4 h-4 text-ef-aqua" />
            <span>Campus Calendar</span>
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatsCard
          label="Total Managed Events"
          value={data.metrics.totalManagedEvents}
          icon={<Calendar className="w-5 h-5 text-ef-plum" />}
          iconVariant="plum"
        />
        <StatsCard
          label="Upcoming Events"
          value={data.metrics.upcomingEventsCount}
          icon={<TrendingUp className="w-5 h-5 text-ef-aqua" />}
          iconVariant="aqua"
        />
        <StatsCard
          label="Drafts & In Review"
          value={data.metrics.draftEventsCount}
          icon={<FileText className="w-5 h-5 text-ef-coral" />}
          iconVariant="coral"
        />
        <StatsCard
          label="Published Events"
          value={data.metrics.publishedEventsCount}
          icon={<CheckCircle2 className="w-5 h-5 text-ef-mint" />}
          iconVariant="mint"
        />
      </div>

      {/* Draft Events Requiring Attention */}
      {data.draftsNeedingAttention.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-lg text-ef-text">
              Drafts Requiring Attention
            </h3>
            <span className="text-xs text-ef-textMuted">
              {data.draftsNeedingAttention.length} draft proposals
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data.draftsNeedingAttention.map((draft) => (
              <div
                key={draft.id}
                className="p-5 rounded-[16px] bg-ef-surface border border-ef-border shadow-xs flex items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <StatusBadge status={draft.status} size="sm" />
                  <h4 className="font-display font-bold text-sm text-ef-text">
                    {draft.title}
                  </h4>
                  <div className="text-xs text-ef-textMuted">
                    Last modified: {new Date(draft.updatedAt).toLocaleDateString()}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/events/${draft.id}/edit`}
                    className="px-3 py-1.5 rounded-[10px] bg-ef-surfaceSecondary hover:bg-ef-border text-xs font-semibold text-ef-text transition-colors"
                  >
                    Edit Draft
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Managed Events Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-lg text-ef-text">
              Managed Events
            </h3>
            <p className="text-xs text-ef-textMuted">
              Campus symposiums, hackathons, and ceremonies managed by your team.
            </p>
          </div>
          <Link
            href="/events"
            className="text-xs font-semibold text-ef-teal hover:underline flex items-center gap-1"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {data.managedEvents.length === 0 ? (
          <div className="p-8 rounded-[18px] bg-ef-surface border border-ef-border text-center space-y-2">
            <Calendar className="w-8 h-8 text-ef-textMuted mx-auto" />
            <div className="font-semibold text-sm text-ef-text">No events created yet</div>
            <p className="text-xs text-ef-textMuted">
              Start by creating your first event proposal or agenda.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.managedEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function AdminDashboardContent({
  data,
  user,
}: {
  data: AdminDashboardData;
  user: any;
}) {
  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-ef-surface border border-ef-border rounded-[18px] p-6 sm:p-8 shadow-[0_2px_8px_rgba(32,42,53,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-ef-sage text-ef-sageFg border border-ef-border/50">
              University Administration
            </span>
            <span className="text-xs text-ef-textMuted">{data.university.name}</span>
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-ef-text tracking-tight">
            Campus Overview & Governance
          </h2>
          <p className="text-xs sm:text-sm text-ef-textMuted max-w-xl leading-relaxed">
            Institutional overview of active members, academic departments, student clubs, and campus event performance metrics.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/events/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] bg-ef-primary text-ef-primaryText hover:bg-ef-primaryHover text-xs font-semibold shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create Campus Event</span>
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatsCard
          label="Active Campus Members"
          value={data.metrics.totalMembers}
          icon={<Users className="w-5 h-5 text-ef-aqua" />}
          iconVariant="aqua"
        />
        <StatsCard
          label="Academic Departments"
          value={data.metrics.totalDepartments}
          icon={<Building2 className="w-5 h-5 text-ef-periwinkle" />}
          iconVariant="periwinkle"
        />
        <StatsCard
          label="Registered Student Clubs"
          value={data.metrics.totalClubs}
          icon={<GraduationCap className="w-5 h-5 text-ef-golden" />}
          iconVariant="golden"
        />
        <StatsCard
          label="Total Events Organized"
          value={data.metrics.totalEvents}
          icon={<Calendar className="w-5 h-5 text-ef-plum" />}
          iconVariant="plum"
        />
      </div>

      {/* Event Lifecycle Breakdown */}
      <div className="bg-ef-surface border border-ef-border rounded-[18px] p-6 shadow-[0_2px_8px_rgba(32,42,53,0.04)] space-y-4">
        <h3 className="font-display font-bold text-base text-ef-text">
          Campus Event Lifecycle Distribution
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div className="p-4 rounded-[12px] bg-ef-surfaceSecondary border border-ef-border">
            <div className="text-2xl font-bold font-display text-ef-teal">
              {data.eventStats.published}
            </div>
            <div className="text-xs text-ef-textMuted mt-1">Published & Open</div>
          </div>
          <div className="p-4 rounded-[12px] bg-ef-surfaceSecondary border border-ef-border">
            <div className="text-2xl font-bold font-display text-ef-warning">
              {data.eventStats.draft}
            </div>
            <div className="text-xs text-ef-textMuted mt-1">Drafts & Proposals</div>
          </div>
          <div className="p-4 rounded-[12px] bg-ef-surfaceSecondary border border-ef-border">
            <div className="text-2xl font-bold font-display text-ef-completed">
              {data.eventStats.completed}
            </div>
            <div className="text-xs text-ef-textMuted mt-1">Completed Events</div>
          </div>
          <div className="p-4 rounded-[12px] bg-ef-surfaceSecondary border border-ef-border">
            <div className="text-2xl font-bold font-display text-ef-danger">
              {data.eventStats.cancelled}
            </div>
            <div className="text-xs text-ef-textMuted mt-1">Cancelled Events</div>
          </div>
        </div>
      </div>

      {/* Recent Events Across Campus */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-lg text-ef-text">
            Recent Campus Activities
          </h3>
          <Link
            href="/events"
            className="text-xs font-semibold text-ef-teal hover:underline flex items-center gap-1"
          >
            <span>View All Events</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.recentEvents.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      </div>
    </div>
  );
}
