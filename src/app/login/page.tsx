import type { Metadata } from "next";

import { Logo } from "@/components/Logo";
import { Aviso } from "@/components/ui";
import { mensajeError } from "@/lib/formato";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3">
          <Logo className="h-[30px] w-auto" />
          <span className="h-7 w-px bg-linea" />
          <p className="text-[21px] font-extrabold">Preboletas</p>
        </div>
        <div className="rounded-[10px] border border-t-4 border-linea border-t-acento bg-superficie p-6">
          <h1 className="text-base">Iniciar sesión</h1>
          <p className="mt-1 text-sm text-tenue">Entra con tu cuenta de Microsoft de SICAR.</p>
          {error ? (
            <div className="mt-4">
              <Aviso>{mensajeError(error)}</Aviso>
            </div>
          ) : null}
          {/* Navegación completa a propósito: /api/auth/login es un route handler que redirige a Microsoft. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/api/auth/login"
            className="mt-5 flex min-h-11 w-full items-center justify-center gap-2.5 rounded-lg bg-acento px-4 py-2.5 text-sm font-semibold text-sobre-acento hover:bg-acento-hover"
          >
            <svg width="16" height="16" viewBox="0 0 21 21" aria-hidden="true">
              <rect x="1" y="1" width="9" height="9" fill="#f25022" />
              <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
              <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
              <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
            </svg>
            Continuar con Microsoft
          </a>
        </div>
        <p className="mt-4 text-center text-xs text-tenue">
          Para compradores, basculistas y administradores de Preboletas.
        </p>
      </div>
    </main>
  );
}
