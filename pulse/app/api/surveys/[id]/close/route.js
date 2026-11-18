import { apiUser } from "@/lib/api";
import { handleError } from "@/lib/http";
import { closeSurvey } from "@/server/surveys";

export async function POST(_request, { params }) {
  try {
    const { id } = await params;
    const user = await apiUser();
    return Response.json(await closeSurvey(user, id));
  } catch (error) {
    return handleError(error);
  }
}
