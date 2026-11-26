/** Utilidades para las Server Actions. */
import "server-only";

import { ErrorApi } from "./api";
import type { EstadoAccion } from "./tipos";

/**
 * Los argumentos de una Server Action (ids ligados con .bind, banderas, códigos) los manda el cliente y
 * puede alterarlos: solo se aceptan enteros positivos como id, para que no cambie la ruta de la API.
 */
export function idValido(id: unknown): id is number {
  return typeof id === "number" && Number.isSafeInteger(id) && id > 0;
}

/** Varios ids a la vez (ej. preboleta y carga). */
export function idsValidos(...ids: unknown[]): boolean {
  return ids.every(idValido);
}

/** Código de fruta (producto_codigo): texto corto, no vacío. */
export function codigoValido(codigo: unknown): codigo is string {
  return typeof codigo === "string" && codigo.trim().length > 0 && codigo.length <= 40;
}

export const ERROR_ID_INVALIDO: EstadoAccion = { error: "El identificador del registro no es válido. Recarga la página." };

/** Valores de texto del formulario (para devolverlos si hay error). */
export function valores(datos: FormData): Record<string, string> {
  const salida: Record<string, string> = {};
  datos.forEach((v, k) => {
    if (typeof v === "string" && !k.startsWith("$ACTION")) salida[k] = v;
  });
  return salida;
}

export function texto(datos: FormData, campo: string): string {
  return String(datos.get(campo) ?? "").trim();
}

export function entero(datos: FormData, campo: string): number | undefined {
  const t = texto(datos, campo);
  if (!t) return undefined;
  const n = Number(t);
  return Number.isInteger(n) ? n : undefined;
}

/**
 * Ejecuta la operación y convierte los errores de la API en un mensaje para el formulario.
 * Los demás errores (incluido el redirect de Next) se dejan pasar.
 */
export async function ejecutar(
  operacion: () => Promise<unknown>,
  mensajeOk: string,
  datos?: FormData,
): Promise<EstadoAccion> {
  try {
    await operacion();
    return { ok: mensajeOk };
  } catch (error) {
    if (error instanceof ErrorApi) return { error: error.message, valores: datos ? valores(datos) : undefined };
    throw error;
  }
}
