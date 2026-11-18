import { describe, expect, it } from "vitest";

import {
  cajasEquivalentes,
  difiereDelDia,
  enlaceWhatsApp,
  kilosEquivalentes,
  mensajeWhatsApp,
  progreso,
  rango,
  redondear,
  tokenDeQr,
} from "./calculos";

describe("cajas y rango (mismas reglas que la API y la base)", () => {
  it("convierte kilos a cajas redondeando las mitades hacia arriba", () => {
    expect(cajasEquivalentes("kilos", 1800, 18)).toBe(100);
    expect(cajasEquivalentes("kilos", 27, 18)).toBe(2); // 1.5 → 2, como round() de PostgreSQL
    expect(cajasEquivalentes("kilos", 26.99, 18)).toBe(1);
    expect(cajasEquivalentes("cajas", 250, 20)).toBe(250);
    expect(cajasEquivalentes("kilos", 0, 18)).toBe(0);
    expect(redondear(2.5)).toBe(3);
  });

  it("calcula kilos equivalentes y el rango con la tolerancia", () => {
    expect(kilosEquivalentes(100, 18)).toBe(1800);
    expect(rango(100, 10)).toEqual({ minimo: 90, maximo: 110 });
    expect(rango(15, 10)).toEqual({ minimo: 14, maximo: 17 }); // 13.5 → 14 y 16.5 → 17
  });

  it("escala la barra al máximo + 15 % y marca el exceso", () => {
    const p = progreso(50, 90, 110);
    expect(p.excedido).toBe(false);
    expect(p.maximo).toBeCloseTo((110 / 126.5) * 100);
    expect(progreso(150, 90, 110)).toMatchObject({ excedido: true, lleno: 100 });
  });
});

describe("propuesta de precio al capturar", () => {
  const dia = { precio_kg: 15, tipo_pago_id: 1 };
  it("igual al día no crea propuesta; distinto sí", () => {
    expect(difiereDelDia(15, 1, dia)).toBe(false);
    expect(difiereDelDia(null, null, dia)).toBe(false);
    expect(difiereDelDia(16, null, dia)).toBe(true);
    expect(difiereDelDia(15, 2, dia)).toBe(true);
  });
  it("sin precio del día solo hay propuesta si se captura un precio", () => {
    expect(difiereDelDia(null, null, null)).toBe(false);
    expect(difiereDelDia(12, null, { precio_kg: null, tipo_pago_id: null })).toBe(true);
  });
});

describe("QR y WhatsApp", () => {
  it("acepta el enlace completo o solo el token", () => {
    expect(tokenDeQr("https://panel/qr/abc-123/")).toBe("abc-123");
    expect(tokenDeQr(" abc-123 ")).toBe("abc-123");
  });
  it("arma el enlace wa.me sin número", () => {
    const m = mensajeWhatsApp("PB-0001", "Yucatán", "https://x/qr/t");
    expect(m).toContain("PB-0001");
    expect(enlaceWhatsApp(m)).toMatch(/^https:\/\/wa\.me\/\?text=Hola%2C/);
  });
});
