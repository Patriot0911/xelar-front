export enum GuildNotificationType {
  Bot = 'bot',
  Webhook = 'webhook',
}

export const GUILD_NOTIFICATION_TYPE_LABELS: Record<GuildNotificationType, string> = {
  [GuildNotificationType.Bot]: 'Bot messages',
  [GuildNotificationType.Webhook]: 'Webhooks',
};

export const GUILD_NOTIFICATIONS_PAGE_SIZE = 10;

/** `useTableColumns` storage scope of a guild's notification table — column choice is kept per server and per table. */
export const getGuildNotificationsColumnsKey = (guildId: string, type: GuildNotificationType) =>
  `guild:${guildId}:${type}-notifications`;

export type TNotificationFormSegment = 'status' | 'streamer' | 'streamerLocked' | 'delivery' | 'message';

/** Segment headings of the add / edit notification forms: what each group of fields is responsible for. */
export const NOTIFICATION_FORM_SEGMENTS: Record<TNotificationFormSegment, { title: string; description: string }> = {
  status: {
    title: 'Status',
    description: 'Whether the alert is active — turn it off to pause it without deleting.',
  },
  streamer: {
    title: 'Streamer',
    description: 'Whose stream triggers the alert — it fires when they go live. Game filters narrow it down.',
  },
  streamerLocked: {
    title: 'Streamer',
    description: 'The streamer can\'t be changed here — duplicate the notification to use another one. Game filters narrow it down.',
  },
  delivery: {
    title: 'Delivery',
    description: 'Where the alert is posted: a channel via the Xelar bot, or your own webhook.',
  },
  message: {
    title: 'Message',
    description: 'What your community sees when the stream starts.',
  },
};

/**
 * `${name}` placeholders the notification worker fills in when the stream starts — keep in sync with
 * `buildStreamOnlineVars` in `xelar-notify/apps/notification-worker/src/interpolation.ts`.
 */
export const NOTIFICATION_TEMPLATE_VARIABLES: { name: string; description: string }[] = [
  { name: 'streamerName',       description: 'Display name of the streamer' },
  { name: 'streamerLogin',      description: 'Twitch login (lowercase)' },
  { name: 'streamTitle',        description: 'Stream title' },
  { name: 'gameName',           description: 'Game / category name' },
  { name: 'streamUrl',          description: 'https://twitch.tv/<login>' },
  { name: 'thumbnailUrl',       description: 'Live preview image, 1280×720' },
  { name: 'avatarUrl',          description: 'Streamer avatar URL' },
  { name: 'startedAt',          description: 'Start time, ISO 8601 — use as embed timestamp' },
  { name: 'startedAtTimestamp', description: 'Start time, unix seconds — for <t:…:R> formatting' },
  { name: 'streamerId',         description: 'Twitch user id' },
  { name: 'gameId',             description: 'Twitch category id' },
  { name: 'streamType',         description: 'Stream type, e.g. "live"' },
];
