import { redirect } from "next/navigation";

import { FormNuevaPreboleta } from "@/components/FormNuevaPreboleta";
import { Aviso, Encabezado, Tarjeta } from "@/components/ui";
import * as api from "@/lib/api";
import { hoyMexico } from "@/lib/formato";
import { esAdmin, fechaMinimaLlegada, puedeCrearPreboleta } from "@/lib/permisos";
import { obtenerSesion } from "@/lib/sesion-servidor";

/**
 * Captura de una preboleta. Se usa como página completa (/preboletas/nueva) y dentro del modal que
 * se abre desde Inicio (@modal/(.)preboletas/nueva); en el modal el título lo pone el propio modal.
 */
export async function ContenidoNuevaPreboleta({ enModal = false }: { enModal?: boolean }) {
  const { perfil } = await obtenerSesion();
  if (!puedeCrearPreboleta(perfil)) redirect("/");
  const admin = esAdmin(perfil);
  const hoy = hoyMexico();
  const [unidades, frutas, cajas, tiposPago, compradores, admins] = await Promise.all([
    api.unidades(),
    api.cargarSeguro(() => api.frutas()),
    api.tiposCaja(),
    api.tiposPago(),
    admin ? api.colaboradores({ rol: "Comprador" }) : Promise.resolve([]),
    admin ? api.colaboradores({ rol: "Admin" }) : Promise.resolve([]),
  ]);
  // El Admin puede crear para un comprador o para otro Admin (sin repetir a nadie ni a sí mismo).
  const elegibles = [...compradores, ...admins].filter(
    (c, i, todos) => c.id !== perfil.colaborador_id && todos.findIndex((x) => x.id === c.id) === i,
  );

  return (
    <>
      {enModal ? null : <Encabezado titulo="Nueva preboleta" volver={{ href: "/", texto: "Inicio" }} />}
      <Tarjeta>
        {frutas.datos === null ? (
          <Aviso>No se pudo consultar las frutas en D365: {frutas.error}</Aviso>
        ) : (
          <FormNuevaPreboleta
            unidades={unidades}
            frutas={frutas.datos}
            cajas={cajas}
            tiposPago={tiposPago}
            compradores={elegibles}
            hoy={hoy}
            fechaMinima={fechaMinimaLlegada(perfil, hoy)}
          />
        )}
      </Tarjeta>
    </>
  );
}
