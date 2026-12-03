"use server";

/**
 * Server Actions de preboletas, báscula y propuestas. Cada una llama a la API con el token de la
 * sesión (en el servidor) y revalida las páginas afectadas; el tiempo real avisa a los demás.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ejecutar, entero, ERROR_ID_INVALIDO, idsValidos, idValido, texto } from "@/lib/acciones";
import * as api from "@/lib/api";
import type { EstadoAccion } from "@/lib/tipos";

function refrescar(id?: number) {
  revalidatePath("/");
  if (id) revalidatePath(`/preboletas/${id}`);
}

/** Alta de preboleta. Si se creó, lleva al detalle (con aviso de propuesta si el precio difiere del día). */
export async function crearPreboleta(datos: FormData): Promise<EstadoAccion> {
  const precio = texto(datos, "precio_kg");
  const tipo = entero(datos, "tipo_pago_id");
  let creada: { id: number; propuesta_id: number | null } | undefined;
  const r = await ejecutar(
    async () => {
      creada = await api.crearPreboleta({
        proveedor_cuenta: texto(datos, "proveedor_cuenta"),
        producto_codigo: texto(datos, "producto_codigo"),
        unidad_negocio_id: entero(datos, "unidad_negocio_id"),
        tipo_caja_id: entero(datos, "tipo_caja_id"),
        tipo_negociacion: texto(datos, "tipo_negociacion"),
        cantidad: texto(datos, "cantidad"),
        fecha_llegada: texto(datos, "fecha_llegada") || undefined,
        comprador_id: entero(datos, "comprador_id"),
        multiples_cargas: datos.get("multiples_cargas") === "on",
        precio_kg: precio || undefined,
        tipo_pago_id: tipo,
        motivo: texto(datos, "motivo") || undefined,
      });
    },
    "",
    datos,
  );
  if (r.error || !creada) return r;
  refrescar();
  redirect(`/preboletas/${creada.id}?creada=1${creada.propuesta_id ? "&propuesta=1" : ""}`);
}

export async function proponerPrecio(id: number, datos: FormData): Promise<EstadoAccion> {
  if (!idValido(id)) return ERROR_ID_INVALIDO;
  let resultado: { propuesta_id: number | null } | undefined;
  const r = await ejecutar(async () => {
    resultado = await api.proponer(id, {
      precio_kg: texto(datos, "precio_kg") || undefined,
      tipo_pago_id: entero(datos, "tipo_pago_id"),
      motivo: texto(datos, "motivo") || undefined,
    });
  }, "");
  if (r.error) return r;
  refrescar(id);
  return {
    ok: resultado?.propuesta_id
      ? "Propuesta enviada a autorización. Mientras tanto aplica el precio vigente."
      : "Quedó igual al precio del día: se aplicó sin autorización.",
  };
}

export async function proponerPrecioCarga(id: number, recepcion: number, datos: FormData): Promise<EstadoAccion> {
  if (!idsValidos(id, recepcion)) return ERROR_ID_INVALIDO;
  let resultado: { propuesta_id: number | null } | undefined;
  const r = await ejecutar(async () => {
    resultado = await api.proponerCarga(recepcion, {
      precio_kg: texto(datos, "precio_kg") || undefined,
      tipo_pago_id: entero(datos, "tipo_pago_id"),
      motivo: texto(datos, "motivo") || undefined,
    });
  }, "");
  if (r.error) return r;
  refrescar(id);
  return { ok: resultado?.propuesta_id ? "Propuesta enviada a autorización." : "Quedó igual al precio del día." };
}

export async function cambiarMultiples(id: number, activar: boolean): Promise<EstadoAccion> {
  if (!idValido(id) || typeof activar !== "boolean") return ERROR_ID_INVALIDO;
  const r = await ejecutar(() => api.cambiarMultiples(id, activar), activar ? "Múltiples cargas activadas." : "Múltiples cargas desactivadas.");
  if (r.ok) refrescar(id);
  return r;
}

export async function cerrarAMano(id: number, datos: FormData): Promise<EstadoAccion> {
  if (!idValido(id)) return ERROR_ID_INVALIDO;
  const r = await ejecutar(() => api.cierreManual(id, texto(datos, "observacion")), "Preboleta cerrada a mano.", datos);
  if (r.ok) refrescar(id);
  return r;
}

/** Editar cantidad, caja y fecha de una preboleta pendiente. La API valida y recalcula mínimo y máximo. */
export async function editarPreboleta(id: number, datos: FormData): Promise<EstadoAccion> {
  if (!idValido(id)) return ERROR_ID_INVALIDO;
  const tipo = texto(datos, "tipo_negociacion");
  if (tipo !== "kilos" && tipo !== "cajas") return { error: "Elige si la negociación es en kilos o en cajas." };
  const r = await ejecutar(
    () =>
      api.editarPreboleta(id, {
        tipo_negociacion: tipo,
        cantidad: texto(datos, "cantidad") || undefined,
        tipo_caja_id: entero(datos, "tipo_caja_id"),
        fecha_llegada: texto(datos, "fecha_llegada") || undefined,
      }),
    "Preboleta actualizada.",
    datos,
  );
  if (r.ok) refrescar(id);
  return r;
}

export async function cambiarComprador(id: number, datos: FormData): Promise<EstadoAccion> {
  if (!idValido(id)) return ERROR_ID_INVALIDO;
  const comprador = entero(datos, "comprador_id");
  if (!comprador) return { error: "Elige un comprador." };
  const r = await ejecutar(() => api.cambiarComprador(id, comprador), "Comprador actualizado.");
  if (r.ok) refrescar(id);
  return r;
}

// --------------------------------------------------------------------- báscula
export async function indicarPeso(id: number, datos: FormData): Promise<EstadoAccion> {
  if (!idValido(id)) return ERROR_ID_INVALIDO;
  const cajas = entero(datos, "cajas");
  if (!cajas || cajas <= 0) return { error: "Captura las cajas como número entero mayor a 0." };
  const r = await ejecutar(
    () => api.registrarEntrada(id, cajas, datos.get("multiples_cargas") === "on"),
    "Entrada registrada: ya puedes generar la boleta en D365 (1ra pesada).",
  );
  if (r.ok) refrescar(id);
  return r;
}

export async function cancelarEntrada(id: number, recepcion: number, datos: FormData): Promise<EstadoAccion> {
  if (!idsValidos(id, recepcion)) return ERROR_ID_INVALIDO;
  const r = await ejecutar(() => api.cancelarEntrada(recepcion, texto(datos, "motivo")), "Entrada cancelada: báscula LIBRE.");
  if (r.ok) refrescar(id);
  return r;
}

export async function corregirCajas(id: number, recepcion: number, datos: FormData): Promise<EstadoAccion> {
  if (!idsValidos(id, recepcion)) return ERROR_ID_INVALIDO;
  const cajas = entero(datos, "cajas");
  if (!cajas || cajas <= 0) return { error: "Captura las cajas correctas (entero mayor a 0)." };
  const r = await ejecutar(() => api.corregirCajas(recepcion, cajas, texto(datos, "motivo")), "Cajas corregidas.");
  if (r.ok) refrescar(id);
  return r;
}

/** "Actualizar boleta": trae los datos actuales de D365 (por si se perdió un cambio) y refresca la página. */
export async function actualizarBoleta(id: number, recepcion: number): Promise<EstadoAccion> {
  if (!idsValidos(id, recepcion)) return ERROR_ID_INVALIDO;
  let mensaje = "";
  const r = await ejecutar(async () => {
    mensaje = (await api.actualizarBoleta(recepcion)).mensaje;
  }, "");
  if (r.error) return r;
  refrescar(id);
  return { ok: mensaje || "Boleta actualizada." };
}
