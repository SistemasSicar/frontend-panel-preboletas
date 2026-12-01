"use server";

/**
 * Server Actions que usan varios componentes de cliente.
 * Cada `catch` con valor de respaldo llama antes a unstable_rethrow: deja pasar el redirect de Next (401 o
 * sesión vencida → /login), que de otro modo se perdería (F3).
 */
import { unstable_rethrow } from "next/navigation";

import { codigoValido, idValido } from "@/lib/acciones";
import * as api from "@/lib/api";
import { configuracion } from "@/lib/config";
import type { CandidataConciliacion, PrecioDia, ProveedorD365, SugerenciaProveedor } from "@/lib/tipos";

/** Ticket de 60 s para abrir el WebSocket (el navegador nunca recibe el token de Microsoft). */
export async function obtenerTicketWs(): Promise<{ ticket: string; url: string } | null> {
  try {
    const { ticket } = await api.ticketWs();
    return { ticket, url: configuracion().wsUrl };
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}

/** Búsqueda de proveedores en Dataverse (a través de la API) para el combo de captura. */
export async function buscarProveedores(texto: string): Promise<{ lista: ProveedorD365[]; error?: string }> {
  if (typeof texto !== "string") return { lista: [] };
  try {
    return { lista: await api.proveedores(texto.slice(0, 100)) };
  } catch (error) {
    unstable_rethrow(error);
    return { lista: [], error: error instanceof api.ErrorApi ? error.message : "No se pudo buscar." };
  }
}

/**
 * Unidad, fruta y caja para llenar la captura al elegir el proveedor. `sitio` es el que trajo D365 en la
 * búsqueda de proveedores (la API no vuelve a consultar Dataverse). Si falla, no se llena nada.
 */
export async function consultarSugerenciaProveedor(cuenta: string, sitio: number | null): Promise<SugerenciaProveedor | null> {
  // Los argumentos vienen del cliente: una cuenta o un sitio alterados no deben cambiar la ruta de la API.
  if (typeof cuenta !== "string" || !cuenta.trim() || cuenta.length > 20) return null;
  if (sitio !== null && !idValido(sitio)) return null;
  try {
    return await api.sugerenciaProveedor(cuenta.trim(), sitio);
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}

/**
 * Preboletas para ligar una boleta por conciliar: por folio o proveedor, en la unidad de la boleta. La API
 * decide quién recibe resultados (S2): quien no puede resolver la conciliación recibe una lista vacía.
 */
export async function buscarPreboletasConciliacion(
  incidencia: number,
  texto: string,
): Promise<{ lista: CandidataConciliacion[]; error?: string }> {
  if (!idValido(incidencia) || typeof texto !== "string") return { lista: [] };
  try {
    return { lista: await api.buscarCandidatas(incidencia, texto.trim().slice(0, 100)) };
  } catch (error) {
    unstable_rethrow(error);
    return { lista: [], error: error instanceof api.ErrorApi ? error.message : "No se pudo buscar." };
  }
}

/** Precio del día y tolerancia de una fruta en una unidad (para el aviso de la captura). */
export async function consultarPrecioDia(unidad: number, fruta: string, fecha: string): Promise<PrecioDia | null> {
  // Los argumentos vienen del cliente: un id o código alterado no debe cambiar la ruta de la API.
  if (!idValido(unidad) || !codigoValido(fruta) || typeof fecha !== "string") return null;
  try {
    return await api.precioDia(unidad, fruta, fecha || undefined);
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}
