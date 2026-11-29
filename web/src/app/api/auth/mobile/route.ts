import { checkPassword, devLoginEnabled, issueMobileToken, upsertUser, verifyGoogleIdToken } from "@/lib/auth";
import { apiError, json, logRequest } from "@/lib/api";

// Login do app mobile: recebe o id_token do Google OU e-mail e senha, e devolve um token Bearer da API.
export async function POST(req: Request) {
  const t0 = Date.now();
  const res = await login(req);
  logRequest(req, res.status, t0);
  return res;
}

async function login(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    idToken?: string; email?: string; password?: string; devEmail?: string;
  };
  let userId: string | null = null;
  if (body.idToken) {
    const info = await verifyGoogleIdToken(body.idToken);
    if (!info?.email) return apiError(401, "googleLoginRejected", undefined, req);
    userId = await upsertUser(info.email, info.name, info.picture);
  } else if (body.email && body.password) {
    const u = await checkPassword(body.email, body.password);
    if (!u) return apiError(401, "wrongCredentials", undefined, req);
    userId = u.id;
  } else if (body.devEmail && devLoginEnabled) {
    userId = await upsertUser(body.devEmail, body.devEmail.split("@")[0]);
  }
  if (!userId) {
    return apiError(401, body.devEmail ? "devLoginDisabled" : "loginMissingCredentials", undefined, req);
  }
  return json({ token: await issueMobileToken(userId) });
}
