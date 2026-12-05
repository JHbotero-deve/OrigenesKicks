import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

function redirectWithoutCache(destination: URL) {
  const response = NextResponse.redirect(destination);
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const requestedNext = url.searchParams.get("next");
  const isPasswordRecovery = requestedNext === "/reset-password";
  const next = isPasswordRecovery ? "/reset-password" : "/auth/redirect";

  const recoveryError = new URL("/reset-password?error=link", url.origin);
  if (!code) {
    return redirectWithoutCache(
      isPasswordRecovery ? recoveryError : new URL("/login?error=confirmation", url.origin),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return redirectWithoutCache(
      isPasswordRecovery ? recoveryError : new URL("/login?error=confirmation", url.origin),
    );
  }

  return redirectWithoutCache(new URL(next, url.origin));
}
