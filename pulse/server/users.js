import bcrypt from "bcryptjs";
import { prisma } from "../lib/db.js";
import { HttpError } from "../lib/http.js";
import { canManagePeople } from "../lib/rbac.js";
import { userCreateSchema, userPatchSchema } from "../lib/validators.js";
import { audit } from "./audit.js";

function assertAdmin(actor) {
  if (!canManagePeople(actor.role)) throw new HttpError(403, "Only an administrator can manage people.");
}

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  active: true,
  memberships: { select: { groupId: true, group: { select: { name: true } } } }
};

export async function listUsers(actor) {
  assertAdmin(actor);
  return prisma.user.findMany({
    select: userSelect,
    orderBy: [{ role: "asc" }, { name: "asc" }]
  });
}

export async function createUser(actor, input) {
  assertAdmin(actor);
  const data = userCreateSchema.parse(input);
  const passwordHash = await bcrypt.hash(data.password, 10);
  try {
    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase(),
        passwordHash,
        role: data.role,
        memberships: data.role === "STUDENT"
          ? { create: data.groupIds.map((groupId) => ({ groupId })) }
          : undefined
      },
      select: userSelect
    });
    await audit({
      actorId: actor.id,
      action: "user.create",
      entity: "User",
      entityId: user.id,
      metadata: { role: user.role }
    });
    return user;
  } catch (error) {
    if (error.code === "P2002") throw new HttpError(409, "That email is already in use.");
    throw error;
  }
}

export async function updateUser(actor, userId, input) {
  assertAdmin(actor);
  const data = userPatchSchema.parse(input);
  if (actor.id === userId && data.active === false) {
    throw new HttpError(400, "You cannot deactivate your own account.");
  }
  const passwordHash = data.password ? await bcrypt.hash(data.password, 10) : undefined;
  try {
    const user = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: userId },
        data: {
          name: data.name,
          role: data.role,
          active: data.active,
          passwordHash
        },
        select: userSelect
      });
      if (data.groupIds && updated.role === "STUDENT") {
        await tx.groupMember.deleteMany({ where: { userId } });
        if (data.groupIds.length) {
          await tx.groupMember.createMany({
            data: data.groupIds.map((groupId) => ({ groupId, userId }))
          });
        }
      }
      return tx.user.findUnique({ where: { id: userId }, select: userSelect });
    });
    await audit({
      actorId: actor.id,
      action: "user.update",
      entity: "User",
      entityId: userId,
      metadata: { role: data.role, active: data.active }
    });
    return user;
  } catch (error) {
    if (error.code === "P2025") throw new HttpError(404, "Person not found.");
    throw error;
  }
}
