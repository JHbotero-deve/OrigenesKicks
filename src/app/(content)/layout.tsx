import { Navbar } from "@/components/layout/Navbar";
import { getStoreBrandName } from "@/lib/brand-server";

export const dynamic = "force-dynamic";

export default async function ContentLayout({ children }: { children: React.ReactNode }) {
  const storeName = await getStoreBrandName();

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#070b14] bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.14),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(6,182,212,0.10),_transparent_50%)] text-slate-100">
      <Navbar storeName={storeName} />
      <main className="mx-auto w-full max-w-screen-2xl overflow-x-clip px-3 py-4 sm:px-5 sm:py-7 lg:px-8">
        {children}
      </main>
    </div>
  );
}
