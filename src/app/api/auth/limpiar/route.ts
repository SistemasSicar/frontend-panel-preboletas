/**
 * Borra la sesión del panel y manda a /login con el motivo. Lo usan obtenerSesion() (sesión sin rol o
 * pasada la vida máxima) y api.ts (la API rechazó el token con 401), porque un Server Component no
 * puede borrar cookies. La sesión de Microsoft no se toca.
 */
import { NextResponse, type NextRequest } from "next/server";

import { configuracion } from "@/lib/config";
import { puedeBorrar } from "@/lib/limpiar";
import { huellaSesion, pruebaValida } from "@/lib/prueba-limpiar";
import { esPrecarga } from "@/lib/precarga";
import { borrarSesion, nombresSesion } from "@/lib/sesion";

export function GET(request: NextRequest): NextResponse {
  // Una precarga (prefetch o prerender del navegador) nunca cierra la sesión: no es una visita real (F1).
  if (esPrecarga(request.headers)) return new NextResponse(null, { status: 204 });
  const cfg = configuracion();
  const url = new URL("/login", cfg.appUrl);
  const codigo = request.nextUrl.searchParams.get("error");
  if (codigo) url.searchParams.set("error", codigo);
  const respuesta = NextResponse.redirect(url);
  // Otro sitio u otro puerto de la misma IP no puede cerrar la sesión de nadie (F4), salvo con la prueba que
  // firmó el servidor para esta sesión (F5: el 401 de una navegación que empezó en Teams o en el correo).
  const pruebaOk = pruebaValida(
    request.nextUrl.searchParams.get("prueba"),
    codigo ?? "",
    huellaSesion(request.cookies),
    cfg.secreto,
  );
  if (puedeBorrar(request.headers.get("sec-fetch-site"), pruebaOk)) {
    borrarSesion(respuesta.cookies, nombresSesion(request.cookies));
  }
  return respuesta;
}
