import { PropsWithChildren } from 'react';
import { cn } from '@/lib/utils';
import PortalDropdown from '../../../PortalDropdown';
import { useSelectContext } from '../../context';

import styles from './styles.module.scss';

interface ISelectAreaProps extends PropsWithChildren {
  className?: string;
}

// Keep in sync with `max-height` in styles.module.scss — used to decide whether to open upwards.
const AREA_MAX_HEIGHT = 250;

/**
 * Options list. Rendered through `PortalDropdown`, so a scrolling modal body or an `overflow: hidden`
 * container can't clip it; it opens upwards when there's no room below the field and closes when the
 * page / modal body scrolls (scrolling the list itself keeps it open).
 */
const SelectArea = ({ children, className }: ISelectAreaProps) => {
  const { isOpen, anchorRef, areaRef, close } = useSelectContext();

  return (
    <PortalDropdown
      anchorRef={anchorRef}
      contentRef={areaRef}
      isOpen={isOpen}
      maxHeight={AREA_MAX_HEIGHT}
      onScrollOutside={close}
    >
      <div className={cn(styles.area, className)} role="listbox">
        {children}
      </div>
    </PortalDropdown>
  );
};

export default SelectArea;
