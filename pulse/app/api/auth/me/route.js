import { apiUser } from "@/lib/api";
import { publicUser } from "@/lib/auth";
import { handleError } from "@/lib/http";

export async function GET() {
  try {
    const user = await apiUser();
    return Response.json({ user: publicUser(user) });
  } catch (error) {
    return handleError(error);
  }
}
