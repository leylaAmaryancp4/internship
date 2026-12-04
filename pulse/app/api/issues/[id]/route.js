import { apiUser, readJson } from "@/lib/api";
import { handleError } from "@/lib/http";
import { getIssue, updateIssue } from "@/server/issues";

export async function GET(_request, { params }) {
  try {
    const { id } = await params;
    const user = await apiUser();
    return Response.json(await getIssue(user, id));
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const user = await apiUser();
    return Response.json(await updateIssue(user, id, await readJson(request)));
  } catch (error) {
    return handleError(error);
  }
}
