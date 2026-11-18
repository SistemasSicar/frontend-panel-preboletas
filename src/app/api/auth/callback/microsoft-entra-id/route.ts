/**
 * Paso 2 del login: Microsoft regresa aquí con ?code=...&state=... (o ?error=...).
 * Se cambia el code por tokens directo con Microsoft y la API de Preboletas (GET /yo) confirma
 * que la cuenta es un colaborador con rol de Preboletas y la vincula.
 */
import { NextResponse, type NextRequest } from "next/server";

import { configuracion } from "@/lib/config";
import { completar, ErrorLogin, type Flujo } from "@/lib/entra";
import { COOKIE_FLUJO, descifrarDato, guardarSesion } from "@/lib/sesion";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const cfg = configuracion();
  const aLogin = (codigo: string) => {
    const r = NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(codigo)}`, cfg.appUrl));
    r.cookies.delete(COOKIE_FLUJO);
    return r;
  };

  const cifrado = request.cookies.get(COOKIE_FLUJO)?.value;
  const flujo = cifrado ? await descifrarDato<Flujo>(cifrado, cfg.secreto) : null;
  if (!flujo) return aLogin("flujo_invalido");

  try {
    const sesion = await completar(request.nextUrl.searchParams, flujo);
    const respuesta = NextResponse.redirect(new URL("/", cfg.appUrl));
    await guardarSesion(respuesta.cookies, sesion, cfg.secreto, cfg.cookiesSeguras);
    respuesta.cookies.delete(COOKIE_FLUJO);
    return respuesta;
  } catch (error) {
    return aLogin(error instanceof ErrorLogin ? error.codigo : "error_login");
  }
}
