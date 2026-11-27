import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import type { ReactNode } from "react";

import { Logo } from "@/components/Logo";
import { Pestanas } from "@/components/Pestanas";
import { SlotModal } from "@/components/SlotModal";
import { TemaToggle } from "@/components/TemaToggle";
import { TiempoReal } from "@/components/TiempoReal";
import * as api from "@/lib/api";
import { pestanas } from "@/lib/permisos";
import { obtenerSesion } from "@/lib/sesion-servidor";
import type { Resumen } from "@/lib/tipos";

const SIN_PENDIENTES: Resumen = { incidencias: 0, conciliaciones: 0, propuestas: 0, avisos_sin_leer: 0 };

/**
 * Marco del panel. `modal` es el slot paralelo @modal: ahí se pintan "Nueva preboleta" y el detalle
 * cuando se abren desde Inicio (rutas interceptadas), encima de la pantalla actual. `SlotModal` lo
 * cierra al navegar a otra sección.
 */
export default async function LayoutPanel({ children, modal }: { children: ReactNode; modal: ReactNode }) {
  const { perfil } = await obtenerSesion();
  // Si la API no responde, el panel se sigue viendo (cada página muestra su propio error).
  const resumen = await api.resumen().catch((error: unknown) => {
    unstable_rethrow(error); // 401 → salir de la sesión (F3)
    return SIN_PENDIENTES;
  });
  const lista = pestanas(perfil, resumen);
  return (
    <>
      <header className="borde-marca sticky top-0 z-10 bg-superficie px-4 pt-[max(10px,env(safe-area-inset-top))] pb-2.5">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-4 gap-y-2">
          <Link href="/" className="mr-auto flex items-center gap-3" aria-label="Inicio de Preboletas">
            <Logo />
            <span className="h-6 w-px self-stretch bg-linea" />
            <span className="text-[21px] font-extrabold">Preboletas</span>
          </Link>
          <div className="flex items-center gap-2">
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-[13px] font-semibold">{perfil.nombre}</p>
              <p className="text-xs text-tenue">
                {perfil.roles.join(", ")} · {perfil.unidad}
              </p>
            </div>
            <Link
              href="/avisos"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-linea text-tenue hover:border-tenue"
              aria-label={`Avisos (${resumen.avisos_sin_leer} sin leer)`}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
              </svg>
              {resumen.avisos_sin_leer > 0 ? (
                <span className="absolute -top-1 -right-1 min-w-[18px] rounded-full bg-peligro px-1 text-center text-[11px] leading-[18px] text-sobre-peligro">
                  {resumen.avisos_sin_leer}
                </span>
              ) : null}
            </Link>
            <TemaToggle />
            <form action="/api/auth/logout" method="post">
              <button type="submit" className="min-h-9 rounded-lg px-2 text-[13px] font-semibold text-tenue hover:text-peligro">
                Salir
              </button>
            </form>
          </div>
        </div>
        <Pestanas lista={lista} />
      </header>
      <main className="mx-auto grid max-w-[1280px] gap-4 px-4 pt-[18px] pb-16">{children}</main>
      <SlotModal>{modal}</SlotModal>
      <TiempoReal />
    </>
  );
}
