import { prisma } from "../lib/db.js";

export async function audit({ actorId, action, entity, entityId, metadata }) {
  await prisma.auditLog.create({
    data: {
      actorId: actorId || null,
      action,
      entity,
      entityId,
      metadata: metadata || undefined
    }
  });
}
