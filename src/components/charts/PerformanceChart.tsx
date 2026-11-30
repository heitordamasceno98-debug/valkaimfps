import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import type { TestDataPoint } from "@/api/client";

interface PerformanceChartProps {
  data: TestDataPoint[];
  isLoading: boolean;
}

/* ─── Custom Tooltip ──────────────────────────────────── */

function CustomTooltip({
  active,
  payload,
  label,
}: any) {
  if (!active || !payload?.length) return null;

  return (
    <div
      className="rounded-xl border px-4 py-3 shadow-xl backdrop-blur-md"
      style={{
        backgroundColor: "hsla(var(--card) / 0.9)",
        borderColor: "hsl(var(--border))",
      }}
    >
      <p
        className="mb-2 text-xs font-medium"
        style={{ color: "hsl(var(--muted-foreground))" }}
      >
        {label}
      </p>
      {payload.map((entry: any) => (
        <div key={entry.dataKey} className="flex items-center gap-2 text-sm">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span style={{ color: "hsl(var(--foreground))" }}>
            {entry.name}:{" "}
            <span className="font-semibold">{entry.value}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

/* ─── Main Component ──────────────────────────────────── */

export default function PerformanceChart({
  data,
  isLoading,
}: PerformanceChartProps) {
  return (
    <div
      className="rounded-2xl border p-6 transition-all duration-300"
      style={{
        backgroundColor: "hsl(var(--card))",
        borderColor: "hsl(var(--border))",
      }}
    >
      {/* Header */}
      <div className="mb-6">
        <h2
          className="text-lg font-semibold"
          style={{ color: "hsl(var(--foreground))" }}
        >
          Performance Overview
        </h2>
        <p
          className="mt-1 text-sm"
          style={{ color: "hsl(var(--muted-foreground))" }}
        >
          Score &amp; accuracy trends across your sessions
        </p>
      </div>

      {/* Chart or skeleton */}
      {isLoading ? (
        <div className="skeleton h-[300px] w-full" />
      ) : data.length === 0 ? (
        <div
          className="flex h-[300px] items-center justify-center text-sm"
          style={{ color: "hsl(var(--muted-foreground))" }}
        >
          No performance data yet. Complete a session to get started.
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart
            data={data}
            margin={{ top: 5, right: 10, left: -10, bottom: 0 }}
          >
            {/* Gradient definitions */}
            <defs>
              <linearGradient id="gradScore" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(263 70% 66%)" stopOpacity={0.35} />
                <stop offset="95%" stopColor="hsl(263 70% 66%)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradAccuracy" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(187 92% 43%)" stopOpacity={0.35} />
                <stop offset="95%" stopColor="hsl(187 92% 43%)" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              stroke="hsla(224 10% 16% / 0.6)"
              vertical={false}
            />

            <XAxis
              dataKey="date"
              tick={{ fill: "hsl(215 15% 55%)", fontSize: 12 }}
              axisLine={{ stroke: "hsl(224 10% 16%)" }}
              tickLine={false}
            />

            <YAxis
              yAxisId="score"
              tick={{ fill: "hsl(215 15% 55%)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />

            <YAxis
              yAxisId="accuracy"
              orientation="right"
              domain={[0, 100]}
              tick={{ fill: "hsl(215 15% 55%)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => `${v}%`}
            />

            <Tooltip content={<CustomTooltip />} />

            <Area
              yAxisId="score"
              type="monotone"
              dataKey="score"
              name="Score"
              stroke="hsl(263 70% 66%)"
              strokeWidth={2}
              fill="url(#gradScore)"
              activeDot={{
                r: 5,
                stroke: "hsl(263 70% 66%)",
                strokeWidth: 2,
                fill: "hsl(var(--card))",
              }}
            />

            <Area
              yAxisId="accuracy"
              type="monotone"
              dataKey="accuracy"
              name="Accuracy"
              stroke="hsl(187 92% 43%)"
              strokeWidth={2}
              fill="url(#gradAccuracy)"
              activeDot={{
                r: 5,
                stroke: "hsl(187 92% 43%)",
                strokeWidth: 2,
                fill: "hsl(var(--card))",
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
