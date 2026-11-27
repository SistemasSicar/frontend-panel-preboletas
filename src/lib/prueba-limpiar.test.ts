import { describe, expect, it } from "vitest";

import { ETIQUETA_LIMPIAR, firmarPrueba, huellaSesion, pruebaValida, subllave, VIDA_PRUEBA_SEGUNDOS } from "./prueba-limpiar";

const SECRETO = "secreto-de-pruebas-de-32-caracteres-o-mas";
const AHORA = 1_800_000_000;
const HUELLA = "huella-de-la-sesion";

describe("subllave (HKDF-SHA256)", () => {
  it("no es el secreto y cambia con la etiqueta", () => {
    const llave = subllave(SECRETO);
    expect(llave).toHaveLength(32);
    expect(llave.equals(Buffer.from(SECRETO).subarray(0, 32))).toBe(false);
    expect(llave.equals(subllave(SECRETO, "otra-etiqueta"))).toBe(false);
    expect(llave.equals(subllave(SECRETO, ETIQUETA_LIMPIAR))).toBe(true);
  });
});

describe("prueba de /api/auth/limpiar (F5)", () => {
  const prueba = firmarPrueba("token_expirado", HUELLA, SECRETO, AHORA);

  it("vale para el mismo código y la misma sesión mientras no venza", () => {
    expect(pruebaValida(prueba, "token_expirado", HUELLA, SECRETO, AHORA)).toBe(true);
    expect(pruebaValida(prueba, "token_expirado", HUELLA, SECRETO, AHORA + VIDA_PRUEBA_SEGUNDOS)).toBe(true);
  });

  it("no vale vencida, de otra sesión, de otro código o con otro secreto", () => {
    expect(pruebaValida(prueba, "token_expirado", HUELLA, SECRETO, AHORA + VIDA_PRUEBA_SEGUNDOS + 1)).toBe(false);
    expect(pruebaValida(prueba, "token_expirado", "otra-huella", SECRETO, AHORA)).toBe(false);
    expect(pruebaValida(prueba, "rol_insuficiente", HUELLA, SECRETO, AHORA)).toBe(false);
    expect(pruebaValida(prueba, "token_expirado", HUELLA, `${SECRETO}-otro`, AHORA)).toBe(false);
    expect(pruebaValida(prueba, "token_expirado", null, SECRETO, AHORA)).toBe(false);
  });

  it("rechaza sin lanzar firmas alteradas, de otra longitud o mal formadas", () => {
    const [vence, firma] = prueba.split(".") as [string, string];
    const alterada = `${vence}.${firma.startsWith("A") ? "B" : "A"}${firma.slice(1)}`;
    const corta = `${vence}.${firma.slice(0, 10)}`;
    const larga = `${vence}.${firma}AAAA`;
    const otroVencimiento = `${Number(vence) - 1}.${firma}`;
    for (const mala of [alterada, corta, larga, otroVencimiento, "", "sin-punto", `${vence}.`, ".abc", "1.a+b/c", null]) {
      expect(pruebaValida(mala, "token_expirado", HUELLA, SECRETO, AHORA), String(mala)).toBe(false);
    }
  });

  it("la huella es la de las cookies pb_sesion que trae el navegador", () => {
    const cookies = (valores: Record<string, string>) => ({
      get: (n: string) => (n in valores ? { value: valores[n]! } : undefined),
      getAll: () => Object.keys(valores).map((name) => ({ name })),
    });
    expect(huellaSesion(cookies({}))).toBeNull();
    const a = huellaSesion(cookies({ "pb_sesion.0": "x", "pb_sesion.1": "y" }));
    expect(a).toBe(huellaSesion(cookies({ "pb_sesion.0": "x", "pb_sesion.1": "y", pb_tema: "claro" })));
    expect(a).not.toBe(huellaSesion(cookies({ "pb_sesion.0": "x", "pb_sesion.1": "z" })));
  });
});
