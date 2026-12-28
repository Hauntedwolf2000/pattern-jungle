/* Drag-and-drop activities. A[kind](host, spec, change) returns {get(), set(answer), reveal()}.
   Every drag also works by tapping the piece and then the space (keyboard too, CT-507). */
(function (W) {
'use strict';
const K = W.KIT, E = W.ENGINES;
const {el, btn, range, shapeSVG, hexSVG, ladderSVG, shootAll, rng, hash, SHAPE} = K;
const A = {};

const face = v => (SHAPE[v] ? shapeSVG(v, 78) : String(v));
const stage = () => document.getElementById('stage');

/* ---------- pick up, drag, drop ---------- */
let picked = null;
const unpick = () => { if (picked) picked.tile.classList.remove('picked'); picked = null; };
function piece(tile, value, onTap) {
  tile.classList.add('piece');
  let moved = false;
  tile.addEventListener('pointerdown', e => {
    if (tile.closest('[inert]') || tile.disabled) return;
    const x0 = e.clientX, y0 = e.clientY;
    let ghost = null;
    moved = false;
    const move = ev => {
      if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return;
      if (!ghost) { moved = true; unpick(); ghost = tile.cloneNode(true); ghost.classList.add('ghost-piece'); stage().append(ghost); tile.classList.add('lifted'); }
      const r = stage().getBoundingClientRect(), k = +stage().dataset.k || 1;
      ghost.style.left = (ev.clientX - r.left) / k + 'px';
      ghost.style.top = (ev.clientY - r.top) / k + 'px';
    };
    const up = ev => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (!ghost) return;
      ghost.remove(); tile.classList.remove('lifted');
      const hit = document.elementFromPoint(ev.clientX, ev.clientY), target = hit && hit.closest('.drop');
      if (target && target !== tile && ev.type === 'pointerup') target.take(value, tile);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  tile.addEventListener('click', e => {
    if (moved) { moved = false; e.stopImmediatePropagation(); return; }
    if (onTap) { unpick(); onTap(value, tile); e.stopImmediatePropagation(); return; } /* one tap is enough when there is one place to go */
    if (picked && picked.tile !== tile && tile.classList.contains('drop')) return; /* the space handles it */
    const again = picked && picked.tile === tile;
    unpick();
    if (!again) { picked = {tile, val: value}; tile.classList.add('picked'); }
    e.stopImmediatePropagation();
  });
  return tile;
}
function space(node, take) {
  node.classList.add('drop'); node.take = take;
  node.addEventListener('click', e => { if (picked && picked.tile !== node) { const p = picked; unpick(); take(p.val, p.tile); e.stopImmediatePropagation(); } });
  return node;
}
const tray = (values, onTap) => { const t = el('div', 'tray'); values.forEach(v => { const b = piece(btn('chip', face(v), () => {}), v, onTap); b.dataset.v = v; b.setAttribute('aria-label', String(v)); t.append(b); }); return t; };
/* a single space that holds one dragged number */
function slot(value, onSet, label) {
  const b = btn('stone blank', value == null ? '?' : face(value), () => { if (!picked && b.val != null) { b.val = null; b.innerHTML = '?'; b.classList.add('blank'); onSet(null); } });
  b.val = value; b.classList.toggle('blank', value == null); b.setAttribute('aria-label', label || 'empty space');
  b.put = v => { b.val = v; b.innerHTML = v == null ? '?' : face(v); b.classList.toggle('blank', v == null); };
  return space(b, v => { b.put(v); onSet(v); });
}
/* the space between two stones: tap to see the jump */
function arc(left, right) {
  const b = btn('arc', '•••', () => { const x = left(), y = right(); if (typeof x !== 'number' || typeof y !== 'number') return; b.textContent = (y - x > 0 ? '+' : '') + (y - x); b.classList.add('seen'); });
  b.setAttribute('aria-label', 'show the jump');
  b.show = () => b.click();
  return b;
}

/* ---------- finish a path ---------- */
A.path = (host, s, change) => {
  const row = el('div', 'pathrow'), blanks = [], arcs = [];
  const numbers = s.seq.every(v => v == null || typeof v === 'number');
  const at = i => (row.cells[i].classList.contains('drop') ? row.cells[i].val : s.seq[i]);
  row.cells = [];
  s.seq.forEach((v, i) => {
    if (i && numbers) { const a = arc(() => at(i - 1), () => at(i)); arcs.push(a); row.append(a); }
    let cell;
    if (v == null) { cell = slot(null, () => { arcs.forEach(a => { a.textContent = '•••'; a.classList.remove('seen'); }); change(); }); blanks.push(cell); }
    else cell = el('span', 'stone', face(v));
    if (s.help && !numbers) cell.classList.add('kind' + i % 2);
    row.cells.push(cell); row.append(cell);
  });
  host.append(row, tray(s.tray, v => (blanks.find(b => b.val == null) || blanks[blanks.length - 1]).take(v)));
  return {
    get: () => (blanks.some(b => b.val == null) ? null : (s.single ? blanks[0].val : blanks.map(b => b.val))),
    set: a => { [].concat(a).forEach((v, i) => blanks[i] && blanks[i].put(v)); change(); },
    reveal: () => arcs.forEach(a => a.show())
  };
};

/* do the jumps grow evenly? */
const steady = (list, short) => { const j = K.diffs(list), ok = new Set(K.diffs(j)).size <= 1; return light(ok, short ? (ok ? 'Even' : 'Uneven') : ok ? 'The jumps follow a rule' : 'The jumps are uneven'); };

/* ---------- one stone is wrong ---------- */
A.fix = (host, s, change) => {
  const row = el('div', 'pathrow'), stones = [], arcs = [];
  let fixed = null;
  const val = i => (fixed && fixed[0] === i ? fixed[1] : s.seq[i]);
  const paint = () => {
    stones.forEach((b, i) => { b.textContent = val(i); b.classList.toggle('moved', !!fixed && fixed[0] === i); });
    arcs.forEach(a => { a.textContent = '•••'; a.classList.remove('seen'); if (s.help) a.show(); });
    if (s.help) mood.innerHTML = steady(s.seq.map((_, i) => val(i)));
  };
  const mood = el('p', 'mood');
  s.seq.forEach((v, i) => {
    if (i) { const a = arc(() => val(i - 1), () => val(i)); arcs.push(a); row.append(a); }
    const b = space(btn('stone', v, () => { if (!picked && fixed && fixed[0] === i) { fixed = null; paint(); change(); } }), n => { fixed = n === s.seq[i] ? null : [i, n]; paint(); change(); });
    b.dataset.i = i; stones.push(b); row.append(b);
  });
  host.append(row, mood, tray(s.tray)); if (s.help) paint();
  return {get: () => fixed, set: a => { fixed = a; paint(); change(); }, reveal: () => arcs.forEach(x => x.show())};
};

/* ---------- swap one stone between two rows ---------- */
A.swap = (host, s, change) => {
  const wrap = el('div', 'swaprows');
  let pair = null, arcs = [];
  const paint = () => {
    wrap.innerHTML = ''; arcs = [];
    ['P', 'Q'].forEach(name => {
      const list = s[name].slice();
      if (pair) { const i = s[name].indexOf(pair[name === 'P' ? 0 : 1]); if (i >= 0) list[i] = pair[name === 'P' ? 1 : 0]; }
      const row = el('div', 'pathrow'); row.append(el('b', 'setname', 'Row ' + name));
      list.forEach((v, i) => {
        if (i) { const a = arc(() => list[i - 1], () => list[i]); arcs.push(a); row.append(a); }
        const orig = s[name][i];
        const b = btn('stone' + (v !== orig ? ' moved' : ''), v, () => {});
        b.dataset.set = name; b.dataset.v = orig;
        piece(b, {set: name, v: orig});
        space(b, p => {
          if (!p || p.set === undefined || p.set === name) return;
          pair = name === 'P' ? [orig, p.v] : [p.v, orig]; paint(); change();
        });
        row.append(b);
      });
      if (s.help) { row.querySelectorAll('.arc').forEach(a => a.show()); row.insertAdjacentHTML('beforeend', steady(list, true)); }
      wrap.append(row);
    });
    if (pair) wrap.append(btn('tool', 'Put back', () => { pair = null; paint(); change(); }));
  };
  paint(); host.append(wrap);
  return {get: () => pair, set: a => { pair = a; paint(); change(); }, reveal: () => arcs.forEach(x => x.show())};
};

/* ---------- cards into baskets ---------- */
A.sort = (host, s, change) => {
  const where = s.cards.map(() => null);
  const pool = el('div', 'tray'), bins = el('div', 'bins');
  const cards = s.cards.map((c, i) => { const b = piece(btn('card-piece', c.h, () => {}), i); b.dataset.card = i; return b; });
  const boxes = s.baskets.map((name, k) => {
    const box = space(el('div', 'bin', `<b>${name}</b>`), i => { if (typeof i !== 'number') return; where[i] = k; box.append(cards[i]); change(); });
    box.tabIndex = 0; box.setAttribute('role', 'button'); box.setAttribute('aria-label', 'basket ' + name);
    box.addEventListener('keydown', e => { if (e.key === 'Enter') box.click(); });
    bins.append(box); return box;
  });
  pool.append(...cards); host.append(bins, pool);
  return {get: () => (where.includes(null) ? null : where.slice()), set: a => { a.forEach((k, i) => { where[i] = k; boxes[k].append(cards[i]); }); change(); }, reveal: () => {}};
};

/* ---------- drag the rule into the sentence ---------- */
A.pick = (host, s, change) => {
  let v = null;
  const line = el('div', 'sentence'), hole = space(el('button', 'hole', '?'), i => put(i));
  hole.type = 'button';
  const put = i => { v = i; hole.textContent = i == null ? '?' : s.cards[i]; change(); };
  line.append(el('span', null, s.before), hole);
  const t = el('div', 'tray');
  s.cards.forEach((c, i) => { const b = piece(btn('card-piece', c, () => {}), i); b.dataset.card = i; t.append(b); });
  host.append(line, t);
  return {get: () => v, set: put, reveal: () => {}};
};

/* ---------- build a tile or totem: follow one spot through every picture ---------- */
A.figure = (host, s, change) => {
  const row = el('div', 'figrow'), trail = el('div', 'follower'), totem = s.layout === 'totem';
  const order = totem ? [0, 2, 1] : [0, 1, 2, 3];
  let cur = null;
  s.shown.forEach(h => row.append(el('span', 'fig', h)));
  const box = el('span', 'fig build ' + s.layout);
  const next = () => order.find(k => slots[k].val == null);
  const slots = order.slice().sort().map(i => slot(null, v => { focus(v == null ? i : next() === undefined ? i : next()); change(); }, 'part ' + (i + 1)));
  box.append(...slots); row.append(box);
  const parts = k => [...row.querySelectorAll('.fig:not(.build)')].map(f => f.querySelectorAll('i')[k]).concat(slots[k]);
  const focus = k => {
    cur = k;
    row.querySelectorAll('.follow').forEach(n => n.classList.remove('follow'));
    row.classList.toggle('following', k != null);
    if (k == null) { trail.innerHTML = 'Tap one spot to follow it'; return; }
    parts(k).forEach(n => n.classList.add('follow'));
    const show = v => `<b class="${v == null ? 'q' : ''}">${v == null ? '?' : v}</b>`, mine = slots.map(x => x.val);
    if (totem && k === 1 && s.help) {
      trail.innerHTML = s.terms.slice(-2).concat([mine]).map(t => `<span>${show(t[0])} + ${show(t[2])} = ${show(t[1])}</span>`).join('');
      return;
    }
    const list = s.terms.map(t => t[k]);
    trail.innerHTML = list.map((v, i) => (i ? `<em>${s.help ? '+' + (v - list[i - 1]) : '→'}</em>` : '') + show(v)).join('') + `<em>${s.help ? '+?' : '→'}</em>` + show(mine[k]);
  };
  order.forEach(k => parts(k).forEach(n => n.addEventListener('click', () => { if (cur !== k) focus(k); })));
  const fill = v => { const k = cur != null ? cur : next(); if (k === undefined) return; slots[k].take(v); };
  host.append(row, trail, tray(s.tray, fill));
  focus(s.help ? 0 : null);
  return {get: () => (slots.some(x => x.val == null) ? null : slots.map(x => x.val)), set: a => { a.forEach((v, i) => slots[i].put(v)); focus(cur); change(); }, reveal: () => { if (cur == null) focus(next() || 0); }};
};

/* ---------- paint the places, then answer ---------- */
A.paint = (host, s, change) => {
  let stamp = null, painting = false;
  const grid = el('div', 'places'), stamps = el('div', 'tray stamps');
  const cells = range(0, s.head.length + s.window - 1).map(i => {
    const fixed = i < s.head.length;
    const c = btn('place' + (fixed ? ' fixed' : ''), `<i>${i + 1}</i><b>${fixed ? s.head[i] : ''}</b>`, () => paint(c));
    if (!fixed) c.addEventListener('pointerenter', () => { if (painting) paint(c); });
    grid.append(c); return c;
  });
  const paint = c => { if (stamp == null || c.classList.contains('fixed')) return; c.lastChild.textContent = stamp; c.classList.add('inked'); tally(); };
  const tally = () => stamps.querySelectorAll('.stampkey').forEach(k => { const n = cells.filter(c => c.lastChild.textContent === k.dataset.v).length; k.lastChild.textContent = n ? n + '×' : ''; });
  /* a fast slide skips pointer events, so every point along the way is checked */
  let last = null;
  const at = (x, y) => { const hit = document.elementFromPoint(x, y), c = hit && hit.closest('.place'); if (c) paint(c); };
  grid.addEventListener('pointerdown', e => { painting = true; last = [e.clientX, e.clientY]; const c = e.target.closest('.place'); if (c) { c.releasePointerCapture(e.pointerId); paint(c); } addEventListener('pointerup', () => { painting = false; }, {once: true}); });
  grid.addEventListener('pointermove', e => {
    if (!painting) return;
    const [x, y] = last, n = Math.max(1, Math.ceil(Math.hypot(e.clientX - x, e.clientY - y) / 12));
    for (let i = 1; i <= n; i++) at(x + (e.clientX - x) * i / n, y + (e.clientY - y) * i / n);
    last = [e.clientX, e.clientY];
  });
  stamps.append(el('span', 'lab', 'Stamp'));
  s.stamps.forEach(v => { const b = btn('stampkey', `${v}<small></small>`, () => { stamp = v; [...stamps.querySelectorAll('.stampkey')].forEach(x => x.classList.toggle('on', x === b)); }); b.dataset.v = v; stamps.append(b); });
  tally();
  const ans = slot(null, () => change(), 'answer');
  const line = el('div', 'sentence'); line.append(el('span', null, `${s.target} comes`), ans, el('span', null, 'times'));
  const bottom = el('div', 'split'); bottom.append(line, tray(s.tray, v => ans.take(v)));
  host.append(grid, stamps, bottom);
  return {get: () => ans.val, set: a => { ans.put(a); change(); }, reveal: () => cells.slice(s.head.length).forEach(c => c.classList.add('glow'))};
};

/* a bar that fills up to a limit and turns colour once past it */
const gauge = (n, max) => `<span class="gauge${n > max ? ' past' : ''}"><i style="width:${Math.min(100, n / max * 100)}%"></i><em>${max}</em></span>`;

/* ---------- grow the stairs by dragging on the next column ---------- */
const tower = n => `<span class="tower">${'<i></i>'.repeat(n)}</span>`;
A.stairs = (host, s, change) => {
  let n = s.shown;
  const view = el('div', 'stairview'), count = el('p', 'count'), more = el('div', 'tray');
  const zone = space(view, v => {
    if (v !== 'c' + (n + 1)) { view.classList.add('shake'); setTimeout(() => view.classList.remove('shake'), 400); return; }
    n++; paint();
  });
  const paint = () => {
    const h = range(1, n);
    zone.innerHTML = `<div class="towers">${h.slice().reverse().map(tower).join('')}</div>`;
    count.innerHTML = `Stair <b>${n}</b> has <b>${n * (n + 1) / 2}</b> blocks` + gauge(n * (n + 1) / 2, s.more);
    more.innerHTML = '';
    if (n < 9) [n, n + 1, n + 2].forEach(h2 => { const b = piece(btn('chip column', `${tower(h2)}<small>${h2}</small>`, () => {}), 'c' + h2, v => zone.take(v)); b.dataset.v = 'c' + h2; b.setAttribute('aria-label', h2 + ' blocks tall'); more.append(b); });
  };
  const ans = slot(null, () => change(), 'answer');
  const line = el('div', 'sentence'); line.append(el('span', null, 'First stair with more than ' + s.more + ':'), ans);
  const bottom = el('div', 'split'); bottom.append(line, tray(s.tray, v => ans.take(v)));
  host.append(view, count, more, bottom);
  paint();
  return {get: () => ans.val, set: a => { ans.put(a); change(); }, reveal: () => more.classList.add('glow')};
};

function berries(box, cols) {
  [...box.querySelectorAll('circle')].forEach((c, i) => {
    const r = +c.getAttribute('r') + 4, img = document.createElementNS('http://www.w3.org/2000/svg', 'image');
    const at = {href: `assets/img/p-${cols && i % cols === cols - 1 ? 'gold' : 'berry'}.webp`, x: +c.getAttribute('cx') - r, y: +c.getAttribute('cy') - r, width: 2 * r, height: 2 * r};
    Object.entries(at).forEach(([k, v]) => img.setAttribute(k, v));
    c.replaceWith(img);
  });
}

/* ---------- picture clues and a number lock ---------- */
function lock(value, change) {
  const box = el('div', 'lock');
  let d = String(value == null ? 0 : value).padStart(3, '0').split('').map(Number), used = value != null;
  const wheels = d.map((_, i) => {
    const w = el('div', 'wheel'), out = el('output', 'digit');
    const turn = by => { d[i] = (d[i] + by + 10) % 10; used = true; paint(); change(); };
    const up = btn('turn', '▲', () => turn(1)), down = btn('turn', '▼', () => turn(-1));
    up.setAttribute('aria-label', `wheel ${i + 1} up`); down.setAttribute('aria-label', `wheel ${i + 1} down`);
    let y = null;
    out.addEventListener('pointerdown', e => { y = e.clientY; out.setPointerCapture(e.pointerId); });
    out.addEventListener('pointermove', e => { if (y != null && Math.abs(e.clientY - y) > 24) { turn(e.clientY < y ? 1 : -1); y = e.clientY; } });
    out.addEventListener('pointerup', () => { y = null; });
    w.append(up, out, down); box.append(w); return out;
  });
  const paint = () => wheels.forEach((w, i) => { w.textContent = d[i]; });
  paint();
  box.get = () => (used ? +d.join('') : null);
  box.set = v => { d = String(v).padStart(3, '0').split('').map(Number); used = true; paint(); };
  return box;
}
A.lock = (host, s, change) => {
  const clue = el('div', 'clue'), code = lock(null, change);
  let n = 0;
  const count = el('p', 'count');
  const rowBox = el('div', 'lockrow');
  if (s.kind === 'honey' && s.help) {
    /* find the wall with the right number of hexagons, then use the diamond rule seen under the pictures */
    clue.innerHTML = [2, 3, 4].map(k => `<figure>${hexSVG(k, 30)}<figcaption>side ${k} · ${k - 1} × ${k - 1} ◆</figcaption></figure>`).join('');
    clue.querySelectorAll('.dia').forEach(d => { d.classList.add('lit'); d.setAttribute('fill', '#f6a800'); });
    const finder = el('div', 'finder'), said = el('p', 'readout');
    const look = k => { said.innerHTML = `<b>${k} × ${k} = ${k * k}</b> hexagons` + light(k * k === s.hex, k * k === s.hex ? 'This is your wall' : `You need ${s.hex}`); };
    finder.append(dial('Wall side', 2, 16, 4, look), said); look(4);
    rowBox.append(finder);
  } else if (s.kind === 'ladder' && s.help) {
    clue.innerHTML = [1, 2, 3].map(k => `<figure>${ladderSVG(k, s.rows, 76)}<figcaption>picture ${k} · ${k + 1} columns</figcaption></figure>`).join('');
    clue.querySelectorAll('figure').forEach((f, i) => berries(f, i + 2));
    rowBox.append(el('div', 'finder', `<p class="readout">Picture <b>${s.term}</b><em>→</em><b class="q">?</b> columns</p><p class="readout"><b class="q">?</b> columns <em>×</em> <b>${s.rows}</b> rows</p>`));
  } else if (s.kind === 'honey') {
    clue.innerHTML = [2, 3, 4].map(k => `<figure>${hexSVG(k, 32)}<figcaption>side ${k}</figcaption></figure>`).join('');
    const light = t => { if (!t || !t.classList || !t.classList.contains('dia') || t.classList.contains('lit')) return; t.classList.add('lit'); t.setAttribute('fill', '#e0b25a'); count.innerHTML = `Lit <b>${++n}</b>`; };
    let down = false;
    clue.addEventListener('pointerdown', e => { down = true; light(e.target); addEventListener('pointerup', () => { down = false; }, {once: true}); });
    clue.addEventListener('pointermove', e => { if (down) light(document.elementFromPoint(e.clientX, e.clientY)); });
    count.textContent = 'Slide over the diamonds to light them';
  } else {
    clue.innerHTML = [1, 2, 3].map(k => `<figure>${ladderSVG(k, s.rows, 84)}<figcaption>picture ${k}</figcaption></figure>`).join('');
    berries(clue);
    count.textContent = 'What does each new picture add?';
  }
  rowBox.append(code);
  host.append(clue); if (!s.help) host.append(count); host.append(rowBox);
  return {get: code.get, set: a => { code.set(a); change(); }, reveal: () => clue.classList.add('glow')};
};

/* ---------- stack a pyramid ---------- */
A.pyramid = (host, s, change) => {
  let rows = [];
  const stack = el('div', 'stack'), meter = el('p', 'count'), pool = el('div', 'tray');
  const bar = n => `<span class="cubes">${'<i></i>'.repeat(n)}</span>`;
  const zone = space(stack, v => { if (typeof v !== 'string' || v[0] !== 'r' || rows.length >= 12) return;
    if (s.help && rows.length && +v.slice(1) !== rows[rows.length - 1] + 2) { stack.classList.remove('shake'); void stack.offsetWidth; stack.classList.add('shake'); return; } /* every row down has 2 more */
    rows.push(+v.slice(1)); paint(); change(); });
  const paint = () => {
    const used = rows.reduce((a, b) => a + b, 0), last = rows[rows.length - 1];
    zone.innerHTML = rows.length ? rows.map(bar).join('') : '<p>Tap a row below. It becomes the top.</p>';
    zone.style.setProperty('--u', Math.min(40, Math.floor(1000 / Math.max(last || 1, 10)), Math.floor(280 / Math.max(rows.length, 6))) + 'px');
    meter.innerHTML = `Levels <b>${rows.length}</b> · Cubes <b class="${used > s.max ? 'over' : ''}">${used}</b> of ${s.max}` + gauge(used, s.max);
    pool.innerHTML = '';
    (last ? [last + 1, last + 2, last + 3] : [1, 2, 3]).forEach(n => { const b = piece(btn('chip row-piece', `${bar(n)}<small>${n}</small>`, () => {}), 'r' + n, v => zone.take(v)); b.dataset.v = 'r' + n; b.setAttribute('aria-label', 'row of ' + n); pool.append(b); });
    if (rows.length) pool.append(btn('tool', 'Take off', () => { rows.pop(); paint(); change(); }));
  };
  host.append(meter, stack, pool);
  paint();
  const ok = () => rows.every((v, i) => !i || v - rows[i - 1] === 2) && rows.reduce((a, b) => a + b, 0) <= s.max;
  return {
    get: () => (rows.length ? (ok() ? rows.length : -rows.length) : null),
    set: a => { const top = K.range(1, 2).find(t => range(0, a - 1).reduce((sum, i) => sum + t + 2 * i, 0) <= s.max) || 1; rows = a > 0 ? range(0, a - 1).map(i => top + 2 * i) : []; paint(); change(); },
    reveal: () => pool.classList.add('glow')
  };
};

/* ---------- pop balloons ---------- */
const SKIN = ['red', 'green', 'sky'].map(k => `url(assets/img/p-${k}.webp)`);
A.balloons = (host, s, change) => {
  let shots = [], best = 0;
  const sky = el('div', 'sky'), meter = el('p', 'count');
  const paint = () => {
    const left = s.boxes.map(b => new Set(b));
    shots.forEach(([b, x]) => [b - 1, b, b + 1].forEach(k => left[k] && left[k].delete(x)));
    sky.innerHTML = '';
    s.boxes.forEach((box, i) => {
      const bunch = el('div', 'bunch'), fired = shots.some(x => x[0] === i);
      box.forEach(x => {
        const gone = !left[i].has(x), takes = [i - 1, i, i + 1].filter(k => left[k] && left[k].has(x)).length;
        const b = btn('balloon' + (gone ? ' popped' : fired ? ' used' : ''), shapeSVG(x, 60) + (s.help && !gone && !fired ? `<small class="takes t${takes}">${takes}</small>` : ''), () => { shots.push([i, x]); paint(); change(); });
        b.style.backgroundImage = SKIN[i]; b.disabled = gone || fired; b.setAttribute('aria-label', `${gone ? 'popped ' : 'pop '}${x} in bunch ${i + 1}`);
        bunch.append(b);
      });
      bunch.append(el('b', null, `Bunch ${i + 1}${fired ? ' ✓' : ''}`));
      sky.append(bunch);
    });
    const now = Math.max(0, shootAll(s.boxes, shots)); if (shots.length === 3) best = Math.max(best, now);
    meter.innerHTML = `Pops <b>${shots.length}</b> of 3 · Removed <b>${now}</b>` + (best ? ` · Your best <b>${best}</b>` : '');
  };
  const again = btn('tool', 'Blow up again', () => { shots = []; paint(); change(); });
  host.append(sky, meter, again);
  paint();
  const find = (seq, used, goal) => {
    if (seq.length === 3) return shootAll(s.boxes, seq) === goal ? seq : null;
    for (let b = 0; b < 3; b++) if (!used.includes(b)) for (const x of s.boxes[b]) {
      const next = seq.concat([[b, x]]);
      if (shootAll(s.boxes, next) >= 0) { const f = find(next, used.concat(b), goal); if (f) return f; }
    }
    return null;
  };
  return {get: () => (shots.length < 3 ? null : shootAll(s.boxes, shots)), set: a => { shots = find([], [], a) || []; paint(); change(); }, reveal: () => sky.classList.add('glow')};
};

/* ---------- invent a path: the parrot shows the jumps ---------- */
A.make = (host, s, change) => {
  const row = el('div', 'pathrow'), slots = [], gaps = [];
  const paint = () => gaps.forEach((g, i) => { const x = slots[i].val, y = slots[i + 1].val; g.textContent = x == null || y == null ? '•••' : (y - x > 0 ? '+' : '') + (y - x); g.classList.toggle('seen', x != null && y != null); });
  range(0, 5).forEach(i => {
    if (i) { const g = el('span', 'arc'); gaps.push(g); row.append(g); }
    const b = slot(null, () => { paint(); change(); }); slots.push(b); row.append(b);
  });
  host.append(row, tray(range(1, 12)));
  paint();
  return {get: () => (slots.some(x => x.val == null) ? null : slots.map(x => x.val)), set: a => { a.forEach((v, i) => slots[i].put(v)); paint(); change(); }, reveal: () => {}};
};

/* ---------- simulations: play with it, tick the goals, then answer ---------- */
const svg = (w, h, body, cls) => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${body}</svg>`;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const light = (on, text) => `<span class="light${on ? ' on' : ''}"><i>${on ? '✓' : '✗'}</i>${text}</span>`;

/* big picture and controls on the left; goals and the question on the right. Goals stay ticked once reached. */
function playground(host, s, change, goals) {
  const wrap = el('div', 'play'), left = el('div', 'playleft'), side = el('div', 'playside');
  const stage = el('div', 'playstage'), read = el('div', 'readout'), controls = el('div', 'controls');
  const list = el('ul', 'goals', goals.map(t => `<li><i></i><span>${t}</span></li>`).join(''));
  const ans = slot(null, () => change(), 'answer');
  const line = el('div', 'sentence'); line.append(el('span', null, s.ask), ans);
  const bottom = el('div', 'split wait'); bottom.append(line, tray(s.tray, v => ans.take(v))); bottom.inert = true;
  left.append(stage, read, controls); side.append(list, bottom); wrap.append(left, side); host.append(wrap);
  const done = goals.map(() => false);
  const open = () => { bottom.inert = false; bottom.classList.remove('wait'); };
  const tick = i => {
    if (done[i]) return;
    done[i] = true; list.children[i].classList.add('on'); list.children[i].firstChild.textContent = '✓';
    if (done.every(Boolean)) open();
  };
  return {stage, read, controls, tick,
    api: {get: () => ans.val, set: a => { goals.forEach((_, i) => tick(i)); ans.put(a); change(); }, reveal: () => read.classList.add('glow')}};
}
/* a slider with big minus and plus buttons */
function dial(label, min, max, value, on) {
  const box = el('label', 'dial'), name = el('span', null, `${label} <b>${value}</b>`), r = el('input');
  Object.assign(r, {type: 'range', min, max, step: 1, value});
  r.setAttribute('aria-label', label);
  const put = v => { v = Math.max(min, Math.min(max, v)); r.value = v; name.lastElementChild.textContent = v; on(v); };
  r.addEventListener('input', () => put(+r.value));
  const less = btn('step', '−', e => { e.preventDefault(); put(+r.value - 1); }), more = btn('step', '+', e => { e.preventDefault(); put(+r.value + 1); });
  less.setAttribute('aria-label', 'less: ' + label); more.setAttribute('aria-label', 'more: ' + label);
  box.append(name, less, r, more); box.put = put;
  return box;
}

/* change the first jump and how much the jump grows; the path redraws at once */
A.frog = (host, s, change) => {
  const lab = playground(host, s, change, ['Make all 4 jumps the same size', 'Make the frog land on 17', 'Make the frog land on 25']);
  const X = v => 40 + v * 33;
  let first = 3, grow = 1;
  lab.stage.innerHTML = svg(1140, 320, `<line class="axis" x1="20" y1="260" x2="1120" y2="260"/>${range(0, 32).map(v => `<circle cx="${X(v)}" cy="260" r="4"/>${v % 2 ? '' : `<text x="${X(v)}" y="296">${v}</text>`}`).join('')}<g class="trails"></g>`, 'numline');
  const frog = el('div', 'frog', '<img src="assets/img/p-frog.webp" alt="">');
  lab.stage.append(frog);
  const path = () => range(1, 4).reduce((a, i) => a.concat(a[i - 1] + first + grow * (i - 1)), [1]);
  const sit = v => { frog.style.left = X(v) + 'px'; };
  let run = null;
  const draw = () => {
    if (run) run.cancel();
    const p = path();
    lab.stage.querySelector('.trails').innerHTML = range(0, 3).map(i => {
      const a = X(p[i]), b = X(p[i + 1]), jump = p[i + 1] - p[i], high = 30 + jump * 9;
      return `<path d="M${a} 256Q${(a + b) / 2} ${256 - high * 2} ${b} 256"/><text class="jump" x="${(a + b) / 2}" y="${246 - high}">+${jump}</text>`;
    }).join('') + `<circle class="end" cx="${X(p[4])}" cy="260" r="11"/>`;
    sit(p[4]);
    lab.read.innerHTML = p.map(v => `<b>${v}</b>`).join('<em>→</em>') + light(grow === 0, 'Same jump every time');
  };
  const moved = () => { draw(); const end = path()[4]; if (grow === 0) lab.tick(0); if (end === 17) lab.tick(1); if (end === 25) lab.tick(2); };
  const hop = btn('tool labgo', 'Watch it hop', () => {
    const p = path();
    if (!frog.animate || calm()) return;
    if (run) run.cancel();
    const frames = [];
    range(0, 3).forEach(i => range(0, 8).forEach(k => frames.push({left: X(p[i]) + (X(p[i + 1]) - X(p[i])) * k / 8 + 'px', transform: `translate(-50%,${-Math.sin(Math.PI * k / 8) * (30 + (p[i + 1] - p[i]) * 9)}px)`, offset: (i + k / 8) / 4})));
    run = frog.animate(frames, {duration: 2800, easing: 'linear'});
  });
  lab.controls.append(dial('First jump', 1, 3, first, v => { first = v; moved(); }), dial('Jump grows by', 0, 3, grow, v => { grow = v; moved(); }), hop);
  draw();
  return lab.api;
};

/* make the honeycomb wall bigger and light the diamonds hiding between the hexagons */
A.honeylab = (host, s, change) => {
  const lab = playground(host, s, change, ['Build a wall with 16 hexagons', 'Find a wall with 25 diamonds', 'Light every diamond in one wall']);
  const view = el('div', 'combview');
  let side = 2, lit = 0, down = false;
  const readout = () => {
    const d = (side - 1) ** 2;
    lab.read.innerHTML = `Side <b>${side}</b><em>·</em><b>${side} × ${side} = ${side * side}</b> hexagons<em>·</em><b>${lit}</b> of <b>${d}</b> diamonds lit` + (lit === d ? `<em>=</em><b>${side - 1} × ${side - 1}</b>` : '');
    if (side === 4) lab.tick(0);
    if (side === 6) lab.tick(1);
    if (lit === d) lab.tick(2);
  };
  const draw = n => { side = n; lit = 0; view.innerHTML = hexSVG(n, 30); readout(); };
  const glow = t => { if (!t || !t.classList || !t.classList.contains('dia') || t.classList.contains('lit')) return; t.classList.add('lit'); t.setAttribute('fill', '#f6a800'); lit++; readout(); };
  view.addEventListener('pointerdown', e => { down = true; glow(e.target); addEventListener('pointerup', () => { down = false; }, {once: true}); });
  view.addEventListener('pointermove', e => { if (down) glow(document.elementFromPoint(e.clientX, e.clientY)); });
  lab.stage.append(view);
  lab.controls.append(dial('Wall side', 2, 6, side, draw), btn('tool', 'Light them all', () => view.querySelectorAll('.dia').forEach(glow)));
  draw(side);
  return lab.api;
};

/* move through the circle pictures and watch which column is new */
A.circles = (host, s, change) => {
  const lab = playground(host, s, change, ['Go to picture 5', 'Find the picture with 16 circles', 'Go back to picture 1']);
  const view = el('div', 'ladderview');
  let far = false;
  const draw = n => {
    view.innerHTML = ladderSVG(n, 2, 100);
    berries(view, n + 1);
    lab.read.innerHTML = `Picture <b>${n}</b><em>·</em><b>${n + 1}</b> columns<em>×</em><b>2</b> rows<em>=</em><b>${2 * (n + 1)}</b> circles`;
    if (n === 5) lab.tick(0);
    if (2 * (n + 1) === 16) lab.tick(1);
    if (n > 1) far = true; else if (far) lab.tick(2);
  };
  lab.stage.append(view); lab.controls.append(dial('Picture', 1, 8, 2, draw));
  draw(2);
  return lab.api;
};

/* keep adding groups: each number comes one time more than the one before */
A.repeats = (host, s, change) => {
  const lab = playground(host, s, change, ['Start the pattern at 3', 'Add groups until you have 4', 'Tap the biggest group to count it']);
  const beads = el('div', 'beads');
  let first = 1, groups = 1, counted = 0;
  const draw = () => {
    beads.innerHTML = '';
    range(1, groups).forEach(g => {
      const n = first + g - 1, box = btn('beadgroup c' + (g % 3), range(1, g).map(() => `<i>${n}</i>`).join(''), () => { counted = g; if (g === groups && groups > 1) lab.tick(2); draw(); });
      box.setAttribute('aria-label', `group of ${n}`);
      beads.append(box);
    });
    lab.read.innerHTML = range(1, groups).map(g => `<b>${first + g - 1}</b> comes <b>${g}×</b>`).join('<em>·</em>') + (counted && counted <= groups ? light(true, `Counted ${counted}`) : '');
    if (first === 3) lab.tick(0);
    if (groups >= 4) lab.tick(1);
  };
  lab.stage.append(beads);
  lab.controls.append(dial('Start number', 1, 4, first, v => { first = v; counted = 0; draw(); }),
    btn('tool labgo', 'Add a group', () => { if (groups < 5) { groups++; counted = 0; draw(); } }),
    btn('tool', 'Start over', () => { groups = 1; counted = 0; draw(); }));
  draw();
  return lab.api;
};

/* two kinds of card take turns; split them to see that each kind has its own rule */
A.turns = (host, s, change) => {
  const lab = playground(host, s, change, ['Show 6 cards', 'Split the two kinds into two rows', 'Mix them back together']);
  const d = {start: 2, step: 3, a: '*', b: '&'}, view = el('div', 'turnview');
  let n = 3, split = false;
  const card = i => `<span class="turncard k${i % 2}">${E.symbols.term(d, i)}</span>`;
  const draw = () => {
    const all = range(0, n - 1);
    view.innerHTML = split ? [0, 1].map(k => `<div>${all.filter(i => i % 2 === k).map(card).join('')}</div>`).join('') : `<div>${all.map(card).join('')}</div>`;
    lab.read.innerHTML = split ? 'Each row has <b>its own</b> pattern' : 'Two kinds of card <b>take turns</b>';
  };
  const flip = btn('tool labgo', 'Split the kinds', () => {
    split = !split; flip.textContent = split ? 'Mix them' : 'Split the kinds';
    if (split) lab.tick(1); else if (n >= 4) lab.tick(2);
    draw();
  });
  lab.stage.append(view);
  lab.controls.append(dial('Cards', 3, 6, n, v => { n = v; if (n === 6) lab.tick(0); draw(); }), flip);
  draw();
  return lab.api;
};

/* every corner of the tile follows its own rule */
A.spots = (host, s, change) => {
  const lab = playground(host, s, change, ['Follow the top left corner', 'Follow the bottom right corner', 'Go to tile 4']);
  const d = {base: [3, 5, 6, 9], step: [2, 3, 1, 4]}, view = el('div', 'spotview');
  const NAME = ['Top left', 'Top right', 'Bottom left', 'Bottom right'];
  let tile = 1, spot = null;
  const draw = () => {
    view.innerHTML = '';
    const t = el('div', 'bigtile');
    E.tile.term(d, tile - 1).forEach((v, i) => {
      const b = btn('corner' + (spot === i ? ' on' : ''), String(v), () => { spot = i; if (i === 0) lab.tick(0); if (i === 3) lab.tick(1); draw(); });
      b.setAttribute('aria-label', NAME[i] + ' ' + v);
      t.append(b);
    });
    view.append(t);
    lab.read.innerHTML = spot == null ? 'Tap one corner to follow it' : `${NAME[spot]}:<em></em>` + range(0, tile - 1).map(k => `<b>${d.base[spot] + d.step[spot] * k}</b>`).join('<em>→</em>') + light(true, `adds ${d.step[spot]}`);
    if (tile >= 4) lab.tick(2);
  };
  lab.stage.append(view);
  lab.controls.append(dial('Tile number', 1, 5, tile, v => { tile = v; draw(); }));
  draw();
  return lab.api;
};

/* each new stair is one block taller than the last */
A.stairlab = (host, s, change) => {
  const lab = playground(host, s, change, ['Build 4 stairs', 'Pass 12 blocks', 'Tap the tallest stair to count it']);
  const view = el('div', 'stairbuild');
  let n = 2, counted = false;
  const draw = () => {
    view.innerHTML = '';
    range(1, n).forEach(h => {
      const b = btn('column' + (h === n && counted ? ' on' : ''), '<i></i>'.repeat(h), () => { if (h === n) { counted = true; lab.tick(2); draw(); } });
      b.setAttribute('aria-label', `stair ${h}, ${h} blocks`);
      view.append(b);
    });
    lab.read.innerHTML = range(1, n).map(h => `<b>${h}</b>`).join('<em>+</em>') + `<em>=</em><b>${n * (n + 1) / 2}</b> blocks` + (counted ? light(true, `Newest stair adds ${n}`) : '');
    if (n >= 4) lab.tick(0);
    if (n * (n + 1) / 2 > 12) lab.tick(1);
  };
  lab.stage.append(view);
  lab.controls.append(dial('Stairs', 1, 8, n, v => { n = v; counted = false; draw(); }));
  draw();
  return lab.api;
};

/* every row underneath holds two more cubes */
A.rowlab = (host, s, change) => {
  const lab = playground(host, s, change, ['Make 3 rows', 'Make the top row 2 cubes', 'Use more than 20 cubes']);
  const view = el('div', 'rowbuild');
  let top = 1, rows = 1;
  const draw = () => {
    const sizes = range(0, rows - 1).map(i => top + 2 * i), used = sizes.reduce((a, b) => a + b, 0);
    view.innerHTML = sizes.map((z, i) => `<div class="${i % 2 ? 'b' : 'a'}">${'<i></i>'.repeat(z)}</div>`).join('');
    lab.read.innerHTML = sizes.map(z => `<b>${z}</b>`).join('<em>+</em>') + `<em>=</em><b>${used}</b> cubes` + light(rows > 1, 'Each row has 2 more');
    if (rows >= 3) lab.tick(0);
    if (top === 2) lab.tick(1);
    if (used > 20) lab.tick(2);
  };
  lab.stage.append(view);
  lab.controls.append(dial('Top row', 1, 3, top, v => { top = v; draw(); }), dial('Rows', 1, 5, rows, v => { rows = v; draw(); }));
  draw();
  return lab.api;
};

/* one pop also takes the same shape from the bunch next door */
A.poplab = (host, s, change) => {
  const lab = playground(host, s, change, ['Pop a shape in the middle bunch', 'Make one pop remove 3 shapes', 'Blow them all up again']);
  const boxes = [['star', 'circle', 'diamond'], ['star', 'diamond', 'arrow'], ['star', 'rectangle', 'arrow']], view = el('div', 'sky');
  let left = null, last = 0, popped = 0;
  const reset = () => { left = boxes.map(b => new Set(b)); last = 0; draw(); };
  const draw = () => {
    view.innerHTML = '';
    boxes.forEach((box, i) => {
      const bunch = el('div', 'bunch');
      box.forEach(x => {
        const gone = !left[i].has(x);
        const b = btn('balloon' + (gone ? ' popped' : ''), shapeSVG(x, 60), () => {
          last = [i - 1, i, i + 1].filter(k => left[k] && left[k].delete(x)).length; popped += last;
          if (i === 1) lab.tick(0); if (last === 3) lab.tick(1); draw();
        });
        b.style.backgroundImage = SKIN[i]; b.disabled = gone; b.setAttribute('aria-label', `${gone ? 'popped ' : 'pop '}${x} in bunch ${i + 1}`);
        bunch.append(b);
      });
      bunch.append(el('b', null, `Bunch ${i + 1}`));
      view.append(bunch);
    });
    lab.read.innerHTML = last ? `That one pop removed <b>${last}</b>` : 'Tap any balloon';
  };
  lab.stage.append(view);
  lab.controls.append(btn('tool labgo', 'Blow up again', () => { if (popped) lab.tick(2); reset(); }));
  reset();
  return lab.api;
};

/* ---------- turn a solver's question into an activity ---------- */
const near = (answers, r, extra = [1, 2]) => {
  const set = new Set(answers);
  answers.forEach(a => extra.forEach(x => { if (a - x > 0) set.add(a - x); set.add(a + x); }));
  const wrong = r.shuf([...set].filter(v => !answers.includes(v))).slice(0, Math.max(3, 6 - new Set(answers).size));
  return [...new Set(answers), ...wrong].sort((a, b) => a - b);
};
function fromEngine(engine, d) {
  const r = rng(hash(engine + JSON.stringify(d))), right = E[engine].solve(d);
  if (engine === 'runs') return ['paint', {head: E.runs.head(d), window: d.window, target: d.target, stamps: range(E.runs.head(d).slice(-1)[0], d.target + 1), tray: near([right], r)}];
  if (engine === 'symbols') {
    const n = +right.match(/\d+/)[0], same = E.symbols.term(d, d.ask), other = same.includes(d.a) ? `${d.b}${n}${d.b}` : `${n}${d.a}${n + d.step}`;
    const alt = x => x.replace(/\d+/g, m => +m - d.step);
    return ['path', {seq: E.symbols.list(d).map(x => (x === '?' ? null : x)), tray: r.shuf([right, other, alt(right), alt(other)]), single: true}];
  }
  if (engine === 'bridge') return ['fix', {seq: d.seq, tray: near([right[1]], r, [1, 2, 4])}];
  if (engine === 'swap') return ['swap', d];
  if (engine === 'tile') return ['figure', {layout: 'tile', terms: range(0, d.ask - 1).map(n => E.tile.term(d, n)), shown: range(0, d.ask - 1).map(n => E.tile.grid(E.tile.term(d, n))), tray: near(right, r)}];
  if (engine === 'totem') return ['figure', {layout: 'totem', terms: range(0, d.ask - 1).map(n => E.totem.term(d, n)), shown: range(0, d.ask - 1).map(n => E.totem.draw(E.totem.term(d, n))), tray: near(right, r)}];
  if (engine === 'stairs') return ['stairs', {shown: 3, more: d.more, tray: near([right], r)}];
  if (engine === 'honey') return ['lock', {kind: 'honey', hex: d.hex}];
  if (engine === 'ladder') return ['lock', {kind: 'ladder', rows: d.rows, term: d.term}];
  if (engine === 'pyramid') return ['pyramid', d];
  return ['balloons', d];
}

W.ACT = {A, fromEngine, unpick};
})(window);
