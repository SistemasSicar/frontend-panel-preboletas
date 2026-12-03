import { beforeEach, describe, expect, it, vi } from "vitest";

/** Server Actions de Configuración → Cajas: permitir y quitar una unidad. */
const permitir = vi.fn<(caja: number, unidad: number) => Promise<unknown>>();
const quitar = vi.fn<(caja: number, unidad: number) => Promise<unknown>>();
const revalidar = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: (ruta: string) => revalidar(ruta) }));
vi.mock("@/lib/api", () => {
  class ErrorApi extends Error {
    constructor(
      public readonly codigo: string,
      mensaje: string,
      public readonly estado: number,
    ) {
      super(mensaje);
    }
  }
  return {
    ErrorApi,
    permitirUnidad: (caja: number, unidad: number) => permitir(caja, unidad),
    quitarUnidad: (caja: number, unidad: number) => quitar(caja, unidad),
  };
});

const { ErrorApi } = await import("@/lib/api");
const { permitirUnidad, quitarUnidad } = await import("./app/(panel)/configuracion/acciones");

beforeEach(() => {
  permitir.mockReset();
  quitar.mockReset();
  revalidar.mockReset();
});

describe("unidades de una caja", () => {
  it("permite la unidad elegida y revalida la pantalla", async () => {
    permitir.mockResolvedValue({ ok: true });
    const f = new FormData();
    f.set("unidad_negocio_id", "14");
    expect(await permitirUnidad(3, f)).toEqual({ ok: "Unidad permitida." });
    expect(permitir).toHaveBeenCalledWith(3, 14);
    expect(revalidar).toHaveBeenCalledWith("/configuracion/cajas");
  });

  it("sin unidad o con ids inválidos no llama a la API", async () => {
    expect(await permitirUnidad(3, new FormData())).toEqual({ error: "Elige la unidad." });
    expect((await quitarUnidad(3, -1)).error).toBeTruthy();
    expect(permitir).not.toHaveBeenCalled();
    expect(quitar).not.toHaveBeenCalled();
  });

  it("quita la unidad y muestra el mensaje de la API si falla", async () => {
    quitar.mockResolvedValueOnce({ ok: true });
    expect(await quitarUnidad(3, 1)).toEqual({ ok: "Unidad quitada." });
    quitar.mockRejectedValueOnce(new ErrorApi("no_encontrado", "Esa caja no está permitida en esa unidad.", 404));
    expect(await quitarUnidad(3, 1)).toEqual({ error: "Esa caja no está permitida en esa unidad." });
  });
});
