/**
 * Lectura de la sesión desde Server Components y Server Actions, y salida cuando ya no sirve.
 * (La renovación del token la hace proxy.ts antes de cada página.)
 */
import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { configuracion } from "./config";
import { firmarPrueba, huellaSesion } from "./prueba-limpiar";
import { borrarSesion, leerSesion, motivoRechazo, type Sesion } from "./sesion";

/** Sesión actual o redirige a /login si no hay, si no tiene un rol de Preboletas o si pasó la vida máxima. */
export async function obtenerSesion(): Promise<Sesion> {
  const sesion = await leerSesion(await cookies(), configuracion().secreto);
  if (!sesion) redirect("/login");
  // La misma revisión que proxy.ts, por si alguna ruta (o Server Action) no pasa por él.
  const motivo = motivoRechazo(sesion);
  if (motivo) await salirDeSesion(motivo);
  return sesion;
}

/**
 * La sesión ya no sirve (la API respondió 401, sin rol o pasadas 12 h): se borra y se va a /login con el motivo.
 * - Server Action o route handler: pueden escribir cookies, así que se borran aquí mismo y se redirige a /login.
 *   No se manda a /api/auth/limpiar: en una Server Action, Next sigue esa redirección en el servidor y el
 *   navegador nunca recibiría el borrado (F2).
 * - Server Component: no puede escribir cookies (cookies().delete lanza); se manda a /api/auth/limpiar,
 *   que las borra en la navegación del navegador. La URL lleva una prueba firmada para esta sesión (F5): sin
 *   ella, una navegación que empezó en otro sitio (Teams, correo) llegaría cross-site y no se borraría nada.
 */
export async function salirDeSesion(codigo: string): Promise<never> {
  const almacen = await cookies();
  let borrada = false;
  try {
    borrarSesion(almacen);
    borrada = true;
  } catch {
    // Server Component: cookies de solo lectura.
  }
  const error = encodeURIComponent(codigo);
  if (borrada) redirect(`/login?error=${error}`);
  const huella = huellaSesion(almacen);
  const prueba = huella ? `&prueba=${encodeURIComponent(firmarPrueba(codigo, huella, configuracion().secreto))}` : "";
  redirect(`/api/auth/limpiar?error=${error}${prueba}`);
}
