export type TNotificationTargetType = 'bot' | 'webhook';

/**
 * How the webhook URL field behaves:
 * - `required` — new notification, the URL must be entered;
 * - `reenter` — duplicate of a webhook notification, the API never returns the URL, so it must be pasted again;
 * - `replace` — edit, empty keeps the current URL.
 */
export type TWebhookUrlMode = 'required' | 'reenter' | 'replace';

export interface IDeliverySegmentProps {
  guildId: string;
  type: TNotificationTargetType;
  /** When set, a Bot / Webhook switch is shown. Omit it where the type is fixed (edit). */
  onTypeChange?: (type: TNotificationTargetType) => void;
  webhookUrlMode: TWebhookUrlMode;
}
