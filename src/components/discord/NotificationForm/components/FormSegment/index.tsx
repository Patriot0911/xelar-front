'use client';

import { useId } from 'react';
import { cn } from '@/lib/utils';
import { IFormSegmentProps } from './FormSegment';

import styles from './styles.module.scss';

/** A semantic group of form fields: heading + one-line purpose, then the fields. */
const FormSegment = ({ title, description, segment, className, children }: IFormSegmentProps) => {
  const titleId = useId();

  return (
    <section className={cn(styles.root, className)} aria-labelledby={titleId} data-segment={segment}>
      <header className={styles.header}>
        <h3 id={titleId} className={styles.title}>{title}</h3>
        <p className={styles.description}>{description}</p>
      </header>
      {children}
    </section>
  );
};

export default FormSegment;
