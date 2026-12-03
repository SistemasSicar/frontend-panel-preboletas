import { beforeEach, describe, expect, it, vi } from "vitest";

/** Server Action de "Editar preboleta": qué manda a la API y cómo devuelve sus errores. */
const editar = vi.fn<(id: number, datos: unknown) => Promise<unknown>>();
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
  return { ErrorApi, editarPreboleta: (id: number, datos: unknown) => editar(id, datos) };
});

const { ErrorApi } = await import("@/lib/api");
const { editarPreboleta } = await import("./app/(panel)/preboletas/acciones");

function formulario(campos: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  return f;
}

beforeEach(() => {
  editar.mockReset();
  revalidar.mockReset();
});

describe("editar preboleta", () => {
  it("manda cantidad, tipo, caja y fecha, y revalida el detalle", async () => {
    editar.mockResolvedValue({ ok: true });
    const r = await editarPreboleta(
      12,
      formulario({ tipo_negociacion: "kilos", cantidad: "1800", tipo_caja_id: "3", fecha_llegada: "2026-12-05" }),
    );
    expect(r).toEqual({ ok: "Preboleta actualizada." });
    expect(editar).toHaveBeenCalledWith(12, {
      tipo_negociacion: "kilos",
      cantidad: "1800",
      tipo_caja_id: 3,
      fecha_llegada: "2026-12-05",
    });
    expect(revalidar).toHaveBeenCalledWith("/preboletas/12");
  });

  it("muestra el mensaje de la API (409 con cargas, fecha pasada…)", async () => {
    editar.mockRejectedValue(new ErrorApi("preboleta_con_cargas", "La preboleta ya tiene cargas: ya no se puede editar.", 409));
    const r = await editarPreboleta(12, formulario({ tipo_negociacion: "cajas", cantidad: "100" }));
    expect(r.error).toBe("La preboleta ya tiene cargas: ya no se puede editar.");
    expect(revalidar).not.toHaveBeenCalled();
  });

  it("no llama a la API con un id o un tipo alterados", async () => {
    expect((await editarPreboleta(0, formulario({ tipo_negociacion: "kilos" }))).error).toBeTruthy();
    expect((await editarPreboleta(12, formulario({ tipo_negociacion: "toneladas" }))).error).toBeTruthy();
    expect(editar).not.toHaveBeenCalled();
  });
});
