// Invite links: /join/<code>. When the visitor isn't logged in yet, the code is kept in a
// cookie and the dashboard joins the orchestra right after login or signup.
export const PENDING_INVITE_COOKIE = "pending_invite";
export const APP_SCHEME = "partituras";

export const inviteUrl = (code: string, origin = typeof window !== "undefined" ? window.location.origin : "") =>
  `${origin}/join/${encodeURIComponent(code)}`;
export const appInviteUrl = (code: string) => `${APP_SCHEME}://join/${encodeURIComponent(code)}`;

export function setPendingInvite(code: string) {
  document.cookie = `${PENDING_INVITE_COOKIE}=${encodeURIComponent(code)}; path=/; max-age=${7 * 24 * 3600}; samesite=lax`;
}

export function takePendingInvite(): string | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${PENDING_INVITE_COOKIE}=([^;]*)`));
  if (!m) return null;
  document.cookie = `${PENDING_INVITE_COOKIE}=; path=/; max-age=0; samesite=lax`;
  return decodeURIComponent(m[1]) || null;
}
