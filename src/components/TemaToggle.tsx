"use client";

/**
 * Botón sol/luna. Fija el tema en la cookie `pb_tema` (el layout raíz la lee en el servidor
 * para pintar `data-theme` sin parpadeo). Sin cookie, el panel sigue al sistema.
 */
import { useSyncExternalStore } from "react";

function temaActual(): "dark" | "light" {
  const fijado = document.documentElement.dataset.theme;
  if (fijado === "dark" || fijado === "light") return fijado;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function suscribir(aviso: () => void): () => void {
  const consulta = window.matchMedia("(prefers-color-scheme: dark)");
  const observador = new MutationObserver(aviso);
  observador.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  consulta.addEventListener("change", aviso);
  return () => {
    observador.disconnect();
    consulta.removeEventListener("change", aviso);
  };
}

export function TemaToggle() {
  const tema = useSyncExternalStore(suscribir, temaActual, () => "light" as const);
  const oscuro = tema === "dark";
  return (
    <button
      type="button"
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-linea text-acento hover:border-tenue"
      title={oscuro ? "Cambiar a modo día" : "Cambiar a modo oscuro"}
      aria-label={oscuro ? "Cambiar a modo día" : "Cambiar a modo oscuro"}
      onClick={() => {
        const nuevo = oscuro ? "light" : "dark";
        document.documentElement.dataset.theme = nuevo;
        document.cookie = `pb_tema=${nuevo === "dark" ? "oscuro" : "claro"}; path=/; max-age=31536000; samesite=lax`;
      }}
    >
      {oscuro ? (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      )}
    </button>
  );
}
