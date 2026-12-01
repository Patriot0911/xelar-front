'use client';

import { FieldValues, useController, useFormContext } from 'react-hook-form';
import { IFormTextareaProps } from './FormTextarea';
import { cn } from '@/lib/utils';
import { getFieldFeedback } from '@/lib/field-feedback';
import styles from './styles.module.scss';

const FormTextarea = <T extends FieldValues>({
  label,
  name,
  className,
  hint,
  hideErrorMessage,
  ...props
}: IFormTextareaProps<T>) => {
  const { control, formState: { isSubmitted } } = useFormContext<T>();
  const {
    field,
    fieldState: { error, isTouched, isDirty },
  } = useController({ name, control });

  const { state, showError } = getFieldFeedback({
    hasError: Boolean(error),
    hasValue: Boolean(field.value),
    isDirty,
    isTouched,
    isSubmitted,
  });

  return (
    <div className={styles['controller']}>
      <div className={styles['label-wrapper']}>
        <label htmlFor={name}>{label}</label>
        {!props.required && (
          <span className={styles['flag-optional']}>Optional</span>
        )}
      </div>
      <div
        className={cn(className, styles['controller-input'])}
        data-state={state}
        data-disabled={props.disabled || undefined}
      >
        <textarea
          {...field}
          {...props}
          id={name}
          aria-invalid={showError}
          aria-describedby={showError && !hideErrorMessage ? `${name}-error` : undefined}
          value={field.value ?? ''}
        />
      </div>
      {hint && <span className={styles.hint}>{hint}</span>}
      {showError && !hideErrorMessage && (
        <span className={styles['controller-error']} id={`${name}-error`}>
          {error?.message}
        </span>
      )}
    </div>
  );
};

export default FormTextarea;
