'use client';

import { useMemo } from 'react';
import Table from '@/components/ui/Table';
import TablePagination from '@/components/ui/Table/TablePagination';
import { ITableColumn } from '@/components/ui/Table/Table';
import { IDiscordBotNotificationModel } from '@/lib/models/discord';
import { GUILD_NOTIFICATIONS_PAGE_SIZE } from '@/lib/constants/guild-notifications';
import { getTwitchEventLabel } from '@/lib/constants/notifications';
import useTableColumns from '@/hooks/shared/useTableColumns';
import { cn, formatDate, formatDateTime } from '@/lib/utils';
import StreamerCell from '@/components/discord/StreamerCell';
import ChannelCell from '@/components/discord/ChannelCell';
import GuildCell from '@/components/discord/GuildCell';
import GameFiltersCell from '@/components/discord/GameFiltersCell';
import { buildNotificationRowActions, getNotificationActionsLabel } from '@/components/discord/notification-row-actions';
import { IBotNotificationsTableProps } from './BotNotificationsTable';

import styles from './styles.module.scss';

const getColumns = (guildId?: string, showGuild?: boolean): ITableColumn<IDiscordBotNotificationModel>[] => [
  {
    key: 'streamer',
    title: 'Streamer',
    render: (row) => <StreamerCell streamer={row.streamerEvent?.streamer} />,
    hideable: false,
  },
  ...(showGuild
    ? [{
      key: 'guild',
      title: 'Server',
      render: (row: IDiscordBotNotificationModel) => <GuildCell guild={row.guild} />,
    }]
    : []),
  {
    key: 'event',
    title: 'Event',
    render: (row) => getTwitchEventLabel(row.streamerEvent?.event),
  },
  {
    key: 'channel',
    title: 'Channel',
    render: (row) => <ChannelCell guildId={row.guild?.discordGuildId ?? guildId ?? ''} channelId={row.channelId} />,
  },
  {
    key: 'status',
    title: 'Status',
    // A paused notification (switched off by the user) reads "paused" whatever its delivery status is.
    render: (row) => {
      const status = row.isDisabled ? 'paused' : row.status;
      return <span className={cn(styles.status, styles[status])}>{status}</span>;
    },
  },
  {
    key: 'games',
    title: 'Games',
    render: (row) => <GameFiltersCell gameFilters={row.gameFilters} />,
  },
  {
    key: 'lastSentAt',
    title: 'Last sent',
    render: (row) => (row.lastSentAt
      ? <time className={styles.mono} dateTime={row.lastSentAt} title={formatDateTime(row.lastSentAt)}>{formatDate(row.lastSentAt)}</time>
      : <span className={styles.muted}>Never</span>),
  },
  {
    key: 'createdAt',
    title: 'Created',
    render: (row) => <span className={styles.mono}>{formatDateTime(row.createdAt)}</span>,
  },
];

const BotNotificationsTable = ({
  guildId,
  showGuild,
  data,
  isLoading,
  page,
  onPageChange,
  emptyText,
  columnsStorageKey,
  onEdit,
  onDelete,
  onDuplicate,
  canDuplicate,
  onToggleEnabled,
}: IBotNotificationsTableProps) => {
  const columns = useMemo(() => getColumns(guildId, showGuild), [guildId, showGuild]);
  const columnsVisibility = useTableColumns(columnsStorageKey, columns);

  const actions = buildNotificationRowActions<IDiscordBotNotificationModel>({
    onEdit,
    onDelete,
    onDuplicate,
    canDuplicate,
    onToggleEnabled,
  });

  return (
    <div className={styles.root}>
      <Table<IDiscordBotNotificationModel>
        columns={columns}
        actions={actions}
        actionsVariant="menu"
        actionsLabel={getNotificationActionsLabel}
        columnsVisibility={columnsVisibility}
        data={data?.items ?? []}
        rowKey="id"
        isLoading={isLoading}
        {...(page !== undefined ? { pageSize: GUILD_NOTIFICATIONS_PAGE_SIZE } : { skeletonRows: 3 })}
        emptyText={emptyText ?? 'No bot message notifications yet'}
      >
        <Table.Header />
        <Table.Body />
      </Table>
      {page !== undefined && onPageChange && (
        <TablePagination
          page={page}
          pageSize={GUILD_NOTIFICATIONS_PAGE_SIZE}
          total={data?.meta.count ?? 0}
          onChange={onPageChange}
        />
      )}
    </div>
  );
};

export default BotNotificationsTable;
