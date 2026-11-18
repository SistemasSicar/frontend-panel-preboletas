"use client";

/**
 * Vincular una boleta a una preboleta: se elige la preboleta (mismo proveedor primero) y la carga
 * (una existente sin boleta, o una carga nueva con sus cajas). Avisa si el proveedor es distinto
 * (queda documentado) o si la preboleta está cerrada (se reabre y se vuelve a evaluar el cierre).
 */
import { useState, useTransition } from "react";

import { hora } from "@/lib/formato";
import { ESTADO_PB } from "@/lib/formato";
import type { DetalleConciliacion, EstadoAccion } from "@/lib/tipos";

import { Aviso, Campo, clasesBoton, clasesCampo } from "./ui";

export function FormVincular({
  detalle,
  accion,
}: {
  detalle: DetalleConciliacion;
  accion: (datos: FormData) => Promise<EstadoAccion>;
}) {
  const sugerida = detalle.incidencia.preboleta_sugerida_id;
  const [preboleta, setPreboleta] = useState(sugerida ? String(sugerida) : "");
  const [carga, setCarga] = useState(detalle.incidencia.recepcion_sugerida_id ? String(detalle.incidencia.recepcion_sugerida_id) : "nueva");
  const [estado, setEstado] = useState<EstadoAccion>({});
  const [enviando, iniciar] = useTransition();
  const elegida = detalle.preboletas.find((p) => String(p.id) === preboleta);
  const cargas = detalle.cargas_sin_boleta.filter((c) => String(c.preboleta_id) === preboleta);

  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        iniciar(async () => setEstado(await accion(datos)));
      }}
    >
      <Campo etiqueta="Preboleta de la unidad">
        <select
          name="preboleta_id"
          required
          value={preboleta}
          onChange={(e) => {
            setPreboleta(e.target.value);
            setCarga("nueva");
          }}
          className={clasesCampo}
        >
          <option value="">Elige la preboleta</option>
          {detalle.preboletas.map((p) => (
            <option key={p.id} value={p.id}>
              {p.folio} · {p.proveedor_nombre}
              {p.mismo_proveedor ? " (mismo proveedor)" : ""} · {ESTADO_PB[p.estado]} · {p.cajas_acumuladas}/{p.cajas_negociadas} cajas
            </option>
          ))}
        </select>
      </Campo>
      {elegida && !elegida.mismo_proveedor ? (
        <Aviso tono="alerta">El proveedor de la preboleta es distinto al de la boleta. Si concilias, quedará documentado.</Aviso>
      ) : null}
      {elegida?.cerrada ? <Aviso tono="alerta">La preboleta está cerrada: se reabrirá y se volverá a evaluar su cierre.</Aviso> : null}
      {elegida ? (
        <fieldset className="grid gap-1">
          <legend className="mb-1 text-xs text-tenue">¿A qué carga corresponde?</legend>
          {cargas.map((c) => (
            <label key={c.id} className="flex min-h-9 items-center gap-2 text-[13px]">
              <input type="radio" name="carga" value={c.id} checked={carga === String(c.id)} onChange={() => setCarga(String(c.id))} className="accent-[var(--accent)]" />
              Carga #{c.id} · {c.cajas_declaradas} cajas · entró {hora(c.ingreso_at)}
              {c.en_bascula ? " (sigue en báscula)" : ""}
            </label>
          ))}
          <label className="flex min-h-9 items-center gap-2 text-[13px]">
            <input type="radio" name="carga" value="nueva" checked={carga === "nueva"} onChange={() => setCarga("nueva")} className="accent-[var(--accent)]" />
            Nueva carga: el basculista no la registró
          </label>
          {carga === "nueva" ? (
            <Campo etiqueta="Cajas de la nueva carga" className="max-w-[220px]">
              <input name="cajas_nueva_carga" type="number" min={1} step={1} required className={clasesCampo} />
            </Campo>
          ) : null}
        </fieldset>
      ) : null}
      <Campo etiqueta="Observaciones (opcional)">
        <input name="comentario" maxLength={2000} placeholder="Ej. el basculista registró tarde la entrada" className={clasesCampo} />
      </Campo>
      <div>
        <button type="submit" className={clasesBoton.primario} disabled={enviando || !elegida}>
          {enviando ? "Vinculando…" : elegida ? `Vincular a ${elegida.folio}` : "Vincular"}
        </button>
      </div>
      {estado.error ? <Aviso>{estado.error}</Aviso> : null}
    </form>
  );
}
