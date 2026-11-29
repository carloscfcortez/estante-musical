export type Me = { id: string; email: string; name: string | null; image: string | null; instrument: string | null };
export type OrchestraSummary = { id: string; name: string; description: string | null; role: string; members: number; scores: number };
export type Member = { id: string; name: string | null; email: string; image: string | null; instrument: string | null; role: string };
export type OrchestraDetail = { id: string; name: string; description: string | null; invite_code: string; role: string; members: Member[] };
export type ScoreItem = {
  id: string; title: string; composer: string | null; category: string; instrument: string | null;
  tags: string | null; source_type: "pdf" | "site" | "drive"; source_url: string | null; recommended?: number;
};
export type ScoreDetail = ScoreItem & { orchestra_id: string; file_name: string | null; embed_url: string | null; can_delete: boolean };
