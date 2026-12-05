# Guía de despliegue - Orígenes Kicks

## 1. Requisitos

- Repositorio GitHub: `JHbotero-deve/OrigenesKicks`.
- Proyecto de Supabase con Auth y PostgreSQL configurados.
- Proyecto de Vercel conectado al repositorio.
- Node.js 24 o superior para desarrollo local.

## 2. Variables de entorno en Vercel

Configura las variables en **Vercel → Project Settings → Environment Variables**. Usa los valores reales de tus servicios; nunca los guardes en Git.

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (solo servidor; nunca usar el prefijo `NEXT_PUBLIC_`)
- `DATABASE_URL` (conexión de aplicación; puede usar el pooler de Supabase)
- `DIRECT_URL` (conexión directa PostgreSQL para migraciones)
- `WOMPI_PUBLIC_KEY`
- `WOMPI_INTEGRITY_SECRET`
- `WOMPI_EVENTS_SECRET`
- `NEXT_PUBLIC_APP_URL` (URL pública del sitio)
- `CRON_SECRET` (protege el endpoint de liberación de reservas)
- `RESEND_API_KEY` y `MAIL_FROM` si se habilita el envío de correos
- `APP_LICENSE_KEY`, `APP_OWNER_EMAIL` y `APP_MASTER_PIN` si se usa el módulo de licencias

No copies los valores de ejemplo como si fueran credenciales reales.

El dominio de producción verificado en Vercel es `https://origenes-kicks-six.vercel.app`. Configura `NEXT_PUBLIC_APP_URL` con ese valor, incluyendo `https://` y sin una ruta. El enlace anterior `https://origenes-kicks.vercel.app` devuelve `DEPLOYMENT_NOT_FOUND`.

## 3. Base de datos

Los cambios de esquema deben aplicarse mediante migraciones versionadas. Antes de publicar una versión:

```bash
npx prisma migrate deploy
npx prisma generate
```

No uses `prisma db push` en producción: evita saltarse el historial de migraciones.

El pipeline de GitHub Actions ejecuta las migraciones contra una base PostgreSQL temporal para validar el historial. Esto no modifica la base de datos de producción.

## 4. Recuperación de contraseña (Supabase Auth)

En **Supabase → Authentication → URL Configuration**, configura la URL pública del sitio y agrega a **Redirect URLs** la ruta de callback de cada entorno permitido:

- Producción: `https://origenes-kicks-six.vercel.app/auth/callback?next=/reset-password`
- Desarrollo local: `http://localhost:3000/auth/callback?next=/reset-password`

El enlace del correo debe volver a `/auth/callback`, que valida el código de Supabase y crea la sesión antes de abrir `/reset-password`. Agrega solo dominios que controles.

## 5. Primer usuario OWNER

1. Registra una cuenta desde `/register`.
2. Confirma el correo según la configuración de Supabase Auth.
3. En Supabase, localiza la fila de ese usuario en `users` y asigna el rol `OWNER` una sola vez.
4. Cierra sesión y vuelve a ingresar.
5. Comprueba que el panel muestre las opciones de propietario.

El rol OWNER no debe poder asignarse desde el endpoint público de creación de personal.

## 6. Despliegue

Vercel detecta Next.js desde el repositorio. Mantén el comando de compilación del proyecto:

```bash
npm run build
```

No ejecutes despliegues de producción hasta que el pipeline de CI esté verde y se hayan comprobado las variables de entorno.

## 7. Verificación posterior

- Registro e inicio de sesión con Supabase.
- Acceso al panel según el rol.
- Creación y consulta de productos y variantes.
- Reserva de inventario al crear un pedido.
- Confirmación de venta y generación de factura.
- Webhook de Wompi con firma y monto válidos.
- Liberación de reservas vencidas mediante el cron protegido.
- Acceso a reportes y auditoría únicamente con OWNER.
- Comprobación de cierres de caja y fechas en zona horaria `America/Bogota`.

No compartas secretos, datos de clientes ni tokens en incidencias o logs públicos.
