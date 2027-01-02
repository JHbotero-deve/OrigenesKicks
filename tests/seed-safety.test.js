import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { assertSafeSeedTarget } from '../prisma/seed-safety.js';

const localEnv = {
  NODE_ENV: 'development',
  SEED_DEMO_PRODUCTS: 'true',
  DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:5432/origenes',
};

test('bloquea la carga de datos en producción', () => {
  assert.throws(
    () => assertSafeSeedTarget({ ...localEnv, NODE_ENV: 'production' }),
    /bloqueado en producción/,
  );
});

test('exige activación explícita del seed', () => {
  assert.throws(
    () => assertSafeSeedTarget({ ...localEnv, SEED_DEMO_PRODUCTS: 'false' }),
    /SEED_DEMO_PRODUCTS=true/,
  );
});

test('rechaza bases de datos remotas', () => {
  assert.throws(
    () => assertSafeSeedTarget({
      ...localEnv,
      DATABASE_URL: 'postgresql://user:pass@db.example.supabase.co:5432/postgres',
    }),
    /solo puede ejecutarse contra una base local/,
  );
});

test('permite únicamente una base de datos local con activación explícita', () => {
  assert.doesNotThrow(() => assertSafeSeedTarget(localEnv));
});

test('el seed no borra datos ni sobrescribe inventario existente', () => {
  const seed = readFileSync(new URL('../prisma/seed.js', import.meta.url), 'utf8');
  assert.doesNotMatch(seed, /deleteMany\s*\(/);
  assert.doesNotMatch(seed, /stock:\s*3\b/);
  assert.match(seed, /stock:\s*0/);
  assert.match(seed, /if \(existingVariant\) continue/);
});

test('el seed legacy destructivo permanece deshabilitado', () => {
  const legacySeed = readFileSync(new URL('../prisma/seed.mjs', import.meta.url), 'utf8');
  assert.match(legacySeed, /throw new Error/);
  assert.doesNotMatch(legacySeed, /deleteMany\s*\(/);
});
