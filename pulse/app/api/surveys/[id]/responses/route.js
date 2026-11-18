import { apiUser, readJson } from "@/lib/api";
import { handleError } from "@/lib/http";
import { submitResponse } from "@/server/responses";

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const user = await apiUser();
    return Response.json(await submitResponse(user, id, await readJson(request)), { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
