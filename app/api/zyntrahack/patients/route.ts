import { NextResponse } from 'next/server';
import { DataAgent } from '@/server/zyntra/hack/DataAgent';
import { RiskAgent } from '@/server/zyntra/hack/RiskAgent';

/**
 * GET /api/zyntrahack/patients
 *
 * Returns a list of demo patients with their current status for the clinician dashboard.
 * Uses real data for participant 2302, generates plausible demo data for others.
 */

interface PatientSummary {
  id: string;
  name: string;
  age: number;
  diabetesType: string;
  latestGlucose: number;
  glucoseUnit: string;
  glucoseTrend: 'rising' | 'falling' | 'stable';
  riskScore: number;
  riskLevel: 'low' | 'medium' | 'high';
  glucoseScenario: 'low' | 'high' | 'unstable' | 'stable';
  tir: number;
  lastSync: string;
  alertActive: boolean;
  alertMessage: string;
  sparkline: number[];
}

// Realistic demo patient profiles for clinician panel
const DEMO_PATIENTS: Omit<PatientSummary, 'latestGlucose' | 'riskScore' | 'riskLevel' | 'glucoseScenario' | 'tir' | 'lastSync' | 'alertActive' | 'alertMessage' | 'sparkline' | 'glucoseTrend'>[] = [
  { id: '2302', name: 'María García', age: 28, diabetesType: 'T1D', glucoseUnit: 'mg/dL' },
  { id: '4501', name: 'Carlos Ruiz', age: 45, diabetesType: 'T2D', glucoseUnit: 'mg/dL' },
  { id: '3187', name: 'Elena Martínez', age: 34, diabetesType: 'T1D', glucoseUnit: 'mg/dL' },
  { id: '5923', name: 'Javier López', age: 52, diabetesType: 'T2D', glucoseUnit: 'mg/dL' },
  { id: '7744', name: 'Ana Fernández', age: 19, diabetesType: 'T1D', glucoseUnit: 'mg/dL' },
  { id: '6210', name: 'Diego Torres', age: 61, diabetesType: 'T2D', glucoseUnit: 'mg/dL' },
];

// Generate realistic sparkline data
function generateSparkline(scenario: 'low' | 'high' | 'unstable' | 'stable'): number[] {
  const base = scenario === 'low' ? 65 : scenario === 'high' ? 195 : scenario === 'unstable' ? 140 : 120;
  const volatility = scenario === 'unstable' ? 40 : scenario === 'stable' ? 10 : 25;
  return Array.from({ length: 12 }, () =>
    Math.round(base + (Math.random() - 0.5) * volatility)
  );
}

export async function GET() {
  try {
    const dataAgent = DataAgent.getInstance();
    const riskAgent = new RiskAgent();

    // --- Real patient: 2302 ---
    const realData = await dataAgent.getParticipantData('2302');
    let realPatient: PatientSummary | null = null;

    if (realData) {
      const sorted = [...realData.glucose].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
      const latest = sorted[0];
      const prev = sorted[1];
      const trend = latest && prev
        ? latest.value - prev.value > 5 ? 'rising' : latest.value - prev.value < -5 ? 'falling' : 'stable'
        : 'stable';

      const risk = riskAgent.calculateRisk(realData);
      const last24h = sorted.filter(g => (sorted[0].timestamp.getTime() - g.timestamp.getTime()) < 24 * 60 * 60 * 1000);
      const inRange = last24h.filter(g => g.value >= 70 && g.value <= 180).length;
      const tir = last24h.length > 0 ? Math.round((inRange / last24h.length) * 100) : 0;

      realPatient = {
        ...DEMO_PATIENTS[0],
        latestGlucose: Math.round(latest?.value ?? 0),
        glucoseTrend: trend as 'rising' | 'falling' | 'stable',
        riskScore: risk.riskScore,
        riskLevel: risk.riskLevel,
        glucoseScenario: risk.glucoseScenario,
        tir,
        lastSync: latest?.timestamp.toISOString() ?? new Date().toISOString(),
        alertActive: risk.glucoseScenario !== 'stable',
        alertMessage: risk.glucoseScenario !== 'stable' ? risk.explanation : '',
        sparkline: sorted.slice(0, 12).map(g => Math.round(g.value)).reverse(),
      };
    }

    // --- Simulated patients ---
    const simScenarios: Array<{ scenario: 'low' | 'high' | 'unstable' | 'stable'; glucose: number; risk: number; tir: number }> = [
      { scenario: 'stable', glucose: 127, risk: 18, tir: 85 },
      { scenario: 'high', glucose: 215, risk: 72, tir: 58 },
      { scenario: 'stable', glucose: 134, risk: 22, tir: 79 },
      { scenario: 'low', glucose: 62, risk: 78, tir: 62 },
      { scenario: 'unstable', glucose: 168, risk: 55, tir: 68 },
    ];

    const simPatients: PatientSummary[] = DEMO_PATIENTS.slice(1).map((p, i) => {
      const sim = simScenarios[i];
      return {
        ...p,
        latestGlucose: sim.glucose,
        glucoseTrend: sim.scenario === 'high' ? 'rising' : sim.scenario === 'low' ? 'falling' : 'stable',
        riskScore: sim.risk,
        riskLevel: sim.risk > 70 ? 'high' : sim.risk > 30 ? 'medium' : 'low',
        glucoseScenario: sim.scenario,
        tir: sim.tir,
        lastSync: new Date(Date.now() - Math.random() * 600000).toISOString(),
        alertActive: sim.scenario !== 'stable',
        alertMessage: sim.scenario === 'high' ? `Glucose at ${sim.glucose} mg/dL — above target range.`
          : sim.scenario === 'low' ? `Glucose at ${sim.glucose} mg/dL — below safe range.`
          : sim.scenario === 'unstable' ? 'Glucose variability increased — monitor closely.'
          : '',
        sparkline: generateSparkline(sim.scenario),
      };
    });

    const allPatients = realPatient ? [realPatient, ...simPatients] : simPatients;

    // Sort: alerts first, then by risk score descending
    allPatients.sort((a, b) => {
      if (a.alertActive !== b.alertActive) return a.alertActive ? -1 : 1;
      return b.riskScore - a.riskScore;
    });

    return NextResponse.json({
      patients: allPatients,
      summary: {
        total: allPatients.length,
        alertsActive: allPatients.filter(p => p.alertActive).length,
        avgTir: Math.round(allPatients.reduce((s, p) => s + p.tir, 0) / allPatients.length),
        highRisk: allPatients.filter(p => p.riskLevel === 'high').length,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('[API patients] Error:', message);
    return NextResponse.json({ error: 'Internal Server Error', message }, { status: 500 });
  }
}
