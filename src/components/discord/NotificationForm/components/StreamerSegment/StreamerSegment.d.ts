import type { ITwitchChannelModel } from '@/lib/models/twitch/twitch-channel.model';

export interface IStreamerSegmentProps {
  /**
   * `true` on edit: the streamer is fixed (shown in the modal header), only game filters are editable.
   * `false` on create: the streamer search is shown.
   */
  locked?: boolean;
  /** Pre-selected streamer for the search (duplicate). */
  initialChannel?: ITwitchChannelModel | null;
}
