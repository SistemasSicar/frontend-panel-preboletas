"use client";

/**
 * Comentario opcional + botones Autorizar / Rechazar (incidencias de cantidad y propuestas).
 * El botón pulsado viaja como "decision" en el FormData.
 */
import { useState, useTransition } from "react";

import type { EstadoAccion } from "@/lib/tipos";

import { clasesBoton, clasesCampo } from "./ui";

export function FormDecision({ accion }: { accion: (datos: FormData) => Promise<EstadoAccion> }) {
  const [estado, setEstado] = useState<EstadoAccion>({});
  const [enviando, iniciar] = useTransition();
  if (estado.ok) return <span className="text-[12.5px] text-st-term">{estado.ok}</span>;
  return (
    <form
      className="grid min-w-[220px] gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        const boton = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        datos.set("decision", boton?.value ?? "autorizar");
        iniciar(async () => setEstado(await accion(datos)));
      }}
    >
      <input name="comentario" maxLength={2000} placeholder="Comentario (opcional)" className={clasesCampo} aria-label="Comentario" />
      <div className="flex flex-wrap gap-1.5">
        <button type="submit" name="decision" value="autorizar" className={clasesBoton.primario} disabled={enviando}>
          Autorizar
        </button>
        <button type="submit" name="decision" value="rechazar" className={clasesBoton.peligro} disabled={enviando}>
          Rechazar
        </button>
      </div>
      {estado.error ? <span className="text-[12.5px] text-peligro">{estado.error}</span> : null}
    </form>
  );
}
