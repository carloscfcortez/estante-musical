import { scrypt as _scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(_scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

// Passwords are handled by Firebase Authentication. This only checks hashes saved before the
// migration (format: scrypt$<salt base64>$<hash base64>) so those accounts move to Firebase on
// their first sign-in (lib/auth.ts migrateLegacyPassword).
export async function verifyPassword(pw: string, stored: string | null | undefined) {
  if (!stored?.startsWith("scrypt$")) return false;
  const [, saltB64, hashB64] = stored.split("$");
  const expected = Buffer.from(hashB64, "base64");
  const got = await scrypt(pw, Buffer.from(saltB64, "base64"), expected.length);
  return timingSafeEqual(got, expected);
}

export const normalizeEmail = (e: unknown) => (typeof e === "string" ? e.trim().toLowerCase() : "");
export const isEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
