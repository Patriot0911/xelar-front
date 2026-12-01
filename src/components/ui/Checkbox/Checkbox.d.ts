import { InputHTMLAttributes, ReactNode } from 'react';

export interface ICheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label?: ReactNode;
  /** `md` (default) — 16px box, 13px label; `sm` — 13px box, small mono label, for secondary options inside a row. */
  size?: 'sm' | 'md';
  hint?: string;
  className?: string;
}
