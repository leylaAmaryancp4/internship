import { prisma } from "../lib/db.js";
import { HttpError } from "../lib/http.js";

export async function listNotifications(actor) {
  return prisma.notification.findMany({
    where: { userId: actor.id },
    orderBy: { createdAt: "desc" },
    take: 50
  });
}

export async function markNotificationRead(actor, id) {
  const note = await prisma.notification.findUnique({ where: { id } });
  if (!note || note.userId !== actor.id) throw new HttpError(404, "Notification not found.");
  return prisma.notification.update({ where: { id }, data: { readAt: new Date() } });
}
