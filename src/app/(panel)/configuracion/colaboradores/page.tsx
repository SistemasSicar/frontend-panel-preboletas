import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { CasillaAccion } from "@/components/formularios";
import { Aviso, clasesBoton, clasesCampo, Encabezado, Tabla, Tarjeta, Vacio } from "@/components/ui";
import * as api from "@/lib/api";
import { esAdmin } from "@/lib/permisos";
import { obtenerSesion } from "@/lib/sesion-servidor";

import { cambiarCanal, cambiarPermiso } from "../acciones";

export const metadata: Metadata = { title: "Colaboradores" };

const PERMISOS = [
  ["autorizar_precios", "Autorizar precios"],
  ["precios_diarios", "Precios diarios"],
] as const;

export default async function Colaboradores({ searchParams }: { searchParams: Promise<{ buscar?: string }> }) {
  const { perfil } = await obtenerSesion();
  if (!esAdmin(perfil)) redirect("/");
  const buscar = (await searchParams).buscar?.trim() || undefined;
  const [r, unidades] = await Promise.all([api.cargarSeguro(() => api.colaboradoresAdmin(buscar)), api.unidades()]);

  return (
    <>
      <Encabezado
        titulo="Colaboradores"
        volver={{ href: "/configuracion", texto: "Configuración" }}
        descripcion="El rol viene de Azure. Aquí defines sus canales de aviso y sus permisos por unidad."
      />
      <Tarjeta>
        <form method="get" className="flex flex-wrap items-center gap-2">
          <input name="buscar" defaultValue={buscar ?? ""} placeholder="Nombre o correo" aria-label="Buscar por nombre" className={`${clasesCampo} max-w-[320px]`} />
          <button type="submit" className={clasesBoton.secundario}>
            Buscar
          </button>
        </form>
        {r.datos === null ? (
          <Aviso>{r.error}</Aviso>
        ) : r.datos.length ? (
          <Tabla
            columnas={[
              "Colaborador",
              "Rol (Azure)",
              "Unidad",
              "Correo",
              "Push",
              "Teléfonos",
              ...PERMISOS.flatMap(([, nombre]) => unidades.map((u) => `${nombre} · ${u.nombre}`)),
            ]}
            minimo={1400}
          >
            {r.datos.map((c) => {
              const admin = c.roles.includes("Admin");
              const canales = { correo: c.canales.includes("correo"), push: c.canales.includes("push") };
              return (
                <tr key={c.id}>
                  <td>
                    {c.nombre}
                    <div className="text-xs text-tenue">{c.correo}</div>
                  </td>
                  <td>{c.roles.join(", ")}</td>
                  <td>{c.unidad}</td>
                  <td>
                    <CasillaAccion marcada={canales.correo} etiqueta={`Correo de ${c.nombre}`} accion={cambiarCanal.bind(null, c.id, "correo", canales)} />
                  </td>
                  <td>
                    <CasillaAccion marcada={canales.push} etiqueta={`Push de ${c.nombre}`} accion={cambiarCanal.bind(null, c.id, "push", canales)} />
                  </td>
                  <td className="numeros">{c.dispositivos_activos} activos</td>
                  {PERMISOS.flatMap(([permiso, nombre]) =>
                    unidades.map((u) => (
                      <td key={`${permiso}-${u.id}`}>
                        {admin ? (
                          <span className="text-xs text-tenue">Todas (Admin)</span>
                        ) : (
                          <CasillaAccion
                            marcada={c.permisos.some((p) => p.permiso === permiso && p.unidad_negocio_id === u.id)}
                            etiqueta={`${nombre} en ${u.nombre} para ${c.nombre}`}
                            accion={cambiarPermiso.bind(null, c.id, permiso, u.id)}
                          />
                        )}
                      </td>
                    )),
                  )}
                </tr>
              );
            })}
          </Tabla>
        ) : (
          <Vacio>Nadie coincide con esa búsqueda.</Vacio>
        )}
      </Tarjeta>
    </>
  );
}
