# CLAUDE.md — Zyntra Hackathon Context

## Project Overview
Zyntra is a **predictive metabolic intelligence layer** for diabetes patients (Type 1 focus).
Built for the HSIL Harvard Hackathon 2026 — Madrid Hub (April 10-11, 2026).

**Mission:** Convert metabolic signals (CGM, wearables, behavior) into actionable risk predictions
24h, 48h, and 72h before events occur. From reactive care to predictive care.

## Stack
- **Next.js 14** (App Router) + TypeScript
- **Tailwind CSS** — custom tokens: `zyntra-navy` (#0A1424), `zyntra-teal` (#67f1dc), `zyntra-green` (#006054)
- **Google Fonts**: Inter (sans, `--font-inter`) + Fraunces (serif, `--font-fraunces`)
- **Prisma** + SQLite (dev) / PostgreSQL (prod)
- **NextAuth** with RBAC: ADMIN, CLINICIAN, PATIENT, SERVICE roles
- **libsodium** — field-level encryption for CGM data
- **ElevenLabs** — voice TTS via `/api/zyntra/voice` (model: `eleven_multilingual_v2`)
- **Vitest** for testing

## Key Architecture
```
app/
  (auth)/login/          — Login page
  dashboard/             — Role-based dashboard (PATIENT vs CLINICIAN)
    _components/
      PatientDashboard.tsx    — 6-tab mobile-first patient view
      ClinicianDashboard.tsx  — Clinician panel (needs visual overhaul)
      ZyntraStatusCard.tsx    — Main card: glucose value + risk + coaching
      ZyntraChat.tsx          — AI chat modal with voice input
      ZyntraAlertOverlay.tsx  — Lockscreen alert simulation
      views/                  — DashboardView, BaselineView, HistoryView, etc.
    _lib/
      mockRiskData.ts         — PredictionResult mock data (3 scenarios)
      voiceAssistant.ts       — ElevenLabs + browser TTS fallback
  api/
    zyntrahack/status/route.ts — CORE: DataAgent → RiskAgent → CoachAgent pipeline
    zyntra/voice/route.ts      — ElevenLabs TTS endpoint
    zyntra/conversation/       — Chat endpoint

src/server/zyntra/
  engine.ts       — Rule-based risk engine (z-scores + sigmoid + horizon decay)
  hack/           — DataAgent, RiskAgent, CoachAgent for demo
```

## Risk Engine Logic
- **Domains**: glucose(35%), sleep(20%), HRV(20%), activity(15%), adherence(10%)
- **Horizon decay**: 24h=1.0, 48h=0.93, 72h=0.88
- **Levels**: low (<0.33), medium (<0.66), high (≥0.66)
- **Fallback**: rule-based z-score engine when ML (Python) is unavailable

## Demo Data
- Participant 2302 — Type 1 Diabetes patient (University of Manchester dataset)
- CSVs in `data/raw/demo/`: glucose (mmol/L!), activity, sleep, nutrition, basal, bolus
- 4 demo scenarios: `high` (203 mg/dL), `low` (57 mg/dL), `unstable`, `stable`
- Scenario switching via Presenter Bar (bottom-floating, semi-transparent)

## Critical Domain Knowledge
- **TIR (Time in Range)**: % time glucose 70-180 mg/dL. Target >70%. Primary KPI.
- **Hypoglycemia**: glucose < 70 mg/dL — acute danger
- **Hyperglycemia**: glucose > 180 mg/dL — chronic risk
- **Glucose units**: Demo data is in **mmol/L** — DataAgent converts to mg/dL (×18.0182)
- **CGM**: Dexcom G7 / FreeStyle Libre 3 — reading every 5 minutes

## Active Skills
@.agents/skills/next-best-practices/SKILL.md
@.agents/skills/vercel-react-best-practices/SKILL.md
@.agents/skills/vercel-composition-patterns/SKILL.md
@.agents/skills/tailwind-css-patterns/SKILL.md (if available)
@.agents/skills/typescript-advanced-types/SKILL.md
@.agents/skills/nodejs-backend-patterns/SKILL.md
@.agents/skills/prisma-client-api/SKILL.md
@.agents/skills/prisma-database-setup/SKILL.md
@.agents/skills/frontend-design/SKILL.md
@.agents/skills/accessibility/SKILL.md
@.agents/skills/vitest/SKILL.md
@.agents/skills/next-cache-components/SKILL.md

## Hackathon Priorities (P0 → build first)
1. **CGM Trace Chart** — Recharts line chart showing last 6h of glucose with colored zones (green 70-180, yellow 180-250, red <70/>250)
2. **TIR Donut Chart** — Animated ring showing In Range / Above / Below percentages
3. **Clinician Dashboard Visual Overhaul** — Patient card grid, active alerts, trend sparklines
4. **Smooth scenario transitions** — Animated number changes, color morphing

## Commands
```bash
npm run dev          # Start dev server (port 3000)
npm run test         # Vitest test suite
npx prisma studio    # Database GUI
npm run seed         # Seed demo data
```

## Demo Flow (3 min pitch)
1. Login as patient → HOME shows live glucose + risk score + coaching message
2. Switch scenario to "high" via Presenter Bar → risk score rises, alert fires
3. "Simulate Alert" → lockscreen with ElevenLabs voice
4. Open Zyntra Chat → voice Q&A
5. Switch to clinician view → patient panel with alerts

## Rules for AI Agents
- Always use Tailwind classes, never inline styles except for dynamic values
- Use `zyntra-navy`, `zyntra-teal`, `zyntra-green` from the design system
- Prefer Fraunces (`font-serif`) for headings, Inter (`font-sans`) for body
- Round corners: card=`rounded-[2.5rem]`, inner=`rounded-[1.5rem]`, button=`rounded-xl`
- Patient dashboard is mobile-first (≤480px); clinician is desktop (≥1024px)
- Never expose raw patientId in client-side logs
- All new API routes must check session via `getServerSession(authOptions)`
