import "server-only";
import { getPrisma } from "../db/prisma";
import { isAppRole, type AppRole } from "../rbac";

export type { AppRole };

export interface AuthenticatedProfile {
  id: string;
  name: string;
  email: string;
  username: string | null;
  role: AppRole;
}

export async function findAuthenticatedProfile(id: string): Promise<AuthenticatedProfile | null> {
  const user = await getPrisma().user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, username: true, role: true, disabledAt: true },
  });
  // A disabled account behaves like a signed-out one everywhere.
  if (!user || user.disabledAt || !isAppRole(user.role)) return null;
  return { id: user.id, name: user.name, email: user.email, username: user.username, role: user.role };
}
