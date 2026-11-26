import { afterEach, describe, expect, it, vi } from "vitest";

import {
  escribirTrozos,
  guardarSesion,
  leerSesion,
  motivoRechazo,
  segundosDeVida,
  VIDA_SESION_SEGUNDOS,
  type EscritorCookies,
  type Sesion,
} from "./sesion";
import type { Yo } from "./tipos";

const SECRETO = "secreto-de-pruebas-de-32-caracteres-o-mas";
const AHORA = 1_800_000_000;

function perfil(roles: string[]): Yo {
  return {
    colaborador_id: 1,
    nombre: "Persona",
    correo: "persona@example.com",
    unidad_negocio_id: 14,
    unidad: "Yucatán",
    roles,
    permisos: [],
    canales: [],
  };
}

function sesion(cambios: Partial<Sesion> = {}): Sesion {
  return {
    accessToken: "a",
    refreshToken: "r",
    expira: AHORA + 3600,
    inicio: AHORA,
    perfil: perfil(["Comprador"]),
    ...cambios,
  };
}

/** Frasco de cookies en memoria (como request.cookies / response.cookies). */
function frasco(inicial: Record<string, string> = {}) {
  const valores = new Map(Object.entries(inicial));
  const maxAges = new Map<string, number | undefined>();
  const destino: EscritorCookies = {
    get: (n) => (valores.has(n) ? { value: valores.get(n)! } : undefined),
    getAll: () => [...valores.keys()].map((name) => ({ name })),
    set: (n, v, o) => {
      valores.set(n, v);
      maxAges.set(n, o?.maxAge);
    },
    delete: (n) => valores.delete(n),
  };
  return { destino, valores, maxAges };
}

afterEach(() => vi.useRealTimers());

describe("vida máxima de la sesión", () => {
  it("cuenta 12 h desde el inicio, aunque el token se haya renovado", () => {
    vi.useFakeTimers({ now: (AHORA + 11 * 3600) * 1000 });
    const renovada = sesion({ expira: AHORA + 12 * 3600 });
    expect(segundosDeVida(renovada)).toBe(3600);
    expect(motivoRechazo(renovada)).toBeNull();
    vi.setSystemTime((AHORA + VIDA_SESION_SEGUNDOS) * 1000);
    expect(motivoRechazo(renovada)).toBe("sesion_expirada");
  });

  it("sin un rol de Preboletas se rechaza", () => {
    vi.useFakeTimers({ now: AHORA * 1000 });
    expect(motivoRechazo(sesion({ perfil: perfil(["SuperAdmin"]) }))).toBe("rol_insuficiente");
    expect(motivoRechazo(sesion({ perfil: perfil([]) }))).toBe("rol_insuficiente");
    for (const rol of ["Admin", "Comprador", "Basculista"]) {
      expect(motivoRechazo(sesion({ perfil: perfil([rol]) }))).toBeNull();
    }
  });

  it("una sesión guardada sin `inicio` (formato anterior) no se acepta", async () => {
    vi.useFakeTimers({ now: AHORA * 1000 });
    const { destino } = frasco();
    const vieja = sesion() as Partial<Sesion>;
    delete vieja.inicio;
    await guardarSesion(destino, { ...sesion(), inicio: AHORA }, SECRETO, false, []);
    expect(await leerSesion(destino, SECRETO)).not.toBeNull();
    const { destino: otro } = frasco();
    await guardarSesion(otro, vieja as Sesion, SECRETO, false, []);
    expect(await leerSesion(otro, SECRETO)).toBeNull();
  });

  it("las cookies duran lo que le falta a la sesión", async () => {
    vi.useFakeTimers({ now: (AHORA + 10 * 3600) * 1000 });
    const { destino, maxAges } = frasco();
    await guardarSesion(destino, sesion(), SECRETO, true, []);
    expect(maxAges.get("pb_sesion.0")).toBe(2 * 3600);
  });
});

describe("trozos de la sesión", () => {
  it("borra los trozos sobrantes que trae el navegador", () => {
    // La respuesta nueva no conoce las cookies del navegador: se pasan los nombres de la petición.
    const { destino, valores } = frasco({ "pb_sesion.0": "a", "pb_sesion.1": "b", "pb_sesion.2": "c" });
    escribirTrozos(destino, ["x", "y"], false, ["pb_sesion.0", "pb_sesion.1", "pb_sesion.2"], 60);
    expect(Object.fromEntries(valores)).toEqual({ "pb_sesion.0": "x", "pb_sesion.1": "y" });
  });

  it("no toca cookies de otros paneles en la misma IP", () => {
    const { destino, valores } = frasco({ "pc_sesion.0": "de-panelcore" });
    escribirTrozos(destino, ["x"], false, [], 60);
    expect(valores.get("pc_sesion.0")).toBe("de-panelcore");
  });
});
