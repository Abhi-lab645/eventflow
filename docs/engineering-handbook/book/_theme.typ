// EventFlow Software Architecture & System Design Handbook
// Authoritative Typst Editorial Theme (Minimalist Technical Monochrome + Deep Teal #176B63 Accent)

#let ef-ink = rgb("#171717")
#let ef-text = rgb("#202A35")
#let ef-muted = rgb("#627080")
#let ef-teal = rgb("#176B63")
#let ef-sage = rgb("#DCEEE5")
#let ef-sage-ink = rgb("#245C4B")
#let ef-surface = rgb("#F6F8F9")
#let ef-border = rgb("#E2E7EB")
#let ef-warn-bg = rgb("#FEF5F0")
#let ef-warn-border = rgb("#C2410C")
#let ef-sec-bg = rgb("#F8E7E7")
#let ef-sec-border = rgb("#B91C1C")
#let ef-frozen-bg = rgb("#F0EEF5")
#let ef-frozen-border = rgb("#6B5B95")

#let active-section-title() = {
  let elems = query(selector(heading.where(level: 1)).before(here()))
  if elems.len() > 0 {
    elems.last().body
  } else {
    [Front Matter]
  }
}

#let handbook-doc(
  title: "EventFlow — Software Architecture & System Design Handbook",
  short-title: "EventFlow V3 · Engineering Handbook",
  edition: "Project Evaluation Edition · v1.0",
  body,
) = {
  set document(title: title, author: "Team EventFlow")
  set text(
    font: ("Helvetica Neue", "Helvetica", "Arial"),
    size: 9.8pt,
    fill: ef-text,
    lang: "en",
  )
  set par(justify: false, leading: 0.58em, spacing: 0.8em)

  set page(
    paper: "a4",
    margin: (top: 21mm, bottom: 19mm, left: 19mm, right: 19mm),
    header: context {
      if counter(page).get().first() > 1 [
        #set text(size: 7.5pt, fill: ef-muted)
        #grid(
          columns: (1fr, 1fr),
          align(left)[#upper[#short-title]],
          align(right)[#active-section-title()],
        )
        #v(-6pt)
        #line(length: 100%, stroke: 0.5pt + ef-border)
      ]
    },
    footer: context {
      if counter(page).get().first() > 1 [
        #line(length: 100%, stroke: 0.5pt + ef-border)
        #v(-4pt)
        #set text(size: 7.5pt, fill: ef-muted)
        #grid(
          columns: (1fr, auto),
          align(left)[#edition · Verified Snapshot `0b1518c` (2026-11-28)],
          align(right)[#text(fill: ef-teal, weight: "bold")[Page #counter(page).display() of #counter(page).final().first()]],
        )
      ]
    },
  )

  show heading.where(level: 1): it => {
    set text(size: 16pt, weight: "bold", fill: ef-teal)
    block(above: 0pt, below: 10pt, breakable: false)[
      #it
      #v(-4pt)
      #line(length: 100%, stroke: 1.2pt + ef-teal)
    ]
  }

  show heading.where(level: 2): it => {
    set text(size: 11.8pt, weight: "bold", fill: ef-ink)
    block(above: 13pt, below: 5pt, sticky: true)[#it]
  }

  show heading.where(level: 3): it => {
    set text(size: 10pt, weight: "bold", fill: ef-sage-ink)
    block(above: 9pt, below: 4pt, sticky: true)[#it]
  }

  show raw.where(block: false): it => box(
    fill: ef-surface,
    inset: (x: 3pt, y: 0pt),
    outset: (y: 1.8pt),
    radius: 2pt,
    stroke: 0.4pt + ef-border,
    text(font: ("JetBrainsMono NF", "Menlo", "Courier New"), size: 8.2pt, fill: ef-teal, it),
  )

  show raw.where(block: true): it => block(
    width: 100%,
    fill: ef-surface,
    inset: 8pt,
    radius: 3pt,
    stroke: (left: 2.5pt + ef-teal, rest: 0.5pt + ef-border),
    breakable: true,
    text(font: ("JetBrainsMono NF", "Menlo", "Courier New"), size: 7.8pt, fill: ef-ink, it),
  )

  show link: it => text(fill: ef-teal, it)

  set table(
    stroke: (x, y) => (
      top: if y == 0 { 1pt + ef-teal } else if y == 1 { 0.8pt + ef-teal } else { 0.4pt + ef-border },
      bottom: 0.4pt + ef-border,
      left: none,
      right: none,
    ),
    inset: (x: 5pt, y: 4.5pt),
    fill: (_, y) => if y == 0 { ef-surface } else if calc.odd(y) { white } else { rgb("#FAFBFB") },
  )

  body
}

#let cover-page(
  badge: "ENTERPRISE ARCHITECTURE REFERENCE",
  title: "EventFlow",
  subtitle: "Software Architecture & System Design Handbook",
  tagline: "A comprehensive engineering reference for a multi-tenant institutional event management platform.",
  edition: "Project Evaluation Edition · Version 1.0",
  hero-diagram: none,
  metadata-rows: (),
) = {
  page(margin: (top: 22mm, bottom: 20mm, left: 20mm, right: 20mm), header: none, footer: none)[
    #block(
      fill: ef-sage,
      inset: (x: 8pt, y: 4pt),
      radius: 3pt,
      text(size: 8pt, weight: "bold", fill: ef-sage-ink, tracking: 0.8pt)[#badge],
    )
    #v(10pt)
    #text(size: 30pt, weight: "bold", fill: ef-ink)[#title]
    #v(-4pt)
    #text(size: 19pt, weight: "semibold", fill: ef-teal)[#subtitle]
    #v(6pt)
    #text(size: 11pt, fill: ef-muted)[#tagline]
    #v(8pt)
    #line(length: 100%, stroke: 2pt + ef-teal)
    #v(14pt)

    #if hero-diagram != none [
      #align(center)[
        #box(
          stroke: 0.6pt + ef-border,
          radius: 4pt,
          inset: 8pt,
          fill: white,
          image(hero-diagram, width: 92%),
        )
      ]
      #v(12pt)
    ]

    #v(1fr)
    #block(
      width: 100%,
      fill: ef-surface,
      stroke: 0.6pt + ef-border,
      radius: 4pt,
      inset: 12pt,
    )[
      #text(size: 8.5pt, weight: "bold", fill: ef-teal)[DOCUMENT SNAPSHOT & REPOSITORY PROVENANCE]
      #v(5pt)
      #set text(size: 8.5pt)
      #table(
        columns: (34%, 66%),
        stroke: 0.4pt + ef-border,
        inset: (x: 6pt, y: 4pt),
        ..metadata-rows.flatten(),
      )
    ]
    #v(10pt)
    #grid(
      columns: (1fr, 1fr),
      text(size: 8.5pt, weight: "bold", fill: ef-ink)[Prepared by Team EventFlow · #edition],
      align(right)[#text(size: 8.5pt, fill: ef-muted)[Generated deterministically from source repository]],
    )
  ]
}

#let chapter-start(num, title, subtitle) = {
  pagebreak(weak: true)
  text(size: 8.5pt, weight: "bold", fill: ef-teal, tracking: 1pt)[CHAPTER #num]
  v(-4pt)
  heading(level: 1)[#num. #title]
  if subtitle != "" {
    text(size: 9.8pt, style: "italic", fill: ef-muted)[#subtitle]
    v(6pt)
  }
}

#let callout(title, kind: "info", body) = {
  let (bg, brd) = if kind == "frozen" {
    (ef-frozen-bg, ef-frozen-border)
  } else if kind == "security" {
    (ef-sec-bg, ef-sec-border)
  } else if kind == "warn" {
    (ef-warn-bg, ef-warn-border)
  } else {
    (ef-surface, ef-teal)
  }
  block(
    width: 100%,
    fill: bg,
    stroke: (left: 3pt + brd, rest: 0.5pt + ef-border),
    radius: 3pt,
    inset: 9pt,
    breakable: true,
  )[
    #text(size: 9pt, weight: "bold", fill: brd)[#title]
    #v(2pt)
    #set text(size: 9pt)
    #body
  ]
}

#let diag-figure(img-path, fig-num, title, scope: "Current implementation", status: "Implemented", evidence: "", width: 98%, max-height: 155mm) = {
  figure(
    block(
      width: 100%,
      stroke: 0.6pt + ef-border,
      radius: 4pt,
      fill: white,
      inset: 6pt,
      breakable: false,
    )[
      #align(center)[#image(img-path, width: width, height: max-height, fit: "contain")]
      #v(3pt)
      #line(length: 100%, stroke: 0.4pt + ef-border)
      #v(2pt)
      #align(left)[
        #set text(size: 7.4pt, fill: ef-muted)
        *Scope:* #scope #h(8pt) | #h(8pt) *Status:* #status \
        *Source Evidence:* #evidence
      ]
    ],
    caption: if fig-num == "" { [#title] } else { [#fig-num — #title] },
    kind: image,
  )
}

#let landscape-erd(img-path, fig-num, title, scope: "As-built Prisma Schema", status: "Active PostgreSQL Tables", evidence: "packages/db/prisma/schema.prisma") = {
  page(flipped: true, margin: (top: 18mm, bottom: 16mm, left: 15mm, right: 15mm))[
    #diag-figure(img-path, fig-num, title, scope: scope, status: status, evidence: evidence, width: 98%, max-height: 138mm)
  ]
}

#let portrait-erd(img-path, fig-num, title, scope: "As-built Prisma Schema", status: "Active PostgreSQL Tables", evidence: "packages/db/prisma/schema.prisma") = {
  page(flipped: false, margin: (top: 18mm, bottom: 16mm, left: 15mm, right: 15mm))[
    #diag-figure(img-path, fig-num, title, scope: scope, status: status, evidence: evidence, width: 98%, max-height: 215mm)
  ]
}

#let adr-box(id, title, status, ctx, decision, alternatives, consequences, evidence) = {
  block(
    width: 100%,
    stroke: 0.6pt + ef-border,
    radius: 4pt,
    inset: 9pt,
    fill: white,
    breakable: true,
  )[
    #grid(
      columns: (1fr, auto),
      text(size: 10.2pt, weight: "bold", fill: ef-teal)[#id: #title],
      box(fill: ef-sage, inset: (x: 6pt, y: 2pt), radius: 2pt, text(size: 7.8pt, weight: "bold", fill: ef-sage-ink)[#status]),
    )
    #v(4pt)
    #line(length: 100%, stroke: 0.5pt + ef-border)
    #v(4pt)
    #set text(size: 8.8pt)
    *Context:* #ctx \
    *Decision:* #decision \
    *Alternatives Considered:* #alternatives \
    *Consequences & Trade-offs:* #consequences \
    *Source Evidence:* `#evidence`
  ]
  v(6pt)
}
