import { z } from 'zod';
import { notificationFormBaseSchema, refineNotificationPayload } from '../NotificationForm/notification-form.scheme';

// channelId / webhookUrl stay optional: an empty value keeps the current target.
export const editNotificationSchema = notificationFormBaseSchema.extend({
  isDisabled: z.boolean(),
}).superRefine(refineNotificationPayload);

export type TEditNotificationForm = z.infer<typeof editNotificationSchema>;
