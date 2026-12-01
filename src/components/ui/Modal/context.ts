import { createContext, useContext } from 'react';

interface IModalContext {
  /** Id for the title — the dialog's `aria-labelledby` points at it. */
  titleId?: string;
  /** Closes the modal — used by `Modal.CloseButton` (and the header's close button). */
  onClose?: () => void;
}

export const ModalContext = createContext<IModalContext>({});

export const useModalContext = () => useContext(ModalContext);
