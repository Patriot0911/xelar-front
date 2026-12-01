'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IPortalDropdownProps, TPortalDropdownPlacement } from './PortalDropdown';

interface IPosition {
  left: number;
  width: number;
  placement: TPortalDropdownPlacement;
  /** `top` when placed below the anchor, `bottom` (from the viewport bottom) when placed above. */
  top?: number;
  bottom?: number;
}

/**
 * Renders `children` in a portal on `document.body`, fixed under (or above) `anchorRef` while `isOpen`,
 * tracking scroll / resize. Use it for popovers that must escape `overflow: hidden` / scrolling containers
 * (modal bodies, tables).
 */
const PortalDropdown = ({
  anchorRef,
  isOpen,
  children,
  contentRef,
  offset = 6,
  maxHeight = 260,
  onScrollOutside,
}: IPortalDropdownProps) => {
  const [position, setPosition] = useState<IPosition | null>(null);
  const frameRef = useRef<number>(0);
  // Latest handler without re-subscribing the listeners on every render (it's usually an inline closure).
  const onScrollOutsideRef = useRef(onScrollOutside);
  onScrollOutsideRef.current = onScrollOutside;

  useLayoutEffect(() => {
    if (!isOpen) {
      setPosition(null);
      return;
    }

    const measure = () => {
      if (!anchorRef.current) return;
      const r = anchorRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const spaceBelow = viewportHeight - r.bottom - offset;
      const spaceAbove = r.top - offset;
      const openUp = spaceBelow < maxHeight && spaceAbove > spaceBelow;

      setPosition(
        openUp
          ? { placement: 'top', bottom: viewportHeight - r.top + offset, left: r.left, width: r.width }
          : { placement: 'bottom', top: r.bottom + offset, left: r.left, width: r.width },
      );
    };

    measure();

    // Re-measure on resize / scroll so the position stays in sync
    const onUpdate = () => {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = requestAnimationFrame(measure);
    };

    // Capture phase: scroll doesn't bubble, and it can come from any container (page, modal body, table).
    const onScroll = (event: Event) => {
      const target = event.target as Node | null;
      // Scrolling the list itself (long option lists) is not a reason to move or close it.
      if (target && contentRef?.current?.contains(target)) return;
      if (onScrollOutsideRef.current) {
        onScrollOutsideRef.current();
        return;
      }
      onUpdate();
    };

    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onUpdate);

    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onUpdate);
      cancelAnimationFrame(frameRef.current);
    };
  }, [isOpen, anchorRef, contentRef, offset, maxHeight]);

  if (!isOpen || !position || typeof window === 'undefined') return null;

  return createPortal(
    <div
      ref={contentRef}
      data-placement={position.placement}
      style={{
        position: 'fixed',
        top: position.top,
        bottom: position.bottom,
        left: position.left,
        width: position.width,
        zIndex: 9999,
      }}
    >
      {children}
    </div>,
    document.body,
  );
};

export default PortalDropdown;
