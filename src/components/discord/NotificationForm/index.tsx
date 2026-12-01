'use client';

import { cn } from '@/lib/utils';
import FormSegment from './components/FormSegment';
import StreamerSegment from './components/StreamerSegment';
import DeliverySegment from './components/DeliverySegment';
import MessageSegment from './components/MessageSegment';
import ErrorSummary from './components/ErrorSummary';
import { INotificationFormProps } from './NotificationForm';

import styles from './styles.module.scss';

/**
 * Body of the add / edit notification forms, split into semantic segments.
 * Must be rendered inside a react-hook-form `FormProvider` whose values extend `TNotificationFormBase`.
 */
const NotificationForm = ({ className, children }: INotificationFormProps) => (
  <div className={cn(styles.root, className)}>{children}</div>
);

NotificationForm.Segment  = FormSegment;
NotificationForm.Streamer = StreamerSegment;
NotificationForm.Delivery = DeliverySegment;
NotificationForm.Message  = MessageSegment;
/** Goes into the modal footer (inside the same `FormProvider`), not into the form body. */
NotificationForm.ErrorSummary = ErrorSummary;

export default NotificationForm;
