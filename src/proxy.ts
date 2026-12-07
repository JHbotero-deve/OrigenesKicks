import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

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

function clearLegacyStaffCookie(response: NextResponse) {
  response.cookies.set("ok_staff_session", "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isDashboard = pathname.startsWith("/dashboard");
  const isUserApi = pathname === "/api/user";

  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    if (isDashboard) {
      return clearLegacyStaffCookie(NextResponse.redirect(new URL("/login?error=required", request.url)));
    }
    return clearLegacyStaffCookie(NextResponse.json({ error: "No autenticado" }, { status: 401 }));
  }

  let response = NextResponse.next({ request: { headers: request.headers } });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: SupabaseCookie[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request: { headers: request.headers } });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data: { user }, error } = await supabase.auth.getUser();

  if (error && (isDashboard || isUserApi)) {
    const denied = isUserApi
      ? NextResponse.json({ error: "Sesión no válida" }, { status: 401 })
      : NextResponse.redirect(new URL("/login?error=session", request.url));
    response.cookies.getAll().forEach((cookie) => denied.cookies.set(cookie));
    return clearLegacyStaffCookie(denied);
  }

  if (!user && isDashboard) {
    const denied = NextResponse.redirect(new URL("/login?error=required", request.url));
    response.cookies.getAll().forEach((cookie) => denied.cookies.set(cookie));
    return clearLegacyStaffCookie(denied);
  }

  if (!user && isUserApi) {
    const denied = NextResponse.json({ error: "No autenticado" }, { status: 401 });
    response.cookies.getAll().forEach((cookie) => denied.cookies.set(cookie));
    return clearLegacyStaffCookie(denied);
  }

  return clearLegacyStaffCookie(response);
}

export const config = {
  matcher: ["/dashboard/:path*", "/api/user"],
};
