import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "ok_staff_session";
const STAFF_ROLES = ["OWNER", "ADMIN", "SELLER", "DELIVERY"];

function getSessionSecret(): string {
  return (
    process.env.JWT_SECRET ||
    process.env.APP_LICENSE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "origenes-kicks-local-dev-secret-2026"
  );
}

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function uint8ArrayToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function verifyStaffCookieToken(token?: string): Promise<{ userId: string; email: string; role: string } | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;

  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(getSessionSecret()),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const signatureBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(encoded));
    const expectedSig = uint8ArrayToBase64Url(new Uint8Array(signatureBuffer));

    if (sig.length !== expectedSig.length) return null;
    let diff = 0;
    for (let i = 0; i < sig.length; i++) {
      diff |= sig.charCodeAt(i) ^ expectedSig.charCodeAt(i);
    }
    if (diff !== 0) return null;

    const payloadJson = new TextDecoder().decode(base64UrlToUint8Array(encoded));
    const decoded = JSON.parse(payloadJson) as { userId?: string; email?: string; role?: string; exp?: number };

    if (!decoded?.userId || !decoded?.email || !decoded?.role) return null;
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) return null;

    return { userId: decoded.userId, email: decoded.email, role: decoded.role };
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isDashboard = pathname.startsWith("/dashboard");
  const isUserApi = pathname === "/api/user";

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifyStaffCookieToken(token);

  if (!session) {
    if (isUserApi) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }
    if (isDashboard) {
      const loginUrl = new URL("/login?error=required", request.url);
      const denied = NextResponse.redirect(loginUrl);
      denied.headers.set("Cache-Control", "private, no-store");
      return denied;
    }
    return NextResponse.next();
  }

  if (isDashboard && !STAFF_ROLES.includes(session.role)) {
    return NextResponse.redirect(new URL("/products", request.url));
  }

  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/api/user"],
};