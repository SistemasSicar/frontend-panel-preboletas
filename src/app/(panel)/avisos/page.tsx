import type { Metadata } from "next";
import Link from "next/link";

import { MarcarLeidos } from "@/components/MarcarLeidos";
import { Aviso, Chip, clasesBoton, Encabezado, Tabla, Tarjeta, Vacio } from "@/components/ui";
import * as api from "@/lib/api";
import { fechaHora } from "@/lib/formato";
import { esAdmin } from "@/lib/permisos";
import { obtenerSesion } from "@/lib/sesion-servidor";

export const metadata: Metadata = { title: "Avisos" };

export default async function Avisos({ searchParams }: { searchParams: Promise<{ todos?: string }> }) {
  const { perfil } = await obtenerSesion();
  const todos = (await searchParams).todos === "1" && esAdmin(perfil);
  const r = await api.cargarSeguro(() => (todos ? api.envios() : api.avisos()));
  const canalesExtra = perfil.canales.filter((c) => c !== "app");
  return (
    <>
      <Encabezado
        titulo={todos ? "Historial de envíos" : `Avisos de ${perfil.nombre}`}
        descripcion={`Tus canales: ${canalesExtra.length ? canalesExtra.join(", ") : "ninguno (solo dentro de la app)"}.`}
        acciones={
          esAdmin(perfil) ? (
            <Link href={todos ? "/avisos" : "/avisos?todos=1"} className={clasesBoton.secundario}>
              {todos ? "Ver solo los míos" : "Ver todos los envíos"}
            </Link>
          ) : undefined
        }
      />
      <Tarjeta>
        {r.datos === null ? (
          <Aviso>{r.error}</Aviso>
        ) : r.datos.length ? (
          <>
            {!todos ? <MarcarLeidos ids={r.datos.filter((a) => !a.leida).map((a) => a.id)} /> : null}
            <Tabla columnas={["Hora", ...(todos ? ["Para"] : []), "Aviso", "Entrega"]} minimo={720}>
              {r.datos.map((a) => (
                <tr key={a.id}>
                  <td className="whitespace-nowrap">{fechaHora(a.creado_at)}</td>
                  {todos ? <td>{a.destinatario}</td> : null}
                  <td>
                    {!a.leida && !todos ? (
                      <>
                        <Chip tono="peligro">Nuevo</Chip>{" "}
                      </>
                    ) : null}
                    {a.mensaje}
                    {a.preboleta_id ? (
                      <>
                        {" "}
                        <Link href={`/preboletas/${a.preboleta_id}`} className={clasesBoton.enlace}>
                          {a.folio}
                        </Link>
                      </>
                    ) : null}
                  </td>
                  <td>
                    <span className="inline-flex flex-wrap gap-1">
                      {a.entregas.length ? (
                        a.entregas.map((e) => (
                          <Chip key={e.canal} tono={e.estado === "enviada" ? "ok" : e.estado === "fallida" ? "peligro" : "alerta"} titulo={e.error ?? undefined}>
                            {e.canal} {e.estado}
                            {e.error ? ` (${e.error})` : ""}
                          </Chip>
                        ))
                      ) : (
                        <Chip>solo en la app</Chip>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </Tabla>
          </>
        ) : (
          <Vacio>No tienes avisos.</Vacio>
        )}
      </Tarjeta>
    </>
  );
}
