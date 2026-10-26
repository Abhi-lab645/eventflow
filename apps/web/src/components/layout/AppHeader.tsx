"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Menu,
  Search,
  Building2,
  User,
  Settings,
  LogOut,
  ChevronDown,
  Check,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { NotificationBell } from "../chat/NotificationBell";
import { NotificationDrawer } from "../chat/NotificationDrawer";
import { switchUniversity } from "../../lib/dashboard/client";
import { cn } from "../../lib/utils";

interface AppHeaderProps {
  title?: string;
  onOpenMobileMenu?: () => void;
  className?: string;
}

export function AppHeader({ title, onOpenMobileMenu, className }: AppHeaderProps) {
  const router = useRouter();
  const { user, principal, memberships, logout } = useAuth();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isSwitchingUniversity, setIsSwitchingUniversity] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const handleSearchSubmit = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && globalSearch.trim()) {
      router.push(`/events?search=${encodeURIComponent(globalSearch.trim())}`);
    }
  };

  const safeMemberships = memberships || [];
  const activeMembership =
    safeMemberships.find((m) => m.universityId === principal?.activeUniversityId) ||
    safeMemberships[0];
  const universityName = activeMembership?.university?.name || "EventFlow University";

  const handleUniversitySwitch = async (targetUniversityId: string) => {
    if (targetUniversityId === principal?.activeUniversityId) {
      setIsProfileMenuOpen(false);
      return;
    }

    try {
      setIsSwitchingUniversity(true);
      await switchUniversity(targetUniversityId);
      setIsProfileMenuOpen(false);
      window.location.reload();
    } catch (err) {
      console.error("Failed to switch university:", err);
      setIsSwitchingUniversity(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      window.location.href = "/login";
    } catch {
      window.location.href = "/login";
    }
  };

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <>
      <header
        className={cn(
          "h-[72px] bg-ef-surface border-b border-ef-border px-4 sm:px-8 flex items-center justify-between sticky top-0 z-20 transition-colors",
          className,
        )}
      >
        {/* Left Side: Mobile Menu Button + Title / Breadcrumb */}
        <div className="flex items-center gap-3">
          {onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="lg:hidden p-2 rounded-[10px] text-ef-textMuted hover:text-ef-text hover:bg-ef-surfaceSecondary transition-colors"
              aria-label="Open sidebar menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          <div className="flex items-center gap-2">
            <h1 className="font-display font-bold text-lg sm:text-xl text-ef-text tracking-tight">
              {title || "Overview"}
            </h1>
          </div>
        </div>

        {/* Center / Right Side: Global Search + Notifications + Theme + University/User */}
        <div className="flex items-center gap-2 sm:gap-4">
          {/* Quick Search */}
          <div className="hidden md:flex items-center relative w-64 lg:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ef-textMuted" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              onKeyDown={handleSearchSubmit}
              placeholder="Search events, registrations, or tasks..."
              className="w-full h-9 pl-9 pr-3 rounded-[10px] bg-ef-surfaceSecondary border border-ef-border text-xs text-ef-text placeholder-ef-textMuted focus:outline-none focus:border-ef-teal transition-colors"
            />
          </div>

          {/* Real-time Notifications Bell */}
          <NotificationBell
            isOpen={isNotificationsOpen}
            onToggle={() => setIsNotificationsOpen((prev) => !prev)}
          />

          <div className="h-5 w-px bg-ef-border mx-1 hidden sm:block" />

          {/* University Badge */}
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-ef-sage text-ef-sageFg text-xs font-semibold border border-ef-border/50">
            <Building2 className="w-3.5 h-3.5 text-ef-teal" />
            <span className="truncate max-w-[140px]">{universityName}</span>
          </div>

          {/* User Profile Dropdown */}
          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 pl-1 group focus:outline-none"
                aria-expanded={isProfileMenuOpen}
                aria-label="User profile and account menu"
              >
                <div className="w-9 h-9 rounded-full bg-ef-sage text-ef-teal flex items-center justify-center font-display font-bold text-xs border border-ef-border transition-transform group-hover:scale-105 shadow-xs">
                  {user.fullName?.[0]?.toUpperCase() ?? "U"}
                </div>
              </button>

              {/* Dropdown Menu Modal */}
              {isProfileMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-[16px] bg-ef-surface border border-ef-border shadow-[0_8px_24px_rgba(32,42,53,0.12)] p-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-100">
                  {/* User Header */}
                  <div className="p-3 border-b border-ef-border/70 space-y-1">
                    <div className="font-display font-bold text-sm text-ef-text truncate">
                      {user.fullName || "User Account"}
                    </div>
                    <div className="text-ef-textMuted truncate">{user.email}</div>
                    <div className="pt-1 flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-ef-sage text-ef-sageFg">
                        {principal?.roles?.[0] || "Member"}
                      </span>
                      <span className="text-ef-textMuted">•</span>
                      <span className="text-[11px] text-ef-textMuted truncate">
                        {universityName}
                      </span>
                    </div>
                  </div>

                  {/* University Memberships Switcher Section */}
                  {memberships.length > 1 && (
                    <div className="py-2 border-b border-ef-border/70">
                      <div className="px-3 py-1 text-[11px] font-semibold text-ef-textMuted uppercase tracking-wider">
                        Switch University
                      </div>
                      <div className="space-y-0.5 mt-1">
                        {memberships.map((m) => {
                          const isCurrent = m.universityId === principal?.activeUniversityId;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              disabled={isSwitchingUniversity}
                              onClick={() => handleUniversitySwitch(m.universityId)}
                              className={cn(
                                "w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-left transition-colors",
                                isCurrent
                                  ? "bg-ef-sage text-ef-teal font-semibold"
                                  : "text-ef-text hover:bg-ef-surfaceSecondary",
                              )}
                            >
                              <div className="flex items-center gap-2 truncate">
                                <Building2 className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{m.university?.name}</span>
                              </div>
                              {isCurrent && <Check className="w-3.5 h-3.5 shrink-0 text-ef-teal" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Navigation Links */}
                  <div className="py-1">
                    <Link
                      href="/settings"
                      onClick={() => setIsProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-ef-text hover:bg-ef-surfaceSecondary hover:text-ef-teal transition-colors font-medium"
                    >
                      <User className="w-4 h-4" />
                      <span>My Profile</span>
                    </Link>

                    <Link
                      href="/settings"
                      onClick={() => setIsProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-ef-text hover:bg-ef-surfaceSecondary hover:text-ef-teal transition-colors font-medium"
                    >
                      <Settings className="w-4 h-4" />
                      <span>Account Settings</span>
                    </Link>

                    <Link
                      href="/chat"
                      onClick={() => setIsProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-ef-text hover:bg-ef-surfaceSecondary hover:text-ef-teal transition-colors font-medium"
                    >
                      <Sparkles className="w-4 h-4 text-ef-lavenderFg" />
                      <span>AI Copilot</span>
                    </Link>
                  </div>

                  {/* Sign Out Action */}
                  <div className="pt-1 border-t border-ef-border/70">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-ef-danger hover:bg-ef-dangerBg transition-colors font-semibold"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="px-4 py-2 rounded-[10px] bg-ef-primary text-ef-primaryText text-xs font-semibold hover:bg-ef-primaryHover transition-colors shadow-xs"
            >
              Sign In
            </Link>
          )}
        </div>
      </header>

      {/* Notification Drawer Modal */}
      <NotificationDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
      />
    </>
  );
}
