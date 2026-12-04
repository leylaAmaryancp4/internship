"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SurveyActions({ id, status }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [pending, setPending] = useState(false);

  async function post(url, body) {
    setPending(true);
    setError("");
    setMessage("");
    const response = await fetch(url, {
      method: "POST",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
    const result = await response.json().catch(() => ({}));
    setPending(false);
    if (!response.ok) {
      const details = Array.isArray(result.details) ? ` ${result.details.join(" ")}` : "";
      setError(`${result.error || "That action could not be completed."}${details}`);
      return;
    }
    setMessage(result.status ? `Survey is now ${result.status.toLowerCase()}.` : "Saved.");
    router.refresh();
  }

  return (
    <div className="mt-6 flex flex-wrap items-end gap-3">
      {status === "DRAFT" && (
        <button className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-clay disabled:opacity-60" disabled={pending} type="button" onClick={() => post(`/api/surveys/${id}/publish`)}>Publish</button>
      )}
      {(status === "ACTIVE" || status === "SCHEDULED") && (
        <button className="rounded-lg border border-line px-4 py-2.5 text-sm font-semibold" disabled={pending} type="button" onClick={() => post(`/api/surveys/${id}/close`)}>Close</button>
      )}
      {status !== "CANCELLED" && status !== "CLOSED" && (
        <button className="rounded-lg border border-line px-4 py-2.5 text-sm font-semibold" disabled={pending} type="button" onClick={() => post(`/api/surveys/${id}/cancel`)}>Cancel</button>
      )}
      {status === "CLOSED" && (
        <>
          <label className="text-sm font-semibold">New close time
            <input className="mt-2 block rounded-lg border border-line bg-white px-3 py-2 font-normal" type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} />
          </label>
          <button className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-clay disabled:opacity-60" disabled={pending || !endsAt} type="button" onClick={() => post(`/api/surveys/${id}/reopen`, { endsAt: new Date(endsAt).toISOString() })}>Reopen</button>
        </>
      )}
      {error && <p className="w-full rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}
      {message && <p className="w-full rounded-xl bg-green-50 px-4 py-3 text-sm text-green-900" role="status">{message}</p>}
    </div>
  );
}
