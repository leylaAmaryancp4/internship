import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { HttpError } from "@/lib/http";
import { canManageSurveys, isStaff } from "@/lib/rbac";
import { formatWhen } from "@/lib/format";
import { getSurvey } from "@/server/surveys";
import ResponseForm from "@/components/ResponseForm";
import SurveyActions from "@/components/SurveyActions";

export default async function SurveyDetailPage({ params }) {
  const { id } = await params;
  const user = await requireUser();
  let survey;
  try {
    survey = await getSurvey(user, id);
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) notFound();
    if (error instanceof HttpError && error.status === 403) redirect("/dashboard");
    throw error;
  }

  if (user.role === "STUDENT") {
    return (
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-clay">{survey.status}</p>
        <h1 className="mt-3 font-serif text-4xl">{survey.title}</h1>
        {survey.description && <p className="mt-3 max-w-2xl leading-7 text-ink/70">{survey.description}</p>}
        <p className="mt-3 text-sm text-ink/60">Closes {formatWhen(survey.endsAt)} · {survey.anonymity === "ANONYMOUS" ? "Your answers are stored without your name." : "This survey records who submitted."}</p>
        {survey.myStatus === "SUBMITTED" && <p className="mt-6 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-900">You have submitted this survey.</p>}
        {survey.status === "ACTIVE" && survey.myStatus !== "SUBMITTED" && (
          <ResponseForm surveyId={survey.id} questions={survey.questions} draft={survey.draftAnswers} />
        )}
        {survey.status !== "ACTIVE" && survey.myStatus !== "SUBMITTED" && (
          <p className="mt-6 text-sm text-ink/65">This survey is not open for answers.</p>
        )}
      </div>
    );
  }

  const manager = canManageSurveys(user.role);
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-clay">{survey.status} · {survey.anonymity}</p>
      <h1 className="mt-3 font-serif text-4xl">{survey.title}</h1>
      {survey.description && <p className="mt-3 max-w-2xl leading-7 text-ink/70">{survey.description}</p>}
      <p className="mt-3 text-sm text-ink/60">
        {formatWhen(survey.startsAt)} – {formatWhen(survey.endsAt)} · reminders {survey.reminderOffsetsHours.join(", ") || "none"} hours after opening
      </p>
      {survey.participation && (
        <p className="mt-2 text-sm text-ink/70">
          {survey.participation.submitted} submitted, {survey.participation.inProgress} in progress, {survey.participation.notStarted} not started. Response rate {survey.participation.rate}% of {survey.participation.eligible}.
          {survey.anonymity === "ANONYMOUS" ? " Names are hidden because this survey is anonymous." : ""}
        </p>
      )}
      <div className="no-print mt-4 flex flex-wrap gap-4 text-sm font-semibold">
        {manager && (survey.status === "DRAFT" || survey.status === "SCHEDULED" || survey.status === "ACTIVE") && (
          <Link className="text-clay" href={`/dashboard/surveys/${survey.id}/edit`}>Edit</Link>
        )}
        {isStaff(user.role) && (survey.status === "ACTIVE" || survey.status === "CLOSED") && (
          <Link className="text-clay" href={`/dashboard/surveys/${survey.id}/analysis`}>Analysis</Link>
        )}
        {isStaff(user.role) && <Link className="text-clay" href={`/dashboard/reports/${survey.id}`}>Report</Link>}
      </div>
      {manager && <SurveyActions id={survey.id} status={survey.status} />}
      <ol className="mt-8 space-y-3">
        {survey.questions.map((question, index) => (
          <li className="rounded-2xl border border-line bg-card px-5 py-4" key={question.id}>
            <p className="font-semibold">{index + 1}. {question.prompt}</p>
            <p className="mt-1 text-xs uppercase tracking-wide text-ink/50">{question.type}{question.required ? " · required" : ""}{question.comparableKey ? ` · ${question.comparableKey}` : ""}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
