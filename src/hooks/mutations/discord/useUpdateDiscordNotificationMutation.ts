import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import DiscordService, { DiscordQueryKey } from '@/lib/services/discord.service';
import type {
  IDiscordBotNotificationModel,
  IUpdateDiscordNotificationPayload,
} from '@/lib/models/discord';
import { ApiError } from '@/lib/errors';

interface IUpdateDiscordArgs {
  id: string;
  /** Replaces the default success toast (e.g. "Notification paused" for a quick row action). */
  successMessage?: string;
  data: IUpdateDiscordNotificationPayload;
}

const useUpdateDiscordNotificationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<IDiscordBotNotificationModel, ApiError, IUpdateDiscordArgs>({
    mutationFn: ({ id, data }) => DiscordService.updateDiscordNotification(id, data),
    onSuccess: (_data, { successMessage }) => {
      toast.success(successMessage ?? 'Notification updated');
      queryClient.invalidateQueries({ queryKey: [DiscordQueryKey.GuildNotifications] });
      queryClient.invalidateQueries({ queryKey: [DiscordQueryKey.MyNotifications] });
    },
  });
};

export default useUpdateDiscordNotificationMutation;
