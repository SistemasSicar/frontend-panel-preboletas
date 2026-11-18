import Link from "next/link";

import { Aviso, clasesBoton } from "@/components/ui";

export default function NoEncontrado() {
  return (
    <div className="grid gap-3">
      <Aviso tono="neutro">No existe o no tienes acceso a lo que buscas.</Aviso>
      <div>
        <Link href="/" className={clasesBoton.secundario}>
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}
