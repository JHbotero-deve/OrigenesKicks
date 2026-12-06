import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const STAFF_SESSION_COOKIE = "ok_staff_session";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY;

type SupabaseCookie = {
  name: string;
  value: string;
  options?: CookieOptions;
};

async function getSessionSecret(): Promise<string> {
  const secret =
    process.env.STAFF_SESSION_SECRET ||
    process.env.APP_LICENSE_KEY ||
    process.env.APP_MASTER_PIN ||
    process.env.SUPABASE_SECRET_KEY;

  if (secret && secret.trim().length >= 8) {
    return secret.trim();
  }

  const raw = new TextEncoder().encode(process.env.DATABASE_URL || "origenes-kicks-local-session");
  const digest = await crypto.subtle.digest("SHA-256", raw);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): string {
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  return atob(base64);
}

async function hasValidStaffCookie(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [body, sig] = parts;
  if (!body || !sig) return false;

  try {
    const secret = await getSessionSecret();
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
    const expectedSig = toBase64Url(new Uint8Array(mac));
    if (sig !== expectedSig) return false;

    const payload = JSON.parse(fromBase64Url(body)) as { userId?: string; email?: string; exp?: number };
    if (!payload?.userId || !payload?.email || typeof payload.exp !== "number") return false;
    return payload.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const staffToken = request.cookies.get(STAFF_SESSION_COOKIE)?.value;
  if (await hasValidStaffCookie(staffToken)) {
    const res = NextResponse.next({
      request: { headers: request.headers },
    });
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  }

  const pathname = request.nextUrl.pathname;
  const isDashboard = pathname.startsWith("/dashboard");
  const isUserApi = pathname === "/api/user";

  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    if (isDashboard) {
      return NextResponse.redirect(new URL("/login?error=required", request.url));
    }
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: SupabaseCookie[]) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });

        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  const withCookies = (targetResponse: NextResponse) => {
    response.cookies.getAll().forEach((cookie) => {
      targetResponse.cookies.set(cookie);
    });
    targetResponse.headers.set("Cache-Control", "private, no-store");
    return targetResponse;
  };

  if (error && (isDashboard || isUserApi)) {
    if (isUserApi) {
      return withCookies(
        NextResponse.json({ error: "Sesion no valida" }, { status: 401 })
      );
    }

    return withCookies(
      NextResponse.redirect(new URL("/login?error=session", request.url))
    );
  }

  if (!user && isDashboard) {
    return withCookies(
      NextResponse.redirect(new URL("/login?error=required", request.url))
    );
  }

  if (!user && isUserApi) {
    return withCookies(
      NextResponse.json({ error: "No autenticado" }, { status: 401 })
    );
  }

  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/api/user"],
};
