"use client";

import { useEffect, useState, useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ReferenceLine,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

interface GlucosePoint {
  time: string;
  value: number;
}

interface CGMTraceChartProps {
  scenario: string;
  hours?: number;
}

export function CGMTraceChart({ scenario, hours = 6 }: CGMTraceChartProps) {
  const [data, setData] = useState<GlucosePoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/zyntrahack/glucose?participantId=2302&scenario=${scenario}&hours=${hours}`)
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled && json.dataPoints) setData(json.dataPoints);
      })
      .catch(console.error)
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [scenario, hours]);

  const chartData = useMemo(
    () =>
      data.map((d) => ({
        time: new Date(d.time).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }),
        value: d.value,
        rawTime: new Date(d.time).getTime(),
      })),
    [data]
  );

  const yMin = useMemo(() => {
    if (chartData.length === 0) return 40;
    return Math.max(30, Math.min(40, Math.floor(Math.min(...chartData.map((d) => d.value)) / 10) * 10 - 10));
  }, [chartData]);

  const yMax = useMemo(() => {
    if (chartData.length === 0) return 300;
    return Math.min(350, Math.max(250, Math.ceil(Math.max(...chartData.map((d) => d.value)) / 10) * 10 + 20));
  }, [chartData]);

  const latestValue = chartData.length > 0 ? chartData[chartData.length - 1].value : null;

  if (loading) {
    return (
      <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100 animate-pulse">
        <div className="h-5 bg-slate-100 rounded-lg w-40 mb-4" />
        <div className="h-48 bg-slate-50 rounded-xl" />
      </div>
    );
  }

  if (chartData.length === 0) {
    return (
      <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100">
        <p className="text-slate-400 text-sm text-center">No glucose data available for this scenario.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[1.5rem] sm:rounded-[2rem] p-4 sm:p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-slate-100 relative overflow-hidden">
      {/* Subtle top gradient accent */}
      <div
        className="absolute top-0 left-0 right-0 h-1 opacity-60"
        style={{
          background:
            latestValue && latestValue < 70
              ? "linear-gradient(90deg, #f97316, #ea580c)"
              : latestValue && latestValue > 180
              ? "linear-gradient(90deg, #f59e0b, #d97706)"
              : "linear-gradient(90deg, #34d399, #10b981)",
        }}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3 sm:mb-4 gap-2">
        <div>
          <h3 className="font-serif font-bold text-base sm:text-lg text-slate-900">Glucose Trace</h3>
          <p className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-widest">Last {hours}h · CGM</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-[10px] text-slate-400 font-medium">70-180</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span className="text-[10px] text-slate-400 font-medium">&gt;180</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-orange-400" />
            <span className="text-[10px] text-slate-400 font-medium">&lt;70</span>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="h-44 sm:h-52">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
            {/* Safe zone */}
            <defs>
              <linearGradient id="glucoseGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="glucoseHighGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.3} />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="glucoseLowGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f97316" stopOpacity={0.3} />
                <stop offset="100%" stopColor="#f97316" stopOpacity={0.02} />
              </linearGradient>
            </defs>

            {/* Colored zones */}
            <ReferenceArea y1={70} y2={180} fill="#10b981" fillOpacity={0.06} />
            <ReferenceArea y1={yMin} y2={70} fill="#f97316" fillOpacity={0.06} />
            <ReferenceArea y1={180} y2={yMax} fill="#f59e0b" fillOpacity={0.06} />

            {/* Target range lines */}
            <ReferenceLine y={70} stroke="#f97316" strokeDasharray="4 4" strokeWidth={1} strokeOpacity={0.5} />
            <ReferenceLine y={180} stroke="#f59e0b" strokeDasharray="4 4" strokeWidth={1} strokeOpacity={0.5} />

            <XAxis
              dataKey="time"
              tick={{ fontSize: 10, fill: "#94a3b8" }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              minTickGap={40}
            />
            <YAxis
              domain={[yMin, yMax]}
              tick={{ fontSize: 10, fill: "#94a3b8" }}
              tickLine={false}
              axisLine={false}
              width={44}
              tickCount={5}
              tickFormatter={(v: number) => `${v}`}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.[0]) return null;
                const v = payload[0].value as number;
                const t = payload[0].payload.time;
                const color =
                  v < 70 ? "text-orange-600" : v > 180 ? "text-amber-600" : "text-emerald-600";
                return (
                  <div className="bg-white/95 backdrop-blur-lg rounded-xl px-3 py-2 shadow-lg border border-slate-200">
                    <p className={`font-black text-lg ${color}`}>{Math.round(v)} <span className="text-xs font-medium text-slate-400">mg/dL</span></p>
                    <p className="text-[10px] text-slate-400 font-medium">{t}</p>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={
                latestValue && latestValue < 70
                  ? "#f97316"
                  : latestValue && latestValue > 180
                  ? "#d97706"
                  : "#10b981"
              }
              strokeWidth={2.5}
              fill={
                latestValue && latestValue < 70
                  ? "url(#glucoseLowGradient)"
                  : latestValue && latestValue > 180
                  ? "url(#glucoseHighGradient)"
                  : "url(#glucoseGradient)"
              }
              dot={false}
              activeDot={{
                r: 5,
                stroke: "#fff",
                strokeWidth: 2,
                fill: latestValue && latestValue < 70 ? "#f97316" : latestValue && latestValue > 180 ? "#d97706" : "#10b981",
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
