import { apiUser, readJson } from "@/lib/api";
import { handleError } from "@/lib/http";
import { reopenSurvey } from "@/server/surveys";

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const user = await apiUser();
    const body = await readJson(request);
    return Response.json(await reopenSurvey(user, id, body.endsAt));
  } catch (error) {
    return handleError(error);
  }
}
