"use client";

import { useState, type FormEvent } from "react";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

type StaffRole = "ADMIN" | "SELLER" | "DELIVERY";
type ManagedUser = {
  id: string;
  name: string | null;
  email: string;
  role: string;
  workStoreName: string | null;
};
type StoreOption = { id: string; name: string };

const roleLabels: Record<string, string> = {
  OWNER: "Propietario",
  ADMIN: "Administrador",
  SELLER: "Vendedor",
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
        body: JSON.stringify({ name: newName, email: newEmail, role: newRole, workStoreId: newStoreId }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok || !result.user) {
        setCreateFeedback({ message: result.error || "No se pudo registrar el personal.", error: true });
        return;
      }

      const saved = result.user;
      setUsers((current) => [
        { id: saved.id, name: saved.name, email: saved.email, role: saved.role, workStoreName: saved.workStore?.name ?? null },
        ...current.filter((user) => user.id !== saved.id),
      ]);
      setNewName("");
      setNewEmail("");
      setNewRole("SELLER");
      setCreateFeedback({ message: "Personal registrado. Puede solicitar su enlace de acceso desde el login.", error: false });
    } catch {
      setCreateFeedback({ message: "No se pudo confirmar el registro. Recarga la página antes de intentarlo otra vez.", error: true });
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
        message: "No se pudo confirmar el cambio. Recarga la página antes de intentarlo otra vez.",
        error: true,
      });
    } finally {
      setSavingUserId(null);
    }
  };

  return (
    <section className="overflow-hidden rounded-xl border bg-white text-gray-900 shadow-sm">
      {canManageAdmins && (
        <form onSubmit={createStaff} className="space-y-4 border-b border-gray-200 p-4 sm:p-6">
          <div>
            <h2 className="text-lg font-black">Agregar personal</h2>
            <p className="mt-1 text-xs text-gray-500">Crea una cuenta de equipo sin contraseña. La persona solicitará su enlace seguro desde el login.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input value={newName} onChange={(event) => setNewName(event.target.value)} required minLength={2} maxLength={100} placeholder="Nombre completo" aria-label="Nombre completo" className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            <input type="email" value={newEmail} onChange={(event) => setNewEmail(event.target.value)} required maxLength={150} placeholder="Correo electrónico" aria-label="Correo electrónico" className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            <select value={newRole} onChange={(event) => setNewRole(event.target.value as StaffRole)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm" aria-label="Rol del nuevo usuario">
              <option value="SELLER">Vendedor</option>
              <option value="DELIVERY">Domiciliario</option>
              <option value="ADMIN">Administrador</option>
            </select>
            <select value={newStoreId} onChange={(event) => setNewStoreId(event.target.value)} required disabled={stores.length === 0} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm disabled:opacity-50" aria-label="Tienda asignada">
              <option value="">Selecciona una tienda</option>
              {stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}
            </select>
          </div>
          <button type="submit" disabled={creatingStaff || !isOnline || stores.length === 0} className="rounded-lg bg-black px-4 py-2.5 text-xs font-bold uppercase text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40">
            {creatingStaff ? "Registrando..." : "Registrar personal"}
          </button>
          {createFeedback && <p role={createFeedback.error ? "alert" : "status"} className={`text-xs font-semibold ${createFeedback.error ? "text-red-700" : "text-green-700"}`}>{createFeedback.message}</p>}
          {stores.length === 0 && <p className="text-xs font-semibold text-amber-700">No hay tiendas activas para asignar personal.</p>}
        </form>
      )}
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b bg-gray-50 text-xs uppercase">
            <tr>
              <th className="px-4 py-3 font-bold">Nombre</th>
              <th className="px-4 py-3 font-bold">Correo</th>
              <th className="px-4 py-3 font-bold">Rol</th>
              <th className="px-4 py-3 font-bold">Tienda</th>
              <th className="px-4 py-3 font-bold">Gestión de rol</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.map((user) => {
              const canEdit =
                user.role === "SELLER" ||
                user.role === "DELIVERY" ||
                (canManageAdmins && user.role === "ADMIN");
              const selectedRole = selectedRoles[user.id] ?? (user.role as StaffRole);
              const hasChanged = selectedRole !== user.role;

              return (
                <tr key={user.id}>
                  <td className="px-4 py-3 font-semibold">{user.name || "Sin nombre"}</td>
                  <td className="px-4 py-3">{user.email}</td>
                  <td className="px-4 py-3">{roleLabels[user.role] ?? user.role}</td>
                  <td className="px-4 py-3">{user.workStoreName ?? "Sin asignar"}</td>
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
                          className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-2 py-2 text-xs font-semibold disabled:opacity-60"
                        >
                          {canManageAdmins && <option value="ADMIN">Administrador</option>}
                          <option value="SELLER">Vendedor</option>
                          <option value="DELIVERY">Domiciliario</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => void updateRole(user)}
                          disabled={!hasChanged || savingUserId !== null || !isOnline}
                          className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {savingUserId === user.id ? "Guardando..." : "Guardar"}
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-500">Sin cambios desde este panel</span>
                    )}
                    {feedback?.userId === user.id && (
                      <p
                        role={feedback.error ? "alert" : "status"}
                        className={`mt-2 text-xs font-semibold ${feedback.error ? "text-red-700" : "text-green-700"}`}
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

      {users.length === 0 && <p className="p-6 text-sm text-gray-500">No hay usuarios registrados.</p>}
    </section>
  );
}

