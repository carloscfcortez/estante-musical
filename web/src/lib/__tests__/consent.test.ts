import { describe, expect, it } from "vitest";
import { isEmbedPath } from "../consent";

describe("isEmbedPath", () => {
  it("matches the in-app viewer pages", () => {
    expect(isEmbedPath("/embed/score/abc")).toBe(true);
    expect(isEmbedPath("/embed")).toBe(true);
  });
  it("ignores the rest of the site", () => {
    expect(isEmbedPath("/")).toBe(false);
    expect(isEmbedPath("/embedded")).toBe(false);
    expect(isEmbedPath("/orchestras/x")).toBe(false);
    expect(isEmbedPath(null)).toBe(false);
  });
});
