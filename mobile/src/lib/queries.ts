import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { Collection, Me, OrchestraDetail, OrchestraSummary, ScoreDetail, WorksPage, Home } from "./types";

export const useMe = () => useQuery({ queryKey: ["me"], queryFn: () => api.get("me").json<Me>() });

export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { name?: string; instrument?: string | null }) => api.patch("me", { json: b }).json<Me>(),
    onSuccess: (me) => { qc.setQueryData(["me"], me); qc.invalidateQueries({ queryKey: ["scores"] }); },
  });
}

// Deletes the signed-in account (DELETE /api/account). The caller signs out afterwards.
export function useDeleteAccount() {
  return useMutation({ mutationFn: () => api.delete("account").json<{ ok: true; deletedOrchestras: number }>() });
}

export const useOrchestras = () =>
  useQuery({ queryKey: ["orchestras"], queryFn: () => api.get("orchestras").json<OrchestraSummary[]>() });

export const useOrchestra = (id: string) =>
  useQuery({ queryKey: ["orchestra", id], queryFn: () => api.get(`orchestras/${id}`).json<OrchestraDetail>() });

// Lista paginada (20 obras por página), carregada conforme a rolagem.
export const useScores = (id: string, q: string, instrument = "", favorites = false, collection = "") =>
  useInfiniteQuery({
    queryKey: ["scores", id, q, instrument, favorites, collection],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      api.get(`orchestras/${id}/scores`, {
        searchParams: { page: pageParam, ...(q ? { q } : {}), ...(instrument ? { instrument } : {}), ...(favorites ? { favorites: "1" } : {}), ...(collection ? { collection } : {}) },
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["scores", orchestraId] });
      // the score count on the home screen and the orchestra's plan usage change too
      qc.invalidateQueries({ queryKey: ["orchestras"] });
      qc.invalidateQueries({ queryKey: ["orchestra", orchestraId] });
    },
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

// Detalhe de uma partitura (usado para saber se é favorita).
// Abrir a partitura conta como "aberta recentemente": a tela inicial é marcada para recarregar.
export function useScore(id: string) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: ["score", id],
    queryFn: async () => {
      const r = await api.get(`scores/${id}`).json<ScoreDetail>();
      qc.invalidateQueries({ queryKey: ["home"] });
      return r;
    },
  });
}

// Favoritar / desfavoritar (atualiza a lista e a tela da partitura).
export function useToggleFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, favorite }: { id: string; favorite: boolean }) =>
      (favorite ? api.put(`scores/${id}/favorite`) : api.delete(`scores/${id}/favorite`)).json<{ favorite: boolean }>(),
    onSuccess: (_r, { id }) => {
      qc.invalidateQueries({ queryKey: ["home"] });
      qc.invalidateQueries({ queryKey: ["score", id] });
      qc.invalidateQueries({ queryKey: ["scores"] });
      qc.invalidateQueries({ queryKey: ["home"] }); // recent/favorite cards show the title and instrument
    },
  });
}

// ---- Edição de partitura ----
export function useUpdateScore() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...b }: { id: string } & Record<string, string>) => api.patch(`scores/${id}`, { json: b }).json(),
    onSuccess: (_r, { id }) => {
      qc.invalidateQueries({ queryKey: ["score", id] });
      qc.invalidateQueries({ queryKey: ["scores"] });
    },
  });
}

// ---- Coleções (da orquestra e pessoais) ----
export const useCollections = (orchestraId: string) =>
  useQuery({
    queryKey: ["collections", orchestraId],
    queryFn: () => api.get(`orchestras/${orchestraId}/collections`).json<Collection[]>(),
    enabled: !!orchestraId,
  });

export function useCreateCollection(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { name: string; shared: boolean }) => api.post(`orchestras/${orchestraId}/collections`, { json: b }).json<{ id: string }>(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["collections", orchestraId] }),
  });
}

export function useRenameCollection(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => api.patch(`collections/${id}`, { json: { name } }).json(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["collections", orchestraId] }),
  });
}

export function useDeleteCollection(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`collections/${id}`).json(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["collections", orchestraId] });
      qc.invalidateQueries({ queryKey: ["scores"] });
    },
  });
}

export function useToggleCollectionScore(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ collectionId, scoreId, inside }: { collectionId: string; scoreId: string; inside: boolean }) =>
      (inside ? api.put(`collections/${collectionId}/scores/${scoreId}`) : api.delete(`collections/${collectionId}/scores/${scoreId}`)).json(),
    onSuccess: (_r, { scoreId, collectionId }) => {
      qc.invalidateQueries({ queryKey: ["score", scoreId] });
      qc.invalidateQueries({ queryKey: ["collectionScores", collectionId] });
      qc.invalidateQueries({ queryKey: ["collections", orchestraId] });
      qc.invalidateQueries({ queryKey: ["scores"] });
    },
  });
}

// IDs das partituras de uma coleção (para o seletor marcar as que já estão nela).
export const useCollectionScoreIds = (collectionId: string) =>
  useQuery({
    queryKey: ["collectionScores", collectionId],
    queryFn: () => api.get(`collections/${collectionId}/scores`).json<{ score_ids: string[] }>(),
    enabled: !!collectionId,
  });

// Coloca várias partituras na coleção de uma vez.
export function useAddScoresToCollection(orchestraId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ collectionId, scoreIds }: { collectionId: string; scoreIds: string[] }) =>
      api.post(`collections/${collectionId}/scores`, { json: { scoreIds } }).json<{ added: number }>(),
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
      api.delete(`collections/${collectionId}/scores`, { json: { scoreIds } }).json<{ removed: number }>(),
    onSuccess: (_r, { collectionId }) => {
      qc.invalidateQueries({ queryKey: ["collectionScores", collectionId] });
      qc.invalidateQueries({ queryKey: ["collections", orchestraId] });
      qc.invalidateQueries({ queryKey: ["scores"] });
      qc.invalidateQueries({ queryKey: ["score"] });
    },
  });
}

// Tela inicial: recentes, favoritas e coleções do usuário.
export const useHome = () => useQuery({ queryKey: ["home"], queryFn: () => api.get("me/home").json<Home>() });
