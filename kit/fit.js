import { useEffect, useLayoutEffect, useRef } from 'react';

/**
 * Keeps a full-screen element exactly the size of the *visible* viewport.
 * On phones the on-screen keyboard shrinks the visual viewport but not the
 * layout viewport, so without this the page scrolls and the game ends up
 * behind the keyboard.
 */
export function useVisualViewport(ref) {
  useEffect(() => {
    const el = ref.current;
    const vv = window.visualViewport;
    if (!el) return undefined;
    const update = () => {
      const h = vv ? vv.height : window.innerHeight;
      el.style.setProperty('--gk-vh', `${h}px`);
      el.style.setProperty('--gk-vtop', `${vv ? vv.offsetTop : 0}px`);
    };
    update();
    vv?.addEventListener('resize', update);
    vv?.addEventListener('scroll', update);
    window.addEventListener('resize', update);
    return () => {
      vv?.removeEventListener('resize', update);
      vv?.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [ref]);
}

const MIN_SCALE = 0.45;

/**
 * Scales `fitRef` (laid out at stage size / scale, then shrunk with a
 * transform) so its content always fits inside `stageRef` without scrolling.
 * Content is measured in its own layout pixels, so games don't need to know.
 */
export function useFitToStage(stageRef, fitRef) {
  const scale = useRef(1);

  useLayoutEffect(() => {
    const stage = stageRef.current, fit = fitRef.current;
    if (!stage || !fit) return undefined;
    let raf = 0;

    const apply = (s) => {
      scale.current = s;
      fit.style.width = `${100 / s}%`;
      fit.style.height = `${100 / s}%`;
      fit.style.transform = s === 1 ? '' : `scale(${s})`;
    };
    // how much bigger than the fit box the content wants to be (1 = fits).
    // Uses real edges a few levels deep, so content centred and spilling out
    // on both sides (e.g. a tall card in a centred overlay) is fully counted.
    const overflow = () => {
      const w = fit.clientWidth, h = fit.clientHeight, s = scale.current;
      const fr = fit.getBoundingClientRect();
      let top = 0, left = 0, bottom = h, right = w, need = 1;
      for (const c of fit.children) {
        need = Math.max(need, c.scrollWidth / w, c.scrollHeight / h);
      }
      for (const el of fit.querySelectorAll(':scope > *, :scope > * > *, :scope > * > * > *')) {
        const parent = el.parentElement;
        if (parent !== fit && getComputedStyle(parent).overflow !== 'visible') continue; // clipped on purpose
        const r = el.getBoundingClientRect();
        if (!r.width && !r.height) continue;
        top = Math.min(top, (r.top - fr.top) / s);
        left = Math.min(left, (r.left - fr.left) / s);
        bottom = Math.max(bottom, (r.bottom - fr.top) / s);
        right = Math.max(right, (r.right - fr.left) / s);
      }
      return Math.max(need, (bottom - top) / h, (right - left) / w);
    };
    const measure = () => {
      raf = 0;
      // start from full size each time so the game can grow back when it can
      apply(1);
      let s = 1;
      for (let i = 0; i < 4; i++) {
        const need = overflow();
        if (need <= 1.002) break;
        s = Math.max(MIN_SCALE, s / need * 0.995);
        apply(s);
        if (s === MIN_SCALE) break;
      }
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(measure); };

    measure();
    const ro = new ResizeObserver(schedule);
    ro.observe(stage);
    const mo = new MutationObserver(schedule);
    mo.observe(fit, { childList: true, subtree: true, characterData: true });
    return () => { ro.disconnect(); mo.disconnect(); cancelAnimationFrame(raf); };
  }, [stageRef, fitRef]);
}
