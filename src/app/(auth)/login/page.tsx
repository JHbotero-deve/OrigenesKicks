"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Mail, Lock, Eye, EyeOff, ArrowRight, Zap } from "lucide-react";
import Link from "next/link";

function loginErrorMessage(message: string) {
  const value = message.toLowerCase();

  if (value.includes("invalid login credentials")) {
    return "El correo o la contrasena no son correctos.";
  }

  if (value.includes("email not confirmed")) {
    return "Primero confirma tu correo electronico desde el mensaje que te enviamos.";
  }

  if (value.includes("too many requests") || value.includes("rate limit")) {
    return "Demasiados intentos. Espera unos minutos y vuelve a intentarlo.";
  }

  if (value.includes("network") || value.includes("fetch")) {
    return "No se pudo conectar con el servicio. Revisa tu conexion e intentalo de nuevo.";
  }

  return "No se pudo iniciar sesion. Revisa tus datos e intentalo de nuevo.";
}

function LoginFormContent() {
  const searchParams = useSearchParams();
  const queryError = searchParams.get("error");

  const [mode, setMode] = useState<"password" | "quick">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      try {
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (!active) return;
        if (data.session?.user) {
          window.location.replace("/dashboard");
          return;
        }
      } catch {
        if (active) setError("No pudimos comprobar tu sesion. Revisa tu conexion e intenta de nuevo.");
      } finally {
        if (active) setCheckingSession(false);
      }
    };

    void checkSession();

    return () => {
      active = false;
    };
  }, []);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError("Escribe tu correo y contrasena.");
      return;
    }
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (authError) {
        setError(loginErrorMessage(authError.message));
        return;
      }
      window.location.replace("/dashboard");
    } catch {
      setError("No se pudo conectar con el servicio de acceso. Revisa tu conexion e intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Ingresa un correo electronico valido.");
      return;
    }
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/quick-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "No se pudo solicitar el acceso por correo.");
        return;
      }
      setInfo(data.message || "Si el correo pertenece a una cuenta activa del equipo, recibiras un enlace de acceso.");
    } catch {
      setError("No se pudo solicitar el acceso. Revisa tu conexion e intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <main className="min-h-screen bg-[#e5e0d7] flex items-center justify-center p-4">
        <div className="rounded-3xl bg-[#f1eee7] px-8 py-6 shadow-xl border border-[#d8d2c7]">
          <p className="text-xs font-black uppercase tracking-widest text-gray-700">
            Comprobando sesion...
          </p>
        </div>
      </main>
    );
  }

  const mappedQueryError =
    queryError === "session" || queryError === "required"
      ? "Tu sesion no esta disponible. Inicia sesion para continuar."
      : queryError === "system" || queryError === "dashboard"
      ? "La sesion es valida, pero no pudimos abrir la informacion de la tienda. Intentalo de nuevo."
      : queryError
      ? "Error al autenticar."
      : null;

  return (
    <div className="min-h-screen bg-[#e5e0d7] flex flex-col items-center justify-center p-4 font-sans">
      <div className="w-full max-w-[420px] bg-[#f1eee7] rounded-[3rem] shadow-[0_24px_60px_rgba(0,0,0,0.16)] p-8 sm:p-10 border-2 border-[#d8d2c7]">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black italic uppercase tracking-tighter text-black">
            Origenes <span className="text-orange-600">Kicks</span>
          </h1>
          <p className="text-black text-[10px] font-bold uppercase tracking-widest mt-2">
            Commerce OS — Acceso a Modulos
          </p>
          <p className="mt-2 text-[11px] font-medium text-gray-700">
            Ingresa para operar el panel o gestionar tu cuenta.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-[#ded8cd] p-1.5 rounded-2xl mb-6">
          <button
            type="button"
            onClick={() => {
              setMode("password");
              setError(null);
              setInfo(null);
            }}
            className={`py-3 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
              mode === "password"
                ? "bg-black text-white shadow-md"
                : "text-gray-700 hover:text-black"
            }`}
          >
            <Lock size={14} className="text-orange-500" />
            Con Contrasena
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("quick");
              setError(null);
            }}
            className={`py-3 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
              mode === "quick"
                ? "bg-black text-white shadow-md"
                : "text-gray-700 hover:text-black"
            }`}
          >
            <Zap size={14} className="text-orange-500" />
            Acceso Rapido
          </button>
        </div>

        {mode === "password" ? (
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-black ml-2">
                Correo
              </label>
              <div className="relative">
                <Mail
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600"
                  size={18}
                />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="ejemplo@correo.com"
                  required
                  autoComplete="email"
                  inputMode="email"
                  className="w-full pl-12 p-4 bg-[#e7e2d9] text-black placeholder:text-gray-500 rounded-2xl border-2 border-[#d3cdc2] focus:border-orange-600 outline-none transition-all font-bold text-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-black ml-2">
                Contrasena
              </label>
              <div className="relative">
                <Lock
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-700"
                  size={18}
                />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  className="w-full pl-12 pr-12 p-4 bg-[#e7e2d9] text-black placeholder:text-gray-500 rounded-2xl border-2 border-[#d3cdc2] focus:border-orange-600 outline-none transition-all font-bold text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Ocultar contrasena" : "Mostrar contrasena"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-700"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {(error || mappedQueryError) && (
              <p
                role="alert"
                className="text-red-700 text-[11px] bg-red-50 border border-red-200 rounded-xl py-3 px-3 font-bold text-center"
              >
                {error || mappedQueryError}
              </p>
            )}
            {info && <p role="status" className="text-green-800 text-[11px] bg-green-50 border border-green-200 rounded-xl py-3 px-3 font-bold text-center">{info}</p>}

            <div className="text-right">
              <Link
                href="/forgot-password"
                className="text-xs font-bold text-orange-600 hover:text-orange-700 hover:underline"
              >
                Olvidaste tu contrasena?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-black text-white p-5 rounded-2xl font-black uppercase italic hover:bg-orange-600 transition-colors shadow-xl mt-4 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Ingresando..." : "Ingresar"} {!loading && <ArrowRight size={16} />}
            </button>
          </form>
        ) : (
          <form onSubmit={handleQuickLogin} className="space-y-5">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-black ml-2">
                Correo del Equipo
              </label>
              <div className="relative">
                <Mail
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600"
                  size={18}
                />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="equipo@origeneskicks.com"
                  required
                  autoComplete="email"
                  inputMode="email"
                  className="w-full pl-12 p-4 bg-[#e7e2d9] text-black placeholder:text-gray-500 rounded-2xl border-2 border-[#d3cdc2] focus:border-orange-600 outline-none transition-all font-bold text-sm"
                />
              </div>
              <p className="text-[10px] text-gray-600 ml-2">
                Disponible para cuentas de equipo autorizadas.
              </p>
            </div>

            {(error || mappedQueryError) && (
              <p
                role="alert"
                className="text-red-700 text-[11px] bg-red-50 border border-red-200 rounded-xl py-3 px-3 font-bold text-center"
              >
                {error || mappedQueryError}
              </p>
            )}
            {info && <p role="status" className="text-green-800 text-[11px] bg-green-50 border border-green-200 rounded-xl py-3 px-3 font-bold text-center">{info}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-orange-600 text-white p-5 rounded-2xl font-black uppercase italic hover:bg-black transition-colors shadow-xl mt-4 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Enviando enlace..." : "Enviar enlace de acceso"} {!loading && <ArrowRight size={16} />}
            </button>
          </form>
        )}

        <div className="mt-8 text-center border-t border-[#d8d2c7] pt-6">
          <p className="text-[10px] font-bold uppercase tracking-wide text-gray-600">
            Quieres registrarte como cliente?
          </p>
          <Link
            href="/register"
            className="inline-block mt-2 text-xs font-black uppercase text-orange-600 hover:underline"
          >
            Crear cuenta de cliente
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#e5e0d7] flex items-center justify-center p-4">
          <div className="rounded-3xl bg-[#f1eee7] px-8 py-6 shadow-xl border border-[#d8d2c7]">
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