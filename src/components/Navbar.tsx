"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import type { UserRole } from "@/types";

const baseLinks = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/posts", label: "Posts" },
  { href: "/upload", label: "Upload/Input" }
];

export function Navbar({ role = "user" }: { role?: UserRole }) {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const handleLogout = async () => {
    try {
      setBusy(true);
      await fetch("/api/auth/logout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <header className="sticky top-0 z-20 border-b border-white/60 bg-white/70 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/dashboard" className="text-lg font-semibold text-slate-900">
          Social Pulse
        </Link>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/80 p-1 shadow-sm">
          {[...baseLinks, ...(role === "admin" ? [{ href: "/admin", label: "Admin" }] : [])].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={clsx(
                "rounded-lg px-3 py-2 text-sm transition-all",
                pathname === link.href
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100"
              )}
            >
              {link.label}
            </Link>
          ))}
          <button
            onClick={handleLogout}
            disabled={busy}
            className="rounded-lg bg-rose-500 px-3 py-2 text-sm text-white transition hover:bg-rose-600 disabled:opacity-60"
          >
            {busy ? "Logging out..." : "Logout"}
          </button>
        </div>
      </nav>
    </header>
  );
}
