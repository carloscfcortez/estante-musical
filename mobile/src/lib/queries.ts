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
  useQuery({ queryKey: ["orchestras"], queryFn: () => api.get("orchestras").json<OrchestraSummary[]>() });

export const useOrchestra = (id: string) =>
  useQuery({ queryKey: ["orchestra", id], queryFn: () => api.get(`orchestras/${id}`).json<OrchestraDetail>() });

// Lista paginada (20 obras por página), carregada conforme a rolagem.
export const useScores = (id: string, q: string, instrument = "") =>
  useInfiniteQuery({
    queryKey: ["scores", id, q, instrument],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      api.get(`orchestras/${id}/scores`, {
        searchParams: { page: pageParam, ...(q ? { q } : {}), ...(instrument ? { instrument } : {}) },
      }).json<WorksPage>(),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    placeholderData: (prev) => prev,
  });

export function useCreateOrchestra() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { name: string; description?: string }) => api.post("orchestras", { json: b }).json<{ id: string }>(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestras"] }),
  });
}

export function useJoinOrchestra() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => api.post("orchestras/join", { json: { code } }).json<{ id: string }>(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestras"] }),
  });
}

export function useAddScore(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (fd: FormData) => api.post(`orchestras/${orchestraId}/scores`, { body: fd, timeout: 120_000 }).json<{ id: string }>(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["scores", orchestraId] }),
  });
}

export function useUpdateOrchestra(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { name?: string; description?: string | null }) => api.patch(`orchestras/${id}`, { json: b }).json(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["orchestra", id] }); qc.invalidateQueries({ queryKey: ["orchestras"] }); },
  });
}

export function useAddMember(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (email: string) => api.post(`orchestras/${id}/members`, { json: { email } }).json<{ status: "added" | "invited" }>(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["orchestra", id] }); qc.invalidateQueries({ queryKey: ["orchestras"] }); },
  });
}

export function useRemoveMember(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => api.delete(`orchestras/${id}/members/${userId}`).json(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["orchestra", id] }); qc.invalidateQueries({ queryKey: ["orchestras"] }); },
  });
}

export function useCancelInvite(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (email: string) => api.delete(`orchestras/${id}/invites`, { searchParams: { email } }).json(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestra", id] }),
  });
}

export function useLeaveOrchestra(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post(`orchestras/${id}/leave`).json(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestras"] }),
  });
}

export function useSetMemberRole(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { userId: string; role: string }) => api.patch(`orchestras/${id}/members/${b.userId}`, { json: { role: b.role } }).json(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestra", id] }),
  });
}

export function useTransferOwnership(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => api.post(`orchestras/${id}/transfer`, { json: { userId } }).json(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["orchestra", id] }); qc.invalidateQueries({ queryKey: ["orchestras"] }); },
  });
}

export function useDeleteOrchestra(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete(`orchestras/${id}`).json(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestras"] }),
  });
}
