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
export function useFitToStage(stageRef, fitRef, { keepWidth = false } = {}) {
  // keepWidth: for content whose height grows with its width (e.g. a fixed-aspect
  // canvas), lay out at full width and scale only by height, centring the result.
  const scale = useRef(1);

  useLayoutEffect(() => {
    const stage = stageRef.current, fit = fitRef.current;
    if (!stage || !fit) return undefined;
    let raf = 0;

    const apply = (s) => {
      scale.current = s;
      fit.style.width = keepWidth ? '100%' : `${100 / s}%`;
      fit.style.height = `${100 / s}%`;
      fit.style.transform = s === 1 ? '' : keepWidth ? `translateX(${(1 - s) * 50}%) scale(${s})` : `scale(${s})`;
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
      const fw = fr.width / s, fh = fr.height / s;
      // A small box that hides its overflow (a sliding typing strip, a code
      // panel) clips on purpose; a full-size wrapper that clips does not.
      const clipCache = new Map();
      const clips = (a) => {
        if (!clipCache.has(a)) {
          let v = false;
          if (getComputedStyle(a).overflow !== 'visible') {
            const r = a.getBoundingClientRect();
            v = r.width / s < fw * 0.97 || r.height / s < fh * 0.97;
          }
          clipCache.set(a, v);
        }
        return clipCache.get(a);
      };
      const clipsOnPurpose = (el) => {
        for (let a = el.parentElement; a && a !== fit; a = a.parentElement) if (clips(a)) return true;
        return false;
      };
      for (const el of fit.querySelectorAll(':scope > *, :scope > * > *, :scope > * > * > *, :scope > * > * > * > *, :scope > * > * > * > * > *')) {
        if (clipsOnPurpose(el)) continue;
        const r = el.getBoundingClientRect();
        if (!r.width && !r.height) continue;
        top = Math.min(top, (r.top - fr.top) / s);
        left = Math.min(left, (r.left - fr.left) / s);
        bottom = Math.max(bottom, (r.bottom - fr.top) / s);
        right = Math.max(right, (r.right - fr.left) / s);
      }
      return keepWidth ? Math.max((bottom - top) / h, 1) : Math.max(need, (bottom - top) / h, (right - left) / w);
    };
    const measure = () => {
      raf = 0; clearTimeout(timer); timer = 0;
      // already fits at full size: nothing to write (the common desktop case)
      if (scale.current === 1 && overflow() <= 1.002) return;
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
    let timer = 0;
    const schedule = () => { if (!raf) raf = requestAnimationFrame(measure); };
    // content changes can be very frequent (spawning targets, typing): check at most every 200ms
    const scheduleSoon = () => { if (!timer && !raf) timer = setTimeout(schedule, 200); };

    measure();
    const ro = new ResizeObserver(schedule);
    ro.observe(stage);
    const mo = new MutationObserver(scheduleSoon);
    mo.observe(fit, { childList: true, subtree: true, characterData: true });
    return () => { ro.disconnect(); mo.disconnect(); cancelAnimationFrame(raf); clearTimeout(timer); };
  }, [stageRef, fitRef, keepWidth]);
}
