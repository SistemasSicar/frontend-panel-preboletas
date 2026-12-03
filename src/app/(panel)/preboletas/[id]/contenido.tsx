/**
 * Detalle de una preboleta: datos, avance de cajas, báscula, cargas, incidencias, propuestas e
 * historial. Las acciones que se muestran salen de `acciones` de la API (lo que este rol puede hacer).
 *
 * Se usa como página completa (/preboletas/[id]) y dentro del modal que se abre desde Inicio
 * (@modal/(.)preboletas/[id]); `enModal` oculta el enlace de regreso.
 */
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { CompartirQR } from "@/components/CompartirQR";
import { FormEditarPreboleta } from "@/components/FormEditarPreboleta";
import { BotonAccion, Desplegable, FormAccion } from "@/components/formularios";
import { IconoActualizar, IconoEditar, IconoPrecio } from "@/components/Iconos";
import { TablaMovimientos } from "@/components/TablaMovimientos";
import {
  Aviso,
  BarraProgreso,
  Campo,
  Casilla,
  Chip,
  ChipEstado,
  ChipIncidencia,
  clasesCampo,
  Datos,
  Encabezado,
  Mono,
  Tabla,
  Tarjeta,
  Vacio,
} from "@/components/ui";
import * as api from "@/lib/api";
import { fechaMinimaEdicion, valoresActuales } from "@/lib/edicion";
import { dinero, ESTADO_INCIDENCIA, fecha, fechaHora, hora, hoyMexico, kg, numero, precioTxt } from "@/lib/formato";
import { fechaMinimaLlegada, puedeVerPropuestas } from "@/lib/permisos";
import { obtenerSesion } from "@/lib/sesion-servidor";
import { cajasPermitidas } from "@/lib/sugerencia";
import type { DetallePreboleta, EstadoAccion, Propuesta, Recepcion, TipoPago } from "@/lib/tipos";

import {
  actualizarBoleta,
  cambiarComprador,
  cambiarMultiples,
  cancelarEntrada,
  cerrarAMano,
  corregirCajas,
  editarPreboleta,
  indicarPeso,
  proponerPrecio,
  proponerPrecioCarga,
} from "../acciones";

export async function ContenidoDetalle({
  id,
  sp,
  enModal = false,
}: {
  id: number;
  sp: Record<string, string | undefined>;
  enModal?: boolean;
}) {
  const r = await api.cargarSeguro(() => api.preboleta(id));
  if (r.datos === null) {
    if (r.estado === 404) notFound();
    return <Aviso>{r.error}</Aviso>;
  }
  const d = r.datos;
  const pb = d.preboleta;
  const [tiposPago, compradores, cajas] = await Promise.all([
    api.tiposPago(),
    d.acciones.cambiar_comprador ? api.colaboradores({ rol: "Comprador" }) : Promise.resolve([]),
    // Para editar: solo las cajas activas y permitidas para la fruta y la unidad de la preboleta.
    d.acciones.editar
      ? api.tiposCaja({ producto_codigo: pb.producto_codigo, unidad_negocio_id: pb.unidad_negocio_id })
      : Promise.resolve([]),
  ]);
  const { perfil } = await obtenerSesion();
  const verPropuestas = puedeVerPropuestas(perfil);
  const cajasFruta = cajasPermitidas(cajas, pb.producto_codigo, String(pb.unidad_negocio_id));
  const abierta = pb.cerrada_at === null;
  const pendiente = d.propuestas.find((p) => p.estado === "pendiente" && p.recepcion_id === null);

  return (
    <>
      <Encabezado
        volver={enModal ? undefined : { href: "/", texto: "Inicio" }}
        titulo={
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono">{pb.folio}</span> · {pb.proveedor_nombre}
          </span>
        }
        acciones={
          <>
            <ChipEstado estado={pb.estado} />
            {pb.multiples_cargas ? <Chip tono="info">Múltiples cargas</Chip> : null}
            {pb.atrasada ? <Chip tono="peligro">Atrasada</Chip> : null}
          </>
        }
      />
      {sp.creada ? (
        <Aviso tono={sp.propuesta ? "alerta" : "ok"}>
          {pb.folio} creada.
          {sp.propuesta ? " La propuesta de precio quedó en espera de autorización; mientras tanto aplica el precio del día." : ""}
        </Aviso>
      ) : null}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-4">
        <Tarjeta titulo="Negociación">
          <Datos
            filas={[
              ["Unidad", pb.unidad],
              [
                "Proveedor",
                <span key="p" className="flex flex-wrap items-center gap-1.5">
                  {pb.proveedor_nombre} <Mono>{pb.proveedor_cuenta}</Mono>
                  {pb.proveedor_unidad && pb.proveedor_unidad_id !== pb.unidad_negocio_id ? (
                    <Chip tono="alerta">sitio D365: {pb.proveedor_unidad}</Chip>
                  ) : null}
                </span>,
              ],
              ["Fruta / caja", `${pb.producto_nombre} · ${pb.tipo_caja} (${numero(pb.kg_por_caja)} kg)`],
              [
                "Negociado",
                `${pb.kg_negociados !== null ? `${kg(pb.kg_negociados)} = ` : ""}${numero(pb.cajas_negociadas)} cajas · tolerancia ${numero(pb.tolerancia_pct)}% → ${pb.cajas_minimas}–${pb.cajas_maximas}`,
              ],
              ["Comprador", pb.comprador],
              ["Llegada", `${fecha(pb.fecha_llegada)} (creada ${fechaHora(pb.creado_at)}${pb.creado_por && pb.creado_por !== pb.comprador ? ` por ${pb.creado_por}` : ""})`],
              [
                "Precio vigente",
                <span key="pv" className="flex flex-wrap items-center gap-1.5">
                  {pb.precio_kg_efectivo !== null ? (
                    <>
                      {precioTxt(pb.precio_kg_efectivo, pb.tipo_pago_clave)} · {pb.tipo_pago_efectivo}
                      <Chip tono={pb.precio_personalizado ? "ok" : "neutro"}>{pb.precio_personalizado ? "pactado autorizado" : "del día"}</Chip>
                    </>
                  ) : (
                    <Chip tono="alerta">Sin precio: tomará el del día cuando se defina</Chip>
                  )}
                </span>,
              ],
              ...(pendiente
                ? ([
                    [
                      "Precio propuesto",
                      <span key="pp">
                        {pendiente.precio_propuesto_kg !== null ? dinero(pendiente.precio_propuesto_kg) + "/kg" : "mismo precio"}
                        {pendiente.tipo_pago_propuesto ? ` · ${pendiente.tipo_pago_propuesto}` : ""} — esperando autorización
                        {pendiente.supera_tope ? (
                          <>
                            {" "}
                            <Chip tono="peligro">Supera el tope</Chip>
                          </>
                        ) : null}
                      </span>,
                    ],
                  ] as [string, ReactNode][])
                : []),
              ["Total estimado", dinero(pb.total_estimado)],
              ["Recibido", `${kg(pb.kg_recibidos)} · ${dinero(pb.total_recibido)}`],
              ...(pb.cerrada_at
                ? ([["Cierre", `${fechaHora(pb.cerrada_at)}${pb.cerrada_por ? ` a mano por ${pb.cerrada_por}` : " automático"}`]] as [string, string][])
                : []),
            ]}
          />
          <div>
            <p className="text-[13px]">
              Cajas acumuladas: <b>{numero(pb.cajas_acumuladas)}</b> de {numero(pb.cajas_negociadas)}
            </p>
            <BarraProgreso acumulado={pb.cajas_acumuladas} minimo={pb.cajas_minimas} maximo={pb.cajas_maximas} />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <CompartirQR
              url={pb.qr_url}
              token={pb.qr_token}
              folio={pb.folio}
              proveedor={pb.proveedor_nombre}
              unidad={pb.unidad}
              fruta={pb.producto_nombre}
              fecha={pb.fecha_llegada}
              cerrada={!abierta}
            />
            {d.acciones.multiples_cargas ? (
              <BotonAccion
                accion={cambiarMultiples.bind(null, id, !pb.multiples_cargas)}
                texto={pb.multiples_cargas ? "Quitar múltiples cargas" : "Activar múltiples cargas"}
              />
            ) : null}
          </div>
          <div className="grid gap-2">
            {d.acciones.editar ? (
              <Desplegable texto="Editar" icono={<IconoEditar />} titulo="Cambiar cantidad, caja o fecha de llegada">
                <FormEditarPreboleta
                  accion={editarPreboleta.bind(null, id)}
                  folio={pb.folio}
                  actual={valoresActuales(pb)}
                  tolerancia={pb.tolerancia_pct}
                  cajas={cajasFruta}
                  fechaMinima={fechaMinimaEdicion(fechaMinimaLlegada(perfil, hoyMexico()), pb.fecha_llegada)}
                />
              </Desplegable>
            ) : null}
            {d.acciones.proponer_precio ? (
              <Desplegable texto="Proponer precio / tipo">
                <FormPropuesta accion={proponerPrecio.bind(null, id)} tiposPago={tiposPago} d={d} />
              </Desplegable>
            ) : null}
            {d.acciones.cerrar_a_mano ? (
              <Desplegable texto="Cerrar a mano" tipo="peligro">
                <FormAccion accion={cerrarAMano.bind(null, id)} boton="Cerrar preboleta" tipoBoton="peligro">
                  <p className="text-[13px]">
                    Lleva {pb.cajas_acumuladas} de {pb.cajas_negociadas} cajas ({pb.cajas_minimas}–{pb.cajas_maximas}). Quedará
                    registrada como incidencia «Cierre a mano»
                    {pb.cajas_acumuladas < pb.cajas_minimas ? " y, por estar abajo del mínimo, también como faltante" : ""}, y se
                    avisa al comprador y a los Admin.
                  </p>
                  <Campo etiqueta="Observación (obligatoria)">
                    <input name="observacion" required maxLength={2000} placeholder="Ej. el proveedor ya no entregará el resto" className={clasesCampo} />
                  </Campo>
                </FormAccion>
              </Desplegable>
            ) : null}
            {d.acciones.cambiar_comprador ? (
              <Desplegable texto="Cambiar comprador">
                <FormAccion accion={cambiarComprador.bind(null, id)} boton="Cambiar">
                  <Campo etiqueta="Nuevo comprador">
                    <select name="comprador_id" required defaultValue="" className={clasesCampo}>
                      <option value="" disabled>
                        Elige…
                      </option>
                      {compradores
                        .filter((c) => c.id !== pb.comprador_id)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nombre} · {c.unidad}
                          </option>
                        ))}
                    </select>
                  </Campo>
                </FormAccion>
              </Desplegable>
            ) : null}
          </div>
        </Tarjeta>

        {d.acciones.operar_bascula ? <TarjetaBascula d={d} /> : null}
      </div>

      <Tarjeta titulo="Cargas (recepciones)">
        {d.recepciones.length ? (
          <Tabla columnas={["#", "Entrada", "Cajas", "Vía", "Boleta", "Estado boleta", "Neto", "Cajas reales", "Precio", "Acción"]} minimo={1100}>
            {d.recepciones.map((rec, i) => (
              <FilaCarga key={rec.recepcion_id} n={i + 1} rec={rec} d={d} tiposPago={tiposPago} />
            ))}
          </Tabla>
        ) : (
          <Vacio>Sin cargas. El basculista la registra con «Indicar peso en báscula».</Vacio>
        )}
      </Tarjeta>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-4">
        <Tarjeta titulo="Incidencias">
          {d.incidencias.length ? (
            <ul className="grid gap-2">
              {d.incidencias.map((inc) => (
                <li key={inc.id} className="grid gap-1 border-t border-linea pt-2 text-[13px] first:border-t-0 first:pt-0">
                  <ChipIncidencia tipo={inc.tipo} estado={inc.estado} />
                  <span className="text-tenue">
                    {inc.cajas_acumuladas !== null ? `${inc.cajas_acumuladas} cajas (límite ${inc.cajas_limite}) · ` : ""}
                    {inc.boleta_folio ? `${inc.boleta_folio} · ` : ""}
                    {fechaHora(inc.creado_at)}
                  </span>
                  {inc.comentario ? (
                    <span>
                      {inc.resuelto_por ? `${inc.resuelto_por}: ` : ""}
                      {inc.comentario}
                    </span>
                  ) : inc.resuelto_por ? (
                    <span className="text-tenue">
                      {ESTADO_INCIDENCIA[inc.estado]} por {inc.resuelto_por}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <Vacio>Sin incidencias.</Vacio>
          )}
        </Tarjeta>
        {/* La API solo manda las propuestas que la persona puede ver (D2); a un basculista sin
            autorizar_precios nunca le llega ninguna: no se le muestra la sección. */}
        {verPropuestas ? (
          <Tarjeta titulo="Propuestas de precio">
            {d.propuestas.length ? (
              <ul className="grid gap-2">
                {d.propuestas.map((p) => (
                  <LineaPropuesta key={p.id} p={p} />
                ))}
              </ul>
            ) : (
              <Vacio>Sin propuestas.</Vacio>
            )}
          </Tarjeta>
        ) : null}
      </div>

      <Tarjeta titulo="Historial" subtitulo="Últimos 30 movimientos de esta preboleta">
        <TablaMovimientos movimientos={d.movimientos} />
      </Tarjeta>
    </>
  );
}

// --------------------------------------------------------------------- piezas
function FormPropuesta({ accion, tiposPago, d }: { accion: (f: FormData) => Promise<EstadoAccion>; tiposPago: TipoPago[]; d: DetallePreboleta }) {
  const pb = d.preboleta;
  return (
    <FormAccion accion={accion} boton="Enviar propuesta" className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] items-end gap-2.5">
      <Campo etiqueta="Tipo de pago">
        <select name="tipo_pago_id" defaultValue={pb.tipo_pago_id_efectivo ?? ""} className={clasesCampo}>
          <option value="">Sin cambio</option>
          {tiposPago
            .filter((t) => t.activo)
            .map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre}
              </option>
            ))}
        </select>
      </Campo>
      <Campo etiqueta="Precio $/kg">
        <input name="precio_kg" type="number" inputMode="decimal" min="0.0001" step="0.0001" required className={clasesCampo} />
      </Campo>
      <Campo etiqueta="Motivo" className="col-span-full">
        <input name="motivo" maxLength={500} placeholder="Por qué este precio" className={clasesCampo} />
      </Campo>
      <p className="col-span-full text-xs text-tenue">
        Se compara contra el precio del día ({pb.precio_dia_kg !== null ? `${pb.tipo_pago_dia ?? ""} ${dinero(pb.precio_dia_kg)}/kg` : "sin asignar"}).
        Igual al del día: se aplica sin autorización.
      </p>
    </FormAccion>
  );
}

function TarjetaBascula({ d }: { d: DetallePreboleta }) {
  const pb = d.preboleta;
  const id = pb.id;
  const enBascula = d.recepciones.find((r) => r.en_bascula);
  return (
    <Tarjeta titulo="Báscula" subtitulo={`Báscula de ${pb.unidad}`}>
      {d.bascula.es_esta_preboleta && enBascula ? (
        <div className="grid gap-2 rounded-[10px] border border-dashed border-acento bg-acento-suave p-3">
          <p className="flex flex-wrap items-center gap-2 text-[13px]">
            <ChipEstado estado="en_bascula" /> {enBascula.cajas_declaradas} cajas indicadas desde {hora(enBascula.ingreso_at)}. Ahora puedes
            generar la boleta en D365 (1ra pesada).
          </p>
          <Desplegable texto="Cancelar entrada" tipo="peligro">
            <FormAccion accion={cancelarEntrada.bind(null, id, enBascula.recepcion_id)} boton="Cancelar entrada" tipoBoton="peligro">
              <Campo etiqueta="Motivo">
                <input name="motivo" required maxLength={2000} placeholder="Ej. el camión se regresó" className={clasesCampo} />
              </Campo>
            </FormAccion>
          </Desplegable>
        </div>
      ) : d.bascula.ocupada ? (
        <Aviso tono="alerta">
          La báscula de {pb.unidad} está ocupada{d.bascula.folio ? ` por ${d.bascula.folio}` : ""}. Se libera con su 1ra pesada.
        </Aviso>
      ) : (
        <div className="grid gap-2 rounded-[10px] border border-dashed border-acento bg-acento-suave p-3">
          <p className="text-[13px]">
            Acumulado {pb.cajas_acumuladas} de {pb.cajas_negociadas} ({pb.cajas_minimas}–{pb.cajas_maximas})
            {pb.cerrada_at ? " · está cerrada: se reabre" : ""}
          </p>
          <FormAccion accion={indicarPeso.bind(null, id)} boton="Registrar entrada" limpiar className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] items-end gap-2.5">
            <Campo etiqueta="Cajas que declara el chofer">
              <input name="cajas" type="number" inputMode="numeric" min={1} step={1} required className={clasesCampo} />
            </Campo>
            <Casilla nombre="multiples_cargas" texto="Múltiples cargas" marcada={pb.multiples_cargas} />
          </FormAccion>
        </div>
      )}
    </Tarjeta>
  );
}

function FilaCarga({ n, rec, d, tiposPago }: { n: number; rec: Recepcion; d: DetallePreboleta; tiposPago: TipoPago[] }) {
  const id = d.preboleta.id;
  const puedeCorregir = d.acciones.operar_bascula && !rec.cancelada && !rec.boleta_cerrada_d365;
  const puedeProponer = d.acciones.proponer_precio_carga && !rec.cancelada;
  // Solo con boleta ligada: se relee por folio en D365 (por si se perdió un cambio).
  const puedeActualizar = rec.boleta_id !== null && rec.boleta_folio !== null;
  return (
    <tr className={rec.cancelada ? "opacity-60" : ""}>
      <td className="numeros">{n}</td>
      <td className="whitespace-nowrap">{fechaHora(rec.ingreso_at)}</td>
      <td className="numeros">
        {rec.cajas_declaradas}
        {rec.cajas_corregidas ? (
          <div>
            <Chip tono="alerta">corregidas ({rec.cajas_originales})</Chip>
          </div>
        ) : null}
      </td>
      <td>{rec.via === "qr" ? "QR" : "Sin QR"}</td>
      <td>
        {rec.boleta_folio ? <Mono>{rec.boleta_folio}</Mono> : rec.en_bascula ? <Chip tono="alerta">en báscula</Chip> : rec.por_conciliar ? <Chip tono="peligro">por conciliar</Chip> : "—"}
      </td>
      <td>
        {rec.cancelada ? (
          <span className="grid gap-0.5">
            <Chip tono="neutro">Cancelada</Chip>
            <span className="text-xs text-tenue">{rec.motivo_cancelacion}</span>
          </span>
        ) : rec.boleta_id ? (
          <span className="text-[12.5px]">
            {rec.estado_boleta} · {rec.estado_d365 ?? rec.estado_d365_codigo ?? ""}
            {rec.boleta_requiere_revision ? (
              <>
                {" "}
                <Chip tono="peligro">anomalía</Chip>
              </>
            ) : null}
          </span>
        ) : (
          "—"
        )}
      </td>
      <td className="numeros whitespace-nowrap">{rec.peso_neto ? kg(rec.peso_neto) : "—"}</td>
      <td className="numeros">{rec.cajas_reales ?? "—"}</td>
      <td className="whitespace-nowrap">
        {precioTxt(rec.precio_kg_efectivo)}
        {rec.precio_ajustado_kg !== null ? (
          <>
            {" "}
            <Chip tono="ok">por boleta</Chip>
          </>
        ) : null}
        {rec.propuesta_pendiente ? (
          <>
            {" "}
            <Chip tono="alerta">prop.</Chip>
          </>
        ) : null}
        {rec.importe !== null ? <div className="text-xs text-tenue">{dinero(rec.importe)}</div> : null}
      </td>
      <td className="min-w-[200px]">
        <div className="grid gap-1.5">
          {puedeActualizar ? (
            <BotonAccion
              accion={actualizarBoleta.bind(null, id, rec.recepcion_id)}
              texto="Actualizar boleta"
              textoEnviando="Consultando D365…"
              titulo={`Trae de D365 los datos actuales de la boleta ${rec.boleta_folio} (por si se perdió un cambio)`}
              icono={<IconoActualizar />}
              mostrarOk
            />
          ) : null}
          {puedeCorregir ? (
            <Desplegable texto="Corregir cajas" icono={<IconoEditar />}>
              <FormAccion accion={corregirCajas.bind(null, id, rec.recepcion_id)} boton="Corregir">
                <Campo etiqueta="Cajas correctas">
                  <input name="cajas" type="number" min={1} step={1} required defaultValue={rec.cajas_declaradas} className={clasesCampo} />
                </Campo>
                <Campo etiqueta="Motivo">
                  <input name="motivo" required maxLength={2000} placeholder="Ej. se contaron mal" className={clasesCampo} />
                </Campo>
                <p className="text-xs text-tenue">Se corrigen hasta que la boleta se cierra en D365.</p>
              </FormAccion>
            </Desplegable>
          ) : null}
          {puedeProponer ? (
            <Desplegable texto="Proponer precio" icono={<IconoPrecio />}>
              <FormAccion accion={proponerPrecioCarga.bind(null, id, rec.recepcion_id)} boton="Enviar">
                <Campo etiqueta="Precio $/kg">
                  <input name="precio_kg" type="number" min="0.0001" step="0.0001" required className={clasesCampo} />
                </Campo>
                <Campo etiqueta="Tipo de pago">
                  <select name="tipo_pago_id" defaultValue="" className={clasesCampo}>
                    <option value="">Sin cambio</option>
                    {tiposPago
                      .filter((t) => t.activo)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.nombre}
                        </option>
                      ))}
                  </select>
                </Campo>
                <Campo etiqueta="Motivo">
                  <input name="motivo" maxLength={500} className={clasesCampo} />
                </Campo>
              </FormAccion>
            </Desplegable>
          ) : null}
        </div>
      </td>
    </tr>
  );
}

function LineaPropuesta({ p }: { p: Propuesta }) {
  const tono = p.estado === "autorizada" ? "ok" : p.estado === "pendiente" ? "alerta" : p.estado === "rechazada" ? "peligro" : "neutro";
  return (
    <li className="grid gap-1 border-t border-linea pt-2 text-[13px] first:border-t-0 first:pt-0">
      <span className="flex flex-wrap items-center gap-1.5">
        <Chip tono={tono}>{ESTADO_INCIDENCIA[p.estado] ?? p.estado}</Chip>
        <span>
          #{p.id} {p.recepcion_id ? `carga #${p.recepcion_id}${p.boleta_folio ? ` (${p.boleta_folio})` : ""}` : "preboleta"}:{" "}
          {p.precio_propuesto_kg !== null ? `${dinero(p.precio_propuesto_kg)}/kg` : "mismo precio"}
          {p.tipo_pago_propuesto ? ` · ${p.tipo_pago_propuesto}` : ""}
        </span>
        {p.supera_tope ? <Chip tono="peligro">Supera el tope</Chip> : null}
      </span>
      <span className="text-tenue">
        Propuso {p.propuesto_por} · {fechaHora(p.propuesto_at)}
        {p.motivo ? ` · ${p.motivo}` : ""}
      </span>
      {p.resuelto_por ? (
        <span className="text-tenue">
          {ESTADO_INCIDENCIA[p.estado] ?? p.estado} por {p.resuelto_por}
          {p.comentario ? `: ${p.comentario}` : ""}
        </span>
      ) : null}
    </li>
  );
}
