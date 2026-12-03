// Orchestra roles and what each one can do. Shared by the API and the web UI
// (the mobile app gets the computed `permissions` from GET /api/orchestras/:id).
export const ROLES = ["owner", "admin", "librarian", "musician"] as const;
export type Role = (typeof ROLES)[number];

// Roles an owner/admin can hand out. "owner" only changes through a transfer.
export const ASSIGNABLE_ROLES: Role[] = ["admin", "librarian", "musician"];

// Labels and descriptions are translated: role.<role> and role.description.<role> in i18n/*/*.json.

export type Permission = "manageOrchestra" | "manageMembers" | "manageScores" | "manageSources" | "deleteOrchestra" | "transferOwnership";

const GRANTS: Record<Permission, Role[]> = {
  manageOrchestra: ["owner", "admin"],
  manageMembers: ["owner", "admin"],
  manageScores: ["owner", "admin", "librarian"],
  manageSources: ["owner", "admin", "librarian"],
  deleteOrchestra: ["owner"],
  transferOwnership: ["owner"],
};

export const isRole = (r: unknown): r is Role => typeof r === "string" && (ROLES as readonly string[]).includes(r);
export const can = (role: string | null | undefined, p: Permission) => isRole(role) && GRANTS[p].includes(role);
export const permissionsFor = (role: string | null | undefined) =>
  Object.fromEntries((Object.keys(GRANTS) as Permission[]).map((p) => [p, can(role, p)])) as Record<Permission, boolean>;
// For sorting member lists: owner first.
export const roleRank = (r: string) => (isRole(r) ? ROLES.indexOf(r) : ROLES.length);
