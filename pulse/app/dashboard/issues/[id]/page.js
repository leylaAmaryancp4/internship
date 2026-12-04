import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { canEditIssue, canManageIssueCategory } from "@/lib/rbac";
import { formatWhen } from "@/lib/format";
import { getIssue } from "@/server/issues";
import IssueUpdate from "@/components/IssueUpdate";

export default async function IssueDetailPage({ params }) {
  const { id } = await params;
  const user = await requireUser();
  let issue;
  try {
    issue = await getIssue(user, id);
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) notFound();
    if (error instanceof HttpError && (error.status === 403 || error.status === 401)) redirect("/dashboard");
    throw error;
  }
  const staff = canManageIssueCategory(user.role, issue.category)
    ? await prisma.user.findMany({
        where: { active: true, role: { not: "STUDENT" } },
        select: { id: true, name: true },
        orderBy: { name: "asc" }
      })
    : [];
  const editable = canEditIssue(user, issue);

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-clay">{issue.overdue ? "Overdue" : issue.status}</p>
      <h1 className="mt-3 font-serif text-4xl">{issue.title}</h1>
      <p className="mt-4 max-w-2xl leading-7">{issue.description}</p>
      <p className="mt-3 text-sm text-ink/60">
        {issue.category} · {issue.priority} · {issue.owner.name} · due {formatWhen(issue.dueDate)}
        {issue.survey ? ` · from ${issue.survey.title}` : ""}
        {issue.theme ? ` · theme “${issue.theme.label}”` : ""}
      </p>
      {editable && (
        <IssueUpdate
          canManage={canManageIssueCategory(user.role, issue.category)}
          issue={{
            id: issue.id,
            status: issue.status,
            priority: issue.priority,
            ownerId: issue.ownerId,
            resolution: issue.resolution,
            reopenReason: issue.reopenReason,
            staff
          }}
        />
      )}
      <h2 className="mt-10 font-serif text-2xl">History</h2>
      <ol className="mt-4 space-y-3">
        {issue.history.map((event) => (
          <li className="rounded-xl border border-line bg-card px-4 py-3 text-sm" key={event.id}>
            <p className="font-semibold">{event.action}{event.toStatus ? ` → ${event.toStatus}` : ""}</p>
            <p className="mt-1 text-ink/60">{event.actor?.name || "Pulse"} · {formatWhen(event.createdAt)}</p>
            {event.note && <p className="mt-2">{event.note}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}
