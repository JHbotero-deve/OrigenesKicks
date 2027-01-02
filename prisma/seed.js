import { PrismaClient } from '@prisma/client';
import { assertSafeSeedTarget } from './seed-safety.js';

assertSafeSeedTarget();

const prisma = new PrismaClient();

async function main() {
  const tienda = await prisma.store.upsert({
    where: { id: 'tienda-medellin-001' },
    update: {},
    create: {
      id: 'tienda-medellin-001',
      name: 'Orígenes Kicks Medellín',
      address: 'Calle 10 # 43-100, El Poblado',
      city: 'Medellín',
      phone: '3001234567',
      active: true,
      invoicePrefix: 'OK',
      lastInvoiceNumber: 0,
    },
  });

  const acuarioStore = await prisma.store.upsert({
    where: { id: 'tienda-acuario-001' },
    update: {},
    create: {
      id: 'tienda-acuario-001',
      name: 'Acuario',
      address: 'Avenida del Agua # 15-20',
      city: 'Medellín',
      phone: '3009876543',
      active: true,
      invoicePrefix: 'AC',
      lastInvoiceNumber: 0,
    },
  });

  const productos = [
    { id: 'prod-001', name: 'Nike Air Force 1 Blancas', slug: 'nike-af1-blancas', description: 'El clásico que nunca falla.', price: 280000, basePrice: 280000, category: 'Casuales', active: true, isSpecial: false, salesCount: 45, imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80', sku: 'NK-AF1-W-001', taxRate: 19, color: 'Blanco' },
    { id: 'prod-002', name: 'Adidas Samba OG Negras', slug: 'adidas-samba-negras', description: 'El zapato de las canchas.', price: 280000, basePrice: 320000, discountPrice: 280000, category: 'Streetwear', active: true, isSpecial: true, salesCount: 38, imageUrl: 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=600&q=80', sku: 'AD-SMB-B-001', taxRate: 19, color: 'Negro' },
    { id: 'prod-003', name: 'New Balance 574 Gris', slug: 'nb-574-gris', description: 'Comodidad all-day con estilo retro.', price: 350000, basePrice: 350000, category: 'Running', active: true, isSpecial: false, salesCount: 22, imageUrl: 'https://images.unsplash.com/photo-1539185441755-769473a23570?w=600&q=80', sku: 'NB-574-G-001', taxRate: 19, color: 'Gris' },
    { id: 'prod-004', name: 'Jordan 1 Low Negro/Rojo', slug: 'jordan-1-low', description: 'La leyenda en versión baja.', price: 420000, basePrice: 480000, discountPrice: 420000, category: 'Basketball', active: true, isSpecial: true, salesCount: 67, imageUrl: 'https://images.unsplash.com/photo-1556906781-9a412961a7bd?w=600&q=80', sku: 'JD-J1L-BR-001', taxRate: 19, color: 'Negro/Rojo' },
    { id: 'prod-005', name: 'Vans Old Skool Blanco/Negro', slug: 'vans-old-skool', description: 'El skate shoe original.', price: 220000, basePrice: 220000, category: 'Skate', active: true, isSpecial: false, salesCount: 31, imageUrl: 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=600&q=80', sku: 'VN-OS-WB-001', taxRate: 19, color: 'Blanco/Negro' },
    { id: 'prod-006', name: 'Converse Chuck Taylor', slug: 'converse-chuck', description: 'El original que no pasa de moda.', price: 180000, basePrice: 180000, category: 'Casuales', active: true, isSpecial: false, salesCount: 55, imageUrl: 'https://images.unsplash.com/photo-1607522370275-f14206abe5d3?w=600&q=80', sku: 'CV-CT-W-001', taxRate: 19, color: 'Blanco' },
    { id: 'prod-007', name: 'Urban Runner Midnight', slug: 'urban-runner-midnight', description: 'Producto de demostración para pruebas de catálogo.', price: 249900, basePrice: 249900, category: 'Running', active: true, isSpecial: false, salesCount: 12, imageUrl: 'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=600&q=80', sku: 'OK-UR-M-001', taxRate: 19, color: 'Negro' },
    { id: 'prod-008', name: 'Street Runner Beach', slug: 'street-runner-beach', description: 'Producto de demostración para pruebas de catálogo.', price: 269900, basePrice: 269900, category: 'Streetwear', active: true, isSpecial: false, salesCount: 9, imageUrl: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600&q=80', sku: 'OK-SR-B-001', taxRate: 19, color: 'Arena' },
    { id: 'prod-009', name: 'Kicks Classic Street', slug: 'kicks-classic-street', description: 'Producto de demostración para pruebas de catálogo.', price: 289900, basePrice: 289900, category: 'Casuales', active: true, isSpecial: false, salesCount: 7, imageUrl: 'https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=600&q=80', sku: 'OK-KC-S-001', taxRate: 19, color: 'Blanco' },
    { id: 'prod-010', name: 'Premium Court', slug: 'premium-court', description: 'Producto de demostración para pruebas de catálogo.', price: 319900, basePrice: 319900, category: 'Basketball', active: true, isSpecial: false, salesCount: 5, imageUrl: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=600&q=80', sku: 'OK-PC-001', taxRate: 19, color: 'Azul' },
  ];

  for (const p of productos) {
    const { color, category, sku, taxRate, ...productData } = p;
    const existingProduct = await prisma.product.findFirst({
      where: { OR: [{ id: p.id }, { slug: p.slug }] },
      select: { id: true },
    });
    const product = existingProduct
      ? await prisma.product.findUniqueOrThrow({ where: { id: existingProduct.id } })
      : await prisma.product.create({ data: productData });

    for (const size of ['37', '38', '39', '40', '41', '42', '43', '44']) {
      const variantSku = `${sku}-T${size}`;
      const existingVariant = await prisma.variant.findFirst({
        where: { OR: [{ sku: variantSku }, { productId: product.id, storeId: tienda.id, size, color }] },
        select: { id: true },
      });
      if (existingVariant) continue;

      await prisma.variant.create({
        data: {
          productId: product.id,
          storeId: tienda.id,
          size,
          color,
          stock: 0,
          sku: variantSku,
        },
      });
    }

    console.log('OK:', p.name);
  }

  const acuarioProducts = [
    { id: 'ac-prod-001', name: 'Alimento en Escamas ProFish 250g', slug: 'alimento-escamas-profish-250g', description: 'Alimento completo y balanceado en escamas para peces tropicales.', price: 24900, basePrice: 28900, category: 'Peces', active: true, isSpecial: true, salesCount: 42, imageUrl: 'https://images.unsplash.com/photo-1522069169874-c58ec4b76be5?w=600&q=80', sku: 'AC-AL-250', size: '250g', color: 'Original' },
    { id: 'ac-prod-002', name: 'Filtro Interno Esponja 15W', slug: 'filtro-interno-esponja-15w', description: 'Filtro sumergible de alta eficiencia para acuarios de hasta 100L.', price: 65000, basePrice: 75000, category: 'Equipos', active: true, isSpecial: false, salesCount: 28, imageUrl: 'https://images.unsplash.com/photo-1535591273668-578e31182c4f?w=600&q=80', sku: 'AC-FL-15W', size: 'Única', color: 'Negro' },
    { id: 'ac-prod-003', name: 'Acondicionador Anticloro AquaSafe 500ml', slug: 'acondicionador-anticloro-aquasafe-500ml', description: 'Elimina instantáneamente el cloro y cloraminas del agua del grifo.', price: 32000, basePrice: 35000, category: 'Tratamientos', active: true, isSpecial: true, salesCount: 55, imageUrl: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=600&q=80', sku: 'AC-AQ-500', size: '500ml', color: 'Líquido' },
    { id: 'ac-prod-004', name: 'Bomba de Oxígeno Silenciosa 2 Salidas', slug: 'bomba-oxigeno-silenciosa-2-salidas', description: 'Compresor de aire de doble salida con regulador de flujo.', price: 48000, basePrice: 55000, category: 'Equipos', active: true, isSpecial: false, salesCount: 31, imageUrl: 'https://images.unsplash.com/photo-1524704654690-b56c05c78a00?w=600&q=80', sku: 'AC-BM-02', size: 'Única', color: 'Blanco' },
  ];

  for (const ap of acuarioProducts) {
    const { color, size, sku, ...productData } = ap;
    const existing = await prisma.product.findFirst({ where: { OR: [{ id: ap.id }, { slug: ap.slug }] }, select: { id: true } });
    const product = existing
      ? await prisma.product.findUniqueOrThrow({ where: { id: existing.id } })
      : await prisma.product.create({ data: productData });

    const existingVar = await prisma.variant.findFirst({
      where: { productId: product.id, storeId: acuarioStore.id },
      select: { id: true },
    });
    if (!existingVar) {
      await prisma.variant.create({
        data: {
          productId: product.id,
          storeId: acuarioStore.id,
          size,
          color,
          stock: 30,
          sku: `${sku}-AC`,
        },
      });
    }
    console.log('OK Acuario:', ap.name);
  }

  console.log('Seed listo!');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
