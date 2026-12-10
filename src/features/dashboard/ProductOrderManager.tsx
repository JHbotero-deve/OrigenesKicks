"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { reorderProducts } from "@/lib/actions/products";
import { PublicImage } from "@/components/ui/PublicImage";

type ProductOrderItem = {
  id: string;
  name: string;
  imageUrl: string | null;
  price: number;
  displayOrder: number;
};

type Props = {
  initialProducts: ProductOrderItem[];
  canReorder: boolean;
};

export function ProductOrderManager({ initialProducts, canReorder }: Props) {
  const [products, setProducts] = useState(initialProducts);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const draggedIndex = useRef<number | null>(null);

  async function saveOrder(nextProducts: ProductOrderItem[]) {
    const previousProducts = products;
    setProducts(nextProducts);
    setSaving(true);
    setMessage("");

    try {
      const result = await reorderProducts(nextProducts.map((product) => product.id));
      if (!result.success) {
        setProducts(previousProducts);
        setMessage(result.error || "No se pudo guardar el orden.");
        return;
      }

      setMessage("Orden guardado para la vitrina de clientes.");
    } catch (error) {
      console.error("No se pudo guardar el orden de productos:", error);
      setProducts(previousProducts);
      setMessage("No se pudo guardar el orden. Inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  function moveProduct(fromIndex: number, toIndex: number) {
    if (!canReorder || saving || toIndex < 0 || toIndex >= products.length || fromIndex === toIndex) return;
    const reordered = [...products];
    const [movedProduct] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, movedProduct);
    void saveOrder(reordered);
  }

  return (
    <section className="rounded-[1.75rem] border border-slate-800 bg-[#0e1525] p-4 text-slate-100 shadow-xl sm:rounded-[2rem] sm:p-7">
      <div className="mb-5">
        <h2 className="font-['Space_Grotesk'] text-xl font-black uppercase tracking-tight text-white">
          Orden de la vitrina
        </h2>
        <p className="mt-1 text-xs text-slate-400 sm:text-sm" role={!canReorder ? "status" : undefined}>
          {canReorder
            ? "Arrastra las tarjetas para cambiar el orden en que las ven tus clientes. En móvil, usa las flechas."
            : "El orden manual estará disponible cuando se aplique la migración pendiente de la base de datos."}
        </p>
      </div>

      {products.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-700 bg-[#090e1a] p-6 text-center text-sm text-slate-400">
          No hay productos activos para ordenar.
        </p>
      ) : (
        <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Orden de productos publicados">
          {products.map((product, index) => (
            <li
              key={product.id}
              draggable={canReorder && !saving}
              onDragStart={(event) => {
                draggedIndex.current = index;
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", product.id);
              }}
              onDragOver={(event) => {
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (draggedIndex.current !== null) {
                  moveProduct(draggedIndex.current, index);
                }
                draggedIndex.current = null;
              }}
              onDragEnd={() => {
                draggedIndex.current = null;
              }}
              className="group rounded-[1.5rem] border border-slate-800 bg-[#090e1a] p-4 shadow-lg transition hover:border-[#b6f23a]/50"
            >
              <div className="mb-3 flex items-center justify-between text-slate-400">
                <GripVertical size={18} className="cursor-grab active:cursor-grabbing" aria-hidden="true" />
                <span className="rounded-full border border-[#b6f23a]/30 bg-[#b6f23a]/10 px-2.5 py-0.5 text-[11px] font-black text-[#b6f23a]">
                  Posición {index + 1}
                </span>
              </div>
              <div className="mb-3 flex h-44 w-full items-center justify-center overflow-hidden rounded-2xl border border-slate-800/80 bg-[radial-gradient(circle_at_top,#16233b,#070b14)] p-3">
                <PublicImage
                  src={product.imageUrl || "/placeholder-shoe.svg"}
                  alt={product.name}
                  width={480}
                  height={360}
                  className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
                  sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                />
              </div>
              <p className="truncate font-['Space_Grotesk'] text-sm font-black uppercase tracking-tight text-white">
                {product.name}
              </p>
              <p className="mb-3 text-sm font-black text-[#b6f23a]">${product.price.toLocaleString("es-CO")}</p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={!canReorder || saving || index === 0}
                  onClick={() => moveProduct(index, index - 1)}
                  className="rounded-xl border border-slate-700 bg-slate-900/90 p-2 text-slate-200 transition hover:border-[#b6f23a] hover:text-[#b6f23a] disabled:opacity-35"
                  aria-label={`Mover ${product.name} arriba`}
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  type="button"
                  disabled={!canReorder || saving || index === products.length - 1}
                  onClick={() => moveProduct(index, index + 1)}
                  className="rounded-xl border border-slate-700 bg-slate-900/90 p-2 text-slate-200 transition hover:border-[#b6f23a] hover:text-[#b6f23a] disabled:opacity-35"
                  aria-label={`Mover ${product.name} abajo`}
                >
                  <ArrowDown size={16} />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}

      <p className="mt-4 min-h-5 text-sm font-medium text-emerald-300" role="status" aria-live="polite">
        {saving ? "Guardando orden…" : message}
      </p>
    </section>
  );
}