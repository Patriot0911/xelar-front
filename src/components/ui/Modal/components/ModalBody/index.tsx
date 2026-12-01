'use client';

import { useRef } from 'react';
import useScrollEdges from '@/hooks/shared/useScrollEdges';
import { cn } from '@/lib/utils';
import { IModalBodyProps } from './ModalBody';

import styles from './styles.module.scss';

const ModalBody = ({ children, className, scrollable = false, ...props }: IModalBodyProps) => {
  const formRef = useRef<HTMLFormElement>(null);
  const { canScrollUp, canScrollDown } = useScrollEdges(formRef, scrollable);

  const form = (
    <form
      {...props}
      ref={formRef}
      className={cn(styles.body, scrollable && styles.scrollable, className)}
    >
      {children}
    </form>
  );

  if (!scrollable) return form;

  // Shadows sit on top of the scroll area (not as its background), so fields with their own fill
  // can't hide them. They only show while there is more content in that direction.
  return (
    <div className={styles.scrollFrame}>
      {form}
      <span className={cn(styles.shadow, styles.shadowTop)} data-visible={canScrollUp} aria-hidden />
      <span className={cn(styles.shadow, styles.shadowBottom)} data-visible={canScrollDown} aria-hidden />
    </div>
  );
}

export default ModalBody;
