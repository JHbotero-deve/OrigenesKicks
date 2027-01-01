import "server-only";
import prisma from "./db";
import { createClient } from "./supabase-server";
import type { Role } from "@prisma/client";

const STAFF_ROLES: Role[] = ["OWNER", "ADMIN", "SELLER", "DELIVERY"];

export async function getSessionUser() {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    const email = user?.email?.trim().toLowerCase();
    if (error || !email) return { authUser: null, dbUser: null };

    let dbUser = await prisma.user.findUnique({ where: { email } });
    if (!dbUser) return { authUser: null, dbUser: null };

    const ownerEmail = process.env.APP_OWNER_EMAIL?.trim().toLowerCase();
    if (ownerEmail && email === ownerEmail && dbUser.role !== "OWNER") {
      dbUser = await prisma.user.update({
        where: { id: dbUser.id },
        data: { role: "OWNER" },
      });
    }

    if (!STAFF_ROLES.includes(dbUser.role)) {
      return { authUser: null, dbUser: null };
    }

    return { authUser: { id: user.id, email }, dbUser };
  } catch (error) {
    console.error("[getSessionUser] Error leyendo sesión:", error);
    return { authUser: null, dbUser: null };
  }
}

export async function requireRole(allowedRoles: Role[]) {
  const { authUser, dbUser } = await getSessionUser();
  if (!authUser) return { ok: false as const, reason: "NOT_LOGGED_IN" as const, dbUser: null };
  if (!dbUser) return { ok: false as const, reason: "NO_DB_USER" as const, dbUser: null };
  if (!allowedRoles.includes(dbUser.role)) return { ok: false as const, reason: "FORBIDDEN" as const, dbUser };
  return { ok: true as const, reason: null, dbUser };
}

export const ROLES_STAFF: Role[] = ["OWNER", "ADMIN", "SELLER", "DELIVERY"];
export const ROLES_MANAGE_CATALOG: Role[] = ["OWNER", "ADMIN"];
export const ROLES_APPROVE_ORDERS: Role[] = ["OWNER", "ADMIN", "SELLER"];
export const ROLES_DISPATCH: Role[] = ["OWNER", "ADMIN", "SELLER", "DELIVERY"];
export const ROLES_OWNER_ONLY: Role[] = ["OWNER"];

export async function requireAuthenticatedUser() {
  const { authUser, dbUser } = await getSessionUser();
  if (!authUser) return { ok: false as const, reason: "NOT_LOGGED_IN" as const, dbUser: null };
  if (!dbUser) return { ok: false as const, reason: "NO_DB_USER" as const, dbUser: null };
  return { ok: true as const, reason: null, dbUser };
}