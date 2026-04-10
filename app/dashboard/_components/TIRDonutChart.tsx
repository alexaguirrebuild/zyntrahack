"use client";

import { useEffect, useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

interface TIRData {
  inRange: number;
  belowRange: number;
  aboveRange: number;
}

interface TIRDonutChartProps {
  scenario: string;
}

const COLORS = {
  inRange: "#10b981",
  belowRange: "#f97316",
  aboveRange: "#f59e0b",
};

export function TIRDonutChart({ scenario }: TIRDonutChartProps) {
  const [tir, setTir] = useState<TIRData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/zyntrahack/glucose?participantId=2302&scenario=${scenario}&hours=24`)
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled && json.tir) setTir(json.tir);
      })
      .catch(console.error)
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [scenario]);

  if (loading || !tir) {
    return (
      <div className="bg-zyntra-navy rounded-[2rem] p-6 shadow-md animate-pulse">
        <div className="h-5 bg-white/10 rounded-lg w-40 mb-4" />
        <div className="h-44 bg-white/5 rounded-full mx-auto w-44" />
      </div>
    );
  }

  const chartData = [
    { name: "In Range", value: tir.inRange, color: COLORS.inRange },
    { name: "Above", value: tir.aboveRange, color: COLORS.aboveRange },
    { name: "Below", value: tir.belowRange, color: COLORS.belowRange },
  ].filter((d) => d.value > 0);

  const tirColor =
    tir.inRange >= 70 ? "text-emerald-400" : tir.inRange >= 50 ? "text-amber-400" : "text-orange-400";

  return (
    <div className="bg-zyntra-navy rounded-[1.5rem] sm:rounded-[2rem] p-4 sm:p-6 shadow-[0_16px_48px_rgba(0,0,0,0.15)] relative overflow-hidden">
      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/[0.03] to-transparent pointer-events-none" />

      <div className="relative z-10">
        <div className="flex justify-between items-start mb-2">
          <div>
            <h3 className="font-serif font-bold text-lg sm:text-xl text-white">Time in Range</h3>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mt-1">24h · 70-180 mg/dL</p>
          </div>
        </div>

        <div className="relative flex items-center justify-center" style={{ height: 170 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={75}
                paddingAngle={3}
                dataKey="value"
                startAngle={90}
                endAngle={-270}
                strokeWidth={0}
              >
                {chartData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          {/* Center label */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className={`text-3xl sm:text-4xl font-black ${tirColor}`}>{tir.inRange}%</span>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">TIR</span>
          </div>
        </div>

        {/* Legend */}
        <div className="flex justify-center gap-4 sm:gap-6 mt-1 sm:mt-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span className="text-xs text-slate-400">
              In Range <span className="font-bold text-white">{tir.inRange}%</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span className="text-xs text-slate-400">
              High <span className="font-bold text-white">{tir.aboveRange}%</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
            <span className="text-xs text-slate-400">
              Low <span className="font-bold text-white">{tir.belowRange}%</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
