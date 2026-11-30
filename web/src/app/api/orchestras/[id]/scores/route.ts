import { loadCollection } from "@/lib/collections";
import { route, json, requireMember, HttpError } from "@/lib/api";
import { sql, newId } from "@/lib/db";
import { searchWorks } from "@/lib/search";
import { classifyUrl } from "@/lib/sources";
import { putPdf } from "@/lib/storage";
import { afterUpload } from "@/lib/indexing";
import { assertCanUpload } from "@/lib/subscription";

type Ctx = { params: Promise<{ id: string }> };

const PAGE_SIZE = 20;

// Lista paginada, agrupada por obra/hino (cada obra traz suas partes por instrumento).
// GET ?q=&category=&source=&instrument=&page=1&pageSize=20  ->  { works, total, page, pageSize, hasMore }
export const GET = route<Ctx>(async (req, { params }, user) => {
  const { id } = await params;
  await requireMember(id, user.id);
  const u = new URL(req.url).searchParams;
  const page = Math.max(parseInt(u.get("page") ?? "1", 10) || 1, 1);
  const pageSize = Math.min(Math.max(parseInt(u.get("pageSize") ?? "", 10) || PAGE_SIZE, 1), 50);
  const collectionId = u.get("collection") || undefined;
  if (collectionId) {
    const { c } = await loadCollection(collectionId, user.id);
    if (c.orchestra_id !== id) throw new HttpError(404, "collectionNotFound");
  }
  const r = await searchWorks({
    collectionId,
    orchestraId: id,
    q: u.get("q") ?? undefined,
    category: u.get("category") || undefined,
    source: u.get("source") || undefined,
    instrumentKey: u.get("instrument") || undefined, // chave de INSTRUMENTS (ex.: "violin")
    userInstrument: user.instrument,
    userId: user.id,
    favoritesOnly: u.get("favorites") === "1",
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
  return json({ works: r.works, total: r.total, page, pageSize, hasMore: page * pageSize < r.total, fuzzy: r.fuzzy });
});

// Cadastra partitura: multipart com "file" (PDF) OU "url" (site / Google Drive).
export const POST = route<Ctx>(async (req, { params }, user) => {
  const { id } = await params;
  await requireMember(id, user.id, "manageScores");
  const f = await req.formData();
  const title = String(f.get("title") ?? "").trim();
  if (!title) throw new HttpError(400, "titleRequired");
  const file = f.get("file");
  const url = String(f.get("url") ?? "").trim();
  const scoreId = newId();
  let sourceType: "pdf" | "site" | "drive";
  let fileName: string | null = null;
  let fileKey: string | null = null;
  let pdf: Buffer | null = null;
  let fileSize: number | null = null;

  if (file instanceof File && file.size > 0) {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf"))
      throw new HttpError(400, "pdfRequired");
    if (file.size > 30 * 1024 * 1024) throw new HttpError(400, "pdfTooLarge");
    pdf = Buffer.from(await file.arrayBuffer());
    if (pdf.subarray(0, 5).toString() !== "%PDF-") throw new HttpError(400, "pdfInvalid");
    await assertCanUpload(id, pdf.length);
    fileSize = pdf.length;
    fileKey = `orchestras/${id}/${scoreId}.pdf`;
    await putPdf(fileKey, pdf);
    sourceType = "pdf";
    fileName = file.name;
  } else if (url) {
    if (!/^https?:\/\//i.test(url)) throw new HttpError(400, "linkInvalid");
    sourceType = classifyUrl(url);
  } else {
    throw new HttpError(400, "pdfOrLinkRequired");
  }

  const category = f.get("category") === "orchestra" ? "orchestra" : "worship";
  await sql(
    `INSERT INTO scores (id, orchestra_id, title, composer, category, instrument, tags, source_type, source_url, file_key, file_name, created_by, file_size)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [
      scoreId, id, title,
      String(f.get("composer") ?? "").trim() || null,
      category,
      String(f.get("instrument") ?? "").trim() || null,
      String(f.get("tags") ?? "").trim() || null,
      sourceType, url || null, fileKey, fileName, user.id, fileSize,
    ]
  );
  if (pdf) await afterUpload(scoreId, pdf);
  return json({ id: scoreId }, 201);
});
