export type TErrorSummarySegment = 'streamer' | 'delivery' | 'message';

/**
 * Form field → short label shown in the footer summary and the segment it lives in.
 * Order = order in the form, so the summary reads top to bottom. Fields that share a label are listed once.
 */
export const ERROR_SUMMARY_FIELDS: { name: string; label: string; segment: TErrorSummarySegment }[] = [
  { name: 'broadcasterId',      label: 'Streamer',       segment: 'streamer' },
  { name: 'gameFilters',        label: 'Game filters',   segment: 'streamer' },
  { name: 'channelId',          label: 'Channel',        segment: 'delivery' },
  { name: 'webhookUrl',         label: 'Webhook URL',    segment: 'delivery' },
  { name: 'content',            label: 'Message',        segment: 'message' },
  { name: 'payloadJson',        label: 'Message JSON',   segment: 'message' },
  { name: 'username',           label: 'Webhook name',   segment: 'message' },
  { name: 'avatarUrl',          label: 'Webhook avatar', segment: 'message' },
  { name: 'embedTitle',         label: 'Embed',          segment: 'message' },
  { name: 'embedDescription',   label: 'Embed',          segment: 'message' },
  { name: 'embedUrl',           label: 'Embed',          segment: 'message' },
  { name: 'embedColor',         label: 'Embed',          segment: 'message' },
  { name: 'embedThumbnailUrl',  label: 'Embed',          segment: 'message' },
  { name: 'embedImageUrl',      label: 'Embed',          segment: 'message' },
  { name: 'embedAuthorName',    label: 'Embed',          segment: 'message' },
  { name: 'embedAuthorUrl',     label: 'Embed',          segment: 'message' },
  { name: 'embedAuthorIconUrl', label: 'Embed',          segment: 'message' },
  { name: 'embedFooterText',    label: 'Embed',          segment: 'message' },
  { name: 'embedFooterIconUrl', label: 'Embed',          segment: 'message' },
  { name: 'embedFields',        label: 'Embed fields',   segment: 'message' },
];
