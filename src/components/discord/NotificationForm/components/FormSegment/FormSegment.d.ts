import { ReactNode } from 'react';

export interface IFormSegmentProps {
  /** Short name of the segment, e.g. "Streamer". */
  title: string;
  /** One line on what this segment is responsible for. */
  description: string;
  className?: string;
  children: ReactNode;
}
