"use client";

import React, { useState } from "react";
import { updateStoreSettings } from "@/lib/actions/store";
import { Store, Phone, MapPin, CheckCircle2, Save, Palette, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { DEFAULT_STOREFRONT_SETTINGS, getStorefrontStyle, normalizeStorefrontSettings, STOREFRONT_PRESETS, type StorefrontPreset, type StorefrontSettings } from "@/lib/storefront-theme";

interface StoreSettingsCardProps {
  store: {
    id: string;
    name: string;
    phone: string | null;
    address: string | null;
    city: string | null;
    storefrontSettings: unknown;
  };
  role: string | null;
}

export default function StoreSettingsCard({ store, role }: StoreSettingsCardProps) {
  const [name, setName] = useState(store.name || "");
  const [phone, setPhone] = useState(store.phone || "");
  const [address, setAddress] = useState(store.address || "");
  const [city, setCity] = useState(store.city || "Medellín");
  const [appearance, setAppearance] = useState<StorefrontSettings>(() => normalizeStorefrontSettings(store.storefrontSettings));
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [error, setError] = useState("");
  const canEdit = role === "OWNER" || role === "ADMIN";
  if (!canEdit) return null;

  const updateAppearance = (field: keyof StorefrontSettings, value: string) => setAppearance((current) => ({ ...current, [field]: value }));
  const selectPreset = (preset: StorefrontPreset) => setAppearance({ preset, ...STOREFRONT_PRESETS[preset], backgroundImageUrl: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");
    if (!name.trim()) return setError("El nombre del local es obligatorio.");
    if (!phone.trim()) return setError("El teléfono de contacto del local es obligatorio.");
    setLoading(true);
    try {
      const res = await updateStoreSettings({ storeId: store.id, name, phone, address, city, storefrontSettings: appearance });
      if (res.success) setSuccessMessage("Configuración del local y apariencia guardadas correctamente.");
      else setError(res.error || "No se pudo guardar la configuración.");
    } catch (err) {
      console.error("Error guardando tienda:", err);
      setError("Error de conexión al guardar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#0e1525] p-6 text-slate-100 shadow-xl">
      <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#cca758]/20 text-[#cca758]"><Store size={20} /></div>
        <div>
          <h2 className="text-base font-black uppercase tracking-tight text-white">Configuración del local</h2>
          <p className="text-xs text-slate-400">Datos del negocio y apariencia de la tienda online.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="space-y-4">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-300">Información del local</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label">Nombre del local / tienda</label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Orígenes Kicks Centro" className="field-input" />
            </div>
            <div>
              <label className="field-label">Teléfono de contacto</label>
              <div className="relative">
                <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Ej. 3001234567" className="field-input pl-10" />
              </div>
            </div>
            <div>
              <label className="field-label">Ciudad</label>
              <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ej. Medellín" className="field-input" />
            </div>
            <div>
              <label className="field-label">Dirección del local</label>
              <div className="relative">
                <MapPin size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Ej. Calle 50 # 40-20" className="field-input pl-10" />
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-4 border-t border-slate-800 pt-5">
          <div className="flex items-center gap-2"><Palette size={17} className="text-[#cca758]" /><div><h3 className="text-sm font-black uppercase text-white">Personalización de la tienda</h3><p className="text-xs text-slate-400">Elige un estilo y ajusta sus colores sin escribir CSS.</p></div></div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {(Object.keys(STOREFRONT_PRESETS) as StorefrontPreset[]).map((preset) => {
              const option = STOREFRONT_PRESETS[preset];
              const selected = appearance.preset === preset;
              return <button key={preset} type="button" onClick={() => selectPreset(preset)} aria-pressed={selected} className={`rounded-xl border p-3 text-left transition ${selected ? "border-[#cca758] ring-1 ring-[#cca758]" : "border-slate-700 hover:border-slate-500"}`}>
                <span className="mb-2 flex h-10 overflow-hidden rounded-lg"><span className="flex-1" style={{ backgroundColor: option.backgroundColor }} /><span className="flex-1" style={{ backgroundColor: option.surfaceColor }} /><span className="w-3" style={{ backgroundColor: option.primaryColor }} /></span>
                <span className="text-xs font-bold text-white">{option.label}</span>
                {selected && <span className="mt-1 block text-[10px] font-bold text-[#cca758]">Seleccionado</span>}
              </button>;
            })}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {([{ field: "primaryColor", label: "Color principal" }, { field: "backgroundColor", label: "Fondo" }, { field: "surfaceColor", label: "Tarjetas" }, { field: "textColor", label: "Texto" }] as const).map(({ field, label }) => <label key={field} className="space-y-2 rounded-xl border border-slate-800 bg-[#090e1a] p-3"><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</span><input type="color" value={appearance[field]} onChange={(e) => updateAppearance(field, e.target.value)} className="h-9 w-full cursor-pointer rounded-lg border-0 bg-transparent" /><span className="block text-[10px] text-slate-500">{appearance[field]}</span></label>)}
          </div>
          <div>
            <label className="field-label">Imagen de fondo (URL HTTPS, opcional)</label>
            <input type="url" value={appearance.backgroundImageUrl} onChange={(e) => updateAppearance("backgroundImageUrl", e.target.value)} placeholder="https://..." className="field-input" />
            <p className="mt-1 text-[10px] text-slate-500">Usa una imagen alojada en una dirección HTTPS. Déjalo vacío para usar solo el fondo de color.</p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-slate-700" style={getStorefrontStyle(appearance)}>
            <div className="p-4" style={{ backgroundColor: "var(--store-surface)" }}>
              <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--store-primary)" }}>Vista previa de tu tienda</p>
              <h4 className="mt-2 text-xl font-black" style={{ color: "var(--store-text)" }}>{name || "Nombre de tu tienda"}</h4>
              <p className="mt-1 text-xs" style={{ color: "var(--store-text)" }}>Tu marca, tu identidad visual.</p>
              <span className="mt-4 inline-flex rounded-full px-4 py-2 text-xs font-black" style={{ backgroundColor: "var(--store-primary)", color: appearance.preset === "blanco" || appearance.preset === "arena" ? "#FFFFFF" : "#111827" }}>Explorar tienda</span>
            </div>
          </div>
          <button type="button" onClick={() => setAppearance(DEFAULT_STOREFRONT_SETTINGS)} className="inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-white"><RotateCcw size={14} />Restaurar apariencia original</button>
        </section>

        {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-bold text-red-400">{error}</div>}
        {successMessage && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-bold text-emerald-400"><CheckCircle2 size={16} />{successMessage}</div>}
        <div className="flex justify-end border-t border-slate-800 pt-4"><Button type="submit" disabled={loading} className="flex items-center gap-2 rounded-xl bg-[#cca758] px-6 py-3 text-xs font-black uppercase text-slate-950 hover:bg-[#a3db30] disabled:opacity-50"><Save size={16} />{loading ? "Guardando..." : "Guardar configuración"}</Button></div>
      </form>
    </div>
  );
}
