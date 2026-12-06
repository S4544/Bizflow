"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

/** Bar chart of real counts passed from the server. */
export function StatusChart({ data }: { data: { label: string; count: number }[] }) {
  return (
    <div className="h-64 w-full" role="img" aria-label="Jobs by status">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
          <CartesianGrid stroke="#E6E4DD" strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={{ fill: "#6E6C65", fontSize: 12 }} />
          <YAxis type="category" dataKey="label" width={140} tick={{ fill: "#141413", fontSize: 12 }} />
          <Tooltip />
          <Bar dataKey="count" fill="#1B4332" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
