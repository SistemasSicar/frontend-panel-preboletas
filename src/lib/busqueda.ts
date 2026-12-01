/** Reglas de las búsquedas que se hacen mientras se escribe (sin dependencias de servidor). */

/**
 * Texto que vale la pena mandar a la búsqueda de preboletas por folio o proveedor: sin espacios a los lados,
 * de al menos 2 letras (o un número de folio de cualquier largo) y como mucho 100 caracteres.
 * Devuelve null si todavía no hay que buscar.
 */
export function textoBusquedaPreboleta(texto: string): string | null {
  const t = texto.trim().slice(0, 100);
  if (/^\d+$/.test(t)) return t;
  return t.length >= 2 ? t : null;
}
