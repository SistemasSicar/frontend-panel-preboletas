import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "./app/api/auth/limpiar/route";
import { APP_URL, cookieDeSesion, cookiesBorradas, entornoDePrueba, sesionDePrueba } from "./pruebas/apoyo";

async function limpiar(encabezados: Record<string, string>, query = "?error=token_expirado"): Promise<Response> {
  const cookie = await cookieDeSesion(sesionDePrueba());
  return GET(new NextRequest(`${APP_URL}/api/auth/limpiar${query}`, { headers: { cookie, ...encabezados } }));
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

  it("una navegación del mismo origen sí la cierra y manda a /login con el motivo", async () => {
    const r = await limpiar({ "sec-fetch-site": "same-origin" });
    expect(r.status).toBe(307);
    expect(r.headers.get("location")).toBe(`${APP_URL}/login?error=token_expirado`);
    expect(cookiesBorradas(r)).toEqual(["pb_sesion.0"]);
  });
});
