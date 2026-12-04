import { apiUser, readJson } from "@/lib/api";
import { handleError } from "@/lib/http";
import { createSurvey, listSurveys } from "@/server/surveys";

export async function GET() {
  try {
    const user = await apiUser();
    return Response.json(await listSurveys(user));
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request) {
  try {
    const user = await apiUser();
    return Response.json(await createSurvey(user, await readJson(request)), { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
