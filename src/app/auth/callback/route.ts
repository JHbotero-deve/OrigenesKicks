import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const requestedNext = url.searchParams.get("next");
  const isPasswordRecovery = requestedNext === "/reset-password";
  const next = isPasswordRecovery ? "/reset-password" : "/auth/redirect";

  const recoveryError = new URL("/reset-password?error=link", url.origin);
  if (!code) {
    return NextResponse.redirect(
      isPasswordRecovery ? recoveryError : new URL("/login?error=confirmation", url.origin),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(
      isPasswordRecovery ? recoveryError : new URL("/login?error=confirmation", url.origin),
    );
  }

  const response = NextResponse.redirect(new URL(next, url.origin));
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
