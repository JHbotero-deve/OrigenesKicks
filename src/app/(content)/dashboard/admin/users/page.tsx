import { requireRole, ROLES_MANAGE_CATALOG } from '@/lib/auth-guard';
import prisma from '@/lib/db';
import { RoleManagementTable } from './RoleManagementTable';

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const auth = await requireRole(ROLES_MANAGE_CATALOG);

  if (!auth.ok) {
    return (
      <main className="p-6">
        <h1 className="text-xl font-bold">Gestión de usuarios</h1>
        <p className="mt-2 text-sm text-slate-300">No tienes permisos para consultar esta sección.</p>
      </main>
    );
  }

  const isOwner = auth.dbUser.role === 'OWNER';
  const canManageAdmins = auth.dbUser.role === 'OWNER';
  const storeId = auth.dbUser.workStoreId ?? '__NO_STORE__';
  let users: Array<{
    id: string;
    name: string | null;
    email: string;
    role: any;
    workStore: { name: string } | null;
  }> = [];
  let stores: Array<{ id: string; name: string }> = [];

  try {
    users = await prisma.user.findMany({
      where: isOwner ? {} : {
        OR: [
          { role: { in: ['ADMIN', 'SELLER', 'DELIVERY'] }, workStoreId: storeId },
          { role: 'CLIENT', pedidos: { some: { storeId } } },
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        workStore: {
          select: {
            name: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    stores = canManageAdmins
      ? await prisma.store.findMany({
          where: { active: true },
          orderBy: { name: 'asc' },
          select: { id: true, name: true },
        })
      : [];
  } catch (err) {
    console.error("[AdminUsersPage] DB error or missing table:", err);
    users = [];
    stores = [];
  }

  return (
    <main className="space-y-6 p-6">
      <header>
        <h1 className="text-2xl font-black uppercase">Gestión de usuarios</h1>
        <p className="mt-1 text-sm text-slate-300">
          Consulta usuarios y gestiona roles del personal según tus permisos. Las contraseñas nunca se exponen.
        </p>
      </header>

      <RoleManagementTable
        users={users.map((user) => ({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          workStoreName: user.workStore?.name ?? null,
        }))}
        canManageAdmins={canManageAdmins}
        stores={stores}
      />
    </main>
  );
}

