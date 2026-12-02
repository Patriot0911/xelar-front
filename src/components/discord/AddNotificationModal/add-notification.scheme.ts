import { z } from 'zod';
import { NotificationCostType, TwitchStreamerEvent } from '@/lib/constants/notifications';
import { notificationFormBaseSchema, refineNotificationPayload } from '../NotificationForm/notification-form.scheme';

export const addNotificationSchema = notificationFormBaseSchema.extend({
  type:          z.enum(['bot', 'webhook']),
  broadcasterId: z.string().min(1, 'Broadcaster ID is required'),
  event:         z.nativeEnum(TwitchStreamerEvent),
  costType:      z.nativeEnum(NotificationCostType),
}).superRefine((data, ctx) => {
  if (data.type === 'bot' && !data.channelId?.trim()) {
    ctx.addIssue({
      code: 'custom',
      message: 'Channel ID is required',
      path: ['channelId'],
    });
  }
  if (data.type === 'webhook' && !data.webhookUrl?.trim()) {
    ctx.addIssue({
      code: 'custom',
      message: 'Webhook URL is required',
      path: ['webhookUrl'],
    });
  }
  refineNotificationPayload(data, ctx, data.type);
});

export type TAddNotificationForm = z.infer<typeof addNotificationSchema>;
