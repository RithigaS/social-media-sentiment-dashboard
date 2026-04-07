"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = (await res.json()) as { error?: string };

      if (!res.ok) {
        setError(data.error ?? "Login failed.");
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while logging in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl items-center px-4 py-8 sm:px-6">
      <div className="grid w-full overflow-hidden rounded-3xl border border-emerald-100 bg-white/85 shadow-2xl backdrop-blur sm:grid-cols-2">
        <section className="hidden bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 p-8 text-white sm:block">
          <p className="inline-flex rounded-full border border-white/30 bg-white/15 px-3 py-1 text-xs uppercase tracking-widest">
            Social Pulse
          </p>
          <h1 className="mt-5 text-4xl font-semibold leading-tight">
            Welcome back.
            <br />
            Track sentiment clearly.
          </h1>
          <p className="mt-4 max-w-sm text-sm text-white/90">
            Sign in to monitor trends, upload datasets, and discover how users feel in real time.
          </p>
        </section>

        <section className="animate-riseIn p-6 sm:p-8">
          <h2 className="text-3xl font-semibold text-slate-900">Sign in</h2>
          <p className="mt-2 text-sm text-slate-500">Use your own account credentials.</p>

          <form className="mt-6 space-y-4" onSubmit={onSubmit}>
            <div className="space-y-1">
              <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 outline-none ring-emerald-100 transition focus:ring-4"
                required
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 outline-none ring-emerald-100 transition focus:ring-4"
                required
              />
            </div>

            {error ? <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

            <button
              type="submit"
              disabled={loading || !hydrated}
              className="w-full rounded-xl bg-slate-900 px-3 py-2.5 font-medium text-white transition hover:bg-slate-800 disabled:opacity-70"
            >
              {!hydrated ? "Loading..." : loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="mt-5 text-sm text-slate-600">
            New user?{" "}
            <Link href="/signup" className="font-medium text-emerald-700 hover:text-emerald-600">
              Create an account
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
