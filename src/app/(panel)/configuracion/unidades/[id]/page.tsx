import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { FormAccion } from "@/components/formularios";
import { FormPrecioDia } from "@/components/FormPrecioDia";
import { Aviso, Chip, clasesCampo, Encabezado, Tabla, Tarjeta, Vacio } from "@/components/ui";
import * as api from "@/lib/api";
import { fecha, hora, numero, precioTxt } from "@/lib/formato";

import { guardarPrecioDia, guardarTolerancia } from "../../acciones";

export const metadata: Metadata = { title: "Precio de hoy" };

export default async function PrecioUnidad({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [r, tiposPago] = await Promise.all([api.cargarSeguro(() => api.preciosUnidad(id)), api.tiposPago()]);
  if (r.datos === null) {
    if (r.estado === 404) notFound();
    return <Aviso>{r.error}</Aviso>;
  }
  const d = r.datos;
  const conPrecio = d.frutas.filter((f) => f.precio_kg !== null);
  return (
    <>
      <Encabezado
        titulo={`${d.unidad} · precio de hoy`}
        volver={{ href: "/configuracion", texto: "Configuración" }}
        descripcion={`${fecha(d.fecha)} · Cada fruta tiene un tipo de pago al día y se puede cambiar cuando haga falta. En Precio Pactado, el precio es el tope por kilo que pueden negociar los compradores.`}
      />
      {!d.dataverse_disponible ? (
        <Aviso tono="alerta">D365 no respondió: solo se muestran las frutas que ya tienen precio o tolerancia en la unidad.</Aviso>
      ) : null}
      <Tarjeta titulo="Frutas con precio hoy">
        {conPrecio.length ? (
          <Tabla columnas={["Fruta", "Tipo de pago", "Precio", "Tolerancia", "Definido por"]} minimo={600}>
            {conPrecio.map((f) => (
              <tr key={f.producto_codigo}>
                <td>{f.producto_nombre}</td>
                <td>{f.tipo_pago}</td>
                <td className="whitespace-nowrap">{precioTxt(f.precio_kg, f.tipo_pago_clave)}</td>
                <td>{f.tolerancia_pct !== null ? `${numero(f.tolerancia_pct)}%` : <Chip tono="peligro">no definida</Chip>}</td>
                <td>
                  {f.actualizado_por} · {hora(f.actualizado_at)}
                </td>
              </tr>
            ))}
          </Tabla>
        ) : (
          <Vacio>Ninguna fruta tiene tipo de pago ni precio para hoy. Mientras tanto, las preboletas nacen como Precio Pactado y piden autorización.</Vacio>
        )}
      </Tarjeta>
      <Tarjeta titulo="Definir o cambiar el precio de hoy">
        <FormPrecioDia frutas={d.frutas} tiposPago={tiposPago} puedeTolerancia={d.puede_tolerancia} accion={guardarPrecioDia.bind(null, id)} />
      </Tarjeta>
      {d.puede_tolerancia ? (
        <Tarjeta titulo="Tolerancias" subtitulo="Sin tolerancia no se pueden crear preboletas de esa fruta en la unidad. No cambia las ya creadas.">
          <Tabla columnas={["Fruta", "Tolerancia actual", "Cambiar"]} minimo={560}>
            {d.frutas.map((f) => (
              <tr key={f.producto_codigo}>
                <td>
                  {f.producto_nombre} <span className="font-mono text-xs text-tenue">{f.producto_codigo}</span>
                </td>
                <td>{f.tolerancia_pct !== null ? `${numero(f.tolerancia_pct)}%` : <Chip tono="peligro">no definida</Chip>}</td>
                <td>
                  <FormAccion accion={guardarTolerancia.bind(null, id, f.producto_codigo)} boton="Guardar" tipoBoton="secundario" className="flex flex-wrap items-center gap-1.5">
                    <input
                      name="tolerancia_pct"
                      type="number"
                      min={0}
                      max={100}
                      step="0.5"
                      required
                      defaultValue={f.tolerancia_pct ?? 10}
                      aria-label={`Tolerancia de ${f.producto_nombre}`}
                      className={`${clasesCampo} w-24`}
                    />
                  </FormAccion>
                </td>
              </tr>
            ))}
          </Tabla>
        </Tarjeta>
      ) : null}
    </>
  );
}
