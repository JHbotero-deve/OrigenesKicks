"use client";

export const PromoBanner = () => (
  <section
    aria-label="Promoción Orígenes Kicks"
    className="relative isolate overflow-hidden rounded-[1.75rem] border border-[#b6f23a]/25 bg-gradient-to-br from-[#080d18] via-[#101c2c] to-[#05080e] px-5 py-8 text-center shadow-[0_24px_70px_rgba(2,10,25,0.65)] sm:rounded-[2rem] sm:px-10 sm:py-10 lg:px-14 lg:py-12"
  >
    <div className="pointer-events-none absolute -left-16 -top-24 h-64 w-64 rounded-full bg-[#b6f23a]/10 blur-[100px]" />
    <div className="pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-cyan-400/10 blur-[100px]" />
    <p className="relative mx-auto max-w-4xl font-['Space_Grotesk'] text-xl font-black uppercase leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
      ¡Producción 100% paisa, de nuestra tierra para el mundo!
    </p>
  </section>
);
