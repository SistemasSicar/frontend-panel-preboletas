"use client";

/**
 * Combo de búsqueda de proveedores (Dataverse, a través de la API). Busca mientras se escribe
 * (con espera de 300 ms) y muestra hasta 10 resultados. El valor elegido viaja en un campo oculto:
 * el nombre NUNCA lo escribe el usuario, la API lo toma de Dataverse.
 */
import { useEffect, useId, useRef, useState } from "react";

import { buscarProveedores } from "@/app/(panel)/acciones-generales";
import type { ProveedorD365 } from "@/lib/tipos";

import { clasesCampo } from "./ui";

export function ComboProveedor({
  nombre,
  alElegir,
}: {
  nombre: string;
  alElegir: (p: ProveedorD365 | null) => void;
}) {
  const id = useId();
  const [texto, setTexto] = useState("");
  const [elegido, setElegido] = useState<ProveedorD365 | null>(null);
  const [lista, setLista] = useState<ProveedorD365[]>([]);
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(0);
  const [estado, setEstado] = useState<"" | "buscando" | string>("");
  const consulta = useRef(0);

  useEffect(() => {
    // Con menos de 2 letras (o ya elegido) no se busca; la lista visible se vacía sola (ver abajo).
    if (elegido || texto.trim().length < 2) return;
    const n = ++consulta.current;
    const t = setTimeout(async () => {
      setEstado("buscando");
      const r = await buscarProveedores(texto.trim());
      if (n !== consulta.current) return; // llegó una respuesta vieja
      setLista(r.lista);
      setActivo(0);
      setEstado(r.error ?? "");
      setAbierto(true);
    }, 300);
    return () => clearTimeout(t);
  }, [texto, elegido]);

  // Lo que se muestra: nada si ya se eligió o si el texto es muy corto.
  const visibles = elegido || texto.trim().length < 2 ? [] : lista;

  const elegir = (p: ProveedorD365) => {
    setElegido(p);
    setTexto(`${p.nombre} · ${p.cuenta}`);
    setAbierto(false);
    alElegir(p);
  };

  return (
    <div className="relative">
      <input type="hidden" name={nombre} value={elegido?.cuenta ?? ""} />
      <input
        id={id}
        role="combobox"
        aria-expanded={abierto}
        aria-controls={`${id}-lista`}
        aria-autocomplete="list"
        autoComplete="off"
        required
        value={texto}
        placeholder="Nombre o cuenta (mínimo 2 letras)"
        className={`${clasesCampo} ${elegido ? "border-acento bg-acento-suave" : ""}`}
        onChange={(e) => {
          setTexto(e.target.value);
          if (elegido) {
            setElegido(null);
            alElegir(null);
          }
        }}
        onFocus={() => visibles.length && setAbierto(true)}
        onBlur={() => setTimeout(() => setAbierto(false), 150)}
        onKeyDown={(e) => {
          if (!abierto || !visibles.length) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActivo((a) => Math.min(a + 1, visibles.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActivo((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter") {
            e.preventDefault();
            const p = visibles[activo];
            if (p) elegir(p);
          } else if (e.key === "Escape") setAbierto(false);
        }}
      />
      {abierto && texto.trim().length >= 2 && !elegido ? (
        <div
          id={`${id}-lista`}
          role="listbox"
          className="absolute top-full right-0 left-0 z-20 mt-0.5 grid max-h-60 overflow-auto rounded-md border border-linea bg-superficie shadow-lg"
        >
          {visibles.length ? (
            visibles.map((p, i) => (
              <button
                key={p.cuenta}
                type="button"
                role="option"
                aria-selected={i === activo}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => elegir(p)}
                className={`flex min-h-9 w-full justify-between gap-3 px-2.5 py-1.5 text-left text-[13px] hover:bg-superficie-2 ${i === activo ? "bg-acento-suave" : ""}`}
              >
                <span>{p.nombre}</span>
                <span className="font-mono text-[12px] text-tenue">{p.cuenta}</span>
              </button>
            ))
          ) : (
            <span className="px-2.5 py-1.5 text-[12.5px] text-tenue">{estado || "Sin coincidencias"}</span>
          )}
        </div>
      ) : null}
      {estado === "buscando" ? <span className="text-xs text-tenue">Buscando en D365…</span> : null}
      {estado && estado !== "buscando" && !abierto ? <span className="text-xs text-peligro">{estado}</span> : null}
    </div>
  );
}
