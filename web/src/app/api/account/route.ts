import { route, json, HttpError } from "@/lib/api";
import { deleteAccount } from "@/lib/account";

// Deletes the signed-in user's account (web session or mobile Bearer token). See lib/account.ts.
export const DELETE = route(async (_req, _ctx, user) => {
  const r = await deleteAccount(user.id);
  if (!r.ok && r.reason === "ownsOrchestras") throw new HttpError(409, "accountOwnsOrchestras", { names: r.orchestras.join(", ") });
  if (!r.ok) throw new HttpError(401, "loginRequired");
  return json(r);
});
