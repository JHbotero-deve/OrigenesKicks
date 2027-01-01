"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Mail } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(result.error || "No se pudo procesar la solicitud.");
        return;
      }
      setMessage(result.message || "Revisa tu correo para continuar.");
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
          <Mail className="mx-auto mb-4 text-[#cca758]" size={34} />
          <h1 className="text-2xl font-black uppercase text-white">Recuperar contraseña</h1>
          <p className="mt-2 text-sm text-slate-400">Escribe el correo registrado en tu cuenta del equipo.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
            Correo electrónico
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" className="mt-2 w-full rounded-xl border border-slate-700 bg-[#080d18] p-4 text-sm text-white outline-none focus:border-[#cca758]" placeholder="usuario@empresa.com" />
          </label>
          {message && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">{message}</p>}
          {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p>}
          <button type="submit" disabled={loading} className="w-full rounded-xl bg-[#cca758] p-4 text-xs font-black uppercase tracking-wider text-slate-950 disabled:opacity-50">{loading ? "Enviando..." : "Enviar enlace de recuperación"}</button>
        </form>
        <Link href="/login" className="mt-6 flex items-center justify-center gap-2 text-sm font-bold text-slate-300 hover:text-[#cca758]"><ArrowLeft size={16} /> Volver al ingreso</Link>
      </section>
    </main>
  );
}