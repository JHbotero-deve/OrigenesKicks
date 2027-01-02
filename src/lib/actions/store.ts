"use server";

import type { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import { requireAuthenticatedUser } from "@/lib/auth-guard";
import { revalidatePath } from "next/cache";
import { STOREFRONT_PRESETS, type StorefrontPreset } from "@/lib/storefront-theme";

const isHexColor = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);

function validateStorefrontSettings(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const settings = value as Record<string, unknown>;
  if (typeof settings.preset !== "string" || !Object.prototype.hasOwnProperty.call(STOREFRONT_PRESETS, settings.preset)) return null;
  if (!isHexColor(settings.primaryColor) || !isHexColor(settings.backgroundColor) || !isHexColor(settings.surfaceColor) || !isHexColor(settings.textColor)) return null;
  const backgroundImageUrl = typeof settings.backgroundImageUrl === "string" ? settings.backgroundImageUrl.trim() : "";
  if (backgroundImageUrl.length > 2048) return null;
  if (backgroundImageUrl) {
    try {
      if (new URL(backgroundImageUrl).protocol !== "https:") return null;
    } catch {
      return null;
    }
  }
  return {
    preset: settings.preset as StorefrontPreset,
    primaryColor: settings.primaryColor,
    backgroundColor: settings.backgroundColor,
    surfaceColor: settings.surfaceColor,
    textColor: settings.textColor,
    backgroundImageUrl,
  };
}

export async function updateStoreSettings(data: {
  storeId: string;
  name: string;
  phone: string;
  address?: string;
  city?: string;
  storefrontSettings?: unknown;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireAuthenticatedUser();
    if (!auth.ok || !auth.dbUser) return { success: false, error: "No autorizado." };

    const { dbUser } = auth;
    const isOwner = dbUser.role === "OWNER";
    const isAdmin = dbUser.role === "ADMIN";
    if (!isOwner && (!isAdmin || dbUser.workStoreId !== data.storeId)) {
      return { success: false, error: "No tienes permisos para modificar la configuración de esta tienda." };
    }

    const name = data.name?.trim();
    const phone = data.phone?.trim();
    const address = data.address?.trim() || null;
    const city = data.city?.trim() || null;
    const storefrontSettings = validateStorefrontSettings(data.storefrontSettings);

    if (!name || name.length < 2) return { success: false, error: "El nombre del local es obligatorio (mínimo 2 caracteres)." };
    if (!phone || phone.length < 7) return { success: false, error: "Ingresa un número de teléfono válido." };
    if (!storefrontSettings) return { success: false, error: "La configuración visual contiene valores no válidos." };

    await prisma.store.update({
      where: { id: data.storeId },
      data: { name, phone, address, city, storefrontSettings: storefrontSettings as Prisma.InputJsonValue },
    });

    revalidatePath("/dashboard/store");
    revalidatePath("/dashboard");
    revalidatePath("/");
    revalidatePath("/products");
    return { success: true };
  } catch (error) {
    console.error("[updateStoreSettings] Error:", error);
    return { success: false, error: "No se pudo actualizar la configuración de la tienda." };
  }
}

export async function createStore(data: {
  name: string;
  phone: string;
  address?: string;
  city?: string;
}): Promise<{ success: boolean; store?: { id: string; name: string }; error?: string }> {
  try {
    const auth = await requireAuthenticatedUser();
    if (!auth.ok || !auth.dbUser || auth.dbUser.role !== "OWNER") {
      return { success: false, error: "No autorizado. Solo el Propietario puede crear nuevas tiendas." };
    }

    const name = data.name?.trim();
    const phone = data.phone?.trim();
    const address = data.address?.trim() || null;
    const city = data.city?.trim() || "Medellín";

    if (!name || name.length < 2) {
      return { success: false, error: "El nombre de la tienda es obligatorio (mínimo 2 caracteres)." };
    }
    if (!phone || phone.length < 7) {
      return { success: false, error: "Ingresa un número de teléfono válido para la tienda." };
    }

    const store = await prisma.store.create({
      data: {
        name,
        phone,
        address,
        city,
        active: true,
      },
      select: { id: true, name: true },
    });

    revalidatePath("/dashboard/store");
    revalidatePath("/dashboard");
    revalidatePath("/");
    revalidatePath("/products");

    return { success: true, store };
  } catch (error) {
    console.error("[createStore] Error:", error);
    return { success: false, error: "No se pudo crear la tienda. Verifica que el nombre no esté duplicado." };
  }
}
