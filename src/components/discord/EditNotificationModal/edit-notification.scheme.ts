import { z } from 'zod';
import { notificationFormBaseSchema, refineNotificationPayload } from '../NotificationForm/notification-form.scheme';

// channelId / webhookUrl stay optional: an empty value keeps the current target.
const editNotificationObjectSchema = notificationFormBaseSchema.extend({
  // UI meaning: on = notification is active. Sent to the API inverted, as `isDisabled`.
  isEnabled: z.boolean(),
});

/** The delivery type can't change on edit, but the JSON payload rules depend on it — hence a schema per type. */
export const buildEditNotificationSchema = (type: 'bot' | 'webhook') =>
  editNotificationObjectSchema.superRefine((data, ctx) => refineNotificationPayload(data, ctx, type));

export type TEditNotificationForm = z.infer<typeof editNotificationObjectSchema>;
