"use client";

import { useState } from "react";
import { safeNextPath } from "@/lib/redirect.js";

export default function LoginPage() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password")
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to sign in.");
      window.location.assign(safeNextPath(new URLSearchParams(window.location.search).get("next")));
    } catch (requestError) {
      setError(requestError.message || "Unable to sign in. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-line bg-card p-8 shadow-card sm:p-10">
        <div className="mb-9">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-clay">Pulse · Academy</p>
          <h1 className="mt-4 font-serif text-4xl">Welcome back.</h1>
          <p className="mt-3 leading-6 text-ink/65">Sign in to continue to your feedback workspace.</p>
        </div>

        <form className="space-y-5" onSubmit={submit}>
          <label className="block text-sm font-semibold" htmlFor="email">
            Email address
            <input
              autoComplete="username"
              className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 font-normal outline-none transition focus:border-clay focus:ring-2 focus:ring-clay/15"
              id="email"
              name="email"
              required
              type="email"
            />
          </label>
          <label className="block text-sm font-semibold" htmlFor="password">
            Password
            <input
              autoComplete="current-password"
              className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 font-normal outline-none transition focus:border-clay focus:ring-2 focus:ring-clay/15"
              id="password"
              name="password"
              required
              type="password"
            />
          </label>
          {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}
          <button
            className="w-full rounded-xl bg-ink px-4 py-3 font-semibold text-white transition hover:bg-clay disabled:cursor-wait disabled:opacity-60"
            disabled={loading}
            type="submit"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}
