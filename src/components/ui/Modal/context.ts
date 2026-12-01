import { createContext, useContext } from 'react';

/** Lets `ModalHeader` put the dialog's `aria-labelledby` id on its title. */
export const ModalTitleIdContext = createContext<string | undefined>(undefined);

export const useModalTitleId = () => useContext(ModalTitleIdContext);
