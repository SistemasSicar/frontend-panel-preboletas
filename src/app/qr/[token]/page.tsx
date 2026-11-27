/**
 * Página PÚBLICA del QR (sin sesión): lo que ve el proveedor al abrir el enlace que le compartió
 * el comprador. Muestra el QR para presentarlo en báscula. Sin cajas, kilos, precios ni comprador.
 */
import type { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";
import QRCode from "qrcode";

import { Logo } from "@/components/Logo";
import { Aviso, Chip } from "@/components/ui";
import * as api from "@/lib/api";
import { configuracion } from "@/lib/config";
import { fecha } from "@/lib/formato";

export const metadata: Metadata = { title: "Tu preboleta", robots: { index: false, follow: false } };

export default async function QrPublico({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let error: string | null = null;
  let datos: Awaited<ReturnType<typeof api.preboletaPublica>> = null;
  try {
    datos = await api.preboletaPublica(token);
  } catch (e) {
    unstable_rethrow(e);
    error = e instanceof api.ErrorApi ? e.message : "No se pudo consultar la preboleta.";
  }
  const url = `${configuracion().appUrl}/qr/${encodeURIComponent(token)}`;
  // El QR se genera en el servidor como SVG (negro sobre blanco para cualquier lector).
  const svg = datos ? await QRCode.toString(url, { type: "svg", margin: 1, color: { dark: "#000000", light: "#ffffff" } }) : "";

  return (
    <main className="flex min-h-screen items-start justify-center px-4 py-8">
      <div className="grid w-full max-w-[340px] justify-items-center gap-3 rounded-[18px] border border-t-4 border-linea border-t-acento bg-superficie p-5 text-center">
        <Logo className="h-[26px] w-auto" />
        {error ? (
          <Aviso>{error}</Aviso>
        ) : !datos ? (
          <Aviso tono="neutro">Este QR no corresponde a ninguna preboleta. Pide a tu comprador un enlace nuevo.</Aviso>
        ) : (
          <>
            {datos.cerrada ? <Chip tono="neutro">Preboleta cerrada</Chip> : null}
            <div
              className="w-[220px] rounded-lg bg-white p-2.5 [&_svg]:h-auto [&_svg]:w-full"
              role="img"
              aria-label={`QR de ${datos.folio}`}
              dangerouslySetInnerHTML={{ __html: svg }}
            />
            <p className="font-mono text-lg font-semibold">{datos.folio}</p>
            <p className="text-base">{datos.proveedor_nombre}</p>
            <p className="text-sm text-tenue">
              {datos.unidad} · {datos.producto_nombre} · llega {fecha(datos.fecha_llegada)}
            </p>
            <p className="text-xs text-tenue">Muestra este QR al llegar a la báscula.</p>
          </>
        )}
      </div>
    </main>
  );
}
