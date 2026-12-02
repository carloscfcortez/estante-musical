import { NextResponse } from "next/server";
import { route, HttpError } from "@/lib/api";
import { deleteAccount } from "@/lib/account";
import { deleteFirebaseUser, SESSION_COOKIE } from "@/lib/auth";
import { one } from "@/lib/db";

// Deletes the signed-in user's account (web session or app Bearer token) and their Firebase
// Authentication user. See lib/account.ts.
export const DELETE = route(async (_req, _ctx, user) => {
  const who = await one<{ email: string; firebase_uid: string | null }>("SELECT email, firebase_uid FROM users WHERE id = $1", [user.id]);
  const r = await deleteAccount(user.id);
  if (!r.ok && r.reason === "ownsOrchestras") throw new HttpError(409, "accountOwnsOrchestras", { names: r.orchestras.join(", ") });
  if (!r.ok) throw new HttpError(401, "loginRequired");
  if (who) await deleteFirebaseUser(who.firebase_uid, who.email);
  const res = NextResponse.json(r);
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
});
