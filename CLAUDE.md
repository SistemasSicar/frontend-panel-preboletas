# Panel de Preboletas: identidad visual y reglas del frontend

Panel web en Next.js (App Router), TypeScript estricto y Tailwind CSS 4. Corre en el puerto **7301** y solo habla con la **API de Preboletas** (7230). Nunca habla con la base ni con Dataverse. Todo en español: código, nombres, comentarios y textos.

## Identidad SiCar Farms (Brand Book, tomada del prototipo `example/Preboletas MVP.html`)

- **Verdes de marca:** Pantone 348C **`#00833E`** (acento) y 7488C **`#70D44B`** (secundario). Negro neutro `#1d1d1b`.
- **Logo:** `src/components/Logo.tsx` (SVG de SiCar Farms). Sus colores salen de `--logo-a` y `--logo-b`: en oscuro la parte A es blanca.
- **Tipografía:**
  - Avenir Next / Avenir si existe; si no, **Figtree** (Google Fonts, cargada con `next/font`).
  - **IBM Plex Mono** para folios, cuentas y códigos (clase `font-mono`).
  - Base 14 px. Títulos en peso 700–800.
- **Encabezado:** fijo arriba, con un borde inferior de 3 px en degradado de `#00833E` a `#70D44B`. Debajo, pestañas horizontales por rol (no hay barra lateral) con desplazamiento horizontal en el celular.
- **Contenido:** máximo 1280 px, en tarjetas con radio de 10 px.
- **Básculas:** placas grandes, "LIBRE" en verde y "OCUPADO" con una franja superior amarilla.

### Colores (variables CSS en `src/app/globals.css`, expuestas como utilidades de Tailwind)

| Token Tailwind | Claro | Oscuro | Uso |
|---|---|---|---|
| `fondo` | `#f3f6f2` | `#0d1310` | Fondo de página |
| `superficie` | `#ffffff` | `#141c17` | Tarjetas |
| `superficie-2` | `#ebf1e9` | `#1c2620` | Encabezados de tabla, formularios en línea |
| `linea` | `#d5ddd2` | `#2b382f` | Bordes |
| `texto` / `tenue` | `#1d1d1b` / `#5a6159` | `#e8eee9` / `#9ba79e` | Texto |
| `acento` (+ `acento-hover`, `acento-suave`, `sobre-acento`) | `#00833E` | `#70D44B` | Botón primario, LIBRE, pestaña activa |
| `peligro` (+ `-suave`) | `#B2292E` | `#ff7d73` | Errores, cancelar |
| `alerta` (+ `-suave`) | `#8a5d00` | `#FFC600` | Avisos |
| `info` (+ `-suave`) | `#0033A1` | `#94b3ff` | Enlaces, foco |

**Estados de la preboleta** (insignias): `st-pend` `#676767` (solo borde), `st-basc` `#FFC200`, `st-proc` `#2689D5`, `st-term` `#16A34A`, `st-inc` `#8B0AAA`. Los movimientos de la bitácora usan el `color` de `tipos_movimiento`.

### Modo claro y oscuro

- Sigue a `prefers-color-scheme`, salvo que la persona fije un tema con el botón sol/luna.
- El tema se guarda en la cookie `pb_tema`, que vale `claro` u `oscuro`; sin cookie, sigue al sistema.
- El layout raíz pone `data-theme` en `<html>` desde el servidor, así que no hay parpadeo.
- Las variables se redefinen en `@media (prefers-color-scheme: dark)` (con `:root:not([data-theme="light"])`) y en `:root[data-theme="dark"]`.

### Celular primero

- Todo debe funcionar a 360 px de ancho, con 16 px de margen lateral y sin desplazamiento horizontal de la página.
- Las tablas se desplazan dentro de su contenedor (`Tabla`).
- Las áreas táctiles miden al menos 36 px y se respetan las zonas seguras (`env(safe-area-inset-*)`).

## Reglas técnicas

- **Secretos y token:** el navegador **nunca** recibe secretos ni el token de Microsoft.
  - Las páginas son Server Components y llaman a la API desde el servidor (`src/lib/api.ts`, `server-only`).
  - Los formularios son Server Actions.
  - La única excepción es el WebSocket: el navegador recibe un ticket de 60 s mediante una acción del servidor y lo manda en el primer mensaje, nunca en la URL.
- **Sesión:** se guarda en cookies cifradas httpOnly (`pb_sesion.N`). `src/proxy.ts` exige sesión y renueva el token cuando le quedan menos de 5 minutos (nunca en una precarga).
  - Para salir de una sesión que ya no sirve usa `salirDeSesion(codigo)` (`src/lib/sesion-servidor.ts`), nunca un `redirect` a mano a `/api/auth/limpiar`: en Server Actions borra ahí mismo y en Server Components agrega la prueba firmada que exige limpiar.
  - Todo `catch` que devuelva un valor de respaldo debe llamar antes a `unstable_rethrow(error)` (de `next/navigation`).
- **Modales:** "Nueva preboleta" y el detalle se abren en modal desde Inicio, con rutas interceptadas en el slot `@modal`. Con enlace directo o al recargar se ven como página completa. El contenido vive en `contenido.tsx` y se reutiliza en los dos casos. El panel es para PC; el diseño para celular se resolverá en la app móvil.
- **Perfil:** se toma de `GET /yo` al entrar y en cada renovación (roles, unidad, permisos).
- **Visibilidad:** la decide la API (404 si no corresponde). El panel solo oculta lo que el rol no puede hacer (`src/lib/permisos.ts`) para no ofrecer botones que fallarían.
- **Tiempo real:** `TiempoReal` abre el WebSocket y, ante cualquier evento, hace `router.refresh()` (con espera de 400 ms para agrupar eventos).
- **Formatos:** zona `America/Mexico_City`, `es-MX`, dinero `$1,234.56`, kilos `1,234.5 kg`. Están en `src/lib/formato.ts`.
- **Prefijo `NEXT_PUBLIC_`:** hoy no hay ninguna variable con él. Ningún secreto puede llevarlo.
- **Verificación:** `npm run test`, `npm run typecheck`, `npm run lint` y `npm run build` deben pasar.
