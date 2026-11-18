import type { Metadata, Viewport } from "next";
import { Figtree, IBM_Plex_Mono } from "next/font/google";
import { cookies } from "next/headers";
import type { ReactNode } from "react";

import "./globals.css";

// Figtree es el respaldo web de Avenir (Brand Book); IBM Plex Mono para folios y cuentas.
const figtree = Figtree({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--fuente-figtree",
});
const plex = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--fuente-plex" });

export const metadata: Metadata = {
  title: { default: "Preboletas", template: "%s · Preboletas" },
  description: "Negociaciones de fruta, báscula y conciliación con D365 · SiCar Farms",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#141c17" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // El tema elegido con el botón sol/luna se pinta desde el servidor: sin parpadeo.
  const tema = (await cookies()).get("pb_tema")?.value;
  const dataTheme = tema === "oscuro" ? "dark" : tema === "claro" ? "light" : undefined;
  return (
    <html lang="es-MX" data-theme={dataTheme} className={`${figtree.variable} ${plex.variable}`}>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
