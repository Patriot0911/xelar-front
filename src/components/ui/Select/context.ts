import { RefObject, createContext, useContext } from 'react';

export interface ISelectOption<T = string, K = string> {
  value: T;
  label: K;
}

export interface ISelectContext<O extends ISelectOption<T, K>, T = string, K = string> {
  options: O[];
  value: T | undefined;
  selectedOption: O | undefined;
  onChange: (value: T) => void;
  isOpen: boolean;
  toggle: () => void;
  close: () => void;
  showError: boolean;
  showTouched: boolean;
  searchable: boolean;
  search: string;
  setSearch: (value: string) => void;
  /** The field box — the options list is aligned to it. */
  anchorRef: RefObject<HTMLDivElement | null>;
  /** The options list in its portal — counted as "inside" for click-outside. */
  areaRef: RefObject<HTMLDivElement | null>;
}

export const SelectContext = createContext<ISelectContext<ISelectOption<any, any>> | null>(null);

export const useSelectContext = <O extends ISelectOption<string, string>>() => {
  const ctx = useContext(SelectContext);
  if (!ctx) {
    throw new Error('useSelectContext must be used within Select');
  }
  return ctx as ISelectContext<O>;
};
