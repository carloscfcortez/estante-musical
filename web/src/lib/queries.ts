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
  useQuery({ queryKey: ["orchestras"], queryFn: () => http.get("orchestras").json<OrchestraSummary[]>() });

export const useOrchestra = (id: string) =>
  useQuery({ queryKey: ["orchestra", id], queryFn: () => http.get(`orchestras/${id}`).json<OrchestraDetail>() });

// Lista paginada (20 obras por página); a próxima página só é buscada quando pedida.
export const useScores = (id: string, params: { q: string; category: string; source: string; instrument: string }) =>
  useInfiniteQuery({
    queryKey: ["scores", id, params],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      http.get(`orchestras/${id}/scores`, {
        searchParams: { ...Object.fromEntries(Object.entries(params).filter(([, v]) => v)), page: pageParam },
      }).json<WorksPage>(),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    placeholderData: (prev) => prev,
  });

export const useScore = (id: string) =>
  useQuery({ queryKey: ["score", id], queryFn: () => http.get(`scores/${id}`).json<ScoreDetail>() });

export function useCreateOrchestra() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { name: string; description?: string }) => http.post("orchestras", { json: b }).json<{ id: string }>(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestras"] }),
  });
}

export function useJoinOrchestra() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => http.post("orchestras/join", { json: { code } }).json<{ id: string }>(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestras"] }),
  });
}

export function useNewInviteCode(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => http.post(`orchestras/${id}/invite-code`).json<{ invite_code: string }>(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestra", id] }),
  });
}

export function useUpdateOrchestra(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { name?: string; description?: string | null }) => http.patch(`orchestras/${id}`, { json: b }).json(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["orchestra", id] }); qc.invalidateQueries({ queryKey: ["orchestras"] }); },
  });
}

export function useAddMember(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (email: string) => http.post(`orchestras/${id}/members`, { json: { email } }).json<{ status: "added" | "invited" }>(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["orchestra", id] }); qc.invalidateQueries({ queryKey: ["orchestras"] }); },
  });
}

export function useRemoveMember(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => http.delete(`orchestras/${id}/members/${userId}`).json(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["orchestra", id] }); qc.invalidateQueries({ queryKey: ["orchestras"] }); },
  });
}

export function useSetMemberRole(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { userId: string; role: string }) => http.patch(`orchestras/${id}/members/${b.userId}`, { json: { role: b.role } }).json(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestra", id] }),
  });
}

export function useTransferOwnership(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => http.post(`orchestras/${id}/transfer`, { json: { userId } }).json(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["orchestra", id] }); qc.invalidateQueries({ queryKey: ["orchestras"] }); },
  });
}

export function useLeaveOrchestra(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => http.post(`orchestras/${id}/leave`).json(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestras"] }),
  });
}

export function useDeleteOrchestra(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => http.delete(`orchestras/${id}`).json(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestras"] }),
  });
}

export function useCancelInvite(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (email: string) => http.delete(`orchestras/${id}/invites`, { searchParams: { email } }).json(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orchestra", id] }),
  });
}

export function useAddScore(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (fd: FormData) => http.post(`orchestras/${orchestraId}/scores`, { body: fd }).json<{ id: string }>(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["scores", orchestraId] }); qc.invalidateQueries({ queryKey: ["orchestras"] }); },
  });
}

export function useDeleteScore(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => http.delete(`scores/${id}`).json(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["scores", orchestraId] }),
  });
}
