import { cn } from '@/lib/utils';
import { IInputProps } from './Input';

import styles from './styles.module.scss';

const Input = ({
  label,
  error,
  hint,
  icon,
  onIconClick,
  hideErrorMessage,
  hideHintOnError,
  touched,
  className,
  id,
  hideOptionalFlag,
  name,
  ...props
}: IInputProps) => {
  const inputId = id ?? name;
  const hasError = Boolean(error);
  const errorId = inputId ? `${inputId}-error` : undefined;
  // The row under the field renders only when it has something to say — no reserved empty space.
  const showHint = Boolean(hint) && (!hasError || !hideHintOnError);
  const showErrorText = hasError && !hideErrorMessage;

  return (
    <div className={styles.controller}>
      {
        (!!label || !hideOptionalFlag) && (
          <div className={styles['label-wrapper']}>
            {label && (<label htmlFor={inputId}>{label}</label>)}
            {(!props.required && !hideOptionalFlag) && (
              <span className={styles['flag-optional']}>Optional</span>
            )}
          </div>
        )
      }
      <div
        className={cn(className, styles['controller-input'])}
        data-state={hasError ? 'error' : touched ? 'valid' : undefined}
        data-disabled={props.disabled || undefined}
      >
        <input
          {...props}
          id={inputId}
          name={name}
          aria-invalid={hasError}
          aria-describedby={showErrorText ? errorId : undefined}
        />
        {icon && (
          <button type="button" className={styles['icon-button']} onClick={onIconClick}>
            {icon}
          </button>
        )}
      </div>
      {(showHint || showErrorText) && (
        <div className={styles.sub}>
          {showHint && <span className={styles.hint}>{hint}</span>}
          {showErrorText && (
            <span className={styles['controller-error']} id={errorId}>
              {error}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default Input;
