/** Iconos de línea (24×24, color del texto). Decorativos: el botón que los lleva tiene su propio texto. */
import type { ReactNode } from "react";

function Icono({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="flex-none"
    >
      {children}
    </svg>
  );
}

/** Lápiz: corregir un dato capturado. */
export function IconoEditar() {
  return (
    <Icono>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </Icono>
  );
}

/** Etiqueta con signo de pesos: precio. */
export function IconoPrecio() {
  return (
    <Icono>
      <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z" />
      <path d="M10.5 7.5c-.6-.6-2.5-.8-2.9.4-.5 1.6 3 1.3 2.7 3-.3 1.4-2.3 1.2-3 .5M8.7 6.3v.9M8.5 12v.9" />
    </Icono>
  );
}

/** Flechas en círculo: volver a consultar. */
export function IconoActualizar() {
  return (
    <Icono>
      <path d="M21 12a9 9 0 0 1-15.5 6.2L3 15.5" />
      <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8.5" />
      <path d="M21 3.5v5h-5M3 20.5v-5h5" />
    </Icono>
  );
}
