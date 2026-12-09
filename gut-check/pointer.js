import { useRef } from 'react';

/** Pointer position in the drawing's own 640 x 360 coordinates. */
export function svgPoint(svg, e) {
  const m = svg.getScreenCTM();
  if (!m) return { x: 0, y: 0 };
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}

/**
 * Press, slide, release on an svg. Returns the props to spread on it.
 * onMove(point, isFirst) fires while pressed, onRelease(point) when let go.
 */
export function useDrag({ enabled = true, onMove, onRelease }) {
  const down = useRef(false);
  const cbs = useRef({});
  cbs.current = { enabled, onMove, onRelease };
  return {
    onPointerDown: (e) => {
      if (!cbs.current.enabled) return;
      down.current = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      cbs.current.onMove?.(svgPoint(e.currentTarget, e), true);
    },
    onPointerMove: (e) => {
      if (down.current && cbs.current.enabled) cbs.current.onMove?.(svgPoint(e.currentTarget, e), false);
    },
    onPointerUp: (e) => {
      if (!down.current) return;
      down.current = false;
      if (cbs.current.enabled) cbs.current.onRelease?.(svgPoint(e.currentTarget, e));
    },
    onPointerCancel: () => { down.current = false; },
  };
}

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
