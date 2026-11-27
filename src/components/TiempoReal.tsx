"use client";

/**
 * Tiempo real: abre el WebSocket de la API y, ante cualquier evento, vuelve a pedir la página al
 * servidor (router.refresh). Los eventos solo traen ids; los datos siempre llegan por REST.
 *
 * El navegador no tiene el token de Microsoft: pide un ticket de 60 s a una Server Action y lo
 * manda en el PRIMER mensaje (nunca en la URL). Si se cae, se reconecta con espera creciente.
 */
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { obtenerTicketWs } from "@/app/(panel)/acciones-generales";

const AGRUPAR_MS = 400;
const PING_MS = 25_000;

export function TiempoReal() {
  const router = useRouter();
  const [aviso, setAviso] = useState<string | null>(null);
  const refrescar = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let ws: WebSocket | null = null;
    let cerrado = false;
    let espera = 1000;
    let ping: ReturnType<typeof setInterval> | null = null;
    let reintento: ReturnType<typeof setTimeout> | null = null;

    const programarRefresco = () => {
      if (refrescar.current) clearTimeout(refrescar.current);
      refrescar.current = setTimeout(() => router.refresh(), AGRUPAR_MS);
    };

    const conectar = async () => {
      const datos = await obtenerTicketWs().catch(() => null);
      if (cerrado) return;
      if (!datos) {
        reintento = setTimeout(conectar, espera);
        espera = Math.min(espera * 2, 30_000);
        return;
      }
      ws = new WebSocket(datos.url);
      ws.onopen = () => {
        ws?.send(JSON.stringify({ ticket: datos.ticket }));
        ping = setInterval(() => ws?.readyState === WebSocket.OPEN && ws.send("ping"), PING_MS);
      };
      ws.onmessage = (m) => {
        if (typeof m.data !== "string" || m.data === "pong") return;
        try {
          const evento = JSON.parse(m.data) as { evento?: string };
          // La espera vuelve a 1 s solo cuando la API aceptó el ticket: si lo rechaza (4401) justo después
          // de abrir, la espera sigue creciendo en vez de reintentar cada segundo.
          if (evento.evento === "conectado") {
            espera = 1000;
            return;
          }
          if (evento.evento === "notificacion.nueva") setAviso("Tienes un aviso nuevo.");
          programarRefresco();
        } catch {
          // Mensaje que no es JSON: se ignora.
        }
      };
      ws.onclose = () => {
        if (ping) clearInterval(ping);
        if (cerrado) return;
        reintento = setTimeout(conectar, espera);
        espera = Math.min(espera * 2, 30_000);
      };
    };

    void conectar();
    return () => {
      cerrado = true;
      if (ping) clearInterval(ping);
      if (reintento) clearTimeout(reintento);
      if (refrescar.current) clearTimeout(refrescar.current);
      ws?.close();
    };
  }, [router]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 3500);
    return () => clearTimeout(t);
  }, [aviso]);

  if (!aviso) return null;
  return (
    <div
      aria-live="polite"
      className="entra fixed right-4 bottom-[calc(16px+env(safe-area-inset-bottom,0px))] z-30 max-w-[min(380px,calc(100vw-32px))] rounded-lg border-l-[5px] border-white/55 bg-marca-1 px-4 py-3 text-sm text-white shadow-lg"
    >
      <span className="block font-semibold">Aviso</span>
      {aviso}
    </div>
  );
}
