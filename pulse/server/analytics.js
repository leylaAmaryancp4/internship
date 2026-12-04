import { prisma } from "../lib/db.js";
import { HttpError } from "../lib/http.js";
import { isStaff } from "../lib/rbac.js";
import { assessComparison, normalizeLabel, responseRate, scoreSurvey } from "../lib/scoring.js";
import { runScheduledWork } from "./scheduler.js";

const THRESHOLDS = {
  ratingDrop: 0.4,
  yesDrop: 10,
  negativeShareRise: 10
};

async function surveyBundle(surveyId) {
  return prisma.survey.findUnique({
    where: { id: surveyId },
    include: {
      questions: { orderBy: { order: "asc" } },
      targets: { include: { group: { select: { id: true, name: true } } } },
      invitations: { select: { status: true } },
      responses: { include: { answers: true } },
      analyses: {
        orderBy: { version: "desc" },
        take: 1,
        include: { themes: { where: { status: "APPROVED" } } }
      }
    }
  });
}

function populationKey(survey) {
  return survey.targets.map((target) => target.groupId).sort().join(",");
}

export async function compareSurveys(actor, previousId, currentId) {
  if (!isStaff(actor.role)) throw new HttpError(403, "You cannot view trends.");
  const [previous, current] = await Promise.all([surveyBundle(previousId), surveyBundle(currentId)]);
  if (!previous || !current) throw new HttpError(404, "Choose two surveys that exist.");
  const previousScore = scoreSurvey(previous, previous.responses);
  const currentScore = scoreSurvey(current, current.responses);
  const minSample = Math.max(previous.minSampleSize, current.minSampleSize, 3);
  const samePopulation = populationKey(previous) === populationKey(current);
  const comparison = assessComparison({
    previous: previousScore,
    current: currentScore,
    samePopulation,
    minSample,
    ...THRESHOLDS
  });
  const previousLabels = previous.analyses[0]?.themes.map((theme) => theme.label) || [];
  const currentThemes = current.analyses[0]?.themes || [];
  const recurring = currentThemes.filter((theme) => previousLabels.map(normalizeLabel).includes(normalizeLabel(theme.label)));
  const openIssues = await prisma.issue.findMany({
    where: { status: { in: ["RESOLVED", "REOPENED", "OPEN", "IN_PROGRESS"] } },
    select: { id: true, title: true, status: true, theme: { select: { label: true } } }
  });
  const reappeared = currentThemes
    .map((theme) => {
      const match = openIssues.find((issue) => {
        const label = normalizeLabel(issue.theme?.label || issue.title);
        return label && label === normalizeLabel(theme.label) && issue.status === "RESOLVED";
      });
      return match ? { theme: theme.label, issueId: match.id, issueTitle: match.title } : null;
    })
    .filter(Boolean);

  return {
    minSample,
    samePopulation,
    thresholds: THRESHOLDS,
    previous: card(previous),
    current: card(current),
    rows: comparison.rows,
    negative: comparison.negative,
    recurringThemes: recurring.map((theme) => ({ label: theme.label, count: theme.commentCount, sentiment: theme.sentiment })),
    reappeared
  };
}

function card(survey) {
  const submitted = survey.invitations.filter((item) => item.status === "SUBMITTED").length;
  const score = scoreSurvey(survey, survey.responses);
  const ratingValues = Object.values(score.questions).filter((question) => question.type === "RATING" && question.average != null);
  const satisfaction = ratingValues.length
    ? Math.round((ratingValues.reduce((sum, question) => sum + question.average, 0) / ratingValues.length) * 100) / 100
    : null;
  return {
    id: survey.id,
    title: survey.title,
    status: survey.status,
    closedAt: survey.closedAt,
    groups: survey.targets.map((target) => target.group.name),
    eligible: survey.invitations.length,
    submitted,
    responseRate: responseRate(submitted, survey.invitations.length),
    satisfaction,
    sample: survey.responses.length
  };
}

export async function getDashboard(actor) {
  await runScheduledWork();
  if (actor.role === "STUDENT") {
    const surveys = await prisma.survey.findMany({
      where: { invitations: { some: { userId: actor.id } }, status: { in: ["SCHEDULED", "ACTIVE", "CLOSED"] } },
      include: { invitations: { where: { userId: actor.id }, select: { status: true } } },
      orderBy: { endsAt: "asc" }
    });
    const unread = await prisma.notification.count({ where: { userId: actor.id, readAt: null } });
    return {
      role: actor.role,
      unread,
      surveys: surveys.map((survey) => ({
        id: survey.id,
        title: survey.title,
        status: survey.status,
        endsAt: survey.endsAt,
        myStatus: survey.invitations[0]?.status || "NOT_STARTED"
      }))
    };
  }

  if (!isStaff(actor.role)) throw new HttpError(403, "You cannot view this dashboard.");
  const [counts, issues, closed, activity] = await Promise.all([
    prisma.survey.groupBy({ by: ["status"], _count: true }),
    prisma.issue.findMany({
      where: { status: { in: ["OPEN", "IN_PROGRESS", "REOPENED"] } },
      include: { owner: { select: { name: true } } },
      orderBy: { dueDate: "asc" },
      take: 6
    }),
    prisma.survey.findMany({
      where: { status: "CLOSED" },
      orderBy: { closedAt: "desc" },
      take: 6,
      include: {
        questions: true,
        responses: { include: { answers: true } },
        invitations: { select: { status: true } },
        analyses: { orderBy: { version: "desc" }, take: 1, include: { themes: { where: { status: "APPROVED" } } } }
      }
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { actor: { select: { name: true } } }
    })
  ]);

  const now = new Date();
  const overdue = await prisma.issue.count({
    where: {
      status: { in: ["OPEN", "IN_PROGRESS", "REOPENED"] },
      dueDate: { lt: now }
    }
  });
  const resolved = await prisma.issue.findMany({ where: { resolvedAt: { not: null } }, select: { createdAt: true, resolvedAt: true, status: true } });
  const reopened = await prisma.issue.count({ where: { status: "REOPENED" } });
  const resolutionHours = resolved
    .map((issue) => (issue.resolvedAt - issue.createdAt) / 36e5)
    .filter((hours) => hours >= 0);
  const points = closed.slice().reverse().map((survey) => card(survey));
  let alerts = [];
  if (closed.length >= 2) {
    const comparison = await compareSurveys(actor, closed[1].id, closed[0].id);
    alerts = comparison.rows.filter((row) => row.flagged).map((row) => `${row.prompt} dropped by ${Math.abs(row.delta)}.`);
    if (comparison.negative?.flagged) alerts.push("The share of negative comments increased.");
    for (const item of comparison.reappeared) alerts.push(`Resolved issue "${item.issueTitle}" matches a new theme.`);
  }
  const latestThemes = closed[0]?.analyses?.[0]?.themes || [];

  return {
    role: actor.role,
    counts: Object.fromEntries(counts.map((row) => [row.status, typeof row._count === "number" ? row._count : row._count?._all || 0])),
    issues: {
      open: await prisma.issue.count({ where: { status: "OPEN" } }),
      inProgress: await prisma.issue.count({ where: { status: "IN_PROGRESS" } }),
      overdue,
      resolved: await prisma.issue.count({ where: { status: "RESOLVED" } }),
      reopened,
      resolutionHours: resolutionHours.length
        ? Math.round(resolutionHours.reduce((sum, hours) => sum + hours, 0) / resolutionHours.length)
        : null,
      reopenRate: resolved.length ? Math.round((reopened / resolved.length) * 1000) / 10 : 0
    },
    recentIssues: issues.map((issue) => ({
      id: issue.id,
      title: issue.title,
      status: issue.status,
      priority: issue.priority,
      dueDate: issue.dueDate,
      owner: issue.owner.name,
      overdue: issue.dueDate < now
    })),
    trend: points.map((point) => ({ name: point.title, score: point.satisfaction, rate: point.responseRate, responses: point.sample })),
    themes: {
      negative: latestThemes.filter((theme) => theme.sentiment === "NEGATIVE").slice(0, 4),
      positive: latestThemes.filter((theme) => theme.sentiment === "POSITIVE").slice(0, 4)
    },
    latestSurvey: closed[0] ? card(closed[0]) : null,
    alerts,
    activity: activity.map((item) => ({
      id: item.id,
      action: item.action,
      entity: item.entity,
      actor: item.actor?.name || "Pulse",
      createdAt: item.createdAt
    }))
  };
}
