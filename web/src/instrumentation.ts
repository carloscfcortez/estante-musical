/**
 * Next.js chama register() uma vez quando o servidor sobe.
 * Liga o auto indexador de fontes (reindexa sites/pastas do Drive a cada N horas).
 * Desligue com AUTO_INDEX=off. Na Vercel (serverless) ele não roda: use /api/cron/sync.
 *
 * Importante: o código de servidor (pg, fs) fica em instrumentation-node.ts e só é
 * importado dentro do `if (NEXT_RUNTIME === "nodejs")`. Assim o Next não tenta
 * empacotá-lo para o runtime edge (erro "Can't resolve 'fs'").
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./instrumentation-node");
  }
}
