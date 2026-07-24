"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type TrendPoint = { label: string; score: number; title: string };

export function ScoreTrendChart({ data, passingGrade = 80 }: { data: TrendPoint[]; passingGrade?: number }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 10, right: 8, left: -22, bottom: 0 }}>
        <defs>
          <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a855f7" stopOpacity={0.45} />
            <stop offset="100%" stopColor="#a855f7" stopOpacity={0.02} />
          </linearGradient>
        </defs>

        <CartesianGrid strokeDasharray="4 4" stroke="var(--border)" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11, fill: "var(--fg-muted)" }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          domain={[0, 100]}
          ticks={[0, 25, 50, 75, 100]}
          tick={{ fontSize: 11, fill: "var(--fg-muted)" }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          cursor={{ stroke: "var(--border-strong)", strokeWidth: 1 }}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const point = payload[0].payload as TrendPoint;
            return (
              <div className="surface-solid rounded-xl px-3.5 py-2.5 shadow-xl">
                <p className="max-w-[15rem] truncate text-xs font-medium">{point.title}</p>
                <p className="font-display mt-0.5 text-lg font-bold text-brand-500">
                  {point.score.toFixed(1)}
                </p>
                <p className="text-muted text-[11px]">{point.label}</p>
              </div>
            );
          }}
        />
        <ReferenceLine
          y={passingGrade}
          stroke="#10b981"
          strokeDasharray="5 5"
          strokeWidth={1.5}
          label={{
            value: `KKM ${passingGrade}`,
            position: "insideTopRight",
            fill: "#10b981",
            fontSize: 11,
          }}
        />
        <Area
          type="monotone"
          dataKey="score"
          stroke="#a855f7"
          strokeWidth={2.5}
          fill="url(#scoreFill)"
          dot={{ r: 3.5, fill: "#a855f7", strokeWidth: 2, stroke: "var(--bg)" }}
          activeDot={{ r: 6, strokeWidth: 2, stroke: "var(--bg)" }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
