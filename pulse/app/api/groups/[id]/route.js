import { apiUser, readJson } from "@/lib/api";
import { handleError } from "@/lib/http";
import { updateGroup } from "@/server/groups";

export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const user = await apiUser();
    return Response.json(await updateGroup(user, id, await readJson(request)));
  } catch (error) {
    return handleError(error);
  }
}
