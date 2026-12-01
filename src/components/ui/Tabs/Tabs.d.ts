import { ReactNode } from 'react';

export interface TabItem<T extends string = string> {
  key: T;
  label: string;
  count?: number;
  /** Optional leading icon (e.g. a brand mark). */
  icon?: ReactNode;
};

export interface TabsProps<T extends string = string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Accessible name of the tab list. */
  label?: string;
  /** Stretch to the container width with equal tabs — for a segmented choice inside a form. */
  fullWidth?: boolean;
  className?: string;
};
