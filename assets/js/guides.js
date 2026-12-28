/* The voice-guided simulations: every idea is explained while the child works the simulation (see the labs in activities.js).
   say: spoken, about what just happened. do: written, what to try next. at: what the hand shows. ok: true once the simulation got there.
   The last step has no ok; it shows the rule and opens the question. Numbers differ from the textbook answers. */
(function (W) {
'use strict';
const more = name => `.controls [aria-label="more: ${name}"]`, less = name => `.controls [aria-label="less: ${name}"]`, tool = '.controls .labgo';

W.GUIDES = {
  repeats: [
    {say: 'The drum beats 2, one time. Then the next number takes its turn.', do: 'Tap Beat the next number', at: tool, ok: s => s.groups >= 2},
    {say: '3 came two times. One more beat than before.', do: 'Keep beating until you reach 5', at: tool, ok: s => s.groups >= 4},
    {say: 'Look how the groups grow. Let us count the last one.', do: 'Tap the group of 5s', at: '.beadgroup:last-child', ok: s => s.counted === s.groups},
    {say: '5 came four times. What if we start from another number?', do: 'Move the start number to 4', at: more('Start number'), ok: s => s.first === 4},
    {say: 'The numbers changed, but the beats did not. Still one, two, three, four.', rule: 'Each new number comes 1 more time'}
  ],
  turns: [
    {say: 'These cards look mixed up. Look at the colours. Blue, orange, blue, orange.', do: 'Tap Split the kinds', at: tool, ok: s => s.split},
    {say: 'Now each colour has its own row, and each row is easy to read.', do: 'Add cards until there are 6', at: more('Cards'), ok: s => s.n >= 6},
    {say: 'Did you see? Every new card went to its own colour, and followed that row.', do: 'Tap Mix them', at: tool, ok: s => !s.split},
    {say: 'They take turns again. Split them in your mind, and you can find any card.', rule: 'Read one kind at a time'}
  ],
  jumps: [
    {say: 'This frog starts on 1, and every jump is 2 long.', do: 'Tap Watch it hop', at: tool, ok: s => s.hops > 0},
    {say: 'The same jump each time. Now let the jumps grow.', do: 'Make Jump grows by 1', at: more('Jump grows by'), ok: s => s.grow === 1},
    {say: 'Look at the arcs. 2, 3, 4, 5. Each jump is one longer than the last.', do: 'Make Jump grows by 2', at: more('Jump grows by'), ok: s => s.grow === 2},
    {say: 'Now the jumps are 2, 4, 6, 8. What if one landing place is wrong?', do: 'Tap Move one stone', at: '.controls .spoil', ok: s => s.broken},
    {say: 'One wrong stone, and the two jumps beside it turn red. That is how you find it.', do: 'Tap Put it back', at: '.controls .spoil', ok: s => !s.broken},
    {say: 'The numbers may look hard, but the jumps always tell you the rule.', rule: 'Look at the jumps, not the numbers'}
  ],
  spots: [
    {say: 'Four numbers change at once. That looks hard, so watch only one corner.', do: 'Tap the top left corner', at: '.strip [data-spot="0"]', ok: s => s.spot === 0},
    {say: '3, 5, 7. This corner adds 2 every time.', do: 'Tap the top right corner', at: '.strip [data-spot="1"]', ok: s => s.spot === 1},
    {say: 'This one adds 3. Every corner has its own rule.', do: 'Add tiles until there are 5', at: more('Tiles'), ok: s => s.tile >= 5},
    {say: 'Every corner kept its own rule. A totem works in the same way.', do: 'Tap Show totems', at: tool, ok: s => s.totem},
    {say: 'A circle on top, a circle below, and a square between them.', do: 'Tap a square', at: '.strip [data-spot="1"]', ok: s => s.totem && s.spot === 1},
    {say: 'The square is the two circles added together. One spot at a time makes it easy.', rule: 'Follow one spot at a time'}
  ],
  steps: [
    {say: 'One stair, made of one block. Let us make it grow.', do: 'Add a stair', at: more('Stairs'), ok: s => s.n >= 2},
    {say: 'The new stair is 2 blocks tall. 1 and 2 make 3 blocks.', do: 'Grow to 4 stairs', at: more('Stairs'), ok: s => s.n >= 4},
    {say: '1, 2, 3, 4. Every new stair is one block taller.', do: 'Tap the tallest stair to count it', at: '.stairbuild .column:last-child', ok: s => s.counted},
    {say: 'It added 4 blocks, so now there are 10. We want more than 12.', do: 'Stop at the first stair past 12', at: more('Stairs'), ok: s => s.n === 5},
    {say: 'Stair 4 had only 10. Stair 5 has 15. So stair 5 is the first one past 12.', rule: 'Each stair adds its own height'}
  ],
  honey: [
    {say: 'Four hexagons make this wall. Something is hiding between them.', do: 'Touch the white diamond', at: '.combview .dia', ok: s => s.side === 2 && s.all},
    {say: 'One diamond. Now let the wall grow.', do: 'Make the wall side 3', at: more('Wall side'), ok: s => s.side === 3},
    {say: '3 rows of 3, so 9 hexagons. How many diamonds are hiding now?', do: 'Slide over the diamonds to light them', at: '.combview .dia', ok: s => s.side === 3 && s.all},
    {say: '4 diamonds. That is 2 times 2, and 2 is one less than 3.', do: 'Make side 4 and light them all', at: more('Wall side'), ok: s => s.side === 4 && s.all},
    {say: 'Side 4 gives 3 times 3. That is 9 diamonds. Always use one less than the side.', rule: 'Diamonds = one less than the side, times itself'}
  ],
  columns: [
    {say: 'Picture 1 has 2 columns, with 2 berries in each.', do: 'Go to picture 2', at: more('Picture'), ok: s => s.n === 2},
    {say: 'One golden column came in. That adds 2 berries.', do: 'Go to picture 5', at: more('Picture'), ok: s => s.n === 5},
    {say: 'Picture 5 has 6 columns. One more than its number.', do: 'Go to picture 8', at: more('Picture'), ok: s => s.n === 8},
    {say: '9 columns, 2 rows, 18 berries. You can know any picture without drawing it.', rule: 'Columns = picture number + 1'}
  ],
  rows: [
    {say: 'The top row has 1 cube. The row below it always needs 2 more.', do: 'Add a row', at: more('Rows'), ok: s => s.rows >= 2},
    {say: '1 and 3 make 4 cubes. We may use 20.', do: 'Build 4 rows', at: more('Rows'), ok: s => s.rows === 4},
    {say: '16 cubes so far. Is there room for one more row?', do: 'Try 5 rows', at: more('Rows'), ok: s => s.rows === 5},
    {say: 'Too many. The next row needed 9, and the bar went past 20.', do: 'Go back to 4 rows', at: less('Rows'), ok: s => s.rows === 4},
    {say: 'So 4 rows is the tallest. What if the top row is bigger?', do: 'Make the top row 3', at: more('Top row'), ok: s => s.top === 3},
    {say: 'Over the limit again. A bigger top uses the cubes faster, so start small.', rule: 'Start small, add 2 more each row'}
  ],
  pop: [
    {say: 'Three bunches in a line. Look for the same shape next door.', do: 'Pop the star in bunch 1', at: '.bunch:nth-child(1) .balloon', ok: s => s.shape === 'star' && s.bunch === 0},
    {say: 'The star next door popped too. That is 2 with one pop.', do: 'Tap Blow up again', at: tool, ok: s => s.full},
    {say: 'The middle bunch has a neighbour on each side.', do: 'Pop the star in bunch 2', at: '.bunch:nth-child(2) .balloon', ok: s => s.shape === 'star' && s.bunch === 1 && s.last === 3},
    {say: '3 stars with one pop. If an end star had gone first, only 2 would go. So plan the order.', rule: 'Where you pop, and when, both matter'}
  ]
};

/* Spoken guidance for every other screen: <class>-<screen id>. It never repeats what is written on the screen and never judges an answer. */
W.VO = {
  'home-Ci': 'Welcome, explorer. I am Tiko. Our journey starts at the tent.',
  'home-C1': 'The path to the river is open. Follow me to the rope bridge.',
  'home-C2': 'We crossed the river. The old temple is waiting for us.',
  'home-Cc': 'The temple is behind us now. Walk with me to the stone arch.',
  'home-ASMT': 'Only the mountain is left. Take everything you know, and climb.',
  'home-done': 'You reached the top. You can visit any place again.',

  'Ci-story': 'Long ago, a bright stone lit this whole jungle. To find it, we must learn to read patterns.',
  'Ci-idea-repeats': 'Listen to a drum, and you will hear the same beat again and again.',
  'Ci-idea-turns': 'Butterflies love to swap places. First one colour, then the other.',
  'Ci-idea-jumps': 'My friend the frog never jumps without a plan. Watch its feet.',
  'Ci-idea-spots': 'A stone tile looks busy. But one small corner is easy to watch.',
  'Ci-idea-steps': 'Step by step, a small stair becomes a tall one.',
  'Ci-idea-honey': 'Look between the honey cells. Something is shining there.',
  'Ci-idea-columns': 'Berries like to stand in neat lines. Another line joins each time.',
  'Ci-idea-rows': 'Every pyramid stands on a wide base. How high can yours go?',
  'Ci-idea-pop': 'Pop one balloon, and see who else goes with it.',

  'C1-story': 'Hold on tight. Each plank follows a rule, and we need to know it before we step.',
  'C1-y-Q01': 'Pick a stamp, then slide it across the empty boxes. The little badge counts for you.',
  'C1-y-Q03': 'Think of the two colours. Which colour is missing here, and what comes next in its row?',
  'C1-y-Q02': 'The small numbers in between are the jumps. Two jumps side by side will look strange.',
  'C1-y-Q08': 'One row should have equal jumps. In the other, the jumps should grow. Two stones are in the wrong homes.',

  'C2-story': 'Look at these huge doors. The people here built everything from small, simple steps.',
  'C2-y-Q05': 'One corner is glowing. Read it from left to right, and carry on.',
  'C2-y-Q06': 'Start with the glowing circles. Once both circles are ready, the middle is easy.',
  'C2-y-Q04': 'Choose the column that is one block taller each time. Keep an eye on the bar.',
  'C2-y-Q07': 'First find how long one side of the wall is. Then look at the small walls for the diamond rule.',
  'C2-y-Q09': 'See how the columns grow with the picture number. Do the same for the big picture.',
  'C2-y-Q10': 'Begin with the smallest top you can. Watch the bar as you add each row.',
  'C2-y-Q11': 'The badge on each balloon tells how many will go. The biggest one first is not always the best.',

  'Cc-story': 'Before we climb, let us rest here and remember our journey.',
  'Cc-recap': 'Nine charms, nine ideas. Open each one, and I will tell you a small story.',
  'recap-repeats': 'Remember the drum? 2, then 3, 3, then 4, 4, 4.',
  'recap-turns': 'Remember the butterflies? We gave each colour its own row.',
  'recap-jumps': 'Remember the frog? When one stone moved, two jumps turned red.',
  'recap-spots': 'Remember the tiles? We watched a single corner and forgot the rest.',
  'recap-steps': 'Remember the stairs? 1, then 3, then 6, then 10 blocks.',
  'recap-honey': 'Remember the honey wall? Side 4 was hiding 9 diamonds.',
  'recap-columns': 'Remember the berries? Picture 8 had 9 columns.',
  'recap-rows': 'Remember the cubes? A small top gave us a taller pyramid.',
  'recap-pop': 'Remember the balloons? The middle star took 3 with one pop.',
  'Cc-match': 'Look at each card. Ask yourself, what is changing here? Then drop it where it belongs.',
  'Cc-self': 'Be honest with yourself. There is no wrong choice here.',

  'ASMT-story': 'This is the last climb. Take your time. You can go back to any lock before the end.',
  'ASMT-m1': 'This one has a drum beat inside it. Use the stamps to see it.',
  'ASMT-m2': 'Touch the dots between the stones to see how far each jump is.',
  'ASMT-m3': 'Two kinds of card are here. Which kind belongs in the gap?',
  'ASMT-m4': 'Build it up, one column at a time, and watch the bar.',
  'ASMT-m5': 'Touch any corner to follow it through all the tiles.',
  'ASMT-m6': 'Touch one part of the totem to follow it. Leave the middle for last.',
  'ASMT-m7': '144 hexagons make a big square wall. How long is one side?',
  'ASMT-m8': 'Touch the dots in both rows. Which stones break the rhythm?',
  'ASMT-m9': 'Picture 91 is too big to draw. Your rule can still reach it.',
  'ASMT-m10': 'You have 30 cubes. Plan the top row with care.',
  'ASMT-m11': 'Look at the neighbours before every pop. You may start again as often as you like.',
  'ASMT-submit': 'Look over your locks. Touch any one of them to visit it again.'
};
})(typeof window !== 'undefined' ? window : globalThis);
