import { prisma } from "../lib/db.js";
import { sendEmail } from "./mail.js";

function stageDue(survey, stage, now) {
  if (stage === "initial") return true;
  const hours = Number(stage.replace("offset-", ""));
  if (!survey.startsAt || Number.isNaN(hours)) return false;
  const dueAt = new Date(survey.startsAt).getTime() + hours * 60 * 60 * 1000;
  return now.getTime() >= dueAt;
}

async function deliverReminder(survey, invitation, stage) {
  const existing = await prisma.reminder.findUnique({
    where: {
      surveyId_userId_stage: {
        surveyId: survey.id,
        userId: invitation.userId,
        stage
      }
    }
  });
  if (existing?.status === "SENT") return "skipped";

  const user = invitation.user;
  const when = survey.endsAt ? new Date(survey.endsAt).toLocaleString() : "the deadline";
  const title = stage === "initial" ? `${survey.title} is open` : `Reminder: ${survey.title}`;
  const body = stage === "initial"
    ? `"${survey.title}" is ready for your response. It closes ${when}.`
    : `You have not submitted "${survey.title}" yet. It closes ${when}.`;

  const reminder = existing
    ? await prisma.reminder.update({
        where: { id: existing.id },
        data: { attempts: { increment: 1 }, status: "QUEUED", lastError: null }
      })
    : await prisma.reminder.create({
        data: {
          surveyId: survey.id,
          userId: invitation.userId,
          stage,
          attempts: 1,
          status: "QUEUED"
        }
      });

  try {
    await prisma.notification.create({
      data: { userId: invitation.userId, title, body }
    });
    if (user?.email) {
      const email = await sendEmail({ to: user.email, subject: title, text: body });
      if (!email.delivered && email.reason !== "smtp_not_configured") {
        throw new Error(email.reason || "Email was not delivered.");
      }
    }
    await prisma.reminder.update({
      where: { id: reminder.id },
      data: { status: "SENT", sentAt: new Date(), lastError: null }
    });
    return "sent";
  } catch (error) {
    await prisma.reminder.update({
      where: { id: reminder.id },
      data: { status: "FAILED", lastError: error.message?.slice(0, 300) || "Delivery failed" }
    });
    return "failed";
  }
}

export async function runScheduledWork(now = new Date()) {
  const result = { activated: 0, closed: 0, reminders: 0, failed: 0 };

  const toOpen = await prisma.survey.findMany({
    where: { status: "SCHEDULED", startsAt: { lte: now } }
  });
  for (const survey of toOpen) {
    await prisma.survey.update({
      where: { id: survey.id },
      data: { status: "ACTIVE", startsAt: survey.startsAt || now }
    });
    result.activated += 1;
  }

  const toClose = await prisma.survey.updateMany({
    where: { status: "ACTIVE", endsAt: { lte: now } },
    data: { status: "CLOSED", closedAt: now }
  });
  result.closed = toClose.count;

  const active = await prisma.survey.findMany({
    where: { status: "ACTIVE" },
    include: {
      invitations: {
        where: { status: { not: "SUBMITTED" } },
        include: { user: { select: { id: true, email: true, active: true } } }
      }
    }
  });

  for (const survey of active) {
    const stages = ["initial", ...survey.reminderOffsetsHours.map((hours) => `offset-${hours}`)];
    for (const invitation of survey.invitations) {
      if (!invitation.user?.active) continue;
      for (const stage of stages) {
        if (!stageDue(survey, stage, now)) continue;
        const outcome = await deliverReminder(survey, invitation, stage);
        if (outcome === "sent") result.reminders += 1;
        if (outcome === "failed") result.failed += 1;
      }
    }
  }

  return result;
}
