import { devLoginEnabled, issueMobileToken, upsertUser, verifyGoogleIdToken } from "@/lib/auth";
import { json } from "@/lib/api";

// Login do app mobile: recebe o id_token do Google e devolve um token Bearer da API.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { idToken?: string; devEmail?: string };
  let userId: string | null = null;
  if (body.idToken) {
    const info = await verifyGoogleIdToken(body.idToken);
    if (info?.email) userId = await upsertUser(info.email, info.name, info.picture);
  } else if (body.devEmail && devLoginEnabled) {
    userId = await upsertUser(body.devEmail, body.devEmail.split("@")[0]);
  }
  if (!userId) return json({ error: "Login inválido." }, 401);
  return json({ token: await issueMobileToken(userId) });
}
