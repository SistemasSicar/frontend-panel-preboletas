/**
 * Precarga: prefetch de <Link> o del navegador (Chrome precarga desde la barra de direcciones con
 * `Sec-Purpose: prefetch;prerender`). No es una visita real: no debe renovar el token ni cerrar la sesión.
 * Sin dependencias de Next para usarse en proxy.ts y en los route handlers.
 */
export function esPrecarga(encabezados: Pick<Headers, "get" | "has">): boolean {
  return (
    encabezados.has("next-router-prefetch") ||
    encabezados.has("next-router-segment-prefetch") ||
    encabezados.get("purpose") === "prefetch" ||
    (encabezados.get("sec-purpose") ?? "").includes("prefetch")
  );
}
