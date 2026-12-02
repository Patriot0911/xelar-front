
import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import styles from './styles.module.scss';

import { ITableProps } from './Table';
import { TableContext } from './context';
import { TableHeader } from './TableHeader';
import { TableBody } from './TableBody';

const Table = <T,>({
  columns,
  actions,
  actionsVariant = 'inline',
  actionsLabel,
  data,
  rowKey,
  isLoading = false,
  pageSize,
  skeletonRows = pageSize ?? 5,
  minRows = pageSize ?? skeletonRows,
  emptyText,
  emptyComponent,
  loadingComponent,
  onRowClick,
  columnsVisibility,
  className,
  children,
}: ITableProps<T>) => {
  const visibleColumns = useMemo(
    () => (columnsVisibility ? columns.filter((col) => columnsVisibility.isVisible(col.key)) : columns),
    [columns, columnsVisibility],
  );

  // Row actions and the column picker share one trailing cell; the actions menu is a single 28px trigger.
  const actionsWidth = !actions?.length ? 0 : actionsVariant === 'menu' ? 52 : actions.length * 32 + 8;
  const trailingWidth = Math.max(actionsWidth, columnsVisibility ? 52 : 0);

  return (
    <TableContext.Provider
      value={{
        columns: visibleColumns,
        allColumns: columns,
        columnsVisibility,
        trailingWidth,
        actions,
        actionsVariant,
        actionsLabel,
        data,
        rowKey,
        isLoading,
        skeletonRows,
        minRows,
        emptyText,
        emptyComponent,
        loadingComponent,
        onRowClick,
      }}
    >
      <div className={cn(styles['table-wrapper'], className)}>
        <table className={styles.table}>
          {children}
        </table>
      </div>
    </TableContext.Provider>
  );
}

Table.Header = TableHeader;
Table.Body = TableBody;

export default Table;
