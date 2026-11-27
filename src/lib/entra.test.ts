import { afterEach, describe, expect, it, vi } from "vitest";

import { aSesion } from "./entra";

const AHORA = 1_800_000_000;

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("aSesion", () => {
  it("calcula `expira` al recibir el token, no cuando responde GET /yo (F8)", async () => {
    vi.stubEnv("SESION_SECRETO", "secreto-de-pruebas-de-32-caracteres-o-mas");
    vi.stubEnv("APP_URL", "https://panel.prueba");
    vi.stubEnv("ENTRA_CLIENT_ID", "cliente");
    vi.stubEnv("ENTRA_TENANT_ID", "inquilino");
    vi.stubEnv("ENTRA_CLIENT_SECRET", "secreto");
    vi.stubEnv("PREBOLETAS_API_URL", "http://127.0.0.1:7230");
    vi.useFakeTimers({ now: AHORA * 1000 });
    // GET /yo tarda 20 s (CoreAPI o Dataverse lentos).
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        vi.setSystemTime((AHORA + 20) * 1000);
        return new Response(JSON.stringify({ roles: ["Comprador"] }), { status: 200 });
      }),
    );
    const sesion = await aSesion({ access_token: "a", refresh_token: "r", expiresIn: () => 3600 });
    expect(sesion.expira).toBe(AHORA + 3600);
    expect(sesion.inicio).toBe(AHORA);
  });
});
