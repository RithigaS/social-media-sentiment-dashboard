"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [adminInviteCode, setAdminInviteCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, adminInviteCode })
      });
      const payload = (await res.json()) as { error?: string };

      if (!res.ok) {
        throw new Error(payload.error ?? "Signup failed.");
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl items-center px-4 py-8 sm:px-6">
      <div className="grid w-full overflow-hidden rounded-3xl border border-emerald-100 bg-white/85 shadow-2xl backdrop-blur sm:grid-cols-2">
        <section className="hidden bg-gradient-to-br from-cyan-500 via-teal-500 to-emerald-500 p-8 text-white sm:block">
          <p className="inline-flex rounded-full border border-white/30 bg-white/15 px-3 py-1 text-xs uppercase tracking-widest">
            Create Account
          </p>
          <h1 className="mt-5 text-4xl font-semibold leading-tight">
            Start analyzing
            <br />
            social sentiment.
          </h1>
          <p className="mt-4 max-w-sm text-sm text-white/90">
            Your account gives you private access to dashboards, post tracking, and dataset analysis.
          </p>
        </section>

        <section className="animate-riseIn p-6 sm:p-8">
          <h2 className="text-3xl font-semibold text-slate-900">Sign up</h2>
          <p className="mt-2 text-sm text-slate-500">Create an account with your email and password.</p>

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

            <div className="space-y-1">
              <label htmlFor="adminInviteCode" className="block text-sm font-medium text-slate-700">
                Admin invite code (optional)
              </label>
              <input
                id="adminInviteCode"
                value={adminInviteCode}
                onChange={(e) => setAdminInviteCode(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 outline-none ring-emerald-100 transition focus:ring-4"
                placeholder="Only if you were given one"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700">
                Confirm password
              </label>
              <input
                id="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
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
              {!hydrated ? "Loading..." : loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="mt-5 text-sm text-slate-600">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-emerald-700 hover:text-emerald-600">
              Sign in
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
