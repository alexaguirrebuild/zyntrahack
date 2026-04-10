import { NextRequest, NextResponse } from 'next/server';
import { DataAgent } from '@/server/zyntra/hack/DataAgent';

/**
 * GET /api/zyntrahack/glucose?participantId=2302&scenario=high&hours=6
 *
 * Returns glucose time-series data for the CGM Trace Chart.
 * When a scenario is specified, returns the last N hours BEFORE that scenario's timestamp.
 */

const DEMO_SCENARIOS: Record<string, string> = {
  high:     '2023-04-09T02:46:00.000Z', // CSV 04/09/2023 04:46 → JS April 9 → ~199 mg/dL
  low:      '2023-09-09T12:18:00.000Z', // CSV 09/09/2023 14:18 → JS Sep 9  → ~57 mg/dL
  unstable: '2023-07-09T08:00:00.000Z', // CSV 07/09/2023 10:00 → JS Jul 9  → mid-range swings
  stable:   '2023-09-09T01:00:00.000Z', // CSV 09/09/2023 03:00 → JS Sep 9  → ~113 mg/dL
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const participantId = searchParams.get('participantId') ?? '2302';
  const scenario = searchParams.get('scenario') ?? 'stable';
  const hours = parseInt(searchParams.get('hours') ?? '6', 10);

  if (participantId !== '2302') {
    return NextResponse.json({ error: 'Demo restricted to participant 2302' }, { status: 403 });
  }

  try {
    const dataAgent = DataAgent.getInstance();
    const data = await dataAgent.getParticipantData(participantId);
    if (!data) {
      return NextResponse.json({ error: 'Data not found' }, { status: 404 });
    }

    // Determine the "now" point based on scenario
    const endTimeStr = DEMO_SCENARIOS[scenario];
    // For 'latest' or unknown scenarios, use the most recent glucose reading
    const sortedAll = [...data.glucose].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    const endTime = endTimeStr ? new Date(endTimeStr).getTime() : sortedAll[0]?.timestamp.getTime() ?? Date.now();
    const startTime = endTime - hours * 60 * 60 * 1000;

    // Slice glucose data for the window
    const glucoseWindow = data.glucose
      .filter(g => {
        const t = g.timestamp.getTime();
        return t >= startTime && t <= endTime;
      })
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
      .map(g => ({
        time: g.timestamp.toISOString(),
        value: Math.round(g.value * 10) / 10,
      }));

    // Compute TIR stats for the window
    const total = glucoseWindow.length;
    let inRange = 0, belowRange = 0, aboveRange = 0;
    for (const g of glucoseWindow) {
      if (g.value < 70) belowRange++;
      else if (g.value > 180) aboveRange++;
      else inRange++;
    }

    return NextResponse.json({
      participantId,
      scenario,
      hours,
      dataPoints: glucoseWindow,
      tir: {
        inRange: total > 0 ? Math.round((inRange / total) * 100) : 0,
        belowRange: total > 0 ? Math.round((belowRange / total) * 100) : 0,
        aboveRange: total > 0 ? Math.round((aboveRange / total) * 100) : 0,
        total,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('[API glucose] Error:', message);
    return NextResponse.json({ error: 'Internal Server Error', message }, { status: 500 });
  }
}
