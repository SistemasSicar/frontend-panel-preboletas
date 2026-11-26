/**
 * Paso 1 del login: arma la URL de Microsoft (PKCE + state + nonce), guarda esos datos
 * cifrados en una cookie httpOnly y manda el navegador a Microsoft.
 */
import { NextResponse } from "next/server";

import { configuracion } from "@/lib/config";
import { ErrorLogin, iniciar } from "@/lib/entra";
import { cifrarDato, COOKIE_FLUJO, opcionesCookie } from "@/lib/sesion";

// Minutos que la persona tiene para completar el login en Microsoft.
const VIDA_FLUJO_SEGUNDOS = 10 * 60;

export async function GET(): Promise<NextResponse> {
  const cfg = configuracion();
  try {
    const { url, flujo } = await iniciar();
    const respuesta = NextResponse.redirect(url);
    respuesta.cookies.set(
      COOKIE_FLUJO,
      await cifrarDato(flujo, cfg.secreto),
      opcionesCookie(cfg.cookiesSeguras, VIDA_FLUJO_SEGUNDOS),
    );
    return respuesta;
  } catch (error) {
    const codigo = error instanceof ErrorLogin ? error.codigo : "error_login";
    // Con APP_URL y no con request.url: detrás del proxy inverso (Apache) request.url trae el host interno.
    return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(codigo)}`, cfg.appUrl));
  }
}
