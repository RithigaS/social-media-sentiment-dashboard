"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

interface PieDataPoint {
  name: string;
  value: number;
}

const COLORS = ["#16a34a", "#eab308", "#dc2626"];

export function SentimentPieChart({ data }: { data: PieDataPoint[] }) {
  return (
    <div className="h-72 w-full rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <p className="px-2 pt-1 text-sm font-semibold text-slate-700">Sentiment Distribution</p>
      <ResponsiveContainer width="100%" height="90%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" outerRadius={90} label>
            {data.map((item, index) => (
              <Cell key={item.name} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
