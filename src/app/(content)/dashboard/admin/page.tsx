"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, ShieldCheck, Trash2, UserPlus } from "lucide-react";

type StaffRole = "OWNER" | "ADMIN" | "SELLER" | "DELIVERY";

interface StaffMember {
  id: string;
  email: string;
  name: string | null;
  role: StaffRole;
  workStoreId: string | null;
  workStore: { id: string; name: string } | null;
}

interface StoreOption {
  id: string;
  name: string;
}

const ROLE_LABELS: Record<StaffRole, string> = {
  OWNER: "Dueño",
  ADMIN: "Administrador",
  SELLER: "Cajero",
  DELIVERY: "Domiciliario",
};

const ROLE_BADGE: Record<StaffRole, string> = {
  OWNER: "bg-[#17271a] text-[#b6f23a]",
  ADMIN: "bg-[#142733] text-[#37d7ff]",
  SELLER: "bg-[#2b2113] text-[#ffb84a]",
  DELIVERY: "bg-[#211d3d] text-[#8d78ff]",
};

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [stores, setStores] = useState<StoreOption[]>([]);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"ADMIN" | "SELLER" | "DELIVERY">("ADMIN");
  const [workStoreId, setWorkStoreId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function loadStaff(showLoading = false) {
    if (showLoading) setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/staff", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setError(data?.error || "Solo el dueño puede administrar el equipo.");
        return;
      }
      setStaff(data.staff || []);
      setStores(data.stores || []);
    } catch {
      setError("No se pudo cargar el equipo registrado.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadStaff(false);
    });
  }, []);

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      setError("Ingresa un correo electrónico válido.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          name: name.trim(),
          role,
          workStoreId: workStoreId || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setError(data?.error || "No se pudo guardar el registro.");
        return;
      }

      setEmail("");
      setName("");
      setWorkStoreId("");
      setMessage(`Acceso habilitado para ${cleanEmail} (${ROLE_LABELS[role]}). Recibirá un enlace seguro al iniciar sesión en /login.`);
      await loadStaff(true);
    } catch {
      setError("Error de conexión al guardar.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRevoke(member: StaffMember) {
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/staff?id=${encodeURIComponent(member.id)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setError(data?.error || "No se pudo quitar el acceso.");
        return;
      }
      setMessage(`Acceso revocado para ${member.email}.`);
      await loadStaff(true);
    } catch {
      setError("Error de conexión al revocar acceso.");
    }
  }

  return (
    <div className="min-h-screen px-5 py-6 sm:px-8 space-y-6">
      <header className="flex flex-col justify-between gap-4 border-b border-[#202936] pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.08em]">
            <span className="text-[#5f6978]">Commerce OS</span>
            <span className="text-[#5f6978]">/</span>
            <span className="text-[#b6f23a]">Administración</span>
          </div>
          <h1 className="mt-1 font-['Space_Grotesk'] text-[26px] text-[#f5f7fa]">
            Equipo y accesos rápidos
          </h1>
          <p className="mt-1 text-xs text-[#8c97a8]">
            Registra administradores, cajeros y domiciliarios. Cada persona valida su correo con un enlace seguro para ingresar.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="flex h-[38px] items-center gap-2 rounded-[10px] border border-[#2c3747] bg-[#161d29] px-4 text-xs font-bold text-[#f5f7fa]"
        >
          <ArrowLeft size={15} /> Volver al resumen
        </Link>
      </header>

      <section className="dashboard-card p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <UserPlus size={18} className="text-[#b6f23a]" />
          <h2 className="dashboard-title">Registrar o actualizar acceso</h2>
        </div>

        <form onSubmit={handleSave} className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <div className="xl:col-span-2">
            <label className="block text-[10px] font-bold uppercase text-[#8c97a8] mb-1.5">
              Correo electrónico
            </label>
            <div className="relative">
              <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5f6978]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="empleado@correo.com"
                className="h-[42px] w-full rounded-[10px] border border-[#2c3747] bg-[#0e121a] pl-10 pr-3 text-xs text-[#f5f7fa] outline-none focus:border-[#b6f23a]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-[#8c97a8] mb-1.5">
              Nombre (opcional)
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Carlos Pérez"
              className="h-[42px] w-full rounded-[10px] border border-[#2c3747] bg-[#0e121a] px-3 text-xs text-[#f5f7fa] outline-none focus:border-[#b6f23a]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-[#8c97a8] mb-1.5">
              Rol
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as "ADMIN" | "SELLER" | "DELIVERY")}
              className="h-[42px] w-full rounded-[10px] border border-[#2c3747] bg-[#0e121a] px-3 text-xs text-[#f5f7fa] outline-none focus:border-[#b6f23a]"
            >
              <option value="ADMIN">Administrador</option>
              <option value="SELLER">Cajero</option>
              <option value="DELIVERY">Domiciliario</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-[#8c97a8] mb-1.5">
              Tienda (opcional)
            </label>
            <select
              value={workStoreId}
              onChange={(e) => setWorkStoreId(e.target.value)}
              className="h-[42px] w-full rounded-[10px] border border-[#2c3747] bg-[#0e121a] px-3 text-xs text-[#f5f7fa] outline-none focus:border-[#b6f23a]"
            >
              <option value="">Todas / Sin asignar</option>
              {stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 xl:col-span-5 flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="text-xs">
              {error && <span className="font-semibold text-[#ff6b6b]">{error}</span>}
              {message && <span className="font-semibold text-[#b6f23a]">{message}</span>}
            </div>
            <button
              type="submit"
              disabled={saving}
              className="flex h-[40px] items-center gap-2 rounded-[10px] bg-[#b6f23a] px-5 text-xs font-bold text-black disabled:opacity-50"
            >
              <ShieldCheck size={15} />
              {saving ? "Guardando..." : "Guardar acceso"}
            </button>
          </div>
        </form>
      </section>

      <section className="dashboard-card overflow-x-auto p-5 sm:p-6">
        <h2 className="dashboard-title mb-4">Correos habilitados</h2>
        {loading ? (
          <p className="py-6 text-xs text-[#8c97a8]">Cargando equipo...</p>
        ) : staff.length === 0 ? (
          <p className="py-6 text-xs text-[#8c97a8]">Aún no hay registros.</p>
        ) : (
          <div className="min-w-[640px]">
            <div className="grid grid-cols-[1.3fr_1fr_130px_1fr_90px] border-b border-[#202936] py-3 text-[9px] font-bold uppercase text-[#5f6978]">
              <span>Correo</span>
              <span>Nombre</span>
              <span>Rol</span>
              <span>Tienda</span>
              <span className="text-right">Acción</span>
            </div>
            {staff.map((member) => (
              <div
                key={member.id}
                className="grid grid-cols-[1.3fr_1fr_130px_1fr_90px] items-center border-b border-[#202936] py-3 text-xs last:border-0"
              >
                <span className="truncate font-semibold text-[#f5f7fa]">{member.email}</span>
                <span className="truncate text-[#8c97a8]">{member.name || "—"}</span>
                <span>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${ROLE_BADGE[member.role]}`}>
                    {ROLE_LABELS[member.role]}
                  </span>
                </span>
                <span className="truncate text-[#8c97a8]">{member.workStore?.name || "Global"}</span>
                <div className="text-right">
                  {member.role !== "OWNER" ? (
                    <button
                      type="button"
                      onClick={() => void handleRevoke(member)}
                      title="Quitar acceso"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#2c3747] bg-[#161d29] px-2.5 py-1.5 text-[10px] font-bold text-[#ff6b6b] hover:border-[#ff6b6b]"
                    >
                      <Trash2 size={12} /> Quitar
                    </button>
                  ) : (
                    <span className="text-[10px] text-[#5f6978]">Protegido</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
