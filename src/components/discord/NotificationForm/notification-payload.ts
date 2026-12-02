import type { TNotificationFormBase } from './notification-form.scheme';
import { validatePayloadJson } from './discord-message.schema';

type TNotificationTargetType = 'bot' | 'webhook';

type TPayloadFormValues = Omit<TNotificationFormBase, 'channelId' | 'webhookUrl' | 'gameFilters'>;

/** Empty message: no content, embed off. */
export const PAYLOAD_DEFAULT_VALUES: TPayloadFormValues = {
  editorMode:         'visual',
  payloadJson:        '',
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

/** Pretty JSON for the editor. */
export const payloadToJson = (payload: unknown): string => JSON.stringify(payload ?? {}, null, 2);

const EMBED_TIMESTAMP_TEMPLATE = '${startedAt}';

const VISUAL_KEYS = {
  root:   ['content', 'embeds', 'username', 'avatar_url'],
  embed:  ['title', 'description', 'url', 'color', 'timestamp', 'thumbnail', 'image', 'author', 'footer', 'fields'],
  author: ['name', 'url', 'icon_url'],
  footer: ['text', 'icon_url'],
  media:  ['url'],
  field:  ['name', 'value', 'inline'],
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

const extraKeys = (value: Record<string, unknown>, allowed: string[], where: string): string[] =>
  Object.keys(value)
    .filter((key) => !allowed.includes(key))
    .map((key) => `${where}${where ? '.' : ''}${key}`);

/**
 * What the visual editor can't show for this payload — it would be dropped when the user switches to visual mode
 * and saves. Empty list = the payload round-trips through the form. Values of the wrong type are left to the
 * JSON validation; only structure the form has no place for is listed here.
 */
export const getVisualEditorLosses = (payload: unknown, type: TNotificationTargetType): string[] => {
  if (!isRecord(payload)) return [];
  const losses = extraKeys(payload, VISUAL_KEYS.root, '');

  if (type === 'bot') {
    if (payload.username !== undefined)   losses.push('username (webhooks only)');
    if (payload.avatar_url !== undefined) losses.push('avatar_url (webhooks only)');
  }

  if (!Array.isArray(payload.embeds)) return losses;
  if (payload.embeds.length > 1) {
    const extra = payload.embeds.length === 2 ? 'embeds[1]' : `embeds[1]–[${payload.embeds.length - 1}]`;
    losses.push(`${extra} (only the first embed is editable visually)`);
  }

  const embed = payload.embeds[0];
  if (!isRecord(embed)) return losses;
  losses.push(...extraKeys(embed, VISUAL_KEYS.embed, 'embeds[0]'));

  if (embed.timestamp !== undefined && embed.timestamp !== EMBED_TIMESTAMP_TEMPLATE) {
    losses.push(`embeds[0].timestamp (the visual editor only uses ${EMBED_TIMESTAMP_TEMPLATE})`);
  }
  if (isRecord(embed.author)) {
    losses.push(...extraKeys(embed.author, VISUAL_KEYS.author, 'embeds[0].author'));
    if (!embed.author.name && (embed.author.url || embed.author.icon_url)) losses.push('embeds[0].author without a name');
  }
  if (isRecord(embed.footer)) {
    losses.push(...extraKeys(embed.footer, VISUAL_KEYS.footer, 'embeds[0].footer'));
    if (!embed.footer.text && embed.footer.icon_url) losses.push('embeds[0].footer without text');
  }
  (['thumbnail', 'image'] as const).forEach((key) => {
    const media = embed[key];
    if (isRecord(media)) losses.push(...extraKeys(media, VISUAL_KEYS.media, `embeds[0].${key}`));
  });
  if (Array.isArray(embed.fields)) {
    embed.fields.forEach((field, idx) => {
      if (isRecord(field)) losses.push(...extraKeys(field, VISUAL_KEYS.field, `embeds[0].fields[${idx}]`));
    });
  }

  return losses;
};

/**
 * Message part of the form for a stored payload: the visual fields when the form can represent it,
 * otherwise JSON mode with the payload as text — so opening and re-saving never drops anything silently.
 */
export const buildPayloadEditorValues = (payload: unknown, type: TNotificationTargetType): TPayloadFormValues => {
  if (getVisualEditorLosses(payload, type).length === 0) return parsePayloadToFormValues(payload);
  return { ...PAYLOAD_DEFAULT_VALUES, embedFields: [], editorMode: 'json', payloadJson: payloadToJson(payload) };
};

/** The payload to send: from the JSON editor in JSON mode (call only after the form validated), else from the fields. */
export const buildSubmitPayload = (
  data: TPayloadFormValues,
  type: TNotificationTargetType,
): Record<string, unknown> => {
  if (data.editorMode === 'json') {
    const { payload } = validatePayloadJson(data.payloadJson, type);
    if (!payload) throw new Error('The payload JSON is invalid');
    return payload;
  }
  return buildNotificationPayload(data, type);
};
