import { forwardRef } from 'react';
import { LuCheck } from 'react-icons/lu';
import { cn } from '@/lib/utils';
import { ICheckboxProps } from './Checkbox';

import styles from './styles.module.scss';

/**
 * Neon checkbox (same box as the table column menu). A visually hidden native input keeps keyboard,
 * form and react-hook-form `register` support — pass `checked`/`onChange` or spread `register(name)`.
 */
const Checkbox = forwardRef<HTMLInputElement, ICheckboxProps>(({ label, hint, size = 'md', className, disabled, ...props }, ref) => (
  <label className={cn(styles.root, styles[size], disabled && styles.disabled, className)}>
    <input ref={ref} type="checkbox" className={styles.input} disabled={disabled} {...props} />
    <span className={styles.box} aria-hidden>
      <LuCheck size={size === 'sm' ? 9 : 11} strokeWidth={3} />
    </span>
    {(label || hint) && (
      <span className={styles.text}>
        {label && <span className={styles.label}>{label}</span>}
        {hint && <span className={styles.hint}>{hint}</span>}
      </span>
    )}
  </label>
));

Checkbox.displayName = 'Checkbox';

export default Checkbox;
