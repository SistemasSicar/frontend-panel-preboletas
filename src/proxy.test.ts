import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AHORA, APP_URL, cookieDeSesion, cookiesBorradas, entornoDePrueba, sesionDePrueba } from "./pruebas/apoyo";

const renovar = vi.fn();
vi.mock("@/lib/entra", () => ({
  ErrorLogin: class ErrorLogin extends Error {
    constructor(
      public readonly codigo: string,
      mensaje: string,
      public readonly estado: number,
    ) {
      super(mensaje);
    }
  },
  renovar: (...args: unknown[]) => renovar(...args),
}));

const { proxy } = await import("./proxy");

async function peticion(sesion = sesionDePrueba(), encabezados: Record<string, string> = {}): Promise<NextRequest> {
  return new NextRequest(`${APP_URL}/preboletas/1`, { headers: { cookie: await cookieDeSesion(sesion), ...encabezados } });
}

beforeEach(() => {
  entornoDePrueba();
  renovar.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("proxy y precargas (F1)", () => {
  const precarga = { "sec-purpose": "prefetch;prerender" };

  it("precarga con el token vigente (dentro del margen): pasa sin renovar", async () => {
    vi.useFakeTimers({ now: (AHORA + 3600 - 60) * 1000 }); // le queda 1 min: normalmente renovaría
    const r = await proxy(await peticion(sesionDePrueba(), precarga));
    expect(r.headers.get("x-middleware-next")).toBe("1");
    expect(renovar).not.toHaveBeenCalled();
  });

  it("precarga con el token vencido: 204 sin renderizar, sin renovar y sin tocar la sesión", async () => {
    vi.useFakeTimers({ now: (AHORA + 3600 + 5) * 1000 });
    const precargas: Record<string, string>[] = [precarga, { "next-router-prefetch": "1" }, { purpose: "prefetch" }];
    for (const encabezados of precargas) {
      const r = await proxy(await peticion(sesionDePrueba(), encabezados));
      expect(r.status).toBe(204);
      expect(cookiesBorradas(r)).toEqual([]);
    }
    expect(renovar).not.toHaveBeenCalled();
  });

  it("una visita real con el token vencido sí renueva", async () => {
    vi.useFakeTimers({ now: (AHORA + 3600 + 5) * 1000 });
    renovar.mockResolvedValue(sesionDePrueba({ expira: AHORA + 7200 }));
    const r = await proxy(await peticion());
    expect(renovar).toHaveBeenCalledOnce();
    expect(r.headers.getSetCookie().some((c) => c.startsWith("pb_sesion.0="))).toBe(true);
  });
});
