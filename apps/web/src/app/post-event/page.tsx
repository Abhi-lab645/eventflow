"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Flag,
  Search,
  Filter,
  BarChart3,
  FileCheck2,
  Scale,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Clock,
  ArrowRight,
  RefreshCw,
  Calendar,
  Building2,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { postEventClient } from "@/lib/post-event/client";
import { formatPaiseCurrency } from "@eventflow/shared";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

interface PostEventOverviewItem {
  id: string;
  title: string;
  status: string;
  startDate: string;
  endDate: string;
  category?: { name: string; code: string } | null;
  totalRegistrations: number;
  attendedCount: number;
  latestReport?: { status: string; publishedAt?: string; id: string } | null;
  settlement?: { status: string; settledAt?: string; netBalancePaise: string } | null;
  budget?: { allocatedPaise: string; spentPaise: string } | null;
}

export default function UniversityPostEventHubPage() {
  const { principal } = useAuth();
  const [items, setItems] = useState<PostEventOverviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await postEventClient.getPostEventOverview();
      setItems(data || []);
    } catch (err: any) {
      setError(err.message || "Failed to load post-event overview");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      await loadData();
    } finally {
      setRefreshing(false);
    }
  };

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.category?.name && item.category.name.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (statusFilter === "ALL") return true;
    if (statusFilter === "SETTLED") return item.settlement?.status === "SETTLED";
    if (statusFilter === "IN_REVIEW") return item.settlement?.status === "IN_REVIEW";
    if (statusFilter === "DISPUTED") return item.settlement?.status === "DISPUTED";
    if (statusFilter === "UNSETTLED") return !item.settlement || item.settlement.status !== "SETTLED";
    if (statusFilter === "REPORT_PUBLISHED") return item.latestReport?.status === "PUBLISHED";
    return true;
  });

  const totalEvents = items.length;
  const settledCount = items.filter((i) => i.settlement?.status === "SETTLED").length;
  const inReviewCount = items.filter((i) => i.settlement?.status === "IN_REVIEW").length;
  const reportsPublishedCount = items.filter((i) => i.latestReport?.status === "PUBLISHED").length;

  return (
    <AppShell title="Post-Event & Institutional Settlements">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Header Banner */}
        <div className="bg-white rounded-2xl border border-[#E2E7EB] p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#71357B]/10 text-[#71357B] border border-[#71357B]/20">
                <Flag className="w-3.5 h-3.5" />
                Institutional Lifecycle Closure
              </span>
              <span className="text-xs text-[#627080]">University Command Center</span>
            </div>
            <h1 className="text-2xl font-bold font-display text-[#202A35]">
              Post-Event Management & Settlements
            </h1>
            <p className="text-sm text-[#627080]">
              Monitor event completion, verify attendance metrics, review executive closure reports, and finalize institutional settlements.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-[#E2E7EB] text-[#202A35] hover:bg-[#F6F8F9] transition-colors disabled:opacity-50"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", refreshing && "animate-spin text-[#176B63]")} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="bg-[#FEF2F2] border border-[#FCA5A5] rounded-xl p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
            <div className="flex-1 text-sm text-[#991B1B]">{error}</div>
            <button
              onClick={() => setError(null)}
              className="text-[#DC2626] hover:text-[#991B1B] text-sm font-semibold"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Top KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#E2E7EB] p-4 shadow-xs">
            <span className="text-xs text-[#627080] block">Total Events</span>
            <span className="text-2xl font-bold font-display text-[#202A35] mt-1 block">
              {totalEvents}
            </span>
            <span className="text-[11px] text-[#627080]">Across all departments</span>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E7EB] p-4 shadow-xs">
            <span className="text-xs text-[#627080] block">Settled Events</span>
            <span className="text-2xl font-bold font-display text-[#1B6E4A] mt-1 block">
              {settledCount}
            </span>
            <span className="text-[11px] text-[#1B6E4A]">Finances fully sealed</span>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E7EB] p-4 shadow-xs">
            <span className="text-xs text-[#627080] block">In Settlement Review</span>
            <span className="text-2xl font-bold font-display text-[#1D4ED8] mt-1 block">
              {inReviewCount}
            </span>
            <span className="text-[11px] text-[#1D4ED8]">Awaiting finance sign-off</span>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E7EB] p-4 shadow-xs">
            <span className="text-xs text-[#627080] block">Published Reports</span>
            <span className="text-2xl font-bold font-display text-[#71357B] mt-1 block">
              {reportsPublishedCount}
            </span>
            <span className="text-[11px] text-[#71357B]">Official closure PDFs on file</span>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="bg-white rounded-2xl border border-[#E2E7EB] p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#627080] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events by title or category..."
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-[#E2E7EB] text-[#202A35] focus:outline-none focus:border-[#176B63]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
            {[
              { id: "ALL", label: "All" },
              { id: "UNSETTLED", label: "Pending Settlement" },
              { id: "IN_REVIEW", label: "In Review" },
              { id: "SETTLED", label: "Settled" },
              { id: "REPORT_PUBLISHED", label: "Report Published" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={cn(
                  "px-3 py-1.5 rounded-xl font-medium transition-colors shrink-0",
                  statusFilter === tab.id
                    ? "bg-[#176B63] text-white"
                    : "text-[#627080] hover:bg-[#F6F8F9] hover:text-[#202A35]"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Events Table / Cards */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-[#E2E7EB] p-12 text-center">
            <RefreshCw className="w-6 h-6 animate-spin text-[#176B63] mx-auto mb-2" />
            <span className="text-xs text-[#627080]">Loading institutional post-event list...</span>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2E7EB] p-12 text-center space-y-2">
            <p className="text-sm font-semibold text-[#202A35]">No events match current filter.</p>
            <p className="text-xs text-[#627080]">Try adjusting your search query or filter selection.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredItems.map((item) => {
              const turnoutPct =
                item.totalRegistrations > 0
                  ? Math.round((item.attendedCount / item.totalRegistrations) * 100)
                  : 0;

              const settlementStatus = item.settlement?.status || "NOT_STARTED";
              const reportStatus = item.latestReport?.status || "NOT_STARTED";

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-[#E2E7EB] p-5 shadow-xs hover:border-[#176B63] transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#F0F3F5] text-[#627080]">
                        {item.category?.name || "General"}
                      </span>
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-xs font-semibold border",
                          settlementStatus === "SETTLED"
                            ? "bg-[#1B6E4A]/10 text-[#1B6E4A] border-[#1B6E4A]/20"
                            : settlementStatus === "IN_REVIEW"
                            ? "bg-[#DCE9FA] text-[#1D4ED8] border-[#93C5FD]"
                            : settlementStatus === "DISPUTED"
                            ? "bg-[#FEF2F2] text-[#DC2626] border-[#FCA5A5]"
                            : "bg-[#F0F3F5] text-[#627080] border-[#E2E7EB]"
                        )}
                      >
                        Settlement: {settlementStatus.replace(/_/g, " ")}
                      </span>
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-xs font-semibold border",
                          reportStatus === "PUBLISHED"
                            ? "bg-[#71357B]/10 text-[#71357B] border-[#71357B]/20"
                            : "bg-[#F0F3F5] text-[#627080] border-[#E2E7EB]"
                        )}
                      >
                        Report: {reportStatus}
                      </span>
                    </div>

                    <h3 className="font-bold text-base text-[#202A35]">{item.title}</h3>

                    <div className="flex items-center gap-4 text-xs text-[#627080] flex-wrap">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(item.startDate).toLocaleDateString()}
                      </span>
                      <span>
                        Attendance: <strong className="text-[#202A35]">{item.attendedCount}</strong> / {item.totalRegistrations} ({turnoutPct}%)
                      </span>
                      {item.settlement?.netBalancePaise && (
                        <span>
                          Net: <strong className="text-[#202A35]">{formatPaiseCurrency(item.settlement.netBalancePaise)}</strong>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-wrap md:shrink-0">
                    <Link
                      href={`/events/${item.id}/post-event`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[#176B63] text-white hover:bg-[#12574F] transition-colors shadow-xs"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>Post-Event Hub</span>
                    </Link>

                    <Link
                      href={`/events/${item.id}/analytics`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-[#E2E7EB] text-[#202A35] hover:bg-[#F6F8F9] transition-colors"
                    >
                      <BarChart3 className="w-3.5 h-3.5 text-[#238A91]" />
                      <span>Analytics</span>
                    </Link>

                    <Link
                      href={`/events/${item.id}/finance/reconciliation`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-[#E2E7EB] text-[#202A35] hover:bg-[#F6F8F9] transition-colors"
                    >
                      <Scale className="w-3.5 h-3.5 text-[#9A680C]" />
                      <span>Settle</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
