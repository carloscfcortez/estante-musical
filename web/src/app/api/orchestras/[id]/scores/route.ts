import { loadCollection } from "@/lib/collections";
import { route, json, requireMember, HttpError } from "@/lib/api";
import { sql, newId, type SourceType } from "@/lib/db";
import { searchWorks } from "@/lib/search";
import { classifyUrl } from "@/lib/sources";
import { pageKey, putFile, putPdf } from "@/lib/storage";
import { afterImageUpload, afterTextChange, afterUpload } from "@/lib/indexing";
import { normalizeImage } from "@/lib/images";
import { MAX_RICH_TEXT_LENGTH, richTextToPlain, sanitizeRichText } from "@/lib/richText";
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

const MAX_UPLOAD_BYTES = 30 * 1024 * 1024; // PDF, or all images together
const MAX_IMAGE_PAGES = 30;

// Cadastra partitura (multipart), um de:
//  - "file": um PDF, ou uma ou mais imagens (JPG, PNG, WEBP, GIF, HEIC; uma por página);
//  - "content": texto formatado (HTML do editor; é sanitizado aqui);
//  - "url": site / Google Drive.
export const POST = route<Ctx>(async (req, { params }, user) => {
  const { id } = await params;
  await requireMember(id, user.id, "manageScores");
  const f = await req.formData();
  const title = String(f.get("title") ?? "").trim();
  if (!title) throw new HttpError(400, "titleRequired");
  const files = f.getAll("file").filter((x): x is File => x instanceof File && x.size > 0);
  const content = f.get("content");
  const url = String(f.get("url") ?? "").trim();
  const scoreId = newId();
  let sourceType: SourceType;
  let fileName: string | null = null;
  let fileKey: string | null = null;
  let pageKeys: string[] | null = null;
  let pdf: Buffer | null = null;
  let fileSize: number | null = null;
  let html: string | null = null;
  let plain = "";

  if (files.length) {
    const total = files.reduce((n, x) => n + x.size, 0);
    if (total > MAX_UPLOAD_BYTES) throw new HttpError(400, "fileTooLarge", { maxMb: 30 });
    const buffers = await Promise.all(files.map(async (x) => Buffer.from(await x.arrayBuffer())));
    if (buffers[0].subarray(0, 5).toString() === "%PDF-") {
      if (files.length > 1) throw new HttpError(400, "onePdfOnly");
      pdf = buffers[0];
      await assertCanUpload(id, pdf.length);
      fileSize = pdf.length;
      fileKey = `orchestras/${id}/${scoreId}.pdf`;
      await putPdf(fileKey, pdf);
      sourceType = "pdf";
    } else {
      if (files.length > MAX_IMAGE_PAGES) throw new HttpError(400, "tooManyPages", { max: MAX_IMAGE_PAGES });
      const images = [];
      for (const b of buffers) {
        const img = await normalizeImage(b).catch(() => null);
        if (!img) throw new HttpError(400, files.length > 1 ? "filesInvalid" : "fileInvalid");
        images.push(img);
      }
      fileSize = images.reduce((n, i) => n + i.data.length, 0);
      await assertCanUpload(id, fileSize);
      pageKeys = images.map((img, i) => pageKey(id, scoreId, i + 1, img.kind.ext));
      await Promise.all(images.map((img, i) => putFile(pageKeys![i], img.data, img.kind.mime)));
      fileKey = pageKeys[0];
      sourceType = "image";
    }
    fileName = files[0].name;
  } else if (typeof content === "string" && content.trim()) {
    if (content.length > MAX_RICH_TEXT_LENGTH) throw new HttpError(400, "textTooLong");
    html = sanitizeRichText(content);
    plain = richTextToPlain(html);
    if (!plain) throw new HttpError(400, "textRequired");
    sourceType = "text";
  } else if (url) {
    if (!/^https?:\/\//i.test(url)) throw new HttpError(400, "linkInvalid");
    sourceType = classifyUrl(url);
  } else {
    throw new HttpError(400, "fileTextOrLinkRequired");
  }

  const category = f.get("category") === "orchestra" ? "orchestra" : "worship";
  await sql(
    `INSERT INTO scores (id, orchestra_id, title, composer, category, instrument, tags, source_type, source_url, file_key, file_name, created_by, file_size,
                         page_keys, content_html)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
    [
      scoreId, id, title,
      String(f.get("composer") ?? "").trim() || null,
      category,
      String(f.get("instrument") ?? "").trim() || null,
      String(f.get("tags") ?? "").trim() || null,
      sourceType, sourceType === "site" || sourceType === "drive" ? url : null, fileKey, fileName, user.id, fileSize,
      pageKeys, html,
    ]
  );
  if (pdf) await afterUpload(scoreId, pdf);
  else if (sourceType === "image") await afterImageUpload(scoreId);
  else if (html) await afterTextChange(scoreId, plain);
  return json({ id: scoreId }, 201);
});
