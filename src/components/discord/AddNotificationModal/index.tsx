'use client';

import { useEffect, useMemo } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/buttons/Button';
import {
  TwitchStreamerEvent,
  NotificationCostType,
  PUBLIC_TWITCH_EVENTS,
} from '@/lib/constants/notifications';
import { GuildNotificationType } from '@/lib/constants/guild-notifications';
import useCreateDiscordNotificationMutation from '@/hooks/mutations/discord/useCreateDiscordNotificationMutation';
import useCreateWebhookNotificationMutation from '@/hooks/mutations/discord/useCreateWebhookNotificationMutation';
import useAllowPersonalSubscriptionsQuery from '@/hooks/queries/twitch/useAllowPersonalSubscriptionsQuery';
import type { TGuildNotificationRef } from '@/lib/models/discord';
import type { ITwitchChannelModel } from '@/lib/models/twitch/twitch-channel.model';
import NotificationForm from '../NotificationForm';
import {
  NOTIFICATION_FORM_BASE_DEFAULTS,
  buildNotificationPayload,
  parsePayloadToFormValues,
} from '../NotificationForm/notification-payload';
import { addNotificationSchema, TAddNotificationForm } from './add-notification.scheme';
import type { IAddNotificationModalProps } from './AddNotificationModal';

import styles from './styles.module.scss';

const DEFAULT_VALUES: TAddNotificationForm = {
  ...NOTIFICATION_FORM_BASE_DEFAULTS,
  type:          'bot',
  broadcasterId: '',
  event:         TwitchStreamerEvent.STREAM_ONLINE,
  costType:      NotificationCostType.Personal,
};

const isEnumValue = <T extends string>(values: Record<string, T>, value: unknown): value is T =>
  Object.values(values).includes(value as T);

/**
 * Form values copied from an existing notification. The webhook URL is never returned by the API,
 * so it stays empty and has to be entered again.
 */
const buildTemplateValues = ({ type, item }: TGuildNotificationRef): TAddNotificationForm => {
  const event = item.streamerEvent?.event;

  return {
    ...DEFAULT_VALUES,
    ...parsePayloadToFormValues(item.messagePayload),
    type,
    broadcasterId: item.streamerEvent?.streamer.broadcasterId ?? '',
    event: isEnumValue(TwitchStreamerEvent, event) ? event : DEFAULT_VALUES.event,
    costType: isEnumValue(NotificationCostType, item.costType) ? item.costType : DEFAULT_VALUES.costType,
    channelId: type === 'bot' ? item.channelId : '',
    webhookUrl: '',
    gameFilters: item.gameFilters ?? [],
  };
};

const templateToChannel = (template: TGuildNotificationRef | null): ITwitchChannelModel | null => {
  const streamer = template?.item.streamerEvent?.streamer;
  if (!streamer) return null;

  return {
    broadcasterId: streamer.broadcasterId,
    broadcasterLogin: streamer.twitchLogin,
    displayName: streamer.displayName,
    thumbnailUrl: streamer.profileImageUrl ?? '',
    isLive: false,
  };
};

const AddNotificationModal = ({ guildId, isOpen, onClose, template = null, onCreated }: IAddNotificationModalProps) => {
  const botMutation     = useCreateDiscordNotificationMutation();
  const webhookMutation = useCreateWebhookNotificationMutation();

  const methods = useForm<TAddNotificationForm>({
    resolver: zodResolver(addNotificationSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: DEFAULT_VALUES,
  });

  const activeType    = methods.watch('type');
  const broadcasterId = methods.watch('broadcasterId');
  const isPending  = botMutation.isPending || webhookMutation.isPending;
  const isSuccess  = botMutation.isSuccess  || webhookMutation.isSuccess;

  const { data: personalSubscriptionsStatus } = useAllowPersonalSubscriptionsQuery(broadcasterId);
  const allowsPersonalSubscriptions = !!personalSubscriptionsStatus?.allowed;

  const initialChannel = useMemo(() => templateToChannel(template), [template]);
  const isDuplicate = Boolean(template);

  useEffect(() => {
    if (isOpen) {
      methods.reset(template ? buildTemplateValues(template) : DEFAULT_VALUES);
      return;
    }
    botMutation.reset();
    webhookMutation.reset();
  }, [isOpen, template]);

  useEffect(() => {
    if (!isSuccess) return;
    onCreated?.(botMutation.isSuccess ? GuildNotificationType.Bot : GuildNotificationType.Webhook);
    onClose();
  }, [isSuccess]);

  useEffect(() => {
    if (allowsPersonalSubscriptions) return;

    const currentEvent = methods.getValues('event');
    if (!PUBLIC_TWITCH_EVENTS.includes(currentEvent)) {
      methods.setValue('event', TwitchStreamerEvent.STREAM_ONLINE, { shouldValidate: true });
    }

    if (methods.getValues('costType') === NotificationCostType.Credit) {
      methods.setValue('costType', NotificationCostType.Personal, { shouldValidate: true });
    }
  }, [allowsPersonalSubscriptions]);

  const handleSubmit = (data: TAddNotificationForm) => {
    const payload = buildNotificationPayload(data, data.type);
    if (data.type === 'bot') {
      botMutation.mutate({
        broadcasterId: data.broadcasterId,
        event:         data.event,
        costType:      data.costType,
        payload,
        guildId,
        channelId:     data.channelId!,
        gameFilters:   data.gameFilters,
      });
    } else {
      webhookMutation.mutate({
        guildId,
        data: {
          broadcasterId: data.broadcasterId,
          event:         data.event,
          costType:      data.costType,
          payload,
          webhookUrl:    data.webhookUrl!,
          gameFilters:   data.gameFilters,
        },
      });
    }
  };

  const switchType = (type: 'bot' | 'webhook') => {
    methods.setValue('type', type, { shouldValidate: false });
    methods.clearErrors(['channelId', 'webhookUrl']);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} isLoading={isPending}>
      <Modal.ModalHeader
        category="Notifications · Discord · Server"
        title={isDuplicate ? 'Duplicate Notification' : 'Add Notification'}
        description={
          isDuplicate
            ? 'Pre-filled from an existing notification — change what differs and save it as a new one.'
            : 'Subscribe to a Twitch streamer event and deliver it to a Discord channel or webhook.'
        }
      />

      <FormProvider {...methods}>
        <Modal.ModalBody className={styles.scrollableBody}>
          <NotificationForm>
            <NotificationForm.Streamer initialChannel={initialChannel} />
            <NotificationForm.Delivery
              guildId={guildId}
              type={activeType}
              onTypeChange={switchType}
              webhookUrlMode={isDuplicate ? 'reenter' : 'required'}
            />
            <NotificationForm.Message guildId={guildId} type={activeType} />
          </NotificationForm>
        </Modal.ModalBody>

        <Modal.ModalFooter>
          <NotificationForm.ErrorSummary />
          <Button type="button" variant="secondary" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={methods.handleSubmit(handleSubmit)}
            disabled={isPending || isSuccess}
            isLoading={isPending}
          >
            {isDuplicate ? 'Create Copy' : 'Add Notification'}
          </Button>
        </Modal.ModalFooter>
      </FormProvider>
    </Modal>
  );
};

export default AddNotificationModal;
