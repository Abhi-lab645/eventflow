"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Edit,
  Sparkles,
  ArrowLeft,
  CalendarDays,
  Mic2,
  FileText,
  Building2,
  CheckCircle2,
  CheckSquare,
  Wallet,
  Receipt,
  BookOpen,
  Megaphone,
  ListChecks,
  Activity,
  AlertTriangle,
  Radio,
  Trophy,
  Award,
  Scroll,
  MessageSquare,
  BarChart3,
  FileCheck2,
  Scale,
  Flag,
} from "lucide-react";
import { StatusBadge } from "../ui/StatusBadge";
import { type EventDetailItem } from "../../lib/events/client";

interface EventWorkspaceHeaderProps {
  event: EventDetailItem;
  activeTab:
    | "overview"
    | "schedule"
    | "sessions"
    | "edit"
    | "proposal"
    | "teams"
    | "staff"
    | "tasks"
    | "budget"
    | "expenses"
    | "ledger"
    | "announcements"
    | "readiness"
    | "live-ops"
    | "incidents"
    | "updates"
    | "competition"
    | "judging"
    | "results"
    | "certificates"
    | "feedback"
    | "post-event"
    | "analytics"
    | "reports"
    | "reconciliation";
  canEdit?: boolean;
}

export function EventWorkspaceHeader({
  event,
  activeTab,
  canEdit = false,
}: EventWorkspaceHeaderProps) {
  const pathname = usePathname();
  const eventId = event.id;

  const startDate = new Date(event.startTime);
  const endDate = new Date(event.endTime);

  const formattedDate = startDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const formattedTime = `${startDate.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  })} - ${endDate.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  })}`;

  const categoryCode = event.category?.code?.toUpperCase() || "";
  const categoryName = event.category?.name?.toLowerCase() || "";
  let defaultBanner: string | null = null;
  if (categoryCode.includes("CULTUR") || categoryName.includes("cultur") || categoryName.includes("art")) {
    defaultBanner = "/events/cultural-performing-arts.jpg";
  } else if (
    categoryCode.includes("TECH") ||
    categoryCode.includes("HACK") ||
    categoryName.includes("tech") ||
    categoryName.includes("hack")
  ) {
    defaultBanner = "/events/technical-hackathons.jpg";
  }
  const bannerSrc = event.bannerUrl || defaultBanner;

  const tabs = [
    {
      id: "overview",
      label: "Overview",
      href: `/events/${eventId}`,
      icon: FileText,
    },
    {
      id: "schedule",
      label: "Schedule & Agenda",
      href: `/events/${eventId}/schedule`,
      icon: CalendarDays,
    },
    {
      id: "sessions",
      label: "Sessions & Speakers",
      href: `/events/${eventId}/sessions`,
      icon: Mic2,
    },
    {
      id: "proposal",
      label: "Proposal Dossier",
      href: `/events/${eventId}/proposal`,
      icon: FileText,
    },
    {
      id: "teams",
      label: "Teams",
      href: `/events/${eventId}/teams`,
      icon: Users,
    },
    {
      id: "staff",
      label: "Staff & Duties",
      href: `/events/${eventId}/staff`,
      icon: CheckCircle2,
    },
    {
      id: "tasks",
      label: "Tasks & Kanban",
      href: `/events/${eventId}/tasks`,
      icon: CheckSquare,
    },
    {
      id: "announcements",
      label: "Announcements",
      href: `/events/${eventId}/announcements`,
      icon: Megaphone,
    },
    {
      id: "budget",
      label: "Budget",
      href: `/events/${eventId}/budget`,
      icon: Wallet,
    },
    {
      id: "expenses",
      label: "Expenses",
      href: `/events/${eventId}/expenses`,
      icon: Receipt,
    },
    {
      id: "ledger",
      label: "Ledger",
      href: `/events/${eventId}/finance/ledger`,
      icon: BookOpen,
    },
    {
      id: "readiness",
      label: "Readiness",
      href: `/events/${eventId}/readiness`,
      icon: ListChecks,
    },
    {
      id: "live-ops",
      label: "Live Ops",
      href: `/events/${eventId}/live-ops`,
      icon: Activity,
    },
    {
      id: "incidents",
      label: "Incidents",
      href: `/events/${eventId}/incidents`,
      icon: AlertTriangle,
    },
    {
      id: "updates",
      label: "Live Updates",
      href: `/events/${eventId}/updates`,
      icon: Radio,
    },
    {
      id: "competition",
      label: "Competition",
      href: `/events/${eventId}/competition`,
      icon: Trophy,
    },
    {
      id: "judging",
      label: "Judging",
      href: `/events/${eventId}/judging`,
      icon: Award,
    },
    {
      id: "results",
      label: "Results",
      href: `/events/${eventId}/results`,
      icon: Trophy,
    },
    {
      id: "certificates",
      label: "Certificates",
      href: `/events/${eventId}/certificates`,
      icon: Scroll,
    },
    {
      id: "feedback",
      label: "Feedback",
      href: `/events/${eventId}/feedback`,
      icon: MessageSquare,
    },
    {
      id: "post-event",
      label: "Post-Event Hub",
      href: `/events/${eventId}/post-event`,
      icon: Flag,
    },
    {
      id: "analytics",
      label: "Analytics",
      href: `/events/${eventId}/analytics`,
      icon: BarChart3,
    },
    {
      id: "reports",
      label: "Executive Reports",
      href: `/events/${eventId}/reports`,
      icon: FileCheck2,
    },
    {
      id: "reconciliation",
      label: "Reconciliation & Settlement",
      href: `/events/${eventId}/finance/reconciliation`,
      icon: Scale,
    },
    ...(canEdit
      ? [
          {
            id: "edit",
            label: "Edit Event",
            href: `/events/${eventId}/edit`,
            icon: Edit,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-4">
      {/* Top Breadcrumb & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Link
          href="/events"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ef-textMuted hover:text-ef-text transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Events Catalog</span>
        </Link>

        <div className="flex items-center gap-2.5">
          <Link
            href="/chat"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-ef-lavender text-ef-lavenderFg text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            <Sparkles className="w-3.5 h-3.5 text-ef-lavenderFg" />
            <span>AI Copilot</span>
          </Link>

          {canEdit && activeTab !== "edit" && (
            <Link
              href={`/events/${eventId}/edit`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-ef-surfaceSecondary hover:bg-ef-border border border-ef-border text-xs font-semibold text-ef-text transition-colors"
            >
              <Edit className="w-3.5 h-3.5 text-ef-textMuted" />
              <span>Edit Details</span>
            </Link>
          )}
        </div>
      </div>

      {/* Main Workspace Header Card */}
      <div className="bg-ef-surface border border-ef-border rounded-[18px] overflow-hidden shadow-xs">
        {/* Banner Strip */}
        <div className="relative h-28 sm:h-36 w-full bg-ef-surfaceSecondary overflow-hidden">
          {bannerSrc ? (
            <img
              src={bannerSrc}
              alt={event.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-r from-ef-teal/15 via-ef-surface to-ef-lavender/15 flex items-center justify-center">
              <Calendar className="w-10 h-10 text-ef-teal/40" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ef-surface/90 via-ef-surface/30 to-transparent" />

          {/* Badges Overlay */}
          <div className="absolute top-3 left-4 flex items-center gap-2">
            <StatusBadge status={event.status} size="sm" />
            {event.category && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-ef-surface/95 text-ef-text border border-ef-border shadow-xs">
                {event.category.name}
              </span>
            )}
          </div>
        </div>

        {/* Content & Metadata */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <h1 className="font-display font-extrabold text-xl sm:text-2xl lg:text-3xl text-ef-text tracking-tight">
              {event.title}
            </h1>
            {event.shortDescription && (
              <p className="text-xs sm:text-sm text-ef-textMuted line-clamp-2 max-w-3xl">
                {event.shortDescription}
              </p>
            )}
          </div>

          {/* Compact Metadata Chips */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs text-ef-textMuted pt-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-ef-surfaceSecondary font-medium text-ef-text">
              <Calendar className="w-3.5 h-3.5 text-ef-teal" />
              <span>{formattedDate}</span>
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-ef-surfaceSecondary font-medium text-ef-text">
              <Clock className="w-3.5 h-3.5 text-ef-teal" />
              <span>{formattedTime}</span>
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-ef-surfaceSecondary font-medium text-ef-text">
              <MapPin className="w-3.5 h-3.5 text-ef-teal" />
              <span>{event.campus ? event.campus.name : "Main Campus"}</span>
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-ef-surfaceSecondary font-medium text-ef-text">
              <Users className="w-3.5 h-3.5 text-ef-teal" />
              <span>{event.maxCapacity ? `${event.maxCapacity.toLocaleString()} max` : "Open capacity"}</span>
            </div>

            {event.club && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-ef-surfaceSecondary font-medium text-ef-text">
                <Building2 className="w-3.5 h-3.5 text-ef-teal" />
                <span>{event.club.name}</span>
              </div>
            )}
          </div>

          {/* Sub-navigation Tabs Strip */}
          <div className="pt-3 border-t border-ef-border flex items-center gap-1 overflow-x-auto scrollbar-none">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <Link
                  key={tab.id}
                  href={tab.href}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-ef-sage text-ef-teal shadow-xs border border-ef-teal/20"
                      : "text-ef-textMuted hover:text-ef-text hover:bg-ef-surfaceSecondary"
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? "text-ef-teal" : "text-ef-textMuted"}`} />
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
