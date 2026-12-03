/**
 * Tipos de la API de Preboletas (espejo de app/esquemas/modelos.py y de openapi.json).
 * Fechas como texto ISO; importes y kilos como número.
 */

export type Rol = "Admin" | "Comprador" | "Basculista";
export type Permiso = "precios_diarios" | "autorizar_precios";
export type EstadoPreboleta = "pendiente" | "en_bascula" | "en_proceso" | "terminado" | "terminado_con_incidencias";
export type TipoIncidencia =
  | "sobre_entrega"
  | "faltante"
  | "cierre_manual"
  | "proveedor_distinto"
  | "sin_preboleta"
  | "cambio_proveedor";
export type EstadoPropuesta = "pendiente" | "autorizada" | "rechazada" | "cancelada" | "resuelta_sola";

export interface PermisoUnidad {
  permiso: Permiso;
  unidad_negocio_id: number;
}

export interface Yo {
  colaborador_id: number;
  nombre: string;
  correo: string;
  unidad_negocio_id: number;
  unidad: string;
  roles: string[];
  permisos: PermisoUnidad[];
  canales: string[];
}

export interface Resumen {
  incidencias: number;
  conciliaciones: number;
  propuestas: number;
  avisos_sin_leer: number;
}

// --------------------------------------------------------------------- catálogos
export interface Unidad {
  id: number;
  nombre: string;
  inicio_operacion_at: string | null;
  opera: boolean;
}

export interface TipoPago {
  id: number;
  clave: string;
  nombre: string;
  activo: boolean;
}

export interface TipoMovimiento {
  clave: string;
  nombre: string;
  badge: string;
  color: string;
}

export interface TipoCaja {
  id: number;
  nombre: string;
  kg_por_caja: number;
  activo: boolean;
  orden: number;
  frutas: { codigo: string; nombre: string }[];
  /** Unidades donde se permite (una caja se ofrece solo si está activa y permitida para la fruta y la unidad). */
  unidades: { id: number; nombre: string }[];
}

export interface ProveedorD365 {
  cuenta: string;
  nombre: string;
  sitio: number | null;
}

export interface FrutaD365 {
  codigo: string;
  nombre: string;
}

/** Qué llenar en la captura al elegir el proveedor (GET /proveedores/{cuenta}/sugerencia). Sin folio. */
export interface SugerenciaProveedor {
  unidad_negocio_id: number | null;
  unidad_origen: "d365" | "ultima_preboleta" | null;
  producto_codigo: string | null;
  producto_nombre: string | null;
  tipo_caja_id: number | null;
  /** Kilos o cajas, como su última preboleta (la cantidad nunca se sugiere). */
  tipo_negociacion: "kilos" | "cajas" | null;
  de_ultima_preboleta: boolean;
}

export interface ColaboradorBreve {
  id: number;
  nombre: string;
  correo: string;
  unidad_negocio_id: number;
  unidad: string;
  roles: string[];
}

export interface ColaboradorAdmin extends ColaboradorBreve {
  canales: string[];
  dispositivos_activos: number;
  permisos: PermisoUnidad[];
}

export interface PrecioDia {
  unidad_negocio_id: number;
  producto_codigo: string;
  fecha: string;
  precio_kg: number | null;
  tipo_pago_id: number | null;
  tipo_pago: string | null;
  tipo_pago_clave: string | null;
  tolerancia_pct: number | null;
}

// --------------------------------------------------------------------- preboletas
export interface PreboletaResumen {
  id: number;
  folio: string;
  unidad_negocio_id: number;
  unidad: string;
  proveedor_cuenta: string;
  proveedor_nombre: string;
  producto_codigo: string;
  producto_nombre: string;
  comprador_id: number;
  comprador: string;
  fecha_llegada: string;
  tipo_negociacion: "kilos" | "cajas";
  tipo_caja_id: number;
  tipo_caja: string;
  kg_por_caja: number;
  kg_negociados: number | null;
  cajas_negociadas: number;
  tolerancia_pct: number;
  cajas_minimas: number;
  cajas_maximas: number;
  multiples_cargas: boolean;
  estado: EstadoPreboleta;
  cargas: number;
  cajas_acumuladas: number;
  kg_recibidos: number;
  precio_kg_efectivo: number | null;
  precio_personalizado: boolean;
  tipo_pago_id_efectivo: number | null;
  tipo_pago_efectivo: string | null;
  /** Clave del tipo vigente (pactado = el precio es un tope). */
  tipo_pago_clave: string | null;
  tipo_pago_personalizado: boolean;
  precio_dia_kg: number | null;
  total_estimado: number | null;
  total_recibido: number;
  incidencias: number;
  incidencias_pendientes: number;
  propuestas_pendientes: number;
  atrasada: boolean;
  cerrada_at: string | null;
  resultado_cierre: string | null;
  creado_at: string;
}

export interface ListaPreboletas {
  elementos: PreboletaResumen[];
  total: number;
  limite: number;
  sin_filtros: boolean;
  atrasadas: number;
}

export interface PreboletaCompleta extends PreboletaResumen {
  proveedor_unidad_id: number | null;
  proveedor_unidad: string | null;
  creado_por: string | null;
  cerrada_por: string | null;
  precio_pactado_kg: number | null;
  tipo_pago_id: number | null;
  tipo_pago_dia_id: number | null;
  tipo_pago_dia: string | null;
  cargas_sin_boleta: number;
  boletas_pendientes: number;
  boletas_completadas: number;
  primera_carga_at: string | null;
  kg_negociados_efectivos: number;
  qr_token: string;
  qr_url: string;
}

export interface Recepcion {
  recepcion_id: number;
  cajas_declaradas: number;
  via: "qr" | "manual";
  basculista_id: number;
  basculista: string;
  ingreso_at: string;
  boleta_id: number | null;
  boleta_folio: string | null;
  placas: string | null;
  estado_boleta: string | null;
  peso_bruto: number | null;
  tara: number | null;
  peso_neto: number | null;
  primera_pesada_at: string | null;
  segunda_pesada_at: string | null;
  boleta_requiere_revision: boolean | null;
  proveedor_distinto: boolean;
  cajas_reales: number | null;
  precio_ajustado_kg: number | null;
  precio_kg_efectivo: number | null;
  importe: number | null;
  tipo_pago_id_efectivo: number | null;
  tipo_pago_efectivo: string | null;
  cancelada: boolean;
  cancelada_at: string | null;
  motivo_cancelacion: string | null;
  cajas_corregidas: boolean;
  cajas_originales: number | null;
  estado_d365: string | null;
  estado_d365_codigo: number | null;
  boleta_cerrada_d365: boolean;
  en_bascula: boolean;
  propuesta_pendiente: boolean;
  por_conciliar: boolean;
}

export interface IncidenciaPreboleta {
  id: number;
  tipo: TipoIncidencia;
  estado: string;
  recepcion_id: number | null;
  boleta_id: number | null;
  boleta_folio: string | null;
  cajas_acumuladas: number | null;
  cajas_limite: number | null;
  cajas_diferencia: number | null;
  proveedor_esperado: string | null;
  proveedor_boleta: string | null;
  comentario: string | null;
  creado_at: string;
  resuelto_at: string | null;
  resuelto_por: string | null;
}

export interface Propuesta {
  id: number;
  estado: EstadoPropuesta;
  unidad_negocio_id: number;
  unidad: string;
  preboleta_id: number;
  folio: string;
  proveedor_nombre: string;
  recepcion_id: number | null;
  boleta_folio: string | null;
  precio_propuesto_kg: number | null;
  tipo_pago_propuesto_id: number | null;
  tipo_pago_propuesto: string | null;
  precio_dia_kg: number | null;
  tipo_pago_dia_id: number | null;
  tipo_pago_dia: string | null;
  tipo_pago_dia_clave: string | null;
  precio_actual_kg: number | null;
  tipo_pago_actual: string | null;
  supera_tope: boolean;
  motivo: string | null;
  propuesto_por_id: number;
  propuesto_por: string;
  propuesto_at: string;
  resuelto_por: string | null;
  resuelto_at: string | null;
  comentario: string | null;
}

export interface PropuestaLista extends Propuesta {
  precio_vigente: number | null;
  tipo_vigente: string | null;
  puede_resolver: boolean;
  es_propia: boolean;
  preboleta_visible: boolean;
}

export interface Movimiento {
  id: number;
  ocurrido_at: string;
  tipo: string;
  tipo_nombre: string;
  badge: string;
  color: string;
  descripcion: string;
  colaborador_id: number | null;
  quien: string;
  boleta_folio: string | null;
}

export interface MovimientoLista extends Movimiento {
  unidad_negocio_id: number;
  preboleta_id: number | null;
  preboleta_folio: string | null;
  recepcion_id: number | null;
  boleta_id: number | null;
  incidencia_id: number | null;
  propuesta_id: number | null;
}

export interface DetallePreboleta {
  preboleta: PreboletaCompleta;
  recepciones: Recepcion[];
  incidencias: IncidenciaPreboleta[];
  propuestas: Propuesta[];
  movimientos: Movimiento[];
  bascula: {
    ocupada: boolean;
    es_esta_preboleta: boolean;
    recepcion_id: number | null;
    preboleta_id: number | null;
    folio: string | null;
  };
  acciones: {
    proponer_precio: boolean;
    proponer_precio_carga: boolean;
    multiples_cargas: boolean;
    cerrar_a_mano: boolean;
    cambiar_comprador: boolean;
    operar_bascula: boolean;
    /** Su comprador o un Admin, y la preboleta pendiente (sin cargas activas ni camión en báscula). */
    editar: boolean;
  };
}

export interface PreboletaPublica {
  folio: string;
  proveedor_nombre: string;
  unidad: string;
  producto_nombre: string;
  fecha_llegada: string;
  cerrada: boolean;
}

// --------------------------------------------------------------------- báscula
export interface Bascula {
  unidad_negocio_id: number;
  unidad: string;
  estatus: "LIBRE" | "OCUPADO";
  opera: boolean;
  inicio_operacion_at: string | null;
  ocupado_at: string | null;
  detalle_visible: boolean;
  recepcion_id: number | null;
  preboleta_id: number | null;
  folio: string | null;
  proveedor_cuenta: string | null;
  proveedor_nombre: string | null;
  cajas_declaradas: number | null;
  incidencia_id: number | null;
  tipo_incidencia: string | null;
  estado_incidencia: string | null;
}

// --------------------------------------------------------------------- incidencias y conciliación
export interface IncidenciaCantidad {
  id: number;
  tipo: "sobre_entrega" | "faltante" | "cierre_manual";
  estado: string;
  unidad_negocio_id: number;
  unidad: string;
  preboleta_id: number;
  folio: string;
  preboleta_visible: boolean;
  proveedor_nombre: string;
  comprador: string;
  cajas_minimas: number;
  cajas_maximas: number;
  cajas_negociadas: number;
  cajas_acumuladas: number | null;
  cajas_limite: number | null;
  cajas_diferencia: number | null;
  boleta_folio: string | null;
  comentario: string | null;
  creado_at: string;
  resuelto_at: string | null;
  resuelto_por: string | null;
}

export interface ConciliacionPendiente {
  incidencia_id: number;
  tipo: "proveedor_distinto" | "sin_preboleta" | "cambio_proveedor";
  unidad_negocio_id: number;
  unidad: string;
  creado_at: string;
  preboleta_sugerida_id: number | null;
  preboleta_sugerida_folio: string | null;
  preboleta_proveedor_nombre: string | null;
  recepcion_sugerida_id: number | null;
  proveedor_esperado: string | null;
  proveedor_boleta: string | null;
  boleta_id: number;
  folio: string;
  proveedor_cuenta: string | null;
  proveedor_nombre: string | null;
  placas: string | null;
  estado_boleta: string;
  peso_bruto: number;
  tara: number;
  peso_neto: number;
  primera_pesada_at: string | null;
  puede_resolver: boolean;
}

export interface ConciliacionResuelta {
  incidencia_id: number;
  tipo: string;
  estado: string;
  unidad_negocio_id: number;
  unidad: string;
  creado_at: string;
  resuelto_at: string | null;
  resuelto_por: string | null;
  comentario: string | null;
  boleta_id: number;
  folio: string;
  proveedor_nombre: string | null;
  peso_bruto: number;
  peso_neto: number;
  conciliada_preboleta_id: number | null;
  conciliada_preboleta_folio: string | null;
}

/** Preboleta que se puede ligar a una boleta por conciliar (sugerencia o resultado de la búsqueda). */
export interface CandidataConciliacion {
  id: number;
  folio: string;
  proveedor_cuenta: string;
  proveedor_nombre: string;
  producto_nombre: string;
  fecha_llegada: string;
  estado: EstadoPreboleta;
  cajas_acumuladas: number;
  cajas_negociadas: number;
  cajas_minimas: number;
  cajas_maximas: number;
  cerrada: boolean;
  mismo_proveedor: boolean;
}

export interface DetalleConciliacion {
  incidencia: {
    id: number;
    tipo: string;
    estado: string;
    unidad_negocio_id: number;
    creado_at: string;
    resuelto_at: string | null;
    comentario: string | null;
    proveedor_esperado: string | null;
    proveedor_boleta: string | null;
    preboleta_sugerida_id: number | null;
    preboleta_sugerida_folio: string | null;
    recepcion_sugerida_id: number | null;
  };
  boleta: {
    id: number;
    folio: string;
    unidad_negocio_id: number;
    unidad: string;
    proveedor_cuenta: string | null;
    proveedor_nombre: string | null;
    placas: string | null;
    chofer: string | null;
    peso_bruto: number;
    tara: number;
    peso_neto: number;
    estado: string;
    estado_d365: string | null;
    estado_d365_codigo: number | null;
    primera_pesada_at: string | null;
    segunda_pesada_at: string | null;
  };
  puede_resolver: boolean;
  /** Pocas sugerencias (hasta 5); las demás se buscan con GET /conciliaciones/{id}/preboletas. */
  preboletas: CandidataConciliacion[];
  /** Todas las de la unidad: también sirven para lo que se encuentre buscando. */
  cargas_sin_boleta: {
    id: number;
    preboleta_id: number;
    cajas_declaradas: number;
    ingreso_at: string;
    via: string;
    en_bascula: boolean;
  }[];
}

// --------------------------------------------------------------------- configuración
export interface PrecioFruta {
  producto_codigo: string;
  producto_nombre: string;
  precio_kg: number | null;
  tipo_pago_id: number | null;
  tipo_pago: string | null;
  tipo_pago_clave: string | null;
  actualizado_por: string | null;
  actualizado_at: string | null;
  tolerancia_pct: number | null;
  tipo_pago_sugerido_id: number;
}

export interface PreciosUnidad {
  unidad_negocio_id: number;
  unidad: string;
  fecha: string;
  frutas: PrecioFruta[];
  dataverse_disponible: boolean;
  puede_tolerancia: boolean;
}

// --------------------------------------------------------------------- avisos
export interface Aviso {
  id: number;
  creado_at: string;
  mensaje: string;
  leida: boolean;
  leida_at: string | null;
  preboleta_id: number | null;
  folio: string | null;
  incidencia_id: number | null;
  incidencia_tipo: string | null;
  propuesta_id: number | null;
  destinatario_id: number;
  destinatario: string;
  entregas: { canal: string; estado: string; error: string | null }[];
}

/** Resultado de una Server Action para mostrar en el formulario. */
export interface EstadoAccion {
  ok?: string;
  error?: string;
  /** Lo capturado, para no perderlo si hubo error. */
  valores?: Record<string, string>;
}
