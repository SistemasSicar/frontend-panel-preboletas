"use client";

/**
 * Editar una preboleta pendiente: cantidad (kilos o cajas, con equivalencias y rango como en Nueva
 * preboleta), caja (solo las permitidas para la fruta y la unidad) y fecha de llegada. Pide confirmación con el
 * resumen de lo que cambia; los errores de la API (ya redactados) se muestran tal cual.
 */
import { useState, useTransition } from "react";

import { cajasYRango, resumenCambios, type TipoNegociacion, type ValoresEdicion } from "@/lib/edicion";
import { numero } from "@/lib/formato";
import type { EstadoAccion, TipoCaja } from "@/lib/tipos";

import { Aviso, Campo, clasesBoton, clasesCampo } from "./ui";

export function FormEditarPreboleta({
  accion,
  folio,
  actual,
  tolerancia,
  cajas,
  fechaMinima,
}: {
  accion: (datos: FormData) => Promise<EstadoAccion>;
  folio: string;
  actual: ValoresEdicion;
  /** Tolerancia de la propia preboleta (no la global actual). */
  tolerancia: number;
  /** Cajas activas y permitidas para la fruta de la preboleta. */
  cajas: TipoCaja[];
  /** Comprador: hoy (o la fecha actual si ya pasó). Admin: sin mínimo. */
  fechaMinima?: string;
}) {
  const [tipoNeg, setTipoNeg] = useState<TipoNegociacion>(actual.tipo_negociacion);
  const [cantidad, setCantidad] = useState(String(actual.cantidad));
  const [cajaId, setCajaId] = useState(String(actual.caja.id));
  const [fecha, setFecha] = useState(actual.fecha_llegada);
  const [estado, setEstado] = useState<EstadoAccion>({});
  const [enviando, iniciar] = useTransition();

  // La caja actual siempre se ofrece, aunque ya no esté activa o permitida (no se valida si no cambia).
  const opciones = cajas.some((c) => c.id === actual.caja.id) ? cajas : [{ ...actual.caja, activo: false, orden: 0, frutas: [], unidades: [] }, ...cajas];
  const caja = opciones.find((c) => String(c.id) === cajaId) ?? actual.caja;
  const despues: ValoresEdicion = {
    tipo_negociacion: tipoNeg,
    cantidad: Number(cantidad),
    caja: { id: caja.id, nombre: caja.nombre, kg_por_caja: caja.kg_por_caja },
    fecha_llegada: fecha,
  };
  const n = Number(cantidad);
  const calculo = n > 0 ? cajasYRango(despues, tolerancia) : null;

  return (
    <form
      className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] items-end gap-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        const cambios = resumenCambios(actual, despues, tolerancia);
        if (!cambios.length) {
          setEstado({ error: "No cambiaste ningún dato." });
          return;
        }
        const aviso = fecha !== actual.fecha_llegada ? "\n\nSi sigue el precio del día, tomará el de la nueva fecha." : "";
        if (!window.confirm(`¿Guardar los cambios de ${folio}?\n\n${cambios.map((l) => `• ${l}`).join("\n")}${aviso}`)) return;
        const datos = new FormData(e.currentTarget);
        iniciar(async () => setEstado(await accion(datos)));
      }}
    >
      <Campo etiqueta="Negociación">
        <select name="tipo_negociacion" value={tipoNeg} onChange={(e) => setTipoNeg(e.target.value as TipoNegociacion)} className={clasesCampo}>
          <option value="kilos">En kilos</option>
          <option value="cajas">En cajas</option>
        </select>
      </Campo>
      <Campo etiqueta={tipoNeg === "kilos" ? "Kilos" : "Cajas"}>
        <input
          name="cantidad"
          type="number"
          inputMode="decimal"
          min={1}
          step={tipoNeg === "kilos" ? "0.01" : "1"}
          required
          value={cantidad}
          onChange={(e) => setCantidad(e.target.value)}
          className={clasesCampo}
        />
      </Campo>
      <Campo etiqueta="Caja">
        <select name="tipo_caja_id" required value={cajaId} onChange={(e) => setCajaId(e.target.value)} className={clasesCampo}>
          {opciones.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre} ({numero(c.kg_por_caja)} kg)
            </option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="Fecha de llegada">
        <input name="fecha_llegada" type="date" required min={fechaMinima} value={fecha} onChange={(e) => setFecha(e.target.value)} className={clasesCampo} />
      </Campo>
      <p className="col-span-full text-[13px]">
        {calculo ? (
          <>
            {tipoNeg === "kilos" ? `${numero(calculo.cajas)} cajas equivalentes` : `${numero(calculo.cajas * caja.kg_por_caja)} kg equivalentes`} · tolerancia{" "}
            {numero(tolerancia)}% → rango <b>{calculo.minimo}–{calculo.maximo}</b> cajas
          </>
        ) : (
          "Captura una cantidad mayor a 0."
        )}
      </p>
      <div className="col-span-full flex flex-wrap gap-2">
        <button type="submit" className={clasesBoton.primario} disabled={enviando}>
          {enviando ? "Guardando…" : "Guardar cambios"}
        </button>
      </div>
      {estado.error ? (
        <div className="col-span-full">
          <Aviso>{estado.error}</Aviso>
        </div>
      ) : null}
      {estado.ok ? (
        <div className="col-span-full">
          <Aviso tono="ok">{estado.ok}</Aviso>
        </div>
      ) : null}
    </form>
  );
}
