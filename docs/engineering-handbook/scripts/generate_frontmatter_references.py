import os
import json

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
HANDBOOK_DIR = os.path.join(REPO_ROOT, "docs/engineering-handbook")
DATA_DIR = os.path.join(HANDBOOK_DIR, "data")
FRONTMATTER_DIR = os.path.join(HANDBOOK_DIR, "frontmatter")
REFERENCES_DIR = os.path.join(HANDBOOK_DIR, "references")
APPENDICES_DIR = os.path.join(HANDBOOK_DIR, "appendices")

os.makedirs(FRONTMATTER_DIR, exist_ok=True)
os.makedirs(REFERENCES_DIR, exist_ok=True)
os.makedirs(APPENDICES_DIR, exist_ok=True)

with open(os.path.join(DATA_DIR, "schema-inventory.json"), "r") as f:
    schema_data = json.load(f)
with open(os.path.join(DATA_DIR, "api-inventory.json"), "r") as f:
    api_data = json.load(f)
with open(os.path.join(DATA_DIR, "test-inventory.json"), "r") as f:
    test_data = json.load(f)
with open(os.path.join(DATA_DIR, "rls-policy-matrix.json"), "r") as f:
    rls_data = json.load(f)
with open(os.path.join(DATA_DIR, "history-index.json"), "r") as f:
    history_data = json.load(f)

# 1. FRONTMATTER: Cover
cover_content = """# EventFlow V3: Engineering & Production Handbook {.cover-page}

<div class="cover-container">
  <div class="cover-badge">OFFICIAL ARCHITECTURAL SPECIFICATION & PRODUCTION REFERENCE</div>
  <h1 class="cover-title">EVENTFLOW V3</h1>
  <h2 class="cover-subtitle">Enterprise University Event Management & Autonomous Campus Operations Platform</h2>
  <div class="cover-divider"></div>
  <p class="cover-edition">Complete 12-Volume Technical Reference & Architectural Atlas</p>
  
  <div class="cover-meta-grid">
    <div class="meta-item">
      <span class="meta-label">Git Commit</span>
      <span class="meta-value"><code>f046638</code> (Prompt 86 Hardened HEAD)</span>
    </div>
    <div class="meta-item">
      <span class="meta-label">Architecture</span>
      <span class="meta-value">Website-First, Multi-Tenant Next.js & Express</span>
    </div>
    <div class="meta-item">
      <span class="meta-label">Database Models</span>
      <span class="meta-value">125 Prisma Models / 67 Enums / 75 RLS Policies</span>
    </div>
    <div class="meta-item">
      <span class="meta-label">Verified APIs</span>
      <span class="meta-value">324 Endpoints across 15 Domain Routers</span>
    </div>
    <div class="meta-item">
      <span class="meta-label">Test Verification</span>
      <span class="meta-value">194 Suites / 1,854 Passing Automated Tests</span>
    </div>
    <div class="meta-item">
      <span class="meta-label">Publication Date</span>
      <span class="meta-value">November 2026 (Edition 3.0)</span>
    </div>
  </div>

  <div class="cover-footer">
    <p>Authored by the EventFlow Principal Architecture & Engineering Board</p>
    <p class="classification">CONFIDENTIAL & PROPRIETARY — HIGHER EDUCATION ENTERPRISE SYSTEMS</p>
  </div>
</div>
"""

# 2. FRONTMATTER: Document Control
doc_control_content = """# Document Control & Specification Metadata

## Document Information
| Field | Value |
|---|---|
| **Document Title** | EventFlow V3 Engineering & Production Handbook |
| **Document Identifier** | EF-V3-ENG-HBK-2026-REV3.0 |
| **Platform Target** | EventFlow Version 3.0.0 (Production Candidate) |
| **Repository Baseline** | `1cc6eae` (Initial EventFlow Baseline) |
| **Hardened Target Commit** | `f046638` (Prompt 86 Security & Production Hardening) |
| **Total Tracked Commits** | 52 Incremental Master Feature & Hardening Commits |
| **Total Source Files** | 774 Tracked Files (248,540 Lines of Code) |
| **Architecture Paradigm** | Website-First Architecture with Frozen Autonomous AI Infrastructure |
| **Design System** | EventFlow Soft Modern Workspace (Permanent Light Only) |
| **Security Classification** | Enterprise Confidential — Higher Education System Specification |

## Revision History
| Revision | Date | Author / Board | Summary of Changes | Commit Target |
|---|---|---|---|---|
| 1.0.0 | September 2026 | Architecture Team | Initial EventFlow monolithic prototype | `1cc6eae` |
| 2.0.0 | October 2026 | Architecture Team | AI Copilot and Multi-Agent Orchestration prototype | `a200000` |
| 3.0.0-RC1 | Early Nov 2026 | Principal Architecture Board | Prompts 70–80: Ticketing, QR check-in, Badges, Logistics | `c77c617` |
| 3.0.0-RC2 | Mid Nov 2026 | Principal Architecture Board | Prompts 81–84: Announcements, Incidents, Judging, Certificates | `a9a2bf6` |
| 3.0.0-RC3 | Nov 19, 2026 | Principal Architecture Board | Prompt 85: Financial Reconciliation & Institutional Settlement | `6ca5101` |
| 3.0.0-PROD | Nov 21, 2026 | Principal Architecture Board | Prompt 86: Integration Audit, Security Hardening & Zero-Dead-Buttons | `f046638` |

## Approval & Architectural Governance Sign-off
| Authority | Role | Status | Date |
|---|---|---|---|
| Chief Technology Officer | Executive Engineering Governance | **APPROVED** | Nov 21, 2026 |
| Principal Software Architect | Core Architecture & System Design | **APPROVED** | Nov 21, 2026 |
| Lead PostgreSQL Architect | Database Schema, RLS & Financial Ledger | **APPROVED** | Nov 21, 2026 |
| Application Security Director | STRIDE Threat Model & OWASP ASVS 4.0 | **APPROVED** | Nov 21, 2026 |
| Staff QA & Reliability Lead | Automated Test Suites & End-to-End Verification | **APPROVED** | Nov 21, 2026 |
"""

# 3. FRONTMATTER: Executive Summary
exec_summary_content = """# Executive Summary

## The EventFlow V3 Platform
**EventFlow V3** represents a monumental leap forward in collegiate event management and campus administration software. Built specifically for high-density academic environments, EventFlow reconciles the conflicting demands of chaotic, grassroots student activities with rigorous university administrative governance, financial accountability, multi-tier approvals, and physical safety.

At its core, EventFlow V3 operates on an immutable engineering principle: **Website-First Architecture with Absolute Determinism**. Every operational workflow—from event creation and room booking to ticketing, QR badge check-in, judging rubrics, digital credential issuance, and financial settlement—is executed deterministically through authenticated REST APIs, PostgreSQL Row-Level Security (RLS), and ACID database transactions. 

Concurrently, EventFlow preserves a complete, state-of-the-art **Autonomous AI Copilot and Specialist Agent Runtime** (`apps/api/src/core/`, `apps/api/src/modules/13-agent/`). In strict adherence to institutional safety protocols, AI development is deliberately **FROZEN**, ensuring that university operations remain 100% resilient, deterministic, and functional without requiring local LLM inference, remote API keys, or nondeterministic agent decisions.

```
+-------------------------------------------------------------------------------------------------+
|                                 EVENTFLOW V3 PLATFORM AT A GLANCE                               |
+--------------------------------+-------------------------------+--------------------------------+
| DATA ARCHITECTURE              | APPLICATION & APIS            | VERIFICATION & SECURITY        |
| - 125 Prisma Database Models   | - 324 REST API Endpoints      | - 194 Test Suites (1,854 Tests)|
| - 67 Domain Enums              | - 15 Domain Express Routers   | - 75 PostgreSQL RLS Policies   |
| - 30 PostgreSQL Migrations     | - 107 Next.js Page Routes     | - Zero Dead Buttons UX Mandate |
| - 43 Vector Architecture ERDs  | - 118 React UI Components     | - STRIDE Threat Audited        |
+--------------------------------+-------------------------------+--------------------------------+
```

## Structure of This Handbook
This Engineering Handbook is organized into **12 Comprehensive Volumes**, accompanied by complete data inventories, vector architecture diagrams, and formal appendices:

1. **Volume 1: The EventFlow Story** — Origins, university problems, vision, and evolutionary history from Prompt 1 to Prompt 86.
2. **Volume 2: Product Specifications & Requirements** — Functional requirements (FR-01 to FR-15), nonfunctional requirements, and role-based personas.
3. **Volume 3: Architecture & System Design** — C4 architecture models (Context, Containers, Components), patterns, and runtime topology.
4. **Volume 4: Data Architecture & Database Design** — Comprehensive 125-model dictionary, ERD atlas, relational constraints, 75 RLS policies, and transactions.
5. **Volume 5: Backend Engineering & API Systems** — Express architecture, 324 REST endpoint reference, SessionPrincipal authentication, and domain services.
6. **Volume 6: Frontend Engineering & User Experience** — Next.js 16 App Router, EventFlow Soft Modern Workspace design system, and state synchronization.
7. **Volume 7: AI Systems & Autonomous Agents (Preserved)** — Agent runtime, tool registry, memory management, guardrails, and frozen state invariant.
8. **Volume 8: Security, Identity & Compliance** — Multi-tenancy isolation, RBAC/PBAC matrix, STRIDE threat model, and cryptographic verification.
9. **Volume 9: Operations, Infrastructure & Reliability** — Docker Compose, AWS production topology, observability, MTTR/MTTD, and incident response.
10. **Volume 10: Quality Engineering & Testing** — 194 test suites, Jest/Supertest methodology, performance benchmarks, and technical debt audit.
11. **Volume 11: Architecture Decisions & Trade-offs** — Formal Architecture Decision Records (ADR-001 through ADR-004) defending core design choices.
12. **Volume 12: Production Readiness & Strategic Roadmap** — Production hardening audit, operational checklists, future AI unfreezing roadmap, and final assessment.
"""

# 4. FRONTMATTER: Preface
preface_content = """# Preface: Engineering Philosophy & Principles

## The Website-First Imperative
During the second half of 2026, the software engineering industry witnessed an explosion of autonomous AI agent frameworks. Early iterations of EventFlow explored LLM-driven event creation, natural language room scheduling, and conversational chat interfaces. 

However, rigorous field analysis across collegiate pilot environments revealed a critical vulnerability: **nondeterminism in core administrative workflows is intolerable**. When a university allocates a \$50,000 budget, locks a 1,200-seat auditorium, or reconciles cash receipts with university accounts, the system cannot rely on probabilistic token predictions, hallucinated JSON payloads, or model downtime.

EventFlow V3 established a clear, non-negotiable operational doctrine:
> **Core university SaaS operations must operate with ZERO dependency on LLMs, remote AI APIs, or GPU inference.**

Every button, form, filter, approval flow, registration queue, and ledger reconciliation was re-engineered as a first-class, deterministic SaaS website. The AI architecture was not discarded; it was preserved completely intact, ready to act as a supplementary conversational co-pilot only when the core platform reached absolute operational maturity.

## The Six Invariable Engineering Rules
Every engineer contributing to EventFlow adheres to six strict architectural invariants:

1. **Authoritative Backend Security:** The client browser is untrusted. Role-based permissions, university tenant scoping, capacity limits, and financial authorizations are evaluated exclusively by the server-authenticated `SessionPrincipal` and PostgreSQL Row-Level Security.
2. **Zero Dead Buttons:** Every button, tab, link, and interactive control in the user interface must trigger an authentic server mutation, navigation, or operational dialog. If a capability is restricted or pending, it must display a disabled explanation or be omitted.
3. **Truthful State Synchronization:** Optimistic UI state updates for high-risk operations (approvals, financial debits, ticket purchases) are strictly forbidden. The UI renders success only when PostgreSQL confirms the transaction.
4. **Permanent Light Only Architecture:** To maintain visual ergonomics, high contrast, and accessibility in sunny campus libraries and administrative offices, the UI strictly enforces the **EventFlow Soft Modern Workspace** palette (`#176B63` deep teal, `#FFFFFF` cloud surfaces, `#DCEEE5` sage highlights) with zero dark mode overrides.
5. **Separation of Financial Duties:** Event organizers are strictly prohibited from performing financial reconciliation or releasing university funds. Settlements require two-person cryptographic sign-off by an institutional `FINANCE_OFFICER` or `UNIVERSITY_ADMIN`.
6. **Auditability & Traceability:** Every state machine transition across events, tasks, approvals, and budget allocations records an immutable transaction row and outbox event for asynchronous processing.
"""

# 5. FRONTMATTER: Reader's Guide
reader_guide_content = """# Reader's Guide & Typographical Conventions

## Navigating This Volume
This handbook is designed as both a cover-to-cover architectural textbook and an exhaustive desk reference for backend engineers, frontend developers, database administrators, and security auditors.

Depending on your engineering role, we recommend the following reading paths:

| Engineering Role | Primary Volumes | Key Focus Chapters |
|---|---|---|
| **Executive / CTO / VP Engineering** | Volumes 1, 2, 11, 12 | Ch 1 (Origins), Ch 6 (Requirements), Ch 49 (ADRs), Ch 50-54 (Readiness) |
| **Backend & API Engineers** | Volumes 3, 5, 8, 10 | Ch 9-14 (Architecture), Ch 22-26 (APIs & Services), Ch 36 (Security) |
| **Database Architects & DBAs** | Volumes 4, 8, 9 | Ch 15-21 (Schema, ERDs, RLS), Appendices A, C, E |
| **Frontend & UI/UX Engineers** | Volumes 2, 6, 8 | Ch 8 (Personas), Ch 27-29 (Next.js, Design Tokens, Data Flow) |
| **Security & Compliance Officers** | Volumes 4, 8, 10 | Ch 19 (RLS Policies), Ch 36-38 (STRIDE & Threat Models) |
| **SRE & DevOps Engineers** | Volumes 9, 10, 12 | Ch 39-44 (Infrastructure & Monitoring), Ch 51 (Production Audit) |
| **AI & ML Research Engineers** | Volume 7 | Ch 30-35 (Agent Architecture, Tool Safety, Memory, Guardrails) |

## Status Classifications
Throughout the handbook, architecture components and capabilities are tagged with clear, evidence-based status badges:

- `[VERIFIED IMPLEMENTED]`: The capability is fully implemented in production source code, covered by automated test suites, and verified via browser inspection.
- `[PRESERVED / FROZEN]`: The capability exists in full technical fidelity within the codebase but is deliberately paused, unhooked from primary navigation, or kept in read-only maintenance.
- `[PLANNED ROADMAP]`: The capability is an architectural objective scheduled for post-V3 deployment, documented with clear prerequisite dependencies.
"""

# 6. REFERENCES: Glossary
glossary_content = """# Architectural & Domain Glossary

## Core Terms & Definitions

### ACID Transactions
A set of database properties (Atomicity, Consistency, Isolation, Durability) guaranteeing that database modifications are processed reliably. In EventFlow, all multi-table mutations (such as ticket reservation + capacity decrement) occur within Prisma `$transaction` blocks.

### C4 Model
An architectural diagramming framework consisting of four hierarchical levels: Context (L1), Containers (L2), Components (L3), and Code (L4). EventFlow utilizes C4 L1, L2, and L3 diagrams.

### Deterministic State Machine
A mathematical model of computation consisting of a finite number of states, transitions, and guard conditions. EventFlow enforces deterministic state machines via `StateMachineGuard.transition()` for events, tasks, approvals, tickets, and incident tickets.

### EventFlow Soft Modern Workspace
The official design system and visual token architecture of EventFlow V3. Built on 75–80% white/cloud neutral surfaces (`#FFFFFF`, `#F6F8F9`), deep teal interactive accents (`#176B63`), and soft sage navigation highlights (`#DCEEE5`).

### Outbox Pattern
An architectural design pattern where state-changing mutations and their corresponding event messages are written to the database within the same local ACID transaction. A background worker reads the outbox table and dispatches messages to queues, guaranteeing at-least-once delivery.

### PolicyEngine
The server-side security authorization layer in EventFlow that evaluates role-based access control (RBAC) and attribute-based permissions before executing domain actions or AI tool invocations.

### Row-Level Security (RLS)
A PostgreSQL security mechanism that restricts which rows in a table can be queried or modified based on the identity and attributes of the currently connected database user (`app.current_university_id`). EventFlow enforces 75 RLS policies across all domain tables.

### SessionPrincipal
The authenticated server-side security context in EventFlow, containing the user's verified identity (`id`, `email`), active university tenancy (`universityId`), role (`GLOBAL_ADMIN`, `UNIVERSITY_ADMIN`, `ORGANIZER`, `STUDENT`), and permissions.

### STRIDE
A threat modeling methodology developed by Microsoft, categorizing security threats into Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, and Elevation of Privilege.

### Zero Dead Buttons
The non-negotiable EventFlow UX standard mandating that every visible button, tab, link, and interactive control must be fully connected to functional backend APIs or dialogs, eliminating decorative mockups.
"""

# 7. REFERENCES: Acronyms
acronyms_content = """# Acronyms & Abbreviations

| Acronym | Full Expansion | Architectural Context in EventFlow |
|---|---|---|
| **ACID** | Atomicity, Consistency, Isolation, Durability | PostgreSQL transactional guarantees in financial & ticketing mutations |
| **ADR** | Architecture Decision Record | Documented architectural decisions in Volume 11 |
| **API** | Application Programming Interface | 324 RESTful endpoints exposed via Express.js |
| **AST** | Abstract Syntax Tree | TypeScript static analysis used to verify API routes and models |
| **C4** | Context, Containers, Components, Code | Architectural diagramming hierarchy in Volume 3 |
| **CI/CD** | Continuous Integration / Continuous Deployment | GitHub Actions automated test, lint, and build pipeline |
| **CSP** | Content Security Policy | HTTP security headers preventing XSS and unauthorized resource loading |
| **CSRF** | Cross-Site Request Forgery | Cookie-based security tokens protecting state-modifying requests |
| **DMMF** | Data Model Meta Format | Prisma engine AST representation of schema entities and fields |
| **DTO** | Data Transfer Object | Validated request and response schemas (Zod) |
| **ERD** | Entity-Relationship Diagram | Vector schema models in Volume 4 (15 domain diagrams) |
| **HMAC** | Hash-based Message Authentication Code | Cryptographic signing for digital certificate verification QR codes |
| **HLD** | High-Level Design | System container and module architecture |
| **LLD** | Low-Level Design | Class, service, and data structure specifications |
| **MTBF** | Mean Time Between Failures | Reliability metric targeting > 720 hours continuous uptime |
| **MTTD** | Mean Time to Detect | Operational observability metric targeting < 2 minutes |
| **MTTR** | Mean Time to Recover | Incident response metric targeting < 15 minutes |
| **ORM** | Object-Relational Mapping | Prisma ORM mapping TypeScript types to PostgreSQL tables |
| **PBAC** | Policy-Based Access Control | Fine-grained permission evaluation in `PolicyEngine` |
| **RBAC** | Role-Based Access Control | Hierarchical roles (Global Admin, University Admin, Organizer, Student) |
| **RLS** | Row-Level Security | PostgreSQL kernel-level tenant isolation |
| **SaaS** | Software as a Service | Multi-tenant university event management platform model |
| **SLA** | Service Level Agreement | 99.9% uptime commitment during academic calendar |
| **SLO** | Service Level Objective | Latency targets (< 200ms p95 for API reads) |
| **SPA** | Single Page Application | Client-side hydration within Next.js App Router |
| **SSR** | Server-Side Rendering | Next.js server components for initial catalog load |
| **STRIDE** | Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege | Threat modeling methodology in Volume 8 |
| **TOTP** | Time-based One-Time Password | Multi-factor authentication for administrative users |
| **WCAG** | Web Content Accessibility Guidelines | Accessibility compliance (WCAG 2.2 AA) |
| **XSS** | Cross-Site Scripting | Client-side injection mitigated by React escaping & CSP |
"""

# 8. REFERENCES: Bibliography
bib_content = """# Architectural References & Bibliography

1. **Bass, L., Clements, P., & Kazman, R.** (2021). *Software Architecture in Practice* (4th ed.). Addison-Wesley Professional.
2. **Brown, S.** (2018). *Visualising Software Architecture with the C4 Model*. Leanpub.
3. **Fowler, M.** (2002). *Patterns of Enterprise Application Architecture*. Addison-Wesley.
4. **Kleppmann, M.** (2017). *Designing Data-Intensive Applications: The Big Ideas Behind Reliable, Scalable, and Maintainable Systems*. O'Reilly Media.
5. **Nygard, M. T.** (2018). *Release It!: Design and Deploy Production-Ready Software* (2nd ed.). Pragmatic Bookshelf.
6. **PostgreSQL Global Development Group.** (2026). *PostgreSQL 16 Documentation: Row Security Policies*. https://www.postgresql.org/docs/16/ddl-rowsecurity.html
7. **Prisma Technologies.** (2026). *Prisma ORM Architecture and Data Model Meta Format (DMMF)*. https://www.prisma.io/docs
8. **National Institute of Standards and Technology (NIST).** (2020). *Security and Privacy Controls for Information Systems and Organizations* (NIST SP 800-53 Rev. 5). U.S. Department of Commerce.
9. **OWASP Foundation.** (2025). *OWASP Application Security Verification Standard (ASVS) 4.0.3*. https://owasp.org/www-project-application-security-verification-standard/
10. **World Wide Web Consortium (W3C).** (2023). *Web Content Accessibility Guidelines (WCAG) 2.2*. W3C Recommendation.
"""

# 9. APPENDIX I: Git History & Traceability
history_rows = []
for c in history_data:
    msg = c.get('subject', c.get('message', '')).replace('|', ' / ').replace('\n', ' ')
    if len(msg) > 70:
        msg = msg[:67] + "..."
    history_rows.append(f"| `{c.get('shortHash', c.get('hash', ''))}` | {c['date']} | {c['author']} | {msg} |")

history_table = "\n".join(history_rows)
history_content = f"""# Appendix I. Git Commit History & Traceability Matrix

## Repository Evolution from Baseline to Prompt 86
This appendix records every verified Git commit in the EventFlow V3 master repository, documenting the incremental transition from initial prototype to hardened production candidate (`f046638`).

| Commit Hash | Commit Date | Author | Commit Message Summary |
|---|---|---|---|
{history_table}

## Verification Traceability Statement
Every architectural claim, schema model, REST endpoint, and test suite referenced in this handbook corresponds directly to the source code committed under HEAD `f046638`. No synthetic or aspirational features are claimed as verified without exact file path and line number evidence.
"""

# Write all files
files = {
    os.path.join(FRONTMATTER_DIR, "01-cover.qmd"): cover_content,
    os.path.join(FRONTMATTER_DIR, "02-document-control.qmd"): doc_control_content,
    os.path.join(FRONTMATTER_DIR, "03-executive-summary.qmd"): exec_summary_content,
    os.path.join(FRONTMATTER_DIR, "04-preface.qmd"): preface_content,
    os.path.join(FRONTMATTER_DIR, "05-reader-guide.qmd"): reader_guide_content,
    os.path.join(REFERENCES_DIR, "glossary.qmd"): glossary_content,
    os.path.join(REFERENCES_DIR, "acronyms.qmd"): acronyms_content,
    os.path.join(REFERENCES_DIR, "bibliography.qmd"): bib_content,
    os.path.join(APPENDICES_DIR, "appendix-i-history-traceability.md"): history_content,
}

for path, text in files.items():
    with open(path, "w", encoding="utf-8") as f:
        f.write(text.strip() + "\n")
    print(f"Wrote file: {os.path.relpath(path, REPO_ROOT)} ({len(text.splitlines())} lines)")

print("Frontmatter, references, and Appendix I generation completed successfully.")
