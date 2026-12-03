# Panel de Preboletas

Panel web en Next.js 16 (App Router), con React 19, Tailwind CSS 4 y TypeScript estricto. Corre en el puerto **7301** y solo habla con la **API de Preboletas** (7230). La identidad visual de SiCar Farms y las reglas del frontend están en `CLAUDE.md`.

## Cómo funciona

```
Navegador ──► Panel (servidor Next.js) ──► Microsoft Entra ID (login, registro "Preboletas")
   │                 └──► API de Preboletas (Bearer): GET /yo al entrar y en cada renovación; el resto de las pantallas
   └──── WebSocket ──► API /ws  (ticket de 60 s en el primer mensaje; nunca el token)
```

- **Login:** directo con Microsoft (Authorization Code + PKCE, librería `openid-client`). El secreto vive solo en el servidor.
- **Sesión:** cookies cifradas httpOnly (`pb_sesion.N`; prefijo propio para no chocar con las `pc_` de PanelCore en la misma IP).
  - `src/proxy.ts` exige sesión, un rol de Preboletas y que no hayan pasado **12 h desde el inicio de sesión** (la renovación no la alarga). `obtenerSesion()` repite la revisión.
  - Si Microsoft o la API fallan temporalmente (5xx, 429, sin red), la sesión se conserva.
  - Renueva el token cuando le quedan menos de 5 minutos y vuelve a pedir el perfil (roles, unidad, permisos).
  - **Precargas** (prefetch de `<Link>` o prerender del navegador, `src/lib/precarga.ts`): no renuevan. Con el token
    vencido el proxy responde 204 sin renderizar, y `/api/auth/limpiar` nunca borra la sesión en una precarga.
  - **Salida cuando la sesión ya no sirve** (`salirDeSesion` en `src/lib/sesion-servidor.ts`: 401 de la API, sin
    rol o pasadas 12 h): en una Server Action o route handler borra las cookies ahí mismo y va a `/login`; en un
    Server Component (no puede escribir cookies) manda a `/api/auth/limpiar` con una **prueba firmada** para esa
    sesión.
  - **`/api/auth/limpiar`** borra solo con `Sec-Fetch-Site` `same-origin` o `none`; con `same-site` (otro puerto de
    la misma IP), `cross-site` o sin encabezado, solo con una prueba válida: HMAC-SHA256 de código, vencimiento
    (60 s) y huella de las cookies `pb_sesion`, con una subllave HKDF-SHA256 de `SESION_SECRETO` (etiqueta
    `pb-limpiar-v1`), comparada con `timingSafeEqual` (`src/lib/prueba-limpiar.ts`). Así funciona al entrar
    desde Teams o el correo y no se puede disparar desde otro puerto.
  - Un login fallido (sin rol, error de Microsoft o de la API) también borra la sesión anterior del navegador.
  - Los `catch` con valor de respaldo llaman antes a `unstable_rethrow` para no tragarse el redirect de Next.
- **Páginas:** son Server Components y llaman a la API desde el servidor (`src/lib/api.ts`). Los formularios son Server Actions.
- **Tiempo real:** ante cualquier evento, la página se vuelve a pedir (`router.refresh()`).
- **Tema:** claro y oscuro según el sistema, con un botón sol/luna. La elección se guarda en la cookie `pb_tema`.
- **Página pública del QR:** `/qr/<token>`, sin sesión. Es lo que ve el proveedor.
- **Modales:** desde Inicio (y otras pantallas de primer nivel), "Nueva preboleta" y el detalle de una preboleta se abren en un **modal** encima de la pantalla, con rutas interceptadas (`src/app/(panel)/@modal`).
  - La URL cambia, así que el enlace se puede compartir.
  - Escape, ✕, clic fuera o "atrás" lo cierran y la pantalla de fondo conserva sus filtros.
  - Abrir el enlace directo o recargar muestra la página completa.
  - El contenido es el mismo en los dos casos (`preboletas/nueva/contenido.tsx` y `preboletas/[id]/contenido.tsx`).

## Pantallas por rol

| Pantalla | Admin | Comprador | Basculista |
|---|---|---|---|
| Inicio: básculas y preboletas (filtros y búsqueda) | todas | las suyas | su unidad |
| Nueva preboleta | ✓ (puede elegir comprador y fechas pasadas) | ✓ (fecha de hoy en adelante) | — |
| Detalle | todo | las suyas: editar (solo pendiente: cantidad, caja y fecha), proponer precio, múltiples cargas, cerrar a mano, QR y WhatsApp | su unidad: indicar peso, cancelar entrada, corregir cajas |
| Incidencias de cantidad | ✓ | ✓ (todas las unidades) | — |
| Conciliación (vincular o descartar) | ✓ | ✓ (salvo cambio de proveedor) | su unidad |
| Propuestas | autoriza | ve las suyas (y las de sus preboletas); autoriza si tiene `autorizar_precios` | — (salvo con `autorizar_precios`) |
| Historial y Avisos | ✓ (más todos los envíos) | ✓ | ✓ |
| Configuración: unidades, implementación, precio del día y tolerancias | ✓ | precio del día si tiene `precios_diarios` | — |
| Configuración: colaboradores (canales y permisos) y cajas por fruta y por unidad | ✓ | — | — |

En la web el QR **no se lee**: el basculista busca la preboleta en Inicio (lista de su unidad con búsqueda rápida) y pulsa «Registrar entrada».

## Requisitos

1. La **API de Preboletas** corriendo (ver `../backend-api-preboletas/README.md`).
2. En Azure, en el registro **"Preboletas"**:
   - **Autenticación, plataforma Web:** URI de redirección `http://localhost:7301/api/auth/callback/microsoft-entra-id`. Agrega también `http://localhost:7301/login` para el regreso tras cerrar sesión.
   - **Exponer una API:** el permiso `access_as_user` y los roles de aplicación `Admin`, `Comprador` y `Basculista`.
   - **Certificados y secretos:** un secreto para `ENTRA_CLIENT_SECRET`.
3. Node.js 22.12 o superior.

## Instalación y arranque

```cmd
cd frontend-panel-preboletas
npm install
copy .env.example .env.local      y llenar los valores (ver CLAUDE.md §8 de la raíz)
npm run dev                       http://localhost:7301
```

Producción (detrás de Apache con HTTPS; el panel escucha en `127.0.0.1:7301`):
- Compila y arranca con `npm run build` y luego `npm start`: escucha **solo** en `127.0.0.1:7301` (lo publica Apache; no se alcanza desde otra máquina). Usa **siempre** `npm start`: sin Apache delante el cliente puede escribir `X-Forwarded-For` (y saltarse el límite de la página del QR), y se pierden HTTPS y las cookies `Secure`. Para probar desde otra PC, pasa por Apache.
- `APP_URL=https://<ip-publica>:<puerto-panel>` (la dirección real está en la documentación de despliegue, fuera de este repo): es la única dirección que se usa para redirecciones y login, y las cookies salen `Secure`. En Azure, la URI de redirección es `<APP_URL>/api/auth/callback/microsoft-entra-id` y el regreso al cerrar sesión, `<APP_URL>/login`.
- `PREBOLETAS_API_URL=http://127.0.0.1:7230`: la llama el servidor del panel por la red interna.
- `PREBOLETAS_WS_URL=wss://<ip-publica>:<puerto-api>/ws` (**obligatoria**): la abre el navegador. El panel se la entrega con el ticket (Server Action `obtenerTicketWs`) y la lee en ejecución, no en el build.
- Con certificado autofirmado, el navegador debe confiar en él también para el puerto público de la API (otro origen): si no, el tiempo real no conecta y no hay aviso visible.
- El panel debe estar detrás de **un** proxy (Apache) que agregue `X-Forwarded-For` (lo hace por omisión). El panel toma la **última** IP de ese encabezado (la que agrega Apache; las anteriores las puede escribir el cliente) y la reenvía a la API, así el límite por minuto de la página pública del QR se cuenta por persona (`src/lib/ip.ts`).

## Verificación

```cmd
npm run test        vitest: formatos, permisos por rol, cálculos de cajas, rango, QR y WhatsApp
npm run typecheck   tsc --noEmit (estricto)
npm run lint        eslint (configuración de Next.js)
npm run build       compilación de producción
```

## Estructura

```
src/
  proxy.ts              Sesión obligatoria y renovación del token (excluye /login, /api/auth y /qr)
  lib/                  config, sesion (cookies cifradas), entra (login), api (cliente server-only),
                        tipos, formato, permisos (qué ve cada rol), calculos (cajas, rango, QR)
  app/
    login/  api/auth/   Inicio y cierre de sesión con Microsoft
    qr/[token]/         Página pública del proveedor
    (panel)/            Inicio, preboletas, incidencias, conciliación, propuestas, historial,
                        avisos y configuración (+ Server Actions)
  components/           ui (piezas visuales), formularios, combo de proveedor, placas de báscula,
                        compartir QR, tabla de movimientos, tema y tiempo real
```
