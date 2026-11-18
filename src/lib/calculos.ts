/**
 * Cálculos de la captura de una preboleta (los mismos que valida la API y la base).
 * Lógica pura: se usa en el formulario para mostrar equivalencias y rangos al momento.
 */

/** Redondeo de mitades hacia arriba, igual que round() de PostgreSQL para positivos. */
export function redondear(valor: number): number {
  return Math.floor(valor + 0.5);
}

/** Cajas negociadas: en kilos, ROUND(kg / kg_por_caja); en cajas, la cantidad. */
export function cajasEquivalentes(tipo: "kilos" | "cajas", cantidad: number, kgPorCaja: number): number {
  if (!(cantidad > 0) || !(kgPorCaja > 0)) return 0;
  return tipo === "kilos" ? redondear(cantidad / kgPorCaja) : redondear(cantidad);
}

/** Kilos equivalentes a una cantidad de cajas. */
export function kilosEquivalentes(cajas: number, kgPorCaja: number): number {
  return cajas > 0 && kgPorCaja > 0 ? cajas * kgPorCaja : 0;
}

/** Rango permitido: mínimo y máximo de cajas con la tolerancia (%). */
export function rango(cajas: number, tolerancia: number): { minimo: number; maximo: number } {
  return {
    minimo: redondear(cajas * (1 - tolerancia / 100)),
    maximo: redondear(cajas * (1 + tolerancia / 100)),
  };
}

/** Escala de la barra de progreso: el máximo + 15 % (o el acumulado si ya lo rebasó). */
export function progreso(acumulado: number, minimo: number, maximo: number) {
  const escala = Math.max(maximo * 1.15, acumulado, 1);
  const pct = (n: number) => Math.min(100, (n / escala) * 100);
  return { lleno: pct(acumulado), minimo: pct(minimo), maximo: pct(maximo), excedido: acumulado > maximo };
}

/** ¿El precio o el tipo capturado difieren del precio del día? (se creará una propuesta) */
export function difiereDelDia(
  precio: number | null,
  tipo: number | null,
  dia: { precio_kg: number | null; tipo_pago_id: number | null } | null,
): boolean {
  if (!dia || dia.precio_kg === null) return precio !== null;
  return (precio !== null && precio !== dia.precio_kg) || (tipo !== null && tipo !== dia.tipo_pago_id);
}

/** Acepta el enlace del QR completo o solo el token. */
export function tokenDeQr(texto: string): string {
  return texto.trim().replace(/\/+$/, "").split("/").pop() ?? "";
}

/** Mensaje para compartir el QR por WhatsApp (solo enlace wa.me; nunca se integra WhatsApp). */
export function mensajeWhatsApp(folio: string, unidad: string, url: string): string {
  return `Hola, este es el QR de tu preboleta ${folio} para ${unidad}. Muéstralo en báscula: ${url}`;
}

export function enlaceWhatsApp(mensaje: string): string {
  return `https://wa.me/?text=${encodeURIComponent(mensaje)}`;
}
