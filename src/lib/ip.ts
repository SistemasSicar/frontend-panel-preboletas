/**
 * IP de quien abre la página pública del QR, para que el límite por minuto de la API sea por persona.
 *
 * El panel está detrás de UN proxy inverso (Apache), que AGREGA la IP real al FINAL de X-Forwarded-For.
 * Lo que venga antes lo puede escribir el propio cliente, así que solo se confía en el último valor.
 * Sin X-Forwarded-For (desarrollo, sin Apache) se usa X-Real-IP si viene.
 */

// IPv4 o IPv6 (sin puerto): solo dígitos, letras hex, punto y dos puntos. Lo demás se descarta.
const IP_VALIDA = /^[0-9A-Fa-f:.]{2,45}$/;

export function ipCliente(xForwardedFor: string | null, xRealIp: string | null): string {
  const ultima = (xForwardedFor ?? "")
    .split(",")
    .map((parte) => parte.trim())
    .filter(Boolean)
    .at(-1);
  const candidata = ultima ?? xRealIp?.trim() ?? "";
  return IP_VALIDA.test(candidata) ? candidata : "";
}
