/**
 * Paso 2 del login: Microsoft regresa aquí con ?code=...&state=... (o ?error=...).
 * Se cambia el code por tokens directo con Microsoft y la API de Preboletas (GET /yo) confirma
 * que la cuenta es un colaborador con rol de Preboletas y la vincula.
 */
import { NextResponse, type NextRequest } from "next/server";

import { configuracion } from "@/lib/config";
import { completar, ErrorLogin, type Flujo } from "@/lib/entra";
import {
  borrarSesion,
  COOKIE_FLUJO,
  descifrarDato,
  guardarSesion,
  nombresSesion,
  SesionVencida,
  tieneRolPreboletas,
} from "@/lib/sesion";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const cfg = configuracion();
  const aLogin = (codigo: string) => {
    const r = NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(codigo)}`, cfg.appUrl));
    r.cookies.delete(COOKIE_FLUJO);
    // Un login fallido (sin rol, flujo inválido, error de Microsoft o de la API) también cierra la sesión que
    // hubiera en el navegador: en una PC compartida, la de otra persona no debe sobrevivir (F7).
    borrarSesion(r.cookies, nombresSesion(request.cookies));
    return r;
  };

  const cifrado = request.cookies.get(COOKIE_FLUJO)?.value;
  const flujo = cifrado ? await descifrarDato<Flujo>(cifrado, cfg.secreto) : null;
  if (!flujo) return aLogin("flujo_invalido");

  try {
    const sesion = await completar(request.nextUrl.searchParams, flujo);
    if (!tieneRolPreboletas(sesion.perfil)) return aLogin("rol_insuficiente");
    const respuesta = NextResponse.redirect(new URL("/", cfg.appUrl));
    // Los trozos que ya tiene el navegador (de una sesión anterior) se leen de la PETICIÓN: la respuesta
    // no los conoce, y si la sesión nueva ocupa menos trozos, uno viejo la dejaría ilegible.
    await guardarSesion(respuesta.cookies, sesion, cfg.secreto, cfg.cookiesSeguras, nombresSesion(request.cookies));
    respuesta.cookies.delete(COOKIE_FLUJO);
    return respuesta;
  } catch (error) {
    if (error instanceof SesionVencida) return aLogin("sesion_expirada");
    return aLogin(error instanceof ErrorLogin ? error.codigo : "error_login");
  }
}
