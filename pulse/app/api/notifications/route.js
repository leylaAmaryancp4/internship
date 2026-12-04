import { apiUser } from "@/lib/api";
import { handleError } from "@/lib/http";
import { listNotifications } from "@/server/notifications";

export async function GET() {
  try {
    const user = await apiUser();
    return Response.json(await listNotifications(user));
  } catch (error) {
    return handleError(error);
  }
}
