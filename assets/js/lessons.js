/* The teaching simulations: each concept is built up one tap at a time, before any problem is asked.
   A step is {say, btn, tap, html}. html is the whole scene and say is read aloud. btn tells the child what to touch to reach
   this step, and tap picks that thing in the scene before it; without tap a glowing "?" space appears to be touched.
   Items with class "in" are the new ones and pop into view. The numbers differ from the textbook questions. */
(function (W) {
'use strict';
const {range, hexSVG} = W.KIT, E = W.ENGINES;
const when = (cond, c) => (cond ? ' ' + c : '');
const tag = (text, cls = 'in') => `<p class="ltag ${cls}">${text}</p>`;
const img = (name, cls = '') => `<img class="${cls}" src="assets/img/p-${name}.webp" alt="">`;
const line = items => `<div class="lrow">${items.join('')}</div>`;

/* 1. counting repeats */
const drums = (groups, o = {}) => line(groups.map(([n, times], g) => `<div class="lgroup c${g % 3}">${line(range(1, times).map(() => `<i class="ldrum${when(o.fresh === g, 'in')}">${n}</i>`))}${o.count ? `<small>${times}×</small>` : ''}</div>`));
const repeats = [
  {say: 'Listen to the drum. The first number is 2. It comes one time.', html: drums([[2, 1]], {fresh: 0})},
  {btn: 'Tap the ? to beat the next number', say: 'Next is 3. It comes two times.', html: drums([[2, 1], [3, 2]], {fresh: 1})},
  {btn: 'Tap the ? again', say: 'Now 4. It comes three times.', html: drums([[2, 1], [3, 2], [4, 3]], {fresh: 2})},
  {btn: 'Tap the biggest group to count', tap: '.lgroup:last-child', say: 'See the rule? Each new number comes one more time than the last.', html: drums([[2, 1], [3, 2], [4, 3]], {count: 1}) + tag('1 → 2 → 3 times')},
  {btn: 'Tap the ? and guess first', say: 'So 5 will come four times. You can know it before you hear it.', html: drums([[2, 1], [3, 2], [4, 3], [5, 4]], {fresh: 3, count: 1})}
];

/* 2. taking turns */
const D2 = {start: 4, step: 2, a: '*', b: '&'};
const card = (i, cls = '') => `<span class="lcard k${i % 2} ${cls}">${img(i % 2 ? 'orange' : 'blue')}${E.symbols.term(D2, i)}</span>`;
const two = fresh => `<div class="lstack">${line([0, 2, 4].slice(0, fresh ? 3 : 2).map(i => card(i, fresh && i === 4 ? 'in' : '')))}${line([1, 3].map(i => card(i)))}</div>`;
const turns = [
  {say: 'Butterfly cards arrive. A blue card has a sign between two numbers.', html: line([card(0, 'in')])},
  {btn: 'Tap the ? for the next card', say: 'An orange card is different. One number sits between two signs.', html: line([card(0), card(1, 'in')])},
  {btn: 'Tap the ? for two more', say: 'Blue, orange, blue, orange. The two kinds take turns.', html: line([card(0), card(1), card(2, 'in'), card(3, 'in')])},
  {btn: 'Tap an orange card to split them', tap: '.lcard.k1', say: 'Put each colour in its own row. Now each row is easy to read.', html: two(false) + tag('Read one colour at a time')},
  {btn: 'Tap the ? for the next blue card', say: 'Blue numbers go 4, 6, then 10, 12, then 16, 18. The next blue card follows its own row.', html: two(true)}
];

/* 3. jumps */
const hops = (seq, o = {}) => `<div class="lrow ljumps">${seq.map((v, i) => `${i ? `<em class="${o.bad && o.bad.includes(i) ? 'bad' : ''}${when(o.fresh === i, 'in')}">+${v - seq[i - 1]}</em>` : ''}<span class="lstone${when(o.fresh === i, 'in')}${when(o.wrong === i, 'bad')}${when(o.fixed === i, 'good')}">${o.frog === i ? img('frog', 'lfrog') : ''}${v}</span>`).join('')}</div>`;
const jumps = [
  {say: 'The frog sits on 2. Watch each jump it makes.', html: hops([2], {frog: 0})},
  {btn: 'Tap the ? to make the frog jump', say: 'It lands on 4. That jump is plus 2.', html: hops([2, 4], {frog: 1, fresh: 1})},
  {btn: 'Tap the ? to jump again', say: 'Now 7. That jump is plus 3.', html: hops([2, 4, 7], {frog: 2, fresh: 2})},
  {btn: 'Tap the ? for two more jumps', say: '11, then 16. The jumps are plus 2, 3, 4, 5. Each jump grows by 1.', html: hops([2, 4, 7, 11, 16], {frog: 4}) + tag('Jumps: 2, 3, 4, 5')},
  {btn: 'Tap stone 11 to spoil it', tap: '.lstone:nth-of-type(4)', say: 'If one number is wrong, two jumps next to it look strange.', html: hops([2, 4, 7, 12, 16], {wrong: 3, bad: [3, 4]}) + tag('+5 and +4 break the rule')},
  {btn: 'Tap the red stone to repair it', tap: '.lstone.bad', say: 'Change 12 to 11. The jumps are in order again.', html: hops([2, 4, 7, 11, 16], {fixed: 3})}
];

/* 4. one spot at a time */
const tile = (n, o = {}) => `<div class="ltile${when(o.fresh, 'in')}">${[3, 5, 6, 9].map((b, i) => `<b class="${o.spot === i ? 'on' : ''}">${o.upto != null && i > o.upto ? '?' : b + [2, 3, 1, 4][i] * n}</b>`).join('')}</div>`;
const totem = (a, c) => `<div class="ltotem"><i class="c">${a}</i><i class="s">${a + c}</i><i class="c">${c}</i></div>`;
const spots = [
  {say: 'Here are three tiles. Four numbers change at once. That looks hard.', html: line([tile(0), tile(1), tile(2)])},
  {btn: 'Tap the top left corner', tap: '.ltile b:nth-child(1)', say: 'Look only at the top left corner. 3, 5, 7. It adds 2.', html: line([tile(0, {spot: 0}), tile(1, {spot: 0}), tile(2, {spot: 0})]) + tag('3 → 5 → 7 : add 2')},
  {btn: 'Now tap the top right corner', tap: '.ltile b:nth-child(2)', say: 'Now only the top right corner. 5, 8, 11. It adds 3.', html: line([tile(0, {spot: 1}), tile(1, {spot: 1}), tile(2, {spot: 1})]) + tag('5 → 8 → 11 : add 3')},
  {btn: 'Tap the ? to build the next tile', say: 'Do the same for every corner, and the next tile is ready.', html: line([tile(0), tile(1), tile(2), tile(3, {fresh: 1})])},
  {btn: 'Tap the ? to meet a totem', say: 'A totem works the same way. Follow the top circle, then the bottom one. The square is the two circles added.', html: line([totem(2, 3), totem(4, 4), totem(6, 6)]) + tag('square = top circle + bottom circle')}
];

/* 5. growing stairs */
const stairs = (n, o = {}) => `<div class="lstairs">${range(1, n).map(h => `<div class="${o.fresh === h ? 'in' : ''}">${range(1, h).map(() => img(h === n && o.fresh ? 'moss' : 'block')).join('')}<small>${h}</small></div>`).join('')}</div>`;
const steps = [
  {say: 'One stair, made of one block.', html: stairs(1, {fresh: 1}) + tag('1 block')},
  {btn: 'Tap the ? to add a stair', say: 'The second stair is 2 blocks tall. 1 and 2 make 3 blocks.', html: stairs(2, {fresh: 2}) + tag('1 + 2 = 3')},
  {btn: 'Tap the ? again', say: 'The third stair adds 3. Now there are 6 blocks.', html: stairs(3, {fresh: 3}) + tag('1 + 2 + 3 = 6')},
  {btn: 'Tap the ? again', say: 'The fourth adds 4. Each new stair adds its own height.', html: stairs(4, {fresh: 4}) + tag('1 + 2 + 3 + 4 = 10')},
  {btn: 'Tap stair 4 to check', tap: '.lstairs div:nth-child(4)', say: 'Which stair first has more than 8 blocks? 6 is not enough. 10 is. So it is stair 4.', html: stairs(4) + tag('3, 6, <b>10</b> → stair 4')}
];

/* 6. diamonds in the honey wall */
const wall = (n, lit) => { const svg = hexSVG(n, 34); return `<figure>${lit ? svg.replace(/class="dia"([^>]*?)fill="#fff"/g, 'class="dia lit"$1fill="#f6a800"') : svg}<figcaption>side ${n}${lit ? ` · <b>${(n - 1) ** 2}</b> ◆` : ''}</figcaption></figure>`; };
const honey = [
  {say: 'A honey wall with side 2 has 4 hexagons.', html: line([wall(2)])},
  {btn: 'Tap the white diamond', tap: '.dia', say: 'Between them hides one diamond.', html: line([wall(2, true)])},
  {btn: 'Tap the ? for a bigger wall', say: 'Side 3 hides 4 diamonds. That is 2 times 2.', html: line([wall(2, true), wall(3, true)])},
  {btn: 'Tap the ? again', say: 'Side 4 hides 9 diamonds. That is 3 times 3.', html: line([wall(2, true), wall(3, true), wall(4, true)]) + tag('diamonds = (side − 1) × (side − 1)')},
  {btn: 'Tap the ? to try 25 hexagons', say: 'If you know only the hexagons, find the side first. 25 hexagons means side 5, so 4 times 4 diamonds.', html: line([wall(5, true)]) + tag('25 hexagons → side 5 → 4 × 4 = 16')}
];

/* 7. columns and rows of berries */
const berries = (n, o = {}) => `<figure><div class="lberry" style="grid-template-columns:repeat(${n + 1},1fr)">${range(0, 2 * (n + 1) - 1).map(i => img(i % (n + 1) === n && o.mark ? 'gold' : 'berry', o.fresh ? 'in' : '')).join('')}</div><figcaption>picture ${n}</figcaption></figure>`;
const columns = [
  {say: 'Picture 1 has 2 columns, with 2 berries in each.', html: line([berries(1, {fresh: 1})])},
  {btn: 'Tap the ? for the next picture', say: 'Picture 2 has one new column. Look for the golden berries.', html: line([berries(1), berries(2, {mark: 1})])},
  {btn: 'Tap the ? again', say: 'Picture 3 adds one more column. Every picture adds 2 berries.', html: line([berries(1), berries(2), berries(3, {mark: 1})])},
  {btn: 'Tap picture 3 to find the rule', tap: '.lrow figure:last-child', say: 'The columns are always the picture number plus 1.', html: line([berries(1), berries(2), berries(3)]) + tag('columns = picture + 1')},
  {btn: 'Tap the ? to jump to picture 10', say: 'So picture 10 has 11 columns. 11 times 2 is 22. No need to draw them all.', html: line([berries(10, {fresh: 1})]) + tag('(10 + 1) × 2 = 22')}
];

/* 8. rows of a pyramid */
const pyr = (sizes, o = {}) => `<div class="lpyr">${sizes.map((z, i) => `<div class="${o.fresh === i ? 'in' : ''}${when(o.over === i, 'over')}">${range(1, z).map(() => img(i % 2 ? 'moss' : 'block')).join('')}</div>`).join('')}</div>`;
const rows = [
  {say: 'A pyramid starts at the top. Here the top row is 1 cube.', html: pyr([1], {fresh: 0}) + tag('1')},
  {btn: 'Tap the ? to add a row', say: 'The row below has 2 more. That is 3.', html: pyr([1, 3], {fresh: 1}) + tag('1 + 3 = 4')},
  {btn: 'Tap the ? again', say: 'Then 5. Now we used 9 cubes.', html: pyr([1, 3, 5], {fresh: 2}) + tag('1 + 3 + 5 = 9')},
  {btn: 'Tap the ? for one more row', say: 'Say we have only 12 cubes. The next row needs 7, and that is too many.', html: pyr([1, 3, 5, 7], {fresh: 3, over: 3}) + tag('9 + 7 = 16, more than 12')},
  {btn: 'Tap the dashed row to remove it', tap: '.lpyr .over', say: 'So 3 levels is the tallest. A small top row leaves cubes for more levels.', html: pyr([1, 3, 5]) + tag('12 cubes → 3 levels')}
];

/* 9. one pop, many gone */
const SKIN = ['red', 'green', 'sky'];
const bunches = (gone = [], o = {}) => line([['star', 'circle'], ['star', 'arrow'], ['star', 'diamond']].map((box, i) => `<div class="lbunch">${box.map(s => { const k = i + s; return `<span class="lball${gone.includes(k) ? ' gone' : ''}${o.tap === k ? ' tap' : ''}" style="background-image:url(assets/img/p-${SKIN[i]}.webp)">${W.KIT.shapeSVG(s, 56)}</span>`; }).join('')}<small>Bunch ${i + 1}</small></div>`));
const pop = [
  {say: 'Three bunches stand side by side. Shapes are on the balloons.', html: bunches()},
  {btn: 'Tap the star in bunch 1', tap: '.lbunch:nth-child(1) .lball:nth-child(1)', say: 'The star in bunch 1 pops. The star next door pops too. That is 2.', html: bunches(['0star', '1star'], {tap: '0star'}) + tag('2 gone')},
  {btn: 'Tap the ? to start again', say: 'Start again. The middle star has two neighbours, so 3 stars pop.', html: bunches(['0star', '1star', '2star'], {tap: '1star'}) + tag('3 gone')},
  {btn: 'Tap the ? to think about order', say: 'If an end star pops first, the middle star is lost. So plan which bunch goes first.', html: bunches(['0star', '1star'], {tap: '0star'}) + tag('Order matters')}
];

W.LESSONS = {repeats, turns, jumps, spots, steps, honey, columns, rows, pop};
})(typeof window !== 'undefined' ? window : globalThis);
