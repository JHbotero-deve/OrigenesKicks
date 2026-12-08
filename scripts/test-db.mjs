import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';

const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function testUrl(name, url) {
  console.log(`\nProbando con ${name}:`, url.replace(/:[^:@]+@/, ':****@'));
  const prisma = new PrismaClient({
    datasources: { db: { url } }
  });
  try {
    const count = await prisma.user.count();
    console.log(`[EXITO] ${name} conectado correctamente. Usuarios en BD: ${count}`);
    return true;
  } catch (err) {
    console.log(`[FALLO] ${name}:`, err.message);
    return false;
  } finally {
    await prisma.$disconnect();
  }
}

async function run() {
  console.log('=== PRUEBA DE CONEXIÓN PRISMA (POOLER Y DIRECTO) ===');
  await testUrl('DATABASE_URL (Pooler 6543)', process.env.DATABASE_URL);
  await testUrl('DIRECT_URL (Directo 5432)', process.env.DIRECT_URL);
}

run();
