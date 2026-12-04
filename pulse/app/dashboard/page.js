import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { canManagePeople, ROLE_LABELS } from "@/lib/rbac";
import { formatWhen } from "@/lib/format";
import { getDashboard } from "@/server/analytics";
import DashboardCharts from "@/components/DashboardCharts";

export default async function DashboardPage() {
  const user = await requireUser();
  const data = await getDashboard(user);

  if (user.role === "STUDENT") {
    return (
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-clay">Student workspace</p>
        <h1 className="mt-3 font-serif text-4xl">Your surveys</h1>
        <p className="mt-3 text-ink/65">{data.unread ? `${data.unread} unread notice${data.unread === 1 ? "" : "s"}.` : "You are up to date."}</p>
        <ul className="mt-8 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
          {data.surveys.length === 0 && <li className="px-5 py-6 text-sm text-ink/60">No surveys are assigned to you yet.</li>}
          {data.surveys.map((survey) => (
            <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-4" key={survey.id}>
              <div>
                <Link className="font-semibold hover:text-clay" href={`/dashboard/surveys/${survey.id}`}>{survey.title}</Link>
                <p className="mt-1 text-sm text-ink/60">{survey.status} · closes {formatWhen(survey.endsAt)}</p>
              </div>
              <span className="text-xs font-bold uppercase tracking-wide text-ink/55">{survey.myStatus.replaceAll("_", " ")}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const active = data.counts.ACTIVE || 0;
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-clay">{ROLE_LABELS[user.role]}</p>
      <h1 className="mt-3 font-serif text-4xl sm:text-5xl">Academy pulse</h1>
      <p className="mt-4 max-w-2xl leading-7 text-ink/65">Participation, satisfaction, themes, and owned issues. Scores stay next to their sample size.</p>
      <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Active surveys", active],
          ["Latest response rate", data.latestSurvey ? `${data.latestSurvey.responseRate}%` : "—"],
          ["Open issues", data.issues.open + data.issues.inProgress + data.issues.reopened],
          ["Overdue", data.issues.overdue]
        ].map(([label, value]) => (
          <article className="rounded-2xl border border-line bg-card p-5" key={label}>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink/50">{label}</p>
            <p className="mt-2 font-serif text-3xl">{value}</p>
          </article>
        ))}
      </section>
      {data.latestSurvey && (
        <p className="mt-4 text-sm text-ink/60">
          Latest closed survey: {data.latestSurvey.title}. Satisfaction {data.latestSurvey.satisfaction ?? "—"} from {data.latestSurvey.sample} responses, {data.latestSurvey.submitted} of {data.latestSurvey.eligible} invited ({data.latestSurvey.responseRate}%).
        </p>
      )}
      {data.alerts.length > 0 && (
        <ul className="mt-6 space-y-2">
          {data.alerts.map((alert) => <li className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-950" key={alert}>{alert}</li>)}
        </ul>
      )}
      <DashboardCharts trend={data.trend} themes={data.themes} />
      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-card p-5">
          <h2 className="font-serif text-2xl">Open work</h2>
          <ul className="mt-4 divide-y divide-line">
            {data.recentIssues.length === 0 && <li className="py-3 text-sm text-ink/60">No open issues.</li>}
            {data.recentIssues.map((issue) => (
              <li className="flex items-center justify-between gap-3 py-3" key={issue.id}>
                <Link className="font-semibold hover:text-clay" href={`/dashboard/issues/${issue.id}`}>{issue.title}</Link>
                <span className={`text-xs font-bold uppercase ${issue.overdue ? "text-red-800" : "text-ink/50"}`}>{issue.overdue ? "Overdue" : issue.status}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl border border-line bg-card p-5">
          <h2 className="font-serif text-2xl">Recent activity</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {data.activity.length === 0 && <li className="text-ink/60">No recorded activity yet.</li>}
            {data.activity.map((item) => (
              <li key={item.id}><span className="font-semibold">{item.actor}</span> · {item.action.replaceAll(".", " ")} · {formatWhen(item.createdAt)}</li>
            ))}
          </ul>
          {data.issues.resolutionHours != null && (
            <p className="mt-4 text-sm text-ink/60">Average resolution time {data.issues.resolutionHours} hours. Reopened share {data.issues.reopenRate}%.</p>
          )}
        </section>
      </div>
      {canManagePeople(user.role) && (
        <section className="mt-8 grid gap-5 sm:grid-cols-2">
          <Link className="rounded-2xl border border-line bg-card p-6 hover:border-clay" href="/dashboard/users">
            <h2 className="font-serif text-2xl">Manage people</h2>
            <p className="mt-2 text-sm text-ink/65">Accounts, roles, and access.</p>
          </Link>
          <Link className="rounded-2xl border border-line bg-card p-6 hover:border-clay" href="/dashboard/groups">
            <h2 className="font-serif text-2xl">Manage groups</h2>
            <p className="mt-2 text-sm text-ink/65">Cohorts, members, and lecturers.</p>
          </Link>
        </section>
      )}
    </div>
  );
}
