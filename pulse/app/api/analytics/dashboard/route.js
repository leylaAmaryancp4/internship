import { apiUser } from "@/lib/api";
import { handleError } from "@/lib/http";
import { getDashboard } from "@/server/analytics";

export async function GET() {
  try {
    const user = await apiUser();
    return Response.json(await getDashboard(user));
  } catch (error) {
    return handleError(error);
  }
}
