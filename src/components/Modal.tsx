"use client";

/**
 * Modal sobre Inicio (o la pantalla de donde se abrió), con la identidad del prototipo: capa oscura,
 * borde superior verde, encabezado fijo con ✕ y desplazamiento propio.
 *
 * Se abre por una ruta interceptada (@modal/(.)preboletas/...): la URL cambia, así que cerrar es
 * volver atrás en el historial (Escape, ✕, clic fuera o el botón "atrás" del navegador).
 */
import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

export function Modal({ titulo, ancho = false, children }: { titulo?: string; ancho?: boolean; children: ReactNode }) {
  const router = useRouter();
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // La página de fondo no se desplaza mientras el modal está abierto.
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    caja.current?.focus();
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") router.back();
    };
    window.addEventListener("keydown", alTeclear);
    return () => {
      document.body.style.overflow = antes;
      window.removeEventListener("keydown", alTeclear);
    };
  }, [router]);

  return (
    <div
      className="fixed inset-0 z-20 grid place-items-center bg-black/45 p-4"
      onMouseDown={(e) => {
        // Solo cierra si el clic empezó en la capa oscura (no al soltar una selección de texto dentro).
        if (e.target === e.currentTarget) router.back();
      }}
    >
      <div
        ref={caja}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        tabIndex={-1}
        className={`entra grid max-h-[90vh] w-full content-start gap-3.5 overflow-auto rounded-[14px] border-t-4 border-acento bg-superficie px-[18px] pb-[18px] outline-none ${ancho ? "max-w-[1080px]" : "max-w-[760px]"}`}
      >
        <header className="sticky top-0 z-[1] -mx-[18px] flex items-start justify-between gap-3 bg-superficie px-[18px] pt-[14px] pb-1">
          {titulo ? <h2 className="text-[19px]">{titulo}</h2> : <span />}
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Cerrar"
            title="Cerrar (Esc)"
            className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg text-tenue hover:bg-superficie-2 hover:text-texto"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>
        <div className="grid gap-4">{children}</div>
      </div>
    </div>
  );
}
