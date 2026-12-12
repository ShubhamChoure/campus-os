import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const root = process.cwd();
const pdfPath = resolve(root, 'public/SmartNexus-User-Guide-and-Flow-Diagram.pdf');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>SmartNexus — User Guide &amp; System Flow Diagrams</title>
<style>
  @page {
    size: A4 portrait;
    margin: 0;
  }
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    color: #0f172a;
    background: #ffffff;
    font-size: 9.5pt;
    line-height: 1.42;
  }
  .page {
    width: 210mm;
    height: 297mm;
    padding: 12mm 13mm 11mm 13mm;
    position: relative;
    display: flex;
    flex-direction: column;
    page-break-after: always;
    break-after: page;
    overflow: hidden;
    background: #ffffff;
  }
  .page:last-child {
    page-break-after: auto;
    break-after: auto;
  }
  .cover-banner {
    background: linear-gradient(135deg, #0b1b3a 0%, #13326b 55%, #1d4ed8 100%);
    color: #ffffff;
    border-radius: 12px;
    padding: 16px 20px 15px 20px;
    margin-bottom: 11px;
  }
  .eyebrow {
    font-size: 7.5pt;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #93c5fd;
    margin-bottom: 5px;
  }
  .cover-banner h1 {
    font-size: 20pt;
    font-weight: 800;
    letter-spacing: -0.02em;
    line-height: 1.15;
    margin-bottom: 6px;
  }
  .cover-banner p.lead {
    font-size: 9pt;
    color: #dbeafe;
    line-height: 1.42;
    margin-bottom: 12px;
  }
  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
  }
  .kpi-card {
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(191, 219, 254, 0.25);
    border-radius: 8px;
    padding: 8px 10px;
  }
  .kpi-val {
    font-size: 12.5pt;
    font-weight: 800;
    color: #ffffff;
    margin-bottom: 2px;
  }
  .kpi-desc {
    font-size: 7.2pt;
    color: #cbd5e1;
    line-height: 1.3;
  }

  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    border-bottom: 2px solid #0f172a;
    padding-bottom: 6px;
    margin-bottom: 10px;
  }
  .page-header h2 {
    font-size: 14.5pt;
    font-weight: 800;
    letter-spacing: -0.015em;
    color: #0f172a;
  }
  .page-header .sec-tag {
    font-size: 7.5pt;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #475569;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  }

  .card {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 11px 13px;
    margin-bottom: 9px;
  }
  .card.white {
    background: #ffffff;
  }
  .card-kicker {
    font-size: 7.2pt;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #1d4ed8;
    margin-bottom: 3px;
  }
  .card h3 {
    font-size: 10.5pt;
    font-weight: 800;
    color: #0f172a;
    margin-bottom: 5px;
  }
  .card p {
    font-size: 8.6pt;
    color: #334155;
    line-height: 1.44;
  }

  .two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  .three-col {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 9px;
  }
  .five-col {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 7px;
    margin-bottom: 10px;
  }
  .persona-card {
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-top: 3px solid #1d4ed8;
    border-radius: 8px;
    padding: 8px 8.5px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .persona-card.student { border-top-color: #059669; }
  .persona-card.guardian { border-top-color: #d97706; }
  .persona-card.admin { border-top-color: #7c3aed; }
  .persona-card.super { border-top-color: #0f172a; }
  .persona-card h4 {
    font-size: 8.8pt;
    font-weight: 800;
    color: #0f172a;
    margin-bottom: 4px;
    line-height: 1.25;
  }
  .persona-card p {
    font-size: 7.4pt;
    color: #475569;
    line-height: 1.36;
    margin-bottom: 6px;
  }
  .route-chip {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 6.7pt;
    color: #1d4ed8;
    background: #eff6ff;
    border: 1px solid #dbeafe;
    border-radius: 4px;
    padding: 3px 5px;
    line-height: 1.38;
  }
  code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 7.8pt;
    color: #1d4ed8;
    background: #eff6ff;
    padding: 0.5px 4px;
    border-radius: 3px;
  }

  .step-list {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 6.5px;
  }
  .step-list li {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    font-size: 8.3pt;
    color: #334155;
    line-height: 1.4;
  }
  .step-num {
    width: 17px;
    height: 17px;
    border-radius: 999px;
    background: #1d4ed8;
    color: #ffffff;
    font-size: 7.5pt;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    margin-top: 1px;
  }
  .step-num.emerald { background: #059669; }
  .step-num.amber { background: #d97706; }
  .step-num.purple { background: #7c3aed; }
  .step-num.slate { background: #0f172a; }

  .callout {
    background: #eff6ff;
    border: 1px solid #bfdbfe;
    border-left: 3.5px solid #1d4ed8;
    border-radius: 8px;
    padding: 8.5px 11px;
    font-size: 8.2pt;
    color: #1e3a8a;
    line-height: 1.4;
  }
  .callout.amber {
    background: #fffbeb;
    border-color: #fde68a;
    border-left-color: #d97706;
    color: #78350f;
  }

  .diagram-box {
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    padding: 9px 11px 10px 11px;
    margin-bottom: 9px;
  }
  .diagram-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 6px;
  }
  .diagram-title {
    font-size: 9pt;
    font-weight: 800;
    color: #0f172a;
  }
  .diagram-sub {
    font-size: 7.4pt;
    color: #64748b;
    font-weight: 600;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 7.7pt;
  }
  thead th {
    background: #0f172a;
    color: #ffffff;
    text-align: left;
    padding: 6.5px 7px;
    font-weight: 700;
    font-size: 7.1pt;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  tbody td {
    padding: 5.5px 7px;
    border-bottom: 1px solid #e2e8f0;
    vertical-align: top;
    color: #334155;
    line-height: 1.35;
  }
  tbody tr:nth-child(even) td {
    background: #f8fafc;
  }
  .tag-ok { color: #047857; font-weight: 700; }
  .tag-view { color: #b45309; font-weight: 700; }
  .tag-no { color: #94a3b8; font-weight: 600; }
  .pill {
    display: inline-block;
    font-size: 6.5pt;
    font-weight: 700;
    padding: 1.5px 5px;
    border-radius: 4px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    white-space: nowrap;
  }
  .pill-a { background: #dbeafe; color: #1e40af; }
  .pill-b { background: #dcfce7; color: #166534; }

  .page-footer {
    margin-top: auto;
    border-top: 1px solid #cbd5e1;
    padding-top: 6px;
    display: flex;
    justify-content: space-between;
    font-size: 7.4pt;
    color: #64748b;
  }
</style>
</head>
<body>

<!-- ==================== PAGE 1 ==================== -->
<section class="page">
  <div class="cover-banner">
    <div class="eyebrow">STATEWIDE MAHARASHTRA EDITION · SMARTNEXUS PLATFORM DOCUMENTATION</div>
    <h1>SmartNexus — User Guide &amp; System Flow Diagrams</h1>
    <p class="lead">Complete architectural blueprint, 5-persona role guide, end-to-end operational flow diagrams, security controls, and step-by-step usage manual for Maharashtra engineering admissions, student campus ERP, guardian oversight, and multi-campus governance.</p>
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-val">5 Roles</div>
        <div class="kpi-desc">Aspirant · Student · Guardian · College Admin · Super Admin</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-val">118+ Colleges</div>
        <div class="kpi-desc">All 6 DTE Regions · 36 Districts · Live AI Lookup</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-val">26 Tables</div>
        <div class="kpi-desc">Supabase Postgres + Hardened RLS + Cloud Sync</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-val">5 AI Engines</div>
        <div class="kpi-desc">Matcher · Reality Check · Lookup · Triage · Nexus AI</div>
      </div>
    </div>
  </div>

  <div class="card">
    <div class="card-kicker">Executive Summary</div>
    <h3>What SmartNexus Does</h3>
    <p><strong>SmartNexus</strong> unifies the entire Maharashtra engineering lifecycle into one role-aware platform covering <strong>118 pre-loaded colleges across all 6 DTE regions, 36 districts, and 11+ state universities</strong>—plus on-demand lookup for any additional DTE institute code. MHT-CET aspirants use category-adjusted CAP cutoffs (automatically excluding JoSAA-only IIT/NIT/IIIT campuses from MHT-CET predictions), 4-year TCO ROI modeling, and AI recommendations to finalize their Option Form. Enrolled students manage SPPU SGPA/CGPA (with a safe What-If Simulator), geofenced Smart QR attendance, CGPA-gated placement drives, SHA-256 certificates, auto-clearing No-Dues/MahaDBT fee ledgers, marketplace/hackathon squads, live IoT library seats, and private wellness logs. Parents monitor real-time attendance, fees, and safety alerts, while College Admins and Super Admins govern approvals, forms, circulars, and live multi-tenant feature flags.</p>
  </div>

  <div class="diagram-box">
    <div class="diagram-head">
      <div class="diagram-title">Diagram 1 · End-to-End System Architecture &amp; Protected Data Flow</div>
      <div class="diagram-sub">Next.js 16 App Router · Gemini AI · Supabase Postgres</div>
    </div>
    <svg viewBox="0 0 740 318" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif">
      <!-- Layer 1 -->
      <rect x="4" y="4" width="732" height="90" rx="8" fill="#eff6ff" stroke="#93c5fd" stroke-width="1.2" />
      <text x="16" y="21" font-size="8.5" font-weight="800" fill="#1e40af" letter-spacing="0.6">LAYER 1 · MULTI-PERSONA CLIENT INTERFACE (REACT 19 + TAILWIND v4 + ROLEGUARD RBAC)</text>

      <rect x="16" y="30" width="228" height="54" rx="6" fill="#ffffff" stroke="#bfdbfe" />
      <text x="26" y="45" font-size="8.5" font-weight="700" fill="#0f172a">Public Admissions &amp; Statewide Catalog</text>
      <text x="26" y="59" font-size="7.5" fill="#475569">/ · /discover · /cap-predictor · /compare</text>
      <text x="26" y="72" font-size="7.5" fill="#475569">/college/[id]/reality-check · 118+ MH Colleges</text>

      <rect x="256" y="30" width="248" height="54" rx="6" fill="#ffffff" stroke="#bfdbfe" />
      <text x="266" y="45" font-size="8.5" font-weight="700" fill="#0f172a">Role-Guarded Student, Guardian &amp; Admin Shell</text>
      <text x="266" y="59" font-size="7.5" fill="#475569">/dashboard · /academics · /placements · /documents</text>
      <text x="266" y="72" font-size="7.5" fill="#475569">/projects · /clubs · /voice · /forms · /guardian · /admin</text>

      <rect x="516" y="30" width="208" height="54" rx="6" fill="#0f172a" />
      <text x="527" y="46" font-size="8.5" font-weight="700" fill="#ffffff">Smart Nexus AI Floating Widget</text>
      <text x="527" y="59" font-size="7.3" fill="#cbd5e1">Role-aware prompts, safe Markdown,</text>
      <text x="527" y="72" font-size="7.3" fill="#93c5fd">live Super Admin ON/OFF flag control</text>

      <!-- Down Arrows L1 -> L2 -->
      <line x1="130" y1="94" x2="130" y2="112" stroke="#1d4ed8" stroke-width="1.5" />
      <polygon points="126,109 134,109 130,115" fill="#1d4ed8" />
      <line x1="380" y1="94" x2="380" y2="112" stroke="#059669" stroke-width="1.5" />
      <polygon points="376,109 384,109 380,115" fill="#059669" />
      <line x1="620" y1="94" x2="620" y2="112" stroke="#475569" stroke-width="1.5" />
      <polygon points="616,109 624,109 620,115" fill="#475569" />

      <!-- Layer 2 -->
      <rect x="4" y="116" width="732" height="92" rx="8" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2" />
      <text x="16" y="133" font-size="8.5" font-weight="800" fill="#334155" letter-spacing="0.6">LAYER 2 · DOMAIN ENGINES, CLOUD SYNC LAYER &amp; GUARDED SERVER API ROUTES</text>

      <rect x="16" y="142" width="228" height="56" rx="6" fill="#ffffff" stroke="#cbd5e1" />
      <text x="26" y="156" font-size="8.3" font-weight="700" fill="#0f172a">Pure Domain Engines (Unit Tested)</text>
      <text x="26" y="169" font-size="7.3" fill="#475569">• MHT-CET CAP + JoSAA Exclusion + TCO</text>
      <text x="26" y="180" font-size="7.3" fill="#475569">• SPPU CGPA, What-If Sim &amp; 75% Guard</text>
      <text x="26" y="191" font-size="7.3" fill="#475569">• SHA-256 Verifier &amp; Role Filter Rules</text>

      <rect x="256" y="142" width="228" height="56" rx="6" fill="#ffffff" stroke="#cbd5e1" />
      <text x="266" y="156" font-size="8.3" font-weight="700" fill="#0f172a">Hybrid Cloud &amp; Local Store (db.ts)</text>
      <text x="266" y="169" font-size="7.3" fill="#475569">• Authoritative DB Role Hydration</text>
      <text x="266" y="180" font-size="7.3" fill="#475569">• workspace_snapshots Cloud Sync</text>
      <text x="266" y="191" font-size="7.3" fill="#475569">• Clean Sign-Out Session Isolation</text>

      <rect x="496" y="142" width="228" height="56" rx="6" fill="#ffffff" stroke="#cbd5e1" />
      <text x="506" y="156" font-size="8.3" font-weight="700" fill="#0f172a">5 Guarded AI Routes (/api/ai/*)</text>
      <text x="506" y="169" font-size="7.3" fill="#475569">• /recommend · /analyze · /lookup-college</text>
      <text x="506" y="180" font-size="7.3" fill="#475569">• /classify-issue · /chat (Scoped Context)</text>
      <text x="506" y="191" font-size="7.3" fill="#047857">• Same-Origin Check + Rate Limits + Sanitizer</text>

      <!-- Down Arrows L2 -> L3 -->
      <line x1="130" y1="208" x2="130" y2="225" stroke="#64748b" stroke-width="1.5" />
      <polygon points="126,222 134,222 130,228" fill="#64748b" />
      <line x1="370" y1="208" x2="370" y2="225" stroke="#059669" stroke-width="1.5" />
      <polygon points="366,222 374,222 370,228" fill="#059669" />
      <line x1="610" y1="208" x2="610" y2="225" stroke="#1d4ed8" stroke-width="1.5" />
      <polygon points="606,222 614,222 610,228" fill="#1d4ed8" />

      <!-- Layer 3 -->
      <rect x="4" y="229" width="732" height="85" rx="8" fill="#ecfdf5" stroke="#6ee7b7" stroke-width="1.2" />
      <text x="16" y="245" font-size="8.5" font-weight="800" fill="#065f46" letter-spacing="0.6">LAYER 3 · PERSISTENCE, IDENTITY &amp; AI CLOUD INFRASTRUCTURE</text>

      <rect x="16" y="253" width="228" height="52" rx="6" fill="#ffffff" stroke="#a7f3d0" />
      <text x="26" y="267" font-size="8.3" font-weight="700" fill="#0f172a">Browser Local Workspace</text>
      <text x="26" y="279" font-size="7.3" fill="#475569">• Instant guest exploration &amp; preview</text>
      <text x="26" y="290" font-size="7.3" fill="#475569">• Auto-resets cleanly on account sign-out</text>
      <text x="26" y="301" font-size="7.3" fill="#475569">• CSV / JSON Client Exports</text>

      <rect x="256" y="253" width="228" height="52" rx="6" fill="#ffffff" stroke="#a7f3d0" />
      <text x="266" y="267" font-size="8.3" font-weight="700" fill="#0f172a">Supabase Cloud (Postgres + Auth)</text>
      <text x="266" y="279" font-size="7.3" fill="#475569">• 26 Relational Tables + Hardened RLS</text>
      <text x="266" y="290" font-size="7.3" fill="#475569">• is_campus_admin() Role Protection</text>
      <text x="266" y="301" font-size="7.3" fill="#475569">• Cross-Device JSONB Workspace Snapshots</text>

      <rect x="496" y="253" width="228" height="52" rx="6" fill="#ffffff" stroke="#a7f3d0" />
      <text x="506" y="267" font-size="8.3" font-weight="700" fill="#0f172a">Google Gemini API (@google/genai)</text>
      <text x="506" y="279" font-size="7.3" fill="#475569">• Category-Aware MHT-CET Matcher</text>
      <text x="506" y="290" font-size="7.3" fill="#475569">• On-Demand MH College Lookup</text>
      <text x="506" y="301" font-size="7.3" fill="#475569">• Reality Check, Issue Triage &amp; Nexus AI</text>
    </svg>
  </div>

  <div class="two-col">
    <div class="card white">
      <div class="card-kicker">Security &amp; Privacy Hardening</div>
      <h3>Zero-Leak AI Guards &amp; Database Isolation</h3>
      <p>Every AI route runs strictly on the server with same-origin checks, per-user/IP rate limits, and prompt sanitization. PostgreSQL RLS blocks self-role escalation on <code>profiles</code>, keeps user-submitted reviews unverified until moderated, and keeps student personal wellness journals strictly private from staff accounts.</p>
    </div>
    <div class="card white">
      <div class="card-kicker">Guest Preview + Authenticated Sync</div>
      <h3>Navbar Role Switcher vs. Signed-In Lock</h3>
      <p>While exploring signed out, the navbar <strong>Role Dropdown</strong> lets evaluators preview all 5 personas instantly. Once a real user signs in at <code>/login</code>, the switcher disappears and locks to their authoritative database role, syncing workspace state via <code>workspace_snapshots</code> and resetting cleanly on sign-out.</p>
    </div>
  </div>

  <div class="page-footer">
    <span>SmartNexus — Official User Guide &amp; System Flow Diagrams</span>
    <span>Page 1 of 6</span>
  </div>
</section>

<!-- ==================== PAGE 2 ==================== -->
<section class="page">
  <div class="page-header">
    <h2>Who Uses SmartNexus? — 5 User Personas &amp; Journey Flow</h2>
    <span class="sec-tag">SECTION 02 · PERSONAS &amp; FLOW</span>
  </div>
  <p style="font-size:8.6pt;color:#475569;margin-bottom:9px;">SmartNexus serves <strong>five distinct user personas</strong> across the full Maharashtra engineering lifecycle. During sign-up at <code>/login</code>, each user picks their role and completes role-specific onboarding fields (CET Percentile, College &amp; Branch, Ward PRN, or Institution &amp; Department).</p>

  <div class="five-col">
    <div class="persona-card">
      <div>
        <h4>1. MHT-CET Aspirant</h4>
        <p>12th-grade student matching percentiles by category across 118+ MH colleges, building a DTE CAP Option Form, comparing 2–3 campuses, and auditing ROI claims.</p>
      </div>
      <div class="route-chip">/ · /discover<br/>/cap-predictor<br/>/compare<br/>/college/*/reality</div>
    </div>
    <div class="persona-card student">
      <div>
        <h4>2. Engineering Student</h4>
        <p>Enrolled B.E./B.Tech student tracking SPPU CGPA, What-If grades, Smart QR attendance, CGPA-gated placements, docs/dues/fees, clubs, voice, marketplace &amp; passport.</p>
      </div>
      <div class="route-chip">/dashboard · /academics<br/>/placements · /documents<br/>/projects · /clubs · /voice<br/>/marketplace · /services</div>
    </div>
    <div class="persona-card guardian">
      <div>
        <h4>3. Parent / Guardian</h4>
        <p>Family stakeholder linked via Ward PRN monitoring real-time CGPA, 75% attendance alerts, fee/MahaDBT ledger, safety KPIs, and booking campus faculty calls.</p>
      </div>
      <div class="route-chip">/guardian<br/>/documents<br/>/notifications<br/>/profile (Guardian)</div>
    </div>
    <div class="persona-card admin">
      <div>
        <h4>4. Faculty / College Admin</h4>
        <p>HOD, T&amp;P Officer, or Registrar managing official grades/offers, workflow queues, dynamic forms, voice/safety triage, mentor confirmations, and dept CSV audits.</p>
      </div>
      <div class="route-chip">/admin (Analytics &amp; Queue)<br/>/forms (Builder)<br/>/placements (T&amp;P)<br/>/notifications (Send)</div>
    </div>
    <div class="persona-card super">
      <div>
        <h4>5. Super Admin</h4>
        <p>Platform owner governing all 118+ Maharashtra campus tenants, verification status, instant module feature flags (Smart QR, Nexus AI, Guardian), and JSON audits.</p>
      </div>
      <div class="route-chip">/admin (Super Admin)<br/>118+ Tenant Registry<br/>Live Feature Flags<br/>JSON Audit Exports</div>
    </div>
  </div>

  <div class="diagram-box" style="flex:1;display:flex;flex-direction:column;">
    <div class="diagram-head">
      <div class="diagram-title">Diagram 2 · End-to-End Multi-Persona Lifecycle Swimlane Flow</div>
      <div class="diagram-sub">How All 5 Roles Interact Across Admissions, Campus Life &amp; Governance</div>
    </div>
    <svg viewBox="0 0 740 385" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif">
      <!-- Lane 1: Aspirant -->
      <rect x="4" y="6" width="732" height="66" rx="8" fill="#eff6ff" stroke="#bfdbfe" />
      <rect x="12" y="14" width="84" height="50" rx="6" fill="#1d4ed8" />
      <text x="54" y="36" text-anchor="middle" font-size="8.5" font-weight="800" fill="#ffffff">ASPIRANT</text>
      <text x="54" y="50" text-anchor="middle" font-size="7" fill="#dbeafe">Pre-Admission</text>

      <rect x="108" y="15" width="114" height="48" rx="6" fill="#ffffff" stroke="#93c5fd" />
      <text x="165" y="31" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">1. CET AI Matcher</text>
      <text x="165" y="43" text-anchor="middle" font-size="6.8" fill="#475569">Category + 118+ Lookup</text>
      <text x="165" y="55" text-anchor="middle" font-size="6.8" fill="#1d4ed8">/discover</text>

      <line x1="222" y1="39" x2="235" y2="39" stroke="#1d4ed8" stroke-width="1.3" />
      <polygon points="233,36 239,39 233,42" fill="#1d4ed8" />

      <rect x="240" y="15" width="118" height="48" rx="6" fill="#ffffff" stroke="#93c5fd" />
      <text x="299" y="31" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">2. CAP Option Form</text>
      <text x="299" y="43" text-anchor="middle" font-size="6.8" fill="#475569">DTE CAP Only · Auto-Sync</text>
      <text x="299" y="55" text-anchor="middle" font-size="6.8" fill="#1d4ed8">/cap-predictor</text>

      <line x1="358" y1="39" x2="371" y2="39" stroke="#1d4ed8" stroke-width="1.3" />
      <polygon points="369,36 375,39 369,42" fill="#1d4ed8" />

      <rect x="376" y="15" width="114" height="48" rx="6" fill="#ffffff" stroke="#93c5fd" />
      <text x="433" y="31" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">3. Radar Compare</text>
      <text x="433" y="43" text-anchor="middle" font-size="6.8" fill="#475569">2–3 Unique Slots · ROI</text>
      <text x="433" y="55" text-anchor="middle" font-size="6.8" fill="#1d4ed8">/compare</text>

      <line x1="490" y1="39" x2="503" y2="39" stroke="#1d4ed8" stroke-width="1.3" />
      <polygon points="501,36 507,39 501,42" fill="#1d4ed8" />

      <rect x="508" y="15" width="118" height="48" rx="6" fill="#ffffff" stroke="#93c5fd" />
      <text x="567" y="31" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">4. Reality Check</text>
      <text x="567" y="43" text-anchor="middle" font-size="6.8" fill="#475569">AI Audit &amp; 4-Yr TCO</text>
      <text x="567" y="55" text-anchor="middle" font-size="6.8" fill="#1d4ed8">/college/*/reality-check</text>

      <line x1="626" y1="39" x2="639" y2="39" stroke="#1d4ed8" stroke-width="1.3" />
      <polygon points="637,36 643,39 637,42" fill="#1d4ed8" />

      <rect x="644" y="15" width="82" height="48" rx="6" fill="#dbeafe" stroke="#60a5fa" />
      <text x="685" y="35" text-anchor="middle" font-size="7.8" font-weight="800" fill="#1e3a8a">Admitted!</text>
      <text x="685" y="49" text-anchor="middle" font-size="6.8" fill="#1d4ed8">/login (5 Roles)</text>

      <!-- Lane 2: Student -->
      <rect x="4" y="82" width="732" height="66" rx="8" fill="#ecfdf5" stroke="#a7f3d0" />
      <rect x="12" y="90" width="84" height="50" rx="6" fill="#059669" />
      <text x="54" y="112" text-anchor="middle" font-size="8.5" font-weight="800" fill="#ffffff">STUDENT</text>
      <text x="54" y="126" text-anchor="middle" font-size="7" fill="#d1fae5">4-Year ERP</text>

      <rect x="108" y="91" width="114" height="48" rx="6" fill="#ffffff" stroke="#6ee7b7" />
      <text x="165" y="107" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">Academics &amp; QR</text>
      <text x="165" y="119" text-anchor="middle" font-size="6.8" fill="#475569">What-If Sim · 30s QR Guard</text>
      <text x="165" y="131" text-anchor="middle" font-size="6.8" fill="#047857">/academics</text>

      <rect x="234" y="91" width="116" height="48" rx="6" fill="#ffffff" stroke="#6ee7b7" />
      <text x="292" y="107" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">Docs, Dues &amp; Fees</text>
      <text x="292" y="119" text-anchor="middle" font-size="6.8" fill="#475569">SHA-256 · Auto-Clear Dues</text>
      <text x="292" y="131" text-anchor="middle" font-size="6.8" fill="#047857">/documents</text>

      <rect x="362" y="91" width="114" height="48" rx="6" fill="#ffffff" stroke="#6ee7b7" />
      <text x="419" y="107" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">Career &amp; Capstone</text>
      <text x="419" y="119" text-anchor="middle" font-size="6.8" fill="#475569">CGPA-Gated Drives · Projects</text>
      <text x="419" y="131" text-anchor="middle" font-size="6.8" fill="#047857">/placements · /projects</text>

      <rect x="488" y="91" width="122" height="48" rx="6" fill="#ffffff" stroke="#6ee7b7" />
      <text x="549" y="107" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">Campus Life &amp; IoT</text>
      <text x="549" y="119" text-anchor="middle" font-size="6.8" fill="#475569">Clubs RSVP · Live Seats · Safe</text>
      <text x="549" y="131" text-anchor="middle" font-size="6.8" fill="#047857">/clubs · /voice · /services</text>

      <rect x="622" y="91" width="104" height="48" rx="6" fill="#d1fae5" stroke="#34d399" />
      <text x="674" y="107" text-anchor="middle" font-size="7.8" font-weight="800" fill="#065f46">Skill Passport</text>
      <text x="674" y="119" text-anchor="middle" font-size="6.8" fill="#065f46">QR + ?verify= Link</text>
      <text x="674" y="131" text-anchor="middle" font-size="6.8" fill="#047857">/profile</text>

      <!-- Lane 3: Guardian -->
      <rect x="4" y="158" width="732" height="66" rx="8" fill="#fffbeb" stroke="#fde68a" />
      <rect x="12" y="166" width="84" height="50" rx="6" fill="#d97706" />
      <text x="54" y="188" text-anchor="middle" font-size="8.5" font-weight="800" fill="#ffffff">GUARDIAN</text>
      <text x="54" y="202" text-anchor="middle" font-size="7" fill="#fef3c7">Parent Portal</text>

      <rect x="108" y="167" width="194" height="48" rx="6" fill="#ffffff" stroke="#fcd34d" />
      <text x="205" y="183" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">Live CGPA, PRN &amp; 75% Alerts</text>
      <text x="205" y="195" text-anchor="middle" font-size="6.8" fill="#475569">Auto-synced from Student ERP (Read-Only)</text>
      <text x="205" y="207" text-anchor="middle" font-size="6.8" fill="#b45309">/guardian</text>

      <rect x="316" y="167" width="194" height="48" rx="6" fill="#ffffff" stroke="#fcd34d" />
      <text x="413" y="183" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">Fee Ledger &amp; Live Safety KPI</text>
      <text x="413" y="195" text-anchor="middle" font-size="6.8" fill="#475569">MahaDBT Waivers + Open Safety Ticket Count</text>
      <text x="413" y="207" text-anchor="middle" font-size="6.8" fill="#b45309">/guardian · /documents</text>

      <rect x="524" y="167" width="202" height="48" rx="6" fill="#ffffff" stroke="#fcd34d" />
      <text x="625" y="183" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">Campus-Scoped Mentor Calls</text>
      <text x="625" y="195" text-anchor="middle" font-size="6.8" fill="#475569">Book faculty review + Role-filtered alerts</text>
      <text x="625" y="207" text-anchor="middle" font-size="6.8" fill="#b45309">/guardian → /notifications</text>

      <!-- Lane 4: College Admin -->
      <rect x="4" y="234" width="732" height="66" rx="8" fill="#f5f3ff" stroke="#ddd6fe" />
      <rect x="12" y="242" width="84" height="50" rx="6" fill="#7c3aed" />
      <text x="54" y="262" text-anchor="middle" font-size="8.2" font-weight="800" fill="#ffffff">COLLEGE</text>
      <text x="54" y="274" text-anchor="middle" font-size="8.2" font-weight="800" fill="#ffffff">ADMIN</text>

      <rect x="108" y="243" width="144" height="48" rx="6" fill="#ffffff" stroke="#c4b5fd" />
      <text x="180" y="259" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">Dynamic Form Builder</text>
      <text x="180" y="271" text-anchor="middle" font-size="6.8" fill="#475569">Validate · Inspect · Delete · CSV</text>
      <text x="180" y="283" text-anchor="middle" font-size="6.8" fill="#6d28d9">/forms</text>

      <rect x="264" y="243" width="146" height="48" rx="6" fill="#ffffff" stroke="#c4b5fd" />
      <text x="337" y="259" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">Approvals &amp; Triage</text>
      <text x="337" y="271" text-anchor="middle" font-size="6.8" fill="#475569">Approve/Reject · Mentors · Safety</text>
      <text x="337" y="283" text-anchor="middle" font-size="6.8" fill="#6d28d9">/admin · /services · /guardian</text>

      <rect x="422" y="243" width="144" height="48" rx="6" fill="#ffffff" stroke="#c4b5fd" />
      <text x="494" y="259" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">Official Grades &amp; T&amp;P</text>
      <text x="494" y="271" text-anchor="middle" font-size="6.8" fill="#475569">Edit Grades · Publish Offers</text>
      <text x="494" y="283" text-anchor="middle" font-size="6.8" fill="#6d28d9">/academics · /placements</text>

      <rect x="578" y="243" width="148" height="48" rx="6" fill="#ffffff" stroke="#c4b5fd" />
      <text x="652" y="259" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">Circulars &amp; Live KPIs</text>
      <text x="652" y="271" text-anchor="middle" font-size="6.8" fill="#475569">Broadcasts · Dept Analytics CSV</text>
      <text x="652" y="283" text-anchor="middle" font-size="6.8" fill="#6d28d9">/notifications · /admin</text>

      <!-- Lane 5: Super Admin -->
      <rect x="4" y="310" width="732" height="66" rx="8" fill="#f1f5f9" stroke="#cbd5e1" />
      <rect x="12" y="318" width="84" height="50" rx="6" fill="#0f172a" />
      <text x="54" y="338" text-anchor="middle" font-size="8.2" font-weight="800" fill="#ffffff">SUPER</text>
      <text x="54" y="350" text-anchor="middle" font-size="8.2" font-weight="800" fill="#ffffff">ADMIN</text>

      <rect x="108" y="319" width="194" height="48" rx="6" fill="#ffffff" stroke="#94a3b8" />
      <text x="205" y="335" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">118+ Maharashtra Tenant Registry</text>
      <text x="205" y="347" text-anchor="middle" font-size="6.8" fill="#475569">Search by name, DTE code &amp; 6 DTE regions</text>
      <text x="205" y="359" text-anchor="middle" font-size="6.8" fill="#0f172a">/admin → Super Admin</text>

      <rect x="316" y="319" width="194" height="48" rx="6" fill="#ffffff" stroke="#94a3b8" />
      <text x="413" y="335" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">Live Feature Flag Governance</text>
      <text x="413" y="347" text-anchor="middle" font-size="6.8" fill="#475569">Instantly toggle Smart QR, Nexus AI &amp; Guardian</text>
      <text x="413" y="359" text-anchor="middle" font-size="6.8" fill="#0f172a">Enforced live across all portals</text>

      <rect x="524" y="319" width="202" height="48" rx="6" fill="#ffffff" stroke="#94a3b8" />
      <text x="625" y="335" text-anchor="middle" font-size="7.8" font-weight="700" fill="#0f172a">Compliance &amp; JSON Snapshots</text>
      <text x="625" y="347" text-anchor="middle" font-size="6.8" fill="#475569">Immutable audit trail &amp; NAAC/NBA health export</text>
      <text x="625" y="359" text-anchor="middle" font-size="6.8" fill="#0f172a">Export Snapshot JSON</text>
    </svg>
  </div>

  <div class="callout">
    <strong>Smart Nexus AI (Role-Aware Floating Assistant on Every Screen):</strong> Available in the bottom-right corner whenever enabled by the institution's Super Admin governance flag. It adapts quick-start prompts to your active role, grounds answers in relevant Maharashtra colleges (including any custom colleges you added via AI Lookup), formats responses cleanly in structured Markdown, and runs behind server-side same-origin and rate-limit guards at <code>/api/ai/chat</code>.
  </div>

  <div class="page-footer">
    <span>SmartNexus — Official User Guide &amp; System Flow Diagrams</span>
    <span>Page 2 of 6</span>
  </div>
</section>

<!-- ==================== PAGE 3 ==================== -->
<section class="page">
  <div class="page-header">
    <h2>Step-by-Step User Guide · Aspirants &amp; Core Student ERP</h2>
    <span class="sec-tag">SECTION 03 · HOW TO USE (1/3)</span>
  </div>

  <div class="card white" style="margin-bottom:10px;">
    <div class="card-kicker">Persona 1 · Prospective Student (MHT-CET Aspirant)</div>
    <h3>Statewide Maharashtra Admissions Discovery, CAP Predictor &amp; Verification</h3>
    <ol class="step-list">
      <li><span class="step-num">1</span><span><strong>Start at the Role-Aware Explorer (<code>/</code>):</strong> Review statewide catalog proof metrics (118+ Maharashtra campuses across all 6 DTE regions, 36 districts, and 11+ state universities). Hero buttons adapt to your active role so aspirants jump directly into <strong>Find My College</strong> or <strong>CAP Predictor</strong>.</span></li>
      <li><span class="step-num">2</span><span><strong>Run the Category-Aware AI MHT-CET Matcher (<code>/discover</code>):</strong> Enter your MHT-CET percentile, <strong>Reservation Category</strong> (<code>OPEN</code>/<code>OBC</code>/<code>EWS</code>/<code>SC</code>/<code>ST</code>/<code>TFWS</code>), branch, region/district, and budget. JoSAA-only IIT/NIT/IIIT institutes are automatically excluded from MHT-CET predictions. Missing a college? Use the <strong>Maharashtra College Lookup Bar</strong> (<code>/api/ai/lookup-college</code>) to add any college by name or 4-digit DTE code instantly.</span></li>
      <li><span class="step-num">3</span><span><strong>Predict CAP Rounds &amp; Auto-Syncing Option Form (<code>/cap-predictor</code>):</strong> Adjust percentile, category, and Home University / State quota to inspect DTE CAP cutoffs and probability tiers. Add unique <code>(college, branch)</code> preferences (duplicates prevented), reorder priorities, watch saved cutoffs auto-recalculate when you tweak inputs, and click <strong>Export CSV</strong>.</span></li>
      <li><span class="step-num">4</span><span><strong>Compare 2–3 Unique Colleges Side-by-Side (<code>/compare</code>):</strong> Inspect the multi-axis SVG Radar Chart and Weighted Decision Matrix sliders. Already-selected campuses are disabled in other slots so duplicate comparisons cannot occur, and URL links (<code>?c1=...&amp;c2=...</code>) deduplicate automatically.</span></li>
      <li><span class="step-num">5</span><span><strong>Audit Claims &amp; 4-Year TCO ROI (<code>/college/[id]/reality-check</code>):</strong> Switch across any of the 118+ campuses. Inspect 4-year placement trends, simulate Hostel &amp; EBC/TFWS waivers in the <strong>4-Year TCO &amp; Payback Simulator</strong>, run a Gemini Claims-vs-Reality audit, filter peer reviews (<code>All</code>, <code>5★</code>, <code>4★+</code>, <code>&lt; 4★</code>), or post a review.</span></li>
      <li><span class="step-num">6</span><span><strong>Create Your Role-Specific Account (<code>/login</code>):</strong> Select <strong>Prospective Student</strong> (or any of the 5 roles) during sign-up with your CET percentile to sync shortlists, custom colleges, and CAP Option Forms across devices via Supabase Auth &amp; <code>workspace_snapshots</code>.</span></li>
    </ol>
  </div>

  <div class="card white" style="flex:1;">
    <div class="card-kicker" style="color:#059669;">Persona 2 · Enrolled Engineering Student (Part A: Academics, Career &amp; Docs)</div>
    <h3>Daily Academic Tracking, Placement Prep, Certificates &amp; Capstone Workspace</h3>
    <ol class="step-list">
      <li><span class="step-num emerald">1</span><span><strong>Command Center Overview (<code>/dashboard</code>):</strong> Monitor live KPIs (Joined Clubs, Open Issues, Shortlisted Colleges, Tracked Skills), RSVP to upcoming campus events, review the Campus Voice feed, and jump directly into any ERP module.</span></li>
      <li><span class="step-num emerald">2</span><span><strong>Academics, Smart QR &amp; What-If Grade Simulator (<code>/academics</code>):</strong> Track auto-calculated SPPU 10-point SGPA/CGPA on a dynamically scaled trajectory chart (supports all SGPA ranges). Use <strong>Smart QR Geofenced Check-In</strong> (enforces a 30-second cooldown and respects the Super Admin <code>smartQrEnabled</code> toggle) and the <strong>75% Attendance Guard</strong>. Students can safely model future targets with the non-destructive <strong>What-If Grade Simulator</strong>, while official grade/subject edits are restricted to Faculty &amp; Admins.</span></li>
      <li><span class="step-num emerald">3</span><span><strong>Placement Prep &amp; CGPA-Gated Drives (<code>/placements</code>):</strong> Track DSA, OS, DBMS, CN, and System Design readiness. Active recruitment drives enforce live <strong>CGPA eligibility</strong> (locking ineligible drives automatically). Students progress through <code>Saved → Applied → OA Cleared → Interview</code>, while drive creation/removal and official <code>Offer</code> statuses are reserved for T&amp;P Admins.</span></li>
      <li><span class="step-num emerald">4</span><span><strong>Certificates, Skill Passport Verifier, No-Dues &amp; Auto-Clearing Fees (<code>/documents</code>):</strong><br/>
        • <em>Certificates &amp; Verifier:</em> Request Bonafide, Transcript, Migration, or Character certificates, inspect Approved/Rejected badges, and verify any SHA-256 certificate or <code>?verify=&lt;hash&gt;</code> Digital Skill Passport link.<br/>
        • <em>6-Department No-Dues &amp; MahaDBT Fees:</em> Pay semester fees and submit scholarship claims; once your remaining net fee balance reaches <strong>₹0</strong>, the <strong>Accounts No-Dues</strong> clearance updates automatically.</span></li>
      <li><span class="step-num emerald">5</span><span><strong>Final-Year Capstone &amp; Internships (<code>/projects</code>):</strong> Manage project phases (Synopsis → SRS → Prototype → Defense), add deadlines, toggle milestones, and record industrial internship offers with stipend and mentor details.</span></li>
    </ol>
  </div>

  <div class="page-footer">
    <span>SmartNexus — Official User Guide &amp; System Flow Diagrams</span>
    <span>Page 3 of 6</span>
  </div>
</section>

<!-- ==================== PAGE 4 ==================== -->
<section class="page">
  <div class="page-header">
    <h2>Campus Life, Guardian Portal &amp; Workflow Pipeline</h2>
    <span class="sec-tag">SECTION 04 · HOW TO USE (2/3)</span>
  </div>

  <div class="two-col" style="margin-bottom:10px;">
    <div class="card white" style="margin-bottom:0;">
      <div class="card-kicker" style="color:#059669;">Persona 2 · Student (Part B: Campus Life &amp; Smart IoT)</div>
      <h3>Clubs, Voice, Marketplace, IoT &amp; Passport</h3>
      <ol class="step-list">
        <li><span class="step-num emerald">1</span><span><strong>Clubs &amp; Event RSVPs (<code>/clubs</code>):</strong> Filter Technical, Cultural, Sports, and Social clubs, join/leave with synced member counts, and toggle per-club upcoming event <strong>RSVPs</strong>.</span></li>
        <li><span class="step-num emerald">2</span><span><strong>Campus Voice + AI Smart Triage (<code>/voice</code>):</strong> Enter an issue and click <strong>Smart Triage</strong> so Gemini classifies category, severity, and target department, then submit or upvote peer issues.</span></li>
        <li><span class="step-num emerald">3</span><span><strong>Learn &amp; Earn (<code>/learn-and-earn</code>):</strong> Manage your skill inventory (duplicate skills blocked), apply to paid campus bounties, and enroll in skill tracks with live enrolled counters.</span></li>
        <li><span class="step-num emerald">4</span><span><strong>Marketplace &amp; Hackathon Squads (<code>/marketplace</code>):</strong> List, reserve, or delete peer gear (ownership guards prevent self-reserving or unauthorized release) and manage SIH teams—sole leads use <strong>Disband Squad</strong> so empty <code>0/N</code> squads cannot exist.</span></li>
        <li><span class="step-num emerald">5</span><span><strong>Alumni, Smart IoT &amp; Welfare (<code>/services</code>):</strong> Book alumni mentors, hold live <strong>Smart Library desks</strong> (real-time seat count updates, duplicate guard &amp; Cancel restore), access statewide Maharashtra helplines (<code>112</code>, <code>1800-180-5522</code>, <code>14416</code>), and log a <strong>private Wellness Journal</strong> hidden from staff accounts.</span></li>
        <li><span class="step-num emerald">6</span><span><strong>Role-Aware Profile &amp; Skill Passport (<code>/profile</code>):</strong> Update your display name (synced to Supabase Auth), export Skill Passport JSON, or click <strong>Verify Hash</strong> to open auto-verified <code>/documents?verify=&lt;hash&gt;</code>.</span></li>
      </ol>
    </div>

    <div class="card white" style="margin-bottom:0;display:flex;flex-direction:column;">
      <div class="card-kicker" style="color:#d97706;">Persona 3 · Parent / Guardian Portal</div>
      <h3>Real-Time Academic, Financial &amp; Safety Oversight</h3>
      <ol class="step-list" style="margin-bottom:10px;">
        <li><span class="step-num amber">1</span><span><strong>Open Guardian Portal (<code>/guardian</code>):</strong> View your ward's linked <strong>PRN</strong>, active campus, live-synced SPPU CGPA, and overall standing (respects the institution's Super Admin <code>guardianPortalEnabled</code> flag).</span></li>
        <li><span class="step-num amber">2</span><span><strong>Inspect 75% Attendance Digest:</strong> Review per-subject lecture counts and spot any course below the 75% university exam threshold with exact recovery class counts.</span></li>
        <li><span class="step-num amber">3</span><span><strong>Monitor Fees, Scholarships &amp; Live Safety KPI:</strong> Track paid tuition, net payable balance, MahaDBT waivers, and a live <strong>Hostel &amp; Safety KPI</strong> reflecting open campus welfare/safety tickets.</span></li>
        <li><span class="step-num amber">4</span><span><strong>Book Campus-Scoped Mentor Calls:</strong> Schedule video or in-person meetings with your ward's campus faculty/HOD/warden and track staff confirmations in role-filtered <code>/notifications</code>.</span></li>
      </ol>
      <div class="callout amber" style="margin-top:auto;">
        <strong>Privacy &amp; Live Cross-Portal Sync:</strong> QR check-ins on <code>/academics</code>, fee payments on <code>/documents</code>, and safety tickets on <code>/services</code> update the Guardian Portal immediately, while confidential counseling details and personal student wellness moods stay strictly private.
      </div>
    </div>
  </div>

  <div class="diagram-box" style="flex:1;">
    <div class="diagram-head">
      <div class="diagram-title">Diagram 3 · Workflow Approval, Verification &amp; Closed-Loop Alert Pipeline</div>
      <div class="diagram-sub">Submission → Guarded Validation → Staff Action → Role-Scoped Dispatch</div>
    </div>
    <svg viewBox="0 0 740 165" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif">
      <!-- Box 1 -->
      <rect x="6" y="16" width="144" height="86" rx="8" fill="#eff6ff" stroke="#60a5fa" stroke-width="1.3" />
      <text x="78" y="34" text-anchor="middle" font-size="8.2" font-weight="800" fill="#1e40af">1. REQUEST CREATED</text>
      <text x="18" y="50" font-size="7.3" fill="#334155">• Certificate / No-Dues</text>
      <text x="18" y="62" font-size="7.3" fill="#334155">• Dynamic Form Entry</text>
      <text x="18" y="74" font-size="7.3" fill="#334155">• Issue / Safety / Meeting</text>
      <text x="78" y="92" text-anchor="middle" font-size="7" font-weight="700" fill="#1d4ed8">Student / Guardian Portal</text>

      <line x1="150" y1="59" x2="168" y2="59" stroke="#475569" stroke-width="1.4" />
      <polygon points="166,56 172,59 166,62" fill="#475569" />

      <!-- Box 2 -->
      <rect x="174" y="16" width="150" height="86" rx="8" fill="#ecfdf5" stroke="#34d399" stroke-width="1.3" />
      <text x="249" y="34" text-anchor="middle" font-size="8.2" font-weight="800" fill="#065f46">2. AUTO-VALIDATION</text>
      <text x="186" y="50" font-size="7.3" fill="#334155">• Schema &amp; Ownership Guard</text>
      <text x="186" y="62" font-size="7.3" fill="#334155">• Gemini Smart Triage</text>
      <text x="186" y="74" font-size="7.3" fill="#334155">• SHA-256 Hash + Strict ID</text>
      <text x="249" y="92" text-anchor="middle" font-size="7" font-weight="700" fill="#047857">AI + Crypto Engine</text>

      <line x1="324" y1="59" x2="342" y2="59" stroke="#475569" stroke-width="1.4" />
      <polygon points="340,56 346,59 340,62" fill="#475569" />

      <!-- Box 3 -->
      <rect x="348" y="16" width="140" height="86" rx="8" fill="#f5f3ff" stroke="#a78bfa" stroke-width="1.3" />
      <text x="418" y="34" text-anchor="middle" font-size="8.2" font-weight="800" fill="#5b21b6">3. STAFF QUEUE</text>
      <text x="360" y="50" font-size="7.3" fill="#334155">• Routed to HOD / T&amp;P</text>
      <text x="360" y="62" font-size="7.3" fill="#334155">• Linked-Record Precision</text>
      <text x="360" y="74" font-size="7.3" fill="#334155">• Approve / Reject / Triage</text>
      <text x="418" y="92" text-anchor="middle" font-size="7" font-weight="700" fill="#6d28d9">/admin · /forms · /services</text>

      <line x1="488" y1="44" x2="508" y2="38" stroke="#059669" stroke-width="1.4" />
      <polygon points="505,35 512,37 507,41" fill="#059669" />
      <line x1="488" y1="74" x2="508" y2="80" stroke="#e11d48" stroke-width="1.4" />
      <polygon points="507,77 512,81 505,83" fill="#e11d48" />

      <!-- Outcomes -->
      <rect x="514" y="14" width="96" height="40" rx="6" fill="#dcfce7" stroke="#22c55e" />
      <text x="562" y="31" text-anchor="middle" font-size="7.8" font-weight="800" fill="#166534">APPROVED</text>
      <text x="562" y="44" text-anchor="middle" font-size="6.8" fill="#15803d">Sealed &amp; Issued</text>

      <rect x="514" y="64" width="96" height="40" rx="6" fill="#ffe4e6" stroke="#f43f5e" />
      <text x="562" y="81" text-anchor="middle" font-size="7.8" font-weight="800" fill="#9f1239">REJECTED</text>
      <text x="562" y="94" text-anchor="middle" font-size="6.8" fill="#be123c">Synced Status Tag</text>

      <line x1="610" y1="34" x2="626" y2="52" stroke="#0f172a" stroke-width="1.3" />
      <line x1="610" y1="84" x2="626" y2="66" stroke="#0f172a" stroke-width="1.3" />
      <polygon points="624,56 631,59 624,62" fill="#0f172a" />

      <!-- Box 4 -->
      <rect x="632" y="16" width="102" height="86" rx="8" fill="#0f172a" />
      <text x="683" y="35" text-anchor="middle" font-size="8" font-weight="800" fill="#ffffff">4. DISPATCH</text>
      <text x="683" y="51" text-anchor="middle" font-size="7" fill="#cbd5e1">Role-Filtered</text>
      <text x="683" y="63" text-anchor="middle" font-size="7" fill="#cbd5e1">In-App · Email</text>
      <text x="683" y="75" text-anchor="middle" font-size="7" fill="#cbd5e1">+ Audit Snapshot</text>
      <text x="683" y="92" text-anchor="middle" font-size="7" font-weight="700" fill="#93c5fd">/notifications</text>

      <!-- Bottom caption strip -->
      <rect x="6" y="114" width="728" height="42" rx="6" fill="#ffffff" stroke="#e2e8f0" />
      <text x="18" y="131" font-size="7.8" font-weight="700" fill="#0f172a">Closed-Loop State Integrity &amp; Auditability:</text>
      <text x="18" y="145" font-size="7.3" fill="#475569">Workflow actions match exact linked record IDs (never mutating unrelated rows), update Student &amp; Guardian KPIs immediately, log every action in the immutable Admin Audit Trail, and export cleanly to CSV/JSON.</text>
    </svg>
  </div>

  <div class="page-footer">
    <span>SmartNexus — Official User Guide &amp; System Flow Diagrams</span>
    <span>Page 4 of 6</span>
  </div>
</section>

<!-- ==================== PAGE 5 ==================== -->
<section class="page">
  <div class="page-header">
    <h2>College Admin, Super Admin &amp; Role Access Matrix</h2>
    <span class="sec-tag">SECTION 05 · HOW TO USE (3/3)</span>
  </div>

  <div class="two-col" style="margin-bottom:10px;">
    <div class="card white" style="margin-bottom:0;">
      <div class="card-kicker" style="color:#7c3aed;">Persona 4 · Faculty &amp; College Administrator</div>
      <h3>Forms, Approvals, Triage &amp; Live Analytics</h3>
      <ol class="step-list">
        <li><span class="step-num purple">1</span><span><strong>Dynamic Form Builder (<code>/forms</code>):</strong> Create validated custom forms (empty fields &amp; blank options blocked), inspect every submission's full responses on screen, delete obsolete forms, and click <strong>Export Responses CSV</strong>.</span></li>
        <li><span class="step-num purple">2</span><span><strong>Workflow Approval Queue (<code>/admin</code> → College Admin):</strong> Approve or Reject Bonafides, No-Dues clearances, scholarships, and form entries—statuses sync cleanly back to the exact student record.</span></li>
        <li><span class="step-num purple">3</span><span><strong>Campus Operations Triage:</strong> Confirm alumni mentorship slots and update Safety Ticket statuses in <code>/services</code>, confirm/cancel parent calls in <code>/guardian</code>, update official grades in <code>/academics</code>, and publish placement drives/offers in <code>/placements</code>.</span></li>
        <li><span class="step-num purple">4</span><span><strong>Circulars &amp; Live Dept Analytics (<code>/admin</code> &amp; <code>/notifications</code>):</strong> Dispatch multi-channel notices, inspect live workspace-driven department charts, jump directly to open Safety/Meeting queues, and export Department Audit CSV.</span></li>
      </ol>
    </div>

    <div class="card white" style="margin-bottom:0;">
      <div class="card-kicker" style="color:#0f172a;">Persona 5 · Super Admin &amp; Platform Owner</div>
      <h3>118+ Campus Registry &amp; Live Feature Flags</h3>
      <ol class="step-list">
        <li><span class="step-num slate">1</span><span><strong>Multi-Campus Tenant Registry (<code>/admin</code> → Super Admin):</strong> Search and govern all <strong>118+ Maharashtra engineering institutes</strong> by college name, city, 4-digit DTE code, or any of the 6 DTE regions, toggling institutional verification badges live.</span></li>
        <li><span class="step-num slate">2</span><span><strong>Live Enforced Feature Flag Toggles:</strong> Toggle <strong>Smart QR Attendance</strong>, <strong>Smart Nexus AI</strong>, and <strong>Guardian Portal</strong> per campus—toggling a module OFF immediately enforces the pause in the live UI for that institution.</span></li>
        <li><span class="step-num slate">3</span><span><strong>Governance Snapshots &amp; Compliance:</strong> Export the complete platform governance state, tenant flags, and immutable audit log as a structured <strong>JSON Snapshot</strong> for NAAC, NBA, or SOC-2 reviews.</span></li>
        <li><span class="step-num slate">4</span><span><strong>Future Scope Directory (<code>/admin</code> → Future Scope):</strong> Audit and launch all live Part B modules directly from one executive control panel.</span></li>
      </ol>
    </div>
  </div>

  <div class="card white" style="margin-bottom:9px;">
    <div class="card-kicker">Enforced Access Governance (RoleGuard + Sidebar + Database RLS)</div>
    <h3>Role-Based Access Control (RBAC) Capability Matrix</h3>
    <table>
      <thead>
        <tr>
          <th style="width:31%;">Platform Capability / Domain</th>
          <th style="width:13%;">Aspirant</th>
          <th style="width:14%;">Student</th>
          <th style="width:14%;">Guardian</th>
          <th style="width:14%;">College Admin</th>
          <th style="width:14%;">Super Admin</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>MHT-CET Matcher, CAP &amp; Compare</strong></td>
          <td class="tag-ok">Full Access</td>
          <td class="tag-ok">Full Access</td>
          <td class="tag-view">View Only</td>
          <td class="tag-view">View Only</td>
          <td class="tag-ok">Full Access</td>
        </tr>
        <tr>
          <td><strong>Academics, Smart QR &amp; What-If Sim</strong></td>
          <td class="tag-no">—</td>
          <td class="tag-ok">Track + Sim</td>
          <td class="tag-view">Live Digest</td>
          <td class="tag-ok">Official Grades</td>
          <td class="tag-ok">Audit + Flag</td>
        </tr>
        <tr>
          <td><strong>Placement Prep &amp; Drive Management</strong></td>
          <td class="tag-no">—</td>
          <td class="tag-ok">CGPA-Gated</td>
          <td class="tag-no">—</td>
          <td class="tag-ok">Drives &amp; Offers</td>
          <td class="tag-ok">Audit View</td>
        </tr>
        <tr>
          <td><strong>Certificates, Verifier, No-Dues &amp; Fees</strong></td>
          <td class="tag-no">—</td>
          <td class="tag-ok">Request/Pay</td>
          <td class="tag-view">Fee Ledger</td>
          <td class="tag-ok">Approve/Clear</td>
          <td class="tag-ok">Audit View</td>
        </tr>
        <tr>
          <td><strong>Clubs, Voice, Learn &amp; Earn, Marketplace</strong></td>
          <td class="tag-no">—</td>
          <td class="tag-ok">Full Access</td>
          <td class="tag-no">—</td>
          <td class="tag-ok">Triage/Manage</td>
          <td class="tag-ok">Moderation</td>
        </tr>
        <tr>
          <td><strong>Personal Wellness Journal (Privacy)</strong></td>
          <td class="tag-no">—</td>
          <td class="tag-ok">Private Only</td>
          <td class="tag-no">Hidden</td>
          <td class="tag-no">Hidden</td>
          <td class="tag-no">Hidden</td>
        </tr>
        <tr>
          <td><strong>Guardian Portal &amp; Mentor Calls</strong></td>
          <td class="tag-no">—</td>
          <td class="tag-view">Data Source</td>
          <td class="tag-ok">Full Access</td>
          <td class="tag-ok">Confirm/Cancel</td>
          <td class="tag-ok">Audit + Flag</td>
        </tr>
        <tr>
          <td><strong>Dynamic Forms, Approvals &amp; Broadcasts</strong></td>
          <td class="tag-view">Events/Safety</td>
          <td class="tag-ok">Submit/Read</td>
          <td class="tag-view">Role Alerts</td>
          <td class="tag-ok">Build/Approve</td>
          <td class="tag-ok">Global Send</td>
        </tr>
        <tr>
          <td><strong>118+ Tenant Registry &amp; Feature Flags</strong></td>
          <td class="tag-no">—</td>
          <td class="tag-no">—</td>
          <td class="tag-no">—</td>
          <td class="tag-no">—</td>
          <td class="tag-ok">Full Control</td>
        </tr>
        <tr>
          <td><strong>Smart Nexus AI Global Assistant</strong></td>
          <td class="tag-ok">Role-Tuned</td>
          <td class="tag-ok">Role-Tuned</td>
          <td class="tag-ok">Role-Tuned</td>
          <td class="tag-ok">Role-Tuned</td>
          <td class="tag-ok">Toggle ON/OFF</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="callout">
    <strong>Demoing All 5 Personas with the Navbar Role Dropdown:</strong> While signed out, use the <strong>Role Dropdown</strong> in the top navbar (or portal sidebar) to switch seamlessly between <em>Aspirant → Student → Guardian → College Admin → Super Admin</em> during a live walkthrough. When you sign in at <code>/login</code> with a real account, the preview switcher hides automatically and locks your session to your database-verified role.
  </div>

  <div class="page-footer">
    <span>SmartNexus — Official User Guide &amp; System Flow Diagrams</span>
    <span>Page 5 of 6</span>
  </div>
</section>

<!-- ==================== PAGE 6 ==================== -->
<section class="page">
  <div class="page-header">
    <h2>Complete Route &amp; Capability Directory (All 21 Routes)</h2>
    <span class="sec-tag">SECTION 06 · QUICK REFERENCE</span>
  </div>

  <div class="card white" style="margin-bottom:10px;">
    <div class="card-kicker">Full Platform Map</div>
    <h3>Every Live Route Mapped to Core ERP (Part A), Future Scope (Part B) &amp; Allowed Roles</h3>
    <table>
      <thead>
        <tr>
          <th style="width:23%;">Route(s)</th>
          <th style="width:11%;">Scope</th>
          <th style="width:20%;">Allowed Persona(s)</th>
          <th style="width:46%;">Key Capabilities &amp; Safeguards</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><code>/</code> · <code>/discover</code></td>
          <td><span class="pill pill-a">Part A</span></td>
          <td>Public (All Roles)</td>
          <td>118+ Maharashtra directory (6 DTE regions, 36 districts), Category AI Matcher (excludes JoSAA IIT/NIT/IIIT), instant AI college lookup &amp; shortlist</td>
        </tr>
        <tr>
          <td><code>/cap-predictor</code></td>
          <td><span class="pill pill-a">Part A</span></td>
          <td>Public (All Roles)</td>
          <td>DTE CAP category/quota cutoff engine, deduplicated auto-syncing Option Form builder &amp; CSV export</td>
        </tr>
        <tr>
          <td><code>/compare</code></td>
          <td><span class="pill pill-a">Part A</span></td>
          <td>Public (All Roles)</td>
          <td>2–3 unique college comparison (duplicate slots blocked), SVG Radar Chart, Weighted Decision Matrix &amp; CSV export</td>
        </tr>
        <tr>
          <td><code>/college/[id]/reality-check</code></td>
          <td><span class="pill pill-a">Part A</span></td>
          <td>Public (All Roles)</td>
          <td>118+ campus switcher, 4-yr placement trends, 4-yr TCO/Payback simulator, Gemini claims audit &amp; filtered peer reviews</td>
        </tr>
        <tr>
          <td><code>/login</code> · <code>/dashboard</code></td>
          <td><span class="pill pill-a">Part A</span></td>
          <td>All 5 Roles</td>
          <td>5-role Supabase Auth sign-in/up with role metadata, cloud workspace sync, role-aware KPI overview &amp; Quick Hub</td>
        </tr>
        <tr>
          <td><code>/academics</code></td>
          <td><span class="pill pill-a">Part A</span> <span class="pill pill-b">Part B</span></td>
          <td>Student · Staff</td>
          <td>Dynamic SPPU SGPA/CGPA chart, 75% Attendance Guard, Smart QR (30s cooldown + flag), student What-If Simulator &amp; staff grade edits</td>
        </tr>
        <tr>
          <td><code>/placements</code> · <code>/projects</code></td>
          <td><span class="pill pill-a">Part A</span></td>
          <td>Student · Staff</td>
          <td>DSA/Core CS prep tracker, CGPA-gated recruitment drives (T&amp;P Admin owns drives/offers), Capstone milestones &amp; internships</td>
        </tr>
        <tr>
          <td><code>/documents</code></td>
          <td><span class="pill pill-a">Part A</span> <span class="pill pill-b">Part B</span></td>
          <td>Student · Guardian · Staff</td>
          <td>Bonafide/Transcript requests, SHA-256 &amp; <code>?verify=</code> Skill Passport verifier, 6-dept No-Dues (auto-clears at ₹0 fee balance) &amp; MahaDBT</td>
        </tr>
        <tr>
          <td><code>/clubs</code> · <code>/voice</code> · <code>/learn-and-earn</code></td>
          <td><span class="pill pill-a">Part A</span></td>
          <td>Student · Staff</td>
          <td>Supabase clubs + event RSVPs, Campus Voice AI Smart Triage, deduplicated skill inventory, paid campus gigs &amp; tracked enrollments</td>
        </tr>
        <tr>
          <td><code>/marketplace</code> · <code>/services</code></td>
          <td><span class="pill pill-b">Part B</span></td>
          <td>Student · Staff</td>
          <td>Ownership-guarded marketplace, SIH squads (Disband Squad), alumni mentorship, live Smart Library seats, private wellness &amp; MH helplines</td>
        </tr>
        <tr>
          <td><code>/forms</code> · <code>/notifications</code></td>
          <td><span class="pill pill-a">Part A</span> <span class="pill pill-b">Part B</span></td>
          <td>Role-Filtered</td>
          <td>Validated Dynamic Form Builder + response inspector + delete/CSV, Workflow Engine &amp; role-filtered omnichannel circulars</td>
        </tr>
        <tr>
          <td><code>/guardian</code> · <code>/profile</code></td>
          <td><span class="pill pill-a">Part A</span> <span class="pill pill-b">Part B</span></td>
          <td>Guardian · All Roles</td>
          <td>Ward PRN live parent portal (flag-controlled) with Safety KPI &amp; mentor booking; role-aware Profile + verifiable Digital Skill Passport</td>
        </tr>
        <tr>
          <td><code>/admin</code> + Smart Nexus AI</td>
          <td><span class="pill pill-a">Part A</span> <span class="pill pill-b">Part B</span></td>
          <td>College Admin · Super Admin</td>
          <td>Live dept analytics CSV, strict approval queue, 118+ MH multi-tenant registry, instant feature flags &amp; role-aware Smart Nexus AI</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="three-col">
    <div class="card">
      <div class="card-kicker">Database &amp; Cloud Sync</div>
      <h3>Supabase Postgres</h3>
      <p>26 relational tables with hardened RLS policies, <code>is_campus_admin()</code> privilege enforcement, cross-device <code>workspace_snapshots</code>, and seeded Maharashtra colleges, clubs, issues, events, opportunities, and linked reviews.</p>
    </div>
    <div class="card">
      <div class="card-kicker">Protected AI Intelligence</div>
      <h3>5 Guarded Gemini Routes</h3>
      <p><code>/recommend</code>, <code>/analyze</code>, <code>/classify-issue</code>, <code>/lookup-college</code>, and <code>/chat</code> run strictly server-side with same-origin validation, per-user/IP rate limits, input sanitization, and retry backoff.</p>
    </div>
    <div class="card">
      <div class="card-kicker">Verified Production Quality</div>
      <h3>End-to-End Tested</h3>
      <p>118+ unique-DTE Maharashtra campuses verified with zero duplicate codes, automated unit tests passing, clean production Next.js 16 build &amp; ESLint pass, and live Chromium verification across all 5 user roles.</p>
    </div>
  </div>

  <div class="page-footer">
    <span>SmartNexus — Official User Guide &amp; System Flow Diagrams · Verified Statewide Build</span>
    <span>Page 6 of 6</span>
  </div>
</section>

</body>
</html>`;

const server = createServer((_req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
});

await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
const address = server.address();
const port = typeof address === 'object' && address ? address.port : 0;
const url = `http://127.0.0.1:${port}/`;

try {
  await execFileAsync('playwright-cli', ['open', url]);
  await execFileAsync('playwright-cli', ['pdf', `--filename=${pdfPath}`]);
} finally {
  try {
    await execFileAsync('playwright-cli', ['close']);
  } catch {
    // ignore close errors
  }
  server.close();
}

console.log(`Updated PDF successfully at ${pdfPath}`);
