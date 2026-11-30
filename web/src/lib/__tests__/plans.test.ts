import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyWebhook } from "../billing";
import { fits, formatBytes, planLimits, usageRatio } from "../plans";

const MB = 1024 * 1024;

describe("planLimits", () => {
  it("uses the defaults: 1 orchestra, 30 members, 1 GB on free; unlimited members on pro", () => {
    expect(planLimits("free", {})).toEqual({ maxOwnedOrchestras: 1, maxMembers: 30, maxStorageBytes: 1024 * MB });
    expect(planLimits("pro", {})).toEqual({ maxOwnedOrchestras: 0, maxMembers: 0, maxStorageBytes: 20 * 1024 * MB });
  });
  it("reads overrides from the environment and ignores invalid values", () => {
    const env = { PLAN_FREE_MAX_MEMBERS: "50", PLAN_FREE_STORAGE_MB: "500", PLAN_FREE_MAX_OWNED_ORCHESTRAS: "abc", PLAN_PRO_STORAGE_MB: "0" };
    expect(planLimits("free", env)).toEqual({ maxOwnedOrchestras: 1, maxMembers: 50, maxStorageBytes: 500 * MB });
    expect(planLimits("pro", env).maxStorageBytes).toBe(0);
  });
});

describe("fits / usageRatio", () => {
  it("treats 0 as unlimited", () => {
    expect(fits(0, 10_000, 1)).toBe(true);
    expect(usageRatio(5, 0)).toBe(0);
  });
  it("allows reaching the limit but not passing it", () => {
    expect(fits(30, 29, 1)).toBe(true);
    expect(fits(30, 30, 1)).toBe(false);
    expect(fits(1024 * MB, 1000 * MB, 30 * MB)).toBe(false);
    expect(usageRatio(45, 30)).toBe(1);
  });
});

describe("formatBytes", () => {
  it("formats MB and GB in the user's locale", () => {
    expect(formatBytes(350 * MB)).toBe("350 MB");
    expect(formatBytes(1536 * MB)).toBe("1,5 GB");
    expect(formatBytes(1536 * MB, "en")).toBe("1.5 GB");
  });
});

describe("verifyWebhook", () => {
  const secret = "whsec_test";
  const payload = '{"type":"checkout.session.completed"}';
  const sign = (t: number, body = payload) => crypto.createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
  const now = 1_800_000_000_000;
  const t = now / 1000;
  it("accepts a valid Stripe signature", () => {
    expect(verifyWebhook(payload, `t=${t},v1=${sign(t)}`, secret, now)).toBe(true);
  });
  it("rejects a tampered body, a wrong secret and an old timestamp", () => {
    expect(verifyWebhook(payload + " ", `t=${t},v1=${sign(t)}`, secret, now)).toBe(false);
    expect(verifyWebhook(payload, `t=${t},v1=${sign(t)}`, "other", now)).toBe(false);
    expect(verifyWebhook(payload, `t=${t - 600},v1=${sign(t - 600)}`, secret, now)).toBe(false);
    expect(verifyWebhook(payload, null, secret, now)).toBe(false);
  });
});
