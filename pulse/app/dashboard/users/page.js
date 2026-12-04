import { redirect } from "next/navigation";
import UsersManager from "@/components/UsersManager.js";
import { requireUser } from "@/lib/auth.js";

export default async function UsersPage() {
  const user = await requireUser();
  if (!user || user.role !== "ADMIN") redirect("/dashboard");

  return (
    <section>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-clay">Administration</p>
      <h1 className="mt-3 font-serif text-4xl">People</h1>
      <p className="mt-3 max-w-2xl leading-6 text-ink/65">Create accounts and manage roles and access. Students can be assigned to groups when their account is created.</p>
      <UsersManager viewerId={user.id} />
    </section>
  );
}
