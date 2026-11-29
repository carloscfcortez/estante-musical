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
    const r = await verifyGoogleIdToken(body.idToken);
    if (!r.ok) {
      // Só o fim do client ID vai para o app: basta para comparar com o Google Cloud.
      const params = r.reason === "googleAudience" ? { clientId: `…${r.aud.replace(".apps.googleusercontent.com", "").slice(-6)}` } : undefined;
      return apiError(r.reason === "googleUnreachable" ? 502 : 401, r.reason, params, req);
    }
    userId = await upsertUser(r.email, r.name, r.picture);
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
