import "server-only";

import { cookies } from "next/headers";
import prisma from "./db";
import { SESSION_COOKIE_NAME, verifyStaffToken } from "./staff-session";
import type { Role } from "@prisma/client";

export async function getSessionUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      return { authUser: null, dbUser: null };
    }

    const payload = verifyStaffToken(token);
    if (!payload?.userId) {
      return { authUser: null, dbUser: null };
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: payload.userId },
    });

    if (!dbUser) {
      return { authUser: null, dbUser: null };
    }

    return {
      authUser: { id: dbUser.id, email: dbUser.email },
      dbUser,
    };
  } catch (error) {
    console.error("[getSessionUser] Error leyendo sesión:", error);
    return { authUser: null, dbUser: null };
  }
}

export async function requireRole(allowedRoles: Role[]) {
  const { authUser, dbUser } = await getSessionUser();

  if (!authUser) {
    return { ok: false as const, reason: "NOT_LOGGED_IN" as const, dbUser: null };
  }
  if (!dbUser) {
    return { ok: false as const, reason: "NO_DB_USER" as const, dbUser: null };
  }
  if (!allowedRoles.includes(dbUser.role)) {
    return { ok: false as const, reason: "FORBIDDEN" as const, dbUser };
  }
  return { ok: true as const, reason: null, dbUser };
}

export const ROLES_STAFF: Role[] = ["OWNER", "ADMIN", "SELLER", "DELIVERY"];
export const ROLES_MANAGE_CATALOG: Role[] = ["OWNER", "ADMIN"];
export const ROLES_APPROVE_ORDERS: Role[] = ["OWNER", "ADMIN", "SELLER"];
export const ROLES_DISPATCH: Role[] = ["OWNER", "ADMIN", "SELLER", "DELIVERY"];
export const ROLES_OWNER_ONLY: Role[] = ["OWNER"];

export async function requireAuthenticatedUser() {
  const { authUser, dbUser } = await getSessionUser();

  if (!authUser) {
    return { ok: false as const, reason: "NOT_LOGGED_IN" as const, dbUser: null };
  }

  if (!dbUser) {
    return { ok: false as const, reason: "NO_DB_USER" as const, dbUser: null };
  }

  return { ok: true as const, reason: null, dbUser };
}