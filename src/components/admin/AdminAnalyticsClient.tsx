"use client";

import { useEffect, useState } from "react";
import { SentimentPieChart } from "@/components/charts/SentimentPieChart";
import { SentimentTrendChart } from "@/components/charts/SentimentTrendChart";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import type { AdminAnalyticsDTO } from "@/types";

export function AdminAnalyticsClient() {
  const [data, setData] = useState<AdminAnalyticsDTO | null>(null);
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
        const res = await fetch(`/api/admin/analytics?${params.toString()}`);
        const payload = (await res.json()) as AdminAnalyticsDTO & { error?: string };
        if (!res.ok) {
          throw new Error(payload.error ?? "Failed to load admin analytics.");
        }
        if (active) {
          setData(payload);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Unknown error.");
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
    params.set("includeAllUsers", "true");
    if (dateFrom) {
      params.set("dateFrom", dateFrom);
    }
    if (dateTo) {
      params.set("dateTo", dateTo);
    }
    window.open(`/api/reports/export?${params.toString()}`, "_blank");
  };

  if (loading) {
    return <LoadingSpinner label="Loading admin analytics..." />;
  }
  if (error || !data) {
    return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error || "No data."}</p>;
  }

  const pieData = [
    { name: "Positive", value: data.summary.positive },
    { name: "Neutral", value: data.summary.neutral },
    { name: "Negative", value: data.summary.negative }
  ];

  return (
    <section className="space-y-5 animate-riseIn">
      <div className="rounded-2xl border border-violet-100 bg-gradient-to-r from-violet-500 to-indigo-500 p-6 text-white shadow-xl">
        <h1 className="text-2xl font-semibold sm:text-3xl">Admin Analytics</h1>
        <p className="mt-2 text-sm text-violet-50 sm:text-base">Global sentiment and user activity across the platform.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total Users" value={data.totalUsers} />
        <MetricCard label="Active Users" value={data.activeUsers} />
        <MetricCard label="Total Posts" value={data.summary.total} />
        <MetricCard label="Negative Posts" value={data.summary.negative} />
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6">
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
          className="rounded-lg bg-violet-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-violet-700"
        >
          Export PDF
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <SentimentPieChart data={pieData} />
        <SentimentTrendChart data={data.trends} />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
          <p className="text-sm font-semibold text-slate-800">Per User Breakdown</p>
        </div>
        <div className="max-h-[400px] overflow-auto">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Positive</th>
                <th className="px-4 py-3">Neutral</th>
                <th className="px-4 py-3">Negative</th>
                <th className="px-4 py-3">Last Post</th>
              </tr>
            </thead>
            <tbody>
              {data.perUser.map((row) => (
                <tr key={row.username} className="border-b border-slate-100 last:border-none">
                  <td className="px-4 py-3 font-medium text-slate-800">{row.username}</td>
                  <td className="px-4 py-3 text-slate-600">{row.total}</td>
                  <td className="px-4 py-3 text-green-700">{row.positive}</td>
                  <td className="px-4 py-3 text-amber-700">{row.neutral}</td>
                  <td className="px-4 py-3 text-red-700">{row.negative}</td>
                  <td className="px-4 py-3 text-slate-500">
                    {row.lastPostAt ? new Date(row.lastPostAt).toLocaleString() : "N/A"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-slate-900">{value}</p>
    </div>
  );
}
