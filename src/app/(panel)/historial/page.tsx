/** Historial (bitácora). Los filtros viajan en la URL; no aplican hasta pulsar «Filtrar». */
import type { Metadata } from "next";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";

import { TablaMovimientos } from "@/components/TablaMovimientos";
import { Aviso, Campo, clasesBoton, clasesCampo, Encabezado, Tarjeta } from "@/components/ui";
import * as api from "@/lib/api";

export const metadata: Metadata = { title: "Historial" };

type Busqueda = Record<string, string | string[] | undefined>;
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const varios = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);
const num = (v: string | undefined) => (v && /^\d+$/.test(v) ? Number(v) : undefined);

export default async function Historial({ searchParams }: { searchParams: Promise<Busqueda> }) {
  const sp = await searchParams;
  const limite = num(uno(sp.limite)) ?? 30;
  const pagina = Math.max(1, num(uno(sp.pagina)) ?? 1);
  const folio = uno(sp.preboleta)?.toUpperCase().replace(/^PB-/, "");
  const filtros: api.FiltrosMovimientos = {
    preboleta_id: num(folio),
    colaborador_id: num(uno(sp.quien)),
    proveedor_cuenta: uno(sp.proveedor),
    tipos: varios(sp.tipos),
    desde: uno(sp.desde),
    hasta: uno(sp.hasta),
    limite,
    desplazamiento: (pagina - 1) * limite,
  };
  const [r, tipos, personas] = await Promise.all([
    api.cargarSeguro(() => api.movimientos(filtros)),
    api.tiposMovimiento(),
    api.colaboradores().catch((error: unknown) => {
      unstable_rethrow(error);
      return [];
    }),
  ]);
  const conFiltros = Object.keys(sp).some((k) => k !== "pagina" && k !== "limite");

  const enlacePagina = (n: number) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (k !== "pagina") for (const x of varios(v)) p.append(k, x);
    p.set("pagina", String(n));
    return `/historial?${p.toString()}`;
  };

  return (
    <>
      <Encabezado
        titulo="Historial"
        descripcion={r.datos ? `${r.datos.total} movimientos${conFiltros ? " con los filtros aplicados" : ""}` : undefined}
      />
      <Tarjeta>
        <form method="get" className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] items-end gap-2.5">
          <Campo etiqueta="Preboleta">
            <input name="preboleta" defaultValue={uno(sp.preboleta) ?? ""} placeholder="PB-0012" className={clasesCampo} />
          </Campo>
          <Campo etiqueta="Quién">
            <select name="quien" defaultValue={uno(sp.quien) ?? ""} className={clasesCampo}>
              <option value="">Todos</option>
              <option value="0">Sistema</option>
              {personas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Proveedor (cuenta)">
            <input name="proveedor" defaultValue={uno(sp.proveedor) ?? ""} className={clasesCampo} />
          </Campo>
          <Campo etiqueta="Desde">
            <input type="date" name="desde" defaultValue={uno(sp.desde) ?? ""} className={clasesCampo} />
          </Campo>
          <Campo etiqueta="Hasta">
            <input type="date" name="hasta" defaultValue={uno(sp.hasta) ?? ""} className={clasesCampo} />
          </Campo>
          <Campo etiqueta="Mostrar">
            <select name="limite" defaultValue={String(limite)} className={clasesCampo}>
              {[30, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n} por página
                </option>
              ))}
            </select>
          </Campo>
          <details className="relative col-span-full rounded-md border border-linea px-3 py-2">
            <summary className="cursor-pointer text-[13px]">
              Movimiento: {filtros.tipos?.length ? `${filtros.tipos.length} seleccionados` : "Todos"}
            </summary>
            <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-1">
              {[...tipos]
                .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
                .map((t) => (
                  <label key={t.clave} className="flex min-h-8 items-center gap-1.5 text-[13px]">
                    <input type="checkbox" name="tipos" value={t.clave} defaultChecked={filtros.tipos?.includes(t.clave)} className="accent-[var(--accent)]" />
                    {t.nombre}
                  </label>
                ))}
            </div>
          </details>
          <div className="col-span-full flex flex-wrap gap-1.5">
            <button type="submit" className={clasesBoton.primario}>
              Filtrar
            </button>
            <Link href="/historial" className={clasesBoton.secundario}>
              Limpiar
            </Link>
          </div>
        </form>
        {r.datos === null ? (
          <Aviso>{r.error}</Aviso>
        ) : (
          <>
            <TablaMovimientos movimientos={r.datos.elementos} conPreboleta />
            {r.datos.total > limite ? (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <span className="text-tenue">
                  Mostrando {filtros.desplazamiento! + 1}–{Math.min(filtros.desplazamiento! + limite, r.datos.total)} de {r.datos.total}
                </span>
                <span className="flex gap-1.5">
                  {pagina > 1 ? (
                    <Link href={enlacePagina(pagina - 1)} className={clasesBoton.secundario}>
                      Anterior
                    </Link>
                  ) : null}
                  {pagina * limite < r.datos.total ? (
                    <Link href={enlacePagina(pagina + 1)} className={clasesBoton.secundario}>
                      Siguiente
                    </Link>
                  ) : null}
                </span>
              </div>
            ) : null}
          </>
        )}
      </Tarjeta>
    </>
  );
}
