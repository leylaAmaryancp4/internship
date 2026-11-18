import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canManageIssueCategory } from "@/lib/rbac";
import IssueForm from "@/components/IssueForm";

export default async function NewIssuePage({ searchParams }) {
  const user = await requireUser();
  const allowed = ["EDUCATIONAL", "ADMINISTRATIVE", "OTHER"].some((category) => canManageIssueCategory(user.role, category));
  if (!allowed) redirect("/dashboard/issues");
  const query = await searchParams;
  const staff = await prisma.user.findMany({
    where: { active: true, role: { not: "STUDENT" } },
    select: { id: true, name: true },
    orderBy: { name: "asc" }
  });

  return (
    <div>
      <h1 className="font-serif text-4xl">New issue</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-ink/65">Creating an issue from a theme also approves that theme. The owner and due date are required.</p>
      <IssueForm
        staff={staff}
        defaults={{
          title: typeof query.title === "string" ? query.title : "",
          description: typeof query.description === "string" ? query.description : "",
          surveyId: typeof query.surveyId === "string" ? query.surveyId : "",
          themeId: typeof query.themeId === "string" ? query.themeId : ""
        }}
      />
    </div>
  );
}
