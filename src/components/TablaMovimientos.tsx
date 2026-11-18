/** Bitácora: hora, tipo (con su color del catálogo), descripción, quién y boleta. */
import Link from "next/link";

import { fechaHora } from "@/lib/formato";
import type { Movimiento, MovimientoLista } from "@/lib/tipos";

import { ChipMovimiento, Mono, Tabla, Vacio } from "./ui";

export function TablaMovimientos({ movimientos, conPreboleta = false }: { movimientos: (Movimiento | MovimientoLista)[]; conPreboleta?: boolean }) {
  if (!movimientos.length) return <Vacio>Sin movimientos.</Vacio>;
  const columnas = ["Hora", "Movimiento", ...(conPreboleta ? ["Preboleta"] : []), "Descripción", "Quién", "Boleta"];
  return (
    <Tabla columnas={columnas} minimo={760}>
      {movimientos.map((m) => (
        <tr key={m.id}>
          <td className="numeros whitespace-nowrap">{fechaHora(m.ocurrido_at)}</td>
          <td>
            <ChipMovimiento nombre={m.tipo_nombre} color={m.color} />
          </td>
          {conPreboleta ? (
            <td>
              {"preboleta_folio" in m && m.preboleta_folio && m.preboleta_id ? (
                <Link href={`/preboletas/${m.preboleta_id}`} className="font-mono text-[12.5px] text-info">
                  {m.preboleta_folio}
                </Link>
              ) : (
                "—"
              )}
            </td>
          ) : null}
          <td className="min-w-[280px]">{m.descripcion}</td>
          <td className="whitespace-nowrap">{m.quien}</td>
          <td>{m.boleta_folio ? <Mono>{m.boleta_folio}</Mono> : "—"}</td>
        </tr>
      ))}
    </Tabla>
  );
}
