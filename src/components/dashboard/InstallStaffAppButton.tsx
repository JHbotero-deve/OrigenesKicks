"use client";
import NextImage from "next/image";

import React, { useEffect, useState } from "react";
import { Download, Smartphone, CheckCircle2, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export const InstallStaffAppButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    // Cambiar el manifest activo a /admin-manifest.json en pantallas internas del equipo
    const manifestLink = document.querySelector("link[rel=\"manifest\"]");
    if (manifestLink) manifestLink.setAttribute("href", "/admin-manifest.json");
    const iconLink = document.querySelector("link[rel=\"apple-touch-icon\"]");
    if (iconLink) iconLink.setAttribute("href", "/admin-logo.svg");

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", () => setInstalled(true));
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") setInstalled(true);
      setDeferredPrompt(null);
      return;
    }
    setShowGuide(true);
  };

  if (installed) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] font-bold text-emerald-300">
        <CheckCircle2 size={15} />
        <span>App OK Admin instalada</span>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleInstall}
        className={
          compact
            ? "flex w-full items-center gap-2.5 rounded-xl border border-[#b6f23a]/35 bg-[#b6f23a]/12 px-3 py-2.5 text-left text-xs font-extrabold text-[#b6f23a] transition hover:bg-[#b6f23a]/20"
            : "inline-flex items-center gap-2.5 rounded-2xl border border-[#b6f23a]/40 bg-[#0d1626] px-4 py-3 text-xs font-black uppercase tracking-wide text-[#b6f23a] shadow-[0_0_24px_rgba(182,242,58,0.14)] transition hover:bg-[#b6f23a] hover:text-slate-950"
        }
      >
        <NextImage src="/admin-logo.svg" alt="OK Admin" width={28} height={28} className="h-7 w-7 shrink-0 rounded-lg" />
        <span className="flex-1 leading-tight">
          Descargar App Equipo
          <span className="block text-[10px] font-semibold opacity-80">Admin · Inventario · Ventas</span>
        </span>
        <Download size={15} className="shrink-0" />
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-sm rounded-3xl border border-slate-700 bg-[#0d1424] p-6 text-slate-100 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="Cerrar"
              className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X size={18} />
            </button>
            <div className="flex items-center gap-3">
              <NextImage src="/admin-logo.svg" alt="OK Admin" width={56} height={56} className="h-14 w-14 rounded-2xl border border-[#b6f23a]/40" />
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-[#b6f23a]">App Interna</p>
                <h3 className="font-[Space_Grotesk] text-lg font-black text-white">OK · Admin &amp; Ops</h3>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300">
              Instala el acceso directo exclusivo para el equipo de trabajo (dueño, administradores, inventario y domiciliarios):
            </p>
            <ul className="mt-3 space-y-2 rounded-2xl border border-slate-800 bg-[#080d18] p-3.5 text-xs text-slate-200">
              <li className="flex items-start gap-2">
                <Smartphone size={15} className="mt-0.5 shrink-0 text-[#b6f23a]" />
                <span><strong>Android (Chrome):</strong> Toca los 3 puntos arriba a la derecha → <em>&quot;Instalar aplicación&quot;</em> o <em>&quot;Agregar a pantalla principal&quot;</em>.</span>
              </li>
              <li className="flex items-start gap-2">
                <Smartphone size={15} className="mt-0.5 shrink-0 text-cyan-400" />
                <span><strong>iPhone (Safari):</strong> Toca el botón <em>Compartir</em> → <em>&quot;Agregar a inicio&quot;</em>.</span>
              </li>
            </ul>
            <a
              href="/admin-logo.svg"
              download="OK-Admin-Logo.svg"
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#b6f23a] py-2.5 text-xs font-black uppercase text-slate-950"
            >
              <Download size={14} /> Descargar Logo Oficial (SVG)
            </a>
          </div>
        </div>
      )}
    </>
  );
};


