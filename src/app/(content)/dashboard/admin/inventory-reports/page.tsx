import { redirect } from 'next/navigation';
import { getInventoryLossReport } from '@/lib/actions/finance';
import { requireRole, ROLES_OWNER_ONLY } from '@/lib/auth-guard';
import { startOfBogotaMonth, startOfNextBogotaMonth } from '@/lib/date';

export const dynamic = 'force-dynamic';

function formatDate(value: Date | string) {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

export default async function InventoryReportsPage() {
  const auth = await requireRole(ROLES_OWNER_ONLY);
  if (!auth.ok) {
    if (auth.reason === 'NOT_LOGGED_IN') redirect('/login?error=required');
    return <div className='p-8 text-center font-bold text-red-600'>ACCESO DENEGADO: Solo el propietario puede consultar este reporte.</div>;
  }

  const now = new Date();
  const firstDayOfMonth = startOfBogotaMonth(now);
  const lastDayOfMonth = startOfNextBogotaMonth(now);

  let summary = { totalUnitsMoved: 0 };
  let details: Awaited<ReturnType<typeof getInventoryLossReport>>["details"] = [];
  try {
    const report = await getInventoryLossReport(firstDayOfMonth, lastDayOfMonth);
    summary = report.summary;
    details = report.details;
  } catch (err) {
    console.error("[InventoryReportsPage] Error cargando reporte de perdidas:", err);
  }

  return (
    <div className='p-6 max-w-6xl mx-auto space-y-8'>
      <header className='flex justify-between items-center'>
        <div>
          <h1 className='text-3xl font-black text-slate-100'>Control de Pérdidas e Inventario</h1>
          <p className='text-slate-400'>Movimientos de stock que no son ventas (daños, robos y ajustes)</p>
        </div>
        <div className='bg-[#0d121d] p-2 rounded-lg border shadow-sm text-sm font-medium'>
          Mes: {new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', month: 'long', year: 'numeric' }).format(now)}
        </div>
      </header>

      <div className='grid grid-cols-1 gap-4'>
        <div className='bg-[#0d121d] p-6 rounded-2xl border shadow-sm border-l-8 border-l-blue-500'>
          <p className='text-sm text-slate-400 font-semibold uppercase'>Total Unidades Ajustadas</p>
          <p className='text-4xl font-black text-blue-600'>{summary.totalUnitsMoved} und.</p>
          <p className='mt-2 text-xs text-slate-400'>
            El costo de adquisición no está registrado; por eso este reporte no estima pérdidas en dinero.
          </p>
        </div>
      </div>

      <div className='bg-[#0d121d] rounded-2xl border shadow-sm overflow-hidden'>
        <div className='p-4 border-b bg-[#121927]'>
          <h2 className='font-bold text-slate-300'>Historial de Movimientos No-Venta</h2>
        </div>
        <div className='overflow-x-auto'>
          <table className='w-full text-left border-collapse'>
            <thead className='bg-[#121927] text-slate-400 text-xs uppercase font-bold'>
              <tr>
                <th className='p-4 border-b'>Fecha</th>
                <th className='p-4 border-b'>Producto</th>
                <th className='p-4 border-b'>Cant.</th>
                <th className='p-4 border-b'>Tipo</th>
                <th className='p-4 border-b'>Razón / Observación</th>
              </tr>
            </thead>
            <tbody className='text-sm'>
              {details.length === 0 ? (
                <tr>
                  <td colSpan={5} className='p-10 text-center text-slate-400'>No hay movimientos registrados este mes.</td>
                </tr>
              ) : (
                details.map((item, i) => (
                  <tr key={i} className='border-b hover:bg-[#121927] transition-colors'>
                    <td className='p-4 font-medium'>{formatDate(item.date)}</td>
                    <td className='p-4 font-bold text-slate-100'>{item.product}</td>
                    <td className='p-4 font-bold'>{item.quantity}</td>
                    <td className='p-4'>
                      <span className='px-2 py-1 rounded-md bg-slate-800 text-slate-200 text-[10px] font-bold uppercase'>{item.type}</span>
                    </td>
                    <td className='p-4 text-slate-300 italic'>&quot;{item.reason}&quot;</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


