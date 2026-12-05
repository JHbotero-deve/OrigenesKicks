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
    <section className="rounded-3xl border border-gray-200 bg-white p-5 shadow-lg sm:p-7">
      <div className="mb-5">
        <h2 className="text-xl font-black uppercase italic tracking-tight">Orden de la vitrina</h2>
        <p className="mt-1 text-sm text-gray-600" role={!canReorder ? "status" : undefined}>
          {canReorder
            ? "Arrastra las tarjetas para cambiar el orden en que las ven tus clientes. En móvil, usa las flechas."
            : "El orden manual estará disponible cuando se aplique la migración pendiente de la base de datos."}
        </p>
      </div>

      {products.length === 0 ? (
        <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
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
              className="rounded-2xl border border-gray-200 bg-gray-50 p-3 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="mb-3 flex items-center justify-between text-gray-600">
                <GripVertical size={20} className="cursor-grab active:cursor-grabbing" aria-hidden="true" />
                <span className="text-xs font-semibold">Posición {index + 1}</span>
              </div>
              <PublicImage
                src={product.imageUrl || "/placeholder-shoe.svg"}
                alt={product.name}
                width={480}
                height={360}
                className="mb-3 h-40 w-full rounded-xl bg-white object-contain p-2"
                sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
              />
              <p className="truncate font-bold text-gray-900">{product.name}</p>
              <p className="mb-3 text-sm text-gray-600">${product.price.toLocaleString("es-CO")}</p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={!canReorder || saving || index === 0}
                  onClick={() => moveProduct(index, index - 1)}
                  className="rounded-lg border border-gray-300 p-2 text-gray-700 hover:bg-white disabled:opacity-40"
                  aria-label={`Mover ${product.name} arriba`}
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  type="button"
                  disabled={!canReorder || saving || index === products.length - 1}
                  onClick={() => moveProduct(index, index + 1)}
                  className="rounded-lg border border-gray-300 p-2 text-gray-700 hover:bg-white disabled:opacity-40"
                  aria-label={`Mover ${product.name} abajo`}
                >
                  <ArrowDown size={16} />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}

      <p className="mt-4 min-h-5 text-sm" role="status" aria-live="polite">
        {saving ? "Guardando orden…" : message}
      </p>
    </section>
  );
}
