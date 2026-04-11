"use client";

import { useMemo, useState, useRef, useEffect, useCallback } from "react";
import {
  X,
  Heart,
  Moon,
  Footprints,
  Brain,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Minus,
  Activity,
  Zap,
  Clock,
  BarChart3,
  MessageSquare,
  Send,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ReferenceLine,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import type { TriagePatient, RiskLevel } from "../_lib/mockManchesterData";

/* ─── Risk Config ────────────────────────────────────────────────── */

const RISK_COLORS: Record<RiskLevel, { gradient: string; stroke: string; badge: string; badgeText: string; accentBg: string; accentBorder: string; accentText: string }> = {
  critical: {
    gradient: "from-rose-600 to-rose-800",
    stroke: "#e11d48",
    badge: "bg-rose-100 border-rose-200",
    badgeText: "text-rose-700",
    accentBg: "bg-rose-50",
    accentBorder: "border-rose-200",
    accentText: "text-rose-800",
  },
  high: {
    gradient: "from-amber-500 to-amber-700",
    stroke: "#d97706",
    badge: "bg-amber-100 border-amber-200",
    badgeText: "text-amber-700",
    accentBg: "bg-amber-50",
    accentBorder: "border-amber-200",
    accentText: "text-amber-800",
  },
  moderate: {
    gradient: "from-sky-500 to-sky-700",
    stroke: "#0284c7",
    badge: "bg-sky-100 border-sky-200",
    badgeText: "text-sky-700",
    accentBg: "bg-sky-50",
    accentBorder: "border-sky-200",
    accentText: "text-sky-800",
  },
  stable: {
    gradient: "from-emerald-500 to-emerald-700",
    stroke: "#10b981",
    badge: "bg-emerald-100 border-emerald-200",
    badgeText: "text-emerald-700",
    accentBg: "bg-emerald-50",
    accentBorder: "border-emerald-200",
    accentText: "text-emerald-800",
  },
};

/* ─── Mini KPI Block ─────────────────────────────────────────────── */

function KPIBlock({
  label,
  value,
  unit,
  icon,
  color,
}: {
  label: string;
  value: string | number;
  unit?: string;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-100 p-3 sm:p-4">
      <div className="flex items-center gap-2 mb-1.5">
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${color}`}>{icon}</div>
        <span className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-tight">
          {label}
        </span>
      </div>
      <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
        {value}
        {unit && <span className="text-xs sm:text-sm font-medium text-slate-400 ml-0.5">{unit}</span>}
      </p>
    </div>
  );
}

/* ─── Signal Factor Chip ─────────────────────────────────────────── */

function SignalChip({ label, icon, active }: { label: string; icon: React.ReactNode; active: boolean }) {
  return (
    <div
      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
        active
          ? "bg-slate-900 text-white border-slate-900"
          : "bg-slate-50 text-slate-400 border-slate-200"
      }`}
    >
      {icon}
      {label}
    </div>
  );
}

/* ═══ MAIN OVERLAY ═══════════════════════════════════════════════════ */

interface PatientTriageOverlayProps {
  patient: TriagePatient;
  onClose: () => void;
}

export function PatientTriageOverlay({ patient, onClose }: PatientTriageOverlayProps) {
  const risk = RISK_COLORS[patient.predictiveRisk.level];

  /* ── CGM chart data (from props, not API) ── */
  const chartData = useMemo(() => {
    const now = new Date();
    return patient.cgm.history6h.map((v, i) => {
      const t = new Date(now.getTime() - (patient.cgm.history6h.length - 1 - i) * 15 * 60 * 1000);
      return {
        time: t.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }),
        value: v,
      };
    });
  }, [patient.cgm.history6h]);

  const yMin = Math.max(30, Math.floor(Math.min(...patient.cgm.history6h) / 10) * 10 - 10);
  const yMax = Math.min(400, Math.ceil(Math.max(...patient.cgm.history6h) / 10) * 10 + 20);

  /* ── TIR chart data (derived) ── */
  const tirData = useMemo(() => {
    const inRange = patient.cgm.tir24h;
    const below = patient.cgm.current < 70 ? Math.min(40, 100 - inRange) : Math.floor((100 - inRange) * 0.3);
    const above = 100 - inRange - below;
    return [
      { name: "En Rango", value: inRange, color: "#10b981" },
      { name: "Alto", value: Math.max(0, above), color: "#f59e0b" },
      { name: "Bajo", value: Math.max(0, below), color: "#f97316" },
    ].filter((d) => d.value > 0);
  }, [patient.cgm.tir24h, patient.cgm.current]);

  /* ── Sleep quality bar ── */
  const sleepSegments = [
    { label: "Profundo", pct: patient.sleep.deepSleepPct, color: "bg-indigo-600" },
    { label: "REM", pct: patient.sleep.remSleepPct, color: "bg-violet-500" },
    { label: "Ligero", pct: patient.sleep.lightSleepPct, color: "bg-sky-400" },
    { label: "Despierto", pct: patient.sleep.awakePct, color: "bg-slate-300" },
  ];

  return (
    <div className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-stretch justify-end animate-in fade-in duration-200">
      {/* Backdrop click to close */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Panel */}
      <div className="relative w-full sm:w-[480px] lg:w-[540px] bg-slate-50 overflow-y-auto no-scrollbar animate-in slide-in-from-right duration-300">
        {/* ── Sticky Header ── */}
        <div className={`sticky top-0 z-10 bg-gradient-to-r ${risk.gradient} px-4 sm:px-6 pt-4 sm:pt-5 pb-4 sm:pb-5`}>
          <div className="flex items-center justify-between mb-3">
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center text-white hover:bg-white/30 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${risk.badge} ${risk.badgeText}`}>
              Riesgo {patient.predictiveRisk.score}/100 · {patient.predictiveRisk.horizon}
            </div>
          </div>

          <div className="flex items-end gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center text-white text-2xl font-black flex-shrink-0">
              {patient.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-xl sm:text-2xl font-black text-white truncate">{patient.name}</h2>
              <p className="text-white/70 text-xs sm:text-sm font-medium">
                {patient.diabetesType} · {patient.age} años · BMI {patient.bmi} · {patient.id}
              </p>
            </div>
          </div>

          {/* Current glucose — hero number */}
          <div className="mt-4 flex items-end justify-between">
            <div>
              <span className="text-5xl sm:text-6xl font-black text-white tracking-tighter leading-none">
                {patient.cgm.current}
              </span>
              <span className="text-white/60 text-sm font-bold uppercase tracking-widest ml-1">mg/dL</span>
            </div>
            <div className="flex items-center gap-1.5 mb-1">
              {patient.cgm.trend === "rising" && <TrendingUp className="w-5 h-5 text-white/80" />}
              {patient.cgm.trend === "falling" && <TrendingDown className="w-5 h-5 text-white/80" />}
              {patient.cgm.trend === "stable" && <Minus className="w-5 h-5 text-white/80" />}
              <span className="text-xs text-white/60 font-bold uppercase">{patient.cgm.trend}</span>
            </div>
          </div>
        </div>

        {/* ── Content ── */}
        <div className="px-4 sm:px-6 pt-5 pb-8 space-y-5">

          {/* ═══ SECTION A: Estado Actual ═══ */}
          <section>
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              A · Estado Actual
            </h3>

            {/* CGM Chart (from props) */}
            <div className="bg-white rounded-[1.25rem] sm:rounded-2xl p-3 sm:p-4 border border-slate-100 shadow-sm mb-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-bold text-slate-900">Glucosa 6h</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">CGM</p>
              </div>
              <div className="h-36 sm:h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="overlay-cgm-grad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={risk.stroke} stopOpacity={0.25} />
                        <stop offset="100%" stopColor={risk.stroke} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <ReferenceArea y1={70} y2={180} fill="#10b981" fillOpacity={0.05} />
                    <ReferenceLine y={70} stroke="#f97316" strokeDasharray="4 4" strokeWidth={1} strokeOpacity={0.5} />
                    <ReferenceLine y={180} stroke="#f59e0b" strokeDasharray="4 4" strokeWidth={1} strokeOpacity={0.5} />
                    <XAxis
                      dataKey="time"
                      tick={{ fontSize: 9, fill: "#94a3b8" }}
                      tickLine={false}
                      axisLine={false}
                      interval="preserveStartEnd"
                      minTickGap={40}
                    />
                    <YAxis
                      domain={[yMin, yMax]}
                      tick={{ fontSize: 9, fill: "#94a3b8" }}
                      tickLine={false}
                      axisLine={false}
                      width={38}
                      tickCount={5}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.[0]) return null;
                        const v = payload[0].value as number;
                        const t = payload[0].payload.time;
                        const c = v < 70 ? "text-orange-600" : v > 180 ? "text-amber-600" : "text-emerald-600";
                        return (
                          <div className="bg-white/95 backdrop-blur-lg rounded-xl px-3 py-2 shadow-lg border border-slate-200">
                            <p className={`font-black text-lg ${c}`}>
                              {Math.round(v)} <span className="text-xs font-medium text-slate-400">mg/dL</span>
                            </p>
                            <p className="text-[10px] text-slate-400 font-medium">{t}</p>
                          </div>
                        );
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke={risk.stroke}
                      strokeWidth={2}
                      fill="url(#overlay-cgm-grad)"
                      dot={false}
                      activeDot={{ r: 4, stroke: "#fff", strokeWidth: 2, fill: risk.stroke }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* TIR Donut + HR / Activity / Sleep quick stats */}
            <div className="grid grid-cols-2 gap-3">
              {/* TIR Mini Donut */}
              <div className="bg-zyntra-navy rounded-2xl p-3 sm:p-4 relative overflow-hidden">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">TIR 24h</p>
                <div className="relative flex items-center justify-center" style={{ height: 100 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={tirData}
                        cx="50%"
                        cy="50%"
                        innerRadius={32}
                        outerRadius={44}
                        paddingAngle={3}
                        dataKey="value"
                        startAngle={90}
                        endAngle={-270}
                        strokeWidth={0}
                      >
                        {tirData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span
                      className={`text-xl font-black ${
                        patient.cgm.tir24h >= 70 ? "text-emerald-400" : patient.cgm.tir24h >= 50 ? "text-amber-400" : "text-rose-400"
                      }`}
                    >
                      {patient.cgm.tir24h}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Multimodal Quick Stats */}
              <div className="space-y-2.5">
                <div className="bg-white rounded-xl border border-slate-100 p-3 flex items-center gap-3">
                  <Heart className="w-4 h-4 text-rose-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900">{patient.heartRate.currentBpm} bpm</p>
                    <p className="text-[9px] text-slate-400 font-medium truncate">
                      VFC {patient.heartRate.hrvMs}ms
                      {patient.heartRate.hrvDropPercent > 10 && (
                        <span className="text-rose-500 font-bold"> ↓{patient.heartRate.hrvDropPercent}%</span>
                      )}
                    </p>
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-slate-100 p-3 flex items-center gap-3">
                  <Footprints className="w-4 h-4 text-sky-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900">
                      {(patient.activity.stepsToday / 1000).toFixed(1)}k pasos
                    </p>
                    <p className="text-[9px] text-slate-400 font-medium truncate">
                      {patient.activity.lastSessionType} · hace {patient.activity.lastSessionHoursAgo}h
                    </p>
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-slate-100 p-3 flex items-center gap-3">
                  <Moon className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900">{patient.sleep.durationHours}h sueño</p>
                    <p className="text-[9px] text-slate-400 font-medium truncate">
                      Score {patient.sleep.sleepScore}/100 ·{" "}
                      <span
                        className={`font-bold ${
                          patient.sleep.sleepDebt === "severe"
                            ? "text-rose-500"
                            : patient.sleep.sleepDebt === "moderate"
                            ? "text-amber-500"
                            : "text-emerald-500"
                        }`}
                      >
                        {patient.sleep.sleepDebt === "none" ? "OK" : `Deuda: ${patient.sleep.sleepDebt}`}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ═══ SECTION B: Root Cause AI Analysis ═══ */}
          <section>
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
              <Brain className="w-4 h-4" />
              B · Análisis de Causa Raíz (IA)
            </h3>

            <div className={`rounded-2xl border p-4 sm:p-5 ${risk.accentBg} ${risk.accentBorder}`}>
              {/* Alert line */}
              <div className="flex items-start gap-3 mb-3">
                <AlertTriangle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${risk.accentText}`} />
                <p className={`text-sm sm:text-[15px] font-black leading-snug ${risk.accentText}`}>
                  {patient.rootCause.alert}
                </p>
              </div>

              {/* Explanation */}
              <p className="text-sm text-slate-700 leading-relaxed mb-4">{patient.rootCause.cause}</p>

              {/* Cross-modal signal chips */}
              <div className="flex flex-wrap gap-2 mb-3">
                <SignalChip
                  label="CGM"
                  icon={<Activity className="w-3 h-3" />}
                  active={patient.rootCause.crossModalFactors.includes("CGM")}
                />
                <SignalChip
                  label="HRV"
                  icon={<Heart className="w-3 h-3" />}
                  active={patient.rootCause.crossModalFactors.includes("HRV")}
                />
                <SignalChip
                  label="Actividad"
                  icon={<Footprints className="w-3 h-3" />}
                  active={patient.rootCause.crossModalFactors.includes("Activity")}
                />
                <SignalChip
                  label="Sueño"
                  icon={<Moon className="w-3 h-3" />}
                  active={patient.rootCause.crossModalFactors.includes("Sleep")}
                />
                <SignalChip
                  label="Estrés"
                  icon={<Zap className="w-3 h-3" />}
                  active={patient.rootCause.crossModalFactors.includes("Stress")}
                />
                <SignalChip
                  label="BMI"
                  icon={<BarChart3 className="w-3 h-3" />}
                  active={patient.rootCause.crossModalFactors.includes("BMI")}
                />
              </div>

              {/* Confidence */}
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      patient.rootCause.confidence >= 80
                        ? "bg-emerald-500"
                        : patient.rootCause.confidence >= 60
                        ? "bg-amber-500"
                        : "bg-slate-400"
                    }`}
                    style={{ width: `${patient.rootCause.confidence}%` }}
                  />
                </div>
                <span className="text-[10px] font-bold text-slate-500">
                  {patient.rootCause.confidence}% confianza
                </span>
              </div>
            </div>

            {/* Sleep breakdown bar */}
            <div className="mt-3 bg-white rounded-xl border border-slate-100 p-4">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                Arquitectura del Sueño
              </p>
              <div className="flex rounded-full h-3 overflow-hidden">
                {sleepSegments.map((seg) => (
                  <div
                    key={seg.label}
                    className={`${seg.color} transition-all duration-500`}
                    style={{ width: `${seg.pct}%` }}
                    title={`${seg.label}: ${seg.pct}%`}
                  />
                ))}
              </div>
              <div className="flex justify-between mt-2">
                {sleepSegments.map((seg) => (
                  <div key={seg.label} className="flex items-center gap-1">
                    <span className={`w-2 h-2 rounded-full ${seg.color}`} />
                    <span className="text-[9px] text-slate-400 font-medium">
                      {seg.label} {seg.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ═══ SECTION C: Long-Term KPIs ═══ */}
          <section>
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              C · KPIs a Largo Plazo
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <KPIBlock
                label="HbA1c Est."
                value={patient.longTermKPIs.estimatedHbA1c.toFixed(1)}
                unit="%"
                icon={<Activity className="w-4 h-4" />}
                color={
                  patient.longTermKPIs.estimatedHbA1c <= 6.5
                    ? "bg-emerald-100 text-emerald-600"
                    : patient.longTermKPIs.estimatedHbA1c <= 7.5
                    ? "bg-amber-100 text-amber-600"
                    : "bg-rose-100 text-rose-600"
                }
              />
              <KPIBlock
                label="TIR 90d"
                value={patient.longTermKPIs.avgTir90d}
                unit="%"
                icon={<BarChart3 className="w-4 h-4" />}
                color={
                  patient.longTermKPIs.avgTir90d >= 70
                    ? "bg-emerald-100 text-emerald-600"
                    : patient.longTermKPIs.avgTir90d >= 50
                    ? "bg-amber-100 text-amber-600"
                    : "bg-rose-100 text-rose-600"
                }
              />
              <KPIBlock
                label="Picos Estrés"
                value={`${patient.longTermKPIs.stressPeaksPerWeek}/sem`}
                icon={<Zap className="w-4 h-4" />}
                color={
                  patient.longTermKPIs.stressPeaksPerWeek <= 1
                    ? "bg-emerald-100 text-emerald-600"
                    : patient.longTermKPIs.stressPeaksPerWeek <= 3
                    ? "bg-amber-100 text-amber-600"
                    : "bg-rose-100 text-rose-600"
                }
              />
              <KPIBlock
                label="Hipos (30d)"
                value={patient.longTermKPIs.hypoEventsLast30d}
                icon={<TrendingDown className="w-4 h-4" />}
                color={
                  patient.longTermKPIs.hypoEventsLast30d <= 3
                    ? "bg-emerald-100 text-emerald-600"
                    : patient.longTermKPIs.hypoEventsLast30d <= 8
                    ? "bg-amber-100 text-amber-600"
                    : "bg-rose-100 text-rose-600"
                }
              />
              <KPIBlock
                label="Hipers (30d)"
                value={patient.longTermKPIs.hyperEventsLast30d}
                icon={<TrendingUp className="w-4 h-4" />}
                color={
                  patient.longTermKPIs.hyperEventsLast30d <= 5
                    ? "bg-emerald-100 text-emerald-600"
                    : patient.longTermKPIs.hyperEventsLast30d <= 12
                    ? "bg-amber-100 text-amber-600"
                    : "bg-rose-100 text-rose-600"
                }
              />
              <KPIBlock
                label="Estrés HR"
                value={patient.heartRate.stressLevel}
                unit="/100"
                icon={<Heart className="w-4 h-4" />}
                color={
                  patient.heartRate.stressLevel <= 30
                    ? "bg-emerald-100 text-emerald-600"
                    : patient.heartRate.stressLevel <= 55
                    ? "bg-amber-100 text-amber-600"
                    : "bg-rose-100 text-rose-600"
                }
              />
            </div>
          </section>

          {/* ═══ SECTION D: Co-Piloto Clínico (Gemini · Multi-Agent) ═══ */}
          <section>
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
              <MessageSquare className="w-4 h-4" />
              D · Co-Piloto Clínico (Zyntra-Med)
            </h3>
            <ClinicalChat patient={patient} />
          </section>

          {/* ── Disclaimer ── */}
          <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-3 sm:p-4 text-xs sm:text-sm font-medium">
            <strong>Disclaimer:</strong> Zyntra es una herramienta de apoyo clínico predictivo. No sustituye el
            juicio médico profesional. Supervisión humana requerida.
          </div>
        </div>
      </div>
    </div>
  );
}
/* ═══ CLINICAL CHAT COMPONENT ════════════════════════════════════════ */

type ChatMsg = { role: "user" | "model"; text: string };

function ClinicalChat({ patient }: { patient: TriagePatient }) {
  const initialMsg: ChatMsg = {
    role: "model",
    text: `Hola Dr. He analizado los datos de **${patient.name}**. Su riesgo actual del **${patient.predictiveRisk.score}/100** (${patient.predictiveRisk.level}) está correlacionado con una deuda de sueño de **${patient.sleep.durationHours}h** combinada con la actividad *${patient.activity.lastSessionType}* reciente. Horizonte de riesgo: ${patient.predictiveRisk.horizon}. ¿En qué te puedo ayudar?`,
  };

  const [messages, setMessages] = useState<ChatMsg[]>([initialMsg]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: ChatMsg = { role: "user", text };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      // History excludes the initial greeting (it lives in the system prompt)
      const history = next.slice(1).map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch("/api/zyntra/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, patient, history }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error ?? "Error del servidor");

      setMessages((prev) => [...prev, { role: "model", text: data.reply }]);
    } catch (err: any) {
      setError(err.message ?? "No se pudo conectar con Zyntra-Med.");
    } finally {
      setLoading(false);
    }
  }, [input, loading, messages, patient]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Simple bold/italic markdown renderer (no extra lib needed)
  function renderText(text: string) {
    const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**"))
        return <strong key={i}>{part.slice(2, -2)}</strong>;
      if (part.startsWith("*") && part.endsWith("*"))
        return <em key={i}>{part.slice(1, -1)}</em>;
      return <span key={i}>{part}</span>;
    });
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col shadow-sm">
      {/* Header */}
      <div className="bg-slate-50 border-b border-slate-100 p-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${loading ? "bg-amber-400 animate-pulse" : "bg-emerald-500 animate-pulse"}`} />
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
            {loading ? "Zyntra procesando..." : "Zyntra-Med Activo"}
          </span>
        </div>
        <span className="text-[9px] font-bold text-slate-400 uppercase bg-slate-200/50 px-2 py-0.5 rounded-full">
          Gemini · Multi-Agent
        </span>
      </div>

      {/* Messages */}
      <div className="p-4 space-y-3 max-h-72 overflow-y-auto no-scrollbar">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex gap-2.5 ${
              msg.role === "user" ? "flex-row-reverse" : "flex-row"
            }`}
          >
            {/* Avatar */}
            <div
              className={`w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 text-white text-[10px] font-black ${
                msg.role === "model"
                  ? "bg-gradient-to-br from-sky-500 to-indigo-600"
                  : "bg-gradient-to-br from-slate-600 to-slate-800"
              }`}
            >
              {msg.role === "model" ? <Brain className="w-3.5 h-3.5" /> : "Dr"}
            </div>

            {/* Bubble */}
            <div
              className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed max-w-[85%] ${
                msg.role === "model"
                  ? "bg-slate-50 border border-slate-100 rounded-tl-none text-slate-700"
                  : "bg-sky-500 text-white rounded-tr-none"
              }`}
            >
              {renderText(msg.text)}
            </div>
          </div>
        ))}

        {/* Loading bubble */}
        {loading && (
          <div className="flex gap-2.5 flex-row">
            <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
              <Brain className="w-3.5 h-3.5 text-white" />
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-2xl rounded-tl-none px-4 py-3 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-bounce" style={{ animationDelay: "0ms" }} />
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-bounce" style={{ animationDelay: "150ms" }} />
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-bounce" style={{ animationDelay: "300ms" }} />
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="text-xs text-rose-500 bg-rose-50 border border-rose-200 rounded-xl p-2.5">
            ⚠️ {error}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-3 pb-3 pt-1 border-t border-slate-100">
        <div className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Pregunta a Zyntra sobre este paciente..."
            disabled={loading}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-4 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all placeholder:text-slate-400 disabled:opacity-60"
          />
          <button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 bg-sky-500 text-white rounded-lg flex items-center justify-center hover:bg-sky-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Send className="w-3.5 h-3.5 -ml-0.5" />
          </button>
        </div>
        <p className="text-[9px] text-center text-slate-400 font-medium mt-2">
          Zyntra-Med · Gemini 2.5 Flash · Las sugerencias clínicas requieren revisión humana.
        </p>
      </div>
    </div>
  );
}
