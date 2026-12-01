"use client";

/**
 * Vincular una boleta a una preboleta. Al abrir se ven pocas sugerencias (la que esperaba el motor y las
 * del mismo proveedor, abiertas primero); para otra, se busca por folio o proveedor en la API (dentro de
 * la unidad de la boleta). Después se elige la carga: una existente sin boleta o una carga nueva con sus
 * cajas. Avisa si el proveedor es distinto (queda documentado) o si la preboleta está cerrada (se reabre).
 */
import { useEffect, useRef, useState, useTransition } from "react";

import { buscarPreboletasConciliacion } from "@/app/(panel)/acciones-generales";
import { textoBusquedaPreboleta } from "@/lib/busqueda";
import { fecha, hora } from "@/lib/formato";
import type { CandidataConciliacion, DetalleConciliacion, EstadoAccion } from "@/lib/tipos";

import { Aviso, Campo, Chip, ChipEstado, clasesBoton, clasesCampo } from "./ui";

export function FormVincular({
  detalle,
  accion,
}: {
  detalle: DetalleConciliacion;
  accion: (datos: FormData) => Promise<EstadoAccion>;
}) {
  const sugerida = detalle.incidencia.preboleta_sugerida_id;
  const recepcionSugerida = detalle.incidencia.recepcion_sugerida_id;
  const [elegida, setElegida] = useState<CandidataConciliacion | null>(
    () => detalle.preboletas.find((p) => p.id === sugerida) ?? null,
  );
  const [carga, setCarga] = useState(elegida && recepcionSugerida ? String(recepcionSugerida) : "nueva");
  const [busqueda, setBusqueda] = useState("");
  // Resultados con el texto que los produjo: si el texto ya cambió, no se muestran.
  const [resultado, setResultado] = useState<{ texto: string; lista: CandidataConciliacion[]; error?: string } | null>(null);
  const [estado, setEstado] = useState<EstadoAccion>({});
  const [enviando, iniciar] = useTransition();
  const consulta = useRef(0);

  const texto = textoBusquedaPreboleta(busqueda);
  useEffect(() => {
    if (!texto) return;
    const n = ++consulta.current;
    const t = setTimeout(async () => {
      const r = await buscarPreboletasConciliacion(detalle.incidencia.id, texto);
      if (n === consulta.current) setResultado({ texto, ...r });
    }, 300);
    return () => clearTimeout(t);
  }, [texto, detalle.incidencia.id]);

  const buscando = texto !== null && resultado?.texto !== texto;
  const lista = texto === null ? detalle.preboletas : buscando ? [] : (resultado?.lista ?? []);
  const cargas = elegida ? detalle.cargas_sin_boleta.filter((c) => c.preboleta_id === elegida.id) : [];

  const elegir = (p: CandidataConciliacion) => {
    setElegida(p);
    setCarga(p.id === sugerida && recepcionSugerida && detalle.cargas_sin_boleta.some((c) => c.id === recepcionSugerida) ? String(recepcionSugerida) : "nueva");
  };

  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        iniciar(async () => setEstado(await accion(datos)));
      }}
    >
      <input type="hidden" name="preboleta_id" value={elegida?.id ?? ""} />
      <Campo etiqueta={`Buscar otra preboleta de ${detalle.boleta.unidad}`}>
        <input
          type="search"
          autoComplete="off"
          value={busqueda}
          maxLength={100}
          placeholder="Folio (PB-0123) o proveedor"
          onChange={(e) => setBusqueda(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.preventDefault(); // Enter busca, no vincula
          }}
          className={clasesCampo}
        />
      </Campo>

      <div className="grid gap-1.5" aria-live="polite">
        <span className="text-xs text-tenue">
          {texto === null ? (detalle.preboletas.length ? "Sugerencias: mismo proveedor de la boleta, abiertas primero" : "") : buscando ? "Buscando…" : "Resultados"}
        </span>
        {lista.map((p) => (
          <Candidata key={p.id} p={p} elegida={elegida?.id === p.id} alElegir={() => elegir(p)} />
        ))}
        {texto === null && !detalle.preboletas.length ? (
          <span className="text-[12.5px] text-tenue">Sin preboletas del mismo proveedor. Búscala por folio o proveedor.</span>
        ) : null}
        {texto !== null && !buscando && !lista.length ? (
          <span className={`text-[12.5px] ${resultado?.error ? "text-peligro" : "text-tenue"}`}>
            {resultado?.error ?? `Sin coincidencias en ${detalle.boleta.unidad}.`}
          </span>
        ) : null}
      </div>

      {elegida ? (
        <>
          <span className="text-[13px]">
            Elegida: <span className="font-mono font-semibold">{elegida.folio}</span> · {elegida.proveedor_nombre}
          </span>
          {!elegida.mismo_proveedor ? (
            <Aviso tono="alerta">El proveedor de la preboleta es distinto al de la boleta. Si concilias, quedará documentado.</Aviso>
          ) : null}
          {elegida.cerrada ? <Aviso tono="alerta">La preboleta está cerrada: se reabrirá y se volverá a evaluar su cierre.</Aviso> : null}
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
        </>
      ) : null}
      <Campo etiqueta="Observaciones (opcional)">
        <input name="comentario" maxLength={2000} placeholder="Ej. el basculista registró tarde la entrada" className={clasesCampo} />
      </Campo>
      <div>
        <button type="submit" className={clasesBoton.primario} disabled={enviando || !elegida}>
          {enviando ? "Vinculando…" : elegida ? `Vincular a ${elegida.folio}` : "Elige una preboleta"}
        </button>
      </div>
      {estado.error ? <Aviso>{estado.error}</Aviso> : null}
    </form>
  );
}

function Candidata({ p, elegida, alElegir }: { p: CandidataConciliacion; elegida: boolean; alElegir: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={elegida}
      onClick={alElegir}
      className={`grid min-h-9 w-full gap-1 rounded-md border px-2.5 py-1.5 text-left text-[13px] hover:bg-superficie-2 ${elegida ? "border-acento bg-acento-suave" : "border-linea"}`}
    >
      <span className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-mono font-semibold">{p.folio}</span>
        <span>{p.proveedor_nombre}</span>
        <span className="font-mono text-[12px] text-tenue">{p.proveedor_cuenta}</span>
      </span>
      <span className="flex flex-wrap items-center gap-1.5 text-[12px] text-tenue">
        <ChipEstado estado={p.estado} />
        {p.mismo_proveedor ? <Chip tono="info">Mismo proveedor</Chip> : null}
        <span>
          {p.producto_nombre} · {p.cajas_acumuladas}/{p.cajas_negociadas} cajas · llega {fecha(p.fecha_llegada)}
        </span>
      </span>
    </button>
  );
}
