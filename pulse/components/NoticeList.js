"use client";

import { useRouter } from "next/navigation";

export default function NoticeList({ notes }) {
  const router = useRouter();

  async function markRead(id) {
    await fetch(`/api/notifications/${id}`, { method: "PATCH" });
    router.refresh();
  }

  if (!notes.length) return <p className="mt-8 text-sm text-ink/60">No notices yet. Survey reminders appear here.</p>;

  return (
    <ul className="mt-8 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
      {notes.map((note) => (
        <li className="px-5 py-4" key={note.id}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold">{note.title}</p>
              <p className="mt-1 text-sm leading-6 text-ink/70">{note.body}</p>
            </div>
            {!note.readAt && (
              <button className="text-sm font-semibold text-clay" type="button" onClick={() => markRead(note.id)}>Mark read</button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
