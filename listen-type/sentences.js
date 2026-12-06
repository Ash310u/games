// Original dictation sentences in three tiers. Numbers are written as digits;
// the checker accepts either digits or spelled-out numbers.
export const TIERS = [
  {
    id: 'easy',
    label: 'short',
    sentences: [
      'The cat sat by the warm window.',
      'Please close the door behind you.',
      'We had soup for lunch today.',
      'My phone is almost out of battery.',
      'The coffee is still too hot.',
      'She left her keys on the desk.',
      'It started to rain after dinner.',
      'The build passed on the third try.',
      'Save your work before you leave.',
      'The dog wants to go outside.',
      'I fixed the typo in the title.',
      'Turn the music down a little.',
      'The meeting starts in ten minutes.',
      'Push the branch when you are done.',
      'The tests are green again.',
      'Bring a jacket, it is cold out.',
      'Our train was late this morning.',
      'He reads the logs every morning.',
      'The kettle clicked off.',
      'Lunch is on the table.',
    ],
  },
  {
    id: 'medium',
    label: 'medium',
    sentences: [
      'The new laptop arrived a day earlier than we expected.',
      'Remember to water the plants while I am away on holiday.',
      'Someone merged the pull request without running the tests first.',
      'The bakery on the corner sells bread until six in the evening.',
      'Restarting the server fixed the problem, but nobody knows why.',
      'We should rename this function before anyone else starts using it.',
      'The cache was cleared, and the page finally loaded quickly.',
      'My neighbour plays the piano every Sunday afternoon.',
      'Write the error message down before you close the terminal.',
      'The deploy is scheduled for Thursday, right after the standup.',
      'A quiet office is the best place to read long documents.',
      'The linter complained about a missing semicolon on line twelve.',
      'Our team ordered pizza to celebrate the release.',
      'The bus stop moved two streets further down the road.',
      'Please add a short comment explaining why this loop exists.',
      'The database backup finished just before midnight.',
      'I left my umbrella at the train station again.',
      'The intern found a bug that had been hiding for months.',
      'Turn off notifications if you want to focus for an hour.',
      'The weather app promised sunshine, but it snowed all day.',
    ],
  },
  {
    id: 'hard',
    label: 'long',
    sentences: [
      'Priya pushed 14 commits on Friday, and only 3 of them had useful messages.',
      'The migration touched 250 tables and took almost 40 minutes to finish.',
      'Ask Marcus whether the staging cluster still has 16 gigabytes of memory.',
      'Our flaky test failed 7 times out of 20, always on the slowest runner.',
      'Lena rewrote the parser in Rust and cut the startup time by half.',
      'The invoice listed 3 monitors, 2 keyboards, and a surprisingly expensive cable.',
      'Tomasz booked a table for 9 people at the little restaurant near the harbour.',
      'After 6 hours of debugging, Aisha realised the config file had a stray space.',
      'The quarterly report says we shipped 48 features and closed 312 tickets.',
      'Kenji suggested caching the results for 15 minutes to reduce the database load.',
      'The robot vacuum got stuck under the sofa 5 times this week.',
      'Olivia moved the backup job from 2 in the morning to 4 in the afternoon.',
      'Grandma\'s recipe needs 2 cups of flour, 3 eggs, and a pinch of cinnamon.',
      'The service returns 404 when the user name contains an unexpected character.',
      'Diego and Fatima argued for 30 minutes about tabs versus spaces.',
      'We found 11 unused dependencies, and removing them saved 90 megabytes.',
      'Before the demo, Noor tested the checkout flow on 4 different browsers.',
      'The ferry leaves every 45 minutes, but the last one goes at 11.',
      'Hiroshi\'s keyboard has 60 keys and no arrow keys, which he insists is fine.',
      'The postmortem listed 3 root causes, and every single one was a typo.',
    ],
  },
];

export const SESSION = 10;
// Tier per sentence slot: 3 short, 4 medium, 3 long.
export const PLAN = [0, 0, 0, 1, 1, 1, 1, 2, 2, 2];

/** Ten sentences for one session, ramping from short to long. */
export function pickSession(shuffle) {
  const pools = TIERS.map((t) => shuffle(t.sentences));
  return PLAN.map((tier) => ({ tier, text: pools[tier].pop() }));
}
