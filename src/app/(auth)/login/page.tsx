"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Mail, Phone, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

const REMEMBERED_LOGIN_EMAIL_KEY = "origenes-kicks-login-email";
const REMEMBERED_LOGIN_PHONE_KEY = "origenes-kicks-login-phone";

type LoginMethod = "email" | "phone";

function loginErrorMessage(message: string, method: LoginMethod) {
  const value = message.toLowerCase();

  if (value.includes("too many requests") || value.includes("rate limit")) {
    return method === "email"
      ? "Se alcanzó el límite de correos. Espera antes de volver a intentarlo; si continúa, configura SMTP propio en Supabase."
      : "Se alcanzó el límite de códigos SMS. Espera unos minutos antes de volver a intentarlo.";
  }

  if (value.includes("signups not allowed") || value.includes("user not found")) {
    return "No encontramos una cuenta habilitada con esos datos. Verifica el correo o teléfono asociado a tu cuenta.";
  }

  if (value.includes("phone") && (value.includes("provider") || value.includes("disabled"))) {
    return "El acceso por teléfono todavía no está habilitado en Supabase. Configura Auth por teléfono y un proveedor SMS.";
  }

  if (value.includes("network") || value.includes("fetch")) {
    return "No se pudo conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.";
  }

  return method === "email"
    ? "No se pudo enviar el enlace de acceso. Revisa la configuración de correo e inténtalo de nuevo."
    : "No se pudo enviar el código SMS. Revisa el número y la configuración del proveedor.";
}

function LoginFormContent() {
  const searchParams = useSearchParams();
  const queryError = searchParams.get("error");
  const isOnline = useOnlineStatus();

  const [method, setMethod] = useState<LoginMethod>("email");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneCode, setPhoneCode] = useState("");
  const [phoneCodeSent, setPhoneCodeSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      try {
        let rememberedEmail: string | null = null;
        let rememberedPhone: string | null = null;
        try {
          rememberedEmail = window.localStorage.getItem(REMEMBERED_LOGIN_EMAIL_KEY);
          rememberedPhone = window.localStorage.getItem(REMEMBERED_LOGIN_PHONE_KEY);
        } catch {
          console.warn("No se pudieron recuperar los datos de acceso guardados.");
        }

        const { data, error: sessionError } = await supabase.auth.getSession();
        if (!active) return;

        if (rememberedEmail) setEmail(rememberedEmail);
        if (rememberedPhone) setPhone(rememberedPhone);

        if (sessionError) {
          setError("No se pudo comprobar la sesión. Inténtalo de nuevo.");
        } else if (data.session?.user) {
          window.location.replace("/auth/redirect");
          return;
        }
      } catch {
        if (active) {
          setError("No se pudo conectar para comprobar la sesión.");
        }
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
    if (!isOnline || !navigator.onLine) {
      setError("Necesitas conexión a internet para iniciar sesión.");
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    if (method === "email" && !cleanEmail) {
      setError("Escribe tu correo electrónico.");
      return;
    }
    if (method === "phone" && !/^\+[1-9]\d{7,14}$/.test(cleanPhone)) {
      setError("Escribe el teléfono en formato internacional, por ejemplo +573001234567.");
      return;
    }

    try {
      window.localStorage.setItem(
        method === "email" ? REMEMBERED_LOGIN_EMAIL_KEY : REMEMBERED_LOGIN_PHONE_KEY,
        method === "email" ? cleanEmail : cleanPhone,
      );
    } catch {
      console.warn("No se pudo guardar el dato para el próximo inicio de sesión.");
    }

    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      if (method === "email") {
        const emailRedirectTo = new URL("/auth/callback", window.location.origin).toString();
        const { error: authError } = await supabase.auth.signInWithOtp({
          email: cleanEmail,
          options: {
            shouldCreateUser: false,
            emailRedirectTo,
          },
        });

        if (authError) {
          setError(loginErrorMessage(authError.message, method));
          return;
        }

        setNotice("Si la cuenta existe, enviamos un enlace de acceso. Revisa tu correo y la carpeta de spam.");
        return;
      }

      const { error: authError } = await supabase.auth.signInWithOtp({
        phone: cleanPhone,
        options: { shouldCreateUser: false },
      });

      if (authError) {
        setError(loginErrorMessage(authError.message, method));
        return;
      }

      setPhoneCodeSent(true);
      setNotice("Si el teléfono está asociado a una cuenta, recibirás un código SMS.");
    } catch {
      setError("No se pudo conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyPhoneCode = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading) return;
    if (!isOnline || !navigator.onLine) {
      setError("Necesitas conexión a internet para verificar el código.");
      return;
    }

    const cleanPhone = phone.trim();
    const cleanCode = phoneCode.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      setError("Escribe el código de 6 dígitos que recibiste por SMS.");
      return;
    }

    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      const { data, error: authError } = await supabase.auth.verifyOtp({
        phone: cleanPhone,
        token: cleanCode,
        type: "sms",
      });

      if (authError) {
        setError(loginErrorMessage(authError.message, method));
        return;
      }

      if (!data.user?.email || !data.user.email_confirmed_at) {
        await supabase.auth.signOut();
        setError("La cuenta debe tener un correo confirmado vinculado para usar el panel.");
        return;
      }

      window.location.replace("/auth/redirect");
    } catch {
      setError("No se pudo verificar el código. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <main className="min-h-screen bg-[#e5e0d7] flex items-center justify-center p-4">
        <div className="rounded-3xl bg-[#f1eee7] px-8 py-6 shadow-xl border border-[#d8d2c7]">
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
          ? "El enlace de acceso no es válido o ya venció. Solicita uno nuevo."
          : null;

  return (
    <div className="min-h-screen bg-[#e5e0d7] flex flex-col items-center justify-center p-4 font-sans">
      <div className="w-full max-w-[420px] bg-[#f1eee7] rounded-[3rem] shadow-[0_24px_60px_rgba(0,0,0,0.16)] p-8 sm:p-10 border-2 border-[#d8d2c7]">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black italic uppercase tracking-tighter text-black">
            Origenes <span className="text-orange-600">Kicks</span>
          </h1>
          <p className="text-black text-[10px] font-bold uppercase tracking-widest mt-2">
            Commerce OS — Acceso a Módulos
          </p>
          <p className="mt-2 text-[11px] font-medium text-gray-700">
            Accede sin contraseña con un enlace o un código de un solo uso.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-5" role="group" aria-label="Método de acceso">
          <button
            type="button"
            onClick={() => {
              setMethod("email");
              setError(null);
              setNotice(null);
            }}
            aria-pressed={method === "email"}
            className={`rounded-xl border-2 p-3 text-xs font-black uppercase transition-colors ${
              method === "email" ? "border-black bg-black text-white" : "border-[#d3cdc2] text-gray-700"
            }`}
          >
            Correo
          </button>
          <button
            type="button"
            onClick={() => {
              setMethod("phone");
              setError(null);
              setNotice(null);
            }}
            aria-pressed={method === "phone"}
            className={`rounded-xl border-2 p-3 text-xs font-black uppercase transition-colors ${
              method === "phone" ? "border-black bg-black text-white" : "border-[#d3cdc2] text-gray-700"
            }`}
          >
            Teléfono
          </button>
        </div>

        <form
          onSubmit={method === "phone" && phoneCodeSent ? handleVerifyPhoneCode : handleLogin}
          className="space-y-5"
        >
          {method === "email" ? (
            <div className="space-y-2">
              <label htmlFor="login-email" className="text-[10px] font-black uppercase text-black ml-2">
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600" size={18} />
                <input
                  id="login-email"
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
          ) : (
            <>
              <div className="space-y-2">
                <label htmlFor="login-phone" className="text-[10px] font-black uppercase text-black ml-2">
                  Teléfono en formato internacional
                </label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600" size={18} />
                  <input
                    id="login-phone"
                    type="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="+573001234567"
                    required
                    autoComplete="tel"
                    inputMode="tel"
                    disabled={phoneCodeSent}
                    className="w-full pl-12 p-4 bg-[#e7e2d9] text-black placeholder:text-gray-500 rounded-2xl border-2 border-[#d3cdc2] focus:border-orange-600 outline-none transition-all font-bold text-sm disabled:opacity-70"
                  />
                </div>
              </div>
              {phoneCodeSent && (
                <div className="space-y-2">
                  <label htmlFor="phone-code" className="text-[10px] font-black uppercase text-black ml-2">
                    Código SMS
                  </label>
                  <input
                    id="phone-code"
                    type="text"
                    value={phoneCode}
                    onChange={(event) => setPhoneCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="000000"
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    className="w-full p-4 bg-[#e7e2d9] text-black placeholder:text-gray-500 rounded-2xl border-2 border-[#d3cdc2] focus:border-orange-600 outline-none transition-all font-bold text-sm tracking-[0.4em]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setPhoneCodeSent(false);
                      setPhoneCode("");
                      setError(null);
                      setNotice(null);
                    }}
                    className="ml-2 text-xs font-bold text-orange-700 hover:underline"
                  >
                    Cambiar teléfono
                  </button>
                </div>
              )}
            </>
          )}

          {(error || mappedQueryError) && (
            <p
              role="alert"
              className="text-red-700 text-[11px] bg-red-50 border border-red-200 rounded-xl py-3 px-3 font-bold text-center"
            >
              {error || mappedQueryError}
            </p>
          )}
          {notice && (
            <p
              role="status"
              className="text-green-800 text-[11px] bg-green-50 border border-green-200 rounded-xl py-3 px-3 font-bold text-center"
            >
              {notice}
            </p>
          )}
          {!isOnline && (
            <p role="status" className="text-center text-xs font-semibold text-amber-700">
              Sin conexión. El inicio de sesión necesita internet.
            </p>
          )}

          {method === "phone" && phoneCodeSent && (
            <button
              type="button"
              onClick={() => {
                setPhoneCodeSent(false);
                setPhoneCode("");
                setError(null);
                setNotice(null);
              }}
              className="w-full text-xs font-bold text-orange-700 hover:underline"
            >
              Enviar otro código
            </button>
          )}

          <button
            type="submit"
            disabled={loading || !isOnline}
            className="w-full bg-black text-white p-5 rounded-2xl font-black uppercase italic hover:bg-orange-600 transition-colors shadow-xl mt-4 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading
              ? "Procesando..."
              : !isOnline
                ? "Sin conexión"
                : method === "email"
                  ? "Enviar enlace de acceso"
                  : phoneCodeSent
                    ? "Verificar código"
                    : "Enviar código SMS"}
            {!loading && isOnline && <ArrowRight size={16} />}
          </button>

          <div className="text-center">
            <Link
              href="/forgot-password"
              className="text-xs font-bold text-orange-700 hover:underline"
            >
              ¿Problemas para acceder? Recuperar contraseña
            </Link>
          </div>
        </form>

        <div className="mt-8 text-center border-t border-[#d8d2c7] pt-6">
          <p className="text-[10px] font-bold uppercase tracking-wide text-gray-600">
            ¿Quieres registrarte como cliente?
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
