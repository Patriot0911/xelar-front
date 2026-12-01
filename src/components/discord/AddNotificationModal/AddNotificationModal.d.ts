import { IModalBaseProps } from '@/components/ui/Modal/Modal';
import { TGuildNotificationRef } from '@/lib/models/discord';
import { GuildNotificationType } from '@/lib/constants/guild-notifications';

export interface IAddNotificationModalProps extends IModalBaseProps {
  guildId: string;
  /** Pre-fills the form from an existing notification ("Duplicate"). */
  template?: TGuildNotificationRef | null;
  /** Called after a successful create with the delivery type, so the list can show where the new row landed. */
  onCreated?: (type: GuildNotificationType) => void;
}
