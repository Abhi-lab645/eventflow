"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Sparkles,
  ArrowRight,
  GraduationCap,
  Calendar,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { PublicLayout } from "../components/public/PublicLayout";
import { PublicEventCard } from "../components/public/PublicEventCard";
import {
  fetchFeaturedEvents,
  fetchPublicUniversities,
  fetchPublicCategories,
  type PublicEventSummary,
  type PublicUniversitySummary,
  type PublicCategory,
} from "../lib/public/client";

export default function PublicHomePage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [featuredEvents, setFeaturedEvents] = useState<PublicEventSummary[]>([]);
  const [universities, setUniversities] = useState<PublicUniversitySummary[]>([]);
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadHomeData() {
      try {
        const [feat, univs, cats] = await Promise.all([
          fetchFeaturedEvents().catch(() => []),
          fetchPublicUniversities({ limit: 6 }).catch(() => ({ universities: [] })),
          fetchPublicCategories().catch(() => []),
        ]);
        setFeaturedEvents(feat.slice(0, 6));
        setUniversities(univs.universities || []);
        setCategories(cats.slice(0, 8));
      } catch (err) {
        console.error("Failed to load public home data", err);
      } finally {
        setLoading(false);
      }
    }
    loadHomeData();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/discover?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/discover");
    }
  };

  return (
    <PublicLayout>
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-ef-surfaceSecondary via-ef-bg to-ef-bg py-16 sm:py-24 border-b border-ef-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            {/* Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-ef-surface border border-ef-border shadow-xs">
              <span className="h-2 w-2 rounded-full bg-ef-orange" />
              <span className="text-xs font-semibold text-ef-text">
                EventFlow V3 • University Event Operations
              </span>
            </div>

            {/* Headline */}
            <h1 className="font-display text-4xl sm:text-6xl font-black tracking-tight text-ef-text leading-[1.1]">
              University Events,{" "}
              <span className="text-ef-accent">Elevated.</span>
            </h1>

            {/* Subtitle */}
            <p className="font-sans text-base sm:text-lg text-ef-textMuted leading-relaxed max-w-2xl mx-auto">
              Discover campus symposiums, hackathons, and cultural festivals. Built for student clubs, faculty organizers, and institutional excellence with verified tenant isolation.
            </p>

            {/* Hero Search Bar */}
            <form
              onSubmit={handleSearchSubmit}
              className="mt-8 flex flex-col sm:flex-row items-center gap-2 max-w-xl mx-auto bg-ef-surface p-2 rounded-2xl border border-ef-border shadow-[0_8px_24px_rgba(0,0,0,0.06)]"
            >
              <div className="relative flex-1 w-full flex items-center">
                <Search className="absolute left-4 h-5 w-5 text-ef-textMuted" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search hackathons, symposiums, concerts..."
                  className="w-full pl-12 pr-4 py-3 bg-transparent text-sm text-ef-text placeholder:text-ef-textMuted focus:outline-hidden"
                />
              </div>
              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-ef-primary text-ef-primaryText hover:bg-ef-primaryHover font-semibold text-sm transition-all shadow-xs flex items-center justify-center gap-2 shrink-0"
              >
                <span>Discover</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Quick Category Chips */}
            {categories.length > 0 && (
              <div className="pt-4 flex flex-wrap items-center justify-center gap-2">
                <span className="text-xs text-ef-textMuted font-medium mr-1">Trending:</span>
                {categories.slice(0, 5).map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/discover?categoryId=${cat.id}`}
                    className="px-3 py-1 rounded-full text-xs font-medium bg-ef-surface border border-ef-border text-ef-text hover:border-ef-accent hover:text-ef-accent transition-colors"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. FEATURED EVENTS SECTION */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <div className="flex items-center gap-2 text-ef-accent text-xs font-bold uppercase tracking-wider mb-1">
              <Sparkles className="h-4 w-4" />
              <span>Campus Highlights</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ef-text">
              Featured Events
            </h2>
            <p className="text-sm text-ef-textMuted mt-1">
              Top upcoming conferences, competitions, and festivals across participating universities.
            </p>
          </div>

          <Link
            href="/discover"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ef-accent hover:text-ef-accentInk transition-colors"
          >
            <span>Explore All Events</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Events Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="aspect-[16/10] rounded-[18px] bg-ef-surface border border-ef-border animate-pulse p-4"
              />
            ))}
          </div>
        ) : featuredEvents.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredEvents.map((event) => (
              <PublicEventCard key={event.id} event={event} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-ef-surface rounded-2xl border border-ef-border p-8">
            <Calendar className="h-10 w-10 text-ef-textMuted mx-auto mb-3" />
            <h3 className="font-display font-semibold text-base text-ef-text">
              No Public Events Scheduled
            </h3>
            <p className="text-xs text-ef-textMuted mt-1">
              Check back soon as campuses publish their flagship calendars.
            </p>
          </div>
        )}
      </section>

      {/* 3. PARTICIPATING UNIVERSITIES */}
      <section className="py-16 bg-ef-surfaceSecondary/50 border-y border-ef-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <div className="flex items-center gap-2 text-ef-accent text-xs font-bold uppercase tracking-wider mb-1">
                <GraduationCap className="h-4 w-4" />
                <span>Collegiate Network</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ef-text">
                Participating Universities
              </h2>
              <p className="text-sm text-ef-textMuted mt-1">
                Institutions powering student engagement with EventFlow.
              </p>
            </div>

            <Link
              href="/universities"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-ef-accent hover:text-ef-accentInk transition-colors"
            >
              <span>View All Universities</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {universities.map((univ) => (
              <Link
                key={univ.id}
                href={`/universities/${univ.slug}`}
                className="group bg-ef-surface p-6 rounded-2xl border border-ef-border hover:border-ef-controlBorder shadow-xs hover:shadow-md transition-all flex items-start gap-4"
              >
                <div className="h-12 w-12 rounded-xl bg-ef-accentSoft text-ef-accentInk flex items-center justify-center font-display font-extrabold text-base shrink-0 border border-ef-border group-hover:scale-105 transition-transform">
                  {univ.code?.slice(0, 3) || univ.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-bold text-base text-ef-text group-hover:text-ef-accent transition-colors line-clamp-1">
                    {univ.name}
                  </h3>
                  <p className="text-xs text-ef-textMuted mt-0.5 line-clamp-1">
                    {univ.address || "Main Campus"}
                  </p>
                  <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-ef-text">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-ef-surfaceSecondary border border-ef-border text-[11px]">
                      {univ.publicEventCount} Public {univ.publicEventCount === 1 ? "Event" : "Events"}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. PLATFORM VALUE PROPOSITION */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-ef-accent">
            Institutional Grade
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-ef-text">
            Built for Modern Campus Life
          </h2>
          <p className="text-sm text-ef-textMuted leading-relaxed">
            From club hackathons to university-wide convocation ceremonies, EventFlow provides the security, rigor, and speed campus organizers demand.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-ef-surface p-8 rounded-2xl border border-ef-border space-y-4">
            <div className="h-12 w-12 rounded-xl bg-ef-accentSoft text-ef-accentInk flex items-center justify-center">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h3 className="font-display font-bold text-lg text-ef-text">
              Deterministic Security & RLS
            </h3>
            <p className="text-xs text-ef-textMuted leading-relaxed">
              Every request is governed at the PostgreSQL database engine layer. Draft proposals, unapproved budgets, and private records are strictly inaccessible to anonymous visitors.
            </p>
          </div>

          <div className="bg-ef-surface p-8 rounded-2xl border border-ef-border space-y-4">
            <div className="h-12 w-12 rounded-xl bg-ef-orangeSoft text-ef-orangeInk flex items-center justify-center">
              <Zap className="h-6 w-6" />
            </div>
            <h3 className="font-display font-bold text-lg text-ef-text">
              Real-Time Discovery & Booking
            </h3>
            <p className="text-xs text-ef-textMuted leading-relaxed">
              Search by category, date range, or university campus. High-concurrency attendee management with instant capacity enforcement and registration tracking.
            </p>
          </div>

          <div className="bg-ef-surface p-8 rounded-2xl border border-ef-border space-y-4">
            <div className="h-12 w-12 rounded-xl bg-ef-aiSoft text-ef-aiInk flex items-center justify-center">
              <Sparkles className="h-6 w-6" />
            </div>
            <h3 className="font-display font-bold text-lg text-ef-text">
              Autonomous Planning Copilot
            </h3>
            <p className="text-xs text-ef-textMuted leading-relaxed">
              Authorized organizers can consult the AI Copilot to check academic calendar conflicts, benchmark attendance against historical data, and draft complete agendas.
            </p>
          </div>
        </div>
      </section>

      {/* 5. CTA BANNER */}
      <section className="pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-ef-teal via-ef-teal to-[#10483F] text-white rounded-3xl p-8 sm:p-14 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-8 shadow-md">
          <div className="space-y-4 max-w-xl text-center md:text-left">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-white/20 text-white border border-white/20">
              Get Started
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              Host Your Next Flagship Event with EventFlow
            </h2>
            <p className="text-sm text-white/80 leading-relaxed">
              Empower student organizations and departments to organize safe, compliant, and unforgettable campus experiences.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0 w-full sm:w-auto">
            <Link
              href="/login"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white text-ef-teal hover:bg-neutral-100 font-bold text-sm transition-all text-center shadow-xs"
            >
              Organizer Sign In
            </Link>
            <Link
              href="/discover"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white/10 text-white hover:bg-white/20 font-semibold text-sm transition-all text-center border border-white/20"
            >
              Explore Public Events
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
