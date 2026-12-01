import { ReactNode, RefObject } from 'react';

export type TPortalDropdownPlacement = 'bottom' | 'top';

export interface IPortalDropdownProps {
  /** Element the dropdown is aligned to (left edge and width). */
  anchorRef: RefObject<HTMLElement | null>;
  isOpen: boolean;
  children: ReactNode;
  /** Ref to the portal wrapper — include it in click-outside checks, since it lives outside the anchor's tree. */
  contentRef?: RefObject<HTMLDivElement | null>;
  /** Gap between the anchor and the dropdown, px. Default 6. */
  offset?: number;
  /**
   * Expected max height of the content, px. If there is less room below the anchor than this and more
   * room above, the dropdown opens upwards. Default 260.
   */
  maxHeight?: number;
  /**
   * Called when anything outside the dropdown scrolls (page, modal body, table). Pass the close handler to
   * dismiss the dropdown instead of letting it follow the anchor. Without it the dropdown re-positions.
   * Scrolling inside the dropdown itself never triggers it.
   */
  onScrollOutside?: () => void;
}
