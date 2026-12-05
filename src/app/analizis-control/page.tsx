import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth-guard";

export default async function AnalizisCorePanel() {
  const { ok } = await requireRole(["OWNER"]);
  if (!ok) redirect("/login?error=required");

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0F0F12] p-6 text-[#E0E0E6]">
      <section className="max-w-xl rounded-3xl border border-white/10 bg-[#16161D] p-8 text-center">
        <h1 className="text-xl font-black uppercase italic">AnalizisEstudio</h1>
        <p className="mt-4 text-sm leading-6 text-white/70">
          Este módulo todavía no está conectado a servicios de análisis o licencias.
          No muestra métricas reales ni ejecuta acciones.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex rounded-xl bg-white px-5 py-3 text-xs font-black uppercase text-black hover:bg-orange-500"
        >
          Volver al dashboard
        </Link>
      </section>
    </main>
  );
}
