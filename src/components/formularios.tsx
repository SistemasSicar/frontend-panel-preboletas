"use client";

/**
 * Formularios genéricos que llaman a una Server Action.
 *
 * Se envían con onSubmit + startTransition (no con `<form action>`), para que React no limpie
 * los campos cuando la API responde un error: así la persona corrige sin volver a capturar.
 * Tras un resultado correcto la acción revalida la página y el formulario se limpia si se pidió.
 */
import { useState, useTransition, type ReactNode } from "react";

import type { EstadoAccion } from "@/lib/tipos";

import { Aviso, clasesBoton } from "./ui";

export type Accion = (datos: FormData) => Promise<EstadoAccion>;

export function FormAccion({
  accion,
  boton,
  tipoBoton = "primario",
  confirmar,
  limpiar = false,
  className = "grid gap-2.5",
  children,
  alTerminar,
}: {
  accion: Accion;
  boton: string;
  tipoBoton?: keyof typeof clasesBoton;
  /** Pregunta de confirmación antes de enviar. */
  confirmar?: string;
  /** Limpiar los campos tras un resultado correcto. */
  limpiar?: boolean;
  className?: string;
  children?: ReactNode;
  alTerminar?: (estado: EstadoAccion) => void;
}) {
  const [estado, setEstado] = useState<EstadoAccion>({});
  const [enviando, iniciar] = useTransition();
  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (confirmar && !window.confirm(confirmar)) return;
        const formulario = e.currentTarget;
        const datos = new FormData(formulario);
        iniciar(async () => {
          const r = await accion(datos);
          setEstado(r);
          if (r.ok !== undefined && limpiar) formulario.reset();
          alTerminar?.(r);
        });
      }}
    >
      {children}
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" className={clasesBoton[tipoBoton]} disabled={enviando}>
          {enviando ? "Enviando…" : boton}
        </button>
      </div>
      {estado.error ? <Aviso>{estado.error}</Aviso> : null}
      {estado.ok ? <Aviso tono="ok">{estado.ok}</Aviso> : null}
    </form>
  );
}

/**
 * Formulario que se abre con un botón (para acciones poco frecuentes en una fila o tarjeta).
 * Recibe sus hijos ya armados (pueden venir de un Server Component con acciones enlazadas).
 */
export function Desplegable({
  texto,
  tipo = "secundario",
  icono,
  titulo,
  children,
}: {
  texto: string;
  tipo?: keyof typeof clasesBoton;
  /** Icono antes del texto (ver components/Iconos). */
  icono?: ReactNode;
  /** Tooltip del botón. */
  titulo?: string;
  children: ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  if (!abierto) {
    return (
      <button type="button" className={clasesBoton[tipo]} title={titulo} onClick={() => setAbierto(true)}>
        {icono}
        {texto}
      </button>
    );
  }
  return (
    <div className="grid w-full gap-2 rounded-md bg-superficie-2 p-3">
      {children}
      <div>
        <button type="button" className={clasesBoton.secundario} onClick={() => setAbierto(false)}>
          Cerrar
        </button>
      </div>
    </div>
  );
}

/** Botón de una sola acción (sin campos), con confirmación opcional. */
export function BotonAccion({
  accion,
  texto,
  tipo = "secundario",
  confirmar,
  icono,
  titulo,
  textoEnviando = "Enviando…",
  mostrarOk = false,
}: {
  accion: () => Promise<EstadoAccion>;
  texto: string;
  tipo?: keyof typeof clasesBoton;
  confirmar?: string;
  /** Icono antes del texto (ver components/Iconos). */
  icono?: ReactNode;
  /** Tooltip del botón. */
  titulo?: string;
  textoEnviando?: string;
  /** Mostrar también el mensaje de éxito (no solo el de error). */
  mostrarOk?: boolean;
}) {
  const [estado, setEstado] = useState<EstadoAccion>({});
  const [enviando, iniciar] = useTransition();
  return (
    <span className="inline-grid gap-1">
      <button
        type="button"
        className={clasesBoton[tipo]}
        title={titulo}
        disabled={enviando}
        onClick={() => {
          if (confirmar && !window.confirm(confirmar)) return;
          iniciar(async () => setEstado(await accion()));
        }}
      >
        {icono}
        {enviando ? textoEnviando : texto}
      </button>
      {estado.error ? <span className="text-[12.5px] text-peligro">{estado.error}</span> : null}
      {mostrarOk && estado.ok ? <span className="text-[12.5px] text-acento">{estado.ok}</span> : null}
    </span>
  );
}

/** Casilla que guarda en cuanto se marca o desmarca (permisos, canales). */
export function CasillaAccion({
  marcada,
  etiqueta,
  accion,
}: {
  marcada: boolean;
  etiqueta: string;
  accion: (marcar: boolean) => Promise<EstadoAccion>;
}) {
  const [valor, setValor] = useState(marcada);
  const [error, setError] = useState<string>();
  const [enviando, iniciar] = useTransition();
  return (
    <label className="inline-flex min-h-9 items-center gap-1.5 text-[13px]" title={error}>
      <input
        type="checkbox"
        aria-label={etiqueta}
        className="h-4 w-4 accent-[var(--accent)]"
        checked={valor}
        disabled={enviando}
        onChange={(e) => {
          const nuevo = e.target.checked;
          setValor(nuevo);
          iniciar(async () => {
            const r = await accion(nuevo);
            if (r.error) {
              setValor(!nuevo);
              setError(r.error);
            } else setError(undefined);
          });
        }}
      />
      {error ? <span className="text-peligro">!</span> : null}
    </label>
  );
}
