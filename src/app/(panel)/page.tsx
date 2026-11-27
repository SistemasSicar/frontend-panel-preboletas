/**
 * Inicio: básculas de cada unidad (tocar una filtra la lista) y las preboletas visibles para el rol.
 * Sin filtros muestra las programadas para hoy más las atrasadas; con filtros, las más recientes.
 */
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import type { ReactNode } from "react";

import { ListaPreboletas } from "@/components/ListaPreboletas";
import { PlacaBascula } from "@/components/PlacaBascula";
import { Aviso, Campo, clasesBoton, clasesCampo, Datos, Tarjeta } from "@/components/ui";
import * as api from "@/lib/api";
import { ESTADO_PB, fecha, hoyMexico } from "@/lib/formato";
import { alcancePreboletas, esAdmin, esComprador, puedeAutorizarPropuestas, puedeCrearPreboleta } from "@/lib/permisos";
import { obtenerSesion } from "@/lib/sesion-servidor";

type Busqueda = Record<string, string | string[] | undefined>;

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const varios = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);
const numeroO = (v: string | undefined) => (v && /^\d+$/.test(v) ? Number(v) : undefined);

export default async function Inicio({ searchParams }: { searchParams: Promise<Busqueda> }) {
  const sp = await searchParams;
  const { perfil } = await obtenerSesion();
  const filtros: api.FiltrosPreboletas = {
    unidad_negocio_id: numeroO(uno(sp.unidad)),
    comprador_id: numeroO(uno(sp.comprador)),
    proveedor_cuenta: uno(sp.proveedor),
    desde: uno(sp.desde),
    hasta: uno(sp.hasta),
    estados: varios(sp.estados),
    limite: numeroO(uno(sp.limite)) ?? 100,
  };
  const conFiltros = Boolean(filtros.comprador_id || filtros.proveedor_cuenta || filtros.desde || filtros.hasta || filtros.estados?.length);

  const [basculas, lista, resumen, compradores] = await Promise.all([
    api.basculas(),
    api.cargarSeguro(() => api.preboletas(filtros)),
    api.resumen(),
    esComprador(perfil) && !esAdmin(perfil) ? Promise.resolve([]) : api.colaboradores({ rol: "Comprador" }).catch((error: unknown) => {
          unstable_rethrow(error);
          return [];
        }),
  ]);

  // Enlace de una placa: alterna el filtro por esa unidad conservando los demás filtros.
  const enlaceUnidad = (unidad: number) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (k !== "unidad") for (const x of varios(v)) p.append(k, x);
    if (filtros.unidad_negocio_id !== unidad) p.set("unidad", String(unidad));
    const q = p.toString();
    return q ? `/?${q}` : "/";
  };
  const unidadFiltrada = basculas.find((b) => b.unidad_negocio_id === filtros.unidad_negocio_id);

  return (
    <>
      <Tarjeta
        titulo="Básculas"
        subtitulo="Un camión a la vez por unidad. Se libera en la 1ra pesada. Toca una unidad para filtrar las preboletas."
      >
        <div className="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-3">
          {basculas.map((b) => (
            <PlacaBascula
              key={b.unidad_negocio_id}
              b={b}
              seleccionada={b.unidad_negocio_id === filtros.unidad_negocio_id}
              href={enlaceUnidad(b.unidad_negocio_id)}
            />
          ))}
        </div>
      </Tarjeta>

      <Tarjeta
        titulo={`Preboletas · ${alcancePreboletas(perfil)}${unidadFiltrada ? ` · ${unidadFiltrada.unidad}` : ""}`}
        subtitulo={
          lista.datos
            ? lista.datos.sin_filtros
              ? `Programadas para hoy (${fecha(hoyMexico())}) · ${lista.datos.total}${lista.datos.atrasadas ? ` · ${lista.datos.atrasadas} atrasadas de días anteriores` : ""}`
              : `${lista.datos.elementos.length} de ${lista.datos.total} (límite ${lista.datos.limite})`
            : undefined
        }
        acciones={
          <>
            {conFiltros || filtros.unidad_negocio_id ? (
              <Link href="/" className={clasesBoton.secundario} title="Quita los filtros y vuelve a las programadas para hoy">
                Restablecer
              </Link>
            ) : null}
            {puedeCrearPreboleta(perfil) ? (
              <Link href="/preboletas/nueva" className={clasesBoton.primario}>
                Nueva preboleta
              </Link>
            ) : null}
          </>
        }
      >
        <details className="rounded-md border border-linea px-3 py-2" open={conFiltros}>
          <summary className="cursor-pointer text-[13px] font-semibold">Filtrar preboletas</summary>
          <form method="get" className="mt-2.5 grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] items-end gap-2.5">
            {filtros.unidad_negocio_id ? <input type="hidden" name="unidad" value={filtros.unidad_negocio_id} /> : null}
            {compradores.length ? (
              <Campo etiqueta="Comprador">
                <select name="comprador" defaultValue={filtros.comprador_id ?? ""} className={clasesCampo}>
                  <option value="">Todos</option>
                  {compradores.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </Campo>
            ) : null}
            <Campo etiqueta="Proveedor (cuenta)">
              <input name="proveedor" defaultValue={filtros.proveedor_cuenta ?? ""} placeholder="MP2520" className={clasesCampo} />
            </Campo>
            <Campo etiqueta="Llegada desde">
              <input type="date" name="desde" defaultValue={filtros.desde ?? ""} className={clasesCampo} />
            </Campo>
            <Campo etiqueta="Llegada hasta">
              <input type="date" name="hasta" defaultValue={filtros.hasta ?? ""} className={clasesCampo} />
            </Campo>
            <Campo etiqueta="Registros a mostrar">
              <select name="limite" defaultValue={String(filtros.limite)} className={clasesCampo}>
                {[50, 100, 200, 500].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </Campo>
            <fieldset className="col-span-full flex flex-wrap gap-x-4 gap-y-1">
              <legend className="mb-1 text-xs text-tenue">Estados</legend>
              {Object.entries(ESTADO_PB).map(([clave, nombre]) => (
                <label key={clave} className="flex min-h-9 items-center gap-1.5 text-[13px]">
                  <input
                    type="checkbox"
                    name="estados"
                    value={clave}
                    defaultChecked={filtros.estados?.includes(clave)}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  {nombre}
                </label>
              ))}
            </fieldset>
            <div className="col-span-full">
              <button type="submit" className={clasesBoton.primario}>
                Aplicar filtros
              </button>
            </div>
          </form>
        </details>
        {lista.datos === null ? (
          <Aviso>{lista.error}</Aviso>
        ) : (
          <ListaPreboletas
            lista={lista.datos.elementos}
            vacio={conFiltros ? "Ninguna preboleta cumple los filtros." : "No hay preboletas programadas para hoy ni atrasadas."}
          />
        )}
      </Tarjeta>

      <Tarjeta titulo={`Pendiente para ${perfil.nombre}`}>
        <Datos
          filas={[
            ...((esAdmin(perfil) || esComprador(perfil)
              ? [["Incidencias de cantidad", <Link key="i" href="/incidencias" className={clasesBoton.enlace}>{resumen.incidencias} pendientes</Link>]]
              : []) as [string, ReactNode][]),
            ["Boletas por conciliar", <Link key="c" href="/conciliacion" className={clasesBoton.enlace}>{resumen.conciliaciones} que puedes resolver</Link>],
            ...((puedeAutorizarPropuestas(perfil)
              ? [["Propuestas por autorizar", <Link key="p" href="/propuestas" className={clasesBoton.enlace}>{resumen.propuestas} pendientes</Link>]]
              : []) as [string, ReactNode][]),
            ["Avisos sin leer", <Link key="a" href="/avisos" className={clasesBoton.enlace}>{resumen.avisos_sin_leer}</Link>],
          ]}
        />
      </Tarjeta>
    </>
  );
}
