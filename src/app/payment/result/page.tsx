import Link from "next/link";

export default async function PaymentResultPage({ searchParams }: { searchParams: Promise<{ id?: string; tracking?: string }> }) {
  const params = await searchParams;
  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-2xl items-center justify-center px-4 py-12">
      <section className="w-full rounded-3xl border border-slate-800 bg-[#0c111d]/95 p-8 text-center shadow-xl text-slate-100">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400">Wompi</p>
        <h1 className="mt-2 text-2xl font-black uppercase italic text-white">Proceso de pago recibido</h1>
        <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-slate-400">
          {params.id ? "El pago fue enviado a validación. El estado definitivo se confirma en nuestro servidor mediante el evento de Wompi." : "El proceso de pago terminó. Usa tu código de seguimiento para consultar el estado del pedido, sin necesidad de crear una cuenta."}
        </p>
        {params.id && <p className="mt-4 break-all rounded-xl bg-[#121927] p-3 text-xs font-mono text-slate-400 border border-slate-800">Transacción: {params.id}</p>}
        {params.tracking && <div className="mt-5 rounded-2xl border-2 border-emerald-400/30 bg-emerald-500/10 p-4"><p className="text-[10px] font-black uppercase tracking-widest text-emerald-300">Código de seguimiento</p><p className="mt-1 text-xl font-black tracking-widest text-white">{params.tracking}</p><p className="mt-1 text-[10px] text-emerald-200">Guárdalo para consultar el estado de tu pedido.</p></div>}
        <Link href="/posventa" className="mt-6 inline-flex rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-6 py-3 text-xs font-black uppercase text-slate-950 hover:from-emerald-300 hover:to-teal-300 shadow-[0_4px_16px_rgba(16,185,129,0.2)]">Rastrear pedido</Link>
      </section>
    </main>
  );
}

