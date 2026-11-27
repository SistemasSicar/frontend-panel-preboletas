import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "./app/api/auth/limpiar/route";
import { puedeBorrar } from "./lib/limpiar";
import { firmarPrueba, huellaSesion } from "./lib/prueba-limpiar";
import { APP_URL, cookieDeSesion, cookiesBorradas, entornoDePrueba, SECRETO, sesionDePrueba } from "./pruebas/apoyo";

async function limpiar(
  encabezados: Record<string, string>,
  query = "?error=token_expirado",
  cookie?: string,
): Promise<Response> {
  const cookies = cookie ?? (await cookieDeSesion(sesionDePrueba()));
  return GET(new NextRequest(`${APP_URL}/api/auth/limpiar${query}`, { headers: { cookie: cookies, ...encabezados } }));
}

/** La prueba que firmaría salirDeSesion para la sesión de estas cookies. */
function pruebaPara(cookie: string, codigo = "token_expirado"): string {
  const valores = new Map(cookie.split("; ").map((c) => c.split("=", 2) as [string, string]));
  const huella = huellaSesion({
    get: (n) => (valores.has(n) ? { value: valores.get(n)! } : undefined),
    getAll: () => [...valores.keys()].map((name) => ({ name })),
  });
  return encodeURIComponent(firmarPrueba(codigo, huella!, SECRETO));
}

beforeEach(entornoDePrueba);
afterEach(() => vi.unstubAllEnvs());

describe("/api/auth/limpiar", () => {
  it("una precarga nunca cierra la sesión (F1)", async () => {
    const precargas: Record<string, string>[] = [
      { "sec-purpose": "prefetch;prerender", "sec-fetch-site": "none" },
      { "next-router-prefetch": "1", "sec-fetch-site": "same-origin" },
    ];
    for (const encabezados of precargas) {
      const r = await limpiar(encabezados);
      expect(r.status).toBe(204);
      expect(cookiesBorradas(r)).toEqual([]);
    }
  });

  it("solo same-origin o none la cierran; same-site (otro puerto de la IP), cross-site o sin encabezado no (F4)", async () => {
    expect(cookiesBorradas(await limpiar({ "sec-fetch-site": "none" }))).toEqual(["pb_sesion.0"]);
    for (const sitio of ["same-site", "cross-site", null]) {
      const r = await limpiar(sitio ? { "sec-fetch-site": sitio } : {});
      expect(cookiesBorradas(r), String(sitio)).toEqual([]);
      expect(r.headers.get("location")).toBe(`${APP_URL}/login?error=token_expirado`); // igual va a /login
    }
  });

  it("con la prueba firmada para esta sesión sí la cierra aunque venga de otro sitio (F5: Teams, correo)", async () => {
    const cookie = await cookieDeSesion(sesionDePrueba());
    const query = `?error=token_expirado&prueba=${pruebaPara(cookie)}`;
    for (const sitio of ["cross-site", "same-site", null]) {
      const r = await limpiar(sitio ? { "sec-fetch-site": sitio } : {}, query, cookie);
      expect(cookiesBorradas(r), String(sitio)).toEqual(["pb_sesion.0"]);
    }
  });

  it("una prueba de otra sesión o de otro código no sirve (F5)", async () => {
    const mia = await cookieDeSesion(sesionDePrueba());
    const otra = await cookieDeSesion(sesionDePrueba({ accessToken: "token-de-otra-persona" }));
    const deOtraSesion = await limpiar({ "sec-fetch-site": "cross-site" }, `?error=token_expirado&prueba=${pruebaPara(otra)}`, mia);
    expect(cookiesBorradas(deOtraSesion)).toEqual([]);
    const deOtroCodigo = await limpiar(
      { "sec-fetch-site": "cross-site" },
      `?error=token_expirado&prueba=${pruebaPara(mia, "rol_insuficiente")}`,
      mia,
    );
    expect(cookiesBorradas(deOtroCodigo)).toEqual([]);
  });

  it("regla puedeBorrar", () => {
    expect(puedeBorrar("same-origin", false)).toBe(true);
    expect(puedeBorrar("none", false)).toBe(true);
    for (const sitio of ["same-site", "cross-site", null]) {
      expect(puedeBorrar(sitio, false)).toBe(false);
      expect(puedeBorrar(sitio, true)).toBe(true);
    }
  });

  it("una navegación del mismo origen sí la cierra y manda a /login con el motivo", async () => {
    const r = await limpiar({ "sec-fetch-site": "same-origin" });
    expect(r.status).toBe(307);
    expect(r.headers.get("location")).toBe(`${APP_URL}/login?error=token_expirado`);
    expect(cookiesBorradas(r)).toEqual(["pb_sesion.0"]);
  });
});
