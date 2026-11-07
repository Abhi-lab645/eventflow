"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Award,
  Calendar,
  Building2,
  Search,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  Lock,
} from "lucide-react";
import { postEventClient } from "@/lib/post-event/client";
import type { PublicCertificateVerificationDto } from "@eventflow/shared";

export default function PublicCertificateVerificationPage() {
  const params = useParams();
  const router = useRouter();
  const credentialParam = String(params.credential || "");

  const [verification, setVerification] = useState<PublicCertificateVerificationDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchToken, setSearchToken] = useState("");

  useEffect(() => {
    async function verify() {
      if (!credentialParam) return;
      try {
        setLoading(true);
        const res = await postEventClient.verifyPublicCertificate(credentialParam);
        setVerification(res);
      } catch {
        setVerification({
          valid: false,
          status: "INVALID",
          recipientName: "Unknown",
          certificateNumber: credentialParam,
          certificateType: "PARTICIPATION",
          universityName: "EventFlow Verified Institution",
          eventTitle: "Event",
          issueDate: new Date().toISOString(),
        });
      } finally {
        setLoading(false);
      }
    }
    verify();
  }, [credentialParam]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchToken.trim()) {
      router.push(`/verify/certificate/${encodeURIComponent(searchToken.trim())}`);
    }
  };

  const isValid = verification?.valid && verification.status === "ISSUED";
  const isRevoked = verification?.status === "REVOKED";
  const isInvalid = !verification || verification.status === "INVALID";

  return (
    <div className="min-h-screen bg-[#F6F8F9] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Verification System Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#E2E7EB] text-xs font-semibold text-[#176B63] shadow-sm">
            <Lock className="w-3.5 h-3.5" />
            <span>EventFlow Public Credential Registry</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#202A35]">
            Certificate Authenticity Verification
          </h1>
          <p className="text-xs text-[#627080] max-w-md mx-auto">
            Real-time authoritative verification backed by university event records and PostgreSQL cryptographic signatures.
          </p>
        </div>

        {/* Verification Status Card */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-[#E2E7EB] p-12 text-center shadow-sm space-y-3">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#176B63]" />
            <p className="text-xs font-semibold text-[#627080]">
              Querying university credential registry...
            </p>
          </div>
        ) : isValid ? (
          /* STATE 1: VALID & AUTHENTIC */
          <div className="bg-white rounded-2xl border-2 border-[#1B6E4A] shadow-md overflow-hidden">
            {/* Top Verified Banner */}
            <div className="bg-[#1B6E4A] text-white p-6 text-center space-y-1">
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-2">
                <ShieldCheck className="w-7 h-7 text-white" />
              </div>
              <h2 className="text-lg font-bold">Official Credential Verified</h2>
              <p className="text-xs text-white/90">
                This certificate was issued by an accredited institution and its cryptographic hash matches the official registry.
              </p>
            </div>

            {/* Credential Attributes */}
            <div className="p-6 sm:p-8 space-y-6">
              <div className="text-center space-y-1 border-b border-[#E2E7EB] pb-6">
                <span className="text-[11px] font-bold text-[#627080] uppercase tracking-wider">
                  Awarded To
                </span>
                <h3 className="text-2xl font-bold text-[#202A35]">
                  {verification?.recipientName}
                </h3>
                {verification?.awardTitle && (
                  <p className="text-sm font-semibold text-[#71357B] mt-1">
                    {verification.awardTitle}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="bg-[#F6F8F9] p-3.5 rounded-xl border border-[#E2E7EB] space-y-1">
                  <span className="text-[10px] font-bold text-[#627080] uppercase tracking-wider block">
                    Event Title
                  </span>
                  <p className="font-semibold text-[#202A35]">{verification?.eventTitle}</p>
                </div>

                <div className="bg-[#F6F8F9] p-3.5 rounded-xl border border-[#E2E7EB] space-y-1">
                  <span className="text-[10px] font-bold text-[#627080] uppercase tracking-wider block">
                    Issuing University
                  </span>
                  <p className="font-semibold text-[#202A35]">{verification?.universityName}</p>
                </div>

                <div className="bg-[#F6F8F9] p-3.5 rounded-xl border border-[#E2E7EB] space-y-1">
                  <span className="text-[10px] font-bold text-[#627080] uppercase tracking-wider block">
                    Certificate Type
                  </span>
                  <p className="font-semibold text-[#202A35]">
                    Certificate of {verification?.certificateType}
                  </p>
                </div>

                <div className="bg-[#F6F8F9] p-3.5 rounded-xl border border-[#E2E7EB] space-y-1">
                  <span className="text-[10px] font-bold text-[#627080] uppercase tracking-wider block">
                    Date of Issuance
                  </span>
                  <p className="font-semibold text-[#202A35]">
                    {verification?.issueDate
                      ? new Date(verification.issueDate).toLocaleDateString("en-US", {
                          month: "long",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "—"}
                  </p>
                </div>
              </div>

              <div className="p-3 bg-[#DCEEE5] rounded-xl border border-[#B9E0CE] flex items-center justify-between text-xs">
                <span className="text-[#1B6E4A] font-medium font-mono">
                  Certificate ID: {verification?.certificateNumber}
                </span>
                <span className="px-2 py-0.5 rounded bg-white text-[#1B6E4A] font-bold text-[10px]">
                  MATCH VERIFIED
                </span>
              </div>
            </div>
          </div>
        ) : isRevoked ? (
          /* STATE 2: REVOKED CREDENTIAL */
          <div className="bg-white rounded-2xl border-2 border-[#DC2626] shadow-md overflow-hidden">
            <div className="bg-[#DC2626] text-white p-6 text-center space-y-1">
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-2">
                <ShieldAlert className="w-7 h-7 text-white" />
              </div>
              <h2 className="text-lg font-bold">Certificate Status: REVOKED</h2>
              <p className="text-xs text-white/90">
                This digital credential was officially revoked by university administration and is no longer valid.
              </p>
            </div>

            <div className="p-6 sm:p-8 space-y-4 text-xs">
              <div className="bg-[#FEF2F2] p-4 rounded-xl border border-[#FCA5A5] text-[#991B1B] space-y-1">
                <p className="font-semibold">
                  Recipient: {verification?.recipientName}
                </p>
                <p>Event: {verification?.eventTitle}</p>
                <p className="font-mono text-[11px]">ID: {verification?.certificateNumber}</p>
                {verification?.revocationReason && (
                  <p className="pt-2 text-[#7F1D1D] font-medium">
                    Revocation Audit Reason: &ldquo;{verification.revocationReason}&rdquo;
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* STATE 3: INVALID TOKEN */
          <div className="bg-white rounded-2xl border border-[#E2E7EB] p-8 text-center shadow-sm space-y-4">
            <div className="w-12 h-12 bg-[#FEF5F0] text-[#E05828] rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-[#202A35]">Credential Not Found</h2>
            <p className="text-xs text-[#627080] max-w-sm mx-auto leading-relaxed">
              No matching active or historic credential was found for token{" "}
              <code className="font-mono bg-[#F6F8F9] px-1.5 py-0.5 rounded text-[#202A35]">
                {credentialParam}
              </code>
              . Please verify the link or certificate ID.
            </p>
          </div>
        )}

        {/* Lookup Another Credential Bar */}
        <div className="bg-white rounded-2xl border border-[#E2E7EB] p-6 shadow-sm space-y-3">
          <h4 className="text-xs font-bold text-[#202A35] uppercase tracking-wider">
            Verify Another Certificate
          </h4>
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <input
              type="text"
              placeholder="Enter verification token or certificate number..."
              value={searchToken}
              onChange={(e) => setSearchToken(e.target.value)}
              className="flex-1 text-xs border border-[#E2E7EB] rounded-lg px-3 py-2 bg-white text-[#202A35] focus:outline-none focus:ring-1 focus:ring-[#176B63]"
            />
            <button
              type="submit"
              disabled={!searchToken.trim()}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#176B63] text-white hover:bg-[#12574F] disabled:opacity-50 transition-all flex items-center gap-1.5 shadow-sm"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Verify</span>
            </button>
          </form>
        </div>

        {/* Footer */}
        <div className="text-center text-[11px] text-[#627080]">
          EventFlow Digital Credential Infrastructure &copy; 2026. All rights reserved.
        </div>
      </div>
    </div>
  );
}
