import { ITableAction, TTableActionsVariant } from '../Table';

export interface TableActionCellProps<T> {
  actions: ITableAction<T>[];
  row: T;
  variant: TTableActionsVariant;
  /** Accessible name of the menu trigger (`variant="menu"`). */
  label?: string;
};
