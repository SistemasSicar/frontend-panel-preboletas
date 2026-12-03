import { describe, expect, it } from "vitest";

import {
  alcancePreboletas,
  fechaMinimaLlegada,
  pestanaActiva,
  pestanas,
  puedeAutorizarPropuestas,
  puedeBuscarEnD365,
  puedeCrearPreboleta,
  puedeVerPropuestas,
  tienePermiso,
} from "./permisos";
import type { Resumen, Yo } from "./tipos";

const base: Yo = {
  colaborador_id: 1,
  nombre: "Prueba",
  correo: "p@sicar.com.mx",
  unidad_negocio_id: 14,
  unidad: "Yucatán",
  roles: [],
  permisos: [],
  canales: ["app"],
};
const resumen: Resumen = { incidencias: 2, conciliaciones: 1, propuestas: 3, avisos_sin_leer: 4 };
const textos = (yo: Yo) => pestanas(yo, resumen).map((p) => p.texto);

describe("pestañas por rol", () => {
  it("Admin ve todo, incluida Configuración", () => {
    expect(textos({ ...base, roles: ["Admin"] })).toEqual([
      "Inicio",
      "Incidencias",
      "Conciliación",
      "Propuestas",
      "Historial",
      "Avisos",
      "Configuración",
    ]);
  });

  it("Basculista no ve Incidencias, Propuestas ni Configuración", () => {
    expect(textos({ ...base, roles: ["Basculista"] })).toEqual(["Inicio", "Conciliación", "Historial", "Avisos"]);
  });

  it("Propuestas: Admin, compradores y quien tenga autorizar_precios (D2)", () => {
    const autoriza = { permiso: "autorizar_precios" as const, unidad_negocio_id: 14 };
    expect(textos({ ...base, roles: ["Comprador"] })).toContain("Propuestas");
    expect(textos({ ...base, roles: ["Basculista"], permisos: [autoriza] })).toContain("Propuestas");
    expect(puedeVerPropuestas({ ...base, roles: ["Basculista"] })).toBe(false);
    expect(puedeAutorizarPropuestas({ ...base, roles: ["Comprador"] })).toBe(false);
    expect(puedeAutorizarPropuestas({ ...base, roles: ["Comprador"], permisos: [autoriza] })).toBe(true);
    expect(puedeAutorizarPropuestas({ ...base, roles: ["Admin"] })).toBe(true);
  });

  it("Comprador con precios_diarios ve Configuración", () => {
    const yo: Yo = { ...base, roles: ["Comprador"], permisos: [{ permiso: "precios_diarios", unidad_negocio_id: 14 }] };
    expect(textos(yo)).toContain("Configuración");
    expect(textos({ ...base, roles: ["Comprador"] })).not.toContain("Configuración");
  });

  it("lleva el número de pendientes y marca la pestaña activa", () => {
    const lista = pestanas({ ...base, roles: ["Admin"] }, resumen);
    expect(lista.find((p) => p.texto === "Avisos")?.pendientes).toBe(4);
    expect(pestanaActiva("/conciliacion/12", lista)).toBe("/conciliacion");
    expect(pestanaActiva("/preboletas/5", lista)).toBe("/");
  });
});

describe("capacidades", () => {
  it("fecha de llegada: el comprador desde hoy; el Admin, también pasadas", () => {
    expect(fechaMinimaLlegada({ ...base, roles: ["Comprador"] }, "2026-12-03")).toBe("2026-12-03");
    expect(fechaMinimaLlegada({ ...base, roles: ["Comprador", "Basculista"] }, "2026-12-03")).toBe("2026-12-03");
    expect(fechaMinimaLlegada({ ...base, roles: ["Admin"] }, "2026-12-03")).toBeUndefined();
  });

  it("permisos por unidad (Admin los tiene todos)", () => {
    const yo: Yo = { ...base, roles: ["Comprador"], permisos: [{ permiso: "autorizar_precios", unidad_negocio_id: 14 }] };
    expect(tienePermiso(yo, "autorizar_precios", 14)).toBe(true);
    expect(tienePermiso(yo, "autorizar_precios", 1)).toBe(false);
    expect(tienePermiso({ ...base, roles: ["Admin"] }, "precios_diarios", 4)).toBe(true);
  });

  it("crear preboletas y buscar en D365", () => {
    expect(puedeCrearPreboleta({ ...base, roles: ["Basculista"] })).toBe(false);
    expect(puedeCrearPreboleta({ ...base, roles: ["Comprador"] })).toBe(true);
    expect(puedeBuscarEnD365({ ...base, roles: ["Basculista"], permisos: [{ permiso: "precios_diarios", unidad_negocio_id: 14 }] })).toBe(true);
  });

  it("alcance de la lista según el rol", () => {
    expect(alcancePreboletas({ ...base, roles: ["Admin"] })).toBe("Todas");
    expect(alcancePreboletas({ ...base, roles: ["Comprador"] })).toBe("Las tuyas");
    expect(alcancePreboletas({ ...base, roles: ["Basculista"] })).toBe("Las de Yucatán");
  });
});
