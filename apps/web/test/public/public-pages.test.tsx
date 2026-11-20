import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PublicNavbar } from "../../src/components/public/PublicNavbar";
import { PublicFooter } from "../../src/components/public/PublicFooter";
import { PublicEventCard } from "../../src/components/public/PublicEventCard";
import { type PublicEventSummary } from "../../src/lib/public/client";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  usePathname: () => "/discover",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({
    universitySlug: "iit-bengaluru",
    eventSlug: "open-hackathon-2026",
  }),
}));

// Mock useAuth
vi.mock("../../src/hooks/useAuth", () => ({
  useAuth: () => ({
    user: null,
    principal: null,
    status: "unauthenticated",
  }),
}));

// Mock useTheme
vi.mock("../../src/components/theme-provider", () => ({
  useTheme: () => ({
    resolvedTheme: "light",
    setTheme: vi.fn(),
  }),
}));

describe("Public Website Components & Pages (Prompt 66)", () => {
  const mockPublicEvent: PublicEventSummary = {
    id: "evt-pub-101",
    slug: "annual-hackathon-2026",
    title: "Annual University Hackathon 2026",
    shortDescription: "A 24-hour coding challenge across cutting-edge AI and systems tracks.",
    bannerUrl: "/events/technical-hackathons.jpg",
    eventType: "IN_PERSON",
    status: "PUBLISHED",
    visibility: "PUBLIC",
    startTime: "2026-11-20T09:00:00.000Z",
    endTime: "2026-11-21T18:00:00.000Z",
    timezone: "Asia/Kolkata",
    maxCapacity: 350,
    category: {
      id: "cat-tech",
      name: "Technical & Hackathons",
      code: "TECH_HACK",
    },
    university: {
      id: "univ-iitb",
      name: "IIT Bengaluru",
      slug: "iit-bengaluru",
      code: "IITB",
      logoUrl: null,
      address: "Hosur Road, Bengaluru",
    },
    club: {
      id: "club-coding",
      name: "Coding Club",
    },
    location: "Main Auditorium, Campus Quad",
  };

  describe("PublicNavbar Component", () => {
    it("renders EventFlow brand, navigation links, and unauthenticated actions", () => {
      render(<PublicNavbar />);

      expect(screen.getByText("EventFlow")).toBeDefined();
      expect(screen.getByText("Campus Events")).toBeDefined();
      expect(screen.getByText("Discover")).toBeDefined();
      expect(screen.getByText("Universities")).toBeDefined();
      expect(screen.getByText("Sign In")).toBeDefined();
      expect(screen.getByText("Get Started")).toBeDefined();
    });

    it("enforces light-only navigation without obsolete theme toggles", () => {
      render(<PublicNavbar />);
      const themeBtns = screen.queryAllByLabelText("Toggle theme");
      expect(themeBtns.length).toBe(0);
    });
  });

  describe("PublicFooter Component", () => {
    it("renders platform description, links, operational status, and copyright", () => {
      render(<PublicFooter />);

      expect(screen.getByText("EventFlow V3")).toBeDefined();
      expect(screen.getByText(/All Systems Operational/i)).toBeDefined();
      expect(screen.getByText(/PostgreSQL RLS Protected/i)).toBeDefined();
      expect(screen.getByText("Discovery")).toBeDefined();
      expect(screen.getByText("Platform")).toBeDefined();
      expect(screen.getByText("Governance")).toBeDefined();
      expect(screen.getByText(/Built with Google Antigravity/i)).toBeDefined();
    });
  });

  describe("PublicEventCard Component", () => {
    it("renders event title, category badge, host university, formatted date, and view details link", () => {
      render(<PublicEventCard event={mockPublicEvent} />);

      expect(screen.getByText("Annual University Hackathon 2026")).toBeDefined();
      expect(screen.getByText("Technical & Hackathons")).toBeDefined();
      expect(screen.getByText("IIT Bengaluru")).toBeDefined();
      expect(screen.getByText(/350 attendees/i)).toBeDefined();
      expect(screen.getByText("View Event Details")).toBeDefined();
      expect(screen.getByText("Upcoming")).toBeDefined(); // StatusBadge
    });

    it("falls back to cultural banner for cultural categories when bannerUrl is missing", () => {
      const culturalEvent: PublicEventSummary = {
        ...mockPublicEvent,
        bannerUrl: null,
        category: {
          id: "cat-cult",
          name: "Cultural & Performing Arts",
          code: "CULTURAL_ARTS",
        },
      };

      render(<PublicEventCard event={culturalEvent} />);
      const img = screen.getByRole("img");
      expect(img.getAttribute("src")).toBe("/events/cultural-performing-arts.jpg");
    });
  });
});
