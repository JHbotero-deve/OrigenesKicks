import Link from "next/link";

export const PromoBanner = () => (
  <section aria-label="Promoción Orígenes Kicks" className="relative isolate overflow-hidden rounded-[2rem] border border-white/10 bg-[#10151d] px-6 py-10 shadow-[0_24px_70px_rgba(0,0,0,0.35)] sm:px-10 sm:py-14 lg:px-16 lg:py-16">
    <div className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-[#cca758]/10 blur-[100px]" />
    <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-white/[0.04] blur-[90px]" />
    <div className="relative mx-auto max-w-5xl text-center">
      <span className="inline-flex items-center rounded-full border border-[#cca758]/30 bg-[#cca758]/10 px-4 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#cca758]">Orígenes Kicks · Medellín</span>
      <h1 className="mx-auto mt-5 max-w-4xl font-['Space_Grotesk'] text-3xl font-black uppercase leading-[1.04] tracking-[-0.04em] text-white sm:text-5xl lg:text-6xl">Tu estilo empieza <span className="text-[#cca758]">por los pies.</span></h1>
      <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">Descubre calzado urbano de producción nacional. Encuentra tu modelo, elige tu talla y compra con atención directa.</p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href="#catalogo-kicks" className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#cca758] px-7 py-3 text-xs font-black uppercase tracking-[0.12em] text-[#10140b] transition hover:bg-[#c8ff50]">Explorar colección</Link>
        <Link href="/posventa" className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] px-7 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white transition hover:border-white/35 hover:bg-white/[0.08]">Consultar mi pedido</Link>
      </div>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400 sm:text-[11px]"><span>Hecho en Colombia</span><span className="hidden h-1 w-1 rounded-full bg-[#cca758] sm:block" /><span>Pago al recibir según cobertura</span><span className="hidden h-1 w-1 rounded-full bg-[#cca758] sm:block" /><span>Compra como invitado</span></div>
    </div>
  </section>
);
