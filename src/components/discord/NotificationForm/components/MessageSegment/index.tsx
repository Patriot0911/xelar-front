'use client';

import { NOTIFICATION_FORM_SEGMENTS } from '@/lib/constants/guild-notifications';
import FormSegment from '../FormSegment';
import PayloadSection from '../PayloadSection';
import { IMessageSegmentProps } from './MessageSegment';

/** "Message" segment: what the community sees when the stream starts. */
const MessageSegment = ({ guildId, type }: IMessageSegmentProps) => (
  <FormSegment segment="message" {...NOTIFICATION_FORM_SEGMENTS.message}>
    <PayloadSection guildId={guildId} notificationType={type} />
  </FormSegment>
);

export default MessageSegment;
