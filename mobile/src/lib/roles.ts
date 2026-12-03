// Orchestra roles in the app. What each role can do comes from the API (`permissions`),
// following web/src/lib/roles.ts. Labels and descriptions are translated
// (role.<role> and role.description.<role> in i18n/*/*.json; see src/i18n/labels.ts).
export const ROLES = ["owner", "admin", "librarian", "musician"] as const;
export type Role = (typeof ROLES)[number];
export const ASSIGNABLE_ROLES: Role[] = ["admin", "librarian", "musician"];

export const ROLE_COLORS: Record<string, { bg: string; fg: string }> = {
  owner: { bg: "#fef3c7", fg: "#92400e" },
  admin: { bg: "#e0e7ff", fg: "#4f46e5" },
  librarian: { bg: "#d1fae5", fg: "#047857" },
  musician: { bg: "#f1f5f9", fg: "#475569" },
};
