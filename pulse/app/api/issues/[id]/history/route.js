import { apiUser } from "@/lib/api";
import { handleError } from "@/lib/http";
import { getIssue } from "@/server/issues";

export async function GET(_request, { params }) {
  try {
    const { id } = await params;
    const user = await apiUser();
    const issue = await getIssue(user, id);
    return Response.json(issue.history);
  } catch (error) {
    return handleError(error);
  }
}
