"use client";

import { useState, type FormEvent } from "react";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

type StaffRole = "OWNER" | "ADMIN" | "SELLER" | "DELIVERY";
type ManagedUser = {
  id: string;
  name: string | null;
  email: string;
  role: string;
  workStoreName: string | null;
};
type StoreOption = { id: string; name: string };

const roleLabels: Record<string, string> = {
  OWNER: "Propietario (Dueño)",
  ADMIN: "Administrador",
  SELLER: "Cajero / Vendedor",
  DELIVERY: "Domiciliario",
  CLIENT: "Cliente",
};

export function RoleManagementTable({
  users: initialUsers,
  canManageAdmins,
  stores,
}: {
  users: ManagedUser[];
  canManageAdmins: boolean;
  stores: StoreOption[];
}) {
  const isOnline = useOnlineStatus();
  const [users, setUsers] = useState(initialUsers);
  const [selectedRoles, setSelectedRoles] = useState<Record<string, StaffRole>>({});
  const [savingUserId, setSavingUserId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ userId: string; message: string; error: boolean } | null>(null);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<StaffRole>("SELLER");
  const [newStoreId, setNewStoreId] = useState(stores[0]?.id ?? "");
  const [creatingStaff, setCreatingStaff] = useState(false);
  const [createFeedback, setCreateFeedback] = useState<{ message: string; error: boolean } | null>(null);

  const createStaff = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canManageAdmins || creatingStaff) return;
    if (!isOnline || !navigator.onLine) {
      setCreateFeedback({ message: "Necesitas conexión para registrar personal.", error: true });
      return;
    }
    if (!newStoreId) {
      setCreateFeedback({ message: "Selecciona una tienda activa.", error: true });
      return;
    }

    setCreatingStaff(true);
    setCreateFeedback(null);
    try {
      const response = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          email: newEmail,
          password: newPassword,
          role: newRole,
          workStoreId: newStoreId,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok || !result.user) {
        setCreateFeedback({ message: result.error || "No se pudo registrar el usuario.", error: true });
        return;
      }

      const saved = result.user;
      setUsers((current) => [
        { id: saved.id, name: saved.name, email: saved.email, role: saved.role, workStoreName: saved.workStore?.name ?? null },
        ...current.filter((user) => user.id !== saved.id),
      ]);
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewRole("SELLER");
      setCreateFeedback({ message: "Usuario registrado en la base de datos. Ya puede iniciar sesión con su correo y contraseña.", error: false });
    } catch {
      setCreateFeedback({ message: "No se pudo confirmar el registro. Recarga la página.", error: true });
    } finally {
      setCreatingStaff(false);
    }
  };

  const updateRole = async (user: ManagedUser) => {
    const role = selectedRoles[user.id];
    if (!role || role === user.role || savingUserId) return;
    if (!isOnline || !navigator.onLine) {
      setFeedback({ userId: user.id, message: "Necesitas conexión para cambiar roles.", error: true });
      return;
    }

    setSavingUserId(user.id);
    setFeedback(null);
    try {
      const response = await fetch("/api/staff", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, role }),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        setFeedback({
          userId: user.id,
          message: result.error || "No se pudo actualizar el rol.",
          error: true,
        });
        return;
      }

      setUsers((current) =>
        current.map((item) => (item.id === user.id ? { ...item, role } : item)),
      );
      setSelectedRoles((current) => {
        const next = { ...current };
        delete next[user.id];
        return next;
      });
      setFeedback({ userId: user.id, message: "Rol actualizado.", error: false });
    } catch {
      setFeedback({
        userId: user.id,
        message: "No se pudo confirmar el cambio.",
        error: true,
      });
    } finally {
      setSavingUserId(null);
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0e1525] text-slate-100 shadow-xl">
      {canManageAdmins && (
        <form onSubmit={createStaff} className="space-y-4 border-b border-slate-800 p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-black uppercase tracking-tight text-white">Registrar equipo o nuevo propietario</h2>
            <p className="mt-1 text-xs text-slate-400">
              Crea cuentas reales en PostgreSQL para cajeros, administradores, domiciliarios o un nuevo dueño. Entran directo con correo y contraseña.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input value={newName} onChange={(event) => setNewName(event.target.value)} required minLength={2} maxLength={100} placeholder="Nombre completo" aria-label="Nombre completo" className="rounded-xl border border-slate-700 bg-[#080d18] px-3 py-2.5 text-sm text-white placeholder:text-slate-500" />
            <input type="email" value={newEmail} onChange={(event) => setNewEmail(event.target.value)} required maxLength={150} placeholder="Correo electrónico" aria-label="Correo electrónico" className="rounded-xl border border-slate-700 bg-[#080d18] px-3 py-2.5 text-sm text-white placeholder:text-slate-500" />
            <input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required minLength={4} maxLength={100} placeholder="Contraseña inicial" aria-label="Contraseña inicial" className="rounded-xl border border-slate-700 bg-[#080d18] px-3 py-2.5 text-sm text-white placeholder:text-slate-500" />
            <select value={newRole} onChange={(event) => setNewRole(event.target.value as StaffRole)} className="rounded-xl border border-slate-700 bg-[#080d18] px-3 py-2.5 text-sm text-white" aria-label="Rol del nuevo usuario">
              <option value="SELLER">Cajero / Vendedor</option>
              <option value="ADMIN">Administrador</option>
              <option value="DELIVERY">Domiciliario</option>
              <option value="OWNER">Propietario (Nuevo Dueño)</option>
            </select>
            <select value={newStoreId} onChange={(event) => setNewStoreId(event.target.value)} required disabled={stores.length === 0} className="rounded-xl border border-slate-700 bg-[#080d18] px-3 py-2.5 text-sm text-white disabled:opacity-50" aria-label="Tienda asignada">
              <option value="">Selecciona una tienda</option>
              {stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}
            </select>
          </div>
          <button type="submit" disabled={creatingStaff || !isOnline || stores.length === 0} className="rounded-xl bg-[#b6f23a] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40">
            {creatingStaff ? "Guardando..." : "Crear usuario en base de datos"}
          </button>
          {createFeedback && <p role={createFeedback.error ? "alert" : "status"} className={`text-xs font-bold ${createFeedback.error ? "text-rose-400" : "text-emerald-400"}`}>{createFeedback.message}</p>}
        </form>
      )}
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-[#080d18] text-xs uppercase text-slate-400">
            <tr>
              <th className="px-4 py-3 font-bold">Nombre</th>
              <th className="px-4 py-3 font-bold">Correo</th>
              <th className="px-4 py-3 font-bold">Rol</th>
              <th className="px-4 py-3 font-bold">Tienda</th>
              <th className="px-4 py-3 font-bold">Cambiar rol</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {users.map((user) => {
              const canEdit =
                user.role === "SELLER" ||
                user.role === "DELIVERY" ||
                (canManageAdmins && user.role === "ADMIN");
              const selectedRole = selectedRoles[user.id] ?? (user.role as StaffRole);
              const hasChanged = selectedRole !== user.role;

              return (
                <tr key={user.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-semibold text-white">{user.name || "Sin nombre"}</td>
                  <td className="px-4 py-3 text-slate-300">{user.email}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-bold text-[#b6f23a]">
                      {roleLabels[user.role] ?? user.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{user.workStoreName ?? "Todas / Global"}</td>
                  <td className="min-w-56 px-4 py-3">
                    {canEdit ? (
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Nuevo rol para ${user.name || user.email}`}
                          value={selectedRole}
                          onChange={(event) => {
                            setSelectedRoles((current) => ({
                              ...current,
                              [user.id]: event.target.value as StaffRole,
                            }));
                            setFeedback(null);
                          }}
                          disabled={savingUserId !== null}
                          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#080d18] px-2.5 py-2 text-xs font-semibold text-white disabled:opacity-60"
                        >
                          {canManageAdmins && <option value="ADMIN">Administrador</option>}
                          <option value="SELLER">Cajero / Vendedor</option>
                          <option value="DELIVERY">Domiciliario</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => void updateRole(user)}
                          disabled={!hasChanged || savingUserId !== null || !isOnline}
                          className="rounded-lg bg-cyan-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {savingUserId === user.id ? "..." : "Guardar"}
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">Propietario principal</span>
                    )}
                    {feedback?.userId === user.id && (
                      <p
                        role={feedback.error ? "alert" : "status"}
                        className={`mt-2 text-xs font-semibold ${feedback.error ? "text-rose-400" : "text-emerald-400"}`}
                      >
                        {feedback.message}
                      </p>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {users.length === 0 && <p className="p-6 text-sm text-slate-400">No hay usuarios registrados.</p>}
    </section>
  );
}