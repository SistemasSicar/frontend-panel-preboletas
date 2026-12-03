"use server";

/** Server Actions de configuración: implementación, precio del día, tolerancia, cajas, permisos y canales. */
import { revalidatePath } from "next/cache";

import { codigoValido, ejecutar, entero, ERROR_ID_INVALIDO, idsValidos, idValido, texto } from "@/lib/acciones";
import * as api from "@/lib/api";
import type { EstadoAccion, Permiso } from "@/lib/tipos";

const PERMISOS: Permiso[] = ["precios_diarios", "autorizar_precios"];

/**
 * Fecha de implementación. El campo datetime-local no trae zona: la API lo interpreta en hora
 * de México (nunca en la del navegador ni del servidor). Vacío = pausar la unidad.
 */
export async function guardarImplementacion(unidad: number, datos: FormData): Promise<EstadoAccion> {
  if (!idValido(unidad)) return ERROR_ID_INVALIDO;
  const pausar = datos.get("accion") === "pausar";
  const inicio = texto(datos, "inicio");
  if (!pausar && !inicio) return { error: "Elige fecha y hora." };
  const r = await ejecutar(
    () => api.guardarImplementacion(unidad, pausar ? null : `${inicio}:00`),
    pausar ? "Unidad pausada." : "Fecha guardada.",
  );
  if (r.ok) revalidatePath("/configuracion");
  return r;
}

/** Precio del día (y tolerancia, si es Admin y la cambió). */
export async function guardarPrecioDia(unidad: number, datos: FormData): Promise<EstadoAccion> {
  if (!idValido(unidad)) return ERROR_ID_INVALIDO;
  const fruta = texto(datos, "producto_codigo");
  const tipo = entero(datos, "tipo_pago_id");
  const precio = texto(datos, "precio_kg");
  const tolerancia = texto(datos, "tolerancia_pct");
  const toleranciaAntes = texto(datos, "tolerancia_antes");
  if (!fruta) return { error: "Elige la fruta." };
  if (!tipo) return { error: "Elige un tipo de pago." };
  const r = await ejecutar(async () => {
    await api.guardarPrecio(unidad, fruta, precio, tipo);
    if (tolerancia && tolerancia !== toleranciaAntes) await api.guardarTolerancia(unidad, fruta, tolerancia);
  }, "Precio de hoy guardado.");
  if (r.ok) revalidatePath(`/configuracion/unidades/${unidad}`);
  return r;
}

/** Solo tolerancia (Admin): para frutas que todavía no tienen precio de hoy. */
export async function guardarTolerancia(unidad: number, fruta: string, datos: FormData): Promise<EstadoAccion> {
  if (!idValido(unidad) || !codigoValido(fruta)) return ERROR_ID_INVALIDO;
  const r = await ejecutar(() => api.guardarTolerancia(unidad, fruta, texto(datos, "tolerancia_pct")), "Tolerancia guardada.");
  if (r.ok) revalidatePath(`/configuracion/unidades/${unidad}`);
  return r;
}

export async function crearCaja(datos: FormData): Promise<EstadoAccion> {
  const r = await ejecutar(
    () => api.crearCaja({ nombre: texto(datos, "nombre"), kg_por_caja: texto(datos, "kg_por_caja"), orden: entero(datos, "orden") ?? 0 }),
    "Caja agregada.",
    datos,
  );
  if (r.ok) revalidatePath("/configuracion/cajas");
  return r;
}

export async function cambiarActivoCaja(caja: number, activo: boolean): Promise<EstadoAccion> {
  if (!idValido(caja) || typeof activo !== "boolean") return ERROR_ID_INVALIDO;
  const r = await ejecutar(() => api.cambiarCaja(caja, { activo }), activo ? "Caja activada." : "Caja desactivada.");
  if (r.ok) revalidatePath("/configuracion/cajas");
  return r;
}

export async function permitirFruta(caja: number, datos: FormData): Promise<EstadoAccion> {
  if (!idValido(caja)) return ERROR_ID_INVALIDO;
  const fruta = texto(datos, "producto_codigo");
  if (!fruta) return { error: "Elige la fruta." };
  const r = await ejecutar(() => api.permitirFruta(caja, fruta), "Fruta permitida.");
  if (r.ok) revalidatePath("/configuracion/cajas");
  return r;
}

export async function quitarFruta(caja: number, fruta: string): Promise<EstadoAccion> {
  if (!idValido(caja) || !codigoValido(fruta)) return ERROR_ID_INVALIDO;
  const r = await ejecutar(() => api.quitarFruta(caja, fruta), "Fruta quitada.");
  if (r.ok) revalidatePath("/configuracion/cajas");
  return r;
}

export async function permitirUnidad(caja: number, datos: FormData): Promise<EstadoAccion> {
  if (!idValido(caja)) return ERROR_ID_INVALIDO;
  const unidad = entero(datos, "unidad_negocio_id");
  if (!idValido(unidad)) return { error: "Elige la unidad." };
  const r = await ejecutar(() => api.permitirUnidad(caja, unidad), "Unidad permitida.");
  if (r.ok) revalidatePath("/configuracion/cajas");
  return r;
}

/** Siempre se puede: las preboletas ya creadas conservan su caja. */
export async function quitarUnidad(caja: number, unidad: number): Promise<EstadoAccion> {
  if (!idsValidos(caja, unidad)) return ERROR_ID_INVALIDO;
  const r = await ejecutar(() => api.quitarUnidad(caja, unidad), "Unidad quitada.");
  if (r.ok) revalidatePath("/configuracion/cajas");
  return r;
}

export async function cambiarPermiso(colaborador: number, permiso: string, unidad: number, otorgar: boolean): Promise<EstadoAccion> {
  if (!idsValidos(colaborador, unidad) || !PERMISOS.includes(permiso as Permiso) || typeof otorgar !== "boolean") {
    return ERROR_ID_INVALIDO;
  }
  const r = await ejecutar(() => api.cambiarPermiso(colaborador, permiso, unidad, otorgar), "Permiso guardado.");
  if (r.ok) revalidatePath("/configuracion/colaboradores");
  return r;
}

export async function cambiarCanal(
  colaborador: number,
  canal: "correo" | "push",
  actuales: { correo: boolean; push: boolean },
  marcar: boolean,
): Promise<EstadoAccion> {
  if (!idValido(colaborador) || (canal !== "correo" && canal !== "push") || typeof marcar !== "boolean") {
    return ERROR_ID_INVALIDO;
  }
  const nuevos = { correo: Boolean(actuales?.correo), push: Boolean(actuales?.push), [canal]: marcar };
  const r = await ejecutar(() => api.cambiarCanales(colaborador, nuevos.correo, nuevos.push), "Canales guardados.");
  if (r.ok) revalidatePath("/configuracion/colaboradores");
  return r;
}
