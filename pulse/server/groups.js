import { prisma } from "../lib/db.js";
import { HttpError } from "../lib/http.js";
import { canManagePeople, isStaff } from "../lib/rbac.js";
import { groupCreateSchema, groupPatchSchema } from "../lib/validators.js";
import { audit } from "./audit.js";

export async function listGroups(actor) {
  if (!isStaff(actor.role) && actor.role !== "ADMIN") {
    if (actor.role !== "STUDENT" && !isStaff(actor.role)) throw new HttpError(403, "You cannot view groups.");
  }
  if (actor.role === "STUDENT") throw new HttpError(403, "You cannot view groups.");
  return prisma.group.findMany({
    where: actor.role === "ADMIN" ? {} : { archived: false },
    include: {
      members: { include: { user: { select: { id: true, name: true, email: true, role: true, active: true } } } },
      lecturers: { include: { lecturer: { include: { user: { select: { id: true, name: true } } } } } }
    },
    orderBy: { name: "asc" }
  });
}

export async function createGroup(actor, input) {
  if (!canManagePeople(actor.role)) throw new HttpError(403, "Only an administrator can create groups.");
  const data = groupCreateSchema.parse(input);
  try {
    const group = await prisma.group.create({
      data: { name: data.name, description: data.description || null }
    });
    await audit({ actorId: actor.id, action: "group.create", entity: "Group", entityId: group.id, metadata: { name: group.name } });
    return group;
  } catch (error) {
    if (error.code === "P2002") throw new HttpError(409, "A group with that name already exists.");
    throw error;
  }
}

export async function updateGroup(actor, groupId, input) {
  if (!canManagePeople(actor.role)) throw new HttpError(403, "Only an administrator can edit groups.");
  const data = groupPatchSchema.parse(input);
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) throw new HttpError(404, "Group not found.");

  await prisma.$transaction(async (tx) => {
    await tx.group.update({
      where: { id: groupId },
      data: {
        name: data.name,
        description: data.description,
        archived: data.archived
      }
    });
    if (data.addUserId) {
      const user = await tx.user.findUnique({ where: { id: data.addUserId } });
      if (!user || user.role !== "STUDENT") throw new HttpError(400, "Only students can be added to a group.");
      const existing = await tx.groupMember.findUnique({
        where: { groupId_userId: { groupId, userId: data.addUserId } }
      });
      if (!existing) await tx.groupMember.create({ data: { groupId, userId: data.addUserId } });
    }
    if (data.removeUserId) {
      await tx.groupMember.deleteMany({ where: { groupId, userId: data.removeUserId } });
    }
    if (data.addLecturer) {
      const staff = await tx.user.findUnique({ where: { id: data.addLecturer.userId } });
      if (!staff || staff.role === "STUDENT") throw new HttpError(400, "Choose a staff member as the lecturer.");
      const lecturer = await tx.lecturer.upsert({
        where: { userId: staff.id },
        update: {},
        create: { userId: staff.id, title: staff.role }
      });
      await tx.lecturerGroup.upsert({
        where: { lecturerId_groupId: { lecturerId: lecturer.id, groupId } },
        update: { courseName: data.addLecturer.courseName },
        create: { lecturerId: lecturer.id, groupId, courseName: data.addLecturer.courseName }
      });
    }
    if (data.removeLecturerId) {
      await tx.lecturerGroup.deleteMany({ where: { groupId, lecturerId: data.removeLecturerId } });
    }
  });

  await audit({ actorId: actor.id, action: "group.update", entity: "Group", entityId: groupId });
  return prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: { include: { user: { select: { id: true, name: true, email: true, role: true } } } },
      lecturers: { include: { lecturer: { include: { user: { select: { id: true, name: true } } } } } }
    }
  });
}
