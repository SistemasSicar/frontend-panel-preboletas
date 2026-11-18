/** Utilidades para las Server Actions. */
import "server-only";

import { ErrorApi } from "./api";
import type { EstadoAccion } from "./tipos";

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
