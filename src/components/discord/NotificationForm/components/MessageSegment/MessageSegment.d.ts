import type { TNotificationTargetType } from '../DeliverySegment/DeliverySegment';

export interface IMessageSegmentProps {
  guildId: string;
  type: TNotificationTargetType;
}
