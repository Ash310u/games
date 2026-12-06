import { useCallback, useEffect, useRef } from 'react';

/**
 * Routes all keyboard input through an invisible, always-focused textarea.
 * Keyboard-shortcut extensions (Vimium, Vimium C, Surfingkeys, ...) stay in
 * "insert mode" while an editable element has focus, so their shortcuts and
 * popups don't fire while you type. Vimium still grabs Esc, which is why
 * sessions also accept shift+enter to stop.
 */
export default function KeySink({ onKey, onFocusChange }) {
  const sink = useRef(null);
  const focusSink = useCallback(() => {
    if (document.activeElement !== sink.current) sink.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const kd = (e) => { focusSink(); onKey(e); };
    const click = () => setTimeout(focusSink, 0); // after buttons handle the click
    window.addEventListener('keydown', kd);
    window.addEventListener('click', click);
    window.addEventListener('focus', focusSink);
    focusSink();
    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('click', click);
      window.removeEventListener('focus', focusSink);
    };
  }, [onKey, focusSink]);

  return (
    <textarea
      ref={sink}
      className="tc-key-sink"
      aria-label="typing input"
      autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
      onFocus={() => onFocusChange?.(true)}
      onBlur={() => {
        onFocusChange?.(false);
        // Vimium's Esc blurs the focused input; take focus straight back.
        setTimeout(() => {
          const a = document.activeElement;
          if (document.hasFocus() && (!a || a === document.body)) focusSink();
        }, 0);
      }}
      onInput={(e) => { e.currentTarget.value = ''; }}
    />
  );
}
