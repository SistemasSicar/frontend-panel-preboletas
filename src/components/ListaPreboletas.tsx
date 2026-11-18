"use client";

/**
 * Tabla de preboletas con búsqueda rápida (solo en esta lista, del lado del navegador).
 * Tocar una fila abre el detalle. Es la forma en que el basculista encuentra la preboleta
 * del camión que llegó (en la web no se lee el QR).
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { ESTADO_PB, fecha, numero, precioTxt } from "@/lib/formato";
import type { PreboletaResumen } from "@/lib/tipos";

import { Chip, ChipEstado, clasesCampo, Mono, Tabla, Vacio } from "./ui";

function textoBusqueda(p: PreboletaResumen): string {
  return [p.folio, p.proveedor_nombre, p.proveedor_cuenta, p.unidad, p.comprador, p.producto_nombre, ESTADO_PB[p.estado]]
    .join(" ")
    .toLowerCase();
}

export function ListaPreboletas({ lista, vacio }: { lista: PreboletaResumen[]; vacio: string }) {
  const router = useRouter();
  const [buscar, setBuscar] = useState("");
  const visibles = useMemo(() => {
    const t = buscar.trim().toLowerCase();
    return t ? lista.filter((p) => textoBusqueda(p).includes(t)) : lista;
  }, [buscar, lista]);

  if (!lista.length) return <Vacio>{vacio}</Vacio>;
  return (
    <div className="grid gap-2.5">
      <div className="flex items-center gap-2.5">
        <input
          type="search"
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
          placeholder="Buscar en esta lista: folio, proveedor, unidad, comprador, estado…"
          aria-label="Buscar en esta lista"
          className={`${clasesCampo} max-w-[460px]`}
        />
        {buscar ? (
          <span className="text-[12.5px] whitespace-nowrap text-tenue">
            {visibles.length} de {lista.length}
          </span>
        ) : null}
      </div>
      {!visibles.length ? (
        <Vacio>Nada en esta lista coincide con la búsqueda.</Vacio>
      ) : (
        <Tabla columnas={["Folio", "Proveedor", "Unidad", "Fruta", "Negociado", "Acumulado", "Estado", "Precio vigente", "Pendientes"]} minimo={980}>
          {visibles.map((p) => (
            <tr
              key={p.id}
              className="cursor-pointer hover:[&_td]:bg-superficie-2"
              onClick={() => router.push(`/preboletas/${p.id}`)}
            >
              <td>
                <Link href={`/preboletas/${p.id}`} className="font-mono text-[12.5px] font-semibold text-info" onClick={(e) => e.stopPropagation()}>
                  {p.folio}
                </Link>
              </td>
              <td>
                {p.proveedor_nombre}
                <div className="text-[12px] text-tenue">
                  <Mono>{p.proveedor_cuenta}</Mono> · {p.comprador}
                </div>
              </td>
              <td>{p.unidad}</td>
              <td>{p.producto_nombre}</td>
              <td className="numeros whitespace-nowrap">
                {numero(p.cajas_negociadas)} ({p.cajas_minimas}–{p.cajas_maximas})
              </td>
              <td className="numeros">{numero(p.cajas_acumuladas)}</td>
              <td>
                <span className="inline-flex flex-wrap gap-1">
                  <ChipEstado estado={p.estado} />
                  {p.atrasada ? (
                    <Chip tono="peligro" titulo={`Llegada programada ${fecha(p.fecha_llegada)}`}>
                      Atrasada
                    </Chip>
                  ) : null}
                  {p.multiples_cargas ? <Chip tono="info">Múltiples</Chip> : null}
                </span>
              </td>
              <td className="whitespace-nowrap">
                {precioTxt(p.precio_kg_efectivo, p.tipo_pago_clave)}
                <div className="text-[12px] text-tenue">
                  {p.tipo_pago_efectivo ?? ""} {p.precio_personalizado ? <Chip tono="ok">autorizado</Chip> : null}
                </div>
              </td>
              <td>
                <span className="inline-flex flex-wrap gap-1">
                  {p.incidencias_pendientes ? <Chip tono="peligro">{p.incidencias_pendientes} inc.</Chip> : null}
                  {p.propuestas_pendientes ? <Chip tono="alerta">{p.propuestas_pendientes} prop.</Chip> : null}
                </span>
              </td>
            </tr>
          ))}
        </Tabla>
      )}
    </div>
  );
}
