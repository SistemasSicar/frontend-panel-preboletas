/**
 * Cerrar sesión: borra la sesión del panel y cierra también la de Microsoft
 * (Microsoft regresa a /login del panel; esa URL debe estar registrada en Azure).
 */
import { NextResponse, type NextRequest } from "next/server";

import { configuracion } from "@/lib/config";
import { urlCierre } from "@/lib/entra";
import { borrarSesion, nombresSesion } from "@/lib/sesion";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const cfg = configuracion();
  // Solo se acepta desde el propio panel (protección CSRF básica). El origen permitido es el de
  // APP_URL, con todo y puerto (PanelCore se publica en la misma IP con otro puerto). Sin Origin,
  // solo si el navegador dice que viene del mismo origen.
  const origen = request.headers.get("origin");
  const permitido = origen
    ? origen === new URL(cfg.appUrl).origin
    : request.headers.get("sec-fetch-site") === "same-origin";
  if (!permitido) {
    return new NextResponse("Origen no permitido", { status: 403 });
  }
  let destino = new URL("/login", cfg.appUrl).toString();
  try {
    destino = await urlCierre();
  } catch {
    // Si Microsoft no responde, al menos se cierra la sesión local.
  }
  const respuesta = NextResponse.redirect(destino, { status: 303 });
  borrarSesion(respuesta.cookies, nombresSesion(request.cookies));
  return respuesta;
}
