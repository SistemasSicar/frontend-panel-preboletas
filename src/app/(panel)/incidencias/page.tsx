import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { FormDecision } from "@/components/FormDecision";
import { Aviso, ChipIncidencia, Encabezado, Mono, Tabla, Tarjeta, Vacio } from "@/components/ui";
import * as api from "@/lib/api";
import { fechaHora } from "@/lib/formato";
import { esAdmin, esComprador } from "@/lib/permisos";
import { obtenerSesion } from "@/lib/sesion-servidor";

import { resolverIncidencia } from "../acciones-resolucion";

export const metadata: Metadata = { title: "Incidencias" };

export default async function Incidencias() {
  const { perfil } = await obtenerSesion();
  if (!esAdmin(perfil) && !esComprador(perfil)) redirect("/");
  const r = await api.cargarSeguro(() => api.incidencias());
  return (
    <>
      <Encabezado
        titulo="Incidencias de cantidad"
        descripcion="Las autoriza o rechaza cualquier comprador, de cualquier unidad. Nunca frenan la báscula. Los cierres a mano solo quedan registrados."
      />
      <Tarjeta>
        {r.datos === null ? (
          <Aviso>{r.error}</Aviso>
        ) : r.datos.length ? (
          <Tabla columnas={["#", "Tipo y estado", "Preboleta", "Unidad", "Acumulado", "Límite", "Creada", "Resolución"]} minimo={1000}>
            {r.datos.map((i) => (
              <tr key={i.id}>
                <td className="numeros">{i.id}</td>
                <td>
                  <ChipIncidencia tipo={i.tipo} estado={i.estado} />
                </td>
                <td>
                  {i.preboleta_visible ? (
                    <Link href={`/preboletas/${i.preboleta_id}`} className="font-mono text-[12.5px] font-semibold text-info">
                      {i.folio}
                    </Link>
                  ) : (
                    <Mono>{i.folio}</Mono>
                  )}
                  <div className="text-xs text-tenue">
                    {i.proveedor_nombre} · {i.comprador}
                  </div>
                </td>
                <td>{i.unidad}</td>
                <td className="numeros">{i.cajas_acumuladas ?? "—"}</td>
                <td className="numeros whitespace-nowrap">{i.cajas_limite ?? `${i.cajas_minimas}–${i.cajas_maximas}`}</td>
                <td className="whitespace-nowrap">{fechaHora(i.creado_at)}</td>
                <td>
                  {i.estado === "pendiente" && i.tipo !== "cierre_manual" ? (
                    <FormDecision accion={resolverIncidencia.bind(null, i.id)} />
                  ) : (
                    <span className="text-[12.5px]">
                      {i.resuelto_por ?? "Sistema"}
                      {i.comentario ? `: ${i.comentario}` : ""}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </Tabla>
        ) : (
          <Vacio>Sin incidencias de cantidad ni cierres a mano.</Vacio>
        )}
      </Tarjeta>
    </>
  );
}
