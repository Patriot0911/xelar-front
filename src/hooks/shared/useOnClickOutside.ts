import { RefObject, useEffect } from 'react';

type TRef = RefObject<HTMLElement | null>;

/**
 * Calls `handler` on a mousedown / touchstart outside every given element.
 * Pass several refs when part of the UI lives in a portal (e.g. a dropdown rendered via `PortalDropdown`).
 */
const useOnClickOutside = (
  refs: TRef | TRef[],
  handler: (event: MouseEvent | TouchEvent) => void,
) => {
  useEffect(() => {
    const list = Array.isArray(refs) ? refs : [refs];

    const listener = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      const elements = list.map((r) => r.current).filter(Boolean) as HTMLElement[];
      if (elements.length === 0 || elements.some((el) => el.contains(target))) {
        return;
      }
      handler(event);
    };

    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);

    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
    // `refs` is usually a fresh array literal — the ref objects inside are stable, so depend on the handler only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handler]);
};

export default useOnClickOutside;
