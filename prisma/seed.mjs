import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const ownerEmail = (process.env.APP_OWNER_EMAIL || "jorgebotero190@gmail.com").trim().toLowerCase();

  await prisma.$transaction([
    prisma.adminAccessLog.deleteMany(),
    prisma.facturaItem.deleteMany(),
    prisma.factura.deleteMany(),
    prisma.envio.deleteMany(),
    prisma.pedidoItem.deleteMany(),
    prisma.pedido.deleteMany(),
    prisma.inventoryLog.deleteMany(),
    prisma.dailyClosing.deleteMany(),
    prisma.variant.deleteMany(),
    prisma.product.deleteMany(),
    prisma.provider.deleteMany(),
    prisma.user.deleteMany(),
    prisma.store.deleteMany(),
  ]);

  const store = await prisma.store.create({
    data: {
      name: "Orígenes Kicks · Medellín",
      address: "El Poblado, Medellín",
      city: "Medellín",
      phone: "3000000000",
      invoicePrefix: "OK",
      lastInvoiceNumber: 0,
      active: true,
    },
  });

  const owner = await prisma.user.create({
    data: {
      email: ownerEmail,
      password: "",
      name: "Jorge Botero",
      role: "OWNER",
      workStoreId: store.id,
    },
  });

  await prisma.user.createMany({
    data: [
      {
        email: "admin@origeneskicks.local",
        password: "",
        name: "Administrador Principal",
        role: "ADMIN",
        workStoreId: store.id,
      },
      {
        email: "cajero@origeneskicks.local",
        password: "",
        name: "Cajero Caja 1",
        role: "SELLER",
        workStoreId: store.id,
      },
      {
        email: "auditor@origeneskicks.local",
        password: "",
        name: "Auditor Inventario",
        role: "DELIVERY",
        workStoreId: store.id,
      },
    ],
  });

  const catalog = [
    {
      name: "Air Force 1 '07 Triple White",
      slug: "air-force-1-07-triple-white",
      description: "Clásico urbano en cuero blanco de corte bajo.",
      price: 380000,
      basePrice: 240000,
      displayOrder: 1,
      sizes: ["38", "39", "40", "41", "42"],
    },
    {
      name: "Dunk Low Panda Retro",
      slug: "dunk-low-panda-retro",
      description: "Contraste blanco y negro versátil para uso diario.",
      price: 420000,
      basePrice: 270000,
      displayOrder: 2,
      sizes: ["38", "39", "40", "41", "42", "43"],
    },
    {
      name: "Campus 00s Core Black",
      slug: "campus-00s-core-black",
      description: "Gamuza negra con franjas blancas y suela gum.",
      price: 390000,
      basePrice: 250000,
      displayOrder: 3,
      sizes: ["37", "38", "39", "40", "41"],
    },
  ];

  for (const item of catalog) {
    const stockPerSize = 5;
    const totalStock = item.sizes.length * stockPerSize;

    const product = await prisma.product.create({
      data: {
        name: item.name,
        slug: item.slug,
        description: item.description,
        price: item.price,
        basePrice: item.basePrice,
        stock: totalStock,
        active: true,
        displayOrder: item.displayOrder,
      },
    });

    for (const size of item.sizes) {
      const variant = await prisma.variant.create({
        data: {
          productId: product.id,
          storeId: store.id,
          size,
          sku: `${item.slug.toUpperCase().slice(0, 10)}-${size}`,
          price: item.price,
          stock: stockPerSize,
          active: true,
        },
      });

      await prisma.inventoryLog.create({
        data: {
          variantId: variant.id,
          storeId: store.id,
          performedById: owner.id,
          quantity: stockPerSize,
          impact: stockPerSize * (item.basePrice || 0),
          changeType: "INITIAL_SEED",
          reason: "Carga inicial limpia",
        },
      });
    }
  }

  console.log("Seed limpio completado:", {
    store: store.name,
    owner: owner.email,
    products: catalog.length,
  });
}

main()
  .catch((e) => {
    console.error("Error ejecutando seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
