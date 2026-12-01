'use client';

import { cn } from '@/lib/utils';
import { ISwitchProps } from './Switch';

import styles from './styles.module.scss';

const Switch = ({ checked, onChange, label, hint, disabled, variant = 'row', className }: ISwitchProps) => {
  return (
    <label
      className={cn(styles.switchRow, styles[variant], disabled && styles.switchRowDisabled, className)}
      data-disabled={disabled || undefined}
    >
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        className={cn(styles.switchTrack, checked && styles.switchTrackChecked)}
        onClick={() => onChange(!checked)}
      >
        <span className={styles.switchThumb} />
      </button>
      {(label || hint) && (
        <span className={styles.switchText}>
          {label && <span className={styles.switchLabel}>{label}</span>}
          {hint && <span className={styles.switchHint}>{hint}</span>}
        </span>
      )}
    </label>
  );
};

export default Switch;
