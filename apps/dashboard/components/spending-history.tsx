"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const data = [
  { day: "−6d", spent: 4 },
  { day: "−5d", spent: 8 },
  { day: "−4d", spent: 5 },
  { day: "−3d", spent: 11 },
  { day: "−2d", spent: 7 },
  { day: "−1d", spent: 16 },
  { day: "Today", spent: 13.4 },
];

export function SpendingHistory() {
  return (
    <div
      className="spending-history"
      role="img"
      aria-label="Demo daily ETH spending over seven days: 4, 8, 5, 11, 7, 16 and 13.4 ETH. Daily cap 20 ETH."
    >
      <ResponsiveContainer width="100%" height={180} minWidth={0}>
        <BarChart data={data} accessibilityLayer={false}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="day" stroke="var(--muted)" fontSize={12} />
          <YAxis
            domain={[0, 20]}
            stroke="var(--muted)"
            fontSize={12}
            unit=" ETH"
            width={62}
          />
          <Tooltip
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              color: "var(--text)",
            }}
            formatter={(value) => [String(value) + " ETH", "Spent"]}
          />
          <Bar
            dataKey="spent"
            fill="var(--accent)"
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
