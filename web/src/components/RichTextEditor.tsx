"use client";
import { useState, type ReactNode } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import { Placeholder } from "@tiptap/extensions";
import { useTranslate } from "@tolgee/react";

// Editor for text scores (lyrics, chord sheets). Pasting from a website, Word or Google Docs keeps bold, italic,
// headings, lists, alignment and colors; anything else is dropped by the editor schema (and again by the server).
// "Chords" turns the selection into a monospaced block so chords stay aligned above the lyrics.

const COLORS = ["#dc2626", "#2563eb", "#16a34a", "#ea580c", "#7c3aed"];

export default function RichTextEditor({ value, onChange, placeholder, autoFocus, className = "" }: {
  value: string; onChange: (html: string) => void; placeholder?: string; autoFocus?: boolean; className?: string;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    autofocus: autoFocus ? "end" : false,
    extensions: [
      StarterKit.configure({ link: false, heading: { levels: [1, 2, 3] } }),
      TextStyle,
      Color,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder: placeholder ?? "" }),
    ],
    content: value,
    editorProps: { attributes: { class: "rich-text px-3 py-2 text-base" } },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
  });

  return (
    <div className={`flex flex-col overflow-hidden rounded-lg border border-slate-300 bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-200 ${className}`}>
      {editor && <Toolbar editor={editor} />}
      <EditorContent editor={editor} className="min-h-0 flex-1 overflow-auto" />
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const { t } = useTranslate();
  const [colors, setColors] = useState(false);
  const st = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), strike: e.isActive("strike"),
      block: e.isActive("heading", { level: 1 }) ? "h1" : e.isActive("heading", { level: 2 }) ? "h2" : e.isActive("heading", { level: 3 }) ? "h3"
        : e.isActive("codeBlock") ? "pre" : "p",
      bullet: e.isActive("bulletList"), ordered: e.isActive("orderedList"), quote: e.isActive("blockquote"),
      left: e.isActive({ textAlign: "left" }), center: e.isActive({ textAlign: "center" }), right: e.isActive({ textAlign: "right" }),
      color: (e.getAttributes("textStyle").color as string | undefined) ?? null,
      canUndo: e.can().undo(), canRedo: e.can().redo(),
    }),
  });
  const c = () => editor.chain().focus();

  return (
    <div role="toolbar" aria-label={t("editor.toolbar")} className="flex shrink-0 flex-wrap items-center gap-0.5 border-b border-slate-200 bg-slate-50 px-1.5 py-1">
      <select aria-label={t("editor.paragraph")} value={st.block} className="mr-1 max-w-[11rem] rounded border border-slate-300 bg-white px-1.5 py-1 text-xs"
        onChange={(e) => {
          const v = e.target.value;
          if (v === "p") c().setParagraph().run();
          else if (v === "pre") c().setCodeBlock().run();
          else c().setHeading({ level: Number(v[1]) as 1 | 2 | 3 }).run();
        }}>
        <option value="p">{t("editor.paragraph")}</option>
        <option value="h1">{t("editor.heading1")}</option>
        <option value="h2">{t("editor.heading2")}</option>
        <option value="h3">{t("editor.heading3")}</option>
        <option value="pre">{t("editor.chords")}</option>
      </select>
      <Btn label={t("editor.bold")} on={st.bold} run={() => c().toggleBold().run()}><b>B</b></Btn>
      <Btn label={t("editor.italic")} on={st.italic} run={() => c().toggleItalic().run()}><i className="font-serif">I</i></Btn>
      <Btn label={t("editor.underline")} on={st.underline} run={() => c().toggleUnderline().run()}><u>U</u></Btn>
      <Btn label={t("editor.strike")} on={st.strike} run={() => c().toggleStrike().run()}><s>S</s></Btn>
      <div className="relative">
        <Btn label={t("editor.color")} on={colors} run={() => setColors((v) => !v)}>
          <span className="flex flex-col items-center leading-none">A<span className="mt-0.5 h-1 w-3.5 rounded-sm" style={{ background: st.color ?? "#0f172a" }} /></span>
        </Btn>
        {colors && (
          <div className="absolute left-0 top-full z-20 mt-1 flex gap-1 rounded-lg border border-slate-200 bg-white p-1.5 shadow-lg">
            <button type="button" title={t("editor.colorDefault")} aria-label={t("editor.colorDefault")}
              className="h-6 w-6 rounded-full border border-slate-300 bg-slate-900" onClick={() => { c().unsetColor().run(); setColors(false); }} />
            {COLORS.map((col) => (
              <button key={col} type="button" aria-label={col} className="h-6 w-6 rounded-full border border-white ring-1 ring-slate-200" style={{ background: col }}
                onClick={() => { c().setColor(col).run(); setColors(false); }} />
            ))}
          </div>
        )}
      </div>
      <Sep />
      <Btn label={t("editor.bulletList")} on={st.bullet} run={() => c().toggleBulletList().run()}><Icon d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" /></Btn>
      <Btn label={t("editor.orderedList")} on={st.ordered} run={() => c().toggleOrderedList().run()}><Icon d="M10 6h10M10 12h10M10 18h10M4 5l1-1v4M3.5 14.5a1 1 0 1 1 1.5 1L3.5 18H6" /></Btn>
      <Btn label={t("editor.blockquote")} on={st.quote} run={() => c().toggleBlockquote().run()}><Icon d="M4 6v12M9 8h11M9 12h11M9 16h7" /></Btn>
      <Sep />
      <Btn label={t("editor.alignLeft")} on={st.left} run={() => c().setTextAlign("left").run()}><Icon d="M4 6h16M4 10h10M4 14h16M4 18h10" /></Btn>
      <Btn label={t("editor.alignCenter")} on={st.center} run={() => c().setTextAlign("center").run()}><Icon d="M4 6h16M7 10h10M4 14h16M7 18h10" /></Btn>
      <Btn label={t("editor.alignRight")} on={st.right} run={() => c().setTextAlign("right").run()}><Icon d="M4 6h16M10 10h10M4 14h16M10 18h10" /></Btn>
      <Sep />
      <Btn label={t("editor.clear")} run={() => c().unsetAllMarks().clearNodes().unsetTextAlign().run()}><Icon d="M6 6h12M12 6l-3 12M4 20L20 4" /></Btn>
      <Btn label={t("editor.undo")} disabled={!st.canUndo} run={() => c().undo().run()}><Icon d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" /></Btn>
      <Btn label={t("editor.redo")} disabled={!st.canRedo} run={() => c().redo().run()}><Icon d="M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" /></Btn>
    </div>
  );
}

function Btn({ label, on, disabled, run, children }: { label: string; on?: boolean; disabled?: boolean; run: () => void; children: ReactNode }) {
  return (
    <button type="button" title={label} aria-label={label} aria-pressed={on} disabled={disabled}
      // keep the selection in the editor when clicking the toolbar
      onMouseDown={(e) => e.preventDefault()} onClick={run}
      className={`flex h-8 min-w-8 items-center justify-center rounded px-1.5 text-sm text-slate-700 hover:bg-slate-200 disabled:opacity-30 ${on ? "bg-indigo-100 text-indigo-700" : ""}`}>
      {children}
    </button>
  );
}

const Sep = () => <span className="mx-0.5 h-5 w-px bg-slate-300" aria-hidden="true" />;
const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
