'use client';

import { useEffect } from 'react';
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
  buildNotificationPayload,
  parsePayloadToFormValues,
} from '../NotificationForm/notification-payload';
import { editNotificationSchema, TEditNotificationForm } from './edit-notification.scheme';
import type { IEditNotificationModalProps } from './EditNotificationModal';

import styles from './styles.module.scss';

const EditNotificationModal = ({ type, notification, guildId, isOpen, onClose }: IEditNotificationModalProps) => {
  const botMutation = useUpdateDiscordNotificationMutation();
  const webhookMutation = useUpdateWebhookNotificationMutation();

  const buildDefaults = (): TEditNotificationForm => ({
    ...NOTIFICATION_FORM_BASE_DEFAULTS,
    ...parsePayloadToFormValues(notification.messagePayload),
    channelId: type === 'bot' ? notification.channelId ?? '' : '',
    webhookUrl: '',
    isDisabled: !!notification.isDisabled,
    gameFilters: notification.gameFilters ?? [],
  });

  const methods = useForm<TEditNotificationForm>({
    resolver: zodResolver(editNotificationSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: buildDefaults(),
  });

  const { field: isDisabledField } = useController({ control: methods.control, name: 'isDisabled' });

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
    const payload = buildNotificationPayload(data, type);

    if (type === 'bot') {
      botMutation.mutate({
        id: notification.id,
        data: {
          costType:    NotificationCostType.Personal,
          channelId:   data.channelId?.trim() || undefined,
          isDisabled:  data.isDisabled,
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
          isDisabled:  data.isDisabled,
          gameFilters: data.gameFilters,
          payload,
        },
      });
    }
  };

  const streamer  = notification.streamerEvent?.streamer?.displayName ?? '—';
  const eventLabel = getTwitchEventLabel(notification.streamerEvent?.event);

  return (
    <Modal isOpen={isOpen} onClose={onClose} isLoading={isPending}>
      <Modal.ModalHeader
        category="Notifications · Discord · Server"
        title="Edit Notification"
        description={`${streamer} · ${eventLabel}`}
      />

      <FormProvider {...methods}>
        <Modal.ModalBody className={styles.scrollableBody}>
          <NotificationForm>
            <NotificationForm.Segment {...NOTIFICATION_FORM_SEGMENTS.status}>
              <Switch
                checked={!!isDisabledField.value}
                onChange={isDisabledField.onChange}
                label="Disable notification"
                hint="Skip this notification without deleting it."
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
