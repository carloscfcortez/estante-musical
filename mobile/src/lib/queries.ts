import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { Me, OrchestraDetail, OrchestraSummary, WorksPage } from "./types";

export const useMe = () => useQuery({ queryKey: ["me"], queryFn: () => api.get("me").json<Me>() });

export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { name?: string; instrument?: string | null }) => api.patch("me", { json: b }).json<Me>(),
    onSuccess: (me) => { qc.setQueryData(["me"], me); qc.invalidateQueries({ queryKey: ["scores"] }); },
  });
}

export const useOrchestras = () =>
  useQuery({ queryKey: ["orchestras"], queryFn: () => api.get("orquestras").json<OrchestraSummary[]>() });

export const useOrchestra = (id: string) =>
  useQuery({ queryKey: ["orchestra", id], queryFn: () => api.get(`orquestras/${id}`).json<OrchestraDetail>() });

// Lista paginada (20 obras por página), carregada conforme a rolagem.
export const useScores = (id: string, q: string) =>
  useInfiniteQuery({
    queryKey: ["scores", id, q],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      api.get(`orquestras/${id}/partituras`, { searchParams: q ? { q, page: pageParam } : { page: pageParam } }).json<WorksPage>(),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    placeholderData: (prev) => prev,
  });

export function useCreateOrchestra() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { name: string; description?: string }) => api.post("orquestras", { json: b }).json<{ id: string }>(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestras"] }),
  });
}

export function useJoinOrchestra() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => api.post("orquestras/entrar", { json: { code } }).json<{ id: string }>(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestras"] }),
  });
}

export function useAddScore(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (fd: FormData) => api.post(`orquestras/${orchestraId}/partituras`, { body: fd }).json<{ id: string }>(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["scores", orchestraId] }),
  });
}

export function useUpdateOrchestra(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { name?: string; description?: string | null }) => api.patch(`orquestras/${id}`, { json: b }).json(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["orchestra", id] }); qc.invalidateQueries({ queryKey: ["orchestras"] }); },
  });
}

export function useAddMember(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (email: string) => api.post(`orquestras/${id}/membros`, { json: { email } }).json<{ status: "adicionado" | "convidado" }>(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["orchestra", id] }); qc.invalidateQueries({ queryKey: ["orchestras"] }); },
  });
}

export function useRemoveMember(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => api.delete(`orquestras/${id}/membros/${userId}`).json(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["orchestra", id] }); qc.invalidateQueries({ queryKey: ["orchestras"] }); },
  });
}

export function useCancelInvite(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (email: string) => api.delete(`orquestras/${id}/convites`, { searchParams: { email } }).json(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestra", id] }),
  });
}

export function useLeaveOrchestra(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete(`orquestras/${id}`).json(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestras"] }),
  });
}
