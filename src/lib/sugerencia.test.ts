import { describe, expect, it } from "vitest";

import {
  aplicarSugerencia,
  type Autollenado,
  cajasPermitidas,
  cajaVigente,
  type CamposSugeribles,
  SIN_AUTOLLENADO,
} from "./sugerencia";
import type { SugerenciaProveedor, TipoCaja } from "./tipos";

const unidades = [
  { id: 14, nombre: "Yucatán", inicio_operacion_at: "2026-01-01T00:00:00Z", opera: true },
  { id: 1, nombre: "Tecomán", inicio_operacion_at: "2026-01-01T00:00:00Z", opera: true },
];
const frutas = [
  { codigo: "01", nombre: "LIMON MEXICANO" },
  { codigo: "02", nombre: "LIMON PERSA" },
];
const caja = (id: number, fruta: string, activo = true, enUnidades = [14, 1]): TipoCaja => ({
  id,
  nombre: `Caja ${id}`,
  kg_por_caja: 18,
  activo,
  orden: id,
  frutas: [{ codigo: fruta, nombre: fruta }],
  unidades: unidades.filter((u) => enUnidades.includes(u.id)).map((u) => ({ id: u.id, nombre: u.nombre })),
});
// El formulario solo recibe cajas activas, pero la función no lo da por hecho. La 8 solo se usa en Tecomán.
const cajas = [caja(5, "01"), caja(6, "02"), caja(7, "01", false), caja(8, "01", true, [1])];
const catalogos = { unidades, frutas, cajas };

const VACIO: CamposSugeribles = { unidad: "", fruta: "", cajaId: "", tipoNegociacion: "kilos" };
const sug = (s: Partial<SugerenciaProveedor>): SugerenciaProveedor => ({
  unidad_negocio_id: null,
  unidad_origen: null,
  producto_codigo: null,
  producto_nombre: null,
  tipo_caja_id: null,
  tipo_negociacion: null,
  de_ultima_preboleta: false,
  ...s,
});
const CITRICOS = sug({
  unidad_negocio_id: 14,
  unidad_origen: "d365",
  producto_codigo: "01",
  producto_nombre: "LIMON MEXICANO",
  tipo_caja_id: 5,
  tipo_negociacion: "cajas",
  de_ultima_preboleta: true,
});
const TODO_AUTO: Autollenado = { unidad: true, fruta: true, caja: true, tipoNegociacion: true };

describe("cajas que se ofrecen", () => {
  it("activas, de la fruta y, si ya se eligió, de la unidad", () => {
    const ids = (fruta: string, unidad: string) => cajasPermitidas(cajas, fruta, unidad).map((c) => c.id);
    expect(ids("01", "14")).toEqual([5]);
    expect(ids("01", "1")).toEqual([5, 8]);
    expect(ids("01", "")).toEqual([5, 8]); // sin unidad aún: solo por fruta
    expect(ids("", "14")).toEqual([]);
  });

  it("la caja elegida se vacía si ya no aplica a la nueva fruta o unidad", () => {
    expect(cajaVigente("8", cajas, "01", "1")).toBe("8");
    expect(cajaVigente("8", cajas, "01", "14")).toBe(""); // cambió la unidad
    expect(cajaVigente("5", cajas, "02", "14")).toBe(""); // cambió la fruta
    expect(cajaVigente("5", cajas, "01", "1")).toBe("5"); // sigue aplicando
  });
});

describe("aplicarSugerencia", () => {
  it("llena unidad, fruta, caja y tipo de negociación (editables) y pide la nota", () => {
    const r = aplicarSugerencia(VACIO, SIN_AUTOLLENADO, CITRICOS, catalogos);
    expect(r.campos).toEqual({ unidad: "14", fruta: "01", cajaId: "5", tipoNegociacion: "cajas" });
    expect(r.auto).toEqual(TODO_AUTO);
    expect(r.nota).toBe(true);
  });

  it("sin unidad en D365: la de su última preboleta también lleva nota", () => {
    const r = aplicarSugerencia(VACIO, SIN_AUTOLLENADO, sug({ unidad_negocio_id: 1, unidad_origen: "ultima_preboleta", de_ultima_preboleta: true }), catalogos);
    expect(r.campos.unidad).toBe("1");
    expect(r.nota).toBe(true);
  });

  it("solo la unidad de D365 (proveedor sin preboletas): sin nota", () => {
    const r = aplicarSugerencia(VACIO, SIN_AUTOLLENADO, sug({ unidad_negocio_id: 14, unidad_origen: "d365" }), catalogos);
    expect(r.campos).toEqual({ ...VACIO, unidad: "14" });
    expect(r.nota).toBe(false);
  });

  it("proveedor sin preboletas y sin unidad: no llena nada y respeta lo que eligió a mano", () => {
    const manual: CamposSugeribles = { unidad: "1", fruta: "02", cajaId: "6", tipoNegociacion: "cajas" };
    const r = aplicarSugerencia(manual, SIN_AUTOLLENADO, sug({}), catalogos);
    expect(r.campos).toEqual(manual);
    expect(r.auto).toEqual(SIN_AUTOLLENADO);
    expect(r.nota).toBe(false);
  });

  it("caja inactiva, de otra fruta o no permitida en la unidad: no se llena, lo demás sí", () => {
    for (const tipo_caja_id of [7, 6, 8, 99]) {
      const r = aplicarSugerencia(VACIO, SIN_AUTOLLENADO, { ...CITRICOS, tipo_caja_id }, catalogos);
      expect(r.campos).toEqual({ unidad: "14", fruta: "01", cajaId: "", tipoNegociacion: "cajas" });
      expect(r.auto.caja).toBe(false);
    }
  });

  it("sin unidad sugerida no se llena la caja", () => {
    const r = aplicarSugerencia(VACIO, SIN_AUTOLLENADO, { ...CITRICOS, unidad_negocio_id: null, unidad_origen: null }, catalogos);
    expect(r.campos).toEqual({ unidad: "", fruta: "01", cajaId: "", tipoNegociacion: "cajas" });
  });

  it("fruta que ya no está en D365 (MP): no se llena, ni su caja", () => {
    const r = aplicarSugerencia(VACIO, SIN_AUTOLLENADO, { ...CITRICOS, producto_codigo: "09" }, catalogos);
    expect(r.campos).toEqual({ unidad: "14", fruta: "", cajaId: "", tipoNegociacion: "cajas" });
  });

  it("al cambiar de proveedor se vuelve a llenar con los del nuevo", () => {
    const primero = aplicarSugerencia(VACIO, SIN_AUTOLLENADO, CITRICOS, catalogos);
    const persa = sug({ unidad_negocio_id: 1, unidad_origen: "d365", producto_codigo: "02", tipo_caja_id: 6, tipo_negociacion: "kilos", de_ultima_preboleta: true });
    const r = aplicarSugerencia(primero.campos, primero.auto, persa, catalogos);
    expect(r.campos).toEqual({ unidad: "1", fruta: "02", cajaId: "6", tipoNegociacion: "kilos" });
  });

  it("lo autollenado que el nuevo proveedor no trae se vacía; lo elegido a mano se queda", () => {
    // Del primer proveedor se llenaron unidad, fruta y negociación solas; la caja la eligió la persona.
    const actual: CamposSugeribles = { unidad: "14", fruta: "01", cajaId: "5", tipoNegociacion: "cajas" };
    const auto: Autollenado = { unidad: true, fruta: true, caja: false, tipoNegociacion: true };
    const r = aplicarSugerencia(actual, auto, sug({}), catalogos);
    expect(r.campos).toEqual(VACIO); // la caja se va porque cambió la fruta; la negociación vuelve a kilos
    const soloUnidad = aplicarSugerencia(actual, { ...SIN_AUTOLLENADO, unidad: true }, sug({}), catalogos);
    expect(soloUnidad.campos).toEqual({ unidad: "", fruta: "01", cajaId: "5", tipoNegociacion: "cajas" });
  });

  it("si cambia la unidad y la caja elegida a mano ya no aplica, se vacía", () => {
    const actual: CamposSugeribles = { unidad: "1", fruta: "01", cajaId: "8", tipoNegociacion: "kilos" };
    const r = aplicarSugerencia(actual, SIN_AUTOLLENADO, sug({ unidad_negocio_id: 14, unidad_origen: "d365" }), catalogos);
    expect(r.campos).toEqual({ unidad: "14", fruta: "01", cajaId: "", tipoNegociacion: "kilos" });
  });

  it("si la consulta falla (null) se vacía lo autollenado", () => {
    const primero = aplicarSugerencia(VACIO, SIN_AUTOLLENADO, CITRICOS, catalogos);
    const r = aplicarSugerencia(primero.campos, primero.auto, null, catalogos);
    expect(r.campos).toEqual(VACIO);
    expect(r.nota).toBe(false);
  });
});
