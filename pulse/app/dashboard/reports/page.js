import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isStaff } from "@/lib/rbac";

export default async function ReportsPage() {
  const user = await requireUser();
  if (!isStaff(user.role)) redirect("/dashboard");
  const surveys = await prisma.survey.findMany({
    where: { status: { in: ["ACTIVE", "CLOSED"] } },
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, status: true, anonymity: true }
  });

  return (
    <div>
      <h1 className="font-serif text-4xl">Reports</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-ink/65">Exports omit student names. Group figures appear only when every targeted group is large enough.</p>
      <ul className="mt-8 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
        {surveys.length === 0 && <li className="px-5 py-6 text-sm text-ink/60">No surveys to report on yet.</li>}
        {surveys.map((survey) => (
          <li className="flex items-center justify-between gap-3 px-5 py-4" key={survey.id}>
            <Link className="font-semibold hover:text-clay" href={`/dashboard/reports/${survey.id}`}>{survey.title}</Link>
            <span className="text-xs uppercase tracking-wide text-ink/50">{survey.status}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
