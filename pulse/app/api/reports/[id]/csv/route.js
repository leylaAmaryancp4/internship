import { apiUser } from "@/lib/api";
import { handleError } from "@/lib/http";
import { surveyCsv } from "@/server/reports";

export async function GET(_request, { params }) {
  try {
    const { id } = await params;
    const user = await apiUser();
    const file = await surveyCsv(user, id);
    return new Response(file.csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${file.filename}"`
      }
    });
  } catch (error) {
    return handleError(error);
  }
}
