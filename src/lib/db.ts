import { PrismaClient } from "@prisma/client";

function cleanDbUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  return raw.trim().replace(/^["']+|["']+$/g, "").trim();
}

const sanitizedDbUrl = cleanDbUrl(process.env.DATABASE_URL);
if (sanitizedDbUrl) {
  process.env.DATABASE_URL = sanitizedDbUrl;
}

const sanitizedDirectUrl = cleanDbUrl(process.env.DIRECT_URL);
if (sanitizedDirectUrl) {
  process.env.DIRECT_URL = sanitizedDirectUrl;
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient(
    sanitizedDbUrl
      ? { datasources: { db: { url: sanitizedDbUrl } } }
      : undefined
  );

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;