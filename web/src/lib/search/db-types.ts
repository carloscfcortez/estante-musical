/** Mesma assinatura do `sql` exportado por src/lib/db.ts (node-postgres). */
export type Sql = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;
