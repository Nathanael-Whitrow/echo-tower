// Intended solutions for each lesson: the library to have, the sheet,
// and the scrolls to perform in order. Used by the tests (every level must be
// solvable within its seals) and by the developer URL option
// ?level=<id>&solve&at=<ms>, which loads a solution and fast-forwards.

const m = (s) => ({ t: 'move', from: s[0], to: s[1] });
const moves = (...list) => list.map(m);
const call = (rite) => ({ t: 'call', rite });

const twoAB = { id: 'twoAB', name: 'Two to B', marks: moves('AC', 'AB', 'CB') };
const twoBC = { id: 'twoBC', name: 'Two from B to C', marks: moves('BA', 'BC', 'AC') };
const twoCA = { id: 'twoCA', name: 'Two from C back to A', marks: moves('CB', 'CA', 'BA') };
const twoAC = { id: 'twoAC', name: 'Two from A to C', marks: moves('AB', 'AC', 'BC') };
const twoCB = { id: 'twoCB', name: 'Two from C to B', marks: moves('CA', 'CB', 'AB') };
const twoBA = { id: 'twoBA', name: 'Two from B to A', marks: moves('BC', 'BA', 'CA') };
const threeAB = { id: 'threeAB', name: 'Three to B', marks: [call('twoAC'), m('AB'), call('twoCB')] };
const threeBC = { id: 'threeBC', name: 'Three from B to C', marks: [call('twoBA'), m('BC'), call('twoAC')] };

export const SOLUTIONS = {
  'first-bell': { library: [], draft: moves('AB'), perform: ['draft'] },
  'second-bell': { library: [], draft: moves('AC'), perform: ['draft'] },
  'two-discs': { library: [], draft: moves('AB', 'AC', 'BC'), perform: ['draft'] },
  backwards: { library: [], draft: moves('CB', 'CA', 'BA'), perform: ['draft'] },
  pilgrims: { library: [], draft: moves('AC', 'AB', 'CB', 'AC', 'BA', 'BC', 'AC'), perform: ['draft'] },
  'the-shelf': { library: [twoAB], draft: [], perform: ['twoAB'] },
  'fetch-and-carry': { library: [twoAB], draft: [call('twoAB'), ...moves('BA', 'BC', 'AC')], perform: ['draft'] },
  'one-scroll': {
    library: [twoAB, twoBC, twoCA],
    draft: [call('twoAB'), call('twoBC'), call('twoCA'), call('twoAB'), call('twoBC'), call('twoCA')],
    perform: ['draft'],
  },
  'pilgrims-return': { library: [twoAB, twoBC, twoCA], draft: [call('twoAB'), m('AC'), call('twoBC')], perform: ['draft'] },
  'short-strips': { library: [twoAB, twoBC, twoCA, twoAC, twoCB], draft: [call('twoAC'), m('AB'), call('twoCB')], perform: ['draft'] },
  'four-discs': {
    library: [twoAB, twoBC, twoCA, twoAC, twoCB, twoBA, threeAB, threeBC],
    draft: [call('threeAB'), m('AC'), call('threeBC')],
    perform: ['draft'],
  },
};
