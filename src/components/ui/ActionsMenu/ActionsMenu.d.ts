import { ReactNode } from 'react';
import { IconType } from 'react-icons';

export type ActionsMenuItemVariant = 'default' | 'danger';

export interface IActionsMenuItem {
  key: string;
  label: string;
  /** An icon component (rendered at 15px) or a ready element. */
  icon?: IconType | ReactNode;
  /** Secondary line under the label. */
  description?: string;
  variant?: ActionsMenuItemVariant;
  disabled?: boolean;
  /** Draws a divider above the item — e.g. to set destructive actions apart. */
  separatorBefore?: boolean;
  onSelect: () => void;
};

export interface IActionsMenuProps {
  items: IActionsMenuItem[];
  /** Accessible name of the trigger. */
  label?: string;
  /** Text next to the trigger icon; omit for an icon-only trigger. */
  triggerText?: string;
  align?: 'start' | 'end';
  /** `md` — glass 36px button (heroes, headers); `sm` — 28px borderless trigger for table rows. Default `md`. */
  size?: 'md' | 'sm';
  className?: string;
};
