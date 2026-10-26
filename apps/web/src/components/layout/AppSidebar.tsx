"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calendar,
  Home,
  Users,
  CheckSquare,
  BarChart3,
  Sparkles,
  Settings,
  HelpCircle,
  LogOut,
  ChevronDown,
  FileText,
  ShieldCheck,
  Building2,
  Package,
  Ticket,
  Receipt,
  Wallet,
  Megaphone,
  Bell,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useNotifications } from "../../hooks/useNotifications";
import { cn } from "../../lib/utils";

interface AppSidebarProps {
  className?: string;
  onNavigate?: () => void;
}

export function AppSidebar({ className, onNavigate }: AppSidebarProps) {
  const pathname = usePathname();
  const { user, principal, logout } = useAuth();
  const { unreadCount } = useNotifications();

  const primaryRole = principal?.roles?.[0]
    ? principal.roles[0].replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
    : "Member";

  const mainNavItems = [
    { label: "Home", href: "/dashboard", icon: Home },
    { label: "Announcements", href: "/announcements", icon: Megaphone },
    {
      label: "Notifications",
      href: "/notifications",
      icon: Bell,
      badge: unreadCount > 0 ? (unreadCount > 99 ? "99+" : String(unreadCount)) : undefined,
      badgeHighlight: unreadCount > 0,
    },
    { label: "Events", href: "/events", icon: Calendar },
    { label: "Proposals", href: "/proposals", icon: FileText },
    { label: "Approvals", href: "/approvals", icon: ShieldCheck },
    { label: "Venues", href: "/venues", icon: Building2 },
    { label: "Resources", href: "/resources", icon: Package },
    { label: "Calendar", href: "/calendar", icon: Calendar },
    { label: "My Tasks", href: "/my-tasks", icon: CheckSquare },
    { label: "My Teams", href: "/my-event-teams", icon: Users },
    { label: "My Registrations", href: "/my-registrations", icon: Users },
    { label: "My Tickets", href: "/my-tickets", icon: Ticket },
    { label: "My Expenses", href: "/my-expense-requests", icon: Receipt },
    ...(principal?.roles?.some((r: string) => ["FINANCE_OFFICER", "UNIVERSITY_ADMIN"].includes(r)) || principal?.isSuperadmin
      ? [
          { label: "University Budgets", href: "/budgets", icon: Wallet },
          { label: "University Expenses", href: "/finance/expenses", icon: Receipt },
        ]
      : []),
    { label: "Post-Event & Reports", href: "/post-event", icon: BarChart3 },
  ];

  const handleLogout = async () => {
    try {
      await logout();
      window.location.href = "/login";
    } catch {
      window.location.href = "/login";
    }
  };

  return (
    <aside
      className={cn(
        "hidden lg:flex w-[248px] bg-ef-sidebar text-ef-sidebarText border-r border-ef-sidebarBorder flex-col justify-between shrink-0 h-screen sticky top-0 select-none z-30 transition-colors",
        className,
      )}
    >
      {/* Top Group: Brand + User Profile */}
      <div className="p-4 space-y-4">
        {/* Brand Lockup */}
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-3 px-2 py-1 group"
        >
          <div className="w-8 h-8 rounded-xl bg-ef-teal text-white flex items-center justify-center shadow-xs transition-transform group-hover:scale-105">
            <Calendar className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <span className="font-display font-extrabold text-lg tracking-tight text-ef-text leading-none">
              EventFlow
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-ef-teal mt-0.5">
              Workspace
            </span>
          </div>
        </Link>

        {/* User Card */}
        {user && (
          <Link
            href="/settings"
            onClick={onNavigate}
            className="flex items-center justify-between p-2.5 rounded-xl bg-ef-surfaceSecondary border border-ef-border hover:border-ef-controlBorder transition-colors group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-ef-sage text-ef-teal flex items-center justify-center font-display font-bold text-xs shrink-0">
                {user.fullName?.[0]?.toUpperCase() ?? "U"}
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-xs text-ef-text truncate group-hover:text-ef-teal transition-colors">
                  {user.fullName || user.email}
                </div>
                <div className="text-[11px] text-ef-textMuted truncate">
                  {primaryRole}
                </div>
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-ef-textMuted shrink-0 group-hover:text-ef-text transition-colors" />
          </Link>
        )}

        {/* Navigation Section */}
        <nav className="space-y-1 pt-2">
          {mainNavItems.map((item) => {
            const isActive =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href) && item.badge === undefined;
            const Icon = item.icon;

            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "relative flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all group",
                  isActive
                    ? "bg-ef-sidebarActive text-ef-sidebarActiveText font-semibold shadow-xs"
                    : "text-ef-sidebarMuted hover:text-ef-sidebarText hover:bg-ef-surfaceSecondary",
                )}
              >
                {/* Active Indicator Bar */}
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r bg-ef-teal" />
                )}

                <div className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      "w-4 h-4 transition-colors",
                      isActive
                        ? "text-ef-sidebarActiveText"
                        : "text-ef-sidebarMuted group-hover:text-ef-sidebarText",
                    )}
                  />
                  <span>{item.label}</span>
                </div>

                {item.badge && (
                  <span
                    className={cn(
                      "text-[10px] px-1.5 py-0.5 rounded font-semibold",
                      item.badgeHighlight
                        ? "bg-ef-teal text-white shadow-xs"
                        : "bg-ef-surfaceSecondary text-ef-textMuted border border-ef-border"
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Group: Settings, Help, Log Out */}
      <div className="p-4 border-t border-ef-border space-y-1">
        <Link
          href="/settings"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all",
            pathname.startsWith("/settings")
              ? "bg-ef-sidebarActive text-ef-sidebarActiveText font-semibold shadow-xs"
              : "text-ef-sidebarMuted hover:text-ef-sidebarText hover:bg-ef-surfaceSecondary",
          )}
        >
          <Settings className="w-4 h-4" />
          <span>Settings</span>
        </Link>

        <Link
          href="/discover"
          onClick={onNavigate}
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium text-ef-sidebarMuted hover:text-ef-sidebarText hover:bg-ef-surfaceSecondary transition-all"
        >
          <HelpCircle className="w-4 h-4" />
          <span>Public Discovery</span>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-ef-danger hover:bg-ef-dangerBg transition-all text-left mt-2"
        >
          <LogOut className="w-4 h-4" />
          <span>Log Out</span>
        </button>
      </div>
    </aside>
  );
}
