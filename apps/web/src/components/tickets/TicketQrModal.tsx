"use client";

import React from "react";
import { Printer, ShieldCheck, X } from "lucide-react";
import type { TicketDto } from "@eventflow/shared";

interface TicketQrModalProps {
  ticket: TicketDto | null;
  onClose: () => void;
}

export function TicketQrModal({ ticket, onClose }: TicketQrModalProps) {
  if (!ticket) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified Digital Ticket
          </span>

          <h3 className="mt-3 text-lg font-bold text-slate-900 line-clamp-1">
            {ticket.eventTitle}
          </h3>
          <p className="font-mono text-xs text-slate-500 mt-1">{ticket.ticketCode}</p>

          {/* QR Code Container */}
          <div className="mx-auto my-5 flex h-56 w-56 items-center justify-center rounded-2xl border-2 border-slate-100 bg-white p-3 shadow-inner">
            {ticket.qrCodeUrl ? (
              <img
                src={ticket.qrCodeUrl}
                alt={`QR code for ticket ${ticket.ticketCode}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="text-xs text-slate-400">QR Code Unavailable</div>
            )}
          </div>

          <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            <p className="font-semibold text-slate-900">{ticket.participantName || "University Student"}</p>
            <p className="mt-0.5 text-slate-500">Tier: {ticket.ticketTier}</p>
            <p className="mt-1 text-[11px] text-slate-400">
              Present this scannable pass at event entrance.
            </p>
          </div>

          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-100 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition"
            >
              <Printer className="h-4 w-4" />
              Print Pass
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex flex-1 items-center justify-center rounded-xl bg-[var(--color-accent-teal)] py-2.5 text-xs font-semibold text-white hover:opacity-95 transition"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
