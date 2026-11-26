import { describe, expect, it } from "vitest";

import { ipCliente } from "./ip";

describe("ipCliente (página pública del QR detrás de Apache)", () => {
  it("toma la ÚLTIMA IP de X-Forwarded-For: la que agrega Apache", () => {
    expect(ipCliente("203.0.113.7", null)).toBe("203.0.113.7");
    // El cliente mandó su propio X-Forwarded-For para saltarse el límite: Apache agregó la real al final.
    expect(ipCliente("1.2.3.4, 5.6.7.8, 203.0.113.7", null)).toBe("203.0.113.7");
    expect(ipCliente("1.2.3.4,203.0.113.7 , ", null)).toBe("203.0.113.7");
  });

  it("acepta IPv6", () => {
    expect(ipCliente("2001:db8::1", null)).toBe("2001:db8::1");
  });

  it("sin X-Forwarded-For usa X-Real-IP (desarrollo)", () => {
    expect(ipCliente(null, "192.168.0.20")).toBe("192.168.0.20");
    expect(ipCliente("", "192.168.0.20")).toBe("192.168.0.20");
  });

  it("descarta lo que no parece una IP", () => {
    expect(ipCliente("1.2.3.4, cualquier-cosa", null)).toBe("");
    expect(ipCliente("1.2.3.4\r\nX-Otro: 1", null)).toBe("");
    expect(ipCliente(null, null)).toBe("");
  });
});
