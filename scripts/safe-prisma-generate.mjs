import { execSync } from "child_process";
import fs from "fs";
import path from "path";

try {
  execSync("npx prisma generate", { stdio: "inherit" });
} catch (error) {
  const errorMsg = String(error?.stderr || error?.stdout || error?.message || error);
  const prismaClientPath = path.join(process.cwd(), "node_modules", ".prisma", "client");

  if (
    (errorMsg.includes("EPERM") || errorMsg.includes("query_engine")) &&
    fs.existsSync(prismaClientPath)
  ) {
    console.warn("\n⚠️ [Prisma Generate] Motor bloqueado por un servidor dev u otro proceso Node en ejecución.");
    console.warn("   Se continuará con el cliente Prisma ya generado previamente en node_modules.\n");
    process.exit(0);
  } else {
    console.error("❌ Falló la generación de Prisma Client:", errorMsg);
    process.exit(1);
  }
}
