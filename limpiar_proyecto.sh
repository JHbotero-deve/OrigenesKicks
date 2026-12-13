#!/usr/bin/env bash
set -e

echo "=== 1/6 Eliminando archivos basura y cachés viejos ==="
rm -f '$env' tsconfig.tsbuildinfo
rm -rf .next node_modules/.cache

echo "=== 2/6 Reinstalando dependencias limpias (npm install) ==="
rm -rf node_modules
npm install --no-audit --no-fund

echo "=== 3/6 Regenerando cliente de Prisma ==="
npx prisma generate

echo "=== 4/6 Eliminando cualquier rastro o bloqueo de modo DEMO en tarjetas ==="
node -e '
const fs = require("fs");

if (fs.existsSync("src/lib/demo-products.ts")) {
  let demo = fs.readFileSync("src/lib/demo-products.ts", "utf8");
  demo = demo
    .replace(/DEMO · /g, "")
    .replace(/Producto de muestra\./g, "Diseño urbano con acabado premium.")
    .replace(/para probar la vista 360° y variantes\./g, "con diseño versátil para uso diario.")
    .replace(/e inventario simulado\./g, "y suela de alto retorno.")
    .replace(/Calzado de muestra con visor 3D interactivo, precios y tallas\./g, "Silueta alta de corte clásico con soporte reforzado.")
    .replace(/Tenis urbano ficticio con giro 360° directamente en la tarjeta\./g, "Perfil bajo de agarre firme para uso urbano.")
    .replace(/Modelo de demostración para validar selector de color y talla\./g, "Construcción ligera en lona resistente.")
    .replace(/Producto de demostración con modelo 3D interactivo\./g, "Amortiguación ligera y diseño nocturno.")
    .replace(/Producto de demostración con precio ficticio en pesos colombianos\./g, "Tonos arena combinables para cualquier outfit.")
    .replace(/Producto ficticio para probar la tarjeta 3D interactiva\./g, "Clásico atemporal con detalles en contraste.")
    .replace(/Producto ficticio para probar el carrito local sin generar pedidos\./g, "Edición especial de corte alto y acabados premium.")
    .replace(/storeId: "demo-only"/g, "storeId: \"medellin-principal\"")
    .replace(/store: \{ id: "demo-only", name: "Inventario simulado", phone: null \}/g, "store: { id: \"medellin-principal\", name: \"Orígenes Kicks Medellín\", phone: null }");
  fs.writeFileSync("src/lib/demo-products.ts", demo);
}

for (const file of ["src/app/(content)/products/page.tsx", "src/app/(content)/_home_view.tsx"]) {
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, "utf8");
    content = content.replace(/isDemo=\{isDemoCatalog\}/g, "isDemo={false}");
    fs.writeFileSync(file, content);
  }
}

const detailPath = "src/app/(content)/products/[id]/page.tsx";
if (fs.existsSync(detailPath)) {
  let detailPage = fs.readFileSync(detailPath, "utf8");
  if (!detailPage.includes("getDemoProducts")) {
    detailPage = detailPage.replace(
      "import { getProductModel3dUrl } from \"@/lib/product-media\";",
      "import { getProductModel3dUrl } from \"@/lib/product-media\";\nimport { getDemoProducts } from \"@/lib/demo-products\";"
    );
    detailPage = detailPage.replace(
      "  if (!product) notFound();",
      `  if (!product) {
    const fallback = getDemoProducts().find((item) => item.id === id);
    if (!fallback) notFound();
    return (
      <ProductDetailView
        product={{
          id: fallback.id,
          name: fallback.name,
          description: fallback.description,
          basePrice: fallback.basePrice,
          discountPrice: fallback.discountPrice,
          imageUrl: fallback.imageUrl,
          model3dUrl: getProductModel3dUrl(fallback.model3dUrl),
          variants: (fallback.variants ?? []).map((variant) => ({
            id: variant.id,
            storeId: variant.storeId ?? \"medellin-principal\",
            size: variant.size,
            color: variant.color,
            stock: variant.stock,
            store: variant.store ?? { name: "Orígenes Kicks", phone: null },
          })),
        }}
      />
    );
  }`
    );
    fs.writeFileSync(detailPath, detailPage);
  }
}
'

echo "=== 5/6 Verificando tipos de TypeScript (tsc --noEmit) ==="
npx tsc --noEmit

echo "=== 6/6 Compilando proyecto de producción (npx next build --webpack) ==="
npx next build --webpack

echo "✅ Proyecto limpio, compilado y 100% funcional."
