import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ContenidoDetalle } from "./contenido";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `PB-${id.padStart(4, "0")}` };
}

/** Detalle como página completa (enlace directo, recarga o desde pantallas sin modal). */
export default async function DetallePreboletaPagina({ params, searchParams }: Props) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return <ContenidoDetalle id={id} sp={await searchParams} />;
}
