"use client";

import React, { useState } from "react";
import { AppSidebar } from "./AppSidebar";
import { AppHeader } from "./AppHeader";
import { cn } from "../../lib/utils";

interface AppShellProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function AppShell({ title, children, className }: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-ef-bg text-ef-text flex flex-row font-sans antialiased transition-colors">
      {/* Desktop Sticky Sidebar */}
      <div className="hidden lg:block shrink-0">
        <AppSidebar />
      </div>

      {/* Mobile Drawer Backdrop and Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-ef-overlay backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          {/* Drawer content */}
          <div className="relative z-50 flex w-full max-w-[260px] flex-1">
            <AppSidebar onNavigate={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <AppHeader
          title={title}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className={cn("flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto", className)}>
          {children}
        </main>
      </div>
    </div>
  );
}
