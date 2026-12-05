const ENGLISH = `the be of and a to in he have it that for they i with as not on she at by this we you do but from or
which one would all will there say who make when can more if no man out other so what time up go about than into
could state only new year some take come these know see use get like then first any work now may such give over
think most even find day also after way many must look before great back through long where much should well people
down own just because good each those feel seem how high too place little world very still nation hand old life tell
write become here show house both between need mean call develop under last right move thing general school never
same another begin while number part turn real leave might want point form off child few small since against ask
late home interest large person end open public follow during present without again hold govern around possible
head consider word program problem however lead system set order eye plan run keep face fact group play stand
increase early course change help line`;

const GALACTIC = `orbit nova star comet void dust moon sun ring halo beam warp jump dash flux ion glow neon pulse quark atom
core hull wing fuel gear bolt ray arc sky ice fire rock iron vega rigel deneb luna terra mars pluto titan atlas helix
prism laser radar sonar probe drone pilot radio signal vector galaxy nebula quasar pulsar cosmos plasma photon crater
meteor rocket thrust launch cockpit beacon cipher shield hangar dock port zone zero alpha delta gamma omega sigma
drift glide soar dive spin roll veer hover cruise sprint escape evade dodge strike hunt seek eclipse zenith orbital
gravity asteroid comet solar lunar stellar cosmic void ember storm frost xenon carbon cobalt chrome apex astral
horizon module capsule airlock reactor engine boost`;

export const LISTS = {
  english: ENGLISH.split(/\s+/).filter(Boolean),
  galactic: GALACTIC.split(/\s+/).filter(Boolean),
};

export function genWords(listName, n, prev = '') {
  const list = LISTS[listName] || LISTS.english;
  const out = [];
  let last = prev;
  while (out.length < n) {
    const w = list[(Math.random() * list.length) | 0];
    if (w === last) continue;
    out.push(w);
    last = w;
  }
  return out;
}
