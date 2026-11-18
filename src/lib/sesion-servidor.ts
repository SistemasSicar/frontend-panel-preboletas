/**
 * Lectura de la sesión desde Server Components y Server Actions.
 * (La renovación del token la hace proxy.ts antes de cada página.)
 */
import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { configuracion } from "./config";
import { leerSesion, type Sesion } from "./sesion";

/** Sesión actual o redirige a /login si no hay. */
export async function obtenerSesion(): Promise<Sesion> {
  const sesion = await leerSesion(await cookies(), configuracion().secreto);
  if (!sesion) redirect("/login");
  return sesion;
}
