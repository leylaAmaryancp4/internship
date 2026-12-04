import { apiUser, readJson } from "@/lib/api";
import { handleError } from "@/lib/http";
import { saveDraft } from "@/server/responses";

export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const user = await apiUser();
    return Response.json(await saveDraft(user, id, await readJson(request)));
  } catch (error) {
    return handleError(error);
  }
}
