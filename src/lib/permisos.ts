/**
 * Qué ve y qué puede hacer cada rol en el panel. La API es la que decide de verdad (responde
 * 403/404); esto solo evita ofrecer pantallas y botones que fallarían. Lógica pura y probada.
 */
import type { Resumen, Yo } from "./tipos";

export const esAdmin = (yo: Yo) => yo.roles.includes("Admin");
export const esComprador = (yo: Yo) => yo.roles.includes("Comprador");
export const esBasculista = (yo: Yo) => yo.roles.includes("Basculista");

export function tienePermiso(yo: Yo, permiso: "precios_diarios" | "autorizar_precios", unidad: number): boolean {
  return esAdmin(yo) || yo.permisos.some((p) => p.permiso === permiso && p.unidad_negocio_id === unidad);
}

/** Unidades donde puede capturar el precio del día (vacío para Admin = todas). */
export function unidadesConPermiso(yo: Yo, permiso: "precios_diarios" | "autorizar_precios"): number[] {
  return yo.permisos.filter((p) => p.permiso === permiso).map((p) => p.unidad_negocio_id);
}

export const puedeCrearPreboleta = (yo: Yo) => esAdmin(yo) || esComprador(yo);

/**
 * Fecha de llegada más temprana que puede elegir (YYYY-MM-DD): el comprador, hoy (México); el Admin,
 * cualquiera, también pasadas (sin mínimo). La API aplica la misma regla (400 fecha_pasada).
 */
export function fechaMinimaLlegada(yo: Yo, hoy: string): string | undefined {
  return esAdmin(yo) ? undefined : hoy;
}

/** Autoriza propuestas de precio: Admin o `autorizar_precios` en alguna unidad. */
export const puedeAutorizarPropuestas = (yo: Yo) => esAdmin(yo) || unidadesConPermiso(yo, "autorizar_precios").length > 0;

/**
 * Propuestas de precio (la API filtra: Admin, `autorizar_precios` en la unidad, quien la propuso y el comprador
 * dueño de la preboleta). Un comprador ve al menos las suyas; un basculista sin el permiso nunca ve ninguna.
 */
export const puedeVerPropuestas = (yo: Yo) => esComprador(yo) || puedeAutorizarPropuestas(yo);
export const puedeBuscarEnD365 = (yo: Yo) => puedeCrearPreboleta(yo) || unidadesConPermiso(yo, "precios_diarios").length > 0;

export interface Pestana {
  href: string;
  texto: string;
  /** Número rojo de pendientes (0 = no se muestra). */
  pendientes: number;
}

/** Pestañas por rol, como en el prototipo. */
export function pestanas(yo: Yo, r: Resumen): Pestana[] {
  const lista: Pestana[] = [{ href: "/", texto: "Inicio", pendientes: 0 }];
  if (esAdmin(yo) || esComprador(yo)) lista.push({ href: "/incidencias", texto: "Incidencias", pendientes: r.incidencias });
  lista.push({ href: "/conciliacion", texto: "Conciliación", pendientes: r.conciliaciones });
  if (puedeVerPropuestas(yo)) lista.push({ href: "/propuestas", texto: "Propuestas", pendientes: r.propuestas });
  lista.push(
    { href: "/historial", texto: "Historial", pendientes: 0 },
    { href: "/avisos", texto: "Avisos", pendientes: r.avisos_sin_leer },
  );
  if (esAdmin(yo) || unidadesConPermiso(yo, "precios_diarios").length > 0) {
    lista.push({ href: "/configuracion", texto: "Configuración", pendientes: 0 });
  }
  return lista;
}

/** Pestaña activa para una ruta ("/preboletas/12" queda en Inicio). */
export function pestanaActiva(ruta: string, lista: Pestana[]): string {
  const coincidencias = lista.filter((p) => p.href !== "/" && (ruta === p.href || ruta.startsWith(`${p.href}/`)));
  return coincidencias[0]?.href ?? "/";
}

/** Texto del alcance de la lista de preboletas. */
export function alcancePreboletas(yo: Yo): string {
  if (esAdmin(yo)) return "Todas";
  if (esComprador(yo) && esBasculista(yo)) return `Las tuyas y las de ${yo.unidad}`;
  if (esComprador(yo)) return "Las tuyas";
  return `Las de ${yo.unidad}`;
}
