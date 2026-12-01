import { InputHTMLAttributes, ReactNode } from 'react';

export interface ICheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label?: ReactNode;
  hint?: string;
  className?: string;
}
