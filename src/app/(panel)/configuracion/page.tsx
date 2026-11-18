import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { FormImplementacion } from "@/components/FormImplementacion";
import { Chip, clasesBoton, Encabezado, Tabla, Tarjeta, Vacio } from "@/components/ui";
import * as api from "@/lib/api";
import { aDatetimeLocal } from "@/lib/formato";
import { esAdmin, unidadesConPermiso } from "@/lib/permisos";
import { obtenerSesion } from "@/lib/sesion-servidor";

import { guardarImplementacion } from "./acciones";

export const metadata: Metadata = { title: "Configuración" };

export default async function Configuracion() {
  const { perfil } = await obtenerSesion();
  const admin = esAdmin(perfil);
  const conPermiso = unidadesConPermiso(perfil, "precios_diarios");
  if (!admin && !conPermiso.length) redirect("/");
  const unidades = (await api.unidades()).filter((u) => admin || conPermiso.includes(u.id));

  return (
    <>
      <Encabezado
        titulo="Configuración"
        descripcion={
          admin
            ? "Selecciona una unidad para definir el tipo de pago, el precio de hoy y la tolerancia de cada fruta. Sin fecha de implementación, la unidad no opera: sus boletas no se ligan ni generan incidencias."
            : "Tienes el permiso de precios diarios en estas unidades. Selecciona una para definir el tipo de pago y el precio de hoy de cada fruta."
        }
        acciones={
          admin ? (
            <>
              <Link href="/configuracion/colaboradores" className={clasesBoton.secundario}>
                Colaboradores
              </Link>
              <Link href="/configuracion/cajas" className={clasesBoton.secundario}>
                Cajas por fruta
              </Link>
            </>
          ) : undefined
        }
      />
      <Tarjeta titulo="Unidades">
        {unidades.length ? (
          <Tabla columnas={["Unidad", ...(admin ? ["Opera desde (hora de México)"] : []), "Estado"]} minimo={admin ? 640 : 360}>
            {unidades.map((u) => (
              <tr key={u.id}>
                <td>
                  <Link href={`/configuracion/unidades/${u.id}`} className={clasesBoton.enlace}>
                    {u.nombre}
                  </Link>
                </td>
                {admin ? (
                  <td>
                    <FormImplementacion valor={aDatetimeLocal(u.inicio_operacion_at)} opera={u.opera} accion={guardarImplementacion.bind(null, u.id)} />
                  </td>
                ) : null}
                <td>{u.opera ? <Chip tono="ok">Opera</Chip> : <Chip>Sin operar</Chip>}</td>
              </tr>
            ))}
          </Tabla>
        ) : (
          <Vacio>Sin unidades.</Vacio>
        )}
      </Tarjeta>
    </>
  );
}
