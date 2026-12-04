import { apiUser, readJson } from "@/lib/api";
import { handleError } from "@/lib/http";
import { createGroup, listGroups } from "@/server/groups";

export async function GET() {
  try {
    const user = await apiUser();
    return Response.json(await listGroups(user));
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request) {
  try {
    const user = await apiUser();
    return Response.json(await createGroup(user, await readJson(request)), { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
