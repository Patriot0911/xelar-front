import ActionsMenu from '../../ActionsMenu';
import { cn } from '@/lib/utils';
import { ITableAction } from '../Table';
import { TableActionCellProps } from './TableActionCell';

import styles from './styles.module.scss';

const isActionDisabled = <T,>(action: ITableAction<T>, row: T) =>
  typeof action.disabled === 'function' ? action.disabled(row) : (action.disabled ?? false);

const TableActionCell = <T,>({ actions, row, variant, label }: TableActionCellProps<T>) => {
  const rowActions = actions.filter((action) => !action.hidden?.(row));

  return (
    // Clicks in the actions cell (and the menu trigger) never count as a row click.
    <td className={styles.td} onClick={(e) => e.stopPropagation()}>
      <div className={styles.cell}>
        {variant === 'menu' ? (
          rowActions.length > 0 && (
            <ActionsMenu
              size="sm"
              label={label}
              items={rowActions.map((action) => ({
                key: action.key,
                label: action.label,
                icon: action.icon,
                variant: action.variant === 'danger' ? 'danger' : 'default',
                disabled: isActionDisabled(action, row),
                separatorBefore: action.separatorBefore,
                onSelect: () => action.onClick(row),
              }))}
            />
          )
        ) : (
          rowActions.map((action) => (
            <button
              key={action.key}
              type="button"
              aria-label={action.label}
              disabled={isActionDisabled(action, row)}
              className={cn(
                styles.btn,
                action.variant === 'danger'  && styles['btn-danger'],
                action.variant === 'primary' && styles['btn-primary'],
              )}
              onClick={() => action.onClick(row)}
            >
              {action.icon}
            </button>
          ))
        )}
      </div>
    </td>
  );
};

export default TableActionCell;
