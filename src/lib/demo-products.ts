import type { Product } from "@/types/product";

export const SAMPLE_3D_SHOE_MODEL =
  "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/MaterialsVariantsShoe/glTF-Binary/MaterialsVariantsShoe.glb";

const demoShoes = [
  { id: "demo-af1", name: "Urban Court White", description: "Tenis urbano con giro 3D real dentro de la tarjeta. Diseño urbano con acabado premium.", category: "Casuales", basePrice: 280000, discountPrice: 238000, isSpecial: true, salesCount: 24, imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=85", colors: ["Blanco", "Negro"] },
  { id: "demo-samba", name: "Street Classic", description: "Tenis de estilo clásico con diseño versátil para uso diario.", category: "Streetwear", basePrice: 265000, discountPrice: null, isSpecial: false, salesCount: 18, imageUrl: "https://images.unsplash.com/photo-1584735175315-9d5df23860e6?w=900&q=85", colors: ["Negro", "Blanco"] },
  { id: "demo-runner", name: "Retro Runner", description: "Tenis deportivo con modelo interactivo en 360° y suela de alto retorno.", category: "Running", basePrice: 319900, discountPrice: 269900, isSpecial: true, salesCount: 15, imageUrl: "https://images.unsplash.com/photo-1605348532760-6753d2c43329?w=900&q=85", colors: ["Gris", "Azul"] },
  { id: "demo-court", name: "Court High", description: "Silueta alta de corte clásico con soporte reforzado.", category: "Basketball", basePrice: 389900, discountPrice: null, isSpecial: false, salesCount: 12, imageUrl: "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=900&q=85", colors: ["Negro/Rojo", "Blanco"] },
  { id: "demo-skate", name: "Skate Classic", description: "Perfil bajo de agarre firme para uso urbano.", category: "Skate", basePrice: 219900, discountPrice: 189900, isSpecial: false, salesCount: 9, imageUrl: "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=900&q=85", colors: ["Negro", "Arena"] },
  { id: "demo-canvas", name: "Canvas Low", description: "Construcción ligera en lona resistente.", category: "Casuales", basePrice: 179900, discountPrice: null, isSpecial: false, salesCount: 7, imageUrl: "https://images.unsplash.com/photo-1607522370275-f14206abe5d3?w=900&q=85", colors: ["Blanco", "Negro"] },
  { id: "demo-midnight", name: "Midnight Runner", description: "Amortiguación ligera y diseño nocturno.", category: "Running", basePrice: 249900, discountPrice: null, isSpecial: false, salesCount: 6, imageUrl: "https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=900&q=85", colors: ["Negro", "Gris"] },
  { id: "demo-beach", name: "Beach Street", description: "Tonos arena combinables para cualquier outfit.", category: "Streetwear", basePrice: 269900, discountPrice: 229900, isSpecial: false, salesCount: 4, imageUrl: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=900&q=85", colors: ["Arena", "Blanco"] },
  { id: "demo-classic", name: "Classic Street", description: "Clásico atemporal con detalles en contraste.", category: "Casuales", basePrice: 289900, discountPrice: null, isSpecial: false, salesCount: 3, imageUrl: "https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=900&q=85", colors: ["Blanco", "Azul"] },
  { id: "demo-premium", name: "Premium Court", description: "Edición especial de corte alto y acabados premium.", category: "Basketball", basePrice: 319900, discountPrice: null, isSpecial: false, salesCount: 2, imageUrl: "https://images.unsplash.com/photo-1552346154-21d32810aba3?w=900&q=85", colors: ["Azul", "Negro"] },
] as const;

export function getDemoProducts(): Product[] {
  return demoShoes.map((shoe, index) => ({
    id: shoe.id,
    name: shoe.name,
    description: shoe.description,
    basePrice: shoe.basePrice,
    discountPrice: shoe.discountPrice,
    isSpecial: shoe.isSpecial,
    salesCount: shoe.salesCount,
    category: shoe.category,
    active: true,
    imageUrl: shoe.imageUrl,
    model3dUrl: null,
    variants: shoe.colors.flatMap((color, colorIndex) =>
      ["37", "38", "39", "40", "41", "42", "43", "44"].map((size, sizeIndex) => ({
        id: `${shoe.id}-${colorIndex}-${size}`,
        productId: shoe.id,
        storeId: "medellin-principal",
        size,
        color,
        stock: 5,
        sku: `DEMO-${index + 1}-${colorIndex + 1}-${sizeIndex + 1}`,
        store: { id: "medellin-principal", name: "Orígenes Kicks Medellín", phone: null },
      })),
    ),
  }));
}
