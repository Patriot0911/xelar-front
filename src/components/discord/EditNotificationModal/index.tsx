'use client';

import { useEffect, useMemo } from 'react';
import { FormProvider, useController, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/buttons/Button';
import Switch from '@/components/ui/Switch';
import { NotificationCostType, getTwitchEventLabel } from '@/lib/constants/notifications';
import { NOTIFICATION_FORM_SEGMENTS } from '@/lib/constants/guild-notifications';
import useUpdateDiscordNotificationMutation from '@/hooks/mutations/discord/useUpdateDiscordNotificationMutation';
import useUpdateWebhookNotificationMutation from '@/hooks/mutations/discord/useUpdateWebhookNotificationMutation';
import NotificationForm from '../NotificationForm';
import {
  NOTIFICATION_FORM_BASE_DEFAULTS,
  buildPayloadEditorValues,
  buildSubmitPayload,
} from '../NotificationForm/notification-payload';
import { buildEditNotificationSchema, TEditNotificationForm } from './edit-notification.scheme';
import type { IEditNotificationModalProps } from './EditNotificationModal';


const EditNotificationModal = ({ type, notification, guildId, isOpen, onClose }: IEditNotificationModalProps) => {
  const botMutation = useUpdateDiscordNotificationMutation();
  const webhookMutation = useUpdateWebhookNotificationMutation();

  const buildDefaults = (): TEditNotificationForm => ({
    ...NOTIFICATION_FORM_BASE_DEFAULTS,
    ...buildPayloadEditorValues(notification.messagePayload, type),
    channelId: type === 'bot' ? notification.channelId ?? '' : '',
    webhookUrl: '',
    // The form asks "Enabled?" (on = active), the API stores `isDisabled` — inverted both ways.
    isEnabled: !notification.isDisabled,
    gameFilters: notification.gameFilters ?? [],
  });

  const schema = useMemo(() => buildEditNotificationSchema(type), [type]);

  const methods = useForm<TEditNotificationForm>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: buildDefaults(),
  });

  const { field: isEnabledField } = useController({ control: methods.control, name: 'isEnabled' });

  const isPending = botMutation.isPending || webhookMutation.isPending;
  const isSuccess = botMutation.isSuccess  || webhookMutation.isSuccess;

  useEffect(() => {
    if (isOpen) {
      methods.reset(buildDefaults());
      botMutation.reset();
      webhookMutation.reset();
    }
  }, [isOpen, notification.id]);

  useEffect(() => {
    if (isSuccess) onClose();
  }, [isSuccess]);

  const handleSubmit = (data: TEditNotificationForm) => {
    const payload = buildSubmitPayload(data, type);

    if (type === 'bot') {
      botMutation.mutate({
        id: notification.id,
        data: {
          costType:    NotificationCostType.Personal,
          channelId:   data.channelId?.trim() || undefined,
          isDisabled:  !data.isEnabled,
          gameFilters: data.gameFilters,
          payload,
        },
      });
    } else {
      webhookMutation.mutate({
        id: notification.id,
        data: {
          costType:    NotificationCostType.Personal,
          webhookUrl:  data.webhookUrl?.trim() || undefined,
          isDisabled:  !data.isEnabled,
          gameFilters: data.gameFilters,
          payload,
        },
      });
    }
  };

  const streamer  = notification.streamerEvent?.streamer?.displayName ?? '—';
  const eventLabel = getTwitchEventLabel(notification.streamerEvent?.event);

  return (
    <Modal isOpen={isOpen} onClose={onClose} isLoading={isPending} size="lg">
      <Modal.ModalHeader
        title="Edit Notification"
        description={`${streamer} · ${eventLabel}`}
      />

      <FormProvider {...methods}>
        <Modal.ModalBody scrollable>
          <NotificationForm>
            <NotificationForm.Segment {...NOTIFICATION_FORM_SEGMENTS.status}>
              <Switch
                checked={!!isEnabledField.value}
                onChange={isEnabledField.onChange}
                label="Enabled"
                hint={isEnabledField.value ? 'Posts when the stream starts.' : 'Paused — nothing is posted until you turn it back on.'}
              />
            </NotificationForm.Segment>
            <NotificationForm.Streamer locked />
            <NotificationForm.Delivery guildId={guildId} type={type} webhookUrlMode="replace" />
            <NotificationForm.Message guildId={guildId} type={type} />
          </NotificationForm>
        </Modal.ModalBody>

        <Modal.ModalFooter>
          <NotificationForm.ErrorSummary />
          <Button type="button" variant="secondary" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="neon"
            onClick={methods.handleSubmit(handleSubmit)}
            disabled={isPending || isSuccess}
            isLoading={isPending}
          >
            Save Changes
          </Button>
        </Modal.ModalFooter>
      </FormProvider>
    </Modal>
  );
};

export default EditNotificationModal;
