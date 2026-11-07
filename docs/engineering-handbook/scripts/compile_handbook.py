import os
import re
import sys
import subprocess
import time

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
HANDBOOK_DIR = os.path.join(REPO_ROOT, "docs/engineering-handbook")
CHAPTERS_DIR = os.path.join(HANDBOOK_DIR, "chapters")
FRONTMATTER_DIR = os.path.join(HANDBOOK_DIR, "frontmatter")
REFERENCES_DIR = os.path.join(HANDBOOK_DIR, "references")
APPENDICES_DIR = os.path.join(HANDBOOK_DIR, "appendices")
DIAGRAMS_DIR = os.path.join(HANDBOOK_DIR, "diagrams")
OUTPUT_DIR = os.path.join(HANDBOOK_DIR, "output")
os.makedirs(OUTPUT_DIR, exist_ok=True)

MANUSCRIPT_MD = os.path.join(OUTPUT_DIR, "manuscript.md")
MANUSCRIPT_HTML = os.path.join(OUTPUT_DIR, "handbook.html")
TARGET_PDF = os.path.join(OUTPUT_DIR, "EventFlow_V3_Engineering_Handbook.pdf")

print("=== EVENTFLOW V3 HANDBOOK COMPILER ===")
print(f"Target Output: {TARGET_PDF}")

# Define ordered volumes and chapters
volumes = [
    {
        "id": "vol1",
        "number": "Volume 1",
        "title": "The EventFlow Story & Architectural Genesis",
        "desc": "Collegiate event management challenges, product vision, historical evolution from prototype to Prompt 86, and foundational engineering trade-offs.",
        "files": [
            "01-product-history/ch01-origins.qmd",
            "01-product-history/ch02-vision-goals.qmd",
            "01-product-history/ch03-stakeholders-personas.qmd",
            "01-product-history/ch04-development-history.qmd",
            "01-product-history/ch05-evolution-decisions.qmd",
        ]
    },
    {
        "id": "vol2",
        "number": "Volume 2",
        "title": "Product Specifications & Requirements Engineering",
        "desc": "Functional requirements FR-01 through FR-15, strict nonfunctional parameters, and comprehensive role-based user journeys.",
        "files": [
            "02-requirements/ch06-functional-requirements.qmd",
            "02-requirements/ch07-nonfunctional-requirements.qmd",
            "02-requirements/ch08-role-based-experiences.qmd",
        ]
    },
    {
        "id": "vol3",
        "number": "Volume 3",
        "title": "System Architecture & High-Level Design",
        "desc": "C4 architectural models (L1 Context, L2 Containers, L3 Components), architectural patterns, and production runtime topology.",
        "files": [
            "03-architecture/ch09-architecture-overview.qmd",
            "03-architecture/ch10-technology-stack.qmd",
            "03-architecture/ch11-high-level-design.qmd",
            "03-architecture/ch12-low-level-design.qmd",
            "03-architecture/ch13-architecture-patterns.qmd",
            "03-architecture/ch14-runtime-architecture.qmd",
        ]
    },
    {
        "id": "vol4",
        "number": "Volume 4",
        "title": "Data Architecture, Schema & PostgreSQL Security",
        "desc": "Complete 125-model Prisma dictionary, 15-domain ERD atlas, relational constraints, 75 Row-Level Security policies, and transaction boundaries.",
        "files": [
            "04-database/ch15-design-philosophy.qmd",
            "04-database/ch16-schema-inventory.qmd",
            "04-database/ch17-erd-atlas.qmd",
            "04-database/ch18-relationships-constraints.qmd",
            "04-database/ch19-multitenant-security.qmd",
            "04-database/ch20-transactions-consistency.qmd",
            "04-database/ch21-evolution-migration.qmd",
        ]
    },
    {
        "id": "vol5",
        "number": "Volume 5",
        "title": "Backend Engineering & API Systems",
        "desc": "Express application topology, exhaustive 324 REST endpoint reference, SessionPrincipal authentication, and domain service isolation.",
        "files": [
            "05-backend/ch22-backend-architecture.qmd",
            "05-backend/ch23-api-reference.qmd",
            "05-backend/ch24-auth-authz.qmd",
            "05-backend/ch25-event-services.qmd",
            "05-backend/ch26-other-domains.qmd",
        ]
    },
    {
        "id": "vol6",
        "number": "Volume 6",
        "title": "Frontend Engineering & User Experience",
        "desc": "Next.js 16 App Router architecture, EventFlow Soft Modern Workspace design system, token contracts, and deterministic state synchronization.",
        "files": [
            "06-frontend/ch27-frontend-architecture.qmd",
            "06-frontend/ch28-ui-design-system.qmd",
            "06-frontend/ch29-data-flow.qmd",
        ]
    },
    {
        "id": "vol7",
        "number": "Volume 7",
        "title": "AI Systems & Autonomous Agents (Preserved Architecture)",
        "desc": "Agent runtime architecture, specialist registry, short/long-term memory, deterministic safety guardrails, and frozen-state invariant justification.",
        "files": [
            "07-ai-systems/ch30-ai-vision.qmd",
            "07-ai-systems/ch31-ai-architecture.qmd",
            "07-ai-systems/ch32-agent-lifecycle.qmd",
            "07-ai-systems/ch33-ai-memory.qmd",
            "07-ai-systems/ch34-tools-safety.qmd",
            "07-ai-systems/ch35-ai-observability.qmd",
        ]
    },
    {
        "id": "vol8",
        "number": "Volume 8",
        "title": "Security Architecture, Identity & Governance",
        "desc": "Multi-tenant tenant isolation, cryptographic signature verification, STRIDE threat models, and administrative segregation of duties.",
        "files": [
            "08-security/ch36-security-architecture.qmd",
            "08-security/ch37-threat-modeling.qmd",
            "08-security/ch38-security-verification.qmd",
        ]
    },
    {
        "id": "vol9",
        "number": "Volume 9",
        "title": "Infrastructure, Operations & Production SRE",
        "desc": "Docker Compose local topology, AWS ECS/RDS production architecture, CI/CD automated gates, observability pipelines, and incident playbooks.",
        "files": [
            "09-operations/ch39-infrastructure-architecture.qmd",
            "09-operations/ch40-dev-environments.qmd",
            "09-operations/ch41-cicd-release.qmd",
            "09-operations/ch42-reliability-engineering.qmd",
            "09-operations/ch43-production-monitoring.qmd",
            "09-operations/ch44-incident-response.qmd",
        ]
    },
    {
        "id": "vol10",
        "number": "Volume 10",
        "title": "Quality Engineering, Testing & Performance",
        "desc": "194 automated test suites (1,854 passing tests), Supertest API verification, stress benchmarks, and technical debt audit.",
        "files": [
            "10-quality/ch45-testing-strategy.qmd",
            "10-quality/ch46-test-results.qmd",
            "10-quality/ch47-performance-scalability.qmd",
            "10-quality/ch48-maintainability-debt.qmd",
        ]
    },
    {
        "id": "vol11",
        "number": "Volume 11",
        "title": "Architecture Decision Records (ADRs)",
        "desc": "Formal engineering records ADR-001 through ADR-004 detailing context, options considered, decisions made, and verified consequences.",
        "files": [
            "11-decisions/ch49-adrs.qmd",
        ]
    },
    {
        "id": "vol12",
        "number": "Volume 12",
        "title": "Production Readiness & Strategic Engineering Roadmap",
        "desc": "Prompt 86 production hardening audit, operational checklists, future AI unfreezing roadmap, lessons learned, and final engineering assessment.",
        "files": [
            "12-roadmap/ch50-platform-maturity.qmd",
            "12-roadmap/ch51-production-audit.qmd",
            "12-roadmap/ch52-future-roadmap.qmd",
            "12-roadmap/ch53-engineering-lessons.qmd",
            "12-roadmap/ch54-final-assessment.qmd",
        ]
    },
]

# Assemble manuscript
manuscript_parts = []

def read_and_normalize(filepath):
    with open(filepath, "r", encoding="utf-8") as f:
        text = f.read()
    # Normalize image paths to absolute file:// URIs
    def fix_img(m):
        alt = m.group(1)
        rel_path = m.group(2)
        # e.g. ../../diagrams/c4/c4_level1.svg
        clean_name = rel_path.replace("../../diagrams/", "").replace("../diagrams/", "").replace("diagrams/", "")
        abs_img = os.path.join(DIAGRAMS_DIR, clean_name)
        return f"![{alt}](file://{abs_img})"
    text = re.sub(r'!\[(.*?)\]\((.*?\.svg)\)', fix_img, text)
    return text.strip()

# 1. Frontmatter
print("Assembling Frontmatter...")
frontmatter_files = [
    "01-cover.qmd",
    "02-document-control.qmd",
    "03-executive-summary.qmd",
    "04-preface.qmd",
    "05-reader-guide.qmd"
]
for f in frontmatter_files:
    p = os.path.join(FRONTMATTER_DIR, f)
    if os.path.exists(p):
        manuscript_parts.append(read_and_normalize(p))
    else:
        print(f"Warning: Frontmatter file missing: {f}")

# 2. Volumes and Chapters
print("Assembling 12 Volumes and 54 Chapters...")
for vol in volumes:
    # Volume divider
    divider = f"""
<div class="volume-page">
  <div class="volume-number">{vol['number']}</div>
  <div class="volume-title">{vol['title']}</div>
  <div class="volume-desc">{vol['desc']}</div>
</div>
"""
    manuscript_parts.append(divider)
    
    for f in vol["files"]:
        p = os.path.join(CHAPTERS_DIR, f)
        if os.path.exists(p):
            manuscript_parts.append(read_and_normalize(p))
        else:
            print(f"Warning: Chapter file missing: {f}")

# 3. References
print("Assembling References...")
ref_divider = """
<div class="volume-page">
  <div class="volume-number">References</div>
  <div class="volume-title">Architectural Glossary, Acronyms & Bibliography</div>
  <div class="volume-desc">Formal domain taxonomy, technical abbreviations, and foundational academic and industry standards.</div>
</div>
"""
manuscript_parts.append(ref_divider)
ref_files = ["glossary.qmd", "acronyms.qmd", "bibliography.qmd"]
for f in ref_files:
    p = os.path.join(REFERENCES_DIR, f)
    if os.path.exists(p):
        manuscript_parts.append(read_and_normalize(p))

# 4. Appendices
print("Assembling Appendices...")
app_divider = """
<div class="volume-page">
  <div class="volume-number">Appendices</div>
  <div class="volume-title">Complete Data Inventories & Technical Reference</div>
  <div class="volume-desc">Exhaustive machine-extracted inventories covering the complete 125-model Prisma schema, 324 REST APIs, 75 PostgreSQL RLS policies, 30 migrations, 194 test suites, and 52 Git commits.</div>
</div>
"""
manuscript_parts.append(app_divider)
app_files = [
    "appendix-i-history-traceability.md",
    "configuration-reference.md",
    "enum-inventory.md",
    "relationship-index.md",
    "migration-inventory.md",
    "rls-policy-matrix.md",
    "test-inventory.md",
    "api-inventory.md",
    "model-inventory.md"
]
for f in app_files:
    p = os.path.join(APPENDICES_DIR, f)
    if os.path.exists(p):
        manuscript_parts.append(read_and_normalize(p))

full_manuscript = "\n\n\\newpage\n\n".join(manuscript_parts)

with open(MANUSCRIPT_MD, "w", encoding="utf-8") as f:
    f.write(full_manuscript)

print(f"Unified manuscript written: {MANUSCRIPT_MD} ({len(full_manuscript.splitlines())} lines, {len(full_manuscript)} bytes)")

# Convert to HTML via Pandoc
print("\nInvoking Pandoc to generate standalone HTML...")
pandoc_bin = "/opt/anaconda3/bin/pandoc"
cmd_pandoc = [
    pandoc_bin,
    MANUSCRIPT_MD,
    "-o", MANUSCRIPT_HTML,
    "--standalone",
    "--toc",
    "--toc-depth=2",
    f"--css={HANDBOOK_DIR}/styles.css",
    "--metadata", "title=EventFlow V3: Engineering & Production Handbook"
]

t0 = time.time()
res_pandoc = subprocess.run(cmd_pandoc, capture_output=True, text=True)
if res_pandoc.returncode != 0:
    print("Pandoc failed:", res_pandoc.stderr)
    sys.exit(1)

# Post-process HTML: Reposition TOC after frontmatter
with open(MANUSCRIPT_HTML, "r", encoding="utf-8") as f:
    html = f.read()

# Remove default pandoc title block header
html = re.sub(r'<header id="title-block-header">.*?</header>', '', html, flags=re.DOTALL)

# Extract TOC
toc_match = re.search(r'(<nav id="TOC"[^>]*>.*?</nav>)', html, flags=re.DOTALL)
if toc_match:
    toc_html = toc_match.group(1)
    # Remove TOC from its initial position
    html = html.replace(toc_html, "")
    
    # Insert TOC right before Volume 1 divider
    vol1_marker = '<div class="volume-page">\n  <div class="volume-number">Volume 1</div>'
    if vol1_marker in html:
        html = html.replace(vol1_marker, f"{toc_html}\n\n{vol1_marker}")
    else:
        div_tag = '<div class="volume-page">'
        html = html.replace(div_tag, toc_html + "\n\n" + div_tag, 1)

with open(MANUSCRIPT_HTML, "w", encoding="utf-8") as f:
    f.write(html)
print("Post-processed HTML: Repositioned TOC after frontmatter and cleaned title block.")

print(f"Pandoc completed in {time.time() - t0:.2f}s. Generated HTML size: {os.path.getsize(MANUSCRIPT_HTML)} bytes")

# Convert HTML to PDF via Headless Chrome
print("\nInvoking Headless Chrome to compile publication PDF...")
chrome_bin = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
cmd_chrome = [
    chrome_bin,
    "--headless=new",
    "--disable-gpu",
    "--run-all-compositor-stages-before-draw",
    "--print-to-pdf-no-header",
    f"--print-to-pdf={TARGET_PDF}",
    MANUSCRIPT_HTML
]

t1 = time.time()
res_chrome = subprocess.run(cmd_chrome, capture_output=True, text=True)
print(f"Chrome completed in {time.time() - t1:.2f}s.")

if not os.path.exists(TARGET_PDF):
    print("Error: Target PDF was not generated!")
    sys.exit(1)

pdf_size = os.path.getsize(TARGET_PDF)
print(f"\nPDF Generation SUCCESSFUL! Output: {TARGET_PDF} ({pdf_size / (1024*1024):.2f} MB)")

# Run pdfinfo
res_info = subprocess.run(["pdfinfo", TARGET_PDF], capture_output=True, text=True)
print("\n--- PDF INFO ---")
print(res_info.stdout)

