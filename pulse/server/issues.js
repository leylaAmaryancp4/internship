import { prisma } from "../lib/db.js";
import { HttpError } from "../lib/http.js";
import { canEditIssue, canManageIssueCategory, isStaff } from "../lib/rbac.js";
import { issueCreateSchema, issuePatchSchema } from "../lib/validators.js";
import { audit } from "./audit.js";

const issueInclude = {
  owner: { select: { id: true, name: true, role: true } },
  createdBy: { select: { id: true, name: true } },
  survey: { select: { id: true, title: true } },
  theme: { select: { id: true, label: true, sentiment: true } }
};

async function assertOwner(ownerId) {
  const owner = await prisma.user.findUnique({ where: { id: ownerId } });
  if (!owner || !owner.active || owner.role === "STUDENT") {
    throw new HttpError(400, "Choose an active staff member as the owner.");
  }
  return owner;
}

export async function listIssues(actor) {
  if (!isStaff(actor.role)) throw new HttpError(403, "You cannot view issues.");
  const where = actor.role === "EDU_LEAD"
    ? { category: { in: ["EDUCATIONAL", "OTHER"] } }
    : actor.role === "ADMIN_LEAD"
      ? { category: { in: ["ADMINISTRATIVE", "OTHER"] } }
      : {};
  const issues = await prisma.issue.findMany({
    where,
    include: issueInclude,
    orderBy: [{ status: "asc" }, { dueDate: "asc" }]
  });
  const now = new Date();
  return issues.map((issue) => ({
    ...issue,
    overdue: ["OPEN", "IN_PROGRESS", "REOPENED"].includes(issue.status) && issue.dueDate < now
  }));
}

export async function getIssue(actor, id) {
  if (!isStaff(actor.role)) throw new HttpError(403, "You cannot view issues.");
  const issue = await prisma.issue.findUnique({
    where: { id },
    include: {
      ...issueInclude,
      history: { include: { actor: { select: { name: true } } }, orderBy: { createdAt: "desc" } }
    }
  });
  if (!issue) throw new HttpError(404, "Issue not found.");
  if (actor.role === "EDU_LEAD" && issue.category === "ADMINISTRATIVE") throw new HttpError(403, "You cannot view this issue.");
  if (actor.role === "ADMIN_LEAD" && issue.category === "EDUCATIONAL") throw new HttpError(403, "You cannot view this issue.");
  return {
    ...issue,
    overdue: ["OPEN", "IN_PROGRESS", "REOPENED"].includes(issue.status) && issue.dueDate < new Date()
  };
}

export async function createIssue(actor, input) {
  const data = issueCreateSchema.parse(input);
  if (!canManageIssueCategory(actor.role, data.category)) {
    throw new HttpError(403, "You cannot create this kind of issue.");
  }
  const owner = await assertOwner(data.ownerId);
  if (data.themeId) {
    const theme = await prisma.feedbackTheme.findUnique({ where: { id: data.themeId } });
    if (!theme || theme.status === "DISMISSED" || theme.status === "MERGED") {
      throw new HttpError(400, "Choose a theme that is still under review.");
    }
  }
  const issue = await prisma.$transaction(async (tx) => {
    if (data.themeId) {
      await tx.feedbackTheme.update({ where: { id: data.themeId }, data: { status: "APPROVED" } });
    }
    const created = await tx.issue.create({
      data: {
        title: data.title,
        description: data.description,
        category: data.category,
        priority: data.priority,
        ownerId: data.ownerId,
        createdById: actor.id,
        dueDate: new Date(data.dueDate),
        surveyId: data.surveyId || null,
        themeId: data.themeId || null,
        history: {
          create: {
            actorId: actor.id,
            action: "created",
            toStatus: "OPEN",
            note: `Owner set to ${owner.name}.`
          }
        }
      },
      include: issueInclude
    });
    if (["HIGH", "CRITICAL"].includes(data.priority)) {
      await tx.notification.create({
        data: {
          userId: owner.id,
          title: `${data.priority === "CRITICAL" ? "Critical" : "High"} priority issue`,
          body: `You were assigned "${data.title}".`
        }
      });
    }
    return created;
  });
  await audit({ actorId: actor.id, action: "issue.create", entity: "Issue", entityId: issue.id, metadata: { priority: issue.priority } });
  return issue;
}

export async function updateIssue(actor, id, input) {
  const data = issuePatchSchema.parse(input);
  const existing = await prisma.issue.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Issue not found.");
  if (!canEditIssue(actor, existing)) throw new HttpError(403, "You cannot update this issue.");

  const manager = canManageIssueCategory(actor.role, existing.category);
  if (!manager) {
    const allowed = ["status", "resolution", "reopenReason"];
    const attempted = Object.keys(data);
    if (attempted.some((key) => !allowed.includes(key))) {
      throw new HttpError(403, "Owners can update status and the resolution note.");
    }
  }
  if (data.category && !canManageIssueCategory(actor.role, data.category)) {
    throw new HttpError(403, "You cannot move the issue into that category.");
  }
  if (data.ownerId) await assertOwner(data.ownerId);

  const nextStatus = data.status || existing.status;
  if (nextStatus === "RESOLVED" && !(data.resolution || existing.resolution)) {
    throw new HttpError(400, "Describe what changed before resolving the issue.");
  }
  if (nextStatus === "REOPENED" && !(data.reopenReason || existing.reopenReason)) {
    throw new HttpError(400, "Add a reason for reopening the issue.");
  }

  const issue = await prisma.issue.update({
    where: { id },
    data: {
      title: manager ? data.title : undefined,
      description: manager ? data.description : undefined,
      category: manager ? data.category : undefined,
      priority: manager ? data.priority : undefined,
      ownerId: manager ? data.ownerId : undefined,
      dueDate: manager && data.dueDate ? new Date(data.dueDate) : undefined,
      status: data.status,
      resolution: data.resolution === undefined ? undefined : data.resolution,
      reopenReason: data.reopenReason === undefined ? undefined : data.reopenReason,
      resolvedAt: nextStatus === "RESOLVED" ? existing.resolvedAt || new Date() : nextStatus === "REOPENED" ? null : undefined
    },
    include: issueInclude
  });

  await prisma.issueHistory.create({
    data: {
      issueId: id,
      actorId: actor.id,
      action: data.status && data.status !== existing.status ? "status" : "updated",
      fromStatus: existing.status,
      toStatus: issue.status,
      note: data.reopenReason || data.resolution || null
    }
  });

  if (data.ownerId && data.ownerId !== existing.ownerId && ["HIGH", "CRITICAL"].includes(issue.priority)) {
    await prisma.notification.create({
      data: {
        userId: data.ownerId,
        title: "Issue assigned to you",
        body: `"${issue.title}" is now yours.`
      }
    });
  }

  await audit({ actorId: actor.id, action: "issue.update", entity: "Issue", entityId: id, metadata: { status: issue.status } });
  return issue;
}
