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
// shortTip:      said on failing with a scroll too short to work, for players who
//                perform one stamp at a time
// kept:          the lesson must be performed from a scroll on the shelf
// coach:         a gentle glow on the next step, for a lesson with a new tool:
//                'keep' (name this scroll) or 'tuck' (drag this one in)
// seals:         { parchment, moves } targets. Parchment counts every mark on the
//                performed scroll and on the scrolls tucked into it. Moves counts
//                the discs the monks carried. In Book I one mark is one move, so
//                only Book II, where a tucked scroll can stand for many moves,
//                has a moves seal. (Nothing ever measures time.)
//
// intro:         the abbot's lines. A line can also be { say, show, point }:
//                show reveals pieces of the interface as the line is said
//                (they stay revealed from then on), and point lights them up
//                on a darkened screen while the abbot talks about them.
//
// Every performance starts from a fresh tower on the `from` peg.

const stamp = (m) => `.stamp[aria-label="Stamp ${m[0]} to ${m[1]}"]`;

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
      { say: 'This disc belongs on peg C, and you have a new stamp: <b>A→C</b>.', point: [stamp('AC')] },
      'You could go by way of B, but that’s two marks on the parchment instead of one.',
      { say: 'Parchment is precious. Use as little as you can, and you’ll earn the <b>Seal of Parchment</b>. Each lesson says how few marks it takes.', show: ['seals'], point: ['#seals .seal-goal'] },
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
      { say: 'Bring both discs to peg C. You have a new stamp, <b>B→C</b>.', point: [stamp('BC')] },
      { say: 'If you get stuck, ask me for a hint. If you forget what I said, I’ll say it again.', show: ['hint'], point: ['#hintBtn', '#againBtn'] },
    ],
    hint: 'The small disc is in the way. Move it to B first.',
    shortTip: 'Each time you press Perform, the tower goes back to the start. So <b>put all your stamps on one scroll</b>, one after another, and then press Perform once.',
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
      { say: 'Going backwards needs three new stamps: <b>C→B</b>, <b>C→A</b> and <b>B→A</b>. You now have all six.', point: [stamp('CB'), stamp('CA'), stamp('BA')] },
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
      { say: 'This will take a longer scroll. A mark in the wrong place can be dragged to the right one, and a mark you don’t want can be dragged off the scroll altogether.', point: ['#scrolls .scroll.draft'] },
    ],
    hint: 'Before the biggest disc can go to C, the two smaller discs must be waiting on B.',
    success: 'The pilgrims return to find their tower on peg C.',
    seals: { parchment: 7 },
  },
  {
    id: 'the-shelf',
    goal: 'Move the two-disc tower from peg <b>A</b> to peg <b>B</b>, with a scroll kept <b>on the shelf</b>.',
    book: BOOK_2,
    title: 'The Shelf',
    n: 2,
    from: 'A',
    to: 'B',
    naming: true,
    kept: true,
    coach: 'keep',
    intro: [
      'A good scroll is worth keeping. From today, the library is open to you.',
      'Write a scroll that brings these two discs to peg B. You’ve done harder.',
      { say: 'Then give it a <b>name</b>, here, and the librarian will put it on the shelf. Perform it from there.', point: ['#scrolls .scroll.draft'] },
    ],
    hint: 'The small disc waits on C this time. When the scroll is written, name it at the top, then press Perform.',
    success: 'It’s on the shelf now, ready for whenever you need it.',
    seals: { parchment: 3 },
  },
  {
    id: 'fetch-and-carry',
    goal: 'Move the two-disc tower from peg <b>A</b> to peg <b>B</b>, then on to peg <b>C</b>, with <b>one scroll</b>. A scroll holds four marks.',
    book: BOOK_2,
    title: 'Fetch and Carry',
    n: 2,
    from: 'A',
    to: 'C',
    route: ['B', 'C'],
    naming: true,
    references: true,
    singleScroll: true,
    capacity: 4,
    coach: 'tuck',
    intro: [
      'Peg B first, and then peg C. But parchment is scarce: today a scroll holds only four marks.',
      { say: 'Your scroll for peg B is still on the shelf. Drag it by its handle onto your fresh scroll. It takes up a single mark.', point: ['#scrolls .shelf .scroll', '#scrolls .scroll.draft'] },
      'When the monks reach it, they’ll fetch that scroll, follow it, and come back for the rest.',
    ],
    hint: 'Tuck in the scroll that moves the tower to B. Then write the three marks that take it from B to C.',
    success: 'Four marks on your scroll, and six moves made.',
    seals: { parchment: 8 },
  },
  {
    id: 'one-scroll',
    goal: 'Take the two-disc tower around the pegs twice (<b>B, C, A, B, C, A</b>) with <b>one scroll</b>. A scroll holds six marks.',
    book: BOOK_2,
    title: 'Twice Around',
    n: 2,
    from: 'A',
    to: 'A',
    route: ['B', 'C', 'A', 'B', 'C', 'A'],
    naming: true,
    references: true,
    singleScroll: true,
    capacity: 6,
    intro: [
      'It’s the festival of the turning tower. The tower goes around the pegs twice: to B, to C and home to A, and then again.',
      'Write each journey once and keep it. A scroll on the shelf can be used as often as you like.',
    ],
    hint: 'There are only three journeys: A to B, B to C, and C to A. Keep a scroll for each, then tuck them in, in order.',
    success: 'Three journeys written, six journeys made.',
    seals: { parchment: 15 },
  },
  {
    id: 'pilgrims-return',
    goal: 'Move the three-disc tower from peg <b>A</b> to peg <b>C</b>, with <b>one scroll</b>. A scroll holds five marks.',
    book: BOOK_2,
    title: 'The Pilgrims Return',
    n: 3,
    from: 'A',
    to: 'C',
    naming: true,
    references: true,
    singleScroll: true,
    capacity: 5,
    intro: [
      'The pilgrims are back, and so is their three-disc tower. You needed seven marks last time. Today a scroll holds five.',
      'But you have something now that you didn’t have then. Look along your shelf.',
    ],
    hint: 'Before the biggest disc can move, the two smaller ones must be waiting on B. A scroll on your shelf does exactly that.',
    success: 'The same tower, with less to write.',
    seals: { parchment: 9 },
  },
  {
    id: 'short-strips',
    goal: 'Move the three-disc tower from peg <b>A</b> to peg <b>B</b>, with <b>one scroll</b>. A scroll holds three marks.',
    book: BOOK_2,
    title: 'Short Strips',
    n: 3,
    from: 'A',
    to: 'B',
    naming: true,
    references: true,
    singleScroll: true,
    capacity: 3,
    intro: [
      'Only short strips of parchment are left. <b>Each one holds three marks.</b>',
      'This time the three discs go to peg B. Keep the scroll when it’s done. You may be glad of it.',
    ],
    hint: 'Small tower to C, biggest disc to B, small tower from C to B. Write a scroll for each small tower, and keep them.',
    success: 'Three marks, and a whole tower moves.',
    seals: { parchment: 9 },
  },
  {
    id: 'four-discs',
    goal: 'Move the four-disc tower from peg <b>A</b> to peg <b>C</b>, with <b>one scroll</b>. A scroll holds three marks.',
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
      'It’s one disc more than last time, and your shelf is fuller than it was.',
    ],
    hint: 'Three discs to B, biggest disc to C, three discs from B to C. If you kept your last scroll, the first of those is already on the shelf.',
    success: 'Look along the shelf: how many of your scrolls have the same shape?',
    seals: { moves: 15 },
  },
];

export const PEG_INDEX = { A: 0, B: 1, C: 2 };
