// Só roda no runtime Node.js (importado por instrumentation.ts).
import { startScheduler } from "./lib/search/jobs";

if (process.env.AUTO_INDEX !== "off" && !process.env.VERCEL && process.env.DATABASE_URL) {
  startScheduler();
}
