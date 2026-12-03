import { describe, expect, it } from "vitest";

import { aplicarSugerencia, type Autollenado, type CamposSugeribles, SIN_AUTOLLENADO } from "./sugerencia";
import type { SugerenciaProveedor, TipoCaja } from "./tipos";

const unidades = [
  { id: 14, nombre: "Yucatán", inicio_operacion_at: "2026-01-01T00:00:00Z", opera: true },
  { id: 1, nombre: "Tecomán", inicio_operacion_at: "2026-01-01T00:00:00Z", opera: true },
];
const frutas = [
  { codigo: "01", nombre: "LIMON MEXICANO" },
  { codigo: "02", nombre: "LIMON PERSA" },
];
const caja = (id: number, fruta: string, activo = true): TipoCaja => ({
  id,
  nombre: `Caja ${id}`,
  kg_por_caja: 18,
  activo,
  orden: id,
  frutas: [{ codigo: fruta, nombre: fruta }],
  unidades: unidades.map((u) => ({ id: u.id, nombre: u.nombre })),
});
// El formulario solo recibe cajas activas, pero la función no lo da por hecho.
const cajas = [caja(5, "01"), caja(6, "02"), caja(7, "01", false)];
const catalogos = { unidades, frutas, cajas };

const VACIO: CamposSugeribles = { unidad: "", fruta: "", cajaId: "" };
const sug = (s: Partial<SugerenciaProveedor>): SugerenciaProveedor => ({
  unidad_negocio_id: null,
  unidad_origen: null,
  producto_codigo: null,
  producto_nombre: null,
  tipo_caja_id: null,
  de_ultima_preboleta: false,
  ...s,
});
const CITRICOS = sug({ unidad_negocio_id: 14, unidad_origen: "d365", producto_codigo: "01", producto_nombre: "LIMON MEXICANO", tipo_caja_id: 5, de_ultima_preboleta: true });

describe("aplicarSugerencia", () => {
  it("llena unidad, fruta y caja (editables) y pide la nota", () => {
    const r = aplicarSugerencia(VACIO, SIN_AUTOLLENADO, CITRICOS, catalogos);
    expect(r.campos).toEqual({ unidad: "14", fruta: "01", cajaId: "5" });
    expect(r.auto).toEqual({ unidad: true, fruta: true, caja: true });
    expect(r.nota).toBe(true);
  });

  it("sin unidad en D365: la de su última preboleta también lleva nota", () => {
    const r = aplicarSugerencia(VACIO, SIN_AUTOLLENADO, sug({ unidad_negocio_id: 1, unidad_origen: "ultima_preboleta", de_ultima_preboleta: true }), catalogos);
    expect(r.campos.unidad).toBe("1");
    expect(r.nota).toBe(true);
  });

  it("solo la unidad de D365 (proveedor sin preboletas): sin nota", () => {
    const r = aplicarSugerencia(VACIO, SIN_AUTOLLENADO, sug({ unidad_negocio_id: 14, unidad_origen: "d365" }), catalogos);
    expect(r.campos).toEqual({ unidad: "14", fruta: "", cajaId: "" });
    expect(r.nota).toBe(false);
  });

  it("proveedor sin preboletas y sin unidad: no llena nada y respeta lo que eligió a mano", () => {
    const manual = { unidad: "1", fruta: "02", cajaId: "6" };
    const r = aplicarSugerencia(manual, SIN_AUTOLLENADO, sug({}), catalogos);
    expect(r.campos).toEqual(manual);
    expect(r.auto).toEqual(SIN_AUTOLLENADO);
    expect(r.nota).toBe(false);
  });

  it("caja inactiva o de otra fruta: no se llena, la fruta sí", () => {
    for (const tipo_caja_id of [7, 6, 99]) {
      const r = aplicarSugerencia(VACIO, SIN_AUTOLLENADO, { ...CITRICOS, tipo_caja_id }, catalogos);
      expect(r.campos).toEqual({ unidad: "14", fruta: "01", cajaId: "" });
      expect(r.auto.caja).toBe(false);
    }
  });

  it("fruta que ya no está en D365 (MP): no se llena, ni su caja", () => {
    const r = aplicarSugerencia(VACIO, SIN_AUTOLLENADO, { ...CITRICOS, producto_codigo: "09" }, catalogos);
    expect(r.campos).toEqual({ unidad: "14", fruta: "", cajaId: "" });
  });

  it("al cambiar de proveedor se vuelve a llenar con los del nuevo", () => {
    const primero = aplicarSugerencia(VACIO, SIN_AUTOLLENADO, CITRICOS, catalogos);
    const persa = sug({ unidad_negocio_id: 1, unidad_origen: "d365", producto_codigo: "02", tipo_caja_id: 6, de_ultima_preboleta: true });
    const r = aplicarSugerencia(primero.campos, primero.auto, persa, catalogos);
    expect(r.campos).toEqual({ unidad: "1", fruta: "02", cajaId: "6" });
  });

  it("lo autollenado que el nuevo proveedor no trae se vacía; lo elegido a mano se queda", () => {
    // Del primer proveedor se llenaron unidad y fruta solas; la caja la eligió la persona.
    const actual = { unidad: "14", fruta: "01", cajaId: "5" };
    const auto: Autollenado = { unidad: true, fruta: true, caja: false };
    const r = aplicarSugerencia(actual, auto, sug({}), catalogos);
    expect(r.campos).toEqual({ unidad: "", fruta: "", cajaId: "" }); // la caja se va porque cambió la fruta
    const soloUnidad = aplicarSugerencia(actual, { unidad: true, fruta: false, caja: false }, sug({}), catalogos);
    expect(soloUnidad.campos).toEqual({ unidad: "", fruta: "01", cajaId: "5" });
  });

  it("si la consulta falla (null) se vacía lo autollenado", () => {
    const primero = aplicarSugerencia(VACIO, SIN_AUTOLLENADO, CITRICOS, catalogos);
    const r = aplicarSugerencia(primero.campos, primero.auto, null, catalogos);
    expect(r.campos).toEqual(VACIO);
    expect(r.nota).toBe(false);
  });
});
