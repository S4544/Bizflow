"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface RevenueAnalyticsPoint {
  label: string;
  revenueRupees: number;
  expensesRupees: number;
}

/** Grouped bar chart of real database revenue vs expenses (in INR) over the last 7 days. */
export function RevenueAnalyticsChart({ data }: { data: RevenueAnalyticsPoint[] }) {
  return (
    <div className="h-64 w-full" role="img" aria-label="Revenue and expenses analytics chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid stroke="#E6E4DD" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: "#6E6C65", fontSize: 12 }} />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "#6E6C65", fontSize: 12 }}
            tickFormatter={(v) => `₹${v}`}
          />
          <Tooltip
            formatter={(value: unknown) => [`₹${Number(value ?? 0).toLocaleString("en-IN")}`, ""]}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="revenueRupees" name="Revenue (₹)" fill="#1B4332" radius={[4, 4, 0, 0]} />
          <Bar dataKey="expensesRupees" name="Expenses (₹)" fill="#D97706" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
