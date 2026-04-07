"use client";

import { useEffect, useState } from "react";
import { SentimentPieChart } from "@/components/charts/SentimentPieChart";
import { SentimentTrendChart } from "@/components/charts/SentimentTrendChart";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import type { PostDTO, SentimentSummaryDTO, TrendPointDTO } from "@/types";

interface DashboardResponse {
  posts: PostDTO[];
  summary: SentimentSummaryDTO;
  trends: TrendPointDTO[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const params = new URLSearchParams();
        if (dateFrom) {
          params.set("dateFrom", dateFrom);
        }
        if (dateTo) {
          params.set("dateTo", dateTo);
        }
        const res = await fetch(`/api/posts?${params.toString()}`);
        const payload = (await res.json()) as DashboardResponse & { error?: string };
        if (!res.ok) {
          throw new Error(payload.error ?? "Failed to load dashboard data.");
        }
        if (active) {
          setData(payload);
        }
      } catch (e) {
        if (active) {
          setError(e instanceof Error ? e.message : "Unknown error.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [dateFrom, dateTo]);

  const handleExport = (format: "csv" | "pdf") => {
    const params = new URLSearchParams();
    params.set("format", format);
    if (dateFrom) {
      params.set("dateFrom", dateFrom);
    }
    if (dateTo) {
      params.set("dateTo", dateTo);
    }
    window.open(`/api/reports/export?${params.toString()}`, "_blank");
  };

  if (loading) {
    return <LoadingSpinner label="Loading dashboard..." />;
  }

  if (error || !data) {
    return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error || "No data found."}</p>;
  }

  const pieData = [
    { name: "Positive", value: data.summary.positive },
    { name: "Neutral", value: data.summary.neutral },
    { name: "Negative", value: data.summary.negative }
  ];

  return (
    <section className="space-y-5 animate-riseIn">
      <div className="rounded-2xl border border-emerald-100 bg-gradient-to-r from-emerald-500 to-teal-500 p-6 text-white shadow-xl">
        <h1 className="text-2xl font-semibold sm:text-3xl">Sentiment Dashboard</h1>
        <p className="mt-2 text-sm text-emerald-50 sm:text-base">
          Track social mood distribution and daily sentiment movement.
        </p>
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6">
        <label className="text-xs text-slate-500 lg:col-span-2">
          From
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </label>
        <label className="text-xs text-slate-500 lg:col-span-2">
          To
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </label>
        <button
          onClick={() => handleExport("csv")}
          className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
        >
          Export CSV
        </button>
        <button
          onClick={() => handleExport("pdf")}
          className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"
        >
          Export PDF
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Posts" value={data.summary.total} />
        <StatCard label="Positive" value={data.summary.positive} />
        <StatCard label="Neutral" value={data.summary.neutral} />
        <StatCard label="Negative" value={data.summary.negative} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <SentimentPieChart data={pieData} />
        <SentimentTrendChart data={data.trends} />
      </div>
    </section>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-slate-900">{value}</p>
    </div>
  );
}
