/**
 * Cliente de la API de Preboletas. SOLO SERVIDOR: el access_token se toma de la sesión cifrada
 * y nunca se manda al navegador.
 */
import "server-only";

import { headers } from "next/headers";

import { configuracion } from "./config";
import { mensajeError } from "./formato";
import { ipCliente } from "./ip";
import { obtenerSesion, salirDeSesion } from "./sesion-servidor";
import type {
  Aviso,
  Bascula,
  CandidataConciliacion,
  ColaboradorAdmin,
  ColaboradorBreve,
  ConciliacionPendiente,
  ConciliacionResuelta,
  DetalleConciliacion,
  DetallePreboleta,
  FrutaD365,
  IncidenciaCantidad,
  ListaPreboletas,
  MovimientoLista,
  PrecioDia,
  PreciosUnidad,
  PreboletaPublica,
  PropuestaLista,
  ProveedorD365,
  Resumen,
  SugerenciaProveedor,
  TipoCaja,
  TipoMovimiento,
  TipoPago,
  Unidad,
} from "./tipos";

/** Error de la API ({ codigo, mensaje }). El mensaje ya viene listo para mostrar. */
export class ErrorApi extends Error {
  constructor(
    public readonly codigo: string,
    mensaje: string,
    public readonly estado: number,
  ) {
    super(mensaje);
  }
}

type Valor = string | number | boolean | undefined | null;
type Parametros = Record<string, Valor | Valor[]>;

export function query(parametros?: Parametros): string {
  if (!parametros) return "";
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(parametros)) {
    const lista = Array.isArray(v) ? v : [v];
    for (const x of lista) if (x !== undefined && x !== null && x !== "") p.append(k, String(x));
  }
  const texto = p.toString();
  return texto ? `?${texto}` : "";
}

async function respuestaJson<T>(respuesta: Response): Promise<T> {
  if (respuesta.status === 204) return undefined as T;
  const datos = (await respuesta.json().catch(() => ({}))) as { codigo?: string; mensaje?: string };
  if (!respuesta.ok) {
    const codigo = datos.codigo ?? "error_api";
    // Token vencido o inválido (el proxy normalmente lo renueva antes): se borra la sesión (si no, el
    // proxy la seguiría aceptando) y se vuelve a iniciar sesión.
    if (respuesta.status === 401) await salirDeSesion(codigo);
    throw new ErrorApi(codigo, mensajeError(codigo, datos.mensaje), respuesta.status);
  }
  return datos as T;
}

async function llamar<T>(
  metodo: string,
  ruta: string,
  opciones: { cuerpo?: unknown; parametros?: Parametros } = {},
): Promise<T> {
  const cfg = configuracion();
  const sesion = await obtenerSesion();
  let respuesta: Response;
  try {
    respuesta = await fetch(`${cfg.apiUrl}${ruta}${query(opciones.parametros)}`, {
      method: metodo,
      headers: {
        Authorization: `Bearer ${sesion.accessToken}`,
        ...(opciones.cuerpo !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: opciones.cuerpo !== undefined ? JSON.stringify(opciones.cuerpo) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ErrorApi("api_no_disponible", mensajeError("api_no_disponible"), 503);
  }
  return respuestaJson<T>(respuesta);
}

type Resultado<T> = { datos: T; error: null; estado: 200 } | { datos: null; error: string; estado: number };

/** Carga datos para una página y convierte un error de la API en un mensaje visible (sin romper la página). */
export async function cargarSeguro<T>(operacion: () => Promise<T>): Promise<Resultado<T>> {
  try {
    return { datos: await operacion(), error: null, estado: 200 };
  } catch (error) {
    if (error instanceof ErrorApi) return { datos: null, error: error.message, estado: error.estado };
    throw error;
  }
}

const get = <T>(ruta: string, parametros?: Parametros) => llamar<T>("GET", ruta, { parametros });
const post = <T>(ruta: string, cuerpo: unknown = {}) => llamar<T>("POST", ruta, { cuerpo });
const put = <T>(ruta: string, cuerpo: unknown = {}) => llamar<T>("PUT", ruta, { cuerpo });
const patch = <T>(ruta: string, cuerpo: unknown) => llamar<T>("PATCH", ruta, { cuerpo });
const borrar = <T>(ruta: string) => llamar<T>("DELETE", ruta);
type Ok = { ok: boolean };
// Todo segmento variable de una ruta va codificado: un id o código alterado no puede cambiar la ruta.
const e = encodeURIComponent;

// --------------------------------------------------------------------- sesión y catálogos
export const resumen = () => get<Resumen>("/resumen");
export const ticketWs = () => post<{ ticket: string; vence_en_segundos: number }>("/ws/ticket");
export const unidades = () => get<Unidad[]>("/unidades");
export const tiposPago = () => get<TipoPago[]>("/tipos-pago");
export const tiposMovimiento = () => get<TipoMovimiento[]>("/tipos-movimiento");
export const tiposCaja = (p: { producto_codigo?: string; unidad_negocio_id?: number; incluir_inactivas?: boolean } = {}) =>
  get<TipoCaja[]>("/tipos-caja", p);
export const proveedores = (buscar: string) => get<ProveedorD365[]>("/proveedores", { buscar, limite: 10 });
export const sugerenciaProveedor = (cuenta: string, unidadD365: number | null) =>
  get<SugerenciaProveedor>(`/proveedores/${e(cuenta)}/sugerencia`, { unidad_d365: unidadD365 ?? undefined });
export const frutas = (buscar = "") => get<FrutaD365[]>("/frutas", { buscar, limite: 50 });
export const colaboradores = (p: { rol?: string; buscar?: string } = {}) =>
  get<ColaboradorBreve[]>("/colaboradores", p);

// --------------------------------------------------------------------- preboletas
export interface FiltrosPreboletas {
  unidad_negocio_id?: number;
  comprador_id?: number;
  proveedor_cuenta?: string;
  desde?: string;
  hasta?: string;
  estados?: string[];
  limite?: number;
}
export const preboletas = (f: FiltrosPreboletas = {}) => get<ListaPreboletas>("/preboletas", { ...f });
export const preboleta = (id: number) => get<DetallePreboleta>(`/preboletas/${e(id)}`);
export const precioDia = (unidad: number, fruta: string, fecha?: string) =>
  get<PrecioDia>(`/unidades/${e(unidad)}/precio-dia/${e(fruta)}`, { fecha });
export const crearPreboleta = (datos: Record<string, unknown>) =>
  post<{ id: number; folio: string; propuesta_id: number | null }>("/preboletas", datos);
export const cambiarMultiples = (id: number, activar: boolean) =>
  patch<Ok>(`/preboletas/${e(id)}/multiples-cargas`, { activar });
export const cierreManual = (id: number, observacion: string) =>
  post<Ok>(`/preboletas/${e(id)}/cierre-manual`, { observacion });
/** Todo opcional: lo que no se manda no cambia. Solo con la preboleta pendiente (409 si no). */
export interface EdicionPreboleta {
  tipo_negociacion?: "kilos" | "cajas";
  cantidad?: string;
  tipo_caja_id?: number;
  fecha_llegada?: string;
}
export const editarPreboleta = (id: number, datos: EdicionPreboleta) => patch<Ok>(`/preboletas/${e(id)}`, datos);
export const cambiarComprador = (id: number, comprador_id: number) =>
  patch<Ok>(`/preboletas/${e(id)}/comprador`, { comprador_id });
export const proponer = (id: number, datos: { precio_kg?: string; tipo_pago_id?: number; motivo?: string }) =>
  post<{ propuesta_id: number | null }>(`/preboletas/${e(id)}/propuestas`, datos);

// --------------------------------------------------------------------- báscula
export const basculas = () => get<Bascula[]>("/basculas");
export const registrarEntrada = (id: number, cajas: number, multiples_cargas: boolean) =>
  post<{ id: number }>(`/preboletas/${e(id)}/recepciones`, { cajas, via: "manual", multiples_cargas });
export const cancelarEntrada = (recepcion: number, motivo: string) =>
  post<Ok>(`/recepciones/${e(recepcion)}/cancelar`, { motivo });
export const corregirCajas = (recepcion: number, cajas: number, motivo: string) =>
  post<Ok>(`/recepciones/${e(recepcion)}/corregir-cajas`, { cajas, motivo });
/** Relee la boleta de la carga en D365 (la API se la pide a CoreAPI) y la pasa por el motor. */
export const actualizarBoleta = (recepcion: number) =>
  post<{ folio: string; resultado: string; mensaje: string }>(`/recepciones/${e(recepcion)}/actualizar-boleta`);
export const proponerCarga = (recepcion: number, datos: { precio_kg?: string; tipo_pago_id?: number; motivo?: string }) =>
  post<{ propuesta_id: number | null }>(`/recepciones/${e(recepcion)}/propuestas`, datos);

// --------------------------------------------------------------------- incidencias, conciliación y propuestas
export const incidencias = (estado?: string) => get<IncidenciaCantidad[]>("/incidencias", { estado });
export const resolverIncidencia = (id: number, decision: "autorizar" | "rechazar", comentario?: string) =>
  post<Ok>(`/incidencias/${e(id)}/${e(decision)}`, { comentario });
export const conciliaciones = () =>
  get<{ pendientes: ConciliacionPendiente[]; resueltas: ConciliacionResuelta[] }>("/conciliaciones");
export const conciliacion = (id: number) => get<DetalleConciliacion>(`/conciliaciones/${e(id)}`);
export const buscarCandidatas = (id: number, buscar: string) =>
  get<CandidataConciliacion[]>(`/conciliaciones/${e(id)}/preboletas`, { buscar, limite: 20 });
export const vincular = (
  id: number,
  datos: { preboleta_id: number; recepcion_id?: number; cajas_nueva_carga?: number; comentario?: string },
) => post<{ recepcion_id: number }>(`/conciliaciones/${e(id)}/vincular`, datos);
export const descartar = (id: number, comentario: string) =>
  post<Ok>(`/conciliaciones/${e(id)}/descartar`, { comentario });
export const propuestas = (estado?: string) => get<PropuestaLista[]>("/propuestas", { estado });
export const resolverPropuesta = (id: number, decision: "autorizar" | "rechazar", comentario?: string) =>
  post<Ok>(`/propuestas/${e(id)}/${e(decision)}`, { comentario });

// --------------------------------------------------------------------- configuración
export const preciosUnidad = (unidad: number) => get<PreciosUnidad>(`/unidades/${e(unidad)}/precios`);
export const guardarPrecio = (unidad: number, fruta: string, precio_kg: string, tipo_pago_id: number) =>
  put<Ok>(`/unidades/${e(unidad)}/precios/${e(fruta)}`, { precio_kg, tipo_pago_id });
export const guardarTolerancia = (unidad: number, fruta: string, tolerancia_pct: string) =>
  put<Ok>(`/unidades/${e(unidad)}/tolerancias/${e(fruta)}`, { tolerancia_pct });
export const guardarImplementacion = (unidad: number, inicio: string | null) =>
  put<Ok>(`/unidades/${e(unidad)}/implementacion`, { inicio_operacion_at: inicio });
export const crearCaja = (datos: { nombre: string; kg_por_caja: string; orden: number }) =>
  post<{ id: number }>("/tipos-caja", datos);
export const cambiarCaja = (id: number, datos: { activo?: boolean; nombre?: string; kg_por_caja?: string }) =>
  patch<Ok>(`/tipos-caja/${e(id)}`, datos);
export const permitirFruta = (caja: number, fruta: string) => put<Ok>(`/tipos-caja/${e(caja)}/frutas/${e(fruta)}`);
export const quitarFruta = (caja: number, fruta: string) => borrar<Ok>(`/tipos-caja/${e(caja)}/frutas/${e(fruta)}`);
export const permitirUnidad = (caja: number, unidad: number) => put<Ok>(`/tipos-caja/${e(caja)}/unidades/${e(unidad)}`);
export const quitarUnidad = (caja: number, unidad: number) => borrar<Ok>(`/tipos-caja/${e(caja)}/unidades/${e(unidad)}`);
export const colaboradoresAdmin = (buscar?: string) => get<ColaboradorAdmin[]>("/admin/colaboradores", { buscar });
export const cambiarPermiso = (colaborador: number, permiso: string, unidad: number, otorgar: boolean) =>
  (otorgar ? put<Ok> : borrar<Ok>)(`/colaboradores/${e(colaborador)}/permisos/${e(permiso)}/${e(unidad)}`);
export const cambiarCanales = (colaborador: number, correo: boolean, push: boolean) =>
  put<Ok>(`/colaboradores/${e(colaborador)}/canales`, { correo, push });

// --------------------------------------------------------------------- bitácora y avisos
export interface FiltrosMovimientos {
  preboleta_id?: number;
  boleta_id?: number;
  colaborador_id?: number;
  proveedor_cuenta?: string;
  tipos?: string[];
  desde?: string;
  hasta?: string;
  limite?: number;
  desplazamiento?: number;
}
export const movimientos = (f: FiltrosMovimientos) =>
  get<{ elementos: MovimientoLista[]; total: number }>("/movimientos", { ...f });
export const avisos = () => get<Aviso[]>("/notificaciones", { limite: 100 });
export const envios = () => get<Aviso[]>("/notificaciones/envios", { limite: 200 });
export const marcarLeidos = (ids?: number[]) => post<{ marcados: number }>("/notificaciones/leidas", { ids });

// --------------------------------------------------------------------- página pública (sin sesión)
/**
 * Lo que ve el proveedor con su QR. Sin token. Se reenvía la IP de quien abre la página para
 * que el límite por minuto de la API sea por persona y no del servidor del panel.
 */
export async function preboletaPublica(token: string): Promise<PreboletaPublica | null> {
  const cfg = configuracion();
  const h = await headers();
  // La ÚLTIMA de X-Forwarded-For (la agrega Apache); la primera la puede escribir el cliente.
  const ip = ipCliente(h.get("x-forwarded-for"), h.get("x-real-ip"));
  let respuesta: Response;
  try {
    respuesta = await fetch(`${cfg.apiUrl}/publico/qr/${e(token)}`, {
      headers: ip ? { "X-Forwarded-For": ip } : {},
      cache: "no-store",
    });
  } catch {
    throw new ErrorApi("api_no_disponible", mensajeError("api_no_disponible"), 503);
  }
  if (respuesta.status === 404) return null;
  return respuestaJson<PreboletaPublica>(respuesta);
}
