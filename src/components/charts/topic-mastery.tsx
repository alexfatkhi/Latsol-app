"use client";

import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type TopicPoint = { topic: string; mastery: number };

function colorFor(mastery: number) {
  if (mastery >= 85) return "#10b981";
  if (mastery >= 70) return "#0ea5e9";
  if (mastery >= 50) return "#f59e0b";
  return "#f43f5e";
}

export function TopicMasteryChart({ data }: { data: TopicPoint[] }) {
  const height = Math.max(200, data.length * 42);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 40, left: 4, bottom: 4 }}>
        <XAxis type="number" domain={[0, 100]} hide />
        <YAxis
          type="category"
          dataKey="topic"
          width={132}
          tick={{ fontSize: 12, fill: "var(--fg-muted)" }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          cursor={{ fill: "color-mix(in oklab, currentColor 6%, transparent)" }}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const point = payload[0].payload as TopicPoint;
            return (
              <div className="surface-solid rounded-xl px-3.5 py-2 shadow-xl">
                <p className="text-xs font-medium">{point.topic}</p>
                <p
                  className="font-display text-base font-bold"
                  style={{ color: colorFor(point.mastery) }}
                >
                  {point.mastery.toFixed(0)}% penguasaan
                </p>
              </div>
            );
          }}
        />
        <Bar dataKey="mastery" radius={[0, 8, 8, 0]} barSize={18}>
          {data.map((entry) => (
            <Cell key={entry.topic} fill={colorFor(entry.mastery)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
