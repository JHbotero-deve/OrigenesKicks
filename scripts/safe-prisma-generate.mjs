import { execSync } from "child_process";
import fs from "fs";
import path from "path";

try {
  execSync("npx prisma generate", { stdio: "pipe" });
} catch (error) {
  const errorMsg = [
    error?.message,
    error?.stdout?.toString(),
    error?.stderr?.toString(),
    Array.isArray(error?.output) ? error.output.map((o) => o?.toString() || "").join("\n") : "",
  ].join("\n");

  const prismaClientPath = path.join(process.cwd(), "node_modules", ".prisma", "client");

  if (
    (errorMsg.includes("EPERM") ||
      errorMsg.includes("query_engine") ||
      errorMsg.includes("operation not permitted")) &&
    fs.existsSync(prismaClientPath)
  ) {
    console.warn("\n⚠️ [Prisma Generate] Motor de base de datos bloqueado por un proceso Node en ejecución (ej. next dev).");
    console.warn("   Se continuará utilizando el cliente Prisma ya generado previamente en node_modules.\n");
    process.exit(0);
  } else {
    console.error("❌ Falló la generación de Prisma Client:\n", errorMsg);
    process.exit(1);
  }
}
