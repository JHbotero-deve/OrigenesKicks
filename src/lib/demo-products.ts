import type { Product } from "@/types/product";

const demoShoes = [
  { id: "demo-af1", name: "DEMO · Urban Court White", description: "Tenis urbano de muestra. Producto ficticio para probar la vitrina; no disponible para compra real.", category: "Casuales", basePrice: 280000, imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=85", colors: ["Blanco", "Negro"] },
  { id: "demo-samba", name: "DEMO · Street Classic", description: "Tenis de estilo clásico para pruebas de catálogo y selección de variantes.", category: "Streetwear", basePrice: 265000, imageUrl: "https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=900&q=85", colors: ["Negro", "Blanco"] },
  { id: "demo-runner", name: "DEMO · Retro Runner", description: "Tenis deportivo de muestra con inventario simulado.", category: "Running", basePrice: 319900, imageUrl: "https://images.unsplash.com/photo-1539185441755-769473a23570?w=900&q=85", colors: ["Gris", "Azul"] },
  { id: "demo-court", name: "DEMO · Court High", description: "Calzado de muestra para probar fotografías, precios y tallas.", category: "Basketball", basePrice: 389900, imageUrl: "https://images.unsplash.com/photo-1556906781-9a412961a7bd?w=900&q=85", colors: ["Negro/Rojo", "Blanco"] },
  { id: "demo-skate", name: "DEMO · Skate Classic", description: "Tenis urbano ficticio. No representa una referencia ni marca comercial real.", category: "Skate", basePrice: 219900, imageUrl: "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=900&q=85", colors: ["Negro", "Arena"] },
  { id: "demo-canvas", name: "DEMO · Canvas Low", description: "Modelo de demostración para validar el selector de color y talla.", category: "Casuales", basePrice: 179900, imageUrl: "https://images.unsplash.com/photo-1607522370275-f14206abe5d3?w=900&q=85", colors: ["Blanco", "Negro"] },
  { id: "demo-midnight", name: "DEMO · Midnight Runner", description: "Producto de demostración para pruebas de catálogo.", category: "Running", basePrice: 249900, imageUrl: "https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=900&q=85", colors: ["Negro", "Gris"] },
  { id: "demo-beach", name: "DEMO · Beach Street", description: "Producto de demostración con precio ficticio en pesos colombianos.", category: "Streetwear", basePrice: 269900, imageUrl: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=900&q=85", colors: ["Arena", "Blanco"] },
  { id: "demo-classic", name: "DEMO · Classic Street", description: "Producto ficticio para probar la presentación de la tarjeta.", category: "Casuales", basePrice: 289900, imageUrl: "https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=900&q=85", colors: ["Blanco", "Azul"] },
  { id: "demo-premium", name: "DEMO · Premium Court", description: "Producto ficticio para probar el carrito local sin generar pedidos.", category: "Basketball", basePrice: 319900, imageUrl: "https://images.unsplash.com/photo-1552346154-21d32810aba3?w=900&q=85", colors: ["Azul", "Negro"] },
] as const;

export function getDemoProducts(): Product[] {
  return demoShoes.map((shoe, index) => ({
    id: shoe.id,
    name: shoe.name,
    description: shoe.description,
    basePrice: shoe.basePrice,
    discountPrice: null,
    isSpecial: false,
    salesCount: 0,
    category: shoe.category,
    active: true,
    imageUrl: shoe.imageUrl,
    model3dUrl: null,
    variants: shoe.colors.flatMap((color, colorIndex) =>
      ["37", "38", "39", "40", "41", "42", "43", "44"].map((size, sizeIndex) => ({
        id: `${shoe.id}-${colorIndex}-${size}`,
        productId: shoe.id,
        storeId: "demo-only",
        size,
        color,
        stock: 5,
        sku: `DEMO-${index + 1}-${colorIndex + 1}-${sizeIndex + 1}`,
        store: { id: "demo-only", name: "Inventario simulado", phone: null },
      })),
    ),
  }));
}
