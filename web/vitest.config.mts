import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Os testes da busca usam um Postgres real (TEST_DATABASE_URL) e recriam tabelas:
// rodar os arquivos em sequência evita que um apague os dados do outro.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { environment: "node", fileParallelism: false },
});
