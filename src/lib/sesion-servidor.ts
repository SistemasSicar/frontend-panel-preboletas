/**
 * Lectura de la sesión desde Server Components y Server Actions.
 * (La renovación del token la hace proxy.ts antes de cada página.)
 */
import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { configuracion } from "./config";
import { leerSesion, motivoRechazo, type Sesion } from "./sesion";

/** Sesión actual o redirige a /login si no hay, si no tiene un rol de Preboletas o si pasó la vida máxima. */
export async function obtenerSesion(): Promise<Sesion> {
  const sesion = await leerSesion(await cookies(), configuracion().secreto);
  if (!sesion) redirect("/login");
  // La misma revisión que proxy.ts, por si alguna ruta (o Server Action) no pasa por él.
  // Un Server Component no puede borrar cookies: /api/auth/limpiar borra la sesión y manda a /login.
  const motivo = motivoRechazo(sesion);
  if (motivo) redirect(`/api/auth/limpiar?error=${motivo}`);
  return sesion;
}
