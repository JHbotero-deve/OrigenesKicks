import "server-only";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import prisma from "./db";
import type { Role, User } from "@prisma/client";

export const STAFF_SESSION_COOKIE = "ok_staff_session";

function getSessionSecret(): string {
  const secret =
    process.env.STAFF_SESSION_SECRET ||
    process.env.APP_LICENSE_KEY ||
    process.env.APP_MASTER_PIN ||
    process.env.SUPABASE_SECRET_KEY;

  if (secret && secret.trim().length >= 8) {
    return secret.trim();
  }

  return crypto
    .createHash("sha256")
    .update(process.env.DATABASE_URL || "origenes-kicks-local-session")
    .digest("hex");
}

export interface StaffSessionPayload {
  userId: string;
  email: string;
  role: string;
  exp: number;
}

export function signStaffSession(payload: Omit<StaffSessionPayload, "exp">): string {
  const fullPayload: StaffSessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30,
  };
  const body = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

export function verifyStaffSession(token: string | undefined | null): StaffSessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(body)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as StaffSessionPayload;
    if (!decoded?.userId || !decoded?.email || typeof decoded.exp !== "number") return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

function buildFallbackOwnerUser(payload: StaffSessionPayload): User {
  const now = new Date();
  return {
    id: payload.userId,
    email: payload.email.trim().toLowerCase(),
    name: payload.email.split("@")[0].slice(0, 100),
    password: "",
    role: (payload.role as Role) || "OWNER",
    workStoreId: null,
    createdAt: now,
    updatedAt: now,
  };
}

export async function getStaffDbUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(STAFF_SESSION_COOKIE)?.value;
  const payload = verifyStaffSession(token);
  if (!payload) return null;

  const configuredOwnerEmail = process.env.APP_OWNER_EMAIL?.trim().toLowerCase();
  const isConfiguredOwner = Boolean(
    configuredOwnerEmail && payload.email.trim().toLowerCase() === configuredOwnerEmail,
  );

  if (payload.userId === "owner-fallback") {
    return isConfiguredOwner ? buildFallbackOwnerUser(payload) : null;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    });

    if (!user || user.role === "CLIENT") return null;
    return user;
  } catch (err) {
    console.error("[getStaffDbUser] Prisma error:", err);
    return isConfiguredOwner ? buildFallbackOwnerUser(payload) : null;
  }
}

