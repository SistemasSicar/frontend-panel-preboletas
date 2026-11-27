import { describe, expect, it } from "vitest";

import config from "../next.config";

describe("encabezados de seguridad (V5)", () => {
  it("se aplican a todas las rutas", async () => {
    const reglas = (await config.headers?.()) ?? [];
    const todas = reglas.find((r) => r.source === "/:path*");
    const valores = Object.fromEntries((todas?.headers ?? []).map((h) => [h.key, h.value]));
    expect(valores).toEqual({
      "X-Frame-Options": "DENY",
      "Content-Security-Policy": "frame-ancestors 'none'",
      "X-Content-Type-Options": "nosniff",
      // no-referrer haría que el navegador mande Origin: null y rompería la revisión de Origin.
      "Referrer-Policy": "same-origin",
    });
  });
});
