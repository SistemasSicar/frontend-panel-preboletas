/** Placa grande de la báscula de una unidad: LIBRE en verde, OCUPADO con franja amarilla. */
import Link from "next/link";

import { hora } from "@/lib/formato";
import type { Bascula } from "@/lib/tipos";

import { Chip, Mono } from "./ui";

export function PlacaBascula({ b, seleccionada, href }: { b: Bascula; seleccionada: boolean; href: string }) {
  const ocupada = b.estatus === "OCUPADO";
  const clases = [
    "grid gap-1.5 rounded-[10px] border bg-superficie p-3.5 transition-[border-color,box-shadow] hover:border-acento",
    ocupada ? "border-st-basc shadow-[inset_0_4px_0_var(--st-basc)]" : "border-linea",
    !b.opera && !ocupada ? "opacity-70" : "",
    seleccionada ? "ring-2 ring-acento" : "",
  ].join(" ");
  return (
    <Link href={href} className={clases} aria-pressed={seleccionada} title="Filtrar las preboletas por esta unidad">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-[15px]">{b.unidad}</h3>
        {!b.opera ? <Chip tono="neutro">Sin operar</Chip> : null}
      </div>
      <p className={`text-[26px] leading-none font-bold tracking-wider ${ocupada ? "text-alerta" : "text-acento"}`}>
        {b.estatus}
      </p>
      {ocupada ? (
        b.detalle_visible ? (
          <div className="grid gap-0.5 text-[12.5px]">
            <span>
              <Mono>{b.folio}</Mono> · {b.proveedor_nombre}
            </span>
            <span className="text-tenue">
              {b.cajas_declaradas} cajas declaradas · desde {hora(b.ocupado_at)}
            </span>
          </div>
        ) : (
          <span className="text-[12.5px] text-tenue">Ocupada (preboleta de otro comprador) · desde {hora(b.ocupado_at)}</span>
        )
      ) : (
        <span className="text-[12.5px] text-tenue">
          {b.opera ? "Lista para el siguiente camión" : "Unidad sin fecha de implementación: sus boletas se ignoran"}
        </span>
      )}
      {b.incidencia_id ? (
        <span>
          <Chip tono="peligro">Incidencia en báscula</Chip>
        </span>
      ) : null}
    </Link>
  );
}
