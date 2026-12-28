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

/* ---------- the concepts: only what the textbook questions need ----------
   learn: said in the introduction. rule: said in the conclusion. demo: the little picture story. */
const CONCEPTS = {
  repeats: {name: 'Counting repeats', charm: 'Drum charm', learn: 'Some numbers repeat. You will count how many times.', rule: 'Each number came one more time than the number before it.', demo: ['2', '3', '3', '4', '4', '4']},
  turns: {name: 'Taking turns', charm: 'Butterfly charm', learn: 'Two kinds of card can take turns. You will split them apart.', rule: 'Split the two kinds. Each one has its own rule.', demo: ['1@3', '#5#', '7@9', '#11#']},
  jumps: {name: 'Jumps', charm: 'Frog charm', learn: 'Numbers jump forward. You will measure every jump.', rule: 'Find each jump. The jumps follow a rule, and a wrong number breaks it.', demo: ['1', '+1', '2', '+3', '5', '+5', '10']},
  spots: {name: 'One spot at a time', charm: 'Totem charm', learn: 'A picture can hide many patterns. You will follow one spot at a time.', rule: 'Follow one corner or one part at a time.', demo: ['3', '→', '5', '→', '7', '→', '9']},
  steps: {name: 'Growing steps', charm: 'Stair charm', learn: 'Stairs grow taller. You will count what each new step adds.', rule: 'Each new stair adds one more block than the last.', demo: ['▮', '▮▮', '▮▮▮', '▮▮▮▮']},
  honey: {name: 'Hidden diamonds', charm: 'Honey charm', learn: 'Honey walls hide diamonds. You will find the link between them.', rule: 'Diamonds make a square one smaller than the side of the wall.', demo: ['⬢⬢', '◆', '⬢⬢⬢', '◆◆◆◆']},
  columns: {name: 'Columns and rows', charm: 'Berry charm', learn: 'Circle pictures grow sideways. You will predict a picture far away.', rule: 'Count the columns, then multiply by the rows.', demo: ['● ●', '→', '● ● ●', '→', '● ● ● ●']},
  rows: {name: 'Stacking rows', charm: 'Pyramid charm', learn: 'A pyramid needs more cubes in every row. You will build the tallest one.', rule: 'Each row has two more cubes. Add the rows and stay inside the limit.', demo: ['1', '+', '3', '+', '5', '+', '7']},
  pop: {name: 'One pop, many gone', charm: 'Balloon charm', learn: 'One move can change its neighbours. You will plan the best order.', rule: 'Choose the order of your moves to remove the most.', demo: ['★ ★ ★', '→', 'pop', '→', '○ ○ ○']}
};

/* ---------- screen builders ---------- */
const story = say => ({t: 'story', id: 'story', title: 'Story', say});
const tour = (id, mode, say) => ({t: 'tour', id, mode, title: 'Recap', say});
/* the introduction shows one idea per slide */
const slides = () => Object.keys(CONCEPTS).map((idea, i) => ({t: 'slide', id: 'idea-' + idea, idea, title: `Idea ${i + 1} of 9`, say: CONCEPTS[idea].name}));
const lesson = id => ({t: 'teach', concept: id, id: 'learn-' + id, title: 'Learn', say: CONCEPTS[id].name});
const concept = (id, say, kind, spec, nudge) => ({t: 'act', mode: 'learn', concept: id, id, title: 'Try it', say, kind, spec, nudge});
const you = (id, say, qid, nudge) => ({t: 'act', mode: 'you', concept: id, id: 'y-' + qid, title: 'Solve', say, qid, nudge, variant: true});

const CLASSES = {
  Ci: {name: 'Base Camp', sub: 'Introduction', minutes: '7-9', screens: [
    story('The Sun Stone is lost. Every path in the jungle is locked by a pattern.'),
    ...slides()
  ]},

  C1: {name: 'Vine Bridge', sub: 'Number Patterns', minutes: '12-15', screens: [
    story('A rope bridge sways over the river. Learn a pattern, then use it to cross.'),
    lesson('repeats'),
    concept('repeats', 'Build the drum beat. Watch how often each number comes.', 'repeats', {ask: 'Start at 2. How many times does 6 come?', answer: 5, tray: [4, 5, 6, 7]}, 'The first number comes once. The next comes twice.'),
    you('repeats', 'Now solve the drum puzzle.', 'Q01', 'Stamp each number one more time than the one before.'),
    lesson('turns'),
    concept('turns', 'Two kinds of butterfly card take turns. Split them and see.', 'turns', {ask: 'Card number 7 will be', answer: '29*32', tray: ['29*32', '&29&', '27*30', '&32&']}, 'Card 7 is the same kind as card 1.'),
    you('turns', 'A card is missing. Which one is it?', 'Q03', 'Look at every second card.'),
    lesson('jumps'),
    concept('jumps', 'Change the frog jumps and watch where it lands.', 'frog', {ask: 'After 1, 2, 5, 10, 17 comes', answer: 26, tray: [22, 24, 26, 27]}, 'Each jump is 2 longer than the one before.'),
    you('jumps', 'One plank of the bridge is wrong. Repair it.', 'Q02', 'Tap the spaces to see each jump.'),
    you('jumps', 'Swap one stone between the rows so both are right.', 'Q08', 'Tap the spaces in each row. Which jumps look odd?')
  ]},

  C2: {name: 'Totem Temple', sub: 'Picture Patterns', minutes: '22-28', screens: [
    story('The temple doors open only for true builders.'),
    lesson('spots'),
    concept('spots', 'Each corner of the tile has its own rule. Follow them.', 'spots', {ask: 'In tile 6, the top left number is', answer: 13, tray: [11, 13, 15, 18]}, 'The top left corner adds 2 every time.'),
    you('spots', 'Fill the last stone tile.', 'Q05', 'Follow one corner from tile to tile.'),
    you('spots', 'Build the next totem.', 'Q06', 'Top circle first, then the bottom one, then the square.'),
    lesson('steps'),
    concept('steps', 'Grow the stairs and count what each step adds.', 'stairlab', {ask: 'With 9 stairs, the blocks are', answer: 45, tray: [36, 40, 45, 54]}, 'Stair 9 adds 9 blocks to stair 8.'),
    you('steps', 'Which stair passes the number first?', 'Q04', 'Drag the next column onto the stairs and watch the count.'),
    lesson('honey'),
    concept('honey', 'Build honey walls and light the hidden diamonds.', 'honeylab', {ask: 'A wall with side 9 hides', answer: 64, tray: [64, 72, 80, 81]}, 'Compare the diamonds with one less than the side.'),
    you('honey', 'Open the honey lock. How many diamonds?', 'Q07', 'Find the side of the wall first.'),
    lesson('columns'),
    concept('columns', 'Flip through the circle pictures and see what is new.', 'circles', {ask: 'Picture 20 has this many circles', answer: 42, tray: [40, 41, 42, 44]}, 'There is always one more column than the picture number.'),
    you('columns', 'Open the berry lock. How many berries?', 'Q09', 'Count the columns first.'),
    lesson('rows'),
    concept('rows', 'Stack rows of cubes and watch the total.', 'rowlab', {ask: 'Top row 1. Cubes in 4 rows', answer: 16, tray: [12, 16, 20, 25]}, 'The rows are 1, 3, 5 and 7.'),
    you('rows', 'Build the tallest pyramid without going over.', 'Q10', 'Try a very small top row.'),
    lesson('pop'),
    concept('pop', 'Pop a balloon and see what happens next door.', 'poplab', {ask: 'Pop the star in bunch 1. Stars gone', answer: 2, tray: [1, 2, 3]}, 'Only the next bunch is a neighbour.'),
    you('pop', 'Plan your three pops with care.', 'Q11', 'Try the middle bunch at a different time.')
  ]},

  Cc: {name: 'Stone Gate', sub: 'Look Back', minutes: '7-9', screens: [
    story('One gate stands before the peak. Look back at all you learnt.'),
    tour('recap', 'rule', 'Tap each charm and remember its secret.'),
    {t: 'act', mode: 'learn', id: 'match', title: 'Match', say: 'Put each pattern with the idea that solves it.', kind: 'sort', nudge: 'What changes: how often, how far, or which spot?',
      spec: {baskets: ['Counting repeats', 'Jumps', 'One spot at a time', 'Stacking rows'], cards: [{h: '2, 3, 3, 4, 4, 4', b: 0}, {h: '3, 6, 11, 18', b: 1}, {h: '1·5, 2·6, 3·7', b: 2}, {h: '1 + 3 + 5 cubes', b: 3}]}},
    {t: 'self', id: 'self', title: 'Self-check', say: 'How sure do you feel now?'}
  ]},

  ASMT: {name: 'Treasure Peak', sub: 'Final Challenge', minutes: '10-14', screens: [
    story('Climb the peak. Eleven locks from your textbook guard the Sun Stone. You submit only once.'),
    ...[['runs', 'repeats', 'How many times will the number come?'], ['bridge', 'jumps', 'Repair the one wrong stone.'], ['symbols', 'turns', 'Which piece is missing?'], ['stairs', 'steps', 'Which stair passes the number?'],
      ['tile', 'spots', 'Fill the last tile.'], ['totem', 'spots', 'Build the next totem.'], ['honey', 'honey', 'How many diamonds?'], ['swap', 'jumps', 'Swap one pair of stones.'], ['ladder', 'columns', 'How many circles?'],
      ['pyramid', 'rows', 'Build the tallest pyramid.'], ['gallery', 'pop', 'Plan your three pops with care.']]
      .map(([engine, id, say], i) => ({t: 'act', mode: 'mission', concept: id, id: 'm' + (i + 1), engine, title: `Lock ${i + 1} of 11`, say})),
    {t: 'submit', id: 'submit', title: 'Submit', say: 'Check your locks, then submit.'}
  ]}
};

const META = {runs: ['runs', 'Apply'], symbols: ['runs', 'Apply'], bridge: ['gaps', 'Analyse'], swap: ['gaps', 'Analyse'], tile: ['linked', 'Apply'], totem: ['linked', 'Analyse'], stairs: ['growth', 'Apply'], honey: ['growth', 'Analyse'], ladder: ['growth', 'Apply'], pyramid: ['growth', 'Apply'], gallery: ['mixed', 'Evaluate']};

const AUDIO_FILES = ['C1-learn-repeats-1', 'C1-learn-repeats-2', 'C1-learn-repeats-3', 'C1-learn-repeats-4', 'C1-learn-repeats-5', 'C1-learn-turns-1', 'C1-learn-turns-2', 'C1-learn-turns-3', 'C1-learn-turns-4', 'C1-learn-turns-5', 'C1-learn-jumps-1', 'C1-learn-jumps-2', 'C1-learn-jumps-3', 'C1-learn-jumps-4', 'C1-learn-jumps-5', 'C1-learn-jumps-6', 'C2-learn-spots-1', 'C2-learn-spots-2', 'C2-learn-spots-3', 'C2-learn-spots-4', 'C2-learn-spots-5', 'C2-learn-steps-1', 'C2-learn-steps-2', 'C2-learn-steps-3', 'C2-learn-steps-4', 'C2-learn-steps-5', 'C2-learn-honey-1', 'C2-learn-honey-2', 'C2-learn-honey-3', 'C2-learn-honey-4', 'C2-learn-honey-5', 'C2-learn-columns-1', 'C2-learn-columns-2', 'C2-learn-columns-3', 'C2-learn-columns-4', 'C2-learn-columns-5', 'C2-learn-rows-1', 'C2-learn-rows-2', 'C2-learn-rows-3', 'C2-learn-rows-4', 'C2-learn-rows-5', 'C2-learn-pop-1', 'C2-learn-pop-2', 'C2-learn-pop-3', 'C2-learn-pop-4'];

W.CONTENT = {ilm: 'CT_G6_01', grade: 6, version: '7.0.0', title: 'Pattern Jungle', chapter: 'Patterns in Mathematics', guide: 'Tiko', TYPES, BOOK, CONCEPTS, CLASSES, META, AUDIO_FILES};
})(typeof window !== 'undefined' ? window : globalThis);
