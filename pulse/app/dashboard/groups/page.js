import { redirect } from "next/navigation";
import GroupsManager from "@/components/GroupsManager.js";
import { requireUser } from "@/lib/auth.js";

export default async function GroupsPage() {
  const user = await requireUser();
  if (!user || user.role !== "ADMIN") redirect("/dashboard");

  return (
    <section>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-moss">Organization</p>
      <h1 className="mt-3 font-serif text-4xl">Groups</h1>
      <p className="mt-3 max-w-2xl leading-6 text-ink/65">Organize students into groups and maintain their membership.</p>
      <GroupsManager />
    </section>
  );
}
