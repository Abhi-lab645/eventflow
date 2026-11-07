"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  Scroll,
  Download,
  ExternalLink,
  ShieldCheck,
  ShieldAlert,
  Search,
  Filter,
  Calendar,
  Building2,
  RefreshCw,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { postEventClient } from "@/lib/post-event/client";
import type { CertificateDto } from "@eventflow/shared";
import { useAuth } from "@/contexts/AuthContext";

export default function MyCertificatesPage() {
  const { principal } = useAuth();
  const [certificates, setCertificates] = useState<CertificateDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const loadCertificates = async () => {
    try {
      setLoading(true);
      setError(null);
      const list = await postEventClient.listMyCertificates();
      setCertificates(list);
    } catch (err: any) {
      setError(err.message || "Failed to load certificates");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCertificates();
  }, []);

  const filtered = certificates.filter((c) => {
    const matchesSearch =
      (c.eventTitle || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.certificateNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.recipientName || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === "ALL" || c.certificateType === typeFilter;
    const matchesStatus = statusFilter === "ALL" || c.status === statusFilter;
    return matchesSearch && matchesType && matchesStatus;
  });

  return (
    <div className="min-h-screen bg-[#F6F8F9] pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#627080]">
              <Link href="/events" className="hover:text-[#176B63]">
                Home
              </Link>
              <span>/</span>
              <span className="text-[#202A35] font-medium">My Certificates</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#202A35] mt-1">
              My Digital Credentials Portfolio
            </h1>
            <p className="text-xs text-[#627080] mt-0.5">
              Official verifiable certificates awarded for your verified participation, achievements and leadership.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadCertificates}
              className="p-2 text-xs font-semibold rounded-lg border border-[#E2E7EB] bg-white text-[#202A35] hover:bg-[#F6F8F9] shadow-sm flex items-center gap-1.5"
              title="Refresh credentials"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-white border border-[#E2E7EB] rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#627080] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by event or certificate ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-[#E2E7EB] rounded-lg bg-white text-[#202A35] focus:outline-none focus:ring-1 focus:ring-[#176B63]"
            />
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="text-xs border border-[#E2E7EB] rounded-lg px-3 py-1.5 bg-white text-[#202A35]"
            >
              <option value="ALL">All Credential Types</option>
              <option value="PARTICIPATION">Participation</option>
              <option value="ATTENDANCE">Attendance</option>
              <option value="ACHIEVEMENT">Achievement</option>
              <option value="VOLUNTEER">Volunteer</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs border border-[#E2E7EB] rounded-lg px-3 py-1.5 bg-white text-[#202A35]"
            >
              <option value="ALL">All Status</option>
              <option value="ISSUED">Active & Valid</option>
              <option value="REVOKED">Revoked</option>
            </select>
          </div>
        </div>

        {/* Certificates Grid */}
        {loading ? (
          <div className="p-16 text-center text-xs text-[#627080]">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#176B63] mb-2" />
            <span>Loading credentials portfolio...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-[#E2E7EB] rounded-2xl p-12 text-center shadow-sm max-w-md mx-auto space-y-4">
            <Award className="w-12 h-12 text-[#627080] mx-auto opacity-40" />
            <h3 className="text-base font-bold text-[#202A35]">No Certificates Found</h3>
            <p className="text-xs text-[#627080] leading-relaxed">
              You do not have any digital credentials matching this filter. Attend campus events and check in with your QR pass to earn certificates!
            </p>
            <Link
              href="/events"
              className="px-5 py-2 text-xs font-semibold rounded-lg bg-[#176B63] text-white hover:bg-[#12574F] shadow-sm inline-flex items-center gap-2"
            >
              <span>Explore Events</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((cert) => {
              const isRevoked = cert.status === "REVOKED";
              const downloadUrl = postEventClient.getDownloadUrl(cert.id);
              const verifyUrl = `/verify/certificate/${cert.verificationToken || cert.certificateNumber}`;

              return (
                <div
                  key={cert.id}
                  className={`bg-white border rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4 ${
                    isRevoked ? "border-[#FCA5A5] bg-[#FFFBFB]" : "border-[#E2E7EB]"
                  }`}
                >
                  <div className="space-y-3">
                    {/* Header Row */}
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E2E7EB] text-[#202A35]">
                        {cert.certificateType}
                      </span>
                      {isRevoked ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#DC2626]">
                          <ShieldAlert className="w-3 h-3" />
                          Revoked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#DCEEE5] text-[#1B6E4A]">
                          <ShieldCheck className="w-3 h-3" />
                          Verified
                        </span>
                      )}
                    </div>

                    {/* Title & Event */}
                    <div>
                      <h3 className="text-base font-bold text-[#202A35] line-clamp-1">
                        {cert.eventTitle || "University Event"}
                      </h3>
                      {cert.metadata?.awardTitle ? (
                        <p className="text-xs font-bold text-[#71357B] mt-0.5">
                          {cert.metadata.awardTitle}
                        </p>
                      ) : (
                        <p className="text-xs text-[#627080] mt-0.5">
                          Official Certificate of {cert.certificateType.toLowerCase()}
                        </p>
                      )}
                    </div>

                    {/* Meta info */}
                    <div className="space-y-1.5 text-[11px] text-[#627080] pt-1">
                      <div className="flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-[#176B63]" />
                        <span>{cert.universityName || "EventFlow Partner University"}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#627080]" />
                        <span>
                          Issued on{" "}
                          {new Date(cert.issueDate).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      <div className="font-mono text-[10px] text-[#627080] pt-0.5">
                        ID: {cert.certificateNumber}
                      </div>
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div className="pt-3 border-t border-[#E2E7EB] flex items-center justify-between gap-2">
                    <Link
                      href={`/my-certificates/${cert.id}`}
                      className="text-xs font-semibold text-[#176B63] hover:underline"
                    >
                      View Details
                    </Link>

                    <div className="flex items-center gap-2">
                      <Link
                        href={verifyUrl}
                        target="_blank"
                        className="p-1.5 rounded-lg border border-[#E2E7EB] text-[#627080] hover:text-[#202A35] hover:bg-[#F6F8F9]"
                        title="Public QR Verification"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>

                      <a
                        href={downloadUrl}
                        target="_blank"
                        rel="noreferrer"
                        download
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#176B63] text-white hover:bg-[#12574F] shadow-sm flex items-center gap-1.5 transition-all"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
