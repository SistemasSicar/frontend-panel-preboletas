/**
 * Configuración del panel (solo servidor). Se lee de variables de entorno (.env y .env.local).
 * Si falta algo, el error dice qué variable revisar (nunca muestra valores).
 * Sin "server-only" porque también la usa proxy.ts; en el navegador estas variables no existen.
 */

function requerida(nombre: string): string {
  const valor = process.env[nombre]?.trim();
  if (!valor) throw new Error(`Falta la variable de entorno ${nombre} (ver .env.example).`);
  return valor;
}

function sinDiagonalFinal(url: string): string {
  return url.replace(/\/+$/, "");
}

export interface Configuracion {
  appUrl: string;
  tenantId: string;
  clientId: string;
  clientSecret: string;
  scopeApi: string;
  apiUrl: string;
  wsUrl: string;
  secreto: string;
  redirectUri: string;
  cookiesSeguras: boolean;
}

export function configuracion(): Configuracion {
  const secreto = requerida("SESION_SECRETO");
  if (secreto.length < 32) throw new Error("SESION_SECRETO debe tener al menos 32 caracteres.");
  const appUrl = sinDiagonalFinal(requerida("APP_URL"));
  const clientId = requerida("ENTRA_CLIENT_ID");
  const apiUrl = sinDiagonalFinal(requerida("PREBOLETAS_API_URL"));
  return {
    appUrl,
    // Registro "Preboletas" en Azure (el mismo ENTRA_CLIENT_ID que valida la API).
    tenantId: requerida("ENTRA_TENANT_ID"),
    clientId,
    clientSecret: requerida("ENTRA_CLIENT_SECRET"),
    // Permiso de "Exponer una API". Vacío = api://<CLIENT_ID>/access_as_user.
    scopeApi: process.env.ENTRA_SCOPE?.trim() || `api://${clientId}/access_as_user`,
    apiUrl,
    // Lo abre el NAVEGADOR. Vacío = el mismo servidor de la API con ws:// (o wss:// si es https).
    wsUrl: process.env.PREBOLETAS_WS_URL?.trim() || `${apiUrl.replace(/^http/, "ws")}/ws`,
    secreto,
    // Debe estar registrada en Azure (registro Preboletas → Autenticación → Web).
    redirectUri: `${appUrl}/api/auth/callback/microsoft-entra-id`,
    // Cookies Secure solo cuando el panel se sirve por HTTPS.
    cookiesSeguras: appUrl.startsWith("https://"),
  };
}
