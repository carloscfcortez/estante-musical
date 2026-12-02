import { describe, expect, it } from "vitest";
import { isRichTextEmpty, richTextToPlain, sanitizeRichText } from "../richText";
import { imageKind, isHeif, normalizeImage } from "../images";

describe("sanitizeRichText", () => {
  it("keeps the editor formatting", () => {
    const html = '<h2 style="text-align: center">Grandioso és Tu</h2><p><strong>G</strong> <em>D</em> <u>Em</u> <s>x</s></p>'
      + '<ul><li><p>um</p></li></ul><ol start="3"><li>três</li></ol><blockquote><p>coro</p></blockquote>'
      + '<pre><code>G       D\nSenhor meu Deus</code></pre><p><span style="color: #dc2626">Am</span></p>';
    // estilos saem sem espaço ("text-align:center"), o resto fica igual
    expect(sanitizeRichText(html)).toBe(html.replace(/: /g, ":"));
  });

  it("removes scripts, handlers, links, images and unknown styles", () => {
    const out = sanitizeRichText(
      '<p onclick="alert(1)" style="position:fixed;text-align:left">a<script>alert(1)</script>'
      + '<a href="javascript:alert(1)">link</a><img src=x onerror=alert(1)><iframe src="https://x"></iframe>'
      + '<span style="color: red; background: url(javascript:alert(1))">b</span><style>p{}</style></p>');
    expect(out).toBe('<p style="text-align:left">alink<span>b</span></p>');
  });

  it("normalizes pasted Word/Docs markup", () => {
    expect(sanitizeRichText('<div><b>Refrão</b> <i>2x</i></div><font face="Arial">texto</font>'))
      .toBe("<p><strong>Refrão</strong> <em>2x</em></p>texto");
  });
});

describe("richTextToPlain", () => {
  it("extracts text with line breaks for the search index", () => {
    expect(richTextToPlain("<h1>Título</h1><p>Linha&nbsp;1<br>Linha 2</p><ul><li>A &amp; B</li></ul>"))
      .toBe("Título\nLinha 1\nLinha 2\nA & B");
  });
  it("detects empty content", () => {
    expect(isRichTextEmpty("<p></p><p><br></p>")).toBe(true);
    expect(isRichTextEmpty("<p>x</p>")).toBe(false);
  });
});

describe("images", () => {
  const bytes = (head: number[] | string, size = 32) => {
    const b = Buffer.alloc(size);
    (typeof head === "string" ? Buffer.from(head, "latin1") : Buffer.from(head)).copy(b);
    return b;
  };
  it("detects web image formats by content", () => {
    expect(imageKind(bytes([0xff, 0xd8, 0xff, 0xe0]))?.ext).toBe("jpg");
    expect(imageKind(bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))?.ext).toBe("png");
    expect(imageKind(bytes("RIFF\0\0\0\0WEBPVP8 "))?.ext).toBe("webp");
    expect(imageKind(bytes("GIF89a"))?.ext).toBe("gif");
    expect(imageKind(bytes("%PDF-1.7"))).toBeNull();
    expect(imageKind(bytes("<svg xmlns"))).toBeNull(); // SVG pode ter script: não aceito
  });
  it("detects HEIC/HEIF", () => {
    expect(isHeif(bytes("\0\0\0\x18ftypheic"))).toBe(true);
    expect(isHeif(bytes("\0\0\0\x18ftypmif1"))).toBe(true);
    expect(isHeif(bytes("\0\0\0\x18ftypisom"))).toBe(false); // MP4
  });
  it("rejects files that are not images", async () => {
    expect(await normalizeImage(bytes("hello world, not an image"))).toBeNull();
  });
});
