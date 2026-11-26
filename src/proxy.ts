/**
 * Se ejecuta antes de cada página del panel:
 *   1. Sin sesión, sin un rol de Preboletas o pasadas 12 h desde el inicio de sesión → /login.
 *   2. Si al access_token le quedan menos de 5 minutos → lo renueva directo con Microsoft
 *      (refresh_token), vuelve a pedir el perfil a la API (GET /yo) y guarda la sesión nueva.
 *      Así las páginas siempre llaman a la API con un token vigente y con roles al día.
 *   3. Si la renovación falla porque ya no tiene acceso (quitado en Azure, sin rol,
 *      desvinculado) → borra la sesión y manda a /login con el motivo.
 * La página pública del QR (/qr/...) no pide sesión.
 */
import { NextResponse, type NextRequest } from "next/server";

import { configuracion } from "@/lib/config";
import { ErrorLogin, renovar } from "@/lib/entra";
import {
  borrarSesion,
  cifrarDato,
  escribirTrozos,
  leerSesion,
  motivoRechazo,
  nombresSesion,
  segundosDeVida,
  segundosRestantes,
  tieneRolPreboletas,
  trocear,
} from "@/lib/sesion";

const MARGEN_RENOVACION = 5 * 60;

function aLogin(request: NextRequest, codigo?: string): NextResponse {
  // Con APP_URL y no con request.url: detrás del proxy inverso (Apache) request.url trae el host interno.
  const url = new URL("/login", configuracion().appUrl);
  if (codigo) url.searchParams.set("error", codigo);
  const respuesta = NextResponse.redirect(url);
  borrarSesion(respuesta.cookies, nombresSesion(request.cookies));
  return respuesta;
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const cfg = configuracion();
  const sesion = await leerSesion(request.cookies, cfg.secreto);
  if (!sesion) return aLogin(request);
  // Rol de Preboletas y vida máxima (12 h desde el inicio de sesión, aunque el token se haya renovado).
  const motivo = motivoRechazo(sesion);
  if (motivo) return aLogin(request, motivo);
  if (segundosRestantes(sesion) > MARGEN_RENOVACION) return NextResponse.next();

  try {
    const nueva = await renovar(sesion);
    if (!tieneRolPreboletas(nueva.perfil)) return aLogin(request, "rol_insuficiente");
    const existentes = nombresSesion(request.cookies);
    const trozos = trocear(await cifrarDato(nueva, cfg.secreto));
    // Las cookies duran solo lo que le falta a la sesión, no 12 h nuevas.
    const vida = segundosDeVida(nueva);
    // La página que se está pidiendo debe ver ya la sesión nueva (cookies de la petición)...
    const cookiesPeticion = {
      get: (n: string) => request.cookies.get(n),
      getAll: () => request.cookies.getAll(),
      set: (n: string, v: string) => request.cookies.set(n, v),
      delete: (n: string) => request.cookies.delete(n),
    };
    escribirTrozos(cookiesPeticion, trozos, cfg.cookiesSeguras, existentes, vida);
    const respuesta = NextResponse.next({ request: { headers: request.headers } });
    // ...y el navegador debe guardarla (cookies de la respuesta).
    escribirTrozos(respuesta.cookies, trozos, cfg.cookiesSeguras, existentes, vida);
    return respuesta;
  } catch (error) {
    if (error instanceof ErrorLogin && error.estado >= 500 && segundosRestantes(sesion) > 0) {
      // Microsoft o la API no responden pero el token aún sirve: se sigue y se reintenta en la siguiente página.
      return NextResponse.next();
    }
    return aLogin(request, error instanceof ErrorLogin ? error.codigo : "sesion_expirada");
  }
}

export const config = {
  // Todo menos el login, las rutas de autenticación, la página pública del QR y los archivos estáticos.
  matcher: ["/((?!login|qr/|api/auth|_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
