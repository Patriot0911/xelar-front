import { ReactNode } from 'react';

export interface INotificationFormProps {
  className?: string;
  /** Segments: `NotificationForm.Streamer`, `.Delivery`, `.Message`, or a custom `NotificationForm.Segment`. */
  children: ReactNode;
}
