import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Routes all keyboard input through an invisible, always-focused textarea.
 *
 * Desktop: keyboard-shortcut extensions (Vimium, Vimium C, Surfingkeys, ...)
 * stay in "insert mode" while an editable element has focus, so their shortcuts
 * don't fire while you type. Vimium still grabs Esc, which is why sessions also
 * accept shift+enter to stop.
 *
 * Phones: the on-screen keyboard only opens when a tap focuses a text field, so
 * taps focus the textarea directly and a "tap to type" button appears while it
 * is closed. Mobile keyboards often send keydown events without a real key
 * ("Unidentified", keyCode 229), so typed text is read from input events
 * instead and replayed to the game as key presses.
 */

const isTouch = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

// a minimal KeyboardEvent stand-in for keys recovered from input events
const synth = (key) => ({
  key, code: '', keyCode: 0, repeat: false, synthetic: true,
  shiftKey: false, ctrlKey: false, metaKey: false, altKey: false,
  preventDefault() {}, stopPropagation() {},
});

const SKIP_TARGETS = 'button, a, input, select, label, [role="button"]';

export default function KeySink({ onKey, onFocusChange }) {
  const sink = useRef(null);
  const prev = useRef('');            // textarea value already replayed to the game
  const keydownHandled = useRef(false); // the last keydown was a real key we already sent
  const composing = useRef(false);
  const [focused, setFocused] = useState(false);
  const [touch] = useState(isTouch);

  const focusSink = useCallback(() => {
    if (document.activeElement !== sink.current) sink.current?.focus({ preventScroll: true });
  }, []);
  // Phones only open the keyboard for a focus that happens during a tap; if the
  // textarea is already focused (keyboard dismissed), blur first so it reopens.
  const openKeyboard = useCallback(() => {
    sink.current?.blur();
    sink.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const kd = (e) => {
      // mobile IME: no real key; the text arrives through the input event
      if (e.key === 'Unidentified' || e.key === 'Process' || e.keyCode === 229 || e.isComposing) return;
      focusSink();
      onKey(e);
      // if the game didn't use the key, the browser types it into the textarea;
      // don't replay that character a second time from the input event
      const types = e.key.length === 1 || e.key === 'Enter' || e.key === 'Backspace' || e.key === 'Delete';
      keydownHandled.current = types && !e.defaultPrevented;
    };
    // a tap must focus the textarea inside the gesture, or phones won't open the keyboard
    const tap = (e) => { if (!e.target.closest?.(SKIP_TARGETS)) focusSink(); };
    const click = () => setTimeout(focusSink, 0); // after buttons handle the click
    window.addEventListener('keydown', kd);
    window.addEventListener('touchend', tap, { passive: true });
    // On phones, focus without a tap marks the field focused but never shows the
    // keyboard, so only grab focus automatically on devices with a real keyboard.
    if (!touch) {
      window.addEventListener('click', click);
      window.addEventListener('focus', focusSink);
      focusSink();
    }
    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('touchend', tap);
      window.removeEventListener('click', click);
      window.removeEventListener('focus', focusSink);
    };
  }, [onKey, focusSink, touch]);

  // Turn changes in the textarea into key presses (Backspace for deletions).
  const onInput = (e) => {
    const el = e.currentTarget;
    const now = el.value;
    if (keydownHandled.current) {
      keydownHandled.current = false;
    } else {
      const before = prev.current;
      let same = 0;
      while (same < before.length && same < now.length && before[same] === now[same]) same++;
      for (let i = before.length; i > same; i--) onKey(synth('Backspace'));
      for (const ch of now.slice(same)) onKey(synth(ch === '\n' ? 'Enter' : ch));
    }
    prev.current = now;
    // keep the buffer short, but never reset it mid-composition (it breaks the IME)
    if (!composing.current && now.length > 64) { el.value = ''; prev.current = ''; }
  };

  return (
    <>
      <textarea
        ref={sink}
        className="tc-key-sink"
        aria-label="typing input"
        autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
        enterKeyHint="enter"
        onFocus={() => { setFocused(true); onFocusChange?.(true); }}
        onBlur={(e) => {
          setFocused(false);
          onFocusChange?.(false);
          e.currentTarget.value = '';
          prev.current = '';
          if (touch) return; // on phones, closing the keyboard should stay closed
          // Vimium's Esc blurs the focused input; take focus straight back.
          setTimeout(() => {
            const a = document.activeElement;
            if (document.hasFocus() && (!a || a === document.body)) focusSink();
          }, 0);
        }}
        onCompositionStart={() => { composing.current = true; }}
        onCompositionEnd={() => { composing.current = false; }}
        onInput={onInput}
      />
      {touch && (
        <button
          type="button"
          className={`tc-tap-to-type ${focused ? 'mini' : ''}`}
          aria-label="Open the keyboard"
          onTouchEnd={(e) => { e.preventDefault(); openKeyboard(); }}
          onClick={openKeyboard}
        >
          {focused ? '⌨' : '⌨ tap to type'}
        </button>
      )}
    </>
  );
}
