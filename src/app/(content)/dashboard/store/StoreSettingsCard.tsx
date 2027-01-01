"use client";

import React, { useState } from "react";
import { updateStoreSettings } from "@/lib/actions/store";
import { Store, Phone, MapPin, CheckCircle2, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface StoreSettingsCardProps {
  store: {
    id: string;
    name: string;
    phone: string | null;
    address: string | null;
    city: string | null;
  };
  role: string | null;
}

export default function StoreSettingsCard({ store, role }: StoreSettingsCardProps) {
  const [name, setName] = useState(store.name || "");
  const [phone, setPhone] = useState(store.phone || "");
  const [address, setAddress] = useState(store.address || "");
  const [city, setCity] = useState(store.city || "Medellín");
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [error, setError] = useState("");

  const canEdit = role === "OWNER" || role === "ADMIN";

  if (!canEdit) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!name.trim()) {
      setError("El nombre del local es obligatorio.");
      return;
    }
    if (!phone.trim()) {
      setError("El teléfono de contacto del local es obligatorio.");
      return;
    }

    setLoading(true);
    try {
      const res = await updateStoreSettings({
        storeId: store.id,
        name,
        phone,
        address,
        city,
      });

      if (res.success) {
        setSuccessMessage("Configuración del local guardada correctamente.");
      } else {
        setError(res.error || "No se pudo guardar la configuración.");
      }
    } catch (err) {
      console.error("Error guardando tienda:", err);
      setError("Error de conexión al guardar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-6 text-slate-100 shadow-xl space-y-4">
      <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#cca758]/20 text-[#cca758]">
          <Store size={20} />
        </div>
        <div>
          <h2 className="text-base font-black uppercase tracking-tight text-white">Configuración del Local</h2>
          <p className="text-xs text-slate-400">Configura el nombre, teléfono y dirección de tu negocio.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">Nombre del Local / Tienda</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Orígenes Kicks Centro"
              className="w-full rounded-xl border border-slate-700 bg-[#090e1a] p-3 text-sm text-white outline-none focus:border-[#cca758]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">Teléfono de contacto</label>
            <div className="relative">
              <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ej. 3001234567 o +573001234567"
                className="w-full rounded-xl border border-slate-700 bg-[#090e1a] p-3 pl-10 text-sm text-white outline-none focus:border-[#cca758]"
              />
            </div>
            <p className="mt-1 text-[10px] text-slate-500">Número de contacto registrado para este local.</p>
          </div>

          <div>
            <label className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">Ciudad</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ej. Medellín"
              className="w-full rounded-xl border border-slate-700 bg-[#090e1a] p-3 text-sm text-white outline-none focus:border-[#cca758]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">Dirección del Local</label>
            <div className="relative">
              <MapPin size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Ej. Calle 50 # 40-20"
                className="w-full rounded-xl border border-slate-700 bg-[#090e1a] p-3 pl-10 text-sm text-white outline-none focus:border-[#cca758]"
              />
            </div>
          </div>
        </div>

        {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-bold text-red-400">{error}</div>}
        {successMessage && <div role="status" className="rounded-xl border border-[#cca758]/30 bg-[#cca758]/10 p-3 text-xs font-bold text-[#cca758] flex items-center gap-2"><CheckCircle2 size={16} />{successMessage}</div>}

        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 rounded-xl bg-[#cca758] px-6 py-3 text-xs font-black uppercase text-slate-950 hover:bg-[#a3db30] disabled:opacity-50"
          >
            <Save size={16} />
            {loading ? "Guardando..." : "Guardar Configuración"}
          </Button>
        </div>
      </form>
    </div>
  );
}
