import { RefObject, useEffect, useState } from 'react';

export interface IScrollEdges {
  /** There is content above the visible area. */
  canScrollUp: boolean;
  /** There is content below the visible area. */
  canScrollDown: boolean;
}

const EPSILON = 1; // sub-pixel rounding

/**
 * Tracks whether a scroll container has hidden content above / below — for scroll shadows.
 * Updates on scroll, on container resize and when the content changes size (children added / removed /
 * resized), so toggling a section inside it is picked up too. Pass `enabled = false` to skip the work.
 */
const useScrollEdges = (ref: RefObject<HTMLElement | null>, enabled = true): IScrollEdges => {
  const [edges, setEdges] = useState<IScrollEdges>({ canScrollUp: false, canScrollDown: false });

  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;

    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const canScrollUp = el.scrollTop > EPSILON;
        const canScrollDown = el.scrollTop + el.clientHeight < el.scrollHeight - EPSILON;
        setEdges((prev) =>
          prev.canScrollUp === canScrollUp && prev.canScrollDown === canScrollDown
            ? prev
            : { canScrollUp, canScrollDown },
        );
      });
    };

    const resizeObserver = new ResizeObserver(measure);
    const observeChildren = () => {
      resizeObserver.disconnect();
      resizeObserver.observe(el);
      Array.from(el.children).forEach((child) => resizeObserver.observe(child));
      measure();
    };
    const mutationObserver = new MutationObserver(observeChildren);

    observeChildren();
    mutationObserver.observe(el, { childList: true });
    el.addEventListener('scroll', measure, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      el.removeEventListener('scroll', measure);
    };
  }, [ref, enabled]);

  return edges;
};

export default useScrollEdges;
