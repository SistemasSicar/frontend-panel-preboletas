/** "Nueva preboleta" en modal, cuando se abre desde Inicio (ruta interceptada). */
import { Modal } from "@/components/Modal";

import { ContenidoNuevaPreboleta } from "../../../preboletas/nueva/contenido";

export default function ModalNuevaPreboleta() {
  return (
    <Modal titulo="Nueva preboleta">
      <ContenidoNuevaPreboleta enModal />
    </Modal>
  );
}
