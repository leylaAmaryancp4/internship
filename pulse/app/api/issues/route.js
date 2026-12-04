import { apiUser, readJson } from "@/lib/api";
import { handleError } from "@/lib/http";
import { createIssue, listIssues } from "@/server/issues";

export async function GET() {
  try {
    const user = await apiUser();
    return Response.json(await listIssues(user));
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request) {
  try {
    const user = await apiUser();
    return Response.json(await createIssue(user, await readJson(request)), { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
