import type { Metadata } from "next";

import { ContenidoNuevaPreboleta } from "./contenido";

export const metadata: Metadata = { title: "Nueva preboleta" };

/** Alta como página completa (enlace directo o recarga). */
export default function NuevaPreboleta() {
  return <ContenidoNuevaPreboleta />;
}
