// Commissions from the abbot.
//
// goal:          what must be done, shown in its own box
// from / to:     the peg the tower starts on, and the peg it must end on
// moves:         instruction stones available, e.g. ['AB', 'AC']; all six when omitted
// route:         every peg the whole tower must arrive on, in order
// naming:        sheets can be named and kept in the library
// references:    library scrolls can be tucked into other scrolls
// singleScroll:  the goal must be reached by one scroll, performed from the start
// capacity:      the most marks a scroll may hold
// seals:         { parchment, minutes } targets. Parchment counts every mark on the
//                performed scroll and on the scrolls tucked into it.
//
// The tower always stays where the last performance left it, until it is reset.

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
      'Welcome, apprentice. In this monastery we don’t carry the discs ourselves. We write instructions on parchment, and the monks carry them out.',
      'Each instruction is a stone. This one says <b>A→B</b>: “carry the top disc from peg A to peg B.” Drag the stone onto the parchment to write it, then press <b>Perform</b>.',
      'Carrying a disc takes time. Watch the incense under the window.',
    ],
    hint: 'Drag the A→B stone from the tray onto the sheet of parchment.',
    success: 'A monk bows, lifts the disc in both hands and carries it across. One minute of incense.',
    seals: { parchment: 1, minutes: 1 },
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
      'This disc belongs on peg C, and you have a new stone: <b>A→C</b>.',
      'You could go by way of B, but that’s two moves, and two minutes of incense instead of one.',
    ],
    hint: 'One stone is enough.',
    success: 'Straight there, in a single minute.',
    seals: { parchment: 1, minutes: 1 },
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
      'The larger disc is heavier. It needs two monks, and two minutes to carry.',
      'Bring both discs to peg C. You have a new stone, <b>B→C</b>.',
    ],
    hint: 'The small disc is in the way. Move it to B first.',
    success: 'Four minutes: the small disc moved twice, and the big one once.',
    seals: { parchment: 3, minutes: 4 },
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
      'Going backwards needs three new stones: <b>C→B</b>, <b>C→A</b> and <b>B→A</b>. You now have all six.',
    ],
    hint: 'Do what you did last time, in the other direction: get the small disc out of the way onto B first.',
    success: 'Back where it started.',
    seals: { parchment: 3, minutes: 4 },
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
      'They’ll be back before the incense burns very far.',
    ],
    hint: 'Before the biggest disc can go to C, the two smaller discs must be waiting on B.',
    success: 'Eleven minutes. The pilgrims return to find their tower on peg C.',
    seals: { parchment: 7, minutes: 11 },
  },
  {
    id: 'festival',
    goal: 'Take the two-disc tower around the pegs twice: <b>B, C, A, B, C, A</b>. You may perform as many scrolls as you like.',
    book: BOOK_2,
    title: 'The Festival',
    n: 2,
    from: 'A',
    to: 'A',
    route: ['B', 'C', 'A', 'B', 'C', 'A'],
    naming: true,
    intro: [
      'Today is the festival of the turning tower. The two-disc tower must travel <b>around the pegs twice</b>: to B, to C, back to A, then to B, to C and back to A again.',
      'That’s too much for one sheet. Give a sheet a name, and the librarian will keep it on the shelf and hand you a fresh one.',
    ],
    note: 'New: type a name at the top of the sheet to keep it. Every scroll on the shelf can be performed, and the tower stays where the last one left it.',
    hint: 'Write one sheet for each leg of the journey (A to B, B to C, C to A), name each one, then perform them in turn.',
    success: 'Twice around the pegs, and the library now holds three scrolls.',
    seals: { minutes: 24 },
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
      'Next year the abbot will be away. She wants the whole festival on <b>a single scroll</b> the monks can follow from beginning to end by themselves.',
      'Parchment is precious. Use as little as you can.',
    ],
    note: 'New: drag a scroll from the shelf onto a sheet. When the monks reach it, they fetch that scroll and follow it before carrying on.',
    hint: 'A scroll tucked into another takes up one mark of parchment, however long it is.',
    success: 'The whole festival on one scroll. Watch how the monks fetch each scroll from the shelf and return.',
    seals: { parchment: 15, minutes: 24 },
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
    success: 'Eleven minutes, from short strips. Each strip is small, but together they carry the whole tower.',
    seals: { minutes: 11 },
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
    success: 'Twenty-six minutes. Look along the shelf: how many of your strips have the same shape?',
    seals: { minutes: 26 },
  },
];

export const PEG_INDEX = { A: 0, B: 1, C: 2 };
