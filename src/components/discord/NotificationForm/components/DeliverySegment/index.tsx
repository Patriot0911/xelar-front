'use client';

import { SiDiscord } from 'react-icons/si';
import FormInput from '@/components/ui/FormInput';
import { cn } from '@/lib/utils';
import { NOTIFICATION_FORM_SEGMENTS } from '@/lib/constants/guild-notifications';
import FormSegment from '../FormSegment';
import ChannelSearchField from '../ChannelSearchField';
import type { TNotificationFormBase } from '../../notification-form.scheme';
import { IDeliverySegmentProps, TWebhookUrlMode } from './DeliverySegment';

import styles from './styles.module.scss';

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
        <div className={styles.typeTabs} role="tablist" aria-label="Delivery type">
          <button
            type="button"
            role="tab"
            aria-selected={type === 'bot'}
            className={cn(styles.typeTab, type === 'bot' && styles.typeTabActive)}
            onClick={() => onTypeChange('bot')}
          >
            <SiDiscord size={13} />
            Discord Bot
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={type === 'webhook'}
            className={cn(styles.typeTab, type === 'webhook' && styles.typeTabActive)}
            onClick={() => onTypeChange('webhook')}
          >
            Webhook
          </button>
        </div>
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
