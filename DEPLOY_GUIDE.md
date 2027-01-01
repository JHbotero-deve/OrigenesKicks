# Guía de despliegue - Orígenes Kicks

## 1. Requisitos

- Repositorio GitHub: \`JHbotero-deve/OrigenesKicks\`.
- Proyecto de Supabase con Auth y PostgreSQL configurados.
- Proyecto de Vercel conectado al repositorio.
- Node.js 24 o superior para desarrollo local.

## 2. Variables de entorno en Vercel

Configura las variables en **Vercel → Project Settings → Environment Variables**. Usa los valores reales de tus servicios; nunca los guardes en Git.

Variables base de Supabase y PostgreSQL:

- URL de Supabase: \`SUPABASE_URL\` o \`NEXT_PUBLIC_SUPABASE_URL\`.
- Clave pública de Supabase: \`SUPABASE_PUBLISHABLE_KEY\`, \`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY\` o el nombre antiguo \`NEXT_PUBLIC_SUPABASE_ANON_KEY\`.
- \`DATABASE_URL\` (conexión de aplicación; puede usar el pooler de Supabase).
- \`DIRECT_URL\` (conexión PostgreSQL usada por Prisma para migraciones).
- \`SUPABASE_SECRET_KEY\` o \`SUPABASE_SERVICE_ROLE_KEY\` solo en servidor, para crear y migrar cuentas internas.

Configura también:

- \`NEXT_PUBLIC_APP_URL\` con la URL pública de la aplicación.
- \`APP_OWNER_EMAIL\` con el correo confirmado del propietario inicial.
- \`CRON_SECRET\` para autenticar la liberación programada de reservas.

Variables opcionales:

- \`WOMPI_PUBLIC_KEY\`, \`WOMPI_INTEGRITY_SECRET\` y \`WOMPI_EVENTS_SECRET\` para pagos con Wompi.
- \`RESEND_API_KEY\` y \`MAIL_FROM\` para correos transaccionales de la aplicación.
- \`APP_LICENSE_KEY\` y \`APP_MASTER_PIN\` solo si se usa el módulo de licencias.
- \`BRIA_API_TOKEN\` solo en servidor para Kicks Studio AI.

No copies valores de ejemplo como si fueran credenciales reales. Nunca publiques claves secretas con prefijo \`NEXT_PUBLIC_\`.

El dominio de producción verificado es \`https://origenes-kicks-six.vercel.app\`. El enlace anterior \`https://origenes-kicks.vercel.app\` devuelve \`DEPLOYMENT_NOT_FOUND\`.

## 3. Base de datos

Los cambios de esquema deben aplicarse mediante migraciones versionadas. Antes de publicar una versión:

\`\`\`bash
npx prisma migrate deploy
npx prisma generate
\`\`\`

No uses \`prisma db push\` en producción. El pipeline de GitHub Actions ejecuta las migraciones contra una base PostgreSQL temporal y no modifica producción.

## 4. Acceso interno del equipo

El único sistema de autenticación es **Supabase Auth con correo y contraseña**. No existe registro público ni cuentas de clientes para iniciar sesión; las compras públicas se realizan como invitado.

En **Supabase → Authentication → Settings** desactiva los registros públicos (Allow new users to sign up). La aplicación crea personal desde el servidor mediante la API administrativa; no se debe habilitar un formulario público de registro.

La tabla \`users\` de PostgreSQL es la fuente de verdad para rol y tienda. Después de autenticar a la persona, el servidor consulta el correo en esa tabla y permite el acceso solo si la cuenta tiene uno de estos roles: \`OWNER\`, \`ADMIN\`, \`SELLER\` o \`DELIVERY\`. No se aceptan roles enviados desde el formulario ni metadatos editables del usuario.

Reglas de creación:

- \`OWNER\` puede crear \`ADMIN\`, \`SELLER\` y \`DELIVERY\`.
- \`ADMIN\` puede crear únicamente \`SELLER\` y \`DELIVERY\`, limitados a su propia tienda.
- Ningún formulario público crea cuentas.
- \`OWNER\` se asigna únicamente al correo confirmado configurado en \`APP_OWNER_EMAIL\`; no se puede crear desde la gestión ordinaria de personal.
- Revocar el acceso cambia el rol interno a \`CLIENT\`; el guard del servidor rechaza esa cuenta aunque siga existiendo en Supabase Auth.

Las cuentas internas nuevas se crean desde **Dashboard → Usuarios** o **Dashboard → Administración → Equipo**. El trabajador inicia sesión con el correo y la contraseña inicial asignada. Puede cambiarla después mediante recuperación por correo.

### Migración de cuentas antiguas

En el primer inicio de sesión, si la cuenta ya existe en \`users\` y la contraseña coincide con el hash heredado, el servidor crea o actualiza su identidad en Supabase Auth y elimina el hash antiguo de PostgreSQL. Esta migración no crea filas nuevas ni concede roles. El proceso requiere \`SUPABASE_SECRET_KEY\` o \`SUPABASE_SERVICE_ROLE_KEY\` en el servidor.

## 5. Configuración de Supabase Auth y correo

En **Supabase → Authentication → URL Configuration**:

- Site URL: \`https://origenes-kicks-six.vercel.app\`.
- Redirect URL de producción: \`https://origenes-kicks-six.vercel.app/auth/callback\`.
- Redirect URL local: \`http://localhost:3000/auth/callback\`.

Configura un proveedor SMTP propio en **Supabase → Authentication → SMTP Settings** y revisa la plantilla **Reset Password**. El enlace debe completar el flujo PKCE y volver a \`/auth/callback?next=/reset-password\`. La URL de callback debe estar permitida en Redirect URLs.

El servicio de correo integrado de Supabase tiene límites bajos y puede responder \`429\`; para producción utiliza SMTP propio. La aplicación no puede saltarse los límites del proveedor.

## 6. Recuperación de contraseña

El usuario selecciona **¿Olvidaste tu contraseña?**, escribe el correo registrado y recibe un enlace temporal de Supabase Auth. La aplicación no revela si un correo existe. El enlace vuelve por el callback PKCE, permite establecer una contraseña de mínimo ocho caracteres y cierra las sesiones anteriores mediante Supabase Auth.

Si el correo no pertenece a una cuenta interna activa o el enlace venció, no se concede acceso. Si la persona ya no tiene acceso a su correo registrado, un administrador debe corregir la cuenta desde el proveedor de identidad.

## 7. Primer usuario OWNER

Crea o verifica la identidad del correo propietario en Supabase Auth y asegúrate de que exista su fila en \`users\`. Configura \`APP_OWNER_EMAIL\` con ese mismo correo confirmado. Después de autenticarlo, la aplicación asigna \`OWNER\` a la fila existente y registra el acceso. No se crea una fila ni se concede OWNER solo por escribir ese correo.

## 8. Despliegue

Vercel detecta Next.js desde el repositorio. Mantén:

\`\`\`bash
npm run build
\`\`\`

No despliegues a producción hasta que CI esté verde y se hayan comprobado las variables y la configuración SMTP.

## 9. Verificación posterior

- Inicio de sesión con cuentas internas registradas.
- Rechazo de correos inexistentes y cuentas con rol \`CLIENT\`.
- Creación de \`ADMIN\` solo por OWNER.
- Creación de \`SELLER\` y \`DELIVERY\` por OWNER o ADMIN de su tienda.
- Rechazo de acceso tras revocar el rol.
- Solicitud y uso de recuperación por correo.
- Rechazo de enlaces vencidos o reutilizados.
- Cierre de sesiones tras cambiar contraseña.
- Comprobación de roles y permisos en API y páginas del servidor.
- Verificación de que los clientes siguen comprando como invitados.

No compartas secretos, datos de clientes ni tokens en incidencias o logs públicos.
