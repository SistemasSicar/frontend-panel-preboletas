/**
 * Regla de /api/auth/limpiar: cuándo se puede borrar la sesión. Lógica pura, probada aparte.
 *
 * Solo con `Sec-Fetch-Site` igual a `same-origin` (el panel mismo) o `none` (navegación que inició la persona:
 * barra de direcciones o marcador). `same-site` NO basta: PanelCore y otros servicios están en la misma IP con
 * otro puerto, y una <img src=".../api/auth/limpiar"> desde ahí llegaría como same-site (F4).
 */
export function puedeBorrar(secFetchSite: string | null): boolean {
  return secFetchSite === "same-origin" || secFetchSite === "none";
}
