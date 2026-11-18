"use server";

/** Server Actions que usan varios componentes de cliente. */
import * as api from "@/lib/api";
import { configuracion } from "@/lib/config";
import type { PrecioDia, ProveedorD365 } from "@/lib/tipos";

/** Ticket de 60 s para abrir el WebSocket (el navegador nunca recibe el token de Microsoft). */
export async function obtenerTicketWs(): Promise<{ ticket: string; url: string } | null> {
  try {
    const { ticket } = await api.ticketWs();
    return { ticket, url: configuracion().wsUrl };
  } catch {
    return null;
  }
}

/** Búsqueda de proveedores en Dataverse (a través de la API) para el combo de captura. */
export async function buscarProveedores(texto: string): Promise<{ lista: ProveedorD365[]; error?: string }> {
  try {
    return { lista: await api.proveedores(texto.slice(0, 100)) };
  } catch (error) {
    return { lista: [], error: error instanceof api.ErrorApi ? error.message : "No se pudo buscar." };
  }
}

/** Precio del día y tolerancia de una fruta en una unidad (para el aviso de la captura). */
export async function consultarPrecioDia(unidad: number, fruta: string, fecha: string): Promise<PrecioDia | null> {
  try {
    return await api.precioDia(unidad, fruta, fecha || undefined);
  } catch {
    return null;
  }
}
