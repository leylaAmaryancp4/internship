import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { HttpError } from "@/lib/http";
import { canManageSurveys } from "@/lib/rbac";
import { getSurvey } from "@/server/surveys";
import SurveyEditor from "@/components/SurveyEditor";

export default async function EditSurveyPage({ params }) {
  const { id } = await params;
  const user = await requireUser();
  if (!canManageSurveys(user.role)) redirect("/dashboard/surveys");
  let survey;
  try {
    survey = await getSurvey(user, id);
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) notFound();
    throw error;
  }
  if (!["DRAFT", "SCHEDULED", "ACTIVE"].includes(survey.status)) redirect(`/dashboard/surveys/${id}`);
  const scheduleOnly = survey.status !== "DRAFT";

  return (
    <div>
      <h1 className="font-serif text-4xl">{scheduleOnly ? "Update schedule" : "Edit draft"}</h1>
      {scheduleOnly && <p className="mt-3 max-w-2xl text-sm leading-6 text-ink/65">Questions stay locked after publishing. You can still change the description, close time, and reminders. The change is recorded.</p>}
      <SurveyEditor
        surveyId={survey.id}
        scheduleOnly={scheduleOnly}
        initial={{
          title: survey.title,
          description: survey.description,
          anonymity: survey.anonymity,
          allowResubmit: survey.allowResubmit,
          startsAt: survey.startsAt,
          endsAt: survey.endsAt,
          reminderOffsetsHours: survey.reminderOffsetsHours,
          minSampleSize: survey.minSampleSize,
          groupIds: survey.targets?.map((target) => target.groupId) || [],
          questions: survey.questions
        }}
      />
    </div>
  );
}
