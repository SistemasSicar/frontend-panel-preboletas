"use client";

/**
 * Envuelve el slot @modal del panel: solo lo pinta en las rutas que abren modal (/preboletas/...).
 *
 * En navegación del lado del cliente, un slot paralelo sin coincidencia conserva lo último que pintó,
 * así que al ir a otra sección el modal se quedaría abierto. Aquí se desmonta (y el Modal restaura el
 * desplazamiento de la página). Sustituye al antiguo catch-all @modal/[...resto], que con la
 * validación estricta de rutas de Next 16 también atrapaba /login y /qr/<token>.
 */
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function SlotModal({ children }: { children: ReactNode }) {
  const ruta = usePathname();
  return ruta.startsWith("/preboletas/") ? children : null;
}
