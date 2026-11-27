import type { NextConfig } from "next";

/**
 * Encabezados de seguridad en todas las respuestas del panel.
 * - Sin marcos (X-Frame-Options y frame-ancestors): el navegador no separa las cookies por puerto, así que
 *   otro servicio de la misma IP podría enmarcar el panel con la sesión puesta (clickjacking).
 * - Referrer-Policy `same-origin` y NO `no-referrer`: con `no-referrer` el navegador manda `Origin: null`
 *   en los POST, y eso rompe la revisión de Origin del cierre de sesión y de las Server Actions.
 */
export const ENCABEZADOS_SEGURIDAD = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
];

const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: ENCABEZADOS_SEGURIDAD }];
  },
};

export default config;
