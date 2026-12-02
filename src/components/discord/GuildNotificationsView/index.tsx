'use client';

import { useState } from 'react';
import useClampPage from '@/hooks/shared/useClampPage';
import { LuPlus } from 'react-icons/lu';
import Button from '@/components/ui/buttons/Button';
import useGuildBotNotificationsQuery from '@/hooks/queries/discord/useGuildBotNotificationsQuery';
import useGuildWebhookNotificationsQuery from '@/hooks/queries/discord/useGuildWebhookNotificationsQuery';
import useDeleteDiscordNotificationMutation from '@/hooks/mutations/discord/useDeleteDiscordNotificationMutation';
import useDeleteWebhookNotificationMutation from '@/hooks/mutations/discord/useDeleteWebhookNotificationMutation';
import useToggleNotificationEnabledMutation from '@/hooks/mutations/discord/useToggleNotificationEnabledMutation';
import Tabs from '@/components/ui/Tabs';
import { TabItem } from '@/components/ui/Tabs/Tabs';
import AddNotificationModal from '@/components/discord/AddNotificationModal';
import EditNotificationModal from '@/components/discord/EditNotificationModal';
import ConfirmModal from '@/components/common/ConfirmModal';
import { GUILD_NOTIFICATION_TYPE_LABELS, GuildNotificationType, getGuildNotificationsColumnsKey } from '@/lib/constants/guild-notifications';
import BotNotificationsTable from '@/components/discord/BotNotificationsTable';
import WebhookNotificationsTable from '@/components/discord/WebhookNotificationsTable';
import { IGuildNotificationsViewProps, TNotificationTarget } from './GuildNotificationsView';

import styles from './styles.module.scss';

const GuildNotificationsView = ({ guildId }: IGuildNotificationsViewProps) => {
  const [activeType, setActiveType] = useState<GuildNotificationType>(GuildNotificationType.Bot);
  const [botPage, setBotPage] = useState(1);
  const [webhookPage, setWebhookPage] = useState(1);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addTemplate, setAddTemplate] = useState<TNotificationTarget>(null);
  const [editTarget, setEditTarget] = useState<TNotificationTarget>(null);
  const [deleteTarget, setDeleteTarget] = useState<TNotificationTarget>(null);

  // Both run so each tab shows its total before it is opened.
  const botQuery = useGuildBotNotificationsQuery(guildId, botPage);
  const webhookQuery = useGuildWebhookNotificationsQuery(guildId, webhookPage);
  const deleteBot = useDeleteDiscordNotificationMutation();
  const deleteWebhook = useDeleteWebhookNotificationMutation();
  const { toggle: toggleEnabled } = useToggleNotificationEnabledMutation();

  useClampPage(botPage, setBotPage, botQuery.data?.items.length);
  useClampPage(webhookPage, setWebhookPage, webhookQuery.data?.items.length);

  const tabs: TabItem<GuildNotificationType>[] = [
    {
      key: GuildNotificationType.Bot,
      label: GUILD_NOTIFICATION_TYPE_LABELS[GuildNotificationType.Bot],
      count: botQuery.data?.meta.count,
    },
    {
      key: GuildNotificationType.Webhook,
      label: GUILD_NOTIFICATION_TYPE_LABELS[GuildNotificationType.Webhook],
      count: webhookQuery.data?.meta.count,
    },
  ];

  // The template is set on open (not cleared on close) so the modal keeps its copy during the exit animation.
  const openAdd = (template: TNotificationTarget = null) => {
    setAddTemplate(template);
    setIsAddOpen(true);
  };

  // Show the tab the new notification belongs to, on its first page.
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
      <div className={styles.toolbar}>
        <Tabs<GuildNotificationType> items={tabs} value={activeType} onChange={setActiveType} />
        <Button
          variant="neon"
          className={styles.addBtn}
          leftIcon={<LuPlus size={15} />}
          onClick={() => openAdd()}
        >
          Add notification
        </Button>
      </div>

      <div role="tabpanel" aria-label={GUILD_NOTIFICATION_TYPE_LABELS[activeType]}>
        {activeType === GuildNotificationType.Bot ? (
          <BotNotificationsTable
            guildId={guildId}
            data={botQuery.data}
            isLoading={botQuery.isLoading}
            page={botPage}
            onPageChange={setBotPage}
            columnsStorageKey={getGuildNotificationsColumnsKey(guildId, GuildNotificationType.Bot)}
            onEdit={(item) => setEditTarget({ type: 'bot', item })}
            onDelete={(item) => setDeleteTarget({ type: 'bot', item })}
            onToggleEnabled={(item) => toggleEnabled({ type: 'bot', item })}
            onDuplicate={(item) => openAdd({ type: 'bot', item })}
          />
        ) : (
          <WebhookNotificationsTable
            data={webhookQuery.data}
            isLoading={webhookQuery.isLoading}
            page={webhookPage}
            onPageChange={setWebhookPage}
            columnsStorageKey={getGuildNotificationsColumnsKey(guildId, GuildNotificationType.Webhook)}
            onEdit={(item) => setEditTarget({ type: 'webhook', item })}
            onDelete={(item) => setDeleteTarget({ type: 'webhook', item })}
            onToggleEnabled={(item) => toggleEnabled({ type: 'webhook', item })}
            onDuplicate={(item) => openAdd({ type: 'webhook', item })}
          />
        )}
      </div>

      <AddNotificationModal
        guildId={guildId}
        template={addTemplate}
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onCreated={handleCreated}
      />

      {editTarget && (
        <EditNotificationModal
          type={editTarget.type}
          notification={editTarget.item as any}
          guildId={guildId}
          isOpen={!!editTarget}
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

export default GuildNotificationsView;
