/**
 * Hook compartilhado web (Next.js) e celular (Expo): React Query + ky.
 * Passe a instância ky do app (com prefixUrl da API e o Bearer no mobile).
 *
 *   const { data, isFetching } = useScoreSearch(api, { orchestraId, q });
 *   data?.works[0].recommended  // parte do instrumento do usuário
 */
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { KyInstance } from "ky";
import type { SearchResult } from "./search";

export type SearchQuery = {
  orchestraId: string; q?: string; category?: string; source?: string;
  sourceId?: number; instrument?: string; limit?: number; offset?: number;
};

export function useScoreSearch(api: KyInstance, query: SearchQuery, opts: { enabled?: boolean } = {}) {
  const searchParams = Object.fromEntries(
    Object.entries(query).filter(([, v]) => v !== undefined && v !== ""),
  ) as Record<string, string | number>;
  return useQuery({
    queryKey: ["search", searchParams],
    queryFn: ({ signal }) => api.get("api/search", { searchParams, signal }).json<SearchResult>(),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    enabled: opts.enabled ?? !!query.orchestraId,
  });
}
