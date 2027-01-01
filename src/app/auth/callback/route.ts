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
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const requestedNext = url.searchParams.get("next");
  const isPasswordRecovery = requestedNext === "/reset-password" || type === "recovery";
  const recoveryPage = new URL("/reset-password", url.origin);
  const recoveryError = new URL("/reset-password?error=link", url.origin);

  const supabase = await createClient();

  if (tokenHash && type === "recovery") {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" });
    return redirectWithoutCache(error ? recoveryError : recoveryPage);
  }

  if (!code) {
    return redirectWithoutCache(
      isPasswordRecovery ? recoveryError : new URL("/login?error=confirmation", url.origin),
    );
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return redirectWithoutCache(
      isPasswordRecovery ? recoveryError : new URL("/login?error=confirmation", url.origin),
    );
  }

  return redirectWithoutCache(new URL(isPasswordRecovery ? "/reset-password" : "/auth/redirect", url.origin));
}