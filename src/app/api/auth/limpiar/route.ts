/**
 * Borra la sesión del panel y manda a /login con el motivo. Lo usan obtenerSesion() (sesión sin rol o
 * pasada la vida máxima) y api.ts (la API rechazó el token con 401), porque un Server Component no
 * puede borrar cookies. La sesión de Microsoft no se toca.
 */
import { NextResponse, type NextRequest } from "next/server";

import { configuracion } from "@/lib/config";
import { borrarSesion, nombresSesion } from "@/lib/sesion";

export function GET(request: NextRequest): NextResponse {
  const cfg = configuracion();
  const url = new URL("/login", cfg.appUrl);
  const codigo = request.nextUrl.searchParams.get("error");
  if (codigo) url.searchParams.set("error", codigo);
  const respuesta = NextResponse.redirect(url);
  // Un enlace desde otro sitio no puede cerrar la sesión de nadie.
  if (request.headers.get("sec-fetch-site") !== "cross-site") {
    borrarSesion(respuesta.cookies, nombresSesion(request.cookies));
  }
  return respuesta;
}
