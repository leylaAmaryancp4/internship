import { apiUser, readJson } from "@/lib/api";
import { handleError } from "@/lib/http";
import { getSurvey, updateSurvey } from "@/server/surveys";

export async function GET(_request, { params }) {
  try {
    const { id } = await params;
    const user = await apiUser();
    return Response.json(await getSurvey(user, id));
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const user = await apiUser();
    return Response.json(await updateSurvey(user, id, await readJson(request)));
  } catch (error) {
    return handleError(error);
  }
}
