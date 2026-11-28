#!/usr/bin/env python3
"""
Deterministic Publication-Grade SVG Generator for:
  - UML Sequence Diagrams (diagrams/sequence/*.seq.json -> *.svg)
  - Formal Yourdon-DeMarco DFDs (diagrams/data-flow/*.dfd.json -> *.svg)

Semantic Palette (Handbook Standard):
  Typography: #171717 | Neutral Surface: #F5F5F5 | Connector: #64748B
  Frontend:   #E8EEF6 (border #315A91)
  Backend:    #E7F1EA (border #176B63)
  Database:   #F4EBD9 (border #9A680C)
  External:   #EEEEEE (border #475569)
  Frozen AI:  #F0EEF5 (border #6B5B95, dashed)
  Security:   #F8E7E7 (border #B91C1C)
"""
import json
import os
import html
import textwrap

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
SEQ_DIR = os.path.join(REPO_ROOT, "docs/engineering-handbook/diagrams/sequence")
DFD_DIR = os.path.join(REPO_ROOT, "docs/engineering-handbook/diagrams/data-flow")
os.makedirs(SEQ_DIR, exist_ok=True)
os.makedirs(DFD_DIR, exist_ok=True)

KINDS = {
    "frontend": ("#E8EEF6", "#315A91", False),
    "backend": ("#E7F1EA", "#176B63", False),
    "database": ("#F4EBD9", "#9A680C", False),
    "external": ("#EEEEEE", "#475569", False),
    "ai": ("#F0EEF5", "#6B5B95", True),
    "security": ("#F8E7E7", "#B91C1C", False),
    "neutral": ("#F5F5F5", "#475569", False),
}


def render_sequence(spec, out_svg):
    participants = spec["participants"]
    steps = spec["steps"]
    frames = spec.get("frames", [])

    n = len(participants)
    col_w = 175 if n <= 5 else (155 if n <= 6 else 138)
    margin_x = 36
    width = margin_x * 2 + col_w * n
    header_y = 58
    header_h = 52
    step_start_y = header_y + header_h + 26
    row_h = 46

    total_rows = len(steps)
    height = step_start_y + total_rows * row_h + 70

    centers = {p["id"]: margin_x + col_w * i + col_w / 2 for i, p in enumerate(participants)}

    svg = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" font-family="Helvetica, Arial, sans-serif">',
        '<defs>',
        '<marker id="arrow-solid" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#475569"/></marker>',
        '<marker id="arrow-ret" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 1 2 L 9 5 L 1 8" fill="none" stroke="#64748B" stroke-width="1.5"/></marker>',
        '<marker id="arrow-sec" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#B91C1C"/></marker>',
        '</defs>',
        f'<rect width="{width}" height="{height}" fill="#FFFFFF"/>',
        f'<text x="{width/2}" y="24" text-anchor="middle" font-size="13.5" font-weight="700" fill="#171717">{html.escape(spec["title"])}</text>',
        f'<text x="{width/2}" y="41" text-anchor="middle" font-size="9.5" fill="#64748B">{html.escape(spec["subtitle"])}</text>',
    ]

    # Optional grouping frames (e.g., transaction / alt / RLS)
    for fr in frames:
        fx = min(centers[fr["from"]], centers[fr["to"]]) - col_w * 0.42
        fx2 = max(centers[fr["from"]], centers[fr["to"]]) + col_w * 0.42
        fy = step_start_y + fr["startIdx"] * row_h - 14
        fy2 = step_start_y + (fr["endIdx"] + 1) * row_h - 6
        fkind = KINDS.get(fr.get("kind", "neutral"), KINDS["neutral"])
        dash = ' stroke-dasharray="5,3"' if fkind[2] or fr.get("dashed") else ""
        svg.append(f'<rect x="{fx:.1f}" y="{fy:.1f}" width="{fx2-fx:.1f}" height="{fy2-fy:.1f}" rx="4" fill="{fkind[0]}" fill-opacity="0.32" stroke="{fkind[1]}" stroke-width="1.1"{dash}/>')
        badge_w = max(90, len(fr["label"]) * 5.8 + 16)
        svg.append(f'<rect x="{fx:.1f}" y="{fy:.1f}" width="{badge_w:.1f}" height="16" rx="2" fill="{fkind[1]}"/>')
        svg.append(f'<text x="{fx+6:.1f}" y="{fy+11.5:.1f}" font-size="8.2" font-weight="700" fill="#FFFFFF">{html.escape(fr["label"])}</text>')

    # Lifelines
    foot_y = height - 42
    for p in participants:
        cx = centers[p["id"]]
        bg, brd, dashed = KINDS.get(p.get("kind", "neutral"), KINDS["neutral"])
        bw = col_w - 22
        bx = cx - bw / 2
        dash_attr = ' stroke-dasharray="5,3"' if dashed else ""
        svg.append(f'<line x1="{cx:.1f}" y1="{header_y+header_h}" x2="{cx:.1f}" y2="{foot_y}" stroke="#CBD5E1" stroke-width="1.2" stroke-dasharray="5,4"/>')
        # Header box
        svg.append(f'<rect x="{bx:.1f}" y="{header_y}" width="{bw:.1f}" height="{header_h}" rx="5" fill="{bg}" stroke="{brd}" stroke-width="1.4"{dash_attr}/>')
        title_lines = textwrap.wrap(p["label"], width=20)[:2]
        if len(title_lines) == 1:
            svg.append(f'<text x="{cx:.1f}" y="{header_y+23}" text-anchor="middle" font-size="9.8" font-weight="700" fill="#171717">{html.escape(title_lines[0])}</text>')
        else:
            svg.append(f'<text x="{cx:.1f}" y="{header_y+18}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#171717">{html.escape(title_lines[0])}</text>')
            svg.append(f'<text x="{cx:.1f}" y="{header_y+30}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#171717">{html.escape(title_lines[1])}</text>')
        svg.append(f'<text x="{cx:.1f}" y="{header_y+43}" text-anchor="middle" font-size="7.8" fill="#475569">{html.escape(p.get("role", ""))}</text>')

        # Footer pill
        svg.append(f'<rect x="{bx+14:.1f}" y="{foot_y}" width="{bw-28:.1f}" height="22" rx="4" fill="{bg}" stroke="{brd}" stroke-width="1"{dash_attr}/>')
        svg.append(f'<text x="{cx:.1f}" y="{foot_y+14}" text-anchor="middle" font-size="8" font-weight="600" fill="#171717">{html.escape(p["label"][:20])}</text>')

    # Steps / Messages
    for idx, st in enumerate(steps):
        y = step_start_y + idx * row_h + 18
        x1 = centers[st["from"]]
        x2 = centers[st["to"]]
        is_ret = st.get("type") == "return"
        is_sec = st.get("type") == "security"
        stroke = "#B91C1C" if is_sec else ("#64748B" if is_ret else "#475569")
        dash = ' stroke-dasharray="5,3"' if is_ret else ""
        marker = "url(#arrow-sec)" if is_sec else ("url(#arrow-ret)" if is_ret else "url(#arrow-solid)")
        label = f"{idx+1}. {st['label']}"

        if x1 == x2:
            # Self-call loop
            lx = x1 + 36
            svg.append(f'<path d="M {x1:.1f} {y-7} L {lx:.1f} {y-7} L {lx:.1f} {y+7} L {x1+2:.1f} {y+7}" fill="none" stroke="{stroke}" stroke-width="1.3"{dash} marker-end="{marker}"/>')
            lines = textwrap.wrap(label, width=36)[:3]
            for li, ln in enumerate(lines):
                tw = len(ln) * 4.7 + 8
                svg.append(f'<rect x="{lx+5:.1f}" y="{y-12+li*10.5:.1f}" width="{tw:.1f}" height="10.5" rx="2" fill="#FFFFFF" fill-opacity="0.94"/>')
                svg.append(f'<text x="{lx+8:.1f}" y="{y-3.5+li*10.5:.1f}" font-size="8" font-weight="600" fill="{stroke if is_sec else "#171717"}">{html.escape(ln)}</text>')
        else:
            dx = 4 if x2 > x1 else -4
            svg.append(f'<line x1="{x1:.1f}" y1="{y}" x2="{x2-dx:.1f}" y2="{y}" stroke="{stroke}" stroke-width="1.35"{dash} marker-end="{marker}"/>')
            mid = (x1 + x2) / 2
            span = abs(x2 - x1)
            wrap_w = max(28, int(span / 4.4))
            lines = textwrap.wrap(label, width=wrap_w)[:3]
            top_text_y = y - (24 if len(lines) == 3 else (15 if len(lines) == 2 else 6))
            for li, ln in enumerate(lines):
                tw = len(ln) * 4.7 + 8
                ty = top_text_y + li * 10.5
                svg.append(f'<rect x="{mid - tw/2:.1f}" y="{ty - 9:.1f}" width="{tw:.1f}" height="10.5" rx="2" fill="#FFFFFF" fill-opacity="0.92"/>')
                svg.append(f'<text x="{mid:.1f}" y="{ty:.1f}" text-anchor="middle" font-size="8.1" font-weight="600" fill="{stroke if is_sec else "#171717"}">{html.escape(ln)}</text>')

    svg.append('</svg>')
    with open(out_svg, "w", encoding="utf-8") as f:
        f.write("\n".join(svg))


def render_dfd(spec, out_svg):
    w = spec.get("width", 960)
    h = spec.get("height", 560)
    nodes = {n["id"]: n for n in spec["nodes"]}
    flows = spec["flows"]

    svg = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" font-family="Helvetica, Arial, sans-serif">',
        '<defs><marker id="dfd-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#475569"/></marker></defs>',
        f'<rect width="{w}" height="{h}" fill="#FFFFFF"/>',
        f'<text x="{w/2}" y="24" text-anchor="middle" font-size="13.5" font-weight="700" fill="#171717">{html.escape(spec["title"])}</text>',
        f'<text x="{w/2}" y="41" text-anchor="middle" font-size="9.5" fill="#64748B">{html.escape(spec["subtitle"])}</text>',
    ]

    # Optional system/frozen boundary rectangle
    if "boundary" in spec:
        b = spec["boundary"]
        bkind = KINDS.get(b.get("kind", "neutral"), KINDS["neutral"])
        svg.append(f'<rect x="{b["x"]}" y="{b["y"]}" width="{b["w"]}" height="{b["h"]}" rx="8" fill="{bkind[0]}" fill-opacity="0.24" stroke="{bkind[1]}" stroke-width="1.3" stroke-dasharray="6,3"/>')
        svg.append(f'<text x="{b["x"]+12}" y="{b["y"]+17}" font-size="9.5" font-weight="700" fill="{bkind[1]}">{html.escape(b["label"])}</text>')

    # Draw flows first so node shapes sit crisply over endpoints, then draw flow text halos last
    flow_labels = []
    for fl in flows:
        src = nodes[fl["from"]]
        dst = nodes[fl["to"]]
        x1, y1 = src["x"], src["y"]
        x2, y2 = dst["x"], dst["y"]

        # Shorten endpoint cleanly based on node half-width/height
        dx, dy = x2 - x1, y2 - y1
        dist = max(1.0, (dx*dx + dy*dy) ** 0.5)
        ux, uy = dx / dist, dy / dist

        def pad_for(nd):
            t = nd["shape"]
            if t == "process":
                return 44
            if t == "store":
                return 72 if abs(ux) > abs(uy) else 26
            return 64 if abs(ux) > abs(uy) else 28

        sx = x1 + ux * pad_for(src)
        sy = y1 + uy * pad_for(src)
        ex = x2 - ux * pad_for(dst)
        ey = y2 - uy * pad_for(dst)

        curve = fl.get("curve", 0)
        mx = (sx + ex) / 2 - uy * curve
        my = (sy + ey) / 2 + ux * curve
        dash = ' stroke-dasharray="5,3"' if fl.get("dashed") else ""
        if curve == 0:
            svg.append(f'<line x1="{sx:.1f}" y1="{sy:.1f}" x2="{ex:.1f}" y2="{ey:.1f}" stroke="#64748B" stroke-width="1.3"{dash} marker-end="url(#dfd-arrow)"/>')
            lx, ly = (sx + ex) / 2, (sy + ey) / 2
        else:
            svg.append(f'<path d="M {sx:.1f} {sy:.1f} Q {mx:.1f} {my:.1f} {ex:.1f} {ey:.1f}" fill="none" stroke="#64748B" stroke-width="1.3"{dash} marker-end="url(#dfd-arrow)"/>')
            lx, ly = 0.25*sx + 0.5*mx + 0.25*ex, 0.25*sy + 0.5*my + 0.25*ey

        lx += fl.get("labelDx", 0)
        ly += fl.get("labelDy", 0)
        flow_labels.append((lx, ly, fl["label"]))

    # Draw Nodes
    for nd in spec["nodes"]:
        x, y = nd["x"], nd["y"]
        shp = nd["shape"]
        bg, brd, dashed = KINDS.get(nd.get("kind", "neutral"), KINDS["neutral"])
        dash = ' stroke-dasharray="5,3"' if dashed else ""
        if shp == "entity":
            nw, nh = 128, 48
            svg.append(f'<rect x="{x-nw/2}" y="{y-nh/2}" width="{nw}" height="{nh}" rx="2" fill="{bg}" stroke="{brd}" stroke-width="1.5"{dash}/>')
            lines = textwrap.wrap(nd["label"], 18)[:2]
            for i, ln in enumerate(lines):
                svg.append(f'<text x="{x}" y="{y - (4 if len(lines)==2 else -4) + i*12}" text-anchor="middle" font-size="9.2" font-weight="700" fill="#171717">{html.escape(ln)}</text>')
        elif shp == "process":
            r = 42
            svg.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{bg}" stroke="{brd}" stroke-width="1.5"{dash}/>')
            svg.append(f'<text x="{x}" y="{y-16}" text-anchor="middle" font-size="8.2" font-weight="700" fill="{brd}">{html.escape(nd.get("code",""))}</text>')
            svg.append(f'<line x1="{x-28}" y1="{y-12}" x2="{x+28}" y2="{y-12}" stroke="{brd}" stroke-width="0.8"/>')
            lines = textwrap.wrap(nd["label"], 14)[:3]
            for i, ln in enumerate(lines):
                svg.append(f'<text x="{x}" y="{y + 1 + i*11}" text-anchor="middle" font-size="8.6" font-weight="600" fill="#171717">{html.escape(ln)}</text>')
        elif shp == "store":
            nw, nh = 144, 42
            svg.append(f'<rect x="{x-nw/2}" y="{y-nh/2}" width="{nw}" height="{nh}" fill="{bg}" stroke="none"/>')
            svg.append(f'<line x1="{x-nw/2}" y1="{y-nh/2}" x2="{x+nw/2}" y2="{y-nh/2}" stroke="{brd}" stroke-width="1.5"{dash}/>')
            svg.append(f'<line x1="{x-nw/2}" y1="{y+nh/2}" x2="{x+nw/2}" y2="{y+nh/2}" stroke="{brd}" stroke-width="1.5"{dash}/>')
            svg.append(f'<line x1="{x-nw/2}" y1="{y-nh/2}" x2="{x-nw/2}" y2="{y+nh/2}" stroke="{brd}" stroke-width="1.5"{dash}/>')
            svg.append(f'<line x1="{x-nw/2+28}" y1="{y-nh/2}" x2="{x-nw/2+28}" y2="{y+nh/2}" stroke="{brd}" stroke-width="1.2"{dash}/>')
            svg.append(f'<text x="{x-nw/2+14}" y="{y+3.5}" text-anchor="middle" font-size="8.5" font-weight="700" fill="{brd}">{html.escape(nd.get("code",""))}</text>')
            lines = textwrap.wrap(nd["label"], 17)[:2]
            for i, ln in enumerate(lines):
                svg.append(f'<text x="{x+14}" y="{y - (3 if len(lines)==2 else -4) + i*11}" text-anchor="middle" font-size="8.5" font-weight="600" fill="#171717">{html.escape(ln)}</text>')

    # Flow labels with crisp white pill halo
    for lx, ly, lbl in flow_labels:
        lines = textwrap.wrap(lbl, 22)[:2]
        max_len = max(len(l) for l in lines)
        bw = max_len * 4.7 + 8
        bh = len(lines) * 11 + 3
        svg.append(f'<rect x="{lx - bw/2:.1f}" y="{ly - bh/2:.1f}" width="{bw:.1f}" height="{bh:.1f}" rx="2" fill="#FFFFFF" fill-opacity="0.93" stroke="#E2E8F0" stroke-width="0.6"/>')
        for i, ln in enumerate(lines):
            ty = ly - bh/2 + 10 + i*11
            svg.append(f'<text x="{lx:.1f}" y="{ty:.1f}" text-anchor="middle" font-size="8" font-weight="600" fill="#171717">{html.escape(ln)}</text>')

    # Legend
    ly = h - 18
    svg.append(f'<text x="20" y="{ly}" font-size="8" fill="#64748B">Yourdon-DeMarco DFD Notation:  [Square] External Entity   (Circle) Process   [D# | Open Bar] Data Store   ---&gt; Labeled Data Flow</text>')
    svg.append('</svg>')
    with open(out_svg, "w", encoding="utf-8") as f:
        f.write("\n".join(svg))


SEQUENCES = [
    ("seq_01_register_verify_email", {
        "title": "Figure 11.1 — Account Registration & Email Verification Sequence",
        "subtitle": "Source: auth.routes.ts, auth.service.ts, notification/Resend HTTP API",
        "participants": [
            {"id": "usr", "label": "Browser / User", "role": "Client", "kind": "frontend"},
            {"id": "web", "label": "Next.js Proxy", "role": "Same-Origin /api", "kind": "frontend"},
            {"id": "api", "label": "auth.routes.ts", "role": "Express Router", "kind": "backend"},
            {"id": "svc", "label": "AuthService", "role": "Domain Logic", "kind": "backend"},
            {"id": "db",  "label": "PostgreSQL", "role": "eventflow_auth", "kind": "database"},
            {"id": "mail","label": "Resend API", "role": "External HTTPS", "kind": "external"},
        ],
        "frames": [
            {"label": "Rate Limit & Origin Guard", "from": "api", "to": "svc", "startIdx": 1, "endIdx": 2, "kind": "security"},
            {"label": "Tx: User + Token Create", "from": "svc", "to": "db", "startIdx": 4, "endIdx": 6, "kind": "database"},
        ],
        "steps": [
            {"from": "usr", "to": "web", "label": "Submit fullName, email, password (/register)"},
            {"from": "web", "to": "api", "label": "POST /api/auth/register + Origin header"},
            {"from": "api", "to": "svc", "label": "RegisterInputSchema.parse + IP rate limit (15/min)"},
            {"from": "svc", "to": "svc", "label": "Hash password via crypto.scrypt (16B salt, N=16384)"},
            {"from": "svc", "to": "db",  "label": "Check existing email + INSERT users (PENDING_VERIFICATION)"},
            {"from": "svc", "to": "db",  "label": "INSERT verification_tokens (SHA-256 OTP/token, 15m TTL)"},
            {"from": "svc", "to": "db",  "label": "INSERT audit_logs (account.registered)"},
            {"from": "svc", "to": "mail","label": "POST https://api.resend.com/emails (verification link/OTP)"},
            {"from": "svc", "to": "usr", "label": "201 Created { onboardingRequired: true } + session_token cookie", "type": "return"},
            {"from": "usr", "to": "svc", "label": "POST /api/auth/otp/verify (code, purpose=EMAIL_VERIFICATION)"},
            {"from": "svc", "to": "db",  "label": "Verify token hash, mark emailVerifiedAt & AccountStatus.ACTIVE"},
            {"from": "svc", "to": "usr", "label": "200 OK { verified: true }", "type": "return"},
        ],
    }),
    ("seq_02_password_login_session", {
        "title": "Figure 11.2 — Email/Password Authentication & Session Establishment",
        "subtitle": "Source: auth.routes.ts, auth.service.ts, identity.resolver.ts",
        "participants": [
            {"id": "usr", "label": "Browser", "role": "HTTPS Client", "kind": "frontend"},
            {"id": "api", "label": "auth.routes.ts", "role": "Rate Limit 30/m", "kind": "backend"},
            {"id": "svc", "label": "AuthService", "role": "scrypt + timingSafe", "kind": "backend"},
            {"id": "db",  "label": "PostgreSQL", "role": "withApplicationRole", "kind": "database"},
        ],
        "frames": [
            {"label": "Authentication Bootstrap (No Tenant Context Yet)", "from": "svc", "to": "db", "startIdx": 2, "endIdx": 6, "kind": "database"},
        ],
        "steps": [
            {"from": "usr", "to": "api", "label": "POST /api/auth/login { email, password } + Origin"},
            {"from": "api", "to": "svc", "label": "requireTrustedMutationOrigin + LoginInputSchema.parse"},
            {"from": "svc", "to": "db",  "label": "SELECT users WHERE lower(email) = $1 AND deleted_at IS NULL"},
            {"from": "svc", "to": "svc", "label": "Verify scrypt hash via crypto.timingSafeEqual"},
            {"from": "svc", "to": "db",  "label": "WITH user context: query active UniversityMemberships"},
            {"from": "svc", "to": "db",  "label": "INSERT user_sessions (SHA-256(rawToken), activeMembershipId)"},
            {"from": "svc", "to": "db",  "label": "INSERT audit_logs (auth.login.password)"},
            {"from": "api", "to": "usr", "label": "Set-Cookie: session_token=<raw>; HttpOnly; SameSite=Lax; Secure", "type": "return"},
            {"from": "usr", "to": "api", "label": "GET /api/auth/me (first-party cookie via /api rewrite)"},
            {"from": "api", "to": "usr", "label": "200 OK { user, principal | onboardingState }", "type": "return"},
        ],
    }),
    ("seq_03_google_oauth_oidc", {
        "title": "Figure 11.3 — Google OAuth 2.0 + OIDC Authorization Code & PKCE Flow",
        "subtitle": "Source: google-oauth.service.ts, auth.routes.ts (Verified with google-auth-library v11.3)",
        "participants": [
            {"id": "usr", "label": "Browser", "role": "User Agent", "kind": "frontend"},
            {"id": "web", "label": "Vercel /api Proxy", "role": "eventflow-web", "kind": "frontend"},
            {"id": "api", "label": "Express Auth", "role": "google-oauth.svc", "kind": "backend"},
            {"id": "db",  "label": "PostgreSQL", "role": "oauth_transactions", "kind": "database"},
            {"id": "goo", "label": "Google OIDC", "role": "accounts.google.com", "kind": "external"},
        ],
        "frames": [
            {"label": "PKCE S256 + State + Nonce Bind", "from": "api", "to": "db", "startIdx": 1, "endIdx": 2, "kind": "security"},
            {"label": "Verify & Replay-Guard Exchange", "from": "api", "to": "goo", "startIdx": 5, "endIdx": 8, "kind": "security"},
        ],
        "steps": [
            {"from": "usr", "to": "web", "label": "Click Continue with Google -> GET /api/v1/auth/google?purpose=signin"},
            {"from": "api", "to": "api", "label": "Generate 32B PKCE code_verifier (S256), state, nonce, txToken"},
            {"from": "api", "to": "db",  "label": "INSERT oauth_transactions (SHA-256 hashes, 10m TTL)"},
            {"from": "api", "to": "usr", "label": "302 Redirect -> Google Auth + Set-Cookie ef_oauth_tx (HttpOnly)", "type": "return"},
            {"from": "usr", "to": "goo", "label": "Authenticate & grant openid email profile consent"},
            {"from": "goo", "to": "web", "label": "302 Callback -> /api/v1/auth/google/callback?code=...&state=..."},
            {"from": "api", "to": "db",  "label": "Atomic consume oauth_transactions (blocks replay / CSRF)"},
            {"from": "api", "to": "goo", "label": "OAuth2Client.getToken({ code, codeVerifier }) (10s timeout)"},
            {"from": "api", "to": "api", "label": "verifyIdToken(): check iss, aud, exp/iat(60s skew), nonce, email_verified"},
            {"from": "api", "to": "db",  "label": "Lookup external_auth_identities (sub) or link existing email"},
            {"from": "api", "to": "usr", "label": "302 -> /auth/callback?next=/dashboard (or /auth/link-google if pw exists)", "type": "return"},
        ],
    }),
    ("seq_04_institution_onboarding", {
        "title": "Figure 12.2 — Institutional Application, Review & Atomic Workspace Provisioning",
        "subtitle": "Source: institution-application.routes.ts, institution-application.service.ts",
        "participants": [
            {"id": "app", "label": "Applicant Admin", "role": "Authenticated User", "kind": "frontend"},
            {"id": "api", "label": "Onboarding API", "role": "Expr Routes", "kind": "backend"},
            {"id": "svc", "label": "InstitutionAppSvc", "role": "Domain Service", "kind": "backend"},
            {"id": "rev", "label": "Platform Reviewer", "role": "isSuperadmin: true", "kind": "security"},
            {"id": "db",  "label": "PostgreSQL", "role": "Atomic Tx + RLS", "kind": "database"},
        ],
        "frames": [
            {"label": "T3 Two-Step Review Confirmation", "from": "rev", "to": "db", "startIdx": 3, "endIdx": 5, "kind": "security"},
            {"label": "Atomic Provisioning Transaction", "from": "svc", "to": "db", "startIdx": 7, "endIdx": 10, "kind": "database"},
        ],
        "steps": [
            {"from": "app", "to": "api", "label": "PUT /api/institution-applications/draft (persist wizard state)"},
            {"from": "app", "to": "svc", "label": "POST /api/institution-applications (check slug/domain uniqueness)"},
            {"from": "svc", "to": "db",  "label": "INSERT institution_applications (status=SUBMITTED, reservedUnivId)"},
            {"from": "rev", "to": "svc", "label": "POST .../review/preview -> issues 64-hex confirmationToken (5m TTL)"},
            {"from": "rev", "to": "svc", "label": "POST .../review/confirm (blocks applicantId === reviewerId!)"},
            {"from": "svc", "to": "db",  "label": "Consume idempotency key, mark VERIFIED + authorityVerifiedAt"},
            {"from": "app", "to": "api", "label": "POST /api/institution-applications/:id/provision"},
            {"from": "svc", "to": "db",  "label": "CREATE universities (status=ACTIVE) using reservedUniversityId"},
            {"from": "svc", "to": "db",  "label": "CREATE 9 system roles + 44 RolePermission links"},
            {"from": "svc", "to": "db",  "label": "CREATE university_membership (UNIVERSITY_ADMIN) + link activeMembershipId"},
            {"from": "api", "to": "app", "label": "201 Provisioned { universityId } -> Launch /institution setup", "type": "return"},
        ],
    }),
    ("seq_05_tenant_request_lifecycle", {
        "title": "Figure 7.2 — Authenticated API Request & PostgreSQL RLS Execution Pipeline",
        "subtitle": "Source: non-ai-server.ts, http-origin.ts, identity.resolver.ts, policy-engine.ts, packages/db/src/rls.ts",
        "participants": [
            {"id": "cli", "label": "Browser / Web", "role": "Client Cookie", "kind": "frontend"},
            {"id": "mw",  "label": "Express Pipeline", "role": "CORS + Origin + ID", "kind": "backend"},
            {"id": "id",  "label": "IdentityResolver", "role": "SessionPrincipal", "kind": "backend"},
            {"id": "pol", "label": "PolicyEngine", "role": "8-Step Guard", "kind": "security"},
            {"id": "rls", "label": "withTenantContext", "role": "Prisma $transaction", "kind": "database"},
        ],
        "frames": [
            {"label": "Transaction-Local RLS Sandbox", "from": "rls", "to": "rls", "startIdx": 5, "endIdx": 8, "kind": "database"},
        ],
        "steps": [
            {"from": "cli", "to": "mw",  "label": "POST /api/events (Cookie: session_token, Header: Origin)"},
            {"from": "mw",  "to": "mw",  "label": "Assign x-correlation-id + requireTrustedMutationOrigin()"},
            {"from": "mw",  "to": "id",  "label": "SHA-256(session_token) -> resolve SessionPrincipal & grants"},
            {"from": "id",  "to": "pol", "label": "PolicyEngine.evaluate(principal, perm, scope, state, riskTier)"},
            {"from": "pol", "to": "rls", "label": "Authorized -> invoke EventService inside withTenantContext()"},
            {"from": "rls", "to": "rls", "label": "BEGIN; SET LOCAL ROLE eventflow_app"},
            {"from": "rls", "to": "rls", "label": "SELECT set_config('app.university_id', $1, true)"},
            {"from": "rls", "to": "rls", "label": "Execute tenant-scoped SQL (PG evaluates USING policy)"},
            {"from": "rls", "to": "mw",  "label": "COMMIT (SET LOCAL auto-clears before pool reuse)", "type": "return"},
            {"from": "mw",  "to": "cli", "label": "201 Created JSON + X-Correlation-Id", "type": "return"},
        ],
    }),
    ("seq_06_proposal_governance_approval", {
        "title": "Figure 16.2 — Event Proposal Submission & Multi-Stage Approval Decision Flow",
        "subtitle": "Source: proposal.service.ts, governance.service.ts, state-machines.ts",
        "participants": [
            {"id": "org", "label": "Organizer", "role": "Event Owner", "kind": "frontend"},
            {"id": "prp", "label": "ProposalService", "role": "Mod 03", "kind": "backend"},
            {"id": "gov", "label": "GovernanceService", "role": "Mod 04", "kind": "backend"},
            {"id": "apr", "label": "HOD / Admin", "role": "Independent Approver", "kind": "security"},
            {"id": "db",  "label": "PostgreSQL", "role": "State + Audit + Outbox", "kind": "database"},
        ],
        "steps": [
            {"from": "org", "to": "prp", "label": "POST /api/proposals (create DRAFT ProposalVersion v1)"},
            {"from": "org", "to": "prp", "label": "POST /api/proposals/:id/submit"},
            {"from": "prp", "to": "gov", "label": "Match ApprovalPolicy (EVENT_PROPOSAL + amount threshold)"},
            {"from": "gov", "to": "db",  "label": "Create ApprovalRequest (IN_REVIEW) + ordered ApprovalRequestSteps"},
            {"from": "gov", "to": "db",  "label": "Transition Event (DRAFT -> PROPOSED -> UNDER_REVIEW) + OutboxEvent"},
            {"from": "apr", "to": "gov", "label": "GET /api/approvals/inbox -> review submitted dossier"},
            {"from": "apr", "to": "gov", "label": "POST /api/approvals/steps/:stepId/decide { APPROVE, remarks }"},
            {"from": "gov", "to": "gov", "label": "Enforce SelfApprovalForbiddenError + role/delegation check", "type": "security"},
            {"from": "gov", "to": "db",  "label": "Record ApprovalDecision -> advance step or finalize APPROVED"},
            {"from": "gov", "to": "db",  "label": "Transition EventProposal & Event -> APPROVED + AuditLog"},
            {"from": "gov", "to": "apr", "label": "200 OK { requestStatus: APPROVED }", "type": "return"},
        ],
    }),
    ("seq_07_concurrent_registration_lock", {
        "title": "Figure 18.2 — Concurrent Registration Capacity Lock & Seat Allocation",
        "subtitle": "Source: registration.service.ts (PostgreSQL SELECT ... FOR UPDATE serialization)",
        "participants": [
            {"id": "sA",  "label": "Student A", "role": "Last Seat Request", "kind": "frontend"},
            {"id": "sB",  "label": "Student B", "role": "Concurrent Request", "kind": "frontend"},
            {"id": "reg", "label": "RegistrationSvc", "role": "Mod 08 Service", "kind": "backend"},
            {"id": "db",  "label": "PostgreSQL", "role": "Row-Lock + RLS", "kind": "database"},
        ],
        "frames": [
            {"label": "Pessimistic Event Row Lock Serialization", "from": "reg", "to": "db", "startIdx": 1, "endIdx": 8, "kind": "database"},
        ],
        "steps": [
            {"from": "sA",  "to": "reg", "label": "POST /api/events/:id/register (1 seat remaining)"},
            {"from": "sB",  "to": "reg", "label": "POST /api/events/:id/register (arrives concurrently)"},
            {"from": "reg", "to": "db",  "label": "Tx A: SELECT id FROM public.events WHERE id=$1 FOR UPDATE"},
            {"from": "reg", "to": "db",  "label": "Tx B: SELECT ... FOR UPDATE (blocks waiting on Tx A lock)", "type": "security"},
            {"from": "reg", "to": "db",  "label": "Tx A: Count CONFIRMED + PENDING_PAYMENT (cap=100, count=99)"},
            {"from": "reg", "to": "db",  "label": "Tx A: INSERT registration (CONFIRMED) + issue Ticket + COMMIT"},
            {"from": "reg", "to": "sA",  "label": "201 Created { status: CONFIRMED, ticket }", "type": "return"},
            {"from": "reg", "to": "db",  "label": "Tx B acquires lock: re-counts active registrations -> count=100!"},
            {"from": "reg", "to": "sB",  "label": "409 Conflict CAPACITY_FULL (prevents overselling) -> prompt Waitlist", "type": "security"},
        ],
    }),
    ("seq_08_qr_ticket_checkin", {
        "title": "Figure 19.2 — Signed QR Ticket Verification & Multi-Session Attendance Check-In",
        "subtitle": "Source: ticket.service.ts, attendance.service.ts, attendance.routes.ts",
        "participants": [
            {"id": "op",  "label": "Staff / Volunteer", "role": "Check-In Operator", "kind": "frontend"},
            {"id": "att", "label": "AttendanceService", "role": "Mod 08 Service", "kind": "backend"},
            {"id": "tkt", "label": "TicketService", "role": "HMAC-SHA256", "kind": "security"},
            {"id": "db",  "label": "PostgreSQL", "role": "tickets / attendance", "kind": "database"},
        ],
        "steps": [
            {"from": "op",  "to": "att", "label": "POST /api/events/:id/attendance/check-in { qrPayload, sessionId }"},
            {"from": "att", "to": "db",  "label": "assertAttendanceOperator(): Organizer, ClubAdmin, or CHECK_IN_OPERATOR"},
            {"from": "att", "to": "tkt", "label": "verifyQrPayload(): parse 8-part v1 payload + timingSafeEqual HMAC"},
            {"from": "tkt", "to": "att", "label": "Claims verified (ticketId, eventId, universityId, nonce)", "type": "return"},
            {"from": "att", "to": "db",  "label": "SELECT Ticket WHERE id & eventId & universityId match"},
            {"from": "att", "to": "db",  "label": "Check existing AttendanceRecord for (registrationId, sessionId)"},
            {"from": "att", "to": "db",  "label": "INSERT attendance_records (PRESENT, QR_SCAN) + Ticket -> USED (if general)"},
            {"from": "att", "to": "db",  "label": "INSERT audit_logs (attendance.checked_in)"},
            {"from": "att", "to": "op",  "label": "200 OK { checkedIn: true, participant, duplicate: false }", "type": "return"},
        ],
    }),
    ("seq_09_certificate_issue_verify", {
        "title": "Figure 20.2 — Certificate Generation & Unauthenticated Public Verification",
        "subtitle": "Source: certificate.service.ts, certificate-eligibility.service.ts, public.routes.ts",
        "participants": [
            {"id": "org", "label": "Organizer", "role": "Authenticated", "kind": "frontend"},
            {"id": "crt", "label": "CertificateService", "role": "Mod 12 + pdf-lib", "kind": "backend"},
            {"id": "fs",  "label": "StorageAdapter", "role": "Local Disk / .storage", "kind": "external"},
            {"id": "db",  "label": "PostgreSQL", "role": "withCertVerifyCtx", "kind": "database"},
            {"id": "pub", "label": "External Verifier", "role": "Unauthenticated", "kind": "frontend"},
        ],
        "steps": [
            {"from": "org", "to": "crt", "label": "POST /api/events/:id/certificates/issue { templateId }"},
            {"from": "crt", "to": "db",  "label": "Evaluate eligibility (min attendance ratio & registration status)"},
            {"from": "crt", "to": "crt", "label": "Render certificate PDF via pdf-lib with certificateNumber & URL"},
            {"from": "crt", "to": "fs",  "label": "Persist PDF bytes -> metadata File record"},
            {"from": "crt", "to": "db",  "label": "INSERT certificates (unique verificationToken, status=ISSUED)"},
            {"from": "crt", "to": "org", "label": "201 Created { issuedCount }", "type": "return"},
            {"from": "pub", "to": "crt", "label": "GET /api/public/certificates/verify/:credential"},
            {"from": "crt", "to": "db",  "label": "withCertificateVerificationContext(token): SET LOCAL app.certificate_verify_token"},
            {"from": "db",  "to": "crt", "label": "RLS permits single matching certificate row only", "type": "return"},
            {"from": "crt", "to": "pub", "label": "200 OK { valid, recipientName, eventTitle, institution }", "type": "return"},
        ],
    }),
    ("seq_10_ai_agent_frozen_sequence", {
        "title": "Figure 24.3 — [FROZEN] AgentRuntime Plan-and-Execute & T2/T3 Confirmation Flow",
        "subtitle": "Source: agent-runtime.ts, intent-router.ts, tool-registry.ts (EXCLUDED from Cloud Hosting via AI_ENABLED=false)",
        "participants": [
            {"id": "usr", "label": "Copilot UI [Frozen]", "role": "/chat SSE Client", "kind": "ai"},
            {"id": "rt",  "label": "AgentRuntime", "role": "45s Deadline Loop", "kind": "ai"},
            {"id": "ir",  "label": "IntentRouter & Ctx", "role": "FAST Model + Memory", "kind": "ai"},
            {"id": "llm", "label": "LlmGateway", "role": "Ollama/Gemini/OR", "kind": "ai"},
            {"id": "tr",  "label": "ToolRegistry+Policy", "role": "T0-T3 Enforcement", "kind": "security"},
            {"id": "db",  "label": "PostgreSQL", "role": "agent_runs / confs", "kind": "database"},
        ],
        "frames": [
            {"label": "FROZEN SUBSYSTEM (HTTP 404 in Production)", "from": "usr", "to": "llm", "startIdx": 0, "endIdx": 9, "kind": "ai"},
        ],
        "steps": [
            {"from": "usr", "to": "rt",  "label": "POST /api/conversations/:id/messages + SSE /stream"},
            {"from": "rt",  "to": "db",  "label": "Acquire conversation run lock + persist AgentRun (RUNNING)"},
            {"from": "rt",  "to": "ir",  "label": "IntentRouter classifies -> select Specialist + wrapUntrustedData"},
            {"from": "rt",  "to": "llm", "label": "Stream reasoning / toolCalls from REASONING provider"},
            {"from": "llm", "to": "rt",  "label": "Propose toolCall (e.g., publish_event, riskTier=T2)", "type": "return"},
            {"from": "rt",  "to": "tr",  "label": "Validate Zod input + PolicyEngine 8-step check + riskTier"},
            {"from": "tr",  "to": "db",  "label": "T2/T3: pause execution -> create AgentConfirmation (PENDING)", "type": "security"},
            {"from": "rt",  "to": "usr", "label": "SSE event: confirmation_required card (no mutation yet!)", "type": "return"},
            {"from": "usr", "to": "tr",  "label": "Human clicks Confirm -> POST /api/confirmations/:tok/decide"},
            {"from": "tr",  "to": "db",  "label": "Consume single-use token -> execute tool in withTenantContext()"},
        ],
    }),
]

DFDS = [
    ("dfd_00_system_context", {
        "title": "Figure 22.1 — DFD Level 0: EventFlow System Context Diagram",
        "subtitle": "Major external actors, external providers, and system-level data flows (Active Non-AI Platform)",
        "width": 940, "height": 480,
        "nodes": [
            {"id": "P0", "shape": "process", "code": "0", "label": "EventFlow Platform", "x": 470, "y": 235, "kind": "backend"},
            {"id": "E_INST", "shape": "entity", "label": "Institution Admin & Reviewers", "x": 120, "y": 95, "kind": "frontend"},
            {"id": "E_ORG", "shape": "entity", "label": "Event Organizers & Faculty", "x": 115, "y": 235, "kind": "frontend"},
            {"id": "E_STU", "shape": "entity", "label": "Students & Public Visitors", "x": 120, "y": 375, "kind": "frontend"},
            {"id": "E_STF", "shape": "entity", "label": "Volunteers & Judges", "x": 470, "y": 415, "kind": "frontend"},
            {"id": "E_GOO", "shape": "entity", "label": "Google OAuth 2.0 / OIDC", "x": 815, "y": 110, "kind": "external"},
            {"id": "E_RES", "shape": "entity", "label": "Resend Email API", "x": 815, "y": 240, "kind": "external"},
            {"id": "E_FS",  "shape": "entity", "label": "Document & Asset Storage", "x": 815, "y": 370, "kind": "external"},
        ],
        "flows": [
            {"from": "E_INST", "to": "P0", "label": "Onboarding apps, roles, governance policies", "curve": -18},
            {"from": "P0", "to": "E_INST", "label": "Tenant status, audit reports, settlements", "curve": -18},
            {"from": "E_ORG", "to": "P0", "label": "Event drafts, proposals, budgets, forms", "curve": -16},
            {"from": "P0", "to": "E_ORG", "label": "Approvals, rosters, live KPIs", "curve": -16},
            {"from": "E_STU", "to": "P0", "label": "Discover search, registrations, feedback", "curve": -18},
            {"from": "P0", "to": "E_STU", "label": "Public events, QR tickets, certificates", "curve": -18},
            {"from": "E_STF", "to": "P0", "label": "QR scans, incidents, rubric scores", "curve": -22},
            {"from": "P0", "to": "E_STF", "label": "Shift rosters, judge assignments", "curve": -22},
            {"from": "P0", "to": "E_GOO", "label": "PKCE auth request & code exchange", "curve": -16},
            {"from": "E_GOO", "to": "P0", "label": "Signed OIDC ID token (sub, email)", "curve": -16},
            {"from": "P0", "to": "E_RES", "label": "OTP & email verification payload", "curve": 0},
            {"from": "P0", "to": "E_FS",  "label": "Receipts, banners, certificate PDFs", "curve": -16},
            {"from": "E_FS", "to": "P0", "label": "Authorized file streams", "curve": -16},
        ],
    }),
    ("dfd_01_main_functional", {
        "title": "Figure 22.2 — DFD Level 1: Core Operational Processes & Principal Data Stores",
        "subtitle": "Balanced decomposition of Process 0 (Non-AI Institutional Management & Public Discovery)",
        "width": 1020, "height": 680,
        "nodes": [
            {"id": "EA", "shape": "entity",  "label": "Campus & Public Actors", "x": 95, "y": 145, "kind": "frontend"},
            {"id": "EB", "shape": "entity",  "label": "Google / Resend", "x": 95, "y": 465, "kind": "external"},
            {"id": "P1", "shape": "process", "code": "1.0", "label": "Identity & Onboarding", "x": 310, "y": 115, "kind": "backend"},
            {"id": "P3", "shape": "process", "code": "3.0", "label": "Proposals & Approvals", "x": 570, "y": 115, "kind": "backend"},
            {"id": "P2", "shape": "process", "code": "2.0", "label": "Event & Org Setup", "x": 310, "y": 300, "kind": "backend"},
            {"id": "P4", "shape": "process", "code": "4.0", "label": "Discover & Registration", "x": 570, "y": 300, "kind": "backend"},
            {"id": "P6", "shape": "process", "code": "6.0", "label": "Finance & Logistics", "x": 310, "y": 475, "kind": "backend"},
            {"id": "P5", "shape": "process", "code": "5.0", "label": "Ticketing & Attendance", "x": 570, "y": 475, "kind": "backend"},
            {"id": "P7", "shape": "process", "code": "7.0", "label": "Certs & Settlement", "x": 850, "y": 545, "kind": "backend"},
            {"id": "D1", "shape": "store",   "code": "D1", "label": "Users, Sessions & RBAC", "x": 880, "y": 95, "kind": "database"},
            {"id": "D2", "shape": "store",   "code": "D2", "label": "Universities & Orgs", "x": 880, "y": 195, "kind": "database"},
            {"id": "D3", "shape": "store",   "code": "D3", "label": "Events & Approvals", "x": 880, "y": 295, "kind": "database"},
            {"id": "D4", "shape": "store",   "code": "D4", "label": "Regs, Tickets, Attendance", "x": 880, "y": 395, "kind": "database"},
            {"id": "D5", "shape": "store",   "code": "D5", "label": "Audit, Files & Outbox", "x": 570, "y": 605, "kind": "database"},
        ],
        "flows": [
            {"from": "EA", "to": "P1", "label": "Credentials / App form", "labelDy": -12},
            {"from": "P1", "to": "EB", "label": "OIDC / OTP mail", "curve": -75, "labelDx": -20},
            {"from": "P1", "to": "D1", "label": "UserSession + Roles", "curve": -45, "labelDy": -8},
            {"from": "P1", "to": "D2", "label": "Provision University", "curve": 52, "labelDx": 28, "labelDy": 8},
            {"from": "EA", "to": "P2", "label": "Event & form inputs", "labelDx": -15, "labelDy": 12},
            {"from": "P2", "to": "D2", "label": "Read campus/club scope", "curve": -42, "labelDy": -8},
            {"from": "P2", "to": "D3", "label": "Draft Events + Schedules", "curve": -75, "labelDy": -14},
            {"from": "P2", "to": "P3", "label": "Submitted proposal", "labelDx": -25, "labelDy": -12},
            {"from": "P3", "to": "D3", "label": "Approvals & transitions", "curve": 28, "labelDx": 10},
            {"from": "P3", "to": "P4", "label": "Published state", "labelDx": 24},
            {"from": "EA", "to": "P4", "label": "Registration answers", "curve": 45, "labelDy": 18},
            {"from": "P4", "to": "D4", "label": "Confirmed / Waitlisted", "curve": 12},
            {"from": "P4", "to": "P5", "label": "Seat & Ticket trigger"},
            {"from": "P5", "to": "D4", "label": "Signed QR & Check-ins", "curve": 14},
            {"from": "P5", "to": "P7", "label": "Verified attendance", "labelDy": 14},
            {"from": "P2", "to": "P6", "label": "Venue & budget needs"},
            {"from": "P6", "to": "D5", "label": "Receipts & ledger logs", "labelDx": -18, "labelDy": 10},
            {"from": "P7", "to": "D5", "label": "Cert PDFs & audits", "labelDy": 14},
        ],
    }),
    ("dfd_02_auth_onboarding", {
        "title": "Figure 22.3 — DFD Level 2: Process 1.0 Authentication, Google OAuth & Onboarding",
        "subtitle": "Detailed data store transformations inside Identity & Institutional Provisioning",
        "width": 960, "height": 500,
        "nodes": [
            {"id": "U",  "shape": "entity",  "label": "User / Applicant", "x": 95, "y": 150, "kind": "frontend"},
            {"id": "G",  "shape": "entity",  "label": "Google & Resend", "x": 95, "y": 350, "kind": "external"},
            {"id": "P11","shape": "process", "code": "1.1", "label": "Password / OTP Auth", "x": 320, "y": 115, "kind": "backend"},
            {"id": "P12","shape": "process", "code": "1.2", "label": "Google OIDC Verify", "x": 320, "y": 300, "kind": "backend"},
            {"id": "P13","shape": "process", "code": "1.3", "label": "Session & Membership", "x": 570, "y": 150, "kind": "backend"},
            {"id": "P14","shape": "process", "code": "1.4", "label": "Institution Provision", "x": 570, "y": 360, "kind": "backend"},
            {"id": "DU", "shape": "store",   "code": "D1a", "label": "users & sessions", "x": 830, "y": 100, "kind": "database"},
            {"id": "DO", "shape": "store",   "code": "D1b", "label": "oauth_tx & external_ids", "x": 830, "y": 230, "kind": "database"},
            {"id": "DA", "shape": "store",   "code": "D2a", "label": "applications & roles", "x": 830, "y": 370, "kind": "database"},
        ],
        "flows": [
            {"from": "U",   "to": "P11", "label": "Email, pw / OTP"},
            {"from": "P11", "to": "G",   "label": "OTP email request", "curve": -12},
            {"from": "P11", "to": "P13", "label": "Verified userId"},
            {"from": "U",   "to": "P12", "label": "OAuth callback code"},
            {"from": "P12", "to": "G",   "label": "Code + verifier"},
            {"from": "G",   "to": "P12", "label": "ID token claims", "curve": 24},
            {"from": "P12", "to": "DO",  "label": "Consume tx, read link"},
            {"from": "P12", "to": "P13", "label": "Linked userId"},
            {"from": "P13", "to": "DU",  "label": "SHA-256 session_token"},
            {"from": "U",   "to": "P14", "label": "Institution dossier"},
            {"from": "P14", "to": "DA",  "label": "Univ + 9 roles + member"},
            {"from": "P14", "to": "P13", "label": "Bind activeMembership"},
        ],
    }),
    ("dfd_03_events_governance", {
        "title": "Figure 22.4 — DFD Level 2: Process 2.0/3.0 Events, Proposals, Approvals & Discover",
        "subtitle": "Lifecycle transitions, policy-matched governance steps, and public catalog projection",
        "width": 960, "height": 490,
        "nodes": [
            {"id": "ORG","shape": "entity",  "label": "Event Organizer", "x": 95, "y": 140, "kind": "frontend"},
            {"id": "REV","shape": "entity",  "label": "HOD / Faculty Approver", "x": 95, "y": 350, "kind": "security"},
            {"id": "P21","shape": "process", "code": "2.1", "label": "Draft & Schedule", "x": 325, "y": 140, "kind": "backend"},
            {"id": "P31","shape": "process", "code": "3.1", "label": "Policy Match & Submit", "x": 570, "y": 140, "kind": "backend"},
            {"id": "P32","shape": "process", "code": "3.2", "label": "Human Step Decision", "x": 450, "y": 350, "kind": "security"},
            {"id": "P41","shape": "process", "code": "4.1", "label": "Public Catalog Query", "x": 775, "y": 350, "kind": "backend"},
            {"id": "DE", "shape": "store",   "code": "D3a", "label": "events & sessions", "x": 830, "y": 110, "kind": "database"},
            {"id": "DP", "shape": "store",   "code": "D3b", "label": "proposals & approvals", "x": 830, "y": 235, "kind": "database"},
            {"id": "PUB","shape": "entity",  "label": "Discover Visitor", "x": 775, "y": 445, "kind": "frontend"},
        ],
        "flows": [
            {"from": "ORG", "to": "P21", "label": "Event metadata, times"},
            {"from": "P21", "to": "DE",  "label": "DRAFT record"},
            {"from": "P21", "to": "P31", "label": "Submit proposal"},
            {"from": "P31", "to": "DP",  "label": "ApprovalRequestSteps"},
            {"from": "REV", "to": "P32", "label": "APPROVE / REJECT"},
            {"from": "P32", "to": "DP",  "label": "ApprovalDecision (SoD check)"},
            {"from": "P32", "to": "DE",  "label": "Status -> APPROVED / PUB"},
            {"from": "DE",  "to": "P41", "label": "PUBLIC + PUBLISHED RLS"},
            {"from": "P41", "to": "PUB", "label": "Sanitized PublicEventDTO"},
        ],
    }),
    ("dfd_04_registration_attendance_certs", {
        "title": "Figure 22.5 — DFD Level 2: Process 4.0/5.0/7.0 Registration, Attendance & Certificates",
        "subtitle": "Capacity-locked registration, FIFO waitlist promotion, HMAC QR check-in, and PDF certification",
        "width": 980, "height": 500,
        "nodes": [
            {"id": "ATT","shape": "entity",  "label": "Student / Attendee", "x": 95, "y": 140, "kind": "frontend"},
            {"id": "CHK","shape": "entity",  "label": "Check-In Volunteer", "x": 95, "y": 360, "kind": "frontend"},
            {"id": "P42","shape": "process", "code": "4.2", "label": "Form Submit & Lock", "x": 325, "y": 140, "kind": "backend"},
            {"id": "P43","shape": "process", "code": "4.3", "label": "Waitlist FIFO Promote", "x": 570, "y": 140, "kind": "backend"},
            {"id": "P51","shape": "process", "code": "5.1", "label": "QR Verify & Check-In", "x": 365, "y": 360, "kind": "backend"},
            {"id": "P71","shape": "process", "code": "7.1", "label": "Eligibility & PDF Gen", "x": 635, "y": 360, "kind": "backend"},
            {"id": "DR", "shape": "store",   "code": "D4a", "label": "registrations & waitlist", "x": 850, "y": 120, "kind": "database"},
            {"id": "DT", "shape": "store",   "code": "D4b", "label": "tickets & attendance", "x": 850, "y": 265, "kind": "database"},
            {"id": "DC", "shape": "store",   "code": "D5c", "label": "certificates & files", "x": 850, "y": 405, "kind": "database"},
        ],
        "flows": [
            {"from": "ATT", "to": "P42", "label": "Form answers"},
            {"from": "P42", "to": "DR",  "label": "FOR UPDATE reg row"},
            {"from": "ATT", "to": "P43", "label": "Cancel or Accept offer", "curve": -28},
            {"from": "P43", "to": "DR",  "label": "OFFERED -> CONFIRMED"},
            {"from": "P42", "to": "DT",  "label": "Issue HMAC Ticket"},
            {"from": "CHK", "to": "P51", "label": "Scanned QR token"},
            {"from": "P51", "to": "DT",  "label": "Verify & insert record"},
            {"from": "DT",  "to": "P71", "label": "Attendance ratio >= min"},
            {"from": "P71", "to": "DC",  "label": "PDF + verificationToken"},
        ],
    }),
    ("dfd_05_ai_frozen_subsystem", {
        "title": "Figure 24.4 — [FROZEN] DFD: ContextBuilder, IntentRouter, ToolRegistry & Memory",
        "subtitle": "Frozen AI Subsystem Data Flow — Excluded from Cloud Hosting via AI_ENABLED=false",
        "width": 960, "height": 470,
        "boundary": {"x": 185, "y": 62, "w": 575, "h": 365, "label": "FROZEN BOUNDARY (Not Mounted When AI_ENABLED=false)", "kind": "ai"},
        "nodes": [
            {"id": "USR", "shape": "entity",  "label": "Chat User (/chat)", "x": 90, "y": 235, "kind": "ai"},
            {"id": "P81", "shape": "process", "code": "AI.1", "label": "IntentRouter (FAST)", "x": 310, "y": 145, "kind": "ai"},
            {"id": "P82", "shape": "process", "code": "AI.2", "label": "ContextBuilder", "x": 310, "y": 325, "kind": "ai"},
            {"id": "P83", "shape": "process", "code": "AI.3", "label": "AgentRuntime Loop", "x": 540, "y": 235, "kind": "ai"},
            {"id": "P84", "shape": "process", "code": "AI.4", "label": "ToolRegistry + Policy", "x": 680, "y": 145, "kind": "security"},
            {"id": "LLM", "shape": "entity",  "label": "Ollama / Gemini / OR", "x": 865, "y": 135, "kind": "external"},
            {"id": "DM",  "shape": "store",   "code": "D13", "label": "AgentRuns & Memories", "x": 865, "y": 325, "kind": "database"},
        ],
        "flows": [
            {"from": "USR", "to": "P81", "label": "User prompt + context", "dashed": True},
            {"from": "P81", "to": "P83", "label": "Selected specialist", "dashed": True},
            {"from": "DM",  "to": "P82", "label": "Scoped AgentMemory", "dashed": True},
            {"from": "P82", "to": "P83", "label": "Sanitized system prompt", "dashed": True},
            {"from": "P83", "to": "LLM", "label": "Messages + tool schemas", "dashed": True},
            {"from": "LLM", "to": "P83", "label": "Stream tokens / tool call", "curve": 20, "dashed": True},
            {"from": "P83", "to": "P84", "label": "Execute registered tool", "dashed": True},
            {"from": "P84", "to": "DM",  "label": "ToolExecution + Confirm", "dashed": True},
            {"from": "P83", "to": "USR", "label": "SSE tokens & UI cards", "curve": 25, "dashed": True},
        ],
    }),
]

for name, spec in SEQUENCES:
    with open(os.path.join(SEQ_DIR, f"{name}.seq.json"), "w", encoding="utf-8") as f:
        json.dump(spec, f, indent=2)
    render_sequence(spec, os.path.join(SEQ_DIR, f"{name}.svg"))

for name, spec in DFDS:
    with open(os.path.join(DFD_DIR, f"{name}.dfd.json"), "w", encoding="utf-8") as f:
        json.dump(spec, f, indent=2)
    render_dfd(spec, os.path.join(DFD_DIR, f"{name}.svg"))

print(f"Rendered {len(SEQUENCES)} Sequence SVGs and {len(DFDS)} DFD SVGs cleanly!")
