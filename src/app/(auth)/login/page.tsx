"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { ArrowRight, Mail } from "lucide-react";
import Link from "next/link";

function authErrorMessage(message: string) {
  const value = message.toLowerCase();

  if (value.includes("too many requests") || value.includes("rate limit")) {
    return "Supabase limitó temporalmente los correos de acceso. No vuelvas a solicitar otro enlace hasta configurar el envío de correo en Supabase.";
  }

  if (value.includes("network") || value.includes("fetch")) {
    return "No se pudo conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.";
  }

  return "No se pudo solicitar el acceso. Verifica la cuenta e inténtalo de nuevo.";
}

function LoginFormContent() {
  const searchParams = useSearchParams();
  const queryError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession()
      .then(({ data, error: sessionError }) => {
        if (!active) return;

        if (sessionError) {
          setError(authErrorMessage(sessionError.message));
          setCheckingSession(false);
          return;
        }

        if (data.session?.user) {
          window.location.replace("/auth/redirect");
          return;
        }

        setCheckingSession(false);
      })
      .catch(() => {
        if (!active) return;
        setError("No se pudo comprobar la sesión. Recarga la página e inténtalo de nuevo.");
        setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading) return;

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError("Escribe tu correo electrónico.");
      return;
    }

    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (authError) {
        setError(authErrorMessage(authError.message));
        return;
      }

      setNotice("Si la cuenta existe, enviaremos un enlace de acceso. Revisa tu correo y la carpeta de spam.");
    } catch {
      setError("No se pudo solicitar el enlace. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#e5e0d7] p-4">
        <div className="rounded-3xl border border-[#d8d2c7] bg-[#f1eee7] px-8 py-6 shadow-xl">
          <p className="text-xs font-black uppercase tracking-widest text-gray-700">
            Comprobando sesión...
          </p>
        </div>
      </main>
    );
  }

  const mappedQueryError =
    queryError === "session" || queryError === "required"
      ? "Tu sesión no está disponible. Inicia sesión para continuar."
      : queryError === "system" || queryError === "dashboard"
        ? "La sesión es válida, pero no pudimos abrir la información de la tienda. Inténtalo de nuevo."
        : queryError
          ? "Error al autenticar."
          : null;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#e5e0d7] p-4 font-sans">
      <section className="w-full max-w-[460px] rounded-[3rem] border-2 border-[#d8d2c7] bg-[#f1eee7] p-8 shadow-[0_24px_60px_rgba(0,0,0,0.16)] sm:p-10">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-black italic uppercase tracking-tighter text-black">
            Orígenes <span className="text-orange-600">Kicks</span>
          </h1>
          <p className="mt-2 text-[10px] font-bold uppercase tracking-widest text-black">
            Commerce OS — Acceso a módulos
          </p>
          <p className="mt-2 text-[11px] font-medium text-gray-700">
            Accede sin contraseña con un enlace de un solo uso.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <label className="block space-y-2">
            <span className="ml-2 text-[10px] font-black uppercase text-black">Correo electrónico</span>
            <span className="relative block">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600" size={18} />
              <input
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError(null);
                  setNotice(null);
                }}
                placeholder="ejemplo@correo.com"
                required
                autoComplete="email"
                inputMode="email"
                className="w-full rounded-2xl border-2 border-[#d3cdc2] bg-[#e7e2d9] p-4 pl-12 text-sm font-bold text-black outline-none transition-all placeholder:text-gray-500 focus:border-orange-600"
              />
            </span>
          </label>

          {(error || mappedQueryError) && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-center text-[11px] font-bold text-red-700">
              {error || mappedQueryError}
            </p>
          )}
          {notice && (
            <p role="status" className="rounded-xl border border-green-200 bg-green-50 px-3 py-3 text-center text-[11px] font-bold text-green-800">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-black p-5 font-black uppercase italic text-white shadow-xl transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Enviando enlace..." : "Enviar enlace de acceso"}
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        <div className="mt-8 border-t border-[#d8d2c7] pt-6 text-center">
          <p className="text-[10px] font-bold uppercase tracking-wide text-gray-600">
            ¿Quieres registrarte como cliente?
          </p>
          <Link href="/register" className="mt-2 inline-block text-xs font-black uppercase text-orange-600 hover:underline">
            Crear cuenta de cliente
          </Link>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#e5e0d7] p-4">
          <div className="rounded-3xl border border-[#d8d2c7] bg-[#f1eee7] px-8 py-6 shadow-xl">
            <p className="text-xs font-black uppercase tracking-widest text-gray-700">
              Cargando acceso...
            </p>
          </div>
        </main>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
