"use server";

import prisma from "@/lib/db";
import { DEFAULT_BRAND_NAME } from "@/lib/brand";

export async function getStoreBrandName(): Promise<string> {
  const envBrand = process.env.NEXT_PUBLIC_STORE_BRAND_NAME || process.env.STORE_BRAND_NAME;
  if (envBrand) {
    return envBrand;
  }

  try {
    const timeoutPromise = new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), 2000)
    );

    const store = await Promise.race([
      prisma.store.findFirst({
        where: { active: true },
        select: { name: true },
        orderBy: { createdAt: "asc" },
      }),
      timeoutPromise,
    ]);

    if (store && typeof store === "object" && "name" in store && store.name) {
      return store.name;
    }
  } catch (err) {
    console.warn("[getStoreBrandName] Base de datos no disponible o reconectando. Usando marca base.");
  }

  return DEFAULT_BRAND_NAME;
}
