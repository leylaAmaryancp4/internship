import { prisma } from "../lib/db.js";
import { analyzeComments } from "../lib/analyze-comments.js";
import { HttpError } from "../lib/http.js";
import { canReviewAnalysis, isStaff } from "../lib/rbac.js";
import { redactText } from "../lib/redact.js";
import { themePatchSchema } from "../lib/validators.js";
import { audit } from "./audit.js";

async function providerAnalysis(comments) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "You group student comments. Return JSON only: {summary, confidence, suggestedActions: string[], themes: [{label, description, sentiment, confidence, commentIds: string[]}]}. Sentiment is POSITIVE, NEUTRAL, NEGATIVE, or MIXED. Every commentIds entry must be an id from the input. Do not invent comments or themes that have no supporting ids."
        },
        { role: "user", content: JSON.stringify({ comments }) }
      ]
    })
  });
  if (!response.ok) throw new Error(`The analysis provider returned ${response.status}.`);
  const payload = await response.json();
  const text = payload.choices?.[0]?.message?.content || "{}";
  const parsed = JSON.parse(text);
  const allowed = new Set(comments.map((comment) => comment.id));
  const themes = (parsed.themes || [])
    .map((theme) => {
      const commentIds = [...new Set((theme.commentIds || []).filter((id) => allowed.has(id)))];
      return {
        label: String(theme.label || "").slice(0, 80),
        description: String(theme.description || "").slice(0, 500),
        sentiment: ["POSITIVE", "NEUTRAL", "NEGATIVE", "MIXED"].includes(theme.sentiment) ? theme.sentiment : "NEUTRAL",
        confidence: String(theme.confidence || "unknown"),
        commentIds,
        commentCount: commentIds.length,
        excerpts: commentIds
          .slice(0, 2)
          .map((id) => comments.find((comment) => comment.id === id)?.text || "")
          .filter(Boolean)
      };
    })
    .filter((theme) => theme.label && theme.commentIds.length > 0);

  return {
    provider: "openai",
    model,
    summary: String(parsed.summary || "The provider returned no summary."),
    confidence: String(parsed.confidence || "unspecified"),
    suggestedActions: Array.isArray(parsed.suggestedActions) ? parsed.suggestedActions.map(String).slice(0, 8) : [],
    themes
  };
}

function commentText(answer) {
  return [answer.textValue, answer.comment].filter(Boolean).join("\n");
}

export async function analyzeSurvey(actor, surveyId) {
  if (!canReviewAnalysis(actor.role)) throw new HttpError(403, "You cannot run analysis.");
  const survey = await prisma.survey.findUnique({
    where: { id: surveyId },
    include: {
      responses: { include: { answers: true } }
    }
  });
  if (!survey) throw new HttpError(404, "Survey not found.");
  if (!["ACTIVE", "CLOSED"].includes(survey.status)) {
    throw new HttpError(400, "Publish the survey before analyzing it.");
  }

  const names = (await prisma.user.findMany({ select: { name: true } })).map((user) => user.name);
  const comments = survey.responses
    .flatMap((response) => response.answers)
    .map((answer) => ({ id: answer.id, text: commentText(answer) }))
    .filter((comment) => comment.text.trim());
  const safeComments = comments.map((comment) => ({
    id: comment.id,
    text: redactText(comment.text, names)
  }));
  const local = analyzeComments(safeComments);
  let result = local;
  let provider = "local-lexicon";
  let model = "keyword-groups";
  if (process.env.OPENAI_API_KEY) {
    try {
      const remote = await providerAnalysis(safeComments);
      if (remote?.themes) {
        result = remote;
        provider = remote.provider;
        model = remote.model;
      }
    } catch (error) {
      console.error("AI provider failed; stored the local review instead.");
    }
  }
  const excerptById = new Map(
    safeComments.map((comment) => [comment.id, comment.text.replace(/\s+/g, " ").trim().slice(0, 180)])
  );

  const version = (await prisma.aIAnalysis.count({ where: { surveyId } })) + 1;
  const analysis = await prisma.$transaction(async (tx) => {
    for (const [answerId, sentiment] of Object.entries(local.sentimentsByCommentId || {})) {
      if (sentiment) {
        await tx.answer.update({ where: { id: answerId }, data: { sentiment } });
      }
    }
    return tx.aIAnalysis.create({
      data: {
        surveyId,
        version,
        provider,
        model,
        summary: result.summary,
        suggestedActions: result.suggestedActions || [],
        confidence: result.confidence || "unspecified",
        themes: {
          create: (result.themes || []).map((theme) => ({
            surveyId,
            label: theme.label,
            description: theme.description,
            sentiment: theme.sentiment,
            commentCount: theme.commentIds.length,
            confidence: theme.confidence || null,
            comments: {
              create: theme.commentIds.map((answerId) => ({
                answerId,
                excerpt: excerptById.get(answerId) || ""
              }))
            }
          }))
        }
      },
      include: { themes: { include: { comments: true } } }
    });
  });

  await audit({
    actorId: actor.id,
    action: "survey.analyze",
    entity: "AIAnalysis",
    entityId: analysis.id,
    metadata: { surveyId, version, provider }
  });
  return getAnalysis(actor, surveyId);
}

export async function getAnalysis(actor, surveyId) {
  if (!isStaff(actor.role)) throw new HttpError(403, "You cannot view analysis.");
  const analyses = await prisma.aIAnalysis.findMany({
    where: { surveyId },
    orderBy: { version: "desc" },
    include: {
      themes: {
        include: { comments: { select: { id: true, answerId: true, excerpt: true } } },
        orderBy: { commentCount: "desc" }
      }
    }
  });
  return {
    versions: analyses.map((item) => ({
      id: item.id,
      version: item.version,
      provider: item.provider,
      model: item.model,
      createdAt: item.createdAt
    })),
    latest: analyses[0]
      ? {
          id: analyses[0].id,
          version: analyses[0].version,
          provider: analyses[0].provider,
          model: analyses[0].model,
          summary: analyses[0].summary,
          confidence: analyses[0].confidence,
          suggestedActions: analyses[0].suggestedActions,
          createdAt: analyses[0].createdAt,
          themes: analyses[0].themes.map((theme) => ({
            id: theme.id,
            label: theme.label,
            description: theme.description,
            sentiment: theme.sentiment,
            commentCount: theme.commentCount,
            status: theme.status,
            confidence: theme.confidence,
            excerpts: theme.comments.map((comment) => ({
              id: comment.id,
              answerId: comment.answerId,
              excerpt: comment.excerpt
            }))
          }))
        }
      : null
  };
}

async function recount(tx, themeId) {
  const count = await tx.themeComment.count({ where: { themeId } });
  await tx.feedbackTheme.update({ where: { id: themeId }, data: { commentCount: count } });
}

export async function updateTheme(actor, themeId, input) {
  if (!canReviewAnalysis(actor.role)) throw new HttpError(403, "You cannot edit themes.");
  const data = themePatchSchema.parse(input);
  const theme = await prisma.feedbackTheme.findUnique({
    where: { id: themeId },
    include: { comments: true }
  });
  if (!theme) throw new HttpError(404, "Theme not found.");

  if (data.action === "rename") {
    if (!data.label) throw new HttpError(400, "Add a label.");
    await prisma.feedbackTheme.update({
      where: { id: themeId },
      data: { label: data.label, description: data.description || theme.description }
    });
  }

  if (data.action === "approve") {
    await prisma.feedbackTheme.update({ where: { id: themeId }, data: { status: "APPROVED" } });
  }

  if (data.action === "dismiss") {
    await prisma.feedbackTheme.update({ where: { id: themeId }, data: { status: "DISMISSED" } });
  }

  if (data.action === "merge") {
    if (!data.intoThemeId || data.intoThemeId === themeId) throw new HttpError(400, "Choose a different theme to merge into.");
    const target = await prisma.feedbackTheme.findUnique({ where: { id: data.intoThemeId } });
    if (!target || target.analysisId !== theme.analysisId) throw new HttpError(400, "Themes must be from the same analysis.");
    await prisma.$transaction(async (tx) => {
      for (const comment of theme.comments) {
        const exists = await tx.themeComment.findUnique({
          where: { themeId_answerId: { themeId: target.id, answerId: comment.answerId } }
        });
        if (!exists) {
          await tx.themeComment.create({
            data: { themeId: target.id, answerId: comment.answerId, excerpt: comment.excerpt }
          });
        }
      }
      await tx.themeComment.deleteMany({ where: { themeId } });
      await tx.feedbackTheme.update({
        where: { id: themeId },
        data: { status: "MERGED", mergedIntoId: target.id, commentCount: 0 }
      });
      await recount(tx, target.id);
    });
  }

  if (data.action === "split") {
    if (!data.label || !data.commentIds?.length) throw new HttpError(400, "Choose comments and a name for the new theme.");
    const moving = theme.comments.filter((comment) => data.commentIds.includes(comment.answerId) || data.commentIds.includes(comment.id));
    if (!moving.length || moving.length === theme.comments.length) {
      throw new HttpError(400, "Leave at least one comment on the original theme.");
    }
    await prisma.$transaction(async (tx) => {
      await tx.feedbackTheme.create({
        data: {
          analysisId: theme.analysisId,
          surveyId: theme.surveyId,
          label: data.label,
          description: data.description || `Split from "${theme.label}".`,
          sentiment: theme.sentiment,
          commentCount: moving.length,
          confidence: "low",
          status: "SUGGESTED",
          comments: {
            create: moving.map((comment) => ({ answerId: comment.answerId, excerpt: comment.excerpt }))
          }
        }
      });
      await tx.themeComment.deleteMany({ where: { id: { in: moving.map((comment) => comment.id) } } });
      await recount(tx, theme.id);
    });
  }

  await audit({ actorId: actor.id, action: `theme.${data.action}`, entity: "FeedbackTheme", entityId: themeId });
  return { id: themeId };
}
