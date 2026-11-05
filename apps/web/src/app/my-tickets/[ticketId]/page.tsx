"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  Printer,
  QrCode,
  ShieldCheck,
  Ticket as TicketIcon,
  XCircle,
} from "lucide-react";
import type { TicketDetailDto } from "@eventflow/shared";
import { ticketsClient } from "@/lib/tickets/client";

export default function TicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const ticketId = params.ticketId as string;

  const [ticket, setTicket] = useState<TicketDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ticketId) return;
    ticketsClient
      .getDetail(ticketId)
      .then((res) => setTicket(res.ticket))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [ticketId]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
          <TicketIcon className="h-5 w-5 animate-pulse text-[var(--color-accent-teal)]" />
          Loading secure ticket credential...
        </div>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <XCircle className="mx-auto h-12 w-12 text-rose-500" />
        <h2 className="mt-4 text-lg font-bold text-slate-900">Ticket Inaccessible</h2>
        <p className="mt-1 text-xs text-slate-500">{error || "Ticket not found."}</p>
        <Link
          href="/my-tickets"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[var(--color-accent-teal)] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Tickets
        </Link>
      </div>
    );
  }

  const isActive = ticket.status === "ACTIVE";
  const isUsed = ticket.status === "USED";

  return (
    <div className="mx-auto max-w-lg px-4 py-8 sm:px-6">
      {/* Return Navigation */}
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/my-tickets"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Tickets
        </Link>
        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border-subtle)] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition"
        >
          <Printer className="h-3.5 w-3.5" />
          Print / Save PDF
        </button>
      </div>

      {/* Ticket Pass Container (Styled for mobile boarding-pass look) */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
        {/* Top Header Card */}
        <div className="bg-gradient-to-br from-[var(--color-accent-teal)] to-teal-800 p-6 text-white">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-teal-200">
              EVENTFLOW VERIFIED PASS
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                isUsed
                  ? "bg-emerald-300 text-emerald-950"
                  : isActive
                  ? "bg-teal-300 text-teal-950"
                  : "bg-rose-300 text-rose-950"
              }`}
            >
              {isUsed ? (
                <>
                  <CheckCircle2 className="h-3 w-3" />
                  CHECKED IN
                </>
              ) : (
                ticket.status
              )}
            </span>
          </div>

          <h1 className="mt-3 text-xl font-black leading-tight text-white">
            {ticket.eventTitle}
          </h1>

          <div className="mt-4 flex flex-wrap gap-4 text-xs text-teal-100">
            {ticket.eventStartAt && (
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-teal-300" />
                <span>
                  {new Date(ticket.eventStartAt).toLocaleDateString(undefined, {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            )}
            {ticket.venueName && (
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-teal-300" />
                <span>{ticket.venueName}</span>
              </div>
            )}
          </div>
        </div>

        {/* Scannable QR Body */}
        <div className="flex flex-col items-center bg-white p-6 text-center">
          <div className="my-2 flex h-60 w-60 items-center justify-center rounded-2xl border-2 border-slate-100 bg-white p-3 shadow-inner">
            {ticket.qrCodeUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={ticket.qrCodeUrl}
                alt={`QR code for ticket ${ticket.ticketCode}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <QrCode className="h-20 w-20 text-slate-300" />
            )}
          </div>

          <span className="mt-2 font-mono text-sm font-bold tracking-wider text-slate-800">
            {ticket.ticketCode}
          </span>
          <p className="text-[11px] text-slate-400">
            Registration Ref: {ticket.registrationNumber}
          </p>
        </div>

        {/* Perforated Divider */}
        <div className="relative flex items-center justify-between px-4">
          <div className="-ml-7 h-6 w-6 rounded-full bg-slate-100 border border-slate-200" />
          <div className="w-full border-t-2 border-dashed border-slate-200" />
          <div className="-mr-7 h-6 w-6 rounded-full bg-slate-100 border border-slate-200" />
        </div>

        {/* Bottom Participant Metadata */}
        <div className="bg-slate-50/70 p-6">
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-slate-400">Attendee</span>
              <p className="mt-0.5 font-bold text-slate-800">
                {ticket.participantName || "University Student"}
              </p>
              {ticket.participantEmail && (
                <p className="text-[11px] text-slate-500">{ticket.participantEmail}</p>
              )}
            </div>
            <div>
              <span className="text-slate-400">Ticket Tier</span>
              <p className="mt-0.5 font-bold text-slate-800">{ticket.ticketTier}</p>
              <p className="text-[11px] text-slate-500">Free Admission</p>
            </div>
          </div>

          {/* Attendance Check-In Status */}
          {ticket.checkedInAt && (
            <div className="mt-4 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 p-2.5 text-center text-xs text-emerald-800 font-semibold shadow-xs">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>
                Event Entry Checked In on{" "}
                {new Date(ticket.checkedInAt).toLocaleDateString([], {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
          )}

          {/* Cryptographic Verification Badge */}
          <div className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-white border border-slate-200 p-2.5 text-center text-xs text-slate-600 shadow-xs">
            <ShieldCheck className="h-4 w-4 text-[var(--color-accent-teal)]" />
            <span>Cryptographically Signed with HMAC-SHA256</span>
          </div>
        </div>
      </div>
    </div>
  );
}
