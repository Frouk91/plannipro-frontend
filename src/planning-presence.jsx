import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { createPortal } from "react-dom";




const API = "https://plannipro-backend.onrender.com/api";
const DAYS_FR = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const MONTHS_FR = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
const COLORS = [
  "#6366f1", "#818cf8", "#3b82f6", "#0ea5e9", "#06b6d4", "#8b5cf6", "#a855f7", "#d946ef",
  "#10b981", "#14b8a6", "#22c55e", "#84cc16", "#65a30d",
  "#f59e0b", "#eab308", "#f97316", "#fb923c",
  "#ef4444", "#dc2626", "#ec4899", "#f43f5e", "#DB6B97", "#5B8DEF",
  "#64748b", "#475569", "var(--t323236)", "#78716c", "#92400e",
];
const AGENT_ALLOWED_CODES = ["cp", "_cp", "rtt", "_rtt", "teletravail", "pont", "veille_de_cp", "veille_de_ferie"];
const PRESENCE_CODES = ["rueil", "paris"];
function isPresenceType(t) { return PRESENCE_CODES.includes((t.code || "").toLowerCase()) || ["rueil", "paris"].includes((t.label || "").toLowerCase()); }
function isPresenceCode(code, label) { return PRESENCE_CODES.includes((code || "").toLowerCase()) || ["rueil", "paris"].includes((label || "").toLowerCase()); }
function isExceptional(leave, leaveTypes) {
  if (!leave) return false;
  if (leave.is_exceptional) return true;
  // Fallback : vérifier dans la liste des types de congés par code
  if (leaveTypes && leave.code) {
    const lt = leaveTypes.find(t => t.code === leave.code);
    return !!(lt && lt.is_exceptional);
  }
  return false;
}

const GLOBAL_STYLE = `
  .sc { background: var(--t222226); border: 1px solid rgba(var(--ink),0.09); border-radius: 18px; padding: 20px 22px; display: flex; flex-direction: column; gap: 18px; transition: transform .2s ease, border-color .2s ease, box-shadow .2s ease; }
  .sc:hover { transform: translateY(-2px); border-color: color-mix(in srgb, var(--c) 50%, transparent); box-shadow: 0 10px 26px rgba(0,0,0,0.14); }
  .sc-top { display: flex; align-items: center; gap: 12px; }
  .sc-chip { width: 44px; height: 44px; border-radius: 14px; display: grid; place-items: center; flex-shrink: 0; color: var(--c); background: linear-gradient(145deg, color-mix(in srgb, var(--c) 26%, transparent), color-mix(in srgb, var(--c) 9%, transparent)); border: 1px solid color-mix(in srgb, var(--c) 32%, transparent); box-shadow: inset 0 1px 0 rgba(255,255,255,0.06); transition: transform .2s ease; }
  .sc:hover .sc-chip { transform: scale(1.06); }
  .sc-label { font-size: 13.5px; font-weight: 700; color: var(--te2e8f0); letter-spacing: 0.1px; }
  .sc-value { font-size: 40px; font-weight: 800; line-height: 1; letter-spacing: -1.5px; color: var(--tf1f5f9); font-variant-numeric: tabular-nums; margin-bottom: 14px; }
  .sc-value.is-zero { color: var(--t7f8cab); }
  .sc-unit { font-size: 14px; font-weight: 600; letter-spacing: 0; color: var(--t9aa6bd); margin-left: 7px; }
  .sc-bar { height: 6px; border-radius: 99px; background: rgba(var(--ink),0.08); overflow: hidden; }
  .sc-fill { height: 100%; border-radius: 99px; background: var(--c); transition: width .7s ease; }
  .sc-foot { display: flex; justify-content: space-between; gap: 8px; margin-top: 9px; font-size: 11.5px; color: var(--t9aa6bd); }
  .sc-periods { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .sc-period { background: rgba(var(--ink),0.04); border: 1px solid rgba(var(--ink),0.06); border-radius: 13px; padding: 12px 14px 0; }
  .sc-period .sc-value { font-size: 32px; margin: 12px 0 14px; }
  .sc-period-label { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; font-size: 11px; font-weight: 600; color: var(--t9aa6bd); }
  .sc-tag { font-size: 10px; font-weight: 700; letter-spacing: 0.4px; text-transform: uppercase; padding: 2px 8px; border-radius: 99px; color: var(--t9aa6bd); background: rgba(var(--ink),0.08); }
  .sc-tag-on { color: var(--c); background: color-mix(in srgb, var(--c) 16%, transparent); }
  .sc-summary { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 2px 4px 2px; font-size: 13px; color: var(--t9aa6bd); }
  .sc-summary-period { font-weight: 700; color: var(--te2e8f0); font-size: 14px; }
  .sc-summary strong { color: var(--tf1f5f9); font-size: 15px; }
  :root { --ink: 255,255,255; --wkmix:#202024; --wkhead:#242428; --wkcell:#242428; --wktext:#4a5878; --tOk:#6ee7b7; --tRed:#f87171; --tRed2:#fca5a5; --tMgr:#a78bfa; --tSky:#38bdf8; --tToday:#a5b4fc; --thead:#242428; --side1:22,22,26; --side2:28,28,32; --tAccA: #fbbf24; --tAccP: #5eead4; --team-text-mix: #ffffff; --team-text-pct: 38%; color-scheme: dark; --t323236:#323236; --t5a92c8:#5a92c8; --tf1f5f9:#f1f5f9; --t94a3b8:#94a3b8; --t7f8cab:#7f8cab; --t4a4a4e:#4a4a4e; --t151519:#151519; --te2e8f0:#e2e8f0; --t36363a:#36363a; --t222226:#222226; --t2a2a2f:#2a2a2f; --t9aa6bd:#9aa6bd; --tf3f4f6:#f3f4f6; --t2a2a2e:#2a2a2e; --t202024:#202024; --t1c1c20:#1c1c20; --t26262b:#26262b; --teff6ff:#eff6ff; --tf0f9ff:#f0f9ff; --tf8fafc:#f8fafc; --t17171b:#17171b; --t18181b:#18181b; --t212125:#212125; --t8493b0:#8493b0; --t242428:#242428; --tc7d0e2:#c7d0e2; --te6ebf5:#e6ebf5; --t26262a:#26262a; --t1f1f23:#1f1f23; --t2c2c30:#2c2c30; --tcbd5e1:#cbd5e1; --t374151:#374151; --te5e7eb:#e5e7eb; --tA9CCEC:#A9CCEC; --t6ee7b7:#6ee7b7; --tfbbf24:#fbbf24; --tfca5a5:#fca5a5;  --tA9CCEC:#A9CCEC; --tC5DDF3:#C5DDF3; --te0e7ff:#e0e7ff; }
  :root[data-theme="light"] { --ink: 23,32,45; --wkmix:#c3c9d4; --wkhead:#b9c0cc; --wkcell:#c7ccd6; --wktext:#2f3a52; --tOk:#047857; --tRed:#b91c1c; --tRed2:#b91c1c; --tMgr:#5b21b6; --tSky:#0369a1; --tToday:#1e4a7a; --thead:#cfd4dc; --side1:205,209,217; --side2:212,216,224; --tAccA: #92400e; --tAccP: #0f766e; --team-text-mix: #0b1220; --team-text-pct: 72%; --panel: 232,234,238; color-scheme: light; --t323236:#c3c9d3; --t5a92c8:#3F76AE; --tf1f5f9:#1f2937; --t94a3b8:#4b5563; --t7f8cab:#4b5563; --t4a4a4e:#c3c9d3; --t151519:#d9dce2; --te2e8f0:#1f2937; --t36363a:#c3c9d3; --t222226:#e8eaee; --t2a2a2f:#dfe2e8; --t9aa6bd:#4b5563; --tf3f4f6:#1f2937; --t2a2a2e:#dfe2e8; --t202024:#e8eaee; --t1c1c20:#e8eaee; --t26262b:#e8eaee; --teff6ff:#1f2937; --tf0f9ff:#1f2937; --tf8fafc:#1f2937; --t17171b:#d9dce2; --t18181b:#d9dce2; --t212125:#e8eaee; --t8493b0:#4b5563; --t242428:#e8eaee; --tc7d0e2:#1f2937; --te6ebf5:#1f2937; --t26262a:#e8eaee; --t1f1f23:#e8eaee; --t2c2c30:#dfe2e8; --tcbd5e1:#1f2937; --t374151:#c3c9d3; --te5e7eb:#1f2937; --tA9CCEC:#245280; --t6ee7b7:#047857; --tfbbf24:#b45309; --tfca5a5:#b91c1c;  --tA9CCEC:#1e4a7a; --tC5DDF3:#1e4a7a; --te0e7ff:#1e3a5f; }

  @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700;800&family=Outfit:wght@300;400;500;600;700;800&display=swap');

  /* ═══════════════════════════════════════════════
     DESIGN TOKENS — PlanniPro Design System v2
  ═══════════════════════════════════════════════ */
  :root {
    /* Brand */
    --brand-primary: #3F76AE;
    --brand-primary-light: var(--t5a92c8);
    --brand-primary-dark: #335F8D;
    --brand-accent: #06b6d4;
    --brand-accent-light: #22d3ee;

    /* Surfaces */
    --surface-0: rgba(var(--panel,21,21,25),1);
    --surface-1: rgba(var(--panel,26,26,30),0.95);
    --surface-2: rgba(var(--panel,33,33,37),0.85);
    --surface-glass: rgba(var(--ink),0.032);
    --surface-glass-hover: rgba(var(--ink),0.055);
    --surface-glass-active: rgba(63,118,174,0.12);

    /* Borders */
    --border-subtle: rgba(var(--ink),0.06);
    --border-default: rgba(var(--ink),0.09);
    --border-strong: rgba(var(--ink),0.15);
    --border-brand: rgba(63,118,174,0.4);

    /* Text */
    --text-primary: var(--tf1f5f9);
    --text-secondary: var(--t94a3b8);
    --text-tertiary: var(--t7f8cab);
    --text-muted: var(--t4a4a4e);

    /* Status */
    --status-success: #10b981;
    --status-warning: #f59e0b;
    --status-danger: #ef4444;
    --status-info: #3b82f6;

    /* Spacing scale (4px base) */
    --sp-1: 4px;  --sp-2: 8px;  --sp-3: 12px; --sp-4: 16px;
    --sp-5: 20px; --sp-6: 24px; --sp-8: 32px; --sp-10: 40px;

    /* Radius */
    --r-sm: 8px; --r-md: 12px; --r-lg: 16px; --r-xl: 20px; --r-2xl: 28px; --r-full: 9999px;

    /* Blur */
    --blur-sm: blur(8px);
    --blur-md: blur(20px);
    --blur-lg: blur(40px);

    /* Shadows */
    --shadow-sm: 0 1px 3px rgba(0,0,0,0.3), 0 1px 2px rgba(0,0,0,0.2);
    --shadow-md: 0 4px 16px rgba(0,0,0,0.4), 0 2px 6px rgba(0,0,0,0.25);
    --shadow-lg: 0 12px 40px rgba(0,0,0,0.5), 0 4px 16px rgba(0,0,0,0.3);
    --shadow-xl: 0 24px 64px rgba(0,0,0,0.6), 0 8px 24px rgba(0,0,0,0.35);
    --shadow-brand: 0 4px 20px rgba(63,118,174,0.35);
    --shadow-brand-lg: 0 8px 32px rgba(63,118,174,0.5);

    /* Easing */
    --ease-spring: cubic-bezier(0.34,1.56,0.64,1);
    --ease-out-quint: cubic-bezier(0.22,1,0.36,1);
    --ease-in-out: cubic-bezier(0.4,0,0.2,1);
  }

  /* ═══════════════════════════════════════════════
     RESET & BASE
  ═══════════════════════════════════════════════ */
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Outfit', system-ui, sans-serif;
    background: var(--t151519);
    min-height: 100vh;
    color: var(--text-primary);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  /* ═══════════════════════════════════════════════
     SCROLLBAR
  ═══════════════════════════════════════════════ */
  ::-webkit-scrollbar { width: 4px; height: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgba(99,102,241,0.3); border-radius: var(--r-full); transition: background 0.2s; }
  ::-webkit-scrollbar-thumb:hover { background: rgba(99,102,241,0.6); }
  ::-webkit-scrollbar-corner { background: transparent; }

  /* ═══════════════════════════════════════════════
     KEYFRAMES — Animation Library
  ═══════════════════════════════════════════════ */
  @keyframes fadeIn   { from { opacity:0; transform:translateY(6px);  } to { opacity:1; transform:translateY(0);  } }
  @keyframes fadeUp   { from { opacity:0; transform:translateY(18px); } to { opacity:1; transform:translateY(0);  } }
  @keyframes fadeDown { from { opacity:0; transform:translateY(-12px);} to { opacity:1; transform:translateY(0);  } }
  @keyframes slideIn  { from { opacity:0; transform:scale(0.96) translateY(-6px); } to { opacity:1; transform:scale(1) translateY(0); } }
  @keyframes popIn    { 0% { opacity:0; transform:scale(0.92) translateY(8px); } 60% { transform:scale(1.015); } 100% { opacity:1; transform:scale(1) translateY(0); } }
  @keyframes modalIn  { 0% { opacity:0; transform:translate(-50%,-48%) scale(0.94); } 60% { transform:translate(-50%,-50.5%) scale(1.01); } 100% { opacity:1; transform:translate(-50%,-50%) scale(1); } }
  @keyframes modalPop { from { opacity:0; transform:scale(0.95) translateY(8px); } to { opacity:1; transform:scale(1) translateY(0); } }
  @keyframes scaleIn  { from { opacity:0; transform:scale(0.9);  } to { opacity:1; transform:scale(1);  } }
  @keyframes spin     { to { transform:rotate(360deg); } }
  @keyframes shimmer  { 0% { background-position:-1000px 0; } 100% { background-position:1000px 0; } }
  @keyframes toastIn  { from { opacity:0; transform:translateX(24px) scale(0.95); } to { opacity:1; transform:translateX(0) scale(1); } }
  @keyframes progressDrain { from { width:100%; } to { width:0%; } }
  @keyframes loadBar  { 0%{width:0%} 100%{width:100%} }
  @keyframes dotBounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-8px)} }

  /* Pulse & Glow */
  @keyframes pulse       { 0%,100%{opacity:0.3} 50%{opacity:1} }
  @keyframes pulseRing   { 0%{transform:scale(1); opacity:0.8} 100%{transform:scale(2.2); opacity:0} }
  @keyframes glow        { 0%,100%{box-shadow:0 0 8px rgba(99,102,241,0.3);} 50%{box-shadow:0 0 24px rgba(99,102,241,0.65);} }
  @keyframes glowOrange  { 0%,100%{box-shadow:0 0 8px rgba(245,158,11,0.4);} 50%{box-shadow:0 0 20px rgba(245,158,11,0.8);} }

  /* Badge */
  @keyframes badgePulse  { 0%,100%{opacity:1; transform:scale(1);} 50%{opacity:0.85; transform:scale(1.06);} }
  @keyframes badgeBounce { 0%,100%{transform:translateY(0);} 50%{transform:translateY(-3px);} }

  /* View transitions */
  @keyframes viewFadeIn  { 0%{opacity:0; transform:translateY(10px) scale(0.99);} 100%{opacity:1; transform:translateY(0) scale(1);} }
  @keyframes viewFadeOut { 0%{opacity:1; transform:translateY(0);} 100%{opacity:0; transform:translateY(-8px);} }
  @keyframes viewSlideIn { 0%{opacity:0; transform:translateX(-24px);} 100%{opacity:1; transform:translateX(0);} }
  @keyframes cascadeIn   { 0%{opacity:0; transform:translateY(14px);} 100%{opacity:1; transform:translateY(0);} }
  @keyframes slideInLeft2  { 0%{opacity:0; transform:translateX(-20px);} 100%{opacity:1; transform:translateX(0);} }
  @keyframes slideInRight2 { 0%{opacity:0; transform:translateX(20px);} 100%{opacity:1; transform:translateX(0);} }
  @keyframes slideInUp   { from{opacity:0; transform:translateY(30px);} to{opacity:1; transform:translateY(0);} }

  /* Nav item stagger */
  @keyframes navItemIn { 0%{opacity:0; transform:translateX(-16px);} 100%{opacity:1; transform:translateX(0);} }

  /* Sidebar active indicator sweep */
  @keyframes indicatorIn { from{height:0; opacity:0;} to{height:60%; opacity:1;} }

  /* Aurora */
  @keyframes aurora1 { 0%,100%{transform:translate(0,0) scale(1);} 33%{transform:translate(60px,-40px) scale(1.12);} 66%{transform:translate(-30px,50px) scale(0.92);} }
  @keyframes aurora2 { 0%,100%{transform:translate(0,0) scale(1);} 33%{transform:translate(-80px,30px) scale(1.08);} 66%{transform:translate(50px,-60px) scale(1.18);} }
  @keyframes aurora3 { 0%,100%{transform:translate(0,0) scale(1);} 50%{transform:translate(40px,40px) scale(1.22);} }

  /* Particle */
  @keyframes particle { 0%{transform:translateY(0) scale(1);opacity:0;} 20%{opacity:1;} 80%{opacity:1;} 100%{transform:translateY(-120px) scale(0.4);opacity:0;} }
  @keyframes floatIllus { 0%,100%{transform:translateY(0);} 50%{transform:translateY(-8px);} }
  @keyframes markPop { 0%,100%{transform:scale(1); opacity:0.7;} 50%{transform:scale(1.3); opacity:1;} }
  @keyframes handTick { 0%{transform:rotate(0deg);} 100%{transform:rotate(360deg);} }
  @keyframes handTickMin { 0%{transform:rotate(0deg);} 100%{transform:rotate(360deg);} }
  @keyframes glowPulse { 0%,100%{box-shadow:0 0 40px rgba(99,102,241,0.3),0 25px 50px rgba(0,0,0,0.5);} 50%{box-shadow:0 0 80px rgba(99,102,241,0.5),0 25px 50px rgba(0,0,0,0.5);} }
  @keyframes clockRing { 0%,100%{transform:rotate(0deg);} 10%{transform:rotate(-8deg);} 20%{transform:rotate(8deg);} 30%{transform:rotate(-6deg);} 40%{transform:rotate(6deg);} 50%{transform:rotate(-3deg);} 60%{transform:rotate(3deg);} 70%,100%{transform:rotate(0deg);} }
  @keyframes bellBounce { 0%,100%{transform:translateY(0);} 25%{transform:translateY(-3px);} 75%{transform:translateY(2px);} }
  @keyframes pencilWiggle { 0%,90%,100%{transform:rotate(-18deg);} 92%{transform:rotate(-22deg);} 96%{transform:rotate(-14deg);} }
  @keyframes shooting { 0%{transform:translateX(0) translateY(0) rotate(-35deg); opacity:0;} 3%{opacity:1;} 70%{opacity:1;} 100%{transform:translateX(-900px) translateY(500px) rotate(-35deg); opacity:0;} }
  @keyframes badgeShimmer { 0%{background-position:-1000px 0;} 100%{background-position:1000px 0;} }
  @keyframes badgeGlow { 0%,100%{box-shadow:0 0 8px rgba(245,158,11,0.4);} 50%{box-shadow:0 0 16px rgba(245,158,11,0.7);} }

  .badge-pending { animation: badgePulse 2s ease-in-out infinite; }
  .badge-glow    { }
  .badge-bounce  { animation: badgeBounce 1.5s ease-in-out infinite; }
  .badge-shimmer { background: linear-gradient(90deg,rgba(var(--ink),0) 0%,rgba(var(--ink),0.3) 50%,rgba(var(--ink),0) 100%); background-size:1000px 100%; animation:badgeShimmer 3s linear infinite; }

  .view-container    { animation: viewFadeIn 0.45s var(--ease-spring) forwards; }
  .view-container.exit { animation: viewFadeOut 0.3s ease-out forwards; }
  .subview-container { animation: viewSlideIn 0.38s var(--ease-spring) forwards; }
  .row-animate       { animation: cascadeIn 0.5s var(--ease-spring) forwards; opacity:0; }
  .request-animate   { animation: slideInLeft2 0.4s var(--ease-spring) forwards; opacity:0; }
  .card-animate      { animation: popIn 0.5s var(--ease-spring) forwards; opacity:0; }

  .glow         { }
  .pending-glow { }

  /* ═══════════════════════════════════════════════
     SHOOTING STARS & STAR DOTS (Login page)
  ═══════════════════════════════════════════════ */

  /* ═══════════════════════════════════════════════
     CELL HOVER — Planning table
  ═══════════════════════════════════════════════ */
  .cell-hover { transition: background 0.15s ease, box-shadow 0.15s ease; }
  .cell-hover:hover { background: rgba(99,102,241,0.07) !important; box-shadow: inset 0 0 0 1.5px rgba(99,102,241,0.22) !important; }

  /* ═══════════════════════════════════════════════
     NAV BUTTONS — Sidebar
  ═══════════════════════════════════════════════ */
  .nav-btn {
    transition: all 0.22s var(--ease-out-quint);
    position: relative;
    overflow: hidden;
  }
  .nav-btn::before {
    content: '';
    position: absolute;
    left: 0; top: 50%; transform: translateY(-50%);
    width: 3px; height: 0;
    background: linear-gradient(180deg, var(--brand-primary), var(--brand-accent));
    border-radius: 0 var(--r-sm) var(--r-sm) 0;
    transition: height 0.28s var(--ease-spring);
    opacity: 0;
  }
  .nav-btn-active::before {
    height: 60%;
    opacity: 1;
    animation: indicatorIn 0.3s var(--ease-spring) forwards;
  }
  .nav-btn:not(.nav-btn-active):hover {
    background: var(--surface-glass-hover) !important;
    color: var(--te2e8f0) !important;
    transform: translateX(2px);
  }
  .nav-btn-active {
    background: linear-gradient(135deg, rgba(99,102,241,0.18), rgba(6,182,212,0.1)) !important;
    box-shadow: inset 0 0 0 1px rgba(99,102,241,0.2), 0 2px 12px rgba(99,102,241,0.12) !important;
  }

  /* ═══════════════════════════════════════════════
     BUTTONS
  ═══════════════════════════════════════════════ */
  button { transition: all 0.2s var(--ease-out-quint); }
  button:active { transform: scale(0.97) !important; }

  .btn-primary {
    background: linear-gradient(135deg, var(--brand-primary), var(--brand-primary-light));
    color: #fff;
    box-shadow: var(--shadow-brand);
    padding: 10px 18px;
    border-radius: var(--r-md);
    border: none;
    font-size: 13px; font-weight: 700;
    cursor: pointer;
    transition: all 220ms var(--ease-out-quint);
    letter-spacing: 0.2px;
    position: relative; overflow: hidden;
  }
  .btn-primary::after {
    content:''; position:absolute; inset:0;
    background: linear-gradient(135deg, rgba(var(--ink),0.12), transparent);
    opacity:0; transition: opacity 0.2s ease;
    pointer-events: none;
  }
  .btn-primary:hover { box-shadow: var(--shadow-brand-lg); transform: translateY(-1px); }
  .btn-primary:hover::after { opacity: 1; }

  .btn-secondary {
    background: var(--surface-glass);
    color: var(--text-primary);
    border: 1px solid var(--border-default);
    border-radius: var(--r-md);
    padding: 9px 16px;
    font-size: 13px; font-weight: 500;
    cursor: pointer;
    transition: all 0.2s ease;
  }
  .btn-secondary:hover { background: var(--surface-glass-hover); border-color: var(--border-strong); }

  .btn-danger {
    background: linear-gradient(135deg,#ef4444,#f87171);
    color:#fff;
    box-shadow:0 4px 14px rgba(239,68,68,0.3);
    border-radius: var(--r-md);
    border: none; cursor: pointer; font-weight: 700;
  }
  .btn-danger:hover { box-shadow:0 6px 22px rgba(239,68,68,0.45); transform:translateY(-1px); }

  .btn-edit {
    padding: 5px 12px; border-radius: var(--r-sm);
    border: 1.5px solid rgba(var(--ink),0.08); background: var(--t36363a);
    cursor: pointer; font-size: 11px; color: #3F76AE; font-weight: 600;
    transition: all 150ms var(--ease-out-quint);
  }
  .btn-edit:hover { background: var(--brand-primary); color: #fff; border-color: var(--brand-primary); transform: translateY(-1px); box-shadow: 0 3px 10px rgba(63,118,174,0.3); }

  .btn-delete {
    padding: 5px 9px; border-radius: var(--r-sm);
    border: 1.5px solid rgba(229,25,25,0.35); background: var(--t36363a);
    cursor: pointer; font-size: 12px; color: #ef4444; font-weight: 700;
    transition: all 150ms var(--ease-out-quint);
  }
  .btn-delete:hover { background: #ef4444; color: #fff; transform: translateY(-1px); box-shadow: 0 3px 10px rgba(239,68,68,0.3); }

  /* ═══════════════════════════════════════════════
     INPUTS
  ═══════════════════════════════════════════════ */
  .input-field {
    width: 100%; padding: 10px 14px;
    border-radius: var(--r-md);
    border: 1.5px solid var(--border-default);
    background: var(--surface-glass);
    color: var(--text-primary); font-size: 14px;
    transition: all 0.2s ease; outline: none;
    font-family: 'Outfit', sans-serif;
  }
  .input-field:focus { border-color: var(--brand-primary); box-shadow: 0 0 0 3px rgba(63,118,174,0.16); background: rgba(var(--ink),0.05); }
  .input-field::placeholder { color: var(--text-tertiary); }

  .select-field {
    width: 100%; padding: 10px 14px;
    border-radius: var(--r-md);
    border: 1.5px solid var(--border-default);
    background: var(--surface-glass);
    color: var(--text-primary); font-size: 14px;
    transition: all 0.2s ease; cursor: pointer; outline: none;
    font-family: 'Outfit', sans-serif;
  }
  .select-field:focus { border-color: var(--brand-primary); box-shadow: 0 0 0 3px rgba(99,102,241,0.16); }
  .select-field option { background: var(--t323236); color: var(--text-primary); }
  input:focus, textarea:focus, select:focus { box-shadow: 0 0 0 3px rgba(99,102,241,0.18) !important; }
  select { appearance: none; }
  select option { background: var(--t323236); color: var(--text-primary); padding: 8px; }
  select option:checked { background: var(--brand-primary); color: #fff; }

  /* ═══════════════════════════════════════════════
     LABELS & BADGES
  ═══════════════════════════════════════════════ */
  .label { display:block; font-size:11px; font-weight:700; color:var(--text-tertiary); margin-bottom:5px; text-transform:uppercase; letter-spacing:0.7px; }
  .badge { display:inline-flex; align-items:center; padding:3px 10px; border-radius:var(--r-full); font-size:11px; font-weight:700; letter-spacing:0.2px; gap:5px; }
  .badge-primary { background:rgba(99,102,241,0.12); color:#a5b4fc; border:1px solid rgba(99,102,241,0.22); }
  .badge-danger  { background:rgba(239,68,68,0.1); color:#fca5a5; border:1px solid rgba(239,68,68,0.22); }
  .badge-success { background:rgba(34,197,94,0.1); color:#86efac; border:1px solid rgba(34,197,94,0.22); }

  /* ═══════════════════════════════════════════════
     MODALS — Glass morphism
  ═══════════════════════════════════════════════ */
  .modal-header {
    padding: 22px 28px 18px;
    background: var(--t36363a);
    color: #fff;
    border-radius: var(--r-xl) var(--r-xl) 0 0;
    position: relative; overflow: hidden;
  }
  .modal-header::before {
    content: ''; position: absolute;
    top: -50%; right: -10%; width: 220px; height: 220px;
    background: rgba(var(--ink),0.07); border-radius: 50%;
    pointer-events: none;
  }
  .modal-header::after {
    content: ''; position: absolute;
    bottom: -60%; left: -5%; width: 160px; height: 160px;
    background: rgba(var(--ink),0.04); border-radius: 50%;
    pointer-events: none;
  }
  .modal-body   { padding: 20px 28px; }
  .modal-footer { padding: 16px 28px; border-top: 1px solid var(--border-subtle); display: flex; gap: 12px; justify-content: flex-end; }

  /* ═══════════════════════════════════════════════
     CARDS
  ═══════════════════════════════════════════════ */
  .card {
    background: var(--surface-glass);
    border: 1px solid var(--border-subtle);
    border-radius: var(--r-lg);
    padding: 16px;
    transition: all 0.25s var(--ease-out-quint);
    position: relative; overflow: hidden;
  }
  .card::before {
    content: ''; position: absolute;
    inset: 0; border-radius: inherit;
    background: linear-gradient(135deg, rgba(var(--ink),0.03), transparent);
    pointer-events: none;
  }
  .card:hover { transform: translateY(-2px); box-shadow: var(--shadow-lg); border-color: var(--border-default); }

  /* ═══════════════════════════════════════════════
     CONTEXT MENU — Premium floating surface
  ═══════════════════════════════════════════════ */
  .context-menu {
    background: linear-gradient(145deg, rgba(var(--panel,29,29,33),0.98), rgba(var(--panel,41,41,45),0.97));
    backdrop-filter: var(--blur-lg);
    -webkit-backdrop-filter: var(--blur-lg);
    border-radius: var(--r-lg);
    border: 1px solid var(--border-default);
    box-shadow: var(--shadow-xl), 0 0 0 1px rgba(var(--ink),0.04) inset;
    overflow: hidden;
    animation: popIn 0.22s var(--ease-spring);
  }
  .context-menu-item {
    padding: 10px 16px;
    border-bottom: 1px solid var(--border-subtle);
    font-size: 11px; color: var(--text-secondary); font-weight: 700;
    background: rgba(var(--ink),0.02); letter-spacing: 0.4px;
    text-transform: uppercase;
  }
  .context-menu button { transition: all 0.15s ease; }
  .context-menu button:hover { background: var(--surface-glass-hover) !important; padding-left: 20px !important; }

  /* ═══════════════════════════════════════════════
     HALF-DAY TOOLTIP
  ═══════════════════════════════════════════════ */
  /* Tooltip via portail React — voir composant PlanningTooltip */
  .half-tooltip { position: relative; }

  /* Permettre aux tooltips de dépasser les cellules du tableau */
  td { overflow: visible !important; }

  /* ═══════════════════════════════════════════════
     BTN CONGE EXPAND
  ═══════════════════════════════════════════════ */
  .btn-conge-expand {
    display: flex; align-items: center; justify-content: flex-start;
    width: 32px; height: 32px; padding: 0 9px;
    background: linear-gradient(135deg, #3F76AE, var(--t5a92c8));
    color: white; border: none; border-radius: var(--r-full);
    cursor: pointer; overflow: hidden;
    transition: width 0.32s var(--ease-spring), box-shadow 0.2s ease;
    box-shadow: 0 4px 14px rgba(63,118,174,0.35); flex-shrink: 0;
  }
  .btn-conge-expand svg { flex-shrink: 0; width: 14px; height: 14px; }
  .btn-conge-expand .btn-label {
    font-family: 'Outfit', sans-serif; font-weight: 700; font-size: 12px;
    white-space: nowrap; opacity: 0;
    transition: opacity 0.15s ease-out 0.1s; margin-left: 7px;
  }
  .btn-conge-expand:hover { width: 178px; box-shadow: 0 8px 22px rgba(63,118,174,0.4); }
  .btn-conge-expand:hover .btn-label { opacity: 1; }

  /* ═══════════════════════════════════════════════
     STATS CARDS
  ═══════════════════════════════════════════════ */
    background: linear-gradient(160deg, var(--t222226) 0%, var(--t2a2a2f) 100%);
    border: 1px solid rgba(var(--ink),0.08);
    border-radius: var(--r-xl);
    padding: 26px 24px;
    box-shadow: 0 2px 14px rgba(var(--panel,41,41,45),0.05), 0 1px 3px rgba(0,0,0,0.03);
    position: relative; overflow: hidden;
    transition: all 340ms var(--ease-spring);
    cursor: default; height: 204px;
    display: flex; flex-direction: column; justify-content: center;
  }

  select option { background: var(--t222226); color: var(--te2e8f0); }
  *, *::before, *::after { animation-iteration-count: 1 !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
  [style*="spin "], [style*="gearCW"], [style*="gearCCW"], [style*="loadBar"], [style*="dotBounce"] { animation-iteration-count: infinite !important; }
`;




// ─── JOURS FÉRIÉS FRANÇAIS ───
function getEaster(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mo - 1, da);
}
function getFeries(year) {
  const e = getEaster(year);
  const add = (date, n) => { const d = new Date(date); d.setDate(d.getDate() + n); return d; };
  const k = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return {
    [k(new Date(year, 0, 1))]: "Nouvel An",
    [k(add(e, 1))]: "Lundi de Pâques",
    [k(new Date(year, 4, 1))]: "Fête du Travail",
    [k(new Date(year, 4, 8))]: "Victoire 1945",
    [k(add(e, 39))]: "Ascension",
    [k(add(e, 50))]: "Lundi de Pentecôte",
    [k(new Date(year, 6, 14))]: "Fête Nationale",
    [k(new Date(year, 7, 15))]: "Assomption",
    [k(new Date(year, 10, 1))]: "Toussaint",
    [k(new Date(year, 10, 11))]: "Armistice",
    [k(new Date(year, 11, 25))]: "Noël",
  };
}

const LEAVE_ORDER = ["cp", "congé payé", "rtt", "½ cp", "½cp", "1/2 cp", "½ rtt", "½rtt", "1/2 rtt", "veille de cp", "veille de férié", "absence", "pont", "formation", "rueil", "paris"];
function sortLeaveTypes(lts) {
  return [...lts].sort((a, b) => {
    const ai = LEAVE_ORDER.indexOf((a.label || "").toLowerCase().trim());
    const bi = LEAVE_ORDER.indexOf((b.label || "").toLowerCase().trim());
    if (ai === -1 && bi === -1) return (a.label || "").localeCompare(b.label || "");
    if (ai === -1) return 1; if (bi === -1) return -1; return ai - bi;
  });
}

function hexToLight(hex) {
  try { const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16); return `rgba(${r},${g},${b},0.1)`; }
  catch { return "var(--tf3f4f6)"; }
}
function getDaysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }
function getFirstDayOfMonth(y, m) { let d = new Date(y, m, 1).getDay(); return d === 0 ? 6 : d - 1; }
function dateKey(y, m, d) { return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`; }
function isWeekend(y, m, d) { const w = new Date(y, m, d).getDay(); return w === 0 || w === 6; }
function formatDate(s) { if (!s) return ""; const p = s.split("T")[0].split("-"); return `${p[2]}/${p[1]}/${p[0]}`; }
function getInitials(name) { return (name || "?").split(" ").map(w => w[0] || "").join("").toUpperCase().slice(0, 2); }
function teamGradient(team) {
  const p = teamPalette(team);
  return "linear-gradient(135deg," + p.accent + "," + mixHex(p.accent, "#ffffff", 0.32) + ")";
}
function addDays(dateStr, n) { const d = new Date(dateStr); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
function compareDates(a, b) { return a < b ? -1 : a > b ? 1 : 0; }
function getHalfDayPeriod(leave) {
  var r = (leave && leave.reason) ? leave.reason : "";
  if (r.startsWith("[matin]")) return "matin";
  if (r.startsWith("[apres-midi]")) return "apres-midi";
  return "matin";
}
function isHalfDay(leave) {
  if (!leave) return false;
  var label = (leave.label || "").toLowerCase();
  var code = (leave.code || "").toLowerCase();
  var reason = (leave.reason || "");
  return (label.includes("1/2") || label.includes("½") || code.startsWith("_") || code === "veille_de_cp" || code === "veille_de_ferie" || label === "veille de cp" || label === "veille de férié" || reason.startsWith("[matin]") || reason.startsWith("[apres-midi]"));
}
function HalfDayCell({ color, label, isMatin, size, fontSize, pad }) {
  var w = "calc(100% - " + (pad * 2) + "px)";
  var r = size === 24 ? 4 : 3;
  var m = "0 " + pad + "px";
  var topBg = isMatin ? color : color + "40";
  var botBg = isMatin ? color + "40" : color;
  var topColor = "#fff"; var shadow = "0 1px 1px rgba(0,0,0,0.4)";
  var botColor = "#fff";
  return (
    <div style={{ width: w, height: size, margin: m, borderRadius: r, overflow: "hidden", background: "var(--t2a2a2e)", border: "1px solid " + color }}>
      <div style={{ height: "50%", background: topBg, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: fontSize, fontWeight: 800, color: topColor, lineHeight: 1, textShadow: shadow }}>½</span>
      </div>
      <div style={{ height: "50%", background: botBg, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: fontSize, fontWeight: 800, color: botColor, lineHeight: 1, textShadow: shadow }}>{label}</span>
      </div>
    </div>
  );
}
// ─── COULEURS D'ÉQUIPES — une couleur distincte par équipe, sans rose ni rouge ───
function mixHex(hex, other, t) {
  const p = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const a = p(hex), b = p(other);
  return "#" + a.map((v, i) => Math.round(v * (1 - t) + b[i] * t).toString(16).padStart(2, "0")).join("");
}
function mixVar(hex, other, t) {
  const pct = Math.round((1 - t) * 100);
  return `color-mix(in srgb, ${hex} ${pct}%, ${other})`;
}
function buildTeamPalette(base) {
  return {
    row: mixVar(base, "var(--t2a2a2e)", 0.90),      // ligne d'agent : 10 % de la couleur d'équipe
    wk: mixVar(base, "var(--wkmix)", 0.87),  // week-end : plus profond
    header: mixVar(base, "var(--t2a2a2e)", 0.72),   // bandeau d'équipe : 28 % de la couleur
    border: base,
    text: `color-mix(in srgb, ${base} var(--team-text-pct), var(--team-text-mix))`,
    accent: base,
  };
}
// Séquence de couleurs : chaque équipe reçoit la suivante → jamais deux équipes identiques
// (pas de rose, pas de rouge). Les premières sont les plus contrastées entre elles.
const TEAM_COLOR_SEQUENCE = [
  "#2563eb", // bleu roi
  "#059669", // émeraude
  "#d97706", // ambre
  "#7c3aed", // violet
  "#0891b2", // cyan
  "#475569", // ardoise
  "#65a30d", // vert olive
  "#4f46e5", // indigo
  "#0d9488", // sarcelle
  "#0369a1", // bleu océan
  "#a16207", // bronze
  "#6d28d9", // pourpre profond
];
let _teamColorOrder = [];
let _teamColorKey = "";
let _teamPaletteCache = {};
function setTeamColorOrder(names) {
  const k = names.join("|");
  if (k === _teamColorKey) return;
  _teamColorKey = k;
  _teamColorOrder = names.slice();
  _teamPaletteCache = {};
}
function teamPalette(teamName) {
  const key = teamName || "Sans équipe";
  if (_teamPaletteCache[key]) return _teamPaletteCache[key];
  let idx = _teamColorOrder.indexOf(key);
  if (idx === -1) { _teamColorOrder.push(key); idx = _teamColorOrder.length - 1; }
  const base = TEAM_COLOR_SEQUENCE[idx % TEAM_COLOR_SEQUENCE.length];
  return (_teamPaletteCache[key] = buildTeamPalette(base));
}
function leaveAbbr(label) {
  if (!label) return "???";
  const map = { "½ cp": "½CP", "½ rtt": "½RTT", "congé payé": "CP", "cp": "CP", "rtt": "RTT", "pont": "Pt", "formation": "FOR", "absence": "ABS", "rueil": "R", "paris": "P", "veille de cp": "VCP", "veille de férié": "VDF" };
  const key = label.toLowerCase().trim();
  if (map[key]) return map[key];
  // Pour les ½ CP / ½ RTT avec différentes graphies
  if (key.includes("cp") && (key.includes("½") || key.includes("1/2"))) return "½CP";
  if (key.includes("rtt") && (key.includes("½") || key.includes("1/2"))) return "½RTT";
  if (key.includes("congé") || key === "cp") return "CP";
  return label.replace(/[^a-zA-Z0-9½]/g, "").slice(0, 4).toUpperCase() || label.slice(0, 3).toUpperCase();
}
function getWeekDays(year, month, day) {
  const date = new Date(year, month, day);
  const dow = date.getDay() === 0 ? 6 : date.getDay() - 1;
  const mon = new Date(date); mon.setDate(date.getDate() - dow);
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return d; });
}
function dKey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }

function leaveFromBackend(l) {
  const code = l.leave_type_code || (l.leave_type_label || "").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "");
  return { id: code, code, label: l.leave_type_label, color: l.color, bg: hexToLight(l.color), is_exceptional: l.is_exceptional || false };
}
function requestFromBackend(l) {
  return {
    id: l.id, agentId: l.agent_id, agentName: `${l.first_name || ""} ${l.last_name || ""}`.trim(),
    agentAvatar: l.avatar_initials || getInitials(`${l.first_name || ""} ${l.last_name || ""}`),
    agentTeam: l.team_name || "", leaveType: leaveFromBackend(l),
    start: (l.start_date || "").split("T")[0], end: (l.end_date || "").split("T")[0],
    reason: l.reason || "", status: l.status, createdAt: l.created_at
  };
}
// Fenêtre de conflit : un jour ne peut avoir qu'un statut. L'utilisateur choisit puis confirme.
let conflictQueue = Promise.resolve();
function askStatusConflict({ existing, next }) {
  const show = () => new Promise(resolve => {
    const el = (tag, style, text) => { const n = document.createElement(tag); n.style.cssText = style; if (text) n.textContent = text; return n; };
    const overlay = el("div", "position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;padding:16px;");
    const box = el("div", "width:100%;max-width:420px;border-radius:16px;padding:22px;background:var(--t222226);border:1px solid rgba(var(--ink),0.12);color:var(--tf1f5f9);box-shadow:0 24px 60px rgba(0,0,0,0.5);");
    box.setAttribute("role", "dialog");
    box.append(el("div", "font-size:16px;font-weight:800;margin-bottom:6px;", "Conflit de statut"),
      el("div", "font-size:13px;color:var(--t9aa6bd);margin-bottom:14px;", "Une journée ne peut avoir qu’un seul statut. Lequel voulez-vous conserver ?"));
    let choice = null;
    const actions = el("div", "display:flex;gap:10px;margin-top:16px;");
    const cancel = el("button", "flex:1;height:40px;border-radius:10px;cursor:pointer;background:none;border:1px solid rgba(var(--ink),0.15);color:var(--tf1f5f9);", "Annuler");
    const ok = el("button", "flex:2;height:40px;border-radius:10px;border:none;background:#3F76AE;color:#fff;font-weight:700;opacity:0.5;cursor:not-allowed;", "Confirmer");
    ok.disabled = true;
    [["keep", "Conserver : " + existing], ["replace", "Remplacer par : " + next]].forEach(([value, text]) => {
      const label = el("label", "display:flex;gap:10px;align-items:flex-start;padding:11px 12px;margin-bottom:8px;border-radius:10px;border:1px solid rgba(var(--ink),0.15);cursor:pointer;font-size:13px;");
      const radio = el("input", "");
      radio.type = "radio"; radio.name = "status-conflict";
      radio.onchange = () => { choice = value; ok.disabled = false; ok.style.opacity = "1"; ok.style.cursor = "pointer"; };
      label.append(radio, el("span", "", text));
      box.append(label);
    });
    const close = result => { overlay.remove(); resolve(result); };
    cancel.onclick = () => close(false);
    ok.onclick = () => close(choice === "replace");
    actions.append(cancel, ok);
    box.append(actions);
    overlay.append(box);
    document.body.append(overlay);
  });
  const result = conflictQueue.then(show);
  conflictQueue = result;
  return result;
}

async function apiFetch(path, token, options = {}) {
  const res = await fetch(`${API}${path}`, { ...options, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) } });
  const data = await res.json();
  if (res.status === 409 && data?.code === "STATUS_CONFLICT") {
    const fr = d => d.split("-").reverse().join("/");
    const existing = data.conflicts.map(c => `${c.label} (${c.start === c.end ? fr(c.start) : `${fr(c.start)} → ${fr(c.end)}`})`).join(", ");
    if (await askStatusConflict({ existing, next: data.new_label })) {
      return apiFetch(path, token, { ...options, body: JSON.stringify({ ...JSON.parse(options.body), replace_conflicts: true }) });
    }
    throw new Error("Modification annulée : statut existant conservé");
  }
  if (!res.ok) throw new Error(data?.error || data?.message || `Erreur ${res.status}`);
  return data;
}

// ─── FAVICON : calendrier blanc sur dégradé, lisible sur onglet clair comme sombre ───
const FAVICON_SVG = "<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#6366f1'/><stop offset='1' stop-color='#0891b2'/></linearGradient></defs><rect x='2' y='2' width='60' height='60' rx='15' fill='url(#g)'/><g fill='none' stroke='#fff' stroke-width='4.5' stroke-linecap='round' stroke-linejoin='round'><rect x='13' y='16' width='38' height='35' rx='7'/><path d='M13 27h38M23 11v9M41 11v9M23.5 39l6 6 11-11'/></g></svg>";
if (typeof document !== "undefined") {
  document.querySelectorAll("link[rel~='icon']").forEach(l => l.remove());
  const icon = document.createElement("link");
  icon.rel = "icon"; icon.type = "image/svg+xml";
  icon.href = `data:image/svg+xml,${encodeURIComponent(FAVICON_SVG)}`;
  document.head.appendChild(icon);
}

// ─── MISE EN ÉVIDENCE DU JOUR EN COURS (thèmes sombre et clair) ───
if (typeof document !== "undefined") {
  const style = document.createElement("style");
  style.textContent = `
    :root { --today-line: #a5b4fc; --today-tint: rgba(129,140,248,0.24); }
    :root[data-theme="light"] { --today-line: #4338ca; --today-tint: rgba(79,70,229,0.14); }
    th.today-head { background: #4f46e5 !important; border-bottom: 3px solid var(--today-line) !important; box-shadow: 0 0 0 2px var(--today-line) inset; }
    th.today-head, th.today-head * { color: #ffffff !important; }
    td.today-cell { box-shadow: inset 2px 0 0 var(--today-line), inset -2px 0 0 var(--today-line), inset 0 0 0 100px var(--today-tint) !important; }
  `;
  document.head.appendChild(style);
}

// Repère discret du profil Manager : petit bouclier au trait
function ManagerBadge() {
  return (
    <svg role="img" aria-label="Manager" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: 5, verticalAlign: "-2px", color: "var(--tMgr)", opacity: 0.85 }}>
      <title>Manager</title>
      <path d="M12 3l7.5 3v5.5c0 4.6-3.1 8.1-7.5 9.5-4.4-1.4-7.5-4.9-7.5-9.5V6z" />
      <path d="M8.8 12l2.3 2.3 4.1-4.3" />
    </svg>
  );
}

// ─── LOGIN ───
// ─── TOOLTIP GLOBAL — position:fixed, toujours au premier plan ───
function PlanningTooltip() {
  const [tip, setTip] = useState(null); // { text, x, y }

  useEffect(() => {
    let timeoutId;
    function onMove(e) {
      const el = e.target && e.target.closest ? e.target.closest('[data-tip]') : null;
      if (el) {
        const text = el.getAttribute('data-tip');
        if (text) {
          clearTimeout(timeoutId);
          setTip(prev => prev && prev.text === text && Math.abs(prev.x - e.clientX) < 8 && Math.abs(prev.y - e.clientY) < 8 ? prev : { text, x: e.clientX, y: e.clientY });
          return;
        }
      }
      timeoutId = setTimeout(() => setTip(null), 80);
    }
    function onLeave() { timeoutId = setTimeout(() => setTip(null), 80); }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseleave', onLeave);
    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      clearTimeout(timeoutId);
    };
  }, []);

  if (!tip) return null;

  const maxX = window.innerWidth - 160;
  const tx = Math.min(Math.max(tip.x, 80), maxX);

  return (
    <div style={{
      position: 'fixed',
      top: tip.y + 16,
      left: tx,
      transform: 'translateX(-50%)',
      background: 'var(--t2c2c30)',
      color: 'var(--te2e8f0)',
      fontSize: 11,
      fontWeight: 600,
      fontFamily: "'Outfit', sans-serif",
      padding: '6px 12px',
      borderRadius: 10,
      zIndex: 9999999,
      pointerEvents: 'none',
      whiteSpace: 'nowrap',
      boxShadow: '0 6px 18px rgba(0,0,0,0.22)',
      border: '1px solid rgba(var(--ink),0.16)',
      letterSpacing: '0.2px',
    }}>
      <div style={{
        position: 'absolute',
        top: -5, left: '50%', transform: 'translateX(-50%)',
        width: 0, height: 0,
        borderLeft: '5px solid transparent',
        borderRight: '5px solid transparent',
        borderBottom: '5px solid rgba(var(--panel,24,24,28),0.97)',
      }} />
      {tip.text}
    </div>
  );
}

const NAV_ICONS = {
              planning:    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
              validations: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>,
              stats:       <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
              exceptional: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
              admin:       <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93l-1.41 1.41M4.93 4.93l1.41 1.41M19.07 19.07l-1.41-1.41M4.93 19.07l1.41-1.41M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>,
};

const ASTREINTE_EXCLUDED_NAMES = ["yannick loubery", "clement hunault", "toufik mimouna"];
const nameKey = n => (n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/\s+/).filter(Boolean).sort().join(" ");
const ASTREINTE_EXCLUDED_KEYS = ASTREINTE_EXCLUDED_NAMES.map(nameKey);
const ASTREINTE_EXCLUDED_BY_TEAM = {
  serensia: ["Dimitri Duc", "Renan Dubois", "Romain Dutruc Rosset", "Dylan Wucher"].map(nameKey),
};
const isAstreinteExcludedFor = (agent, teamName) => isAstreinteExcluded(agent) || (ASTREINTE_EXCLUDED_BY_TEAM[nameKey(teamName)] || []).includes(nameKey(agent && agent.name));
const isAstreinteExcluded = agent => ASTREINTE_EXCLUDED_KEYS.includes(nameKey(agent && agent.name));

const KYB_ALLOWED_KEYS = ["Camil Karkaba", "Katia Nadour", "Kevin Da Silva"].map(nameKey);
const isKybAgent = agent => KYB_ALLOWED_KEYS.includes(nameKey(agent && agent.name));
const FerieCal = ({ s = 12 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block", color: "var(--tAccA)" }}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 11h18" /></svg>
);
const keepIfSame = next => prev => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next);

const fmtDays = n => n.toLocaleString("fr-FR", { minimumFractionDigits: n % 1 === 0 ? 0 : 1, maximumFractionDigits: 1 });
const SC_ICONS = {
  sun: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 0 1 18 0z" /><path d="M12 12v6a2 2 0 0 1-4 0" /><path d="M12 3v1.5" /></svg>,
  clock: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.2 2" /></svg>,
  bridge: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 18h18" /><path d="M6 18V9M18 18V9" /><path d="M6 9c1.6 3.6 10.4 3.6 12 0" /><path d="M12 13.2V18" /></svg>,
  x: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4.5" width="18" height="17" rx="3.2" /><path d="M8 2.5v4M16 2.5v4M3 10h18" /><path d="M10 14l4 4M14 14l-4 4" /></svg>,
  moon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" /></svg>,
  star: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3.2l2.6 5.4 5.9.8-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.2 5.9-.8z" /></svg>
};

function formatLeaveTypes(ltData) {
        const ltResult = Array.isArray(ltData) ? ltData : [];
        const ltFormatted = ltResult.map(lt => ({
          ...lt,
          code: lt.code || (lt.label || "").toLowerCase()
            .normalize("NFD").replace(/[̀-ͯ]/g, "")
            .replace(/[^a-z0-9]/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, ""),
          bg: hexToLight(lt.color),
          is_exceptional: lt.is_exceptional || false
        }));
  return ltFormatted;
}
function buildAgentsList(agentsData) {
        const agentsRaw = agentsData.agents || (Array.isArray(agentsData) ? agentsData : []);
        const agentsList = agentsRaw.map(a => ({ id: a.id, name: `${a.first_name || ""} ${a.last_name || ""}`.trim(), email: a.email, role: a.role || "agent", team: a.team_name || a.team || "", avatar: a.avatar_initials || getInitials(`${a.first_name || ""} ${a.last_name || ""}`), can_book_presence_sites: a.can_book_presence_sites || false, agent_display_order: a.agent_display_order, sub_team: a.sub_team || null, is_active: a.is_active !== false }));
        // Trier par agent_display_order depuis la BDD
        agentsList.sort((a, b) => (a.agent_display_order || 999) - (b.agent_display_order || 999));
  return agentsList;
}

// ───────────────────────── Export Excel (sauvegarde de l'année) ─────────────────────────
const XL_MONTHS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
const XL_DAYS = ["D", "L", "M", "M", "J", "V", "S"];

// Transforme la réponse de l'API (/leaves?month=…) en { agentId: { "YYYY-MM-DD": congé } } comme dans le planning
function leavesMapFromApi(data) {
  const list = (Array.isArray(data) ? data : ((data && data.leaves) || [])).filter(l => l.status !== "cancelled" && l.status !== "rejected");
  const map = {};
  list.forEach(l => {
    if (!map[l.agent_id]) map[l.agent_id] = {};
    const lt = leaveFromBackend(l);
    const leaveStart = l.start_date.split("T")[0], leaveEnd = l.end_date.split("T")[0];
    const isPresence = PRESENCE_CODES.includes((l.leave_type_code || "").toLowerCase());
    for (let d = new Date(l.start_date); d <= new Date(l.end_date); d.setDate(d.getDate() + 1)) {
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const entry = { ...lt, status: l.status, leaveId: l.id, leaveStart, leaveEnd, leaveCode: l.leave_type_code, agentId: l.agent_id, reason: l.reason };
      map[l.agent_id][isPresence ? k + "__presence" : k] = entry;
    }
  });
  return map;
}

function buildPlanningWorkbook(ExcelJS, ctx) {
  const { year, groups, leaves, feries, theme, astreinteTeams, astreintes, agentsById, leaveTypes, kybTeam, kybRow, teamPalette, leaveAbbr, isHalfDay, mixHex } = ctx;
  const dark = theme !== "light";
  const P = dark
    ? { bg: "#18181b", rowMix: "#2a2a2e", wkMix: "#202024", head: "#242428", wkHead: "#242428", text: "#e6ebf5", muted: "#9aa6bd", line: "#3a3a42", title: "#f1f5f9", accent: "#3F76AE", amber: "#fbbf24", amberBg: "#3a2f12", teamTextMix: "#ffffff", teamTextT: 0.62 }
    : { bg: "#d9dce2", rowMix: "#dfe2e8", wkMix: "#c3c9d4", head: "#cfd4dc", wkHead: "#b9c0cc", text: "#1f2937", muted: "#4b5563", line: "#b5bcc8", title: "#111827", accent: "#3F76AE", amber: "#92400e", amberBg: "#f6e3b4", teamTextMix: "#0b1220", teamTextT: 0.28 };
  const argb = hex => "FF" + hex.replace("#", "").toUpperCase();
  const fill = hex => ({ type: "pattern", pattern: "solid", fgColor: { argb: argb(hex) } });
  const side = (hex, style = "thin") => ({ style, color: { argb: argb(hex) } });
  const box = hex => ({ top: side(hex), left: side(hex), bottom: side(hex), right: side(hex) });
  const pad = n => String(n).padStart(2, "0");
  const now = new Date();
  const firstName = a => ((a && a.name) || "").split(" ")[0] || "";
  const font = (size, bold, color, extra = {}) => ({ name: "Calibri", size, bold, color: { argb: argb(color) }, ...extra });
  const stamp = `Version de secours exportée le ${now.toLocaleDateString("fr-FR")} à ${now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
  const wb = new ExcelJS.Workbook();
  wb.creator = "PlanniPro"; wb.created = now;

  // Contexte d'un mois
  const monthCtx = month => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const dow = d => new Date(year, month, d).getDay();
    return { month, daysInMonth, totalCols: daysInMonth + 1, dow, isWE: d => dow(d) === 0 || dow(d) === 6, keyOf: d => `${year}-${pad(month + 1)}-${pad(d)}`,
      todayDay: now.getFullYear() === year && now.getMonth() === month ? now.getDate() : null };
  };
  // Les 12 mois côte à côte sur une même feuille : la colonne A reste figée pendant le défilement horizontal
  const months = [];
  for (let month = 0, offset = 0; month < 12; month++) { const M = monthCtx(month); months.push({ ...M, offset }); offset += M.daysInMonth; }
  const totalCols = 1 + months.reduce((n, M) => n + M.daysInMonth, 0);
  const sheetOpts = () => {
    const current = months.find(M => M.todayDay);
    const view = { state: "frozen", xSplit: 1, ySplit: 5, showGridLines: false };
    if (current) view.topLeftCell = `${colLetter(current.offset + 2)}6`; // ouvre sur le mois en cours
    return { views: [view], pageSetup: { orientation: "landscape", paperSize: 9, printTitlesColumn: "A:A", printTitlesRow: "1:5" } };
  };
  const colLetter = n => { let out = ""; for (; n > 0; n = Math.floor((n - 1) / 26)) out = String.fromCharCode(65 + ((n - 1) % 26)) + out; return out; };
  // Trait épais à gauche du 1er jour de chaque mois
  const monthSep = (cell, d) => { if (d === 1) cell.border = { ...cell.border, left: side(P.accent, "medium") }; };
  const header = (sh, title, labelA, labelWidth, dayWidth) => {
    sh.getColumn(1).width = labelWidth;
    for (let c = 2; c <= totalCols; c++) sh.getColumn(c).width = dayWidth;
    const paint = (rowNo, hex) => { for (let c = 1; c <= totalCols; c++) sh.getCell(rowNo, c).fill = fill(hex); };
    [1, 2, 3].forEach(n => paint(n, P.bg));
    const t1 = sh.getCell(1, 1); t1.value = title; t1.font = font(18, true, P.title); t1.alignment = { vertical: "middle", indent: 1 };
    const t2 = sh.getCell(2, 1); t2.value = stamp; t2.font = font(10, false, P.muted, { italic: true }); t2.alignment = { indent: 1 };
    sh.getRow(1).height = 30; sh.getRow(2).height = 18; sh.getRow(3).height = 20;
    sh.mergeCells(4, 1, 5, 1);
    const hA = sh.getCell(4, 1); hA.value = labelA; hA.fill = fill(P.head); hA.border = box(P.line); hA.font = font(10, true, P.muted); hA.alignment = { vertical: "middle", indent: 1 };
    sh.getCell(5, 1).fill = fill(P.head);
    months.forEach(M => {
      sh.mergeCells(3, M.offset + 2, 3, M.offset + M.daysInMonth + 1);
      const mc = sh.getCell(3, M.offset + 2); mc.value = `${XL_MONTHS[M.month]} ${year}`; mc.fill = fill(P.accent); mc.font = font(12, true, "#ffffff"); mc.alignment = { vertical: "middle", indent: 1 };
      for (let d = 1; d <= M.daysInMonth; d++) {
        const we = M.isWE(d), fer = !!feries[M.keyOf(d)], isTd = d === M.todayDay, fri = M.dow(d) === 5 && !fer;
        const bgc = isTd ? P.accent : fer ? P.amberBg : we ? P.wkHead : P.head;
        const fc = isTd ? "#ffffff" : fer ? P.amber : we ? P.muted : (labelA !== "AGENT" && fri) ? P.amber : P.text;
        const c1 = sh.getCell(4, M.offset + d + 1), c2 = sh.getCell(5, M.offset + d + 1);
        c1.value = XL_DAYS[M.dow(d)]; c2.value = d;
        [c1, c2].forEach(c => { c.fill = fill(bgc); c.border = box(P.line); c.alignment = { horizontal: "center", vertical: "middle" }; monthSep(c, d); });
        c1.font = font(9, true, fc); c2.font = font(11, true, fc);
      }
    });
    sh.getRow(4).height = 16; sh.getRow(5).height = 20;
    return paint;
  };
  const teamColors = name => {
    const base = teamPalette(name).accent;
    return { base, rowBg: mixHex(base, P.rowMix, 0.90), wkBg: mixHex(base, P.wkMix, 0.87), headBg: mixHex(base, P.rowMix, 0.72), text: mixHex(base, P.teamTextMix, P.teamTextT) };
  };
  const teamBand = (sh, r, label, tc) => {
    for (let c = 1; c <= totalCols; c++) sh.getCell(r, c).fill = fill(tc.headBg);
    const th = sh.getCell(r, 1); th.value = label; th.font = font(11, true, tc.text); th.alignment = { vertical: "middle", indent: 1 };
    th.border = { left: side(tc.base, "thick"), top: side(P.line), bottom: side(tc.base, "medium") };
    sh.getRow(r).height = 22;
  };

  // ───── Feuille « Planning » (12 mois) ─────
  {
    const ws = wb.addWorksheet("Planning", { ...sheetOpts(), properties: { tabColor: { argb: argb(P.accent) } } });
    const paint = header(ws, `Planning — ${year}`, "AGENT", 32, 5.3);
    let r = 6;
    groups.forEach(([teamName, teamAgents]) => {
      const tc = teamColors(teamName);
      teamBand(ws, r, `${String(teamName).toUpperCase()}  ·  ${teamAgents.length} agent${teamAgents.length > 1 ? "s" : ""}`, tc); r++;
      teamAgents.forEach(agent => {
        const nameCell = ws.getCell(r, 1);
        nameCell.value = agent.name + (agent.role === "manager" ? "  ★" : "");
        nameCell.fill = fill(tc.rowBg); nameCell.border = box(P.line); nameCell.font = font(11, true, P.text); nameCell.alignment = { vertical: "middle", indent: 1 };
        months.forEach(M => { for (let d = 1; d <= M.daysInMonth; d++) {
          const k = M.keyOf(d), c = ws.getCell(r, M.offset + d + 1), we = M.isWE(d), fer = !!feries[k];
          const leave = (leaves[agent.id] || {})[k], pres = (leaves[agent.id] || {})[k + "__presence"];
          c.border = box(P.line); c.alignment = { horizontal: "center", vertical: "middle" }; monthSep(c, d);
          c.fill = fill(we ? tc.wkBg : fer ? P.amberBg : tc.rowBg); c.font = font(9, true, P.text);
          if (we) continue;
          if (fer) {
            const rtt = leave && /rtt/i.test((leave.code || "") + (leave.label || ""));
            c.value = rtt ? (isHalfDay(leave) ? "½RTT" : "RTT") : "JF";
            c.font = font(9, true, P.amber);
            c.border = { top: side(P.amber, "dashed"), left: side(P.amber, "dashed"), bottom: side(P.amber, "dashed"), right: side(P.amber, "dashed") };
            monthSep(c, d);
            continue;
          }
          const e = leave || pres;
          if (e) {
            const col = e.color || "#64748b";
            c.value = leaveAbbr(e.label || e.code);
            if (e.status === "pending") { c.fill = fill(mixHex(col, tc.rowBg, 0.72)); c.font = font(9, true, mixHex(col, P.teamTextMix, P.teamTextT), { italic: true }); }
            else { c.fill = fill(col); c.font = font(9, true, "#ffffff"); }
          }
        } });
        ws.getRow(r).height = 20; r++;
      });
      ws.getRow(r).height = 6; paint(r, P.bg); r++;
    });
    paint(r, P.bg);
  }

  // ───── Feuille « Astreintes » (12 mois) ─────
  {
    const wa = wb.addWorksheet("Astreintes", { ...sheetOpts(), properties: { tabColor: { argb: argb(P.amber) } } });
    const paintA = header(wa, `Astreintes — ${year}`, "ÉQUIPE / LIGNE", 48, 8.5);
    let ar = 6;
    const writeRow = (label, teamName, pickDay, entryKey) => {
      const tc = teamColors(teamName);
      const lc = wa.getCell(ar, 1); lc.value = label; lc.fill = fill(tc.rowBg); lc.border = box(P.line); lc.font = font(11, true, P.text); lc.alignment = { vertical: "middle", indent: 1 };
      months.forEach(M => { for (let d = 1; d <= M.daysInMonth; d++) {
        const k = M.keyOf(d), c = wa.getCell(ar, M.offset + d + 1), we = M.isWE(d), fer = !!feries[k];
        c.border = box(P.line); c.alignment = { horizontal: "center", vertical: "middle", shrinkToFit: true }; monthSep(c, d);
        c.fill = fill(we ? tc.wkBg : fer ? P.amberBg : tc.rowBg);
        if (we) continue;
        if (fer) { c.value = "JF"; c.font = font(9, true, P.amber); continue; }
        if (!pickDay(d, M)) continue;
        const entry = astreintes[entryKey(k)];
        if (entry && entry.agent_id) { c.value = firstName(agentsById[entry.agent_id]) || "?"; c.fill = fill(tc.base); c.font = font(9, true, "#ffffff"); }
      } });
      wa.getRow(ar).height = 22; ar++;
    };
    astreinteTeams.forEach(t => {
      const tc = teamColors(t.name);
      teamBand(wa, ar, `${String(t.name).toUpperCase()}  ·  Astreinte vendredi`, tc); ar++;
      writeRow("Agent d'astreinte", t.name, (d, M) => M.dow(d) === 5, k => `${t.key}|astreinte|${k}`);
      if (t.name === kybTeam) {
        teamBand(wa, ar, `${String(t.name).toUpperCase()}  ·  Traitement des mails KYB/KYC`, tc); ar++;
        writeRow("Mails KYB/KYC (par semaine)", t.name, () => true, k => `${kybTeam}|${kybRow}|${k}`);
      }
      wa.getRow(ar).height = 6; paintA(ar, P.bg); ar++;
    });
  }

  // ───── Feuille « Bilan annuel » ─────
  const FAMILIES = [
    { name: "Congés payés", re: /(^|[^a-z])(cp|cong[ée] pay)/i, not: /veille/i, fb: "#DB6B97" },
    { name: "RTT", re: /rtt/i, fb: "#eab308" },
    { name: "Ponts", re: /pont/i, fb: "#8b4513" },
    { name: "Absences", re: /abs/i, fb: "#ef4444" },
    { name: "Veille de CP", re: /veille.*cp|veille_de_cp/i, fb: "#8b5cf6" },
    { name: "Veille de férié", re: /veille.*f[ée]ri/i, fb: "#f97316" },
  ];
  const famOf = e => {
    const txt = `${e.label || ""} ${e.code || ""}`;
    if (FAMILIES[4].re.test(txt)) return 4;
    if (FAMILIES[5].re.test(txt)) return 5;
    const i = FAMILIES.findIndex((f, idx) => idx < 4 && f.re.test(txt) && !(f.not && f.not.test(txt)));
    return i;
  };
  const famColor = i => { const f = FAMILIES[i]; const lt = (leaveTypes || []).find(t => t && t.color && f.re.test(`${t.label || ""} ${t.code || ""}`) && !(f.not && f.not.test(`${t.label || ""}`)) ); return (lt && lt.color) || f.fb; };
  const wbil = wb.addWorksheet("Bilan annuel", { views: [{ state: "frozen", xSplit: 1, ySplit: 4, showGridLines: false }], properties: { tabColor: { argb: argb("#10b981") } }, pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 } });
  const ncol = FAMILIES.length + 2;
  wbil.getColumn(1).width = 32; for (let c = 2; c <= ncol; c++) wbil.getColumn(c).width = 15;
  wbil.mergeCells(1, 1, 1, ncol); wbil.mergeCells(2, 1, 2, ncol);
  for (let rr = 1; rr <= 3; rr++) for (let c = 1; c <= ncol; c++) wbil.getCell(rr, c).fill = fill(P.bg);
  const b1 = wbil.getCell(1, 1); b1.value = `Bilan des congés — ${year}`; b1.font = font(18, true, P.title); b1.alignment = { vertical: "middle", indent: 1 }; wbil.getRow(1).height = 30;
  const b2 = wbil.getCell(2, 1); b2.value = `${stamp}  ·  jours ouvrés, demi-journées comptées 0,5`; b2.font = font(10, false, P.muted, { italic: true }); b2.alignment = { indent: 1 };
  const bh = wbil.getCell(4, 1); bh.value = "AGENT"; bh.fill = fill(P.head); bh.border = box(P.line); bh.font = font(10, true, P.muted); bh.alignment = { vertical: "middle", indent: 1 };
  FAMILIES.forEach((f, i) => { const c = wbil.getCell(4, i + 2); c.value = f.name; c.fill = fill(famColor(i)); c.border = box(P.line); c.font = font(10, true, "#ffffff"); c.alignment = { horizontal: "center", vertical: "middle", wrapText: true }; });
  const tcell = wbil.getCell(4, ncol); tcell.value = "Total"; tcell.fill = fill(P.head); tcell.border = box(P.line); tcell.font = font(10, true, P.text); tcell.alignment = { horizontal: "center", vertical: "middle" };
  wbil.getRow(4).height = 30;
  let br = 5;
  groups.forEach(([teamName, teamAgents]) => {
    const tc = teamColors(teamName);
    wbil.mergeCells(br, 1, br, ncol);
    for (let c = 1; c <= ncol; c++) wbil.getCell(br, c).fill = fill(tc.headBg);
    const th = wbil.getCell(br, 1); th.value = String(teamName).toUpperCase(); th.font = font(11, true, tc.text); th.alignment = { vertical: "middle", indent: 1 };
    th.border = { left: side(tc.base, "thick"), top: side(P.line), bottom: side(tc.base, "medium") }; wbil.getRow(br).height = 22; br++;
    teamAgents.forEach(agent => {
      const counts = FAMILIES.map(() => 0);
      Object.entries(leaves[agent.id] || {}).forEach(([k, e]) => {
        if (k.indexOf("__presence") !== -1 || k.slice(0, 4) !== String(year)) return;
        const [yy, mm, dd] = k.split("-").map(Number); const wd = new Date(yy, mm - 1, dd).getDay();
        if (wd === 0 || wd === 6) return;
        const i = famOf(e); if (i < 0) return;
        counts[i] += isHalfDay(e) ? 0.5 : 1;
      });
      const nc = wbil.getCell(br, 1); nc.value = agent.name; nc.fill = fill(tc.rowBg); nc.border = box(P.line); nc.font = font(11, true, P.text); nc.alignment = { vertical: "middle", indent: 1 };
      counts.forEach((v, i) => { const c = wbil.getCell(br, i + 2); c.value = v; c.numFmt = "0.0"; c.fill = fill(v > 0 ? mixHex(famColor(i), tc.rowBg, 0.78) : tc.rowBg); c.border = box(P.line); c.font = font(11, v > 0, v > 0 ? P.text : P.muted); c.alignment = { horizontal: "center", vertical: "middle" }; });
      const tot = wbil.getCell(br, ncol); tot.value = { formula: `SUM(B${br}:${String.fromCharCode(64 + ncol - 1)}${br})`, result: counts.reduce((a, b) => a + b, 0) }; tot.numFmt = "0.0"; tot.fill = fill(P.head); tot.border = box(P.line); tot.font = font(11, true, P.text); tot.alignment = { horizontal: "center", vertical: "middle" };
      wbil.getRow(br).height = 20; br++;
    });
    wbil.getRow(br).height = 6; for (let c = 1; c <= ncol; c++) wbil.getCell(br, c).fill = fill(P.bg); br++;
  });

  // ───── Feuille « Légende » ─────
  const wl = wb.addWorksheet("Légende", { views: [{ showGridLines: false }] });
  wl.getColumn(1).width = 12; wl.getColumn(2).width = 34; wl.getColumn(3).width = 18;
  wl.mergeCells(1, 1, 1, 3);
  const l1 = wl.getCell(1, 1); l1.value = "Légende"; l1.font = { name: "Calibri", size: 16, bold: true }; wl.getRow(1).height = 28;
  let lr = 3;
  const legendRow = (hex, text, name, white = true) => {
    const a = wl.getCell(lr, 1); a.value = text; a.fill = fill(hex); a.border = box("#888888");
    a.font = { name: "Calibri", size: 10, bold: true, color: { argb: white ? "FFFFFFFF" : argb("#1f2937") } }; a.alignment = { horizontal: "center", vertical: "middle" };
    const b = wl.getCell(lr, 2); b.value = name; b.font = { name: "Calibri", size: 11 }; b.alignment = { vertical: "middle", indent: 1 };
    wl.getRow(lr).height = 20; lr++;
  };
  (leaveTypes || []).forEach(t => { if (t && t.color) legendRow(t.color, leaveAbbr(t.label || t.code), t.label || t.code); });
  legendRow(P.amberBg, "JF", "Jour férié", false);
  legendRow(P.wkMix, "", "Week-end", false);
  wl.mergeCells(lr + 1, 1, lr + 1, 3);
  const note = wl.getCell(lr + 1, 1); note.value = "Les congés en attente de validation sont affichés en couleur claire et en italique.";
  note.font = { name: "Calibri", size: 10, italic: true }; note.alignment = { wrapText: true, vertical: "top" }; wl.getRow(lr + 1).height = 30;
  return wb;
}

async function downloadPlanningWorkbook(wb, filename) {
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function LoginPage({ onLogin }) {
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  async function handleLogin() {
    setLoading(true);
    try {
      const data = await apiFetch("/auth/login", null, { method: "POST", body: JSON.stringify({ email: email.trim().toLowerCase(), password }) });
      if (data.accessToken) onLogin({ ...data.agent, token: data.accessToken });
      else setError("Email ou mot de passe incorrect.");
    } catch { setError("Erreur de connexion au serveur."); }
    setLoading(false);
  }
  return (
    <div style={{ minHeight: "100vh", background: "#060818", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Outfit',sans-serif", position: "relative", overflow: "hidden" }}>
      {/* Vignette bords */}
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.7) 100%)", pointerEvents: "none", zIndex: 1 }} />
      <style>{GLOBAL_STYLE}</style>
      <style>{`
        @keyframes aurora1 { 0%,100%{transform:translate(0,0) scale(1);} 33%{transform:translate(60px,-40px) scale(1.15);} 66%{transform:translate(-30px,50px) scale(0.9);} }
        @keyframes aurora2 { 0%,100%{transform:translate(0,0) scale(1);} 33%{transform:translate(-80px,30px) scale(1.1);} 66%{transform:translate(50px,-60px) scale(1.2);} }
        @keyframes aurora3 { 0%,100%{transform:translate(0,0) scale(1);} 50%{transform:translate(40px,40px) scale(1.25);} }
        @keyframes gridPulse { 0%,100%{opacity:0.03;} 50%{opacity:0.07;} }
        @keyframes slideInUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes particle { 0%{transform:translateY(0px) scale(1);opacity:0;} 20%{opacity:1;} 80%{opacity:1;} 100%{transform:translateY(-120px) scale(0.4);opacity:0;} }
        @keyframes shimmer { 0%{transform:translateX(-100%);} 100%{transform:translateX(200%);} }
        @keyframes glowPulse { 0%,100%{box-shadow:0 0 40px rgba(99,102,241,0.3),0 25px 50px rgba(0,0,0,0.5);} 50%{box-shadow:0 0 80px rgba(99,102,241,0.5),0 25px 50px rgba(0,0,0,0.5);} }
        @keyframes clockRing { 0%,100%{transform:rotate(0deg);} 10%{transform:rotate(-8deg);} 20%{transform:rotate(8deg);} 30%{transform:rotate(-6deg);} 40%{transform:rotate(6deg);} 50%{transform:rotate(-3deg);} 60%{transform:rotate(3deg);} 70%,100%{transform:rotate(0deg);} }
        @keyframes bellBounce { 0%,100%{transform:translateY(0);} 25%{transform:translateY(-3px);} 75%{transform:translateY(2px);} }
        @keyframes handTick { 0%{transform:rotate(0deg);} 100%{transform:rotate(360deg);} }
        @keyframes handTickMin { 0%{transform:rotate(0deg);} 100%{transform:rotate(360deg);} }
        @keyframes floatIllus { 0%,100%{transform:translateY(0px);} 50%{transform:translateY(-8px);} }
        @keyframes pencilWiggle { 0%,90%,100%{transform:rotate(-18deg);} 92%{transform:rotate(-22deg);} 96%{transform:rotate(-14deg);} }
        @keyframes markPop { 0%,100%{transform:scale(1);opacity:0.7;} 50%{transform:scale(1.3);opacity:1;} }

        /* ── HALOS : dérive lente en dégradé ── */
        .halo { position: absolute; border-radius: 50%; filter: blur(40px); pointer-events: none; will-change: transform; animation: haloDrift ease-in-out infinite alternate; }
        .halo-1 { top: -20%; left: -10%; width: 70vw; height: 70vw; background: radial-gradient(circle, rgba(99,102,241,0.34), transparent 65%); animation-duration: 18s; }
        .halo-2 { bottom: -25%; right: -15%; width: 65vw; height: 65vw; background: radial-gradient(circle, rgba(8,145,178,0.30), transparent 65%); animation-duration: 23s; animation-delay: -8s; }
        .halo-3 { top: 25%; right: 5%; width: 42vw; height: 42vw; background: radial-gradient(circle, rgba(139,92,246,0.20), transparent 65%); animation-duration: 27s; animation-delay: -14s; }
        @keyframes haloDrift {
          from { transform: translate3d(0, 0, 0) scale(1); }
          to   { transform: translate3d(8vw, 6vh, 0) scale(1.15); }
        }
        @media (prefers-reduced-motion: reduce) { .halo { animation: none; } }
      `}</style>

      {/* Halos en dégradé */}
      <div aria-hidden="true" className="halo halo-1" />
      <div aria-hidden="true" className="halo halo-2" />
      <div aria-hidden="true" className="halo halo-3" />

      <div style={{ width: "100%", maxWidth: 440, padding: "32px 16px", position: "relative", zIndex: 10, boxSizing: "border-box" }}>
        <div style={{ animation: "slideInUp 0.6s ease both" }}>
          <h1 style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: "52px",
              fontWeight: "800",
              margin: "0 0 20px", textAlign: "center",
              letterSpacing: "-3px",
              background: "linear-gradient(135deg, #ffffff 0%, #e0e7ff 40%, #a5b4fc 70%, #818cf8 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              filter: "drop-shadow(0 0 20px rgba(165,180,252,0.4))",
              lineHeight: 1.25, paddingBottom: "0.12em", overflow: "visible"
            }}>Planning</h1>
        </div>

          {/* Formulaire */}
          <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(165,180,252,0.15)", borderRadius: "28px", padding: "40px 36px 32px", animation: "slideInUp 0.7s ease 0.25s both, glowPulse 4s ease-in-out infinite", boxShadow: "0 0 0 1px rgba(255,255,255,0.04) inset" }}>

            {/* Email */}
            <div style={{ marginBottom: "22px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "11px", fontWeight: "600", color: "rgba(165,180,252,0.8)", marginBottom: "8px", letterSpacing: "1.5px", textTransform: "uppercase", fontFamily: "'Space Grotesk', sans-serif" }}><span style={{ width: 3, height: 12, background: "linear-gradient(180deg,#6366f1,#06b6d4)", borderRadius: 2, display: "inline-block" }} />Identifiant</label>
              <div style={{ position: "relative" }}>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ position: "absolute", left: "17px", top: "50%", transform: "translateY(-50%)", color: "rgba(165,180,252,0.75)", pointerEvents: "none", zIndex: 5 }}><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c.8-3.8 3.8-5.5 7.5-5.5s6.7 1.7 7.5 5.5" /></svg>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setError(""); }}
                  onKeyDown={e => e.key === "Enter" && handleLogin()}
                  placeholder="Votre ID"
                  style={{ width: "100%", padding: "15px 16px 15px 48px", borderRadius: "14px", border: "1.5px solid rgba(99,102,241,0.2)", background: "rgba(15,23,42,0.6)", fontSize: "14px", color: "#f1f5f9", transition: "all 0.3s", boxSizing: "border-box", fontFamily: "'Outfit', sans-serif" }}
                  onFocus={e => { e.target.style.border = "1.5px solid #6366f1"; e.target.style.background = "rgba(30,41,59,0.8)"; e.target.style.boxShadow = "0 0 0 3px rgba(99,102,241,0.15)"; }}
                  onBlur={e => { e.target.style.border = "1.5px solid rgba(148,163,184,0.15)"; e.target.style.background = "rgba(30,41,59,0.5)"; e.target.style.boxShadow = "none"; }}
                />
              </div>
            </div>

            {/* Mot de passe */}
            <div style={{ marginBottom: "28px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "11px", fontWeight: "600", color: "rgba(165,180,252,0.8)", marginBottom: "8px", letterSpacing: "1.5px", textTransform: "uppercase", fontFamily: "'Space Grotesk', sans-serif" }}><span style={{ width: 3, height: 12, background: "linear-gradient(180deg,#6366f1,#06b6d4)", borderRadius: 2, display: "inline-block" }} />Mot de passe</label>
              <div style={{ position: "relative" }}>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ position: "absolute", left: "17px", top: "50%", transform: "translateY(-50%)", color: "rgba(165,180,252,0.75)", pointerEvents: "none", zIndex: 5 }}><rect x="4.5" y="10.5" width="15" height="10.5" rx="3" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /><path d="M12 14.7v2.1" /></svg>
                <input
                  id="password"
                  name="password"
                  type="password"
                  value={password}
                  onChange={e => { setPassword(e.target.value); setError(""); }}
                  onKeyDown={e => e.key === "Enter" && handleLogin()}
                  placeholder="••••••••"
                  style={{ width: "100%", padding: "15px 48px 15px 48px", borderRadius: "14px", border: "1.5px solid rgba(99,102,241,0.2)", background: "rgba(15,23,42,0.6)", fontSize: "14px", color: "#f1f5f9", transition: "all 0.3s", boxSizing: "border-box", fontFamily: "'Outfit', sans-serif" }}
                  onFocus={e => { e.target.style.border = "1.5px solid #3b82f6"; e.target.style.background = "rgba(30,41,59,0.8)"; e.target.style.boxShadow = "0 0 20px rgba(59, 130, 246, 0.2)"; }}
                  onBlur={e => { e.target.style.border = "1.5px solid rgba(148,163,184,0.2)"; e.target.style.background = "rgba(30,41,59,0.5)"; e.target.style.boxShadow = "none"; }}
                />
              </div>
            </div>

            {/* Message d'erreur */}
            {error && <div style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)", borderRadius: "14px", padding: "13px 16px", marginBottom: "20px", fontSize: "13px", color: "#fca5a5", display: "flex", alignItems: "center", gap: "10px", backdropFilter: "blur(8px)", boxShadow: "0 4px 20px rgba(239,68,68,0.1)" }}>
              <span style={{ fontSize: 18, flexShrink: 0 }}>⚠️</span>
              <span style={{ fontWeight: 500, lineHeight: 1.4 }}>{error}</span>
            </div>}

            {/* Bouton de connexion */}
            <button
              onClick={handleLogin}
              disabled={loading}
              style={{ width: "100%", padding: "14px 0", borderRadius: "12px", border: "none", background: "linear-gradient(135deg,#6366f1 0%,#06b6d4 100%)", color: "#fff", fontSize: "15px", fontWeight: "700", cursor: loading ? "default" : "pointer", transition: "all 0.3s", boxShadow: "0 8px 32px rgba(99,102,241,0.4)", opacity: loading ? 0.7 : 1, display: "flex", alignItems: "center", justifyContent: "center", letterSpacing: "0.3px", position: "relative", overflow: "hidden" }}
              onMouseEnter={e => !loading && (e.target.style.boxShadow = "0 15px 40px rgba(59, 130, 246, 0.4)")}
              onMouseLeave={e => !loading && (e.target.style.boxShadow = "0 10px 30px rgba(59, 130, 246, 0.3)")}
            >
              {loading ? (
                <>
                  <svg width="16" height="16" viewBox="0 0 16 16" style={{ marginRight: "8px", animation: "spin 1s linear infinite" }}>
                    <circle cx="8" cy="8" r="6" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="10,16" />
                  </svg>
                  Connexion...
                </>
              ) : "Se connecter →"}
            </button>
          </div>

      </div>
    </div>
  );
}

// Couleur du panneau des contrôles : l'onglet actif doit être strictement de la même couleur pour s'y fondre
const TAB_PANEL_BG = "var(--t2a2a2e)";

// ─── ICÔNE ASTREINTE : clé à molette croisant un cadran (remplace la clochette) ───
// Silhouette de la clé : pictogramme « build » de Material Design (licence Apache 2.0).
const ASTREINTE_WRENCH = "M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.4 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4z";
function AstreinteIcon({ size = 16, style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"
      style={{ display: "inline-block", verticalAlign: "-0.2em", flexShrink: 0, ...style }}>
      <defs>
        <mask id="astreinte-icon-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect width="24" height="24" fill="white" />
          <path d={ASTREINTE_WRENCH} fill="black" stroke="black" strokeWidth="3.4" strokeLinejoin="round" />
        </mask>
      </defs>
      {/* cadran, détouré autour de la clé */}
      <g mask="url(#astreinte-icon-cut)" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9.3" strokeWidth="1.7" />
        <path d="M12 4.9v1.9M19.1 12h-1.9M12 19.1v-1.9M4.9 12h1.9" strokeWidth="1.5" />
        <path d="M12 12l3.4-3.4" strokeWidth="1.6" />
      </g>
      <path d={ASTREINTE_WRENCH} fill="currentColor" />
    </svg>
  );
}

// ─── SURFACE UNIQUE DE TOUTES LES POP-UPS (sombre, identique partout) ───
const POPUP_SURFACE = {
  background: "linear-gradient(145deg,var(--t222226),var(--t323236))",
  border: "1px solid rgba(var(--ink),0.1)",
  boxShadow: "0 24px 60px rgba(0,0,0,0.55), 0 0 0 1px rgba(var(--ink),0.03) inset",
};
const ROLE_OPTIONS = [
  { value: "agent", label: "Agent" },
  { value: "coordinator", label: "Coordinateur" },
  { value: "manager", label: "Manager" },
];

// ─── LISTE DÉROULANTE UNIFIÉE (remplace les listes natives du navigateur) ───
function PopupSelect({ value, onChange, options, placeholder = "Sélectionner…", variant = "field" }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const popRef = useRef(null);
  const compact = variant === "compact";
  const selected = options.find(o => o.value === value);
  const showPlaceholder = !selected || selected.value === "";

  function toggle() {
    if (open) { setOpen(false); return; }
    const r = btnRef.current.getBoundingClientRect();
    const width = Math.max(r.width, compact ? 230 : 0);
    const estH = Math.min(options.length * 40 + 12, 264);
    const spaceBelow = window.innerHeight - r.bottom;
    const up = spaceBelow < estH + 16 && r.top > spaceBelow;
    setPos({
      left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)),
      width,
      ...(up ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }),
      up,
    });
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onDown = e => { if (btnRef.current?.contains(e.target) || popRef.current?.contains(e.target)) return; setOpen(false); };
    const onKey = e => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } };
    const onScroll = e => { if (popRef.current?.contains(e.target)) return; setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open]);

  const triggerStyle = compact ? {
    display: "inline-flex", alignItems: "center", gap: 8, width: "auto",
    padding: "5px 10px", borderRadius: 8,
    border: "1.5px solid #0d9488", background: "#fff", color: "#0d9488",
    fontSize: 11, fontWeight: 600,
  } : {
    display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, width: "100%",
    padding: "10px 14px", borderRadius: 12,
    border: open ? "1.5px solid #6366f1" : "1.5px solid rgba(var(--ink),0.1)",
    background: open ? "rgba(99,102,241,0.08)" : "rgba(var(--ink),0.05)",
    color: showPlaceholder ? "#64748b" : "var(--tf1f5f9)",
    fontSize: 14, fontWeight: 400,
    boxShadow: open ? "0 0 0 3px rgba(99,102,241,0.16)" : "none",
  };

  return (
    <>
      <button type="button" ref={btnRef} onClick={toggle}
        style={{ ...triggerStyle, cursor: "pointer", textAlign: "left", outline: "none", fontFamily: "'Outfit',sans-serif", transition: "all 0.2s ease" }}>
        <span style={{ flex: compact ? "none" : 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {showPlaceholder ? (selected?.label || placeholder) : selected.label}
        </span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={compact ? "#0d9488" : "var(--t94a3b8)"} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"
          style={{ flexShrink: 0, transform: open ? "rotate(180deg)" : "none", transition: "transform 0.25s cubic-bezier(0.34,1.56,0.64,1)" }}>
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {open && pos && (
        <div ref={popRef} onClick={e => e.stopPropagation()} style={{
          position: "fixed", left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom,
          ...POPUP_SURFACE, borderRadius: 14, padding: 6, zIndex: 999999,
          maxHeight: 264, overflowY: "auto",
          animation: "slideIn 0.18s cubic-bezier(0.34,1.56,0.64,1)",
          transformOrigin: pos.up ? "bottom" : "top",
        }}>
          {options.map((o, i) => {
            const sel = o.value === value;
            return (
              <button key={String(o.value) + "_" + i} type="button"
                onClick={() => { onChange(o.value); setOpen(false); }}
                style={{
                  display: "flex", alignItems: "center", gap: 8, width: "100%",
                  padding: "9px 12px", border: "none", borderRadius: 9, marginBottom: i < options.length - 1 ? 2 : 0,
                  background: sel ? "linear-gradient(135deg,rgba(99,102,241,0.38),rgba(99,102,241,0.2))" : "transparent",
                  color: sel ? "#fff" : (o.value === "" ? "var(--t94a3b8)" : "var(--te2e8f0)"),
                  fontSize: 13, fontWeight: sel ? 700 : 500, fontFamily: "'Outfit',sans-serif",
                  cursor: "pointer", textAlign: "left",
                  animation: `fadeIn 0.2s ease ${i * 0.02}s both`, transition: "background 0.15s ease",
                }}
                onMouseEnter={e => { if (!sel) e.currentTarget.style.background = "rgba(var(--ink),0.07)"; }}
                onMouseLeave={e => { if (!sel) e.currentTarget.style.background = "transparent"; }}>
                <span style={{ flex: 1 }}>{o.label}</span>
                {o.hint && <span style={{ fontSize: 10, color: "#64748b", fontWeight: 500 }}>{o.hint}</span>}
                {sel && <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a5b4fc" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}

function Modal({ title, children }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(var(--panel,18,18,22),0.75)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, backdropFilter: "blur(6px)", animation: "fadeIn 0.2s ease" }}>
      <div style={{ background: "linear-gradient(145deg,var(--t1c1c20),var(--t26262b))", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 20, padding: 32, width: 480, maxWidth: "95vw", boxShadow: "0 30px 80px rgba(0,0,0,0.6)", maxHeight: "90vh", overflowY: "auto", animation: "popIn 0.35s cubic-bezier(0.34,1.56,0.64,1)" }}>
        <h2 style={{ margin: "0 0 20px", fontSize: 18, fontWeight: 700, color: "var(--tf1f5f9)", animation: "fadeInUp 0.4s ease 0.1s both" }}>{title}</h2>
        {children}
      </div>
    </div>
  );
}
function ModalButtons({ onCancel, onConfirm, confirmLabel, confirmColor, disabled }) {
  return (<div style={{ display: "flex", gap: 10 }}>
    <button onClick={onCancel} style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid rgba(var(--ink),0.1)", background: "rgba(var(--ink),0.05)", cursor: "pointer", fontSize: 14, color: "var(--t94a3b8)", fontWeight: 500, transition: "all 0.2s ease" }}>Annuler</button>
    <button onClick={onConfirm} disabled={disabled} className="btn-primary" style={{ flex: 1, padding: 10, borderRadius: 8, border: "none", background: disabled ? "rgba(var(--ink),0.05)" : (confirmColor || "linear-gradient(135deg,var(--t5a92c8),#A9CCEC)"), color: disabled ? "var(--t9aa6bd)" : "#fff", cursor: disabled ? "default" : "pointer", fontSize: 14, fontWeight: 600, transition: "all 0.2s ease", opacity: disabled ? 0.6 : 1 }}>{confirmLabel}</button>
  </div>);
}
function Field({ label, value, onChange, placeholder, style = {} }) {
  return (<div style={style}>
    {label && <label className="label">{label}</label>}
    <input value={value || ""} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      className="input-field" />
  </div>);
}

function ContextMenu({ x, y, leave, onDeleteDay, onDeleteAll, onClose }) {
  const isMultiDay = leave.leaveStart !== leave.leaveEnd;
  const menuW = 240;
  const menuH = isMultiDay ? 140 : 100;
  const safeX = Math.min(x, window.innerWidth - menuW - 8);
  const safeY = Math.min(y, window.innerHeight - menuH - 8);
  return (
    <div onClick={e => e.stopPropagation()}
      className="context-menu" style={{ position: "fixed", top: safeY, left: safeX, zIndex: 99999, minWidth: menuW, overflow: "hidden" }}>
      <div className="context-menu-item">
        <span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: leave.color, marginRight: 8 }}></span>{leave.label}
      </div>
      <button onClick={e => { e.stopPropagation(); onDeleteDay(); }} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "11px 16px", border: "none", background: "none", cursor: "pointer", fontSize: 13, color: "#d97706", fontWeight: 500 }}>✂️ Supprimer ce jour seulement</button>
      {isMultiDay && <button onClick={e => { e.stopPropagation(); onDeleteAll(); }} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "11px 16px", border: "none", borderTop: "1px solid rgba(var(--ink),0.06)", background: "none", cursor: "pointer", fontSize: 13, color: "#ef4444", fontWeight: 500 }}>🗑 Supprimer toute la période</button>}
      <button onClick={e => { e.stopPropagation(); onClose(); }} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "9px 16px", border: "none", borderTop: "1px solid rgba(var(--ink),0.06)", background: "none", cursor: "pointer", fontSize: 13, color: "var(--t9aa6bd)" }}>✕ Annuler</button>
    </div>
  );
}


function CustomSelect({ label, value, onChange, options, placeholder = "Sélectionner..." }) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, width: 0 });
  const containerRef = useRef(null);
  const buttonRef = useRef(null);

  const selectedOption = options.find(opt => opt.value === value);

  const handleOpen = () => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setDropdownPos({
        top: rect.bottom + window.scrollY + 6,
        left: rect.left + window.scrollX,
        width: rect.width
      });
    }
    setIsOpen(!isOpen);
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target) && buttonRef.current && !buttonRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  return (
    <div style={{ position: "relative" }} ref={containerRef}>
      {label && (
        <label style={{ fontSize: 11, fontWeight: 600, color: "var(--t9aa6bd)", display: "block", marginBottom: 8 }}>
          {label}
        </label>
      )}
      <button
        ref={buttonRef}
        onClick={handleOpen}
        style={{
          width: "100%",
          padding: "10px 14px",
          borderRadius: 10,
          border: isOpen ? "1.5px solid var(--t5a92c8)" : "1.5px solid rgba(var(--ink),0.08)",
          fontSize: 13,
          fontWeight: 500,
          color: "var(--te2e8f0)",
          background: "linear-gradient(135deg, var(--t222226), var(--t222226))",
          cursor: "pointer",
          outline: "none",
          transition: "all 0.2s ease",
          boxSizing: "border-box",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          boxShadow: isOpen ? "0 0 0 3px rgba(99, 102, 241, 0.1)" : "none"
        }}
      >
        <span>{selectedOption?.label || placeholder}</span>
        <span style={{ fontSize: 12, transition: "transform 0.2s ease", transform: isOpen ? "rotate(180deg)" : "rotate(0deg)" }}>▼</span>
      </button>

      {isOpen && (
        <div style={{
          position: "fixed",
          top: dropdownPos.top,
          left: dropdownPos.left,
          width: dropdownPos.width,
          ...POPUP_SURFACE, borderRadius: 12,
          zIndex: 99999,
          overflow: "hidden",
          animation: "slideIn 0.15s ease",
          maxHeight: "300px",
          overflowY: "auto"
        }}>
          {options.map((option, idx) => (
            <button
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              onMouseEnter={() => setHighlightedIndex(idx)}
              onMouseLeave={() => setHighlightedIndex(-1)}
              style={{
                width: "100%",
                padding: "11px 14px",
                border: "none",
                background: value === option.value
                  ? "linear-gradient(135deg, var(--t5a92c8), #A9CCEC)"
                  : highlightedIndex === idx
                    ? "var(--t4a4a4e)"
                    : "var(--t26262b)",
                color: "var(--tf1f5f9)",
                cursor: "pointer",
                fontSize: 13,
                fontWeight: 500,
                textAlign: "left",
                transition: "all 0.15s ease",
                borderBottom: idx < options.length - 1 ? "1px solid rgba(var(--ink),0.05)" : "none",
                display: "flex",
                alignItems: "center",
                gap: 8
              }}
            >
              {value === option.value && <span style={{ fontSize: 12, color: "#fff" }}>✓</span>}
              <span>{option.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}



function AdminPanel({ canEditAdmins, agents, teams, leaveTypes, token, onAgentAdded, onAgentUpdated, onAgentDeleted, onTeamAdded, onTeamDeleted, onTeamRenamed, onTeamSlotChanged, onLeaveTypeAdded, onLeaveTypeUpdated, onLeaveTypeDeleted, showNotif, announcement, announceLevel, setAnnounceLevel, announceMsg, setAnnounceMsg, showAnnounceForm, setShowAnnounceForm, handlePostAnnouncement, handleDeleteAnnouncement, cssSubTeams, setCssSubTeams }) {
  const [tab, setTab] = useState("agents");
  const [addModal, setAddModal] = useState(false); const [editModal, setEditModal] = useState(null); const [deleteModal, setDeleteModal] = useState(null);
  const [newAgent, setNewAgent] = useState({ first_name: "", last_name: "", email: "", password: "", role: "agent", team: "" }); const [editData, setEditData] = useState({});
  const [newTeam, setNewTeam] = useState(""); const [newLT, setNewLT] = useState({ label: "", color: COLORS[0], is_exceptional: false }); const [showAddLTModal, setShowAddLTModal] = useState(false); const [loading, setLoading] = useState(false);
  const [teamModal, setTeamModal] = useState(false);
  const [renameTeam, setRenameTeam] = useState(null); // { id, name, newName }
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTeam, setFilterTeam] = useState("all");
  const [filterRole, setFilterRole] = useState("all");
  const [editLTModal, setEditLTModal] = useState(null); // { lt, label, color }

  async function handleAddAgent() {
    if (!newAgent.first_name || !newAgent.email || !newAgent.password) return; setLoading(true);
    try {
      const data = await apiFetch("/auth/register", token, { method: "POST", body: JSON.stringify(newAgent) });
      if (data.agent) { onAgentAdded({ id: data.agent.id, name: `${newAgent.first_name} ${newAgent.last_name}`, email: newAgent.email, role: newAgent.role, team: newAgent.team, avatar: getInitials(`${newAgent.first_name} ${newAgent.last_name}`) }); setAddModal(false); setNewAgent({ first_name: "", last_name: "", email: "", password: "", role: "agent", team: "" }); showNotif("Agent ajouté ✅"); }
      else showNotif(data.errors?.[0]?.msg || "Erreur", "error");
    } catch { showNotif("Erreur", "error"); } setLoading(false);
  }
  async function handleAddTeam() { if (!newTeam.trim()) return; try { const data = await apiFetch("/teams", token, { method: "POST", body: JSON.stringify({ name: newTeam.trim() }) }); if (data.id) { onTeamAdded(data); setNewTeam(""); showNotif("Équipe ajoutée ✅"); } } catch { showNotif("Erreur", "error"); } }
  async function handleDeleteTeam(team) { try { await apiFetch(`/teams/${team.id}`, token, { method: "DELETE" }); onTeamDeleted(team.id); showNotif("Équipe supprimée", "error"); } catch { showNotif("Erreur", "error"); } }
  async function handleSetAstreinteSlot(team, slot) {
    try {
      const data = await apiFetch(`/teams/${team.id}`, token, { method: "PATCH", body: JSON.stringify({ astreinte_slot: slot }) });
      if (data && data.id) {
        onTeamSlotChanged(team.id, data.astreinte_slot || null);
        showNotif(slot ? `Astreinte du vendredi : Équipe ${slot} ✅` : "Équipe retirée de l'astreinte");
      }
    } catch { showNotif("Erreur", "error"); }
  }
  async function handleRenameTeam() {
    if (!renameTeam || !renameTeam.newName?.trim()) return;
    try {
      const data = await apiFetch(`/teams/${renameTeam.id}`, token, { method: "PATCH", body: JSON.stringify({ name: renameTeam.newName.trim() }) });
      if (data.id) {
        onTeamRenamed(data.id, data.name);
        setRenameTeam(null);
        showNotif("Équipe renommée ✅");
      }
    } catch { showNotif("Erreur", "error"); }
  }
  async function handleAddLT() { if (!newLT.label.trim()) return; try { const data = await apiFetch("/leave-types", token, { method: "POST", body: JSON.stringify({ label: newLT.label.trim(), color: newLT.color, is_exceptional: newLT.is_exceptional }) }); if (data.id) { onLeaveTypeAdded({ ...data, bg: hexToLight(data.color), is_exceptional: data.is_exceptional || false }); setNewLT({ label: "", color: COLORS[0], is_exceptional: false }); showNotif("Type ajouté ✅"); } } catch { showNotif("Erreur", "error"); } }
  async function handleUpdateLT(lt, newLabel, newColor) { try { await apiFetch(`/leave-types/${lt.id}`, token, { method: "PATCH", body: JSON.stringify({ label: newLabel, color: newColor }) }); onLeaveTypeUpdated(lt.id, { label: newLabel, color: newColor, bg: hexToLight(newColor) }); showNotif("Modifié ✅"); } catch { showNotif("Erreur", "error"); } }
  async function handleAssignAgentTeam(agentId, teamName) {
    if (agents.find(a => a.id === agentId)?.role === "admin" && !canEditAdmins) { showNotif("Seul un Admin peut modifier un Admin", "error"); return; }
    try {
      await apiFetch(`/agents/${agentId}`, token, { method: "PATCH", body: JSON.stringify({ team: teamName }) });
      onAgentUpdated(agentId, { team: teamName });
      showNotif("Équipe mise à jour ✅");
    } catch { showNotif("Erreur", "error"); }
  }
  async function handleDeleteLT(lt) { try { await apiFetch(`/leave-types/${lt.id}`, token, { method: "DELETE" }); onLeaveTypeDeleted(lt.id); showNotif("Type supprimé", "error"); } catch { showNotif("Erreur", "error"); } }

  const TAB_CONFIG = [
    { id: "agents", label: "👥 Agents", color: "var(--t5a92c8)" },
    { id: "teams", label: "🏷 Équipes", color: "#0d9488" },
    { id: "subteams", label: "🔵 Sous-équipes Digital", color: "#2563eb" },
    { id: "leavetypes", label: "📋 Types de congés", color: "#f59e0b" },
    { id: "announcement", label: "📢 Annonce", color: "#ec4899" },
  ];
  const adminStyle = { padding: 24, animation: "fadeInUp 0.5s ease", maxWidth: 900 };
  return (
    <div style={adminStyle}>
      {/* ── Onglets ── */}
      <div style={{ background: "var(--t222226)", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 12, padding: "12px 16px", marginBottom: 20, boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
        <div style={{ display: "flex", gap: 6 }}>
          {TAB_CONFIG.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              padding: "5px 13px", borderRadius: 9, border: `2px solid ${tab === t.id ? t.color : "rgba(var(--ink),0.08)"}`,
              background: tab === t.id ? t.color : "var(--t222226)",
              color: tab === t.id ? "#fff" : "var(--t9aa6bd)",
              cursor: "pointer", fontSize: 11, fontWeight: tab === t.id ? 700 : 500,
              boxShadow: tab === t.id ? `0 3px 12px ${t.color}40` : "none",
              transition: "all 0.15s"
            }}
              onMouseEnter={e => { if (tab !== t.id) { e.currentTarget.style.borderColor = t.color; e.currentTarget.style.color = t.color; e.currentTarget.style.background = "var(--t222226)"; } }}
              onMouseLeave={e => { if (tab !== t.id) { e.currentTarget.style.borderColor = "rgba(var(--ink),0.08)"; e.currentTarget.style.color = "var(--t9aa6bd)"; e.currentTarget.style.background = "var(--t222226)"; } }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      {tab === "agents" && (
        <div>
          {/* Barre de recherche et filtres */}
          <div style={{ background: "var(--t222226)", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 12, overflow: "hidden", boxShadow: "0 2px 12px rgba(0,0,0,0.06)", marginBottom: 16 }}>
            <div style={{ padding: "14px 18px", background: "linear-gradient(135deg,var(--t222226),var(--t222226))", borderBottom: "1px solid rgba(var(--ink),0.08)" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {/* Champ Rechercher */}
                <input
                  type="text"
                  placeholder="🔍 Rechercher un agent (nom, email)..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: 8,
                    background: "var(--t222226)",
                    color: "var(--te2e8f0)",
                    border: "1.5px solid rgba(var(--ink),0.08)",
                    fontSize: 13,
                    outline: "none",
                    boxSizing: "border-box",
                    transition: "border 0.15s"
                  }}
                  onFocus={e => e.target.style.borderColor = "var(--t5a92c8)"}
                  onBlur={e => e.target.style.borderColor = "rgba(var(--ink),0.08)"}
                />
                {/* Filtres */}
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  {/* Filtre Équipe */}
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <CustomSelect
                      label="Équipe"
                      value={filterTeam}
                      onChange={setFilterTeam}
                      options={[
                        { value: "all", label: "Toutes les équipes" },
                        ...[...new Set(agents.map(a => a.team).filter(Boolean))].map(team => ({ value: team, label: team }))
                      ]}
                    />
                  </div>
                  {/* Filtre Rôle */}
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <CustomSelect
                      label="Rôle"
                      value={filterRole}
                      onChange={setFilterRole}
                      options={[
                        { value: "all", label: "Tous les rôles" },
                        { value: "admin", label: "Admin" },
                        { value: "manager", label: "Manager" },
                        { value: "coordinator", label: "Coordinateur" },
                        { value: "agent", label: "Agent" }
                      ]}
                    />
                  </div>
                  {/* Bouton Réinitialiser */}
                  {(searchQuery || filterTeam !== "all" || filterRole !== "all") && (
                    <button
                      onClick={() => { setSearchQuery(""); setFilterTeam("all"); setFilterRole("all"); }}
                      style={{
                        alignSelf: "flex-end",
                        padding: "8px 14px",
                        borderRadius: 7,
                        border: "1.5px solid rgba(var(--ink),0.08)",
                        background: "var(--t222226)",
                        color: "var(--t9aa6bd)",
                        cursor: "pointer",
                        fontSize: 12,
                        fontWeight: 600,
                        transition: "all 0.15s"
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = "var(--t222226)"; e.currentTarget.style.borderColor = "rgba(var(--ink),0.08)"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = "var(--t222226)"; e.currentTarget.style.borderColor = "rgba(var(--ink),0.08)"; }}
                    >
                      ✕ Réinitialiser
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Liste des agents filtrée */}
          <div style={{ background: "var(--t222226)", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 12, overflow: "hidden", boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
            <div style={{ padding: "12px 18px", background: "linear-gradient(135deg,var(--t222226),var(--t222226))", borderBottom: "1px solid rgba(var(--ink),0.08)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: "#3F76AE" }}>👥 {agents.filter(a => {
                const matchSearch = searchQuery === "" || a.name.toLowerCase().includes(searchQuery.toLowerCase()) || a.email.toLowerCase().includes(searchQuery.toLowerCase());
                const matchTeam = filterTeam === "all" || a.team === filterTeam;
                const matchRole = filterRole === "all" || a.role === filterRole;
                return matchSearch && matchTeam && matchRole;
              }).length} agent{agents.filter(a => {
                const matchSearch = searchQuery === "" || a.name.toLowerCase().includes(searchQuery.toLowerCase()) || a.email.toLowerCase().includes(searchQuery.toLowerCase());
                const matchTeam = filterTeam === "all" || a.team === filterTeam;
                const matchRole = filterRole === "all" || a.role === filterRole;
                return matchSearch && matchTeam && matchRole;
              }).length > 1 ? "s" : ""}</span>
              <button onClick={() => setAddModal(true)} className="btn-primary" style={{ display: "flex", alignItems: "center", gap: 8 }}>＋ Ajouter un agent</button>
            </div>
            {agents.filter(a => {
              const matchSearch = searchQuery === "" || a.name.toLowerCase().includes(searchQuery.toLowerCase()) || a.email.toLowerCase().includes(searchQuery.toLowerCase());
              const matchTeam = filterTeam === "all" || a.team === filterTeam;
              const matchRole = filterRole === "all" || a.role === filterRole;
              return matchSearch && matchTeam && matchRole;
            }).length === 0 ? (
              <div style={{ padding: "40px 16px", textAlign: "center", color: "var(--t94a3b8)", fontSize: 12 }}>
                Aucun agent ne correspond à vos critères
              </div>
            ) : (
              agents.filter(a => {
                const matchSearch = searchQuery === "" || a.name.toLowerCase().includes(searchQuery.toLowerCase()) || a.email.toLowerCase().includes(searchQuery.toLowerCase());
                const matchTeam = filterTeam === "all" || a.team === filterTeam;
                const matchRole = filterRole === "all" || a.role === filterRole;
                return matchSearch && matchTeam && matchRole;
              }).map((a, i, filtered) => (
                <div key={a.id} style={{ display: "grid", gridTemplateColumns: "40px 1fr auto", alignItems: "center", gap: 14, padding: "11px 16px", borderBottom: i < filtered.length - 1 ? "1px solid rgba(var(--ink),0.08)" : "none", transition: "background 0.1s" }}
                  onMouseEnter={e => e.currentTarget.style.background = "var(--t222226)"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                  <div style={{ width: 36, height: 36, borderRadius: "50%", background: teamGradient(a.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 12, fontWeight: 700 }}>{a.avatar}</div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontWeight: 600, fontSize: 13, color: a.is_active !== false ? "var(--te2e8f0)" : "var(--t94a3b8)" }}>{a.name}</span>
                      {a.is_active === false && <span style={{ background: "rgba(229,188,25,0.14)", color: "#d97706", padding: "1px 7px", borderRadius: 4, fontSize: 10, fontWeight: 700, border: "1px solid rgba(229,188,25,0.35)" }}>⏸ Inactif</span>}
                      <span style={{ background: a.role === "admin" ? "rgba(229,188,25,0.14)" : a.role === "manager" ? "var(--t222226)" : a.role === "coordinator" ? "var(--t222226)" : "var(--t222226)", color: a.role === "admin" ? "#92400e" : a.role === "manager" ? "var(--tA9CCEC)" : a.role === "coordinator" ? "#0369a1" : "var(--t9aa6bd)", padding: "1px 7px", borderRadius: 4, fontSize: 10, fontWeight: 600 }}>{a.role === "admin" ? "Admin" : a.role === "manager" ? "Manager" : a.role === "coordinator" ? "Coordinateur" : "Agent"}</span>
                      {a.role === "agent" && a.can_book_presence_sites && <span style={{ background: "var(--t222226)", color: "#0369a1", padding: "1px 7px", borderRadius: 4, fontSize: 10, fontWeight: 600 }}>🏢 Présences</span>}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--t94a3b8)", marginTop: 1 }}>{a.email}{a.team && <span style={{ marginLeft: 8, color: "var(--t9aa6bd)" }}>· {a.team}</span>}</div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      title={a.is_active !== false ? "Désactiver temporairement" : "Réactiver"}
                      onClick={async () => {
                        const newVal = a.is_active === false ? true : false;
                        try {
                          await apiFetch(`/agents/${a.id}`, token, { method: "PATCH", body: JSON.stringify({ is_active: newVal }) });
                          onAgentUpdated(a.id, { is_active: newVal });
                          showNotif(newVal ? "Agent réactivé ✅" : "Agent désactivé ⏸");
                        } catch { showNotif("Erreur", "error"); }
                      }}
                      style={{ padding: "5px 10px", borderRadius: 7, border: `1.5px solid ${a.is_active !== false ? "rgba(var(--ink),0.08)" : "#fcd34d"}`, background: a.is_active !== false ? "var(--t222226)" : "rgba(229,188,25,0.14)", cursor: "pointer", fontSize: 12, color: a.is_active !== false ? "var(--t94a3b8)" : "#d97706", fontWeight: 600, transition: "all 0.15s" }}
                      onMouseEnter={e => { e.currentTarget.style.background = a.is_active !== false ? "rgba(229,188,25,0.14)" : "#f59e0b"; e.currentTarget.style.color = a.is_active !== false ? "#d97706" : "#fff"; e.currentTarget.style.borderColor = "#f59e0b"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = a.is_active !== false ? "var(--t222226)" : "rgba(229,188,25,0.14)"; e.currentTarget.style.color = a.is_active !== false ? "var(--t94a3b8)" : "#d97706"; e.currentTarget.style.borderColor = a.is_active !== false ? "rgba(var(--ink),0.08)" : "#fcd34d"; }}>
                      {a.is_active !== false ? "⏸" : "▶"}
                    </button>
                    {a.role === "admin" && !canEditAdmins
                      ? <span title="Seul un Admin peut modifier un Admin" style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "6px 12px", borderRadius: 8, border: "1px solid rgba(var(--ink),0.12)", color: "var(--t9aa6bd)", fontSize: 12, fontWeight: 600, cursor: "not-allowed" }}>🔒 Réservé aux Admin</span>
                      : <button onClick={() => { const parts = a.name.split(" "); setEditModal(a); setEditData({ first_name: parts[0] || "", last_name: parts.slice(1).join(" ") || "", email: a.email, team: a.team, role: a.role, password: "", can_book_presence_sites: a.can_book_presence_sites || false }); }} className="btn-edit">✏️ Modifier</button>}
                    {a.role !== "admin" && <button onClick={() => setDeleteModal(a)} className="btn-delete">✕</button>}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
      {tab === "teams" && (
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#0d9488" }}>{teams.length} équipe{teams.length > 1 ? "s" : ""}</span>
            <button onClick={() => { setNewTeam(""); setTeamModal(true); }}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 16px", borderRadius: 9, border: "none", background: "linear-gradient(135deg,#0d9488,#14b8a6)", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 700, boxShadow: "0 2px 10px rgba(13,148,136,0.35)", transition: "all 0.15s" }}>
              ＋ Nouvelle équipe
            </button>
          </div>
          {!selectedTeam && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 12 }}>
              {teams.map(t => {
                const tAgents = agents.filter(a => a.team === t.name && a.role !== "admin");
                return (
                  <div key={t.id || t.name}
                    onClick={() => setSelectedTeam(t)}
                    style={{ background: "var(--t222226)", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 14, padding: "18px 16px", cursor: "pointer", boxShadow: "0 2px 10px rgba(0,0,0,0.05)", transition: "all 0.18s", position: "relative", overflow: "hidden" }}
                    onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 6px 24px rgba(13,148,136,0.15)"; e.currentTarget.style.borderColor = "#0d9488"; e.currentTarget.style.transform = "translateY(-2px)"; }}
                    onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 2px 10px rgba(0,0,0,0.05)"; e.currentTarget.style.borderColor = "rgba(var(--ink),0.08)"; e.currentTarget.style.transform = "translateY(0)"; }}>
                    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: teamGradient(t.name), borderRadius: "14px 14px 0 0" }} />
                    <div style={{ display: "flex", marginBottom: 10, marginTop: 4 }}>
                      {tAgents.slice(0, 4).map((a, i) => (
                        <div key={a.id} style={{ width: 28, height: 28, borderRadius: "50%", background: teamGradient(a.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 9, fontWeight: 700, border: "2px solid rgba(var(--ink),0.08)", marginLeft: i === 0 ? 0 : -8, flexShrink: 0, zIndex: 4 - i }}>{a.avatar}</div>
                      ))}
                      {tAgents.length > 4 && (
                        <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--t222226)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--t9aa6bd)", fontSize: 9, fontWeight: 700, border: "2px solid rgba(var(--ink),0.08)", marginLeft: -8, flexShrink: 0 }}>+{tAgents.length - 4}</div>
                      )}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "var(--te2e8f0)", marginBottom: 4 }}>{t.name}</div>
                    {t.name !== "Admin" && (
                      <div onClick={e => e.stopPropagation()} style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 8 }}>
                        <span style={{ fontSize: 9, fontWeight: 800, color: "var(--t94a3b8)", textTransform: "uppercase", letterSpacing: "0.6px", marginRight: 2 }}><AstreinteIcon size={11} /> Astreinte</span>
                        {[{ v: null, l: "—" }, { v: "A", l: "A" }, { v: "B", l: "B" }].map(o => {
                          const on = (t.astreinte_slot || null) === o.v;
                          return (
                            <button key={String(o.v)} onClick={() => handleSetAstreinteSlot(t, o.v)}
                              style={{ minWidth: 24, padding: "2px 7px", borderRadius: 6, border: on ? "1.5px solid #f59e0b" : "1.5px solid rgba(var(--ink),0.08)", background: on ? "rgba(229,188,25,0.14)" : "var(--t222226)", color: on ? "#b45309" : "var(--t94a3b8)", cursor: "pointer", fontSize: 10, fontWeight: on ? 800 : 600 }}>{o.l}</button>
                          );
                        })}
                      </div>
                    )}
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <span style={{ fontSize: 11, color: "var(--t94a3b8)" }}>{tAgents.length} agent{tAgents.length !== 1 ? "s" : ""}</span>
                      <div style={{ display: "flex", gap: 5 }}>
                        <button onClick={e => { e.stopPropagation(); setRenameTeam({ id: t.id, name: t.name, newName: t.name }); }}
                          style={{ padding: "2px 8px", borderRadius: 6, border: "1.5px solid rgba(var(--ink),0.08)", background: "var(--t222226)", cursor: "pointer", fontSize: 10, color: "#3F76AE", fontWeight: 600, transition: "all 0.15s" }}
                          onMouseEnter={e => { e.currentTarget.style.background = "var(--t5a92c8)"; e.currentTarget.style.color = "#fff"; e.currentTarget.style.borderColor = "var(--t5a92c8)"; }}
                          onMouseLeave={e => { e.currentTarget.style.background = "var(--t222226)"; e.currentTarget.style.color = "#3F76AE"; e.currentTarget.style.borderColor = "rgba(var(--ink),0.08)"; }}>
                          ✏️
                        </button>
                        {t.name !== "Admin" && (
                          <button onClick={e => { e.stopPropagation(); handleDeleteTeam(t); }}
                            style={{ padding: "2px 8px", borderRadius: 6, border: "1.5px solid rgba(229,25,25,0.35)", background: "var(--t222226)", cursor: "pointer", fontSize: 10, color: "#ef4444", fontWeight: 600, transition: "all 0.15s" }}
                            onMouseEnter={e => { e.currentTarget.style.background = "#ef4444"; e.currentTarget.style.color = "#fff"; e.currentTarget.style.borderColor = "rgba(229,25,25,0.35)"; }}
                            onMouseLeave={e => { e.currentTarget.style.background = "var(--t222226)"; e.currentTarget.style.color = "#ef4444"; e.currentTarget.style.borderColor = "rgba(229,25,25,0.35)"; }}>
                            🗑
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {selectedTeam && (
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                <button onClick={() => setSelectedTeam(null)}
                  style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 8, border: "1.5px solid rgba(var(--ink),0.12)", background: "rgba(var(--ink),0.07)", cursor: "pointer", fontSize: 12, color: "var(--t94a3b8)", fontWeight: 600, transition: "all 0.15s", flexShrink: 0 }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "#0d9488"; e.currentTarget.style.color = "#0d9488"; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(var(--ink),0.12)"; e.currentTarget.style.color = "var(--t94a3b8)"; }}>
                  ← Retour
                </button>
                <span style={{ fontSize: 18, fontWeight: 800, color: "var(--tf1f5f9)", fontFamily: "'Space Grotesk', sans-serif", letterSpacing: "-0.3px" }}>{selectedTeam.name}</span>
                <span style={{ fontSize: 11, color: "#0d9488", background: "rgba(13,148,136,0.15)", border: "1px solid rgba(13,148,136,0.3)", padding: "2px 9px", borderRadius: 20, fontWeight: 700 }}>
                  {agents.filter(a => a.team === selectedTeam.name && a.role !== "admin").length} agent{agents.filter(a => a.team === selectedTeam.name && a.role !== "admin").length !== 1 ? "s" : ""}
                </span>
              </div>
              <div style={{ background: "var(--t222226)", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 12, overflow: "hidden", boxShadow: "0 4px 16px rgba(0,0,0,0.07)" }}>
                <div style={{ padding: "10px 16px", background: "linear-gradient(135deg,rgba(25,229,182,0.14),var(--t222226))", borderBottom: "1px solid rgba(var(--ink),0.08)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#0d9488" }}>Membres</span>
                  {agents.filter(a => a.role !== "admin" && a.team !== selectedTeam.name).length > 0 && (
                    <PopupSelect variant="compact" value="" placeholder="＋ Ajouter un agent..."
                      onChange={v => { if (v) handleAssignAgentTeam(v, selectedTeam.name); }}
                      options={agents.filter(a => a.role !== "admin" && a.team !== selectedTeam.name).map(a => ({ value: a.id, label: a.name, hint: a.team || "" }))} />
                  )}
                </div>
                {agents.filter(a => a.team === selectedTeam.name && a.role !== "admin").length === 0 && (
                  <div style={{ padding: "24px 16px", textAlign: "center", color: "var(--t94a3b8)", fontSize: 12 }}>Aucun agent dans cette équipe</div>
                )}
                {agents.filter(a => a.team === selectedTeam.name && a.role !== "admin").map((a, i, arr) => (
                  <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 16px", borderBottom: i < arr.length - 1 ? "1px solid rgba(var(--ink),0.08)" : "none", transition: "background 0.1s" }}
                    onMouseEnter={e => e.currentTarget.style.background = "var(--t222226)"}
                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                    <div style={{ width: 34, height: 34, borderRadius: "50%", background: teamGradient(a.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{a.avatar}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--te2e8f0)" }}>{a.name}</div>
                      <div style={{ fontSize: 11, color: "var(--t94a3b8)" }}>{a.email}</div>
                    </div>
                    <span style={{ background: a.role === "manager" ? "var(--t222226)" : a.role === "coordinator" ? "var(--t222226)" : "var(--t222226)", color: a.role === "manager" ? "var(--tA9CCEC)" : a.role === "coordinator" ? "#0369a1" : "var(--t9aa6bd)", padding: "2px 8px", borderRadius: 5, fontSize: 10, fontWeight: 600 }}>
                      {a.role === "manager" ? "Manager" : a.role === "coordinator" ? "Coordinateur" : "Agent"}
                    </span>
                    <button onClick={() => handleAssignAgentTeam(a.id, "")}
                      style={{ padding: "4px 10px", borderRadius: 7, border: "1.5px solid rgba(var(--ink),0.08)", background: "var(--t222226)", cursor: "pointer", fontSize: 11, color: "var(--t9aa6bd)", fontWeight: 500, transition: "all 0.15s" }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(229,25,25,0.35)"; e.currentTarget.style.color = "#ef4444"; e.currentTarget.style.background = "var(--t222226)"; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(var(--ink),0.08)"; e.currentTarget.style.color = "var(--t9aa6bd)"; e.currentTarget.style.background = "var(--t222226)"; }}>
                      ↩ Retirer
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {renameTeam && (
            <div onClick={() => setRenameTeam(null)} style={{ position: "fixed", inset: 0, background: "rgba(var(--panel,18,18,22),0.75)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, backdropFilter: "blur(6px)" }}>
              <div onClick={e => e.stopPropagation()} style={{ background: "linear-gradient(145deg,var(--t1c1c20),var(--t26262b))", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 18, padding: "28px 28px 24px", width: 380, boxShadow: "0 30px 80px rgba(0,0,0,0.6)", animation: "slideIn 0.2s ease" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg,var(--t5a92c8),#A9CCEC)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>✏️</div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: "var(--tf1f5f9)" }}>Renommer l'équipe</div>
                    <div style={{ fontSize: 11, color: "var(--t94a3b8)" }}>Ancien nom : <strong style={{ color: "var(--t5a92c8)" }}>{renameTeam.name}</strong></div>
                  </div>
                </div>
                <input autoFocus value={renameTeam.newName}
                  onChange={e => setRenameTeam(p => ({ ...p, newName: e.target.value }))}
                  onKeyDown={e => { if (e.key === "Enter") handleRenameTeam(); if (e.key === "Escape") setRenameTeam(null); }}
                  placeholder="Nouveau nom de l'équipe..."
                  style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: "1.5px solid rgba(var(--ink),0.12)", background: "rgba(var(--ink),0.05)", color: "var(--tf1f5f9)", fontSize: 14, outline: "none", boxSizing: "border-box", marginBottom: 16, transition: "border 0.15s", fontFamily: "'Outfit',sans-serif" }}
                  onFocus={e => e.target.style.borderColor = "var(--t5a92c8)"}
                  onBlur={e => e.target.style.borderColor = "rgba(var(--ink),0.12)"}
                />
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => setRenameTeam(null)} style={{ flex: 1, padding: "10px", borderRadius: 9, border: "1px solid rgba(var(--ink),0.1)", background: "rgba(var(--ink),0.05)", cursor: "pointer", fontSize: 13, color: "var(--t94a3b8)", fontWeight: 600 }}>Annuler</button>
                  <button onClick={handleRenameTeam} disabled={!renameTeam.newName?.trim() || renameTeam.newName.trim() === renameTeam.name}
                    style={{ flex: 2, padding: "10px", borderRadius: 9, border: "none", background: renameTeam.newName?.trim() && renameTeam.newName.trim() !== renameTeam.name ? "linear-gradient(135deg,var(--t5a92c8),#A9CCEC)" : "rgba(var(--ink),0.05)", color: renameTeam.newName?.trim() && renameTeam.newName.trim() !== renameTeam.name ? "#fff" : "var(--t9aa6bd)", cursor: "pointer", fontSize: 13, fontWeight: 700, boxShadow: "0 2px 10px rgba(63,118,174,0.3)", transition: "all 0.15s" }}>
                    ✓ Renommer
                  </button>
                </div>
              </div>
            </div>
          )}
          {teamModal && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(var(--panel,18,18,22),0.75)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, backdropFilter: "blur(6px)" }}
              onClick={() => setTeamModal(false)}>
              <div style={{ background: "linear-gradient(145deg,var(--t1c1c20),var(--t26262b))", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 18, padding: "28px 28px 24px", width: 360, boxShadow: "0 30px 80px rgba(0,0,0,0.6)", animation: "slideIn 0.2s ease" }}
                onClick={e => e.stopPropagation()}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg,#0d9488,#14b8a6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🏷</div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: "var(--tf1f5f9)" }}>Nouvelle équipe</div>
                    <div style={{ fontSize: 11, color: "var(--t94a3b8)" }}>Saisissez le nom de l équipe</div>
                  </div>
                </div>
                <input autoFocus value={newTeam} onChange={e => setNewTeam(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") { handleAddTeam(); setTeamModal(false); } if (e.key === "Escape") setTeamModal(false); }}
                  placeholder="Ex: Développement, Marketing..."
                  style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: "1.5px solid rgba(var(--ink),0.08)", fontSize: 14, color: "var(--te2e8f0)", outline: "none", boxSizing: "border-box", marginBottom: 16, transition: "border 0.15s" }}
                  onFocus={e => e.target.style.borderColor = "#0d9488"}
                  onBlur={e => e.target.style.borderColor = "rgba(var(--ink),0.08)"}
                />
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => setTeamModal(false)}
                    style={{ flex: 1, padding: "10px", borderRadius: 9, border: "1px solid rgba(var(--ink),0.1)", background: "rgba(var(--ink),0.05)", cursor: "pointer", fontSize: 13, color: "var(--t94a3b8)", fontWeight: 600 }}>
                    Annuler
                  </button>
                  <button onClick={() => { handleAddTeam(); setTeamModal(false); }}
                    style={{ flex: 1, padding: "10px", borderRadius: 9, border: "none", background: "linear-gradient(135deg,#0d9488,#14b8a6)", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 700, boxShadow: "0 2px 10px rgba(13,148,136,0.35)" }}>
                    ＋ Créer
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      {tab === "subteams" && (() => {
        const cssAgents = agents.filter(a => a.team === "CSS Digital" && a.role !== "admin");
        const sub1 = cssAgents.filter(a => cssSubTeams[a.id] === "Equipe Digital 1");
        const sub2 = cssAgents.filter(a => cssSubTeams[a.id] === "Equipe Digital 2");
        const unassigned = cssAgents.filter(a => !cssSubTeams[a.id]);
        function assignAgent(agentId, subTeam) {
          const next = { ...cssSubTeams };
          if (subTeam === null) delete next[agentId];
          else next[agentId] = subTeam;
          setCssSubTeams(next);
          // Persister en BDD via API
          apiFetch(`/agents/${agentId}`, token, {
            method: "PATCH",
            body: JSON.stringify({ sub_team: subTeam || null })
          }).then(() => {
            onAgentUpdated(agentId, { sub_team: subTeam || null });
            showNotif("Sous-équipe enregistrée ✅");
          }).catch(() => showNotif("Erreur de sauvegarde", "error"));
        }
        function AgentCard({ agent, subTeam }) {
          const colorD1 = "#2563eb", colorD2 = "#0284c7";
          const bgD1 = "var(--teff6ff)", bgD2 = "var(--tf0f9ff)";
          return (
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", background: "var(--t222226)", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 10, transition: "all 0.15s", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 3px 12px rgba(0,0,0,0.08)"; e.currentTarget.style.borderColor = "rgba(var(--ink),0.08)"; }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 1px 4px rgba(0,0,0,0.04)"; e.currentTarget.style.borderColor = "rgba(var(--ink),0.08)"; }}>
              <div style={{ width: 32, height: 32, borderRadius: "50%", background: "linear-gradient(135deg,#3b82f6,#60a5fa)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{agent.avatar}</div>
              <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: "var(--te2e8f0)" }}>{agent.name}</span>
              <div style={{ display: "flex", gap: 5 }}>
                <button onClick={() => assignAgent(agent.id, "Equipe Digital 1")}
                  style={{ padding: "4px 10px", borderRadius: 7, border: `1.5px solid ${subTeam === "Equipe Digital 1" ? colorD1 : "var(--te2e8f0)"}`, background: subTeam === "Equipe Digital 1" ? bgD1 : "var(--t222226)", color: subTeam === "Equipe Digital 1" ? colorD1 : "var(--t94a3b8)", cursor: "pointer", fontSize: 11, fontWeight: subTeam === "Equipe Digital 1" ? 700 : 400, transition: "all 0.12s" }}>D1</button>
                <button onClick={() => assignAgent(agent.id, "Equipe Digital 2")}
                  style={{ padding: "4px 10px", borderRadius: 7, border: `1.5px solid ${subTeam === "Equipe Digital 2" ? colorD2 : "var(--te2e8f0)"}`, background: subTeam === "Equipe Digital 2" ? bgD2 : "var(--t222226)", color: subTeam === "Equipe Digital 2" ? colorD2 : "var(--t94a3b8)", cursor: "pointer", fontSize: 11, fontWeight: subTeam === "Equipe Digital 2" ? 700 : 400, transition: "all 0.12s" }}>D2</button>
                {subTeam && <button onClick={() => assignAgent(agent.id, null)}
                  style={{ padding: "4px 8px", borderRadius: 7, border: "1.5px solid rgba(229,25,25,0.35)", background: "var(--t222226)", color: "#ef4444", cursor: "pointer", fontSize: 11, fontWeight: 600, transition: "all 0.12s" }}>✕</button>}
              </div>
            </div>
          );
        }
        return (
          <div>
            <div style={{ background: "var(--t222226)", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 10, padding: "12px 16px", marginBottom: 18, fontSize: 12, color: "var(--tA9CCEC)", display: "flex", alignItems: "flex-start", gap: 10 }}>
              <span style={{ fontSize: 18, flexShrink: 0 }}>💡</span>
              <span>Assignez les agents CSS Digital à <strong>Equipe Digital 1</strong> ou <strong>Equipe Digital 2</strong>. L'assignation est enregistrée localement et se reflète immédiatement dans le planning. Les agents non assignés restent dans le groupe principal <em>CSS Digital</em>.</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
              {[{ label: "Equipe Digital 1", key: "Equipe Digital 1", color: "#2563eb", bg: "var(--t222226)", border: "rgba(var(--ink),0.08)", agents: sub1 },
                { label: "Equipe Digital 2", key: "Equipe Digital 2", color: "#0284c7", bg: "var(--t222226)", border: "rgba(var(--ink),0.08)", agents: sub2 }].map(col => (
                <div key={col.key} style={{ background: col.bg, border: `2px solid ${col.border}`, borderRadius: 12, overflow: "hidden" }}>
                  <div style={{ padding: "10px 14px", borderBottom: `1px solid ${col.border}`, display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ width: 10, height: 10, borderRadius: "50%", background: col.color }} />
                    <span style={{ fontSize: 13, fontWeight: 800, color: col.color }}>{col.label}</span>
                    <span style={{ marginLeft: "auto", fontSize: 11, color: col.color, background: col.border, padding: "1px 8px", borderRadius: 99, fontWeight: 700 }}>{col.agents.length} agent{col.agents.length !== 1 ? "s" : ""}</span>
                  </div>
                  <div style={{ padding: 10, display: "flex", flexDirection: "column", gap: 6, minHeight: 60 }}>
                    {col.agents.length === 0 && <div style={{ fontSize: 11, color: "var(--t94a3b8)", textAlign: "center", padding: "10px 0", fontStyle: "italic" }}>Aucun agent assigné</div>}
                    {col.agents.map(a => <AgentCard key={a.id} agent={a} subTeam={cssSubTeams[a.id]} />)}
                  </div>
                </div>
              ))}
            </div>
            {unassigned.length > 0 && (
              <div style={{ background: "var(--t222226)", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 12, overflow: "hidden" }}>
                <div style={{ padding: "10px 14px", borderBottom: "1px solid rgba(var(--ink),0.08)", display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "var(--t9aa6bd)" }}>Non assignés</span>
                  <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--t9aa6bd)", background: "var(--t222226)", padding: "1px 8px", borderRadius: 99, fontWeight: 700 }}>{unassigned.length}</span>
                </div>
                <div style={{ padding: 10, display: "flex", flexDirection: "column", gap: 6 }}>
                  {unassigned.map(a => <AgentCard key={a.id} agent={a} subTeam={null} />)}
                </div>
              </div>
            )}
          </div>
        );
      })()}
      {tab === "leavetypes" && (
        <div>
          {/* Bouton Ajouter */}
          <div style={{ marginBottom: 14, display: "flex", justifyContent: "flex-end" }}>
            <button onClick={() => { setNewLT({ label: "", color: COLORS[0] }); setShowAddLTModal(true); }} style={{ display: "flex", alignItems: "center", gap: 7, padding: "7px 16px", borderRadius: 9, border: "none", background: "linear-gradient(135deg,#f59e0b,#fbbf24)", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 700, boxShadow: "0 3px 12px rgba(245,158,11,0.4)", transition: "all 0.15s" }}
              onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "0 5px 18px rgba(245,158,11,0.5)"; }}
              onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = "0 3px 12px rgba(245,158,11,0.4)"; }}>
              <span style={{ fontSize: 16, lineHeight: 1 }}>＋</span> Nouveau type de congé
            </button>
          </div>

          {/* POPUP AJOUT TYPE DE CONGÉ */}
          {showAddLTModal && (
            <div onClick={() => setShowAddLTModal(false)} style={{ position: "fixed", inset: 0, background: "rgba(var(--panel,18,18,22),0.75)", backdropFilter: "blur(6px)", zIndex: 99999, display: "flex", alignItems: "center", justifyContent: "center", animation: "fadeIn 0.2s ease" }}>
              <div onClick={e => e.stopPropagation()} style={{ background: "linear-gradient(145deg,var(--t1c1c20),var(--t26262b))", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 20, padding: "32px 28px", width: 420, boxShadow: "0 30px 80px rgba(0,0,0,0.6)", animation: "popIn 0.4s cubic-bezier(0.34,1.56,0.64,1)" }}>
                {/* Header */}
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 12, background: `linear-gradient(135deg,${newLT.color},${newLT.color}99)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, boxShadow: `0 4px 16px ${newLT.color}60`, transition: "all 0.2s" }}>🏷</div>
                  <div>
                    <div style={{ fontSize: 17, fontWeight: 800, color: "var(--tf1f5f9)", fontFamily: "'Space Grotesk',sans-serif", letterSpacing: "-0.3px" }}>Nouveau type de congé</div>
                    <div style={{ fontSize: 12, color: "var(--t9aa6bd)", marginTop: 2 }}>Donnez un nom et choisissez une couleur</div>
                  </div>
                  <button onClick={() => setShowAddLTModal(false)} style={{ marginLeft: "auto", background: "rgba(var(--ink),0.05)", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 8, width: 32, height: 32, cursor: "pointer", color: "var(--t9aa6bd)", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.15s" }}
                    onMouseEnter={e => { e.currentTarget.style.background = "rgba(var(--ink),0.1)"; e.currentTarget.style.color = "var(--tf1f5f9)"; }}
                    onMouseLeave={e => { e.currentTarget.style.background = "rgba(var(--ink),0.05)"; e.currentTarget.style.color = "var(--t9aa6bd)"; }}>✕</button>
                </div>

                {/* Champ nom */}
                <div style={{ marginBottom: 24, animation: "fadeInUp 0.4s ease 0.05s both" }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: "var(--t9aa6bd)", textTransform: "uppercase", letterSpacing: "1px", display: "block", marginBottom: 8 }}>Nom du type</label>
                  <input
                    autoFocus
                    value={newLT.label}
                    onChange={e => setNewLT(p => ({ ...p, label: e.target.value }))}
                    onKeyDown={e => { if (e.key === "Enter" && newLT.label.trim()) { handleAddLT(); setShowAddLTModal(false); } }}
                    placeholder="Ex : Congé exceptionnel..."
                    style={{ width: "100%", padding: "12px 16px", borderRadius: 10, border: "1.5px solid rgba(var(--ink),0.08)", background: "rgba(var(--ink),0.04)", color: "var(--tf1f5f9)", fontSize: 14, outline: "none", boxSizing: "border-box", fontFamily: "'Outfit',sans-serif", transition: "all 0.2s ease", caretColor: newLT.color }}
                    onFocus={e => { e.target.style.borderColor = newLT.color; e.target.style.boxShadow = `0 0 0 3px ${newLT.color}30`; }}
                    onBlur={e => { e.target.style.borderColor = "rgba(var(--ink),0.08)"; e.target.style.boxShadow = "none"; }}
                  />
                </div>

                {/* Aperçu couleur choisie */}
                <div style={{ marginBottom: 12, display: "flex", alignItems: "center", gap: 10, animation: "fadeInUp 0.4s ease 0.1s both" }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: "var(--t9aa6bd)", textTransform: "uppercase", letterSpacing: "1px" }}>Couleur</label>
                  <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, background: "rgba(var(--ink),0.04)", borderRadius: 8, padding: "4px 10px", border: "1px solid rgba(var(--ink),0.06)", transition: "all 0.2s ease" }}>
                    <div style={{ width: 14, height: 14, borderRadius: "50%", background: newLT.color, boxShadow: `0 0 8px ${newLT.color}80`, animation: "pulse 2s ease-in-out infinite" }} />
                    <span style={{ fontSize: 12, color: "var(--t94a3b8)", fontFamily: "monospace" }}>{newLT.color}</span>
                  </div>
                </div>

                {/* Palette de couleurs */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(9, 1fr)", gap: 8, padding: "14px", background: "rgba(var(--ink),0.03)", borderRadius: 12, border: "1px solid rgba(var(--ink),0.06)", marginBottom: 28, animation: "fadeInUp 0.4s ease 0.15s both" }}>
                  {COLORS.map((c, idx) => (
                    <button key={c} onClick={() => setNewLT(p => ({ ...p, color: c }))} title={c} style={{ width: "100%", aspectRatio: "1", borderRadius: "50%", background: c, border: newLT.color === c ? `3px solid #fff` : "3px solid transparent", cursor: "pointer", transition: "all 0.2s ease", boxShadow: newLT.color === c ? `0 0 0 2px ${c}, 0 4px 12px ${c}60` : "none", transform: newLT.color === c ? "scale(1.2)" : "scale(1)", animation: `fadeInUp 0.3s ease ${0.15 + idx * 0.02}s both` }} />
                  ))}
                </div>

                {/* Aperçu du badge */}
                <div style={{ marginBottom: 24, padding: "10px 14px", borderRadius: 10, background: "rgba(var(--ink),0.03)", border: "1px solid rgba(var(--ink),0.06)", display: "flex", alignItems: "center", gap: 10, animation: "fadeInUp 0.4s ease 0.35s both" }}>
                  <span style={{ fontSize: 11, color: "var(--t9aa6bd)", fontWeight: 600 }}>Aperçu :</span>
                  <span style={{ padding: "3px 10px", borderRadius: 6, background: newLT.color + "30", color: newLT.color, fontSize: 12, fontWeight: 700, border: `1px solid ${newLT.color}50`, transition: "all 0.2s ease" }}>{newLT.label || "Nom du type"}</span>
                  <div style={{ width: 28, height: 22, borderRadius: 4, background: newLT.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: "#fff", fontWeight: 800, transition: "all 0.2s ease" }}>{newLT.label ? newLT.label.slice(0, 3).toUpperCase() : "???"}</div>
                </div>

                {/* Congé exceptionnel toggle */}
                <div style={{ marginBottom: 20, padding: "12px 14px", borderRadius: 10, background: newLT.is_exceptional ? `${newLT.color}18` : "rgba(var(--ink),0.03)", border: `1.5px solid ${newLT.is_exceptional ? newLT.color + "55" : "rgba(var(--ink),0.08)"}`, display: "flex", alignItems: "center", gap: 12, cursor: "pointer", transition: "all 0.2s" }}
                  onClick={() => setNewLT(p => ({ ...p, is_exceptional: !p.is_exceptional }))}>
                  <div style={{ width: 36, height: 20, borderRadius: 99, background: newLT.is_exceptional ? newLT.color : "rgba(var(--ink),0.12)", position: "relative", flexShrink: 0, transition: "background 0.22s ease", boxShadow: newLT.is_exceptional ? `0 0 10px ${newLT.color}60` : "none" }}>
                    <div style={{ position: "absolute", top: 2, left: newLT.is_exceptional ? 18 : 2, width: 16, height: 16, borderRadius: "50%", background: "var(--t222226)", transition: "left 0.22s cubic-bezier(0.34,1.56,0.64,1)", boxShadow: "0 1px 4px rgba(0,0,0,0.3)" }} />
                  </div>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: newLT.is_exceptional ? newLT.color : "var(--t94a3b8)" }}>🎯 Congé exceptionnel</div>
                    <div style={{ fontSize: 10, color: "var(--t9aa6bd)", marginTop: 2 }}>Cellule pleine couleur sans texte — motif visible au survol</div>
                  </div>
                </div>

                {/* Boutons */}
                <div style={{ display: "flex", gap: 10, animation: "fadeInUp 0.4s ease 0.4s both" }}>
                  <button onClick={() => setShowAddLTModal(false)} style={{ flex: 1, padding: "11px", borderRadius: 10, border: "1px solid rgba(var(--ink),0.1)", background: "rgba(var(--ink),0.04)", color: "var(--t94a3b8)", cursor: "pointer", fontSize: 13, fontWeight: 600, transition: "all 0.2s ease" }}
                    onMouseEnter={e => { e.currentTarget.style.background = "rgba(var(--ink),0.08)"; e.currentTarget.style.color = "var(--tf1f5f9)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
                    onMouseLeave={e => { e.currentTarget.style.background = "rgba(var(--ink),0.04)"; e.currentTarget.style.color = "var(--t94a3b8)"; e.currentTarget.style.transform = "none"; }}>Annuler</button>
                  <button onClick={() => { if (newLT.label.trim()) { handleAddLT(); setShowAddLTModal(false); } }} disabled={!newLT.label.trim()} style={{ flex: 2, padding: "11px", borderRadius: 10, border: "none", background: newLT.label.trim() ? `linear-gradient(135deg,${newLT.color},${newLT.color}cc)` : "rgba(var(--ink),0.05)", color: newLT.label.trim() ? "#fff" : "var(--t9aa6bd)", cursor: newLT.label.trim() ? "pointer" : "default", fontSize: 13, fontWeight: 700, boxShadow: newLT.label.trim() ? `0 4px 16px ${newLT.color}50` : "none", transition: "all 0.2s ease" }}
                    onMouseEnter={e => { if (newLT.label.trim()) { e.currentTarget.style.boxShadow = `0 6px 20px ${newLT.color}70`; e.currentTarget.style.transform = "translateY(-2px)"; } }}
                    onMouseLeave={e => { if (newLT.label.trim()) { e.currentTarget.style.boxShadow = `0 4px 16px ${newLT.color}50`; e.currentTarget.style.transform = "none"; } }}>✓ Créer ce type de congé</button>
                </div>
              </div>
            </div>
          )}

          {/* POPUP ÉDITION TYPE DE CONGÉ */}
          {editLTModal && (
            <div onClick={() => setEditLTModal(null)} style={{ position: "fixed", inset: 0, background: "rgba(var(--panel,18,18,22),0.75)", backdropFilter: "blur(6px)", zIndex: 99999, display: "flex", alignItems: "center", justifyContent: "center", animation: "fadeIn 0.15s ease" }}>
              <div onClick={e => e.stopPropagation()} style={{ background: "linear-gradient(145deg,var(--t1c1c20),var(--t26262b))", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 20, padding: "32px 28px", width: 420, boxShadow: "0 30px 80px rgba(0,0,0,0.6)", animation: "modalPop 0.2s ease" }}>
                {/* Header */}
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 12, background: `linear-gradient(135deg,${editLTModal.color},${editLTModal.color}99)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, boxShadow: `0 4px 16px ${editLTModal.color}60`, transition: "all 0.2s" }}>✏️</div>
                  <div>
                    <div style={{ fontSize: 17, fontWeight: 800, color: "var(--tf1f5f9)", fontFamily: "'Space Grotesk',sans-serif", letterSpacing: "-0.3px" }}>Modifier le type de congé</div>
                    <div style={{ fontSize: 12, color: "var(--t9aa6bd)", marginTop: 2 }}>Mettez à jour le nom et la couleur</div>
                  </div>
                  <button onClick={() => setEditLTModal(null)} style={{ marginLeft: "auto", background: "rgba(var(--ink),0.05)", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 8, width: 32, height: 32, cursor: "pointer", color: "var(--t9aa6bd)", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.15s" }}
                    onMouseEnter={e => { e.currentTarget.style.background = "rgba(var(--ink),0.1)"; e.currentTarget.style.color = "var(--tf1f5f9)"; }}
                    onMouseLeave={e => { e.currentTarget.style.background = "rgba(var(--ink),0.05)"; e.currentTarget.style.color = "var(--t9aa6bd)"; }}>✕</button>
                </div>

                {/* Champ nom */}
                <div style={{ marginBottom: 24 }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: "var(--t9aa6bd)", textTransform: "uppercase", letterSpacing: "1px", display: "block", marginBottom: 8 }}>Nom du type</label>
                  <input
                    autoFocus
                    value={editLTModal.label}
                    onChange={e => setEditLTModal(p => ({ ...p, label: e.target.value }))}
                    onKeyDown={e => { if (e.key === "Enter" && editLTModal.label.trim()) { handleUpdateLT(editLTModal.lt, editLTModal.label, editLTModal.color); setEditLTModal(null); } }}
                    placeholder="Ex : Congé exceptionnel..."
                    style={{ width: "100%", padding: "12px 16px", borderRadius: 10, border: "1.5px solid rgba(var(--ink),0.08)", background: "rgba(var(--ink),0.04)", color: "var(--tf1f5f9)", fontSize: 14, outline: "none", boxSizing: "border-box", fontFamily: "'Outfit',sans-serif", transition: "border 0.15s", caretColor: editLTModal.color }}
                    onFocus={e => e.target.style.borderColor = editLTModal.color}
                    onBlur={e => e.target.style.borderColor = "rgba(var(--ink),0.08)"}
                  />
                </div>

                {/* Aperçu couleur choisie */}
                <div style={{ marginBottom: 12, display: "flex", alignItems: "center", gap: 10 }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: "var(--t9aa6bd)", textTransform: "uppercase", letterSpacing: "1px" }}>Couleur</label>
                  <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, background: "rgba(var(--ink),0.04)", borderRadius: 8, padding: "4px 10px", border: "1px solid rgba(var(--ink),0.06)" }}>
                    <div style={{ width: 14, height: 14, borderRadius: "50%", background: editLTModal.color, boxShadow: `0 0 8px ${editLTModal.color}80` }} />
                    <span style={{ fontSize: 12, color: "var(--t94a3b8)", fontFamily: "monospace" }}>{editLTModal.color}</span>
                  </div>
                </div>

                {/* Palette de couleurs */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(9, 1fr)", gap: 8, padding: "14px", background: "rgba(var(--ink),0.03)", borderRadius: 12, border: "1px solid rgba(var(--ink),0.06)", marginBottom: 28 }}>
                  {COLORS.map(c => (
                    <button key={c} onClick={() => setEditLTModal(p => ({ ...p, color: c }))} title={c} style={{ width: "100%", aspectRatio: "1", borderRadius: "50%", background: c, border: editLTModal.color === c ? `3px solid #fff` : "3px solid transparent", cursor: "pointer", transition: "all 0.15s", boxShadow: editLTModal.color === c ? `0 0 0 2px ${c}, 0 4px 12px ${c}60` : "none", transform: editLTModal.color === c ? "scale(1.2)" : "scale(1)" }} />
                  ))}
                </div>

                {/* Aperçu du badge */}
                <div style={{ marginBottom: 24, padding: "10px 14px", borderRadius: 10, background: "rgba(var(--ink),0.03)", border: "1px solid rgba(var(--ink),0.06)", display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 11, color: "var(--t9aa6bd)", fontWeight: 600 }}>Aperçu :</span>
                  <span style={{ padding: "3px 10px", borderRadius: 6, background: editLTModal.color + "30", color: editLTModal.color, fontSize: 12, fontWeight: 700, border: `1px solid ${editLTModal.color}50` }}>{editLTModal.label || "Nom du type"}</span>
                  <div style={{ width: 28, height: 22, borderRadius: 4, background: editLTModal.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: "#fff", fontWeight: 800 }}>{editLTModal.label ? editLTModal.label.slice(0, 3).toUpperCase() : "???"}</div>
                </div>

                {/* Boutons */}
                <div style={{ display: "flex", gap: 10 }}>
                  <button onClick={() => setEditLTModal(null)} style={{ flex: 1, padding: "11px", borderRadius: 10, border: "1px solid rgba(var(--ink),0.1)", background: "rgba(var(--ink),0.04)", color: "var(--t94a3b8)", cursor: "pointer", fontSize: 13, fontWeight: 600, transition: "all 0.15s" }}
                    onMouseEnter={e => { e.currentTarget.style.background = "rgba(var(--ink),0.08)"; e.currentTarget.style.color = "var(--tf1f5f9)"; }}
                    onMouseLeave={e => { e.currentTarget.style.background = "rgba(var(--ink),0.04)"; e.currentTarget.style.color = "var(--t94a3b8)"; }}>Annuler</button>
                  <button onClick={() => { if (editLTModal.label.trim()) { handleUpdateLT(editLTModal.lt, editLTModal.label, editLTModal.color); setEditLTModal(null); } }} disabled={!editLTModal.label.trim()} style={{ flex: 2, padding: "11px", borderRadius: 10, border: "none", background: editLTModal.label.trim() ? `linear-gradient(135deg,${editLTModal.color},${editLTModal.color}cc)` : "rgba(var(--ink),0.05)", color: editLTModal.label.trim() ? "#fff" : "var(--t9aa6bd)", cursor: editLTModal.label.trim() ? "pointer" : "default", fontSize: 13, fontWeight: 700, boxShadow: editLTModal.label.trim() ? `0 4px 16px ${editLTModal.color}50` : "none", transition: "all 0.2s" }}>✓ Enregistrer les modifications</button>
                </div>
              </div>
            </div>
          )}
          <div style={{ background: "var(--t222226)", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 12, overflow: "hidden", boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
            {sortLeaveTypes(leaveTypes).map((lt, i) => (
              <div key={lt.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 16px", borderBottom: i < leaveTypes.length - 1 ? "1px solid rgba(var(--ink),0.08)" : "none", transition: "background 0.1s" }}
                onMouseEnter={e => e.currentTarget.style.background = "var(--t222226)"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                <div style={{ width: 12, height: 12, borderRadius: "50%", background: lt.color, flexShrink: 0 }} />
                <span style={{ flex: 1, fontWeight: 600, fontSize: 13, color: "var(--te2e8f0)" }}>{lt.label}</span>
                <div style={{ fontSize: 10, color: "var(--t9aa6bd)", background: hexToLight(lt.color), padding: "2px 8px", borderRadius: 4, fontWeight: 700 }}>{leaveAbbr(lt.label)}</div>
                <div style={{ display: "flex", gap: 4 }}>
                  <button type="button" onClick={() => setEditLTModal({ lt, label: lt.label, color: lt.color })} style={{ padding: "4px 11px", borderRadius: 7, border: "1.5px solid rgba(var(--ink),0.08)", background: "var(--t222226)", cursor: "pointer", fontSize: 11, color: "#3F76AE", fontWeight: 600, transition: "all 0.15s" }} onMouseEnter={e => { e.currentTarget.style.background = "var(--t5a92c8)"; e.currentTarget.style.color = "#fff"; e.currentTarget.style.borderColor = "var(--t5a92c8)"; }} onMouseLeave={e => { e.currentTarget.style.background = "var(--t222226)"; e.currentTarget.style.color = "#3F76AE"; e.currentTarget.style.borderColor = "rgba(var(--ink),0.08)"; }}>✏️ Modifier</button>
                  <button type="button" onClick={() => handleDeleteLT(lt)} style={{ padding: "4px 9px", borderRadius: 7, border: "1.5px solid rgba(229,25,25,0.35)", background: "var(--t222226)", cursor: "pointer", fontSize: 12, color: "#ef4444", fontWeight: 700, transition: "all 0.15s" }} onMouseEnter={e => { e.currentTarget.style.background = "#ef4444"; e.currentTarget.style.color = "#fff"; }} onMouseLeave={e => { e.currentTarget.style.background = "var(--t222226)"; e.currentTarget.style.color = "#ef4444"; }}>✕</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── ONGLET ANNONCE ── */}
      {tab === "announcement" && (() => {
        const levelStyle = {
          info: { bg: "var(--t222226)", border: "#3b82f6", text: "#3F76AE", light: "rgba(var(--ink),0.08)", icon: "ℹ️", label: "Info", grad: "linear-gradient(135deg,#3F76AE,#3b82f6)" },
          warning: { bg: "rgba(229,188,25,0.14)", border: "#f59e0b", text: "#92400e", light: "rgba(229,188,25,0.35)", icon: "⚠️", label: "Attention", grad: "linear-gradient(135deg,#92400e,#f59e0b)" },
          urgent: { bg: "var(--t222226)", border: "#ef4444", text: "#991b1b", light: "rgba(229,25,25,0.35)", icon: "🚨", label: "Urgent", grad: "linear-gradient(135deg,#991b1b,#ef4444)" },
        };
        const ls = levelStyle[announceLevel];
        const currentLs = announcement ? (levelStyle[announcement.level] || levelStyle.info) : null;
        return (
          <div style={{ padding: "0 0 32px" }}>
            {/* Annonce active */}
            {announcement ? (
              <div style={{ marginBottom: 24, borderRadius: 12, overflow: "hidden", border: `2px solid ${currentLs.border}`, boxShadow: `0 4px 20px ${currentLs.border}25` }}>
                <div style={{ background: currentLs.grad, padding: "14px 20px", display: "flex", alignItems: "center", gap: 12 }}>
                  <span style={{ fontSize: 22 }}>{currentLs.icon}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: "#fff", textTransform: "uppercase", letterSpacing: "0.5px" }}>{currentLs.label} — Annonce active</div>
                    <div style={{ fontSize: 11, color: "rgba(var(--ink),0.7)", marginTop: 1 }}>
                      Publiée par {announcement.author_name} · {new Date(announcement.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                    </div>
                  </div>
                  <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
                    <button onClick={() => { setShowAnnounceForm(true); setAnnounceMsg(announcement.message); setAnnounceLevel(announcement.level); }}
                      style={{ padding: "6px 14px", borderRadius: 8, border: "1.5px solid rgba(var(--ink),0.4)", background: "rgba(var(--ink),0.15)", color: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 600, backdropFilter: "blur(4px)" }}>✏️ Modifier</button>
                    <button onClick={() => { if (window.confirm("Supprimer cette annonce ?")) handleDeleteAnnouncement(); }}
                      style={{ padding: "6px 14px", borderRadius: 8, border: "1.5px solid rgba(var(--ink),0.3)", background: "rgba(0,0,0,0.2)", color: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>🗑 Supprimer</button>
                  </div>
                </div>
                <div style={{ background: currentLs.bg, padding: "16px 20px" }}>
                  <p style={{ margin: 0, fontSize: 14, color: currentLs.text, lineHeight: 1.6, fontWeight: 500, whiteSpace: "pre-wrap" }}>{announcement.message}</p>
                </div>
              </div>
            ) : (
              <div style={{ marginBottom: 24, padding: "16px 20px", borderRadius: 12, border: "1.5px dashed rgba(var(--ink),0.08)", background: "var(--t222226)", display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 24, opacity: 0.4 }}>📢</span>
                <span style={{ fontSize: 13, color: "var(--t94a3b8)", fontStyle: "italic" }}>Aucune annonce active pour le moment.</span>
              </div>
            )}

            {/* Formulaire création/édition */}
            {(!announcement || showAnnounceForm) && (
              <div style={{ background: "var(--t222226)", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 12, padding: "24px", boxShadow: "0 2px 10px rgba(0,0,0,0.06)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: ls.grad, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, boxShadow: `0 4px 12px ${ls.border}40` }}>{ls.icon}</div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "var(--te2e8f0)" }}>{showAnnounceForm ? "Modifier l'annonce" : "Nouvelle annonce"}</div>
                    <div style={{ fontSize: 11, color: "var(--t94a3b8)" }}>Sera affichée en bandeau pour tous les agents</div>
                  </div>
                </div>

                {/* Sélecteur niveau */}
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "var(--t9aa6bd)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 8 }}>Niveau d'urgence</label>
                  <div style={{ display: "flex", gap: 10 }}>
                    {["info", "warning", "urgent"].map(l => {
                      const s = levelStyle[l];
                      const active = announceLevel === l;
                      return (
                        <button key={l} onClick={() => setAnnounceLevel(l)} style={{
                          flex: 1, padding: "10px 8px", borderRadius: 10, border: `2px solid ${active ? s.border : "rgba(var(--ink),0.08)"}`,
                          background: active ? s.bg : "var(--t222226)", cursor: "pointer", transition: "all 0.15s",
                          boxShadow: active ? `0 2px 12px ${s.border}30` : "none"
                        }}>
                          <div style={{ fontSize: 20, marginBottom: 4 }}>{s.icon}</div>
                          <div style={{ fontSize: 12, fontWeight: 700, color: active ? s.text : "var(--t9aa6bd)" }}>{s.label}</div>
                          <div style={{ fontSize: 10, color: active ? s.border : "var(--t94a3b8)", marginTop: 2 }}>
                            {l === "info" ? "Information générale" : l === "warning" ? "Mise en garde" : "Action requise"}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Message */}
                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "var(--t9aa6bd)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 8 }}>Message</label>
                  <textarea value={announceMsg} onChange={e => setAnnounceMsg(e.target.value)} placeholder="Rédigez votre annonce ici..."
                    rows={4} style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: `1.5px solid ${announceMsg ? ls.border : "rgba(var(--ink),0.08)"}`, fontSize: 13, color: "var(--te2e8f0)", resize: "vertical", outline: "none", boxSizing: "border-box", fontFamily: "'Outfit',sans-serif", lineHeight: 1.6, transition: "border 0.15s", background: announceMsg ? ls.bg : "var(--t222226)" }}
                    onFocus={e => e.target.style.borderColor = ls.border}
                    onBlur={e => e.target.style.borderColor = announceMsg ? ls.border : "rgba(var(--ink),0.08)"} />
                  {announceMsg && (
                    <div style={{ marginTop: 10, padding: "10px 14px", borderRadius: 8, background: ls.bg, border: `1px solid ${ls.border}50`, fontSize: 12, color: ls.text }}>
                      <span style={{ fontWeight: 700, marginRight: 8 }}>Aperçu :</span>{ls.icon} {announceMsg}
                    </div>
                  )}
                </div>

                {/* Boutons */}
                <div style={{ display: "flex", gap: 10 }}>
                  {showAnnounceForm && <button onClick={() => setShowAnnounceForm(false)}
                    style={{ flex: 1, padding: "11px", borderRadius: 10, border: "1.5px solid rgba(var(--ink),0.08)", background: "var(--t222226)", color: "var(--t9aa6bd)", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>Annuler</button>}
                  <button onClick={handlePostAnnouncement} disabled={!announceMsg.trim()}
                    style={{ flex: 3, padding: "11px", borderRadius: 10, border: "none", background: announceMsg.trim() ? ls.grad : "var(--t222226)", color: announceMsg.trim() ? "#fff" : "var(--t94a3b8)", cursor: announceMsg.trim() ? "pointer" : "default", fontSize: 13, fontWeight: 700, boxShadow: announceMsg.trim() ? `0 4px 16px ${ls.border}50` : "none", transition: "all 0.2s" }}>
                    📢 {showAnnounceForm ? "Mettre à jour" : "Publier l'annonce"}
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {addModal && <Modal title="➕ Ajouter un agent">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
          <Field label="Prénom" value={newAgent.first_name} onChange={v => setNewAgent(p => ({ ...p, first_name: v }))} placeholder="Jean" />
          <Field label="Nom" value={newAgent.last_name} onChange={v => setNewAgent(p => ({ ...p, last_name: v }))} placeholder="Dupont" />
        </div>
        <Field label="Email" value={newAgent.email} onChange={v => setNewAgent(p => ({ ...p, email: v }))} placeholder="jean@entreprise.fr" style={{ marginBottom: 12 }} />
        <Field label="Mot de passe (min 8 car.)" value={newAgent.password} onChange={v => setNewAgent(p => ({ ...p, password: v }))} placeholder="motdepasse123" style={{ marginBottom: 12 }} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
          <div><label className="label">Équipe</label>
            <PopupSelect value={newAgent.team} onChange={v => setNewAgent(p => ({ ...p, team: v }))} placeholder="-- Choisir --"
              options={[{ value: "", label: "-- Choisir --" }, ...teams.map(t => ({ value: t.name, label: t.name }))]} /></div>
          <div><label className="label">Rôle</label>
            <PopupSelect value={newAgent.role} onChange={v => setNewAgent(p => ({ ...p, role: v }))} options={ROLE_OPTIONS} /></div>
        </div>
        <ModalButtons onCancel={() => setAddModal(false)} onConfirm={handleAddAgent} confirmLabel={loading ? "En cours..." : "Ajouter"} disabled={loading} />
      </Modal>}
      {editModal && <Modal title={`✏️ Modifier — ${editModal.name}`}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
          <Field label="Prénom" value={editData.first_name} onChange={v => setEditData(p => ({ ...p, first_name: v }))} placeholder="Jean" />
          <Field label="Nom" value={editData.last_name} onChange={v => setEditData(p => ({ ...p, last_name: v }))} placeholder="Dupont" />
        </div>
        <Field label="Email" value={editData.email} onChange={v => setEditData(p => ({ ...p, email: v }))} style={{ marginBottom: 12 }} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
          <div><label className="label">Équipe</label>
            <PopupSelect value={editData.team || ""} onChange={v => setEditData(p => ({ ...p, team: v }))} placeholder="-- Aucune équipe --"
              options={[{ value: "", label: "-- Aucune équipe --" }, ...teams.map(t => ({ value: t.name, label: t.name }))]} /></div>
          <div><label className="label">Rôle</label>
            <PopupSelect value={editData.role || "agent"} onChange={v => setEditData(p => ({ ...p, role: v }))} options={ROLE_OPTIONS} /></div>
        </div>
        <Field label="Nouveau mot de passe (vide = inchangé)" value={editData.password} onChange={v => setEditData(p => ({ ...p, password: v }))} placeholder="••••••••" style={{ marginBottom: 12 }} />
        {editData.role === "agent" && (
          <div style={{ background: "rgba(63,118,174,0.12)", border: "1px solid rgba(63,118,174,0.3)", borderRadius: 8, padding: "12px", marginBottom: 20, display: "flex", alignItems: "center", gap: 10 }}>
            <input type="checkbox" id="presence_sites" checked={editData.can_book_presence_sites || false} onChange={e => setEditData(p => ({ ...p, can_book_presence_sites: e.target.checked }))} style={{ width: 18, height: 18, cursor: "pointer", accentColor: "var(--t5a92c8)" }} />
            <label htmlFor="presence_sites" style={{ fontSize: 12, fontWeight: 500, color: "#3F76AE", cursor: "pointer", flex: 1, margin: 0 }}>🏢 Autoriser cet agent à gérer ses présences site (Rueil/Paris)</label>
          </div>
        )}
        <ModalButtons onCancel={() => setEditModal(null)} onConfirm={async () => {
          if (editModal.role === "admin" && !canEditAdmins) { showNotif("Seul un Admin peut modifier un Admin", "error"); setEditModal(null); return; }
          try {
            await apiFetch(`/agents/${editModal.id}`, token, { method: "PATCH", body: JSON.stringify({ first_name: editData.first_name, last_name: editData.last_name, team: editData.team, role: editData.role, email: editData.email, can_book_presence_sites: editData.can_book_presence_sites, ...(editData.password ? { password: editData.password } : {}) }) });
          } catch (e) { console.error(e); }
          const newName = `${editData.first_name} ${editData.last_name}`.trim();
          onAgentUpdated(editModal.id, { ...editData, name: newName, avatar: getInitials(newName) });
          setEditModal(null); showNotif("Agent modifié ✅");
        }} confirmLabel="Enregistrer" />
      </Modal>}
      {deleteModal && <Modal title="🗑 Supprimer l'agent">
        <p style={{ color: "var(--t9aa6bd)", fontSize: 14, margin: "0 0 20px" }}>Supprimer <strong>{deleteModal.name}</strong> ? Cette action est irréversible.</p>
        <ModalButtons onCancel={() => setDeleteModal(null)} onConfirm={async () => {
          try { await apiFetch(`/agents/${deleteModal.id}`, token, { method: "DELETE" }); } catch (e) { console.error(e); }
          onAgentDeleted(deleteModal.id); setDeleteModal(null); showNotif("Agent supprimé", "error");
        }} confirmLabel="Supprimer" confirmColor="#ef4444" />
      </Modal>}
    </div>
  );
}

// ─── APP PRINCIPALE ───
function MiniCalendarPicker({ value, onChange, minDate }) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const parsed = value ? new Date(value + "T00:00:00") : today;
  const [viewYear, setViewYear] = React.useState(parsed.getFullYear());
  const [viewMonth, setViewMonth] = React.useState(parsed.getMonth());
  const MONTHS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
  const DAYS = ["Lu", "Ma", "Me", "Je", "Ve", "Sa", "Di"];
  const firstDay = new Date(viewYear, viewMonth, 1);
  const startDow = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  const selDate = value ? new Date(value + "T00:00:00") : null;
  const minD = minDate ? new Date(minDate + "T00:00:00") : null;
  const prevMonth = () => { if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); } else setViewMonth(m => m - 1); };
  const nextMonth = () => { if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); } else setViewMonth(m => m + 1); };
  const fmt = (y, m, d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  return (
    <div style={{ ...POPUP_SURFACE, borderRadius: 14, padding: "14px", width: 280, userSelect: "none" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <button onClick={prevMonth} style={{ width: 28, height: 28, borderRadius: 8, border: "1px solid rgba(var(--ink),0.1)", background: "rgba(var(--ink),0.05)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, color: "var(--t94a3b8)" }}>‹</button>
        <span style={{ fontSize: 13, fontWeight: 700, color: "var(--tf1f5f9)" }}>{MONTHS[viewMonth]} {viewYear}</span>
        <button onClick={nextMonth} style={{ width: 28, height: 28, borderRadius: 8, border: "1px solid rgba(var(--ink),0.1)", background: "rgba(var(--ink),0.05)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, color: "var(--t94a3b8)" }}>›</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 2, marginBottom: 6 }}>
        {DAYS.map(d => <div key={d} style={{ textAlign: "center", fontSize: 10, fontWeight: 700, color: "#475569", padding: "2px 0" }}>{d}</div>)}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 2 }}>
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const dateStr = fmt(viewYear, viewMonth, d);
          const date = new Date(dateStr + "T00:00:00");
          const isSelected = selDate && selDate.getTime() === date.getTime();
          const isToday = date.getTime() === today.getTime();
          const isWe = date.getDay() === 0 || date.getDay() === 6;
          const isDisabled = minD && date < minD;
          return (
            <button key={i} onClick={() => !isDisabled && onChange(dateStr)}
              style={{
                width: "100%", aspectRatio: "1", borderRadius: 8, border: "none", cursor: isDisabled ? "not-allowed" : "pointer", fontSize: 12, fontWeight: isSelected ? 700 : 400,
                background: isSelected ? "#3F76AE" : isToday ? "rgba(63,118,174,0.2)" : "transparent",
                color: isDisabled ? "var(--t4a4a4e)" : isSelected ? "#fff" : isWe ? "#475569" : "var(--te2e8f0)",
                outline: isToday && !isSelected ? "1.5px solid #3F76AE" : "none",
                transition: "all 0.1s"
              }}
              onMouseEnter={e => { if (!isDisabled && !isSelected) e.currentTarget.style.background = "rgba(var(--ink),0.08)"; }}
              onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = isToday ? "rgba(63,118,174,0.2)" : "transparent"; }}>
              {d}
            </button>
          );
        })}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, paddingTop: 8, borderTop: "1px solid rgba(var(--ink),0.08)" }}>
        <button onClick={() => onChange("")} style={{ fontSize: 11, color: "#475569", background: "none", border: "none", cursor: "pointer", padding: "2px 6px", borderRadius: 6 }}>Effacer</button>
        <button onClick={() => onChange(fmt(today.getFullYear(), today.getMonth(), today.getDate()))} style={{ fontSize: 11, color: "var(--t5a92c8)", background: "none", border: "none", cursor: "pointer", fontWeight: 600, padding: "2px 6px", borderRadius: 6 }}>Aujourd'hui</button>
      </div>
    </div>
  );
}

function ThemeToggle() {
  const [theme, setTheme] = React.useState(() => { try { return localStorage.getItem("theme") || "dark"; } catch { return "dark"; } });
  React.useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("theme", theme); } catch { }
    return () => { delete document.documentElement.dataset.theme; };
  }, [theme]);
  const toLight = theme === "dark";
  return (
    <button type="button" aria-label={toLight ? "Passer au thème clair" : "Passer au thème sombre"} title={toLight ? "Thème clair" : "Thème sombre"}
      onClick={() => setTheme(t => (t === "dark" ? "light" : "dark"))}
      onMouseEnter={e => { e.currentTarget.style.borderColor = "#5A92C8"; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(var(--ink),0.28)"; }}
      style={{ order: 2, marginLeft: 8, width: 36, height: 36, padding: 0, display: "grid", placeItems: "center", borderRadius: "50%", border: "1px solid rgba(var(--ink),0.28)", background: "rgba(var(--ink),0.05)", color: "inherit", cursor: "pointer", flexShrink: 0, transition: "border-color 0.15s ease" }}>
      <svg viewBox="0 0 24 24" aria-hidden="true" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" style={{ display: "block" }}>
        {toLight
          ? <g><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5" /></g>
          : <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />}
      </svg>
    </button>
  );
}

function PlanningApp({ currentUser, onLogout }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [agents, setAgents] = useState([]);
  const [agentsOrder, setAgentsOrder] = useState([]);  // Ordre personnalisé des agents
  const [dragAgentId, setDragAgentId] = useState(null);
  const [dragOverAgentId, setDragOverAgentId] = useState(null);
  const [teams, setTeams] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [leaves, setLeaves] = useState({});
  const [requests, setRequests] = useState([]);
  const [view, setView] = useState("planning");
  const [planView, setPlanView] = useState("month");
  const [weekAnchor, setWeekAnchor] = useState(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  const [filterTeam, setFilterTeam] = useState("Tous");
  const [teamsOrder, setTeamsOrder] = useState(() => { try { return JSON.parse(localStorage.getItem("teamsOrder") || "[]"); } catch { return []; } });
  const [hoverTab, setHoverTab] = useState(null);
  const [dragTeamName, setDragTeamName] = useState(null);
  const [dragOverTeamName, setDragOverTeamName] = useState(null);
  const [cssSubTeams, setCssSubTeams] = useState({});
  const filterStatus = "all";
  const [filterMode, setFilterMode] = useState("all");
  const [selectedLTId, setSelectedLTId] = useState(null);
  const [selectedAgentRow, setSelectedAgentRow] = useState(null);
  const [selectionStart, setSelectionStart] = useState(null);
  const [hoveredDay, setHoveredDay] = useState(null);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [requestModal, setRequestModal] = useState(null);
  const [halfDayPeriod, setHalfDayPeriod] = useState(null);
  const [expandedLeaveType, setExpandedLeaveType] = useState(null);
  const [requestReason, setRequestReason] = useState("");
  const [halfDayPendingType, setHalfDayPendingType] = useState(null);
  const [addLeaveModal, setAddLeaveModal] = useState(false);
  const [addLeaveForm, setAddLeaveForm] = useState({ agentId: null, startDate: "", endDate: "", leaveTypeId: null, reason: "", _period: null });
  const [alSearchQuery, setAlSearchQuery] = useState("");
  const [alShowAgentDrop, setAlShowAgentDrop] = useState(false);
  const [alShowStartCal, setAlShowStartCal] = useState(false);
  const [alShowEndCal, setAlShowEndCal] = useState(false);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectComment, setRejectComment] = useState("");
  const [notification, setNotification] = useState(null);
  const [lastSync, setLastSync] = useState(null);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [loadingYearStats, setLoadingYearStats] = useState(false);  // Indicateur de chargement année
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [statsFilter, setStatsFilter] = useState("month");
  const [statsCustomMonth, setStatsCustomMonth] = useState(null); // { year, month } quand filter="custom"
  const [statsPickerOpen, setStatsPickerOpen] = useState(false);
  const [statsAgentDropOpen, setStatsAgentDropOpen] = useState(false);
  const [statsAgentSearch, setStatsAgentSearch] = useState("");
  const [selectedAgentForStats, setSelectedAgentForStats] = useState(null);
  const [contextMenu, setContextMenu] = useState(null);
  const [astreinteContextMenu, setAstreinteContextMenu] = useState(null); // { x, y, aKey, teamName, rowId, rowType, dateKey, id }
  const [presenceContextMenu, setPresenceContextMenu] = useState(null); // { x, y, agentId, dateKey, leaveId, label, color }
  const [astreintes, setAstreintes] = useState({});
  // astreintes key format: "teamName|rowType|dateKey"  rowType: "astreinte"|"action_serveur"|"mail"|"es"
  const [astreinteDropdown, setAstreinteDropdown] = useState(null); // { key, teamName, rowType, x, y }
  const [astreinteFilter, setAstreinteFilter] = useState("all"); // "all" | identifiant de l'équipe
  const [astreinteSelStart, setAstreinteSelStart] = useState(null); // { aKey base, rowType, teamName }
  const [astreinteHovered, setAstreinteHovered] = useState(null); // dateKey hovered
  const [astreinteEraseStart, setAstreinteEraseStart] = useState(null); // { teamName, rowId, key } mode effacement plage
  const [showBilanAstreinte, setShowBilanAstreinte] = useState(false);
  const [seenRejected, setSeenRejected] = useState(() => {
    try { return JSON.parse(localStorage.getItem(`seenRejected_${currentUser.id}`) || "[]"); }
    catch { return []; }
  });

  const [announcement, setAnnouncement] = useState(null); // { id, message, level, author, created_at }
  const [showAnnounceForm, setShowAnnounceForm] = useState(false);
  const [announceMsg, setAnnounceMsg] = useState("");
  const [announceLevel, setAnnounceLevel] = useState("info");

  const token = currentUser.token;
  const isManager = currentUser.role === "manager" || currentUser.role === "admin";
  const isAdmin = currentUser.role === "admin";
  const isCoordinator = currentUser.role === "coordinator";
  const canValidateRequests = currentUser.role === "manager" || currentUser.role === "admin";
  const canManageAstreintes = currentUser.role === "manager" || currentUser.role === "admin" || currentUser.role === "coordinator";
  const feries = getFeries(year);

  // ========== CHARGER ASTREINTES DEPUIS L'API ==========
  useEffect(() => {
    const loadAstreintes = async () => {
      try {
        const response = await fetch(`${API}/astreintes`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
          const data = await response.json();
          // Convertir le tableau en objet pour compatibilité
          const astreinteObj = {};
          data.forEach(a => {
            // Convertir la date ISO en format YYYY-MM-DD simple
            const dateStr = typeof a.date_key === 'string'
              ? a.date_key.split('T')[0]
              : new Date(a.date_key).toISOString().split('T')[0];
            const key = `${a.team_name}|${a.row_type}|${dateStr}`;
            astreinteObj[key] = a;
          });
          setAstreintes(astreinteObj);
        } else {
          console.warn('⚠️ Erreur chargement astreintes:', response.status);
        }
      } catch (err) {
        console.error('❌ Erreur chargement astreintes:', err);
      } finally {
      }
    };

    loadAstreintes();
  }, [token]);

  // ========== FONCTIONS HELPER ASTREINTES API ==========
  const saveAstreinte = useCallback(async (teamName, rowType, dateKey, agentId) => {
    try {
      const response = await fetch(`${API}/astreintes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          team_name: teamName,
          row_type: rowType,
          date_key: dateKey,
          agent_id: agentId || null
        })
      });


      if (response.ok) {
        const data = await response.json();
        const key = `${teamName}|${rowType}|${dateKey}`;
        setAstreintes(prev => ({ ...prev, [key]: data }));
        return data;
      } else {
        const error = await response.text();
        console.error('❌ Erreur API:', response.status, error);
      }
    } catch (err) {
      console.error('❌ Erreur saveAstreinte:', err);
    }
  }, [token]);

  const deleteAstreinte = useCallback(async (id, teamName, rowType, dateKey) => {
    try {
      const response = await fetch(`${API}/astreintes/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const key = `${teamName}|${rowType}|${dateKey}`;
        setAstreintes(prev => {
          const n = { ...prev };
          delete n[key];
          return n;
        });
      } else {
        console.error('❌ Erreur suppression astreinte:', response.status);
      }
    } catch (err) {
      console.error('❌ Erreur deleteAstreinte:', err);
    }
  }, [token]);


  // ========== SAUVEGARDE ORDRE AGENTS EN BDD ==========
  const saveAgentOrder = useCallback(async (agentIds) => {
    try {

      const response = await fetch(`${API}/agents/reorder`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ agentIds })
      });

      if (response.ok) {
        // ✨ METTRE À JOUR JUSTE agentsOrder (pas agents!)
        setAgentsOrder(agentIds);
      } else {
        console.error('❌ Erreur API:', response.status);
      }
    } catch (err) {
      console.error('❌ Erreur fetch:', err);
    }
  }, [token]);
  // ========== FIN SAUVEGARDE ORDRE ==========

  function getDaysForLeaveType(leave) {
    const label = (leave.label || "").toLowerCase();
    if (label.includes("1/2") || label.includes("½") || label === "veille de cp" || label === "veille de férié") return 0.5;
    return 1;
  }

  function getAvailableLeaveTypesForAgent(agentId) {
    const agent = agents.find(a => a.id === agentId);
    const canPresence = isManager || (agent?.can_book_presence_sites);
    if (isManager) {
      // Manager : tous les types + présences site
      return leaveTypes.filter(t => !isPresenceType(t) || canPresence);
    }
    if (!agent) return leaveTypes.filter(t => AGENT_ALLOWED_CODES.includes(t.code) && !isPresenceType(t));
    return leaveTypes.filter(t => {
      const isPresence = isPresenceType(t);
      if (isPresence) return agent.can_book_presence_sites;
      return AGENT_ALLOWED_CODES.includes(t.code);
    });
  }


  const dragReorder = async (fromId, toId) => {
    if (fromId === toId) return;
    const current = agentsOrder.length > 0 ? agentsOrder : agents.map(a => a.id);
    const newOrder = [...current];
    const fromIdx = newOrder.indexOf(fromId);
    const toIdx = newOrder.indexOf(toId);
    if (fromIdx < 0 || toIdx < 0) return;
    newOrder.splice(fromIdx, 1);
    newOrder.splice(toIdx, 0, fromId);
    setAgentsOrder(newOrder);
    // Sauvegarder en BDD
    await saveAgentOrder(newOrder);
  };

  // L'ordre des équipes est décidé par l'Admin et enregistré sur le serveur : il s'applique à tous les profils et à tous les PC
  const saveTeamsOrder = order => {
    setTeamsOrder(order);
    try { localStorage.setItem("teamsOrder", JSON.stringify(order)); } catch { }
    if (isAdmin) apiFetch("/team-order", token, { method: "PUT", body: JSON.stringify({ order }) }).catch(() => { });
  };

  const reorderTeam = (fromName, toName) => {
    if (!isAdmin || fromName === toName) return;
    if (fromName === toName) return;
    const allTeamNames = agentsByTeam.map(([t]) => t);
    const order = teamsOrder.length > 0 ? [...teamsOrder] : [...allTeamNames];
    allTeamNames.forEach(n => { if (!order.includes(n)) order.push(n); });
    const fi = order.indexOf(fromName), ti = order.indexOf(toName);
    if (fi < 0 || ti < 0) return;
    order.splice(fi, 1);
    order.splice(ti, 0, fromName);
    saveTeamsOrder(order);
  };

  const sortedAgents = useMemo(() => {
    if (agentsOrder.length === 0) return agents;
    return agents.slice().sort((a, b) => agentsOrder.indexOf(a.id) - agentsOrder.indexOf(b.id));
  }, [agentsOrder, agents]);

  // Congés payés du bilan : tous les congés de l'agent, indépendamment du filtre « Période »
  const [cpLeaves, setCpLeaves] = useState({ agentId: null, days: {} });
  const statsAgentId = isManager ? (selectedAgentForStats || currentUser.id) : currentUser.id;
  useEffect(() => {
    if (view !== "stats") return;
    let cancelled = false;
    apiFetch(`/leaves?agent_id=${statsAgentId}`, token)
      .then(data => { if (!cancelled) setCpLeaves({ agentId: statsAgentId, days: leavesMapFromApi(data)[statsAgentId] || {} }); })
      .catch(e => console.error("Erreur congés payés:", e));
    return () => { cancelled = true; };
  }, [view, statsAgentId, token, requests]);

  function getStatsCounts(filterType, agentId) {
    const stats = { cp: 0, cp_current: 0, cp_next: 0, rtt: 0, pont: 0, absence: 0, veille_cp: 0, veille_ferie: 0 };
    const agent = agents.find(a => a.id === agentId);
    if (!agent) return stats;
    // Période CP courante : juin N → mai N+1, où N = année si mois >= juin, sinon N-1
    const todayPeriodYear = (new Date().getMonth() >= 5) ? new Date().getFullYear() : new Date().getFullYear() - 1;
    const isCpLeave = leave => {
      const code = (leave.code || "").toLowerCase(), lbl = (leave.label || "").toLowerCase();
      if (code === "veille_de_cp" || lbl === "veille de cp" || code === "veille_de_ferie" || lbl === "veille de férié") return false;
      return code.includes("cp") || lbl.includes("congé payé") || lbl === "cp";
    };
    // Compteurs par période juin → mai : sans filtre
    Object.entries(cpLeaves.agentId === agentId ? cpLeaves.days : {}).forEach(([dateKey, leave]) => {
      if (dateKey.endsWith("__presence") || leave.status === "pending" || !isCpLeave(leave)) return;
      const [y, m, d] = dateKey.split("-").map(Number);
      const dow = new Date(y, m - 1, d).getDay();
      if (dow === 0 || dow === 6) return;
      const periodYear = m >= 6 ? y : y - 1;
      if (periodYear === todayPeriodYear) stats.cp_current += getDaysForLeaveType(leave);
      else if (periodYear === todayPeriodYear + 1) stats.cp_next += getDaysForLeaveType(leave);
    });
    Object.entries(leaves[agentId] || {}).forEach(([dateKey, leave]) => {
      if (!leave) return;
      const [y, m, d] = dateKey.split("-");
      const leaveYear = parseInt(y);
      const leaveMonth = parseInt(m) - 1;
      if (filterType === "month") { if (leaveYear !== year || leaveMonth !== month) return; }
      else if (filterType === "year") { if (leaveYear !== year) return; }
      else if (filterType === "custom" && statsCustomMonth) { if (leaveYear !== statsCustomMonth.year || leaveMonth !== statsCustomMonth.month) return; }
      const dow = new Date(parseInt(y), parseInt(m) - 1, parseInt(d)).getDay();
      if (dow === 0 || dow === 6) return;
      if (leave.status === "pending") return;
      const days = getDaysForLeaveType(leave);
      const code = (leave.code || "").toLowerCase();
      const lbl = (leave.label || "").toLowerCase();
      if (code === "veille_de_cp" || lbl === "veille de cp") { stats.veille_cp += days; }
      else if (code === "veille_de_ferie" || lbl === "veille de férié") { stats.veille_ferie += days; }
      else if (code.includes("cp") || lbl.includes("congé payé") || lbl === "cp") {
        stats.cp += days;
      }
      else if (code.includes("rtt") || lbl.includes("rtt")) { stats.rtt += days; }
      else if (code.includes("pont") || lbl.includes("pont")) { stats.pont += days; }
      else if (code.includes("absence") || lbl.includes("absence")) { stats.absence += days; }
    });
    return stats;
  }

  // ─── FONCTION MANQUANTE : getAgentsByTeam ───
  // Profil Agent uniquement : personnes d'autres équipes affichées en plus dans l'onglet d'une équipe
  // (affichage seul : leur équipe et leur profil ne changent pas)
  const EXTRA_DISPLAY_BY_TEAM = { quadient: ["Farouk"], serensia: ["Yannick", "Sébastien"] };

  function getAgentsByTeam(forceAll) {
    const sorted = sortedAgents;
    let filtered;
    if (!forceAll && filterTeam.startsWith("agent-")) {
      const agentId = filterTeam.replace("agent-", "");
      filtered = sorted.filter(a => a.id === agentId);
    } else {
      filtered = (forceAll || filterTeam === "Tous" ? sorted : sorted.filter(a => a.team === filterTeam))
        .filter(a => a.role !== "admin" && a.is_active !== false);
    }
    const guestIds = new Set();
    if (!forceAll && currentUser.role === "agent") {
      const firstNames = (EXTRA_DISPLAY_BY_TEAM[nameKey(filterTeam)] || []).map(nameKey);
      const guests = sorted.filter(a => a.team !== filterTeam && a.role !== "admin" && a.is_active !== false
        && firstNames.includes(nameKey(a.first_name || (a.name || "").split(" ")[0])));
      guests.forEach(a => guestIds.add(a.id));
      filtered = [...filtered, ...guests];
    }
    const grouped = [];
    const teamMap = {};
    filtered.forEach(agent => {
      const rawTeam = guestIds.has(agent.id) ? filterTeam : agent.team || "Sans équipe";
      // Scinder CSS Digital en sous-équipes si assigné
      let displayTeam = rawTeam;
      if (rawTeam === "CSS Digital") {
        const sub = cssSubTeams[agent.id];
        displayTeam = sub || "CSS Digital";
      }
      if (!teamMap[displayTeam]) {
        teamMap[displayTeam] = [];
        grouped.push([displayTeam, teamMap[displayTeam]]);
      }
      teamMap[displayTeam].push(agent);
    });
    grouped.sort(([a], [b]) => {
      if (a === "Sans équipe") return 1;
      if (b === "Sans équipe") return -1;
      if (teamsOrder.length > 0) {
        const ia = teamsOrder.indexOf(a), ib = teamsOrder.indexOf(b);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
      }
      const parentA = a.startsWith("Equipe Digital") ? "CSS Digital~" + a : a;
      const parentB = b.startsWith("Equipe Digital") ? "CSS Digital~" + b : b;
      return parentA.localeCompare(parentB);
    });
    return grouped;
  }

  useEffect(() => {
    async function loadAll() {
      try {
        const [teamsData, ltData, agentsData] = await Promise.all([apiFetch("/teams", token), apiFetch("/leave-types", token), apiFetch("/agents", token)]);
        const teamsResult = Array.isArray(teamsData) ? teamsData : []; setTeams(teamsResult);
        apiFetch("/team-order", token).then(d => {
          const serverOrder = Array.isArray(d?.order) ? d.order : [];
          if (serverOrder.length) setTeamsOrder(keepIfSame(serverOrder));
          else { // première fois : l'Admin publie son ordre actuel pour tous les profils
            let local = []; try { local = JSON.parse(localStorage.getItem("teamsOrder") || "[]"); } catch { }
            if (isAdmin && local.length) apiFetch("/team-order", token, { method: "PUT", body: JSON.stringify({ order: local }) }).catch(() => { });
          }
        }).catch(() => { });
        const ltFormatted = formatLeaveTypes(ltData); setLeaveTypes(ltFormatted);
        const allowedFirst = ltFormatted.find(t => AGENT_ALLOWED_CODES.includes(t.code));
        if (ltFormatted.length > 0) setSelectedLTId((allowedFirst || ltFormatted[0]).id);
        const agentsList = buildAgentsList(agentsData);
        setAgents(agentsList);
        // Dériver cssSubTeams depuis les données agents (BDD)
        const subTeamsFromDB = {};
        agentsList.forEach(a => { if (a.sub_team) subTeamsFromDB[a.id] = a.sub_team; });
        setCssSubTeams(subTeamsFromDB);
        // Initialiser agentsOrder depuis agent_display_order (BDD)
        const initialOrder = agentsList
          .sort((a, b) => (a.agent_display_order || 999) - (b.agent_display_order || 999))
          .map(a => a.id);
        setAgentsOrder(initialOrder);
        await loadLeaves(ltFormatted, token, now.getFullYear(), now.getMonth());
        await loadRequests(token);
      } catch (e) { console.error("Erreur chargement:", e); }
      setDataLoaded(true);
    }
    loadAll();
  }, [token]);

  // ========== POLLING TEMPS RÉEL — toutes les 30 secondes ==========
  const pollingRef = useRef(null);
  useEffect(() => {
    if (!dataLoaded || leaveTypes.length === 0) return;
    const poll = async () => {
      apiFetch("/team-order", token).then(d => { if (Array.isArray(d?.order) && d.order.length) setTeamsOrder(keepIfSame(d.order)); }).catch(() => { });
      apiFetch("/auto-swaps", token).then(d => { if (d && d.swaps && typeof d.swaps === "object") { const merged = { ...d.swaps }; Object.entries(autoSwapsRef.current).forEach(([k, v]) => { if (Date.now() - (v.at || 0) < 60000) merged[k] = v; }); autoSwapsRef.current = merged; setSwapTick(t => t + 1); } }).catch(() => { });
      // Annuaire : équipes, agents (ajouts, ordre, modifications) et types de congé, pour que tous les profils voient les changements de l'Admin
      Promise.all([apiFetch("/teams", token), apiFetch("/leave-types", token), apiFetch("/agents", token)]).then(([teamsData, ltData, agentsData]) => {
        if (Array.isArray(teamsData)) setTeams(keepIfSame(teamsData));
        if (Array.isArray(ltData)) setLeaveTypes(keepIfSame(formatLeaveTypes(ltData)));
        const list = buildAgentsList(agentsData);
        if (list.length) {
          setAgents(keepIfSame(list));
          const subTeams = {}; list.forEach(a => { if (a.sub_team) subTeams[a.id] = a.sub_team; });
          setCssSubTeams(keepIfSame(subTeams));
          setAgentsOrder(keepIfSame(list.map(a => a.id)));
        }
      }).catch(() => { });
      try {
        // Si on est en mode année, recharger tous les mois pour ne pas écraser les stats
        if (statsFilter === "year" || statsFilter === "custom") {
          const monthRequests = [];
          for (let m = 0; m < 12; m++) {
            const monthStr = `${year}-${String(m + 1).padStart(2, "0")}`;
            monthRequests.push(apiFetch(`/leaves?month=${monthStr}`, token));
          }
          const allMonthsData = await Promise.all(monthRequests);
          const allLeavesMap = {};
          allMonthsData.forEach(data => {
            const leavesData = (Array.isArray(data) ? data : (data.leaves || [])).filter(l => l.status !== "cancelled" && l.status !== "rejected");
            leavesData.forEach(l => {
              if (!allLeavesMap[l.agent_id]) allLeavesMap[l.agent_id] = {};
              const lt = leaveFromBackend(l);
              const leaveStart = l.start_date.split("T")[0], leaveEnd = l.end_date.split("T")[0];
              const isPresence = PRESENCE_CODES.includes((l.leave_type_code || "").toLowerCase());
              for (let d = new Date(l.start_date); d <= new Date(l.end_date); d.setDate(d.getDate() + 1)) {
                const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                const entry = { ...lt, status: l.status, leaveId: l.id, leaveStart, leaveEnd, leaveCode: l.leave_type_code, agentId: l.agent_id, reason: l.reason };
                if (isPresence) allLeavesMap[l.agent_id][k + "__presence"] = entry;
                else allLeavesMap[l.agent_id][k] = entry;
              }
            });
          });
          setLeaves(keepIfSame(allLeavesMap));
          sessionStorage.setItem(`yearLeaves_${year}`, JSON.stringify(allLeavesMap));
        } else {
          await loadLeaves(leaveTypes, token, year, month);
        }
        await loadRequests(token);
        // Recharger les astreintes
        const res = await fetch(`${API}/astreintes`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) {
          const data = await res.json();
          const obj = {};
          data.forEach(a => {
            const dateStr = typeof a.date_key === "string" ? a.date_key.split("T")[0] : new Date(a.date_key).toISOString().split("T")[0];
            obj[`${a.team_name}|${a.row_type}|${dateStr}`] = a;
          });
          setAstreintes(keepIfSame(obj));
        }
        // Recharger l'annonce en temps réel
        apiFetch("/announcement", token).then(d => {
          setAnnouncement(keepIfSame(d && d.id ? d : null));
        }).catch(() => {});
        setLastSync(new Date());
      } catch { /* silencieux */ }
    };
    const pollIfVisible = () => { if (!document.hidden) poll(); };
    pollingRef.current = setInterval(pollIfVisible, 30000);
    document.addEventListener("visibilitychange", pollIfVisible);
    return () => { clearInterval(pollingRef.current); document.removeEventListener("visibilitychange", pollIfVisible); };
  }, [dataLoaded, token, year, month, leaveTypes.length, statsFilter]);

  useEffect(() => {
    if (!dataLoaded || leaveTypes.length === 0) return;
    if (statsFilter === "year" || statsFilter === "custom") {
      // Vérifier si on a déjà les données de cette année en cache
      const cacheKey = `yearLeaves_${year}`;
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) {
        setLeaves(JSON.parse(cached));
        setLoadingYearStats(false);
        return;
      }

      // Charger tous les mois de l'année EN PARALLÈLE (plus rapide)
      const loadAllMonths = async () => {
        setLoadingYearStats(true);
        try {
          const monthRequests = [];
          for (let m = 0; m < 12; m++) {
            const monthStr = `${year}-${String(m + 1).padStart(2, "0")}`;
            monthRequests.push(apiFetch(`/leaves?month=${monthStr}`, token));
          }
          const allMonthsData = await Promise.all(monthRequests);
          const allLeavesMap = {};

          allMonthsData.forEach(data => {
            const leavesData = (Array.isArray(data) ? data : (data.leaves || [])).filter(l => l.status !== "cancelled" && l.status !== "rejected");
            leavesData.forEach(l => {
              if (!allLeavesMap[l.agent_id]) allLeavesMap[l.agent_id] = {};
              const lt = leaveFromBackend(l);
              const leaveStart = l.start_date.split("T")[0], leaveEnd = l.end_date.split("T")[0];
              const isPresence = PRESENCE_CODES.includes((l.leave_type_code || "").toLowerCase());
              for (let d = new Date(l.start_date); d <= new Date(l.end_date); d.setDate(d.getDate() + 1)) {
                const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "00")}-${String(d.getDate()).padStart(2, "0")}`;
                const entry = { ...lt, status: l.status, leaveId: l.id, leaveStart, leaveEnd, leaveCode: l.leave_type_code, agentId: l.agent_id, reason: l.reason };
                if (isPresence) {
                  allLeavesMap[l.agent_id][k + "__presence"] = entry;
                } else {
                  allLeavesMap[l.agent_id][k] = entry;
                }
              }
            });
          });
          setLeaves(allLeavesMap);
          // Mettre en cache pour cette session
          sessionStorage.setItem(cacheKey, JSON.stringify(allLeavesMap));
        } catch (e) { console.error("Erreur chargement année:", e); } finally {
          setLoadingYearStats(false);
        }
      };
      loadAllMonths();
    } else {
      // Mode mois : charger juste le mois actuel
      setLoadingYearStats(false);
      loadLeaves(leaveTypes, token, year, month);
    }
  }, [year, month, statsFilter, dataLoaded, leaveTypes.length]);

  async function loadLeaves(ltList, tok, y, m) {
    try {
      const monthStr = `${y}-${String(m + 1).padStart(2, "0")}`;
      const data = await apiFetch(`/leaves?month=${monthStr}`, tok);
      const leavesData = (Array.isArray(data) ? data : (data.leaves || [])).filter(l => l.status !== "cancelled" && l.status !== "rejected");
      const leavesMap = {};
      leavesData.forEach(l => {
        if (!leavesMap[l.agent_id]) leavesMap[l.agent_id] = {};
        const lt = leaveFromBackend(l);
        const leaveStart = l.start_date.split("T")[0], leaveEnd = l.end_date.split("T")[0];
        const isPresence = PRESENCE_CODES.includes((l.leave_type_code || "").toLowerCase());
        for (let d = new Date(l.start_date); d <= new Date(l.end_date); d.setDate(d.getDate() + 1)) {
          const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "00")}-${String(d.getDate()).padStart(2, "0")}`;
          const entry = { ...lt, status: l.status, leaveId: l.id, leaveStart, leaveEnd, leaveCode: l.leave_type_code, agentId: l.agent_id, reason: l.reason };
          if (isPresence) {
            // Stocker les présences avec clé dédiée __presence pour ne pas écraser CP/RTT
            leavesMap[l.agent_id][k + "__presence"] = entry;
          } else {
            // Stocker le congé normal (CP/RTT etc)
            leavesMap[l.agent_id][k] = entry;
          }
        }
      });
      setLeaves(keepIfSame(leavesMap));
      setLeavesLoadedFor(monthStr);
    } catch (e) { console.error("Erreur congés:", e); }
  }

  async function loadRequests(tok) {
    try {
      const [pendingData, allData] = await Promise.all([apiFetch("/leaves?status=pending", tok), apiFetch("/leaves", tok)]);
      const pending = (Array.isArray(pendingData) ? pendingData : (pendingData.leaves || [])).map(requestFromBackend);
      const others = (Array.isArray(allData) ? allData : (allData.leaves || [])).filter(l => l.status !== "pending").map(requestFromBackend);
      setRequests(keepIfSame([...pending, ...others]));
    } catch (e) { console.error("Erreur demandes:", e); }
  }

  function showNotif(msg, type = "success") { setNotification({ msg, type }); setTimeout(() => setNotification(null), 3500); }

  // Chargement annonce
  useEffect(() => {
    apiFetch("/announcement", token).then(data => {
      if (data && data.id) setAnnouncement(data);
      else setAnnouncement(null);
    }).catch(() => { });
  }, [token]);

  async function handlePostAnnouncement() {
    if (!announceMsg.trim()) return;
    try {
      const data = await apiFetch("/announcement", token, { method: "POST", body: JSON.stringify({ message: announceMsg.trim(), level: announceLevel }) });
      if (data && data.id) { setAnnouncement(data); setShowAnnounceForm(false); setAnnounceMsg(""); showNotif("Annonce publiée ✅"); }
    } catch { showNotif("Erreur", "error"); }
  }

  async function handleDeleteAnnouncement() {
    try {
      await apiFetch("/announcement", token, { method: "DELETE" });
      setAnnouncement(null); showNotif("Annonce supprimée ✅");
    } catch { showNotif("Erreur", "error"); }
  }

  useEffect(() => {
    try { localStorage.removeItem("astreintes"); } catch { }
  }, [astreintes]);

  // Touche Échap pour annuler la sélection en cours


  useEffect(() => {
    const handleKeyDown = e => {
      if (e.key === "Escape") {
        // Annuler la sélection de congés en cours
        if (selectedAgent || selectionStart) {
          setSelectedAgent(null);
          setSelectionStart(null);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedAgent, selectionStart]);

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const allTeams = useMemo(() => ["Tous", ...teams.filter(t => t.name !== "Admin").map(t => t.name)], [teams]);
  const filteredAgents = useMemo(() => {
    let result = filterTeam.startsWith("agent-") ? agents.filter(a => a.id === filterTeam.replace("agent-", "")) : ((filterTeam === "Tous" ? agents : agents.filter(a => a.team === filterTeam)));
    result = result.filter(a => a.role !== "admin" && a.is_active !== false);
    return result;
  }, [agents, filterTeam, currentUser.id]);

  // Cache les agents groupés par équipe pour éviter les recalculs
  const agentsByTeam = useMemo(() => getAgentsByTeam(), [sortedAgents, filterTeam, cssSubTeams, teamsOrder]);

  // Ordre stable des équipes (ordre de création) → une couleur distincte par équipe, quel que soit le nom
  const teamColorNames = useMemo(() => {
    const meta = {};
    teams.forEach(t => { meta[t.name] = String(t.created_at || "") + "|" + String(t.id).padStart(12, "0"); });
    const seen = new Set();
    agents.filter(a => a.role !== "admin").forEach(a => {
      const raw = a.team || "Sans équipe";
      seen.add(raw === "CSS Digital" && cssSubTeams[a.id] ? cssSubTeams[a.id] : raw);
    });
    const names = [...seen];
    const known = names.filter(n => meta[n] !== undefined).sort((a, b) => meta[a].localeCompare(meta[b], undefined, { numeric: true }));
    const others = names.filter(n => meta[n] === undefined).sort((a, b) => a.localeCompare(b));
    return [...known, ...others];
  }, [agents, teams, cssSubTeams]);
  setTeamColorOrder(teamColorNames);

  // ─── Astreinte du vendredi : Équipe A et Équipe B (désignées dans Administration → Équipes) ───
  // La clé de données est l'identifiant de l'équipe : un renommage ne perd aucune astreinte.
  const astreinteTeams = useMemo(() =>
    ["A", "B"].map(slot => {
      const t = teams.find(x => x.astreinte_slot === slot);
      return t ? { slot, key: String(t.id), name: t.name, label: "Équipe " + slot } : null;
    }).filter(Boolean),
  [teams]);
  const astreinteTeamName = key => astreinteTeams.find(t => t.key === key)?.name || key;
  const astreinteShownTeams = astreinteFilter === "all" || !astreinteTeams.some(t => t.key === astreinteFilter)
    ? astreinteTeams : astreinteTeams.filter(t => t.key === astreinteFilter);
  // ── Traitement des mails KYB/KYC : un agent de l'équipe Quadient par semaine (lundi → vendredi) ──
  const KYB_TEAM = "Quadient", KYB_ROW = "mail";
  const showKybRow = astreinteFilter === "all" || astreinteTeams.some(t => t.key === astreinteFilter && t.name === KYB_TEAM);
  const kybAgents = agents.filter(isKybAgent);
  const weekKeysOfRaw = anyKey => {
    const [y, m, d] = anyKey.split("-").map(Number);
    const mon = new Date(y, m - 1, d); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    return Array.from({ length: 5 }, (_, i) => { const x = new Date(mon); x.setDate(mon.getDate() + i); return dateKey(x.getFullYear(), x.getMonth(), x.getDate()); });
  };
  const weekKeysOf = anyKey => {
    const [y, m, d] = anyKey.split("-").map(Number);
    const mon = new Date(y, m - 1, d); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    return Array.from({ length: 5 }, (_, i) => { const x = new Date(mon); x.setDate(mon.getDate() + i); return dateKey(x.getFullYear(), x.getMonth(), x.getDate()); })
      .filter(k => !getFeries(Number(k.slice(0, 4)))[k]);
  };
  const assignKybWeek = (anyKey, agentId) => {
    const keys = weekKeysOf(anyKey);
    setAstreintes(prev => { const n = { ...prev }; keys.forEach(k => { n[`${KYB_TEAM}|${KYB_ROW}|${k}`] = { ...(prev[`${KYB_TEAM}|${KYB_ROW}|${k}`] || {}), agent_id: agentId }; }); return n; });
    keys.forEach(k => saveAstreinte(KYB_TEAM, KYB_ROW, k, agentId));
  };
  const clearKybWeek = anyKey => {
    weekKeysOf(anyKey).forEach(k => {
      const e = astreintes[`${KYB_TEAM}|${KYB_ROW}|${k}`];
      if (e?.id) deleteAstreinte(e.id, KYB_TEAM, KYB_ROW, k);
      else if (e) setAstreintes(prev => { const n = { ...prev }; delete n[`${KYB_TEAM}|${KYB_ROW}|${k}`]; return n; });
    });
  };
  // ── Rotation automatique des astreintes du vendredi : remplace les absents, répartition équitable sur l'année ──
  const [rotationMsg, setRotationMsg] = useState("");
  const rotateAstreinteTeam = teamKey => {
    const teamName = astreinteTeamName(teamKey);
    const pool = agents.filter(a => a.team === teamName && a.role !== "admin" && !isAstreinteExcludedFor(a, teamName));
    if (pool.length === 0) { setRotationMsg("Aucun agent dans cette équipe"); setTimeout(() => setRotationMsg(""), 4000); return; }
    const keyOf = k => `${teamKey}|astreinte|${k}`;
    const absent = (agentId, k) => { const l = leaves[agentId]?.[k]; return !!l && !isPresenceCode(l.code, l.label) && l.status !== "rejected"; };
    const planned = {};
    Object.keys(astreintes).forEach(k => { const [t, r, d] = k.split("|"); if (t === String(teamKey) && r === "astreinte" && d && astreintes[k]?.agent_id) planned[d] = astreintes[k].agent_id; });
    const count = {}, last = {};
    pool.forEach(a => { count[a.id] = 0; last[a.id] = ""; });
    Object.entries(planned).forEach(([d, id]) => { if (d.slice(0, 4) === String(year) && count[id] !== undefined) { count[id]++; if (d > last[id]) last[id] = d; } });
    const fridays = [];
    const days = new Date(year, month + 1, 0).getDate();
    for (let d = 1; d <= days; d++) { const k = dateKey(year, month, d); if (new Date(year, month, d).getDay() === 5 && !getFeries(year)[k]) fridays.push(k); }
    let done = 0, replaced = 0;
    fridays.forEach((k, i) => {
      const cur = planned[k];
      if (cur && !absent(cur, k)) return;
      if (cur && count[cur] !== undefined) count[cur]--;
      const prev = i > 0 ? planned[fridays[i - 1]] : null;
      let cands = pool.filter(a => !absent(a.id, k) && a.id !== cur);
      const noRepeat = cands.filter(a => a.id !== prev);
      if (noRepeat.length) cands = noRepeat;
      if (!cands.length) return;
      cands.sort((x, y) => (count[x.id] - count[y.id]) || (last[x.id] < last[y.id] ? -1 : last[x.id] > last[y.id] ? 1 : 0) || (pool.indexOf(x) - pool.indexOf(y)));
      const pick = cands[0];
      planned[k] = pick.id; count[pick.id]++; last[pick.id] = k;
      setAstreintes(prevState => ({ ...prevState, [keyOf(k)]: { ...(prevState[keyOf(k)] || {}), agent_id: pick.id } }));
      saveAstreinte(teamKey, "astreinte", k, pick.id);
      if (cur) recordSwap(teamKey, "astreinte", k, cur, pick.id);
      done++; if (cur) replaced++;
    });
    setRotationMsg(done ? `${done} vendredi${done > 1 ? "s" : ""} planifié${done > 1 ? "s" : ""}${replaced ? ` dont ${replaced} remplacement${replaced > 1 ? "s" : ""} (absence)` : ""}` : "Rien à planifier ce mois-ci");
    setTimeout(() => setRotationMsg(""), 5000);
  };
  // ── Remplacement automatique en astreinte : quand un agent de garde le vendredi se retrouve absent ──
  // ── Historique des remplacements automatiques (pour rétablir l'affectation initiale si le congé est supprimé) ──
  const [leavesLoadedFor, setLeavesLoadedFor] = useState("");
  const [swapTick, setSwapTick] = useState(0);
  const autoSwapsRef = useRef((() => { try { return JSON.parse(localStorage.getItem("autoSwaps") || "{}"); } catch { return {}; } })());
  const persistSwaps = next => {
    try { localStorage.setItem("autoSwaps", JSON.stringify(next)); } catch { }
    if (canManageAstreintes) apiFetch("/auto-swaps", token, { method: "PUT", body: JSON.stringify({ swaps: next }) }).catch(() => { });
  };
  const recordSwap = (team, row, date, orig, repl) => {
    const key = `${team}|${row}|${date}`;
    const prev = autoSwapsRef.current[key];
    const origin = prev && String(prev.repl) === String(orig) ? prev.orig : orig; // chaîne de remplacements : on garde l'agent d'origine
    const next = { ...autoSwapsRef.current, [key]: { orig: origin, repl, at: Date.now() } };
    autoSwapsRef.current = next; persistSwaps(next);
    setTimeout(() => setSwapTick(t => t + 1), 21000);
  };
  useEffect(() => {
    if (!canManageAstreintes || !leavesLoadedFor || Object.keys(astreintes).length === 0) return;
    const swaps = autoSwapsRef.current; const next = { ...swaps }; let changed = false; const msgs = [];
    Object.entries(swaps).forEach(([key, sw]) => {
      const [team, row, date] = key.split("|");
      if (!date || date.slice(0, 7) !== leavesLoadedFor) return;
      if (Date.now() - (sw.at || 0) < 20000) return; // laisse le temps au planning d'afficher le congé
      const cur = astreintes[key]?.agent_id;
      if (!cur) return;
      if (String(cur) !== String(sw.repl)) { delete next[key]; changed = true; return; } // modifié à la main : on ne touche plus
      const l = leaves[sw.orig]?.[date];
      if (l && !isPresenceCode(l.code, l.label) && l.status !== "rejected") return; // le congé existe toujours
      setAstreintes(prev => ({ ...prev, [key]: { ...(prev[key] || {}), agent_id: sw.orig } }));
      saveAstreinte(team, row, date, sw.orig);
      autoAstreinteDone.current.delete(row === "mail" ? `${sw.orig}|kyb|${date}` : `${sw.orig}|${date}`);
      delete next[key]; changed = true;
      const [, mm, dd] = date.split("-");
      msgs.push(`${row === "mail" ? "KYB/KYC" : "Astreinte"} du ${dd}/${mm} : ${agents.find(a => String(a.id) === String(sw.orig))?.name || "agent"} retrouve son affectation`);
    });
    if (changed) { autoSwapsRef.current = next; persistSwaps(next); }
    if (msgs.length) showNotif(msgs.join(" · "));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaves, astreintes, leavesLoadedFor, swapTick]);
  const autoAstreinteDone = useRef(new Set());
  const replaceAstreinteIfAbsent = (agentId, start, end) => {
    if (!canManageAstreintes || !agentId || !start || !end) return;
    const absent = (id, k) => { const l = leaves[id]?.[k]; return !!l && !isPresenceCode(l.code, l.label) && l.status !== "rejected"; };
    const messages = [];
    const [sy, sm, sd] = start.split("-").map(Number), [ey, em, ed] = end.split("-").map(Number);
    for (let d = new Date(sy, sm - 1, sd), last = new Date(ey, em - 1, ed); d <= last; d.setDate(d.getDate() + 1)) {
      const k = dateKey(d.getFullYear(), d.getMonth(), d.getDate());
      if (getFeries(d.getFullYear())[k]) continue;
      if (d.getDay() >= 1 && d.getDay() <= 5 && String(astreintes[kybKey(k)]?.agent_id) === String(agentId)) {
        autoAstreinteDone.current.add(`${agentId}|kyb|${k}`);
        const rep = kybPick(k, kybPlanned(), agentId);
        const [, mm0, dd0] = k.split("-");
        const nm = agents.find(a => a.id === agentId)?.name || "L'agent";
        if (rep) { kybSet(k, rep.id, {}); recordSwap(KYB_TEAM, KYB_ROW, k, agentId, rep.id); messages.push(`KYB/KYC du ${dd0}/${mm0} : ${nm} remplacé(e) par ${rep.name}`); }
        else messages.push(`KYB/KYC du ${dd0}/${mm0} : aucun remplaçant disponible pour ${nm}`);
      }
      if (d.getDay() !== 5) continue;
      autoAstreinteDone.current.add(`${agentId}|${k}`);
      astreinteTeams.forEach(t => {
        const key = `${t.key}|astreinte|${k}`;
        if (String(astreintes[key]?.agent_id) !== String(agentId)) return;
        const teamName = astreinteTeamName(t.key);
        const pool = agents.filter(a => a.team === teamName && a.role !== "admin" && !isAstreinteExcludedFor(a, teamName));
        const count = {}, lastDate = {};
        pool.forEach(a => { count[a.id] = 0; lastDate[a.id] = ""; });
        let prevFriday = null;
        Object.keys(astreintes).forEach(ak => {
          const [tk, r, dd] = ak.split("|");
          const id = astreintes[ak]?.agent_id;
          if (tk !== String(t.key) || r !== "astreinte" || !id || count[id] === undefined) return;
          if (dd.slice(0, 4) === k.slice(0, 4)) { count[id]++; if (dd > lastDate[id]) lastDate[id] = dd; }
          if (dd < k && (!prevFriday || dd > prevFriday.d)) prevFriday = { d: dd, id };
        });
        if (count[agentId] !== undefined) count[agentId]--;
        let cands = pool.filter(a => String(a.id) !== String(agentId) && !absent(a.id, k));
        const noRepeat = cands.filter(a => !prevFriday || String(a.id) !== String(prevFriday.id));
        if (noRepeat.length) cands = noRepeat;
        const oldName = agents.find(a => a.id === agentId)?.name || "L'agent";
        const [, mm, dd2] = k.split("-");
        if (!cands.length) { messages.push(`Astreinte du ${dd2}/${mm} : aucun remplaçant disponible pour ${oldName}`); return; }
        cands.sort((x, y) => (count[x.id] - count[y.id]) || (lastDate[x.id] < lastDate[y.id] ? -1 : lastDate[x.id] > lastDate[y.id] ? 1 : 0) || (pool.indexOf(x) - pool.indexOf(y)));
        const pick = cands[0];
        setAstreintes(prev => ({ ...prev, [key]: { ...(prev[key] || {}), agent_id: pick.id } }));
        saveAstreinte(t.key, "astreinte", k, pick.id);
        recordSwap(t.key, "astreinte", k, agentId, pick.id);
        messages.push(`Astreinte du ${dd2}/${mm} : ${oldName} remplacé(e) par ${pick.name}`);
      });
    }
    if (messages.length) setTimeout(() => showNotif(messages.join(" · ")), 600);
  };
  // Filet de sécurité : dès qu'un congé validé est visible sur le vendredi d'un agent de garde, on le remplace (quel que soit l'appareil ou le chemin de saisie)
  useEffect(() => {
    if (!canManageAstreintes || astreinteTeams.length === 0) return;
    Object.keys(astreintes).forEach(key => {
      const [, row, d] = key.split("|");
      const id = astreintes[key]?.agent_id;
      if ((row !== "astreinte" && row !== "mail") || !id || !d) return;
      const l = leaves[id]?.[d];
      if (!l || l.status !== "approved" || isPresenceCode(l.code, l.label)) return;
      if (autoAstreinteDone.current.has(row === "mail" ? `${id}|kyb|${d}` : `${id}|${d}`)) return;
      replaceAstreinteIfAbsent(id, d, d);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaves, astreintes]);
  // Rotation et remplacement des absences pour le traitement des mails KYB/KYC (agents autorisés uniquement)
  const kybKey = k => `${KYB_TEAM}|${KYB_ROW}|${k}`;
  const kybAbsent = (id, k) => { const l = leaves[id]?.[k]; return !!l && !isPresenceCode(l.code, l.label) && l.status !== "rejected"; };
  const kybPlanned = () => { const m = {}; Object.keys(astreintes).forEach(ak => { const [t, r, d] = ak.split("|"); if (t === KYB_TEAM && r === KYB_ROW && d && astreintes[ak]?.agent_id) m[d] = astreintes[ak].agent_id; }); return m; };
  const kybPick = (k, planned, excludeId) => {
    const cnt = {}, last = {};
    kybAgents.forEach(a => { cnt[a.id] = 0; last[a.id] = ""; });
    Object.entries(planned).forEach(([d, id]) => { if (d !== k && d.slice(0, 4) === k.slice(0, 4) && cnt[id] !== undefined) { cnt[id]++; if (d > last[id]) last[id] = d; } });
    const c = kybAgents.filter(a => String(a.id) !== String(excludeId) && !kybAbsent(a.id, k));
    c.sort((x, y) => (cnt[x.id] - cnt[y.id]) || (last[x.id] < last[y.id] ? -1 : last[x.id] > last[y.id] ? 1 : 0) || (kybAgents.indexOf(x) - kybAgents.indexOf(y)));
    return c[0];
  };
  const kybSet = (k, agentId, planned) => {
    planned[k] = agentId;
    setAstreintes(prev => ({ ...prev, [kybKey(k)]: { ...(prev[kybKey(k)] || {}), agent_id: agentId } }));
    saveAstreinte(KYB_TEAM, KYB_ROW, k, agentId);
  };
  const rotateKybMonth = () => {
    if (kybAgents.length === 0) { setRotationMsg("Aucun agent autorisé pour KYB/KYC"); setTimeout(() => setRotationMsg(""), 4000); return; }
    const planned = kybPlanned();
    const days = new Date(year, month + 1, 0).getDate();
    const mondays = [];
    for (let d = 1; d <= days; d++) { const mon = weekKeysOfRaw(dateKey(year, month, d))[0]; if (mon && !mondays.includes(mon)) mondays.push(mon); }
    let done = 0, replaced = 0;
    mondays.forEach(mon => {
      const wdays = weekKeysOf(mon);
      if (!wdays.length) return;
      const existing = wdays.map(k => planned[k]).filter(Boolean);
      let main = null;
      if (existing.length) { const tally = {}; existing.forEach(id => { tally[id] = (tally[id] || 0) + 1; }); main = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0]; main = kybAgents.find(a => String(a.id) === String(main))?.id ?? null; }
      if (!main) {
        const cnt = {}, last = {};
        kybAgents.forEach(a => { cnt[a.id] = 0; last[a.id] = ""; });
        Object.entries(planned).forEach(([d, id]) => { if (d.slice(0, 4) === String(year) && cnt[id] !== undefined) { cnt[id]++; if (d > last[id]) last[id] = d; } });
        const abs = a => wdays.filter(k => kybAbsent(a.id, k)).length;
        main = [...kybAgents].sort((x, y) => (abs(x) - abs(y)) || (cnt[x.id] - cnt[y.id]) || (last[x.id] < last[y.id] ? -1 : last[x.id] > last[y.id] ? 1 : 0) || (kybAgents.indexOf(x) - kybAgents.indexOf(y)))[0]?.id;
      }
      wdays.forEach(k => {
        const cur = planned[k];
        if (cur && !kybAbsent(cur, k)) return;
        const target = (main && String(main) !== String(cur) && !kybAbsent(main, k)) ? main : kybPick(k, planned, cur)?.id;
        if (!target) return;
        kybSet(k, target, planned);
        if (cur) recordSwap(KYB_TEAM, KYB_ROW, k, cur, target);
        done++; if (cur) replaced++;
      });
    });
    setRotationMsg(done ? `${done} jour${done > 1 ? "s" : ""} planifié${done > 1 ? "s" : ""}${replaced ? ` dont ${replaced} remplacement${replaced > 1 ? "s" : ""} (absence)` : ""}` : "Rien à planifier ce mois-ci");
    setTimeout(() => setRotationMsg(""), 5000);
  };
  // À la connexion : ouverture sur l'onglet de l'équipe de l'agent (Quadient, Serensia…) ; l'Encadrement et les équipes inconnues restent sur « Tous »
  const defaultTabApplied = useRef(false), defaultAstreinteTabApplied = useRef(false);
  useEffect(() => {
    const me = agents.find(a => String(a.id) === String(currentUser.id));
    const team = me && me.team;
    if (!team) return;
    const noDefault = ["encadrement", "manager", "admin", "tous"].includes(nameKey(team));
    if (!defaultTabApplied.current && allTeams.length > 1) {
      defaultTabApplied.current = true;
      if (!noDefault && allTeams.includes(team)) setFilterTeam(team);
    }
    if (!defaultAstreinteTabApplied.current && astreinteTeams.length > 0) {
      defaultAstreinteTabApplied.current = true;
      const t = astreinteTeams.find(x => nameKey(x.name) === nameKey(team));
      if (!noDefault && t) setAstreinteFilter(t.key);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agents, allTeams, astreinteTeams]);
  // ── Export Excel : version de secours de toute l'année (Manager et Admin uniquement) ──
  const [exporting, setExporting] = useState(false);
  async function handleExportExcel() {
    if (exporting || !isManager) return;
    setExporting(true);
    try {
      let mod;
      try { mod = await import("exceljs"); } catch { showNotif("Module « exceljs » manquant : lancez « npm install exceljs »", "error"); return; }
      const ExcelJS = mod.default || mod;
      // Congés des 12 mois de l'année affichée
      const months = await Promise.all(Array.from({ length: 12 }, (_, m) => apiFetch(`/leaves?month=${year}-${String(m + 1).padStart(2, "0")}`, token).catch(() => [])));
      const yearLeaves = {};
      months.forEach(data => {
        const map = leavesMapFromApi(data);
        Object.keys(map).forEach(id => { yearLeaves[id] = { ...(yearLeaves[id] || {}), ...map[id] }; });
      });
      const agentsById = {}; agents.forEach(a => { agentsById[a.id] = a; });
      const wb = buildPlanningWorkbook(ExcelJS, {
        year, groups: getAgentsByTeam(true), leaves: yearLeaves, feries: getFeries(year),
        theme: document.documentElement.dataset.theme || "dark",
        astreinteTeams: astreinteTeams.map(t => ({ key: t.key, name: t.name })), astreintes, agentsById, leaveTypes,
        kybTeam: KYB_TEAM, kybRow: KYB_ROW, teamPalette, leaveAbbr, isHalfDay, mixHex,
      });
      await downloadPlanningWorkbook(wb, `Planning_${year}.xlsx`);
      showNotif(`Export Excel ${year} prêt ✅`);
    } catch (e) { console.error("Export Excel:", e); showNotif("Échec de l'export Excel", "error"); }
    finally { setExporting(false); }
  }

  const astreinteRowStyle = name => {
    const p = teamPalette(name);
    return { color: p.accent, bg: p.row, border: mixVar(p.accent, "var(--t2a2a2e)", 0.35), textColor: p.text, header: p.header, headerBorder: p.accent };
  };
  // Rubrique Validations : les présences Rueil / Paris n'y figurent pas (pour tous les profils)
  const validationRequests = useMemo(() => requests.filter(r => !isPresenceCode(r.leaveType?.code, r.leaveType?.label)), [requests]);
  const pendingRequests = useMemo(() => validationRequests.filter(r => r.status === "pending"), [validationRequests]);
  const myRequests = useMemo(() => validationRequests.filter(r => r.agentId === currentUser.id), [validationRequests, currentUser.id]);
  const todayDay = now.getFullYear() === year && now.getMonth() === month ? now.getDate() : null;
  const currentLT = leaveTypes.find(t => t.id === selectedLTId) || leaveTypes[0];
  const validationBadge = isManager ? pendingRequests.length : myRequests.filter(r => r.status === "pending" || (r.status === "rejected" && !seenRejected.includes(r.id))).length;

  // Onglet du navigateur : nombre de demandes en attente dans le titre et en pastille sur l'icône
  useEffect(() => {
    document.title = validationBadge > 0 ? `(${validationBadge}) Mon Planning` : "Mon Planning";
    if (validationBadge <= 0) return;
    let link = document.querySelector("link[rel~='icon']");
    const created = !link;
    if (created) { link = document.createElement("link"); link.rel = "icon"; document.head.appendChild(link); }
    const original = link.getAttribute("href");
    const originalType = link.getAttribute("type");
    let cancelled = false;
    const draw = img => {
      if (cancelled) return;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 64;
      const ctx = canvas.getContext("2d");
      if (img) ctx.drawImage(img, 0, 0, 64, 64);
      else { ctx.fillStyle = "#6366f1"; ctx.fillRect(4, 4, 56, 56); }
      const label = validationBadge > 99 ? "99+" : String(validationBadge);
      const size = label.length > 2 ? 26 : 34; // taille du texte selon le nombre de chiffres
      ctx.font = `bold ${size}px Arial, sans-serif`;
      const w = Math.min(64, Math.max(40, ctx.measureText(label).width + 14)), h = 40, x = 64 - w, y = 24, r = h / 2;
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5);
      ctx.arc(x + w - r, y + r, r, Math.PI * 1.5, Math.PI / 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(label, x + w / 2, y + h / 2 + 2);
      try { link.type = "image/png"; link.href = canvas.toDataURL("image/png"); } catch { }
    };
    const img = new Image();
    img.onload = () => draw(img);
    img.onerror = () => draw(null);
    img.src = original || "/favicon.ico";
    return () => {
      cancelled = true;
      if (created) { link.remove(); return; }
      if (original) link.setAttribute("href", original); else link.removeAttribute("href");
      if (originalType) link.setAttribute("type", originalType); else link.removeAttribute("type");
    };
  }, [validationBadge]);

  const weekDays = getWeekDays(weekAnchor.getFullYear(), weekAnchor.getMonth(), weekAnchor.getDate());


  function getLeaveForDay(agentId, day) {
    const k = dateKey(year, month, day);
    if (filterMode === "presence") {
      // Mode présence : chercher dans __presence d'abord, puis k normal si présence
      const pLeave = leaves[agentId]?.[k + "__presence"];
      const nLeave = leaves[agentId]?.[k];
      const leave = pLeave || (nLeave && isPresenceCode(nLeave.code, nLeave.label) ? nLeave : null);
      if (!leave) return null;
      if (!isManager && !isPresenceCode(leave.code, leave.label)) return null;
      if (filterStatus === "approved" && leave.status !== "approved") return null;
      if (filterStatus === "pending" && leave.status !== "pending") return null;
      return leave;
    } else {
      // Mode normal : chercher le congé non-présence (k), ignorer __presence
      const leave = leaves[agentId]?.[k];
      if (!leave) return null;
      if (isPresenceCode(leave.code, leave.label)) return null;
      if (filterStatus === "approved" && leave.status !== "approved") return null;
      if (filterStatus === "pending" && leave.status !== "pending") return null;
      return leave;
    }
  }


  function getLeaveForKey(agentId, k) {
    if (filterMode === "presence") {
      const pLeave = leaves[agentId]?.[k + "__presence"];
      const nLeave = leaves[agentId]?.[k];
      const leave = pLeave || (nLeave && isPresenceCode(nLeave.code, nLeave.label) ? nLeave : null);
      if (!leave) return null;
      if (!isManager && !isPresenceCode(leave.code, leave.label)) return null;
      if (filterStatus === "approved" && leave.status !== "approved") return null;
      if (filterStatus === "pending" && leave.status !== "pending") return null;
      return leave;
    } else {
      const leave = leaves[agentId]?.[k];
      if (!leave) return null;
      if (isPresenceCode(leave.code, leave.label)) return null;
      if (filterStatus === "approved" && leave.status !== "approved") return null;
      if (filterStatus === "pending" && leave.status !== "pending") return null;
      return leave;
    }
  }


  function countAbsents(k) {
    return filteredAgents.filter(a => {
      const l = leaves[a.id]?.[k];
      return l && (l.status === "approved" || (l.status === "pending" && isManager));
    }).length;
  }

  function countPresence(k, siteCode) {
    return filteredAgents.filter(a => {
      const l = leaves[a.id]?.[k + "__presence"] || leaves[a.id]?.[k];
      if (!l) return false;
      if (!isPresenceCode(l.code, l.label)) return false;
      if (l.status !== "approved" && !(l.status === "pending" && isManager)) return false;
      return (l.code || "").toLowerCase() === siteCode || (l.label || "").toLowerCase() === siteCode;
    }).length;
  }

  // Jours fériés : seuls les RTT peuvent être posés (Admin et Manager)
  const isRttLeave = t => /rtt/i.test((t && t.code) || "") || /rtt/i.test((t && t.label) || "");
  const isHolidayOnlyRange = (start, end) => {
    if (!start || !end) return false;
    const [sy, sm, sd] = start.split("-").map(Number), [ey, em, ed] = end.split("-").map(Number);
    let hasHoliday = false;
    for (let d = new Date(sy, sm - 1, sd), last = new Date(ey, em - 1, ed); d <= last; d.setDate(d.getDate() + 1)) {
      if (d.getDay() === 0 || d.getDay() === 6) continue;
      if (getFeries(d.getFullYear())[dateKey(d.getFullYear(), d.getMonth(), d.getDate())]) hasHoliday = true; else return false;
    }
    return hasHoliday;
  };

  async function handleCellClick(agentId, day) {
    if (contextMenu) { setContextMenu(null); return; }
    if (isWeekend(year, month, day)) return;
    const k = dateKey(year, month, day);
    if (feries[k] && !isManager) return;
    if (!isManager && currentUser.id !== agentId) return;
    // Mode normal : bloquer les types présence pour les agents
    if (filterMode !== "presence" && !isManager && currentLT && isPresenceType(currentLT)) return;
    if (!selectedAgent || selectedAgent !== agentId) { setSelectedAgent(agentId); setSelectionStart(day); }
    else {
      const start = Math.min(selectionStart, day), end = Math.max(selectionStart, day);
      setSelectionStart(null); setSelectedAgent(null);
      // Toujours ouvrir la popup (agent ou manager)
      setRequestModal({ agentId, start: dateKey(year, month, start), end: dateKey(year, month, end), x: null, y: null }); setRequestReason(""); setExpandedLeaveType(null);
    }
  }

  const [weekSelStart, setWeekSelStart] = useState(null);
  const [weekSelAgent, setWeekSelAgent] = useState(null);
  const [weekHovered, setWeekHovered] = useState(null);

  async function handleWeekCellClick(agentId, dateObj) {
    if (contextMenu) { setContextMenu(null); return; }
    const dow = dateObj.getDay(); if (dow === 0 || dow === 6) return;
    const k = dKey(dateObj);
    const feriesWeek = getFeries(dateObj.getFullYear());
    if (feriesWeek[k] && !isManager) return;
    if (!isManager && currentUser.id !== agentId) return;
    // Mode normal : bloquer les types présence pour les agents
    if (filterMode !== "presence" && !isManager && currentLT && isPresenceType(currentLT)) return;
    if (!weekSelAgent || weekSelAgent !== agentId) { setWeekSelAgent(agentId); setWeekSelStart(k); }
    else {
      const start = weekSelStart < k ? weekSelStart : k;
      const end = weekSelStart < k ? k : weekSelStart;
      setWeekSelStart(null); setWeekSelAgent(null);
      // Mode présence + agent autorisé : dépôt direct sans modale, approuvé immédiatement
      setRequestModal({ agentId, start, end, x: null, y: null }); setRequestReason(""); setExpandedLeaveType(null);
    }
  }

  function isWeekInSel(agentId, k) {
    if (weekSelAgent !== agentId || !weekSelStart || !weekHovered) return false;
    const [s, e] = weekSelStart < weekHovered ? [weekSelStart, weekHovered] : [weekHovered, weekSelStart];
    return k >= s && k <= e;
  }

  function handleCellRightClick(e, agentId, day) {
    e.preventDefault(); e.stopPropagation();
    if (currentUser.id !== agentId && !isManager) return;
    const k = dateKey(year, month, day);
    // En mode présence : chercher la présence (__presence key)
    const leave = filterMode === "presence"
      ? (leaves[agentId]?.[k + "__presence"] || leaves[agentId]?.[k])
      : leaves[agentId]?.[k];
    if (!leave || !leave.leaveId) return;
    setContextMenu({ x: e.clientX, y: e.clientY, agentId, day, leave, leaveId: leave.leaveId, clickedDate: k });
  }

  function handleWeekCellRightClick(e, agentId, dateObj) {
    e.preventDefault(); e.stopPropagation();
    if (currentUser.id !== agentId && !isManager) return;
    const k = dKey(dateObj);
    const leave = filterMode === "presence"
      ? (leaves[agentId]?.[k + "__presence"] || leaves[agentId]?.[k])
      : leaves[agentId]?.[k];
    if (!leave || !leave.leaveId) return;
    setContextMenu({ x: e.clientX, y: e.clientY, agentId, leave, leaveId: leave.leaveId, clickedDate: k });
  }

  async function handleDeleteAll() {
    if (!contextMenu) return; const { leaveId } = contextMenu; setContextMenu(null);
    try { await apiFetch(`/leaves/${leaveId}`, token, { method: "DELETE" }); setRequests(prev => prev.filter(r => r.id !== leaveId)); await loadLeaves(leaveTypes, token, year, month); showNotif("Congé supprimé ✅"); }
    catch { showNotif("Erreur", "error"); }
  }

  async function handleDeleteDay() {
    if (!contextMenu) return; const { leaveId, clickedDate, leave, agentId } = contextMenu; setContextMenu(null);
    try {
      const start = leave.leaveStart, end = leave.leaveEnd, code = leave.leaveCode || leave.code;
      if (compareDates(start, clickedDate) < 0) await apiFetch("/leaves", token, { method: "POST", body: JSON.stringify({ leave_type_code: code, start_date: start, end_date: addDays(clickedDate, -1), agent_id: agentId }) });
      if (compareDates(clickedDate, end) < 0) await apiFetch("/leaves", token, { method: "POST", body: JSON.stringify({ leave_type_code: code, start_date: addDays(clickedDate, 1), end_date: end, agent_id: agentId }) });
      await apiFetch(`/leaves/${leaveId}`, token, { method: "DELETE" }); setRequests(prev => prev.filter(r => r.id !== leaveId));
      await loadLeaves(leaveTypes, token, year, month); showNotif("Jour supprimé ✅");
    } catch (e) { console.error(e); showNotif("Erreur", "error"); }
  }

  async function submitRequest(leaveType, reason, overrideModal) {
    const modal = overrideModal || requestModal;
    if (!modal || !leaveType) return;
    const { agentId, start, end } = modal; const agent = agents.find(a => a.id === agentId);
    if (isHolidayOnlyRange(start, end) && !isRttLeave(leaveType)) { showNotif("Sur un jour férié, seul un congé de type RTT peut être posé", "error"); return; }
    try {
      const data = await apiFetch("/leaves", token, { method: "POST", body: JSON.stringify({ leave_type_id: leaveType.id, leave_type_code: leaveType.code, start_date: start, end_date: end, reason: reason || null, agent_id: agentId }) });
      if (data.leave) {
        const agentCanPresence = agents.find(a => a.id === agentId)?.can_book_presence_sites;
        const isPont = (leaveType.code || "").toLowerCase().includes("pont") || (leaveType.label || "").toLowerCase().includes("pont");
        const autoApprove = (isManager && !isPont) || (agentCanPresence && isPresenceType(leaveType));
        if (autoApprove) {
          try {
            await apiFetch(`/leaves/${data.leave.id}`, token, { method: "PATCH", body: JSON.stringify({ status: "approved" }) });
          } catch (approveErr) {
            console.warn("Approve échoué (non bloquant):", approveErr);
          }
          showNotif(filterMode === "presence" ? "Présence enregistrée ✅" : "Congé sauvegardé ✅");
          if (!isPresenceType(leaveType)) replaceAstreinteIfAbsent(agentId, start, end);
        } else {
          setRequests(prev => [...prev, { id: data.leave.id, agentId, agentName: agent.name, agentAvatar: agent.avatar, agentTeam: agent.team, leaveType, start, end, reason: reason || null, status: "pending", createdAt: new Date().toISOString() }]);
          showNotif("Demande envoyée au manager !");
        }
        await loadLeaves(leaveTypes, token, year, month);
      }
    } catch (e) { console.error("submitRequest error:", e); showNotif(e.message || "Erreur sauvegarde", "error"); }
    setRequestModal(null);
  }

  async function approveRequest(reqId) {
    try {
      await apiFetch(`/leaves/${reqId}`, token, { method: "PATCH", body: JSON.stringify({ status: "approved" }) });
      setRequests(prev => prev.map(r => r.id === reqId ? { ...r, status: "approved" } : r));
      await loadLeaves(leaveTypes, token, year, month); showNotif("Demande approuvée ✅");
      const approved = requests.find(r => r.id === reqId);
      if (approved && !isPresenceCode(approved.leaveType?.code, approved.leaveType?.label)) replaceAstreinteIfAbsent(approved.agentId, approved.start, approved.end);
    } catch (e) { console.error("approveRequest error:", e); showNotif("Erreur: " + (e.message || "inconnue"), "error"); }
  }

  async function rejectRequest(reqId) {
    try {
      await apiFetch(`/leaves/${reqId}`, token, { method: "PATCH", body: JSON.stringify({ status: "rejected", comment: rejectComment || "" }) });
      setRequests(prev => prev.map(r => r.id === reqId ? { ...r, status: "rejected", comment: rejectComment } : r));
      await loadLeaves(leaveTypes, token, year, month); setRejectModal(null); showNotif("Demande refusée", "error");
    } catch (e) { console.error("rejectRequest error:", e); showNotif("Erreur: " + (e.message || "inconnue"), "error"); }
  }

  function isInSelection(agentId, day) {
    if (selectedAgent !== agentId || selectionStart === null || hoveredDay === null) return false;
    return day >= Math.min(selectionStart, hoveredDay) && day <= Math.max(selectionStart, hoveredDay);
  }

  function weekLabel() {
    const f = weekDays[0], l = weekDays[6];
    if (f.getMonth() === l.getMonth()) return `${f.getDate()} – ${l.getDate()} ${MONTHS_FR[f.getMonth()]} ${f.getFullYear()}`;
    return `${f.getDate()} ${MONTHS_FR[f.getMonth()]} – ${l.getDate()} ${MONTHS_FR[l.getMonth()]} ${f.getFullYear()}`;
  }

  const navItems = [
    { id: "planning",    icon: "📆", label: "Planning" },
    { id: "validations", icon: "✅", label: "Validations", badge: validationBadge },
    { id: "stats",       icon: "📊", label: "Bilan congés" },
    ...(isManager ? [{ id: "exceptional", icon: "🎯", label: "Congés except." }] : []),
    ...(isManager ? [{ id: "admin", icon: "⚙️", label: "Administration" }] : []),
  ];

  if (!dataLoaded) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--t151519)", fontFamily: "'Outfit',sans-serif", position: "relative", overflow: "hidden" }}>
      <style>{GLOBAL_STYLE}</style>
      <style>{`
        @keyframes gearCW  { from { transform: rotate(0deg);   } to { transform: rotate(360deg);  } }
        @keyframes gearCCW { from { transform: rotate(0deg);   } to { transform: rotate(-360deg); } }
        @keyframes gearMD  { from { transform: rotate(0deg);   } to { transform: rotate(360deg);  } }
        @keyframes fadeUp  { from { opacity:0; transform:translateY(18px); } to { opacity:1; transform:translateY(0); } }
        @keyframes loadBar { 0%{width:0%} 100%{width:100%} }
        @keyframes dotBounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-8px)} }
        @keyframes auroraL { 0%,100%{transform:translate(0,0) scale(1);} 50%{transform:translate(40px,-30px) scale(1.1);} }
        @keyframes auroraR { 0%,100%{transform:translate(0,0) scale(1);} 50%{transform:translate(-40px,30px) scale(1.15);} }
      `}</style>

      {/* Auroras */}
      {/* Grille */}

      <div style={{ textAlign: "center", position: "relative", zIndex: 10, animation: "fadeUp 0.7s ease both" }}>

        {/* Engrenages SVG */}
        <div style={{ position: "relative", width: 180, height: 160, margin: "0 auto 36px" }}>

          {/* Grand engrenage gauche */}
          <svg width="110" height="110" style={{ position: "absolute", top: 25, left: 0, animation: "gearCW 4s linear infinite", filter: "drop-shadow(0 0 12px rgba(99,102,241,0.5))" }} viewBox="0 0 100 100">
            <defs>
              <linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#818cf8" />
              </linearGradient>
            </defs>
            <path fill="url(#g1)" d="M43 5h14l2 10a33 33 0 0 1 8 3l9-5 10 10-5 9a33 33 0 0 1 3 8l10 2v14l-10 2a33 33 0 0 1-3 8l5 9-10 10-9-5a33 33 0 0 1-8 3l-2 10H43l-2-10a33 33 0 0 1-8-3l-9 5-10-10 5-9a33 33 0 0 1-3-8L6 57V43l10-2a33 33 0 0 1 3-8l-5-9 10-10 9 5a33 33 0 0 1 8-3z" opacity="0.95" />
            <circle cx="50" cy="50" r="16" fill="var(--t222226)" />
            <circle cx="50" cy="50" r="5" fill="url(#g1)" opacity="0.7" />
          </svg>

          {/* Petit engrenage droite-haut */}
          <svg width="72" height="72" style={{ position: "absolute", top: 0, right: 8, animation: "gearCCW 2.67s linear infinite", filter: "drop-shadow(0 0 8px rgba(6,182,212,0.5))" }} viewBox="0 0 100 100">
            <defs>
              <linearGradient id="g2" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#06b6d4" />
                <stop offset="100%" stopColor="#67e8f9" />
              </linearGradient>
            </defs>
            <path fill="url(#g2)" d="M43 5h14l2 10a33 33 0 0 1 8 3l9-5 10 10-5 9a33 33 0 0 1 3 8l10 2v14l-10 2a33 33 0 0 1-3 8l5 9-10 10-9-5a33 33 0 0 1-8 3l-2 10H43l-2-10a33 33 0 0 1-8-3l-9 5-10-10 5-9a33 33 0 0 1-3-8L6 57V43l10-2a33 33 0 0 1 3-8l-5-9 10-10 9 5a33 33 0 0 1 8-3z" opacity="0.9" />
            <circle cx="50" cy="50" r="16" fill="var(--t222226)" />
            <circle cx="50" cy="50" r="5" fill="url(#g2)" opacity="0.7" />
          </svg>

          {/* Engrenage mini droite-bas */}
          <svg width="52" height="52" style={{ position: "absolute", bottom: 0, right: 24, animation: "gearCW 1.78s linear infinite", filter: "drop-shadow(0 0 6px rgba(139,92,246,0.5))" }} viewBox="0 0 100 100">
            <defs>
              <linearGradient id="g3" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#8b5cf6" />
                <stop offset="100%" stopColor="#c4b5fd" />
              </linearGradient>
            </defs>
            <path fill="url(#g3)" d="M43 5h14l2 10a33 33 0 0 1 8 3l9-5 10 10-5 9a33 33 0 0 1 3 8l10 2v14l-10 2a33 33 0 0 1-3 8l5 9-10 10-9-5a33 33 0 0 1-8 3l-2 10H43l-2-10a33 33 0 0 1-8-3l-9 5-10-10 5-9a33 33 0 0 1-3-8L6 57V43l10-2a33 33 0 0 1 3-8l-5-9 10-10 9 5a33 33 0 0 1 8-3z" opacity="0.85" />
            <circle cx="50" cy="50" r="16" fill="var(--t222226)" />
            <circle cx="50" cy="50" r="5" fill="url(#g3)" opacity="0.7" />
          </svg>
        </div>

        {/* Titre */}
        <div style={{ color: "var(--tf8fafc)", fontSize: "20px", fontWeight: "700", marginBottom: 6, letterSpacing: "-0.3px", animation: "fadeUp 0.7s ease 0.15s both" }}>Chargement en cours</div>
        <div style={{ color: "rgba(148,163,184,0.7)", fontSize: "12px", marginBottom: 28, animation: "fadeUp 0.7s ease 0.25s both" }}>Veuillez patienter…</div>

        {/* Barre de progression */}
        <div style={{ width: 200, height: 3, background: "rgba(var(--ink),0.08)", borderRadius: 99, margin: "0 auto 20px", overflow: "hidden", animation: "fadeUp 0.7s ease 0.35s both" }}>
          <div style={{ height: "100%", background: "linear-gradient(90deg,#6366f1,#06b6d4)", borderRadius: 99, animation: "loadBar 2.5s cubic-bezier(0.4,0,0.2,1) infinite" }} />
        </div>

        {/* Points */}
        <div style={{ display: "flex", justifyContent: "center", gap: 6, animation: "fadeUp 0.7s ease 0.4s both" }}>
          {[0, 1, 2].map(i => (
            <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: i === 1 ? "#06b6d4" : "#6366f1", animation: `dotBounce 1.2s ease-in-out infinite`, animationDelay: `${i * 0.2}s` }} />
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ fontFamily: "'Outfit','Segoe UI',sans-serif", minHeight: "100vh", background: "var(--t151519)", display: "flex", position: "relative" }}
      onClick={() => { if (contextMenu) setContextMenu(null); if (astreinteContextMenu) setAstreinteContextMenu(null); if (presenceContextMenu) setPresenceContextMenu(null); if (showMonthPicker) setShowMonthPicker(false); if (alShowAgentDrop) setAlShowAgentDrop(false); if (statsPickerOpen) setStatsPickerOpen(false); if (statsAgentDropOpen) setStatsAgentDropOpen(false); if (astreinteDropdown) setAstreinteDropdown(null); if (astreinteEraseStart) { setAstreinteEraseStart(null); setAstreinteHovered(null); } }}>
      <style>{GLOBAL_STYLE}</style>
      <style>{`::-webkit-scrollbar-thumb{background:${filterMode === "presence" ? "#0d9488" : filterMode === "astreinte" ? "#f59e0b" : "#6366f1"}!important;border-radius:10px}::-webkit-scrollbar-thumb:hover{background:${filterMode === "presence" ? "#14b8a6" : filterMode === "astreinte" ? "#fbbf24" : "#818cf8"}!important}`}</style>
      {/* Tooltip portail — toujours au premier plan */}
      <PlanningTooltip />

      {/* ── Background ambiance ── */}

      {/* ── TOAST NOTIFICATION ── */}
      {notification && (
        <div style={{ position:"fixed", top:20, right:20, zIndex:9999, minWidth:260, maxWidth:340, animation:"toastIn 0.4s cubic-bezier(0.34,1.56,0.64,1)" }}>
          <div style={{
            background: notification.type === "error"
              ? "linear-gradient(135deg,rgba(127,29,29,0.97),rgba(153,27,27,0.97))"
              : "linear-gradient(135deg,rgba(6,78,59,0.97),rgba(4,120,87,0.97))",
            backdropFilter:"blur(20px)", WebkitBackdropFilter:"blur(20px)",
            border:`1px solid ${notification.type==="error" ? "rgba(239,68,68,0.3)" : "rgba(16,185,129,0.3)"}`,
            color:"#fff", padding:"14px 18px",
            borderRadius:"14px 14px 0 0", fontWeight:600, fontSize:13,
            boxShadow: notification.type==="error" ? "0 16px 40px rgba(239,68,68,0.25)" : "0 16px 40px rgba(16,185,129,0.25)",
            display:"flex", alignItems:"center", gap:12,
          }}>
            <div style={{
              width:32, height:32, borderRadius:10, flexShrink:0,
              background: notification.type==="error" ? "rgba(239,68,68,0.25)" : "rgba(16,185,129,0.25)",
              display:"flex", alignItems:"center", justifyContent:"center", fontSize:16,
            }}>
              {notification.type==="error" ? "⚠️" : "✓"}
            </div>
            <span style={{ flex:1, lineHeight:1.4, letterSpacing:"0.1px" }}>{notification.msg}</span>
          </div>
          <div style={{ height:3, background:"rgba(var(--ink),0.1)", borderRadius:"0 0 14px 14px", overflow:"hidden" }}>
            <div style={{ height:"100%", background: notification.type==="error" ? "rgba(248,113,113,0.9)" : "rgba(52,211,153,0.9)", animation:"progressDrain 3.5s linear forwards" }} />
          </div>
        </div>
      )}
      {contextMenu && <ContextMenu x={contextMenu.x} y={contextMenu.y} leave={contextMenu.leave} onDeleteDay={handleDeleteDay} onDeleteAll={handleDeleteAll} onClose={() => setContextMenu(null)} />}
      {astreinteContextMenu && (() => {
        const { x, y, aKey, teamName, rowId, rowType, dateKey: aDateKey, id } = astreinteContextMenu;
        const menuW = 230, menuH = 130;
        const safeX = Math.min(x, window.innerWidth - menuW - 8);
        const safeY = Math.min(y, window.innerHeight - menuH - 8);
        const aData = astreintes[aKey];
        const agentId = aData?.agent_id;
        const agent = agentId ? agents.find(a => a.id === agentId) : null;
        // Trouver toutes les clés consécutives assignées au même agent sur cette ligne
        const allKeys = Object.keys(astreintes)
          .filter(k => k.startsWith(`${teamName}|${rowType || rowId}|`) && astreintes[k]?.agent_id === agentId)
          .map(k => k.split("|")[2]).sort();
        const isMulti = allKeys.length > 1;
        return (
          <div onClick={e => e.stopPropagation()} className="context-menu"
            style={{ position: "fixed", top: safeY, left: safeX, zIndex: 99999, minWidth: menuW, overflow: "hidden" }}>
            <div className="context-menu-item">
              <span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: "#f59e0b", marginRight: 8 }} />
              {agent ? agent.name : "Astreinte"} — {aDateKey.split("-").reverse().join("/")}
            </div>
            <button onClick={e => { e.stopPropagation(); setAstreinteContextMenu(null); if (id) { deleteAstreinte(id, teamName, rowType || rowId, aDateKey); } else { setAstreintes(prev => { const n = { ...prev }; delete n[aKey]; return n; }); } }}
              style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "11px 16px", border: "none", background: "none", cursor: "pointer", fontSize: 13, color: "#d97706", fontWeight: 500 }}>
              ✂️ Supprimer ce jour seulement
            </button>
            {isMulti && (
              <button onClick={async e => {
                e.stopPropagation(); setAstreinteContextMenu(null);
                // Supprimer chaque jour individuellement pour éviter tout effet de bord cross-équipe
                const keysToDelete = Object.keys(astreintes)
                  .filter(k => k.startsWith(`${teamName}|${rowType || rowId}|`) && astreintes[k]?.agent_id === agentId);
                await Promise.all(keysToDelete.map(k => {
                  const dk = k.split("|")[2];
                  const entry = astreintes[k];
                  if (entry?.id) return deleteAstreinte(entry.id, teamName, rowType || rowId, dk);
                  setAstreintes(prev => { const n = { ...prev }; delete n[k]; return n; });
                }));
              }}
                style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "11px 16px", border: "none", borderTop: "1px solid rgba(var(--ink),0.06)", background: "none", cursor: "pointer", fontSize: 13, color: "#ef4444", fontWeight: 500 }}>
                🗑 Supprimer toute la période ({allKeys.length} jours)
              </button>
            )}
            <button onClick={e => { e.stopPropagation(); setAstreinteContextMenu(null); }}
              style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "9px 16px", border: "none", borderTop: "1px solid rgba(var(--ink),0.06)", background: "none", cursor: "pointer", fontSize: 13, color: "#475569" }}>
              ✕ Annuler
            </button>
          </div>
        );
      })()}

      {/* MENU CONTEXTUEL PRÉSENCE SITE */}
      {presenceContextMenu && (() => {
        const { x, y, agentId, dateKey: pDateKey, leaveId, label, color, leaveStart: pLeaveStart, leaveEnd: pLeaveEnd, leaveCode: pLeaveCode } = presenceContextMenu;
        const menuW = 240, menuH = 120;
        const safeX = Math.min(x, window.innerWidth - menuW - 8);
        const safeY = Math.min(y, window.innerHeight - menuH - 8);
        // Trouver tous les jours de présence consécutifs pour cet agent
        const allPresenceKeys = Object.keys(leaves[agentId] || {})
          .filter(k => k.endsWith("__presence") && leaves[agentId][k]?.leaveId === leaveId)
          .map(k => k.replace("__presence", "")).sort();
        const isMulti = allPresenceKeys.length > 1;
        return (
          <div onClick={e => e.stopPropagation()} className="context-menu"
            style={{ position: "fixed", top: safeY, left: safeX, zIndex: 99999, minWidth: menuW, overflow: "hidden" }}>
            <div className="context-menu-item">
              <span style={{ display: "inline-block", width: 10, height: 4, borderRadius: 2, background: color, marginRight: 8, verticalAlign: "middle" }} />
              🏢 {label} — {pDateKey.split("-").reverse().join("/")}
            </div>
            <button onClick={async e => {
              e.stopPropagation();
              setPresenceContextMenu(null);
              try {
                // Recréer la partie avant le jour supprimé
                if (pLeaveStart && compareDates(pLeaveStart, pDateKey) < 0) {
                  const r1 = await apiFetch("/leaves", token, { method: "POST", body: JSON.stringify({ leave_type_code: pLeaveCode, start_date: pLeaveStart, end_date: addDays(pDateKey, -1), agent_id: agentId }) });
                  if (r1.leave) await apiFetch(`/leaves/${r1.leave.id}`, token, { method: "PATCH", body: JSON.stringify({ status: "approved" }) }).catch(() => {});
                }
                // Recréer la partie après le jour supprimé
                if (pLeaveEnd && compareDates(pDateKey, pLeaveEnd) < 0) {
                  const r2 = await apiFetch("/leaves", token, { method: "POST", body: JSON.stringify({ leave_type_code: pLeaveCode, start_date: addDays(pDateKey, 1), end_date: pLeaveEnd, agent_id: agentId }) });
                  if (r2.leave) await apiFetch(`/leaves/${r2.leave.id}`, token, { method: "PATCH", body: JSON.stringify({ status: "approved" }) }).catch(() => {});
                }
                await apiFetch(`/leaves/${leaveId}`, token, { method: "DELETE" });
                loadLeaves(leaveTypes, token, year, month);
                showNotif("Jour supprimé ✅");
              } catch (err) { showNotif("Erreur", "error"); }
            }}
              style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "11px 16px", border: "none", background: "none", cursor: "pointer", fontSize: 13, color: "#d97706", fontWeight: 500 }}>
              ✂️ Supprimer ce jour seulement
            </button>
            {isMulti && (
              <button onClick={e => { e.stopPropagation(); setPresenceContextMenu(null); apiFetch(`/leaves/${leaveId}`, token, { method: "DELETE" }).then(() => loadLeaves(leaveTypes, token, year, month)).catch(() => {}); }}
                style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "11px 16px", border: "none", borderTop: "1px solid rgba(var(--ink),0.06)", background: "none", cursor: "pointer", fontSize: 13, color: "#ef4444", fontWeight: 500 }}>
                🗑 Supprimer toute la période ({allPresenceKeys.length} jours)
              </button>
            )}
            <button onClick={e => { e.stopPropagation(); setPresenceContextMenu(null); }}
              style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "9px 16px", border: "none", borderTop: "1px solid rgba(var(--ink),0.06)", background: "none", cursor: "pointer", fontSize: 13, color: "#475569" }}>
              ✕ Annuler
            </button>
          </div>
        );
      })()}

      {/* ══════════════════════════════════
           SIDEBAR — Luxury Glass Surface
      ══════════════════════════════════ */}
      <aside style={{
        width: 242, flexShrink: 0,
        background: "linear-gradient(180deg, rgba(var(--side1),0.96) 0%, rgba(var(--side2),0.93) 100%)",
        backdropFilter: "blur(40px)",
        WebkitBackdropFilter: "blur(40px)",
        borderRight: "1px solid rgba(var(--ink),0.065)",
        color: "#fff", display: "flex", flexDirection: "column",
        boxShadow: "6px 0 32px rgba(0,0,0,0.4), inset -1px 0 0 rgba(var(--ink),0.04)",
        position: "relative", zIndex: 20,
      }}>
        {/* Subtle inner glow top */}

        {/* ── LOGO ── */}
        <div style={{ padding: "22px 20px 18px", borderBottom: "1px solid rgba(var(--ink),0.06)", position:"relative" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize: 18, fontWeight: 800, color: "var(--tf8fafc)", letterSpacing: "-0.6px", fontFamily: "'Space Grotesk',sans-serif", lineHeight:1.1 }}>
                Quadient
              </div>
              <div style={{ fontSize: 10, color: "#475569", fontWeight: 500, marginTop: 3, letterSpacing:"0.2px" }}>
                Gestion des congés {new Date().getFullYear()}
              </div>
            </div>
          </div>
          {/* Live sync indicator */}
          <div style={{ display:"flex", alignItems:"center", gap:5, marginTop:10 }}>
            <div style={{ position:"relative", width:8, height:8, flexShrink:0 }}>
              <div style={{ width:8, height:8, borderRadius:"50%", background: lastSync ? "#10b981" : "var(--t4a4a4e)", position:"absolute" }} />
              {lastSync && <div style={{ width:8, height:8, borderRadius:"50%", background:"#10b981", position:"absolute", animation:"pulseRing 2s ease-out infinite" }} />}
            </div>
            <span style={{ fontSize: 10, color: lastSync ? "var(--tOk)" : "var(--t7f8cab)", fontWeight: 600, letterSpacing:"0.3px" }}>
              {lastSync ? `Sync · ${lastSync.toLocaleTimeString("fr-FR", { hour:"2-digit", minute:"2-digit", second:"2-digit" })}` : "En attente…"}
            </span>
          </div>
        </div>

        {/* ── USER CARD ── */}
        <div style={{ margin: "12px 10px 4px", padding: "12px 14px", borderRadius: 14, background: "rgba(var(--ink),0.035)", border: "1px solid rgba(var(--ink),0.07)", position:"relative", overflow:"hidden" }}>
          <div style={{ position:"absolute", top:0, left:0, right:0, bottom:0, background:"linear-gradient(135deg, rgba(99,102,241,0.04), transparent)", pointerEvents:"none", borderRadius:"inherit" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10, position:"relative" }}>
            {/* Avatar with ring */}
            <div style={{ position: "relative", flexShrink:0 }}>
              <div style={{
                width: 38, height: 38, borderRadius: "50%",
                background: teamGradient(currentUser.team),
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#fff", fontSize: 13, fontWeight: 700,
                boxShadow: "0 2px 10px rgba(0,0,0,0.4), 0 0 0 2px rgba(99,102,241,0.3)",
              }}>
                {currentUser.avatar_initials || getInitials(`${currentUser.first_name || ""} ${currentUser.last_name || ""}`)}
              </div>
              <div style={{ position:"absolute", bottom:1, right:1, width:9, height:9, borderRadius:"50%", background:"#10b981", border:"2px solid var(--t17171b)", boxShadow:"0 0 6px rgba(16,185,129,0.7)" }} />
            </div>
            <div style={{ flex:1, overflow:"hidden" }}>
              <div style={{ fontSize:12, fontWeight:700, color:"var(--tf1f5f9)", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", letterSpacing:"-0.2px" }}>
                {currentUser.first_name} {currentUser.last_name}
              </div>
              <div style={{
                display:"inline-flex", alignItems:"center", gap:4, marginTop:3,
                fontSize:10, fontWeight:700, letterSpacing:"0.2px",
                color: currentUser.role === "admin" ? "var(--tAccA)" : currentUser.role === "manager" ? "var(--tMgr)" : currentUser.role === "coordinator" ? "var(--tSky)" : "var(--tOk)",
              }}>
                {currentUser.role === "admin" ? "⬡ Admin" : currentUser.role === "manager" ? "⬡ Manager" : currentUser.role === "coordinator" ? "⬡ Coordinateur" : "⬡ Agent"}
              </div>
            </div>
          </div>
          {/* Logout */}
          <button onClick={onLogout} style={{
            width:"100%", padding:"7px 10px", background:"rgba(239,68,68,0)", borderRadius:9,
            border:"1px solid rgba(var(--ink),0.07)", color:"var(--t7f8cab)",
            fontSize:11, cursor:"pointer", fontWeight:600, transition:"all 0.22s ease",
            display:"flex", alignItems:"center", justifyContent:"center", gap:6, letterSpacing:"0.3px", position:"relative",
          }}
            onMouseEnter={e => { e.currentTarget.style.background="rgba(239,68,68,0.1)"; e.currentTarget.style.borderColor="rgba(239,68,68,0.28)"; e.currentTarget.style.color="var(--tRed2)"; }}
            onMouseLeave={e => { e.currentTarget.style.background="rgba(239,68,68,0)"; e.currentTarget.style.borderColor="rgba(var(--ink),0.07)"; e.currentTarget.style.color="var(--t7f8cab)"; }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            Déconnexion
          </button>
        </div>

        {/* ── NAV ── */}
        <nav style={{ padding: "10px 10px", flex: 1, display:"flex", flexDirection:"column", gap:2 }}>
          {navItems.map((item, i) => {
            const isActive = view === item.id;
            return (
              <button key={item.id}
                className={`nav-btn${isActive ? " nav-btn-active" : ""}`}
                onClick={() => {
                  setView(item.id);
                  if (item.id === "validations" && !isManager) {
                    const newSeen = myRequests.filter(r => r.status === "rejected").map(r => r.id);
                    setSeenRejected(newSeen);
                    localStorage.setItem(`seenRejected_${currentUser.id}`, JSON.stringify(newSeen));
                  }
                }}
                style={{
                  display:"flex", alignItems:"center", gap:10, width:"100%",
                  padding:"10px 14px", border:"none", borderRadius:11,
                  background: isActive ? "linear-gradient(135deg,rgba(99,102,241,0.18),rgba(6,182,212,0.1))" : "transparent",
                  color: isActive ? "var(--te0e7ff)" : "#64748b",
                  cursor:"pointer", fontSize:13, fontWeight: isActive ? 700 : 500,
                  letterSpacing:"0.15px",
                  animation: `navItemIn 0.4s cubic-bezier(0.34,1.56,0.64,1) ${i * 0.06}s both`,
                  outline:"none",
                }}>
                <span style={{ flexShrink:0, opacity: isActive ? 1 : 0.55, transition:"opacity 0.2s ease", display:"flex", alignItems:"center" }}>{NAV_ICONS[item.id]}</span>
                <span style={{ flex:1, textAlign:"left" }}>{item.label}</span>
                {item.badge > 0 && (
                  <span style={{
                    background:"linear-gradient(135deg,#ef4444,#f97316)",
                    color:"#fff", borderRadius:99, padding:"2px 8px",
                    fontSize:10, fontWeight:800, minWidth:20, textAlign:"center",
                    boxShadow:"0 2px 8px rgba(239,68,68,0.45)",
                    animation:"badgePulse 2s ease-in-out infinite",
                    flexShrink:0,
                  }}>{item.badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* ── LEGEND ── */}
        <div style={{ padding:"14px 14px 18px", borderTop:"1px solid rgba(var(--ink),0.06)" }}>
          <div style={{ fontSize:9, color: "var(--te2e8f0)", marginBottom:10, textTransform:"uppercase", letterSpacing:"1.4px", fontWeight:800 }}>Légende</div>
          {leaveTypes.filter(t => !isPresenceType(t) && !/^(½ cp|½ rtt|_cp|_rtt)$/i.test((t.code||"").trim()) && !/^(½ cp|½ rtt)$/i.test((t.label||"").trim())).map(t => (
            <div key={t.id} style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
              <div style={{ width:18, height:5, borderRadius:99, background:t.color, flexShrink:0, boxShadow:`0 0 8px ${t.color}60` }} />
              <span style={{ fontSize:11, color:"#64748b", letterSpacing:"0.1px" }}>{t.label}</span>
            </div>
          ))}
          {leaveTypes.filter(t => isPresenceType(t)).length > 0 && (
            <div style={{ marginTop:8, paddingTop:8, borderTop:"1px solid rgba(var(--ink),0.05)" }}>
              <div style={{ fontSize:9, color: "var(--te2e8f0)", marginBottom:7, textTransform:"uppercase", letterSpacing:"1.4px", fontWeight:800 }}>Présences</div>
              {sortLeaveTypes(leaveTypes.filter(t => isPresenceType(t))).map(t => (
                <div key={t.id} style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                  <div style={{ width:18, height:3, borderRadius:99, background:t.color, flexShrink:0, boxShadow:`0 0 6px ${t.color}60` }} />
                  <span style={{ fontSize:11, color:"#64748b" }}>{t.label}</span>
                </div>
              ))}
            </div>
          )}
          <div style={{ display:"flex", alignItems:"center", gap:8, marginTop:6 }}>
            <div style={{ width:20, height:16, borderRadius:4, border:"1.5px dashed var(--tAccA)", background:"rgba(245,158,11,0.18)", color:"var(--tAccA)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 11h18" /></svg>
            </div>
            <span style={{ fontSize:11, color:"#64748b" }}>Jour férié</span>
          </div>
        </div>
      </aside>

      {/* ══════════════════════════════════
           MAIN CONTENT AREA
      ══════════════════════════════════ */}
      <main id="main-scroll" style={{ flex:1, overflow:"auto", background: "var(--t18181b)" }}>

        {/* ── BANDEAU ANNONCE ── */}
        {announcement && (() => {
          const ls = {
            info: { bg: "linear-gradient(135deg,#1d4ed8,#2563eb)", border: "#3b82f6", icon: "ℹ️" },
            warning: { bg: "linear-gradient(135deg,#92400e,#b45309)", border: "#f59e0b", icon: "⚠️" },
            urgent: { bg: "linear-gradient(135deg,#991b1b,#dc2626)", border: "#ef4444", icon: "🚨" },
          }[announcement.level] || { bg: "linear-gradient(135deg,#1d4ed8,#2563eb)", border: "#3b82f6", icon: "ℹ️" };
          return (
            <div style={{ background: ls.bg, borderBottom: `2px solid ${ls.border}`, padding: "10px 24px", display: "flex", alignItems: "center", gap: 12, boxShadow: `0 4px 20px ${ls.border}40` }}>
              <span style={{ fontSize: 18, flexShrink: 0 }}>{ls.icon}</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: "#fff", flex: 1, lineHeight: 1.4 }}>{announcement.message}</span>
              {announcement.author_name && <span style={{ fontSize: 11, color: "rgba(var(--ink),0.6)", flexShrink: 0 }}>— {announcement.author_name}</span>}
              {isManager && <button onClick={handleDeleteAnnouncement} style={{ background: "rgba(var(--ink),0.15)", border: "1px solid rgba(var(--ink),0.2)", borderRadius: 6, color: "#fff", cursor: "pointer", fontSize: 12, padding: "3px 8px", flexShrink: 0, transition: "all 0.15s" }}
                onMouseEnter={e => e.currentTarget.style.background = "rgba(var(--ink),0.25)"}
                onMouseLeave={e => e.currentTarget.style.background = "rgba(var(--ink),0.15)"}>✕</button>}
            </div>
          );
        })()}

        {/* ══════════════════════════════════
             TOPBAR — Glass frosted header
        ══════════════════════════════════ */}
        <div style={{
          background: "rgba(var(--panel,21,21,25),0.75)",
          backdropFilter: "blur(28px)",
          WebkitBackdropFilter: "blur(28px)",
          borderBottom: "1px solid rgba(var(--ink),0.065)",
          padding: "0 28px",
          display: "flex", alignItems: "center", gap: 14,
          height: 56, position: "sticky", top: 0, zIndex: 30,
          boxShadow: "0 1px 0 rgba(var(--ink),0.03), 0 4px 24px rgba(0,0,0,0.25)",
        }}>
          {isManager && <button type="button" onClick={handleExportExcel} disabled={exporting} title={`Exporter toute l'année ${year} en Excel (version de secours)`}
            style={{ order: 2, marginLeft: 8, height: 36, padding: "0 14px", display: "inline-flex", alignItems: "center", gap: 7, borderRadius: 99, border: "1px solid rgba(var(--ink),0.28)", background: "rgba(var(--ink),0.05)", color: "inherit", cursor: exporting ? "wait" : "pointer", fontSize: 12, fontWeight: 600, whiteSpace: "nowrap", opacity: exporting ? 0.6 : 1 }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12M7 10l5 5 5-5M4 20h16" /></svg>
            {exporting ? "Export…" : "Excel"}
          </button>}
          <ThemeToggle />
          {/* View title + icon */}
          <div style={{ display:"flex", alignItems:"center", gap:10, flex:1 }}>
            <span style={{ display: "flex", alignItems: "center", flexShrink: 0, color: "var(--te2e8f0)" }}>{NAV_ICONS[view]}</span>
            <div>
              <h1 style={{ margin:0, fontSize:15, fontWeight:800, color:"var(--tf1f5f9)", letterSpacing:"-0.3px", fontFamily:"'Space Grotesk',sans-serif", lineHeight:1.1 }}>
                {view === "planning" ? "Planning" : view === "validations" ? "Validations" : view === "stats" ? "Bilan congés" : view === "exceptional" ? "Congés exceptionnels" : "Administration"}
              </h1>
              {view === "validations" && (
                <div style={{ fontSize:11, color: canValidateRequests ? (pendingRequests.length > 0 ? "var(--tAccA)" : "var(--t7f8cab)") : "var(--t7f8cab)", fontWeight:500, marginTop:1 }}>
                  {canValidateRequests ? `${pendingRequests.length} demande${pendingRequests.length !== 1 ? "s" : ""} en attente` : `${myRequests.length} demande${myRequests.length !== 1 ? "s" : ""}`}
                </div>
              )}
            </div>
          </div>
          {/* Breadcrumb dots */}
          <div style={{ display:"flex", alignItems:"center", gap:5 }}>
            {["planning","validations","stats",...(isManager?["admin"]:[])]
              .map(v => (
              <div key={v} style={{
                width: view===v ? 20 : 5, height:5, borderRadius:99,
                background: view===v ? "linear-gradient(90deg,#6366f1,#06b6d4)" : "rgba(var(--ink),0.12)",
                transition:"all 0.35s cubic-bezier(0.34,1.56,0.64,1)",
                boxShadow: view===v ? "0 0 8px rgba(99,102,241,0.5)" : "none",
              }} />
            ))}
          </div>
        </div>

        {view === "exceptional" && isManager && (
          <CongesExceptionnelsView
            agents={agents} leaves={leaves} leaveTypes={leaveTypes}
            requests={requests} token={token}
            onDelete={async (leaveId) => {
              await apiFetch(`/leaves/${leaveId}`, token, { method: "DELETE" });
              await loadLeaves(leaveTypes, token, year, month);
              setRequests(prev => prev.filter(r => r.id !== leaveId));
              showNotif("Congé supprimé ✅");
            }}
          />
        )}
        {view === "admin" && isManager && <AdminPanel canEditAdmins={isAdmin} agents={agents} teams={teams} leaveTypes={leaveTypes} token={token} showNotif={showNotif}
          announcement={announcement} announceLevel={announceLevel} setAnnounceLevel={setAnnounceLevel}
          announceMsg={announceMsg} setAnnounceMsg={setAnnounceMsg}
          showAnnounceForm={showAnnounceForm} setShowAnnounceForm={setShowAnnounceForm}
          handlePostAnnouncement={handlePostAnnouncement} handleDeleteAnnouncement={handleDeleteAnnouncement}
          cssSubTeams={cssSubTeams} setCssSubTeams={setCssSubTeams}
          onAgentAdded={a => setAgents(prev => [...prev, a])}
          onAgentUpdated={(id, data) => setAgents(prev => prev.map(a => a.id === id ? { ...a, ...(data.name ? { name: data.name, avatar: getInitials(data.name) } : {}), email: data.email || a.email, team: data.team !== undefined ? data.team : a.team, role: data.role || a.role, can_book_presence_sites: data.can_book_presence_sites !== undefined ? data.can_book_presence_sites : a.can_book_presence_sites, sub_team: data.sub_team !== undefined ? data.sub_team : a.sub_team, is_active: data.is_active !== undefined ? data.is_active : a.is_active } : a))}
          onAgentDeleted={id => setAgents(prev => prev.filter(a => a.id !== id))}
          onTeamAdded={t => setTeams(prev => [...prev, t])}
          onTeamDeleted={id => setTeams(prev => prev.filter(t => t.id !== id))}
          onTeamSlotChanged={(id, slot) => setTeams(prev => prev.map(t => t.id === id ? { ...t, astreinte_slot: slot } : (slot && t.astreinte_slot === slot ? { ...t, astreinte_slot: null } : t)))}
          onTeamRenamed={(id, newName) => {
            const oldName = teams.find(t => t.id === id)?.name;
            setTeams(prev => prev.map(t => t.id === id ? { ...t, name: newName } : t));
            if (oldName) {
              setAgents(prev => prev.map(a => a.team === oldName ? { ...a, team: newName } : a));
              saveTeamsOrder(teamsOrder.map(n => n === oldName ? newName : n));
            }
          }}
          onLeaveTypeAdded={lt => setLeaveTypes(prev => [...prev, lt])}
          onLeaveTypeUpdated={(id, data) => setLeaveTypes(prev => prev.map(lt => lt.id === id ? { ...lt, ...data } : lt))}
          onLeaveTypeDeleted={id => setLeaveTypes(prev => prev.filter(lt => lt.id !== id))}
        />}

        {view === "planning" && (
          <div style={{ padding: 24, animation: "viewFadeIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)" }}>
            {/* ── Mode indicator strip ── */}
            <div style={{
              height: 2, borderRadius: 4, marginBottom: 16,
              background: filterMode === "presence" ? "linear-gradient(90deg,#0d9488,#14b8a6,#0d9488)"
                : filterMode === "astreinte" ? "linear-gradient(90deg,#f59e0b,#fbbf24,#f59e0b)"
                : "linear-gradient(90deg,#6366f1,#818cf8,#06b6d4,#6366f1)",
              backgroundSize: "200% 100%",
              animation: "shimmer 4s linear infinite",
              boxShadow: filterMode === "presence" ? "0 0 10px rgba(13,148,136,0.45)"
                : filterMode === "astreinte" ? "0 0 10px rgba(245,158,11,0.45)"
                : "0 0 10px rgba(99,102,241,0.45)",
            }} />
            {/* ── Controls bar ── */}
            <div style={{
              background: TAB_PANEL_BG,
              border: "1px solid rgba(var(--ink),0.08)",
              borderRadius: 16, padding: "14px 18px", marginBottom: 14,
              boxShadow: "0 14px 44px rgba(0,0,0,0.38), 0 1px 0 rgba(var(--ink),0.05) inset",
            }}>
              {/* ========== ONGLETS (intercalaires) ========== */}
              <div role="tablist" style={{ display: 'flex', alignItems: 'flex-end', gap: 3, margin: '-14px -18px 18px', padding: '12px 18px 0', background: 'linear-gradient(180deg,var(--t212125) 0%,var(--t1c1c20) 100%)', borderRadius: '15px 15px 0 0', borderBottom: '1px solid rgba(var(--ink),0.08)', position: 'relative' }}>
                {[
                  { mode: 'all', label: 'Planning', color: '#A9CCEC', color2: '#3F76AE', dark: 'var(--tC5DDF3)',
                    icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg> },
                  { mode: 'astreinte', label: 'Astreintes', color: '#f59e0b', color2: '#fbbf24', dark: 'var(--tAccA)', icon: <AstreinteIcon size={16} /> },
                ].map(tab => {
                  const isActive = filterMode === tab.mode;
                  const isHover = !isActive && hoverTab === tab.mode;
                  const R = 12; // rayon des raccords courbes entre l'onglet actif et le panneau
                  return (
                    <div key={tab.mode} style={{ position: 'relative', zIndex: isActive ? 3 : 1, marginBottom: isActive ? -1 : 0 }}>
                      {isActive && (
                        <>
                          <span aria-hidden="true" style={{ position: 'absolute', bottom: 0, left: -R, width: R, height: R, background: `radial-gradient(circle at 0 0, transparent ${R - 0.5}px, ${TAB_PANEL_BG} ${R}px)`, pointerEvents: 'none' }} />
                          <span aria-hidden="true" style={{ position: 'absolute', bottom: 0, right: -R, width: R, height: R, background: `radial-gradient(circle at 100% 0, transparent ${R - 0.5}px, ${TAB_PANEL_BG} ${R}px)`, pointerEvents: 'none' }} />
                        </>
                      )}
                      <button
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setFilterMode(tab.mode)}
                        onMouseEnter={() => setHoverTab(tab.mode)}
                        onMouseLeave={() => setHoverTab(null)}
                        style={{
                          position: 'relative', display: 'flex', alignItems: 'center', gap: 10,
                          cursor: 'pointer', fontFamily: "'Outfit', sans-serif", letterSpacing: '0.15px',
                          transition: 'background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease',
                          ...(isActive ? {
                            padding: '14px 26px', border: 'none', borderRadius: '14px 14px 0 0',
                            background: TAB_PANEL_BG, color: tab.dark, fontSize: 13.5, fontWeight: 700,
                            boxShadow: '0 -10px 22px -12px rgba(0,0,0,0.75)',
                          } : {
                            padding: '9px 22px', border: '1px solid rgba(var(--ink),0.07)', borderBottom: 'none', borderRadius: '12px 12px 0 0',
                            background: isHover ? 'rgba(var(--ink),0.10)' : 'linear-gradient(180deg,rgba(var(--ink),0.06),rgba(var(--ink),0.025))',
                            color: isHover ? tab.dark : '#7b859d', fontSize: 13, fontWeight: 600,
                            boxShadow: isHover ? `inset 0 2px 0 ${tab.color}88` : 'none',
                          }),
                        }}
                      >
                        {isActive && <span aria-hidden="true" style={{ position: 'absolute', top: 0, left: 16, right: 16, height: 3, borderRadius: '0 0 4px 4px', background: `linear-gradient(90deg,${tab.color},${tab.color2})`, boxShadow: `0 2px 10px ${tab.color}66` }} />}
                        <span style={{
                          width: 26, height: 26, borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                          transition: 'all 0.25s ease',
                          ...(isActive
                            ? { background: `linear-gradient(135deg,${tab.color},${tab.color2})`, color: '#fff', boxShadow: `0 3px 10px ${tab.color}55, inset 0 1px 0 rgba(var(--ink),0.35)` }
                            : isHover ? { background: `${tab.color}22`, color: tab.color } : { background: 'rgba(var(--ink),0.07)', color: 'var(--t8493b0)' }),
                        }}>{tab.icon}</span>
                        <span>{tab.label}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
              {/* Ligne 1 */}
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                {/* Toggle Mois/Semaine */}
                <div style={{ display: "flex", background: "var(--t242428)", borderRadius: 10, padding: 3, gap: 2 }}>
                  {[{ v: "month", l: "Mois" }, { v: "week", l: "Semaine" }].map(({ v, l }) => (
                    <button key={v} onClick={() => setPlanView(v)} style={{ padding: "5px 13px", borderRadius: 8, border: "none", background: planView === v ? "var(--t36363a)" : "transparent", color: planView === v ? "var(--tc7d0e2)" : "var(--t7f8cab)", cursor: "pointer", fontSize: 12, fontWeight: planView === v ? 700 : 500, boxShadow: planView === v ? "0 1px 6px rgba(0,0,0,0.1)" : "none", transition: "all 0.18s" }}>{l}</button>
                  ))}
                </div>
                {/* Navigation date */}
                <div style={{ display: "flex", alignItems: "center", gap: 2, position: "relative" }}>
                  <button onClick={() => { if (planView === "month") { if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1); } else { const d = new Date(weekAnchor); d.setDate(d.getDate() - 7); setWeekAnchor(d); setYear(d.getFullYear()); setMonth(d.getMonth()); } }} style={{ background: "var(--t242428)", border: "1px solid rgba(var(--ink),0.09)", borderRadius: 7, cursor: "pointer", padding: "2px 8px", fontSize: 13, color: "#64748b", lineHeight: 1, transition: "all 0.15s" }} onMouseEnter={e => { const c = filterMode === "presence" ? "#0d9488" : filterMode === "astreinte" ? "#f59e0b" : "#3F76AE"; e.currentTarget.style.background = filterMode === "presence" ? "rgba(20,184,166,0.14)" : filterMode === "astreinte" ? "rgba(245,158,11,0.12)" : "rgba(63,118,174,0.18)"; e.currentTarget.style.color = c; e.currentTarget.style.borderColor = c; }} onMouseLeave={e => { e.currentTarget.style.background = "var(--t242428)"; e.currentTarget.style.color = "#64748b"; e.currentTarget.style.borderColor = "rgba(var(--ink),0.09)"; }}>‹</button>
                  <button onClick={() => setShowMonthPicker(p => !p)} style={{ background: "var(--t36363a)", border: `2px solid ${filterMode === "presence" ? "#0d9488" : filterMode === "astreinte" ? "#f59e0b" : "#3F76AE"}`, cursor: "pointer", padding: "5px 12px", fontSize: 13, fontWeight: 700, color: filterMode === "presence" ? "var(--tAccP)" : filterMode === "astreinte" ? "var(--tAccA)" : "var(--tA9CCEC)", minWidth: planView === "month" ? 130 : 180, textAlign: "center", borderRadius: 8, transition: "all 0.15s", boxShadow: filterMode === "presence" ? "0 1px 6px rgba(13,148,136,0.2)" : filterMode === "astreinte" ? "0 1px 6px rgba(245,158,11,0.2)" : "0 1px 6px rgba(63,118,174,0.2)" }}
                    onMouseEnter={e => { e.currentTarget.style.background = filterMode === "presence" ? "rgba(20,184,166,0.14)" : filterMode === "astreinte" ? "rgba(245,158,11,0.12)" : "rgba(63,118,174,0.18)"; }} onMouseLeave={e => { e.currentTarget.style.background = "var(--t36363a)"; }}>
                    {planView === "month" ? `${MONTHS_FR[month]} ${year}` : weekLabel()} <span style={{ fontSize: 9, color: "var(--t94a3b8)" }}>▾</span>
                  </button>
                  <button onClick={() => { if (planView === "month") { if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1); } else { const d = new Date(weekAnchor); d.setDate(d.getDate() + 7); setWeekAnchor(d); setYear(d.getFullYear()); setMonth(d.getMonth()); } }} style={{ background: "var(--t242428)", border: "1px solid rgba(var(--ink),0.09)", borderRadius: 7, cursor: "pointer", padding: "2px 8px", fontSize: 13, color: "#64748b", lineHeight: 1, transition: "all 0.15s" }} onMouseEnter={e => { const c = filterMode === "presence" ? "#0d9488" : filterMode === "astreinte" ? "#f59e0b" : "#3F76AE"; e.currentTarget.style.background = filterMode === "presence" ? "rgba(20,184,166,0.14)" : filterMode === "astreinte" ? "rgba(245,158,11,0.12)" : "rgba(63,118,174,0.18)"; e.currentTarget.style.color = c; e.currentTarget.style.borderColor = c; }} onMouseLeave={e => { e.currentTarget.style.background = "var(--t242428)"; e.currentTarget.style.color = "#64748b"; e.currentTarget.style.borderColor = "rgba(var(--ink),0.09)"; }}>›</button>
                  {showMonthPicker && (
                    <div style={{ position: "absolute", top: "calc(100% + 6px)", left: "50%", transform: "translateX(-50%)", ...POPUP_SURFACE, borderRadius: 14, zIndex: 9999, padding: 12, width: 250, animation: "slideIn 0.18s cubic-bezier(0.34,1.56,0.64,1)" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, paddingBottom: 8, borderBottom: "1px solid rgba(var(--ink),0.08)" }}>
                        <button onClick={() => setYear(y => y - 1)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 16, color: "var(--t94a3b8)", padding: "0 6px" }}>‹</button>
                        <span style={{ fontWeight: 700, fontSize: 13, color: "var(--te2e8f0)" }}>{year}</span>
                        <button onClick={() => setYear(y => y + 1)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 16, color: "var(--t94a3b8)", padding: "0 6px" }}>›</button>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 4 }}>
                        {MONTHS_FR.map((m_label, m_idx) => {
                          const isCurrent = m_idx === month;
                          const isNow = m_idx === now.getMonth() && year === now.getFullYear();
                          return (
                            <button key={m_idx} onClick={() => { setMonth(m_idx); setShowMonthPicker(false); }} style={{
                              padding: "7px 4px", borderRadius: 8, border: "none",
                              background: isCurrent ? "linear-gradient(135deg,#3F76AE,var(--t5a92c8))" : isNow ? "rgba(63,118,174,0.2)" : "transparent",
                              color: isCurrent ? "#fff" : isNow ? "var(--tA9CCEC)" : "#4a5878",
                              cursor: "pointer", fontSize: 11, fontWeight: isCurrent || isNow ? 700 : 400,
                              transition: "background 0.1s"
                            }}
                              onMouseEnter={e => { if (!isCurrent) e.target.style.background = "rgba(var(--ink),0.08)"; }}
                              onMouseLeave={e => { if (!isCurrent) e.target.style.background = isNow ? "rgba(63,118,174,0.2)" : "transparent"; }}>
                              {m_label.slice(0, 3)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
                <button onClick={() => { setYear(now.getFullYear()); setMonth(now.getMonth()); setWeekAnchor(new Date(now.getFullYear(), now.getMonth(), now.getDate())); }} style={{ padding: "2px 10px", borderRadius: 7, border: `1.5px solid ${filterMode === "presence" ? "#0d9488" : filterMode === "astreinte" ? "#f59e0b" : "#3F76AE"}`, background: filterMode === "presence" ? "rgba(20,184,166,0.14)" : filterMode === "astreinte" ? "rgba(245,158,11,0.12)" : "rgba(63,118,174,0.18)", cursor: "pointer", fontSize: 11, fontWeight: 600, color: filterMode === "presence" ? "var(--tAccP)" : filterMode === "astreinte" ? "var(--tAccA)" : "var(--tA9CCEC)", transition: "all 0.15s" }} onMouseEnter={e => { const c = filterMode === "presence" ? "#0d9488" : filterMode === "astreinte" ? "#f59e0b" : "#3F76AE"; e.currentTarget.style.background = c; e.currentTarget.style.color = "#fff"; }} onMouseLeave={e => { const bg = filterMode === "presence" ? "rgba(20,184,166,0.14)" : filterMode === "astreinte" ? "rgba(245,158,11,0.12)" : "rgba(63,118,174,0.18)"; const c = filterMode === "presence" ? "#0d9488" : filterMode === "astreinte" ? "#d97706" : "#3F76AE"; e.currentTarget.style.background = bg; e.currentTarget.style.color = c; }}>Aujourd'hui</button>

                {isManager && filterMode !== "astreinte" && (
                <SitePainter agents={agents} leaveTypes={leaveTypes} token={token} onSaved={async ({ failed, skipped }) => {
                  await loadLeaves(leaveTypes, token, year, month);
                  if (failed.length) showNotif(`Échec pour : ${failed.join(", ")}`, "error");
                  else showNotif(`Planning mis à jour${skipped ? ` (${skipped} jour(s) au statut conservé)` : ""}`);
                }} />
              )}

              {/* Filtres équipe - masqués en mode astreinte */}
                {filterMode !== "astreinte" && filterMode === "all" && (
                  <button onClick={() => {
                    const defaultAgent = isManager ? null : currentUser.id;
                    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
                    const defaultLT = isManager ? leaveTypes.filter(t => !isPresenceType(t))[0] : leaveTypes.find(t => AGENT_ALLOWED_CODES.includes(t.code) && !isPresenceType(t));
                    setAddLeaveForm({ agentId: defaultAgent, startDate: today, endDate: today, leaveTypeId: defaultLT?.id || null, reason: "" });
                    setAddLeaveModal(true);
                  }} className="btn-conge-expand" title="Demander un congé">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /><line x1="12" y1="14" x2="12" y2="18" /><line x1="10" y1="16" x2="14" y2="16" /></svg>
                    <span className="btn-label">Demander un congé</span>
                  </button>
                )}
              </div>
              {filterMode === "astreinte" && <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, paddingTop: 8, borderTop: "1px solid rgba(var(--ink),0.09)", flexWrap: "wrap" }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: "#64748b" }}>Filtrer :</span>
                {[{ key: "all", label: "Tous" }, ...astreinteTeams.map(t => ({ key: t.key, label: t.name, color: teamPalette(t.name).accent }))].map(f => {
                  const on = astreinteFilter === f.key;
                  const acc = f.color || "#f59e0b";
                  return (
                    <button key={f.key} onClick={() => setAstreinteFilter(f.key)} style={{
                      padding: "4px 12px", borderRadius: 99, border: "1.5px solid", fontSize: 11, cursor: "pointer", fontWeight: on ? 700 : 500,
                      background: on ? `linear-gradient(135deg,${acc},${mixVar(acc, "var(--t36363a)", 0.22)})` : "rgba(var(--ink),0.04)",
                      color: on ? "#fff" : "var(--t9aa6bd)", borderColor: on ? acc : "rgba(var(--ink),0.10)",
                      boxShadow: on ? `0 4px 14px ${acc}55` : "none", transition: "all 0.18s cubic-bezier(0.34,1.56,0.64,1)",
                    }}
                      onMouseEnter={e => { if (!on) { e.currentTarget.style.borderColor = "rgba(var(--ink),0.24)"; e.currentTarget.style.background = "rgba(var(--ink),0.08)"; e.currentTarget.style.color = "var(--te6ebf5)"; } }}
                      onMouseLeave={e => { if (!on) { e.currentTarget.style.borderColor = "rgba(var(--ink),0.10)"; e.currentTarget.style.background = "rgba(var(--ink),0.04)"; e.currentTarget.style.color = "var(--t9aa6bd)"; } }}
                    >{f.label}</button>
                  );
                })}
              </div>}
              {filterMode !== "astreinte" && <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, paddingTop: 8, borderTop: "1px solid rgba(var(--ink),0.09)", flexWrap: "wrap" }}>
                {filterMode === "presence" && !(isManager || isCoordinator || agents.find(a => a.id === currentUser.id)?.can_book_presence_sites) && (
                  <span style={{ fontSize: 11, color: "var(--t94a3b8)" }}>🔒 Consultation uniquement</span>
                )}
                {(filterMode === "presence" || filterMode === "all") && <span style={{ fontSize: 10, fontWeight: 700, color: "var(--t7f8cab)", textTransform: "uppercase", letterSpacing: "0.8px" }}>Filtrer</span>}
                <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                  {allTeams.map(t => {
                    const on = filterTeam === t;
                    const acc = t === "Tous" ? "#3F76AE" : teamPalette(t).accent;
                    return (
                      <button key={t} onClick={() => setFilterTeam(t)} style={{
                        padding: "5px 14px", borderRadius: 99, border: "1.5px solid",
                        fontSize: 12, cursor: "pointer", fontWeight: on ? 700 : 500,
                        background: on ? `linear-gradient(135deg,${acc},${mixVar(acc, "var(--t36363a)", 0.22)})` : "rgba(var(--ink),0.04)",
                        color: on ? "#fff" : "var(--t9aa6bd)",
                        borderColor: on ? acc : "rgba(var(--ink),0.10)",
                        boxShadow: on ? `0 4px 14px ${acc}55` : "none",
                        transition: "all 0.18s cubic-bezier(0.34,1.56,0.64,1)",
                      }}
                        onMouseEnter={e => { if (!on) { e.currentTarget.style.borderColor = "rgba(var(--ink),0.24)"; e.currentTarget.style.background = "rgba(var(--ink),0.08)"; e.currentTarget.style.color = "var(--te6ebf5)"; } }}
                        onMouseLeave={e => { if (!on) { e.currentTarget.style.borderColor = "rgba(var(--ink),0.10)"; e.currentTarget.style.background = "rgba(var(--ink),0.04)"; e.currentTarget.style.color = "var(--t9aa6bd)"; } }}
                      >{t}</button>
                    );
                  })}
                  {!isAdmin && (
                    <button onClick={() => setFilterTeam(`agent-${currentUser.id}`)} style={{
                      padding: "5px 13px", borderRadius: 99, border: "1.5px solid",
                      fontSize: 12, cursor: "pointer",
                      fontWeight: filterTeam === `agent-${currentUser.id}` ? 700 : 500,
                      background: filterTeam === `agent-${currentUser.id}` ? "linear-gradient(135deg,#6366f1,#818cf8)" : "rgba(var(--ink),0.04)",
                      color: filterTeam === `agent-${currentUser.id}` ? "#fff" : "var(--t9aa6bd)",
                      borderColor: filterTeam === `agent-${currentUser.id}` ? "#6366f1" : "rgba(var(--ink),0.09)",
                      boxShadow: filterTeam === `agent-${currentUser.id}` ? "0 2px 10px rgba(99,102,241,0.35)" : "none",
                      transition: "all 0.18s cubic-bezier(0.34,1.56,0.64,1)",
                    }}>👤 Moi</button>
                  )}
                </div>
              </div>}
            </div>

            {/* BANDE ABSENTS DU JOUR */}
            {filterMode === "all" && (() => {
              const todayKey = dateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
              const absentAgents = agents.filter(a => {
                if (a.role === "admin") return false;
                const aLeaves = leaves[a.id] || {};
                const l = aLeaves[todayKey];
                if (!l) return false;
                if (Array.isArray(l)) return l.some(x => x.status !== "rejected" && !isPresenceCode(x.leaveType, x.leaveLabel));
                return l.status !== "rejected" && !isPresenceCode(l.leaveType, l.leaveLabel);
              });
              if (absentAgents.length === 0) return null;
              return (
                <div style={{ display: "flex", alignItems: "center", gap: 8, background: "linear-gradient(135deg,rgba(239,68,68,0.16),rgba(239,68,68,0.05))", border: "1px solid rgba(239,68,68,0.38)", borderRadius: 12, padding: "8px 14px", marginBottom: 12, boxShadow: "0 2px 8px rgba(239,68,68,0.08)", flexWrap: "wrap" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                    <span style={{ fontSize: 14 }}>🚫</span>
                    <span style={{ fontSize: 11, fontWeight: 800, color: "var(--tRed)", whiteSpace: "nowrap", letterSpacing: "0.2px" }}>Absents aujourd'hui</span>
                    <span style={{ background: "#ef4444", color: "#fff", fontSize: 10, fontWeight: 800, padding: "1px 7px", borderRadius: 99, boxShadow: "0 2px 6px rgba(239,68,68,0.3)" }}>{absentAgents.length}</span>
                  </span>
                  <div style={{ width: 1, height: 16, background: "rgba(239,68,68,0.14)", flexShrink: 0 }} />
                  {absentAgents.map(a => {
                    const l = (leaves[a.id] || {})[todayKey];
                    const leaveArr = Array.isArray(l) ? l : (l ? [l] : []);
                    const leave = leaveArr.find(x => x.status !== "rejected");
                    return (
                      <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 5, background: "rgba(var(--ink),0.06)", border: "1px solid rgba(239,68,68,0.38)", borderRadius: 99, padding: "3px 10px 3px 4px", boxShadow: "0 1px 3px rgba(239,68,68,0.1)" }}>
                        <div style={{ width: 20, height: 20, borderRadius: "50%", background: teamGradient(a.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 7, fontWeight: 700, flexShrink: 0 }}>{a.avatar}</div>
                        <span style={{ fontSize: 11, fontWeight: 700, color: "var(--tc7d0e2)" }}>{a.name.split(" ")[0]}</span>
                        {leave?.label && <span style={{ fontSize: 10, color: `color-mix(in srgb, ${leave.color || "#64748b"} 62%, var(--team-text-mix))`, fontWeight: 600, background: (leave.color || "#64748b") + "22", padding: "0 5px", borderRadius: 99 }}>{leaveAbbr(leave.label)}</span>}
                      </div>
                    );
                  })}
                </div>
              );
            })()}

            {/* VUE SEMAINE ASTREINTE */}
            {planView === "week" && filterMode === "astreinte" && (() => {
              function AstreinteWeekRow({ teamName, rowId, rowLabel, fridayOnly, weekly, color, bg, border, textColor, teamAgentsList }) {
                return (
                  <tr style={{ borderBottom: "1px solid rgba(var(--ink),0.09)", height: 52, animation: "cascadeIn 0.5s ease-out forwards", opacity: 0 }}>
                    <td style={{ padding: "4px 12px", background: "var(--t2a2a2e)", fontSize: 11, fontWeight: 600, color: textColor, whiteSpace: "nowrap", minWidth: 160 }}>
                      <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: color, marginRight: 6 }} />
                      {rowLabel}
                    </td>
                    {weekDays.map((d, i) => {
                      const k = dKey(d);
                      const wk = d.getDay() === 0 || d.getDay() === 6;
                      const isFriday = d.getDay() === 5;
                      const isToday = k === dKey(now);
                      const feriesWeek = getFeries(d.getFullYear());
                      const isFer = !!feriesWeek[k];
                      const eligible = !wk && !isFer && (fridayOnly ? isFriday : true);
                      const canClick = canManageAstreintes && eligible;
                      const aKey = `${teamName}|${rowId}|${k}`;
                      const astrData = astreintes[aKey];
                      const aAgentId = astrData?.agent_id ?? astrData;
                      const aAgent = aAgentId ? agents.find(a => a.id === aAgentId) : null;
                      const inSel = astreinteSelStart && astreinteSelStart.teamName === teamName && astreinteSelStart.rowId === rowId && astreinteHovered && eligible && k >= Math.min(astreinteSelStart.key, astreinteHovered) && k <= Math.max(astreinteSelStart.key, astreinteHovered);
                      const inErase = astreinteEraseStart && astreinteEraseStart.teamName === teamName && astreinteEraseStart.rowId === rowId && astreinteHovered && eligible && k >= Math.min(astreinteEraseStart.key, astreinteHovered) && k <= Math.max(astreinteEraseStart.key, astreinteHovered);
                      return (
                        <td key={i}
                          onMouseDown={e => {
                            if (!canClick) return; if (e.button !== 0) return; e.preventDefault();
                            if (astreinteEraseStart && astreinteEraseStart.teamName === teamName && astreinteEraseStart.rowId === rowId) {
                              const s = astreinteEraseStart.key, en = k;
                              const minK = s < en ? s : en, maxK = s < en ? en : s;
                              const keysToDelete = Object.keys(astreintes).filter(ak => {
                                const parts = ak.split("|");
                                return parts[0] === teamName && parts[1] === rowId && parts[2] >= minK && parts[2] <= maxK;
                              });
                              keysToDelete.forEach(ak => {
                                const dk = ak.split("|")[2];
                                const entry = astreintes[ak];
                                if (entry?.id) deleteAstreinte(entry.id, teamName, rowId, dk);
                                else setAstreintes(prev => { const n = { ...prev }; delete n[ak]; return n; });
                              });
                              setAstreinteEraseStart(null); setAstreinteHovered(null);
                            } else if (astreinteSelStart && astreinteSelStart.teamName === teamName && astreinteSelStart.rowId === rowId) {
                              const s = astreinteSelStart.key, en = k;
                              const minK = s < en ? s : en, maxK = s < en ? en : s;
                              if (astreinteSelStart.agentId) {
                                weekDays.forEach(dd => {
                                  const dk = dKey(dd);
                                  const dow2 = dd.getDay();
                                  const wk2 = dow2 === 0 || dow2 === 6;
                                  const isFri2 = dow2 === 5;
                                  const ferDD = getFeries(dd.getFullYear());
                                  if (dk >= minK && dk <= maxK && !wk2 && !ferDD[dk] && (fridayOnly ? isFri2 : true)) {
                                    saveAstreinte(teamName, rowId, dk, astreinteSelStart.agentId);
                                  }
                                });
                              }
                              setAstreinteSelStart(null); setAstreinteHovered(null);
                            } else {
                              setAstreinteDropdown({
                                aKey, teamName, rowId, rowType: rowId, key: k, x: e.clientX, y: e.clientY, fridayOnly, weekly,
                                onAgentPicked: weekly ? (agentId) => assignKybWeek(k, agentId) : fridayOnly ? null : (agentId) => { setAstreinteSelStart({ teamName, rowId, key: k, agentId }); setAstreinteHovered(k); },
                                onErasePicked: () => { setAstreinteEraseStart({ teamName, rowId, key: k }); setAstreinteHovered(k); }
                              });
                            }
                          }}
                          onContextMenu={e => {
                            e.preventDefault(); e.stopPropagation();
                            if (!canClick) return;
                            const astrToDelete = astreintes[aKey];
                            if (!astrToDelete) return;
                            setAstreinteContextMenu({ x: e.clientX, y: e.clientY, aKey, teamName, rowId, rowType: rowId, dateKey: k, id: astrToDelete?.id });
                          }}
                          onMouseEnter={() => {
                            if ((astreinteSelStart && astreinteSelStart.teamName === teamName && astreinteSelStart.rowId === rowId) ||
                              (astreinteEraseStart && astreinteEraseStart.teamName === teamName && astreinteEraseStart.rowId === rowId)) { if (eligible) setAstreinteHovered(k); }
                          }}
                          className={(isToday ? "today-cell " : "") + (canClick ? "cell-hover" : "")}
                          style={{
                            textAlign: "center", cursor: canClick ? "pointer" : "default",
                            background: inErase ? "rgba(239,68,68,0.14)" : inSel ? "rgba(245,158,11,0.30)" : isFer ? "var(--t242428)" : isToday ? teamPalette(astreinteTeamName(teamName)).header : wk ? "var(--t242428)" : "var(--t2a2a2e)",
                            borderLeft: "1px solid rgba(var(--ink),0.09)", height: 52, verticalAlign: "middle",
                            outline: inErase ? "2px solid #ef4444" : inSel ? "2px solid #f59e0b" : "none", outlineOffset: "-2px",
                            opacity: (!eligible && !wk && !isFer) ? 0.25 : 1
                          }}>
                          {isFer && !wk && (
                            <div title={feriesWeek[k]} style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", opacity: 0.4 }}>
                              <FerieCal s={14} />
                            </div>
                          )}
                          {eligible && !isFer && (aAgent ? (
                            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, padding: "4px 2px" }}>
                              <div style={{ width: 30, height: 30, borderRadius: "50%", background: teamGradient(aAgent.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 11, fontWeight: 700, boxShadow: "0 2px 6px rgba(0,0,0,0.15)" }}>{aAgent.avatar}</div>
                              <span style={{ fontSize: 9, color: textColor, fontWeight: 700, maxWidth: 60, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{aAgent.name.split(" ")[0]}</span>
                            </div>
                          ) : (
                            canManageAstreintes && !astreinteSelStart && (
                              <div style={{ width: "calc(100% - 8px)", height: 36, margin: "0 4px", borderRadius: 6, border: `1.5px dashed ${border}`, background: bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <span style={{ fontSize: 16, color: border, fontWeight: 700 }}>+</span>
                              </div>
                            )
                          ))}
                        </td>
                      );
                    })}
                  </tr>
                );
              }

              return (
                <div style={{ background: "var(--t2a2a2e)", borderRadius: 14, overflow: "hidden", border: "2px solid #f59e0b", boxShadow: "0 2px 24px rgba(245,158,11,0.15)" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead style={{ position: "sticky", top: 0, zIndex: 20, background: "var(--thead)" }}>
                      <tr>
                        <th style={{ width: 160, padding: "12px 16px", textAlign: "left", fontSize: 9, color: "var(--tfbbf24)", fontWeight: 800, borderBottom: "2px solid rgba(245,158,11,0.42)", background: "linear-gradient(135deg,rgba(245,158,11,0.12),rgba(245,158,11,0.12))", textTransform: "uppercase", letterSpacing: "1px" }}><AstreinteIcon size={12} /> ÉQUIPE / RÔLE</th>
                        {weekDays.map((d, i) => {
                          const k = dKey(d), wk = d.getDay() === 0 || d.getDay() === 6, isToday = k === dKey(now), isFriday = d.getDay() === 5;
                          return (
                            <th className={isToday ? "today-head" : undefined} key={i} style={{ padding: "10px 6px", textAlign: "center", fontSize: 10, fontWeight: 600, background: isFriday && !wk ? "rgba(245,158,11,0.12)" : isToday ? "rgba(245,158,11,0.12)" : wk ? "var(--wkhead)" : "var(--thead)", color: isFriday && !wk ? "var(--tAccA)" : isToday ? "var(--tAccA)" : wk ? "var(--wktext)" : "var(--t94a3b8)", borderBottom: `2px solid ${isFriday && !wk ? "#f59e0b" : isToday ? "#fbbf24" : "rgba(var(--ink),0.09)"}`, borderLeft: "1px solid rgba(var(--ink),0.09)", minWidth: 80 }}>
                              <div style={{ textTransform: "uppercase", letterSpacing: "0.5px" }}>{DAYS_FR[i]}</div>
                              <div style={{ fontSize: 22, fontWeight: 800, color: isFriday && !wk ? "var(--tAccA)" : isToday ? "var(--tAccA)" : wk ? "var(--wktext)" : "var(--te6ebf5)", marginTop: 2 }}>{d.getDate()}</div>
                              <div style={{ fontSize: 10, color: "#64748b" }}>{MONTHS_FR[d.getMonth()].slice(0, 3)}</div>
                              {isFriday && !wk && <div style={{ fontSize: 9, color: "var(--tAccA)", fontWeight: 700, marginTop: 2 }}><AstreinteIcon size={11} /> Astreinte</div>}
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {astreinteShownTeams.length === 0 && (
                        <tr><td colSpan={8} style={{ padding: "28px 16px", textAlign: "center", fontSize: 12, color: "var(--t94a3b8)" }}>
                          Aucune équipe n'est désignée pour l'astreinte du vendredi. Rendez-vous dans Administration → Équipes pour définir l'Équipe A et l'Équipe B.
                        </td></tr>
                      )}
                      {astreinteShownTeams.map(t => {
                        const st = astreinteRowStyle(t.name);
                        return (
                          <React.Fragment key={t.key}>
                            <tr style={{ background: st.header, borderBottom: "2px solid " + st.headerBorder }}>
                              <td colSpan={8} style={{ padding: "6px 12px", fontSize: 11, fontWeight: 700, color: st.textColor, textTransform: "uppercase", letterSpacing: "0.5px" }}><span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}><span><AstreinteIcon size={13} /> {t.name} — Astreinte vendredi</span>
                                    {canManageAstreintes && <button onClick={() => rotateAstreinteTeam(t.key)} title="Planifie les vendredis vides du mois et remplace les agents absents, en répartissant équitablement sur l'année" style={{ padding: "2px 10px", borderRadius: 99, border: "1px solid " + st.headerBorder, background: "transparent", color: st.textColor, fontSize: 10, fontWeight: 700, cursor: "pointer", textTransform: "none", letterSpacing: 0 }}>↻ Rotation auto</button>}
                                    {rotationMsg && <span style={{ fontSize: 10, fontWeight: 600, textTransform: "none", letterSpacing: 0, opacity: 0.85 }}>{rotationMsg}</span>}</span></td>
                            </tr>
                            <AstreinteWeekRow teamName={t.key} rowId="astreinte" rowLabel="Agent d'astreinte" fridayOnly={true} color={st.color} bg={st.bg} border={st.border} textColor={st.textColor} />
{showKybRow && t.name === KYB_TEAM && (() => {
                        const kst = astreinteRowStyle(KYB_TEAM);
                        return (
                          <React.Fragment>
                            <tr style={{ background: kst.header, borderBottom: "2px solid " + kst.headerBorder }}>
                              <td colSpan={8} style={{ padding: "6px 12px", fontSize: 11, fontWeight: 700, color: kst.textColor, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>{KYB_TEAM} — Traitement des mails KYB/KYC
                                  {canManageAstreintes && <button onClick={rotateKybMonth} title="Complète les semaines vides du mois (Camil, Katia, Kevin) et remplace les agents absents, en répartissant équitablement" style={{ padding: "2px 10px", borderRadius: 99, border: "1px solid " + kst.headerBorder, background: "transparent", color: kst.textColor, fontSize: 10, fontWeight: 700, cursor: "pointer", textTransform: "none", letterSpacing: 0 }}>↻ Rotation auto</button>}
                                  {rotationMsg && <span style={{ fontSize: 10, fontWeight: 600, textTransform: "none", letterSpacing: 0, opacity: 0.85 }}>{rotationMsg}</span>}
                                </span>
                              </td>
                            </tr>
                            <AstreinteWeekRow teamName={KYB_TEAM} rowId={KYB_ROW} rowLabel="Mails KYB/KYC" fridayOnly={false} weekly={true} color={kst.color} bg={kst.bg} border={kst.border} textColor={kst.textColor} />
                          </React.Fragment>
                        );
                      })()}
                          </React.Fragment>
                        );
                      })}
                      {showKybRow && !astreinteShownTeams.some(x => x.name === KYB_TEAM) && (() => {
                        const kst = astreinteRowStyle(KYB_TEAM);
                        return (
                          <React.Fragment>
                            <tr style={{ background: kst.header, borderBottom: "2px solid " + kst.headerBorder }}>
                              <td colSpan={8} style={{ padding: "6px 12px", fontSize: 11, fontWeight: 700, color: kst.textColor, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>{KYB_TEAM} — Traitement des mails KYB/KYC
                                  {canManageAstreintes && <button onClick={rotateKybMonth} title="Complète les semaines vides du mois (Camil, Katia, Kevin) et remplace les agents absents, en répartissant équitablement" style={{ padding: "2px 10px", borderRadius: 99, border: "1px solid " + kst.headerBorder, background: "transparent", color: kst.textColor, fontSize: 10, fontWeight: 700, cursor: "pointer", textTransform: "none", letterSpacing: 0 }}>↻ Rotation auto</button>}
                                  {rotationMsg && <span style={{ fontSize: 10, fontWeight: 600, textTransform: "none", letterSpacing: 0, opacity: 0.85 }}>{rotationMsg}</span>}
                                </span>
                              </td>
                            </tr>
                            <AstreinteWeekRow teamName={KYB_TEAM} rowId={KYB_ROW} rowLabel="Mails KYB/KYC" fridayOnly={false} weekly={true} color={kst.color} bg={kst.bg} border={kst.border} textColor={kst.textColor} />
                          </React.Fragment>
                        );
                      })()}
                    </tbody>
                  </table>
                </div>
              );
            })()}

            {/* VUE MOIS */}
            {planView === "month" && filterMode === "astreinte" && (
              <React.Fragment>
                <div style={{
                  background: "var(--t2a2a2e)", borderRadius: 14,
                  border: `2px solid ${filterMode === "presence" ? "#0d9488" : filterMode === "astreinte" ? "#f59e0b" : "#6366f1"}`,
                  overflow: "auto",
                  boxShadow: filterMode === "presence" ? "0 4px 24px rgba(13,148,136,0.12)" : filterMode === "astreinte" ? "0 4px 24px rgba(245,158,11,0.12)" : "0 4px 24px rgba(99,102,241,0.12)"
                }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
                    <colgroup><col style={{ width: 236 }} />{Array.from({ length: daysInMonth }, (_, i) => <col key={i} />)}</colgroup>
                    <thead>
                      <tr>
                        <th style={{ padding: "12px 16px", textAlign: "left", fontSize: 9, color: "var(--tfbbf24)", fontWeight: 800, borderBottom: "2px solid rgba(245,158,11,0.42)", background: "linear-gradient(135deg,rgba(245,158,11,0.12),rgba(245,158,11,0.12))", textTransform: "uppercase", letterSpacing: "1px" }}><AstreinteIcon size={12} /> ÉQUIPE / RÔLE</th>
                        {Array.from({ length: daysInMonth }, (_, i) => {
                          const day = i + 1, wk = isWeekend(year, month, day), isToday = todayDay === day;
                          const isFriday = new Date(year, month, day).getDay() === 5;
                          return <th className={isToday ? "today-head" : undefined} key={i} style={{
                            padding: "4px 2px", textAlign: "center", fontSize: 9, fontWeight: 600,
                            background: isFriday && !wk ? "rgba(245,158,11,0.12)" : isToday ? "rgba(99,102,241,0.18)" : wk ? "var(--wkcell)" : "var(--t242428)",
                            color: isFriday && !wk ? "var(--tAccA)" : isToday ? "var(--tToday)" : wk ? "var(--wktext)" : "var(--t94a3b8)",
                            borderBottom: `2px solid ${isFriday && !wk ? "#d97706" : isToday ? "#3F76AE" : "rgba(var(--ink),0.09)"}`,
                            borderLeft: "1px solid rgba(var(--ink),0.09)", minWidth: 26
                          }}>
                            <div style={{ textTransform: "uppercase", letterSpacing: "0.5px" }}>{DAYS_FR[(i + firstDay) % 7].slice(0, 1)}</div>
                            <div style={{ fontSize: 11, fontWeight: 800, color: isToday ? "#fff" : isFriday && !wk ? "var(--tAccA)" : wk ? "var(--wktext)" : "var(--t9aa6bd)", marginTop: 2, width: isToday ? 18 : "auto", height: isToday ? 18 : "auto", borderRadius: isToday ? "50%" : 0, background: isToday ? "#3F76AE" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", margin: isToday ? "2px auto 0" : "2px 0 0", boxShadow: isToday ? "0 2px 8px rgba(99,102,241,0.5)" : "none" }}>{day}</div>
                          </th>;
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {/* helper: render one astreinte row */}
                      {(() => {
                        function AstreinteRow({ teamName, rowId, rowLabel, fridayOnly, weekly, color, bg, border, textColor, teamAgentsList }) {
                          return (
                            <tr style={{ borderBottom: "1px solid rgba(var(--ink),0.09)", height: 48 }}>
                              <td style={{ padding: "4px 10px", background: "var(--t2a2a2e)", fontSize: 11, fontWeight: 600, color: textColor, whiteSpace: "nowrap" }}>
                                <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: color, marginRight: 6 }} />
                                {rowLabel}
                              </td>
                              {Array.from({ length: daysInMonth }, (_, i) => {
                                const day = i + 1, k = dateKey(year, month, day), wk = isWeekend(year, month, day);
                                const dow = new Date(year, month, day).getDay();
                                const isFriday = dow === 5;
                                const isFer = !!feries[k];
                                const isWorkday = !wk;
                                const eligible = isWorkday && !isFer && (fridayOnly ? isFriday : true);
                                const canClick = canManageAstreintes && eligible;
                                const aKey = `${teamName}|${rowId}|${k}`;
                                const astrData = astreintes[aKey];
                                const aAgentId = astrData?.agent_id ?? astrData;
                                const aAgent = aAgentId ? agents.find(a => a.id === aAgentId) : null;
                                // drag selection highlight
                                const inSel = astreinteSelStart && astreinteSelStart.teamName === teamName && astreinteSelStart.rowId === rowId && astreinteHovered && eligible && (() => {
                                  const s = astreinteSelStart.key, e = astreinteHovered;
                                  return k >= Math.min(s, e) && k <= Math.max(s, e);
                                })();
                                const inErase = astreinteEraseStart && astreinteEraseStart.teamName === teamName && astreinteEraseStart.rowId === rowId && astreinteHovered && eligible && (() => {
                                  const s = astreinteEraseStart.key, e = astreinteHovered;
                                  return k >= Math.min(s, e) && k <= Math.max(s, e);
                                })();
                                return <td key={i}
                                  onMouseDown={e => {
                                    if (!canClick) return; if (e.button !== 0) return; e.preventDefault();
                                    // Mode effacement plage : second clic = effacer la plage
                                    if (astreinteEraseStart && astreinteEraseStart.teamName === teamName && astreinteEraseStart.rowId === rowId) {
                                      const s = astreinteEraseStart.key, en = k;
                                      const minK = s < en ? s : en, maxK = s < en ? en : s;
                                      const keysToDelete = Object.keys(astreintes).filter(ak => {
                                        const parts = ak.split("|");
                                        return parts[0] === teamName && parts[1] === rowId && parts[2] >= minK && parts[2] <= maxK;
                                      });
                                      keysToDelete.forEach(ak => {
                                        const dk = ak.split("|")[2];
                                        const entry = astreintes[ak];
                                        if (entry?.id) deleteAstreinte(entry.id, teamName, rowId, dk);
                                        else setAstreintes(prev => { const n = { ...prev }; delete n[ak]; return n; });
                                      });
                                      setAstreinteEraseStart(null); setAstreinteHovered(null);
                                      // Mode assignation : second clic = assigner la plage
                                    } else if (astreinteSelStart && astreinteSelStart.teamName === teamName && astreinteSelStart.rowId === rowId) {
                                      const s = astreinteSelStart.key, en = k;
                                      const minK = s < en ? s : en, maxK = s < en ? en : s;
                                      if (astreinteSelStart.agentId) {
                                        for (let d = 1; d <= daysInMonth; d++) {
                                          const dk = dateKey(year, month, d);
                                          const dow2 = new Date(year, month, d).getDay();
                                          const wk2 = dow2 === 0 || dow2 === 6;
                                          const isFri2 = dow2 === 5;
                                          if (dk >= minK && dk <= maxK && !wk2 && !feries[dk] && (fridayOnly ? isFri2 : true)) {
                                            saveAstreinte(teamName, rowId, dk, astreinteSelStart.agentId);
                                          }
                                        }
                                      }
                                      setAstreinteSelStart(null); setAstreinteHovered(null);
                                    } else {
                                      // Premier clic : ouvrir dropdown
                                      // fridayOnly = assignation directe (1 clic), sinon mode glisser
                                      setAstreinteDropdown({
                                        aKey, teamName, rowId, rowType: rowId, key: k, x: e.clientX, y: e.clientY, fridayOnly, weekly,
                                        onAgentPicked: weekly ? (agentId) => assignKybWeek(k, agentId) : fridayOnly ? null : (agentId) => {
                                          setAstreinteSelStart({ teamName, rowId, key: k, agentId });
                                          setAstreinteHovered(k);
                                        },
                                        onErasePicked: () => {
                                          setAstreinteEraseStart({ teamName, rowId, key: k });
                                          setAstreinteHovered(k);
                                        }
                                      });
                                    }
                                  }}
                                  onContextMenu={e => {
                                    e.preventDefault(); e.stopPropagation(); if (!canClick) return;
                                    const astrToDelete = astreintes[aKey];
                                    if (!astrToDelete) return;
                                    setAstreinteContextMenu({ x: e.clientX, y: e.clientY, aKey, teamName, rowId, rowType: rowId, dateKey: k, id: astrToDelete?.id });
                                  }}
                                  onMouseEnter={() => {
                                    if ((astreinteSelStart && astreinteSelStart.teamName === teamName && astreinteSelStart.rowId === rowId) ||
                                      (astreinteEraseStart && astreinteEraseStart.teamName === teamName && astreinteEraseStart.rowId === rowId)) { if (eligible) setAstreinteHovered(k); }
                                  }}
                                  className={(dateKey(year, month, day) === dateKey(now.getFullYear(), now.getMonth(), now.getDate()) ? "today-cell " : "") + (canClick ? "cell-hover" : "")}
                                  style={{
                                    padding: "2px 1px", textAlign: "center", cursor: canClick ? "pointer" : "default",
                                    background: inErase ? "rgba(239,68,68,0.14)" : inSel ? "rgba(245,158,11,0.30)" : wk ? "var(--wkcell)" : isFer ? "var(--t242428)" : (() => { const isToday = dateKey(year, month, day) === dateKey(now.getFullYear(), now.getMonth(), now.getDate()); return isToday ? teamPalette(astreinteTeamName(teamName)).header : "var(--t2a2a2e)"; })(),
                                    border: "1px solid rgba(var(--ink),0.09)",
                                    height: 48, verticalAlign: "middle",
                                    outline: inErase ? "2px solid #ef4444" : inSel ? "2px solid #f59e0b" : "none", outlineOffset: "-2px",
                                    transition: "all 0.3s ease",
                                    boxShadow: "inset 0 0 0 1px rgba(99,102,241,0)"
                                  }}>
                                  {isFer && !wk && (
                                    <div title={feries[k]} style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", opacity: 0.35 }}>
                                      <FerieCal s={12} />
                                    </div>
                                  )}
                                  {eligible && !isFer && (aAgent ? (
                                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
                                      <div style={{ width: 24, height: 24, borderRadius: "50%", background: teamGradient(aAgent.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 9, fontWeight: 700 }}>{aAgent.avatar}</div>
                                      <span style={{ fontSize: 7, color: textColor, fontWeight: 700 }}>{aAgent.name.split(" ")[0]}</span>
                                    </div>
                                  ) : (
                                    canManageAstreintes && !astreinteSelStart && <div style={{ width: "calc(100% - 4px)", height: 30, margin: "0 2px", borderRadius: 3, border: `1.5px dashed ${border}`, background: bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                      <span style={{ fontSize: 12, color: border, fontWeight: 700 }}>+</span>
                                    </div>
                                  ))}
                                </td>;
                              })}
                            </tr>
                          );
                        }

                        return (
                          <React.Fragment>
                            {astreinteShownTeams.length === 0 && (
                              <tr><td colSpan={daysInMonth + 1} style={{ padding: "28px 16px", textAlign: "center", fontSize: 12, color: "var(--t94a3b8)" }}>
                                Aucune équipe n'est désignée pour l'astreinte du vendredi. Rendez-vous dans Administration → Équipes pour définir l'Équipe A et l'Équipe B.
                              </td></tr>
                            )}
                            {astreinteShownTeams.map(t => {
                              const st = astreinteRowStyle(t.name);
                              return (
                                <React.Fragment key={t.key}>
                                  <tr style={{ background: st.header, borderBottom: "2px solid " + st.headerBorder }}>
                                    <td colSpan={daysInMonth + 1} style={{ padding: "6px 12px", fontSize: 11, fontWeight: 700, color: st.textColor, textTransform: "uppercase", letterSpacing: "0.5px" }}><span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}><span><AstreinteIcon size={13} /> {t.name} — Astreinte vendredi</span>
                                    {canManageAstreintes && <button onClick={() => rotateAstreinteTeam(t.key)} title="Planifie les vendredis vides du mois et remplace les agents absents, en répartissant équitablement sur l'année" style={{ padding: "2px 10px", borderRadius: 99, border: "1px solid " + st.headerBorder, background: "transparent", color: st.textColor, fontSize: 10, fontWeight: 700, cursor: "pointer", textTransform: "none", letterSpacing: 0 }}>↻ Rotation auto</button>}
                                    {rotationMsg && <span style={{ fontSize: 10, fontWeight: 600, textTransform: "none", letterSpacing: 0, opacity: 0.85 }}>{rotationMsg}</span>}</span></td>
                                  </tr>
                                  <AstreinteRow teamName={t.key} rowId="astreinte" rowLabel="Agent d'astreinte" fridayOnly={true} color={st.color} bg={st.bg} border={st.border} textColor={st.textColor} />
{showKybRow && t.name === KYB_TEAM && (() => {
                        const kst = astreinteRowStyle(KYB_TEAM);
                        return (
                          <React.Fragment>
                            <tr style={{ background: kst.header, borderBottom: "2px solid " + kst.headerBorder }}>
                              <td colSpan={daysInMonth + 1} style={{ padding: "6px 12px", fontSize: 11, fontWeight: 700, color: kst.textColor, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>{KYB_TEAM} — Traitement des mails KYB/KYC
                                  {canManageAstreintes && <button onClick={rotateKybMonth} title="Complète les semaines vides du mois (Camil, Katia, Kevin) et remplace les agents absents, en répartissant équitablement" style={{ padding: "2px 10px", borderRadius: 99, border: "1px solid " + kst.headerBorder, background: "transparent", color: kst.textColor, fontSize: 10, fontWeight: 700, cursor: "pointer", textTransform: "none", letterSpacing: 0 }}>↻ Rotation auto</button>}
                                  {rotationMsg && <span style={{ fontSize: 10, fontWeight: 600, textTransform: "none", letterSpacing: 0, opacity: 0.85 }}>{rotationMsg}</span>}
                                </span>
                              </td>
                            </tr>
                            <AstreinteRow teamName={KYB_TEAM} rowId={KYB_ROW} rowLabel="Mails KYB/KYC" fridayOnly={false} weekly={true} color={kst.color} bg={kst.bg} border={kst.border} textColor={kst.textColor} />
                          </React.Fragment>
                        );
                      })()}
                                </React.Fragment>
                              );
                            })}
                      {showKybRow && !astreinteShownTeams.some(x => x.name === KYB_TEAM) && (() => {
                        const kst = astreinteRowStyle(KYB_TEAM);
                        return (
                          <React.Fragment>
                            <tr style={{ background: kst.header, borderBottom: "2px solid " + kst.headerBorder }}>
                              <td colSpan={daysInMonth + 1} style={{ padding: "6px 12px", fontSize: 11, fontWeight: 700, color: kst.textColor, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>{KYB_TEAM} — Traitement des mails KYB/KYC
                                  {canManageAstreintes && <button onClick={rotateKybMonth} title="Complète les semaines vides du mois (Camil, Katia, Kevin) et remplace les agents absents, en répartissant équitablement" style={{ padding: "2px 10px", borderRadius: 99, border: "1px solid " + kst.headerBorder, background: "transparent", color: kst.textColor, fontSize: 10, fontWeight: 700, cursor: "pointer", textTransform: "none", letterSpacing: 0 }}>↻ Rotation auto</button>}
                                  {rotationMsg && <span style={{ fontSize: 10, fontWeight: 600, textTransform: "none", letterSpacing: 0, opacity: 0.85 }}>{rotationMsg}</span>}
                                </span>
                              </td>
                            </tr>
                            <AstreinteRow teamName={KYB_TEAM} rowId={KYB_ROW} rowLabel="Mails KYB/KYC" fridayOnly={false} weekly={true} color={kst.color} bg={kst.bg} border={kst.border} textColor={kst.textColor} />
                          </React.Fragment>
                        );
                      })()}
                          </React.Fragment>
                        );
                      })()}
                    </tbody>
                  </table>
                </div>

                {/* BILAN ANNUEL ASTREINTES */}
                {(() => {
                  // Calculer le cumul par agent sur toute l'année pour toutes les clés astreintes
                  const bilanByTeam = {};
                  astreinteTeams.forEach(({ key: teamName, name: bilanTeamName }) => {
                    const teamAgentsList = agents.filter(a => a.team === bilanTeamName && a.role !== "admin");
                    // ✅ MODIFICATION : Toutes les équipes n'affichent que "astreinte" (vendredi)
                    const rows = ["astreinte"];
                    const rowLabels = { "astreinte": "Astreinte vendredi", "action_serveur": "Action Serveur / Admin", "mail": "Mail", "es": "ES" };
                    // Compter sur toute l'année (toutes les clés du localStorage)
                    const agentCounts = {};
                    teamAgentsList.forEach(a => { agentCounts[a.id] = {}; rows.forEach(r => { agentCounts[a.id][r] = 0; }); });
                    Object.entries(astreintes).forEach(([key, astreinteObj]) => {
                      const parts = key.split("|");
                      if (parts.length !== 3) return;
                      const [kTeam, kRow] = parts;
                      if (kTeam !== teamName) return;
                      const agentId = astreinteObj?.agent_id;
                      if (!agentId || !agentCounts[agentId]) return;
                      if (agentCounts[agentId][kRow] !== undefined) agentCounts[agentId][kRow]++;
                    });
                    bilanByTeam[teamName] = { agents: teamAgentsList, rows, rowLabels, agentCounts };
                  });
                  return (
                    <div style={{ marginTop: 8 }}>
                      <button onClick={() => setShowBilanAstreinte(p => !p)} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "10px 16px", background: "var(--t2a2a2e)", border: "2px solid #f59e0b", borderRadius: 10, cursor: "pointer", fontSize: 12, fontWeight: 700, color: "var(--tfbbf24)", boxShadow: "0 1px 6px rgba(245,158,11,0.15)" }}>
                        <span>📊 Bilan annuel des astreintes {year}</span>
                        <span style={{ marginLeft: "auto", fontSize: 14, transition: "transform 0.2s", display: "inline-block", transform: showBilanAstreinte ? "rotate(180deg)" : "none" }}>▾</span>
                      </button>
                      {showBilanAstreinte && (
                        <div style={{ background: "var(--t2a2a2e)", border: "2px solid #f59e0b", borderTop: "none", borderRadius: "0 0 10px 10px", overflow: "hidden", boxShadow: "0 4px 16px rgba(245,158,11,0.1)" }}>
                          {astreinteShownTeams.map(({ key: teamName, name: bilanTeamName, label: bilanTeamLabel }) => {
                            const { agents: tAgents, rows, rowLabels, agentCounts } = bilanByTeam[teamName];
                            const bst = astreinteRowStyle(bilanTeamName);
                            const teamColor = bst.color;
                            const teamBg = bst.bg;
                            return (
                              <div key={teamName}>
                                <div style={{ padding: "8px 16px", background: teamBg, borderTop: "1px solid rgba(var(--ink),0.09)", fontSize: 11, fontWeight: 700, color: teamColor, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                                  <AstreinteIcon size={13} /> {bilanTeamName}
                                </div>
                                <div style={{ overflowX: "auto" }}>
                                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, tableLayout: "fixed" }}>
                                    <colgroup>
                                      <col style={{ width: "60%" }} />
                                      {rows.map(r => <col key={`col-${r}`} style={{ width: `${20 / rows.length}%` }} />)}
                                      {rows.length > 1 && <col style={{ width: "20%" }} />}
                                    </colgroup>
                                    <thead style={{ position: "sticky", top: 0, zIndex: 20, background: "var(--thead)" }}>
                                      <tr style={{ background: "var(--thead)" }}>
                                        <th style={{ padding: "8px 16px", textAlign: "left", fontWeight: 600, color: "#64748b", fontSize: 11, borderBottom: "1px solid rgba(var(--ink),0.09)", whiteSpace: "nowrap", position: "sticky", left: 0, zIndex: 21, background: "var(--thead)" }}>Agent</th>
                                        {rows.map(r => (
                                          <th key={r} style={{ padding: "8px 12px", textAlign: "center", fontWeight: 600, color: "#64748b", fontSize: 11, borderBottom: "1px solid rgba(var(--ink),0.09)", whiteSpace: "nowrap" }}>{rowLabels[r]}</th>
                                        ))}
                                        {rows.length > 1 && <th style={{ padding: "8px 12px", textAlign: "center", fontWeight: 700, color: "var(--te6ebf5)", fontSize: 11, borderBottom: "1px solid rgba(var(--ink),0.09)" }}>Total</th>}
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {tAgents
                                        // ✅ MODIFICATION : Filtrer les agents ayant au moins 1 astreinte du vendredi
                                        .filter(a => agentCounts[a.id]?.["astreinte"] > 0)
                                        .sort((a, b) => {
                                          const totA = rows.reduce((s, r) => s + (agentCounts[a.id]?.[r] || 0), 0);
                                          const totB = rows.reduce((s, r) => s + (agentCounts[b.id]?.[r] || 0), 0);
                                          return totB - totA;
                                        }).map((agent, i) => {
                                          const total = rows.reduce((s, r) => s + (agentCounts[agent.id]?.[r] || 0), 0);
                                          const maxTotal = Math.max(...tAgents.map(a => rows.reduce((s, r) => s + (agentCounts[a.id]?.[r] || 0), 0)), 1);
                                          return (
                                            <tr key={agent.id} style={{ borderBottom: "1px solid rgba(var(--ink),0.09)", transition: "all 0.15s" }}
                                              onMouseEnter={e => { e.currentTarget.style.background = "var(--t242428)"; Array.from(e.currentTarget.querySelectorAll("td")).forEach((td, idx) => { if (idx === 0) td.style.background = "var(--t242428)"; }); }}
                                              onMouseLeave={e => { e.currentTarget.style.background = "transparent"; Array.from(e.currentTarget.querySelectorAll("td")).forEach((td, idx) => { if (idx === 0) td.style.background = "transparent"; }); }}>
                                              <td style={{ padding: "8px 16px", display: "flex", alignItems: "center", gap: 8, background: "transparent" }}>
                                                <div style={{ width: 26, height: 26, borderRadius: "50%", background: teamGradient(agent.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 10, fontWeight: 700, flexShrink: 0 }}>{agent.avatar}</div>
                                                <span style={{ fontWeight: 600, color: "var(--te6ebf5)" }}>{agent.name}</span>
                                              </td>
                                              {rows.map(r => {
                                                const count = agentCounts[agent.id]?.[r] || 0;
                                                return (
                                                  <td key={r} style={{ padding: "8px 12px", textAlign: "center" }}>
                                                    {count > 0
                                                      ? <span style={{ display: "inline-block", background: teamBg, color: teamColor, borderRadius: 6, padding: "2px 10px", fontWeight: 700, fontSize: 12, border: `1px solid ${teamColor}30` }}>{count}</span>
                                                      : <span style={{ color: "#4a5878", fontSize: 12 }}>—</span>
                                                    }
                                                  </td>
                                                );
                                              })}
                                              {rows.length > 1 && (
                                                <td style={{ padding: "8px 12px", textAlign: "center" }}>
                                                  <div style={{ display: "flex", alignItems: "center", gap: 6, justifyContent: "center" }}>
                                                    <div style={{ flex: 1, maxWidth: 60, height: 6, background: "var(--t242428)", borderRadius: 3, overflow: "hidden" }}>
                                                      <div style={{ height: "100%", background: teamColor, borderRadius: 3, width: `${Math.round((total / maxTotal) * 100)}%`, transition: "width 0.3s" }} />
                                                    </div>
                                                    <span style={{ fontWeight: 700, color: teamColor, minWidth: 20, textAlign: "right" }}>{total}</span>
                                                  </div>
                                                </td>
                                              )}
                                            </tr>
                                          );
                                        })}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </React.Fragment>
            )}
            {planView === "month" && filterMode !== "astreinte" && (
              <div style={{
                background: "var(--t2a2a2e)", borderRadius: 14, overflow: "hidden",
                border: `2px solid ${filterMode === "presence" ? "#0d9488" : filterMode === "astreinte" ? "#f59e0b" : "#6366f1"}`,
                boxShadow: filterMode === "presence" ? "0 2px 24px rgba(13,148,136,0.15)" : filterMode === "astreinte" ? "0 2px 24px rgba(245,158,11,0.15)" : "0 2px 24px rgba(99,102,241,0.15)"
              }}>
                <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
                  <colgroup><col style={{ width: 236 }} />{Array.from({ length: daysInMonth }, (_, i) => <col key={i} />)}</colgroup>
                  <thead style={{ position: "sticky", top: 0, zIndex: 20, background: "var(--thead)" }}>
                    <tr>
                      <th style={{ padding: "12px 16px", textAlign: "left", fontSize: 9, color: "var(--t94a3b8)", fontWeight: 800, borderBottom: "2px solid rgba(var(--ink),0.09)", background: "var(--thead)", textTransform: "uppercase", letterSpacing: "1px" }}>AGENT</th>
                      {Array.from({ length: daysInMonth }, (_, i) => {
                        const day = i + 1, k = dateKey(year, month, day), wk = isWeekend(year, month, day), isToday = todayDay === day, isFer = !!feries[k];
                        const absent = countAbsents(k);
                        const isFriday = new Date(year, month, day).getDay() === 5;
                        const isAstrDay = filterMode === "astreinte" && isFriday && !wk;
                        return <th className={isToday ? "today-head" : undefined} key={i} style={{ padding: "4px 2px", textAlign: "center", fontSize: 9, fontWeight: 600, background: isAstrDay ? "rgba(245,158,11,0.12)" : isToday ? "linear-gradient(180deg,rgba(99,102,241,0.18),rgba(99,102,241,0.18))" : isFer ? "rgba(245,158,11,0.12)" : wk ? "var(--wkhead)" : "var(--thead)", color: isAstrDay ? "var(--tAccA)" : isToday ? "var(--tToday)" : isFer ? "var(--tAccA)" : wk ? "var(--wktext)" : "var(--t94a3b8)", borderBottom: `2px solid ${isAstrDay ? "#f59e0b" : isToday ? "#6366f1" : isFer ? "rgba(245,158,11,0.42)" : "rgba(var(--ink),0.09)"}`, borderLeft: "1px solid rgba(0,0,0,0.04)", minWidth: 26 }}>
                          <div style={{ height: 18, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 2 }}>
                            {!wk && !isFer && absent > 0 && (
                              <div style={{
                                fontSize: 9, color: "#fff", fontWeight: 800,
                                background: absent >= 4 ? "linear-gradient(135deg,#dc2626,#ef4444)" : absent >= 2 ? "linear-gradient(135deg,#ea580c,#f97316)" : "linear-gradient(135deg,#4f46e5,#818cf8)",
                                borderRadius: 99, minWidth: 17, height: 17, padding: "0 4px",
                                display: "flex", alignItems: "center", justifyContent: "center",
                                boxShadow: absent >= 4 ? "0 2px 6px rgba(220,38,38,0.4)" : absent >= 2 ? "0 2px 6px rgba(234,88,12,0.4)" : "0 2px 6px rgba(99,102,241,0.4)",
                              }}>{absent}</div>
                            )}
                          </div>
                          <div style={{ textTransform: "uppercase", letterSpacing: "0.5px", fontSize: 8 }}>{DAYS_FR[(i + firstDay) % 7].slice(0, 1)}</div>
                          <div style={{ fontSize: 12, fontWeight: isToday ? 800 : 600, color: isToday ? "var(--tToday)" : isFer ? "var(--tAccA)" : wk ? "var(--wktext)" : "var(--tc7d0e2)", marginTop: 1, lineHeight: 1 }}>{day}</div>
                          {isFer && !wk && <div title={feries[k]} style={{ fontSize: 7, color: "var(--tAccA)", marginTop: 1 }}>●</div>}
                        </th>;
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {agentsByTeam.map(([teamName, teamAgents], teamIdx) => {
                      return (
                        <React.Fragment key={teamName}>
                          {(() => {
                            const tp = teamPalette(teamName); return (
                              <tr
                                draggable={isAdmin}
                                onDragStart={e => { e.stopPropagation(); setDragTeamName(teamName); e.dataTransfer.effectAllowed = "move"; }}
                                onDragOver={e => { e.preventDefault(); setDragOverTeamName(teamName); }}
                                onDragLeave={() => setDragOverTeamName(null)}
                                onDrop={e => { e.preventDefault(); e.stopPropagation(); if (dragTeamName) reorderTeam(dragTeamName, teamName); setDragTeamName(null); setDragOverTeamName(null); }}
                                onDragEnd={() => { setDragTeamName(null); setDragOverTeamName(null); }}
                                style={{ background: dragOverTeamName === teamName ? tp.border + "30" : tp.header, borderBottom: "2px solid " + tp.border, cursor: isAdmin || isManager ? "grab" : "default", opacity: dragTeamName === teamName ? 0.5 : 1 }}>
                                <td colSpan={daysInMonth + 1} style={{ padding: "0 0 0 14px", fontSize: 10, fontWeight: 800, color: tp.text, textTransform: "uppercase", letterSpacing: "1.2px", height: 28, position: "relative", overflow: "hidden" }}>
                                  <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 3, background: `linear-gradient(180deg,${tp.border},${tp.accent})` }} />
                                  {(isAdmin || isManager) && <span style={{ marginRight: 6, opacity: 0.5, fontSize: 11 }}>⠿</span>}
                                  🏢 {teamName}
                                </td>
                              </tr>
                            );
                          })()}
                          {teamAgents.map((agent, i) => {
                            // Calculer l'index DIRECTEMENT depuis sortedAgents (plus fiable)
                            // Tri désactivé
                            const tp = teamPalette(teamName);
                            const rowBg = tp.row;
                            return (
                              <tr key={agent.id} style={{ height: 36, background: selectedAgentRow === agent.id ? tp.border + "18" : rowBg, transition: "all 0.25s ease", borderBottom: "1px solid " + tp.border + "40", opacity: selectedAgentRow && selectedAgentRow !== agent.id ? 0.55 : 1 }}>
                                <td
                                  onClick={() => setSelectedAgentRow(selectedAgentRow === agent.id ? null : agent.id)}
                                  draggable={isAdmin}
                                  onDragStart={e => { if (!isAdmin && !isManager) return; e.stopPropagation(); setDragAgentId(agent.id); e.dataTransfer.effectAllowed = "move"; }}
                                  onDragOver={e => { if ((!isAdmin && !isManager) || !dragAgentId) return; e.preventDefault(); setDragOverAgentId(agent.id); }}
                                  onDragLeave={() => setDragOverAgentId(null)}
                                  onDrop={e => { e.preventDefault(); e.stopPropagation(); if (dragAgentId) dragReorder(dragAgentId, agent.id); setDragAgentId(null); setDragOverAgentId(null); }}
                                  onDragEnd={() => { setDragAgentId(null); setDragOverAgentId(null); }}
                                  style={{ display: "flex", alignItems: "center", height: "100%", minHeight: 36, gap: 6, paddingLeft: 6, opacity: dragAgentId === agent.id ? 0.4 : 1, background: dragOverAgentId === agent.id ? "rgba(99,102,241,0.18)" : "inherit", transition: "background 0.15s, opacity 0.15s", cursor: isAdmin || isManager ? "grab" : "pointer" }}>
                                  {(isAdmin || isManager) && <span style={{ fontSize: 13, color: "#64748b", flexShrink: 0, cursor: "grab", userSelect: "none", marginRight: 6 }}>⠿</span>}
                                  <div style={{ width: 24, height: 24, borderRadius: "50%", background: teamGradient(agent.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 9, fontWeight: 700, flexShrink: 0, boxShadow: selectedAgentRow === agent.id ? "0 0 0 2px #3b82f6" : "none" }}>{agent.avatar}</div>
                                  <div style={{ minWidth: 0, flex: 1, marginLeft: 7 }}>
                                    <div title={agent.name} style={{ fontSize: 13, fontWeight: 700, color: agent.id === currentUser.id ? "var(--tToday)" : selectedAgentRow === agent.id ? "var(--tToday)" : "var(--te6ebf5)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", letterSpacing: "0.1px" }}>{agent.name} {agent.role === "manager" && <ManagerBadge />}</div>
                                  </div>
                                </td>
                                {
                                  Array.from({ length: daysInMonth }, (_, i) => {
                                    const day = i + 1, k = dateKey(year, month, day), wk = isWeekend(year, month, day), isFer = !!feries[k];
                                    const leave = getLeaveForDay(agent.id, day), inSel = isInSelection(agent.id, day), isToday = todayDay === day;
                                    const agentCanPresence = !!agents.find(a => a.id === agent.id)?.can_book_presence_sites;
                                    const isFridayCell = new Date(year, month, day).getDay() === 5;
                                    const canInteract = filterMode === "astreinte" ? (canManageAstreintes && isFridayCell && !wk) : (isManager || (currentUser.id === agent.id && (agentCanPresence || !isCoordinator))) && !wk && (!isFer || isManager);
                                    // Tooltip sur toute la cellule
                                    const pLeave = filterMode === "all" && !wk && !isFer ? (leaves[agent.id]?.[k + "__presence"]) : null;
                                    const cellTip = isFer ? null
                                      : leave && isHalfDay(leave) ? `${leave.label} — ${getHalfDayPeriod(leave) === "matin" ? "Matin" : "Après-midi"}`
                                      : leave && isExceptional(leave, leaveTypes) ? `🎯 ${leave.label}${leave.reason ? " · " + leave.reason.replace(/^\[.*?\]\s*/, "") : ""}`
                                      : leave ? leave.label
                                      : pLeave ? `${pLeave.label}${pLeave.status === "pending" ? " · En attente" : ""}` : null;
                                    return <td key={i}
                                      onClick={e => { if (filterMode === "astreinte" && canInteract) { e.stopPropagation(); setAstreinteDropdown(d => d && d.key === dateKey(year, month, day) ? null : { key: dateKey(year, month, day), x: e.clientX, y: e.clientY }); } else canInteract && handleCellClick(agent.id, day); }}
                                      onContextMenu={e => !wk && handleCellRightClick(e, agent.id, day)}
                                      onMouseEnter={() => { if (selectedAgent === agent.id) setHoveredDay(day); }}
                                      onMouseLeave={() => setHoveredDay(null)}
                                      data-bulk={wk || isFer ? undefined : `${agent.id}|${k}`}
                                      className={(isToday ? "today-cell " : "") + (canInteract ? "cell-hover" : "")}
                                      data-tip={cellTip || undefined}
                                      style={{ padding: "2px 1px", textAlign: "center", cursor: canInteract ? "pointer" : "default", background: wk ? tp.wk : isFer ? "rgba(245,158,11,0.10)" : inSel ? "rgba(99,102,241,0.22)" : isToday ? "rgba(99,102,241,0.08)" : rowBg, border: isToday ? "1px solid rgba(99,102,241,0.25)" : "1px solid " + tp.border + "30", height: 36, position: "relative", transition: "all 0.3s ease", boxShadow: selectedAgentRow === agent.id ? "inset 0 2px 0 " + tp.border + ", inset 0 -2px 0 " + tp.border + (i === 0 ? ", inset 3px 0 0 " + tp.border : "") + (i === daysInMonth - 1 ? ", inset -3px 0 0 " + tp.border : "") : "none" }}>
                                      {filterMode === "astreinte" && isFridayCell && !wk && (() => {
                                        const aKey = dateKey(year, month, day);
                                        const aAgentId = astreintes[aKey];
                                        const aAgent = aAgentId ? agents.find(a => a.id === (aAgentId?.agent_id ?? aAgentId)) : null;
                                        return aAgent ? (
                                          <div style={{ width: "calc(100% - 2px)", height: 20, margin: "0 1px", borderRadius: 4, background: "rgba(245,158,11,0.12)", border: "1.5px solid #f59e0b", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                            <span style={{ fontSize: 8, fontWeight: 800, color: "var(--tfbbf24)" }}>{aAgent.avatar}</span>
                                          </div>
                                        ) : (
                                          <div style={{ width: "calc(100% - 2px)", height: 20, margin: "0 1px", borderRadius: 4, border: "1px dashed rgba(245,158,11,0.42)", background: "rgba(245,158,11,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                            <span style={{ fontSize: 9, color: "var(--tAccA)" }}>+</span>
                                          </div>
                                        );
                                      })()}
                                      {filterMode !== "astreinte" && isFer && !wk && <div style={{ width: "calc(100% - 2px)", height: 20, margin: "0 1px", background: "rgba(251,191,36,0.15)", border: "1px dashed var(--tAccA)", borderRadius: 3, display: "flex", alignItems: "center", justifyContent: "center" }}>{leave && isRttLeave(leave) ? <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: "0.4px", color: "var(--tAccA)" }}>{isHalfDay(leave) ? "½ RTT" : "RTT"}</span> : <FerieCal s={13} />}</div>}
                                      {filterMode !== "astreinte" && leave && !wk && !isFer && (
                                        isExceptional(leave, leaveTypes) ? (
                                          <div className="half-tooltip" data-tip={`🎯 ${leave.label}${leave.reason ? " · " + leave.reason.replace(/^\[.*?\]\s*/,"") : ""}`} style={{
                                            width: "calc(100% - 2px)", height: 20, margin: "0 1px", borderRadius: 3,
                                            background: leave.status === "pending" ? `repeating-linear-gradient(45deg,${leave.color}55,${leave.color}55 4px,${leave.color}22 4px,${leave.color}22 8px)` : leave.color,
                                            border: leave.status === "pending" ? `1.5px dashed ${leave.color}` : "none",
                                            boxShadow: leave.status === "pending" ? "none" : `0 1px 4px ${leave.color}60`,
                                            
                                          }} />
                                        ) : filterMode === "presence" && isPresenceCode(leave.code, leave.label) ? (
                                          <div style={{
                                            width: "calc(100% - 2px)", height: 20, margin: "0 1px", borderRadius: 4, overflow: "hidden", position: "relative",
                                            background: leave.status === "pending" ? "var(--t2a2a2e)" : leave.color,
                                            border: `1.5px solid ${leave.color}`,
                                            boxShadow: leave.status === "pending" ? "0 0 8px rgba(var(--ink),0.5)" : `0 1px 3px ${leave.color}50`,
                                            
                                            transition: "all 0.3s ease"
                                          }}>
                                            {leave.status !== "pending" && <div style={{ position: "absolute", inset: 0, background: "rgba(var(--ink),0.15)" }} />}
                                            <div style={{ position: "relative", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                              <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.3px", textShadow: leave.status === "pending" ? "none" : "0 1px 1px rgba(0,0,0,0.4)", color: leave.status === "pending" ? `color-mix(in srgb, ${leave.color} 62%, var(--team-text-mix))` : "#fff", textTransform: "uppercase" }}>
                                                {leave.status === "pending" ? "…" : leave.label.slice(0, 1).toUpperCase()}
                                              </span>
                                            </div>
                                          </div>
                                        ) : isHalfDay(leave) && leave.status === "pending" ? (
                                          <div className="half-tooltip" data-tip={`${leaveAbbr(leave.label)} · ${getHalfDayPeriod(leave) === "matin" ? "Matin" : "Après-midi"}`} style={{ width: "calc(100% - 2px)", height: 20, margin: "0 1px", borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center", background: hexToLight(leave.color), border: `1px dashed ${leave.color}`, animation: "pulse 2s ease-in-out infinite", transition: "all 0.3s ease" }}>
                                            <span style={{ fontSize: 10, fontWeight: 800, color: leave.color }}>?</span>
                                          </div>
                                        ) : isHalfDay(leave) ? (
                                          <div className="half-tooltip" data-tip={`${leaveAbbr(leave.label)} · ${getHalfDayPeriod(leave) === "matin" ? "Matin" : "Après-midi"}`} style={{ display: "contents" }}>
                                            <HalfDayCell color={leave.color} label={leaveAbbr(leave.label).replace("½", "").trim()} isMatin={getHalfDayPeriod(leave) === "matin"} size={20} fontSize={9} pad={1} />
                                          </div>
                                        ) : (
                                          <div style={{
                                            width: "calc(100% - 2px)", height: 20, margin: "0 1px",
                                            background: filterMode === "presence" ? hexToLight(leave.color) : (leave.status === "pending" ? hexToLight(leave.color) : leave.color),
                                            borderRadius: 3, display: "flex", alignItems: "center", justifyContent: "center",
                                            border: filterMode === "presence" ? `1px dashed ${leave.color}` : (leave.status === "pending" ? `1px dashed ${leave.color}` : "none"),
                                            opacity: filterMode === "presence" ? 0.75 : 1,
                                            boxShadow: filterMode !== "presence" && leave.status !== "pending" ? `0 1px 4px ${leave.color}40` : "none"
                                          }}>
                                            <span style={{
                                              fontSize: 10, fontWeight: 800, textShadow: filterMode === "presence" || leave.status === "pending" ? "none" : "0 1px 1px rgba(0,0,0,0.4)",
                                              color: filterMode === "presence" || leave.status === "pending" ? `color-mix(in srgb, ${leave.color} 62%, var(--team-text-mix))` : "#fff"
                                            }}>
                                              {leave.status === "pending" ? "?" : leaveAbbr(leave.label)}
                                            </span>
                                          </div>
                                        )
                                      )}
                                      {filterMode !== "astreinte" && inSel && !leave && !isFer && <div style={{ width: "calc(100% - 2px)", height: 20, margin: "0 1px", borderRadius: 4, background: "rgba(99,102,241,0.18)", border: "1px solid #818cf8" }} />}
                                      {/* ── INDICATEUR PRÉSENCE SITE en mode Planning ── */}
                                      {filterMode === "all" && !wk && !isFer && (() => {
                                        const pLeave = leaves[agent.id]?.[k + "__presence"];
                                        if (!pLeave || (pLeave.status !== "approved" && pLeave.status !== "pending")) return null;
                                        const siteColor = (pLeave.code || "").toLowerCase() === "rueil" || (pLeave.label || "").toLowerCase() === "rueil"
                                          ? (leaveTypes.find(t => (t.code || "").toLowerCase() === "rueil")?.color || "#0d9488")
                                          : (leaveTypes.find(t => (t.code || "").toLowerCase() === "paris")?.color || "#5B8DEF");
                                        const tipText = `${pLeave.label}${pLeave.status === "pending" ? " · En attente" : ""}`;
                                        return (
                                          <div
                                            className="half-tooltip"
                                            data-tip={tipText}
                                            onContextMenu={e => { e.preventDefault(); e.stopPropagation(); if (pLeave.leaveId && (isManager || currentUser.id === agent.id)) { setPresenceContextMenu({ x: e.clientX, y: e.clientY, agentId: agent.id, dateKey: k, leaveId: pLeave.leaveId, label: pLeave.label, color: siteColor, leaveStart: pLeave.leaveStart, leaveEnd: pLeave.leaveEnd, leaveCode: pLeave.leaveCode || pLeave.code }); } }}
                                            style={{
                                              position: "absolute", bottom: 1, left: 1, right: 1, height: 5,
                                              borderRadius: 3, cursor: "context-menu",
                                              background: pLeave.status === "pending"
                                                ? `repeating-linear-gradient(90deg,${siteColor} 0,${siteColor} 3px,transparent 3px,transparent 6px)`
                                                : siteColor,
                                              opacity: pLeave.status === "pending" ? 0.6 : 0.9,
                                              boxShadow: `0 0 4px ${siteColor}60`,
                                            }} />
                                        );
                                      })()}
                                    </td>;
                                  })
                                }
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      );
                    })}
                    {/* ── LIGNE TOTAUX PRÉSENCES SITE ── */}
                    {filterMode !== "astreinte" && (() => {
                      const rueilColor = leaveTypes.find(t => (t.code || "").toLowerCase() === "rueil")?.color || "#0d9488";
                      const parisColor = leaveTypes.find(t => (t.code || "").toLowerCase() === "paris")?.color || "#5B8DEF";
                      const hasAnyPresence = Array.from({ length: daysInMonth }, (_, i) => {
                        const k = dateKey(year, month, i + 1);
                        return !isWeekend(year, month, i + 1) && (countPresence(k, "rueil") + countPresence(k, "paris")) > 0;
                      }).some(Boolean);
                      if (!hasAnyPresence) return null;
                      return (
                        <tr style={{ height: 36, background: "linear-gradient(135deg,rgba(20,184,166,0.14),rgba(20,184,166,0.14))", borderTop: "2px solid #0d9488" }}>
                          <td style={{ padding: "0 10px", verticalAlign: "middle", fontSize: 11, fontWeight: 700, color: "var(--t6ee7b7)", whiteSpace: "nowrap", background: "linear-gradient(135deg,rgba(20,184,166,0.14),rgba(20,184,166,0.14))", borderRight: "1px solid rgba(20,184,166,0.38)" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              🏢 Présences site
                              <span style={{ fontSize:10, color:rueilColor, fontWeight:700 }}>R</span>
                              <span style={{ fontSize:10, color:parisColor, fontWeight:700 }}>P</span>
                            </div>
                          </td>
                          {Array.from({ length: daysInMonth }, (_, i) => {
                            const day = i + 1, k = dateKey(year, month, day), wk = isWeekend(year, month, day), isFer = !!feries[k];
                            const nR = countPresence(k, "rueil"), nP = countPresence(k, "paris"), tot = nR + nP;
                            return (
                              <td key={i} style={{ textAlign: "center", background: wk ? "rgba(20,184,166,0.14)" : isFer ? "rgba(20,184,166,0.14)" : tot > 0 ? "rgba(20,184,166,0.14)" : "transparent", border: "1px solid rgba(20,184,166,0.38)", height: 36, verticalAlign: "middle" }}>
                                                {!wk && !isFer && tot > 0 && (
                                  <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:2 }}>
                                    {nR > 0 && (
                                      <div style={{ display:"flex", alignItems:"center", gap:2 }}>
                                        <span style={{ fontSize:7, fontWeight:800, color:rueilColor, lineHeight:1, letterSpacing:"0.3px" }}>R</span>
                                        <span style={{ fontSize:10, fontWeight:800, color:rueilColor, lineHeight:1 }}>{nR}</span>
                                      </div>
                                    )}
                                    {nP > 0 && (
                                      <div style={{ display:"flex", alignItems:"center", gap:2 }}>
                                        <span style={{ fontSize:7, fontWeight:800, color:parisColor, lineHeight:1, letterSpacing:"0.3px" }}>P</span>
                                        <span style={{ fontSize:10, fontWeight:800, color:parisColor, lineHeight:1 }}>{nP}</span>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })()}
                  </tbody>
                </table>
              </div>
            )}

            {/* VUE SEMAINE */}
            {planView === "week" && filterMode !== "astreinte" && (
              <div style={{
                background: "var(--t2a2a2e)", borderRadius: 14, overflow: "hidden",
                border: `2px solid ${filterMode === "presence" ? "#0d9488" : filterMode === "astreinte" ? "#f59e0b" : "#6366f1"}`,
                boxShadow: filterMode === "presence" ? "0 2px 24px rgba(13,148,136,0.15)" : filterMode === "astreinte" ? "0 2px 24px rgba(245,158,11,0.15)" : "0 2px 24px rgba(99,102,241,0.15)"
              }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead style={{ position: "sticky", top: 0, zIndex: 20, background: "var(--thead)" }}>
                    <tr>
                      <th style={{ width: 236, padding: "12px 16px", textAlign: "left", fontSize: 9, color: "var(--t94a3b8)", fontWeight: 800, borderBottom: "2px solid rgba(var(--ink),0.09)", background: "var(--thead)", textTransform: "uppercase", letterSpacing: "1px" }}>AGENT</th>
                      {weekDays.map((d, i) => {
                        const k = dKey(d), wk = d.getDay() === 0 || d.getDay() === 6, isToday = k === dKey(now);
                        const feriesDay = getFeries(d.getFullYear());
                        const isFer = !!feriesDay[k];
                        const absent = countAbsents(k);
                        return <th className={isToday ? "today-head" : undefined} key={i} style={{ padding: "10px 4px", textAlign: "center", fontSize: 10, fontWeight: 600, background: isToday ? "rgba(99,102,241,0.18)" : isFer ? "rgba(245,158,11,0.12)" : wk ? "var(--wkhead)" : "var(--thead)", color: isToday ? "var(--tToday)" : isFer ? "var(--tAccA)" : wk ? "var(--wktext)" : "var(--t94a3b8)", borderBottom: `2px solid ${isToday ? "#6366f1" : isFer ? "rgba(245,158,11,0.42)" : "rgba(var(--ink),0.09)"}`, borderLeft: "1px solid rgba(var(--ink),0.09)" }}>
                          <div style={{ height: 24, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, marginBottom: 4 }}>
                            {!wk && !isFer && absent > 0 && (
                              <div style={{ fontSize: 10, color: "#fff", fontWeight: 800,
                                background: absent >= 4 ? "linear-gradient(135deg,#dc2626,#ef4444)" : absent >= 2 ? "linear-gradient(135deg,#ea580c,#f97316)" : "linear-gradient(135deg,#4f46e5,#818cf8)",
                                borderRadius: 99, minWidth: 20, height: 20, padding: "0 5px",
                                display: "flex", alignItems: "center", justifyContent: "center",
                                boxShadow: absent >= 4 ? "0 2px 8px rgba(220,38,38,0.45)" : absent >= 2 ? "0 2px 8px rgba(234,88,12,0.45)" : "0 2px 8px rgba(99,102,241,0.45)",
                              }}>{absent}</div>
                            )}
                          </div>
                          <div style={{ textTransform: "uppercase", letterSpacing: "0.5px" }}>{DAYS_FR[i]}</div>
                          <div style={{ fontSize: 20, fontWeight: 800, color: isToday ? "var(--tToday)" : isFer ? "var(--tAccA)" : wk ? "var(--wktext)" : "var(--te6ebf5)", marginTop: 2 }}>{d.getDate()}</div>
                          <div style={{ fontSize: 10, color: "#64748b" }}>{MONTHS_FR[d.getMonth()].slice(0, 3)}</div>
                          {isFer && <div style={{ fontSize: 9, color: "var(--tfbbf24)", marginTop: 2 }} title={feriesDay[k]}><span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><FerieCal s={10} />{feriesDay[k]}</span></div>}
                        </th>;
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {agentsByTeam.map(([teamName, teamAgents], teamIdx) => {
                      return (
                        <React.Fragment key={teamName}>
                          {(() => {
                            const tp = teamPalette(teamName); return (
                              <tr
                                draggable={isAdmin}
                                onDragStart={e => { e.stopPropagation(); setDragTeamName(teamName); e.dataTransfer.effectAllowed = "move"; }}
                                onDragOver={e => { e.preventDefault(); setDragOverTeamName(teamName); }}
                                onDragLeave={() => setDragOverTeamName(null)}
                                onDrop={e => { e.preventDefault(); e.stopPropagation(); if (dragTeamName) reorderTeam(dragTeamName, teamName); setDragTeamName(null); setDragOverTeamName(null); }}
                                onDragEnd={() => { setDragTeamName(null); setDragOverTeamName(null); }}
                                style={{ background: dragOverTeamName === teamName ? tp.border + "30" : tp.header, borderBottom: "2px solid " + tp.border, cursor: isAdmin || isManager ? "grab" : "default", opacity: dragTeamName === teamName ? 0.5 : 1 }}>
                                <td colSpan={8} style={{ padding: "0 0 0 14px", fontSize: 10, fontWeight: 800, color: tp.text, textTransform: "uppercase", letterSpacing: "1.2px", height: 28, position: "relative", overflow: "hidden" }}>
                                  <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 3, background: `linear-gradient(180deg,${tp.border},${tp.accent})` }} />
                                  {(isAdmin || isManager) && <span style={{ marginRight: 6, opacity: 0.5, fontSize: 11 }}>⠿</span>}
                                  🏢 {teamName}
                                </td>
                              </tr>
                            );
                          })()}
                          {teamAgents.map((agent, i) => {
                            // Calculer l'index DIRECTEMENT depuis sortedAgents (plus fiable)
                            // Tri désactivé
                            const tp = teamPalette(teamName);
                            const rowBg = tp.row;
                            return (
                              <tr key={agent.id} style={{ height: 38, background: selectedAgentRow === agent.id ? tp.border + "18" : rowBg, transition: "all 0.25s ease", borderBottom: "1px solid " + tp.border + "40", opacity: selectedAgentRow && selectedAgentRow !== agent.id ? 0.55 : 1 }}>
                                <td
                                  onClick={() => setSelectedAgentRow(selectedAgentRow === agent.id ? null : agent.id)}
                                  draggable={isAdmin}
                                  onDragStart={e => { if (!isAdmin && !isManager) return; e.stopPropagation(); setDragAgentId(agent.id); e.dataTransfer.effectAllowed = "move"; }}
                                  onDragOver={e => { if ((!isAdmin && !isManager) || !dragAgentId) return; e.preventDefault(); setDragOverAgentId(agent.id); }}
                                  onDragLeave={() => setDragOverAgentId(null)}
                                  onDrop={e => { e.preventDefault(); e.stopPropagation(); if (dragAgentId) dragReorder(dragAgentId, agent.id); setDragAgentId(null); setDragOverAgentId(null); }}
                                  onDragEnd={() => { setDragAgentId(null); setDragOverAgentId(null); }}
                                  style={{ display: "flex", alignItems: "center", height: "100%", minHeight: 36, gap: 6, paddingLeft: 6, opacity: dragAgentId === agent.id ? 0.4 : 1, background: dragOverAgentId === agent.id ? "rgba(99,102,241,0.18)" : "inherit", transition: "background 0.15s, opacity 0.15s", cursor: isAdmin || isManager ? "grab" : "pointer" }}>
                                  {(isAdmin || isManager) && <span style={{ fontSize: 13, color: "#64748b", flexShrink: 0, cursor: "grab", userSelect: "none", marginRight: 6 }}>⠿</span>}
                                  <div style={{ width: 24, height: 24, borderRadius: "50%", background: teamGradient(agent.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 9, fontWeight: 700, flexShrink: 0, boxShadow: selectedAgentRow === agent.id ? "0 0 0 2px #3b82f6" : "none" }}>{agent.avatar}</div>
                                  <div style={{ minWidth: 0, flex: 1, marginLeft: 7 }}>
                                    <div style={{ fontSize: 13, fontWeight: 700, color: agent.id === currentUser.id ? "var(--tToday)" : selectedAgentRow === agent.id ? "var(--tToday)" : "var(--te6ebf5)", whiteSpace: "nowrap", letterSpacing: "0.3px" }}>{agent.name} {agent.role === "manager" && <ManagerBadge />}</div>
                                  </div>
                                </td>
                                {weekDays.map((d, i) => {
                                  const k = dKey(d), wk = d.getDay() === 0 || d.getDay() === 6;
                                  const feriesDay = getFeries(d.getFullYear());
                                  const isFer = !!feriesDay[k];
                                  const leave = getLeaveForKey(agent.id, k);
                                  const inSel = isWeekInSel(agent.id, k);
                                  const isToday = k === dKey(now);
                                  const agentCanPresence = !!agents.find(a => a.id === agent.id)?.can_book_presence_sites;
                                  const canInteract = (filterMode === "astreinte" ? (canManageAstreintes && !wk) : (isManager || (currentUser.id === agent.id && (agentCanPresence || filterMode !== "presence")))) && !wk && (!isFer || isManager);
                                  const pLeaveW = filterMode === "all" && !wk && !isFer ? (leaves[agent.id]?.[k + "__presence"]) : null;
                                  const cellTipW = isFer ? null
                                    : leave && isHalfDay(leave) ? `${leave.label} — ${getHalfDayPeriod(leave) === "matin" ? "Matin" : "Après-midi"}`
                                    : leave && isExceptional(leave, leaveTypes) ? `🎯 ${leave.label}${leave.reason ? " · " + leave.reason.replace(/^\[.*?\]\s*/, "") : ""}`
                                    : leave ? leave.label
                                    : pLeaveW ? `${pLeaveW.label}${pLeaveW.status === "pending" ? " · En attente" : ""}` : null;
                                  return <td key={i}
                                    onClick={() => canInteract && handleWeekCellClick(agent.id, d)}
                                    onContextMenu={e => !wk && handleWeekCellRightClick(e, agent.id, d)}
                                    onMouseEnter={() => { if (weekSelAgent === agent.id) setWeekHovered(k); }}
                                    onMouseLeave={() => setWeekHovered(null)}
                                    data-bulk={wk || isFer ? undefined : `${agent.id}|${k}`}
                                      className={(isToday ? "today-cell " : "") + (canInteract ? "cell-hover" : "")}
                                    data-tip={cellTipW || undefined}
                                    style={{ padding: "2px 2px", textAlign: "center", cursor: canInteract ? "pointer" : "default", background: wk ? tp.wk : isFer ? "rgba(245,158,11,0.10)" : inSel ? "rgba(99,102,241,0.22)" : isToday ? "rgba(99,102,241,0.08)" : rowBg, border: isToday ? "1px solid rgba(99,102,241,0.25)" : "1px solid " + tp.border + "30", height: 38, verticalAlign: "middle", transition: "all 0.3s ease", boxShadow: selectedAgentRow === agent.id ? "inset 0 2px 0 " + tp.border + ", inset 0 -2px 0 " + tp.border + (i === 0 ? ", inset 3px 0 0 " + tp.border : "") + (i === 6 ? ", inset -3px 0 0 " + tp.border : "") : "none" }}>
                                    {isFer && !wk && <div style={{ width: "calc(100% - 4px)", height: 24, margin: "0 2px", background: "rgba(251,191,36,0.15)", border: "1px dashed var(--tAccA)", borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center" }}>{leave && isRttLeave(leave) ? <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: "0.4px", color: "var(--tAccA)" }}>{isHalfDay(leave) ? "½ RTT" : "RTT"}</span> : <FerieCal s={13} />}</div>}
                                    {leave && !wk && !isFer && (
                                      isExceptional(leave, leaveTypes) ? (
                                        <div className="half-tooltip" data-tip={`🎯 ${leave.label}${leave.reason ? " · " + leave.reason.replace(/^\[.*?\]\s*/,"") : ""}`} style={{
                                          width: "calc(100% - 4px)", height: 24, margin: "0 2px", borderRadius: 4,
                                          background: leave.status === "pending" ? `repeating-linear-gradient(45deg,${leave.color}55,${leave.color}55 5px,${leave.color}22 5px,${leave.color}22 10px)` : leave.color,
                                          border: leave.status === "pending" ? `1.5px dashed ${leave.color}` : "none",
                                          boxShadow: leave.status === "pending" ? "none" : `0 1px 4px ${leave.color}60`,
                                          
                                        }} />
                                      ) : filterMode === "presence" && isPresenceCode(leave.code, leave.label) ? (
                                        <div style={{
                                          width: "calc(100% - 4px)", height: 24, margin: "0 2px", borderRadius: 5, overflow: "hidden", position: "relative",
                                          background: leave.status === "pending" ? "var(--t2a2a2e)" : leave.color,
                                          border: `1.5px solid ${leave.color}`,
                                          boxShadow: leave.status === "pending" ? "none" : `0 1px 3px ${leave.color}40`
                                        }}>
                                          {leave.status !== "pending" && <div style={{ position: "absolute", inset: 0, background: "rgba(var(--ink),0.12)" }} />}
                                          <div style={{ position: "relative", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.2px", textShadow: leave.status === "pending" ? "none" : "0 1px 1px rgba(0,0,0,0.4)", color: leave.status === "pending" ? `color-mix(in srgb, ${leave.color} 62%, var(--team-text-mix))` : "#fff", textTransform: "uppercase" }}>
                                              {leave.status === "pending" ? "…" : leave.label.slice(0, 1).toUpperCase()}
                                            </span>
                                          </div>
                                        </div>
                                      ) : isHalfDay(leave) && leave.status === "pending" ? (
                                        <div className="half-tooltip" data-tip={`${leaveAbbr(leave.label)} · ${getHalfDayPeriod(leave) === "matin" ? "Matin" : "Après-midi"}`} style={{ width: "calc(100% - 4px)", height: 24, margin: "0 2px", borderRadius: 5, display: "flex", alignItems: "center", justifyContent: "center", background: hexToLight(leave.color), border: `1px dashed ${leave.color}` }}>
                                          <span style={{ fontSize: 10, fontWeight: 800, color: leave.color }}>?</span>
                                        </div>
                                      ) : isHalfDay(leave) ? (
                                        <div className="half-tooltip" data-tip={`${leaveAbbr(leave.label)} · ${getHalfDayPeriod(leave) === "matin" ? "Matin" : "Après-midi"}`} style={{ display: "contents" }}>
                                          <HalfDayCell color={leave.color} label={leaveAbbr(leave.label).replace("½", "").trim()} isMatin={getHalfDayPeriod(leave) === "matin"} size={24} fontSize={10} pad={2} />
                                        </div>
                                      ) : (
                                        <div style={{
                                          width: "calc(100% - 4px)", height: 24, margin: "0 2px",
                                          background: filterMode === "presence" ? hexToLight(leave.color) : (leave.status === "pending" ? hexToLight(leave.color) : leave.color),
                                          borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center",
                                          border: filterMode === "presence" ? `1px dashed ${leave.color}` : (leave.status === "pending" ? `1px dashed ${leave.color}` : "none"),
                                          opacity: filterMode === "presence" ? 0.75 : 1,
                                          boxShadow: filterMode !== "presence" && leave.status !== "pending" ? `0 1px 3px ${leave.color}30` : "none"
                                        }}>
                                          <span style={{
                                            fontSize: 10, fontWeight: 800, textShadow: filterMode === "presence" || leave.status === "pending" ? "none" : "0 1px 1px rgba(0,0,0,0.4)",
                                            color: filterMode === "presence" || leave.status === "pending" ? `color-mix(in srgb, ${leave.color} 62%, var(--team-text-mix))` : "#fff"
                                          }}>
                                            {leave.status === "pending" ? "?" : leaveAbbr(leave.label)}
                                          </span>
                                        </div>
                                      )
                                    )}
                                    {inSel && !leave && !isFer && <div style={{ width: "calc(100% - 4px)", height: 24, margin: "0 2px", borderRadius: 5, background: "rgba(99,102,241,0.18)", border: "1px solid #818cf8" }} />}
                                    {/* ── INDICATEUR PRÉSENCE SITE en mode Planning (semaine) ── */}
                                    {filterMode === "all" && !wk && !isFer && (() => {
                                      const pLeave = leaves[agent.id]?.[k + "__presence"];
                                      if (!pLeave || (pLeave.status !== "approved" && pLeave.status !== "pending")) return null;
                                      const siteColor = (pLeave.code || "").toLowerCase() === "rueil" || (pLeave.label || "").toLowerCase() === "rueil"
                                        ? (leaveTypes.find(t => (t.code || "").toLowerCase() === "rueil")?.color || "#0d9488")
                                        : (leaveTypes.find(t => (t.code || "").toLowerCase() === "paris")?.color || "#5B8DEF");
                                      const tipText = `${pLeave.label}${pLeave.status === "pending" ? " · En attente" : ""}`;
                                      return (
                                        <div
                                          className="half-tooltip"
                                          data-tip={tipText}
                                          onContextMenu={e => { e.preventDefault(); e.stopPropagation(); if (pLeave.leaveId && (isManager || currentUser.id === agent.id)) { setPresenceContextMenu({ x: e.clientX, y: e.clientY, agentId: agent.id, dateKey: k, leaveId: pLeave.leaveId, label: pLeave.label, color: siteColor, leaveStart: pLeave.leaveStart, leaveEnd: pLeave.leaveEnd, leaveCode: pLeave.leaveCode || pLeave.code }); } }}
                                          style={{
                                            position: "absolute", bottom: 1, left: 1, right: 1, height: 5,
                                            borderRadius: 3, cursor: "context-menu",
                                            background: pLeave.status === "pending"
                                              ? `repeating-linear-gradient(90deg,${siteColor} 0,${siteColor} 3px,transparent 3px,transparent 6px)`
                                              : siteColor,
                                            opacity: pLeave.status === "pending" ? 0.6 : 0.9,
                                            boxShadow: `0 0 4px ${siteColor}60`,
                                          }} />
                                      );
                                    })()}
                                  </td>;
                                })}
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      );
                    })}
                    {/* ── LIGNE TOTAUX PRÉSENCES SITE (semaine) ── */}
                    {filterMode !== "astreinte" && (() => {
                      const rueilColor = leaveTypes.find(t => (t.code || "").toLowerCase() === "rueil")?.color || "#0d9488";
                      const parisColor = leaveTypes.find(t => (t.code || "").toLowerCase() === "paris")?.color || "#5B8DEF";
                      const hasAnyPresence = weekDays.some(d => {
                        const k = dKey(d), wk = d.getDay() === 0 || d.getDay() === 6;
                        return !wk && (countPresence(k, "rueil") + countPresence(k, "paris")) > 0;
                      });
                      if (!hasAnyPresence) return null;
                      return (
                        <tr style={{ height: 42, background: "linear-gradient(135deg,rgba(20,184,166,0.14),rgba(20,184,166,0.14))", borderTop: "2px solid #0d9488" }}>
                          <td style={{ width: 236, padding: "0 10px", verticalAlign: "middle", fontSize: 11, fontWeight: 700, color: "var(--t6ee7b7)", whiteSpace: "nowrap", background: "linear-gradient(135deg,rgba(20,184,166,0.14),rgba(20,184,166,0.14))", borderRight: "1px solid rgba(20,184,166,0.38)" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              🏢 Présences site
                              <span style={{ fontSize:10, color:rueilColor, fontWeight:700 }}>R</span>
                              <span style={{ fontSize:10, color:parisColor, fontWeight:700 }}>P</span>
                            </div>
                          </td>
                          {weekDays.map((d, i) => {
                            const k = dKey(d), wk = d.getDay() === 0 || d.getDay() === 6;
                            const feriesDay = getFeries(d.getFullYear()), isFer = !!feriesDay[k];
                            const nR = countPresence(k, "rueil"), nP = countPresence(k, "paris"), tot = nR + nP;
                            return (
                              <td key={i} style={{ textAlign: "center", background: wk ? "rgba(20,184,166,0.14)" : isFer ? "rgba(20,184,166,0.14)" : tot > 0 ? "rgba(20,184,166,0.14)" : "transparent", border: "1px solid rgba(20,184,166,0.38)", height: 42, verticalAlign: "middle" }}>
                                {!wk && !isFer && tot > 0 && (
                                  <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:3 }}>
                                    {nR > 0 && (
                                      <div style={{ display:"flex", alignItems:"center", gap:3 }}>
                                        <span style={{ fontSize:9, fontWeight:800, color:rueilColor, lineHeight:1 }}>R</span>
                                        <span style={{ fontSize:13, fontWeight:800, color:rueilColor, lineHeight:1 }}>{nR}</span>
                                      </div>
                                    )}
                                    {nP > 0 && (
                                      <div style={{ display:"flex", alignItems:"center", gap:3 }}>
                                        <span style={{ fontSize:9, fontWeight:800, color:parisColor, lineHeight:1 }}>P</span>
                                        <span style={{ fontSize:13, fontWeight:800, color:parisColor, lineHeight:1 }}>{nP}</span>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })()}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )
        }

        {
          view === "validations" && (
            <ValidationsView
              isManager={isManager}
              isAdmin={isAdmin}
              requests={validationRequests}
              pendingRequests={pendingRequests}
              myRequests={myRequests}
              onApprove={approveRequest}
              onReject={(id) => { setRejectModal(id); setRejectComment(""); }}
              onClearHistory={async () => {
                const toDelete = requests.filter(r => r.status === "rejected");
                setRequests(prev => prev.filter(r => r.status !== "rejected"));
                await Promise.all(toDelete.map(r => apiFetch(`/leaves/${r.id}`, token, { method: "DELETE" }).catch(() => { })));
                await loadRequests(token);
                showNotif("Historique des validations effacé ✅");
              }}
              onClearPlanningData={async () => {
                const allLeaves = requests;
                setRequests([]);
                setLeaves({});
                setAstreintes({});
                localStorage.removeItem("astreintes");
                await Promise.all(allLeaves.map(r => apiFetch(`/leaves/${r.id}`, token, { method: "DELETE" }).catch(() => { })));
                await loadRequests(token);
                showNotif("Données du planning et astreintes supprimées ✅");
              }}
            />
          )
        }

        {
          view === "stats" && (
            <div style={{ padding: 24, animation: "viewFadeIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)" }}>
              {(() => {
                /* ── Calculs agent ── */
                const selAgent = selectedAgentForStats ? agents.find(a => a.id === selectedAgentForStats) : null;
                const teamMap = {};
                agents.filter(a => a.role !== "admin").forEach(a => {
                  const t = a.team || "Sans équipe";
                  if (!teamMap[t]) teamMap[t] = [];
                  teamMap[t].push(a);
                });
                const filteredAgents = statsAgentSearch
                  ? agents.filter(a => a.role !== "admin" && (a.name.toLowerCase().includes(statsAgentSearch.toLowerCase()) || (a.team || "").toLowerCase().includes(statsAgentSearch.toLowerCase())))
                  : null;

                /* ── Calculs dates ── */
                const displayAgentIdForPicker = isManager ? (selectedAgentForStats || currentUser.id) : currentUser.id;
                const agentLeaves = leaves[displayAgentIdForPicker] || {};
                const monthsWithLeaves = {};
                Object.entries(agentLeaves).forEach(([dateKey]) => {
                  if (dateKey.endsWith("__presence")) return;
                  const [y, m] = dateKey.split("-");
                  const key = `${y}-${m}`;
                  if (!monthsWithLeaves[key]) monthsWithLeaves[key] = { year: parseInt(y), month: parseInt(m) - 1 };
                });
                const yearsAvailable = [...new Set(Object.values(monthsWithLeaves).map(x => x.year))].sort((a, b) => b - a);
                if (!yearsAvailable.includes(year)) yearsAvailable.push(year);
                yearsAvailable.sort((a, b) => b - a);
                const navMonth = statsFilter === "custom" && statsCustomMonth ? statsCustomMonth.month : month;
                const navYear = statsFilter === "custom" && statsCustomMonth ? statsCustomMonth.year : year;
                const isYearMode = statsFilter === "year";
                function navPrev() {
                  setStatsPickerOpen(false);
                  if (isYearMode) return;
                  let nm = navMonth - 1, ny = navYear;
                  if (nm < 0) { nm = 11; ny--; }
                  if (nm === month && ny === year) { setStatsFilter("month"); setStatsCustomMonth(null); }
                  else { setStatsFilter("custom"); setStatsCustomMonth({ year: ny, month: nm }); }
                }
                function navNext() {
                  setStatsPickerOpen(false);
                  if (isYearMode) return;
                  let nm = navMonth + 1, ny = navYear;
                  if (nm > 11) { nm = 0; ny++; }
                  if (nm === month && ny === year) { setStatsFilter("month"); setStatsCustomMonth(null); }
                  else { setStatsFilter("custom"); setStatsCustomMonth({ year: ny, month: nm }); }
                }

                return (
                  <div style={{ background: "linear-gradient(145deg,var(--t222226),var(--t2a2a2f))", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 18, padding: "16px 20px", marginBottom: 20, boxShadow: "0 4px 20px rgba(63,118,174,0.06), 0 1px 3px rgba(0,0,0,0.04)", display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }} onClick={e => e.stopPropagation()}>

                    {/* ── Sélecteur agent (managers uniquement) ── */}
                    {isManager && (<>
                      <div style={{ position: "relative", flexShrink: 0 }}>
                        <div style={{ fontSize: 9, fontWeight: 800, color: "var(--t7f8cab)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: 6, display: "flex", alignItems: "center", gap: 5 }}>
                          <span style={{ width: 3, height: 11, background: "linear-gradient(180deg,#3F76AE,var(--t5a92c8))", borderRadius: 2, display: "inline-block" }} /> Agent
                        </div>
                        <div onClick={() => { setStatsAgentDropOpen(p => !p); setStatsAgentSearch(""); }}
                          style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", borderRadius: 12, border: statsAgentDropOpen ? "1.5px solid #3F76AE" : "1.5px solid rgba(var(--ink),0.08)", background: statsAgentDropOpen ? "rgba(63,118,174,0.18)" : "var(--t222226)", cursor: "pointer", boxShadow: statsAgentDropOpen ? "0 0 0 4px rgba(63,118,174,0.1)" : "0 1px 3px rgba(0,0,0,0.04)", transition: "all 0.2s ease", userSelect: "none", minWidth: 210 }}>
                          {selAgent ? (<>
                            <div style={{ width: 24, height: 24, borderRadius: "50%", background: teamGradient(selAgent.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 9, fontWeight: 700, flexShrink: 0, boxShadow: "0 2px 6px rgba(0,0,0,0.15)" }}>{selAgent.avatar}</div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--tA9CCEC)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{selAgent.name}</div>
                              <div style={{ fontSize: 10, color: "var(--t7f8cab)" }}>{selAgent.team}</div>
                            </div>
                          </>) : (<>
                            <div style={{ width: 24, height: 24, borderRadius: "50%", background: teamGradient(currentUser.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 9, fontWeight: 700, flexShrink: 0, boxShadow: "0 2px 6px rgba(0,0,0,0.15)" }}>{currentUser.avatar}</div>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--tA9CCEC)" }}>{currentUser.first_name} {currentUser.last_name}</div>
                              <div style={{ fontSize: 10, color: "var(--t7f8cab)" }}>Mon profil</div>
                            </div>
                          </>)}
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--t7f8cab)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, transform: statsAgentDropOpen ? "rotate(180deg)" : "rotate(0)", transition: "transform 0.25s ease" }}><polyline points="6 9 12 15 18 9"/></svg>
                        </div>
                        {statsAgentDropOpen && (
                          <div style={{ position: "absolute", top: "calc(100% + 8px)", left: 0, right: 0, ...POPUP_SURFACE, borderRadius: 16, zIndex: 9999, overflow: "hidden", animation: "slideIn 0.18s cubic-bezier(0.34,1.56,0.64,1)", minWidth: 230 }}>
                            <div style={{ padding: "10px 12px", borderBottom: "1px solid rgba(var(--ink),0.08)", position: "sticky", top: 0, background: "var(--t26262a)", zIndex: 1 }}>
                              <div style={{ position: "relative" }}>
                                <svg style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", flexShrink: 0 }} width="14" height="14" viewBox="0 0 20 20" fill="none">
                                  <circle cx="8.5" cy="8.5" r="5.5" stroke="var(--t7f8cab)" strokeWidth="2" />
                                  <path d="M13 13l3.5 3.5" stroke="var(--t7f8cab)" strokeWidth="2" strokeLinecap="round" />
                                </svg>
                                <input autoFocus value={statsAgentSearch} onChange={e => setStatsAgentSearch(e.target.value)} placeholder="Rechercher un agent ou une équipe..."
                                  style={{ width: "100%", padding: "9px 34px 9px 34px", border: "1.5px solid rgba(var(--ink),0.15)", borderRadius: 10, background: "var(--t222226)", fontSize: 12, color: "var(--te2e8f0)", outline: "none", boxSizing: "border-box", transition: "border-color 0.15s" }}
                                  onFocus={e => e.target.style.borderColor = "#3F76AE"}
                                  onBlur={e => e.target.style.borderColor = "var(--tc7d0e2)"}
                                />
                                {statsAgentSearch && (
                                  <button onClick={() => setStatsAgentSearch("")} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", border: "none", background: "rgba(148,163,184,0.15)", borderRadius: "50%", width: 18, height: 18, cursor: "pointer", color: "var(--t9aa6bd)", fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1, padding: 0 }}>✕</button>
                                )}
                              </div>
                            </div>
                            <div style={{ maxHeight: 320, overflowY: "auto" }}>
                              {(!statsAgentSearch) && (
                                <button onClick={() => { setSelectedAgentForStats(null); setStatsAgentDropOpen(false); }}
                                  style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "10px 14px", border: "none", background: !selectedAgentForStats ? "rgba(63,118,174,0.25)" : "none", cursor: "pointer", borderBottom: "1px solid rgba(var(--ink),0.12)" }}
                                  onMouseEnter={e => { if (selectedAgentForStats) e.currentTarget.style.background = "rgba(var(--ink),0.06)"; }}
                                  onMouseLeave={e => { if (selectedAgentForStats) e.currentTarget.style.background = "none"; }}>
                                  <div style={{ width: 30, height: 30, borderRadius: "50%", background: teamGradient(currentUser.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 10, fontWeight: 700, flexShrink: 0 }}>{currentUser.avatar}</div>
                                  <div style={{ flex: 1, textAlign: "left" }}>
                                    <div style={{ fontSize: 11, fontWeight: 600, color: "var(--te2e8f0)" }}>{currentUser.first_name} {currentUser.last_name}</div>
                                    <div style={{ fontSize: 10, color: "var(--t9aa6bd)" }}>Mon profil</div>
                                  </div>
                                  {!selectedAgentForStats && <span style={{ color: "#3F76AE", fontSize: 13, fontWeight: 700 }}>✓</span>}
                                </button>
                              )}
                              {filteredAgents ? filteredAgents.map(a => (
                                <button key={a.id} onClick={() => { setSelectedAgentForStats(a.id); setStatsAgentDropOpen(false); }}
                                  style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "9px 14px", border: "none", background: selectedAgentForStats === a.id ? "rgba(63,118,174,0.25)" : "none", cursor: "pointer" }}
                                  onMouseEnter={e => { if (selectedAgentForStats !== a.id) e.currentTarget.style.background = "rgba(var(--ink),0.06)"; }}
                                  onMouseLeave={e => { if (selectedAgentForStats !== a.id) e.currentTarget.style.background = selectedAgentForStats === a.id ? "rgba(63,118,174,0.25)" : "none"; }}>
                                  <div style={{ width: 30, height: 30, borderRadius: "50%", background: teamGradient(a.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 10, fontWeight: 700, flexShrink: 0 }}>{a.avatar}</div>
                                  <div style={{ flex: 1, textAlign: "left" }}>
                                    <div style={{ fontSize: 12, fontWeight: 600, color: "var(--te2e8f0)" }}>{a.name}</div>
                                    <div style={{ fontSize: 10, color: "var(--t9aa6bd)" }}>{a.team}</div>
                                  </div>
                                  {selectedAgentForStats === a.id && <span style={{ color: "#3F76AE", fontSize: 13, fontWeight: 700 }}>✓</span>}
                                </button>
                              )) : Object.entries(teamMap).sort(([a], [b]) => a.localeCompare(b)).map(([teamName, teamAgents]) => {
                                const tp = teamPalette(teamName);
                                return (
                                  <div key={teamName}>
                                    <div style={{ padding: "6px 14px 4px", fontSize: 10, fontWeight: 800, color: tp.border, textTransform: "uppercase", letterSpacing: "0.6px", background: "rgba(var(--ink),0.04)", borderTop: "1px solid rgba(var(--ink),0.12)" }}>{teamName}</div>
                                    {teamAgents.map(a => (
                                      <button key={a.id} onClick={() => { setSelectedAgentForStats(a.id); setStatsAgentDropOpen(false); }}
                                        style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "9px 14px", border: "none", background: selectedAgentForStats === a.id ? "rgba(63,118,174,0.25)" : "none", cursor: "pointer" }}
                                        onMouseEnter={e => { if (selectedAgentForStats !== a.id) e.currentTarget.style.background = "rgba(var(--ink),0.06)"; }}
                                        onMouseLeave={e => { if (selectedAgentForStats !== a.id) e.currentTarget.style.background = selectedAgentForStats === a.id ? "rgba(63,118,174,0.25)" : "none"; }}>
                                        <div style={{ width: 30, height: 30, borderRadius: "50%", background: teamGradient(a.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 10, fontWeight: 700, flexShrink: 0 }}>{a.avatar}</div>
                                        <div style={{ flex: 1, textAlign: "left" }}>
                                          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--te2e8f0)" }}>{a.name}</div>
                                        </div>
                                        {selectedAgentForStats === a.id && <span style={{ color: "#3F76AE", fontSize: 13, fontWeight: 700 }}>✓</span>}
                                      </button>
                                    ))}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* ── Séparateur vertical ── */}
                      <div style={{ width: 1, height: 38, background: "linear-gradient(180deg,transparent,rgba(var(--ink),0.08),transparent)", flexShrink: 0 }} />
                    </>)}

                    {/* ── Navigateur mois ‹ / label / › ── */}
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, flexShrink: 0 }}>
                      <div style={{ fontSize: 9, fontWeight: 800, color: "var(--t7f8cab)", textTransform: "uppercase", letterSpacing: "1px", display: "flex", alignItems: "center", gap: 5 }}>
                        <span style={{ width: 3, height: 11, background: "linear-gradient(180deg,#3F76AE,var(--t5a92c8))", borderRadius: 2, display: "inline-block" }} /> Période
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ display: "flex", alignItems: "center", background: "var(--t222226)", borderRadius: 12, border: !isYearMode ? "1.5px solid #3F76AE" : "1.5px solid rgba(var(--ink),0.08)", overflow: "visible", boxShadow: !isYearMode ? "0 2px 12px rgba(63,118,174,0.16)" : "0 1px 3px rgba(0,0,0,0.04)", transition: "all 0.2s" }}>
                          <button onClick={navPrev} title="Mois précédent"
                            style={{ padding: "7px 11px", border: "none", borderRight: "1px solid var(--t2a2a2f)", background: "none", cursor: "pointer", color: !isYearMode ? "#3F76AE" : "#4a5678", fontSize: 15, fontWeight: 700, lineHeight: 1, userSelect: "none", borderRadius: "10px 0 0 10px", transition: "background 0.15s" }}
                            onMouseEnter={e => { if (!isYearMode) e.currentTarget.style.background = "rgba(63,118,174,0.18)"; }}
                            onMouseLeave={e => e.currentTarget.style.background = "none"}>‹</button>
                          <div style={{ position: "relative" }} onClick={e => e.stopPropagation()}>
                            <button
                              onClick={() => { if (!isYearMode) { setStatsFilter("month"); setStatsCustomMonth(null); } setStatsPickerOpen(p => !p); }}
                              style={{ padding: "7px 14px", border: "none", background: statsPickerOpen && !isYearMode ? "rgba(63,118,174,0.18)" : "none", color: !isYearMode ? "var(--tA9CCEC)" : "var(--t7f8cab)", cursor: !isYearMode ? "pointer" : "default", fontSize: 13, fontWeight: 700, minWidth: 140, textAlign: "center", whiteSpace: "nowrap", letterSpacing: "0.2px", transition: "background 0.15s", display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, opacity: 0.7 }}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                              {MONTHS_FR[navMonth]} {navYear}
                              {!isYearMode && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.5, transform: statsPickerOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}><polyline points="6 9 12 15 18 9"/></svg>}
                            </button>
                            {statsPickerOpen && (
                              <div style={{ position: "absolute", top: "calc(100% + 10px)", left: "50%", transform: "translateX(-50%)", ...POPUP_SURFACE, borderRadius: 18, zIndex: 9999, width: 280, animation: "slideIn 0.18s cubic-bezier(0.34,1.56,0.64,1)" }}>
                                {yearsAvailable.map(yr => (
                                  <div key={yr}>
                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px 9px", borderBottom: "1px solid rgba(var(--ink),0.08)", background: "rgba(var(--ink),0.03)", borderRadius: yr === yearsAvailable[0] ? "18px 18px 0 0" : 0 }}>
                                      <span style={{ fontSize: 13, fontWeight: 800, color: "var(--te2e8f0)" }}>{yr}</span>
                                      <span style={{ fontSize: 9.5, color: "var(--t9aa6bd)", fontWeight: 600 }}>{Object.values(monthsWithLeaves).filter(x => x.year === yr).length} mois actifs</span>
                                    </div>
                                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 5, padding: "11px 13px 13px" }}>
                                      {Array.from({ length: 12 }, (_, mi) => {
                                        const hasLeave = !!monthsWithLeaves[`${yr}-${String(mi + 1).padStart(2, "0")}`];
                                        const isAct = (!isYearMode && navYear === yr && navMonth === mi);
                                        const isCurrMth = yr === year && mi === month;
                                        return (
                                          <button key={mi}
                                            onClick={() => {
                                              if (mi === month && yr === year) { setStatsFilter("month"); setStatsCustomMonth(null); }
                                              else { setStatsFilter("custom"); setStatsCustomMonth({ year: yr, month: mi }); }
                                              setStatsPickerOpen(false);
                                            }}
                                            style={{ padding: "8px 4px", borderRadius: 9, border: isAct ? "2px solid #3F76AE" : isCurrMth ? "1.5px solid rgba(165,180,252,0.45)" : "1.5px solid transparent", background: isAct ? "linear-gradient(135deg,#3F76AE,var(--t5a92c8))" : isCurrMth ? "rgba(63,118,174,0.18)" : "none", color: isAct ? "#fff" : isCurrMth ? "var(--tA9CCEC)" : hasLeave ? "rgba(var(--ink),0.08)" : "var(--tc7d0e2)", cursor: "pointer", fontSize: 11, fontWeight: isAct || isCurrMth ? 700 : hasLeave ? 600 : 400, textAlign: "center", transition: "all 0.15s", boxShadow: isAct ? "0 3px 10px rgba(63,118,174,0.35)" : "none" }}
                                            onMouseEnter={e => { if (!isAct) { e.currentTarget.style.background = "rgba(var(--ink),0.09)"; e.currentTarget.style.color = "var(--tA9CCEC)"; } }}
                                            onMouseLeave={e => { e.currentTarget.style.background = isAct ? "linear-gradient(135deg,#3F76AE,var(--t5a92c8))" : isCurrMth ? "rgba(63,118,174,0.18)" : "none"; e.currentTarget.style.color = isAct ? "#fff" : isCurrMth ? "var(--tA9CCEC)" : hasLeave ? "rgba(var(--ink),0.08)" : "var(--tc7d0e2)"; }}>
                                            {MONTHS_FR[mi].slice(0, 3)}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                          <button onClick={navNext} title="Mois suivant"
                            style={{ padding: "7px 11px", border: "none", borderLeft: "1px solid var(--t2a2a2f)", background: "none", cursor: "pointer", color: !isYearMode ? "#3F76AE" : "#4a5678", fontSize: 15, fontWeight: 700, lineHeight: 1, userSelect: "none", borderRadius: "0 10px 10px 0", transition: "background 0.15s" }}
                            onMouseEnter={e => { if (!isYearMode) e.currentTarget.style.background = "rgba(63,118,174,0.18)"; }}
                            onMouseLeave={e => e.currentTarget.style.background = "none"}>›</button>
                        </div>

                        {/* ── Séparateur ── */}
                        <div style={{ width: 1, height: 30, background: "linear-gradient(180deg,transparent,rgba(var(--ink),0.08),transparent)" }} />

                        {/* ── Bouton Année ── */}
                        <button
                          onClick={() => { setStatsFilter(isYearMode ? "month" : "year"); setStatsPickerOpen(false); }}
                          style={{ padding: "7px 14px", borderRadius: 11, border: isYearMode ? "1.5px solid #3F76AE" : "1.5px solid rgba(var(--ink),0.08)", background: isYearMode ? "linear-gradient(135deg,#3F76AE,var(--t5a92c8))" : "var(--t222226)", color: isYearMode ? "#fff" : "var(--t9aa6bd)", cursor: "pointer", fontSize: 12, fontWeight: 700, boxShadow: isYearMode ? "0 4px 14px rgba(63,118,174,0.38)" : "0 1px 3px rgba(0,0,0,0.04)", transition: "all 0.2s", whiteSpace: "nowrap", letterSpacing: "0.1px", display: "flex", alignItems: "center", gap: 6 }}
                          onMouseEnter={e => { if (!isYearMode) { e.currentTarget.style.borderColor = "#3F76AE"; e.currentTarget.style.color = "var(--tA9CCEC)"; e.currentTarget.style.background = "rgba(63,118,174,0.18)"; } }}
                          onMouseLeave={e => { if (!isYearMode) { e.currentTarget.style.borderColor = "rgba(var(--ink),0.08)"; e.currentTarget.style.color = "var(--t9aa6bd)"; e.currentTarget.style.background = "var(--t222226)"; } }}>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                          Année {navYear}
                        </button>
                      </div>
                    </div>

                  </div>
                );
              })()}

              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 18 }}>
                {loadingYearStats && (statsFilter === "year" || statsFilter === "custom") && (
                  <div style={{ gridColumn: "1 / -1", padding: 28, textAlign: "center" }}>
                    <div style={{ display: "inline-flex", alignItems: "center", gap: 10, padding: "13px 20px", background: "linear-gradient(135deg,rgba(63,118,174,0.18),var(--t2a2a2f))", border: "1px solid rgba(63,118,174,0.45)", borderRadius: 14, boxShadow: "0 4px 16px rgba(63,118,174,0.1)" }}>
                      <div style={{ width: 16, height: 16, border: "2.5px solid #3F76AE", borderTop: "2.5px solid transparent", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
                      <span style={{ fontSize: 12, color: "var(--tA9CCEC)", fontWeight: 600 }}>Chargement des statistiques de l'année…</span>
                    </div>
                  </div>
                )}
                {!loadingYearStats && (() => {
                  const displayAgentId = isManager ? (selectedAgentForStats || currentUser.id) : currentUser.id;
                  const displayAgent = agents.find(a => a.id === displayAgentId);
                  if (!displayAgent) return <div style={{ color: "var(--t7f8cab)", fontSize: 12 }}>Agent non trouvé</div>;
                  const counts = getStatsCounts(statsFilter, displayAgentId);
                  const veilleCpLT = leaveTypes.find(t => (t.code || "") === "veille_de_cp" || (t.label || "").toLowerCase() === "veille de cp");
                  const veilleEFerieLT = leaveTypes.find(t => (t.code || "") === "veille_de_ferie" || (t.label || "").toLowerCase() === "veille de férié");
                  const cpLT = leaveTypes.find(t => (t.code || "") === "cp" || (t.label || "").toLowerCase() === "congé payé" || (t.label || "").toUpperCase() === "CP");
                  const rttLT = leaveTypes.find(t => (t.code || "") === "rtt" || (t.label || "").toUpperCase() === "RTT");
                  const pontLT = leaveTypes.find(t => (t.code || "") === "pont" || (t.label || "").toLowerCase() === "pont");
                  const absenceLT = leaveTypes.find(t => (t.code || "") === "absence" || (t.label || "").toLowerCase() === "absence");
                  const stats = [
                    { key: "cp", label: "Congés Payés", color: cpLT?.color || "#3F76AE", icon: "sun", days: counts.cp },
                    { key: "rtt", quota: 10.5, label: "RTT", color: rttLT?.color || "#10b981", icon: "clock", days: counts.rtt },
                    { key: "pont", quota: 2, label: "Ponts", color: pontLT?.color || "#f59e0b", icon: "bridge", days: counts.pont },
                    { key: "absence", label: "Absences", color: absenceLT?.color || "#ef4444", icon: "x", days: counts.absence },
                    { key: "veille_cp", quota: 0.5, label: "Veille de CP", color: veilleCpLT?.color || "#4C86BD", icon: "moon", days: counts.veille_cp },
                    { key: "veille_ferie", quota: 0.5, label: "Veille de Férié", color: veilleEFerieLT?.color || "#f97316", icon: "star", days: counts.veille_ferie },
                  ];
                  const periodLabel = statsFilter === "month" ? `${MONTHS_FR[month]} ${year}` : statsFilter === "custom" && statsCustomMonth ? `${MONTHS_FR[statsCustomMonth.month]} ${statsCustomMonth.year}` : `Année ${year}`;
                  const totalDays = stats.reduce((s, x) => s + x.days, 0);
                  return (
                    <>
                      {/* Bandeau agent si manager */}
                      {isManager && selectedAgentForStats && (
                        <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 12, padding: "12px 18px", background: "linear-gradient(135deg,var(--t2a2a2f),var(--t2a2a2f))", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 14, marginBottom: 4, boxShadow: "0 2px 10px rgba(0,0,0,0.03)" }}>
                          <div style={{ width: 32, height: 32, borderRadius: "50%", background: teamGradient(displayAgent.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 11, fontWeight: 700, boxShadow: "0 2px 8px rgba(0,0,0,0.15)" }}>{displayAgent.avatar}</div>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--te2e8f0)" }}>{displayAgent.name}</div>
                            <div style={{ fontSize: 11, color: "var(--t7f8cab)" }}>{displayAgent.team} · {periodLabel}</div>
                          </div>
                          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6, padding: "5px 12px", background: "var(--t222226)", borderRadius: 99, border: "1px solid rgba(var(--ink),0.08)" }}>
                            <span style={{ fontSize: 14, fontWeight: 800, color: "var(--tA9CCEC)" }}>{totalDays.toLocaleString("fr-FR", { minimumFractionDigits: totalDays % 1 === 0 ? 0 : 1, maximumFractionDigits: 1 })}</span>
                            <span style={{ fontSize: 11, fontWeight: 600, color: "var(--t7f8cab)" }}>jours au total</span>
                          </div>
                        </div>
                      )}
                      {!(isManager && selectedAgentForStats) && (
                        <div className="sc-summary" style={{ gridColumn: "1 / -1" }}>
                          <span className="sc-summary-period">{periodLabel}</span>
                          <span className="sc-summary-total"><strong>{fmtDays(totalDays)}</strong> {totalDays > 1 ? "jours" : "jour"} au total</span>
                        </div>
                      )}
                      {stats.map(s => {
                        const isCp = s.key === "cp";
                        const todayPeriodYear = (new Date().getMonth() >= 5) ? new Date().getFullYear() : new Date().getFullYear() - 1;
                        const periodCurrent = `Juin ${todayPeriodYear} → Mai ${todayPeriodYear + 1}`;
                        const periodNext = `Juin ${todayPeriodYear + 1} → Mai ${todayPeriodYear + 2}`;
                        const quota = s.quota || 0;
                        const pct = quota > 0 ? Math.min(100, Math.round((s.days / quota) * 100)) : 0;
                        const over = quota > 0 && s.days > quota;
                        const isYear = statsFilter !== "month" && statsFilter !== "custom";
                        return (
                          <div key={s.key} className={"sc" + ((isCp ? counts.cp_current + counts.cp_next : s.days) === 0 ? " sc-zero" : "")} style={{ "--c": s.color }}>
                            <div className="sc-top">
                              <div className="sc-chip">{SC_ICONS[s.icon]}</div>
                              <div className="sc-label">{s.label}</div>
                            </div>
                            {isCp ? (
                              <div className="sc-periods">
                                <div className="sc-period">
                                  <div className="sc-period-label"><span className="sc-tag sc-tag-on">En cours</span>{periodCurrent}</div>
                                  <div className={"sc-value" + (counts.cp_current === 0 ? " is-zero" : "")}>{fmtDays(counts.cp_current)}<span className="sc-unit">{counts.cp_current > 1 ? "jours" : "jour"}</span></div>
                                </div>
                                <div className="sc-period">
                                  <div className="sc-period-label"><span className="sc-tag">Suivante</span>{periodNext}</div>
                                  <div className={"sc-value" + (counts.cp_next === 0 ? " is-zero" : "")}>{fmtDays(counts.cp_next)}<span className="sc-unit">{counts.cp_next > 1 ? "jours" : "jour"}</span></div>
                                </div>
                              </div>
                            ) : (
                              <div>
                                <div className={"sc-value" + (s.days === 0 ? " is-zero" : "")}>{fmtDays(s.days)}<span className="sc-unit">{s.days > 1 ? "jours" : "jour"}</span></div>
                                {quota > 0 ? (
                                  <>
                                    <div className="sc-bar" role="progressbar" aria-valuemin={0} aria-valuemax={quota} aria-valuenow={s.days}>
                                      <div className="sc-fill" style={{ width: pct + "%", background: over ? "#ef4444" : undefined }} />
                                    </div>
                                    <div className="sc-foot">
                                      <span style={over ? { color: "#ef4444", fontWeight: 700 } : undefined}>
                                        {over ? `Dépassement de ${fmtDays(s.days - quota)} j` : isYear ? `Reste ${fmtDays(quota - s.days)} j` : `${pct} % du quota annuel`}
                                      </span>
                                      <span>Quota : {fmtDays(quota)} j / an</span>
                                    </div>
                                  </>
                                ) : (
                                  <div className="sc-foot" style={{ marginTop: 0 }}><span>{periodLabel}</span></div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </>
                  );
                })()}
              </div>
            </div>
          )
        }
      </main >

      {/* DROPDOWN ASTREINTE */}
      {
        astreinteDropdown && (() => {
          const { aKey, teamName: aTeamName, rowType, rowId, key: aDateKey, onAgentPicked } = astreinteDropdown;
          const aTeamAgents = rowType === "mail" ? agents.filter(isKybAgent) : agents.filter(a => a.team === astreinteTeamName(aTeamName) && a.role !== "admin" && !isAstreinteExcludedFor(a, astreinteTeamName(aTeamName)));
          const rowLabels = { "astreinte": "Astreinte vendredi", "action_serveur": "Action Serveur / Admin", "mail": "Mails KYB/KYC", "es": "ES" };
          return (
            <div onClick={e => e.stopPropagation()} style={{ position: "fixed", top: Math.max(8, Math.min(astreinteDropdown.y, window.innerHeight - 360)), left: Math.max(8, Math.min(astreinteDropdown.x, window.innerWidth - 260)), ...POPUP_SURFACE, borderRadius: 14, zIndex: 99999, minWidth: 240, maxHeight: 360, overflowY: "auto", animation: "slideIn 0.18s cubic-bezier(0.34,1.56,0.64,1)" }}>
              <div style={{ padding: "11px 16px", borderBottom: "1px solid rgba(var(--ink),0.08)", fontSize: 12, color: "var(--tfbbf24)", fontWeight: 700, background: "linear-gradient(rgba(245,158,11,0.12),rgba(245,158,11,0.12)), var(--t26262a)", position: "sticky", top: 0, zIndex: 1 }}>
                <AstreinteIcon size={13} /> {astreinteTeamName(aTeamName)} — {rowLabels[rowType || rowId] || rowType || rowId}<br />
                {astreinteDropdown.weekly
                  ? <span style={{ fontSize: 10, color: "var(--t94a3b8)", fontWeight: 400 }}>Cliquez sur un agent pour l'assigner à toute la semaine (lundi → vendredi)</span>
                  : astreinteDropdown.fridayOnly
                  ? <span style={{ fontSize: 10, color: "var(--t94a3b8)", fontWeight: 400 }}>Cliquez sur un agent pour l'assigner à ce vendredi</span>
                  : <span style={{ fontSize: 10, color: "var(--t94a3b8)", fontWeight: 400 }}>Cliquez sur un agent puis glissez jusqu'à la date de fin</span>
                }
              </div>
              {astreinteDropdown.weekly && weekKeysOf(aDateKey).some(k => astreintes[`${KYB_TEAM}|${KYB_ROW}|${k}`]) && (
                <button onClick={() => { clearKybWeek(aDateKey); setAstreinteDropdown(null); }}
                  style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "10px 16px", border: "none", borderBottom: "1px solid rgba(var(--ink),0.06)", background: "none", cursor: "pointer", fontSize: 12, color: "#f87171", fontWeight: 600 }}>✕ Retirer toute la semaine</button>
              )}
              {!onAgentPicked && astreintes[aKey] && (
                <button onClick={() => {
                  const astrToDelete = astreintes[aKey];
                  if (astrToDelete?.id) {
                    deleteAstreinte(astrToDelete.id, aTeamName, rowType || rowId, aDateKey);
                  } else {
                    setAstreintes(prev => { const n = { ...prev }; delete n[aKey]; return n; });
                  }
                  setAstreinteDropdown(null);
                }} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "10px 16px", border: "none", borderBottom: "1px solid rgba(var(--ink),0.06)", background: "none", cursor: "pointer", fontSize: 12, color: "#f87171", fontWeight: 600, transition: "background 0.15s" }}
                  onMouseEnter={e => e.currentTarget.style.background = "rgba(239,68,68,0.1)"}
                  onMouseLeave={e => e.currentTarget.style.background = "none"}>✕ Retirer ce jour uniquement</button>
              )}
              {aTeamAgents.length === 0 && <div style={{ padding: "16px", fontSize: 12, color: "#64748b", textAlign: "center" }}>Aucun agent dans cette équipe</div>}
              {aTeamAgents.map(a => {
                const isCurrent = astreintes[aKey]?.agent_id === a.id;
                return (
                <button key={a.id} onClick={() => {
                  if (onAgentPicked) {
                    // Mode glisser : choisir agent puis glisser jusqu'à la date de fin
                    onAgentPicked(a.id);
                    setAstreinteDropdown(null);
                  } else {
                    // Mode direct (fridayOnly ou simple) : mise à jour optimiste + persistance API
                    setAstreintes(prev => ({ ...prev, [aKey]: { agent_id: a.id } }));
                    saveAstreinte(aTeamName, rowType || rowId, aDateKey, a.id);
                    setAstreinteDropdown(null);
                  }
                }} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "9px 16px", border: "none", borderBottom: "1px solid rgba(var(--ink),0.05)", background: isCurrent ? "rgba(245,158,11,0.14)" : "none", cursor: "pointer", fontSize: 12, color: isCurrent ? "var(--tAccA)" : "var(--te2e8f0)", fontWeight: isCurrent ? 700 : 500, transition: "background 0.15s" }}
                  onMouseEnter={e => { if (!isCurrent) e.currentTarget.style.background = "rgba(var(--ink),0.07)"; }}
                  onMouseLeave={e => { if (!isCurrent) e.currentTarget.style.background = "none"; }}>
                  <div style={{ width: 26, height: 26, borderRadius: "50%", background: teamGradient(a.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 9, fontWeight: 700, flexShrink: 0 }}>{a.avatar}</div>
                  <span style={{ flex: 1, textAlign: "left" }}>{a.name}</span>
                  {isCurrent && <span style={{ color: "var(--tfbbf24)" }}>✓</span>}
                  {onAgentPicked && !astreinteDropdown.weekly && <span style={{ fontSize: 10, color: "#64748b" }}>→ puis glisser</span>}
                </button>
                );
              })}
              <button onClick={() => { setAstreinteDropdown(null); setAstreinteSelStart(null); setAstreinteEraseStart(null); setAstreinteHovered(null); }} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "10px 16px", border: "none", background: "none", cursor: "pointer", fontSize: 12, color: "#64748b", transition: "background 0.15s, color 0.15s" }}
                onMouseEnter={e => { e.currentTarget.style.background = "rgba(var(--ink),0.05)"; e.currentTarget.style.color = "var(--t94a3b8)"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "none"; e.currentTarget.style.color = "#64748b"; }}>✕ Annuler</button>
            </div>
          );
        })()
      }

      {
        requestModal && (() => {
          const allAvail = sortLeaveTypes(getAvailableLeaveTypesForAgent(requestModal.agentId || currentUser.id));
          // Séparer présences et congés normaux
          const holidayOnly = isHolidayOnlyRange(requestModal.start, requestModal.end);
          const presenceTypes = holidayOnly ? [] : allAvail.filter(t => isPresenceType(t));
          const normalTypes = allAvail.filter(t => !isPresenceType(t) && (!holidayOnly || isRttLeave(t)));
          // Séparer les types "groupés" (CP, RTT et leurs ½) des autres
          const isCpFamily = t => /^(cp|_cp|congé payé)$/i.test((t.code || "").trim()) || /^(cp|½ cp|congé payé)$/i.test((t.label || "").trim());
          const isRttFamily = t => /^(rtt|_rtt)$/i.test((t.code || "").trim()) || /^(rtt|½ rtt)$/i.test((t.label || "").trim());
          const isVeilleFamily = t => /^(veille_de_cp|veille_de_ferie)$/i.test((t.code || "").trim()) || /^(veille de cp|veille de férié)$/i.test((t.label || "").trim());
          const isHalfCp = t => /^_cp$/i.test(t.code) || /^½ cp$/i.test(t.label);
          const isHalfRtt = t => /^_rtt$/i.test(t.code) || /^½ rtt$/i.test(t.label);
          // Types affichés dans la liste (sans les ½ CP et ½ RTT)
          const displayTypes = normalTypes.filter(t => !isHalfCp(t) && !isHalfRtt(t));
          // Trouver les types ½ correspondants
          const halfCpType = normalTypes.find(isHalfCp) || normalTypes.find(t => !isVeilleFamily(t) && (t.code || "").includes("cp") && isHalfDay(t));
          const halfRttType = normalTypes.find(isHalfRtt) || normalTypes.find(t => !isVeilleFamily(t) && (t.code || "").includes("rtt") && isHalfDay(t));
          function handleTypeClick(t) {
            if (isCpFamily(t) || isRttFamily(t) || isVeilleFamily(t)) {
              setExpandedLeaveType(expandedLeaveType === t.id ? null : t.id);
            } else if (isHalfDay(t)) {
              setRequestModal(null); setExpandedLeaveType(null); setHalfDayPendingType({ ...t, _overrideModal: requestModal }); setHalfDayPeriod(null);
            } else {
              setRequestModal(null); setExpandedLeaveType(null); submitRequest(t, requestReason);
            }
          }
          function submitPeriod(t, period) {
            setRequestModal(null);
            if (period === "journee") {
              submitRequest(t, requestReason);
            } else if (isVeilleFamily(t)) {
              const finalReason = "[" + period + "]" + (requestReason ? " " + requestReason : "");
              submitRequest(t, finalReason);
            } else {
              const halfType = isCpFamily(t) ? halfCpType : halfRttType;
              const finalReason = "[" + period + "]" + (requestReason ? " " + requestReason : "");
              submitRequest(halfType || t, finalReason);
            }
          }
          return (
            <div onClick={e => e.stopPropagation()} style={{
              position: "fixed", top: "50%", left: "50%", display: "flex", flexDirection: "column",
              width: 360, maxWidth: "94vw", maxHeight: "calc(100vh - 32px)",
              background: "var(--t222226)", border: "1px solid rgba(var(--ink),0.12)", borderRadius: 18,
              boxShadow: "0 24px 60px rgba(0,0,0,0.35)", zIndex: 99999, overflow: "hidden",
              animation: "modalIn 0.25s ease forwards"
            }}>
              {/* En-tête fixe */}
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, padding: "16px 16px 14px 20px", borderBottom: "1px solid rgba(var(--ink),0.08)", flexShrink: 0 }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: "var(--t9aa6bd)", marginBottom: 3 }}>{isManager ? "Poser un congé" : "Nouvelle demande"}</div>
                  <div style={{ fontSize: 17, fontWeight: 800, color: "var(--tf1f5f9)", letterSpacing: "-0.3px" }}>
                    {requestModal.start === requestModal.end ? formatDate(requestModal.start) : `${formatDate(requestModal.start)} → ${formatDate(requestModal.end)}`}
                  </div>
                  {holidayOnly && <div style={{ marginTop: 4, fontSize: 11, fontWeight: 600, color: "var(--tAccA)" }}>Jour férié : seul le RTT peut être posé</div>}
                </div>
                <button type="button" aria-label="Fermer" onClick={() => { setRequestModal(null); setExpandedLeaveType(null); setRequestReason(""); }}
                  style={{ width: 30, height: 30, borderRadius: 9, border: "none", background: "rgba(var(--ink),0.06)", color: "var(--t9aa6bd)", cursor: "pointer", fontSize: 14, flexShrink: 0 }}>✕</button>
              </div>

              {/* Corps défilant */}
              <div style={{ overflowY: "auto", flex: 1, minHeight: 0 }}>
                <div style={{ padding: "12px 16px 4px" }}>
                  <input onChange={e => setRequestReason(e.target.value)} placeholder="Motif (optionnel), à saisir avant de choisir"
                    style={{ width: "100%", height: 36, padding: "0 12px", borderRadius: 10, border: "1px solid rgba(var(--ink),0.12)", background: "rgba(var(--ink),0.04)", fontSize: 12, color: "var(--tf1f5f9)", outline: "none", boxSizing: "border-box" }} />
                </div>

                <div style={{ padding: "10px 16px 4px", fontSize: 10, fontWeight: 700, color: "var(--t9aa6bd)", textTransform: "uppercase", letterSpacing: "0.8px" }}>Type de congé</div>
                <div style={{ padding: "0 8px 6px" }}>
                  {displayTypes.map(t => {
                    const isGrouped = isCpFamily(t) || isRttFamily(t) || isVeilleFamily(t);
                    const isOpen = expandedLeaveType === t.id;
                    return (
                      <div key={t.id} style={{ borderRadius: 11, background: isOpen ? t.color + "14" : "transparent", marginBottom: 2 }}>
                        <button onClick={() => handleTypeClick(t)} style={{
                          display: "flex", alignItems: "center", gap: 11, width: "100%", padding: "8px 10px",
                          border: "none", borderRadius: 11, background: "none", cursor: "pointer", textAlign: "left", transition: "background 0.12s"
                        }}
                          onMouseEnter={e => { if (!isOpen) e.currentTarget.style.background = "rgba(var(--ink),0.06)"; }}
                          onMouseLeave={e => { e.currentTarget.style.background = "none"; }}>
                          <span style={{ width: 10, height: 10, borderRadius: "50%", background: t.color, flexShrink: 0 }} />
                          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--tf1f5f9)", flex: 1 }}>{t.label}</span>
                          <span style={{ fontSize: 10, color: "var(--t9aa6bd)", background: "rgba(var(--ink),0.08)", padding: "2px 7px", borderRadius: 6, fontWeight: 700 }}>{leaveAbbr(t.label)}</span>
                          {isGrouped && <span style={{ fontSize: 10, color: "var(--t9aa6bd)", display: "inline-block", transition: "transform 0.2s", transform: isOpen ? "rotate(180deg)" : "none" }}>▾</span>}
                        </button>
                        {isGrouped && isOpen && (
                          <div style={{ display: "flex", gap: 6, padding: "2px 10px 10px 31px" }}>
                            {[
                              { key: "journee", label: "Journée" },
                              { key: "matin", label: "Matin" },
                              { key: "apres-midi", label: "Après-midi" },
                            ].filter(opt => isVeilleFamily(t) ? opt.key !== "journee" : true).map(opt => (
                              <button key={opt.key} onClick={() => submitPeriod(t, opt.key)} style={{
                                flex: 1, height: 32, borderRadius: 9, border: `1px solid ${t.color}66`, background: "rgba(var(--ink),0.04)",
                                color: "var(--tf1f5f9)", fontSize: 12, fontWeight: 700, cursor: "pointer", transition: "all 0.15s"
                              }}
                                onMouseEnter={e => { e.currentTarget.style.background = t.color; e.currentTarget.style.color = "#fff"; }}
                                onMouseLeave={e => { e.currentTarget.style.background = "rgba(var(--ink),0.04)"; e.currentTarget.style.color = ""; }}>{opt.label}</button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {presenceTypes.length > 0 && (
                  <>
                    <div style={{ padding: "8px 16px 6px", fontSize: 10, fontWeight: 700, color: "var(--t9aa6bd)", textTransform: "uppercase", letterSpacing: "0.8px", borderTop: "1px solid rgba(var(--ink),0.08)" }}>Présence sur site</div>
                    <div style={{ display: "flex", gap: 8, padding: "0 16px 14px" }}>
                      {presenceTypes.map(t => (
                        <button key={t.id} onClick={() => { setRequestModal(null); setExpandedLeaveType(null); submitRequest(t, requestReason); }}
                          style={{ flex: 1, height: 38, borderRadius: 10, border: `1.5px solid ${t.color}`, background: t.color + "18", color: "var(--tf1f5f9)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, fontSize: 13, fontWeight: 700, transition: "all 0.15s" }}
                          onMouseEnter={e => { e.currentTarget.style.background = t.color; e.currentTarget.style.color = "#fff"; }}
                          onMouseLeave={e => { e.currentTarget.style.background = t.color + "18"; e.currentTarget.style.color = ""; }}>
                          <span style={{ fontSize: 15 }}>{(t.code || "").toLowerCase() === "rueil" || (t.label || "").toLowerCase() === "rueil" ? "🏢" : "🗼"}</span>{t.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Pied fixe */}
              <button onClick={() => { setRequestModal(null); setExpandedLeaveType(null); setRequestReason(""); }}
                style={{ flexShrink: 0, width: "100%", height: 42, border: "none", borderTop: "1px solid rgba(var(--ink),0.08)", background: "rgba(var(--ink),0.03)", cursor: "pointer", fontSize: 12.5, color: "var(--t9aa6bd)", fontWeight: 600 }}>Annuler</button>
            </div>
          );
        })()
      }
      {
        addLeaveModal && (() => {
          const availLTs = isManager
            ? leaveTypes.filter(t => !isPresenceType(t))
            : leaveTypes.filter(t => AGENT_ALLOWED_CODES.includes(t.code) && !isPresenceType(t));
          const selectedAlAgent = addLeaveForm.agentId ? agents.find(a => a.id === addLeaveForm.agentId) : null;
          // Demande en 3 étapes : dates, type et période, raison
          const step = addLeaveForm.step || 1;
          const goTo = n => { setAlShowStartCal(false); setAlShowEndCal(false); setAlShowAgentDrop(false); setAddLeaveForm(f => ({ ...f, step: n })); };
          const isWeekendDate = d => [0, 6].includes(new Date(d + "T00:00:00").getDay());
          const datesOk = !!addLeaveForm.startDate && !!addLeaveForm.endDate && (!isManager || !!addLeaveForm.agentId) && !isWeekendDate(addLeaveForm.startDate) && !isWeekendDate(addLeaveForm.endDate);
          const chosen = availLTs.find(t => t.id === addLeaveForm.leaveTypeId);
          const isVeille = !!chosen && /veille/i.test(`${chosen.code || ""} ${chosen.label || ""}`);
          const typeOk = !!chosen && (!isVeille || !!addLeaveForm._period);
          const periodLabel = { matin: "Matin", "apres-midi": "Après-midi" }[addLeaveForm._period] || "Journée";
          const frDay = d => new Date(d + "T00:00:00").toLocaleDateString("fr-FR");
          return (
            <>
              <div onClick={() => setAddLeaveModal(false)} style={{ position: "fixed", inset: 0, background: "rgba(var(--panel,18,18,22),0.75)", zIndex: 99998, backdropFilter: "blur(6px)" }} />
              <div onClick={e => e.stopPropagation()} style={{ position: "fixed", top: "50%", left: "50%", display: "flex", flexDirection: "column", width: 440, maxWidth: "94vw", maxHeight: "calc(100vh - 32px)", background: "var(--t222226)", border: "1px solid rgba(var(--ink),0.12)", borderRadius: 20, boxShadow: "0 28px 70px rgba(0,0,0,0.38)", zIndex: 99999, overflow: "hidden", animation: "modalIn 0.25s ease forwards" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "18px 20px 16px 24px", borderBottom: "1px solid rgba(var(--ink),0.08)", flexShrink: 0 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 13, display: "grid", placeItems: "center", background: "rgba(63,118,174,0.18)", color: "var(--tA9CCEC)", flexShrink: 0 }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4.5" width="18" height="17" rx="3" /><path d="M8 2.5v4M16 2.5v4M3 10h18M12 13.5v5M9.5 16h5" /></svg>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 17, fontWeight: 800, color: "var(--tf1f5f9)", letterSpacing: "-0.3px" }}>{isManager ? "Poser un congé" : "Demander un congé"}</div>
                    <div style={{ fontSize: 12, color: "var(--t9aa6bd)", marginTop: 2 }}>Étape {step} sur 3 : {["Choisissez les dates", "Type de congé et période", "Raison de la demande"][step - 1]}</div>
                  </div>
                  <button type="button" aria-label="Fermer" onClick={() => setAddLeaveModal(false)} style={{ width: 32, height: 32, borderRadius: 10, border: "none", background: "rgba(var(--ink),0.06)", color: "var(--t9aa6bd)", cursor: "pointer", fontSize: 14, flexShrink: 0 }}>✕</button>
                </div>
                <div style={{ display: "flex", gap: 6, padding: "14px 24px 0", flexShrink: 0 }}>
                  {[1, 2, 3].map(n => <div key={n} style={{ flex: 1, height: 5, borderRadius: 99, background: n <= step ? "#3F76AE" : "rgba(var(--ink),0.1)", transition: "background 0.2s" }} />)}
                </div>
                <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: 18, overflowY: "auto", flex: 1, minHeight: "min(360px, 50vh)" }}>
                  {step === 1 && isManager && (
                    <div>
                      <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "var(--t9aa6bd)", letterSpacing: "0.3px", marginBottom: 7 }}>Agent</label>
                      <div style={{ position: "relative" }} onClick={e => e.stopPropagation()}>
                        <div onClick={() => { setAlShowAgentDrop(p => !p); setAlSearchQuery(""); }}
                          style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 42, padding: "6px 12px", borderRadius: 11, border: `1.5px solid ${alShowAgentDrop ? "#3F76AE" : "rgba(var(--ink),0.12)"}`, background: "rgba(var(--ink),0.05)", cursor: "pointer" }}>
                          {selectedAlAgent ? (
                            <>
                              <div style={{ width: 26, height: 26, borderRadius: "50%", background: teamGradient(selectedAlAgent.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 9, fontWeight: 700, flexShrink: 0 }}>{selectedAlAgent.avatar}</div>
                              <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: "var(--tf1f5f9)" }}>{selectedAlAgent.name}</span>
                              <span style={{ fontSize: 10, color: "#64748b", background: "var(--t222226)", padding: "1px 7px", borderRadius: 4 }}>{selectedAlAgent.team}</span>
                            </>
                          ) : (
                            <span style={{ flex: 1, fontSize: 13, color: "#64748b" }}>Choisir un agent...</span>
                          )}
                          <span style={{ fontSize: 10, color: "#64748b" }}>▾</span>
                        </div>
                        {alShowAgentDrop && (
                          <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, ...POPUP_SURFACE, borderRadius: 12, zIndex: 99999, overflow: "hidden", animation: "slideIn 0.15s ease" }}>
                            <div style={{ padding: "8px 10px", borderBottom: "1px solid rgba(var(--ink),0.08)" }}>
                              <input autoFocus value={alSearchQuery} onChange={e => setAlSearchQuery(e.target.value)} placeholder="Rechercher un agent…" style={{ width: "100%", height: 34, padding: "0 10px", borderRadius: 9, border: "1px solid rgba(var(--ink),0.14)", background: "rgba(var(--ink),0.05)", color: "var(--tf1f5f9)", fontSize: 12, outline: "none", boxSizing: "border-box" }} />
                            </div>
                            <div style={{ maxHeight: 220, overflowY: "auto" }}>
                              {agents.filter(a => a.role !== "admin" && (!alSearchQuery || a.name.toLowerCase().includes(alSearchQuery.toLowerCase()) || (a.team || "").toLowerCase().includes(alSearchQuery.toLowerCase()))).map(a => (
                                <button key={a.id} onClick={() => { setAddLeaveForm(f => ({ ...f, agentId: a.id })); setAlShowAgentDrop(false); }}
                                  style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "8px 12px", border: "none", background: addLeaveForm.agentId === a.id ? "rgba(63,118,174,0.2)" : "none", cursor: "pointer" }}
                                  onMouseEnter={e => { if (addLeaveForm.agentId !== a.id) e.currentTarget.style.background = "rgba(var(--ink),0.06)"; }}
                                  onMouseLeave={e => { if (addLeaveForm.agentId !== a.id) e.currentTarget.style.background = "none"; }}>
                                  <div style={{ width: 26, height: 26, borderRadius: "50%", background: teamGradient(a.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 9, fontWeight: 700, flexShrink: 0 }}>{a.avatar}</div>
                                  <span style={{ flex: 1, fontSize: 12, fontWeight: 500, color: "var(--tf1f5f9)", textAlign: "left" }}>{a.name}</span>
                                  <span style={{ fontSize: 10, color: "#64748b" }}>{a.team}</span>
                                  {addLeaveForm.agentId === a.id && <span style={{ color: "#3F76AE" }}>✓</span>}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  {step === 1 && <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div style={{ position: "relative" }} onClick={e => e.stopPropagation()}>
                      <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "var(--t9aa6bd)", letterSpacing: "0.3px", marginBottom: 7 }}>Date de début</label>
                      <button onClick={() => { setAlShowStartCal(p => !p); setAlShowEndCal(false); }}
                        style={{ width: "100%", height: 42, padding: "0 12px", borderRadius: 11, border: `1.5px solid ${alShowStartCal ? "#3F76AE" : "rgba(var(--ink),0.12)"}`, background: "rgba(var(--ink),0.05)", cursor: "pointer", fontSize: 13, color: addLeaveForm.startDate ? "var(--tf1f5f9)" : "var(--t7f8cab)", textAlign: "left", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <span>{addLeaveForm.startDate ? new Date(addLeaveForm.startDate + "T00:00:00").toLocaleDateString("fr-FR") : "Choisir..."}</span>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--t9aa6bd)", flexShrink: 0 }}><rect x="3" y="4.5" width="18" height="17" rx="3" /><path d="M8 2.5v4M16 2.5v4M3 10h18" /></svg>
                      </button>
                      {alShowStartCal && (
                        <div style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, zIndex: 999999 }}>
                          <MiniCalendarPicker value={addLeaveForm.startDate} onChange={v => { setAddLeaveForm(f => ({ ...f, startDate: v, endDate: f.endDate < v ? v : f.endDate })); setAlShowStartCal(false); }} />
                        </div>
                      )}
                    </div>
                    <div style={{ position: "relative" }} onClick={e => e.stopPropagation()}>
                      <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "var(--t9aa6bd)", letterSpacing: "0.3px", marginBottom: 7 }}>Date de fin</label>
                      <button onClick={() => { setAlShowEndCal(p => !p); setAlShowStartCal(false); }}
                        style={{ width: "100%", height: 42, padding: "0 12px", borderRadius: 11, border: `1.5px solid ${alShowEndCal ? "#3F76AE" : "rgba(var(--ink),0.12)"}`, background: "rgba(var(--ink),0.05)", cursor: "pointer", fontSize: 13, color: addLeaveForm.endDate ? "var(--tf1f5f9)" : "var(--t7f8cab)", textAlign: "left", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <span>{addLeaveForm.endDate ? new Date(addLeaveForm.endDate + "T00:00:00").toLocaleDateString("fr-FR") : "Choisir..."}</span>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--t9aa6bd)", flexShrink: 0 }}><rect x="3" y="4.5" width="18" height="17" rx="3" /><path d="M8 2.5v4M16 2.5v4M3 10h18" /></svg>
                      </button>
                      {alShowEndCal && (
                        <div style={{ position: "absolute", top: "calc(100% + 6px)", right: 0, zIndex: 999999 }}>
                          <MiniCalendarPicker value={addLeaveForm.endDate} minDate={addLeaveForm.startDate} onChange={v => { setAddLeaveForm(f => ({ ...f, endDate: v })); setAlShowEndCal(false); }} />
                        </div>
                      )}
                    </div>
                  </div>}
                  {step === 2 && (() => {
                    const isCpType = t => /^(cp|congé payé)$/i.test((t.label || "").trim()) || (t.code === "cp");
                    const isRttType = t => /^rtt$/i.test((t.label || "").trim()) || (t.code === "rtt");
                    const isVeilleType = t => /^(veille_de_cp|veille_de_ferie)$/i.test((t.code || "").trim()) || /^(veille de cp|veille de férié)$/i.test((t.label || "").trim());
                    const isHalfCpT = t => /^½ cp$/i.test((t.label || "").trim()) || t.code === "_cp";
                    const isHalfRttT = t => /^½ rtt$/i.test((t.label || "").trim()) || t.code === "_rtt";
                    const halfCp = availLTs.find(isHalfCpT);
                    const halfRtt = availLTs.find(isHalfRttT);
                    // Masquer ½ CP et ½ RTT de la liste principale
                    const displayLTs = sortLeaveTypes(availLTs).filter(t => !isHalfCpT(t) && !isHalfRttT(t));
                    // Quel type "parent" est ouvert pour montrer Matin/AM/Journée
                    const parentOfSelected = displayLTs.find(t =>
                      (t.id === addLeaveForm.leaveTypeId && (isCpType(t) || isRttType(t) || isVeilleType(t))) ||
                      (halfCp?.id === addLeaveForm.leaveTypeId && isCpType(t)) ||
                      (halfRtt?.id === addLeaveForm.leaveTypeId && isRttType(t)));
                    const openParentId = parentOfSelected?.id || null;
                    return (
                      <div>
                        <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "var(--t9aa6bd)", letterSpacing: "0.3px", marginBottom: 8 }}>Type de congé</label>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                          {displayLTs.map(t => {
                            const isGrouped = isCpType(t) || isRttType(t) || isVeilleType(t);
                            const isSelected = addLeaveForm.leaveTypeId === t.id || openParentId === t.id;
                            return (
                              <button key={t.id} onClick={() => setAddLeaveForm(f => ({ ...f, leaveTypeId: t.id, _period: null }))}
                                style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 13px", borderRadius: 99, border: `1.5px solid ${isSelected ? t.color : "rgba(var(--ink),0.12)"}`, background: isSelected ? t.color + "22" : "rgba(var(--ink),0.03)", boxShadow: isSelected ? `0 0 0 3px ${t.color}22` : "none", cursor: "pointer", fontSize: 12.5, fontWeight: isSelected ? 700 : 500, color: isSelected ? "var(--tf1f5f9)" : "var(--t9aa6bd)", transition: "all 0.15s" }}>
                                <div style={{ width: 9, height: 9, borderRadius: "50%", background: t.color, flexShrink: 0 }} />
                                {t.label}
                                {isGrouped && <span style={{ fontSize: 9, opacity: 0.55, marginLeft: 1 }}>▾</span>}
                              </button>
                            );
                          })}
                        </div>
                        {/* Sous-menu période si CP ou RTT sélectionné */}
                        {openParentId && (() => {
                          const parentType = displayLTs.find(t => t.id === openParentId);
                          const halfType = isCpType(parentType) ? halfCp : isRttType(parentType) ? halfRtt : null;
                          return (
                            <div style={{ marginTop: 12 }}>
                              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--t9aa6bd)", letterSpacing: "0.3px", marginBottom: 7 }}>Période</div>
                              <div style={{ display: "flex", padding: 3, gap: 3, borderRadius: 12, background: "rgba(var(--ink),0.05)", border: "1px solid rgba(var(--ink),0.08)" }}>
                                {[
                                  { key: "journee", label: "Journée" },
                                  { key: "matin", label: "Matin" },
                                  { key: "apres-midi", label: "Après-midi" },
                                ].filter(opt => isVeilleType(parentType) ? opt.key !== "journee" : true).map(opt => {
                                  const isSelPeriod = (addLeaveForm._period || (isVeilleType(parentType) ? null : "journee")) === opt.key;
                                  return (
                                    <button key={opt.key}
                                      onClick={() => setAddLeaveForm(f => ({ ...f, _period: opt.key, leaveTypeId: isVeilleType(parentType) ? parentType.id : (opt.key === "journee" ? parentType.id : (halfType ? halfType.id : parentType.id)) }))}
                                      style={{ flex: 1, height: 34, borderRadius: 9, border: "none", background: isSelPeriod ? parentType.color : "transparent", color: isSelPeriod ? "#fff" : "var(--tf1f5f9)", fontSize: 12.5, fontWeight: 700, cursor: "pointer", transition: "all 0.15s" }}>{opt.label}</button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })()}
                  {step === 3 && chosen && (
                    <div style={{ padding: "12px 14px", borderRadius: 11, background: "rgba(var(--ink),0.04)", border: "1px solid rgba(var(--ink),0.08)", fontSize: 13, color: "var(--tf1f5f9)", lineHeight: 1.7 }}>
                      {isManager && selectedAlAgent && <div><b>{selectedAlAgent.name}</b></div>}
                      <div>{addLeaveForm.startDate === addLeaveForm.endDate ? `Le ${frDay(addLeaveForm.startDate)}` : `Du ${frDay(addLeaveForm.startDate)} au ${frDay(addLeaveForm.endDate)}`}</div>
                      <div>{chosen.label} · {periodLabel}</div>
                    </div>
                  )}
                  {step === 3 && <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "var(--t9aa6bd)", letterSpacing: "0.3px", marginBottom: 7 }}>Raison <span style={{ fontWeight: 400, color: "var(--t7f8cab)" }}>(optionnel)</span></label>
                    <input value={addLeaveForm.reason} onChange={e => setAddLeaveForm(f => ({ ...f, reason: e.target.value }))} placeholder="Motif du congé..."
                      style={{ width: "100%", height: 42, padding: "0 12px", borderRadius: 11, border: "1.5px solid rgba(var(--ink),0.12)", fontSize: 13, color: "var(--tf1f5f9)", background: "rgba(var(--ink),0.05)", outline: "none", boxSizing: "border-box" }}
                      onFocus={e => e.target.style.borderColor = "#3F76AE"} onBlur={e => e.target.style.borderColor = "rgba(var(--ink),0.12)"} />
                  </div>}
                </div>
                {(() => {
                  const isWE = (d) => { const day = new Date(d).getDay(); return day === 0 || day === 6; };
                  const startWE = addLeaveForm.startDate && isWE(addLeaveForm.startDate);
                  const endWE = addLeaveForm.endDate && isWE(addLeaveForm.endDate);
                  if (!startWE && !endWE) return null;
                  return (
                    <div style={{ margin: "0 24px 12px", flexShrink: 0, padding: "10px 14px", background: "rgba(220,38,38,0.15)", border: "1.5px solid rgba(220,38,38,0.4)", borderRadius: 9, display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 16 }}>⚠️</span>
                      <span style={{ fontSize: 12, color: "var(--tfca5a5)", fontWeight: 600 }}>
                        {startWE && endWE ? "Les dates de début et de fin tombent un week-end." : startWE ? "La date de début tombe un week-end." : "La date de fin tombe un week-end."}{" "}Veuillez choisir des jours ouvrés.
                      </span>
                    </div>
                  );
                })()}
                <div style={{ padding: "14px 24px 18px", display: "flex", gap: 10, borderTop: "1px solid rgba(var(--ink),0.08)", flexShrink: 0 }}>
                  <button onClick={() => step === 1 ? setAddLeaveModal(false) : goTo(step - 1)} style={{ flex: 1, height: 42, borderRadius: 11, border: "1px solid rgba(var(--ink),0.14)", background: "transparent", cursor: "pointer", fontSize: 13, color: "var(--t9aa6bd)", fontWeight: 600 }}>{step === 1 ? "Annuler" : "Retour"}</button>
                  {step < 3 ? (
                    <button onClick={() => {
                      if (step === 2 && isHolidayOnlyRange(addLeaveForm.startDate, addLeaveForm.endDate) && !isRttLeave(chosen)) { showNotif("Sur un jour férié, seul un congé de type RTT peut être posé", "error"); return; }
                      goTo(step + 1);
                    }} disabled={step === 1 ? !datesOk : !typeOk}
                      className="btn-primary" style={{ flex: 2, height: 42, borderRadius: 11, border: "none", background: "linear-gradient(135deg,#3F76AE,var(--t5a92c8))", color: "#fff", cursor: (step === 1 ? datesOk : typeOk) ? "pointer" : "not-allowed", opacity: (step === 1 ? datesOk : typeOk) ? 1 : 0.5, fontSize: 13, fontWeight: 700 }}>
                      Suivant
                    </button>
                  ) : (
                    <button onClick={async () => {
                    const agentId = addLeaveForm.agentId || currentUser.id;
                    const lt = availLTs.find(t => t.id === addLeaveForm.leaveTypeId) || availLTs[0];
                    if (!agentId || !lt || !addLeaveForm.startDate || !addLeaveForm.endDate) return;
                    const isWE = (d) => { const day = new Date(d).getDay(); return day === 0 || day === 6; };
                    if (isWE(addLeaveForm.startDate) || isWE(addLeaveForm.endDate)) return;
                    if (isHolidayOnlyRange(addLeaveForm.startDate, addLeaveForm.endDate) && !isRttLeave(lt)) { showNotif("Sur un jour férié, seul un congé de type RTT peut être posé", "error"); return; }
                    const period = addLeaveForm._period;
                    // Si demi-journée via période sélectionnée
                    const finalReason = (period && period !== "journee")
                      ? "[" + period + "]" + (addLeaveForm.reason ? " " + addLeaveForm.reason : "")
                      : addLeaveForm.reason;
                    if (isHalfDay(lt) && !period) {
                      // Cas ½ CP / ½ RTT sélectionné directement sans période → ouvrir modale période
                      setAddLeaveModal(false);
                      setHalfDayPendingType({ ...lt, _overrideModal: { agentId, start: addLeaveForm.startDate, end: addLeaveForm.endDate }, _reason: addLeaveForm.reason });
                      setHalfDayPeriod(null);
                    } else {
                      setAddLeaveModal(false);
                      await submitRequest({ ...lt }, finalReason, { agentId, start: addLeaveForm.startDate, end: addLeaveForm.endDate });
                    }
                  }} disabled={(() => {
                    const isWE = (d) => { const day = new Date(d).getDay(); return day === 0 || day === 6; };
                    return !addLeaveForm.startDate || !addLeaveForm.endDate || (isManager && !addLeaveForm.agentId) || isWE(addLeaveForm.startDate) || isWE(addLeaveForm.endDate);
                  })()}
                    className="btn-primary" style={{ flex: 2, height: 42, borderRadius: 11, border: "none", background: "linear-gradient(135deg,#3F76AE,var(--t5a92c8))", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 700, boxShadow: "0 4px 14px rgba(63,118,174,0.35)", opacity: (() => { const isWE = (d) => { const day = new Date(d).getDay(); return day === 0 || day === 6; }; return (!addLeaveForm.startDate || !addLeaveForm.endDate || (isManager && !addLeaveForm.agentId) || isWE(addLeaveForm.startDate) || isWE(addLeaveForm.endDate)) ? 0.5 : 1; })() }}>
                    Terminer
                  </button>
                  )}
                </div>
              </div>
            </>
          );
        })()
      }

      {
        halfDayPendingType && (
          <div onClick={e => e.stopPropagation()} style={{ position: "fixed", top: "50%", left: "50%", background: "linear-gradient(145deg,var(--t222226),var(--t323236))", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 16, boxShadow: "0 30px 80px rgba(0,0,0,0.6)", zIndex: 100000, width: 300, overflow: "hidden", animation: "modalIn 0.3s cubic-bezier(0.34,1.56,0.64,1) forwards" }}>
            <div style={{ padding: "14px 16px 10px", borderBottom: "1px solid rgba(var(--ink),0.08)" }}>
              <div style={{ fontSize: 11, color: "#475569", fontWeight: 500, marginBottom: 2 }}>Demi-journée</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--tf1f5f9)" }}>{halfDayPendingType.label} — quelle période ?</div>
            </div>
            <div style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
              {["matin", "apres-midi"].map(period => (
                <button key={period} onClick={() => setHalfDayPeriod(period)}
                  style={{ padding: "12px 16px", borderRadius: 10, border: "2px solid " + (halfDayPeriod === period ? halfDayPendingType.color : "rgba(var(--ink),0.14)"), background: halfDayPeriod === period ? hexToLight(halfDayPendingType.color) : "rgba(var(--ink),0.04)", cursor: "pointer", display: "flex", alignItems: "center", gap: 12, transition: "all 0.15s" }}>
                  <div style={{ width: 32, height: 32, borderRadius: 6, overflow: "hidden", border: "1px solid " + halfDayPendingType.color + "40", flexShrink: 0 }}>
                    {period === "matin"
                      ? <><div style={{ height: "50%", background: halfDayPendingType.color }} /><div style={{ height: "50%", background: "rgba(var(--ink),0.18)" }} /></>
                      : <><div style={{ height: "50%", background: "rgba(var(--ink),0.18)" }} /><div style={{ height: "50%", background: halfDayPendingType.color }} /></>
                    }
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 600, color: halfDayPeriod === period ? halfDayPendingType.color : "var(--tf1f5f9)" }}>{period === "matin" ? "Matin" : "Après-midi"}</span>
                </button>
              ))}
            </div>
            <div style={{ padding: "0 16px 12px" }}>
              <input id="leave-reason-halfday" placeholder="Raison (optionnel)..." style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1.5px solid rgba(var(--ink),0.1)", background: "rgba(var(--ink),0.05)", fontSize: 12, color: "var(--tcbd5e1)", outline: "none", boxSizing: "border-box" }} />
            </div>
            <div style={{ display: "flex", borderTop: "1px solid rgba(var(--ink),0.12)" }}>
              <button onClick={() => { setHalfDayPendingType(null); setHalfDayPeriod(null); }} style={{ flex: 1, padding: "10px", border: "none", background: "none", cursor: "pointer", fontSize: 12, color: "var(--t94a3b8)", fontWeight: 500 }}>✕ Annuler</button>
              <button disabled={!halfDayPeriod} onClick={() => {
                const reason = document.getElementById("leave-reason-halfday")?.value || "";
                const finalReason = "[" + halfDayPeriod + "]" + (reason ? " " + reason : "");
                const overrideModal = halfDayPendingType._overrideModal || null;
                const lt = { ...halfDayPendingType };
                delete lt._overrideModal; delete lt._reason;
                setHalfDayPeriod(null);
                setHalfDayPendingType(null);
                submitRequest(lt, finalReason, overrideModal);
              }} style={{ flex: 1, padding: "10px", border: "none", borderLeft: "1px solid rgba(var(--ink),0.12)", background: halfDayPeriod ? halfDayPendingType.color : "var(--te2e8f0)", color: halfDayPeriod ? "#fff" : "var(--t94a3b8)", cursor: halfDayPeriod ? "pointer" : "not-allowed", fontSize: 12, fontWeight: 700, transition: "all 0.15s" }}>Confirmer</button>
            </div>
          </div>
        )
      }
      {halfDayPendingType && <div onClick={() => { setHalfDayPendingType(null); setHalfDayPeriod(null); }} style={{ position: "fixed", inset: 0, background: "rgba(var(--panel,18,18,22),0.6)", zIndex: 99999, backdropFilter: "blur(4px)" }} />}
      {requestModal && <div onClick={() => setRequestModal(null)} style={{ position: "fixed", inset: 0, background: "rgba(var(--panel,18,18,22),0.6)", zIndex: 99998, backdropFilter: "blur(4px)" }} />}
      {
        rejectModal && <Modal title="❌ Refuser la demande">
          <textarea value={rejectComment} onChange={e => setRejectComment(e.target.value)} placeholder="Motif du refus (obligatoire)..." rows={3} style={{ width: "100%", padding: "10px 14px", borderRadius: 8, border: "1.5px solid var(--te5e7eb)", fontSize: 14, boxSizing: "border-box", resize: "none", marginBottom: 20, transition: "all 0.2s" }} />
          <ModalButtons onCancel={() => setRejectModal(null)} onConfirm={() => rejectRequest(rejectModal)} confirmLabel="Confirmer le refus" confirmColor={rejectComment.trim() ? "#ef4444" : "#fca5a5"} disabled={!rejectComment.trim()} />
        </Modal>
      }
    </div >
  );
}

// ─── VALIDATIONS ───
const STATUS_META = {
  pending: { label: "En attente", dot: "#f59e0b", text: "var(--tAccA)", bg: "rgba(245,158,11,0.12)", border: "rgba(245,158,11,0.3)", icon: "⏳" },
  approved: { label: "Approuvée", dot: "#10b981", text: "var(--tOk)", bg: "rgba(16,185,129,0.12)", border: "rgba(16,185,129,0.35)", icon: "✅" },
  rejected: { label: "Refusée", dot: "#ef4444", text: "var(--tRed2)", bg: "rgba(239,68,68,0.12)", border: "rgba(239,68,68,0.35)", icon: "❌" },
};

function RequestRow({ req, isManager, onApprove, onReject }) {
  const meta = STATUS_META[req.status] || { label: req.status, dot: "var(--t7f8cab)", text: "var(--t9aa6bd)", bg: "var(--t2a2a2f)", border: "rgba(var(--ink),0.08)", icon: "●" };
  const period = req.start === req.end ? formatDate(req.start) : `${formatDate(req.start)} – ${formatDate(req.end)}`;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "42px 1fr auto", alignItems: "center", gap: 14, padding: "14px 20px", borderBottom: "1px solid rgba(var(--ink),0.08)", transition: "background 0.15s", animation: "slideInLeft2 0.4s ease-out forwards", opacity: 0 }}
      onMouseEnter={e => e.currentTarget.style.background = "rgba(var(--ink),0.04)"}
      onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
      {/* Avatar */}
      <div style={{ width: 40, height: 40, borderRadius: "50%", background: teamGradient(req.agentTeam), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 13, fontWeight: 700, flexShrink: 0, boxShadow: "0 3px 10px rgba(0,0,0,0.12)" }}>{req.agentAvatar}</div>
      {/* Infos */}
      <div style={{ minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap", marginBottom: 4 }}>
          <span style={{ fontWeight: 700, fontSize: 13, color: "var(--te2e8f0)" }}>{req.agentName}</span>
          {req.agentTeam && <span style={{ fontSize: 10, color: "var(--t9aa6bd)", background: "var(--t2a2a2f)", padding: "2px 8px", borderRadius: 99, fontWeight: 600, border: "1px solid rgba(var(--ink),0.08)" }}>{req.agentTeam}</span>}
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: meta.bg, color: meta.text, border: `1px solid ${meta.border}`, borderRadius: 99, padding: "2px 9px", fontSize: 10, fontWeight: 800, letterSpacing: "0.3px", animation: req.status === "pending" ? "badgePulse 2s ease-in-out infinite" : "none" }}>
            <span style={{ fontSize: 11 }}>{meta.icon}</span>
            {meta.label}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span style={{ fontSize: 11, color: "var(--t9aa6bd)", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>📅 <span style={{ color: "var(--tc7d0e2)" }}>{period}</span></span>
          <span style={{ width: 3, height: 3, borderRadius: "50%", background: "#4a5678", display: "inline-block" }} />
          <span style={{ fontSize: 11, fontWeight: 700, color: req.leaveType?.color || "#3F76AE", background: req.leaveType?.color ? req.leaveType.color + "15" : "rgba(63,118,174,0.18)", padding: "2px 9px", borderRadius: 99, border: `1px solid ${req.leaveType?.color ? req.leaveType.color + "30" : "rgba(63,118,174,0.45)"}` }}>{req.leaveType?.label}</span>
          {req.reason && <span style={{ fontSize: 11, color: "var(--t7f8cab)", fontStyle: "italic", maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>"{req.reason}"</span>}
          {req.comment && <span style={{ fontSize: 11, color: "#ef4444", background: "rgba(239,68,68,0.12)", padding: "2px 8px", borderRadius: 99, fontWeight: 600, border: "1px solid rgba(239,68,68,0.35)" }}>↳ {req.comment}</span>}
        </div>
      </div>
      {/* Actions */}
      {isManager && req.status === "pending" ? (
        <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
          <button onClick={onApprove}
            style={{ padding: "7px 14px", borderRadius: 9, border: "none", background: "linear-gradient(135deg,#059669,#10b981)", color: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 700, boxShadow: "0 3px 12px rgba(16,185,129,0.3)", transition: "all 0.18s", display: "flex", alignItems: "center", gap: 5, letterSpacing: "0.2px" }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 5px 18px rgba(16,185,129,0.45)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 3px 12px rgba(16,185,129,0.3)"; e.currentTarget.style.transform = "none"; }}>✓ Approuver</button>
          <button onClick={onReject}
            style={{ padding: "7px 14px", borderRadius: 9, border: "1.5px solid rgba(239,68,68,0.35)", background: "rgba(239,68,68,0.12)", color: "#ef4444", cursor: "pointer", fontSize: 12, fontWeight: 700, transition: "all 0.18s", display: "flex", alignItems: "center", gap: 5, letterSpacing: "0.2px" }}
            onMouseEnter={e => { e.currentTarget.style.background = "linear-gradient(135deg,#dc2626,#ef4444)"; e.currentTarget.style.color = "#fff"; e.currentTarget.style.borderColor = "#ef4444"; e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "0 5px 16px rgba(239,68,68,0.4)"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "rgba(239,68,68,0.12)"; e.currentTarget.style.color = "#ef4444"; e.currentTarget.style.borderColor = "rgba(239,68,68,0.35)"; e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "none"; }}>✕ Refuser</button>
        </div>
      ) : <div />}
    </div>
  );
}

function ValidationsView({ isManager, isAdmin, requests, pendingRequests, myRequests, onApprove, onReject, onClearHistory, onClearPlanningData }) {
  const [statusFilter, setStatusFilter] = useState(isManager || isAdmin ? "pending" : "all");
  const [showHistory, setShowHistory] = useState(true);
  const sourceList = isManager ? requests : myRequests;
  const pending = sourceList.filter(r => r.status === "pending");
  const history = sourceList.filter(r => r.status !== "pending");
  const filtered = statusFilter === "all" ? sourceList : statusFilter === "pending" ? pending : history.filter(r => r.status === statusFilter);
  const counts = { all: sourceList.length, pending: pending.length, approved: history.filter(r => r.status === "approved").length, rejected: history.filter(r => r.status === "rejected").length };
  return (
    <div style={{ padding: 24, maxWidth: 820, animation: "viewSlideIn 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)" }}>
      <div style={{ background: "var(--t222226)", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 12, padding: "12px 16px", marginBottom: 18, boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
        {/* Ligne 1 : filtres statut */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: isManager ? 10 : 0 }}>
          {[
            { id: "all", label: "Toutes", color: "#3F76AE", bg: "rgba(63,118,174,0.18)", icon: "📋" },
            { id: "pending", label: "En attente", color: "#f59e0b", bg: "rgba(245,158,11,0.12)", icon: "⏳" },
            { id: "approved", label: "Approuvées", color: "#10b981", bg: "rgba(16,185,129,0.12)", icon: "✅" },
            { id: "rejected", label: "Refusées", color: "#ef4444", bg: "rgba(239,68,68,0.12)", icon: "❌" },
          ].map(f => (
            <button key={f.id} onClick={() => setStatusFilter(f.id)} style={{
              padding: "6px 14px", borderRadius: 99,
              border: `1.5px solid ${statusFilter === f.id ? f.color : "rgba(var(--ink),0.08)"}`,
              background: statusFilter === f.id ? f.bg : "var(--t222226)",
              color: statusFilter === f.id ? f.color : "var(--t7f8cab)",
              cursor: "pointer", fontSize: 12, fontWeight: statusFilter === f.id ? 700 : 500,
              boxShadow: statusFilter === f.id ? `0 2px 10px ${f.color}20` : "none",
              transition: "all 0.18s", display: "flex", alignItems: "center", gap: 6,
              letterSpacing: "0.2px"
            }}
              onMouseEnter={e => { if (statusFilter !== f.id) { e.currentTarget.style.borderColor = f.color; e.currentTarget.style.color = f.color; e.currentTarget.style.background = f.bg; } }}
              onMouseLeave={e => { if (statusFilter !== f.id) { e.currentTarget.style.borderColor = "rgba(var(--ink),0.08)"; e.currentTarget.style.color = "var(--t7f8cab)"; e.currentTarget.style.background = "var(--t222226)"; } }}>
              <span style={{ fontSize: 13 }}>{f.icon}</span>
              {f.label}
              {f.id === "pending" && counts.pending > 0 && <span style={{ background: statusFilter === f.id ? f.color : "var(--t2a2a2f)", color: statusFilter === f.id ? "#fff" : "var(--t9aa6bd)", borderRadius: 99, padding: "1px 7px", fontSize: 10, fontWeight: 800, minWidth: 18, textAlign: "center", animation: f.id === "pending" && counts[f.id] > 0 ? "badgePulse 2s ease-in-out infinite" : "none" }}>{counts[f.id]}</span>}
            </button>
          ))}

          {/* Bouton historique aligné à droite */}
          <button onClick={() => setShowHistory(h => !h)} style={{
            marginLeft: "auto", padding: "6px 14px", borderRadius: 99,
            border: `1.5px solid ${showHistory ? "#3F76AE" : "rgba(var(--ink),0.08)"}`,
            background: showHistory ? "rgba(63,118,174,0.18)" : "#fff",
            color: showHistory ? "var(--tA9CCEC)" : "var(--t7f8cab)",
            cursor: "pointer", fontSize: 12, fontWeight: 600,
            display: "flex", alignItems: "center", gap: 6, transition: "all 0.18s"
          }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "#3F76AE"; e.currentTarget.style.color = "var(--tA9CCEC)"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = showHistory ? "#3F76AE" : "rgba(var(--ink),0.08)"; e.currentTarget.style.color = showHistory ? "var(--tA9CCEC)" : "var(--t7f8cab)"; }}>
            <span style={{ fontSize: 12, transform: showHistory ? "rotate(180deg)" : "none", transition: "transform 0.2s", display: "inline-block" }}>▾</span>
            {showHistory ? "Masquer l'historique" : "Voir l'historique"}
          </button>
        </div>

        {/* Ligne 2 : actions admin (séparée) */}
        {history.length > 0 && isManager && (
          <div style={{ display: "flex", gap: 8, paddingTop: 10, borderTop: "1px solid rgba(var(--ink),0.08)" }}>
            <button onClick={() => { if (window.confirm("Effacer l'historique des demandes refusées ?\n\nLes demandes approuvées resteront dans le planning.")) onClearHistory(); }} style={{
              padding: "5px 13px", borderRadius: 8, border: "1.5px solid rgba(239,68,68,0.45)",
              background: "rgba(239,68,68,0.12)", color: "#ef4444", cursor: "pointer", fontSize: 12, fontWeight: 600,
              display: "flex", alignItems: "center", gap: 6, transition: "all 0.15s"
            }}
              onMouseEnter={e => { e.currentTarget.style.background = "#ef4444"; e.currentTarget.style.color = "#fff"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(239,68,68,0.12)"; e.currentTarget.style.color = "#ef4444"; }}>
              🗂 Effacer l'historique
            </button>
            {isAdmin && <button onClick={() => { if (window.confirm("⚠️ ATTENTION ⚠️\n\nCette action supprimera TOUTES les données du planning.\n\nContinuer ?")) onClearPlanningData(); }} style={{
              padding: "5px 13px", borderRadius: 8, border: "1.5px solid rgba(245,158,11,0.4)",
              background: "rgba(245,158,11,0.12)", color: "var(--tfbbf24)", cursor: "pointer", fontSize: 12, fontWeight: 600,
              display: "flex", alignItems: "center", gap: 6, transition: "all 0.15s"
            }}
              onMouseEnter={e => { e.currentTarget.style.background = "#f59e0b"; e.currentTarget.style.color = "#1f2937"; e.currentTarget.style.borderColor = "#f59e0b"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(245,158,11,0.12)"; e.currentTarget.style.color = "var(--tfbbf24)"; e.currentTarget.style.borderColor = "rgba(245,158,11,0.4)"; }}>
              🗑 Vider le planning
            </button>}
          </div>
        )}
      </div>
      {!isManager && (
        <div style={{ fontSize: 12, color: "#3F76AE", background: "linear-gradient(135deg,rgba(63,118,174,0.18),rgba(63,118,174,0.12))", border: "1px solid rgba(63,118,174,0.45)", borderRadius: 12, padding: "12px 18px", marginBottom: 16, display: "flex", alignItems: "center", gap: 12, boxShadow: "0 2px 8px rgba(63,118,174,0.1)" }}>
          <span style={{ fontSize: 20 }}>💡</span>
          <span style={{ fontWeight: 600, color: "var(--tA9CCEC)" }}>Sélectionnez des dates dans le planning pour déposer une demande de congé.</span>
        </div>
      )}
      {filtered.length === 0 ? (
        <div style={{ background: "var(--t222226)", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 12, padding: "48px 0", textAlign: "center", color: "var(--t7f8cab)", fontSize: 13, boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}>
          <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.4 }}>📋</div>
          <div style={{ fontWeight: 600, color: "var(--t9aa6bd)" }}>Aucune demande</div>
          <div style={{ fontSize: 11, color: "var(--t7f8cab)", marginTop: 4 }}>Rien à afficher pour le moment</div>
        </div>
      ) : (
        <>
          {(statusFilter === "all" || statusFilter === "pending") && pending.length > 0 && (
            <div style={{ background: "var(--t222226)", border: "1px solid rgba(245,158,11,0.3)", borderRadius: 14, overflow: "hidden", marginBottom: 14, boxShadow: "0 4px 16px rgba(245,158,11,0.1)" }}>
              <div style={{ padding: "14px 20px", background: "linear-gradient(135deg,rgba(245,158,11,0.12),rgba(245,158,11,0.08))", borderBottom: "1px solid rgba(245,158,11,0.3)", display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 32, height: 32, borderRadius: 10, background: "linear-gradient(135deg,#f59e0b,#fbbf24)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, boxShadow: "0 4px 10px rgba(245,158,11,0.35)", animation: "badgeBounce 1.5s ease-in-out infinite" }}>⏳</div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: "var(--tfbbf24)" }}>En attente de validation</div>
                  <div style={{ fontSize: 11, color: "var(--tfbbf24)" }}>{pending.length} demande{pending.length > 1 ? "s" : ""} à traiter</div>
                </div>
              </div>
              {pending.map(req => (
                <RequestRow key={req.id} req={req} isManager={isManager} onApprove={() => onApprove(req.id)} onReject={() => onReject(req.id)} />
              ))}
            </div>
          )}
          {showHistory && (statusFilter === "all" || statusFilter === "approved" || statusFilter === "rejected") && history.filter(r => statusFilter === "all" || r.status === statusFilter).length > 0 && (
            <div style={{ background: "var(--t222226)", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 14, overflow: "hidden", boxShadow: "0 2px 12px rgba(0,0,0,0.05)" }}>
              <div style={{ padding: "14px 20px", background: "linear-gradient(135deg,var(--t2a2a2f),var(--t2a2a2f))", borderBottom: "1px solid rgba(var(--ink),0.08)", display: "flex", alignItems: "center", gap: 12 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: "var(--tc7d0e2)" }}>Historique</div>
                  <div style={{ fontSize: 11, color: "var(--t7f8cab)" }}>{history.filter(r => statusFilter === "all" || r.status === statusFilter).length} demande{history.length > 1 ? "s" : ""}</div>
                </div>
              </div>
              {history.filter(r => statusFilter === "all" || r.status === statusFilter).map(req => (
                <RequestRow key={req.id} req={req} isManager={isManager} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── SITES À LA SOURIS (manager / admin) : on sélectionne des cases, puis Rueil, Paris ou Effacer ───
// Calcule pour un agent les périodes à créer et les anciennes à supprimer (siteCode null = effacer)
function planSites(days, siteCode, agentLeaves, feriesOfYear, replace) {
  const off = d => d.getDay() === 0 || d.getDay() === 6 || !!feriesOfYear(d.getFullYear())[dKey(d)];
  // Regroupe des jours en périodes continues de jours ouvrés
  const ranges = (list, code) => [...list].sort().reduce((acc, k) => {
    const last = acc[acc.length - 1];
    const prev = new Date(k + "T00:00:00");
    // veille ouvrée ou non : une coupure (week-end, férié) démarre une nouvelle période
    prev.setDate(prev.getDate() - 1);
    if (last && last.end === dKey(prev)) last.end = k;
    else acc.push({ code, start: k, end: k });
    return acc;
  }, []);
  const chosen = new Set(days);
  const toSet = [], oldLeaves = {};
  let skipped = 0;
  chosen.forEach(k => {
    if (off(new Date(k + "T00:00:00"))) return;
    const pres = agentLeaves[k + "__presence"];
    if (!siteCode) { // Effacer : seuls les sites sont retirés
      if (pres) oldLeaves[pres.leaveId] = pres;
      return;
    }
    const sameSite = pres && (pres.leaveCode || "").toLowerCase() === siteCode.toLowerCase();
    const conflict = !!agentLeaves[k] || (!!pres && !sameSite);
    if (conflict && !replace) { skipped++; return; }
    if (conflict || !sameSite) toSet.push(k); // le serveur retire l'ancien statut
  });
  const create = ranges(toSet, siteCode);
  // Les jours non sélectionnés d'une période remplacée sont recréés à l'identique
  Object.values(oldLeaves).forEach(old => {
    const keep = [];
    for (let d = new Date(old.leaveStart + "T00:00:00"); dKey(d) <= old.leaveEnd; d.setDate(d.getDate() + 1)) {
      if (!chosen.has(dKey(d)) && !off(d)) keep.push(dKey(d));
    }
    create.push(...ranges(keep, old.leaveCode));
  });
  return { create, remove: Object.values(oldLeaves).map(o => o.leaveId), skipped };
}

function SitePainter({ agents, leaveTypes, token, onSaved }) {
  const sites = leaveTypes.filter(t => PRESENCE_CODES.includes((t.code || "").toLowerCase()));
  const [active, setActive] = useState(false);
  const [cells, setCells] = useState([]);
  const [saving, setSaving] = useState(false);
  const drag = useRef(null); // "add" ou "remove" pendant le glisser
  const savingRef = useRef(false);
  savingRef.current = saving;
  const stop = () => { setActive(false); setCells([]); };

  useEffect(() => {
    if (!active) return;
    const cellOf = e => e.target.closest?.("td[data-bulk]");
    const block = e => { e.preventDefault(); e.stopPropagation(); };
    const paint = id => setCells(prev => drag.current === "add" ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter(x => x !== id));
    const down = e => {
      const td = cellOf(e);
      if (!td) return;
      block(e);
      if (e.button !== 0 || savingRef.current) return;
      const id = td.getAttribute("data-bulk");
      drag.current = td.hasAttribute("data-picked") ? "remove" : "add";
      td.toggleAttribute("data-picked", drag.current === "add");
      paint(id);
    };
    const over = e => {
      const td = cellOf(e);
      if (!td || !drag.current || !(e.buttons & 1)) return;
      td.toggleAttribute("data-picked", drag.current === "add");
      paint(td.getAttribute("data-bulk"));
    };
    const up = () => { drag.current = null; };
    const swallow = e => { if (cellOf(e)) block(e); };
    const key = e => { if (e.key === "Escape") stop(); };
    const events = [["mousedown", down], ["mouseover", over], ["mouseup", up], ["click", swallow], ["contextmenu", swallow], ["keydown", key]];
    events.forEach(([n, f]) => document.addEventListener(n, f, true));
    return () => events.forEach(([n, f]) => document.removeEventListener(n, f, true));
  }, [active]);

  const apply = async siteCode => {
    setSaving(true);
    const failed = [];
    let skipped = 0;
    try {
      const map = leavesMapFromApi(await apiFetch("/leaves", token));
      const byAgent = {};
      cells.forEach(c => { const [id, day] = c.split("|"); (byAgent[id] = byAgent[id] || []).push(day); });
      // Jours déjà occupés par un autre statut : demander une fois pour toute la sélection
      let replace = false;
      if (siteCode) {
        const busy = cells.filter(c => {
          const [id, day] = c.split("|");
          const pres = map[id]?.[day + "__presence"];
          return !!map[id]?.[day] || (!!pres && (pres.leaveCode || "").toLowerCase() !== siteCode.toLowerCase());
        }).length;
        if (busy) replace = await askStatusConflict({ existing: `le statut actuel (${busy} case${busy > 1 ? "s" : ""})`, next: sites.find(t => t.code === siteCode)?.label || siteCode });
      }
      for (const [id, days] of Object.entries(byAgent)) {
        const agent = agents.find(a => String(a.id) === id);
        if (!agent) continue;
        const plan = planSites(days, siteCode, map[agent.id] || {}, getFeries, replace);
        skipped += plan.skipped;
        try {
          // On crée d'abord et on supprime ensuite : une erreur ne fait perdre aucun jour
          for (const r of plan.create) await apiFetch("/leaves", token, { method: "POST", body: JSON.stringify({ leave_type_code: r.code, start_date: r.start, end_date: r.end, agent_id: agent.id, replace_conflicts: replace }) });
          for (const leaveId of plan.remove) await apiFetch(`/leaves/${leaveId}`, token, { method: "DELETE" });
        } catch { failed.push(agent.name); }
      }
    } catch { failed.push("lecture du planning"); }
    await onSaved({ failed, skipped });
    setSaving(false);
    stop();
  };

  const btn = color => ({ padding: "8px 16px", borderRadius: 99, border: `1.5px solid ${color}`, background: color, color: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 700 });
  const off = saving || cells.length === 0;
  return (
    <>
      <button onClick={() => active ? stop() : setActive(true)} disabled={saving} style={{ padding: "6px 14px", borderRadius: 99, border: "1.5px solid #0d9488", background: active ? "#0d9488" : "rgba(20,184,166,0.14)", color: active ? "#fff" : "var(--tf1f5f9)", cursor: "pointer", fontSize: 12, fontWeight: 700 }}>🖱 Présences Site</button>
      {active && createPortal(
        <>
          <style>{`td[data-bulk] { cursor: crosshair !important; user-select: none; }` + cells.map(c => `td[data-bulk="${c}"]`).join(",") + (cells.length ? ` { box-shadow: inset 0 0 0 2px #0d9488, inset 0 0 0 100px rgba(13,148,136,0.35) !important; }` : "")}</style>
          <div style={{ ...POPUP_SURFACE, position: "fixed", left: "50%", bottom: 20, transform: "translateX(-50%)", zIndex: 9000, borderRadius: 16, padding: "12px 16px", display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", justifyContent: "center", maxWidth: "95vw" }}>
            <span style={{ fontSize: 12, color: "var(--tf1f5f9)" }}>{saving ? "Enregistrement…" : cells.length ? `${cells.length} case(s) sélectionnée(s)` : "Cliquez ou glissez sur les cases"}</span>
            {sites.map(t => <button key={t.code} disabled={off} onClick={() => apply(t.code)} style={{ ...btn(t.color || "#0d9488"), opacity: off ? 0.5 : 1 }}>{t.label}</button>)}
            <button disabled={off} onClick={() => apply(null)} style={{ ...btn("#dc2626"), opacity: off ? 0.5 : 1 }}>Effacer</button>
            <button disabled={saving} onClick={stop} style={{ ...btn("#64748b") }}>Fermer</button>
          </div>
        </>,
        document.body
      )}
    </>
  );
}

// ─── CONGÉS EXCEPTIONNELS VIEW ───
function DateField({ value, onChange, minDate }) {
  const [open, setOpen] = React.useState(false);
  const [pos, setPos] = React.useState(null);
  const fieldRef = useRef(null);
  const popRef = useRef(null);
  // Fenêtre flottante : 8 px sous le champ (au-dessus si la place manque), toujours dans l'écran
  React.useLayoutEffect(() => {
    if (!open) { setPos(null); return; }
    const place = () => {
      const r = fieldRef.current.getBoundingClientRect();
      const w = popRef.current?.offsetWidth || 280, h = popRef.current?.offsetHeight || 330;
      const below = r.bottom + 8, above = r.top - h - 8;
      const top = below + h <= window.innerHeight - 8 || above < 8 ? Math.max(8, Math.min(below, window.innerHeight - h - 8)) : above;
      setPos({ top, left: Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) });
    };
    const onDown = e => { if (!popRef.current?.contains(e.target) && !fieldRef.current?.contains(e.target)) setOpen(false); };
    const onKey = e => { if (e.key === "Escape") setOpen(false); };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div>
      <button ref={fieldRef} type="button" onClick={() => setOpen(o => !o)} style={{ width: "100%", padding: "9px 12px", borderRadius: 9, border: `1.5px solid ${open ? "var(--t5a92c8)" : "rgba(var(--ink),0.08)"}`, background: "var(--t222226)", color: value ? "var(--te2e8f0)" : "var(--t7f8cab)", fontSize: 13, textAlign: "left", cursor: "pointer" }}>
        📅 {value ? value.split("-").reverse().join("/") : "Choisir une date"}
      </button>
      {open && createPortal(
        <div ref={popRef} style={{ position: "fixed", top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? "visible" : "hidden", zIndex: 10000 }}>
          <MiniCalendarPicker value={value} minDate={minDate} onChange={v => { onChange(v); setOpen(false); }} />
        </div>,
        document.body
      )}
    </div>
  );
}

function CongesExceptionnelsView({ agents, leaves, leaveTypes, requests, token, onDelete }) {
  const [searchAgent, setSearchAgent] = useState("");
  const [searchAgentDrop, setSearchAgentDrop] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);

  const exceptionalTypes = leaveTypes.filter(t => t.is_exceptional);
  const exceptionalCodes = new Set(exceptionalTypes.map(t => t.code));

  // Collecter tous les congés exceptionnels depuis leaves
  const allExceptional = useMemo(() => {
    const seen = new Set();
    const result = [];
    agents.forEach(agent => {
      const agentLeaves = leaves[agent.id] || {};
      Object.entries(agentLeaves).forEach(([dateKey, leave]) => {
        if (dateKey.endsWith("__presence")) return;
        if (!leave || !leave.leaveId) return;
        if (!exceptionalCodes.has(leave.code) && !isExceptional(leave, leaveTypes)) return;
        const uid = `${leave.leaveId}`;
        if (seen.has(uid)) return;
        seen.add(uid);
        result.push({
          leaveId: leave.leaveId,
          agent,
          leaveType: leave,
          start: leave.leaveStart,
          end: leave.leaveEnd,
          reason: leave.reason || "",
          status: leave.status,
          color: leave.color,
          label: leave.label,
        });
      });
    });
    return result.sort((a, b) => (b.start || "").localeCompare(a.start || ""));
  }, [agents, leaves, exceptionalCodes]);

  // Filtres
  const filtered = useMemo(() => allExceptional.filter(e => {
    if (selectedAgent && e.agent.id !== selectedAgent) return false;
    if (dateFrom && e.end < dateFrom) return false;
    if (dateTo && e.start > dateTo) return false;
    return true;
  }), [allExceptional, selectedAgent, dateFrom, dateTo]);

  const selAgent = selectedAgent ? agents.find(a => a.id === selectedAgent) : null;

  return (
    <div style={{ padding: 24, maxWidth: 860, animation: "viewFadeIn 0.4s cubic-bezier(0.34,1.56,0.64,1)" }}>

      {/* ── Filtres ── */}
      <div style={{ background: "var(--t222226)", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 14, padding: "16px 20px", marginBottom: 20, boxShadow: "0 2px 12px rgba(0,0,0,0.06)", display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-end" }}>

        {/* Agent picker */}
        <div style={{ flex: "1 1 220px", position: "relative" }} onClick={e => e.stopPropagation()}>
          <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "var(--t9aa6bd)", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 6 }}>Agent</label>
          <div onClick={() => setSearchAgentDrop(p => !p)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 12px", borderRadius: 9, border: `1.5px solid ${searchAgentDrop ? "var(--t5a92c8)" : "rgba(var(--ink),0.08)"}`, background: "var(--t222226)", cursor: "pointer", transition: "all 0.15s", boxShadow: searchAgentDrop ? "0 0 0 3px rgba(63,118,174,0.12)" : "none" }}>
            {selAgent ? (
              <>
                <div style={{ width: 22, height: 22, borderRadius: "50%", background: teamGradient(selAgent.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 9, fontWeight: 700, flexShrink: 0 }}>{selAgent.avatar}</div>
                <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: "var(--te2e8f0)" }}>{selAgent.name}</span>
                <button onClick={e => { e.stopPropagation(); setSelectedAgent(null); }} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--t94a3b8)", fontSize: 14, lineHeight: 1, padding: 0 }}>✕</button>
              </>
            ) : (
              <span style={{ flex: 1, fontSize: 13, color: "var(--t94a3b8)" }}>Tous les agents</span>
            )}
            <span style={{ fontSize: 10, color: "var(--t94a3b8)", flexShrink: 0 }}>▾</span>
          </div>
          {searchAgentDrop && (
            <div style={{ position: "absolute", top: "calc(100% + 5px)", left: 0, right: 0, ...POPUP_SURFACE, borderRadius: 12, zIndex: 9999, overflow: "hidden", animation: "slideIn 0.15s ease" }}>
              <div style={{ padding: "8px 10px", borderBottom: "1px solid rgba(var(--ink),0.08)" }}>
                <input autoFocus value={searchAgent} onChange={e => setSearchAgent(e.target.value)} placeholder="🔍 Rechercher..." style={{ width: "100%", padding: "6px 10px", borderRadius: 7, border: "1.5px solid rgba(var(--ink),0.15)", background: "var(--t1c1c20)", color: "var(--tf1f5f9)", fontSize: 12, outline: "none", boxSizing: "border-box" }} />
              </div>
              <div style={{ maxHeight: 220, overflowY: "auto" }}>
                <button onClick={() => { setSelectedAgent(null); setSearchAgentDrop(false); setSearchAgent(""); }} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "9px 12px", border: "none", background: !selectedAgent ? "rgba(63,118,174,0.2)" : "none", cursor: "pointer", color: "var(--tf1f5f9)", fontSize: 12 }}>Tous les agents</button>
                {agents.filter(a => a.role !== "admin" && (!searchAgent || a.name.toLowerCase().includes(searchAgent.toLowerCase()))).map(a => (
                  <button key={a.id} onClick={() => { setSelectedAgent(a.id); setSearchAgentDrop(false); setSearchAgent(""); }} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "8px 12px", border: "none", background: selectedAgent === a.id ? "rgba(63,118,174,0.2)" : "none", cursor: "pointer", transition: "background 0.1s" }}
                    onMouseEnter={e => { if (selectedAgent !== a.id) e.currentTarget.style.background = "rgba(var(--ink),0.06)"; }}
                    onMouseLeave={e => { if (selectedAgent !== a.id) e.currentTarget.style.background = "none"; }}>
                    <div style={{ width: 26, height: 26, borderRadius: "50%", background: teamGradient(a.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 9, fontWeight: 700, flexShrink: 0 }}>{a.avatar}</div>
                    <span style={{ fontSize: 12, color: "var(--tf1f5f9)", fontWeight: 500 }}>{a.name}</span>
                    {selectedAgent === a.id && <span style={{ marginLeft: "auto", color: "var(--tA9CCEC)" }}>✓</span>}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Date from */}
        <div style={{ flex: "1 1 150px" }}>
          <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "var(--t9aa6bd)", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 6 }}>Du</label>
          <DateField value={dateFrom} onChange={setDateFrom} />
        </div>

        {/* Date to */}
        <div style={{ flex: "1 1 150px" }}>
          <label style={{ display: "block", fontSize: 10, fontWeight: 700, color: "var(--t9aa6bd)", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 6 }}>Au</label>
          <DateField value={dateTo} onChange={setDateTo} minDate={dateFrom} />
        </div>

        {/* Reset */}
        {(selectedAgent || dateFrom || dateTo) && (
          <button onClick={() => { setSelectedAgent(null); setDateFrom(""); setDateTo(""); }} style={{ alignSelf: "flex-end", padding: "9px 14px", borderRadius: 9, border: "1.5px solid rgba(var(--ink),0.08)", background: "var(--t222226)", color: "var(--t9aa6bd)", cursor: "pointer", fontSize: 12, fontWeight: 600, transition: "all 0.15s", flexShrink: 0 }}
            onMouseEnter={e => { e.currentTarget.style.background = "var(--t222226)"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "var(--t222226)"; }}>
            ✕ Réinitialiser
          </button>
        )}
      </div>

      {/* ── Types exceptionnels disponibles ── */}
      {exceptionalTypes.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
          {exceptionalTypes.map(t => (
            <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 12px", borderRadius: 99, background: t.color + "18", border: `1.5px solid ${t.color}40`, fontSize: 12, fontWeight: 700, color: t.color }}>
              <div style={{ width: 10, height: 10, borderRadius: 2, background: t.color, flexShrink: 0 }} />
              {t.label}
            </div>
          ))}
        </div>
      )}

      {/* ── Résultats ── */}
      <div style={{ background: "var(--t222226)", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 14, overflow: "hidden", boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
        <div style={{ padding: "12px 20px", background: "linear-gradient(135deg,var(--t222226),var(--t222226))", borderBottom: "1px solid rgba(var(--ink),0.08)", display: "flex", alignItems: "center", gap: 12 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: "var(--tA9CCEC)" }}>Congés exceptionnels</div>
            <div style={{ fontSize: 11, color: "var(--t94a3b8)" }}>{filtered.length} enregistrement{filtered.length !== 1 ? "s" : ""}</div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div style={{ padding: "48px 0", textAlign: "center" }}>
            <div style={{ fontSize: 36, marginBottom: 10, opacity: 0.3 }}>🎯</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--t9aa6bd)" }}>Aucun congé exceptionnel trouvé</div>
            <div style={{ fontSize: 11, color: "var(--t94a3b8)", marginTop: 4 }}>Créez un type "Congé exceptionnel" dans Administration → Types de congés</div>
          </div>
        ) : (
          filtered.map((e, i) => (
            <div key={e.leaveId} style={{ display: "grid", gridTemplateColumns: "42px 1fr auto", alignItems: "center", gap: 14, padding: "13px 20px", borderBottom: i < filtered.length - 1 ? "1px solid rgba(var(--ink),0.08)" : "none", transition: "background 0.12s", animation: `slideInLeft2 0.4s cubic-bezier(0.34,1.56,0.64,1) ${i * 0.04}s both` }}
              onMouseEnter={el => el.currentTarget.style.background = "var(--t222226)"}
              onMouseLeave={el => el.currentTarget.style.background = "transparent"}>
              {/* Avatar */}
              <div style={{ width: 40, height: 40, borderRadius: "50%", background: teamGradient(e.agent.team), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 13, fontWeight: 700, flexShrink: 0 }}>{e.agent.avatar}</div>
              {/* Info */}
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
                  <span style={{ fontWeight: 700, fontSize: 13, color: "var(--te2e8f0)" }}>{e.agent.name}</span>
                  {e.agent.team && <span style={{ fontSize: 10, color: "var(--t9aa6bd)", background: "var(--t222226)", padding: "2px 8px", borderRadius: 99, fontWeight: 600 }}>{e.agent.team}</span>}
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: e.color + "18", color: e.color, border: `1px solid ${e.color}35`, borderRadius: 99, padding: "2px 10px", fontSize: 11, fontWeight: 700 }}>
                    <div style={{ width: 8, height: 8, borderRadius: 2, background: e.color, flexShrink: 0 }} />
                    {e.label}
                  </span>
                  {e.status === "pending" && <span style={{ fontSize: 10, color: "#d97706", background: "rgba(229,188,25,0.14)", padding: "2px 8px", borderRadius: 99, fontWeight: 700, border: "1px solid rgba(229,188,25,0.35)" }}>⏳ En attente</span>}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 11, color: "var(--t9aa6bd)", fontWeight: 600 }}>
                    📅 {formatDate(e.start)}{e.start !== e.end ? ` → ${formatDate(e.end)}` : ""}
                  </span>
                  {e.reason && e.reason.replace(/^\[.*?\]\s*/, "") && (
                    <span style={{ fontSize: 11, color: "#3F76AE", fontStyle: "italic" }}>
                      "{e.reason.replace(/^\[.*?\]\s*/, "")}"
                    </span>
                  )}
                </div>
              </div>
              {/* Delete */}
              <button onClick={() => setConfirmDelete(e)} style={{ padding: "6px 12px", borderRadius: 8, border: "1.5px solid rgba(229,25,25,0.35)", background: "var(--t222226)", color: "#ef4444", cursor: "pointer", fontSize: 12, fontWeight: 700, transition: "all 0.15s", flexShrink: 0 }}
                onMouseEnter={el => { el.currentTarget.style.background = "#ef4444"; el.currentTarget.style.color = "#fff"; }}
                onMouseLeave={el => { el.currentTarget.style.background = "var(--t222226)"; el.currentTarget.style.color = "#ef4444"; }}>
                🗑
              </button>
            </div>
          ))
        )}
      </div>

      {/* Confirm delete modal */}
      {confirmDelete && (
        <div onClick={() => setConfirmDelete(null)} style={{ position: "fixed", inset: 0, background: "rgba(var(--panel,18,18,22),0.75)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, backdropFilter: "blur(6px)", animation: "fadeIn 0.2s ease" }}>
          <div onClick={e => e.stopPropagation()} style={{ background: "linear-gradient(145deg,var(--t1c1c20),var(--t26262b))", border: "1px solid rgba(var(--ink),0.08)", borderRadius: 18, padding: "28px 28px 22px", width: 380, boxShadow: "0 30px 80px rgba(0,0,0,0.6)", animation: "popIn 0.3s cubic-bezier(0.34,1.56,0.64,1)" }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: "var(--tf1f5f9)", marginBottom: 8 }}>🗑 Supprimer ce congé ?</div>
            <div style={{ fontSize: 13, color: "var(--t9aa6bd)", marginBottom: 20, lineHeight: 1.5 }}>
              Congé <strong style={{ color: confirmDelete.color }}>{confirmDelete.label}</strong> de <strong style={{ color: "var(--tf1f5f9)" }}>{confirmDelete.agent.name}</strong><br />
              {formatDate(confirmDelete.start)}{confirmDelete.start !== confirmDelete.end ? ` → ${formatDate(confirmDelete.end)}` : ""}
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setConfirmDelete(null)} style={{ flex: 1, padding: "10px", borderRadius: 9, border: "1px solid rgba(var(--ink),0.1)", background: "rgba(var(--ink),0.05)", color: "var(--t94a3b8)", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>Annuler</button>
              <button onClick={() => { onDelete(confirmDelete.leaveId); setConfirmDelete(null); }} style={{ flex: 1, padding: "10px", borderRadius: 9, border: "none", background: "linear-gradient(135deg,#dc2626,#ef4444)", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 700, boxShadow: "0 4px 14px rgba(239,68,68,0.4)" }}>Supprimer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      // sessionStorage : effacé automatiquement à la fermeture de l'onglet/navigateur
      const saved = sessionStorage.getItem("plannipro_user");
      if (saved) return JSON.parse(saved);
      // Fallback : nettoyer localStorage si présent (migration)
      localStorage.removeItem("plannipro_user");
      Object.keys(sessionStorage).filter(k => k.startsWith("yearLeaves_")).forEach(k => sessionStorage.removeItem(k));
      return null;
    }
    catch { return null; }
  });

  // ========== DÉCONNEXION AUTO — 60 min d'inactivité ==========
  const INACTIVITY_TIMEOUT = 60 * 60 * 1000;
  const LS_LAST_ACTIVITY = "plannipro_last_activity";

  useEffect(() => {
    if (!currentUser) return;

    const markActivity = () => {
      try { sessionStorage.setItem(LS_LAST_ACTIVITY, Date.now().toString()); } catch {}
    };

    const checkExpiry = () => {
      try {
        const last = parseInt(sessionStorage.getItem(LS_LAST_ACTIVITY) || "0");
        if (last > 0 && Date.now() - last > INACTIVITY_TIMEOUT) handleLogout();
      } catch {}
    };

    // La session est stockée dans sessionStorage : elle survit à F5 et s'efface d'elle-même à la fermeture de l'onglet
    markActivity();

    const events = ["mousedown", "keydown", "scroll", "touchstart", "click"];
    events.forEach(e => window.addEventListener(e, markActivity, { passive: true }));

    const intervalId = setInterval(checkExpiry, 60 * 1000);

    const onVisible = () => { if (document.visibilityState === "visible") checkExpiry(); };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      events.forEach(e => window.removeEventListener(e, markActivity));
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(intervalId);
    };
  }, [currentUser]);

  function handleLogin(user) {
    try {
      sessionStorage.setItem("plannipro_user", JSON.stringify(user));
      sessionStorage.setItem(LS_LAST_ACTIVITY, Date.now().toString());
      // Nettoyer l'ancienne clé localStorage si elle existe
      localStorage.removeItem("plannipro_user");
      Object.keys(sessionStorage).filter(k => k.startsWith("yearLeaves_")).forEach(k => sessionStorage.removeItem(k));
    } catch {}
    setCurrentUser(user);
  }

  function handleLogout() {
    try {
      sessionStorage.removeItem("plannipro_user");
      sessionStorage.removeItem(LS_LAST_ACTIVITY);
      localStorage.removeItem("plannipro_user");
      Object.keys(sessionStorage).filter(k => k.startsWith("yearLeaves_")).forEach(k => sessionStorage.removeItem(k));
    } catch {}
    setCurrentUser(null);
    setTimeout(() => {
      window.location.href = window.location.pathname + '?t=' + Date.now();
    }, 300);
  }

  if (!currentUser) return <LoginPage onLogin={handleLogin} />;
  return <PlanningApp currentUser={currentUser} onLogout={handleLogout} />;
}