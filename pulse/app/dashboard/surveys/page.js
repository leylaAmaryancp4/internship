import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { canManageSurveys } from "@/lib/rbac";
import { formatWhen } from "@/lib/format";
import { listSurveys } from "@/server/surveys";

export default async function SurveysPage() {
  const user = await requireUser();
  const surveys = await listSurveys(user);
  const manager = canManageSurveys(user.role);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-clay">Feedback</p>
          <h1 className="mt-3 font-serif text-4xl">{user.role === "STUDENT" ? "My surveys" : "Surveys"}</h1>
        </div>
        {manager && <Link className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-clay" href="/dashboard/surveys/new">New survey</Link>}
      </div>
      <ul className="mt-8 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
        {surveys.length === 0 && <li className="px-5 py-6 text-sm text-ink/60">No surveys yet.</li>}
        {surveys.map((survey) => (
          <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-4" key={survey.id}>
            <div>
              <Link className="font-semibold hover:text-clay" href={`/dashboard/surveys/${survey.id}`}>{survey.title}</Link>
              <p className="mt-1 text-sm text-ink/60">
                {survey.status} · {survey.anonymity === "ANONYMOUS" ? "Anonymous" : "Identified"}
                {survey.endsAt ? ` · closes ${formatWhen(survey.endsAt)}` : ""}
                {survey.groups ? ` · ${survey.groups.join(", ") || "No groups"}` : ""}
              </p>
            </div>
            <span className="text-xs font-bold uppercase tracking-wide text-ink/55">
              {user.role === "STUDENT" ? survey.myStatus.replaceAll("_", " ") : `${survey.responses || 0}/${survey.eligible || 0} responses`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
