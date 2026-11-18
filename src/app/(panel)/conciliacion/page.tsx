import type { Metadata } from "next";
import Link from "next/link";

import { Aviso, Chip, ChipIncidencia, Encabezado, Mono, Tabla, Tarjeta, Vacio } from "@/components/ui";
import * as api from "@/lib/api";
import { fechaHora, kg, MOTIVO_CONCILIACION } from "@/lib/formato";

export const metadata: Metadata = { title: "Conciliación" };

export default async function Conciliacion() {
  const r = await api.cargarSeguro(() => api.conciliaciones());
  if (r.datos === null) return <Aviso>{r.error}</Aviso>;
  const { pendientes, resueltas } = r.datos;
  return (
    <>
      <Encabezado
        titulo="Conciliaciones pendientes"
        descripcion="Boletas de D365 que no se ligaron solas. Selecciona una para vincularla a su preboleta o marcarla como no relacionada."
      />
      <Tarjeta>
        {pendientes.length ? (
          <Tabla columnas={["Boleta", "Unidad", "Proveedor (D365)", "Motivo", "Bruto", "Neto", "Preboleta sugerida", "Desde", "Estado"]} minimo={1050}>
            {pendientes.map((p) => (
              <tr key={p.incidencia_id}>
                <td>
                  <Link href={`/conciliacion/${p.incidencia_id}`} className="font-mono text-[12.5px] font-semibold text-info">
                    {p.folio}
                  </Link>
                </td>
                <td>{p.unidad}</td>
                <td>
                  {p.proveedor_nombre ?? "—"}
                  <div className="text-xs text-tenue">
                    <Mono>{p.proveedor_cuenta ?? ""}</Mono>
                  </div>
                </td>
                <td>
                  <ChipIncidencia tipo={p.tipo} />
                  <div className="text-xs text-tenue">{MOTIVO_CONCILIACION[p.tipo]}</div>
                </td>
                <td className="numeros whitespace-nowrap">{kg(p.peso_bruto)}</td>
                <td className="numeros whitespace-nowrap">{p.peso_neto ? kg(p.peso_neto) : "pendiente"}</td>
                <td>
                  {p.preboleta_sugerida_folio ? <Mono>{p.preboleta_sugerida_folio}</Mono> : "—"}
                  {p.proveedor_esperado ? <div className="text-xs text-tenue">esperaba {p.proveedor_esperado}</div> : null}
                </td>
                <td className="whitespace-nowrap">{fechaHora(p.creado_at)}</td>
                <td>{p.puede_resolver ? <Chip tono="peligro">Por conciliar</Chip> : <Chip tono="neutro">Sin permiso</Chip>}</td>
              </tr>
            ))}
          </Tabla>
        ) : (
          <Vacio>No hay boletas pendientes de conciliar.</Vacio>
        )}
      </Tarjeta>
      <Tarjeta titulo="Resueltas" subtitulo="Las últimas 50">
        {resueltas.length ? (
          <Tabla columnas={["Boleta", "Unidad", "Proveedor (D365)", "Motivo", "Resolución", "Cuándo"]} minimo={900}>
            {resueltas.map((p) => (
              <tr key={p.incidencia_id}>
                <td>
                  <Mono>{p.folio}</Mono>
                </td>
                <td>{p.unidad}</td>
                <td>{p.proveedor_nombre ?? "—"}</td>
                <td>
                  <ChipIncidencia tipo={p.tipo} estado={p.estado} />
                </td>
                <td className="text-[12.5px]">
                  {p.resuelto_por ?? "Sistema"}
                  {p.conciliada_preboleta_id ? (
                    <>
                      {" → "}
                      <Link href={`/preboletas/${p.conciliada_preboleta_id}`} className="font-mono text-info">
                        {p.conciliada_preboleta_folio}
                      </Link>
                    </>
                  ) : null}
                  {p.comentario ? <div className="text-tenue">{p.comentario}</div> : null}
                </td>
                <td className="whitespace-nowrap">{fechaHora(p.resuelto_at)}</td>
              </tr>
            ))}
          </Tabla>
        ) : (
          <Vacio>Aún no hay conciliaciones resueltas.</Vacio>
        )}
      </Tarjeta>
    </>
  );
}
