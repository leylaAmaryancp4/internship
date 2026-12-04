import { requireUser } from "./auth.js";
import { HttpError } from "./http.js";

export async function apiUser() {
  const user = await requireUser();
  if (!user) throw new HttpError(401, "Sign in to continue.");
  return user;
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "The request body must be JSON.");
  }
}
