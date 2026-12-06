import { tone } from '../typing-core/index.js';

export const sfx = {
  key: () => tone(1200 + Math.random() * 300, 0.02, 'square', 0.008),
  wrong: () => tone(150, 0.08, 'sawtooth', 0.025, 110),
  dodge: () => tone(320, 0.14, 'triangle', 0.04, 760),
  laser: () => tone(1400, 0.12, 'square', 0.03, 300),
  hit: () => tone(200, 0.3, 'sawtooth', 0.06, 45),
  stage: () => { tone(523, 0.1, 'square', 0.025); setTimeout(() => tone(784, 0.18, 'square', 0.025), 110); },
  boom: () => tone(160, 0.9, 'sawtooth', 0.07, 25),
};
