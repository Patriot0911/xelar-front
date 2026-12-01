import { FormHTMLAttributes, PropsWithChildren } from 'react';

export interface IModalBodyProps extends
  PropsWithChildren,
  FormHTMLAttributes<HTMLFormElement> {
  /** Caps the body at the viewport height minus header/footer and scrolls it — for long forms. */
  scrollable?: boolean;
}
