"use client";

import { Aviso, clasesBoton } from "@/components/ui";

export default function ErrorPanel({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid gap-3">
      <Aviso>No se pudo cargar esta página. Si se repite, revisa que la API de Preboletas esté arriba.</Aviso>
      <div>
        <button type="button" onClick={reset} className={clasesBoton.secundario}>
          Reintentar
        </button>
      </div>
    </div>
  );
}
