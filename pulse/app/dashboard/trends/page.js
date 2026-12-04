import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { isStaff } from "@/lib/rbac";
import { compareSurveys } from "@/server/analytics";

export default async function TrendsPage({ searchParams }) {
  const user = await requireUser();
  if (!isStaff(user.role)) redirect("/dashboard");
  const query = await searchParams;
  const surveys = await prisma.survey.findMany({
    where: { status: { in: ["CLOSED", "ACTIVE"] } },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, status: true }
  });
  const previous = typeof query.previous === "string" ? query.previous : surveys[1]?.id;
  const current = typeof query.current === "string" ? query.current : surveys[0]?.id;
  let report = null;
  let trendError = "";
  if (previous && current && previous !== current) {
    try {
      report = await compareSurveys(user, previous, current);
    } catch (error) {
      if (!(error instanceof HttpError)) throw error;
      trendError = error.message;
    }
  }

  return (
    <div>
      <h1 className="font-serif text-4xl">Trends</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-ink/65">Comparisons use matching question keys. A change is flagged only when the groups match and both samples clear the threshold.</p>
      <form className="no-print mt-6 flex flex-wrap items-end gap-3" method="get">
        <label className="text-sm font-semibold">Earlier
          <select className="mt-2 block rounded-lg border border-line bg-white px-3 py-2" name="previous" defaultValue={previous || ""}>
            {surveys.map((survey) => <option key={survey.id} value={survey.id}>{survey.title}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold">Later
          <select className="mt-2 block rounded-lg border border-line bg-white px-3 py-2" name="current" defaultValue={current || ""}>
            {surveys.map((survey) => <option key={survey.id} value={survey.id}>{survey.title}</option>)}
          </select>
        </label>
        <button className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white" type="submit">Compare</button>
      </form>
      {trendError && <p className="mt-8 text-sm text-red-800">{trendError}</p>}
      {!report && !trendError && <p className="mt-8 text-sm text-ink/60">Create two surveys with the same comparison keys to see a trend.</p>}
      {report && (
        <div className="mt-8 space-y-4">
          <p className="text-sm text-ink/70">
            {report.previous.title}: {report.previous.submitted}/{report.previous.eligible} ({report.previous.responseRate}%). {report.current.title}: {report.current.submitted}/{report.current.eligible} ({report.current.responseRate}%).
            {report.samePopulation ? " Same groups." : " These surveys targeted different groups, so deltas are not treated as a fair comparison."}
          </p>
          <div className="overflow-x-auto rounded-2xl border border-line bg-card">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-line text-xs uppercase tracking-wide text-ink/50">
                <tr>
                  <th className="px-4 py-3">Question</th>
                  <th className="px-4 py-3">Earlier</th>
                  <th className="px-4 py-3">Later</th>
                  <th className="px-4 py-3">Change</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.map((row) => (
                  <tr className="border-t border-line" key={row.key}>
                    <td className="px-4 py-3">{row.prompt}</td>
                    <td className="px-4 py-3">{row.previousAverage ?? "—"} <span className="text-ink/45">n={row.previousCount ?? "—"}</span></td>
                    <td className="px-4 py-3">{row.currentAverage ?? "—"} <span className="text-ink/45">n={row.currentCount ?? "—"}</span></td>
                    <td className="px-4 py-3">{row.comparable ? row.delta : row.reason}{row.flagged ? " · flagged" : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {report.negative && (
            <p className="text-sm">Negative comments: {report.negative.previous ?? "—"}% → {report.negative.current ?? "—"}%{report.negative.flagged ? " · flagged" : ""}{report.negative.reason ? ` · ${report.negative.reason}` : ""}</p>
          )}
          {report.recurringThemes.length > 0 && <p className="text-sm">Recurring themes: {report.recurringThemes.map((theme) => theme.label).join(", ")}.</p>}
          {report.reappeared.map((item) => (
            <p className="text-sm" key={item.issueId}>Resolved issue “{item.issueTitle}” matches the theme “{item.theme}”.</p>
          ))}
        </div>
      )}
    </div>
  );
}
