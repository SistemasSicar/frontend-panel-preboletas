import { describe, expect, it } from "vitest";

import { aDatetimeLocal, dinero, fecha, hoyMexico, kg, mensajeError, precioTxt } from "./formato";

describe("formatos es-MX", () => {
  it("dinero y kilos", () => {
    expect(dinero(1234.5)).toBe("$1,234.50");
    expect(dinero(null)).toBe("—");
    expect(kg(1800)).toBe("1,800 kg");
  });

  it("en Precio Pactado el precio del día es un tope", () => {
    expect(precioTxt(15, "pactado")).toBe("tope $15.00/kg");
    expect(precioTxt(15, "rendimiento")).toBe("$15.00/kg");
    expect(precioTxt(null)).toBe("sin asignar");
  });

  it("fechas de negocio sin convertir de zona", () => {
    expect(fecha("2026-11-11")).toBe("11/11/2026");
    expect(fecha(null)).toBe("—");
  });

  it("hoy y la fecha de implementación se calculan en hora de México (UTC-6)", () => {
    // 2026-11-12 03:00 UTC todavía es 11 de noviembre en México.
    expect(hoyMexico(new Date("2026-11-12T03:00:00Z"))).toBe("2026-11-11");
    expect(aDatetimeLocal("2026-11-11T14:00:00Z")).toBe("2026-11-11T08:00");
    expect(aDatetimeLocal(null)).toBe("");
  });

  it("traduce códigos de sesión y deja pasar los mensajes de negocio de la API", () => {
    expect(mensajeError("sin_vinculacion")).toMatch(/colaborador/);
    expect(mensajeError("bascula_ocupada", "La báscula de Yucatán está ocupada.")).toBe("La báscula de Yucatán está ocupada.");
    expect(mensajeError(undefined)).toBe("Ocurrió un error inesperado.");
  });
});
