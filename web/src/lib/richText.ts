import sanitizeHtml from "sanitize-html";

// Text scores (lyrics, chord sheets): the editor sends HTML, which is never stored or shown as is.
// Only the formatting the editor offers survives; scripts, event handlers, links, images and other styles are dropped.

export const MAX_RICH_TEXT_LENGTH = 200_000; // characters of HTML

const COLOR = [/^#[0-9a-f]{3,8}$/i, /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(,\s*(0|1|0?\.\d+)\s*)?\)$/i];
const ALIGN = [/^(left|right|center|justify)$/];

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "br", "h1", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "strike", "del",
    "ul", "ol", "li", "blockquote", "pre", "code", "hr", "span", "mark",
  ],
  allowedAttributes: { "*": ["style"], ol: ["start"] },
  allowedStyles: {
    "*": { "text-align": ALIGN },
    span: { color: COLOR },
    mark: { "background-color": COLOR },
  },
  allowedSchemes: [],
  disallowedTagsMode: "discard",
  // keep the text of unknown wrappers (div, font, a…) but not of these
  nonTextTags: ["style", "script", "textarea", "option", "noscript", "title", "head"],
  transformTags: { b: "strong", i: "em", strike: "s", del: "s", div: "p" },
};

/** Safe HTML for a text score. */
export function sanitizeRichText(html: string): string {
  return sanitizeHtml(html, OPTIONS).trim();
}

/** Plain text of the HTML (for search indexing). Keeps line breaks between blocks. */
export function richTextToPlain(html: string): string {
  const withBreaks = html.replace(/<(br|\/p|\/h[1-6]|\/li|\/pre|\/blockquote)\b[^>]*>/gi, "$&\n");
  const text = sanitizeHtml(withBreaks, { allowedTags: [], allowedAttributes: {} });
  return text
    .replace(/&nbsp;|\u00a0/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** True when the HTML has no visible text. */
export const isRichTextEmpty = (html: string) => richTextToPlain(html).length === 0;
