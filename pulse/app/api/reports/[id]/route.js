import { apiUser } from "@/lib/api";
import { handleError } from "@/lib/http";
import { getSurveyReport } from "@/server/reports";

export async function GET(_request, { params }) {
  try {
    const { id } = await params;
    const user = await apiUser();
    return Response.json(await getSurveyReport(user, id));
  } catch (error) {
    return handleError(error);
  }
}
