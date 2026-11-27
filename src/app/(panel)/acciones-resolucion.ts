"use server";

/** Server Actions de incidencias, conciliación, propuestas y avisos. */
import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";

import { ejecutar, entero, ERROR_ID_INVALIDO, idValido, texto } from "@/lib/acciones";
import * as api from "@/lib/api";
import type { EstadoAccion } from "@/lib/tipos";

type Decision = "autorizar" | "rechazar";
const VERBO: Record<Decision, string> = { autorizar: "autorizada", rechazar: "rechazada" };

/** El botón que se pulsó (autorizar o rechazar) viaja en el campo "decision". */
function decision(datos: FormData): Decision {
  return datos.get("decision") === "rechazar" ? "rechazar" : "autorizar";
}

export async function resolverIncidencia(id: number, datos: FormData): Promise<EstadoAccion> {
  if (!idValido(id)) return ERROR_ID_INVALIDO;
  const d = decision(datos);
  const r = await ejecutar(() => api.resolverIncidencia(id, d, texto(datos, "comentario") || undefined), `Incidencia ${VERBO[d]}.`);
  if (r.ok) revalidatePath("/incidencias");
  return r;
}

export async function resolverPropuesta(id: number, datos: FormData): Promise<EstadoAccion> {
  if (!idValido(id)) return ERROR_ID_INVALIDO;
  const d = decision(datos);
  const r = await ejecutar(() => api.resolverPropuesta(id, d, texto(datos, "comentario") || undefined), `Propuesta ${VERBO[d]}.`);
  if (r.ok) revalidatePath("/propuestas");
  return r;
}

/**
 * Vincular una boleta. La carga se elige con un radio "carga": un id de carga existente o "nueva"
 * (entonces se mandan las cajas de la carga nueva).
 */
export async function vincularBoleta(id: number, datos: FormData): Promise<EstadoAccion> {
  if (!idValido(id)) return ERROR_ID_INVALIDO;
  const preboleta = entero(datos, "preboleta_id");
  const carga = texto(datos, "carga");
  if (!preboleta) return { error: "Elige la preboleta." };
  const nueva = carga === "nueva" || carga === "";
  const cajas = entero(datos, "cajas_nueva_carga");
  if (nueva && !cajas) return { error: "Elige la carga, o «Nueva carga» con sus cajas." };
  const r = await ejecutar(
    () =>
      api.vincular(id, {
        preboleta_id: preboleta,
        recepcion_id: nueva ? undefined : Number(carga),
        cajas_nueva_carga: nueva ? cajas : undefined,
        comentario: texto(datos, "comentario") || undefined,
      }),
    "Boleta vinculada.",
  );
  if (r.error) return r;
  revalidatePath("/conciliacion");
  redirect(`/preboletas/${preboleta}`);
}

export async function descartarBoleta(id: number, datos: FormData): Promise<EstadoAccion> {
  if (!idValido(id)) return ERROR_ID_INVALIDO;
  const r = await ejecutar(() => api.descartar(id, texto(datos, "comentario")), "Boleta marcada como no relacionada.");
  if (r.error) return r;
  revalidatePath("/conciliacion");
  redirect("/conciliacion");
}

/** Marca como leídos los avisos que la persona acaba de ver. */
export async function marcarAvisosLeidos(ids: number[]): Promise<void> {
  if (!Array.isArray(ids) || !ids.length || !ids.every(idValido)) return;
  // Si falla, no pasa nada (se marcan la próxima vez), salvo el redirect de una sesión vencida (F3).
  await api.marcarLeidos(ids).catch((error: unknown) => unstable_rethrow(error));
  revalidatePath("/avisos");
}
