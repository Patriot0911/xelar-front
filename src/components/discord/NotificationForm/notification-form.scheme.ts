import { z } from 'zod';
import { validatePayloadJson } from './discord-message.schema';

export const PAYLOAD_EDITOR_MODES = ['visual', 'json'] as const;
export type TPayloadEditorMode = (typeof PAYLOAD_EDITOR_MODES)[number];

const embedFieldSchema = z.object({
  name:   z.string().min(1, 'Field name is required').max(256),
  value:  z.string().min(1, 'Field value is required').max(1024),
  inline: z.boolean(),
});

/**
 * Fields shared by the create and edit notification forms: delivery target, game filters and the message payload.
 * Each form extends it with its own fields and runs `refineNotificationPayload` in its `superRefine`.
 */
export const notificationFormBaseSchema = z.object({
  // Delivery — bot uses channelId, webhook uses webhookUrl
  channelId:  z.string().optional(),
  webhookUrl: z.string().optional(),
  gameFilters: z.array(z.string()),
  // Message editor: the visual fields below, or the raw Discord payload in `payloadJson`. Only the active one is sent.
  editorMode:  z.enum(PAYLOAD_EDITOR_MODES),
  payloadJson: z.string(),
  // Payload — base
  content:   z.string().max(2000).optional(),
  // Payload — webhook-only
  username:  z.string().max(80).optional(),
  avatarUrl: z.string().optional(),
  // Payload — embed
  embedEnabled:       z.boolean(),
  embedTitle:         z.string().max(256).optional(),
  embedDescription:   z.string().max(4096).optional(),
  embedColorEnabled:  z.boolean(),
  embedColor:         z.string().optional(),
  embedUrl:           z.string().optional(),
  embedThumbnailUrl:  z.string().optional(),
  embedImageUrl:      z.string().optional(),
  embedAuthorName:    z.string().max(256).optional(),
  embedAuthorUrl:     z.string().optional(),
  embedAuthorIconUrl: z.string().optional(),
  embedFooterText:    z.string().max(2048).optional(),
  embedFooterIconUrl: z.string().optional(),
  embedTimestamp:     z.boolean(),
  embedFields:        z.array(embedFieldSchema),
});

export type TNotificationFormBase = z.infer<typeof notificationFormBaseSchema>;

/**
 * Message rules shared by both forms. Visual mode: some content or an embed, and a non-empty embed.
 * JSON mode: the text must be a payload the API accepts for this delivery type (the visual fields are at their
 * defaults then, so their own rules pass).
 */
export const refineNotificationPayload = (
  data: TNotificationFormBase,
  ctx: z.RefinementCtx,
  type: 'bot' | 'webhook',
) => {
  if (data.editorMode === 'json') {
    const { errors } = validatePayloadJson(data.payloadJson, type);
    if (errors.length > 0) {
      ctx.addIssue({
        code: 'custom',
        message: errors.length === 1 ? errors[0] : `${errors.length} problems in the payload JSON`,
        path: ['payloadJson'],
      });
    }
    return;
  }

  if (!data.content?.trim() && !data.embedEnabled) {
    ctx.addIssue({
      code: 'custom',
      message: 'Message content or embed is required',
      path: ['content'],
    });
  }
  if (data.embedEnabled) {
    const hasTitle  = !!data.embedTitle?.trim();
    const hasDesc   = !!data.embedDescription?.trim();
    const hasFields = (data.embedFields?.length ?? 0) > 0;
    if (!hasTitle && !hasDesc && !hasFields) {
      ctx.addIssue({
        code: 'custom',
        message: 'Embed must have a title, description, or at least one field',
        path: ['embedTitle'],
      });
    }
  }
};
