"use client";

import Link from "next/link";
import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(searchParams.get("error") === "link" ? "El enlace no es válido o ha vencido. Solicita uno nuevo." : "");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password.length < 8 || password.length > 128) {
      setError("La contraseña debe tener entre 8 y 128 caracteres.");
      return;
    }
    if (password !== confirmation) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) {
        setError(result.error || "No se pudo actualizar la contraseña.");
        return;
      }
      router.replace("/login?notice=password-updated");
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#060a14] p-4">
      <section className="w-full max-w-[440px] rounded-[2rem] border border-slate-800 bg-[#0e1525] p-8 shadow-2xl sm:p-10">
        <div className="mb-7 text-center">
          <Lock className="mx-auto mb-4 text-[#cca758]" size={34} />
          <h1 className="text-2xl font-black uppercase text-white">Nueva contraseña</h1>
          <p className="mt-2 text-sm text-slate-400">Crea una contraseña segura para tu cuenta interna.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
            Nueva contraseña
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} maxLength={128} autoComplete="new-password" className="mt-2 w-full rounded-xl border border-slate-700 bg-[#080d18] p-4 text-sm text-white outline-none focus:border-[#cca758]" />
          </label>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
            Confirmar contraseña
            <input type="password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required minLength={8} maxLength={128} autoComplete="new-password" className="mt-2 w-full rounded-xl border border-slate-700 bg-[#080d18] p-4 text-sm text-white outline-none focus:border-[#cca758]" />
          </label>
          {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p>}
          <button type="submit" disabled={loading} className="w-full rounded-xl bg-[#cca758] p-4 text-xs font-black uppercase tracking-wider text-slate-950 disabled:opacity-50">{loading ? "Actualizando..." : "Guardar contraseña"}</button>
        </form>
        <Link href="/forgot-password" className="mt-6 block text-center text-sm font-bold text-slate-300 hover:text-[#cca758]">Solicitar otro enlace</Link>
      </section>
    </main>
  );
}

export default function ResetPasswordPage() {
  return <Suspense fallback={<main className="flex min-h-screen items-center justify-center bg-[#060a14] text-sm text-slate-300">Cargando...</main>}><ResetPasswordForm /></Suspense>;
}