"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Sparkles, Plus, Trash2, Box, Layers, AlertTriangle, Zap, UploadCloud, CheckCircle2, Loader2 } from "lucide-react";
import { createProduct, uploadProductImage } from "@/lib/actions/products";
import { compressImageToWebP, type CompressionResult } from "@/lib/image-compression";
import { Button } from "@/components/ui/Button";
import { ProductCard } from "@/features/products/ProductCard";
import type { Product } from "@/types/product";

const SHOE_SIZES = ["35", "36", "37", "38", "39", "40", "41", "42", "43", "44", "45"];
const SHIRT_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "Única"];
const COMMON_SHOE_RUN = ["37", "38", "39", "40", "41", "42", "43"];
const COMMON_SHIRT_RUN = ["S", "M", "L", "XL"];
const CATEGORIES = ["Calzado", "Camisas", "Accesorios"] as const;

type VariantDraft = { size: string; color: string; stock: string };
type StoreOption = { id: string; name: string };

export const ProductEditorPro = ({ stores, canChooseStore }: { stores: StoreOption[]; canChooseStore: boolean }) => {
  const router = useRouter();
  const [localObjectUrl, setLocalObjectUrl] = useState("");
  const [productName, setProductName] = useState("");
  const [category, setCategory] = useState<string>("Calzado");
  const [description, setDescription] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [sku, setSku] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [model3dUrl, setModel3dUrl] = useState("");
  const [storeId, setStoreId] = useState(stores[0]?.id ?? "");
  const [variants, setVariants] = useState<VariantDraft[]>([{ size: "40", color: "Negro", stock: "5" }]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [compressionInfo, setCompressionInfo] = useState<{
    originalSizeKb: number;
    compressedSizeKb: number;
    savings: number;
  } | null>(null);

  const availableSizes = category === "Camisas" ? SHIRT_SIZES : category === "Accesorios" ? ["Única", ...SHIRT_SIZES] : SHOE_SIZES;
  const commonRun = category === "Camisas" ? COMMON_SHIRT_RUN : COMMON_SHOE_RUN;

  useEffect(() => {
    return () => {
      if (localObjectUrl) URL.revokeObjectURL(localObjectUrl);
    };
  }, [localObjectUrl]);

  const handleCategoryChange = (nextCategory: string) => {
    setCategory(nextCategory);
    const defaultSize = nextCategory === "Camisas" ? "M" : nextCategory === "Accesorios" ? "Única" : "40";
    setVariants((current) =>
      current.length === 1 && (current[0].size === "40" || current[0].size === "M" || current[0].size === "Única")
        ? [{ ...current[0], size: defaultSize }]
        : current,
    );
  };

  const updateVariant = (index: number, field: keyof VariantDraft, value: string) => {
    setVariants((current) =>
      current.map((variant, position) => (position === index ? { ...variant, [field]: value } : variant)),
    );
  };

  const addCommonRunForLastColor = () => {
    const targetColor = (variants[variants.length - 1]?.color || "Negro").trim() || "Negro";
    const defaultStock = variants[variants.length - 1]?.stock || "5";
    setVariants((current) => {
      const existingKeys = new Set(current.map((v) => `${v.size.trim()}|${v.color.trim().toLowerCase()}`));
      const additions: VariantDraft[] = commonRun.filter(
        (size) => !existingKeys.has(`${size}|${targetColor.toLowerCase()}`),
      ).map((size) => ({
        size,
        color: targetColor,
        stock: Number(defaultStock) >= 0 ? defaultStock : "5",
      }));
      return additions.length > 0 ? [...current, ...additions] : current;
    });
  };

  const applyExpressPreset = () => {
    const isShirt = category === "Camisas";
    if (!productName.trim()) setProductName(isShirt ? "Camisa Oversize Orígenes 01" : "Tenis Orígenes Barrio 01");
    if (!basePrice) setBasePrice(isShirt ? "89900" : "249900");
    if (!sku) setSku(`OK-${isShirt ? "CAM" : "TEN"}-${Date.now().toString().slice(-4)}`);
    if (!description.trim()) {
      setDescription(
        isShirt
          ? "Camisa en algodón pesado de alto gramaje, corte urbano y estampado de alta durabilidad."
          : "Tenis urbanos de alta calidad con suela antideslizante y excelente comodidad para uso diario.",
      );
    }
    const color = variants[0]?.color || "Negro";
    const runVariants: VariantDraft[] = commonRun.map((size) => ({
      size,
      color,
      stock: "5",
    }));
    setVariants(runVariants);
  };

  const resetForm = () => {
    const defaultSize = category === "Camisas" ? "M" : category === "Accesorios" ? "Única" : "40";
    setProductName("");
    setDescription("");
    setBasePrice("");
    setDiscountPrice("");
    setSku("");
    setImageUrl("");
    setModel3dUrl("");
    if (localObjectUrl) URL.revokeObjectURL(localObjectUrl);
    setLocalObjectUrl("");
    setCompressionInfo(null);
    setVariants([{ size: defaultSize, color: "Negro", stock: "5" }]);
  };

  const handleImageChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    setMessage(null);

    try {
      const result: CompressionResult = await compressImageToWebP(file, 1200, 0.82);

      if (localObjectUrl) URL.revokeObjectURL(localObjectUrl);
      setLocalObjectUrl(result.previewUrl);
      setCompressionInfo({
        originalSizeKb: result.originalSizeKb,
        compressedSizeKb: result.compressedSizeKb,
        savings: result.savingsPercentage,
      });

      const formData = new FormData();
      formData.append("file", result.compressedFile);

      const uploadResult = await uploadProductImage(formData);

      if (uploadResult.success && uploadResult.url) {
        setImageUrl(uploadResult.url);
        setMessage({
          text: `⚡ Foto procesada y subida a la nube correctamente (-${result.savingsPercentage}% de peso).`,
          ok: true,
        });
      } else {
        setMessage({
          text: uploadResult.error || "La imagen se muestra en vista previa local. (Si no tienes Supabase Storage configurado, puedes usar una URL pública).",
          ok: false,
        });
      }
    } catch (err) {
      console.error("[handleImageChange] Error:", err);
      setMessage({
        text: "Error comprimiendo o procesando la imagen.",
        ok: false,
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const validVariants = variants.filter(
        (variant) =>
          variant.size.trim() &&
          variant.color.trim() &&
          Number.isInteger(Number(variant.stock)) &&
          Number(variant.stock) >= 0,
      );

      if (productName.trim().length < 2) throw new Error("Debes ingresar el nombre del producto.");
      if (!basePrice || Number(basePrice) <= 0) throw new Error("Debes ingresar un precio base válido.");
      if (discountPrice && (Number(discountPrice) <= 0 || Number(discountPrice) >= Number(basePrice))) {
        throw new Error("El precio de descuento debe ser menor al precio base.");
      }
      if (!validVariants.length) throw new Error("Debes agregar al menos una variante con talla, color y stock.");
      if (imageUrl && !/^https?:\/\/.+/i.test(imageUrl.trim())) throw new Error("La URL de imagen no es válida.");
      if (model3dUrl) {
        const mediaUrl = new URL(model3dUrl.trim());
        if (mediaUrl.protocol !== "https:" || !/\.(mp4|webm|glb|gltf)$/i.test(mediaUrl.pathname)) {
          throw new Error("Usa una URL HTTPS pública que termine en .mp4, .webm, .glb o .gltf.");
        }
      }

      const result = await createProduct({
        name: productName.trim(),
        category,
        description: description.trim(),
        basePrice: Number(basePrice),
        discountPrice: discountPrice ? Number(discountPrice) : null,
        imageUrl: imageUrl.trim(),
        model3dUrl: model3dUrl.trim(),
        storeId,
        sku: sku.trim(),
        variants: validVariants.map((variant) => ({
          size: variant.size.trim(),
          color: variant.color.trim(),
          stock: Number(variant.stock),
        })),
      });

      if (!result.success) throw new Error(result.error || "No se pudo crear el producto.");
      setMessage({ text: "🚀 Producto creado y publicado en la vitrina correctamente.", ok: true });
      resetForm();
      router.refresh();
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : "No se pudo crear el producto.",
        ok: false,
      });
    } finally {
      setLoading(false);
    }
  };

  const previewImageUrl = imageUrl.trim() || localObjectUrl || "/placeholder-shoe.svg";
  const usingLocalPreviewOnly = !imageUrl.trim() && Boolean(localObjectUrl);
  const parsedBasePrice = Number(basePrice) > 0 ? Number(basePrice) : 289900;
  const parsedDiscount =
    discountPrice && Number(discountPrice) > 0 && Number(discountPrice) < parsedBasePrice
      ? Number(discountPrice)
      : null;

  const totalDraftStock = variants.reduce((sum, v) => sum + Math.max(0, Number(v.stock) || 0), 0);

  const previewProduct: Product = useMemo(
    () => ({
      id: "preview-card",
      name: productName.trim() || (category === "Camisas" ? "Camisa Oversize Orígenes" : "Orígenes Urban 01"),
      description: description.trim() || "Diseño urbano de alta calidad para tu día a día.",
      basePrice: parsedBasePrice,
      discountPrice: parsedDiscount,
      isSpecial: Boolean(parsedDiscount),
      salesCount: 0,
      category,
      active: true,
      imageUrl: previewImageUrl,
      model3dUrl: model3dUrl.trim() || null,
      variants: variants
        .filter((v) => v.size.trim() && v.color.trim())
        .map((v, idx) => ({
          id: `preview-${idx}-${v.size}-${v.color}`,
          productId: "preview-card",
          storeId: storeId || "preview-store",
          size: v.size.trim(),
          color: v.color.trim(),
          stock: Math.max(0, Number(v.stock) || 0),
        })),
    }),
    [productName, category, description, parsedBasePrice, parsedDiscount, previewImageUrl, model3dUrl, variants, storeId],
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 gap-6 rounded-[1.75rem] border border-slate-800 bg-[#0e1525] p-4 shadow-2xl sm:rounded-[2rem] sm:p-7 xl:grid-cols-[1.15fr_0.85fr] xl:gap-10">
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-block rounded-full border border-[#b6f23a]/30 bg-[#b6f23a]/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#b6f23a]">
                Creador Express & Publicación Rápida
              </span>
              <h2 className="mt-2 font-['Space_Grotesk'] text-2xl font-black uppercase tracking-tight text-white">
                Nuevo lanzamiento
              </h2>
              <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                Carga instantánea de productos con compresión WebP automática para subir directo desde el móvil.
              </p>
            </div>
            <button
              type="button"
              onClick={applyExpressPreset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-xs font-black uppercase tracking-wider text-amber-300 transition hover:bg-amber-400/20"
            >
              <Zap size={14} className="fill-amber-400 text-amber-400" /> Plantilla Express
            </button>
          </div>

          {canChooseStore && (
            <label className="block">
              <span className="field-label">Tienda donde se registrará el inventario</span>
              <select value={storeId} onChange={(event) => setStoreId(event.target.value)} required className="field-input">
                <option value="">Selecciona una tienda</option>
                {stores.map((store) => (
                  <option key={store.id} value={store.id}>
                    {store.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {stores.length === 0 && (
            <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm font-bold text-rose-300">
              No hay tiendas activas disponibles para crear productos.
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.4fr_0.8fr]">
            <label className="block">
              <span className="field-label">Nombre del producto</span>
              <input
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder={category === "Camisas" ? "Ej. Camisa Oversize Orígenes 01" : "Ej. Orígenes Barrio 01"}
                required
                className="field-input"
              />
            </label>
            <label className="block">
              <span className="field-label">Categoría</span>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="field-input"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="field-label">Descripción</span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="Describe materiales, comodidad o estilo..."
              className="field-input resize-none"
            />
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="field-label">Precio base (COP)</span>
              <input
                type="number"
                min="1"
                step="1"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                placeholder="289900"
                required
                className="field-input"
              />
            </label>
            <label className="block">
              <span className="field-label">Precio en oferta (opcional)</span>
              <input
                type="number"
                min="1"
                step="1"
                value={discountPrice}
                onChange={(e) => setDiscountPrice(e.target.value)}
                placeholder="239900"
                className="field-input"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="field-label">SKU base</span>
              <input
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                maxLength={80}
                className="field-input uppercase"
                placeholder="OK-BARRIO-01"
              />
            </label>
            <label className="block">
              <span className="field-label">URL de la imagen (Auto-llenado)</span>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                maxLength={1000}
                className="field-input"
                placeholder="Se llena al tomar/subir foto..."
              />
            </label>
          </div>

          <div className="space-y-2">
            <span className="field-label mb-0 flex items-center gap-2">
              <Camera size={14} className="text-[#b6f23a]" /> Foto del producto (Cámara o Galería)
            </span>
            <div className="relative cursor-pointer rounded-2xl border-2 border-dashed border-[#b6f23a]/40 bg-[#090e1a] p-4 text-center transition hover:border-[#b6f23a]">
              <input
                type="file"
                className="absolute inset-0 z-10 cursor-pointer opacity-0"
                accept="image/*"
                onChange={handleImageChange}
                disabled={uploadingImage}
              />
              <div className="flex flex-col items-center justify-center space-y-2">
                {uploadingImage ? (
                  <>
                    <Loader2 className="animate-spin text-[#b6f23a]" size={28} />
                    <p className="text-xs font-bold text-[#b6f23a]">Comprimiendo imagen a WebP y subiendo a la nube...</p>
                  </>
                ) : (
                  <>
                    <UploadCloud className="text-[#b6f23a]" size={26} />
                    <div>
                      <p className="text-xs font-black uppercase text-slate-100">
                        Tomar foto con el celular o seleccionar archivo
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Optimizador WebP integrado: reduce imágenes pesadas (5MB+) a ~150KB automáticamente.
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {compressionInfo && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-300">
                <CheckCircle2 size={16} className="shrink-0 text-emerald-400" />
                <span>
                  <strong>Foto optimizada:</strong> De {compressionInfo.originalSizeKb} KB a <strong>{compressionInfo.compressedSizeKb} KB</strong> (Ahorro del {compressionInfo.savings}%).
                </span>
              </div>
            )}
          </div>

          <label className="block">
            <span className="field-label flex items-center gap-2">
              <Box size={13} className="text-[#b6f23a]" /> Video 360° (MP4/WebM) o modelo 3D (GLB/GLTF)
            </span>
            <input
              type="url"
              value={model3dUrl}
              onChange={(e) => setModel3dUrl(e.target.value)}
              maxLength={1000}
              className="field-input"
              placeholder="https://.../producto-360.mp4"
            />
            <span className="mt-1 block text-[11px] leading-relaxed text-slate-400">
              Pega una URL HTTPS pública (.mp4, .webm, .glb o .gltf) para activar el botón 360° / 3D en la tarjeta.
            </span>
          </label>

          <div>
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="field-label mb-0">Variantes (talla, color y stock)</span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={addCommonRunForLastColor}
                  className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-2.5 py-1.5 text-[10px] font-black uppercase text-cyan-300 transition hover:bg-cyan-500/20"
                >
                  <Layers size={12} /> {category === "Camisas" ? "Curva S–XL" : "Serie 37–43"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setVariants((v) => [
                      ...v,
                      {
                        size: category === "Camisas" ? "M" : category === "Accesorios" ? "Única" : "40",
                        color: v[v.length - 1]?.color || "Negro",
                        stock: "5",
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#b6f23a]/40 bg-[#b6f23a]/15 px-2.5 py-1.5 text-[10px] font-black uppercase text-[#b6f23a] transition hover:bg-[#b6f23a]/25"
                >
                  <Plus size={12} /> Agregar
                </button>
              </div>
            </div>

            {totalDraftStock === 0 && (
              <div className="mb-3 flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200">
                <AlertTriangle size={15} className="shrink-0" />
                Todas las variantes están en stock 0; la tarjeta se mostrará como &quot;Agotado&quot; hasta que cargues unidades.
              </div>
            )}

            <div className="max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
              {variants.map((variant, index) => (
                <div key={index} className="rounded-2xl border border-slate-800 bg-[#090e1a] p-3">
                  <div className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[0.8fr_1.3fr_0.8fr_auto]">
                    <label>
                      <span className="field-label">Talla</span>
                      <select
                        value={variant.size}
                        onChange={(e) => updateVariant(index, "size", e.target.value)}
                        className="field-input"
                      >
                        {!availableSizes.includes(variant.size) && (
                          <option value={variant.size}>{variant.size}</option>
                        )}
                        {availableSizes.map((size) => (
                          <option key={size} value={size}>{size}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span className="field-label">Color</span>
                      <input
                        value={variant.color}
                        onChange={(e) => updateVariant(index, "color", e.target.value)}
                        placeholder="Negro"
                        maxLength={60}
                        className="field-input"
                      />
                    </label>
                    <label>
                      <span className="field-label">Stock</span>
                      <input
                        type="number"
                        min="0"
                        max="100000"
                        value={variant.stock}
                        onChange={(e) => updateVariant(index, "stock", e.target.value)}
                        className="field-input"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={variants.length === 1}
                      onClick={() => setVariants((v) => v.filter((_, i) => i !== index))}
                      className="flex h-[42px] items-center justify-center rounded-xl border border-slate-800 px-3 text-rose-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 disabled:opacity-30"
                      aria-label="Eliminar variante"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-[1.5rem] border border-slate-800 bg-[#080d18] p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-[#b6f23a]">
              <Sparkles size={14} /> Vista previa real en vitrina
            </span>
            <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[10px] font-bold text-slate-300">
              {variants.length} var. · {totalDraftStock} unid.
            </span>
          </div>

          <div className="mx-auto w-full max-w-sm">
            <ProductCard
              product={previewProduct}
              previewMode
              localPreviewNote={
                usingLocalPreviewOnly
                  ? "Vista previa con foto local comprimida."
                  : undefined
              }
            />
          </div>

          <p className="mt-4 text-center text-[11px] text-slate-400">
            Así es exactamente como los clientes verán y seleccionarán color y talla en la tienda.
          </p>
        </div>
      </div>

      {message && (
        <p
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm font-bold ${
            message.ok
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
              : "border-rose-500/40 bg-rose-500/15 text-rose-200"
          }`}
        >
          {message.text}
        </p>
      )}

      <Button
        type="submit"
        disabled={loading || uploadingImage || !storeId || stores.length === 0}
        className="w-full rounded-2xl bg-gradient-to-r from-[#b6f23a] to-emerald-400 py-4 text-sm font-black uppercase tracking-wider text-slate-950 shadow-[0_8px_28px_rgba(16,185,129,0.25)] transition hover:brightness-105 disabled:opacity-40"
      >
        {loading ? "Publicando producto..." : "⚡ Crear y publicar en tiempo real"}
      </Button>
    </form>
  );
};