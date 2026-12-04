import { apiUser } from "@/lib/api";
import { handleError } from "@/lib/http";
import { analyzeSurvey } from "@/server/analysis";

export async function POST(_request, { params }) {
  try {
    const { id } = await params;
    const user = await apiUser();
    return Response.json(await analyzeSurvey(user, id));
  } catch (error) {
    return handleError(error);
  }
}
