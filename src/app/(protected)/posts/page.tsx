"use client";

import { useEffect, useState } from "react";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { SentimentBadge } from "@/components/SentimentBadge";
import type { PostDTO, SentimentLabel, SentimentSummaryDTO, TrendPointDTO } from "@/types";

interface PostsResponse {
  posts: PostDTO[];
  summary: SentimentSummaryDTO;
  trends: TrendPointDTO[];
}

async function fetchPostsData(
  sentiment: SentimentLabel | "all",
  search: string,
  dateFrom: string,
  dateTo: string
) {
  const params = new URLSearchParams();
  if (sentiment !== "all") {
    params.set("sentiment", sentiment);
  }
  if (search) {
    params.set("search", search);
  }
  if (dateFrom) {
    params.set("dateFrom", dateFrom);
  }
  if (dateTo) {
    params.set("dateTo", dateTo);
  }

  const res = await fetch(`/api/posts?${params.toString()}`);
  const payload = (await res.json()) as PostsResponse & { error?: string };
  if (!res.ok) {
    throw new Error(payload.error ?? "Failed to load posts.");
  }

  return payload;
}

export default function PostsPage() {
  const [sentiment, setSentiment] = useState<SentimentLabel | "all">("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [data, setData] = useState<PostsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [clearingAll, setClearingAll] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;

    const loadPosts = async () => {
      try {
        setLoading(true);
        setError("");
        const payload = await fetchPostsData(sentiment, debouncedSearch, dateFrom, dateTo);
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

    loadPosts();

    return () => {
      active = false;
    };
  }, [sentiment, debouncedSearch, dateFrom, dateTo]);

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

  const handleDeletePost = async (postId: string) => {
    const confirmed = window.confirm("Delete this post?");
    if (!confirmed) {
      return;
    }

    setDeletingId(postId);
    setError("");

    try {
      const res = await fetch(`/api/posts?postId=${encodeURIComponent(postId)}`, {
        method: "DELETE"
      });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(payload.error ?? "Failed to delete post.");
      }

      const refreshed = await fetchPostsData(sentiment, debouncedSearch, dateFrom, dateTo);
      setData(refreshed);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleClearAll = async () => {
    const confirmed = window.confirm("Delete all your posts? This cannot be undone.");
    if (!confirmed) {
      return;
    }

    setClearingAll(true);
    setError("");

    try {
      const res = await fetch("/api/posts", { method: "DELETE" });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(payload.error ?? "Failed to delete all posts.");
      }

      const refreshed = await fetchPostsData(sentiment, debouncedSearch, dateFrom, dateTo);
      setData(refreshed);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error.");
    } finally {
      setClearingAll(false);
    }
  };

  return (
    <section className="space-y-4 animate-riseIn">
      <div className="rounded-2xl border border-cyan-100 bg-gradient-to-r from-cyan-500 to-teal-500 p-6 text-white shadow-xl">
        <h1 className="text-2xl font-semibold sm:text-3xl">Posts Explorer</h1>
        <p className="mt-2 text-sm text-cyan-50 sm:text-base">Search and filter analyzed social posts by sentiment.</p>
      </div>
      <div className="flex justify-end">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => handleExport("csv")}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Export CSV
          </button>
          <button
            onClick={() => handleExport("pdf")}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"
          >
            Export PDF
          </button>
          <button
            onClick={handleClearAll}
            disabled={clearingAll || loading || (data?.posts.length ?? 0) === 0}
            className="rounded-lg bg-rose-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {clearingAll ? "Deleting..." : "Delete All My Data"}
          </button>
        </div>
      </div>
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-5">
        <input
          placeholder="Search posts..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none ring-brand-200 focus:ring sm:col-span-2"
        />
        <select
          value={sentiment}
          onChange={(e) => setSentiment(e.target.value as SentimentLabel | "all")}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none ring-brand-200 focus:ring"
        >
          <option value="all">All sentiments</option>
          <option value="positive">Positive</option>
          <option value="neutral">Neutral</option>
          <option value="negative">Negative</option>
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none ring-brand-200 focus:ring"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none ring-brand-200 focus:ring"
        />
      </div>

      {loading ? <LoadingSpinner label="Loading posts..." /> : null}
      {error ? <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}

      {!loading && !error && data?.posts.length === 0 ? (
        <p className="rounded-lg bg-slate-100 p-4 text-sm text-slate-600">No posts found for your filters.</p>
      ) : null}

      <div className="space-y-3">
        {data?.posts.map((post) => (
          <article key={post.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SentimentBadge sentiment={post.sentiment} />
                <button
                  onClick={() => handleDeletePost(post.id)}
                  disabled={deletingId === post.id}
                  className="rounded-md bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                >
                  {deletingId === post.id ? "Deleting..." : "Delete"}
                </button>
              </div>
              <p className="text-xs text-slate-500">{new Date(post.createdAt).toLocaleString()}</p>
            </div>
            <p className="mt-3 text-slate-800">{post.text}</p>
            <p className="mt-2 text-xs text-slate-500">
              Score: {post.score} | Confidence: {(post.confidence * 100).toFixed(1)}%
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
