import type { TNotificationFormBase } from './notification-form.scheme';

type TNotificationTargetType = 'bot' | 'webhook';

type TPayloadFormValues = Omit<TNotificationFormBase, 'channelId' | 'webhookUrl' | 'gameFilters'>;

/** Empty message: no content, embed off. */
export const PAYLOAD_DEFAULT_VALUES: TPayloadFormValues = {
  content:            '',
  username:           '',
  avatarUrl:          '',
  embedEnabled:       false,
  embedTitle:         '',
  embedDescription:   '',
  embedColorEnabled:  false,
  embedColor:         '#5865F2',
  embedUrl:           '',
  embedThumbnailUrl:  '',
  embedImageUrl:      '',
  embedAuthorName:    '',
  embedAuthorUrl:     '',
  embedAuthorIconUrl: '',
  embedFooterText:    '',
  embedFooterIconUrl: '',
  embedTimestamp:     false,
  embedFields:        [],
};

/** Defaults for every field shared by the create and edit forms. */
export const NOTIFICATION_FORM_BASE_DEFAULTS: TNotificationFormBase = {
  channelId:   '',
  webhookUrl:  '',
  gameFilters: [],
  ...PAYLOAD_DEFAULT_VALUES,
};

/** Discord message payload (as stored by the API) → form values. */
export const parsePayloadToFormValues = (payload: unknown): TPayloadFormValues => {
  const base: TPayloadFormValues = { ...PAYLOAD_DEFAULT_VALUES, embedFields: [] };

  if (!payload || typeof payload !== 'object') return base;
  const p = payload as Record<string, unknown>;

  if (typeof p.content === 'string')    base.content   = p.content;
  if (typeof p.username === 'string')   base.username  = p.username;
  if (typeof p.avatar_url === 'string') base.avatarUrl = p.avatar_url;

  const embeds = Array.isArray(p.embeds) ? p.embeds : [];
  const embed  = embeds.length > 0 ? (embeds[0] as Record<string, unknown>) : null;

  if (embed) {
    base.embedEnabled = true;
    if (typeof embed.title === 'string')       base.embedTitle       = embed.title;
    if (typeof embed.description === 'string') base.embedDescription = embed.description;
    if (typeof embed.url === 'string')         base.embedUrl         = embed.url;

    if (typeof embed.color === 'number') {
      base.embedColorEnabled = true;
      base.embedColor        = '#' + embed.color.toString(16).padStart(6, '0');
    }

    const thumb = embed.thumbnail as Record<string, unknown> | null | undefined;
    if (typeof thumb?.url === 'string') base.embedThumbnailUrl = thumb.url;

    const img = embed.image as Record<string, unknown> | null | undefined;
    if (typeof img?.url === 'string') base.embedImageUrl = img.url;

    const author = embed.author as Record<string, unknown> | null | undefined;
    if (typeof author?.name === 'string')     base.embedAuthorName    = author.name;
    if (typeof author?.url === 'string')      base.embedAuthorUrl     = author.url;
    if (typeof author?.icon_url === 'string') base.embedAuthorIconUrl = author.icon_url;

    const footer = embed.footer as Record<string, unknown> | null | undefined;
    if (typeof footer?.text === 'string')     base.embedFooterText    = footer.text;
    if (typeof footer?.icon_url === 'string') base.embedFooterIconUrl = footer.icon_url;

    if (typeof embed.timestamp === 'string' && embed.timestamp.length > 0) base.embedTimestamp = true;

    if (Array.isArray(embed.fields)) {
      base.embedFields = embed.fields.map((f: any) => ({
        name:   typeof f.name  === 'string' ? f.name  : '',
        value:  typeof f.value === 'string' ? f.value : '',
        inline: !!f.inline,
      }));
    }
  }

  return base;
};

/** Form values → Discord message payload. `username` / `avatar_url` are sent for webhooks only. */
export const buildNotificationPayload = (
  data: TPayloadFormValues,
  type: TNotificationTargetType,
): Record<string, unknown> => {
  const payload: Record<string, unknown> = {};

  if (data.content?.trim()) payload.content = data.content.trim();

  if (type === 'webhook') {
    if (data.username?.trim())  payload.username   = data.username.trim();
    if (data.avatarUrl?.trim()) payload.avatar_url = data.avatarUrl.trim();
  }

  if (data.embedEnabled) {
    const embed: Record<string, unknown> = {};
    if (data.embedTitle?.trim())       embed.title       = data.embedTitle.trim();
    if (data.embedDescription?.trim()) embed.description = data.embedDescription.trim();
    if (data.embedColorEnabled && data.embedColor) {
      embed.color = parseInt(data.embedColor.replace('#', ''), 16);
    }
    if (data.embedUrl?.trim()) embed.url = data.embedUrl.trim();
    if (data.embedAuthorName?.trim()) {
      const author: Record<string, string> = { name: data.embedAuthorName.trim() };
      if (data.embedAuthorUrl?.trim())     author.url      = data.embedAuthorUrl.trim();
      if (data.embedAuthorIconUrl?.trim()) author.icon_url = data.embedAuthorIconUrl.trim();
      embed.author = author;
    }
    if (data.embedThumbnailUrl?.trim()) embed.thumbnail = { url: data.embedThumbnailUrl.trim() };
    if (data.embedImageUrl?.trim())     embed.image     = { url: data.embedImageUrl.trim() };
    if (data.embedFooterText?.trim()) {
      const footer: Record<string, string> = { text: data.embedFooterText.trim() };
      if (data.embedFooterIconUrl?.trim()) footer.icon_url = data.embedFooterIconUrl.trim();
      embed.footer = footer;
    }
    if (data.embedTimestamp) embed.timestamp = '${startedAt}';
    if (data.embedFields.length > 0) {
      embed.fields = data.embedFields.map((f) => ({ name: f.name, value: f.value, inline: f.inline }));
    }
    payload.embeds = [embed];
  }

  return payload;
};
