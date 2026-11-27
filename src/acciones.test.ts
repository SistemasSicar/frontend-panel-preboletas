import { redirect } from "next/navigation";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { entornoDePrueba } from "./pruebas/apoyo";

/** El error real que lanza redirect() de Next (NEXT_REDIRECT), como el de salirDeSesion tras un 401. */
function errorDeRedireccion(): unknown {
  try {
    redirect("/login?error=token_expirado");
  } catch (error) {
    return error;
  }
}

const falla = vi.fn<() => unknown>();
vi.mock("server-only", () => ({}));
vi.mock("@/lib/api", () => {
  class ErrorApi extends Error {}
  const lanzar = async () => {
    throw falla();
  };
  return { ErrorApi, ticketWs: lanzar, proveedores: lanzar, precioDia: lanzar };
});

const { buscarProveedores, consultarPrecioDia, obtenerTicketWs } = await import("./app/(panel)/acciones-generales");

beforeEach(entornoDePrueba);
afterEach(() => vi.unstubAllEnvs());

describe("acciones con valor de respaldo (F3)", () => {
  const acciones = {
    obtenerTicketWs: () => obtenerTicketWs(),
    buscarProveedores: () => buscarProveedores("limon"),
    consultarPrecioDia: () => consultarPrecioDia(14, "01", "2026-11-27"),
  };

  it.each(Object.entries(acciones))("%s deja pasar el redirect de Next", async (_, accion) => {
    const redireccion = errorDeRedireccion();
    falla.mockReturnValue(redireccion);
    await expect(accion()).rejects.toBe(redireccion);
  });

  it("con otro error devuelven su valor de respaldo", async () => {
    falla.mockReturnValue(new Error("sin red"));
    expect(await obtenerTicketWs()).toBeNull();
    expect(await consultarPrecioDia(14, "01", "2026-11-27")).toBeNull();
    expect(await buscarProveedores("limon")).toEqual({ lista: [], error: "No se pudo buscar." });
  });
});
