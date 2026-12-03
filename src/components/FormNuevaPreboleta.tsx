"use client";

/**
 * Captura de una preboleta. Calcula al momento las cajas equivalentes y el rango con la tolerancia,
 * y avisa si el precio o el tipo difieren del precio del día (se creará una propuesta). La API
 * vuelve a validar todo: proveedor y fruta en Dataverse, caja permitida (fruta y unidad) y tolerancia.
 * Las cajas que se ofrecen son las activas y permitidas para la fruta y la unidad elegidas (`cajasPermitidas`);
 * si cambia la fruta o la unidad y la caja ya no aplica, se vacía.
 */
import { useEffect, useMemo, useRef, useState, useTransition } from "react";

import { consultarPrecioDia, consultarSugerenciaProveedor } from "@/app/(panel)/acciones-generales";
import { crearPreboleta } from "@/app/(panel)/preboletas/acciones";
import { cajasEquivalentes, difiereDelDia, kilosEquivalentes, rango } from "@/lib/calculos";
import { dinero, numero } from "@/lib/formato";
import {
  aplicarSugerencia,
  type Autollenado,
  cajasPermitidas,
  cajaVigente,
  type CamposSugeribles,
  NEGOCIACION_INICIAL,
  SIN_AUTOLLENADO,
  type TipoNegociacion,
} from "@/lib/sugerencia";
import type { ColaboradorBreve, EstadoAccion, FrutaD365, PrecioDia, ProveedorD365, TipoCaja, TipoPago, Unidad } from "@/lib/tipos";

import { ComboProveedor } from "./ComboProveedor";
import { Aviso, Campo, Casilla, Chip, clasesBoton, clasesCampo } from "./ui";

export function FormNuevaPreboleta({
  unidades,
  frutas,
  cajas,
  tiposPago,
  compradores,
  hoy,
  fechaMinima,
}: {
  unidades: Unidad[];
  frutas: FrutaD365[];
  cajas: TipoCaja[];
  tiposPago: TipoPago[];
  /** Solo para Admin: puede crear para otro comprador. Vacío = la crea para sí. */
  compradores: ColaboradorBreve[];
  hoy: string;
  /** Comprador: hoy. Admin: sin mínimo (puede usar fechas pasadas). */
  fechaMinima?: string;
}) {
  const [proveedor, setProveedor] = useState<ProveedorD365 | null>(null);
  // Unidad, fruta, caja y negociación van juntas: al elegir el proveedor se llenan con su sugerencia (editables).
  const [campos, setCampos] = useState<CamposSugeribles & { auto: Autollenado; nota: boolean }>({
    unidad: "",
    fruta: frutas.length === 1 ? (frutas[0]?.codigo ?? "") : "",
    cajaId: "",
    tipoNegociacion: NEGOCIACION_INICIAL,
    auto: SIN_AUTOLLENADO,
    nota: false,
  });
  const { unidad, fruta, cajaId, tipoNegociacion: tipoNeg } = campos;
  // Lo que se cambia a mano deja de contar como autollenado (otro proveedor ya no lo vacía).
  // Al cambiar unidad o fruta, la caja se queda solo si sigue aplicando.
  const setUnidad = (v: string) =>
    setCampos((c) => ({ ...c, unidad: v, cajaId: cajaVigente(c.cajaId, cajas, c.fruta, v), auto: { ...c.auto, unidad: false } }));
  const setFruta = (v: string) =>
    setCampos((c) => ({ ...c, fruta: v, cajaId: cajaVigente(c.cajaId, cajas, v, c.unidad), auto: { ...c.auto, fruta: false } }));
  const setCajaId = (v: string) => setCampos((c) => ({ ...c, cajaId: v, auto: { ...c.auto, caja: false } }));
  const setTipoNeg = (v: TipoNegociacion) => setCampos((c) => ({ ...c, tipoNegociacion: v, auto: { ...c.auto, tipoNegociacion: false } }));
  const sugerenciaVigente = useRef(0);
  const [cantidad, setCantidad] = useState("");
  const [fecha, setFecha] = useState(hoy);
  const [tipoPago, setTipoPago] = useState("");
  const [precio, setPrecio] = useState("");
  const [precioTocado, setPrecioTocado] = useState(false);
  // Precio del día con la combinación (unidad|fruta|fecha) que lo produjo: si cambia, se ignora el viejo.
  const [consulta, setConsulta] = useState<{ clave: string; dia: PrecioDia | null } | null>(null);
  const [estado, setEstado] = useState<EstadoAccion>({});
  const [enviando, iniciar] = useTransition();

  const cajasFruta = useMemo(() => cajasPermitidas(cajas, fruta, unidad), [cajas, fruta, unidad]);
  const caja = cajasFruta.find((c) => String(c.id) === cajaId);
  const pactado = tiposPago.find((t) => t.clave === "pactado");

  // Precio del día y tolerancia cuando cambian unidad, fruta o fecha.
  const clave = unidad && fruta ? `${unidad}|${fruta}|${fecha}` : "";
  const cargando = clave !== "" && consulta?.clave !== clave;
  const dia = !cargando && clave ? (consulta?.dia ?? null) : null;
  useEffect(() => {
    if (!unidad || !fruta) return;
    let vigente = true;
    void consultarPrecioDia(Number(unidad), fruta, fecha).then((d) => {
      if (!vigente) return;
      setConsulta({ clave: `${unidad}|${fruta}|${fecha}`, dia: d });
      // Se precarga el precio y el tipo del día, salvo que la persona ya haya capturado otro.
      if (!precioTocado) {
        setPrecio(d?.precio_kg != null ? String(d.precio_kg) : "");
        setTipoPago(d?.tipo_pago_id != null ? String(d.tipo_pago_id) : "");
      }
    });
    return () => {
      vigente = false;
    };
  }, [unidad, fruta, fecha, precioTocado]);

  const n = Number(cantidad);
  const cajasN = caja ? cajasEquivalentes(tipoNeg, n, caja.kg_por_caja) : 0;
  const tolerancia = dia?.tolerancia_pct ?? null;
  const r = tolerancia !== null && cajasN > 0 ? rango(cajasN, tolerancia) : null;
  const sinDia = dia !== null && dia.precio_kg === null;
  const precioN = precio ? Number(precio) : null;
  const tipoN = sinDia ? (pactado?.id ?? null) : tipoPago ? Number(tipoPago) : null;
  const propuesta = dia !== null && difiereDelDia(precioN, tipoN, dia);
  const superaTope = !sinDia && dia?.tipo_pago_clave === "pactado" && precioN !== null && dia.precio_kg !== null && precioN > dia.precio_kg;
  const sitioDistinto = proveedor?.sitio != null && unidad !== "" && Number(unidad) !== proveedor.sitio;

  return (
    <form
      className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        // Sin precio del día el tipo va fijo como Precio Pactado (el select está deshabilitado).
        if (sinDia && pactado) datos.set("tipo_pago_id", String(pactado.id));
        iniciar(async () => setEstado(await crearPreboleta(datos)));
      }}
    >
      <Campo
        etiqueta="Proveedor (búsqueda en D365)"
        className="col-span-full sm:col-span-2"
        ayuda={
          proveedor ? (
            <>
              {proveedor.sitio
                ? `Sitio en D365: ${unidades.find((u) => u.id === proveedor.sitio)?.nombre ?? proveedor.sitio}`
                : "Sin sitio en D365: elige la unidad"}
              {campos.nota ? " · Datos tomados de su última preboleta (puedes cambiarlos)" : ""}
            </>
          ) : undefined
        }
      >
        <ComboProveedor
          nombre="proveedor_cuenta"
          alElegir={(p) => {
            setProveedor(p);
            const n = ++sugerenciaVigente.current;
            if (!p) {
              setCampos((c) => ({ ...c, nota: false }));
              return;
            }
            // Solo al elegir (no mientras se escribe). Si cambia de proveedor, se vuelve a llenar con el nuevo.
            void consultarSugerenciaProveedor(p.cuenta, p.sitio).then((s) => {
              if (n !== sugerenciaVigente.current) return; // ya eligió otro proveedor
              setCampos((c) => {
                const r = aplicarSugerencia(c, c.auto, s, { unidades, frutas, cajas });
                return { ...r.campos, auto: r.auto, nota: r.nota };
              });
            });
          }}
        />
      </Campo>
      <Campo etiqueta="Unidad destino" ayuda={sitioDistinto ? <span className="text-alerta">Distinta al sitio del proveedor: quedará registrado.</span> : undefined}>
        <select name="unidad_negocio_id" required value={unidad} onChange={(e) => setUnidad(e.target.value)} className={clasesCampo}>
          <option value="">Elige la unidad</option>
          {unidades.map((u) => (
            <option key={u.id} value={u.id}>
              {u.nombre}
            </option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="Fruta">
        <select
          name="producto_codigo"
          required
          value={fruta}
          onChange={(e) => setFruta(e.target.value)}
          className={clasesCampo}
        >
          <option value="">Elige la fruta</option>
          {frutas.map((f) => (
            <option key={f.codigo} value={f.codigo}>
              {f.nombre}
            </option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="Caja" ayuda={fruta && !cajasFruta.length ? `Ninguna caja permitida para esta fruta${unidad ? " en esta unidad" : ""}: pídela al Admin.` : undefined}>
        <select name="tipo_caja_id" required value={cajaId} onChange={(e) => setCajaId(e.target.value)} className={clasesCampo}>
          <option value="">Elige la caja</option>
          {cajasFruta.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre} ({numero(c.kg_por_caja)} kg)
            </option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="Negociación">
        <select name="tipo_negociacion" value={tipoNeg} onChange={(e) => setTipoNeg(e.target.value as TipoNegociacion)} className={clasesCampo}>
          <option value="kilos">En kilos</option>
          <option value="cajas">En cajas</option>
        </select>
      </Campo>
      <Campo etiqueta={tipoNeg === "kilos" ? "Kilos" : "Cajas"}>
        <input
          name="cantidad"
          type="number"
          inputMode="decimal"
          min={1}
          step={tipoNeg === "kilos" ? "0.01" : "1"}
          required
          value={cantidad}
          onChange={(e) => setCantidad(e.target.value)}
          className={clasesCampo}
        />
      </Campo>
      <Campo etiqueta={tipoNeg === "kilos" ? "Cajas equivalentes" : "Kilos equivalentes"}>
        <input
          readOnly
          tabIndex={-1}
          value={caja && n > 0 ? (tipoNeg === "kilos" ? numero(cajasN) : `${numero(kilosEquivalentes(cajasN, caja.kg_por_caja))} kg`) : "—"}
          className={`${clasesCampo} numeros bg-superficie-2 font-semibold`}
        />
      </Campo>
      <Campo etiqueta="Fecha de llegada">
        <input name="fecha_llegada" type="date" required min={fechaMinima} value={fecha} onChange={(e) => setFecha(e.target.value)} className={clasesCampo} />
      </Campo>
      {compradores.length ? (
        <Campo etiqueta="Comprador" ayuda="Vacío = tú">
          <select name="comprador_id" defaultValue="" className={clasesCampo}>
            <option value="">Yo</option>
            {compradores.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre} · {c.unidad}
              </option>
            ))}
          </select>
        </Campo>
      ) : null}
      <Campo etiqueta="Tipo de pago">
        <select
          name="tipo_pago_id"
          value={sinDia ? String(pactado?.id ?? "") : tipoPago}
          disabled={sinDia}
          onChange={(e) => {
            setTipoPago(e.target.value);
            setPrecioTocado(true);
          }}
          className={clasesCampo}
        >
          <option value="">Del día</option>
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
        <input
          name="precio_kg"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.0001"
          value={precio}
          placeholder={sinDia ? "Vacío: esperar el precio del día" : ""}
          onChange={(e) => {
            setPrecio(e.target.value);
            setPrecioTocado(true);
          }}
          className={clasesCampo}
        />
      </Campo>
      <div className="col-span-full">
        <Casilla nombre="multiples_cargas" texto="Múltiples cargas (llegará en varios camiones)" />
      </div>
      {propuesta ? (
        <Campo etiqueta="Motivo del precio (opcional)" className="col-span-full">
          <input name="motivo" maxLength={500} placeholder="Por qué este precio" className={clasesCampo} />
        </Campo>
      ) : null}

      <div className="col-span-full">
        {!unidad || !fruta ? (
          <Aviso tono="neutro">Elige el proveedor, la unidad y la fruta para ver el precio del día y la tolerancia.</Aviso>
        ) : dia ? (
          <Aviso tono={tolerancia === null ? "peligro" : "neutro"}>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                Precio del día:{" "}
                <b>{dia.precio_kg !== null ? `${dia.tipo_pago} · ${dinero(dia.precio_kg)}/kg` : "sin asignar"}</b>
              </span>
              <span>
                Tolerancia: <b>{tolerancia !== null ? `${numero(tolerancia)}%` : "no definida (pídela al Admin)"}</b>
              </span>
              {r ? (
                <span>
                  Rango <b>{r.minimo}–{r.maximo}</b> cajas
                </span>
              ) : null}
            </span>
            {sinDia ? (
              <span className="mt-1 flex flex-wrap items-center gap-2">
                <Chip tono="alerta">Sin precio del día</Chip>
                {precioN
                  ? "Será Precio Pactado con el precio que capturaste y requiere autorización."
                  : "Puedes dejar el precio vacío: la preboleta tomará el tipo de pago y el precio en cuanto se definan."}
              </span>
            ) : propuesta ? (
              <span className="mt-1 flex flex-wrap items-center gap-2">
                <Chip tono="alerta">Se creará una propuesta</Chip>
                Cambiaste el precio o el tipo del día. Mientras no se autorice, aplica el del día.
                {superaTope ? <Chip tono="peligro">Supera el tope</Chip> : null}
              </span>
            ) : null}
          </Aviso>
        ) : cargando ? (
          <Aviso tono="neutro">Consultando el precio del día…</Aviso>
        ) : (
          <Aviso tono="alerta">No se pudo consultar el precio del día. Puedes capturar; la API lo vuelve a validar.</Aviso>
        )}
      </div>

      <div className="col-span-full flex flex-wrap gap-2">
        <button type="submit" className={clasesBoton.primario} disabled={enviando || !proveedor}>
          {enviando ? "Creando…" : "Crear preboleta"}
        </button>
      </div>
      {estado.error ? (
        <div className="col-span-full">
          <Aviso>{estado.error}</Aviso>
        </div>
      ) : null}
    </form>
  );
}
