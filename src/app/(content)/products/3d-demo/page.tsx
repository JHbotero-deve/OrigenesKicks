import Link from "next/link";
import { ArrowLeft, Move3d, Smartphone, ZoomIn } from "lucide-react";
import { Product3DViewer } from "@/components/products/Product3DViewer";

const SAMPLE_SHOE_MODEL =
  "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/MaterialsVariantsShoe/glTF-Binary/MaterialsVariantsShoe.glb";

export default function Product3DDemoPage() {
  return (
    <div className="mx-auto max-w-7xl py-3 sm:py-6">
      <Link
        href="/products"
        className="mb-5 inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-[#0e1525] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-slate-200 transition hover:border-[#b6f23a] hover:text-[#b6f23a] sm:mb-7"
      >
        <ArrowLeft size={16} />
        Volver a la vitrina
      </Link>

      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-8">
        <div className="overflow-hidden rounded-[2rem] border border-slate-700/70 bg-gradient-to-br from-slate-900 via-[#0b1322] to-[#080d18] p-2 shadow-2xl sm:p-3">
          <Product3DViewer
            modelUrl={SAMPLE_SHOE_MODEL}
            productName="Zapato de demostración"
            className="h-[340px] sm:h-[480px] lg:h-[560px]"
          />
        </div>

        <div className="rounded-[2rem] border border-slate-800 bg-[#0e1525]/95 p-5 text-slate-100 shadow-xl sm:p-8">
          <span className="inline-block rounded-full border border-[#b6f23a]/30 bg-[#b6f23a]/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#b6f23a]">
            Exhibición 3D interactiva
          </span>
          <h1 className="mt-3 font-['Space_Grotesk'] text-3xl font-black uppercase italic tracking-tight text-white sm:text-4xl">
            Explora el par en 360°
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Gira el modelo, acércalo y arrástralo para revisar la horma, costuras y suela desde cualquier ángulo antes de comprar.
          </p>

          <div className="mt-6 space-y-3 rounded-2xl border border-slate-800 bg-[#090e1a] p-4 sm:p-5">
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
              Cómo usarlo
            </p>
            <ul className="space-y-2.5 text-sm font-medium text-slate-200">
              <li className="flex items-center gap-2.5">
                <Move3d size={16} className="shrink-0 text-[#b6f23a]" />
                Arrastra con el dedo o mouse para girar 360°.
              </li>
              <li className="flex items-center gap-2.5">
                <ZoomIn size={16} className="shrink-0 text-cyan-400" />
                Usa dos dedos o la rueda para acercar detalles.
              </li>
              <li className="flex items-center gap-2.5">
                <Smartphone size={16} className="shrink-0 text-emerald-400" />
                Prueba cómo se ve un par antes de elegir tu talla.
              </li>
            </ul>
          </div>

          <p className="mt-5 text-[11px] leading-relaxed text-slate-400">
            Modelo de muestra “Materials Variants Shoe” (Khronos Group / Shopify, licencia CC BY 4.0). No corresponde a inventario real.
          </p>
        </div>
      </section>
    </div>
  );
}
