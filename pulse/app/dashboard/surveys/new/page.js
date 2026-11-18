import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { canManageSurveys } from "@/lib/rbac";
import SurveyEditor from "@/components/SurveyEditor";

export default async function NewSurveyPage() {
  const user = await requireUser();
  if (!canManageSurveys(user.role)) redirect("/dashboard/surveys");

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-clay">Draft</p>
      <h1 className="mt-3 font-serif text-4xl">New survey</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-ink/65">Save the draft first. Publishing checks that it has questions, a future close time, and at least one group with active students.</p>
      <SurveyEditor />
    </div>
  );
}
