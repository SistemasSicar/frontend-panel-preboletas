/**
 * Inicio de sesión DIRECTO con Microsoft Entra ID (registro "Preboletas").
 *
 * Authorization Code + PKCE con cliente confidencial: el secreto vive solo en el servidor del
 * panel (librería estándar openid-client). Justo después de obtener los tokens se llama a
 * GET /yo de la API de Preboletas, que vincula la cuenta con su colaborador (vía CoreAPI) y
 * devuelve su perfil. Lo mismo en cada renovación, para que una baja o un cambio de rol surtan efecto.
 *
 * Sin "server-only" porque también lo usa proxy.ts; en el navegador estas variables no existen.
 */
import * as oidc from "openid-client";

import { configuracion } from "./config";
import type { Sesion } from "./sesion";
import type { Yo } from "./tipos";

/** Error de login con un código estable (se muestra con mensajeError en /login). */
export class ErrorLogin extends Error {
  constructor(
    public readonly codigo: string,
    mensaje: string,
    public readonly estado: number,
  ) {
    super(mensaje);
  }
}

/** Lo que se guarda (cifrado) entre la ida a Microsoft y el regreso. */
export interface Flujo {
  state: string;
  nonce: string;
  verificador: string;
}

let cache: { clave: string; config: Promise<oidc.Configuration> } | null = null;

/** Metadatos de Entra ID (se descargan una vez por proceso). */
function configOidc(): Promise<oidc.Configuration> {
  const cfg = configuracion();
  const clave = `${cfg.tenantId}|${cfg.clientId}`;
  if (!cache || cache.clave !== clave) {
    const promesa = oidc.discovery(
      new URL(`https://login.microsoftonline.com/${cfg.tenantId}/v2.0`),
      cfg.clientId,
      cfg.clientSecret,
    );
    // Si falla (sin red), no se queda guardado el error: se reintenta en la siguiente petición.
    promesa.catch(() => {
      if (cache?.config === promesa) cache = null;
    });
    cache = { clave, config: promesa };
  }
  return cache.config;
}

async function config(): Promise<oidc.Configuration> {
  try {
    return await configOidc();
  } catch {
    throw new ErrorLogin("entra_no_disponible", "No se pudo conectar con Microsoft.", 503);
  }
}

/** Scopes: OpenID + refresh_token + el permiso de la API de Preboletas. */
function scopes(): string {
  return `openid profile offline_access ${configuracion().scopeApi}`;
}

// openid-client: respuesta con un status inesperado o sin JSON (página de error de un 5xx/429),
// tiempo agotado o petición abortada. Son fallas de Microsoft, no de la sesión.
const CODIGOS_CLIENTE_TEMPORALES = new Set([
  "OAUTH_RESPONSE_IS_NOT_CONFORM",
  "OAUTH_RESPONSE_IS_NOT_JSON",
  "OAUTH_TIMEOUT",
  "OAUTH_ABORT",
]);

/** Traduce los errores de Microsoft (AADSTS...) a códigos estables. */
function traducir(error: unknown): ErrorLogin {
  if (error instanceof ErrorLogin) return error;
  // Errores temporales (5xx, 429, servicio no disponible): 503 para que la sesión se conserve.
  if (
    error instanceof oidc.ResponseBodyError &&
    (error.status >= 500 ||
      error.status === 429 ||
      error.error === "temporarily_unavailable" ||
      error.error === "server_error")
  ) {
    return new ErrorLogin("entra_no_disponible", `${error.error} ${error.error_description ?? ""}`, 503);
  }
  if (error instanceof oidc.ClientError && error.code && CODIGOS_CLIENTE_TEMPORALES.has(error.code)) {
    return new ErrorLogin("entra_no_disponible", error.message, 503);
  }
  if (error instanceof oidc.AuthorizationResponseError || error instanceof oidc.ResponseBodyError) {
    const texto = `${error.error} ${error.error_description ?? ""}`;
    if (texto.includes("AADSTS50105")) return new ErrorLogin("no_asignado", texto, 403);
    if (texto.includes("AADSTS65001")) return new ErrorLogin("sin_consentimiento", texto, 403);
    if (texto.includes("AADSTS50020") || texto.includes("AADSTS90072")) return new ErrorLogin("tenant_invalido", texto, 403);
    if (texto.includes("AADSTS7000215") || texto.includes("AADSTS7000222") || error.error === "invalid_client") {
      return new ErrorLogin("entra_credencial", texto, 502);
    }
    if (error.error === "access_denied") return new ErrorLogin("login_cancelado", texto, 403);
    if (error.error === "invalid_grant") return new ErrorLogin("sesion_expirada", texto, 401);
    return new ErrorLogin("codigo_invalido", texto, 400);
  }
  if (error instanceof oidc.ClientError) {
    // state o nonce que no coinciden, id_token inválido...
    return new ErrorLogin("state_invalido", error.message, 400);
  }
  return new ErrorLogin("entra_no_disponible", error instanceof Error ? error.message : "Error de Microsoft.", 503);
}

/** Paso 1: URL de Microsoft + datos a guardar (cifrados) hasta que regrese. */
export async function iniciar(): Promise<{ url: string; flujo: Flujo }> {
  const cfg = configuracion();
  const flujo: Flujo = {
    state: oidc.randomState(),
    nonce: oidc.randomNonce(),
    verificador: oidc.randomPKCECodeVerifier(),
  };
  const url = oidc.buildAuthorizationUrl(await config(), {
    redirect_uri: cfg.redirectUri,
    scope: scopes(),
    code_challenge: await oidc.calculatePKCECodeChallenge(flujo.verificador),
    code_challenge_method: "S256",
    state: flujo.state,
    nonce: flujo.nonce,
    prompt: "select_account",
  });
  return { url: url.toString(), flujo };
}

/** GET /yo de la API de Preboletas: vincula la cuenta y devuelve el perfil. */
async function perfil(accessToken: string): Promise<Yo> {
  const cfg = configuracion();
  let r: Response;
  try {
    r = await fetch(`${cfg.apiUrl}/yo`, { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
  } catch {
    throw new ErrorLogin("api_no_disponible", "La API de Preboletas no responde.", 503);
  }
  const datos = (await r.json().catch(() => ({}))) as { codigo?: string; mensaje?: string };
  if (!r.ok) throw new ErrorLogin(datos.codigo ?? "error_login", datos.mensaje ?? `HTTP ${r.status}`, r.status);
  return datos as Yo;
}

/** Sesión a partir de los tokens recién recibidos de Microsoft. Exportada solo para pruebas. */
export async function aSesion(
  tokens: Pick<oidc.TokenEndpointResponse, "access_token" | "refresh_token"> &
    Pick<oidc.TokenEndpointResponseHelpers, "expiresIn">,
  anterior?: Sesion,
): Promise<Sesion> {
  // El vencimiento cuenta desde que llegó el token, no desde que respondió GET /yo (que puede tardar):
  // si no, `expira` quedaría después de la caducidad real y se comería el margen de renovación.
  const ahora = Math.floor(Date.now() / 1000);
  const datos = await perfil(tokens.access_token);
  return {
    accessToken: tokens.access_token,
    // Microsoft entrega un refresh_token nuevo en cada renovación; si no llegara, se conserva el anterior.
    refreshToken: tokens.refresh_token ?? anterior?.refreshToken ?? null,
    expira: ahora + (tokens.expiresIn() ?? 3600),
    // Al renovar se conserva el inicio original: la vida máxima (12 h) cuenta desde el login.
    inicio: anterior?.inicio ?? ahora,
    perfil: datos,
  };
}

/** Paso 2: Microsoft regresó con ?code&state (o ?error). Cambia el code por tokens y vincula. */
export async function completar(parametros: URLSearchParams, flujo: Flujo): Promise<Sesion> {
  const cfg = configuracion();
  // La URL se arma con APP_URL (no con el Host de la petición) para que coincida con la registrada en Azure.
  const actual = new URL(`${cfg.redirectUri}?${parametros.toString()}`);
  let tokens: oidc.TokenEndpointResponse & oidc.TokenEndpointResponseHelpers;
  try {
    tokens = await oidc.authorizationCodeGrant(await config(), actual, {
      pkceCodeVerifier: flujo.verificador,
      expectedState: flujo.state,
      expectedNonce: flujo.nonce,
      idTokenExpected: true,
    });
  } catch (error) {
    throw traducir(error);
  }
  return aSesion(tokens);
}

/** Renueva el access_token con el refresh_token y vuelve a pedir el perfil. */
export async function renovar(sesion: Sesion): Promise<Sesion> {
  if (!sesion.refreshToken) throw new ErrorLogin("sesion_expirada", "La sesión expiró.", 401);
  let tokens: oidc.TokenEndpointResponse & oidc.TokenEndpointResponseHelpers;
  try {
    tokens = await oidc.refreshTokenGrant(await config(), sesion.refreshToken, { scope: scopes() });
  } catch (error) {
    throw traducir(error);
  }
  return aSesion(tokens, sesion);
}

/** URL para cerrar también la sesión de Microsoft (regresa a /login del panel). */
export async function urlCierre(): Promise<string> {
  const cfg = configuracion();
  return oidc.buildEndSessionUrl(await config(), { post_logout_redirect_uri: `${cfg.appUrl}/login` }).toString();
}
