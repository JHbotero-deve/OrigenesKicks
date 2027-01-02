import { requireRole, ROLES_OWNER_ONLY } from "@/lib/auth-guard";
import StaffAdminClient from "./StaffAdminClient";

export const dynamic = "force-dynamic";

export default async function AdminStaffPage() {
  const auth = await requireRole(ROLES_OWNER_ONLY);
  if (!auth.ok) {
    return <main className="p-6"><h1 className="text-xl font-bold">Equipo y accesos</h1><p className="mt-2 text-sm text-slate-300">Solo el propietario puede administrar esta sección.</p></main>;
  }
  return <StaffAdminClient />;
}