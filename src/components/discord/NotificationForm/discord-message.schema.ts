import { z } from 'zod';

type TNotificationTargetType = 'bot' | 'webhook';

/**
 * Discord message payload as the API accepts it — mirror of the backend schema
 * (`xelar-notify/apps/api/src/modules/notification-payload/schemas`), keep the two in sync.
 * Objects are strict here: the API silently drops unknown keys on save, so the JSON editor reports them instead.
 */

const TEMPLATE_VAR_RE = /\$\{\w+\}/;

const urlOrTemplate = z.union(
  [z.url(), z.string().regex(TEMPLATE_VAR_RE)],
  { error: 'Must be a URL or contain a template variable like ${thumbnailUrl}' },
);

const embedSchema = z.strictObject({
  title:       z.string().max(256).optional(),
  description: z.string().max(4096).optional(),
  color:       z.number().int().min(0).max(0xffffff).optional(),
  url:         urlOrTemplate.optional(),
  fields: z.array(z.strictObject({
    name:   z.string().max(256),
    value:  z.string().max(1024),
    inline: z.boolean().optional(),
  })).max(25).optional(),
  author: z.strictObject({
    name:     z.string().max(256),
    url:      urlOrTemplate.optional(),
    icon_url: urlOrTemplate.optional(),
  }).optional(),
  footer: z.strictObject({
    text:     z.string().max(2048),
    icon_url: urlOrTemplate.optional(),
  }).optional(),
  thumbnail: z.strictObject({ url: urlOrTemplate }).optional(),
  image:     z.strictObject({ url: urlOrTemplate }).optional(),
  timestamp: z.union(
    [z.iso.datetime(), z.string().regex(TEMPLATE_VAR_RE)],
    { error: 'Must be an ISO date-time or a template variable like ${startedAt}' },
  ).optional(),
});

const botMessageShape = {
  content: z.string().max(2000).optional(),
  embeds:  z.array(embedSchema).max(10).optional(),
};

const hasContentOrEmbeds = (data: { content?: string; embeds?: unknown[] }) =>
  !!data.content || (data.embeds?.length ?? 0) > 0;
const CONTENT_OR_EMBEDS = { error: 'Add "content" or at least one item in "embeds"' };

export const discordBotMessageSchema = z.strictObject(botMessageShape).refine(hasContentOrEmbeds, CONTENT_OR_EMBEDS);

export const discordWebhookMessageSchema = z.strictObject({
  ...botMessageShape,
  username:   z.string().max(80).optional(),
  avatar_url: urlOrTemplate.optional(),
}).refine(hasContentOrEmbeds, CONTENT_OR_EMBEDS);

export const getDiscordMessageSchema = (type: TNotificationTargetType) =>
  type === 'webhook' ? discordWebhookMessageSchema : discordBotMessageSchema;

/** `embeds.0.title` style path for messages; root issues get no prefix. */
const formatPath = (path: PropertyKey[]) =>
  path.map((key) => (typeof key === 'number' ? `[${key}]` : `.${String(key)}`)).join('').replace(/^\./, '');

export interface IPayloadJsonResult {
  /** The parsed payload when the text is valid JSON that passes the schema. */
  payload?: Record<string, unknown>;
  /** The parsed value when the text is at least syntactically valid JSON (for switching back to the visual editor). */
  parsed?: unknown;
  errors: string[];
}

/**
 * JSON.parse reports where it stopped as a character offset (V8: "at position N", sometimes with "(line L column C)");
 * turn it into a line / column the user can find.
 */
const describeSyntaxError = (text: string, error: unknown): string => {
  const message = error instanceof Error ? error.message : String(error);
  const position = /position (\d+)/.exec(message);
  if (!position) return `Invalid JSON: ${message}`;

  const before = text.slice(0, Number(position[1]));
  const line   = before.split('\n').length;
  const column = before.length - before.lastIndexOf('\n');
  const reason = message.replace(/\s*(in JSON )?at position \d+.*$/, '');
  return `Invalid JSON at line ${line}, column ${column}: ${reason}`;
};

/** Parses and validates the JSON editor text against the API payload schema of the given delivery type. */
export const validatePayloadJson = (text: string, type: TNotificationTargetType): IPayloadJsonResult => {
  if (!text.trim()) return { errors: ['Enter the message payload as JSON'] };

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return { errors: [describeSyntaxError(text, error)] };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { parsed, errors: ['The payload must be a JSON object: { … }'] };
  }

  const result = getDiscordMessageSchema(type).safeParse(parsed);
  if (result.success) return { parsed, payload: result.data as Record<string, unknown>, errors: [] };

  const errors = result.error.issues.map((issue) => {
    if (issue.code === 'unrecognized_keys') {
      const where = formatPath(issue.path);
      const keys = issue.keys.map((k) => `"${k}"`).join(', ');
      const hint = type === 'bot' && !where && issue.keys.some((k) => k === 'username' || k === 'avatar_url')
        ? ' (username / avatar_url work for webhooks only)'
        : '';
      return `${where ? `${where}: ` : ''}unsupported ${issue.keys.length > 1 ? 'keys' : 'key'} ${keys}${hint}`;
    }
    const where = formatPath(issue.path);
    return where ? `${where}: ${issue.message}` : issue.message;
  });

  return { parsed, errors };
};
