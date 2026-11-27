/**
 * Regla de /api/auth/limpiar: cuándo se puede borrar la sesión. Lógica pura, probada aparte.
 *
 * Solo con `Sec-Fetch-Site` igual a `same-origin` (el panel mismo) o `none` (navegación que inició la persona:
 * barra de direcciones o marcador). `same-site` NO basta: PanelCore y otros servicios están en la misma IP con
 * otro puerto, y una <img src=".../api/auth/limpiar"> desde ahí llegaría como same-site (F4).
 *
 * Con cualquier otro valor (same-site, cross-site o sin el encabezado) solo si trae una prueba válida, firmada
 * por el servidor para esta sesión (prueba-limpiar.ts). Así un 401 en una navegación que empezó en Teams o en
 * el correo (cadena cross-site) sí borra la sesión (F5).
 */
export function puedeBorrar(secFetchSite: string | null, pruebaOk: boolean): boolean {
  return secFetchSite === "same-origin" || secFetchSite === "none" || pruebaOk;
}
