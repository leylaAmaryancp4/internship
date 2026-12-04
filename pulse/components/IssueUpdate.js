"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const field = "mt-2 w-full rounded-lg border border-line bg-white px-3 py-2 font-normal";

export default function IssueUpdate({ issue, canManage }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const body = canManage
      ? {
          status: form.get("status"),
          priority: form.get("priority"),
          ownerId: form.get("ownerId"),
          resolution: form.get("resolution"),
          reopenReason: form.get("reopenReason")
        }
      : {
          status: form.get("status"),
          resolution: form.get("resolution"),
          reopenReason: form.get("reopenReason")
        };
    const response = await fetch(`/api/issues/${issue.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const result = await response.json().catch(() => ({}));
    setPending(false);
    if (!response.ok) {
      setError(result.error || "The issue could not be updated.");
      return;
    }
    router.refresh();
  }

  return (
    <form className="mt-6 grid gap-4 rounded-2xl border border-line bg-card p-5" onSubmit={submit}>
      <label className="text-sm font-semibold">Status
        <select className={field} name="status" defaultValue={issue.status}>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="REOPENED">Reopened</option>
        </select>
      </label>
      {canManage && (
        <>
          <label className="text-sm font-semibold">Priority
            <select className={field} name="priority" defaultValue={issue.priority}>
              <option>LOW</option>
              <option>MEDIUM</option>
              <option>HIGH</option>
              <option>CRITICAL</option>
            </select>
          </label>
          <label className="text-sm font-semibold">Owner
            <select className={field} name="ownerId" defaultValue={issue.ownerId}>
              {issue.staff.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
            </select>
          </label>
        </>
      )}
      <label className="text-sm font-semibold">Resolution
        <textarea className={field} name="resolution" rows={3} defaultValue={issue.resolution || ""} placeholder="Required when resolving" />
      </label>
      <label className="text-sm font-semibold">Reopen reason
        <textarea className={field} name="reopenReason" rows={2} defaultValue={issue.reopenReason || ""} placeholder="Required when reopening" />
      </label>
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}
      <button className="w-fit rounded-lg bg-ink px-4 py-2.5 font-semibold text-white hover:bg-clay disabled:opacity-60" disabled={pending} type="submit">Save issue</button>
    </form>
  );
}
