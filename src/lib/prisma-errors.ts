import { Prisma } from "@prisma/client";

export function isMissingDatabaseColumn(error: unknown, column: string) {
  return error instanceof Prisma.PrismaClientKnownRequestError
    && error.code === "P2022"
    && String(error.meta?.column ?? "").includes(column);
}
