import type { Metadata } from "next";
import Link from "next/link";

import { FormDecision } from "@/components/FormDecision";
import { Aviso, Chip, Encabezado, Mono, Tabla, Tarjeta, Vacio } from "@/components/ui";
import * as api from "@/lib/api";
import { dinero, ESTADO_INCIDENCIA, fechaHora, precioTxt } from "@/lib/formato";

import { resolverPropuesta } from "../acciones-resolucion";

export const metadata: Metadata = { title: "Propuestas" };

export default async function Propuestas() {
  const r = await api.cargarSeguro(() => api.propuestas());
  return (
    <>
      <Encabezado
        titulo="Propuestas de precio y tipo de pago"
        descripcion="Autoriza quien tenga autorizar_precios en la unidad, o un Admin. Nadie autoriza la suya, salvo un Admin."
      />
      <Tarjeta>
        {r.datos === null ? (
          <Aviso>{r.error}</Aviso>
        ) : r.datos.length ? (
          <Tabla columnas={["#", "Estado", "Destino", "Propuesto", "Del día", "Tiene hoy", "Propuso", "Acción"]} minimo={1100}>
            {r.datos.map((p) => (
              <tr key={p.id}>
                <td className="numeros">{p.id}</td>
                <td>
                  <Chip tono={p.estado === "pendiente" ? "alerta" : p.estado === "autorizada" ? "ok" : p.estado === "rechazada" ? "peligro" : "neutro"}>
                    {ESTADO_INCIDENCIA[p.estado] ?? p.estado}
                  </Chip>
                </td>
                <td>
                  {p.preboleta_visible ? (
                    <Link href={`/preboletas/${p.preboleta_id}`} className="font-mono text-[12.5px] font-semibold text-info">
                      {p.folio}
                    </Link>
                  ) : (
                    <Mono>{p.folio}</Mono>
                  )}
                  {p.recepcion_id ? ` · carga #${p.recepcion_id}${p.boleta_folio ? ` (${p.boleta_folio})` : ""}` : ""}
                  <div className="text-xs text-tenue">
                    {p.unidad} · {p.proveedor_nombre}
                  </div>
                </td>
                <td className="whitespace-nowrap">
                  {p.precio_propuesto_kg !== null ? `${dinero(p.precio_propuesto_kg)}/kg` : "mismo precio"}
                  {p.tipo_pago_propuesto ? <div className="text-xs text-tenue">{p.tipo_pago_propuesto}</div> : null}
                  {p.supera_tope ? <Chip tono="peligro">Supera el tope</Chip> : null}
                </td>
                <td className="whitespace-nowrap">
                  {p.precio_dia_kg !== null ? precioTxt(p.precio_dia_kg, p.tipo_pago_dia_clave) : "sin asignar"}
                  {p.tipo_pago_dia ? <div className="text-xs text-tenue">{p.tipo_pago_dia}</div> : null}
                </td>
                <td className="whitespace-nowrap">
                  {precioTxt(p.precio_vigente)}
                  {p.tipo_vigente ? <div className="text-xs text-tenue">{p.tipo_vigente}</div> : null}
                </td>
                <td>
                  {p.propuesto_por}
                  <div className="text-xs text-tenue">
                    {fechaHora(p.propuesto_at)}
                    {p.motivo ? ` · ${p.motivo}` : ""}
                  </div>
                </td>
                <td>
                  {p.puede_resolver ? (
                    <FormDecision accion={resolverPropuesta.bind(null, p.id)} />
                  ) : p.estado === "pendiente" ? (
                    <span className="text-[12.5px] text-tenue">{p.es_propia ? "Es tuya: la autoriza otra persona" : "Sin permiso en esta unidad"}</span>
                  ) : (
                    <span className="text-[12.5px]">
                      {p.resuelto_por ?? "Sistema"}
                      {p.comentario ? `: ${p.comentario}` : ""}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </Tabla>
        ) : (
          <Vacio>Sin propuestas.</Vacio>
        )}
      </Tarjeta>
    </>
  );
}
