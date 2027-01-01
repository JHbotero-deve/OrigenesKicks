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

Configura también `NEXT_PUBLIC_APP_URL` con la URL pública, `APP_OWNER_EMAIL` con el correo confirmado que recibirá el rol OWNER después de autenticarse y `CRON_SECRET` para autenticar la liberación programada de reservas. Vercel Schedules invoca el endpoint cada 15 minutos en la zona `America/Bogota`; sin `CRON_SECRET`, el endpoint responde 401 y las reservas no se liberan automáticamente.

Variables opcionales según las funciones que utilices:

- `WOMPI_PUBLIC_KEY`, `WOMPI_INTEGRITY_SECRET` y `WOMPI_EVENTS_SECRET` para pagos con Wompi.
- `RESEND_API_KEY` y `MAIL_FROM` para correos transaccionales de la aplicación. No reemplazan el SMTP de Supabase para autenticación y recuperación.
- `APP_LICENSE_KEY` y `APP_MASTER_PIN` solo si se usa el módulo de licencias.
- `BRIA_API_TOKEN` para Kicks Studio AI. Es una variable solo de servidor; nunca uses el prefijo `NEXT_PUBLIC_` ni guardes el token en Git.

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

## 4. Acceso interno del equipo

El único sistema de autenticación es **Supabase Auth con correo y contraseña**. No existe registro público ni cuentas de clientes para iniciar sesión. Los clientes pueden comprar como invitados desde la tienda.

En **Supabase → Authentication → Settings**, desactiva los registros públicos (Allow new users to sign up). Las cuentas del personal se crean desde la administración mediante la API de servidor de Supabase Auth; no se debe habilitar un formulario público de registro.

La tabla `users` de PostgreSQL es la fuente de verdad para rol y tienda. Después de autenticar a la persona, el servidor consulta el correo en esa tabla y permite el acceso solo si la cuenta tiene uno de estos roles: `OWNER`, `ADMIN`, `SELLER` o `DELIVERY`. No se aceptan roles enviados desde el formulario ni metadatos editables del usuario.

Reglas de creación:

- `OWNER` puede crear `ADMIN`, `SELLER` y `DELIVERY`.
- `ADMIN` puede crear únicamente `SELLER` y `DELIVERY`, limitados a su propia tienda.
- Ningún formulario público crea cuentas.
- `OWNER` se asigna únicamente al correo confirmado configurado en `APP_OWNER_EMAIL`; no se puede crear desde la gestión ordinaria de personal.
- Revocar el acceso cambia el rol interno a `CLIENT`; el guard del servidor rechaza esa cuenta aunque siga existiendo en Supabase Auth.

Las cuentas internas nuevas se crean desde **Dashboard → Usuarios** o **Dashboard → Administración → Equipo**. El trabajador inicia sesión con el correo y la contraseña inicial asignada. Puede cambiarla después mediante recuperación por correo.

### Migración de cuentas antiguas

En el primer inicio de sesión, si la cuenta ya existe en `users` y la contraseña coincide con el hash heredado, el servidor crea o actualiza su identidad en Supabase Auth y elimina el hash antiguo de PostgreSQL. Esta migración no crea filas nuevas ni concede roles. El proceso requiere `SUPABASE_SECRET_KEY` o `SUPABASE_SERVICE_ROLE_KEY` en el servidor.

Si ya existe una fila `CLIENT` con el correo que el propietario o administrador autorizado va a registrar como trabajador, la administración reutiliza esa fila y conserva su identificador y relaciones; no crea un duplicado.

La autenticación también depende de PostgreSQL. Comprueba `https://origenes-kicks-six.vercel.app/api/health`: una respuesta `503` significa que la aplicación no puede acceder a la base de datos, aunque Supabase haya aceptado el inicio de sesión.

## 5. Configuración de Supabase Auth y correo

En **Supabase → Authentication → URL Configuration**:

- Site URL: `https://origenes-kicks-six.vercel.app`.
- Redirect URL de producción: `https://origenes-kicks-six.vercel.app/auth/callback`.
- Redirect URL de recuperación: `https://origenes-kicks-six.vercel.app/auth/callback?next=/reset-password`.
- Redirect URL local: `http://localhost:3000/auth/callback`.
- Redirect URL local de recuperación: `http://localhost:3000/auth/callback?next=/reset-password`.

Configura un proveedor SMTP propio en **Supabase → Authentication → SMTP Settings**.

En **Authentication → Email Templates → Reset Password**, configura el asunto y usa un enlace que envíe el token hash al callback de la aplicación. Plantilla HTML recomendada:

```html
<h2>Restablecer contraseña de Orígenes Kicks</h2>
<p>Recibimos una solicitud para cambiar la contraseña de tu cuenta interna.</p>
<p><a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password">Restablecer contraseña</a></p>
<p>Si no solicitaste este cambio, puedes ignorar este correo.</p>
```

El callback procesa `token_hash` con `verifyOtp` y crea la sesión SSR antes de mostrar el formulario de nueva contraseña. No uses una URL externa como destino. Mantén `Site URL` y las Redirect URLs limitadas a los dominios reales de la aplicación.

El SMTP integrado tiene límites bajos y puede devolver `429`; el código no puede evitar ese límite del proveedor. Para producción utiliza SMTP propio y evita solicitar repetidamente enlaces mientras el límite esté activo.

## 6. Recuperación de contraseña

El usuario selecciona **¿Olvidaste tu contraseña?**, escribe el correo registrado y recibe un enlace temporal de Supabase Auth. La aplicación no revela si un correo existe. El enlace verifica el token hash, permite establecer una contraseña de mínimo ocho caracteres y revoca los refresh tokens de las sesiones anteriores mediante el cierre global de Supabase Auth.

Los JWT de acceso ya emitidos pueden seguir siendo válidos hasta que venza su expiración configurada en Supabase; la revocación global impide renovar esas sesiones.

Si el correo no pertenece a una cuenta interna activa o el enlace venció, no se concede acceso. Si la persona ya no tiene acceso a su correo registrado, un administrador debe corregir la cuenta y su identidad en Supabase Auth.

## 7. Primer usuario OWNER

Configura `APP_OWNER_EMAIL` en Vercel con el correo confirmado que debe ser propietario. La fila de ese correo debe existir en `users` y su identidad debe existir en Supabase Auth. Después de autenticarse con ese correo, la aplicación asigna `OWNER` a su fila y registra el cambio en `admin_access_logs`. No se concede OWNER por el dato escrito en el formulario: la sesión debe estar verificada por Supabase.

Los cambios en variables de Vercel aplican a nuevos despliegues. Publica una nueva versión después de modificar `APP_OWNER_EMAIL`.

El rol OWNER no puede asignarse desde el endpoint de creación de personal.

## 8. Despliegue

Vercel detecta Next.js desde el repositorio. Mantén el comando de compilación del proyecto:

```bash
npm run build
```

No ejecutes despliegues de producción hasta que el pipeline de CI esté verde y se hayan comprobado las variables de entorno.

## 9. Verificación posterior

- Inicio de sesión con cuentas internas registradas.
- Rechazo de correos inexistentes y cuentas con rol `CLIENT`.
- Creación de `ADMIN` solo por OWNER.
- Creación de `SELLER` y `DELIVERY` por OWNER o ADMIN de su tienda.
- Rechazo de acceso tras revocar el rol.
- Solicitud y uso de recuperación por correo.
- Rechazo de enlaces vencidos o reutilizados.
- Revocación global de refresh tokens tras cambiar contraseña.
- Comprobación de roles y permisos en API y páginas del servidor.
- Verificación de que los clientes siguen comprando como invitados.
- Comprobación de cierres de caja y fechas en zona horaria `America/Bogota`.

No compartas secretos, datos de clientes ni tokens en incidencias o logs públicos.
