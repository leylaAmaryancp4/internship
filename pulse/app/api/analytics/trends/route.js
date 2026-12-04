import { apiUser } from "@/lib/api";
import { handleError } from "@/lib/http";
import { compareSurveys } from "@/server/analytics";

export async function GET(request) {
  try {
    const user = await apiUser();
    const url = new URL(request.url);
    return Response.json(await compareSurveys(user, url.searchParams.get("previous"), url.searchParams.get("current")));
  } catch (error) {
    return handleError(error);
  }
}
