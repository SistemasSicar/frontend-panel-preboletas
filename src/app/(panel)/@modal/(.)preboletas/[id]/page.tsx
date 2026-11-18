/** Detalle de la preboleta en modal, cuando se abre desde Inicio u otra pantalla de primer nivel. */
import { notFound } from "next/navigation";

import { Modal } from "@/components/Modal";

import { ContenidoDetalle } from "../../../preboletas/[id]/contenido";

export default async function ModalDetalle({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return (
    <Modal ancho>
      <ContenidoDetalle id={id} sp={await searchParams} enModal />
    </Modal>
  );
}
