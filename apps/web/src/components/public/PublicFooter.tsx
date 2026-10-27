"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, Heart, ExternalLink } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="w-full bg-ef-surfaceSecondary/60 border-t border-ef-border text-ef-text transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8 lg:gap-12">
          {/* Brand Col */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-ef-teal text-white font-display font-bold flex items-center justify-center text-sm shadow-xs">
                EF
              </div>
              <span className="font-display font-extrabold text-lg tracking-tight text-ef-text">
                EventFlow V3
              </span>
            </div>
            <p className="text-sm text-ef-textMuted leading-relaxed max-w-sm">
              The premier website-first university event management platform. Discover campus symposiums, hackathons, and cultural fests with deterministic security and real-time operations.
            </p>
            <div className="flex items-center gap-2 text-xs text-ef-textMuted">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-ef-successBg text-ef-success font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-ef-success animate-pulse" />
                All Systems Operational
              </span>
              <span className="text-ef-border">•</span>
              <span>PostgreSQL RLS Protected</span>
            </div>
          </div>

          {/* Column 1: Discovery */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ef-text">
              Discovery
            </h4>
            <ul className="space-y-2 text-sm text-ef-textMuted">
              <li>
                <Link href="/discover" className="hover:text-ef-text transition-colors">
                  All Events
                </Link>
              </li>
              <li>
                <Link href="/universities" className="hover:text-ef-text transition-colors">
                  Universities Directory
                </Link>
              </li>
              <li>
                <Link href="/discover?eventType=IN_PERSON" className="hover:text-ef-text transition-colors">
                  Campus In-Person
                </Link>
              </li>
              <li>
                <Link href="/discover?eventType=ONLINE" className="hover:text-ef-text transition-colors">
                  Virtual & Hybrid
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Platform */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ef-text">
              Platform
            </h4>
            <ul className="space-y-2 text-sm text-ef-textMuted">
              <li>
                <Link href="/dashboard" className="hover:text-ef-text transition-colors">
                  Organizer Workspace
                </Link>
              </li>
              <li>
                <Link href="/events/new" className="hover:text-ef-text transition-colors">
                  Create Event
                </Link>
              </li>
              <li>
                <Link href="/chat" className="hover:text-ef-text transition-colors">
                  AI Copilot
                </Link>
              </li>
              <li>
                <Link href="/design-system" className="hover:text-ef-text transition-colors">
                  Design System (Tokens)
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Governance & Security */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ef-text">
              Governance
            </h4>
            <ul className="space-y-2 text-sm text-ef-textMuted">
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-ef-accent" />
                <span>Risk Tiers T0–T3</span>
              </li>
              <li>
                <span className="text-xs text-ef-textMuted">
                  Tenant-Isolated Data
                </span>
              </li>
              <li>
                <span className="text-xs text-ef-textMuted">
                  Dual-Signed Approval Invariants
                </span>
              </li>
              <li>
                <span className="text-xs text-ef-textMuted">
                  WCAG 2.2 AA Compliant
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-ef-border flex flex-col sm:flex-row items-center justify-between text-xs text-ef-textMuted gap-4">
          <p>© 2026 EventFlow. Built with Google Antigravity & Open-Source Software.</p>
          <div className="flex items-center gap-6">
            <span>Mono Workspace Design</span>
            <span>•</span>
            <Link href="/login" className="hover:text-ef-text transition-colors">
              Staff Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
