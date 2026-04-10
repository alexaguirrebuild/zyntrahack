/**
 * Mock data based on the T1D-UoM (University of Manchester) Coordinated Diabetes Study
 * Dataset: https://research.manchester.ac.uk/en/datasets/t1d-uom
 *
 * Original data fields mapped:
 *   Glucose    → bg_ts, value (mmol/L → converted to mg/dL × 18)
 *   Activity   → activity_type, active_Kcal, step_count, met, intensity
 *   Sleep      → sleep_ts, heart_rate, stress_level_value, sleep_level, resting_heart_rate
 *   SleepTime  → duration_in_sec, deep_sleep_s, light_sleep_s, rem_sleep_s, awake_s
 *   Demographics → weight_kg, height_m, bmi
 */

/* ─── Types ─────────────────────────────────────────────────────────────── */

export type RiskLevel = "critical" | "high" | "moderate" | "stable";

export interface GlucoseSnapshot {
  current: number;           // mg/dL
  trend: "rising" | "falling" | "stable";
  tir24h: number;            // % Time in Range (70-180)
  history6h: number[];       // last ~24 data points (every 15 min)
  avgLast90d: number;        // mg/dL average
}

export interface HeartRateData {
  restingBpm: number;
  currentBpm: number;
  hrvMs: number;             // Heart Rate Variability in ms
  hrvDropPercent: number;    // % drop from baseline (0 = normal)
  stressLevel: number;       // 0-100 (from Garmin)
}

export interface ActivityData {
  lastSessionType: string;   // WALKING, RUNNING, STRENGTH, SEDENTARY
  lastSessionHoursAgo: number;
  activeKcalToday: number;
  stepsToday: number;
  avgMet: number;            // Metabolic Equivalent
}

export interface SleepData {
  durationHours: number;
  deepSleepPct: number;
  remSleepPct: number;
  lightSleepPct: number;
  awakePct: number;
  sleepDebt: "none" | "mild" | "moderate" | "severe";
  sleepScore: number;        // 0-100
}

export interface RootCauseAnalysis {
  alert: string;
  cause: string;
  crossModalFactors: string[];  // which data streams contributed
  confidence: number;           // 0-100
}

export interface LongTermKPIs {
  estimatedHbA1c: number;
  avgTir90d: number;
  stressPeaksPerWeek: number;
  hypoEventsLast30d: number;
  hyperEventsLast30d: number;
}

export interface TriagePatient {
  id: string;
  name: string;
  age: number;
  diabetesType: "T1D" | "T2D";
  bmi: number;
  predictiveRisk: {
    score: number;           // 0-100
    level: RiskLevel;
    horizon: string;         // "24h", "48h", "72h"
  };
  cgm: GlucoseSnapshot;
  heartRate: HeartRateData;
  activity: ActivityData;
  sleep: SleepData;
  rootCause: RootCauseAnalysis;
  longTermKPIs: LongTermKPIs;
  lastSync: string;          // ISO timestamp
  alertActive: boolean;
}

export interface ClinicianSummary {
  totalPatients: number;
  highRiskPatients: number;
  systemAdherence: number;   // %
  preventedEvents: number;
}

/* ─── Mock data ─────────────────────────────────────────────────────────── */

export const CLINICIAN_SUMMARY: ClinicianSummary = {
  totalPatients: 45,
  highRiskPatients: 3,
  systemAdherence: 94,
  preventedEvents: 12,
};

// Sparkline helpers: realistic glucose patterns derived from actual UoM CGM readings
const SPARK_HYPO: number[] = [
  126, 118, 112, 105, 98, 94, 88, 82, 79, 75, 72, 70, 68, 67, 65, 62, 60, 58, 55, 53, 50, 48, 47, 46
];
const SPARK_HYPER: number[] = [
  130, 138, 145, 155, 168, 178, 190, 205, 218, 225, 235, 248, 258, 265, 270, 278, 282, 288, 290, 295, 298, 302, 308, 315
];
const SPARK_UNSTABLE: number[] = [
  85, 120, 165, 190, 210, 175, 130, 95, 72, 68, 78, 115, 155, 185, 200, 170, 140, 105, 88, 75, 95, 135, 170, 195
];
const SPARK_RISING: number[] = [
  92, 95, 100, 108, 115, 122, 130, 138, 145, 155, 162, 170, 178, 185, 190, 195, 200, 208, 215, 220, 228, 232, 238, 245
];
const SPARK_STABLE: number[] = [
  118, 115, 120, 122, 125, 120, 118, 115, 112, 115, 118, 120, 122, 120, 118, 115, 118, 120, 115, 118, 122, 120, 118, 115
];
const SPARK_FALLING: number[] = [
  185, 178, 170, 162, 155, 148, 142, 135, 128, 122, 118, 112, 108, 105, 100, 98, 95, 92, 90, 88, 85, 82, 80, 78
];

export const TRIAGE_PATIENTS: TriagePatient[] = [
  {
    id: "UoM-2302",
    name: "María García",
    age: 28,
    diabetesType: "T1D",
    bmi: 20.1,
    predictiveRisk: { score: 92, level: "critical", horizon: "24h" },
    cgm: {
      current: 52,
      trend: "falling",
      tir24h: 38,
      history6h: SPARK_HYPO,
      avgLast90d: 142,
    },
    heartRate: {
      restingBpm: 62,
      currentBpm: 88,
      hrvMs: 28,
      hrvDropPercent: 35,
      stressLevel: 72,
    },
    activity: {
      lastSessionType: "STRENGTH",
      lastSessionHoursAgo: 2,
      activeKcalToday: 420,
      stepsToday: 8200,
      avgMet: 6.2,
    },
    sleep: {
      durationHours: 4.2,
      deepSleepPct: 8,
      remSleepPct: 12,
      lightSleepPct: 65,
      awakePct: 15,
      sleepDebt: "severe",
      sleepScore: 32,
    },
    rootCause: {
      alert: "Riesgo 92% de hipoglucemia severa inminente.",
      cause: "Caída del 35% en VFC detectada tras sesión de fuerza nocturna + privación de sueño severa (4.2h). Glucosa en descenso acelerado desde 126→52 mg/dL en 6h.",
      crossModalFactors: ["CGM", "HRV", "Activity", "Sleep"],
      confidence: 94,
    },
    longTermKPIs: {
      estimatedHbA1c: 7.2,
      avgTir90d: 58,
      stressPeaksPerWeek: 5,
      hypoEventsLast30d: 12,
      hyperEventsLast30d: 8,
    },
    lastSync: "2026-04-10T19:42:00Z",
    alertActive: true,
  },
  {
    id: "UoM-2310",
    name: "Carlos Ruiz",
    age: 35,
    diabetesType: "T1D",
    bmi: 24.4,
    predictiveRisk: { score: 85, level: "critical", horizon: "24h" },
    cgm: {
      current: 315,
      trend: "rising",
      tir24h: 42,
      history6h: SPARK_HYPER,
      avgLast90d: 178,
    },
    heartRate: {
      restingBpm: 68,
      currentBpm: 95,
      hrvMs: 32,
      hrvDropPercent: 28,
      stressLevel: 65,
    },
    activity: {
      lastSessionType: "SEDENTARY",
      lastSessionHoursAgo: 18,
      activeKcalToday: 85,
      stepsToday: 1200,
      avgMet: 1.1,
    },
    sleep: {
      durationHours: 5.8,
      deepSleepPct: 12,
      remSleepPct: 18,
      lightSleepPct: 55,
      awakePct: 15,
      sleepDebt: "moderate",
      sleepScore: 48,
    },
    rootCause: {
      alert: "Riesgo 85% de hiperglucemia prolongada.",
      cause: "18h de sedentarismo continuo con ingesta calórica no compensada. Estrés elevado (65/100) y sueño fragmentado contribuyen a resistencia insulínica transitoria.",
      crossModalFactors: ["CGM", "Activity", "Sleep", "Stress"],
      confidence: 88,
    },
    longTermKPIs: {
      estimatedHbA1c: 8.1,
      avgTir90d: 45,
      stressPeaksPerWeek: 4,
      hypoEventsLast30d: 3,
      hyperEventsLast30d: 18,
    },
    lastSync: "2026-04-10T19:38:00Z",
    alertActive: true,
  },
  {
    id: "UoM-2304",
    name: "Elena Martínez",
    age: 34,
    diabetesType: "T1D",
    bmi: 30.1,
    predictiveRisk: { score: 78, level: "high", horizon: "48h" },
    cgm: {
      current: 195,
      trend: "rising",
      tir24h: 52,
      history6h: SPARK_UNSTABLE,
      avgLast90d: 165,
    },
    heartRate: {
      restingBpm: 72,
      currentBpm: 82,
      hrvMs: 38,
      hrvDropPercent: 18,
      stressLevel: 55,
    },
    activity: {
      lastSessionType: "WALKING",
      lastSessionHoursAgo: 5,
      activeKcalToday: 210,
      stepsToday: 5800,
      avgMet: 3.2,
    },
    sleep: {
      durationHours: 6.5,
      deepSleepPct: 15,
      remSleepPct: 20,
      lightSleepPct: 52,
      awakePct: 13,
      sleepDebt: "mild",
      sleepScore: 58,
    },
    rootCause: {
      alert: "Patrón glucémico inestable — riesgo de pico nocturno.",
      cause: "Variabilidad glucémica extrema (85→210→68 mg/dL). BMI elevado (30.1) sugiere factor de resistencia. Sueño con bajo %REM indica regulación hormonal comprometida.",
      crossModalFactors: ["CGM", "Sleep", "BMI"],
      confidence: 82,
    },
    longTermKPIs: {
      estimatedHbA1c: 7.6,
      avgTir90d: 55,
      stressPeaksPerWeek: 3,
      hypoEventsLast30d: 8,
      hyperEventsLast30d: 14,
    },
    lastSync: "2026-04-10T19:35:00Z",
    alertActive: true,
  },
  {
    id: "UoM-2301",
    name: "Ana Fernández",
    age: 22,
    diabetesType: "T1D",
    bmi: 24.4,
    predictiveRisk: { score: 62, level: "high", horizon: "48h" },
    cgm: {
      current: 245,
      trend: "rising",
      tir24h: 55,
      history6h: SPARK_RISING,
      avgLast90d: 158,
    },
    heartRate: {
      restingBpm: 58,
      currentBpm: 75,
      hrvMs: 45,
      hrvDropPercent: 12,
      stressLevel: 42,
    },
    activity: {
      lastSessionType: "RUNNING",
      lastSessionHoursAgo: 8,
      activeKcalToday: 520,
      stepsToday: 12400,
      avgMet: 7.5,
    },
    sleep: {
      durationHours: 7.2,
      deepSleepPct: 22,
      remSleepPct: 25,
      lightSleepPct: 45,
      awakePct: 8,
      sleepDebt: "none",
      sleepScore: 78,
    },
    rootCause: {
      alert: "Tendencia ascendente moderada — vigilar rebote post-ejercicio.",
      cause: "Glucosa en ascenso sostenido post-running (8h atrás). Posible efecto gluconeogénesis tardía. Buena calidad de sueño mitiga parcialmente el riesgo.",
      crossModalFactors: ["CGM", "Activity"],
      confidence: 75,
    },
    longTermKPIs: {
      estimatedHbA1c: 7.0,
      avgTir90d: 65,
      stressPeaksPerWeek: 2,
      hypoEventsLast30d: 5,
      hyperEventsLast30d: 10,
    },
    lastSync: "2026-04-10T19:40:00Z",
    alertActive: false,
  },
  {
    id: "UoM-2309",
    name: "Diego Torres",
    age: 41,
    diabetesType: "T1D",
    bmi: 26.8,
    predictiveRisk: { score: 45, level: "moderate", horizon: "72h" },
    cgm: {
      current: 78,
      trend: "falling",
      tir24h: 72,
      history6h: SPARK_FALLING,
      avgLast90d: 138,
    },
    heartRate: {
      restingBpm: 65,
      currentBpm: 70,
      hrvMs: 52,
      hrvDropPercent: 8,
      stressLevel: 30,
    },
    activity: {
      lastSessionType: "WALKING",
      lastSessionHoursAgo: 3,
      activeKcalToday: 280,
      stepsToday: 9500,
      avgMet: 3.8,
    },
    sleep: {
      durationHours: 7.8,
      deepSleepPct: 25,
      remSleepPct: 22,
      lightSleepPct: 45,
      awakePct: 8,
      sleepDebt: "none",
      sleepScore: 82,
    },
    rootCause: {
      alert: "Descenso lento controlado — monitorizar para prevenir hipoglucemia nocturna.",
      cause: "Glucosa descendiendo gradualmente (185→78). Patrón consistente con actividad moderada sostenida. Sin factores agravantes multimodales.",
      crossModalFactors: ["CGM", "Activity"],
      confidence: 70,
    },
    longTermKPIs: {
      estimatedHbA1c: 6.5,
      avgTir90d: 74,
      stressPeaksPerWeek: 1,
      hypoEventsLast30d: 3,
      hyperEventsLast30d: 5,
    },
    lastSync: "2026-04-10T19:44:00Z",
    alertActive: false,
  },
  {
    id: "UoM-2307",
    name: "Lucía Romero",
    age: 19,
    diabetesType: "T1D",
    bmi: 21.5,
    predictiveRisk: { score: 25, level: "stable", horizon: "72h" },
    cgm: {
      current: 118,
      trend: "stable",
      tir24h: 88,
      history6h: SPARK_STABLE,
      avgLast90d: 122,
    },
    heartRate: {
      restingBpm: 58,
      currentBpm: 62,
      hrvMs: 65,
      hrvDropPercent: 0,
      stressLevel: 18,
    },
    activity: {
      lastSessionType: "WALKING",
      lastSessionHoursAgo: 1,
      activeKcalToday: 340,
      stepsToday: 11200,
      avgMet: 4.0,
    },
    sleep: {
      durationHours: 8.1,
      deepSleepPct: 28,
      remSleepPct: 24,
      lightSleepPct: 42,
      awakePct: 6,
      sleepDebt: "none",
      sleepScore: 91,
    },
    rootCause: {
      alert: "Estado metabólico óptimo.",
      cause: "Todos los indicadores multimodales dentro de rangos saludables. Excelente adherencia al CGM y patrón de sueño restaurador.",
      crossModalFactors: ["CGM"],
      confidence: 95,
    },
    longTermKPIs: {
      estimatedHbA1c: 5.9,
      avgTir90d: 86,
      stressPeaksPerWeek: 0,
      hypoEventsLast30d: 1,
      hyperEventsLast30d: 2,
    },
    lastSync: "2026-04-10T19:45:00Z",
    alertActive: false,
  },
  {
    id: "UoM-2313",
    name: "Pablo Navarro",
    age: 30,
    diabetesType: "T1D",
    bmi: 23.2,
    predictiveRisk: { score: 18, level: "stable", horizon: "72h" },
    cgm: {
      current: 122,
      trend: "stable",
      tir24h: 82,
      history6h: [115, 118, 120, 122, 125, 122, 120, 118, 115, 118, 120, 122, 125, 122, 118, 115, 120, 122, 118, 115, 118, 120, 122, 120],
      avgLast90d: 128,
    },
    heartRate: {
      restingBpm: 60,
      currentBpm: 65,
      hrvMs: 60,
      hrvDropPercent: 2,
      stressLevel: 22,
    },
    activity: {
      lastSessionType: "RUNNING",
      lastSessionHoursAgo: 4,
      activeKcalToday: 480,
      stepsToday: 14200,
      avgMet: 5.5,
    },
    sleep: {
      durationHours: 7.5,
      deepSleepPct: 24,
      remSleepPct: 22,
      lightSleepPct: 48,
      awakePct: 6,
      sleepDebt: "none",
      sleepScore: 85,
    },
    rootCause: {
      alert: "Rango estable — sin intervención requerida.",
      cause: "Control glucémico ejemplar. Actividad física regular y sueño de calidad. Modelo de adherencia para el resto de la cohorte.",
      crossModalFactors: ["CGM"],
      confidence: 96,
    },
    longTermKPIs: {
      estimatedHbA1c: 6.1,
      avgTir90d: 82,
      stressPeaksPerWeek: 0,
      hypoEventsLast30d: 1,
      hyperEventsLast30d: 3,
    },
    lastSync: "2026-04-10T19:43:00Z",
    alertActive: false,
  },
  {
    id: "UoM-2405",
    name: "Sofía Delgado",
    age: 25,
    diabetesType: "T1D",
    bmi: 22.0,
    predictiveRisk: { score: 12, level: "stable", horizon: "72h" },
    cgm: {
      current: 115,
      trend: "stable",
      tir24h: 91,
      history6h: [112, 115, 118, 115, 112, 115, 118, 120, 118, 115, 112, 115, 118, 115, 112, 115, 118, 120, 118, 115, 112, 115, 118, 115],
      avgLast90d: 118,
    },
    heartRate: {
      restingBpm: 55,
      currentBpm: 60,
      hrvMs: 72,
      hrvDropPercent: 0,
      stressLevel: 12,
    },
    activity: {
      lastSessionType: "WALKING",
      lastSessionHoursAgo: 2,
      activeKcalToday: 310,
      stepsToday: 10800,
      avgMet: 3.5,
    },
    sleep: {
      durationHours: 8.5,
      deepSleepPct: 30,
      remSleepPct: 26,
      lightSleepPct: 38,
      awakePct: 6,
      sleepDebt: "none",
      sleepScore: 94,
    },
    rootCause: {
      alert: "Estado óptimo — paciente modelo.",
      cause: "TIR 91% excepcional. Métricas de sueño, actividad y estrés en rangos ideales. Sin intervención necesaria.",
      crossModalFactors: ["CGM"],
      confidence: 98,
    },
    longTermKPIs: {
      estimatedHbA1c: 5.6,
      avgTir90d: 89,
      stressPeaksPerWeek: 0,
      hypoEventsLast30d: 0,
      hyperEventsLast30d: 1,
    },
    lastSync: "2026-04-10T19:44:00Z",
    alertActive: false,
  },
];
