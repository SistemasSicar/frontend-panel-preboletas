/**
 * Editar preboleta: lógica pura del formulario (qué cambió, resumen para confirmar y fecha mínima).
 * La API vuelve a validar todo (pendiente, caja permitida, fecha) y recalcula mínimo y máximo.
 */
import { cajasEquivalentes, rango } from "./calculos";
import { fecha, kg, numero } from "./formato";

export type TipoNegociacion = "kilos" | "cajas";

/** Lo que se puede editar, con la caja ya resuelta (nombre y kg). */
export interface ValoresEdicion {
  tipo_negociacion: TipoNegociacion;
  /** Kilos o cajas, según tipo_negociacion. */
  cantidad: number;
  caja: { id: number; nombre: string; kg_por_caja: number };
  fecha_llegada: string;
}

/** Valores actuales de la preboleta tal como llegan del detalle. */
export function valoresActuales(pb: {
  tipo_negociacion: TipoNegociacion;
  kg_negociados: number | null;
  cajas_negociadas: number;
  tipo_caja_id: number;
  tipo_caja: string;
  kg_por_caja: number;
  fecha_llegada: string;
}): ValoresEdicion {
  return {
    tipo_negociacion: pb.tipo_negociacion,
    cantidad: pb.tipo_negociacion === "kilos" ? Number(pb.kg_negociados ?? 0) : pb.cajas_negociadas,
    caja: { id: pb.tipo_caja_id, nombre: pb.tipo_caja, kg_por_caja: pb.kg_por_caja },
    fecha_llegada: pb.fecha_llegada.slice(0, 10),
  };
}

/** Cajas negociadas y rango con la tolerancia de la propia preboleta. */
export function cajasYRango(v: ValoresEdicion, tolerancia: number) {
  const cajas = cajasEquivalentes(v.tipo_negociacion, v.cantidad, v.caja.kg_por_caja);
  return { cajas, ...rango(cajas, tolerancia) };
}

function cantidadTxt(v: ValoresEdicion): string {
  return v.tipo_negociacion === "kilos" ? kg(v.cantidad) : `${numero(v.cantidad)} cajas`;
}

/**
 * Líneas "antes → después" de lo que cambia (vacío = nada cambió). Sirven para la confirmación;
 * la bitácora la escribe la API con el mismo criterio.
 */
export function resumenCambios(antes: ValoresEdicion, despues: ValoresEdicion, tolerancia: number): string[] {
  const lineas: string[] = [];
  if (antes.tipo_negociacion !== despues.tipo_negociacion || antes.cantidad !== despues.cantidad) {
    lineas.push(`Cantidad: ${cantidadTxt(antes)} → ${cantidadTxt(despues)}`);
  }
  if (antes.caja.id !== despues.caja.id) {
    lineas.push(
      `Caja: ${antes.caja.nombre} (${numero(antes.caja.kg_por_caja)} kg) → ${despues.caja.nombre} (${numero(despues.caja.kg_por_caja)} kg)`,
    );
  }
  const a = cajasYRango(antes, tolerancia);
  const d = cajasYRango(despues, tolerancia);
  if (lineas.length && (a.cajas !== d.cajas || a.minimo !== d.minimo || a.maximo !== d.maximo)) {
    lineas.push(`Cajas: ${numero(a.cajas)} (${a.minimo}–${a.maximo}) → ${numero(d.cajas)} (${d.minimo}–${d.maximo})`);
  }
  if (antes.fecha_llegada !== despues.fecha_llegada) {
    lineas.push(`Fecha de llegada: ${fecha(antes.fecha_llegada)} → ${fecha(despues.fecha_llegada)}`);
  }
  return lineas;
}

/**
 * Fecha más temprana del selector al editar: la regla de crear (comprador: hoy; Admin: sin mínimo),
 * pero siempre se ofrece la fecha actual de la preboleta aunque ya haya pasado (si un Admin la puso).
 */
export function fechaMinimaEdicion(minima: string | undefined, actual: string): string | undefined {
  if (minima === undefined) return undefined;
  const dia = actual.slice(0, 10);
  return dia < minima ? dia : minima;
}
