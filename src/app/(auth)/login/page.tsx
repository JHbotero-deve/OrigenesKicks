"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      setError("Escribe un correo electrónico válido.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/email-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.ok) {
        setError(data?.error || "No se pudo iniciar sesión con este correo.");
        return;
      }

      window.location.replace("/dashboard");
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-4">
      <section className="w-full max-w-[440px] bg-white rounded-[3rem] shadow-[0_20px_50px_rgba(0,0,0,0.1)] p-8 sm:p-10 border border-gray-100">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black italic uppercase tracking-tighter">
            Orígenes <span className="text-orange-600">Kicks</span>
          </h1>
          <p className="mt-2 text-xs font-bold uppercase tracking-widest text-gray-600">
            Acceso rápido · Equipo y administración
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <label className="block">
            <span className="text-[10px] font-black uppercase text-gray-800 ml-2">
              Correo electrónico registrado
            </span>
            <div className="relative mt-2">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-700" size={18} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
                className="w-full pl-12 p-4 bg-gray-50 text-gray-900 placeholder:text-gray-400 rounded-2xl border-2 border-transparent focus:border-black outline-none font-bold text-sm"
                placeholder="dueño o equipo@correo.com"
              />
            </div>
          </label>

          {error && (
            <p role="alert" className="text-red-600 text-xs font-bold text-center">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-black text-white p-5 rounded-2xl font-black uppercase italic hover:bg-gray-800 transition-colors shadow-xl flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? "Ingresando..." : "Entrar ahora"} {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-gray-500">
          <Link href="/products" className="font-bold hover:underline">
            Volver a la tienda
          </Link>
        </p>
      </section>
    </main>
  );
}
