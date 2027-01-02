"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import prisma from "@/lib/db";
import { requireRole, ROLES_MANAGE_CATALOG } from "@/lib/auth-guard";
import { isMissingDatabaseColumn } from "@/lib/prisma-errors";
import { createAdminClient } from "@/lib/supabase-admin";

const ProductSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(1).max(60).optional(),
  description: z.string().trim().max(1000).optional(),
  basePrice: z.number().finite().positive(),
  discountPrice: z.number().finite().positive().nullable().optional(),
  imageUrl: z.string().trim().url().max(1000).optional().or(z.literal("")),
  cardBackgroundUrl: z.string().trim().max(1000).refine((value) => value === "" || /^\/product-backgrounds\/[a-z0-9-]+\.svg$/i.test(value) || /^https?:\/\/[a-z0-9.-]+(?::\d+)?(?:\/|$)/i.test(value)).optional(),
  galleryUrls: z.array(z.string().trim().url().max(1000)).max(5).optional(),
  model3dUrl: z.string().trim().url().max(1000).optional().or(z.literal("")),
  storeId: z.string().trim().min(1).max(128).optional(),
  sku: z.string().trim().max(80).optional(),
  variants: z.array(z.object({
    size: z.string().trim().min(1).max(20),
    color: z.string().trim().min(1).max(60),
    stock: z.number().int().min(0).max(100000),
  })).min(1).max(100),
});

function slugify(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export async function createProduct(data: unknown) {
  const auth = await requireRole(ROLES_MANAGE_CATALOG);
  if (!auth.ok) return { success: false, error: "No tienes permisos para crear productos" };

  const parsed = ProductSchema.safeParse(data);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message || "Datos del producto inválidos" };

  const input = parsed.data;
  const discountPrice = input.discountPrice && input.discountPrice < input.basePrice ? input.discountPrice : null;
  const baseSlug = slugify(input.name);
  let slug = baseSlug || `producto-${Date.now()}`;
  let suffix = 1;

  while (await prisma.product.findUnique({ where: { slug }, select: { id: true } })) {
    slug = `${baseSlug}-${suffix++}`;
  }

  const requestedStoreId = auth.dbUser.role === "OWNER" ? input.storeId : auth.dbUser.workStoreId;
  let store = requestedStoreId ? await prisma.store.findFirst({ where: { id: requestedStoreId, active: true }, select: { id: true } }) : null;

  if (!store) {
    store = await prisma.store.findFirst({ where: { active: true }, select: { id: true } });
  }
  if (!store) {
    store = await prisma.store.create({
      data: {
        name: "Orígenes Kicks Principal",
        phone: "3000000000",
        address: "Sede Principal",
        city: "Medellín",
        active: true,
      },
      select: { id: true },
    });
  }

  const variantSkus = input.variants.map((variant, index) =>
    `${input.sku || slug}-${variant.size}-${index + 1}`.toUpperCase().replace(/[^A-Z0-9-]/g, "-")
  );

  if (new Set(variantSkus).size !== variantSkus.length) {
    return { success: false, error: "Las variantes generan SKU duplicados" };
  }

  const seen = new Set<string>();
  for (const variant of input.variants) {
    const key = `${variant.size}|${variant.color}`.toLowerCase();
    if (seen.has(key)) return { success: false, error: "No puedes repetir talla y color en el mismo producto" };
    seen.add(key);
  }

  const productData = {
    name: input.name,
    slug,
    category: input.category || "Calzado",
    description: input.description || null,
    price: discountPrice ?? input.basePrice,
    basePrice: input.basePrice,
    discountPrice,
    imageUrl: input.imageUrl || null,
    cardBackgroundUrl: input.cardBackgroundUrl || null,
    galleryUrls: input.galleryUrls ?? [],
    model3dUrl: input.model3dUrl || null,
    variants: {
      create: input.variants.map((variant, index) => ({
        size: variant.size,
        color: variant.color,
        stock: variant.stock,
        sku: variantSkus[index],
        store: { connect: { id: store.id } },
      })),
    },
  };

  try {
    let product;
    try {
      const lastProductOrder = await prisma.product.aggregate({
        where: { active: true },
        _max: { displayOrder: true },
      });

      product = await prisma.product.create({
        data: {
          ...productData,
          displayOrder: (lastProductOrder._max.displayOrder ?? -1) + 1,
        },
        select: { id: true, name: true },
      });
    } catch (error) {
      if (!isMissingDatabaseColumn(error, "display_order")) throw error;

      product = await prisma.product.create({
        data: productData,
        select: { id: true, name: true },
      });
    }

    revalidatePath("/products");
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard/inventory");
    return { success: true, product };
  } catch (error) {
    console.error("Error creando producto:", error);
    return { success: false, error: "No se pudo crear el producto. Verifica que los datos no estén duplicados." };
  }
}

const UpdateProductSchema = z.object({
  id: z.string().trim().min(1).max(64),
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(1).max(60),
  description: z.string().trim().max(1000),
  basePrice: z.number().finite().positive(),
  discountPrice: z.number().finite().positive().nullable(),
  imageUrl: z.string().trim().url().max(1000).nullable(),
  cardBackgroundUrl: z.string().trim().max(1000).refine((value) => value === "" || /^\/product-backgrounds\/[a-z0-9-]+\.svg$/i.test(value) || /^https?:\/\/[a-z0-9.-]+(?::\d+)?(?:\/|$)/i.test(value)).optional(),
});

export async function updateProduct(data: unknown) {
  const auth = await requireRole(ROLES_MANAGE_CATALOG);
  if (!auth.ok) return { success: false, error: "No tienes permisos para editar productos" };
  const parsed = UpdateProductSchema.safeParse(data);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message || "Datos del producto inválidos" };
  const input = parsed.data;
  if (input.discountPrice !== null && input.discountPrice >= input.basePrice) {
    return { success: false, error: "El precio de oferta debe ser menor al precio base" };
  }

  try {
    const existing = await prisma.product.findUnique({ where: { id: input.id }, select: { id: true, active: true } });
    if (!existing || !existing.active) return { success: false, error: "El producto no existe o ya está desactivado" };

    const baseSlug = slugify(input.name);
    let slug = baseSlug || `producto-${Date.now()}`;
    let suffix = 1;
    while (await prisma.product.findFirst({ where: { slug, NOT: { id: input.id } }, select: { id: true } })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const product = await prisma.product.update({
      where: { id: input.id },
      data: {
        name: input.name,
        slug,
        category: input.category,
        description: input.description || null,
        basePrice: input.basePrice,
        discountPrice: input.discountPrice,
        price: input.discountPrice ?? input.basePrice,
        imageUrl: input.imageUrl,
        ...(input.cardBackgroundUrl !== undefined ? { cardBackgroundUrl: input.cardBackgroundUrl || null } : {}),
      },
      select: { id: true, name: true },
    });

    revalidatePath("/products");
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard/inventory");
    return { success: true, product };
  } catch (error) {
    console.error("Error actualizando producto:", error);
    return { success: false, error: "No se pudo actualizar el producto. Verifica los datos e inténtalo de nuevo." };
  }
}

export async function deactivateProduct(productId: unknown) {
  const auth = await requireRole(ROLES_MANAGE_CATALOG);
  if (!auth.ok) return { success: false, error: "No tienes permisos para desactivar productos" };
  const parsed = z.string().trim().min(1).max(64).safeParse(productId);
  if (!parsed.success) return { success: false, error: "Identificador de producto inválido" };

  try {
    const result = await prisma.product.updateMany({
      where: { id: parsed.data, active: true },
      data: { active: false },
    });
    if (result.count !== 1) return { success: false, error: "El producto no existe o ya está desactivado" };
    revalidatePath("/products");
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard/inventory");
    return { success: true };
  } catch (error) {
    console.error("Error desactivando producto:", error);
    return { success: false, error: "No se pudo desactivar el producto." };
  }
}

const ReorderProductsSchema = z.array(z.string().trim().min(1).max(64)).min(1).max(500)
  .refine((ids) => new Set(ids).size === ids.length, "La lista contiene productos repetidos");

export async function reorderProducts(productIds: unknown) {
  const auth = await requireRole(ROLES_MANAGE_CATALOG);
  if (!auth.ok) return { success: false, error: "No tienes permisos para ordenar productos" };

  const parsed = ReorderProductsSchema.safeParse(productIds);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "La lista de productos no es válida" };
  }

  const activeProducts = await prisma.product.findMany({
    where: { active: true },
    select: { id: true },
  });
  const activeProductIds = new Set(activeProducts.map((product) => product.id));
  if (
    parsed.data.length !== activeProductIds.size ||
    parsed.data.some((productId) => !activeProductIds.has(productId))
  ) {
    return { success: false, error: "La lista cambió. Actualiza la página e inténtalo de nuevo." };
  }

  try {
    await prisma.$transaction(
      parsed.data.map((id, displayOrder) =>
        prisma.product.update({ where: { id }, data: { displayOrder }, select: { id: true } }),
      ),
    );

    revalidatePath("/products");
    revalidatePath("/dashboard/products");
    return { success: true };
  } catch (error) {
    console.error("Error guardando el orden de productos:", error);
    return { success: false, error: "No se pudo guardar el orden. Inténtalo de nuevo." };
  }
}

export async function uploadProductImage(formData: FormData) {
  const auth = await requireRole(ROLES_MANAGE_CATALOG);
  if (!auth.ok) return { success: false, error: "No tienes permisos para subir archivos de catálogo." };

  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) return { success: false, error: "Selecciona una foto o un video válido." };
  if (file.size > 25 * 1024 * 1024) return { success: false, error: "El archivo supera el límite de 25 MB." };

  const extension = file.name.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() ?? "";
  const mime = file.type.toLowerCase();
  const mimeExtensions: Record<string, string> = {
    "video/mp4": "mp4",
    "video/webm": "webm",
    "video/quicktime": "mov",
    "image/avif": "avif",
    "image/gif": "gif",
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };
  const allowedVideoExtensions = ["mp4", "webm", "mov", "m4v"];
  const allowedImageExtensions = ["avif", "gif", "jpg", "jpeg", "png", "webp"];
  const isVideo = mime.startsWith("video/") || allowedVideoExtensions.includes(extension);
  const supportedExtensions = isVideo ? allowedVideoExtensions : allowedImageExtensions;
  const fileExt = supportedExtensions.includes(extension) ? extension : mimeExtensions[mime] || "";
  if (isVideo && !allowedVideoExtensions.includes(fileExt)) {
    return { success: false, error: "Formato de video no compatible. Usa MP4, WebM o MOV." };
  }
  if (!fileExt) return { success: false, error: "No se pudo identificar un formato de imagen compatible." };
  if (!isVideo && !(mime.startsWith("image/") || allowedImageExtensions.includes(fileExt))) {
    return { success: false, error: "Formato no compatible. Selecciona una imagen o un video." };
  }

  const contentTypes: Record<string, string> = {
    mp4: "video/mp4",
    webm: "video/webm",
    mov: "video/quicktime",
    m4v: "video/mp4",
    avif: "image/avif",
    gif: "image/gif",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
  };
  const contentType = contentTypes[fileExt] || mime;
  if (!contentType) return { success: false, error: "No se pudo identificar el formato del archivo." };

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    if (isVideo) {
      const isIsoBmff = buffer.length >= 12 && buffer.toString("ascii", 4, 8) === "ftyp";
      const isWebm = buffer.length >= 4 && buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
      if (!isIsoBmff && !isWebm) {
        return { success: false, error: "El archivo no contiene un video MP4, MOV o WebM válido." };
      }
    }

    const supabase = createAdminClient();
    const bucketName = "product-images";
    const { data: buckets } = await supabase.storage.listBuckets();
    if (!buckets?.some((bucket) => bucket.name === bucketName)) {
      await supabase.storage.createBucket(bucketName, { public: true }).catch((error) => {
        console.warn("Advertencia creando bucket Supabase:", error);
      });
    }

    const folder = isVideo ? "videos" : "products";
    const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`;
    const { error: uploadError } = await supabase.storage.from(bucketName).upload(fileName, buffer, {
      contentType,
      cacheControl: "3600",
      upsert: true,
    });
    if (uploadError) {
      console.error("[uploadProductImage] Error en Supabase Storage:", uploadError);
      return { success: false, error: `Error subiendo archivo: ${uploadError.message}` };
    }

    const { data } = supabase.storage.from(bucketName).getPublicUrl(fileName);
    return { success: true, url: data.publicUrl, isVideo, contentType };
  } catch (error) {
    console.error("[uploadProductImage] Excepción:", error);
    return { success: false, error: error instanceof Error ? error.message : "Error inesperado al subir el archivo." };
  }
}

export async function uploadProductModel(formData: FormData) {
  const auth = await requireRole(ROLES_MANAGE_CATALOG);
  if (!auth.ok) return { success: false, error: "No tienes permisos para subir modelos 3D." };

  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) return { success: false, error: "Selecciona un archivo GLB válido." };
  if (!file.name.toLowerCase().endsWith(".glb")) return { success: false, error: "El modelo debe estar en formato .glb." };
  if (file.size > 25 * 1024 * 1024) return { success: false, error: "El modelo GLB supera el límite de 25 MB." };

  try {
    const supabase = createAdminClient();
    const bucketName = "product-images";
    const { data: buckets } = await supabase.storage.listBuckets();
    if (!buckets?.some((bucket) => bucket.name === bucketName)) {
      await supabase.storage.createBucket(bucketName, { public: true }).catch((error) => {
        console.warn("Advertencia creando bucket Supabase:", error);
      });
    }

    const fileName = `models/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.glb`;
    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.subarray(0, 4).toString("utf8") !== "glTF") return { success: false, error: "El archivo no tiene una cabecera GLB válida." };

    const { error: uploadError } = await supabase.storage.from(bucketName).upload(fileName, buffer, {
      contentType: "model/gltf-binary",
      cacheControl: "3600",
      upsert: true,
    });
    if (uploadError) return { success: false, error: `Error subiendo modelo 3D: ${uploadError.message}` };

    const { data } = supabase.storage.from(bucketName).getPublicUrl(fileName);
    return { success: true, url: data.publicUrl };
  } catch (error) {
    console.error("[uploadProductModel] Excepción:", error);
    return { success: false, error: error instanceof Error ? error.message : "Error inesperado al subir el modelo 3D." };
  }
}

export type BulkProductItem = {
  name: string;
  category?: string;
  description?: string;
  basePrice: number;
  discountPrice?: number | null;
  imageUrl?: string;
  color: string;
  sizes: { size: string; stock: number }[];
  storeId?: string;
};

export async function createBulkProducts(items: BulkProductItem[]) {
  const auth = await requireRole(ROLES_MANAGE_CATALOG);
  if (!auth.ok) return { success: false, error: "No tienes permisos para crear productos por lote." };

  if (!Array.isArray(items) || items.length === 0) {
    return { success: false, error: "No se proporcionaron productos para importar." };
  }

  if (items.length > 200) {
    return { success: false, error: "El límite de importación masiva por lote es de 200 productos por archivo." };
  }

  try {
    let createdCount = 0;

    for (const item of items) {
      if (!item.name || !item.basePrice || item.basePrice <= 0) continue;
      const cleanName = item.name.trim();
      if (cleanName.length < 2) continue;

      const requestedStoreId = auth.dbUser.role === "OWNER" ? item.storeId : auth.dbUser.workStoreId;
      const targetStoreId = requestedStoreId || (await prisma.store.findFirst({ where: { active: true }, select: { id: true } }))?.id;
      if (!targetStoreId) continue;

      const baseSlug = slugify(cleanName);
      let slug = baseSlug || `producto-${Date.now()}`;
      let suffix = 1;

      while (await prisma.product.findUnique({ where: { slug }, select: { id: true } })) {
        slug = `${baseSlug}-${suffix++}`;
      }

      const color = (item.color || "Negro").trim();
      const validSizes = (item.sizes || []).filter((s) => s.size && s.stock >= 0);
      if (validSizes.length === 0) continue;

      const discountPrice =
        item.discountPrice && item.discountPrice > 0 && item.discountPrice < item.basePrice
          ? item.discountPrice
          : null;

      const variantData = validSizes.map((s, idx) => ({
        size: String(s.size).trim(),
        color,
        stock: Math.min(10000, Math.max(0, Math.floor(s.stock))),
        sku: `${slug}-${s.size}-${idx + 1}`.toUpperCase().replace(/[^A-Z0-9-]/g, "-"),
        storeId: targetStoreId,
      }));

      await prisma.product.create({
        data: {
          name: cleanName,
          slug,
          category: item.category?.trim() || "Calzado",
          description: item.description?.trim() || null,
          price: discountPrice ?? item.basePrice,
          basePrice: item.basePrice,
          discountPrice,
          imageUrl: item.imageUrl?.trim() || null,
          variants: {
            create: variantData,
          },
        },
      });

      createdCount++;
    }

    revalidatePath("/products");
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard/inventory");

    return { success: true, count: createdCount };
  } catch (error) {
    console.error("Error en importación masiva:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error durante la importación masiva.",
    };
  }
}

