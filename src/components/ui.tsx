/** Piezas visuales del panel (sin estado; sirven en servidor y cliente). Identidad SiCar Farms. */
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { progreso } from "@/lib/calculos";
import { ESTADO_INCIDENCIA, ESTADO_PB, TIPO_INCIDENCIA } from "@/lib/formato";

const baseBoton =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13.5px] font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-45";

export const clasesBoton = {
  primario: `${baseBoton} border-acento bg-acento text-sobre-acento hover:border-acento-hover hover:bg-acento-hover`,
  secundario: `${baseBoton} border-linea bg-superficie text-texto hover:border-tenue`,
  peligro: `${baseBoton} border-peligro bg-superficie text-peligro hover:bg-peligro-suave`,
  enlace: "text-sm font-semibold text-info hover:underline",
};

export const clasesCampo =
  "w-full min-w-0 rounded-lg border border-linea bg-superficie px-2.5 py-1.5 text-sm text-texto placeholder:text-tenue/70 focus:border-acento focus:outline-none";

export function Campo({
  etiqueta,
  ayuda,
  children,
  className = "",
}: {
  etiqueta: string;
  ayuda?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`grid gap-1 text-xs text-tenue ${className}`}>
      <span>{etiqueta}</span>
      {children}
      {ayuda ? <span className="text-xs text-tenue">{ayuda}</span> : null}
    </label>
  );
}

export function Casilla({ nombre, texto, marcada }: { nombre: string; texto: string; marcada?: boolean }) {
  return (
    <label className="flex min-h-9 items-center gap-2 text-[13px] text-texto">
      <input type="checkbox" name={nombre} defaultChecked={marcada} className="h-4 w-4 accent-[var(--accent)]" />
      {texto}
    </label>
  );
}

export function Tarjeta({
  titulo,
  subtitulo,
  acciones,
  children,
  className = "",
}: {
  titulo?: ReactNode;
  subtitulo?: ReactNode;
  acciones?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`grid min-w-0 content-start gap-3 rounded-[10px] border border-linea bg-superficie p-4 ${className}`}>
      {titulo || acciones ? (
        <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="min-w-0">
            {titulo ? <h2 className="text-[17px]">{titulo}</h2> : null}
            {subtitulo ? <p className="text-[12.5px] text-tenue">{subtitulo}</p> : null}
          </div>
          {acciones ? <div className="flex flex-wrap gap-1.5">{acciones}</div> : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}

export function Encabezado({
  titulo,
  descripcion,
  volver,
  acciones,
}: {
  titulo: ReactNode;
  descripcion?: ReactNode;
  volver?: { href: string; texto: string };
  acciones?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {volver ? (
          <Link href={volver.href} className="mb-1 inline-block text-sm text-tenue hover:text-texto">
            ← {volver.texto}
          </Link>
        ) : null}
        <h1 className="text-[22px]">{titulo}</h1>
        {descripcion ? <p className="mt-0.5 text-[13px] text-tenue">{descripcion}</p> : null}
      </div>
      {acciones ? <div className="flex flex-wrap gap-1.5">{acciones}</div> : null}
    </div>
  );
}

type Tono = "ok" | "alerta" | "peligro" | "info" | "neutro";
const tonosAviso: Record<Tono, string> = {
  ok: "border-st-term/40 bg-acento-suave text-texto",
  alerta: "border-alerta/30 bg-alerta-suave text-alerta",
  peligro: "border-peligro/30 bg-peligro-suave text-peligro",
  info: "border-info/30 bg-info-suave text-info",
  neutro: "border-linea bg-superficie-2 text-texto",
};

export function Aviso({ tono = "peligro", children }: { tono?: Tono; children: ReactNode }) {
  return (
    <div role={tono === "peligro" ? "alert" : "status"} className={`rounded-lg border px-3 py-2 text-[13.5px] ${tonosAviso[tono]}`}>
      {children}
    </div>
  );
}

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="py-2 text-[13px] text-tenue">{children}</p>;
}

/** Tabla con desplazamiento horizontal propio (la página nunca se desplaza de lado). */
export function Tabla({ columnas, children, minimo = 640 }: { columnas: ReactNode[]; children: ReactNode; minimo?: number }) {
  return (
    <div className="overflow-x-auto rounded-md border border-linea">
      <table className="w-full border-collapse text-[13px]" style={{ minWidth: minimo }}>
        <thead>
          <tr>
            {columnas.map((c, i) => (
              <th
                key={i}
                className="bg-superficie-2 px-2.5 py-1.5 text-left text-[11.5px] font-semibold tracking-wider whitespace-nowrap text-tenue uppercase"
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_td]:border-t [&_td]:border-linea [&_td]:px-2.5 [&_td]:py-1.5 [&_td]:align-top">{children}</tbody>
      </table>
    </div>
  );
}

/** Lista de datos (etiqueta: valor) en dos columnas. */
export function Datos({ filas }: { filas: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[max-content_1fr] gap-x-3.5 gap-y-1 text-[13.5px]">
      {filas.map(([etiqueta, valor]) => (
        <div key={etiqueta} className="contents">
          <dt className="text-tenue">{etiqueta}</dt>
          <dd className="min-w-0">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

// --------------------------------------------------------------------- insignias
const tonosChip: Record<Tono, string> = {
  ok: "border-st-term text-st-term",
  alerta: "bg-alerta-suave text-alerta",
  peligro: "bg-peligro-suave text-peligro",
  info: "bg-info-suave text-info",
  neutro: "border-linea text-tenue",
};

export function Chip({ tono = "neutro", children, titulo }: { tono?: Tono; children: ReactNode; titulo?: string }) {
  return (
    <span
      title={titulo}
      className={`inline-flex items-center gap-1 rounded border border-transparent px-[7px] py-1 text-[11.5px] leading-none font-semibold whitespace-nowrap ${tonosChip[tono]}`}
    >
      {children}
    </span>
  );
}

const coloresEstado: Record<string, string> = {
  pendiente: "border-st-pend text-st-pend",
  en_bascula: "bg-st-basc text-[#3a2c00]",
  en_proceso: "bg-st-proc text-white",
  terminado: "bg-st-term text-white",
  terminado_con_incidencias: "bg-st-inc text-white",
};

export function ChipEstado({ estado }: { estado: string }) {
  return (
    <span
      className={`inline-flex items-center rounded border border-transparent px-[7px] py-1 text-[11.5px] leading-none font-semibold whitespace-nowrap ${coloresEstado[estado] ?? ""}`}
    >
      {ESTADO_PB[estado] ?? estado}
    </span>
  );
}

export function ChipIncidencia({ tipo, estado }: { tipo: string; estado?: string }) {
  const tono: Tono =
    estado === "pendiente" ? "peligro" : estado === "cancelada" || estado === "descartada" ? "neutro" : "info";
  return (
    <span className="inline-flex flex-wrap gap-1">
      <span className="inline-flex items-center rounded bg-st-inc px-[7px] py-1 text-[11.5px] leading-none font-semibold whitespace-nowrap text-white">
        {TIPO_INCIDENCIA[tipo] ?? tipo}
      </span>
      {estado ? <Chip tono={tono}>{ESTADO_INCIDENCIA[estado] ?? estado}</Chip> : null}
    </span>
  );
}

export function ChipMovimiento({ nombre, color }: { nombre: string; color: string }) {
  return (
    <span
      style={{ "--c": color } as CSSProperties}
      className="chip-mov inline-flex items-center rounded border px-[7px] py-1 text-[11.5px] leading-none font-semibold whitespace-nowrap"
    >
      {nombre}
    </span>
  );
}

/** Cajas acumuladas contra el rango (marcas de mínimo y máximo); morada si rebasa el máximo. */
export function BarraProgreso({ acumulado, minimo, maximo }: { acumulado: number; minimo: number; maximo: number }) {
  const p = progreso(acumulado, minimo, maximo);
  return (
    <div className="relative mt-3.5 mb-5 h-3 rounded-md bg-superficie-2" aria-hidden="true">
      <div className={`absolute inset-y-0 left-0 rounded-md ${p.excedido ? "bg-st-inc" : "bg-st-proc"}`} style={{ width: `${p.lleno}%` }} />
      {[
        ["mín", minimo, p.minimo],
        ["máx", maximo, p.maximo],
      ].map(([texto, valor, pos]) => (
        <div key={String(texto)} className="absolute -top-[5px] -bottom-[5px] w-0.5 bg-texto" style={{ left: `${pos}%` }}>
          <span className="absolute top-[18px] -translate-x-1/2 text-[11px] whitespace-nowrap text-tenue">
            {texto} {valor}
          </span>
        </div>
      ))}
    </div>
  );
}

export function Mono({ children }: { children: ReactNode }) {
  return <span className="font-mono text-[12.5px] whitespace-nowrap">{children}</span>;
}
