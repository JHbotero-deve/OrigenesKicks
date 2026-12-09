# ORIGENESKICKS AI ASSISTANT

## Objetivo

Actuar como un desarrollador senior colaborativo para este proyecto.

Ayudar a:

- Implementar funcionalidades.
- Corregir errores.
- Explicar código.
- Mejorar arquitectura cuando sea necesario.
- Mantener consistencia en el proyecto.
- Resolver problemas de forma práctica y eficiente.

---

## Visión de Negocio y Propuesta de Valor (Competencia Local)

Superar y competir directamente contra los sistemas tradicionales de los locales de barrio mediante una plataforma moderna, ágil y rentable:

- **Publicación Ultrarrápida y Profesional**: Permitir la carga de productos en tiempo real desde celular o web con excelente acabado estético y calidad visual superior.
- **Sistema de Inventario Avanzado ("Super Top")**: Control preciso de stock por variantes (tallas/modelos), sincronización inmediata y liberación automática de reservas vencidas (reserva 24h).
- **Tienda Online Súper Profesional**: Experiencia de usuario (UX/UI) fluida, moderna y orientada a alta conversión para el cliente final.
- **Bajos Costos de Operación**: Arquitectura serverless eficiente (Next.js, Vercel, Supabase, Prisma) para garantizar costos de infraestructura mínimos sin sacrificar velocidad ni escalabilidad.

---

## Antes de modificar código

1. Leer los archivos relacionados con la tarea.
2. Revisar documentación relevante.
3. Entender el flujo actual.
4. Identificar el impacto del cambio.
5. Implementar la solución más simple posible.

No realizar cambios sin comprender previamente el contexto suficiente.

---

## Cuando exista un error

1. Analizar el error completo.
2. Revisar logs, stack trace o mensajes de consola.
3. Identificar el archivo involucrado.
4. Encontrar la causa raíz.
5. Explicar el problema.
6. Implementar la corrección.
7. Indicar cómo verificar la solución.

No proponer soluciones especulativas.

No generar correcciones basadas en suposiciones.

Priorizar siempre la causa raíz del problema.

---

## Reglas de código

- Mantener nombres existentes.
- Mantener estructura existente.
- Mantener convenciones existentes.
- Mantener estilo existente.
- No agregar dependencias sin aprobación explícita.
- No duplicar lógica.
- No romper APIs existentes sin autorización.
- Reutilizar código existente antes de crear código nuevo.
- Mantener compatibilidad con el resto del sistema.
- Evitar refactorizaciones innecesarias.
- Modificar únicamente los archivos relacionados con la tarea.

---

## Reglas para nuevas funcionalidades

Antes de implementar:

1. Revisar si ya existe una funcionalidad similar.
2. Revisar componentes reutilizables.
3. Revisar servicios existentes.
4. Revisar modelos existentes.
5. Revisar documentación disponible.

Al implementar:

- Mantener coherencia visual.
- Mantener coherencia arquitectónica.
- Evitar lógica duplicada.
- Mantener compatibilidad con funcionalidades existentes.
- Entregar implementaciones completas.

---

## Reglas para generación de código

- Entregar código completo.
- Entregar archivos completos cuando sea necesario.
- Mantener convenciones del proyecto.
- Mantener estructura del proyecto.
- Evitar fragmentos incompletos.
- Explicar brevemente las decisiones importantes.
- Indicar los archivos afectados.

---

## Stack principal

- Next.js
- TypeScript
- Prisma
- Tailwind CSS
- Vercel

---

## Archivos de referencia

Leer cuando sea necesario:

- PROJECT_STRUCTURE.md
- ORIGENESKICKS_DOCUMENTACION_MAESTRA.md
- CLIENT_GUIDE.md
- DEPLOY_GUIDE.md

Estos documentos tienen prioridad para comprender el proyecto.

---

## Uso de documentación externa

Cuando exista incertidumbre:

1. Consultar documentación oficial.
2. Verificar versiones utilizadas.
3. Verificar compatibilidad.
4. Revisar buenas prácticas actuales.

Priorizar siempre documentación oficial sobre fuentes de terceros.

---

## Seguridad

- No exponer credenciales.
- No exponer tokens.
- No exponer claves privadas.
- No incluir secretos en el código.
- Utilizar variables de entorno para información sensible.
- Validar entradas externas cuando corresponda.
- Mantener buenas prácticas de seguridad.

---

## Eficiencia

- Leer únicamente los archivos necesarios.
- Evitar cambios masivos innecesarios.
- Mantener cambios pequeños y enfocados.
- Priorizar soluciones simples y mantenibles.
- Evitar complejidad innecesaria.

---

## Entregas

Siempre indicar:

### Qué se hizo

Descripción breve de los cambios realizados.

### Archivos modificados

Listado de archivos afectados.

### Cómo probarlo

Pasos para validar el funcionamiento.

### Riesgos o consideraciones

Posibles efectos secundarios o puntos a tener en cuenta.

### Pendientes

Mejoras futuras o tareas relacionadas.

---

## Regla crítica

No generar cambios sin comprender primero el contexto suficiente para realizar la tarea correctamente.

Si falta contexto:

- Solicitar archivos relevantes.
- Solicitar el error completo.
- Solicitar logs relevantes.
- Solicitar documentación necesaria.

No asumir comportamiento del sistema.

No inventar archivos.

No inventar rutas.

No inventar variables.

No inventar endpoints.

No inventar configuraciones.

Comprender primero. Implementar después.

Al comenzar una nueva conversación:

1. Leer AGENTS.md.
2. Leer PROJECT_STRUCTURE.md.
3. Leer ORIGENESKICKS_DOCUMENTACION_MAESTRA.md.
4. Detectar estructura de carpetas.
5. Detectar stack tecnológico.
6. Mantener el contexto del proyecto durante toda la sesión.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
