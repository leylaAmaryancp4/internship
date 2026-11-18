import { apiUser } from "@/lib/api";
import { handleError } from "@/lib/http";
import { getAnalysis } from "@/server/analysis";

export async function GET(_request, { params }) {
  try {
    const { id } = await params;
    const user = await apiUser();
    return Response.json(await getAnalysis(user, id));
  } catch (error) {
    return handleError(error);
  }
}
