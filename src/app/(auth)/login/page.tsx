"use client";

import NextImage from "next/image";
import React, { useState, Suspense, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { InstallStaffAppButton } from "@/components/dashboard/InstallStaffAppButton";
import { ArrowRight, Lock, Mail } from "lucide-react";

function LoginFormContent() {
  const searchParams = useSearchParams();
  const passwordUpdated = searchParams.get("notice") === "password-updated";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail) || !password) {
      setError("Escribe tu correo registrado y contraseña.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/email-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data?.ok) {
        setError(data?.error || "Correo o contraseña incorrectos.");
        return;
      }
      window.location.assign(data.redirectTo || "/dashboard");
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleLogin} className="space-y-4">
      {passwordUpdated && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-center text-xs font-bold text-emerald-300">Contraseña actualizada. Ingresa con tu nueva contraseña.</p>}
      <label className="block">
        <span className="ml-1 text-[11px] font-black uppercase tracking-wider text-slate-300">Correo electrónico</span>
        <div className="relative mt-2">
          <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required className="w-full rounded-2xl border border-slate-700 bg-[#080d18] p-4 pl-12 text-sm font-bold text-white placeholder:text-slate-500 outline-none transition focus:border-[#cca758]" placeholder="usuario@origeneskicks.com" />
        </div>
      </label>
      <label className="block">
        <span className="ml-1 text-[11px] font-black uppercase tracking-wider text-slate-300">Contraseña</span>
        <div className="relative mt-2">
          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required className="w-full rounded-2xl border border-slate-700 bg-[#080d18] p-4 pl-12 text-sm font-bold text-white placeholder:text-slate-500 outline-none transition focus:border-[#cca758]" placeholder="••••••••" />
        </div>
      </label>
      <div className="text-right"><Link href="/forgot-password" className="text-xs font-bold text-[#cca758] hover:underline">¿Olvidaste tu contraseña?</Link></div>
      {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-center text-xs font-bold text-rose-300">{error}</p>}
      <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#cca758] to-emerald-400 p-4 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_8px_24px_rgba(182,242,58,0.25)] transition hover:brightness-105 disabled:opacity-50">
        {loading ? "Validando acceso..." : "Ingresar al panel"} {!loading && <ArrowRight size={16} />}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#060a14] p-4">
      <section className="w-full max-w-[440px] rounded-[2.5rem] border border-slate-800 bg-[#0e1525] p-8 shadow-[0_24px_60px_rgba(0,0,0,0.65)] sm:p-10">
        <div className="mb-8 text-center">
          <NextImage src="/admin-logo.svg" alt="OK Admin" width={64} height={64} className="mx-auto mb-3 h-16 w-16 rounded-2xl border border-[#cca758]/30 shadow-[0_0_24px_rgba(182,242,58,0.2)]" />
          <h1 className="font-['Space_Grotesk'] text-3xl font-black uppercase tracking-tight text-white">Orígenes <span className="text-[#cca758]">Kicks</span></h1>
          <p className="mt-2 text-xs font-bold uppercase tracking-widest text-slate-400">Acceso interno del equipo</p>
        </div>
        <Suspense fallback={<div className="py-4 text-center text-xs text-slate-400">Cargando...</div>}><LoginFormContent /></Suspense>
        <div className="mt-5 flex justify-center"><InstallStaffAppButton /></div>
        <p className="mt-5 text-center text-xs text-slate-400"><Link href="/" className="font-bold text-slate-300 transition hover:text-[#cca758]">Volver a la tienda</Link></p>
      </section>
    </main>
  );
}