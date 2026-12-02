'use client';

import { useState } from 'react';
import useMyBotNotificationsQuery from '@/hooks/queries/discord/useMyBotNotificationsQuery';
import useMyWebhookNotificationsQuery from '@/hooks/queries/discord/useMyWebhookNotificationsQuery';
import useDeleteDiscordNotificationMutation from '@/hooks/mutations/discord/useDeleteDiscordNotificationMutation';
import useDeleteWebhookNotificationMutation from '@/hooks/mutations/discord/useDeleteWebhookNotificationMutation';
import useToggleNotificationEnabledMutation from '@/hooks/mutations/discord/useToggleNotificationEnabledMutation';
import useClampPage from '@/hooks/shared/useClampPage';
import useListSearch from '@/hooks/shared/useListSearch';
import Tabs from '@/components/ui/Tabs';
import { TabItem } from '@/components/ui/Tabs/Tabs';
import SearchInput from '@/components/ui/SearchInput';
import ListToolbar from '@/components/ui/ListToolbar';
import AddNotificationModal from '@/components/discord/AddNotificationModal';
import EditNotificationModal from '@/components/discord/EditNotificationModal';
import ConfirmModal from '@/components/common/ConfirmModal';
import BotNotificationsTable from '@/components/discord/BotNotificationsTable';
import WebhookNotificationsTable from '@/components/discord/WebhookNotificationsTable';
import { GUILD_NOTIFICATION_TYPE_LABELS, GuildNotificationType } from '@/lib/constants/guild-notifications';
import type { TGuildNotificationRef } from '@/lib/models/discord';

import styles from './styles.module.scss';

// A copy is created in the same server; a personal webhook (no server) has nowhere to be copied to.
const hasServer = (item: { guild?: { discordGuildId: string } | null }) => !!item.guild?.discordGuildId;

/** Every notification the current user created, across servers: search, bot / webhook tabs, pagination. */
const MyNotificationsView = () => {
  const [activeType, setActiveType] = useState<GuildNotificationType>(GuildNotificationType.Bot);
  const [botPage, setBotPage] = useState(1);
  const [webhookPage, setWebhookPage] = useState(1);
  const [editTarget, setEditTarget] = useState<TGuildNotificationRef | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TGuildNotificationRef | null>(null);
  // Kept after close so the modal keeps its copy during the exit animation.
  const [duplicateTemplate, setDuplicateTemplate] = useState<TGuildNotificationRef | null>(null);
  const [isDuplicateOpen, setIsDuplicateOpen] = useState(false);

  // One search for both tabs; a new term starts both lists from page 1.
  const { value, setValue, search } = useListSearch(() => {
    setBotPage(1);
    setWebhookPage(1);
  });

  const botQuery = useMyBotNotificationsQuery(botPage, search);
  const webhookQuery = useMyWebhookNotificationsQuery(webhookPage, search);
  const deleteBot = useDeleteDiscordNotificationMutation();
  const deleteWebhook = useDeleteWebhookNotificationMutation();
  const { toggle: toggleEnabled } = useToggleNotificationEnabledMutation();

  useClampPage(botPage, setBotPage, botQuery.data?.items.length);
  useClampPage(webhookPage, setWebhookPage, webhookQuery.data?.items.length);

  const activeQuery = activeType === GuildNotificationType.Bot ? botQuery : webhookQuery;
  const emptyText = search ? `Nothing matches “${search}”` : undefined;

  const tabs: TabItem<GuildNotificationType>[] = [
    { key: GuildNotificationType.Bot, label: GUILD_NOTIFICATION_TYPE_LABELS[GuildNotificationType.Bot], count: botQuery.data?.meta.count },
    { key: GuildNotificationType.Webhook, label: GUILD_NOTIFICATION_TYPE_LABELS[GuildNotificationType.Webhook], count: webhookQuery.data?.meta.count },
  ];

  const openDuplicate = (template: TGuildNotificationRef) => {
    setDuplicateTemplate(template);
    setIsDuplicateOpen(true);
  };

  // Show the tab the copy belongs to, on its first page.
  const handleCreated = (type: GuildNotificationType) => {
    setActiveType(type);
    if (type === GuildNotificationType.Bot) setBotPage(1);
    else setWebhookPage(1);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const mutation = deleteTarget.type === 'bot' ? deleteBot : deleteWebhook;
    mutation.mutate(deleteTarget.item.id, { onSuccess: () => setDeleteTarget(null) });
  };

  return (
    <div className={styles.root}>
      <ListToolbar
        start={<Tabs<GuildNotificationType> items={tabs} value={activeType} onChange={setActiveType} />}
        end={(
          <SearchInput
            value={value}
            onChange={setValue}
            placeholder="Search by streamer or event"
            label="Search notifications"
            isSearching={activeQuery.isFetching && !activeQuery.isLoading}
          />
        )}
      />

      <div role="tabpanel" aria-label={GUILD_NOTIFICATION_TYPE_LABELS[activeType]}>
        {activeType === GuildNotificationType.Bot ? (
          <BotNotificationsTable
            showGuild
            data={botQuery.data}
            isLoading={botQuery.isLoading}
            page={botPage}
            onPageChange={setBotPage}
            emptyText={emptyText}
            onEdit={(item) => setEditTarget({ type: 'bot', item })}
            onDelete={(item) => setDeleteTarget({ type: 'bot', item })}
            onDuplicate={(item) => openDuplicate({ type: 'bot', item })}
            canDuplicate={hasServer}
            onToggleEnabled={(item) => toggleEnabled({ type: 'bot', item })}
          />
        ) : (
          <WebhookNotificationsTable
            showGuild
            data={webhookQuery.data}
            isLoading={webhookQuery.isLoading}
            page={webhookPage}
            onPageChange={setWebhookPage}
            emptyText={emptyText}
            onEdit={(item) => setEditTarget({ type: 'webhook', item })}
            onDelete={(item) => setDeleteTarget({ type: 'webhook', item })}
            onDuplicate={(item) => openDuplicate({ type: 'webhook', item })}
            canDuplicate={hasServer}
            onToggleEnabled={(item) => toggleEnabled({ type: 'webhook', item })}
          />
        )}
      </div>

      {duplicateTemplate && (
        <AddNotificationModal
          guildId={duplicateTemplate.item.guild?.discordGuildId ?? ''}
          template={duplicateTemplate}
          isOpen={isDuplicateOpen}
          onClose={() => setIsDuplicateOpen(false)}
          onCreated={handleCreated}
        />
      )}

      {editTarget && (
        <EditNotificationModal
          {...(editTarget.type === 'bot'
            ? { type: 'bot' as const, notification: editTarget.item }
            : { type: 'webhook' as const, notification: editTarget.item })}
          guildId={editTarget.item.guild?.discordGuildId ?? ''}
          isOpen
          onClose={() => setEditTarget(null)}
        />
      )}

      <ConfirmModal
        title="Delete notification"
        confirmLabel="Delete"
        confirmVariant="danger"
        description="Are you sure you want to delete this notification? This action cannot be undone."
        isOpen={!!deleteTarget}
        isLoading={deleteBot.isPending || deleteWebhook.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default MyNotificationsView;
