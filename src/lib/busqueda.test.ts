import { describe, expect, it } from "vitest";

import { textoBusquedaPreboleta } from "./busqueda";

describe("textoBusquedaPreboleta", () => {
  it("no busca con menos de 2 letras", () => {
    expect(textoBusquedaPreboleta("")).toBeNull();
    expect(textoBusquedaPreboleta("   ")).toBeNull();
    expect(textoBusquedaPreboleta("a")).toBeNull();
    expect(textoBusquedaPreboleta(" P ")).toBeNull();
  });

  it("un número de folio vale desde 1 dígito", () => {
    expect(textoBusquedaPreboleta("7")).toBe("7");
    expect(textoBusquedaPreboleta(" 0123 ")).toBe("0123");
  });

  it("folio con prefijo, nombre o cuenta: sin espacios a los lados", () => {
    expect(textoBusquedaPreboleta(" PB-0123 ")).toBe("PB-0123");
    expect(textoBusquedaPreboleta("golfo")).toBe("golfo");
    expect(textoBusquedaPreboleta("MP25")).toBe("MP25");
  });

  it("corta a 100 caracteres (lo que acepta la API)", () => {
    expect(textoBusquedaPreboleta("x".repeat(150))).toHaveLength(100);
  });
});
