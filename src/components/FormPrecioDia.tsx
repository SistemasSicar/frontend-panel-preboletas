"use client";

/**
 * Definir o cambiar el precio de hoy de una fruta en una unidad. Al elegir la fruta se precargan
 * su precio, su tipo (o el sugerido) y su tolerancia. La tolerancia solo la cambia un Admin.
 */
import { useState, useTransition } from "react";

import { numero } from "@/lib/formato";
import type { EstadoAccion, PrecioFruta, TipoPago } from "@/lib/tipos";

import { Aviso, Campo, clasesBoton, clasesCampo } from "./ui";

export function FormPrecioDia({
  frutas,
  tiposPago,
  puedeTolerancia,
  accion,
}: {
  frutas: PrecioFruta[];
  tiposPago: TipoPago[];
  puedeTolerancia: boolean;
  accion: (datos: FormData) => Promise<EstadoAccion>;
}) {
  const [codigo, setCodigo] = useState("");
  const [estado, setEstado] = useState<EstadoAccion>({});
  const [enviando, iniciar] = useTransition();
  const fruta = frutas.find((f) => f.producto_codigo === codigo);
  return (
    <form
      key={codigo}
      className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] items-end gap-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        iniciar(async () => setEstado(await accion(datos)));
      }}
    >
      <Campo etiqueta="Fruta">
        <select name="producto_codigo" required value={codigo} onChange={(e) => setCodigo(e.target.value)} className={clasesCampo}>
          <option value="">Elige la fruta</option>
          {frutas.map((f) => (
            <option key={f.producto_codigo} value={f.producto_codigo}>
              {f.producto_nombre}
            </option>
          ))}
        </select>
      </Campo>
      <Campo
        etiqueta="Tipo de pago"
        ayuda={fruta && fruta.tipo_pago_id === null ? "Sugerido: el último usado en la unidad." : undefined}
      >
        <select name="tipo_pago_id" required defaultValue={fruta ? String(fruta.tipo_pago_id ?? fruta.tipo_pago_sugerido_id) : ""} className={clasesCampo}>
          <option value="">Elige…</option>
          {tiposPago
            .filter((t) => t.activo)
            .map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre}
              </option>
            ))}
        </select>
      </Campo>
      <Campo etiqueta="Precio $/kg (en Pactado, el tope)">
        <input name="precio_kg" type="number" inputMode="decimal" min="0.01" step="0.0001" required defaultValue={fruta?.precio_kg ?? ""} className={clasesCampo} />
      </Campo>
      {puedeTolerancia ? (
        <Campo etiqueta="Tolerancia %">
          <input type="hidden" name="tolerancia_antes" value={fruta?.tolerancia_pct ?? ""} />
          <input name="tolerancia_pct" type="number" min={0} max={100} step="0.5" defaultValue={fruta?.tolerancia_pct ?? 10} className={clasesCampo} />
        </Campo>
      ) : (
        <Campo etiqueta="Tolerancia">
          <input readOnly value={fruta?.tolerancia_pct !== null && fruta?.tolerancia_pct !== undefined ? `${numero(fruta.tolerancia_pct)}% (la define el Admin)` : "—"} className={`${clasesCampo} bg-superficie-2`} />
        </Campo>
      )}
      <p className="col-span-full text-xs text-tenue">
        Lo que use el precio del día se actualiza solo. La tolerancia solo aplica a preboletas nuevas; las propuestas pendientes que queden
        iguales se resuelven solas.
      </p>
      <div className="col-span-full">
        <button type="submit" className={clasesBoton.primario} disabled={enviando}>
          {enviando ? "Guardando…" : "Guardar precio de hoy"}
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
