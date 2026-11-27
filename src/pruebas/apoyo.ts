/** Ayudas de las pruebas de sesión (vitest): variables de entorno, sesiones cifradas y peticiones. */
import { vi } from "vitest";

import { cifrarDato, trocear, type Sesion } from "@/lib/sesion";

export const SECRETO = "secreto-de-pruebas-de-32-caracteres-o-mas";
export const APP_URL = "https://panel.prueba";
export const AHORA = 1_800_000_000;

/** Variables mínimas para configuracion(). */
export function entornoDePrueba(): void {
  vi.stubEnv("SESION_SECRETO", SECRETO);
  vi.stubEnv("APP_URL", APP_URL);
  vi.stubEnv("ENTRA_CLIENT_ID", "cliente");
  vi.stubEnv("ENTRA_TENANT_ID", "inquilino");
  vi.stubEnv("ENTRA_CLIENT_SECRET", "secreto");
  vi.stubEnv("PREBOLETAS_API_URL", "http://127.0.0.1:7230");
}

export function sesionDePrueba(cambios: Partial<Sesion> = {}): Sesion {
  return {
    accessToken: "token",
    refreshToken: "refresh",
    expira: AHORA + 3600,
    inicio: AHORA,
    perfil: {
      colaborador_id: 1,
      nombre: "Persona",
      correo: "persona@example.com",
      unidad_negocio_id: 14,
      unidad: "Yucatán",
      roles: ["Comprador"],
      permisos: [],
      canales: ["app"],
    },
    ...cambios,
  };
}

/** Encabezado Cookie con la sesión cifrada en trozos (pb_sesion.N), como lo manda el navegador. */
export async function cookieDeSesion(sesion: Sesion): Promise<string> {
  const trozos = trocear(await cifrarDato(sesion, SECRETO));
  return trozos.map((t, i) => `pb_sesion.${i}=${t}`).join("; ");
}

/** Nombres de las cookies que una respuesta borra (Set-Cookie con Max-Age=0 o Expires en el pasado). */
export function cookiesBorradas(respuesta: Response): string[] {
  return respuesta.headers
    .getSetCookie()
    .filter((c) => /max-age=0|expires=thu, 01 jan 1970/i.test(c))
    .map((c) => c.split("=")[0]!);
}
