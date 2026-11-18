"use client";

/** Pestañas por rol (barra horizontal con desplazamiento en el celular), con número de pendientes. */
import Link from "next/link";
import { usePathname } from "next/navigation";

import { pestanaActiva, type Pestana } from "@/lib/permisos";

export function Pestanas({ lista }: { lista: Pestana[] }) {
  const activa = pestanaActiva(usePathname(), lista);
  return (
    <nav className="mx-auto mt-2 flex max-w-[1280px] gap-0.5 overflow-x-auto" aria-label="Secciones">
      {lista.map((p) => {
        const actual = p.href === activa;
        return (
          <Link
            key={p.href}
            href={p.href}
            aria-current={actual ? "page" : undefined}
            className={`relative flex min-h-9 items-center rounded-lg px-3 py-2 text-sm whitespace-nowrap ${
              actual
                ? "bg-acento-suave font-bold text-acento"
                : "font-semibold text-tenue hover:bg-superficie-2 hover:text-texto"
            }`}
          >
            {p.texto}
            {p.pendientes > 0 ? (
              <span className="ml-1 inline-block min-w-[18px] rounded-full bg-peligro px-1.5 text-center text-[11px] leading-[18px] text-sobre-peligro">
                {p.pendientes}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
