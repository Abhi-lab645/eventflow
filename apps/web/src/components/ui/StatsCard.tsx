"use client";

import React from "react";
import { cn } from "../../lib/utils";

export interface StatsCardProps {
  label: string;
  value: string | number;
  trend?: string;
  trendDirection?: "up" | "down" | "neutral";
  icon: React.ReactNode;
  iconVariant?:
    | "teal"
    | "sage"
    | "lavender"
    | "blue"
    | "peach"
    | "green"
    | "orange"
    | "plum"
    | "aqua"
    | "coral"
    | "golden"
    | "periwinkle"
    | "mint"
    | "rose";
  className?: string;
}

const ICON_VARIANTS = {
  teal: "bg-ef-sage text-ef-teal",
  sage: "bg-ef-sage text-ef-sageFg",
  lavender: "bg-ef-lavender text-ef-lavenderFg",
  blue: "bg-ef-blue text-ef-blueFg",
  peach: "bg-ef-peach text-ef-peachFg",
  green: "bg-ef-sage text-ef-sageFg",
  orange: "bg-ef-peach text-ef-peachFg",
  plum: "bg-ef-plumSubtle text-ef-plum border border-ef-plumBorder/40",
  aqua: "bg-ef-aquaSubtle text-ef-aqua border border-ef-aquaBorder/40",
  coral: "bg-ef-coralSubtle text-ef-coral border border-ef-coralBorder/40",
  golden: "bg-ef-goldenSubtle text-ef-golden border border-ef-goldenBorder/40",
  periwinkle: "bg-ef-periwinkleSubtle text-ef-periwinkle border border-ef-periwinkleBorder/40",
  mint: "bg-ef-mintSubtle text-ef-mint border border-ef-mintBorder/40",
  rose: "bg-ef-roseSubtle text-ef-rose border border-ef-roseBorder/40",
};

export function StatsCard({
  label,
  value,
  trend,
  trendDirection = "up",
  icon,
  iconVariant = "teal",
  className,
}: StatsCardProps) {
  return (
    <div
      className={cn(
        "bg-ef-surface border border-ef-border rounded-[18px] p-5 sm:p-6 shadow-[0_2px_8px_rgba(32,42,53,0.04)] flex flex-col justify-between transition-all duration-150 hover:shadow-[0_4px_16px_rgba(32,42,53,0.08)]",
        className,
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <div
          className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center transition-colors",
            ICON_VARIANTS[iconVariant],
          )}
        >
          {icon}
        </div>
      </div>

      <div>
        <div className="font-display font-bold text-2xl sm:text-3xl text-ef-text tabular-nums tracking-tight">
          {value}
        </div>
        <div className="text-xs sm:text-sm font-medium text-ef-textMuted mt-0.5">
          {label}
        </div>
      </div>

      {trend && (
        <div className="mt-3 pt-3 border-t border-ef-border/60 flex items-center text-xs">
          <span
            className={cn(
              "font-medium mr-1.5",
              trendDirection === "up" && "text-ef-sageFg",
              trendDirection === "down" && "text-ef-danger",
              trendDirection === "neutral" && "text-ef-textMuted",
            )}
          >
            {trendDirection === "up" ? "↑" : trendDirection === "down" ? "↓" : "•"} {trend}
          </span>
          <span className="text-ef-textMuted text-[11px]">vs last period</span>
        </div>
      )}
    </div>
  );
}
