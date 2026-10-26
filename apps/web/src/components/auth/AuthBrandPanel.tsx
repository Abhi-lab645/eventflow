import React from "react";
import { Sparkles, ShieldCheck, CalendarCheck } from "lucide-react";
import { Badge } from "../ui/badge";

export function AuthBrandPanel() {
  const highlights = [
    {
      icon: <Sparkles className="h-5 w-5 text-brand" />,
      title: "Conversational Event Planning",
      description: "Draft venues, schedules, and budgets collaboratively with an autonomous AI coordinator.",
    },
    {
      icon: <CalendarCheck className="h-5 w-5 text-brand-accent" />,
      title: "Approvals, Logistics & Registration",
      description: "Automate room holds, faculty sign-offs, ticketing, and equipment reservation seamlessly.",
    },
    {
      icon: <ShieldCheck className="h-5 w-5 text-status-success" />,
      title: "Secure, Role-Aware University Workflows",
      description: "Cryptographically bound risk tiers (T0-T3) ensure only authorized deans and officers approve decisions.",
    },
  ];

  return (
    <div className="relative flex flex-col justify-between p-8 sm:p-12 lg:p-16 h-full bg-mist/60 dark:bg-surface/50 border-b lg:border-b-0 lg:border-r border-border-subtle overflow-hidden">
      {/* Decorative Brand Shapes */}
      <div
        className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-brand/10 blur-3xl pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-brand-accent/10 blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      {/* Header & Logo */}
      <div className="relative z-10 space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-brand-fg font-display font-extrabold text-xl shadow-sm">
            EF
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-xl tracking-tight text-foreground">
                EventFlow
              </span>
              <Badge variant="accent" size="sm">Campus AI</Badge>
            </div>
            <span className="text-xs text-foreground-muted block">Autonomous Event Operations</span>
          </div>
        </div>

        <div className="space-y-3 pt-4 lg:pt-8">
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.15]">
            Run university events, end to end, with AI.
          </h1>
          <p className="font-sans text-sm sm:text-base text-foreground-secondary max-w-lg leading-relaxed">
            The conversation-first operating system designed for organizers, department heads, student bodies, and finance controllers.
          </p>
        </div>
      </div>

      {/* Product Highlights */}
      <div className="relative z-10 space-y-4 my-8 lg:my-12">
        {highlights.map((item, idx) => (
          <div
            key={idx}
            className="flex items-start gap-4 p-4 rounded-xl border border-border-subtle bg-surface/80 shadow-xs backdrop-blur-xs transition-all duration-base hover:border-border-strong"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-elevated border border-border-subtle">
              {item.icon}
            </div>
            <div className="space-y-1">
              <h3 className="font-sans font-semibold text-sm text-foreground leading-snug">
                {item.title}
              </h3>
              <p className="text-xs text-foreground-secondary leading-relaxed">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Footer Inscription */}
      <div className="relative z-10 text-xs text-foreground-muted flex items-center justify-between pt-4 border-t border-border-subtle">
        <span>© 2026 EventFlow Operating System</span>
        <span>WCAG 2.2 AA Verified</span>
      </div>
    </div>
  );
}

