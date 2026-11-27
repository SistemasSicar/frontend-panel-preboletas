import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { cifrarDato } from "./lib/sesion";
import { APP_URL, cookieDeSesion, cookiesBorradas, entornoDePrueba, SECRETO, sesionDePrueba } from "./pruebas/apoyo";

const completar = vi.fn();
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
  completar: (...args: unknown[]) => completar(...args),
}));

const { GET } = await import("./app/api/auth/callback/microsoft-entra-id/route");

/** Navegador con la sesión del usuario A y el flujo de login que acaba de iniciar el usuario B. */
async function regresoDeMicrosoft(conFlujo = true): Promise<Response> {
  const sesionDeA = await cookieDeSesion(sesionDePrueba());
  const flujo = await cifrarDato({ state: "s", nonce: "n", verificador: "v" }, SECRETO);
  const cookie = conFlujo ? `${sesionDeA}; pb_flujo=${flujo}` : sesionDeA;
  return GET(new NextRequest(`${APP_URL}/api/auth/callback/microsoft-entra-id?code=c&state=s`, { headers: { cookie } }));
}

beforeEach(() => {
  entornoDePrueba();
  completar.mockReset();
});
afterEach(() => vi.unstubAllEnvs());

describe("callback de Microsoft (F7)", () => {
  it("rol_insuficiente borra la sesión de otra persona que hubiera en el navegador", async () => {
    completar.mockResolvedValue(sesionDePrueba({ perfil: { ...sesionDePrueba().perfil, roles: [] } }));
    const r = await regresoDeMicrosoft();
    expect(r.headers.get("location")).toBe(`${APP_URL}/login?error=rol_insuficiente`);
    expect(cookiesBorradas(r).sort()).toEqual(["pb_flujo", "pb_sesion.0"]);
  });

  it("los demás errores también la borran (flujo inválido y error del login)", async () => {
    expect(cookiesBorradas(await regresoDeMicrosoft(false))).toContain("pb_sesion.0");
    completar.mockRejectedValue(new Error("Microsoft no responde"));
    const r = await regresoDeMicrosoft();
    expect(r.headers.get("location")).toBe(`${APP_URL}/login?error=error_login`);
    expect(cookiesBorradas(r)).toContain("pb_sesion.0");
  });
});
