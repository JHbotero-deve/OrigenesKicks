import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const SNEAKER_IMAGES = [
  "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80", // Red Nike
  "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=800&q=80", // White Sneaker
  "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=800&q=80", // Colorful
  "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=800&q=80", // Nike Air
  "https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=800&q=80", // Stylish runner
  "https://images.unsplash.com/photo-1607522370275-f14206abe5d3?auto=format&fit=crop&w=800&q=80", // Modern shoe
  "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=800&q=80", // Classic
  "https://images.unsplash.com/photo-1515955656352-a1fa3ffcd111?auto=format&fit=crop&w=800&q=80", // Urban
  "https://images.unsplash.com/photo-1575537302964-96cd47c06b1b?auto=format&fit=crop&w=800&q=80", // Sport
  "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=800&q=80", // Casual
];

const MODEL_3D_SAMPLE = "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/MaterialsVariantsShoe/glTF-Binary/MaterialsVariantsShoe.glb";

const PRODUCTS_DATA = [
  { name: "Orígenes Air Street Pro", desc: "Diseñados para alto rendimiento urbano con amortiguación avanzada.", price: 289900, usage: "Deporte y Urbano", gender: "UNISEX", category: "Running" },
  { name: "Medellín Retro Classic", desc: "Estilo clásico de los 90 rediseñado con cuero sintético nacional de alta durabilidad.", price: 219900, usage: "Diario", gender: "UNISEX", category: "Casual" },
  { name: "Antioquia Flex 360", desc: "Máxima flexibilidad y transpirabilidad para tus rutinas diarias.", price: 249900, usage: "Entrenamiento", gender: "HOMBRE", category: "Sport" },
  { name: "Barrio High Urban", desc: "Bota urbana con suela vulcanizada antideslizante y diseño audaz.", price: 329900, usage: "Urbano", gender: "UNISEX", category: "Sneakers" },
  { name: "Trail Origen Explorer", desc: "Calzado de montaña y senderismo con tracción superior en terrenos difíciles.", price: 359900, usage: "Aventura", gender: "HOMBRE", category: "Outdoor" },
  { name: "Orígenes Minimal White", desc: "Minimalismo puro en color blanco impecable para combinar con todo.", price: 199900, usage: "Diario", gender: "MUJER", category: "Casual" },
  { name: "SpeedRunner Elite", desc: "Livianos como el aire, ideales para running de media distancia.", price: 389900, usage: "Deporte", gender: "UNISEX", category: "Running" },
  { name: "Skater Pro Board", desc: "Reforzados en zonas de mayor desgaste para skaters y amantes del streetwear.", price: 239900, usage: "Urbano", gender: "HOMBRE", category: "Skate" },
  { name: "Orígenes Flow Neon", desc: "Toques fluorescentes y diseño futurista que destaca en la noche.", price: 279900, usage: "Urbano", gender: "UNISEX", category: "Moda" },
  { name: "Classic Gum Sole", desc: "Suela de goma tradicional con lona reforzada de alta resistencia.", price: 189900, usage: "Diario", gender: "UNISEX", category: "Casual" },
  { name: "Orígenes Titan Sport", desc: "Estructura robusta para entrenamientos de fuerza y alto impacto.", price: 349900, usage: "Entrenamiento", gender: "HOMBRE", category: "Gym" },
  { name: "Urban Breeze Low", desc: "Malla ultra ventilada para mantener tus pies frescos todo el día.", price: 229900, usage: "Diario", gender: "MUJER", category: "Casual" },
  { name: "Orígenes Night Rider", desc: "Diseño en tonos oscuros con detalles reflectantes para visibilidad nocturna.", price: 299900, usage: "Urbano", gender: "UNISEX", category: "Sneakers" },
  { name: "PowerFlex Gym", desc: "Estabilidad lateral insuperable para crossfit y levantamiento.", price: 319900, usage: "Entrenamiento", gender: "UNISEX", category: "Gym" },
  { name: "Orígenes District X", desc: "La combinación perfecta entre elegancia urbana y comodidad deportiva.", price: 339900, usage: "Urbano", gender: "HOMBRE", category: "Moda" },
  { name: "SoftStep Comfort", desc: "Plantilla de memoria acolchada para caminar horas sin fatiga.", price: 209900, usage: "Diario", gender: "MUJER", category: "Confort" },
  { name: "Orígenes Cyber Kicks", desc: "Estética cyberpunk con líneas angulares y acabados metalizados.", price: 399900, usage: "Urbano", gender: "UNISEX", category: "Exclusivo" },
  { name: "Terra Trekker", desc: "Resistentes al agua y diseñados para condiciones climáticas adversas.", price: 379900, usage: "Aventura", gender: "UNISEX", category: "Outdoor" },
  { name: "Orígenes Velocity V2", desc: "Segunda generación de nuestros tenis más vendidos para velocidad.", price: 310900, usage: "Deporte", gender: "UNISEX", category: "Running" },
  { name: "Orígenes Heritage 1985", desc: "Edición especial conmemorativa con acabados artesanales de alta gama.", price: 459900, usage: "Colección", gender: "UNISEX", category: "Edición Limitada" },
];

async function seed20Kicks() {
  console.log('=== CREANDO 20 TARJETAS DE CALZADO DE PRUEBA (3D & 360°) ===');

  let store = await prisma.store.findFirst({ where: { active: true } });
  if (!store) {
    store = await prisma.store.create({
      data: {
        name: 'Orígenes Kicks - Sede Central Medellín',
        address: 'Carrera 45 # 50-20',
        city: 'Medellín',
        phone: '3001234567',
      },
    });
    console.log('Tienda creada:', store.name);
  } else {
    console.log('Usando tienda existente:', store.name);
  }

  const sizes = ['38', '39', '40', '41', '42', '43'];
  const colors = ['Negro / Blanco', 'Blanco Puro', 'Gris Metálico', 'Azul Navy', 'Rojo Fuego'];

  let createdCount = 0;

  for (let i = 0; i < PRODUCTS_DATA.length; i++) {
    const item = PRODUCTS_DATA[i];
    const slug = `tenis-prueba-${i + 1}-${item.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;

    // Verificar si ya existe
    const existing = await prisma.product.findUnique({ where: { slug } });
    if (existing) {
      console.log(`[Omitido] ${item.name} ya existe.`);
      continue;
    }

    const imageUrl = SNEAKER_IMAGES[i % SNEAKER_IMAGES.length];
    const basePrice = item.price;
    const discountPrice = i % 3 === 0 ? Math.round(basePrice * 0.85) : null; // Cada 3 productos con descuento

    const product = await prisma.product.create({
      data: {
        name: item.name,
        slug,
        description: `${item.desc} (Categoría: ${item.category} - Uso: ${item.usage} - ${item.gender}). Fabricado con altos estándares de calidad nacional.`,
        price: basePrice,
        basePrice,
        discountPrice,
        isSpecial: i < 3, // Los primeros 3 destacados
        stock: 150,
        active: true,
        displayOrder: i + 1,
        imageUrl,
        model3dUrl: MODEL_3D_SAMPLE, // Modelo 3D interactivo en 360°
      },
    });

    // Crear variantes para tallas y colores
    for (const size of sizes) {
      const color = colors[i % colors.length];
      const sku = `OK-${i + 1}-${size}-${color.slice(0, 3).toUpperCase()}`;
      await prisma.variant.create({
        data: {
          productId: product.id,
          storeId: store.id,
          size,
          color,
          sku,
          price: basePrice,
          stock: 25, // 25 pares por talla
          active: true,
        },
      });
    }

    createdCount++;
    console.log(`[Creado] (${createdCount}/20) ${item.name} - $${basePrice.toLocaleString('es-CO')} con visor 3D 360°`);
  }

  console.log(`\n¡Listo! Se han generado ${createdCount} nuevas tarjetas de calzado de prueba con éxito.`);
  console.log('Ya puedes navegar por la tienda en tu navegador y probar los modelos 3D, carrito y tallas.');
}

seed20Kicks()
  .catch((e) => {
    console.error('Error al poblar las 20 tarjetas de prueba:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
