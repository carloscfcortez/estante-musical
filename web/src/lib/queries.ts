"use client";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http } from "./http";
import type { Me, OrchestraDetail, OrchestraSummary, ScoreDetail, WorksPage } from "./types";

export const useMe = () => useQuery({ queryKey: ["me"], queryFn: () => http.get("me").json<Me>() });

export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { name?: string; instrument?: string | null }) => http.patch("me", { json: b }).json<Me>(),
    onSuccess: (me) => { qc.setQueryData(["me"], me); qc.invalidateQueries({ queryKey: ["scores"] }); },
  });
}

export const useOrchestras = () =>
  useQuery({ queryKey: ["orchestras"], queryFn: () => http.get("orquestras").json<OrchestraSummary[]>() });

export const useOrchestra = (id: string) =>
  useQuery({ queryKey: ["orchestra", id], queryFn: () => http.get(`orquestras/${id}`).json<OrchestraDetail>() });

// Lista paginada (20 obras por página); a próxima página só é buscada quando pedida.
export const useScores = (id: string, params: { q: string; categoria: string; fonte: string }) =>
  useInfiniteQuery({
    queryKey: ["scores", id, params],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      http.get(`orquestras/${id}/partituras`, {
        searchParams: { ...Object.fromEntries(Object.entries(params).filter(([, v]) => v)), page: pageParam },
      }).json<WorksPage>(),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    placeholderData: (prev) => prev,
  });

export const useScore = (id: string) =>
  useQuery({ queryKey: ["score", id], queryFn: () => http.get(`partituras/${id}`).json<ScoreDetail>() });

export function useCreateOrchestra() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { name: string; description?: string }) => http.post("orquestras", { json: b }).json<{ id: string }>(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestras"] }),
  });
}

export function useJoinOrchestra() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => http.post("orquestras/entrar", { json: { code } }).json<{ id: string }>(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestras"] }),
  });
}

export function useNewInviteCode(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => http.post(`orquestras/${id}/codigo`).json<{ invite_code: string }>(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestra", id] }),
  });
}

export function useAddScore(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (fd: FormData) => http.post(`orquestras/${orchestraId}/partituras`, { body: fd }).json<{ id: string }>(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["scores", orchestraId] }); qc.invalidateQueries({ queryKey: ["orchestras"] }); },
  });
}

export function useDeleteScore(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => http.delete(`partituras/${id}`).json(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["scores", orchestraId] }),
  });
}
