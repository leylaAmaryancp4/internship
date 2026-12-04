import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password || password.length < 12) {
    throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters before seeding.");
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.role !== "ADMIN") {
      throw new Error("ADMIN_EMAIL belongs to a non-administrator account.");
    }
    console.log("Bootstrap administrator already exists; no changes made.");
    return;
  }

  const administrator = await prisma.user.findFirst({
    where: { role: "ADMIN" },
    select: { id: true }
  });
  if (administrator) {
    console.log("An administrator already exists; no bootstrap account created.");
    return;
  }

  await prisma.user.create({
    data: {
      email,
      name: process.env.ADMIN_NAME?.trim() || "Pulse Administrator",
      passwordHash: await bcrypt.hash(password, 10),
      role: "ADMIN"
    }
  });
  console.log(`Created bootstrap administrator ${email}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
