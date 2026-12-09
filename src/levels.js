// Lessons from the abbot.
//
// goal:          what must be done, shown in its own box
// from / to:     the peg the tower starts on, and the peg it must end on
// moves:         instruction stamps available, e.g. ['AB', 'AC']; all six when omitted
// route:         every peg the whole tower must arrive on, in order
// naming:        scrolls can be named and kept in the library
// references:    library scrolls can be tucked into other scrolls
// singleScroll:  the goal must be reached by one scroll (always true now that
//                every performance starts from a fresh tower; kept for the text)
// capacity:      the most marks a scroll may hold
// seals:         { parchment, moves } targets. Parchment counts every mark on the
//                performed scroll and on the scrolls tucked into it. Moves counts
//                the discs the monks carried. In Book I one mark is one move, so
//                only Book II, where a tucked scroll can stand for many moves,
//                has a moves seal. (Nothing ever measures time.)
//
// Every performance starts from a fresh tower on the `from` peg.

const BOOK_1 = 'Book I · The Apprentice';
const BOOK_2 = 'Book II · The Library';

export const LEVELS = [
  {
    id: 'first-bell',
    goal: 'Move the disc from peg <b>A</b> to peg <b>B</b>.',
    book: BOOK_1,
    title: 'The First Disc',
    n: 1,
    from: 'A',
    to: 'B',
    moves: ['AB'],
    intro: [
      'We never move the discs with our own hands. We write on parchment, and the monks do exactly what is written.',
      'Each instruction is carved on a stamp. This one says <b>A→B</b>: “carry the top disc from peg A to peg B.” Press it onto the parchment, then press <b>Perform</b>.',
    ],
    hint: 'Drag the A→B stamp onto the scroll, or tap it.',
    success: 'A monk bows, lifts the disc in both hands and carries it across.',
    seals: { parchment: 1 },
  },
  {
    id: 'second-bell',
    goal: 'Move the disc from peg <b>A</b> to peg <b>C</b>.',
    book: BOOK_1,
    title: 'Further Along',
    n: 1,
    from: 'A',
    to: 'C',
    moves: ['AB', 'AC'],
    intro: [
      'This disc belongs on peg C, and you have a new stamp: <b>A→C</b>.',
      'You could go by way of B, but that’s two marks on the parchment instead of one.',
      'Parchment is precious. The shortest scrolls earn a seal.',
    ],
    hint: 'One stamp is enough.',
    success: 'Straight there, in a single carry.',
    seals: { parchment: 1 },
  },
  {
    id: 'two-discs',
    goal: 'Move the two-disc tower from peg <b>A</b> to peg <b>C</b>.',
    book: BOOK_1,
    title: 'Two Discs',
    n: 2,
    from: 'A',
    to: 'C',
    moves: ['AB', 'AC', 'BC'],
    intro: [
      'Now there are two discs. Remember the oldest rule: <b>a larger disc may never rest on a smaller one.</b>',
      'The larger disc is heavier. It takes two monks to carry.',
      'Bring both discs to peg C. You have a new stamp, <b>B→C</b>.',
    ],
    hint: 'The small disc is in the way. Move it to B first.',
    success: 'The small disc moved twice, and the big one once.',
    seals: { parchment: 3 },
  },
  {
    id: 'backwards',
    goal: 'Move the two-disc tower from peg <b>C</b> back to peg <b>A</b>.',
    book: BOOK_1,
    title: 'The Way Back',
    n: 2,
    from: 'C',
    to: 'A',
    intro: [
      'The pilgrims changed their minds. They want the tower back on peg A.',
      'Going backwards needs three new stamps: <b>C→B</b>, <b>C→A</b> and <b>B→A</b>. You now have all six.',
    ],
    hint: 'Do what you did last time, in the other direction: get the small disc out of the way onto B first.',
    success: 'Back where it started.',
    seals: { parchment: 3 },
  },
  {
    id: 'pilgrims',
    goal: 'Move the three-disc tower from peg <b>A</b> to peg <b>C</b>.',
    book: BOOK_1,
    title: 'The Pilgrims’ Tower',
    n: 3,
    from: 'A',
    to: 'C',
    intro: [
      'A tower of three discs stands on peg A. The pilgrims would like it on peg C when they return from their walk.',
    ],
    hint: 'Before the biggest disc can go to C, the two smaller discs must be waiting on B.',
    success: 'The pilgrims return to find their tower on peg C.',
    seals: { parchment: 7 },
  },
  {
    id: 'one-scroll',
    goal: 'Take the two-disc tower around the pegs twice (<b>B, C, A, B, C, A</b>) by performing <b>one scroll</b>.',
    book: BOOK_2,
    title: 'A Scroll of Scrolls',
    n: 2,
    from: 'A',
    to: 'A',
    route: ['B', 'C', 'A', 'B', 'C', 'A'],
    naming: true,
    references: true,
    singleScroll: true,
    intro: [
      'Today is the festival of the turning tower. The two-disc tower must travel <b>around the pegs twice</b>: to B, to C, back to A, then to B, to C and back to A again.',
      'That’s far too much for one scroll. Give a scroll a name and the librarian will keep it on the shelf and hand you a fresh one. Then tuck shelf scrolls into your new one, so the monks can follow <b>one scroll</b> from beginning to end.',
      'Parchment is precious. Use as little as you can.',
    ],
    note: 'New: type a name at the top of your scroll to keep it. Drag a scroll from the shelf onto another scroll to tuck it in: when the monks reach it, they fetch that scroll and follow it before carrying on.',
    hint: 'A scroll tucked into another takes up one mark of parchment, however long it is.',
    success: 'The whole festival on one scroll. Watch how the monks fetch each scroll from the shelf and return.',
    seals: { parchment: 15, moves: 18 },
  },
  {
    id: 'short-strips',
    goal: 'Move the three-disc tower from peg <b>A</b> to peg <b>C</b> by performing <b>one scroll</b>. Each scroll holds at most three marks.',
    book: BOOK_2,
    title: 'Short Strips',
    n: 3,
    from: 'A',
    to: 'C',
    naming: true,
    references: true,
    singleScroll: true,
    capacity: 3,
    intro: [
      'The parchment-maker is unwell, and only short strips remain. <b>Each one holds three marks.</b>',
      'The pilgrims’ three-disc tower must get from A to C, on one scroll the monks can follow by themselves.',
    ],
    hint: 'Seven moves won’t fit on one strip. Are any of the scrolls already on the shelf useful here?',
    success: 'Each strip is small, but together they carry the whole tower.',
    seals: { moves: 7 },
  },
  {
    id: 'four-discs',
    goal: 'Move the four-disc tower from peg <b>A</b> to peg <b>C</b> by performing <b>one scroll</b>. Each scroll holds at most three marks.',
    book: BOOK_2,
    title: 'Four Discs',
    n: 4,
    from: 'A',
    to: 'C',
    naming: true,
    references: true,
    singleScroll: true,
    capacity: 3,
    intro: [
      'Four discs, and still only short strips.',
      'The library is growing.',
    ],
    hint: 'Your last strip for three discs had a small tower, one disc, and a small tower. Could a four-disc strip look the same?',
    success: 'Look along the shelf: how many of your strips have the same shape?',
    seals: { moves: 15 },
  },
];

export const PEG_INDEX = { A: 0, B: 1, C: 2 };
