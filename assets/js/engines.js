/* Puzzle engines: one data entry per question; each engine solves, varies, draws and collects the answer (CT-501..503).
   Solvers and variant generators are pure (tested by tools/test.js). make() touches the DOM. */
(function (W) {
'use strict';
const range = (a, b) => Array.from({length: b - a + 1}, (_, i) => a + i);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function rng(seed) {
  let a = seed >>> 0;
  const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.int = (x, y) => x + Math.floor(r() * (y - x + 1));
  r.pick = l => l[Math.floor(r() * l.length)];
  r.shuf = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  return r;
}
const hash = s => [...String(s)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

/* ---------- DOM helpers ---------- */
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function btn(cls, label, fn) { const b = el('button', cls, label); b.type = 'button'; b.addEventListener('click', fn); return b; }
const svg = (w, h, body, label) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
const text = (x, y, t, s = 40, c = '#1b1340') => `<text x="${x}" y="${y}" font-size="${s}" font-weight="800" fill="${c}" text-anchor="middle" dominant-baseline="central">${t}</text>`;

/* ---------- drawings ---------- */
function stairsSVG(terms, unit = 46) {
  let x = 10, out = ''; const H = terms * unit + 20;
  for (let t = 1; t <= terms; t++) {
    for (let col = 0; col < t; col++) for (let row = 0; row < t - col; row++)
      out += `<rect x="${x + col * unit}" y="${H - 10 - (row + 1) * unit}" width="${unit}" height="${unit}" fill="#ffd36b" stroke="#1b1340" stroke-width="4"/>`;
    out += text(x + t * unit / 2, H + 26, t, 32);
    x += t * unit + 36;
  }
  return svg(x, H + 56, out, `Staircases for terms 1 to ${terms}`);
}
function hexSVG(n, r) {
  const h = r * Math.sqrt(3), dx = 2 * r; /* columns touch tip to tip */ let out = '';
  for (let c = 0; c < n; c++) for (let q = 0; q < n; q++) {
    const cx = r + 4 + c * dx, cy = h / 2 + 4 + q * h;
    const P = [[r, 0], [r / 2, h / 2], [-r / 2, h / 2], [-r, 0], [-r / 2, -h / 2], [r / 2, -h / 2]].map(([x, y]) => `${(cx + x).toFixed(1)},${(cy + y).toFixed(1)}`);
    out += `<polygon points="${P.join(' ')}" fill="#b9bfd6" stroke="#1b1340" stroke-width="3"/>`;
  }
  /* neighbouring columns sit level with each other, so every inner gap is a diamond */
  for (let c = 0; c < n - 1; c++) for (let q = 0; q < n - 1; q++) {
    const x = r + 4 + c * dx + dx / 2, y = h / 2 + 4 + q * h + h / 2;
    out += `<polygon class="dia" points="${x},${y - h / 2} ${x + r / 2},${y} ${x},${y + h / 2} ${x - r / 2},${y}" fill="#fff" stroke="#1b1340" stroke-width="3"/>`;
  }
  return svg(Math.ceil((n - 1) * dx + 2 * r + 8), Math.ceil(n * h + 8), out, `Term ${n}: ${n} rows of ${n} hexagons with diamond gaps`);
}
function ladderSVG(n, rows, gap = 70) {
  let out = ''; const cols = n + 1, R = gap * .34;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = R + 4 + c * gap, y = R + 4 + r * gap;
    if (c < cols - 1 && (r === 0 || r === rows - 1)) out += `<line x1="${x + R}" y1="${y}" x2="${x + gap - R}" y2="${y}" stroke="#1b1340" stroke-width="4"/>`;
    if (r < rows - 1) out += `<line x1="${x}" y1="${y + R}" x2="${x}" y2="${y + gap - R}" stroke="#1b1340" stroke-width="4"/>`;
    out += `<circle cx="${x}" cy="${y}" r="${R}" fill="#fff" stroke="#1b1340" stroke-width="4"/>`;
  }
  return svg(n * gap + 2 * R + 8, (rows - 1) * gap + 2 * R + 8, out, `Term ${n}: ${rows} rows of ${cols} circles`);
}
function pyramidSVG(sizes, u) {
  const w = Math.max(1, ...sizes); let out = '';
  sizes.forEach((s, i) => {
    for (let c = 0; c < s; c++) out += `<rect x="${(w - s) * u / 2 + c * u + 4}" y="${i * u + 4}" width="${u}" height="${u}" fill="${i % 2 ? '#8fd8cf' : '#ffd36b'}" stroke="#1b1340" stroke-width="4"/>`;
  });
  return svg(w * u + 8, Math.max(1, sizes.length) * u + 8, out, `Pyramid with ${sizes.length} levels`);
}
const SHAPE = {
  triangle: '<polygon points="50,12 90,84 10,84"/>',
  trapezium: '<polygon points="10,20 90,20 72,82 28,82"/>',
  circle: '<circle cx="50" cy="50" r="38"/>',
  diamond: '<polygon points="50,6 92,50 50,94 8,50"/>',
  star: '<polygon points="50,6 62,38 96,39 69,60 79,93 50,73 21,93 31,60 4,39 38,38"/>',
  arrow: '<polygon points="8,34 52,34 52,14 92,50 52,86 52,66 8,66"/>',
  rectangle: '<rect x="8" y="24" width="84" height="52"/>'
};
const shapeSVG = (n, s = 96) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true" fill="#fff" stroke="#1b1340" stroke-width="6" stroke-linejoin="round">${SHAPE[n]}</svg>`;

/* ---------- series maths ---------- */
const diffs = s => s.slice(1).map((v, i) => v - s[i]);
const smooth = s => new Set(diffs(diffs(s))).size <= 1; /* gaps grow by one fixed amount */

const E = {};

/* E-runs: Q1 */
E.runs = {
  solve(d) {
    const terms = [];
    for (let n = d.first; terms.length < d.shown + d.window; n++) for (let k = 0; k < n - d.first + 1 && terms.length < d.shown + d.window; k++) terms.push(n);
    return terms.slice(d.shown).filter(x => x === d.target).length;
  },
  vary(r) {
    const first = r.int(3, 6), shown = 10;                       /* runs 1+2+3+4 */
    const window = r.int(18, 24), target = first + r.pick([6, 7]);
    const d = {first, shown, window, target};
    return E.runs.solve(d) > 0 && E.runs.solve(d) < target - first + 1 ? d : E.runs.vary(r);
  },
  head(d) { const t = []; for (let n = d.first; t.length < d.shown; n++) for (let k = 0; k <= n - d.first && t.length < d.shown; k++) t.push(n); return t; },
  prompt: d => `How many <b>${d.target}s</b> in the next <b>${d.window}</b>?`,
  show: a => `${a} times`,
  mistake: (d, a) => a === d.target - d.first + 1 ? 'Only part of that run fits.' : `Window starts at term ${d.shown + 1}.`,
  steps: d => ['Find run lengths', 'Mark the window', 'Count only target']
};

/* E-symbols: Q3. Odd terms "a S b", even terms "T m T"; numbers are consecutive odd steps. */
E.symbols = {
  term(d, i) { /* i from 0 */
    let n = d.start;
    for (let k = 0; k < i; k++) n += (k % 2 === 0 ? 2 : 1) * d.step; /* a pair uses two numbers, a single one */
    return i % 2 === 0 ? `${n}${d.a}${n + d.step}` : `${d.b}${n}${d.b}`;
  },
  solve: d => E.symbols.term(d, d.ask),
  vary(r) { const [a, b] = r.shuf(['@', '#', '*', '&']); return {start: r.int(2, 9), step: r.int(2, 4), a, b, ask: r.pick([3, 4, 5]), len: 7}; },
  list: d => range(0, d.len - 1).map(i => i === d.ask ? '?' : E.symbols.term(d, i)),
  prompt: d => 'Two kinds of card take turns',
  show: a => a,
  mistake(d, a) {
    const right = E.symbols.solve(d);
    if (a.replace(/\d+/g, '') !== right.replace(/\d+/g, '')) return 'Check where the signs sit.';
    return 'Signs right. Check the number.';
  },
  steps: () => ['Split two kinds', 'Which kind is ?', 'Follow the numbers']
};

/* E-bridge: Q2, one plank is wrong. Answer [position, repaired value]. */
E.bridge = {
  solve(d) {
    const found = [];
    d.seq.forEach((v, i) => {
      for (let w = 0; w <= 400; w++) { if (w === v) continue; const s = d.seq.slice(); s[i] = w; if (smooth(s)) found.push([i, w]); }
    });
    return found.length === 1 ? found[0] : null;
  },
  vary(r) {
    let v = r.int(1, 9), g = r.int(1, 5); const s = r.int(2, 4), seq = [v];
    for (let i = 0; i < 8; i++) { v += g; g += s; seq.push(v); }
    const i = r.int(3, 6); seq[i] += r.pick([-2, 2, -1, 1]);
    return {seq};
  },
  prompt: () => 'Look at the jumps. Put a new number on the <b>one</b> wrong plank',
  show: (a, d) => `${d.seq[a[0]]} is wrong; it should be ${a[1]}`,
  mistake: (d, a) => { const r = E.bridge.solve(d); return a[0] !== r[0] ? 'That plank may be fine.' : 'Right plank. Check both gaps.'; },
  steps: () => ['Write the gaps', 'Feel the rhythm', 'Fix the break']
};

/* E-swap: Q8 */
E.swap = {
  solve(d) {
    const found = [];
    d.P.forEach((p, i) => d.Q.forEach((q, j) => {
      if (p === q) return;
      const P = d.P.slice(), Q = d.Q.slice(); P[i] = q; Q[j] = p;
      const up = s => diffs(s).every(x => x > 0);
      if (up(P) && up(Q) && smooth(P) && smooth(Q)) found.push([p, q]);
    }));
    return found.length === 1 ? found[0] : null;
  },
  vary(r) {
    const s = r.int(3, 5), a = r.int(8, 20), P = range(0, 4).map(i => a + i * s);
    const Q = [a + r.int(2, 5)]; let g = r.int(2, 3); for (let i = 0; i < 4; i++) { Q.push(Q[i] + g); g++; }
    const i = r.int(1, 3), p = P[i], q = Q[i];
    P[i] = q; Q[i] = p;
    const d = {P, Q};
    const ok = l => diffs(l).every(x => x > 0);
    return p !== q && !P.includes(p) && ok(P) && ok(Q) && E.swap.solve(d) ? d : E.swap.vary(r);
  },
  prompt: () => 'Tap a stone in one row, then a stone in the other',
  show: a => `swap ${a[0]} (P) with ${a[1]} (Q)`,
  mistake: () => 'A gap is still uneven.',
  steps: () => ['Read the gaps', 'Find odd ones', 'Swap and check']
};

/* E-tile: Q5 */
E.tile = {
  solve: d => d.base.map((v, i) => v + d.step[i] * d.ask),
  vary(r) { const a = r.int(2, 9), k = r.int(1, 3), s = r.int(1, 3); return {base: [a, a + k, a + k, a + 2 * k], step: [s, s, s, s], ask: 4}; },
  term: (d, n) => d.base.map((v, i) => v + d.step[i] * n),
  grid: c => `<span class="tg">${c.map((v, i) => `<i class="${i === 1 || i === 2 ? 'shade' : ''}">${v}</i>`).join('')}</span>`,
  prompt: () => 'Follow <b>one spot</b> at a time',
  show: a => `top ${a[0]}, ${a[1]}; bottom ${a[2]}, ${a[3]}`,
  mistake: (d, a) => { const r = E.tile.solve(d), n = a.filter((v, i) => v !== r[i]).length; return `${n} of 4 boxes are off.`; },
  steps: () => ['Follow one corner', 'Find its step', 'Do all four']
};

/* E-totem: Q6. top grows by `step`; bottom gaps grow by 1; middle = top + bottom. */
E.totem = {
  term(d, n) { const top = d.top + d.step * n; let bot = d.bot; for (let k = 0; k < n; k++) bot += d.gap + k; return [top, top + bot, bot]; },
  solve: d => E.totem.term(d, d.ask),
  vary(r) { const s = r.int(2, 5); return {top: s, step: s, bot: r.int(2, 8), gap: r.int(1, 3), ask: 5}; },
  draw: (t, cls = '') => `<span class="totem ${cls}"><i class="c">${t[0]}</i><i class="s">${t[1]}</i><i class="c">${t[2]}</i></span>`,
  prompt: () => 'Top circle, bottom circle, then the <b>square</b>',
  show: a => `circle ${a[0]}, square ${a[1]}, circle ${a[2]}`,
  mistake: (d, a) => { const r = E.totem.solve(d); if (a[2] !== r[2]) return 'Check the bottom circle.'; if (a[0] !== r[0]) return 'Check the top circle.'; return 'Check the square.'; },
  steps: () => ['Top circles', 'Bottom gaps', 'Link the square']
};

/* E-stairs: Q4 */
E.stairs = {
  solve(d) { let n = 0, blocks = 0; while (blocks <= d.more) { n++; blocks += n; } return n; },
  vary: r => ({more: r.pick([25, 30, 40]) + r.int(0, 3), shown: 4}),
  prompt: d => `Add stairs until you have <b>more than ${d.more}</b> blocks`,
  show: a => `stair ${a}`,
  mistake: (d, a) => a < E.stairs.solve(d) ? `Term ${a} is too small.` : 'An earlier term already passes.',
  steps: d => ['Count blocks', 'See what is added', 'Keep adding']
};

/* E-honey: Q7 */
E.honey = {
  solve(d) { let n = 1; while (n * n < d.hex) n++; let dia = 0; for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) dia++; return dia; },
  vary: r => ({hex: r.pick([64, 81, 100, 169, 196, 225]), shown: 5}),
  prompt: d => `Your wall has <b>${d.hex}</b> hexagons`,
  show: a => `${a} diamonds`,
  mistake: (d, a) => a === d.hex ? 'Those are hexagons.' : a === Math.round(Math.sqrt(d.hex)) ** 2 - 1 ? 'Count diamonds term by term.' : 'Compare diamonds with the side.',
  steps: () => ['Count small walls', 'Find the side', 'Link to side']
};

/* E-ladder: Q9 */
E.ladder = {
  solve(d) { let c = 0; for (let col = 0; col <= d.term; col++) c += d.rows; return c; },
  vary: r => ({rows: r.pick([2, 3]), term: r.int(31, 89)}),
  prompt: d => `How many in <b>picture ${d.term}</b>?`,
  show: a => `${a} circles`,
  mistake: (d, a) => a === d.rows * d.term ? 'You missed a column.' : 'Check what each term adds.',
  steps: () => ['Count 3 terms', 'Find the add', 'Columns × rows']
};

/* E-pyramid: Q10. Answer = number of levels built; a build over the cube limit is stored as -levels. */
E.pyramid = {
  solve(d) {
    let best = 0;
    for (let top = 1; top <= 2; top++) { let used = 0, n = 0, size = top; while (used + size <= d.max) { used += size; size += 2; n++; } best = Math.max(best, n); }
    return best;
  },
  vary: r => ({max: r.int(37, 95)}),
  prompt: d => `Each row down has <b>2 more</b> cubes. Use <b>${d.max}</b> at most`,
  show: a => a < 0 ? 'a pyramid over the cube limit' : `${a} levels`,
  mistake: (d, a) => a < 0 ? 'Too many cubes.' : 'It can be taller.',
  steps: () => ['Smallest top', 'Add 2 each level', 'Stay under limit']
};

/* E-gallery: Thinking Spot. Boxes in a line; a shot also removes the same shape from the neighbouring boxes. */
function shootAll(boxes, shots) { /* shots: [[box, shape], ...] in order */
  const left = boxes.map(b => new Set(b)); let gone = 0;
  for (const [b, s] of shots) {
    if (!left[b].has(s)) return -1;
    for (const k of [b - 1, b, b + 1]) if (left[k] && left[k].delete(s)) gone++;
  }
  return gone;
}
E.gallery = {
  solve(d) {
    let best = 0;
    for (const order of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
      const walk = (k, shots) => {
        if (k === 3) { best = Math.max(best, shootAll(d.boxes, shots)); return; }
        for (const s of d.boxes[order[k]]) { const next = shots.concat([[order[k], s]]); if (shootAll(d.boxes, next) >= 0) walk(k + 1, next); }
      };
      walk(0, []);
    }
    return best;
  },
  vary(r) { const all = Object.keys(SHAPE); return {boxes: range(1, 3).map(() => r.shuf(all).slice(0, 4))}; },
  prompt: () => 'One pop in each bunch. Remove the <b>most</b> shapes',
  show: a => `${a} shapes removed`,
  mistake: () => 'More can vanish. Order matters.',
  steps: () => ['Who has 2 neighbours', 'Find shared shapes', 'Choose the order']
};

W.ENGINES = E;
W.KIT = {rng, hash, range, same, el, btn, svg, text, stairsSVG, hexSVG, ladderSVG, pyramidSVG, shapeSVG, shootAll, diffs, SHAPE};
})(typeof window !== 'undefined' ? window : globalThis);
