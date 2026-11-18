import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { canManageIssueCategory, isStaff } from "@/lib/rbac";
import { formatWhen } from "@/lib/format";
import { listIssues } from "@/server/issues";

export default async function IssuesPage() {
  const user = await requireUser();
  if (!isStaff(user.role)) redirect("/dashboard");
  const issues = await listIssues(user);
  const canCreate = ["EDUCATIONAL", "ADMINISTRATIVE", "OTHER"].some((category) => canManageIssueCategory(user.role, category));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-clay">Follow-through</p>
          <h1 className="mt-3 font-serif text-4xl">Issues</h1>
        </div>
        {canCreate && <Link className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-clay" href="/dashboard/issues/new">New issue</Link>}
      </div>
      <ul className="mt-8 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
        {issues.length === 0 && <li className="px-5 py-6 text-sm text-ink/60">No issues in your area.</li>}
        {issues.map((issue) => (
          <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-4" key={issue.id}>
            <div>
              <Link className="font-semibold hover:text-clay" href={`/dashboard/issues/${issue.id}`}>{issue.title}</Link>
              <p className="mt-1 text-sm text-ink/60">{issue.category} · {issue.priority} · {issue.owner.name} · due {formatWhen(issue.dueDate)}</p>
            </div>
            <span className={`text-xs font-bold uppercase ${issue.overdue ? "text-red-800" : "text-ink/50"}`}>{issue.overdue ? "Overdue" : issue.status.replaceAll("_", " ")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
