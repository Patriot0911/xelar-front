'use client';

import { SiDiscord } from 'react-icons/si';
import FormInput from '@/components/ui/FormInput';
import Tabs from '@/components/ui/Tabs';
import { TabItem } from '@/components/ui/Tabs/Tabs';
import { NOTIFICATION_FORM_SEGMENTS } from '@/lib/constants/guild-notifications';
import FormSegment from '../FormSegment';
import ChannelSearchField from '../ChannelSearchField';
import type { TNotificationFormBase } from '../../notification-form.scheme';
import { IDeliverySegmentProps, TNotificationTargetType, TWebhookUrlMode } from './DeliverySegment';

const TYPE_TABS: TabItem<TNotificationTargetType>[] = [
  { key: 'bot', label: 'Discord Bot', icon: <SiDiscord size={13} /> },
  { key: 'webhook', label: 'Webhook' },
];

const WEBHOOK_URL_COPY: Record<TWebhookUrlMode, { placeholder: string; hint: string }> = {
  required: {
    placeholder: 'https://discord.com/api/webhooks/…',
    hint: 'Discord webhook URL that will receive the event payload.',
  },
  reenter: {
    placeholder: 'https://discord.com/api/webhooks/…',
    hint: 'Webhook URLs are kept private by the server — paste the URL again.',
  },
  replace: {
    placeholder: 'Leave blank to keep the current webhook URL',
    hint: 'Enter a new Discord webhook URL to replace the existing one.',
  },
};

/** "Delivery" segment: where the alert is posted — a bot channel or a webhook. */
const DeliverySegment = ({ guildId, type, onTypeChange, webhookUrlMode }: IDeliverySegmentProps) => {
  const webhookCopy = WEBHOOK_URL_COPY[webhookUrlMode];

  return (
    <FormSegment segment="delivery" {...NOTIFICATION_FORM_SEGMENTS.delivery}>
      {onTypeChange && (
        <Tabs<TNotificationTargetType>
          items={TYPE_TABS}
          value={type}
          onChange={onTypeChange}
          label="Delivery type"
          fullWidth
        />
      )}

      {type === 'bot' ? (
        <ChannelSearchField guildId={guildId} />
      ) : (
        <FormInput<TNotificationFormBase>
          name="webhookUrl"
          label="Webhook URL"
          required={webhookUrlMode !== 'replace'}
          placeholder={webhookCopy.placeholder}
          hint={webhookCopy.hint}
          hideErrorMessage
        />
      )}
    </FormSegment>
  );
};

export default DeliverySegment;
