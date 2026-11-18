import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { publicUser, setSessionCookie, signSession } from "@/lib/auth";
import { readJson } from "@/lib/api";
import { handleError, HttpError } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validators";

export async function POST(request) {
  try {
    const ip = request.headers.get("x-forwarded-for") || "local";
    if (!rateLimit(`login:${ip}`, 10, 15 * 60 * 1000)) {
      throw new HttpError(429, "Too many sign-in attempts. Wait a few minutes.");
    }
    const data = loginSchema.parse(await readJson(request));
    const user = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } });
    const match = user ? await bcrypt.compare(data.password, user.passwordHash) : false;
    if (!user || !match) throw new HttpError(401, "Email or password is incorrect.");
    if (!user.active) throw new HttpError(403, "This account is deactivated.");
    await setSessionCookie(await signSession(user));
    return Response.json({ user: publicUser(user) });
  } catch (error) {
    return handleError(error);
  }
}
