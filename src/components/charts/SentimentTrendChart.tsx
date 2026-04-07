"use client";

import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";

interface TrendDataPoint {
  day: string;
  positive: number;
  negative: number;
  neutral: number;
}

export function SentimentTrendChart({ data }: { data: TrendDataPoint[] }) {
  return (
    <div className="h-80 w-full rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <p className="px-2 pt-1 text-sm font-semibold text-slate-700">Sentiment Trend (Daily)</p>
      <ResponsiveContainer width="100%" height="90%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="day" />
          <YAxis allowDecimals={false} />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="positive" stroke="#16a34a" strokeWidth={2} />
          <Line type="monotone" dataKey="neutral" stroke="#eab308" strokeWidth={2} />
          <Line type="monotone" dataKey="negative" stroke="#dc2626" strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
