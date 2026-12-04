import { apiUser } from "@/lib/api";
import { handleError } from "@/lib/http";
import { getParticipation } from "@/server/surveys";

export async function GET(_request, { params }) {
  try {
    const { id } = await params;
    const user = await apiUser();
    return Response.json(await getParticipation(user, id));
  } catch (error) {
    return handleError(error);
  }
}
