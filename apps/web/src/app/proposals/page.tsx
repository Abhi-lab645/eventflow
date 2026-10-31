"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { ProposalStats } from "@/components/proposals/ProposalStats";
import { ProposalTable } from "@/components/proposals/ProposalTable";
import { proposalsClient, ProposalListResponse } from "@/lib/proposals/client";
import type { ProposalStatus, ProposalStatsDto } from "@eventflow/shared";
import {
  FileText,
  Search,
  Plus,
  RefreshCw,
  Filter,
  ArrowRight,
  SlidersHorizontal,
} from "lucide-react";

export default function ProposalsPage() {
  const [proposalsData, setProposalsData] = useState<ProposalListResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProposalStatus | "ALL">("ALL");
  const [error, setError] = useState<string | null>(null);

  const fetchProposals = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await proposalsClient.listProposals({
        search: search.trim() || undefined,
        status: statusFilter,
        limit: 50,
      });
      setProposalsData(data);
    } catch (err: any) {
      setError(err?.message || "Failed to load event proposals.");
    } finally {
      setIsLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProposals();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchProposals]);

  const defaultCounts: ProposalStatsDto = {
    total: 0,
    draft: 0,
    submitted: 0,
    underReview: 0,
    changesRequested: 0,
    approved: 0,
    rejected: 0,
  };

  const counts = proposalsData?.counts || defaultCounts;
  const items = proposalsData?.items || [];

  return (
    <div className="flex min-h-screen bg-[#F6F8F9] text-[#202A35]">
      <AppSidebar />

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
        {/* Workspace Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-[#F5EDF6] text-[#71357B] flex items-center justify-center font-bold">
                <FileText className="w-5 h-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#202A35] tracking-tight">
                Event Proposals
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-[#627080] mt-1">
              Draft, version, review and submit institutional event proposals for administrative governance.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => fetchProposals()}
              disabled={isLoading}
              className="p-2 rounded-xl bg-white border border-[#E2E7EB] hover:bg-[#F0F3F5] text-[#627080] transition-colors"
              title="Refresh proposals list"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-[#71357B]" : ""}`} />
            </button>

            <Link
              href="/events"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#71357B] hover:bg-[#5C2B64] text-white text-xs font-semibold transition-all shadow-xs active:scale-[0.99]"
            >
              <Plus className="w-4 h-4" />
              <span>Propose an Event</span>
            </Link>
          </div>
        </div>

        {/* KPI Summary Cards */}
        <ProposalStats
          stats={counts}
          activeStatus={statusFilter}
          onSelectStatus={(s) => setStatusFilter(s)}
        />

        {/* Filter and Search Bar */}
        <div className="bg-white rounded-xl border border-[#E2E7EB] p-3 sm:p-4 mb-6 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#8E9CA8]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by proposal title or keywords..."
              className="w-full pl-9 pr-3.5 py-1.5 rounded-lg border border-[#E2E7EB] text-xs text-[#202A35] placeholder:text-[#8E9CA8] focus:ring-2 focus:ring-[#71357B] focus:border-transparent outline-none"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
            <span className="text-[11px] font-semibold text-[#8E9CA8] uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
              <Filter className="w-3 h-3" /> Filter:
            </span>
            {(
              [
                { id: "ALL", label: "All" },
                { id: "DRAFT", label: "Drafts" },
                { id: "SUBMITTED", label: "Submitted" },
                { id: "CHANGES_REQUESTED", label: "Revisions Needed" },
                { id: "APPROVED", label: "Approved" },
              ] as const
            ).map((filter) => {
              const isActive = statusFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setStatusFilter(filter.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-[#71357B] text-white"
                      : "bg-[#F0F3F5] text-[#627080] hover:bg-[#E2E7EB]"
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-[#FEF1EC] border border-[#FBCDC0] text-xs text-[#E05828] flex items-center justify-between">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => fetchProposals()}
              className="font-bold underline hover:no-underline ml-3"
            >
              Retry
            </button>
          </div>
        )}

        {/* Proposals Table */}
        <ProposalTable proposals={items} isLoading={isLoading} />
      </main>
    </div>
  );
}
