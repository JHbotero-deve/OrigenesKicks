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

export async function proxy(request: NextRequest) {
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    return NextResponse.json(
      { error: "Falta la URL o la clave pública de Supabase." },
      { status: 500 }
    );
  }

  const pathname = request.nextUrl.pathname;
  const isDashboard = pathname.startsWith("/dashboard");
  const isUserApi = pathname === "/api/user";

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