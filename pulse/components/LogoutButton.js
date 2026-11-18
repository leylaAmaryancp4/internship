"use client";

import { useState } from "react";

export default function LogoutButton() {
  const [error, setError] = useState("");

  async function logout() {
    setError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        throw new Error("Unable to sign out. Please try again.");
      }
      window.location.assign("/login");
    } catch (logoutError) {
      setError(logoutError.message || "Unable to sign out. Please try again.");
    }
  }

  return (
    <div>
      <button
        className="rounded-lg border border-line px-3 py-2 text-sm font-semibold transition hover:border-clay hover:text-clay"
        onClick={logout}
        type="button"
      >
        Sign out
      </button>
      {error && <p className="mt-1 text-xs text-red-800" role="alert">{error}</p>}
    </div>
  );
}
