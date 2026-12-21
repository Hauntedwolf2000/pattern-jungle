/* All words, questions and class flows (CT-701). No fetch, no modules (CT-1106).
   Every class runs: story, notice, solve together (guiding questions), solve alone. */
(function (W) {
'use strict';

const TYPES = {
  runs:   {name: 'Runs', can: 'Count repeats', skill: 'Pattern Recognition'},
  gaps:   {name: 'Gaps', can: 'Find the broken jump', skill: 'Algorithmic Thinking'},
  linked: {name: 'Tracks', can: 'Follow one spot at a time', skill: 'Decomposition'},
  growth: {name: 'Growth', can: 'Turn pictures into rules', skill: 'Abstract Thinking'}
};

/* The book questions, chapter 1, handbook pages 11-13 (CT-703 QIDs); original wording is kept for the content sheet (CT-203) */
const BOOK = {
  Q01: {engine: 'runs', type: 'runs', bloom: 'Apply', data: {first: 2, shown: 11, target: 9, window: 20}, original: 'The series 2, 3, 3, 4, 4, 4, 5, 5, 5, 5, 6, ... follows a fixed pattern. How many times does the number 9 appear in the NEXT 20 terms?'},
  Q02: {engine: 'bridge', type: 'gaps', bloom: 'Analyse', data: {seq: [2, 3, 6, 11, 18, 25, 38, 51, 66, 83]}, original: 'One term of 2, 3, 6, 11, 18, 25, 38, 51, 66, 83 is incorrect. Identify it.'},
  Q03: {engine: 'symbols', type: 'runs', bloom: 'Apply', data: {start: 1, step: 2, a: '@', b: '#', ask: 5, len: 7}, original: 'What comes in place of "?" in 1@3, #5#, 7@9, #11#, 13@15, ?, 19@21'},
  Q04: {engine: 'stairs', type: 'growth', bloom: 'Apply', data: {more: 20, shown: 4}, original: 'The first four terms of a block series are shown. Which term will be the first to contain more than 20 blocks?'},
  Q05: {engine: 'tile', type: 'linked', bloom: 'Apply', data: {base: [1, 2, 2, 3], step: [1, 1, 1, 1], ask: 4}, original: 'What will come in place of "?" in the given series of 2 by 2 number tiles?'},
  Q06: {engine: 'totem', type: 'linked', bloom: 'Analyse', data: {top: 3, step: 3, bot: 4, gap: 1, ask: 5}, original: 'What will come in place of "?" in the given series of circle-square-circle figures?'},
  Q07: {engine: 'honey', type: 'growth', bloom: 'Analyse', data: {hex: 144, shown: 5}, original: 'Terms are formed with grey hexagons and white diamonds. How many diamonds are in the term with 144 hexagons?'},
  Q08: {engine: 'swap', type: 'gaps', bloom: 'Analyse', data: {P: [18, 22, 24, 27, 30], Q: [21, 24, 27, 31, 36]}, original: 'Which number from Set P (18, 22, 24, 27, 30) can be interchanged with a number from Set Q (21, 24, 27, 31, 36) so both follow a pattern?'},
  Q09: {engine: 'ladder', type: 'growth', bloom: 'Apply', data: {rows: 2, term: 91}, original: 'The first three terms of a series of circles are shown. How many circles are in term 91?'},
  Q10: {engine: 'pyramid', type: 'growth', bloom: 'Apply', data: {max: 30}, original: 'Every level of a cube pyramid has two fewer cubes than the level below. Using at most 30 cubes, what is the maximum number of levels?'},
  Q11: {engine: 'gallery', type: 'mixed', bloom: 'Evaluate', data: {boxes: [['triangle', 'trapezium', 'circle', 'diamond'], ['star', 'triangle', 'arrow', 'diamond'], ['arrow', 'rectangle', 'circle', 'triangle']]}, original: 'Shoot exactly one item from each box. The same item in the adjacent box is also eliminated. What is the MAXIMUM number of items eliminated after all 3 shots?'}
};

/* ---------- screen builders ----------
   ask: guiding questions answered before the pieces unlock. nudge: shown only when Hint is pressed. */
const story = say => ({t: 'story', id: 'story', title: 'Story', say});
const learn = (id, say, kind, spec, nudge) => ({t: 'act', mode: 'learn', id, title: 'Discover', say, kind, spec, nudge});
const together = (id, say, qid, ask, nudge) => ({t: 'act', mode: 'together', id, title: 'Together', say, qid, ask, nudge});
const you = (id, say, qid, nudge, variant) => ({t: 'act', mode: 'you', id, title: 'Your turn', say, qid, nudge, variant: !!variant});
const q = (text, options, a) => ({q: text, options, a});

const CLASSES = {
  Ci: {name: 'Base Camp', sub: 'Class Introduction', minutes: '7-9', screens: [
    story('The Sun Stone is lost. Every path is locked by a pattern.'),
    learn('lanterns', 'Drag numbers into the empty stones.', 'path', {seq: [2, 4, 6, null, null], answer: [8, 10], tray: [7, 8, 9, 10, 12]}, 'Tap the space between two stones to see the jump.'),
    learn('signs', 'Finish the signs on the trail.', 'path', {seq: ['circle', 'star', 'star', 'circle', 'star', 'star', null, null, null], answer: ['circle', 'star', 'star'], tray: ['circle', 'star', 'triangle']}, 'Find the small group that repeats.'),
    learn('grow', 'The jumps are changing. Finish the path.', 'path', {seq: [1, 3, 6, 10, null, null], answer: [15, 21], tray: [13, 14, 15, 19, 21]}, 'Tap every space. How do the jumps change?'),
    learn('baskets', 'Sort the paths into the right basket.', 'sort', {baskets: ['Same jump', 'Jump grows'], cards: [{h: '5, 10, 15, 20', b: 0}, {h: '1, 2, 4, 7', b: 1}, {h: '9, 12, 15, 18', b: 0}, {h: '2, 6, 12, 20', b: 1}]}, 'Look at the first two jumps on one card.')
  ]},

  C1: {name: 'Vine Bridge', sub: 'Class 1', minutes: '7-9', screens: [
    story('A rope bridge sways over the river. Repair it to cross.'),
    learn('groups', 'Finish the path.', 'path', {seq: [1, 2, 2, 3, 3, 3, null, null, null, null], answer: [4, 4, 4, 4], tray: [3, 4, 5]}, 'How many times does each number come?'),
    learn('rule-runs', 'Now say the rule you used.', 'pick', {before: 'Each number comes', cards: ['one more time', 'the same times', 'one time less'], answer: 0}, 'Compare the 1s, 2s and 3s.'),
    together('t-runs', 'How many 9s come in the next 20 places?', 'Q01', [
      q('How many times does 5 come?', ['3', '4', '5'], 1),
      q('So how many times will 6 come?', ['4', '5', '6'], 1),
      q('You paint the next places. Where do you start?', ['Place 1', 'Place 12', 'Place 20'], 1)
    ], 'Pick a number stamp, then slide your finger across the empty places.'),
    you('y-symbols', 'Which piece is missing?', 'Q03', 'Look at every second piece.'),
    learn('frog', 'Make the frog hop. Where will it land next?', 'frog', {lands: [1, 2, 5, 10, 17], ask: 'The next hop lands on', answer: 26, tray: [22, 24, 26, 27]}, 'Each hop is 2 longer than the one before.'),
    learn('spot', 'One stone is wrong. Drag the right number onto it.', 'fix', {seq: [5, 10, 15, 21, 25, 30], answer: [3, 20], tray: [18, 20, 22]}, 'Tap the spaces to see each jump.'),
    together('t-fix', 'Repair the bridge. One stone is wrong.', 'Q02', [
      q('Tap the spaces. What are the first jumps?', ['+1, +3, +5', '+2, +2, +2', '+1, +2, +3'], 0),
      q('Which jump should come next?', ['+6', '+7', '+9'], 1)
    ], 'Find the two jumps that do not fit.'),
    you('y-swap', 'Swap one stone between the rows so both are right.', 'Q08', 'Tap the spaces in each row. Which jumps look odd?')
  ]},

  C2: {name: 'Totem Temple', sub: 'Class 2', minutes: '9-12', screens: [
    story('The temple doors open only for true builders.'),
    together('t-tile', 'Fill the last stone tile.', 'Q05', [
      q('Look only at the top left. What happens?', ['Goes up by 1', 'Stays the same', 'Doubles'], 0),
      q('Do the other corners do that too?', ['Yes, each corner', 'Only one corner', 'No'], 0)
    ], 'Follow one corner from tile to tile.'),
    together('t-totem', 'Build the next totem.', 'Q06', [
      q('Which part goes up by the same amount?', ['Top circle', 'Square', 'Bottom circle'], 0),
      q('In the first totem, 3 and 4 make which square?', ['12', '7', '1'], 1)
    ], 'Top circle first, then the bottom one, then the square.'),
    you('y-totem', 'Your totem. Build it.', 'Q06', 'Circles first, then the square.', true),
    learn('garden', 'Grow the tile garden. Spot the number rule.', 'garden', {upto: 4, ask: 'A garden with side 7 has this many tiles:', answer: 49, tray: [36, 42, 49, 56]}, 'Compare each side with its number of tiles.'),
    together('t-stairs', 'Which stair is the first with more than 20 blocks?', 'Q04', [
      q('How many blocks are in stair 3?', ['3', '6', '9'], 1),
      q('What does stair 4 add to stair 3?', ['2 blocks', '3 blocks', '4 blocks'], 2)
    ], 'Drag the next column onto the stairs and watch the count.'),
    together('t-honey', 'A wall has 144 hexagons. How many diamonds?', 'Q07', [
      q('How many diamonds are in the wall with side 3?', ['4', '6', '9'], 0),
      q('A wall of 144 has how many on each side?', ['11', '12', '72'], 1)
    ], 'Compare the diamonds with the side of the wall.'),
    together('t-ladder', 'How many circles are in picture 91?', 'Q09', [
      q('How many circles does each new picture add?', ['1', '2', '3'], 1),
      q('Picture 1 has 2 columns. Picture 91 has?', ['91', '92', '182'], 1)
    ], 'Columns, then circles in each column.'),
    you('y-ladder', 'Open the lock for your picture.', 'Q09', 'Count the columns first.', true),
    you('y-pyramid', 'Build the tallest pyramid. Use 30 cubes or fewer.', 'Q10', 'Each level up has 2 fewer cubes. Try a very small top.')
  ]},

  Cc: {name: 'Stone Gate', sub: 'Class Conclusion', minutes: '7-9', screens: [
    story('One gate stands before the peak. Use all you learnt.'),
    learn('four', 'Match each path to its secret.', 'sort', {baskets: ['Repeats', 'Jumps', 'Corners', 'Shapes'], cards: [{h: '2, 3, 3, 4, 4, 4', b: 0}, {h: '3, 6, 11, 18', b: 1}, {h: '1·5, 2·6, 3·7', b: 2}, {h: '▪ ▪▪▪ ▪▪▪▪▪▪', b: 3}]}, 'What changes: how often, how far, which corner, or the shape?'),
    learn('ropes', 'Tie a rope between every two friends.', 'ropes', {upto: 5, ask: 'With 6 friends, the ropes are:', answer: 15, tray: [12, 15, 18, 20]}, 'A new friend ties one rope to each friend already there.'),
    learn('snow', 'Grow the snowflake. How many sides come next?', 'snow', {upto: 2, ask: 'One more grow gives this many sides:', answer: 192, tray: [96, 144, 192, 240]}, 'Multiply the sides by the same number each time.'),
    learn('pop', 'Practice: one balloon from each bunch. Pop all you can.', 'balloons', {boxes: [['star', 'circle'], ['star', 'arrow'], ['arrow', 'rectangle']], answer: 5}, 'A pop also takes the same shape in the bunch next to it.'),
    you('y-balloons', 'Three bunches, three pops. Remove the most.', 'Q11', 'Try the middle bunch at a different time.'),
    {t: 'make', id: 'make', title: 'Create', say: 'Make your own secret path.'},
    {t: 'self', id: 'self', title: 'Self-check', say: 'How sure do you feel now?'}
  ]},

  ASMT: {name: 'Treasure Peak', sub: 'Interactive Assessment', minutes: '8-10', screens: [
    story('Ten locks guard the Sun Stone. You submit only once.'),
    ...[['runs', 'How many of that number are in the next places?'], ['symbols', 'Which piece is missing?'], ['bridge', 'Repair the one wrong stone.'], ['swap', 'Swap one pair of stones.'], ['tile', 'Fill the last tile.'],
      ['totem', 'Build the next totem.'], ['stairs', 'Which stair passes the number?'], ['honey', 'How many diamonds?'], ['ladder', 'How many circles?'], ['pyramid', 'Build the tallest pyramid.']]
      .map(([engine, say], i) => ({t: 'act', mode: 'mission', id: 'm' + (i + 1), engine, title: `Lock ${i + 1} of 10`, say})),
    {t: 'submit', id: 'submit', title: 'Submit', say: 'Check your locks, then submit.'}
  ]}
};

const META = {runs: ['runs', 'Apply'], symbols: ['runs', 'Apply'], bridge: ['gaps', 'Analyse'], swap: ['gaps', 'Analyse'], tile: ['linked', 'Apply'], totem: ['linked', 'Analyse'], stairs: ['growth', 'Apply'], honey: ['growth', 'Analyse'], ladder: ['growth', 'Apply'], pyramid: ['growth', 'Apply']};

const AUDIO_FILES = [];

W.CONTENT = {ilm: 'CT_G6_01', grade: 6, version: '6.0.0', title: 'Pattern Jungle', chapter: 'Patterns in Mathematics', guide: 'Tiko', TYPES, BOOK, CLASSES, META, AUDIO_FILES};
})(typeof window !== 'undefined' ? window : globalThis);
