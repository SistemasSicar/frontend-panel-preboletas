import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { huellaSesion, pruebaValida } from "@/lib/prueba-limpiar";
import { entornoDePrueba, SECRETO } from "@/pruebas/apoyo";

/** Lo que haría next/navigation: redirect lanza (NEXT_REDIRECT); aquí se lanza la URL para revisarla. */
class Redireccion extends Error {
  constructor(public readonly url: string) {
    super(url);
  }
}

const almacen = {
  valores: new Map<string, string>(),
  soloLectura: false,
  get(n: string) {
    return this.valores.has(n) ? { value: this.valores.get(n)! } : undefined;
  },
  getAll() {
    return [...this.valores.keys()].map((name) => ({ name, value: this.valores.get(name)! }));
  },
  set(n: string, v: string) {
    this.valores.set(n, v);
  },
  delete(n: string) {
    // Igual que Next en un Server Component: las cookies son de solo lectura.
    if (this.soloLectura) throw new Error("Cookies can only be modified in a Server Action or Route Handler.");
    this.valores.delete(n);
  },
};

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => almacen }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Redireccion(url);
  },
}));

const { salirDeSesion } = await import("./sesion-servidor");

async function destino(codigo: string): Promise<string> {
  try {
    await salirDeSesion(codigo);
  } catch (error) {
    if (error instanceof Redireccion) return error.url;
    throw error;
  }
  throw new Error("salirDeSesion debía redirigir");
}

beforeEach(() => {
  entornoDePrueba();
  almacen.valores = new Map([
    ["pb_sesion.0", "a"],
    ["pb_sesion.1", "b"],
    ["pb_tema", "oscuro"],
  ]);
  almacen.soloLectura = false;
});
afterEach(() => vi.unstubAllEnvs());

describe("salirDeSesion", () => {
  it("en una Server Action borra la sesión ahí mismo y va directo a /login (F2)", async () => {
    expect(await destino("token_expirado")).toBe("/login?error=token_expirado");
    expect([...almacen.valores.keys()]).toEqual(["pb_tema"]);
  });

  it("en un Server Component (cookies de solo lectura) manda a /api/auth/limpiar", async () => {
    almacen.soloLectura = true;
    const url = new URL(await destino("rol_insuficiente"), "https://panel.prueba");
    expect(url.pathname).toBe("/api/auth/limpiar");
    expect(url.searchParams.get("error")).toBe("rol_insuficiente");
    expect(almacen.valores.has("pb_sesion.0")).toBe(true);
    // Lleva la prueba firmada para ESTA sesión y este código (F5).
    const prueba = url.searchParams.get("prueba");
    expect(pruebaValida(prueba, "rol_insuficiente", huellaSesion(almacen), SECRETO)).toBe(true);
  });
});
