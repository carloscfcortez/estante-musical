"use client";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http } from "./http";
import type { Collection, Me, OrchestraDetail, OrchestraSummary, ScoreDetail, WorksPage, Home } from "./types";

export const useMe = () => useQuery({ queryKey: ["me"], queryFn: () => http.get("me").json<Me>() });

export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { name?: string; instrument?: string | null }) => http.patch("me", { json: b }).json<Me>(),
    onSuccess: (me) => { qc.setQueryData(["me"], me); qc.invalidateQueries({ queryKey: ["scores"] }); },
  });
}

// Deletes the signed-in account (DELETE /api/account). The caller signs out afterwards.
export function useDeleteAccount() {
  return useMutation({ mutationFn: () => http.delete("account").json<{ ok: true; deletedOrchestras: number }>() });
}

export const useOrchestras = () =>
  useQuery({ queryKey: ["orchestras"], queryFn: () => http.get("orchestras").json<OrchestraSummary[]>() });

export const useOrchestra = (id: string) =>
  useQuery({ queryKey: ["orchestra", id], queryFn: () => http.get(`orchestras/${id}`).json<OrchestraDetail>() });

// Lista paginada (20 obras por página); a próxima página só é buscada quando pedida.
export const useScores = (id: string, params: { q: string; category: string; source: string; instrument: string; favorites?: string; collection?: string }) =>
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

// Abrir a partitura conta como "aberta recentemente": a tela inicial é marcada para recarregar.
export function useScore(id: string) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: ["score", id],
    queryFn: async () => {
      const r = await http.get(`scores/${id}`).json<ScoreDetail>();
      qc.invalidateQueries({ queryKey: ["home"] });
      return r;
    },
  });
}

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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["scores", orchestraId] }); qc.invalidateQueries({ queryKey: ["orchestras"] });
      qc.invalidateQueries({ queryKey: ["orchestra", orchestraId] }); // plan usage
    },
  });
}

export function useDeleteScore(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => http.delete(`scores/${id}`).json(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["scores", orchestraId] }); qc.invalidateQueries({ queryKey: ["orchestra", orchestraId] }); },
  });
}

// Favoritar / desfavoritar uma partitura (atualiza a tela da partitura e a lista).
export function useToggleFavorite(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, favorite }: { id: string; favorite: boolean }) =>
      (favorite ? http.put(`scores/${id}/favorite`) : http.delete(`scores/${id}/favorite`)).json<{ favorite: boolean }>(),
    onSuccess: (_r, { id }) => {
      qc.invalidateQueries({ queryKey: ["home"] });
      qc.invalidateQueries({ queryKey: ["score", id] });
      qc.invalidateQueries({ queryKey: ["scores", orchestraId] });
      qc.invalidateQueries({ queryKey: ["home"] }); // recent/favorite cards show the title and instrument
    },
  });
}

// ---- Edição de partitura ----
export type ScoreEdit = { title?: string; composer?: string; category?: string; instrument?: string; tags?: string; hymn_number?: string; source_url?: string; content?: string };
export function useUpdateScore(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...b }: ScoreEdit & { id: string }) => http.patch(`scores/${id}`, { json: b }).json(),
    onSuccess: (_r, { id }) => {
      qc.invalidateQueries({ queryKey: ["score", id] });
      qc.invalidateQueries({ queryKey: ["scores", orchestraId] });
    },
  });
}

// ---- Coleções (da orquestra e pessoais) ----
export const useCollections = (orchestraId: string) =>
  useQuery({
    queryKey: ["collections", orchestraId],
    queryFn: () => http.get(`orchestras/${orchestraId}/collections`).json<Collection[]>(),
    enabled: !!orchestraId,
  });

export function useCreateCollection(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { name: string; shared: boolean }) => http.post(`orchestras/${orchestraId}/collections`, { json: b }).json<{ id: string }>(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["collections", orchestraId] }),
  });
}

export function useRenameCollection(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => http.patch(`collections/${id}`, { json: { name } }).json(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["collections", orchestraId] }),
  });
}

export function useDeleteCollection(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => http.delete(`collections/${id}`).json(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["collections", orchestraId] });
      qc.invalidateQueries({ queryKey: ["scores", orchestraId] });
    },
  });
}

export function useToggleCollectionScore(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ collectionId, scoreId, inside }: { collectionId: string; scoreId: string; inside: boolean }) =>
      (inside ? http.put(`collections/${collectionId}/scores/${scoreId}`) : http.delete(`collections/${collectionId}/scores/${scoreId}`)).json(),
    onSuccess: (_r, { scoreId, collectionId }) => {
      qc.invalidateQueries({ queryKey: ["score", scoreId] });
      qc.invalidateQueries({ queryKey: ["collectionScores", collectionId] });
      qc.invalidateQueries({ queryKey: ["collections", orchestraId] });
      qc.invalidateQueries({ queryKey: ["scores", orchestraId] });
    },
  });
}

// IDs das partituras de uma coleção (para o seletor marcar as que já estão nela).
export const useCollectionScoreIds = (collectionId: string) =>
  useQuery({
    queryKey: ["collectionScores", collectionId],
    queryFn: () => http.get(`collections/${collectionId}/scores`).json<{ score_ids: string[] }>(),
    enabled: !!collectionId,
  });

// Coloca várias partituras na coleção de uma vez.
export function useAddScoresToCollection(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ collectionId, scoreIds }: { collectionId: string; scoreIds: string[] }) =>
      http.post(`collections/${collectionId}/scores`, { json: { scoreIds } }).json<{ added: number }>(),
    onSuccess: (_r, { collectionId }) => {
      qc.invalidateQueries({ queryKey: ["collectionScores", collectionId] });
      qc.invalidateQueries({ queryKey: ["collections", orchestraId] });
      qc.invalidateQueries({ queryKey: ["scores"] });
    },
  });
}

// Tira várias partituras da coleção de uma vez (ex.: todas as partes de um hino).
export function useRemoveScoresFromCollection(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ collectionId, scoreIds }: { collectionId: string; scoreIds: string[] }) =>
      http.delete(`collections/${collectionId}/scores`, { json: { scoreIds } }).json<{ removed: number }>(),
    onSuccess: (_r, { collectionId }) => {
      qc.invalidateQueries({ queryKey: ["collectionScores", collectionId] });
      qc.invalidateQueries({ queryKey: ["collections", orchestraId] });
      qc.invalidateQueries({ queryKey: ["scores"] });
      qc.invalidateQueries({ queryKey: ["score"] });
    },
  });
}

// Tela inicial: recentes, favoritas e coleções do usuário.
export const useHome = () => useQuery({ queryKey: ["home"], queryFn: () => http.get("me/home").json<Home>() });

// Stripe checkout / customer portal for the Pro plan. Returns the URL to open.
export const useBilling = (orchestraId: string) =>
  useMutation({
    mutationFn: (action: "checkout" | "portal") =>
      http.post(`orchestras/${orchestraId}/billing`, { json: { action } }).json<{ url: string }>(),
  });
