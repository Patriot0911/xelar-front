'use client';

import { NOTIFICATION_FORM_SEGMENTS } from '@/lib/constants/guild-notifications';
import FormSegment from '../FormSegment';
import StreamerSearchField from '../StreamerSearchField';
import GameFilterField from '../GameFilterField';
import { IStreamerSegmentProps } from './StreamerSegment';

/**
 * "Streamer" segment: whose stream triggers the alert and for which games.
 *
 * Event / Cost Type selects are hidden while each has a single option — the create form keeps
 * their values from its defaults. When a real choice appears, add `FormSelect`s for `event` and
 * `costType` here, after the streamer search (options depend on `useAllowPersonalSubscriptionsQuery`).
 */
const StreamerSegment = ({ locked = false, initialChannel = null }: IStreamerSegmentProps) => (
  <FormSegment segment="streamer" {...NOTIFICATION_FORM_SEGMENTS[locked ? 'streamerLocked' : 'streamer']}>
    {!locked && <StreamerSearchField initialChannel={initialChannel} />}
    <GameFilterField />
  </FormSegment>
);

export default StreamerSegment;
