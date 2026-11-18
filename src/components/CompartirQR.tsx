"use client";

/**
 * QR de la preboleta y cómo compartirlo. El proveedor abre el enlace público (sin sesión, sin
 * cajas, kilos, precios ni comprador). WhatsApp NUNCA se integra: solo un enlace wa.me sin número;
 * el comprador elige el contacto en su teléfono y el sistema no guarda teléfonos.
 */
import QRCode from "qrcode";
import { useEffect, useState } from "react";

import { enlaceWhatsApp, mensajeWhatsApp } from "@/lib/calculos";
import { fecha as fmtFecha } from "@/lib/formato";

import { Chip, clasesBoton, clasesCampo } from "./ui";

export function CompartirQR({
  url,
  token,
  folio,
  proveedor,
  unidad,
  fruta,
  fecha,
  cerrada,
}: {
  url: string;
  token: string;
  folio: string;
  proveedor: string;
  unidad: string;
  fruta: string;
  fecha: string;
  cerrada: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [imagen, setImagen] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState(mensajeWhatsApp(folio, unidad, url));
  const [copiado, setCopiado] = useState("");

  useEffect(() => {
    if (!abierto) return;
    // Colores fijos (negro sobre blanco) para que cualquier lector lo lea, también en modo oscuro.
    QRCode.toDataURL(url, { margin: 1, width: 360, color: { dark: "#000000", light: "#ffffff" } })
      .then(setImagen)
      .catch(() => setImagen(null));
  }, [abierto, url]);

  const copiar = async (texto: string, que: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(`${que} copiado`);
    } catch {
      setCopiado("Selecciona y copia el texto a mano");
    }
  };

  if (!abierto) {
    return (
      <button type="button" className={clasesBoton.secundario} onClick={() => setAbierto(true)}>
        Ver QR y compartir
      </button>
    );
  }
  return (
    <div className="grid w-full gap-4 rounded-md bg-superficie-2 p-3 md:grid-cols-[300px_1fr]">
      <div className="grid justify-items-center gap-2 rounded-[18px] border border-linea bg-fondo p-4 text-center">
        <p className="text-xs text-tenue">Así lo ve el proveedor (página pública, sin inicio de sesión)</p>
        {cerrada ? <Chip tono="neutro">Preboleta cerrada</Chip> : null}
        <div className="grid min-h-[180px] min-w-[180px] place-items-center rounded-lg bg-white p-2.5">
          {imagen ? (
            // eslint-disable-next-line @next/next/no-img-element -- imagen generada en el navegador (data URL)
            <img src={imagen} alt={`QR de ${folio}`} width={180} height={180} />
          ) : (
            <span className="max-w-[160px] font-mono text-xs break-all text-[#111]">{url}</span>
          )}
        </div>
        <p className="font-mono text-sm font-semibold">{folio}</p>
        <p className="text-sm">{proveedor}</p>
        <p className="text-xs text-tenue">
          {unidad} · {fruta} · llega {fmtFecha(fecha)}
        </p>
        <p className="text-[11px] text-tenue">Sin cajas, kilos, precios ni comprador.</p>
      </div>
      <div className="grid content-start gap-2.5">
        <label className="grid gap-1 text-xs text-tenue">
          Enlace público
          <input readOnly value={url} className={`${clasesCampo} font-mono text-xs`} onFocus={(e) => e.target.select()} />
        </label>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className={clasesBoton.secundario} onClick={() => copiar(url, "Enlace")}>
            Copiar enlace
          </button>
          <button type="button" className={clasesBoton.secundario} onClick={() => copiar(token, "Token")}>
            Copiar token para báscula
          </button>
          {copiado ? <span className="self-center text-[12.5px] text-tenue">{copiado}</span> : null}
        </div>
        <label className="grid gap-1 text-xs text-tenue">
          Mensaje para WhatsApp
          <textarea rows={3} value={mensaje} onChange={(e) => setMensaje(e.target.value)} className={clasesCampo} />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <a href={enlaceWhatsApp(mensaje)} target="_blank" rel="noopener noreferrer" className={clasesBoton.primario}>
            Abrir WhatsApp (wa.me)
          </a>
          <button type="button" className={clasesBoton.secundario} onClick={() => setAbierto(false)}>
            Cerrar
          </button>
        </div>
        <p className="text-xs text-tenue">El comprador elige el contacto en su teléfono. El sistema no guarda el teléfono del proveedor.</p>
      </div>
    </div>
  );
}
