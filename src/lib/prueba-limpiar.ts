/**
 * Prueba de que la redirección a /api/auth/limpiar la armó el SERVIDOR del panel para ESTA sesión (F5).
 *
 * Una navegación que empezó en otro sitio (enlace de Teams o del correo) conserva `Sec-Fetch-Site: cross-site`
 * en toda la cadena de redirecciones, así que limpiar no la distingue de un ataque por el encabezado. Por eso
 * salirDeSesion, cuando la sesión ya no sirve, agrega `prueba=<vence>.<firma>`:
 *   firma = HMAC-SHA256(subllave, "<código>|<vence>|<huella de las cookies pb_sesion actuales>")
 * - La subllave se deriva de SESION_SECRETO con HKDF-SHA256 y una etiqueta propia: la llave del JWE de la
 *   sesión no se usa para otra cosa.
 * - Otro puerto de la misma IP no puede fabricarla (no conoce el secreto ni ve la cookie httpOnly).
 * - Una prueba copiada no sirve para otra sesión (otra huella), otro código ni pasado VIDA_PRUEBA_SEGUNDOS.
 * Solo servidor (node:crypto): no la usan sesion.ts ni proxy.ts.
 */
import { createHash, createHmac, hkdfSync, timingSafeEqual } from "node:crypto";

import { unirTrozos, type LectorCookies } from "./sesion";

export const ETIQUETA_LIMPIAR = "pb-limpiar-v1";
export const VIDA_PRUEBA_SEGUNDOS = 60;

const FORMATO = /^(\d{1,12})\.([A-Za-z0-9_-]{1,128})$/;

const ahoraSegundos = () => Math.floor(Date.now() / 1000);

/** Subllave HMAC de 32 bytes derivada de SESION_SECRETO (HKDF-SHA256, sal vacía, `etiqueta` como info). */
export function subllave(secreto: string, etiqueta = ETIQUETA_LIMPIAR): Buffer {
  return Buffer.from(hkdfSync("sha256", secreto, Buffer.alloc(0), etiqueta, 32));
}

/** Huella (SHA-256) de la sesión cifrada que trae el navegador; null si no hay sesión. */
export function huellaSesion(cookies: LectorCookies): string | null {
  const texto = unirTrozos(cookies);
  return texto ? createHash("sha256").update(texto).digest("base64url") : null;
}

function firma(llave: Buffer, codigo: string, vence: number, huella: string): Buffer {
  return createHmac("sha256", llave).update(`${codigo}|${vence}|${huella}`).digest();
}

/** `<vence>.<firma base64url>`, válida VIDA_PRUEBA_SEGUNDOS. */
export function firmarPrueba(codigo: string, huella: string, secreto: string, ahora = ahoraSegundos()): string {
  const vence = ahora + VIDA_PRUEBA_SEGUNDOS;
  return `${vence}.${firma(subllave(secreto), codigo, vence, huella).toString("base64url")}`;
}

/** ¿La prueba es de este código y de esta sesión, y no ha vencido? Nunca lanza. */
export function pruebaValida(
  prueba: string | null,
  codigo: string,
  huella: string | null,
  secreto: string,
  ahora = ahoraSegundos(),
): boolean {
  if (!prueba || !huella) return false;
  const partes = FORMATO.exec(prueba);
  if (!partes) return false;
  const vence = Number(partes[1]);
  if (vence < ahora || vence > ahora + VIDA_PRUEBA_SEGUNDOS) return false;
  const esperada = firma(subllave(secreto), codigo, vence, huella);
  const recibida = Buffer.from(partes[2]!, "base64url");
  // timingSafeEqual exige la misma longitud (y lanzaría si no): se revisa antes.
  if (recibida.length !== esperada.length) return false;
  return timingSafeEqual(recibida, esperada);
}
