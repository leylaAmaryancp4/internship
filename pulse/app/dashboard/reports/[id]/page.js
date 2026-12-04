import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { HttpError } from "@/lib/http";
import { isStaff } from "@/lib/rbac";
import { formatWhen } from "@/lib/format";
import { getSurveyReport } from "@/server/reports";
import PrintButton from "@/components/PrintButton";

export default async function ReportPage({ params }) {
  const { id } = await params;
  const user = await requireUser();
  if (!isStaff(user.role)) redirect("/dashboard");
  let report;
  try {
    report = await getSurveyReport(user, id);
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) notFound();
    throw error;
  }

  return (
    <article>
      <div className="no-print flex flex-wrap gap-3">
        <a className="rounded-lg border border-line px-4 py-2 text-sm font-semibold" href={`/api/reports/${report.id}/csv`}>Download CSV</a>
        <PrintButton />
      </div>
      <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-clay">{report.anonymity} · {report.status}</p>
      <h1 className="mt-3 font-serif text-4xl">{report.title}</h1>
      <p className="mt-3 text-sm text-ink/65">{formatWhen(report.startsAt)} – {formatWhen(report.endsAt)} · {report.submitted} of {report.eligible} responded ({report.responseRate}%). Minimum sample {report.minSampleSize}.</p>
      {report.summary && <p className="mt-4 max-w-3xl leading-7">{report.summary}</p>}
      <h2 className="mt-8 font-serif text-2xl">Scores</h2>
      <ul className="mt-3 space-y-2 text-sm">
        {report.scores.map((score) => (
          <li key={score.prompt}>{score.prompt}: {score.average ?? "—"} · n={score.count}{score.distribution ? ` · ${Object.entries(score.distribution).map(([name, count]) => `${name} ${count}`).join(", ")}` : ""}</li>
        ))}
      </ul>
      <h2 className="mt-8 font-serif text-2xl">Groups and lecturers</h2>
      {report.groupsHidden ? <p className="mt-3 text-sm leading-6">{report.groupsHiddenReason}</p> : (
        <ul className="mt-3 space-y-3 text-sm">
          {report.groups.map((group) => (
            <li key={group.id}>{group.name}: {group.responses} tagged responses of {group.eligible} eligible. {group.scores.filter((score) => score.average != null).map((score) => `${score.prompt} ${score.average}`).join(" · ")}</li>
          ))}
          {report.lecturers.map((lecturer) => (
            <li key={`${lecturer.name}-${lecturer.groupName}`}>{lecturer.name}, {lecturer.courseName}, {lecturer.groupName}. This is that group’s feedback, not a ranking.</li>
          ))}
        </ul>
      )}
      {report.themes.length > 0 && (
        <>
          <h2 className="mt-8 font-serif text-2xl">Approved themes</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {report.themes.map((theme) => <li key={theme.label}>{theme.label} · {theme.sentiment} · {theme.commentCount} comments. {theme.description}</li>)}
          </ul>
        </>
      )}
    </article>
  );
}
