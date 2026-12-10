# Echo Tower

*A quiet puzzle game for the web about monks, golden discs, and a great deal of time. Players learn mathematical recursion without being told that's what they're doing.*

---

## The Pitch

You're an apprentice at a mountain monastery where monks move golden discs between three pegs. The rules are ancient:

1. Move one disc at a time.
2. Only the top disc of a stack may move.
3. Never place a larger disc on a smaller one.

The abbot doesn't want you to move the discs yourself, but to write **rites**: short scrolls of instructions that the monks carry out. You start by drawing simple sequences of moves. Over time the scrolls get names, then numbers, then letters standing in for pegs, and eventually a rite that refers to itself.

By the end, players are reading and writing recurrence relations, unfolding definitions, spotting closed forms in tables, and making simple induction arguments. The game never uses those words until the final scene.

Each move is a small ceremony that ends with the monastery bell. The monks bow, lift the disc together, and carry it across. The smallest disc needs one monk and **about a minute**. Bigger discs need more monks and more time. As towers grow, the world outside the window speeds up: the sun races across the sky, then seasons turn, the monks grow old, the monastery is rebuilt, glaciers move, and stars drift. Players can see exponential growth happening.

---

## Design Pillars

1. **Teach by stealth.** Every mathematical idea first appears as a practical tool for a monastery job. There's no mathematical notation until very late, and the game never says "recursion" until the end.
2. **Short scrolls are beautiful.** Each puzzle rewards two things: the *fewest marks on the scroll* (brevity) and the *fewest bells* (time). Recursion is how you get a short scroll for a huge tower.
3. **Time is felt, never measured.** The abbot teaches that the work matters, not how long it takes, so the game never shows minutes, clocks or time-based scores. Time only shows in the world: incense burners on the terrace burn down one by one while you think, and the sky changes as the monks work. (Decided 2026-12-09. The ledger and deep-time ideas below still count time and need rethinking with this in mind.)
4. **Calm, never punishing.** There are no fail screens. A rite that doesn't work just stops, and the monks look puzzled at the step that went wrong.

---

## What Players Learn (without being told)

| Mathematical idea | How it appears in the game |
|---|---|
| **Sequences and composition** | A rite is a sequence of moves read left to right; joining two rites makes a longer one |
| **Definitions and naming** | Saving a sequence as a named rite, then using that name inside other rites |
| **Indexing** | Rites for different tower heights get subscripts: `R₁`, `R₂`, `R₃`… |
| **Variables and symmetry** | Pegs become letters, so one rite works between any pair of pegs |
| **Recursive definition** | One scroll defines every height: `R(n)` in terms of `R(n−1)` |
| **Base case** | `R(1)`, the one rite that doesn't refer to another |
| **Unfolding / substitution** | Watching `R(4)` expand into `R(3)`s, then `R(2)`s, all the way down to single moves |
| **Recurrence relations** | The bell ledger: `T(n) = 2·T(n−1) + 1` |
| **Closed forms and pattern-finding** | Spotting `T(n) = 2ⁿ − 1` in the ledger's table |
| **Proof by induction** | "Ladder" puzzles: show the bottom rung holds and that every rung holds up the one above |
| **Exponential growth** | One more disc doubles the time, and the window jumps from days to decades to geological ages |
| **Self-similarity** | The bell melody, the binary "ruler" pattern of which disc moves, and the Sierpiński-triangle map of every possible tower position |

---

## Core Loop

Each level is a **lesson** from the abbot, structured like an instruction-writing puzzle:

1. **The task.** For example: *"The pilgrims' tower of three discs must move from the east peg to the west peg before the evening meal."*
2. **Write the rite.** Drag tiles onto a scroll.
3. **Perform it.** Monks (and their Echoes, see below) carry out the scroll while the bell rings and time passes outside.
4. **Review.** Two optional seals:
   - **Seal of Brevity:** the scroll used no more than the target number of tiles.
   - **Seal of the Bell:** the task used no more than the target number of moves.

Early on, the two seals pull against each other: writing every move out is fast to finish but makes a long scroll. Later, recursion earns both seals at once. Writing `R(n)` takes the same four tiles whether the tower has 3 discs or 30.

---

## Stamps, Parchment and the Library (the heart of the game)

The visuals carry the abstractions, so they're designed with care. **Nothing in the early game uses mathematical notation.** Players work with physical things: stamps, ink, parchment, names and seals.

### Stage 1: Instruction stamps
Each instruction is a carved wooden **stamp** in a rack (`A→B`: "carry the top disc from peg A to peg B"). There are six, one for each move, handed out one at a time in Book I. Dragging a stamp onto your scroll of parchment (or tapping it) **presses** it: it leaves a vermilion impression. Any number of stamps can go on one scroll; a dashed outline after the last impression marks where the next will go. Marks can be dragged along the scroll to reorder them, or off it to scrape them away. Clearing a scroll (or discarding a library scroll, or forgetting all progress) asks first, in place, with no pop-up dialog.

### Stage 2: Naming and the library
Playtesters finish Book I, but only just, so Book II climbs gently: **one new idea per lesson**, and each lesson uses something the last one left on the shelf.

Naming isn't possible in Book I. *The Shelf* teaches it alone, with a tower the player already knows how to move: write a scroll, name it, and perform it from **the library shelf**. Every shelf scroll can be performed. Scrolls can be dragged by their handle to reorder the shelf, and discarded with ✕.

### Stage 3: Scrolls within scrolls
In *Fetch and Carry* the player drags the scroll they just kept onto a fresh one, where it's written in as a small rolled-up scroll, then finishes by hand. *Twice Around* is practice: each journey is used twice. During a performance, the scrolls involved unroll and the one being followed glows. The tucked-in scroll waits ("monks away…") until they come back. No scroll may end up containing itself (for now).

### Stage 4: Short strips
The limit on marks per scroll tightens slowly. *The Pilgrims Return* (five marks) needs only the first half of the three-disc tower tucked in. *Short Strips* (three marks) needs both: *a small tower, one disc, a small tower*. *Four Discs* is the same shape again, starting from the three-disc scroll just kept, which is the setup for later abstractions.

### Later stages (to be redesigned without notation)
The ideas below still need a design that introduces them as intuitively as the library does. The sketches below use notation only as shorthand for us, not for players.

### Stage 5: The Unnamed Number
A blank tile appears: `n`. The abbot offers one scroll that works for **every** tower.

```
R(1, x→z) = x→z
R(n, x→z) = R(n−1, x→y)  x→z  R(n−1, y→z)
```

When performed, the scroll **unfolds**. `R(4)` unrolls into two `R(3)`s around a move, each `R(3)` unrolls into two `R(2)`s, and so on until only single moves are left. An Echo, a glowing apprentice, appears for each unfolded rite, so players see the whole tree of sub-rites as a procession of monks.

Leaving out the first line (the base case) isn't punished. The scroll just keeps unrolling down the hall and out the door, and the monks politely wait for a tower of zero discs, then negative one…

### Stage 6: The Bell Ledger
The abbot keeps a ledger of how many bells each rite costs. Players fill in a table:

| n | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| bells | 1 | 3 | 7 | ? | ? |

Then they write a rule for the ledger using the same tiles they used for rites:

```
T(1) = 1
T(n) = T(n−1) + 1 + T(n−1)      →  later simplified to  2·T(n−1) + 1
```

Finally, a puzzle asks for the bell count of a 20-disc tower **without** filling in every row. Players discover `2ⁿ − 1` by looking for the pattern (the numbers sit just below powers of two). The closed form gets its own golden tile.

**The Second Ledger.** The steward doesn't count bells. He counts *minutes*, and big discs take longer. Players work out how often each disc moves (the largest once, the next twice, then 4, 8… the smallest `2ⁿ⁻¹` times), then write the new rule:

```
M(1) = 1
M(n) = M(n−1) + n + M(n−1)      →  2·M(n−1) + n
```

The closed form `M(n) = 2ⁿ⁺¹ − n − 2` is a stretch goal for keen players. The useful takeaway is that it still roughly doubles with every disc.

### Stage 7: The Ladder
Short logic puzzles framed as building a ladder up the bell tower:

- **The first rung:** show the claim holds for one disc.
- **The lifting rung:** show that if it holds for `n` discs, it holds for `n+1`.
- The monks then climb as high as they like.

Players assemble these arguments from a handful of statement tiles, for example proving that `R(n)` always finishes in exactly `2ⁿ − 1` bells, or that it never puts a big disc on a small one.

---

## Time & the Window

Time is a core mechanic as well as decoration.

### The ceremony of a move

Moving a disc is an act of reverence. **Disc `k` (counting from the smallest) takes `k` minutes.** It's carried by a few monks, one for the smallest disc and ten for the sixty-fourth (`1 + ⌊1.5·log₂ k⌋`):

| Disc | Monks | Ceremony |
|---|---|---|
| 1 | 1 | An apprentice bows, lifts it in both hands, crosses, and places it (~1 min) |
| 3 | 3 | Three monks lift in unison and walk in step (~3 min) |
| 8 | 5 | A small procession with a chant (~8 min) |
| 64 | 10 | Ten senior monks, very slowly (~an hour) |

On the board, the bigger discs visibly gather their bearers before they move. That cost model also hides a puzzle. The smallest disc moves constantly, while the largest moves only once, so the time ledger follows a different rule from the bell count (see *The Second Ledger* below).

### The window

- The window behind the pegs shows the world outside the monastery, and its **playback speed scales with the size of the job**, so even huge performances take a watchable amount of real time.
- A ledger at the bottom counts elapsed time in the most natural unit: *hours → days → seasons → years → lifetimes → ages*.

Total monastery time for an optimal `n`-disc tower is `2ⁿ⁺¹ − n − 2` minutes:

| Discs | Bells (2ⁿ − 1) | Monastery time | What the window shows |
|---|---|---|---|
| 3 | 7 | 11 minutes | An incense stick burns down; shadows shift on the floor |
| 5 | 31 | ~1 hour | The sun climbs noticeably |
| 8 | 255 | ~8½ hours | A full day, from dawn prayers to dusk |
| 10 | 1,023 | ~1½ days | Day and night flicker past |
| 12 | 4,095 | ~6 days | A week of weather: rain, mist, clear skies |
| 16 | 65,535 | ~3 months | A season turns |
| 20 | ~1 million | ~4 years | Seasons cycle; apprentices become monks |
| 24 | ~17 million | ~64 years | A lifetime: the abbot is succeeded, new halls are built |
| 28 | ~270 million | ~1,000 years | The monastery falls to ruin and is rebuilt; a village becomes a city |
| 32 | ~4.3 billion | ~16,000 years | An ice age comes and goes; the mountain changes shape |
| 40 | ~1.1 trillion | ~4 million years | The mountain wears down; constellations drift |
| 48 | ~2.8 × 10¹⁴ | ~1 billion years | Continents move; the sky brightens as the sun ages |
| 56 | ~7.2 × 10¹⁶ | ~270 billion years | The sun is long gone; the monastery stands under a red-dwarf sky |
| 64 | ~1.8 × 10¹⁹ | ~70 trillion years | The last stars fade… and the monks are still going |

Because each extra disc roughly doubles the time, players feel the jump: adding four discs moves the window from "a season" to "a lifetime". Conveniently, 64 discs lands right around when astronomers expect the last stars to burn out. The table above is something players fill in themselves late in the game, and it becomes one of the ledger puzzles.

The monks keep performing while you're away from the app (a slow ambient mode), so a long tower left running really does age the monastery.

---

## Progression

### Book I: The Apprentice
Scrolls stamped one mark at a time, with one new stamp at a time:
1. **The First Disc:** one disc, A to B. The only stamp is `A→B`. This is the guided first lesson (see *The Opening* below).
2. **Further Along:** one disc, A to C. Adds `A→C`.
3. **Two Discs:** A to C. Adds `B→C` and the rule about big discs on small ones.
4. **The Way Back:** two discs, C to A. Adds `C→B`, `C→A` and `B→A`.
5. **The Pilgrims' Tower:** three discs, all six stamps.

### Book II: The Library
6. **The Shelf:** two discs, A to B. New: name a scroll to keep it, and perform it from the shelf.
7. **Fetch and Carry:** two discs to B, then C; four marks per scroll. New: tuck the kept scroll in.
8. **Twice Around:** B, C, A, B, C, A; six marks per scroll. Each journey is used twice.
9. **The Pilgrims Return:** three discs, A to C; five marks per scroll.
10. **Short Strips:** three discs, A to B; three marks per scroll.
11. **Four Discs:** A to C; three marks per scroll. The one new tool is the Seal of the Bell.

### Book III: The Unnamed Number (parked: being redesigned without notation)
The general rite `R(n)`. Unfolding animations and the Echo procession. Missing-base-case and wrong-order puzzles framed as monks getting confused.

### Book IV: The Ledger
Counting bells. Recurrences, tables, spotting the closed form, and the time table above.

### Book V: The Ladder
Light induction puzzles about rites the player has already written.

### Book VI: The Wider World (transfer)
The same thinking in other monastery tasks, each with its own tile set:
- **Temple stairs:** how many ways can a monk climb `n` steps, one or two at a time? (Fibonacci)
- **Stacking offerings:** triangular and square numbers built from smaller stacks.
- **The garden:** trees that grow by branching into smaller copies of themselves (fractals).
- **The bell melody:** which disc moves at bell `k`? It follows the binary "ruler" pattern of how many times 2 divides `k`.
- **The map room:** every possible tower position laid out as a map, which turns out to be a Sierpiński triangle. Each tower height is three copies of the map for the height below.
- **Four pegs:** a monastery wing with an extra peg. Can a smarter rite save centuries?

### Epilogue: The Sixty-Four
The abbot hands you the oldest scroll in the monastery: just two lines, the rite for `R(n)`. You set it going on the legendary 64-disc tower. The window races through the age of the monastery, the mountain, the planet, and the sun. As the last stars fade, the scroll is shown in the notation a mathematician would use, and for the first time the game names what you've been doing:

> *"This is called a recursive definition. You've been writing them for a while now."*

---

## Modes

- **Story:** the Books above.
- **Sandbox:** any tower height (1 to 12 with full animation, any height with the window and ledger), all tiles unlocked, and the option to watch a rite unfold step by step.
- **Scrambled Towers:** start from mixed-up positions instead of a neat stack, which pushes players to generalise their rites.
- **Classroom:** teacher-facing book select, a projector layout, and an optional "standard notation" toggle that shows the rite and ledger the way a textbook would write them.

---

## The Opening

The first time anyone plays, the screen is black except for *"Welcome to the monastery."* The words fade, and the view fades up while the sun rises: from the monastery terrace, high in the mountains, down a long valley to the plains and the sea. On a spire of rock below stands **the Great Tower** of sixty-four golden discs. It stays in view for the whole game.

The abbot slides in and explains, a line per tap, that the order exists to move the Great Tower, that none of them will see it finished and none of them minds, and that because no one could remember so many moves, they write instructions for the monks to follow. A **Skip** button sits in the corner, and returning players never see the opening again unless they choose *Watch the opening again* in the Lessons book.

Then the first lesson introduces the interface **one piece at a time**, each piece appearing only when the abbot mentions it: the practice tower, the goal, the desk and parchment, the stamp, and finally Perform. The pegs are full size, far taller than the monks, because a slightly absurd monastery is easier to believe in than a sensible one. After the first success the abbot reveals the book of lessons and the way on. Cloth banners on the pegs mark each lesson's **start** and **end**. They move from lesson to lesson (on The Way Back, *start* hangs on C), while the letters A, B and C stay put: a peg's job is not its name, which is the idea Book II builds on. The rest of Book I keeps going one piece at a time. Each new stamp is lit up on a darkened screen as the abbot hands it over. Seals arrive in the second lesson. Hints and "Hear it again" are pointed out in the third. Dragging marks to rearrange or remove them comes in the fifth, when scrolls get long. The Reset button arrives with the first setback. A lesson's intro can name the pieces it introduces (`show`) and the ones it points at (`point`) line by line (see `src/levels.js`). Skipping the intro still reveals them. A row of small incense burners along the back of the terrace burns one at a time, in real time, on one clock that carries across lessons and visits. When the last one burns out, a monk walks along the row and sets out fresh sticks. Nobody mentions them.

While the abbot talks, the rest of the screen darkens and only the speech box moves things on. Lines that ask the player to *do* something leave the screen bright. Every later lesson opens with the abbot reading its instructions and stepping aside. *Hear it again* on the goal card brings the abbot back.

## Art & Feel

- **Style:** an ink-wash (sumi-e) painting drawn in code: ridges of ink dissolving into mist, a vermilion sun, a pine branch and the hall's roof eave framing the view. The abbot is simple geometry. The discs are gold, the only rich colour besides the sun and the saffron robes. Each layer is drawn separately, so real art could replace any of them later.
- **Scrolls:** tiles look like brush strokes. Picture tiles slowly "simplify" into glyphs as the player progresses, like calligraphy being refined.
- **Audio:** each disc size rings a different pitch on a pentatonic scale, so an optimal performance plays a self-similar melody. Players start to hear the recursion before they can describe it. Ambient sounds follow the window: birdsong, rain, wind, silence.
- **Haptics:** a soft tap on each bell, a gentle swell when a rite unfolds, and a long, low pulse when the window jumps to a new age.
- **Tone:** calm, dry, a little funny. The monks are patient. The abbot is kind and slightly mischievous, and has no obvious gender: only moving the discs matters.

---

## Accessibility

- Fully playable with **VoiceOver**. Tiles read naturally ("R of n minus one, from x to y"), and so do pegs and discs ("Peg B, three discs, top disc size two").
- Discs are distinguished by width, number, and colour-blind-safe colours.
- **Reduce Motion:** the window crossfades between eras instead of time-lapsing, and unfolding becomes a simple expand.
- Dynamic Type throughout. No timed challenges anywhere.

---

## Running the Prototype

The prototype is a static web app with no build step and no dependencies.

```sh
python3 tools/serve.py          # then open http://localhost:8000
```

`tools/serve.py` is a plain static server with browser caching turned off. Avoid `python3 -m http.server`: it lets the browser cache modules, so after an edit the browser can run a mix of old and new files.

(ES modules don't load from `file://`, so it needs a local server. Any static server works.)

**Sharing:** upload the folder to any static host, such as GitHub Pages, itch.io (as an HTML game), Netlify or Cloudflare Pages. The game works on phones, tablets and desktops.

**Tests:** `./tests/run.sh` runs the engine tests with Node if it's installed, otherwise with macOS's built-in JavaScriptCore.

**Developer shortcuts:** `?fresh` plays as a newcomer (the opening and first lesson) without touching saved progress. `?burnt=<ms>` winds the incense burners' clock forward (one burner lasts 40 000 ms, and the refill starts at 720 000). `?say=<n>` skips the abbot's first `n` lines with no pauses, to look at a moment of the opening or lesson, for example `?fresh&say=10`. `?level=<id>&solve&at=<ms>` loads a level's intended solution, performs it and fast-forwards `<ms>` of real time, for example `?level=four-discs&solve&at=9000`. `?level=<id>` on its own opens any lesson, even a locked one. A `solve` run uses a throwaway library and never touches your saved progress. Level ids are in `src/levels.js`.

---

## Technical Approach

| Area | Choice |
|---|---|
| Platform | Web first: plain HTML, CSS and JavaScript modules, no build step. Native app stores later (wrap with Capacitor, or port the engine). |
| Engine | `src/engine/` has no DOM code, so it can be tested headlessly and ported. It covers tower rules, the rite language, closed forms and time formatting. |
| Rite language | Terms are `move(from, to)` and `call(rite, n?, from→to)`. Rites are either *fixed* (`R₂`, a list of terms) or *general* (`R(n)`, with a base row for n = 1 and a step row). The evaluator is a generator that **unfolds** rites into moves and emits `enter` / `move` / `exit` events. Those events drive the animation and the Echoes panel. |
| Exact counts | `countMoves` gives the exact move count of any rite as a BigInt without performing it. It's memoised, because the count of a call depends only on the rite and `n`, not on which pegs it's pointed at. |
| Huge towers | Past 2¹⁷ moves the monks *rehearse* the rite on towers of 1 to 8 discs. If every rehearsal is solved in exactly 2ᵏ − 1 moves, the rite must be the (unique) optimal solution, so the board is drawn from closed forms: each disc's position after `m` moves, and the stack of active rites at move `m`. |
| Time | Disc `k` takes `k` minutes. The window (canvas) is a pure function of elapsed minutes and the current speed. Day, season and deep-time effects blur into averages when they pass too fast to see. Very long performances advance time exponentially. |
| Board | SVG over the canvas: the terrace, pegs, discs, monks (`k` bearers for disc `k`) and the row of incense burners. |
| Saving | `localStorage` keeps per-browser progress and the rites you've written, wrapped so the game still runs if storage is blocked. |

### Project layout

```
index.html
css/style.css
src/
├── app.js               # wiring: levels, revealing, performing, frame loop
├── story.js             # the abbot's scripts (opening, first lesson, intros) and their director
├── levels.js            # the lessons (text, scrolls, palette, seals)
├── solutions.js         # intended solutions (tests + developer shortcut)
├── program.js           # scrolls → program, tile counts
├── engine/
│   ├── tower.js         # pegs, discs, legal moves
│   ├── rite.js          # rite language: perform, countMoves, simulate, rehearse
│   ├── optimal.js       # closed forms: 2ⁿ − 1, minutes, state and stack at move m
│   └── time.js          # minutes → "3 months", clock captions, seasons
└── ui/
    ├── sky.js           # the ink-wash view, driven by time; the Great Tower
    ├── board.js         # the terrace, practice pegs, discs, monks
    ├── speaker.js       # the abbot and the speech box
    ├── desk.js          # stamps, parchment and the library shelf
    ├── procession.js    # the Echoes panel
    └── performance.js   # step-by-step and closed-form performances
tests/
├── engine.test.js
└── run.sh
```

---

## Prototype Status

**Playable:** Books I and II (11 lessons):
- The opening (curtain, sunrise, the abbot, the Great Tower) and a guided first lesson that reveals the interface piece by piece.
- A full-screen ink-wash scene with the interface laid over it. The desk slides in from the right, or up from the bottom on phones.
- Carved stamps that leave vermilion impressions on the parchment. Drag to stamp, reorder or scrape off, with mouse or touch.
- Naming and a library shelf (from Book II) that carries over between lessons. Every scroll can be performed. The shelf can be reordered by dragging, and scrolls can be discarded.
- Shelf scrolls dragged onto another scroll are tucked in. During a performance the scrolls involved unroll and the current one glows.
- Every performance starts from a fresh tower. If the tower has moved, the monks visibly restack it on its starting peg before reading the scroll from the top.
- A performance that falls short (an illegal move, or a finished scroll with the tower in the wrong place) brings the abbot on to say what went wrong. Everything else darkens except **Reset tower** and a **Look at the tower** button beside it. "Look" sends the abbot away and removes itself; the Reset button keeps pulsing gently until it's used.
- A finished lesson brings the abbot on with a single speech box: the success line, the seals earned and the next lesson. **Next lesson →** glows beside it and can be pressed at once; tapping the speech box instead dismisses the abbot and stays on this lesson.
- Incense burners on the terrace that burn in real time, one after another, whatever the monks are doing. No time is ever shown as a number.
- Stamps in a rack above the parchment, one column for each starting peg.
- Routes, short strips (a limit on marks per scroll), and the Seal of Parchment.
- A Lessons screen: every lesson except the first starts locked, finishing one unlocks the next, and finished ones can be replayed.
- An Echoes panel showing which scrolls are being performed inside which.

**Parked:** Book III and the Epilogue (the general rite for any height, the 8- to 64-disc towers and the deep-time window) used mathematical notation, so they've been taken out of the level list until they're redesigned. The engine still supports them: closed forms, rehearsals and the time-lapse runner are all tested.

**Next:**
- Design the step from "a shelf of same-shaped strips" to "one scroll for any pair of pegs", then "any height", without notation.
- The Ledger and Ladder ideas.
- Audio (pentatonic bells).
- Sandbox mode.
- A VoiceOver pass.
- Real art.

---

## Success Criteria

Playtesters (ages 10+, no particular maths background) should:

- Write the general rite `R(n)` without a hint, and explain why it works in their own words.
- Predict the bell count for a tower they haven't played, using the rule rather than counting.
- Recognise the recurrence and closed form when shown in standard textbook notation after the game.
- Say something like *"Wait, adding one disc doubles the time?"* while watching the window.
- Not describe the game as "a maths game" until the epilogue tells them.

---

## Open Questions

- Is "`k` minutes for disc `k`" the right ceremony length? Early levels (3–5 discs) only cover minutes, so the window shows shadows and incense rather than the sun. Is that enough visible change early on?
- How literal should the notation get? Should rites always use `R(n, x→z)`, or keep a monastery flavour (sigils, brush strokes) until the epilogue?
- How much of the ladder (induction) section can stay playful before it feels like homework?
- Should the monks keep performing while the app is closed, or only while it's open?
