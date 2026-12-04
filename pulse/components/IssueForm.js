"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const field = "mt-2 w-full rounded-lg border border-line bg-white px-3 py-2 font-normal";

export default function IssueForm({ staff, defaults }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/issues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.get("title"),
        description: form.get("description"),
        category: form.get("category"),
        priority: form.get("priority"),
        ownerId: form.get("ownerId"),
        dueDate: new Date(form.get("dueDate")).toISOString(),
        surveyId: defaults.surveyId || null,
        themeId: defaults.themeId || null
      })
    });
    const result = await response.json().catch(() => ({}));
    setPending(false);
    if (!response.ok) {
      setError(result.error || "The issue could not be created.");
      return;
    }
    router.push(`/dashboard/issues/${result.id}`);
    router.refresh();
  }

  return (
    <form className="mt-8 grid gap-4 rounded-2xl border border-line bg-card p-5 sm:grid-cols-2" onSubmit={submit}>
      <label className="text-sm font-semibold sm:col-span-2">Title
        <input className={field} name="title" required minLength={3} maxLength={160} defaultValue={defaults.title || ""} />
      </label>
      <label className="text-sm font-semibold sm:col-span-2">Description
        <textarea className={field} name="description" required minLength={3} rows={4} defaultValue={defaults.description || ""} />
      </label>
      <label className="text-sm font-semibold">Category
        <select className={field} name="category" defaultValue={defaults.category || "EDUCATIONAL"}>
          <option value="EDUCATIONAL">Educational</option>
          <option value="ADMINISTRATIVE">Administrative</option>
          <option value="OTHER">Other</option>
        </select>
      </label>
      <label className="text-sm font-semibold">Priority
        <select className={field} name="priority" defaultValue="MEDIUM">
          <option>LOW</option>
          <option>MEDIUM</option>
          <option>HIGH</option>
          <option>CRITICAL</option>
        </select>
      </label>
      <label className="text-sm font-semibold">Owner
        <select className={field} name="ownerId" required defaultValue="">
          <option value="" disabled>Choose a staff member</option>
          {staff.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
        </select>
      </label>
      <label className="text-sm font-semibold">Due date
        <input className={field} name="dueDate" type="datetime-local" required />
      </label>
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 sm:col-span-2" role="alert">{error}</p>}
      <div>
        <button className="rounded-lg bg-ink px-4 py-2.5 font-semibold text-white hover:bg-clay disabled:opacity-60" disabled={pending} type="submit">Create issue</button>
      </div>
    </form>
  );
}
