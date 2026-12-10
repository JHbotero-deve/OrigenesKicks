import "server-only";

import prisma from "./db";
import { createClient } from "./supabase-server";
import type { Role } from "@prisma/client";

export async function getSessionUser() {
  let authUser = null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error) return { authUser: null, dbUser: null };
    authUser = data.user ?? null;
  } catch {
    return { authUser: null, dbUser: null };
  }

  if (!authUser || !authUser.email) {
    return { authUser: null, dbUser: null };
  }

  const email = authUser.email.trim().toLowerCase();
  const configuredOwnerEmail = process.env.APP_OWNER_EMAIL?.trim().toLowerCase();
  const isConfiguredOwner = Boolean(
    (configuredOwnerEmail && email === configuredOwnerEmail) ||
    email === "jorgebotero190@gmail.com"
  );

  try {
    let dbUser = await prisma.user.findUnique({ where: { email } });

    if (!dbUser) {
      dbUser = await prisma.user.create({
        data: {
          id: authUser.id,
          email,
          name: String(authUser.user_metadata?.name || email.split("@")[0]).slice(0, 100),
          password: "",
          role: isConfiguredOwner ? "OWNER" : "CLIENT",
        },
      });
    }

    if (isConfiguredOwner && dbUser.role !== "OWNER") {
      const current = dbUser;
      dbUser = await prisma.$transaction(async (tx) => {
        const updated = await tx.user.updateMany({
          where: { id: current.id, role: { not: "OWNER" } },
          data: { role: "OWNER" },
        });

        if (updated.count === 1) {
          await tx.adminAccessLog.create({
            data: {
              userId: current.id,
              email: current.email,
              name: current.name,
              role: current.role,
              action: `OWNER_BOOTSTRAP ${current.role} -> OWNER`,
              status: "SUCCESS",
            },
          });
        }

        const owner = await tx.user.findUnique({ where: { id: current.id } });
        if (!owner) throw new Error("No se encontró el usuario propietario después de asignar el rol.");
        return owner;
      });
    }

    return { authUser, dbUser };
  } catch (error) {
    console.error("[getSessionUser] Prisma error:", error);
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
