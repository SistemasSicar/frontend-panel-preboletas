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
  // Solo se acepta desde el propio panel (protección CSRF básica).
  const origen = request.headers.get("origin");
  if (origen && origen !== new URL(cfg.appUrl).origin) {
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
