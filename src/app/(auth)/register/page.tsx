"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Mail, User } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

export default function RegisterPage() {
  const isOnline = useOnlineStatus();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRegister(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setError("Escribe tu nombre completo.");
      return;
    }
    if (!isOnline || !navigator.onLine) {
      setError("Necesitas conexión a internet para crear la cuenta.");
      return;
    }

    setLoading(true);

    try {
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: true,
          data: { name: cleanName },
          emailRedirectTo: new URL("/auth/callback", window.location.origin).toString(),
        },
      });

      if (authError) {
        setError(
          authError.status === 429
            ? "Supabase limitó temporalmente los correos. Configura SMTP propio en Supabase para habilitar el envío normal."
            : "No se pudo solicitar el acceso. Revisa el correo e inténtalo de nuevo.",
        );
        return;
      }

      setMessage("Si el correo puede registrarse, enviaremos un enlace de acceso. Revisa tu bandeja de entrada y spam.");
    } catch {
      setError("No se pudo conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-4">
      <section className="w-full max-w-[460px] bg-white rounded-[3rem] shadow-[0_20px_50px_rgba(0,0,0,0.1)] p-8 sm:p-10 border border-gray-100">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black italic uppercase tracking-tighter">
            Crear cuenta <span className="text-orange-600">Kicks</span>
          </h1>
          <p className="mt-2 text-xs font-bold uppercase tracking-widest text-gray-600">
            Compra y consulta tus pedidos
          </p>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <label className="block">
            <span className="text-[10px] font-black uppercase text-gray-800 ml-2">Nombre</span>
            <div className="relative mt-2">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-700" size={18} />
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required
                className="w-full pl-12 p-4 bg-gray-50 text-gray-900 placeholder:text-gray-400 rounded-2xl border-2 border-transparent focus:border-black outline-none font-bold text-sm"
                placeholder="Tu nombre completo" />
            </div>
          </label>

          <label className="block">
            <span className="text-[10px] font-black uppercase text-gray-800 ml-2">Correo electrónico</span>
            <div className="relative mt-2">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-700" size={18} />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required
                className="w-full pl-12 p-4 bg-gray-50 text-gray-900 placeholder:text-gray-400 rounded-2xl border-2 border-transparent focus:border-black outline-none font-bold text-sm"
                placeholder="ejemplo@correo.com" />
            </div>
          </label>

          {error && <p role="alert" className="text-red-600 text-xs font-bold text-center">{error}</p>}
          {message && <p role="status" className="text-green-700 text-xs font-bold text-center">{message}</p>}

          <button type="submit" disabled={loading || !isOnline}
            className="w-full bg-black text-white p-5 rounded-2xl font-black uppercase italic hover:bg-gray-800 transition-colors shadow-xl flex items-center justify-center gap-2 disabled:opacity-50">
            {loading ? "Enviando enlace..." : "Crear cuenta sin contraseña"} {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-gray-600">
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="font-black text-orange-600 hover:underline">Inicia sesión</Link>
        </p>
      </section>
    </main>
  );
}
