import "server-only";
import { getPrisma } from "../db/prisma";

export type AppRole = "student" | "assistant";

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
    select: { id: true, name: true, email: true, username: true, role: true },
  });
  if (!user || (user.role !== "student" && user.role !== "assistant")) return null;
  return { ...user, role: user.role };
}
