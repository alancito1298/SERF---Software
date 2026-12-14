# Informe Técnico: Migración del Frontend de SERF a Next.js

Este informe explica **por qué se reestructuró el proyecto en Next.js**, detalla las **malas prácticas y riesgos técnicos** detectados en la versión original (HTML/JS vanilla) y resume las **mejoras concretas** conseguidas en la nueva arquitectura (`frontend/`).

---

## 1. Resumen Ejecutivo: ¿Por qué migramos a Next.js?

La versión original de SERF funcionaba como un prototipo rápido basado en archivos HTML monolíticos ([panel.html](file:///c:/Users/Alancito/Desktop/Nueva%20carpeta/Serf-main/panel.html) de ~75 KB y 1.195 líneas, y [menu.html](file:///c:/Users/Alancito/Desktop/Nueva%20carpeta/Serf-main/menu.html) de ~25 KB y 340 líneas) con CSS y JavaScript incrustados en el mismo archivo.

Aunque ese enfoque sirve para validar una idea inicial, **se vuelve insostenible al crecer el producto**: cada nueva pantalla, idioma, rol o integración multiplica el riesgo de regresiones, hace imposible trabajar en equipo sin conflictos y dificulta el mantenimiento y el despliegue seguro.

Estructurar el frontend en **Next.js (App Router + TypeScript + Tailwind CSS)** resuelve estos cuellos de botella desde la base:
- **Separación de responsabilidades**: UI, estado, traducciones, reglas de dominio y acceso a datos viven en capas independientes.
- **Tipado estricto (TypeScript)**: los errores de contrato (campos nulos, nombres de columnas, estados de pedido) se detectan al compilar, no en producción con un cliente delante.
- **Rutas limpias y SEO/UX modernas**: `/menu/demo-bar`, `/panel/orders`, `/panel/menu`, `/legal` en lugar de `menu.html?v=...` y pestañas que no cambian la URL.
- **Desacoplamiento del backend**: toda la UI consume una capa `src/services/*` que hoy funciona con datos mock en `localStorage` y mañana puede conectarse a Supabase/Stripe sin reescribir componentes.

---

## 2. Malas Prácticas Detectadas en el Proyecto Original

A continuación se listan los problemas técnicos concretos encontrados al auditar el código base original:

### 2.1 Arquitectura monolítica ("God Files")
- **Problema**: [panel.html](file:///c:/Users/Alancito/Desktop/Nueva%20carpeta/Serf-main/panel.html) concentra en un único archivo de **1.195 líneas** el HTML, todo el CSS, la autenticación (login, signup, onboarding), las 9 secciones del panel (pedidos, reservas, menú, inventario, diseño, legal, ajustes, QR, ventas), la lógica de impresión ESC/POS, la subida de imágenes y las llamadas directas a Supabase.
- **Impacto**: Cualquier cambio pequeño en una sección puede romper otra; no existe reutilización de componentes ni división de código (*code splitting*), obligando al navegador a descargar y parsear toda la aplicación aunque el usuario solo abra el login.

### 2.2 Acoplamiento total entre UI y Backend (Supabase)
- **Problema**: Las vistas HTML llaman directamente a `sb.from(...)`, `sb.rpc(...)` y `sb.functions.invoke(...)` mezclados con la creación de nodos DOM (ej. [menu.html](file:///c:/Users/Alancito/Desktop/Nueva%20carpeta/Serf-main/menu.html#L115-L138), [panel.html](file:///c:/Users/Alancito/Desktop/Nueva%20carpeta/Serf-main/panel.html#L200-L224)).
- **Impacto**: Es imposible desarrollar o probar el frontend de forma aislada sin una base de datos activa, dificulta los tests automatizados y obliga a tocar decenas de vistas si cambia el esquema o el proveedor de backend.

### 2.3 Manipulación imperativa del DOM y reconstrucción completa de pantalla
- **Problema**: Se usa un micro-helper manual `h(tag, props, ...kids)` junto con `app.replaceChildren(...)` para destruir y volver a pintar toda la página ante cualquier cambio (ej. al cambiar idioma en [menu.html](file:///c:/Users/Alancito/Desktop/Nueva%20carpeta/Serf-main/menu.html#L140-L170) o al navegar entre pestañas).
- **Impacto**: Se pierde el foco de teclado y la posición de scroll, los formularios son frágiles y el mantenimiento de estados complejos (modales, carrito, filtros) genera bugs sutiles.

### 2.4 Estado global mutable y contaminación del `window`
- **Problema**:
  - Variables globales mutables en el ámbito raíz (`let venue, tab, orders, cats, prods, range`, `const cart = new Map()`).
  - Sobrescritura directa de APIs nativas del navegador: `window.alert = m => _alert(_t(String(m)))` en [panel.html](file:///c:/Users/Alancito/Desktop/Nueva%20carpeta/Serf-main/panel.html#L80-L81).
  - Recarga forzada de toda la aplicación (`location.reload()`) simplemente para cambiar el idioma del panel ([panel.html](file:///c:/Users/Alancito/Desktop/Nueva%20carpeta/Serf-main/panel.html#L84)) o cerrar sesión.
- **Impacto**: Efectos secundarios impredecibles, mala experiencia de usuario (parpadeos y pérdida de estado al recargar) y código difícil de depurar.

### 2.5 Duplicación de código (violación del principio DRY)
- **Problema**: Funciones idénticas copiadas y pegadas en múltiples archivos HTML:
  - `h()` duplicada en `menu.html`, `panel.html` y `privacidad-cliente.html`.
  - `wallToISO()` duplicada en [menu.html](file:///c:/Users/Alancito/Desktop/Nueva%20carpeta/Serf-main/menu.html#L223-L233) y [panel.html](file:///c:/Users/Alancito/Desktop/Nueva%20carpeta/Serf-main/panel.html#L107-L117).
  - `lum()` (cálculo de contraste de color) duplicada en `menu.html` y `panel.html`.
- **Impacto**: Corregir un bug en un archivo deja el mismo bug vivo en los otros.

### 2.6 Gestión manual de dependencias y credenciales en texto plano
- **Problema**:
  - Librerías de terceros copiadas manualmente en la raíz del repositorio ([supabase-2.45.4.js](file:///c:/Users/Alancito/Desktop/Nueva%20carpeta/Serf-main/supabase-2.45.4.js) de 110 KB, [qrcode-1.4.4.js](file:///c:/Users/Alancito/Desktop/Nueva%20carpeta/Serf-main/qrcode-1.4.4.js) de 56 KB) sin `package.json`, sin *lockfile* y sin auditoría de vulnerabilidades.
  - Configuración hardcodeada en [config.js](file:///c:/Users/Alancito/Desktop/Nueva%20carpeta/Serf-main/config.js) en lugar de variables de entorno (`.env.local` / `NEXT_PUBLIC_*`).
  - Datos reales/CSV de producción y scripts SQL mezclados en la misma carpeta raíz que los archivos públicos servidos al navegador.
- **Impacto**: Riesgo de exponer archivos internos (`.sql`, `.csv`, `.ts` de webhooks) si se despliega la carpeta raíz directamente en un hosting estático, y dificultad para actualizar dependencias con parches de seguridad.

### 2.7 Ausencia de TypeScript, Linter y paso de Build
- **Problema**: Sin tipado estático, sin verificación automática en compilación, sin minificación/tree-shaking ni optimización de assets.
- **Impacto**: Errores de escritura en propiedades (`venue.default_language`, `order.payment_status`, claves de i18n) solo se descubren cuando un usuario real pulsa el botón afectado.

### 2.8 Navegación sin rutas reales y UX básica
- **Problema**: El panel no actualiza la URL al cambiar de pestaña (`show('orders')`, `show('menu')`, etc.), por lo que el botón "Atrás" del navegador, los marcadores o refrescar la página devuelven siempre a la vista inicial. Además se usan `window.alert()` nativos bloqueantes para errores y validaciones.

---

## 3. Comparativa: Antes vs. Después (`frontend/`)

| Aspecto | Versión Original (Vanilla) | Nueva Estructura (`frontend/` Next.js) |
| :--- | :--- | :--- |
| **Estructura** | 4 archivos `.html` monolíticos en la raíz | App Router modular por dominio (`app/`, `components/`, `domain/`, `services/`, `i18n/`, `stores/`) |
| **Tipado** | JavaScript sin tipos | TypeScript estricto (`src/domain/types.ts` alineado con `serf_esquema.sql`) |
| **Acceso a datos** | Llamadas Supabase dentro de la UI | Capa de servicios desacoplada (`src/services/*`) con mock en `localStorage` |
| **Rutas** | `menu.html?v=demo-bar`, `panel.html` | `/menu/[slug]`, `/menu/[slug]/privacy`, `/login`, `/signup`, `/onboarding`, `/panel/*`, `/legal` |
| **Estilos y UI** | CSS inline y `<style>` por archivo | Tailwind CSS + tokens CSS + componentes accesibles (`Button`, `Card`, `Badge`, `Modal`, `Input`) |
| **Duplicación** | `wallToISO`, `lum`, `h` repetidos | Utilidades únicas y reutilizables en `src/domain/formatters.ts` e `image-utils.ts` |
| **Calidad / Build** | Sin verificación automática | `next build` + comprobación de tipos TS (21 rutas verificadas sin errores) |

---

## 4. Próximos Pasos Recomendados

1. **Publicar en GitHub**: Inicializar Git en el repositorio (o vincular al remoto existente) manteniendo `frontend/.gitignore` para no subir `node_modules/` ni `.next/`.
2. **Separar archivos públicos de archivos internos**: Mover los `.sql`, `.csv` y funciones Edge (`payments.ts`, `stripe-webhook.ts`) a una carpeta `supabase/` o `backend/` cuando se inicie la fase de backend.
3. **Integrar Backend sin tocar la UI**: Sustituir los repositorios mock en `frontend/src/services/*` por el cliente oficial `@supabase/supabase-js` usando variables de entorno (`NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
