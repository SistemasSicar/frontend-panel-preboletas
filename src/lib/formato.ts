/**
 * Formatos (es-MX, hora del centro de México) y mensajes de error legibles.
 * Lógica pura: sirve en servidor y cliente, y se prueba con vitest.
 */

export const ZONA = "America/Mexico_City";

const fmtNumero = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 2 });
const fmtDinero = new Intl.NumberFormat("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function numero(valor: number | string | null | undefined): string {
  return fmtNumero.format(Number(valor ?? 0));
}

export function kg(valor: number | string | null | undefined): string {
  return `${numero(valor)} kg`;
}

/** "$1,234.56" o "—". */
export function dinero(valor: number | string | null | undefined): string {
  if (valor === null || valor === undefined || valor === "") return "—";
  return `$${fmtDinero.format(Number(valor))}`;
}

/** "tope $15.00/kg" en Precio Pactado (el precio del día es el tope), "$15.00/kg" o "sin asignar". */
export function precioTxt(precio: number | null | undefined, tipoClave?: string | null): string {
  if (precio === null || precio === undefined) return "sin asignar";
  return `${tipoClave === "pactado" ? "tope " : ""}${dinero(precio)}/kg`;
}

export function fechaHora(valor: string | null | undefined): string {
  if (!valor) return "—";
  return new Intl.DateTimeFormat("es-MX", { dateStyle: "short", timeStyle: "short", timeZone: ZONA }).format(
    new Date(valor),
  );
}

export function hora(valor: string | null | undefined): string {
  if (!valor) return "—";
  return new Intl.DateTimeFormat("es-MX", { hour: "2-digit", minute: "2-digit", timeZone: ZONA }).format(
    new Date(valor),
  );
}

/** Fecha de negocio (YYYY-MM-DD, sin hora) → "11/11/2026". No se convierte de zona: ya es del día de México. */
export function fecha(valor: string | null | undefined): string {
  if (!valor) return "—";
  const [a, m, d] = valor.slice(0, 10).split("-");
  return a && m && d ? `${d}/${m}/${a}` : valor;
}

/** Hoy en México como YYYY-MM-DD (no la fecha del servidor). */
export function hoyMexico(ahora: Date = new Date()): string {
  return ahora.toLocaleDateString("en-CA", { timeZone: ZONA });
}

/** Valor para un <input type="datetime-local"> en hora de México a partir de un instante ISO. */
export function aDatetimeLocal(valor: string | null | undefined): string {
  if (!valor) return "";
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(valor));
  const p = (t: string) => partes.find((x) => x.type === t)?.value ?? "";
  return `${p("year")}-${p("month")}-${p("day")}T${p("hour")}:${p("minute")}`;
}

export const ESTADO_PB: Record<string, string> = {
  pendiente: "Pendiente",
  en_bascula: "En báscula",
  en_proceso: "En proceso",
  terminado: "Terminado",
  terminado_con_incidencias: "Terminado con incidencias",
};

export const TIPO_INCIDENCIA: Record<string, string> = {
  cierre_manual: "Cierre a mano",
  sobre_entrega: "Sobre-entrega",
  faltante: "Faltante",
  proveedor_distinto: "Proveedor distinto",
  sin_preboleta: "Sin preboleta",
  cambio_proveedor: "Cambio de proveedor",
};

export const MOTIVO_CONCILIACION: Record<string, string> = {
  sin_preboleta: "Llegó la 1ra pesada y la báscula estaba libre.",
  proveedor_distinto: "El proveedor de la boleta no es el de la preboleta que estaba en báscula.",
  cambio_proveedor: "La boleta ya estaba ligada y D365 le cambió el proveedor.",
};

export const ESTADO_INCIDENCIA: Record<string, string> = {
  pendiente: "Pendiente",
  autorizada: "Autorizada",
  rechazada: "Rechazada",
  conciliada: "Conciliada",
  descartada: "Descartada",
  cancelada: "Cancelada",
  registrada: "Registrada",
  resuelta_sola: "Resuelta sola",
};

const MENSAJES: Record<string, string> = {
  // Login (Microsoft Entra ID + GET /yo de la API)
  no_asignado: "Tu cuenta no tiene acceso a Preboletas. Solicítalo a Sistemas.",
  rol_insuficiente: "Tu cuenta no tiene un rol de Preboletas (Admin, Comprador o Basculista).",
  sin_vinculacion: "Tu cuenta no está dada de alta como colaborador. Solicita tu alta a Sistemas.",
  correo_duplicado: "Tu correo de Microsoft ya pertenece a otro colaborador. Avisa a Sistemas.",
  login_cancelado: "Cancelaste el inicio de sesión.",
  flujo_invalido: "El inicio de sesión tardó demasiado. Inténtalo de nuevo.",
  state_invalido: "La respuesta de Microsoft no corresponde a este inicio de sesión. Inténtalo de nuevo.",
  codigo_invalido: "Microsoft rechazó el inicio de sesión. Inténtalo de nuevo.",
  sesion_expirada: "Tu sesión expiró. Vuelve a iniciar sesión.",
  token_expirado: "Tu sesión expiró. Vuelve a iniciar sesión.",
  token_audiencia: "El inicio de sesión está mal configurado (el token no es de Preboletas).",
  entra_no_disponible: "Microsoft no responde. Inténtalo en un momento.",
  entra_credencial: "El inicio de sesión está mal configurado (ENTRA_CLIENT_SECRET de Preboletas).",
  sin_consentimiento: "Falta el consentimiento de administrador en Azure para Preboletas. Avisa a Sistemas.",
  tenant_invalido: "Esa cuenta no es de la organización. Entra con tu cuenta de SICAR.",
  core_no_disponible: "No se pudo verificar tu cuenta (CoreAPI no responde). Inténtalo en un momento.",
  error_login: "No se pudo iniciar sesión. Inténtalo de nuevo.",
  // API
  api_no_disponible: "La API de Preboletas no responde. Inténtalo en un momento.",
  bd_no_disponible: "La base de datos no responde. Inténtalo en un momento.",
  dataverse_no_disponible: "Dynamics 365 no responde. Inténtalo en unos segundos.",
  error_interno: "Ocurrió un error inesperado en la API.",
};

/**
 * Mensaje para mostrar. Los de negocio (báscula ocupada, sin tolerancia...) ya vienen redactados
 * por la API, así que se usan tal cual; aquí solo se traducen los de sesión y conexión.
 */
export function mensajeError(codigo: string | null | undefined, respaldo?: string): string {
  if (codigo && MENSAJES[codigo]) return MENSAJES[codigo];
  return respaldo || "Ocurrió un error inesperado.";
}
