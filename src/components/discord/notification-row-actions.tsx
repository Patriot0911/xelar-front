import { LuCopyPlus, LuPause, LuPencil, LuPlay, LuTrash2 } from 'react-icons/lu';
import type { ITableAction } from '@/components/ui/Table/Table';

interface INotificationRow {
  id: string;
  isDisabled: boolean;
  streamerEvent?: { streamer?: { displayName?: string } } | null;
}

interface INotificationRowActionHandlers<T> {
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
  onDuplicate?: (row: T) => void;
  /** Leaves "Duplicate" out for rows that can't be copied (e.g. a personal webhook with no server to create it in). */
  canDuplicate?: (row: T) => boolean;
  /** Pause / resume without opening the editor. */
  onToggleEnabled?: (row: T) => void;
}

/**
 * Every row action of the bot / webhook notification tables, in menu order. Shown through the table's
 * "more actions" menu (`actionsVariant="menu"`), so new actions are added here rather than as row buttons.
 */
export const buildNotificationRowActions = <T extends INotificationRow>({
  onEdit,
  onDelete,
  onDuplicate,
  canDuplicate,
  onToggleEnabled,
}: INotificationRowActionHandlers<T>): ITableAction<T>[] => [
  { key: 'edit', icon: <LuPencil />, label: 'Edit', onClick: onEdit },
  ...(onDuplicate
    ? [{
      key: 'duplicate',
      icon: <LuCopyPlus />,
      label: 'Duplicate',
      hidden: canDuplicate ? (row: T) => !canDuplicate(row) : undefined,
      onClick: onDuplicate,
    }]
    : []),
  ...(onToggleEnabled
    ? [
      { key: 'pause', icon: <LuPause />, label: 'Pause', hidden: (row: T) => row.isDisabled, onClick: onToggleEnabled },
      { key: 'resume', icon: <LuPlay />, label: 'Resume', hidden: (row: T) => !row.isDisabled, onClick: onToggleEnabled },
    ]
    : []),
  { key: 'delete', icon: <LuTrash2 />, label: 'Delete', variant: 'danger', separatorBefore: true, onClick: onDelete },
];

/** Accessible name of a row's actions menu. */
export const getNotificationActionsLabel = (row: INotificationRow) =>
  `Actions for ${row.streamerEvent?.streamer?.displayName ?? 'notification'}`;
