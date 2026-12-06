import { useEffect, useState } from 'react';
import { tone, setSoundEnabled } from '../typing-core/index.js';

const KEY = 'games_sound';
const read = () => localStorage.getItem(KEY) !== 'off';
setSoundEnabled(read());

/** Global sound on/off shared by every game. */
export function useSound() {
  const [on, setOn] = useState(read);
  useEffect(() => { setSoundEnabled(on); localStorage.setItem(KEY, on ? 'on' : 'off'); }, [on]);
  return [on, setOn];
}

/** Small set of UI sounds every game can use. */
export const sfx = {
  tick: () => tone(1100 + Math.random() * 200, 0.025, 'square', 0.01),
  ok: () => { tone(660, 0.07, 'triangle', 0.05); setTimeout(() => tone(990, 0.09, 'triangle', 0.05), 60); },
  bad: () => tone(160, 0.18, 'sawtooth', 0.05, 90),
  pop: () => tone(520 + Math.random() * 400, 0.06, 'sine', 0.06, 900),
  step: () => tone(440, 0.04, 'square', 0.02),
  light: (i = 0) => tone(330 * Math.pow(2, (i % 12) / 12), 0.22, 'sine', 0.07),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'square', 0.03), i * 90)),
  lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'sawtooth', 0.04), i * 140)),
};
export { tone };
