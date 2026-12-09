import { AppError } from "./services/app-error";

export const APP_ROLES = ["student", "assistant", "lecturer", "admin"] as const;
export type AppRole = (typeof APP_ROLES)[number];

export function isAppRole(value: unknown): value is AppRole {
  return typeof value === "string" && (APP_ROLES as readonly string[]).includes(value);
}

/** Roles that may be granted only by an admin, never self-selected. */
export const ELEVATED_ROLES: readonly AppRole[] = ["assistant", "lecturer", "admin"];

const ALL_ROLES = APP_ROLES;

const PERMISSION_ROLES = {
  "self:read": ALL_ROLES,
  "enrollment:self": ["student", "assistant"],
  "advising:self": ["lecturer"],
  "class:manage": ["lecturer", "admin"],
  "attendance:run": ["lecturer", "assistant", "admin"],
  "grade:write": ["lecturer"],
  "announcement:write": ["lecturer", "admin"],
  "user:manage": ["admin"],
  "role:approve": ["admin"],
  "import:run": ["admin"],
  "news:manage": ["admin"],
  "calendar:manage": ["admin"],
  "chat:use": ["student", "assistant", "lecturer"],
  "moderation:manage": ["admin"],
  "audit:read": ["admin"],
} as const satisfies Record<string, readonly AppRole[]>;

export type Permission = keyof typeof PERMISSION_ROLES;

export interface RbacActor {
  id: string;
  role: AppRole;
}

export function hasPermission(role: unknown, permission: Permission): boolean {
  if (!isAppRole(role)) return false;
  return (PERMISSION_ROLES[permission] as readonly AppRole[]).includes(role);
}

/** Throws a 403 AppError unless the actor's role grants the permission. */
export function requirePermission(actor: { role: unknown }, permission: Permission, message = "You do not have permission to perform this action."): void {
  if (!hasPermission(actor.role, permission)) throw new AppError("FORBIDDEN", 403, message);
}
