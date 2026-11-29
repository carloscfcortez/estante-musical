import { NextResponse } from "next/server";
import { runScheduledSyncs } from "@/lib/search/jobs";
import { apiError } from "@/lib/api";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Auto indexador para hospedagem serverless: um cron chama esta rota
 * (ex.: Vercel Cron, com CRON_SECRET definido, envia "Authorization: Bearer <CRON_SECRET>").
 * Reindexa as fontes vencidas, uma por chamada, para caber no tempo limite.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return apiError(401, "unauthorized", undefined, req);
  }
  const results = await runScheduledSyncs(1);
  return NextResponse.json({ ok: true, results });
}
