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
  return { ErrorApi, ticketWs: lanzar, proveedores: lanzar, precioDia: lanzar, buscarCandidatas: lanzar };
});

const { buscarPreboletasConciliacion, buscarProveedores, consultarPrecioDia, obtenerTicketWs } = await import(
  "./app/(panel)/acciones-generales"
);

beforeEach(entornoDePrueba);
afterEach(() => vi.unstubAllEnvs());

describe("acciones con valor de respaldo (F3)", () => {
  const acciones = {
    obtenerTicketWs: () => obtenerTicketWs(),
    buscarProveedores: () => buscarProveedores("limon"),
    consultarPrecioDia: () => consultarPrecioDia(14, "01", "2026-11-27"),
    buscarPreboletasConciliacion: () => buscarPreboletasConciliacion(7, "PB-0012"),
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
    expect(await buscarPreboletasConciliacion(7, "golfo")).toEqual({ lista: [], error: "No se pudo buscar." });
  });

  it("la búsqueda de conciliación no llama a la API con un id alterado", async () => {
    falla.mockClear();
    for (const id of [0, -1, 1.5, Number.NaN, "7" as unknown as number]) {
      expect(await buscarPreboletasConciliacion(id, "golfo")).toEqual({ lista: [] });
    }
    expect(falla).not.toHaveBeenCalled();
  });
});
