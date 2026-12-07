export function assertSafeSeedTarget(env = process.env) {
  if (env.NODE_ENV === 'production') {
    throw new Error('El seed de demostración está bloqueado en producción.');
  }
  if (env.SEED_DEMO_PRODUCTS !== 'true') {
    throw new Error('Para cargar datos demo, define SEED_DEMO_PRODUCTS=true explícitamente.');
  }
  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL es obligatorio.');
  }

  let databaseHost;
  try {
    databaseHost = new URL(env.DATABASE_URL).hostname;
  } catch {
    throw new Error('DATABASE_URL no es una URL válida.');
  }

  if (!['localhost', '127.0.0.1', '::1'].includes(databaseHost)) {
    throw new Error(`El seed solo puede ejecutarse contra una base local. Host recibido: ${databaseHost}`);
  }
}
