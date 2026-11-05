"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Compass,
  Filter,
  RefreshCw,
  Search,
  Ticket as TicketIcon,
} from "lucide-react";
import type { TicketDto } from "@eventflow/shared";
import { ticketsClient } from "@/lib/tickets/client";
import { TicketCard } from "@/components/tickets/TicketCard";
import { TicketQrModal } from "@/components/tickets/TicketQrModal";

export default function MyTicketsPage() {
  const [tickets, setTickets] = useState<TicketDto[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [selectedTicket, setSelectedTicket] = useState<TicketDto | null>(null);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const res = await ticketsClient.mine(1, 50);
      setTickets(res.items);
      setTotal(res.total);
    } catch (err) {
      console.error("Failed to load tickets:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const filteredTickets = tickets.filter((t) => {
    if (filterStatus !== "ALL" && t.status !== filterStatus) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        t.eventTitle.toLowerCase().includes(q) ||
        t.ticketCode.toLowerCase().includes(q) ||
        (t.venueName && t.venueName.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-teal-50 p-2 text-[var(--color-accent-teal)]">
              <TicketIcon className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
                My Tickets &amp; Passes
              </h1>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Your authenticated digital entry passes with scannable QR credentials
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchTickets}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--color-border-subtle)] bg-white px-3 py-2 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-cloud)] transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <Link
            href="/events"
            className="flex items-center gap-1.5 rounded-xl bg-[var(--color-accent-teal)] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition"
          >
            <Compass className="h-3.5 w-3.5" />
            Discover Events
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        {/* Status Filters */}
        <div className="flex flex-wrap items-center gap-1.5">
          {["ALL", "ACTIVE", "USED", "CANCELLED"].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilterStatus(status)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                filterStatus === status
                  ? "bg-[var(--color-accent-teal)] text-white shadow-sm"
                  : "bg-[var(--color-surface-cloud)] text-[var(--color-text-secondary)] hover:bg-[var(--color-border-subtle)]"
              }`}
            >
              {status === "ALL" ? "All Tickets" : status}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tickets..."
            className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-cloud)] py-1.5 pl-9 pr-3 text-xs text-[var(--color-text-primary)] placeholder-slate-400 focus:border-[var(--color-accent-teal)] focus:outline-none"
          />
        </div>
      </div>

      {/* Tickets Grid */}
      <div className="mt-6">
        {loading && tickets.length === 0 ? (
          <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-[var(--color-border-subtle)]">
            <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
              <RefreshCw className="h-4 w-4 animate-spin text-[var(--color-accent-teal)]" />
              Loading tickets...
            </div>
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--color-border-subtle)] bg-[var(--color-surface-cloud)] py-16 text-center">
            <TicketIcon className="h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-bold text-[var(--color-text-primary)]">
              {search || filterStatus !== "ALL" ? "No matching tickets found" : "No Tickets Yet"}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-[var(--color-text-secondary)]">
              {search || filterStatus !== "ALL"
                ? "Try clearing filters or search terms."
                : "When you register for events or accept waitlist seat offers, your verifiable digital tickets will appear here."}
            </p>
            <div className="mt-5 flex gap-3">
              <Link
                href="/my-registrations"
                className="rounded-xl border border-[var(--color-border-subtle)] bg-white px-4 py-2 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-slate-50 transition"
              >
                View Registrations
              </Link>
              <Link
                href="/events"
                className="rounded-xl bg-[var(--color-accent-teal)] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition"
              >
                Browse Events
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTickets.map((ticket) => (
              <TicketCard
                key={ticket.id}
                ticket={ticket}
                onViewQr={(t) => setSelectedTicket(t)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Scannable QR Modal */}
      <TicketQrModal
        ticket={selectedTicket}
        onClose={() => setSelectedTicket(null)}
      />
    </div>
  );
}
