"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import Papa from "papaparse";
import type { PostDTO, SentimentLabel, YouTubeSentimentResponseDTO } from "@/types";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { SentimentBadge } from "@/components/SentimentBadge";
import { SentimentTrendChart } from "@/components/charts/SentimentTrendChart";

interface AnalyzeResponse {
  sentiment: SentimentLabel;
  score: number;
  confidence: number;
}

const TEXT_COLUMN_HINTS = [
  "text",
  "post",
  "content",
  "message",
  "tweet",
  "comment",
  "caption",
  "review",
  "description"
];

function normalizeCell(value: unknown) {
  return String(value ?? "").trim();
}

function scoreTextCell(value: string) {
  const letters = (value.match(/[a-z]/gi) ?? []).length;
  const words = value.split(/\s+/).filter(Boolean).length;
  return letters * 2 + words * 4 + Math.min(value.length, 120) * 0.2;
}

function extractTextsFromCsvRows(rawData: unknown[]) {
  const rowsMatrix = (rawData as unknown[][])
    .map((row) => (Array.isArray(row) ? row.map(normalizeCell) : []))
    .filter((row) => row.some(Boolean));

  if (!rowsMatrix.length) {
    return { rows: [] as string[], columnLabel: "" };
  }

  const firstRowLower = rowsMatrix[0].map((cell) => cell.toLowerCase());
  const hintedColumnIndex = firstRowLower.findIndex((cell) =>
    TEXT_COLUMN_HINTS.some((hint) => cell === hint || cell.includes(hint))
  );

  let textColumnIndex = 0;
  let startIndex = 0;
  let columnLabel = "Auto-detected text column";

  if (hintedColumnIndex >= 0 && rowsMatrix.length > 1) {
    textColumnIndex = hintedColumnIndex;
    startIndex = 1;
    columnLabel = `Detected column: ${rowsMatrix[0][textColumnIndex]}`;
  } else {
    const sampleRows = rowsMatrix.slice(0, Math.min(30, rowsMatrix.length));
    const maxColumns = Math.max(...sampleRows.map((row) => row.length));

    let bestIndex = 0;
    let bestScore = -1;

    for (let col = 0; col < maxColumns; col += 1) {
      const totalScore = sampleRows.reduce((sum, row) => sum + scoreTextCell(row[col] ?? ""), 0);
      if (totalScore > bestScore) {
        bestScore = totalScore;
        bestIndex = col;
      }
    }

    textColumnIndex = bestIndex;
    columnLabel = `Auto-selected column #${textColumnIndex + 1}`;
  }

  const rows = rowsMatrix
    .slice(startIndex)
    .map((row) => normalizeCell(row[textColumnIndex]))
    .filter(Boolean);

  return { rows, columnLabel };
}

export default function UploadPage() {
  const [text, setText] = useState("");
  const [liveSentiment, setLiveSentiment] = useState<AnalyzeResponse | null>(null);
  const [analyzingLive, setAnalyzingLive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [datasetRows, setDatasetRows] = useState<string[]>([]);
  const [bulkResults, setBulkResults] = useState<PostDTO[]>([]);
  const [detectedColumn, setDetectedColumn] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [maxComments, setMaxComments] = useState(200);
  const [saveYoutubeToPosts, setSaveYoutubeToPosts] = useState(true);
  const [youtubeLoading, setYoutubeLoading] = useState(false);
  const [youtubeData, setYoutubeData] = useState<YouTubeSentimentResponseDTO | null>(null);

  const parsedRowsPreview = useMemo(() => datasetRows.slice(0, 5), [datasetRows]);

  useEffect(() => {
    if (!text.trim()) {
      setLiveSentiment(null);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setAnalyzingLive(true);
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text })
        });
        const payload = (await res.json()) as AnalyzeResponse & { error?: string };
        if (!res.ok) {
          throw new Error(payload.error ?? "Live analysis failed.");
        }
        setLiveSentiment({
          sentiment: payload.sentiment,
          score: payload.score,
          confidence: payload.confidence
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Unknown error.");
      } finally {
        setAnalyzingLive(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [text]);

  const handleSingleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text })
      });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(payload.error ?? "Failed to save post.");
      }

      setMessage("Post analyzed and stored.");
      setText("");
      setLiveSentiment(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error.");
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = (event: ChangeEvent<HTMLInputElement>) => {
    setError("");
    setMessage("");
    setBulkResults([]);
    setDetectedColumn("");
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (file.type.includes("json")) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result)) as unknown;
          const rows = Array.isArray(parsed)
            ? parsed
                .map((item) => {
                  if (typeof item === "string") {
                    return item;
                  }
                  if (typeof item === "object" && item && "text" in item) {
                    return String((item as { text: string }).text);
                  }
                  return "";
                })
                .filter(Boolean)
            : [];
          setDatasetRows(rows);
          setDetectedColumn("JSON text entries");
        } catch {
          setError("Invalid JSON file.");
        }
      };
      reader.readAsText(file);
      return;
    }

    Papa.parse(file, {
      skipEmptyLines: true,
      complete(results) {
        const { rows, columnLabel } = extractTextsFromCsvRows(results.data as unknown[]);
        setDetectedColumn(columnLabel);
        setDatasetRows(rows);
        if (rows.length === 0) {
          setError("No valid text rows found in CSV.");
        }
      },
      error() {
        setError("Could not parse the uploaded file.");
      }
    });
  };

  const saveDataset = async () => {
    if (!datasetRows.length) {
      return;
    }

    setBulkSaving(true);
    setError("");
    setMessage("");

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texts: datasetRows })
      });
      const payload = (await res.json()) as { posts?: PostDTO[]; error?: string };
      if (!res.ok) {
        throw new Error(payload.error ?? "Bulk upload failed.");
      }

      const posts = payload.posts ?? [];
      setBulkResults(posts);
      setMessage(`Uploaded and analyzed ${posts.length} posts.`);
      setDatasetRows([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error.");
    } finally {
      setBulkSaving(false);
    }
  };

  const analyzeYouTubeComments = async () => {
    if (!youtubeUrl.trim()) {
      setError("Please enter a YouTube video URL.");
      return;
    }

    setYoutubeLoading(true);
    setError("");
    setMessage("");
    setYoutubeData(null);

    try {
      const res = await fetch("/api/youtube/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: youtubeUrl,
          maxComments: Math.min(Math.max(maxComments || 200, 20), 1000),
          saveToPosts: saveYoutubeToPosts
        })
      });
      const payload = (await res.json()) as YouTubeSentimentResponseDTO & { error?: string };
      if (!res.ok) {
        throw new Error(payload.error ?? "Failed to analyze YouTube comments.");
      }

      setYoutubeData(payload);
      if (saveYoutubeToPosts) {
        setMessage(`Analyzed ${payload.totalComments} YouTube comments and saved them to your posts.`);
      } else {
        setMessage(`Analyzed ${payload.totalComments} YouTube comments.`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error.");
    } finally {
      setYoutubeLoading(false);
    }
  };

  return (
    <section className="space-y-6 animate-riseIn">
      <div className="rounded-2xl border border-emerald-100 bg-gradient-to-r from-emerald-500 to-teal-500 p-6 text-white shadow-xl">
        <h1 className="text-2xl font-semibold sm:text-3xl">Upload and Analyze</h1>
        <p className="mt-2 text-sm text-emerald-50 sm:text-base">
          Analyze one post instantly, or upload CSV/JSON and get sentiment for every row.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <form
          onSubmit={handleSingleSubmit}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div>
            <p className="text-lg font-semibold text-slate-900">Live text analysis</p>
            <p className="text-sm text-slate-500">Type text and see sentiment in real time.</p>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type or paste social media text..."
            className="min-h-32 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-emerald-100 transition focus:ring-4"
            required
          />

          {analyzingLive ? <LoadingSpinner label="Analyzing sentiment..." /> : null}
          {liveSentiment ? (
            <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700">
              <span>Live result:</span>
              <SentimentBadge sentiment={liveSentiment.sentiment} />
              <span>Score {liveSentiment.score}</span>
              <span>Confidence {(liveSentiment.confidence * 100).toFixed(1)}%</span>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={saving || !text.trim()}
            className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? "Saving..." : "Analyze + Save Post"}
          </button>
        </form>

        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <p className="text-lg font-semibold text-slate-900">Dataset upload</p>
            <p className="text-sm text-slate-500">
              CSV: auto-detects text column (text/content/message/post). JSON: array of strings or objects with `text`.
            </p>
          </div>
          <input
            type="file"
            accept=".csv,.json,text/csv,application/json"
            onChange={handleFileUpload}
            className="w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-sm"
          />

          {datasetRows.length > 0 ? (
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-sm font-medium text-slate-700">Parsed rows: {datasetRows.length}</p>
              {detectedColumn ? <p className="mt-1 text-xs text-slate-500">{detectedColumn}</p> : null}
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-600">
                {parsedRowsPreview.map((row, index) => (
                  <li key={`${row}-${index}`}>{row}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <button
            onClick={saveDataset}
            disabled={bulkSaving || datasetRows.length === 0}
            className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {bulkSaving ? "Uploading..." : "Analyze + Save Dataset"}
          </button>
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <p className="text-lg font-semibold text-slate-900">Analyze YouTube comments</p>
          <p className="text-sm text-slate-500">
            Paste a YouTube video link. We will fetch top-level comments, analyze sentiment, and show report.
          </p>
        </div>

        <div className="grid gap-3 lg:grid-cols-3">
          <input
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-emerald-100 transition focus:ring-4 lg:col-span-2"
          />
          <input
            type="number"
            min={20}
            max={1000}
            value={maxComments}
            onChange={(e) => setMaxComments(Number(e.target.value))}
            className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-emerald-100 transition focus:ring-4"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={saveYoutubeToPosts}
            onChange={(e) => setSaveYoutubeToPosts(e.target.checked)}
          />
          Save analyzed comments into my posts for dashboard tracking
        </label>

        <button
          onClick={analyzeYouTubeComments}
          disabled={youtubeLoading}
          className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-60"
        >
          {youtubeLoading ? "Analyzing YouTube comments..." : "Analyze YouTube Comments"}
        </button>
      </div>

      {message ? <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p> : null}
      {error ? <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}

      {bulkResults.length > 0 ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-sm font-semibold text-slate-800">Uploaded Sentiment Results</p>
          </div>
          <div className="max-h-[380px] overflow-auto">
            <table className="w-full min-w-[680px] border-collapse text-sm">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3">Text</th>
                  <th className="px-4 py-3">Sentiment</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Confidence</th>
                  <th className="px-4 py-3">Saved At</th>
                </tr>
              </thead>
              <tbody>
                {bulkResults.map((row) => (
                  <tr key={row.id} className="border-b border-slate-100 last:border-none">
                    <td className="px-4 py-3 text-slate-700">{row.text}</td>
                    <td className="px-4 py-3">
                      <SentimentBadge sentiment={row.sentiment} />
                    </td>
                    <td className="px-4 py-3 text-slate-600">{row.score}</td>
                    <td className="px-4 py-3 text-slate-600">{(row.confidence * 100).toFixed(1)}%</td>
                    <td className="px-4 py-3 text-slate-500">{new Date(row.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {youtubeData ? (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-900">YouTube Analysis Result</h2>
            <span className="text-xs text-slate-500">Video ID: {youtubeData.videoId}</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Total Comments</p>
              <p className="text-2xl font-semibold text-slate-900">{youtubeData.totalComments}</p>
            </div>
            <div className="rounded-xl bg-green-50 p-3">
              <p className="text-xs text-green-600">Positive</p>
              <p className="text-2xl font-semibold text-green-700">{youtubeData.summary.positive}</p>
            </div>
            <div className="rounded-xl bg-yellow-50 p-3">
              <p className="text-xs text-yellow-600">Neutral</p>
              <p className="text-2xl font-semibold text-yellow-700">{youtubeData.summary.neutral}</p>
            </div>
            <div className="rounded-xl bg-red-50 p-3">
              <p className="text-xs text-red-600">Negative</p>
              <p className="text-2xl font-semibold text-red-700">{youtubeData.summary.negative}</p>
            </div>
          </div>

          <SentimentTrendChart data={youtubeData.trends} />

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-green-100 bg-green-50 p-3">
              <p className="text-sm font-semibold text-green-700">Top Positive Comments</p>
              <ul className="mt-2 space-y-2">
                {youtubeData.topPositive.map((item, index) => (
                  <li key={`${item.author}-${index}`} className="rounded-lg bg-white p-2 text-sm">
                    <p className="font-medium text-slate-800">{item.author}</p>
                    <p className="text-slate-600">{item.text}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-red-100 bg-red-50 p-3">
              <p className="text-sm font-semibold text-red-700">Top Negative Comments</p>
              <ul className="mt-2 space-y-2">
                {youtubeData.topNegative.map((item, index) => (
                  <li key={`${item.author}-${index}`} className="rounded-lg bg-white p-2 text-sm">
                    <p className="font-medium text-slate-800">{item.author}</p>
                    <p className="text-slate-600">{item.text}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
