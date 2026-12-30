"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, GripVertical, Pencil, Trash2, X } from "lucide-react";
import { deactivateProduct, reorderProducts, updateProduct, uploadProductImage } from "@/lib/actions/products";
import { PublicImage } from "@/components/ui/PublicImage";

type ProductOrderItem = {
  id: string;
  name: string;
  imageUrl: string | null;
  price: number;
  basePrice: number;
  discountPrice: number | null;
  category: string;
  description: string | null;
  displayOrder: number;
};

type Props = {
  initialProducts: ProductOrderItem[];
  canReorder: boolean;
};

export function ProductOrderManager({ initialProducts, canReorder }: Props) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState<ProductOrderItem | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Calzado");
  const [description, setDescription] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const draggedIndex = useRef<number | null>(null);

  useEffect(() => { setProducts(initialProducts); }, [initialProducts]);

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

  function openEditor(product: ProductOrderItem) {
    setEditing(product);
    setName(product.name);
    setCategory(product.category || "Calzado");
    setDescription(product.description || "");
    setBasePrice(String(product.basePrice || product.price));
    setDiscountPrice(product.discountPrice === null ? "" : String(product.discountPrice));
    setImageUrl(product.imageUrl || "");
    setImageFile(null);
    setMessage("");
  }

  async function saveProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const base = Number(basePrice);
    const discount = discountPrice.trim() ? Number(discountPrice) : null;
    if (!Number.isFinite(base) || base <= 0 || (discount !== null && (!Number.isFinite(discount) || discount <= 0 || discount >= base))) {
      setMessage("Revisa los precios. La promoción debe ser menor al precio normal.");
      return;
    }

    setEditSaving(true);
    setMessage("");
    try {
      let nextImageUrl = imageUrl.trim() || null;
      if (imageFile) {
        const formData = new FormData();
        formData.append("file", imageFile);
        const uploaded = await uploadProductImage(formData);
        if (!uploaded.success || !uploaded.url || uploaded.isVideo) {
          throw new Error(uploaded.error || "No se pudo subir la imagen.");
        }
        nextImageUrl = uploaded.url;
      }

      const result = await updateProduct({
        id: editing.id,
        name,
        category,
        description,
        basePrice: base,
        discountPrice: discount,
        imageUrl: nextImageUrl,
      });
      if (!result.success) throw new Error(result.error || "No se pudo actualizar el producto.");
      setEditing(null);
      setMessage("Producto actualizado correctamente.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo actualizar el producto.");
    } finally {
      setEditSaving(false);
    }
  }

  async function handleDeactivate(product: ProductOrderItem) {
    if (!window.confirm(`¿Desactivar "${product.name}"? Dejará de mostrarse en la tienda, pero se conservará su historial.`)) return;
    setMessage("");
    const result = await deactivateProduct(product.id);
    if (!result.success) {
      setMessage(result.error || "No se pudo desactivar el producto.");
      return;
    }
    setProducts((current) => current.filter((item) => item.id !== product.id));
    setMessage("Producto desactivado. Su historial se conservó.");
    router.refresh();
  }

  return (
    <section className="rounded-[1.75rem] border border-slate-800 bg-[#0e1525] p-4 text-slate-100 shadow-xl sm:rounded-[2rem] sm:p-7">
      <div className="mb-5">
        <h2 className="font-['Space_Grotesk'] text-xl font-black uppercase tracking-tight text-white">Productos publicados</h2>
        <p className="mt-1 text-xs text-slate-400 sm:text-sm">Toca editar para cambiar datos, imagen o promoción. Desactivar conserva el historial y oculta el producto de la tienda.</p>
      </div>

      {products.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-700 bg-[#090e1a] p-6 text-center text-sm text-slate-400">No hay productos activos.</p>
      ) : (
        <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Productos publicados">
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
                if (draggedIndex.current !== null) moveProduct(draggedIndex.current, index);
                draggedIndex.current = null;
              }}
              onDragEnd={() => { draggedIndex.current = null; }}
              className="group rounded-2xl border border-slate-800 bg-[#090e1a] p-3 transition hover:border-[#b6f23a]/50"
            >
              <div className="mb-2 flex items-center justify-between text-slate-400">
                <GripVertical size={16} className={canReorder ? "cursor-grab active:cursor-grabbing" : "opacity-30"} aria-hidden="true" />
                <span className="rounded-full border border-slate-700 px-2 py-0.5 text-[10px] font-bold">#{index + 1}</span>
              </div>
              <div className="mb-2 flex h-32 items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-[radial-gradient(circle_at_top,#16233b,#070b14)] p-2">
                <PublicImage src={product.imageUrl || "/placeholder-shoe.svg"} alt={product.name} width={320} height={240} className="h-full w-full object-contain transition duration-300 group-hover:scale-105" sizes="(max-width: 640px) 50vw, 25vw" />
              </div>
              <p className="truncate text-xs font-black uppercase text-white" title={product.name}>{product.name}</p>
              <p className="mt-1 text-sm font-black text-[#b6f23a]">${product.price.toLocaleString("es-CO")}</p>
              {product.discountPrice !== null && <p className="text-[10px] text-amber-300">Promoción activa</p>}
              <div className="mt-3 flex items-center justify-between gap-2">
                <div className="flex gap-1">
                  <button type="button" disabled={!canReorder || saving || index === 0} onClick={() => moveProduct(index, index - 1)} className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:border-[#b6f23a] disabled:opacity-30" aria-label={`Mover ${product.name} arriba`}><ArrowUp size={14} /></button>
                  <button type="button" disabled={!canReorder || saving || index === products.length - 1} onClick={() => moveProduct(index, index + 1)} className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:border-[#b6f23a] disabled:opacity-30" aria-label={`Mover ${product.name} abajo`}><ArrowDown size={14} /></button>
                </div>
                <div className="flex gap-1">
                  <button type="button" onClick={() => openEditor(product)} className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 px-2 py-1.5 text-[10px] font-bold text-cyan-300 hover:bg-cyan-500/10"><Pencil size={12} /> Editar</button>
                  <button type="button" onClick={() => void handleDeactivate(product)} className="rounded-lg border border-rose-500/40 p-1.5 text-rose-300 hover:bg-rose-500/10" aria-label={`Desactivar ${product.name}`} title="Desactivar producto"><Trash2 size={14} /></button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      <p className="mt-4 min-h-5 text-sm font-medium text-emerald-300" role="status" aria-live="polite">{saving ? "Guardando orden…" : message}</p>

      {editing && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="edit-product-title">
          <form onSubmit={saveProduct} className="my-4 w-full max-w-xl space-y-4 rounded-2xl border border-slate-700 bg-[#0e1525] p-5 text-white shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 id="edit-product-title" className="text-lg font-black uppercase">Editar producto</h3>
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white" aria-label="Cerrar"><X size={18} /></button>
            </div>
            <label className="block text-xs font-bold text-slate-300">Nombre
              <input value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={120} required className="mt-1 w-full rounded-xl border border-slate-700 bg-[#090e1a] p-3 text-sm text-white" />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-bold text-slate-300">Categoría
                <select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-700 bg-[#090e1a] p-3 text-sm text-white">
                  <option>Calzado</option><option>Camisas</option><option>Accesorios</option>
                </select>
              </label>
              <label className="block text-xs font-bold text-slate-300">Precio normal (COP)
                <input type="number" min="1" step="1" value={basePrice} onChange={(event) => setBasePrice(event.target.value)} required className="mt-1 w-full rounded-xl border border-slate-700 bg-[#090e1a] p-3 text-sm text-white" />
              </label>
            </div>
            <label className="block text-xs font-bold text-slate-300">Precio en promoción (opcional)
              <input type="number" min="1" step="1" value={discountPrice} onChange={(event) => setDiscountPrice(event.target.value)} placeholder="Vacío = sin promoción" className="mt-1 w-full rounded-xl border border-slate-700 bg-[#090e1a] p-3 text-sm text-white" />
            </label>
            <label className="block text-xs font-bold text-slate-300">Descripción
              <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={1000} rows={3} className="mt-1 w-full rounded-xl border border-slate-700 bg-[#090e1a] p-3 text-sm text-white" />
            </label>
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-300">Imagen del producto</p>
              {imageUrl && <PublicImage src={imageUrl} alt={name} width={480} height={320} className="h-32 w-full rounded-xl bg-slate-900 object-contain" />}
              <input type="file" accept="image/avif,image/gif,image/jpeg,image/png,image/webp" onChange={(event) => setImageFile(event.target.files?.[0] || null)} className="block w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-700 file:px-3 file:py-2 file:text-white" />
              <p className="text-[10px] text-slate-500">{imageFile ? imageFile.name : "Selecciona una imagen para reemplazar la actual."}</p>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-800 pt-3">
              <button type="button" onClick={() => setEditing(null)} disabled={editSaving} className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-bold text-slate-300">Cancelar</button>
              <button type="submit" disabled={editSaving} className="rounded-xl bg-[#b6f23a] px-4 py-2 text-xs font-black text-slate-950 disabled:opacity-50">{editSaving ? "Guardando..." : "Guardar cambios"}</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
