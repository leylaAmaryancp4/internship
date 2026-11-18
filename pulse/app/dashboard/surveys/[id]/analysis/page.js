import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { HttpError } from "@/lib/http";
import { canReviewAnalysis, isStaff } from "@/lib/rbac";
import { getAnalysis } from "@/server/analysis";
import AnalysisReview from "@/components/AnalysisReview";

export default async function AnalysisPage({ params }) {
  const { id } = await params;
  const user = await requireUser();
  if (!isStaff(user.role)) redirect("/dashboard");
  let analysis;
  try {
    analysis = await getAnalysis(user, id);
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) notFound();
    throw error;
  }

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-clay">Review</p>
      <h1 className="mt-3 font-serif text-4xl">Comment analysis</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-ink/65">Suggestions stay out of the dashboard until you approve them. Excerpts are redacted and are not tied to a student name.</p>
      <AnalysisReview
        surveyId={id}
        canEdit={canReviewAnalysis(user.role)}
        analysis={analysis.latest ? { ...analysis.latest, createdAt: analysis.latest.createdAt.toISOString() } : null}
      />
    </div>
  );
}
