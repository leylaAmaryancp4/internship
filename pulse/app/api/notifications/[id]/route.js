import { apiUser } from "@/lib/api";
import { handleError } from "@/lib/http";
import { markNotificationRead } from "@/server/notifications";

export async function PATCH(_request, { params }) {
  try {
    const { id } = await params;
    const user = await apiUser();
    return Response.json(await markNotificationRead(user, id));
  } catch (error) {
    return handleError(error);
  }
}
