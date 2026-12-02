export type SourceType = "pdf" | "image" | "text" | "site" | "drive";
export type Me = { id: string; email: string; name: string | null; image: string | null; instrument: string | null };
export type OrchestraSummary = { id: string; name: string; description: string | null; role: string; members: number; scores: number };
export type Member = { id: string; name: string | null; email: string; image: string | null; instrument: string | null; role: string };
export type Permissions = Record<"manageOrchestra" | "manageMembers" | "manageScores" | "manageSources" | "deleteOrchestra" | "transferOwnership", boolean>;
export type Invite = { email: string; created_at: string };
export type OrchestraDetail = {
  id: string; name: string; description: string | null; invite_code: string; created_by: string; role: string;
  permissions: Permissions; members: Member[]; invites: Invite[]; plan?: PlanInfo; billing?: boolean;
};
export type PlanInfo = {
  plan: "free" | "pro"; source: "default" | "grandfathered" | "manual" | "stripe";
  limits: { maxOwnedOrchestras: number; maxMembers: number; maxStorageBytes: number };
  usage: { members: number; invites: number; storageBytes: number; pdfs: number };
};
export type ScoreItem = {
  id: string; title: string; composer: string | null; category: string; instrument: string | null;
  tags: string | null; source_type: SourceType; source_url: string | null; favorite?: boolean; recommended?: boolean | number;
};

export type Part = ScoreItem & { instrument_key: string | null; part: string | null; snippet: string };
export type WorkItem = {
  work_key: string; title: string; hymn_number: number | null; composer: string | null;
  category: string | null; recommended: Part | null; favorite?: boolean; parts: Part[];
};
export type WorksPage = { works: WorkItem[]; total: number; page: number; pageSize: number; hasMore: boolean; fuzzy: boolean };

export type Collection = { id: string; orchestra_id: string; name: string; shared: boolean; score_count: number; can_edit: boolean };
export type ScoreDetail = { id: string; orchestra_id: string; title: string; composer: string | null; category: string; instrument: string | null; instrument_key?: string | null; part?: string | null; tags: string | null; source_type: SourceType; source_url: string | null; source_id: number | null; hymn_number: number | null; favorite: boolean; can_edit: boolean; can_delete: boolean; collection_ids: string[];
  page_count: number; content_html: string | null };

// Tela inicial (GET /api/me/home)
export type HomeScore = {
  id: string; title: string; hymn_number: number | null; instrument: string | null; instrument_key?: string | null; part?: string | null; source_type: SourceType;
  orchestra_id: string; orchestra_name: string; at: string;
};
export type HomeCollection = { id: string; name: string; shared: boolean; orchestra_id: string; orchestra_name: string; score_count: number };
export type Home = { recent: HomeScore[]; favorites: HomeScore[]; collections: HomeCollection[] };
