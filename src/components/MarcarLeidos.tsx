"use client";

/**
 * Al ver la lista de avisos, los no leídos se marcan como leídos (en segundo plano).
 * Se hace desde el navegador y no al renderizar en el servidor: una página no debe cambiar
 * datos solo por pedirse (prefetch, recargas).
 */
import { useEffect } from "react";

import { marcarAvisosLeidos } from "@/app/(panel)/acciones-resolucion";

export function MarcarLeidos({ ids }: { ids: number[] }) {
  const clave = ids.join(",");
  useEffect(() => {
    if (clave) void marcarAvisosLeidos(clave.split(",").map(Number));
  }, [clave]);
  return null;
}
