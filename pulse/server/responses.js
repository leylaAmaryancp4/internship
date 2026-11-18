import { prisma } from "../lib/db.js";
import { HttpError } from "../lib/http.js";
import { safeGroupId } from "../lib/privacy.js";
import { validateAnswers } from "../lib/survey-rules.js";
import { responseSchema } from "../lib/validators.js";

async function loadOpenAssignment(userId, surveyId) {
  const survey = await prisma.survey.findUnique({
    where: { id: surveyId },
    include: { questions: { orderBy: { order: "asc" } }, targets: true }
  });
  if (!survey) throw new HttpError(404, "Survey not found.");
  const invitation = await prisma.surveyInvitation.findUnique({
    where: { surveyId_userId: { surveyId, userId } }
  });
  if (!invitation) throw new HttpError(403, "This survey is not assigned to you.");
  return { survey, invitation };
}

export async function saveDraft(actor, surveyId, input) {
  if (actor.role !== "STUDENT") throw new HttpError(403, "Only a student can save a draft.");
  const { survey, invitation } = await loadOpenAssignment(actor.id, surveyId);
  if (survey.status !== "ACTIVE") throw new HttpError(400, "This survey is not accepting answers.");
  if (invitation.status === "SUBMITTED") throw new HttpError(400, "You already submitted this survey.");
  const data = responseSchema.parse(input);
  await prisma.surveyInvitation.update({
    where: { id: invitation.id },
    data: { status: "IN_PROGRESS", draftAnswers: data.answers }
  });
  return { status: "IN_PROGRESS" };
}

export async function submitResponse(actor, surveyId, input) {
  if (actor.role !== "STUDENT") throw new HttpError(403, "Only a student can submit a survey.");
  const data = responseSchema.parse(input);
  const { survey, invitation } = await loadOpenAssignment(actor.id, surveyId);
  const now = new Date();
  if (survey.status !== "ACTIVE") throw new HttpError(400, "This survey is not accepting answers.");
  if (survey.startsAt && survey.startsAt > now) throw new HttpError(400, "This survey is not open yet.");
  if (survey.endsAt && survey.endsAt <= now) throw new HttpError(400, "This survey has closed.");
  if (invitation.status === "SUBMITTED" && !survey.allowResubmit) {
    throw new HttpError(409, "You already submitted this survey.");
  }
  const errors = validateAnswers(survey.questions, data.answers);
  if (errors.length) throw new HttpError(400, "Some answers need attention.", errors);

  const memberships = await prisma.groupMember.findMany({
    where: { userId: actor.id, groupId: { in: survey.targets.map((target) => target.groupId) } },
    select: { groupId: true }
  });
  const eligibleByGroup = {};
  if (memberships.length === 1) {
    eligibleByGroup[memberships[0].groupId] = await prisma.surveyInvitation.count({
      where: {
        surveyId,
        user: { memberships: { some: { groupId: memberships[0].groupId } } }
      }
    });
  }
  const groupId = safeGroupId(
    memberships.map((item) => item.groupId),
    eligibleByGroup,
    survey.minSampleSize
  );

  const answerRows = data.answers
    .filter((answer) => survey.questions.some((question) => question.id === answer.questionId))
    .map((answer) => ({
      questionId: answer.questionId,
      ratingValue: answer.ratingValue ?? null,
      textValue: answer.textValue?.trim() || null,
      choiceValues: answer.choiceValues || [],
      comment: answer.comment?.trim() || null
    }));

  await prisma.$transaction(async (tx) => {
    if (survey.anonymity === "IDENTIFIED" && survey.allowResubmit) {
      await tx.response.deleteMany({ where: { surveyId, userId: actor.id } });
    }

    const claimed = await tx.surveyInvitation.updateMany({
      where: survey.allowResubmit
        ? { id: invitation.id }
        : { id: invitation.id, status: { not: "SUBMITTED" } },
      data: { status: "SUBMITTED", submittedAt: now, draftAnswers: null }
    });
    if (claimed.count !== 1) throw new HttpError(409, "You already submitted this survey.");

    await tx.response.create({
      data: {
        surveyId,
        userId: survey.anonymity === "ANONYMOUS" ? null : actor.id,
        groupId,
        answers: { create: answerRows }
      }
    });
  });

  return { status: "SUBMITTED" };
}
