import { requireUser } from "@/lib/auth";
import { listNotifications } from "@/server/notifications";
import NoticeList from "@/components/NoticeList";

export default async function NotificationsPage() {
  const user = await requireUser();
  const notes = await listNotifications(user);

  return (
    <div>
      <h1 className="font-serif text-4xl">Notices</h1>
      <p className="mt-3 text-sm text-ink/65">Reminders stop after you submit, and they are not sent again for the same stage.</p>
      <NoticeList notes={notes.map((note) => ({
        id: note.id,
        title: note.title,
        body: note.body,
        readAt: note.readAt ? note.readAt.toISOString() : null
      }))} />
    </div>
  );
}
