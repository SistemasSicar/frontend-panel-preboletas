/**
 * Sesión del panel en cookies CIFRADAS (httpOnly): los tokens nunca llegan al JavaScript
 * del navegador. Mismo esquema que el panel de SICAR Core.
 *
 * El access_token y el refresh_token de Microsoft juntos pasan de 4 KB (límite de una cookie),
 * así que el contenido cifrado se reparte en varias cookies (pb_sesion.0, pb_sesion.1, ...).
 *
 * Este módulo no depende de next/headers para poder usarse también en proxy.ts.
 */
import { CompactEncrypt, compactDecrypt } from "jose";

import type { Yo } from "./tipos";

// Prefijo propio de Preboletas ("pb_"): los navegadores comparten las cookies entre los puertos de una
// misma IP, y PanelCore (cookies "pc_") se publica en la misma IP con otro puerto.
export const PREFIJO_SESION = "pb_sesion";
// state + nonce + verificador PKCE del login en curso (cifrados juntos).
export const COOKIE_FLUJO = "pb_flujo";
const TAMANO_TROZO = 3800;
const MAX_TROZOS = 8;
// Vida máxima de la sesión desde que se inició sesión, aunque el token se renueve
// (el refresh_token de Microsoft dura más).
export const VIDA_SESION_SEGUNDOS = 12 * 60 * 60;
// Roles de aplicación del registro "Preboletas": sin alguno de ellos no se entra al panel.
export const ROLES_PREBOLETAS = ["Admin", "Comprador", "Basculista"];

export interface Sesion {
  accessToken: string;
  refreshToken: string | null;
  /** Vencimiento del access_token (segundos desde 1970). */
  expira: number;
  /** Momento del inicio de sesión con Microsoft (segundos desde 1970). No cambia al renovar. */
  inicio: number;
  /** Perfil de GET /yo (roles, unidad, permisos). Se actualiza en cada renovación del token. */
  perfil: Yo;
}

/** Lo mínimo que necesitan los lectores de cookies (request, response o next/headers). */
export interface LectorCookies {
  get(nombre: string): { value: string } | undefined;
  getAll(): { name: string }[];
}

export interface OpcionesCookie {
  httpOnly: boolean;
  secure: boolean;
  sameSite: "lax";
  path: string;
  maxAge: number;
}

async function llave(secreto: string): Promise<Uint8Array> {
  // AES-256-GCM necesita 32 bytes: se derivan del secreto con SHA-256.
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secreto));
  return new Uint8Array(digest);
}

/** Cifra cualquier dato (sesión o flujo de login) para guardarlo en una cookie. */
export async function cifrarDato(dato: unknown, secreto: string): Promise<string> {
  return new CompactEncrypt(new TextEncoder().encode(JSON.stringify(dato)))
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .encrypt(await llave(secreto));
}

export async function descifrarDato<T>(texto: string, secreto: string): Promise<T | null> {
  try {
    const { plaintext } = await compactDecrypt(texto, await llave(secreto));
    return JSON.parse(new TextDecoder().decode(plaintext)) as T;
  } catch {
    // Cookie alterada, de otra llave o corrupta: se trata como "sin dato".
    return null;
  }
}

/** Divide el texto cifrado en trozos que caben en una cookie. */
export function trocear(texto: string): string[] {
  const trozos: string[] = [];
  for (let i = 0; i < texto.length; i += TAMANO_TROZO) trozos.push(texto.slice(i, i + TAMANO_TROZO));
  if (trozos.length > MAX_TROZOS) throw new Error("La sesión es demasiado grande para guardarse en cookies.");
  return trozos;
}

export function unirTrozos(cookies: LectorCookies): string | null {
  const partes: string[] = [];
  for (let i = 0; i < MAX_TROZOS; i++) {
    const valor = cookies.get(`${PREFIJO_SESION}.${i}`)?.value;
    if (!valor) break;
    partes.push(valor);
  }
  return partes.length ? partes.join("") : null;
}

/** Nombres de las cookies de sesión presentes (para borrar las que sobren). */
export function nombresSesion(cookies: LectorCookies): string[] {
  return cookies
    .getAll()
    .map((c) => c.name)
    .filter((n) => n.startsWith(`${PREFIJO_SESION}.`));
}

export async function leerSesion(cookies: LectorCookies, secreto: string): Promise<Sesion | null> {
  const texto = unirTrozos(cookies);
  const sesion = texto ? await descifrarDato<Sesion>(texto, secreto) : null;
  // Sesiones guardadas antes de registrar el inicio: no se puede saber su vida restante.
  if (sesion && typeof sesion.inicio !== "number") return null;
  return sesion;
}

export function opcionesCookie(seguras: boolean, maxAge = VIDA_SESION_SEGUNDOS): OpcionesCookie {
  return { httpOnly: true, secure: seguras, sameSite: "lax", path: "/", maxAge };
}

/** La sesión ya pasó su vida máxima: no se escribe (un maxAge de 0 o negativo la borraría sin explicación). */
export class SesionVencida extends Error {
  constructor() {
    super("La sesión ya venció (12 h desde el inicio de sesión).");
  }
}

/** Escritor genérico: next/headers cookies(), NextResponse.cookies o NextRequest.cookies. */
export interface EscritorCookies extends LectorCookies {
  set(nombre: string, valor: string, opciones?: Partial<OpcionesCookie>): unknown;
  delete(nombre: string): unknown;
}

/**
 * Escribe los trozos ya cifrados y borra trozos viejos que ya no se usan.
 * `existentes` son los nombres que trae el NAVEGADOR (cookies de la petición): las cookies de una
 * respuesta nueva no los conocen, y sin ellos un trozo sobrante corrompería la sesión nueva.
 * Lanza SesionVencida si `maxAge` no es positivo (ej. una renovación que terminó justo pasado el límite de 12 h).
 */
export function escribirTrozos(
  destino: EscritorCookies,
  trozos: string[],
  seguras: boolean,
  existentes: string[],
  maxAge: number,
): void {
  if (!(maxAge > 0)) throw new SesionVencida();
  trozos.forEach((trozo, i) => destino.set(`${PREFIJO_SESION}.${i}`, trozo, opcionesCookie(seguras, maxAge)));
  for (const nombre of existentes) {
    const indice = Number(nombre.split(".").pop());
    if (indice >= trozos.length) destino.delete(nombre);
  }
}

/** Cifra la sesión y la guarda en trozos (las cookies duran lo que le falta a la sesión). */
export async function guardarSesion(
  destino: EscritorCookies,
  sesion: Sesion,
  secreto: string,
  seguras: boolean,
  existentes: string[],
): Promise<void> {
  escribirTrozos(destino, trocear(await cifrarDato(sesion, secreto)), seguras, existentes, segundosDeVida(sesion));
}

export function borrarSesion(destino: EscritorCookies, existentes: string[] = nombresSesion(destino)): void {
  for (const nombre of existentes) destino.delete(nombre);
}

/** Segundos que le quedan al access_token. */
export function segundosRestantes(sesion: Sesion): number {
  return sesion.expira - Math.floor(Date.now() / 1000);
}

/** Segundos que le quedan a la sesión (12 h desde el inicio de sesión). Es el maxAge de sus cookies. */
export function segundosDeVida(sesion: Sesion): number {
  return sesion.inicio + VIDA_SESION_SEGUNDOS - Math.floor(Date.now() / 1000);
}

/** ¿El perfil trae algún rol de Preboletas? */
export function tieneRolPreboletas(perfil: Pick<Yo, "roles">): boolean {
  return perfil.roles.some((rol) => ROLES_PREBOLETAS.includes(rol));
}

/**
 * Por qué una sesión (bien cifrada) ya no se acepta: sin un rol de Preboletas o pasada la vida
 * máxima de 12 h. null = sigue vigente. La usan proxy.ts y obtenerSesion().
 */
export function motivoRechazo(sesion: Sesion): "rol_insuficiente" | "sesion_expirada" | null {
  if (!tieneRolPreboletas(sesion.perfil)) return "rol_insuficiente";
  if (segundosDeVida(sesion) <= 0) return "sesion_expirada";
  return null;
}
