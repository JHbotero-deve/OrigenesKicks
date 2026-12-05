"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowRight, Lock, Mail } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

export default function ForgotPasswordPage() {
  const isOnline = useOnlineStatus();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (loading) return;

    setMessage("");
    setError("");

    if (!isOnline || !navigator.onLine) {
      setError("Necesitas conexión a internet para solicitar el restablecimiento.");
      return;
    }

    setLoading(true);
    try {
      const redirectTo = new URL(
        "/auth/callback?next=/reset-password",
        window.location.origin,
      ).toString();
      const { error: resetError } = await getSupabaseClient().auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo },
      );

      if (resetError) {
        if (
          resetError.status === 429 ||
          resetError.code?.includes("rate_limit") ||
          resetError.code?.includes("email_send")
        ) {
          setError(
            "Supabase limitó temporalmente el envío de correos. Espera antes de volver a intentarlo. Si continúa, configura un SMTP propio en Supabase; el correo integrado tiene límites bajos.",
          );
        } else {
          setError("No fue posible enviar el correo. Revisa la configuración de correo y URL en Supabase.");
        }
      } else {
        setMessage(
          "Si el correo está registrado, recibirás las instrucciones para recuperar tu contraseña.",
        );
      }
    } catch {
      setError("No se pudo conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8F9FA] px-4 py-8">
      <section className="w-full max-w-[420px] rounded-[2rem] border border-gray-200 bg-white p-8 shadow-xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-600 text-white">
            <Lock size={22} />
          </div>
          <h1 className="text-2xl font-black uppercase tracking-tight text-gray-950">
            Recuperar contraseña
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Te enviaremos un enlace para crear una nueva contraseña.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <label
            htmlFor="recovery-email"
            className="block text-xs font-black uppercase tracking-wide text-gray-700"
          >
            Correo
            <div className="relative mt-2">
              <Mail
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                size={18}
                aria-hidden="true"
              />
              <input
                id="recovery-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-2xl border border-gray-300 bg-white py-4 pl-12 pr-4 text-sm font-semibold text-gray-900 outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-100"
                placeholder="ejemplo@correo.com"
                autoComplete="email"
                required
              />
            </div>
          </label>

          {message && (
            <p role="status" className="rounded-xl bg-green-50 p-3 text-center text-sm font-semibold text-green-700">
              {message}
            </p>
          )}
          {error && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-center text-sm font-semibold text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !isOnline}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-600 p-4 font-black uppercase text-white transition hover:bg-orange-700 disabled:opacity-50"
          >
            {loading ? "Enviando..." : "Enviar enlace"}
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        <p className="mt-6 text-center text-sm font-semibold text-gray-600">
          <Link href="/login" className="text-orange-600 hover:underline">
            Volver al inicio de sesión
          </Link>
        </p>
      </section>
    </main>
  );
}
