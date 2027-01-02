"use client";

import React, { useState } from "react";
import { createStore } from "@/lib/actions/store";
import { Store, Phone, MapPin, CheckCircle2, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useRouter } from "next/navigation";

export default function CreateStoreCard({ isOwner }: { isOwner: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Medellín");
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [error, setError] = useState("");

  if (!isOwner) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!name.trim()) {
      setError("El nombre de la tienda es obligatorio.");
      return;
    }
    if (!phone.trim()) {
      setError("El teléfono de contacto es obligatorio.");
      return;
    }

    setLoading(true);
    try {
      const res = await createStore({
        name,
        phone,
        address,
        city,
      });

      if (res.success) {
        setSuccessMessage(`¡Tienda "${res.store?.name ?? name}" creada con éxito!`);
        setName("");
        setPhone("");
        setAddress("");
        router.refresh();
      } else {
        setError(res.error || "No se pudo crear la tienda.");
      }
    } catch (err) {
      console.error("Error creando tienda:", err);
      setError("Error de conexión al crear la tienda.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-[#0e1525] p-6 text-slate-100 shadow-xl space-y-4">
      <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#cca758]/20 text-[#cca758]">
          <PlusCircle size={20} />
        </div>
        <div>
          <h2 className="text-base font-black uppercase tracking-tight text-white">Crear Nueva Tienda / Local</h2>
          <p className="text-xs text-slate-400">Registra una nueva sucursal o punto físico en el sistema.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">Nombre de la Tienda</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Orígenes Kicks Norte"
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
                placeholder="Ej. 3001234567"
                className="w-full rounded-xl border border-slate-700 bg-[#090e1a] p-3 pl-10 text-sm text-white outline-none focus:border-[#cca758]"
              />
            </div>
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
            <label className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">Dirección</label>
            <div className="relative">
              <MapPin size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Ej. Carrera 45 # 70-12"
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
            <PlusCircle size={16} />
            {loading ? "Creando tienda..." : "Registrar Nueva Tienda"}
          </Button>
        </div>
      </form>
    </div>
  );
}
