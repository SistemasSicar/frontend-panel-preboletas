import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { FormAccion } from "@/components/formularios";
import { FormVincular } from "@/components/FormVincular";
import { Aviso, Campo, ChipIncidencia, clasesCampo, Datos, Encabezado, Mono, Tarjeta } from "@/components/ui";
import * as api from "@/lib/api";
import { ESTADO_INCIDENCIA, fechaHora, kg, MOTIVO_CONCILIACION } from "@/lib/formato";

import { descartarBoleta, vincularBoleta } from "../../acciones-resolucion";

export const metadata: Metadata = { title: "Conciliar boleta" };

export default async function ConciliarBoleta({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const r = await api.cargarSeguro(() => api.conciliacion(id));
  if (r.datos === null) {
    if (r.estado === 404) notFound();
    return <Aviso>{r.error}</Aviso>;
  }
  const d = r.datos;
  const b = d.boleta;
  const inc = d.incidencia;
  return (
    <>
      <Encabezado titulo={<span>Conciliar <span className="font-mono">{b.folio}</span></span>} volver={{ href: "/conciliacion", texto: "Conciliación" }} />
      <Tarjeta>
        <Datos
          filas={[
            ["Motivo", <span key="m" className="grid gap-1"><ChipIncidencia tipo={inc.tipo} estado={inc.estado} /><span>{MOTIVO_CONCILIACION[inc.tipo]}</span></span>],
            ["Unidad", b.unidad],
            ["Proveedor en D365", <span key="p">{b.proveedor_nombre ?? "—"} <Mono>{b.proveedor_cuenta ?? ""}</Mono></span>],
            ["Pesos", `bruto ${kg(b.peso_bruto)} · ${b.tara > 0 ? `tara ${kg(b.tara)} · neto ${kg(b.peso_neto)}` : "pendiente de 2da pesada"}`],
            ["Estado D365", b.estado_d365 ?? String(b.estado_d365_codigo ?? "—")],
            ["Placas", b.placas ?? "—"],
            ["1ra pesada", fechaHora(b.primera_pesada_at)],
            ["Preboleta sugerida", inc.preboleta_sugerida_folio ? `${inc.preboleta_sugerida_folio}${inc.proveedor_esperado ? ` (esperaba ${inc.proveedor_esperado})` : ""}` : "—"],
          ]}
        />
      </Tarjeta>
      {!d.puede_resolver ? (
        <Aviso tono="neutro">
          {inc.estado !== "pendiente"
            ? `Esta boleta ya se resolvió (${ESTADO_INCIDENCIA[inc.estado] ?? inc.estado}).`
            : inc.tipo === "cambio_proveedor"
              ? "El cambio de proveedor solo lo concilia el basculista de la unidad o un Admin."
              : "Concilia el basculista de la unidad, un comprador o un Admin."}
        </Aviso>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-4">
          <Tarjeta titulo="Vincular a una preboleta">
            <FormVincular detalle={d} accion={vincularBoleta.bind(null, id)} />
          </Tarjeta>
          <Tarjeta titulo="No está relacionada a ninguna preboleta">
            <FormAccion accion={descartarBoleta.bind(null, id)} boton="Marcar como no relacionada" tipoBoton="peligro">
              <Campo etiqueta="Observaciones: qué pasa con esta boleta">
                <textarea name="comentario" required rows={3} maxLength={2000} placeholder="Ej. fruta de compra directa sin negociación previa" className={clasesCampo} />
              </Campo>
            </FormAccion>
          </Tarjeta>
        </div>
      )}
    </>
  );
}
