/* The little moving pictures of the introduction: each idea as a few scenes that play one after another.
   Items with class "in" are the new ones and pop into view. */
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
  {html: drums([[2, 1]], {fresh: 0})},
  {html: drums([[2, 1], [3, 2]], {fresh: 1})},
  {html: drums([[2, 1], [3, 2], [4, 3]], {fresh: 2})},
  {html: drums([[2, 1], [3, 2], [4, 3]], {count: 1}) + tag('1 → 2 → 3 times')},
  {html: drums([[2, 1], [3, 2], [4, 3], [5, 4]], {fresh: 3, count: 1})}
];

/* 2. taking turns */
const D2 = {start: 4, step: 2, a: '*', b: '&'};
const card = (i, cls = '') => `<span class="lcard k${i % 2} ${cls}">${img(i % 2 ? 'orange' : 'blue')}${E.symbols.term(D2, i)}</span>`;
const two = fresh => `<div class="lstack">${line([0, 2, 4].slice(0, fresh ? 3 : 2).map(i => card(i, fresh && i === 4 ? 'in' : '')))}${line([1, 3].map(i => card(i)))}</div>`;
const turns = [
  {html: line([card(0, 'in')])},
  {html: line([card(0), card(1, 'in')])},
  {html: line([card(0), card(1), card(2, 'in'), card(3, 'in')])},
  {html: two(false) + tag('Read one colour at a time')},
  {html: two(true)}
];

/* 3. jumps */
const hops = (seq, o = {}) => `<div class="lrow ljumps">${seq.map((v, i) => `${i ? `<em class="${o.bad && o.bad.includes(i) ? 'bad' : ''}${when(o.fresh === i, 'in')}">+${v - seq[i - 1]}</em>` : ''}<span class="lstone${when(o.fresh === i, 'in')}${when(o.wrong === i, 'bad')}${when(o.fixed === i, 'good')}">${o.frog === i ? img('frog', 'lfrog') : ''}${v}</span>`).join('')}</div>`;
const jumps = [
  {html: hops([2], {frog: 0})},
  {html: hops([2, 4], {frog: 1, fresh: 1})},
  {html: hops([2, 4, 7], {frog: 2, fresh: 2})},
  {html: hops([2, 4, 7, 11, 16], {frog: 4}) + tag('Jumps: 2, 3, 4, 5')},
  {html: hops([2, 4, 7, 12, 16], {wrong: 3, bad: [3, 4]}) + tag('+5 and +4 break the rule')},
  {html: hops([2, 4, 7, 11, 16], {fixed: 3})}
];

/* 4. one spot at a time */
const tile = (n, o = {}) => `<div class="ltile${when(o.fresh, 'in')}">${[3, 5, 6, 9].map((b, i) => `<b class="${o.spot === i ? 'on' : ''}">${o.upto != null && i > o.upto ? '?' : b + [2, 3, 1, 4][i] * n}</b>`).join('')}</div>`;
const totem = (a, c) => `<div class="ltotem"><i class="c">${a}</i><i class="s">${a + c}</i><i class="c">${c}</i></div>`;
const spots = [
  {html: line([tile(0), tile(1), tile(2)])},
  {html: line([tile(0, {spot: 0}), tile(1, {spot: 0}), tile(2, {spot: 0})]) + tag('3 → 5 → 7 : add 2')},
  {html: line([tile(0, {spot: 1}), tile(1, {spot: 1}), tile(2, {spot: 1})]) + tag('5 → 8 → 11 : add 3')},
  {html: line([tile(0), tile(1), tile(2), tile(3, {fresh: 1})])},
  {html: line([totem(2, 3), totem(4, 4), totem(6, 6)]) + tag('square = top circle + bottom circle')}
];

/* 5. growing stairs */
const stairs = (n, o = {}) => `<div class="lstairs">${range(1, n).map(h => `<div class="${o.fresh === h ? 'in' : ''}">${range(1, h).map(() => img(h === n && o.fresh ? 'moss' : 'block')).join('')}<small>${h}</small></div>`).join('')}</div>`;
const steps = [
  {html: stairs(1, {fresh: 1}) + tag('1 block')},
  {html: stairs(2, {fresh: 2}) + tag('1 + 2 = 3')},
  {html: stairs(3, {fresh: 3}) + tag('1 + 2 + 3 = 6')},
  {html: stairs(4, {fresh: 4}) + tag('1 + 2 + 3 + 4 = 10')},
  {html: stairs(4) + tag('3, 6, <b>10</b> → stair 4')}
];

/* 6. diamonds in the honey wall */
const wall = (n, lit) => { const svg = hexSVG(n, 34); return `<figure>${lit ? svg.replace(/class="dia"([^>]*?)fill="#fff"/g, 'class="dia lit"$1fill="#f6a800"') : svg}<figcaption>side ${n}${lit ? ` · <b>${(n - 1) ** 2}</b> ◆` : ''}</figcaption></figure>`; };
const honey = [
  {html: line([wall(2)])},
  {html: line([wall(2, true)])},
  {html: line([wall(2, true), wall(3, true)])},
  {html: line([wall(2, true), wall(3, true), wall(4, true)]) + tag('diamonds = (side − 1) × (side − 1)')},
  {html: line([wall(5, true)]) + tag('25 hexagons → side 5 → 4 × 4 = 16')}
];

/* 7. columns and rows of berries */
const berries = (n, o = {}) => `<figure><div class="lberry" style="grid-template-columns:repeat(${n + 1},1fr)">${range(0, 2 * (n + 1) - 1).map(i => img(i % (n + 1) === n && o.mark ? 'gold' : 'berry', o.fresh ? 'in' : '')).join('')}</div><figcaption>picture ${n}</figcaption></figure>`;
const columns = [
  {html: line([berries(1, {fresh: 1})])},
  {html: line([berries(1), berries(2, {mark: 1})])},
  {html: line([berries(1), berries(2), berries(3, {mark: 1})])},
  {html: line([berries(1), berries(2), berries(3)]) + tag('columns = picture + 1')},
  {html: line([berries(10, {fresh: 1})]) + tag('(10 + 1) × 2 = 22')}
];

/* 8. rows of a pyramid */
const pyr = (sizes, o = {}) => `<div class="lpyr">${sizes.map((z, i) => `<div class="${o.fresh === i ? 'in' : ''}${when(o.over === i, 'over')}">${range(1, z).map(() => img(i % 2 ? 'moss' : 'block')).join('')}</div>`).join('')}</div>`;
const rows = [
  {html: pyr([1], {fresh: 0}) + tag('1')},
  {html: pyr([1, 3], {fresh: 1}) + tag('1 + 3 = 4')},
  {html: pyr([1, 3, 5], {fresh: 2}) + tag('1 + 3 + 5 = 9')},
  {html: pyr([1, 3, 5, 7], {fresh: 3, over: 3}) + tag('9 + 7 = 16, more than 12')},
  {html: pyr([1, 3, 5]) + tag('12 cubes → 3 levels')}
];

/* 9. one pop, many gone */
const SKIN = ['red', 'green', 'sky'];
const bunches = (gone = [], o = {}) => line([['star', 'circle'], ['star', 'arrow'], ['star', 'diamond']].map((box, i) => `<div class="lbunch">${box.map(s => { const k = i + s; return `<span class="lball${gone.includes(k) ? ' gone' : ''}${o.tap === k ? ' tap' : ''}" style="background-image:url(assets/img/p-${SKIN[i]}.webp)">${W.KIT.shapeSVG(s, 56)}</span>`; }).join('')}<small>Bunch ${i + 1}</small></div>`));
const pop = [
  {html: bunches()},
  {html: bunches(['0star', '1star'], {tap: '0star'}) + tag('2 gone')},
  {html: bunches(['0star', '1star', '2star'], {tap: '1star'}) + tag('3 gone')},
  {html: bunches(['0star', '1star'], {tap: '0star'}) + tag('Order matters')}
];

W.SCENES = {repeats, turns, jumps, spots, steps, honey, columns, rows, pop};
})(typeof window !== 'undefined' ? window : globalThis);
