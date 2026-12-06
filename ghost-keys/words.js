// Word bank for Ghost Keys, grouped by length, plus the prompt generator.
import { LISTS } from '../typing-core/index.js';
import { pick, rand } from '../kit/index.js';

const BANK = `
time word game door lamp fish rain snow gold blue park ship road tree wind star moon milk salt rock bird cake
frog king leaf mint nest page ring sand tide wolf yarn zinc coat desk echo fern glow harp iris jazz kite lime
mask oven pine rose silk vase wave bell crow dusk fog gate hill jade lake mist opal reed seal tusk veil
apple beach chair dream eagle flame ghost house ivory juice knife lemon music night ocean piano queen river stone
tiger voice water youth zebra brave cloud dance field grape heart light magic novel pearl quiet robot smile train
world orbit sugar candy storm amber blaze cabin denim ember frost globe honey jewel karma lotus maple noble olive
plume quilt raven spice thorn vivid wheat yacht cider fable gleam haste
anchor bridge castle dragon energy forest garden hollow island jungle kitten lizard marble needle orange pirate
rabbit silver temple violet winter yellow zipper basket candle desert finger guitar harbor insect jacket ladder
mirror pencil rocket shadow summer ticket velvet wizard puzzle coffee bronze cactus falcon glider meadow nectar
oyster parrot quiver saddle tundra walnut
balloon captain diamond emerald freedom giraffe harvest journey kingdom lantern monster network octopus pancake
quarter rainbow sparrow thunder unicorn venture whisper blanket chapter dolphin fortune gallery horizon kitchen
library mystery pottery science stadium teacher volcano weather cabinet phantom compass crystal biscuit cyclone
lobster mustard orchard pelican saffron trumpet
aircraft birthday campfire daylight elephant fragment goldfish hedgehog illusion keyboard landmark marathon
notebook overcoat pinecone question railroad sandwich treasure umbrella vacation windmill yearbook absolute
backpack cardinal dinosaur envelope festival gemstone hospital junction mountain necklace original painting
scramble sunlight tortoise triangle universe velocity flamingo lavender midnight porcelain
adventure butterfly chocolate dangerous education fireplace guardians happiness important labyrinth lightning
marvelous nightfall orchestra pineapple quicksand reckoning sanctuary telescope vegetable waterfall wonderful
yesterday afternoon boomerang carnation dandelion encounter framework gentleman hurricane invisible knowledge
landscape moonlight nostalgia operation porcupine raspberry snowflake submarine tributary wallpaper
generation basketball strawberry chandelier lighthouse background earthquake motorcycle friendship playground
watermelon adventurer atmosphere compassion discovered experience foundation helicopter impossible journalist
laboratory microphone nightshade orchestral passengers quarantine restaurant skateboard television underwater
vocabulary wilderness xylophones blacksmith
grasshopper imagination celebration butterflies mathematics temperature information environment observatory
adventurous beautifully candlelight dragonflies electricity fingerprint nightingale opportunity quicksilver
skyscrapers screwdriver storyteller watercolour wheelbarrow spectacular
kaleidoscope thunderstorm photographer construction intelligence championship refrigerator neighborhood
encyclopedia grandparents independence mysteriously presentation relationship astronomical breakthrough
catastrophic conversation headquarters illustration marshmallows metropolitan nevertheless transmission
unbelievable kindergarten irresistible
extraordinary perpendicular communication understanding revolutionary international entertainment
comprehensive archaeologist questionnaire sophisticated philosophical
characteristic accomplishment responsibility constellations photosynthesis transformation electromagnetic
congratulations
`;

const ALL = [...new Set([
  ...BANK.split(/\s+/),
  ...LISTS.english,
  ...LISTS.galactic,
].filter((w) => /^[a-z]{3,}$/.test(w)))];

/** Words keyed by length: { 3: [...], 4: [...], ... } */
const BY_LEN = ALL.reduce((acc, w) => ((acc[w.length] ||= []).push(w), acc), {});
const MAX_LEN = Math.max(...Object.keys(BY_LEN).map(Number));

function wordOfLength(n, avoid) {
  const len = Math.min(MAX_LEN, Math.max(3, n));
  // Walk outward if a length bucket is missing.
  for (let d = 0; d < 6; d++) {
    const list = BY_LEN[len + d] || BY_LEN[len - d];
    if (list) {
      let w = pick(list);
      for (let i = 0; i < 4 && w === avoid; i++) w = pick(list);
      return w;
    }
  }
  return pick(ALL);
}

/** Target letter count for a level: 4 at level 1, about one more per level, 12+ from level 10. */
export function targetLength(level) {
  const base = 4 + Math.floor((level - 1) * 0.9);
  if (base >= 12) return 12 + rand(Math.min(4, base - 10));
  return base + rand(2);
}

/** How long the word stays on screen: 1500ms shrinking to a 350ms floor. */
export const displayMs = (level) => Math.max(350, 1500 - (level - 1) * 100);

function phrase(len) {
  const a = 3 + rand(Math.max(1, len - 6));
  return `${wordOfLength(a)} ${wordOfLength(Math.max(3, len - a))}`;
}

function twist(word) {
  const chars = [...word];
  if (Math.random() < 0.5) {
    // Drop a digit somewhere after the first letter, e.g. "orbit7" or "or3bit".
    const at = Math.random() < 0.5 ? chars.length : 1 + rand(chars.length - 1);
    chars.splice(at, 0, String(rand(10)));
  } else {
    // Capitalise one to three random letters.
    const n = 1 + rand(Math.min(3, Math.ceil(chars.length / 4)));
    for (let i = 0; i < n; i++) {
      const j = rand(chars.length);
      if (chars[j] !== ' ') chars[j] = chars[j].toUpperCase();
    }
  }
  return chars.join('');
}

/** Builds the next prompt for a level, avoiding an immediate repeat. */
export function makePrompt(level, prev) {
  const len = targetLength(level);
  let text;
  if (level >= 6 && len >= 7 && Math.random() < 0.3) text = phrase(len);
  else text = wordOfLength(len, prev);
  if (level >= 8 && Math.random() < 0.25) text = twist(text);
  return text === prev ? makePrompt(level, prev) : text;
}

/** Letters that count for scoring (spaces ignored). */
export const letterCount = (s) => s.replace(/\s/g, '').length;

/** Case-sensitive only when the prompt actually has capitals. */
export function matches(typed, target) {
  if (target === target.toLowerCase()) return typed.toLowerCase() === target;
  return typed === target;
}
