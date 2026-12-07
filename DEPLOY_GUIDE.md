# Guía de despliegue - Orígenes Kicks

## 1. Requisitos

- Repositorio GitHub: `JHbotero-deve/OrigenesKicks`.
- Proyecto de Supabase con Auth y PostgreSQL configurados.
- Proyecto de Vercel conectado al repositorio.
- Node.js 24 o superior para desarrollo local.

## 2. Variables de entorno en Vercel

Configura las variables en **Vercel → Project Settings → Environment Variables**. Usa los valores reales de tus servicios; nunca los guardes en Git.

Variables base de Supabase y PostgreSQL:

- URL de Supabase: `SUPABASE_URL` o `NEXT_PUBLIC_SUPABASE_URL`.
- Clave pública de Supabase: `SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` o el nombre antiguo `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- `DATABASE_URL` (conexión de aplicación; puede usar el pooler de Supabase).
- `DIRECT_URL` (conexión PostgreSQL usada por Prisma para migraciones).

Además, configura `SUPABASE_SECRET_KEY` o el nombre antiguo `SUPABASE_SERVICE_ROLE_KEY` para administrar cuentas del personal. Esta clave es solo de servidor: nunca la publiques con prefijo `NEXT_PUBLIC_`.

Configura también `NEXT_PUBLIC_APP_URL` con la URL pública y `APP_OWNER_EMAIL` con el correo confirmado que recibirá el rol OWNER después de autenticarse.

Variables opcionales según las funciones que utilices:

- `WOMPI_PUBLIC_KEY`, `WOMPI_INTEGRITY_SECRET` y `WOMPI_EVENTS_SECRET` para pagos con Wompi.
- `CRON_SECRET` para proteger el endpoint de liberación de reservas, invocado mediante Vercel Schedules cada 15 minutos en la zona `America/Bogota`.
- `RESEND_API_KEY` y `MAIL_FROM` para correos transaccionales de la aplicación. No reemplazan el SMTP de Supabase para el login.
- `APP_LICENSE_KEY` y `APP_MASTER_PIN` solo si se usa el módulo de licencias.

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

## 4. Acceso sin contraseña (Supabase Auth)

El login admite enlace de un solo uso por correo y código OTP por SMS. No se usan ni se solicitan contraseñas. El login solo autentica cuentas existentes; la página **Crear cuenta** solicita un enlace y permite crear una cuenta nueva.

En **Supabase → Authentication → URL Configuration**, configura la URL pública del sitio y agrega a **Redirect URLs** la ruta de callback de cada entorno permitido:

- Producción: `https://origenes-kicks-six.vercel.app/auth/callback`
- Desarrollo local: `http://localhost:3000/auth/callback`

Para correo, configura un proveedor SMTP propio en Supabase y la plantilla **Magic Link** con el enlace de confirmación de Supabase, por ejemplo:

```html
<a href="{{ .ConfirmationURL }}">Iniciar sesión en Orígenes Kicks</a>
```

El SMTP integrado tiene límites bajos y puede devolver `429`; el código no puede evitar ese límite del proveedor.

Para teléfono, habilita **Phone Auth** en Supabase, configura un proveedor SMS y asocia/verifica el número en la cuenta Auth existente. El número debe escribirse en formato internacional E.164, por ejemplo `+573001234567`. Los SMS pueden generar costos y deben tener límites de envío/CAPTCHA configurados en Supabase.

Si Supabase devuelve `429`, se alcanzó el límite de envío del proveedor. No se resuelve desde la aplicación: configura SMTP propio en Supabase y espera el restablecimiento del límite antes de probar de nuevo. Evita solicitar repetidamente enlaces mientras tanto.

La autenticación también depende de PostgreSQL. Comprueba `https://origenes-kicks-six.vercel.app/api/health`: una respuesta `503` significa que la aplicación no puede acceder a la base de datos, aunque Supabase haya aceptado el inicio de sesión.

## 5. Primer usuario OWNER

Configura `APP_OWNER_EMAIL` en Vercel con el correo confirmado que debe ser propietario. Después de autenticarse con ese correo, la aplicación asigna `OWNER` a su fila de `users` y registra el cambio en `admin_access_logs`. No se concede OWNER por el dato escrito en el formulario: la sesión debe estar verificada por Supabase.

Los cambios en variables de Vercel aplican a nuevos despliegues. Publica una nueva versión después de modificar `APP_OWNER_EMAIL`.

El rol OWNER no debe poder asignarse desde el endpoint de creación de personal.

## 6. Recuperación de acceso

La aplicación no ofrece acceso con contraseña ni recuperación de contraseña. Si se pierde acceso al correo o al teléfono verificado, corrige el método de autenticación en Supabase Auth; no solicites una contraseña desde la aplicación.

## 7. Despliegue

Vercel detecta Next.js desde el repositorio. Mantén el comando de compilación del proyecto:

```bash
npm run build
```

No ejecutes despliegues de producción hasta que el pipeline de CI esté verde y se hayan comprobado las variables de entorno.

## 8. Verificación posterior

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
