// Original practice passages. Paragraphs are separated by blank lines.
// Each question has exactly one correct option (`a` is its 0-based index).

const PASSAGES = [
  {
    id: 'review',
    title: 'The Kindest Code Review',
    tag: 'dev',
    text: `Mara had been reviewing pull requests for nine years before she noticed that her best reviews were the short ones. Early on she left forty comments on every change, convinced that thoroughness meant volume. Authors stopped asking her to review anything.

So she changed her method. Before writing a single comment she now reads the description twice and asks one question: what is this change trying to do? Only then does she open the diff. She sorts her notes into three piles. Problems that would break production go first and block the merge. Questions come second, phrased as genuine questions rather than disguised orders. Style preferences go last, and most of them she simply deletes.

The result surprised her team. Review time dropped from two days to an afternoon, and the number of bugs reaching production fell rather than rose. People began tagging her on purpose.

Her one rule, written on a sticky note above her monitor, is short: review the code, never the coder.`,
    questions: [
      { q: 'What does Mara do before opening the diff?', o: ['Runs the test suite', 'Reads the description twice', 'Checks who wrote the change', 'Counts the changed lines'], a: 1 },
      { q: 'What happens to most of her style preferences?', o: ['She blocks the merge', 'She turns them into questions', 'She deletes them', 'She saves them for a later review'], a: 2 },
      { q: 'How did bugs reaching production change?', o: ['They fell', 'They rose slightly', 'They stayed the same', 'They doubled at first'], a: 0 },
    ],
  },
  {
    id: 'deploy',
    title: 'Friday, 4:52 PM',
    tag: 'dev',
    text: `The deploy started at 4:52 on a Friday, which everyone later agreed was the first mistake. It was a small change, a single line that raised a connection timeout from five seconds to thirty. The tests passed. The canary looked healthy for ten minutes, so the rollout continued to every region.

At 5:20 the payment service began to slow down. Requests that used to fail quickly were now waiting the full thirty seconds before giving up, and each waiting request held a database connection. The pool, sized for one hundred connections, filled in under a minute. New requests queued behind the old ones, and the queue grew faster than anyone could read the graphs.

The on-call engineer, Tomas, tried scaling up the servers, which only opened more connections to an already exhausted database. What finally worked was the boring option: rolling back the one-line change. Recovery took four minutes.

The postmortem listed no villains. It did add one new rule: timeouts are configuration that can take down a system, so they get the same review as code.`,
    questions: [
      { q: 'What did the change do?', o: ['Doubled the connection pool', 'Raised a timeout from five to thirty seconds', 'Added a new payment region', 'Removed a database index'], a: 1 },
      { q: 'Why did scaling up the servers not help?', o: ['The deploy pipeline was locked', 'The servers were in the wrong region', 'It opened more connections to an exhausted database', 'The canary blocked it'], a: 2 },
      { q: 'What finally fixed the outage?', o: ['Restarting the database', 'Rolling back the change', 'Raising the pool to two hundred', 'Disabling payments'], a: 1 },
    ],
  },
  {
    id: 'cache',
    title: 'How a Cache Remembers',
    tag: 'dev',
    text: `A cache is a small, fast memory that sits in front of a large, slow one. When a program asks for a piece of data, the cache checks whether it already holds a copy. If it does, that is a hit, and the answer comes back almost instantly. If not, that is a miss, and the request travels on to the slower store, with the result saved in the cache on the way back.

Because a cache is small, it must eventually forget things. The most common strategy is called least recently used: when space runs out, throw away whatever has gone untouched the longest. The bet is that data used recently will probably be used again soon, and for most real programs the bet pays off.

The hard part is not remembering but knowing when a memory has gone stale. If the original data changes, the cached copy is now a lie. Some caches simply expire every entry after a fixed time to live. Others are told explicitly when to drop an entry. Getting this wrong is so common that engineers joke there are only two hard problems in computing: naming things and cache invalidation.`,
    questions: [
      { q: 'What is it called when the cache already holds the data?', o: ['A miss', 'A hit', 'An eviction', 'A fault'], a: 1 },
      { q: 'What does a least-recently-used cache throw away?', o: ['The largest entry', 'The newest entry', 'The entry untouched the longest', 'A random entry'], a: 2 },
      { q: 'What does the passage call the hard part of caching?', o: ['Knowing when a copy has gone stale', 'Choosing fast memory', 'Making the cache big enough', 'Counting hits and misses'], a: 0 },
    ],
  },
  {
    id: 'terminal',
    title: 'A Short History of the Terminal',
    tag: 'dev',
    text: `The first computer terminals were not screens at all. They were teleprinters, heavy machines that typed on rolls of paper. You pressed a key, the character travelled down a wire to the computer, and the reply clattered out a line at a time. Every command you had ever typed was preserved on paper piled on the floor.

In the 1970s, video terminals replaced the paper. They looked like small televisions with keyboards attached, but they kept many of the old habits. Text still flowed in lines. Special sequences of characters, called escape codes, told the screen to move the cursor, clear a line, or switch to bold.

Then personal computers arrived, and the physical terminal disappeared into software. The window you type commands into today is a terminal emulator, a program pretending to be one of those 1970s machines. It still understands the same escape codes, which is why a modern progress bar can redraw itself in place. The word tty, found throughout Unix, is a quiet fossil: it stands for teletypewriter.`,
    questions: [
      { q: 'What did the first terminals print on?', o: ['Punched cards', 'Rolls of paper', 'Small television screens', 'Magnetic tape'], a: 1 },
      { q: 'What do escape codes do?', o: ['Encrypt commands', 'Exit a running program', 'Tell the screen to move the cursor or change text', 'Connect two computers'], a: 2 },
      { q: 'What does tty stand for?', o: ['Teletypewriter', 'Text terminal', 'Type to you', 'Timed transfer'], a: 0 },
    ],
  },
  {
    id: 'rubber-duck',
    title: 'The Duck on the Desk',
    tag: 'dev',
    text: `Many programmers keep a small rubber duck on their desk, and it is not decoration. When they are stuck on a bug, they explain the code to the duck, line by line, out loud. Surprisingly often, the bug reveals itself halfway through the explanation, and the duck receives the credit.

The trick works because explaining forces you to slow down. When you read your own code silently, your brain fills in what you meant to write rather than what you actually wrote. Saying each step aloud breaks that habit. You have to state what the variable holds, why the loop stops, and what the function returns, and the moment your words disagree with the code, you have found the problem.

The duck has one great advantage over a colleague: it never interrupts and never gets bored. Some teams have formalised the idea. Before asking a teammate for help, you must first explain the problem in writing, as if to a stranger. Roughly half of those messages are never sent, because writing them solved the problem.`,
    questions: [
      { q: 'Why does explaining code aloud help?', o: ['It forces you to slow down', 'It makes the code run faster', 'It reminds you of the documentation', 'It lets a colleague hear it'], a: 0 },
      { q: 'What advantage does the duck have over a colleague?', o: ['It knows more languages', 'It never interrupts or gets bored', 'It is always available online', 'It writes tests'], a: 1 },
      { q: 'What happens to roughly half of the written help requests?', o: ['They are answered by the duck', 'They are ignored', 'They are never sent', 'They become bug reports'], a: 2 },
    ],
  },
  {
    id: 'git',
    title: 'Why Git Uses Hashes',
    tag: 'dev',
    text: `Every commit in Git has a name that looks like random noise: a long string of letters and digits. It is not random. It is a hash, a fingerprint calculated from the commit's contents, including the files, the message, the author and the name of the commit that came before it.

This design has a useful consequence. Because each commit includes its parent's hash, changing anything in history changes every hash after it. You cannot quietly edit an old commit; the fingerprints would no longer match, and anyone comparing copies would notice immediately.

It also makes sharing efficient. When two copies of a repository talk to each other, they compare hashes rather than files. If both already have an object with the same hash, they know the content is identical and skip it. Only the genuinely new pieces travel over the network.

Most people never type a full hash. Git accepts any prefix that is unique within the repository, so the first seven characters are usually enough to point at exactly one commit.`,
    questions: [
      { q: 'What is a commit hash calculated from?', o: ['The time of day only', "The commit's contents, including its parent", 'A random number generator', 'The branch name'], a: 1 },
      { q: 'What happens if you change an old commit?', o: ['Only that commit changes', 'Git deletes the branch', 'Every later hash changes too', 'Nothing visible happens'], a: 2 },
      { q: 'How many characters of a hash are usually enough?', o: ['Seven', 'Three', 'Twenty', 'All forty'], a: 0 },
    ],
  },
  {
    id: 'octopus',
    title: 'The Octopus Mind',
    tag: 'nature',
    text: `An octopus has about five hundred million neurons, roughly as many as a dog. What makes it strange is where those neurons live. Only about a third sit in its central brain. The rest are spread through its eight arms, which means each arm can taste, touch and make simple decisions largely on its own.

Researchers have watched a severed arm continue to reach for food and pass it toward where the mouth would have been. In a living animal, the central brain seems to give general instructions, such as go and explore that crevice, while the arm works out the details.

Octopuses are also escape artists. In aquariums they have unscrewed jar lids from the inside, squeezed through gaps no wider than their beak, and in at least one famous case, slipped out of a tank at night to visit a neighbouring one.

Perhaps most surprising is how short their lives are. Most species live only one or two years. All that intelligence is learned fast and lost early, with no parents around to teach the young.`,
    questions: [
      { q: "Where are most of an octopus's neurons?", o: ['In its central brain', 'In its arms', 'In its eyes', 'In its skin'], a: 1 },
      { q: 'Octopuses can squeeze through gaps no wider than their…', o: ['Its eyes', 'Its suckers', 'Its beak', 'Its shell'], a: 2 },
      { q: 'How long do most octopus species live?', o: ['One or two years', 'About ten years', 'Several decades', 'A few weeks'], a: 0 },
    ],
  },
  {
    id: 'forest',
    title: 'The Underground Network',
    tag: 'nature',
    text: `Walk through an old forest and you see separate trees standing apart. Underground, many of them are connected. Thin threads of fungus wrap around their roots and stretch between them, forming a web that can link dozens of trees across a hillside.

The arrangement is a trade. The fungus cannot make its own food, so it takes sugars that the trees produce from sunlight. In return, it extends the trees' reach far beyond their own roots, gathering water and minerals such as phosphorus from soil the roots could never explore.

Some studies suggest the network does more than trade. Carbon has been traced moving from large, sunlit trees to seedlings growing in deep shade, which may help the young ones survive until a gap opens in the canopy. Scientists still argue about how much of this sharing happens in nature and how important it really is.

What is not in doubt is the scale. A single teaspoon of healthy forest soil can contain several kilometres of fungal thread.`,
    questions: [
      { q: 'What does the fungus receive from the trees?', o: ['Water', 'Phosphorus', 'Sugars', 'Shade'], a: 2 },
      { q: 'Which trees may receive carbon through the network?', o: ['Seedlings in deep shade', 'Dead trees', 'Trees on other hillsides', 'The tallest trees'], a: 0 },
      { q: 'How much fungal thread can a teaspoon of soil hold?', o: ['A few centimetres', 'Several kilometres', 'About one metre', 'Hundreds of kilometres'], a: 1 },
    ],
  },
  {
    id: 'voyager',
    title: 'The Farthest Traveller',
    tag: 'space',
    text: `Voyager 1 was launched in 1977 on a mission expected to last about five years. Its job was to fly past Jupiter and Saturn and send home photographs. It did that, and then it simply kept going.

Today it is the most distant human-made object, more than twenty-four billion kilometres from Earth. A radio signal, travelling at the speed of light, takes over twenty-two hours to reach it. The transmitter on board has about the power of a refrigerator light bulb, and the giant dishes listening for it on Earth pick up a signal billions of times weaker than a watch battery.

In 2012 the spacecraft crossed the heliopause, the boundary where the wind of particles from the Sun gives way to the space between stars. It was the first object we built to leave that bubble.

Voyager carries a golden record with sounds and images of Earth: greetings in fifty-five languages, whale song, music and a mother's laugh. Its power source is slowly fading, and within a few years it will fall silent, still travelling.`,
    questions: [
      { q: 'How long was the mission originally expected to last?', o: ['About fifty years', 'About five years', 'About one year', 'Until it left the Sun’s bubble'], a: 1 },
      { q: 'What happened in 2012?', o: ['It photographed Saturn', 'It lost contact with Earth', 'It crossed the heliopause', 'It was launched'], a: 2 },
      { q: 'How many languages are greetings recorded in?', o: ['Fifty-five', 'Twelve', 'Five', 'One hundred'], a: 0 },
    ],
  },
  {
    id: 'moon-dust',
    title: 'The Trouble with Moon Dust',
    tag: 'space',
    text: `When the Apollo astronauts came home, they talked about the views, the silence and the strange low gravity. They also talked, with surprising feeling, about the dust.

Moon dust is nothing like the dust on Earth. Here, wind and water round off tiny particles over millions of years. On the Moon there is no wind and no water, so the grains stay sharp and jagged, more like crushed glass than flour. They cling to everything, partly because sunlight gives them an electric charge.

On Apollo 17, the dust wore through layers of the astronauts' boots and jammed the joints of their suits. Back inside the lunar module, it floated up once their helmets were off. Harrison Schmitt developed a kind of hay fever from breathing it, and the crews described its smell as like spent gunpowder.

Engineers planning new missions take the problem seriously. Ideas include suits that dock to the outside of a vehicle, so the dusty suit never comes indoors, and coatings that use electric fields to push the particles away.`,
    questions: [
      { q: 'Why are Moon dust grains so sharp?', o: ['They are made of metal', 'There is no wind or water to wear them down', 'Meteorites keep breaking them', 'The low gravity sharpens them'], a: 1 },
      { q: 'What did crews say the dust smelled like?', o: ['Burnt toast', 'Wet sand', 'Spent gunpowder', 'Nothing at all'], a: 2 },
      { q: 'What is one idea for keeping dust out of vehicles?', o: ['Suits that dock to the outside', 'Never landing on the Moon', 'Vacuum cleaners in the airlock', 'Painting the suits white'], a: 0 },
    ],
  },
  {
    id: 'longitude',
    title: 'The Clock That Found the Sea',
    tag: 'history',
    text: `For centuries, sailors could measure how far north or south they were by the height of the Sun at noon. Knowing how far east or west, their longitude, was far harder. Ships ran aground on coasts their navigators believed were still days away.

In 1714 the British government offered a prize of twenty thousand pounds for a practical solution. Most experts expected the answer to come from astronomy. Instead it came from John Harrison, a carpenter who taught himself to build clocks.

His idea was simple to state. Carry a clock set to the time at your home port. At local noon, compare it with that clock. Every hour of difference means fifteen degrees of longitude. The difficulty was building a clock that kept perfect time on a rolling, damp ship as temperatures swung from cold to tropical.

Harrison spent over forty years on the problem. His fourth design, small enough to hold in two hands, lost only a few seconds on a voyage to Jamaica. The committee was slow to reward him, and he received most of the money only near the end of his life.`,
    questions: [
      { q: 'What was Harrison’s original trade?', o: ['Astronomer', 'Sailor', 'Carpenter', 'Mapmaker'], a: 2 },
      { q: 'How much longitude does one hour of time difference mean?', o: ['Fifteen degrees', 'One degree', 'Thirty degrees', 'Sixty degrees'], a: 0 },
      { q: 'How big was his fourth design?', o: ['The size of a cabinet', 'Small enough to hold in two hands', 'As large as a ship’s wheel', 'Smaller than a coin'], a: 1 },
    ],
  },
  {
    id: 'printing',
    title: 'Letters in a Tray',
    tag: 'history',
    text: `Around 1450, in the German city of Mainz, Johannes Gutenberg combined several existing ideas into a machine that changed how knowledge spread. Presses already existed for making wine and olive oil. Gutenberg's real breakthrough was the type: small metal blocks, each carrying a single letter, cast quickly and identically in a hand mould.

A printer arranged the letters into words and lines, inked them, and pressed paper against them. When the page was finished, the type was broken up and reused for the next. He also developed an oil-based ink that clung to metal better than the water-based inks used by scribes.

The famous Gutenberg Bible took several years to complete, and about one hundred and eighty copies were made. A scribe might need a year or more to copy a single Bible by hand.

Printing spread astonishingly fast. Within fifty years, presses were running in more than two hundred European cities, and millions of books had been printed. Even our language keeps traces of the trade: capital letters were stored in the upper case of the tray, and small letters in the lower case.`,
    questions: [
      { q: "What was Gutenberg's real breakthrough, according to the passage?", o: ['The press itself', 'Reusable metal type', 'Paper made from cotton', 'Translating the Bible'], a: 1 },
      { q: 'About how many copies of the Gutenberg Bible were made?', o: ['Twelve', 'Two thousand', 'One hundred and eighty', 'One million'], a: 2 },
      { q: 'Where does the term lower case come from?', o: ['Where small letters were stored in the tray', 'A style of handwriting', 'The bottom of the printed page', 'A cheaper ink'], a: 0 },
    ],
  },
];

export default PASSAGES;
