"use client";

import { useSession, signOut } from "next-auth/react";
import { useState, useMemo } from "react";
import {
  ShieldAlert,
  Activity,
  Shield,
  ChevronRight,
  LogOut,
  Users,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";
import { AreaChart, Area, ResponsiveContainer } from "recharts";

import {
  CLINICIAN_SUMMARY,
  TRIAGE_PATIENTS,
  type TriagePatient,
  type RiskLevel,
} from "../_lib/mockManchesterData";

import { PatientTriageOverlay } from "./PatientTriageOverlay";

/* ─── Risk Level Config ─────────────────────────────────────────────── */

const RISK_CONFIG: Record<RiskLevel, { bg: string; text: string; border: string; dot: string; label: string }> = {
  critical: {
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
    dot: "bg-rose-500",
    label: "CRÍTICO",
  },
  high: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    dot: "bg-amber-500",
    label: "ALTO",
  },
  moderate: {
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-200",
    dot: "bg-sky-500",
    label: "MODERADO",
  },
  stable: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
    label: "ESTABLE",
  },
};

/* ─── Trend Icon ────────────────────────────────────────────────── */

function TrendIcon({ trend }: { trend: string }) {
  if (trend === "rising") return <TrendingUp className="w-4 h-4 text-amber-500" />;
  if (trend === "falling") return <TrendingDown className="w-4 h-4 text-orange-500" />;
  return <Minus className="w-4 h-4 text-emerald-500" />;
}

/* ─── Sparkline ──────────────────────────────────────────────────── */

function TriageSparkline({ data, level }: { data: number[]; level: RiskLevel }) {
  const color =
    level === "critical" ? "#e11d48" :
    level === "high" ? "#d97706" :
    level === "moderate" ? "#0284c7" :
    "#10b981";
  const chartData = data.map((v, i) => ({ i, v }));
  return (
    <div className="w-20 h-8 sm:w-24 sm:h-10">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 2, right: 0, left: 0, bottom: 2 }}>
          <defs>
            <linearGradient id={`triage-spark-${level}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="v"
            stroke={color}
            strokeWidth={1.5}
            fill={`url(#triage-spark-${level})`}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ─── Stat Card ──────────────────────────────────────────────────── */

function HUDCard({
  label,
  value,
  icon,
  accent,
  subtitle,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  accent: string;
  subtitle?: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center gap-3 mb-2 sm:mb-3">
        <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center ${accent}`}>
          {icon}
        </div>
        <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-widest leading-tight">
          {label}
        </span>
      </div>
      <p className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">{value}</p>
      {subtitle && (
        <p className="text-[10px] sm:text-xs text-slate-400 font-medium mt-1">{subtitle}</p>
      )}
    </div>
  );
}

/* ─── Risk Badge ─────────────────────────────────────────────────── */

function RiskBadge({ level, score }: { level: RiskLevel; score: number }) {
  const cfg = RISK_CONFIG[level];
  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-black ${cfg.bg} ${cfg.text} border ${cfg.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot} ${level === "critical" ? "animate-pulse" : ""}`} />
      {score}
    </div>
  );
}

/* ═══ MAIN COMPONENT ═════════════════════════════════════════════════ */

export function ClinicianDashboard() {
  const { data: session } = useSession();
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);

  const sortedPatients = useMemo(
    () => [...TRIAGE_PATIENTS].sort((a, b) => b.predictiveRisk.score - a.predictiveRisk.score),
    []
  );

  const selectedPatient = useMemo(
    () => sortedPatients.find((p) => p.id === selectedPatientId) ?? null,
    [selectedPatientId, sortedPatients]
  );

  const summary = CLINICIAN_SUMMARY;

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 text-slate-900 font-sans">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-8 pb-8 sm:pb-12">

          {/* ── Header ── */}
          <header className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-4">
            <div className="flex items-center gap-3 sm:gap-4">
              <img src="/zyntra-logo.svg" alt="Zyntra" className="h-7 sm:h-8 w-auto" />
              <div className="border-l border-slate-200 pl-3 sm:pl-4">
                <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                  Triage Predictivo
                </h1>
                <p className="text-[10px] sm:text-xs text-slate-400 font-medium">
                  Sistema de priorización clínica · T1D-UoM Dataset ·{" "}
                  {(session?.user as any)?.role ?? "CLINICIAN"}
                </p>
              </div>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="flex items-center gap-2 bg-zyntra-navy text-white font-bold rounded-xl px-4 sm:px-5 py-2.5 text-sm hover:opacity-90 transition-all active:scale-95 self-start sm:self-auto"
            >
              <LogOut className="w-4 h-4" />
              Salir
            </button>
          </header>

          {/* ── HUD Global — 3 Impact Cards ── */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6 sm:mb-8">
            <HUDCard
              label="Riesgo Alto (24-72h)"
              value={summary.highRiskPatients}
              accent="bg-rose-100 text-rose-600"
              icon={<ShieldAlert className="w-5 h-5" />}
              subtitle={`de ${summary.totalPatients} pacientes monitorizados`}
            />
            <HUDCard
              label="Adherencia al Sistema"
              value={`${summary.systemAdherence}%`}
              accent="bg-emerald-100 text-emerald-600"
              icon={<Activity className="w-5 h-5" />}
              subtitle="dispositivos sincronizados activamente"
            />
            <HUDCard
              label="Eventos Prevenidos"
              value={summary.preventedEvents}
              accent="bg-sky-100 text-sky-600"
              icon={<Shield className="w-5 h-5" />}
              subtitle="alertas predictivas accionadas (30d)"
            />
          </div>

          {/* ── Triage List ── */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            {/* List Header */}
            <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-slate-400" />
                <h2 className="font-black text-lg text-slate-900">Lista de Triage</h2>
              </div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                {sortedPatients.length} pacientes · ordenados por riesgo predictivo
              </span>
            </div>

            {/* Patient Rows */}
            <div className="divide-y divide-slate-50">
              {sortedPatients.map((patient) => (
                <button
                  key={patient.id}
                  onClick={() => setSelectedPatientId(patient.id)}
                  className={`w-full px-3 sm:px-6 py-3 sm:py-4 flex items-center gap-2 sm:gap-4 transition-colors text-left group ${
                    selectedPatientId === patient.id
                      ? "bg-zyntra-navy/[0.03]"
                      : "hover:bg-slate-50/80"
                  }`}
                >
                  {/* Avatar */}
                  <div
                    className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center text-white text-xs sm:text-sm font-black flex-shrink-0 transition-transform group-hover:scale-105 ${
                      patient.predictiveRisk.level === "critical"
                        ? "bg-rose-500"
                        : patient.predictiveRisk.level === "high"
                        ? "bg-amber-500"
                        : patient.predictiveRisk.level === "moderate"
                        ? "bg-sky-500"
                        : "bg-emerald-500"
                    }`}
                  >
                    {patient.name.charAt(0)}
                  </div>

                  {/* Name & Meta */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="font-bold text-slate-900 text-sm truncate">{patient.name}</p>
                      {patient.alertActive && (
                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse flex-shrink-0" />
                      )}
                    </div>
                    <p className="text-[10px] sm:text-xs text-slate-400 truncate">
                      {patient.diabetesType} · {patient.age}a · {patient.id}
                    </p>
                  </div>

                  {/* Glucose value + trend */}
                  <div className="text-right flex-shrink-0 w-16 sm:w-20">
                    <div className="flex items-center justify-end gap-1">
                      <span
                        className={`text-base sm:text-lg font-black ${
                          patient.cgm.current < 70
                            ? "text-orange-600"
                            : patient.cgm.current > 180
                            ? "text-amber-600"
                            : "text-slate-900"
                        }`}
                      >
                        {patient.cgm.current}
                      </span>
                      <TrendIcon trend={patient.cgm.trend} />
                    </div>
                    <p className="text-[10px] text-slate-400 font-medium">mg/dL</p>
                  </div>

                  {/* Sparkline */}
                  <div className="flex-shrink-0 hidden sm:block">
                    <TriageSparkline data={patient.cgm.history6h} level={patient.predictiveRisk.level} />
                  </div>

                  {/* TIR */}
                  <div className="flex-shrink-0 w-12 sm:w-14 text-center hidden md:block">
                    <p
                      className={`text-sm font-black ${
                        patient.cgm.tir24h >= 70
                          ? "text-emerald-600"
                          : patient.cgm.tir24h >= 50
                          ? "text-amber-600"
                          : "text-rose-600"
                      }`}
                    >
                      {patient.cgm.tir24h}%
                    </p>
                    <p className="text-[9px] text-slate-400 font-bold uppercase">TIR</p>
                  </div>

                  {/* Risk Score */}
                  <div className="flex-shrink-0">
                    <RiskBadge level={patient.predictiveRisk.level} score={patient.predictiveRisk.score} />
                  </div>

                  {/* Chevron */}
                  <ChevronRight className="w-4 h-4 text-slate-300 flex-shrink-0 group-hover:text-slate-500 transition-colors" />
                </button>
              ))}
            </div>
          </div>

          {/* ── Source Attribution ── */}
          <div className="mt-6 text-center">
            <p className="text-[10px] text-slate-400 font-medium">
              Datos simulados basados en{" "}
              <span className="font-bold">T1D-UoM — University of Manchester Coordinated Diabetes Study</span>
              {" "}· HSIL Harvard Hackathon 2026
            </p>
          </div>
        </div>
      </div>

      {/* ── Patient Triage Overlay (Informe de 5 min) ── */}
      {selectedPatient && (
        <PatientTriageOverlay
          patient={selectedPatient}
          onClose={() => setSelectedPatientId(null)}
        />
      )}
    </>
  );
}
