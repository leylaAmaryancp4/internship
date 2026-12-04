import { apiUser, readJson } from "@/lib/api";
import { handleError } from "@/lib/http";
import { createUser, listUsers } from "@/server/users";

export async function GET() {
  try {
    const user = await apiUser();
    return Response.json(await listUsers(user));
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request) {
  try {
    const user = await apiUser();
    return Response.json(await createUser(user, await readJson(request)), { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
