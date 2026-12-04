import { prisma } from "../lib/db.js";
import { HttpError } from "../lib/http.js";
import { isStaff } from "../lib/rbac.js";
import { groupBreakdownAllowed } from "../lib/privacy.js";
import { responseRate, scoreQuestion } from "../lib/scoring.js";
import { toCsv } from "../lib/format.js";

export async function getSurveyReport(actor, surveyId) {
  if (!isStaff(actor.role)) throw new HttpError(403, "You cannot view reports.");
  const survey = await prisma.survey.findUnique({
    where: { id: surveyId },
    include: {
      questions: { orderBy: { order: "asc" } },
      targets: {
        include: {
          group: {
            include: {
              lecturers: { include: { lecturer: { include: { user: { select: { name: true } } } } } }
            }
          }
        }
      },
      invitations: { select: { status: true, userId: true } },
      responses: { include: { answers: true } },
      analyses: {
        orderBy: { version: "desc" },
        take: 1,
        include: { themes: { where: { status: "APPROVED" }, include: { comments: { select: { excerpt: true } } } } }
      }
    }
  });
  if (!survey) throw new HttpError(404, "Survey not found.");

  const members = await prisma.groupMember.findMany({
    where: { groupId: { in: survey.targets.map((target) => target.groupId) }, userId: { in: survey.invitations.map((item) => item.userId) } },
    select: { groupId: true, userId: true }
  });
  const eligibleCounts = survey.targets.map((target) => members.filter((member) => member.groupId === target.groupId).length);
  const allowGroups = groupBreakdownAllowed(eligibleCounts, survey.minSampleSize);
  const submitted = survey.invitations.filter((item) => item.status === "SUBMITTED").length;

  const scores = survey.questions.map((question) => {
    const answers = survey.responses.flatMap((response) => response.answers).filter((answer) => answer.questionId === question.id);
    return { ...scoreQuestion(question, answers), comparableKey: question.comparableKey };
  });

  const groups = allowGroups
    ? survey.targets.map((target) => {
        const tagged = survey.responses.filter((response) => response.groupId === target.groupId);
        return {
          id: target.groupId,
          name: target.group.name,
          eligible: members.filter((member) => member.groupId === target.groupId).length,
          responses: tagged.length,
          scores: survey.questions.map((question) => scoreQuestion(
            question,
            tagged.flatMap((response) => response.answers).filter((answer) => answer.questionId === question.id)
          ))
        };
      })
    : [];

  const lecturers = allowGroups
    ? survey.targets.flatMap((target) => target.group.lecturers.map((link) => ({
        name: link.lecturer.user.name,
        courseName: link.courseName,
        groupName: target.group.name
      }))).sort((a, b) => a.name.localeCompare(b.name))
    : [];

  const comments = survey.responses.flatMap((response) => response.answers)
    .filter((answer) => answer.textValue || answer.comment)
    .map((answer) => ({
      question: survey.questions.find((question) => question.id === answer.questionId)?.prompt || "Comment",
      text: answer.textValue || answer.comment,
      sentiment: answer.sentiment
    }));

  return {
    id: survey.id,
    title: survey.title,
    description: survey.description,
    status: survey.status,
    anonymity: survey.anonymity,
    startsAt: survey.startsAt,
    endsAt: survey.endsAt,
    minSampleSize: survey.minSampleSize,
    eligible: survey.invitations.length,
    submitted,
    responseRate: responseRate(submitted, survey.invitations.length),
    scores,
    groups,
    groupsHidden: !allowGroups,
    groupsHiddenReason: allowGroups
      ? null
      : `Group and lecturer figures stay combined because every targeted group must have at least ${survey.minSampleSize} eligible students. A smaller group could otherwise be identified by subtracting it from the total.`,
    lecturers,
    themes: (survey.analyses[0]?.themes || []).map((theme) => ({
      label: theme.label,
      description: theme.description,
      sentiment: theme.sentiment,
      commentCount: theme.commentCount,
      excerpts: theme.comments.slice(0, 2).map((comment) => comment.excerpt)
    })),
    summary: survey.analyses[0]?.summary || null,
    comments
  };
}

export async function surveyCsv(actor, surveyId) {
  const report = await getSurveyReport(actor, surveyId);
  const rows = [["Question", "Type", "Answer", "Comment", "Sentiment"]];
  const survey = await prisma.survey.findUnique({
    where: { id: surveyId },
    include: { questions: true, responses: { include: { answers: true } } }
  });
  for (const response of survey.responses) {
    for (const answer of response.answers) {
      const question = survey.questions.find((item) => item.id === answer.questionId);
      const choiceText = answer.choiceValues.join("; ");
      const value = answer.ratingValue ?? (choiceText || answer.textValue || "");
      rows.push([
        question?.prompt || "",
        question?.type || "",
        question?.type === "TEXT" ? answer.textValue || "" : value,
        answer.comment || "",
        answer.sentiment || ""
      ]);
    }
  }
  return { filename: `${report.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.csv`, csv: toCsv(rows) };
}
