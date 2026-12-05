"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const isOnline = useOnlineStatus();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");
  const error =
    searchParams.get("error") === "link"
      ? "El enlace de recuperación no es válido o ya expiró. Solicita uno nuevo."
      : formError;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (loading) return;

    setMessage("");
    setFormError("");

    if (!isOnline || !navigator.onLine) {
      setFormError("Necesitas conexión a internet para cambiar tu contraseña.");
      return;
    }
    if (password.length < 8) {
      setFormError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (password !== confirmation) {
      setFormError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) {
        setFormError("No se pudo validar el enlace. Solicita uno nuevo e inténtalo otra vez.");
        return;
      }
      if (!data.session) {
        setFormError("El enlace no es válido o ya expiró. Solicita uno nuevo.");
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setFormError("No fue posible actualizar la contraseña. Solicita un nuevo enlace e inténtalo otra vez.");
        return;
      }

      setMessage("Contraseña actualizada correctamente. Ya puedes continuar.");
      setPassword("");
      setConfirmation("");
    } catch {
      setFormError("No se pudo conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.");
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
            Nueva contraseña
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Usa al menos 8 caracteres para proteger tu cuenta.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <label
            htmlFor="new-password"
            className="block text-xs font-black uppercase tracking-wide text-gray-700"
          >
            Nueva contraseña
            <div className="relative mt-2">
              <input
                id="new-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-2xl border border-gray-300 bg-white p-4 pr-12 text-sm font-semibold text-gray-900 outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-100"
                autoComplete="new-password"
                required
                minLength={8}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                aria-pressed={showPassword}
                className="absolute right-4 top-1/2 -translate-y-1/2 rounded p-1 text-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>

          <label
            htmlFor="confirm-password"
            className="block text-xs font-black uppercase tracking-wide text-gray-700"
          >
            Confirmar contraseña
            <div className="relative mt-2">
              <input
                id="confirm-password"
                type={showConfirmation ? "text" : "password"}
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                className="w-full rounded-2xl border border-gray-300 bg-white p-4 pr-12 text-sm font-semibold text-gray-900 outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-100"
                autoComplete="new-password"
                required
                minLength={8}
              />
              <button
                type="button"
                onClick={() => setShowConfirmation((visible) => !visible)}
                aria-label={showConfirmation ? "Ocultar confirmación" : "Mostrar confirmación"}
                aria-pressed={showConfirmation}
                className="absolute right-4 top-1/2 -translate-y-1/2 rounded p-1 text-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600"
              >
                {showConfirmation ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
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
              {error.includes("enlace") && (
                <>
                  {" "}
                  <Link href="/forgot-password" className="underline">
                    Solicitar otro
                  </Link>
                </>
              )}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !isOnline}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-600 p-4 font-black uppercase text-white transition hover:bg-orange-700 disabled:opacity-50"
          >
            {loading ? "Actualizando..." : "Cambiar contraseña"}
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

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#F8F9FA] px-4 py-8">
          <p role="status" className="text-sm font-semibold text-gray-600">
            Cargando...
          </p>
        </main>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
