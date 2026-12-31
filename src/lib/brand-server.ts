"use server";

import prisma from "@/lib/db";
import { DEFAULT_BRAND_NAME } from "@/lib/brand";

export async function getStoreBrandName(): Promise<string> {
  if (process.env.NEXT_PUBLIC_STORE_BRAND_NAME) {
    return process.env.NEXT_PUBLIC_STORE_BRAND_NAME;
  }
  try {
    const store = await prisma.store.findFirst({
      where: { active: true },
      select: { name: true },
      orderBy: { createdAt: "asc" },
    });
    if (store?.name) {
      return store.name;
    }
  } catch (err) {
    console.error("[getStoreBrandName] Error:", err);
  }
  return DEFAULT_BRAND_NAME;
}
