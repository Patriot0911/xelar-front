import type { TGuildNotificationRef } from '@/lib/models/discord';
import useUpdateDiscordNotificationMutation from './useUpdateDiscordNotificationMutation';
import useUpdateWebhookNotificationMutation from './useUpdateWebhookNotificationMutation';

/** Pause / resume a bot or webhook notification from a table row: flips `isDisabled`, nothing else is sent. */
const useToggleNotificationEnabledMutation = () => {
  const botMutation = useUpdateDiscordNotificationMutation();
  const webhookMutation = useUpdateWebhookNotificationMutation();

  const toggle = ({ type, item }: TGuildNotificationRef) => {
    const isDisabled = !item.isDisabled;
    const args = {
      id: item.id,
      data: { isDisabled },
      successMessage: isDisabled ? 'Notification paused' : 'Notification resumed',
    };
    if (type === 'bot') botMutation.mutate(args);
    else webhookMutation.mutate(args);
  };

  return { toggle, isPending: botMutation.isPending || webhookMutation.isPending };
};

export default useToggleNotificationEnabledMutation;
