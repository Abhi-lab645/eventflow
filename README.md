# EventFlow V3 — University Event Management Platform

[![CI/CD](https://img.shields.io/badge/build-passing-brightgreen.svg)]()
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Turborepo](https://img.shields.io/badge/monorepo-turborepo-ef4444.svg)](https://turbo.build/)
[![Next.js](https://img.shields.io/badge/frontend-Next.js%2014-black.svg)](https://nextjs.org/)
[![NestJS](https://img.shields.io/badge/backend-NestJS-ea2849.svg)](https://nestjs.com/)
[![Prisma](https://img.shields.io/badge/orm-Prisma-2D3748.svg)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/database-PostgreSQL-336791.svg)](https://www.postgresql.org/)
[![TypeScript](https://img.shields.io/badge/language-TypeScript%205-blue.svg)](https://www.typescriptlang.org/)

**EventFlow V3** is a comprehensive, production-grade university event management SaaS platform. Designed for multi-campus institutions, student organizations, faculty departments, and event coordinators, it centralizes event proposals, multi-tier approvals, conflict-free venue booking, digital ticketing with HMAC QR passes, real-time check-in, team task Kanban boards, budget ledgers, hackathon judging rubrics, and cryptographically verifiable certificates.

---

## 👥 Core Engineering Team

| Contributor | Role | Focus Areas | GitHub Profile |
| :--- | :--- | :--- | :--- |
| **Nayan Raj** | **Frontend Lead** | Next.js App Router, Soft Modern Design System tokens, UI primitives, attendee dashboard, digital ticket wallet, responsive views | [@nayanraj864-cmyk](https://github.com/nayanraj864-cmyk) |
| **Abhinav Kumar** | **Backend Lead** | NestJS modular architecture, JWT auth, university multi-tenancy, proposal approval engine, REST APIs, infrastructure | [@Abhi-lab645](https://github.com/Abhi-lab645) |
| **Ripunjay Roshan** | **Database Lead** | Prisma data modeling (60+ models), 30 PostgreSQL migrations, Row-Level Security (RLS) policies, concurrency exclusions, seeds | [@krish29-RJ](https://github.com/krish29-RJ) |

---

## 🚀 Key Modules & Capabilities

### 1. Multi-Tenancy & Role-Based Access Control (RBAC)
- **University Campus Scoping**: Isolated organization departments, campus roles (Admin, Faculty Approver, Club Organizer, Student Attendee, Volunteer Staff).
- **PostgreSQL Row-Level Security (RLS)**: Database-level tenant separation preventing unauthorized cross-campus access.
- **SessionPrincipal Authorization**: Secure, server-authenticated context derived directly from verified JWT tokens.

### 2. Event Lifecycle & Scheduling
- **Multi-Track Sessions**: Agenda planner supporting tracks, keynote sessions, breakout rooms, and speaker bios.
- **State Machine Safeguards**: Guarded transitions (`DRAFT` → `UNDER_REVIEW` → `APPROVED` → `PUBLISHED` → `ACTIVE` → `COMPLETED`).
- **Public Discovery Catalog**: Full-text search and category filtering for student attendees.

### 3. Governance & Tiered Approval Engine
- **T0–T3 Risk Tier Policy**: Low-risk changes allow self-service; high-budget or high-capacity events enforce mandatory human sign-off.
- **Multi-Stage Review Workflows**: Automatic routing across Student Council, Department Heads, and Campus Facilities.
- **Reviewer Delegations**: Temporary review authority substitution with expiration date limits.

### 4. Venues & Logistics Management
- **Concurrency Exclusion (`btree_gist`)**: PostgreSQL exclusion constraints preventing duplicate room bookings for the same time window.
- **Physical Resource Inventory**: Equipment checkout, return logs, maintenance status, and movement tracking.

### 5. Attendee Registration & Capacity Guards
- **Capacity Limits & Waitlist Engine**: Real-time counter preventing overbooking; automated FIFO promotion upon ticket cancellation.
- **Custom Dynamic Forms**: Configurable intake questions, dietary preferences, and student ID verification.

### 6. Digital Ticketing & Live Operations Check-In
- **HMAC-SHA256 Signed QR Passes**: Anti-counterfeiting digital passes ready for download or mobile wallet display.
- **Webcam QR Scanner Interface**: Sub-millisecond barcode validation with instant duplicate warning feedback.

### 7. Collaborative Teams & Task Kanban Board
- **Staff Rosters**: Volunteer recruitment and role assignment (Stage Manager, Usher, Tech Support).
- **Interactive Drag-and-Drop Kanban**: Column-based task tracking with priority badges, deadlines, and activity logs.

### 8. Financial Ledgers & Expense Claims
- **Double-Entry Budget Accounting**: Transparent tracking of allocated budgets vs committed expenses vs actual disbursements.
- **Reimbursement Workflow**: Multi-receipt file upload dropzone with administrative auditing.

### 9. Hackathon Competitions & Judging Rubrics
- **Project Submissions**: Submission catalog with GitHub repositories, demo links, and tech stack tags.
- **Weighted Evaluator Scorecards**: Multi-criteria weighted rubrics (e.g. 30% Innovation, 40% Execution) with real-time leaderboards.

### 10. Cryptographic Certificates & Verification
- **Automated Issuance**: SVG/PDF certificate generation with embedded public verification UUIDs.
- **Public Verification Portal**: Employers and institutions can independently verify credential authenticity.

---

## 🎨 Visual Design System: EventFlow Soft Modern Workspace

EventFlow enforces a strict, permanent light-mode design system defined in `DESIGN.md` and `apps/web/src/styles/eventflow-v3-tokens.css`:
- **Canvas & Neutral Surfaces**: 75–80% clean white and cloud tones (`#FFFFFF`, `#F6F8F9`, `#F0F3F5`).
- **Primary Brand Accent**: Deep Teal (`#176B63`, hover `#12574F`) for primary actions.
- **Selective Pastel Palette**: Soft Sage (`#DCEEE5`), Lavender (`#DCD4F8`), Powder Blue (`#DCE9FA`), Soft Peach (`#FCE5D4`).
- **Domain Accents**:
  - 🟣 **Royal Plum (`#71357B`)**: Event Management
  - 🔷 **Aqua Blue (`#238A91`)**: Calendar & Scheduling
  - 🟠 **Sunset Coral (`#E05828`)**: Governance & Approvals
  - 🟡 **Golden Yellow (`#9A680C`)**: Finance & Ticketing
  - 🔵 **Periwinkle (`#4C52A3`)**: Teams & Task Kanban
  - 🟢 **Mint Green (`#1B6E4A`)**: Venues & Logistics
  - 🔴 **Rose Pink (`#A13460`)**: Certificates & Badges
- **Typography**: Charcoal hierarchy (`#202A35`, muted `#627080`).

---

## 🏗️ Repository Architecture

This repository is organized as a high-performance monorepo using **Turborepo** and **pnpm workspaces**:

```
eventflow/
├── apps/
│   ├── api/                     # NestJS REST API application
│   │   ├── src/
│   │   │   ├── common/          # Guards, interceptors, filters, decorators
│   │   │   └── modules/         # 15 domain packages (00-public to 14-infra)
│   │   └── test/                # Unit, integration, and security test suites
│   └── web/                     # Next.js 14 App Router web frontend
│       ├── src/
│       │   ├── app/             # 32 feature routes (dashboard, events, tickets, etc.)
│       │   ├── components/      # UI primitives, layout, and domain components
│       │   ├── lib/             # API clients, state helpers, and utilities
│       │   └── styles/          # EventFlow V3 Design System tokens
│       └── test/                # Web component smoke and accessibility tests
├── packages/
│   ├── db/                      # Prisma ORM, migrations & database utilities
│   │   ├── prisma/
│   │   │   ├── schema.prisma    # Authoritative database model definition
│   │   │   ├── migrations/      # 30 progressive SQL migration scripts
│   │   │   └── seed.ts          # Comprehensive seed fixtures
│   │   └── src/                 # Row-Level Security (RLS) policies and helpers
│   └── shared/                  # Shared TypeScript types, Zod schemas & DTOs
├── docs/                        # Complete Engineering Handbook, diagrams & specs
└── scripts/                     # Database maintenance and automation scripts
```

---

## 🛠️ Tech Stack

- **Frontend**: [Next.js](https://nextjs.org/) (App Router), [React](https://react.dev/), [Tailwind CSS](https://tailwindcss.com/), [Radix UI](https://www.radix-ui.com/), [Lucide Icons](https://lucide.dev/), [Recharts](https://recharts.org/)
- **Backend**: [NestJS](https://nestjs.com/), [Node.js](https://nodejs.org/), [Zod](https://zod.dev/), [Argon2](https://github.com/ranisalt/node-argon2), [Jose / JWT](https://github.com/panva/jose)
- **Database**: [PostgreSQL](https://www.postgresql.org/), [Prisma ORM](https://www.prisma.io/)
- **Monorepo Tools**: [Turborepo](https://turbo.build/), [pnpm](https://pnpm.io/)
- **Testing**: [Vitest](https://vitest.dev/)
- **Containerization**: [Docker Compose](https://docs.docker.com/compose/)

---

## ⚡ Quickstart Guide

### Prerequisites
- **Node.js**: `v20.x` or higher
- **pnpm**: `v10.x` or higher
- **Docker & Docker Compose** (for local PostgreSQL database)

### Installation & Local Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/Abhi-lab645/eventflow.git
   cd eventflow
   ```

2. **Install monorepo dependencies**:
   ```bash
   pnpm install
   ```

3. **Start local database containers**:
   ```bash
   docker-compose up -d
   ```

4. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```

5. **Run database migrations and seed data**:
   ```bash
   pnpm --filter @eventflow/db prisma migrate dev
   pnpm --filter @eventflow/db prisma db seed
   ```

6. **Start development servers**:
   ```bash
   pnpm dev
   ```

* Web Application: [http://localhost:3000](http://localhost:3000)
* REST API Service: [http://localhost:4000](http://localhost:4000)

---

## 🧪 Testing & Verification

Run tests across all monorepo workspaces:

```bash
# Run unit and integration test suites
pnpm test

# Run TypeScript typechecks across packages
pnpm typecheck

# Check code formatting and linting
pnpm lint
pnpm format:check
```

---

## 📄 License

This project is open-source software licensed under the [MIT License](LICENSE).
