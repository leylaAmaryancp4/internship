import { requireUser } from "@/lib/auth";
import { handleError, HttpError } from "@/lib/http";
import { runScheduledWork } from "@/server/scheduler";

export async function POST(request) {
  try {
    const header = request.headers.get("authorization") || "";
    const cronOk = process.env.CRON_SECRET && header === `Bearer ${process.env.CRON_SECRET}`;
    if (!cronOk) {
      const user = await requireUser();
      if (!user || user.role !== "ADMIN") throw new HttpError(401, "Sign in to continue.");
    }
    return Response.json(await runScheduledWork());
  } catch (error) {
    return handleError(error);
  }
}
