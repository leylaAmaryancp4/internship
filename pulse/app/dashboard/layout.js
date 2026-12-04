import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth.js";
import { canManagePeople, isStaff, ROLE_LABELS } from "@/lib/rbac.js";
import LogoutButton from "@/components/LogoutButton.js";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }) {
  const user = await requireUser();
  if (!user) redirect("/login");
  const staff = isStaff(user.role);

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-5 px-5 py-5">
          <Link className="font-serif text-2xl font-bold tracking-tight" href="/dashboard">
            pulse<span className="text-clay">.</span>
          </Link>
          <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium">
            <Link className="hover:text-clay" href="/dashboard">Overview</Link>
            <Link className="hover:text-clay" href="/dashboard/surveys">{user.role === "STUDENT" ? "My surveys" : "Surveys"}</Link>
            {staff && <Link className="hover:text-clay" href="/dashboard/issues">Issues</Link>}
            {staff && <Link className="hover:text-clay" href="/dashboard/trends">Trends</Link>}
            {staff && <Link className="hover:text-clay" href="/dashboard/reports">Reports</Link>}
            <Link className="hover:text-clay" href="/dashboard/notifications">Notices</Link>
            {canManagePeople(user.role) && (
              <>
                <Link className="hover:text-clay" href="/dashboard/users">People</Link>
                <Link className="hover:text-clay" href="/dashboard/groups">Groups</Link>
              </>
            )}
          </nav>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-ink/60">{ROLE_LABELS[user.role]}</p>
            </div>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-10 sm:py-14">{children}</main>
    </div>
  );
}
