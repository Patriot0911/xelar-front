'use client';

import { MouseEvent } from 'react';
import { useFormContext } from 'react-hook-form';
import { LuCircleAlert } from 'react-icons/lu';
import { cn } from '@/lib/utils';
import { ERROR_SUMMARY_FIELDS, TErrorSummarySegment } from './error-summary.config';
import { IErrorSummaryProps } from './ErrorSummary';

import styles from './styles.module.scss';

/**
 * One-line list of invalid fields for the modal footer — instead of messages under each field,
 * which would push the layout around. Shown after the first submit attempt; each name jumps to its field.
 * Must be rendered inside the form's `FormProvider`.
 */
const ErrorSummary = ({ className }: IErrorSummaryProps) => {
  const { formState: { errors, isSubmitted }, setFocus } = useFormContext();

  if (!isSubmitted) return null;

  const items: { label: string; name: string; segment: TErrorSummarySegment; message?: string }[] = [];
  ERROR_SUMMARY_FIELDS.forEach(({ name, label, segment }) => {
    const error = errors[name];
    if (!error || items.some((item) => item.label === label)) return;
    items.push({ name, label, segment, message: typeof error.message === 'string' ? error.message : undefined });
  });

  const unknownCount = Object.keys(errors).filter((key) => !ERROR_SUMMARY_FIELDS.some((f) => f.name === key)).length;
  if (unknownCount > 0) items.push({ name: '', label: 'Other fields', segment: 'message' });

  if (items.length === 0) return null;

  const handleJump = (event: MouseEvent<HTMLButtonElement>, name: string, segment: TErrorSummarySegment) => {
    const scope = event.currentTarget.closest('[role="dialog"]') ?? document;
    scope.querySelector(`[data-segment="${segment}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // Custom fields (game filters, embed fields) don't register a focusable ref — scrolling is enough there.
    if (name) {
      try { setFocus(name); } catch { /* not focusable */ }
    }
  };

  return (
    <div className={cn(styles.root, className)} role="alert">
      <LuCircleAlert size={14} className={styles.icon} aria-hidden />
      <span className={styles.lead}>Check:</span>
      <ul className={styles.list}>
        {items.map(({ name, label, segment, message }) => (
          <li key={label}>
            <button
              type="button"
              className={styles.item}
              title={message}
              onClick={(event) => handleJump(event, name, segment)}
            >
              {label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ErrorSummary;
