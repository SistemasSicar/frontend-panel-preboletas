"use client";

/** Fecha y hora de implementación de una unidad (hora de México), con Guardar y Pausar. */
import { useState, useTransition } from "react";

import type { EstadoAccion } from "@/lib/tipos";

import { clasesBoton, clasesCampo } from "./ui";

export function FormImplementacion({
  valor,
  opera,
  accion,
}: {
  /** Valor actual para el campo datetime-local (ya en hora de México). */
  valor: string;
  opera: boolean;
  accion: (datos: FormData) => Promise<EstadoAccion>;
}) {
  const [estado, setEstado] = useState<EstadoAccion>({});
  const [enviando, iniciar] = useTransition();
  return (
    <form
      className="flex flex-wrap items-center gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        const boton = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        if (boton?.value === "pausar") {
          if (!window.confirm("La unidad dejará de operar: sus boletas no se ligarán ni generarán incidencias. ¿Pausar?")) return;
          datos.set("accion", "pausar");
        }
        iniciar(async () => setEstado(await accion(datos)));
      }}
    >
      <input type="datetime-local" name="inicio" defaultValue={valor} aria-label="Opera desde" className={`${clasesCampo} w-auto`} />
      <button type="submit" value="guardar" className={clasesBoton.primario} disabled={enviando}>
        Guardar
      </button>
      {opera ? (
        <button type="submit" value="pausar" className={clasesBoton.peligro} disabled={enviando}>
          Pausar
        </button>
      ) : null}
      {estado.error ? <span className="text-[12.5px] text-peligro">{estado.error}</span> : null}
      {estado.ok ? <span className="text-[12.5px] text-st-term">{estado.ok}</span> : null}
    </form>
  );
}
