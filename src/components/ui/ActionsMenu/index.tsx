'use client';

import { Fragment } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { IconType } from 'react-icons';
import { LuEllipsis } from 'react-icons/lu';
import { cn } from '@/lib/utils';
import { IActionsMenuItem, IActionsMenuProps } from './ActionsMenu';

import styles from './styles.module.scss';

/** "More actions" dropdown (Radix: keyboard navigation, focus management, portal). */
const renderIcon = (icon: IActionsMenuItem['icon']) => {
  if (!icon) return null;
  if (typeof icon === 'function') {
    const Icon = icon as IconType;
    return <Icon size={15} className={styles.icon} aria-hidden />;
  }
  return <span className={styles.icon} aria-hidden>{icon}</span>;
};

const ActionsMenu = ({
  items,
  label = 'More actions',
  triggerText,
  align = 'end',
  size = 'md',
  className,
}: IActionsMenuProps) => (
  <DropdownMenu.Root modal={false}>
    <DropdownMenu.Trigger asChild>
      <button
        type="button"
        className={cn(styles.trigger, size === 'sm' && styles.small, triggerText && styles.withText, className)}
        aria-label={label}
      >
        <LuEllipsis size={16} aria-hidden />
        {triggerText}
      </button>
    </DropdownMenu.Trigger>

    <DropdownMenu.Portal>
      <DropdownMenu.Content className={styles.content} align={align} sideOffset={8} collisionPadding={12}>
        {items.map(({ key, label: itemLabel, icon, description, variant = 'default', disabled, separatorBefore, onSelect }, index) => (
          <Fragment key={key}>
            {separatorBefore && index > 0 && <DropdownMenu.Separator className={styles.separator} />}
            <DropdownMenu.Item
              className={cn(styles.item, styles[variant])}
              disabled={disabled}
              onSelect={onSelect}
            >
              {renderIcon(icon)}
              <span className={styles.text}>
                <span className={styles.label}>{itemLabel}</span>
                {description && <span className={styles.description}>{description}</span>}
              </span>
            </DropdownMenu.Item>
          </Fragment>
        ))}
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>
);

export default ActionsMenu;
