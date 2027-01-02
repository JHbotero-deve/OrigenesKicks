import { requireRole, ROLES_MANAGE_CATALOG } from "@/lib/auth-guard";
import prisma from "@/lib/db";
import { RoleManagementTable } from "./RoleManagementTable";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const auth = await requireRole(ROLES_MANAGE_CATALOG);
  if (!auth.ok || !auth.dbUser) {
    return <main className="p-6"><h1 className="text-xl font-bold">Gestión de usuarios</h1><p className="mt-2 text-sm text-slate-300">No tienes permisos para consultar esta sección.</p></main>;
  }

  const isOwner = auth.dbUser.role === "OWNER";
  const canManageAdmins = isOwner;
  const canManageStaff = isOwner || auth.dbUser.role === "ADMIN";
  const storeId = auth.dbUser.workStoreId ?? "__NO_STORE__";
  const [users, stores] = await Promise.all([
    prisma.user.findMany({
      where: isOwner
        ? { role: { in: ["OWNER", "ADMIN", "SELLER", "DELIVERY"] } }
        : { role: { in: ["SELLER", "DELIVERY"] }, workStoreId: storeId },
      select: { id: true, name: true, email: true, role: true, workStore: { select: { name: true } } },
      orderBy: { name: "asc" },
    }),
    isOwner
      ? prisma.store.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true } })
      : auth.dbUser.workStoreId
        ? prisma.store.findMany({ where: { id: auth.dbUser.workStoreId, active: true }, select: { id: true, name: true } })
        : Promise.resolve([]),
  ]);

  return (
    <main className="space-y-6 p-6">
      <header>
        <h1 className="text-2xl font-black uppercase">Gestión de usuarios</h1>
        <p className="mt-1 text-sm text-slate-300">Gestiona el personal y sus roles según los permisos de tu cuenta y tienda.</p>
      </header>
      <RoleManagementTable
        users={users.map((user) => ({ id: user.id, name: user.name, email: user.email, role: user.role, workStoreName: user.workStore?.name ?? null }))}
        canManageAdmins={canManageAdmins}
        canManageStaff={canManageStaff}
        stores={stores}
        defaultStoreId={auth.dbUser.workStoreId ?? stores[0]?.id ?? ""}
      />
    </main>
  );
}