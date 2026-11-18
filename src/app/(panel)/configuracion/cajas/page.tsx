/**
 * Tipos de caja y qué frutas los usan. Sin una caja permitida para la fruta no se pueden crear
 * preboletas. Las cajas no se borran: se desactivan; cambiar los kg no afecta preboletas creadas.
 */
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { BotonAccion, FormAccion } from "@/components/formularios";
import { Aviso, Campo, Chip, clasesCampo, Encabezado, Tabla, Tarjeta, Vacio } from "@/components/ui";
import * as api from "@/lib/api";
import { numero } from "@/lib/formato";
import { esAdmin } from "@/lib/permisos";
import { obtenerSesion } from "@/lib/sesion-servidor";

import { cambiarActivoCaja, crearCaja, permitirFruta, quitarFruta } from "../acciones";

export const metadata: Metadata = { title: "Cajas por fruta" };

export default async function Cajas() {
  const { perfil } = await obtenerSesion();
  if (!esAdmin(perfil)) redirect("/");
  const [cajas, frutas] = await Promise.all([api.tiposCaja({ incluir_inactivas: true }), api.cargarSeguro(() => api.frutas())]);

  return (
    <>
      <Encabezado
        titulo="Cajas por fruta"
        volver={{ href: "/configuracion", texto: "Configuración" }}
        descripcion="Al crear una preboleta solo se ofrecen las cajas permitidas para su fruta. La preboleta guarda los kg por caja del momento."
      />
      {frutas.datos === null ? <Aviso tono="alerta">No se pudo consultar las frutas en D365: {frutas.error}</Aviso> : null}
      <Tarjeta titulo="Cajas">
        {cajas.length ? (
          <Tabla columnas={["Caja", "Kg por caja", "Estado", "Frutas permitidas", "Permitir otra fruta"]} minimo={900}>
            {cajas.map((c) => {
              const disponibles = (frutas.datos ?? []).filter((f) => !c.frutas.some((x) => x.codigo === f.codigo));
              return (
                <tr key={c.id} className={c.activo ? "" : "opacity-70"}>
                  <td>{c.nombre}</td>
                  <td className="numeros">{numero(c.kg_por_caja)} kg</td>
                  <td>
                    <span className="grid justify-items-start gap-1">
                      {c.activo ? <Chip tono="ok">Activa</Chip> : <Chip>Inactiva</Chip>}
                      <BotonAccion
                        accion={cambiarActivoCaja.bind(null, c.id, !c.activo)}
                        texto={c.activo ? "Desactivar" : "Activar"}
                        confirmar={c.activo ? `¿Desactivar ${c.nombre}? Ya no se ofrecerá en preboletas nuevas.` : undefined}
                      />
                    </span>
                  </td>
                  <td>
                    {c.frutas.length ? (
                      <span className="flex flex-wrap gap-1.5">
                        {c.frutas.map((f) => (
                          <span key={f.codigo} className="inline-flex items-center gap-1 rounded border border-linea px-1.5 py-0.5 text-[12.5px]">
                            {f.nombre}
                            <BotonAccion
                              accion={quitarFruta.bind(null, c.id, f.codigo)}
                              texto="×"
                              tipo="enlace"
                              confirmar={`¿Ya no permitir ${c.nombre} para ${f.nombre}?`}
                            />
                          </span>
                        ))}
                      </span>
                    ) : (
                      <span className="text-tenue">Ninguna</span>
                    )}
                  </td>
                  <td>
                    {disponibles.length ? (
                      <FormAccion accion={permitirFruta.bind(null, c.id)} boton="Permitir" tipoBoton="secundario" className="flex flex-wrap items-center gap-1.5">
                        <select name="producto_codigo" required defaultValue="" aria-label="Fruta" className={`${clasesCampo} w-auto`}>
                          <option value="" disabled>
                            Fruta…
                          </option>
                          {disponibles.map((f) => (
                            <option key={f.codigo} value={f.codigo}>
                              {f.nombre}
                            </option>
                          ))}
                        </select>
                      </FormAccion>
                    ) : (
                      <span className="text-tenue">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </Tabla>
        ) : (
          <Vacio>No hay cajas.</Vacio>
        )}
      </Tarjeta>
      <Tarjeta titulo="Nueva caja">
        <FormAccion accion={crearCaja} boton="Agregar caja" limpiar className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] items-end gap-2.5">
          <Campo etiqueta="Nombre">
            <input name="nombre" required maxLength={50} placeholder="Caja grande" className={clasesCampo} />
          </Campo>
          <Campo etiqueta="Kg por caja">
            <input name="kg_por_caja" type="number" min="0.01" step="0.01" required className={clasesCampo} />
          </Campo>
          <Campo etiqueta="Orden en las listas">
            <input name="orden" type="number" step={1} defaultValue={0} className={clasesCampo} />
          </Campo>
        </FormAccion>
      </Tarjeta>
    </>
  );
}
