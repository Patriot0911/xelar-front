import { cn } from '@/lib/utils';
import { TabsProps } from './Tabs';

import styles from './styles.module.scss';

const Tabs = <T extends string>({ items, value, onChange, label, fullWidth = false, className }: TabsProps<T>) => (
  <div className={cn(styles.tabs, fullWidth && styles.fullWidth, className)} role="tablist" aria-label={label}>
    {items.map(({ key, label: itemLabel, count, icon }) => (
      <button
        key={key}
        type="button"
        role="tab"
        aria-selected={value === key}
        className={cn(styles.tab, value === key && styles.tabActive)}
        onClick={() => onChange(key)}
      >
        {icon && <span className={styles.tabIcon} aria-hidden>{icon}</span>}
        {itemLabel}
        {count !== undefined && (
          <span className={styles.tabCount}>{count}</span>
        )}
      </button>
    ))}
  </div>
);

export default Tabs;
