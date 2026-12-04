import { prisma } from "../lib/db.js";
import { HttpError } from "../lib/http.js";
import { canManageSurveys, isStaff } from "../lib/rbac.js";
import { assertPublishable } from "../lib/survey-rules.js";
import { schedulePatchSchema, surveyWriteSchema } from "../lib/validators.js";
import { audit } from "./audit.js";
import { runScheduledWork } from "./scheduler.js";

const cardInclude = {
  targets: { include: { group: { select: { id: true, name: true } } } },
  _count: { select: { questions: true, invitations: true, responses: true } }
};

function assertManager(actor) {
  if (!canManageSurveys(actor.role)) throw new HttpError(403, "You cannot change surveys.");
}

function questionData(question, index) {
  return {
    order: index,
    type: question.type,
    prompt: question.prompt,
    required: question.required,
    allowComment: question.type === "TEXT" ? false : question.allowComment,
    minRating: question.minRating,
    maxRating: question.maxRating,
    options: question.type === "YES_NO" ? ["Yes", "No"] : question.options,
    category: question.category || null,
    comparableKey: question.comparableKey || null
  };
}

export async function listSurveys(actor) {
  await runScheduledWork();
  if (actor.role === "STUDENT") {
    const rows = await prisma.survey.findMany({
      where: {
        invitations: { some: { userId: actor.id } },
        status: { in: ["SCHEDULED", "ACTIVE", "CLOSED"] }
      },
      include: {
        invitations: { where: { userId: actor.id }, select: { status: true, submittedAt: true } },
        _count: { select: { questions: true } }
      },
      orderBy: [{ status: "asc" }, { endsAt: "asc" }]
    });
    return rows.map((survey) => ({
      id: survey.id,
      title: survey.title,
      description: survey.description,
      status: survey.status,
      anonymity: survey.anonymity,
      startsAt: survey.startsAt,
      endsAt: survey.endsAt,
      questionCount: survey._count.questions,
      myStatus: survey.invitations[0]?.status || "NOT_STARTED",
      submittedAt: survey.invitations[0]?.submittedAt || null
    }));
  }

  if (!isStaff(actor.role)) throw new HttpError(403, "You cannot view surveys.");
  const rows = await prisma.survey.findMany({
    include: cardInclude,
    orderBy: { updatedAt: "desc" }
  });
  return rows.map(toStaffCard);
}

function toStaffCard(survey) {
  const submitted = undefined;
  return {
    id: survey.id,
    title: survey.title,
    description: survey.description,
    status: survey.status,
    anonymity: survey.anonymity,
    startsAt: survey.startsAt,
    endsAt: survey.endsAt,
    questionCount: survey._count.questions,
    eligible: survey._count.invitations,
    responses: survey._count.responses,
    groups: survey.targets.map((target) => target.group.name),
    submitted
  };
}

async function loadSurvey(id) {
  const survey = await prisma.survey.findUnique({
    where: { id },
    include: {
      questions: { orderBy: { order: "asc" } },
      targets: { include: { group: true } },
      createdBy: { select: { id: true, name: true } }
    }
  });
  if (!survey) throw new HttpError(404, "Survey not found.");
  return survey;
}

export async function getSurvey(actor, id) {
  await runScheduledWork();
  const survey = await loadSurvey(id);
  if (actor.role === "STUDENT") {
    const invitation = await prisma.surveyInvitation.findUnique({
      where: { surveyId_userId: { surveyId: id, userId: actor.id } }
    });
    if (!invitation || !["ACTIVE", "SCHEDULED", "CLOSED"].includes(survey.status)) {
      throw new HttpError(404, "Survey not found.");
    }
    return {
      id: survey.id,
      title: survey.title,
      description: survey.description,
      status: survey.status,
      anonymity: survey.anonymity,
      startsAt: survey.startsAt,
      endsAt: survey.endsAt,
      questions: survey.questions,
      myStatus: invitation.status,
      draftAnswers: invitation.draftAnswers || null
    };
  }
  if (!isStaff(actor.role)) throw new HttpError(403, "You cannot view this survey.");
  const [eligible, submitted, inProgress] = await Promise.all([
    prisma.surveyInvitation.count({ where: { surveyId: id } }),
    prisma.surveyInvitation.count({ where: { surveyId: id, status: "SUBMITTED" } }),
    prisma.surveyInvitation.count({ where: { surveyId: id, status: "IN_PROGRESS" } })
  ]);
  return {
    ...survey,
    participation: {
      eligible,
      submitted,
      inProgress,
      notStarted: eligible - submitted - inProgress,
      rate: eligible ? Math.round((submitted / eligible) * 1000) / 10 : 0
    }
  };
}

export async function createSurvey(actor, input) {
  assertManager(actor);
  const data = surveyWriteSchema.parse(input);
  if (data.anonymity === "ANONYMOUS") data.allowResubmit = false;
  const survey = await prisma.survey.create({
    data: {
      title: data.title,
      description: data.description || null,
      anonymity: data.anonymity,
      allowResubmit: data.allowResubmit,
      startsAt: data.startsAt ? new Date(data.startsAt) : null,
      endsAt: data.endsAt ? new Date(data.endsAt) : null,
      reminderOffsetsHours: data.reminderOffsetsHours,
      minSampleSize: data.minSampleSize,
      createdById: actor.id,
      questions: { create: data.questions.map(questionData) },
      targets: { create: data.groupIds.map((groupId) => ({ groupId })) }
    }
  });
  await audit({ actorId: actor.id, action: "survey.create", entity: "Survey", entityId: survey.id, metadata: { status: "DRAFT" } });
  return { id: survey.id };
}

export async function updateSurvey(actor, id, input) {
  assertManager(actor);
  const existing = await loadSurvey(id);
  if (existing.status === "DRAFT") {
    const data = surveyWriteSchema.parse(input);
    if (data.anonymity === "ANONYMOUS") data.allowResubmit = false;
    await prisma.$transaction(async (tx) => {
      await tx.surveyQuestion.deleteMany({ where: { surveyId: id } });
      await tx.surveyTarget.deleteMany({ where: { surveyId: id } });
      await tx.survey.update({
        where: { id },
        data: {
          title: data.title,
          description: data.description || null,
          anonymity: data.anonymity,
          allowResubmit: data.allowResubmit,
          startsAt: data.startsAt ? new Date(data.startsAt) : null,
          endsAt: data.endsAt ? new Date(data.endsAt) : null,
          reminderOffsetsHours: data.reminderOffsetsHours,
          minSampleSize: data.minSampleSize,
          questions: { create: data.questions.map(questionData) },
          targets: { create: data.groupIds.map((groupId) => ({ groupId })) }
        }
      });
    });
  } else if (["SCHEDULED", "ACTIVE"].includes(existing.status)) {
    const data = schedulePatchSchema.parse(input);
    if (data.endsAt && existing.startsAt && new Date(data.endsAt) <= existing.startsAt) {
      throw new HttpError(400, "The end time must be after the start time.");
    }
    if (data.endsAt && new Date(data.endsAt) <= new Date()) {
      throw new HttpError(400, "The end time must be in the future.");
    }
    await prisma.survey.update({
      where: { id },
      data: {
        description: data.description === undefined ? undefined : data.description,
        endsAt: data.endsAt ? new Date(data.endsAt) : undefined,
        reminderOffsetsHours: data.reminderOffsetsHours
      }
    });
  } else {
    throw new HttpError(400, "This survey can no longer be edited.");
  }
  await audit({ actorId: actor.id, action: "survey.update", entity: "Survey", entityId: id, metadata: { status: existing.status } });
  return { id };
}

async function inviteGroupMembers(surveyId, groupIds) {
  const members = await prisma.groupMember.findMany({
    where: { groupId: { in: groupIds }, user: { active: true, role: "STUDENT" } },
    select: { userId: true }
  });
  const userIds = [...new Set(members.map((member) => member.userId))];
  if (!userIds.length) throw new HttpError(400, "The selected groups have no active students.");
  await prisma.surveyInvitation.createMany({
    data: userIds.map((userId) => ({ surveyId, userId })),
    skipDuplicates: true
  });
  return userIds.length;
}

export async function publishSurvey(actor, id) {
  assertManager(actor);
  const survey = await loadSurvey(id);
  if (!["DRAFT", "SCHEDULED"].includes(survey.status)) throw new HttpError(400, "Only a draft can be published.");
  const errors = assertPublishable({
    ...survey,
    groupIds: survey.targets.map((target) => target.groupId)
  });
  if (errors.length) throw new HttpError(400, "This survey is not ready to publish.", errors);
  const now = new Date();
  const startsAt = survey.startsAt || now;
  const status = startsAt > now ? "SCHEDULED" : "ACTIVE";
  await prisma.survey.update({
    where: { id },
    data: { status, startsAt, publishedAt: now }
  });
  const invited = await inviteGroupMembers(id, survey.targets.map((target) => target.groupId));
  if (status === "ACTIVE") await runScheduledWork();
  await audit({
    actorId: actor.id,
    action: "survey.publish",
    entity: "Survey",
    entityId: id,
    metadata: { status, invited }
  });
  return { id, status, invited };
}

export async function closeSurvey(actor, id) {
  assertManager(actor);
  const survey = await prisma.survey.findUnique({ where: { id } });
  if (!survey) throw new HttpError(404, "Survey not found.");
  if (!["ACTIVE", "SCHEDULED"].includes(survey.status)) throw new HttpError(400, "This survey is not open.");
  await prisma.survey.update({
    where: { id },
    data: { status: "CLOSED", closedAt: new Date() }
  });
  await audit({ actorId: actor.id, action: "survey.close", entity: "Survey", entityId: id });
  return { id, status: "CLOSED" };
}

export async function cancelSurvey(actor, id) {
  assertManager(actor);
  const survey = await prisma.survey.findUnique({ where: { id } });
  if (!survey) throw new HttpError(404, "Survey not found.");
  if (survey.status === "CANCELLED") return { id, status: "CANCELLED" };
  await prisma.survey.update({ where: { id }, data: { status: "CANCELLED", closedAt: new Date() } });
  await audit({ actorId: actor.id, action: "survey.cancel", entity: "Survey", entityId: id });
  return { id, status: "CANCELLED" };
}

export async function reopenSurvey(actor, id, endsAt) {
  assertManager(actor);
  const survey = await prisma.survey.findUnique({ where: { id } });
  if (!survey) throw new HttpError(404, "Survey not found.");
  if (survey.status !== "CLOSED") throw new HttpError(400, "Only a closed survey can be reopened.");
  if (!endsAt || new Date(endsAt) <= new Date()) throw new HttpError(400, "Choose an end time in the future.");
  await prisma.survey.update({
    where: { id },
    data: { status: "ACTIVE", endsAt: new Date(endsAt), closedAt: null }
  });
  await audit({ actorId: actor.id, action: "survey.reopen", entity: "Survey", entityId: id });
  return { id, status: "ACTIVE" };
}

export async function getParticipation(actor, id) {
  if (!isStaff(actor.role)) throw new HttpError(403, "You cannot view participation.");
  const survey = await prisma.survey.findUnique({ where: { id } });
  if (!survey) throw new HttpError(404, "Survey not found.");
  const invitations = await prisma.surveyInvitation.findMany({
    where: { surveyId: id },
    select: {
      status: true,
      submittedAt: true,
      user: { select: { name: true, email: true } }
    }
  });
  const submitted = invitations.filter((item) => item.status === "SUBMITTED").length;
  const summary = {
    anonymity: survey.anonymity,
    eligible: invitations.length,
    submitted,
    inProgress: invitations.filter((item) => item.status === "IN_PROGRESS").length,
    notStarted: invitations.filter((item) => item.status === "NOT_STARTED").length,
    rate: invitations.length ? Math.round((submitted / invitations.length) * 1000) / 10 : 0
  };
  if (survey.anonymity === "IDENTIFIED") {
    summary.people = invitations.map((item) => ({
      name: item.user.name,
      email: item.user.email,
      status: item.status,
      submittedAt: item.submittedAt
    }));
  }
  return summary;
}
