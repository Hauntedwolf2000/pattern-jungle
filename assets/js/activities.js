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
function piece(tile, value) {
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
const tray = values => { const t = el('div', 'tray'); values.forEach(v => { const b = piece(btn('chip', face(v), () => {}), v); b.dataset.v = v; b.setAttribute('aria-label', String(v)); t.append(b); }); return t; };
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
    row.cells.push(cell); row.append(cell);
  });
  host.append(row, tray(s.tray));
  return {
    get: () => (blanks.some(b => b.val == null) ? null : (s.single ? blanks[0].val : blanks.map(b => b.val))),
    set: a => { [].concat(a).forEach((v, i) => blanks[i] && blanks[i].put(v)); change(); },
    reveal: () => arcs.forEach(a => a.show())
  };
};

/* ---------- one stone is wrong ---------- */
A.fix = (host, s, change) => {
  const row = el('div', 'pathrow'), stones = [], arcs = [];
  let fixed = null;
  const val = i => (fixed && fixed[0] === i ? fixed[1] : s.seq[i]);
  const paint = () => {
    stones.forEach((b, i) => { b.textContent = val(i); b.classList.toggle('moved', !!fixed && fixed[0] === i); });
    arcs.forEach(a => { a.textContent = '•••'; a.classList.remove('seen'); });
  };
  s.seq.forEach((v, i) => {
    if (i) { const a = arc(() => val(i - 1), () => val(i)); arcs.push(a); row.append(a); }
    const b = space(btn('stone', v, () => { if (!picked && fixed && fixed[0] === i) { fixed = null; paint(); change(); } }), n => { fixed = n === s.seq[i] ? null : [i, n]; paint(); change(); });
    b.dataset.i = i; stones.push(b); row.append(b);
  });
  host.append(row, tray(s.tray));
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

/* ---------- build a tile or totem ---------- */
A.figure = (host, s, change) => {
  const row = el('div', 'figrow');
  s.shown.forEach(h => row.append(el('span', 'fig', h)));
  const box = el('span', 'fig build ' + s.layout);
  const slots = range(0, s.layout === 'tile' ? 3 : 2).map(i => slot(null, () => change(), 'part ' + (i + 1)));
  box.append(...slots); row.append(box);
  host.append(row, tray(s.tray));
  return {get: () => (slots.some(x => x.val == null) ? null : slots.map(x => x.val)), set: a => { a.forEach((v, i) => slots[i].put(v)); change(); }, reveal: () => slots[0].classList.add('glow')};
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
  const paint = c => { if (stamp == null || c.classList.contains('fixed')) return; c.lastChild.textContent = stamp; c.classList.add('inked'); };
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
  s.stamps.forEach(v => { const b = btn('stampkey', v, () => { stamp = v; [...stamps.querySelectorAll('.stampkey')].forEach(x => x.classList.toggle('on', x === b)); }); stamps.append(b); });
  const ans = slot(null, () => change(), 'answer');
  const line = el('div', 'sentence'); line.append(el('span', null, `${s.target} comes`), ans, el('span', null, 'times'));
  const bottom = el('div', 'split'); bottom.append(line, tray(s.tray));
  host.append(grid, stamps, bottom);
  return {get: () => ans.val, set: a => { ans.put(a); change(); }, reveal: () => cells.slice(s.head.length).forEach(c => c.classList.add('glow'))};
};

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
    count.innerHTML = `Stair <b>${n}</b> has <b>${n * (n + 1) / 2}</b> blocks`;
    more.innerHTML = '';
    if (n < 9) [n, n + 1, n + 2].forEach(h2 => { const b = piece(btn('chip column', tower(h2), () => {}), 'c' + h2); b.dataset.v = 'c' + h2; b.setAttribute('aria-label', h2 + ' blocks tall'); more.append(b); });
  };
  const ans = slot(null, () => change(), 'answer');
  const line = el('div', 'sentence'); line.append(el('span', null, 'First stair with more than ' + s.more + ':'), ans);
  const bottom = el('div', 'split'); bottom.append(line, tray(s.tray));
  host.append(view, count, more, bottom);
  paint();
  return {get: () => ans.val, set: a => { ans.put(a); change(); }, reveal: () => more.classList.add('glow')};
};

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
  const clue = el('div', 'clue'), dial = lock(null, change);
  let n = 0;
  const count = el('p', 'count');
  if (s.kind === 'honey') {
    clue.innerHTML = [2, 3, 4].map(k => `<figure>${hexSVG(k, 32)}<figcaption>side ${k}</figcaption></figure>`).join('');
    const light = t => { if (!t || !t.classList || !t.classList.contains('dia') || t.classList.contains('lit')) return; t.classList.add('lit'); t.setAttribute('fill', '#e0b25a'); count.innerHTML = `Lit <b>${++n}</b>`; };
    let down = false;
    clue.addEventListener('pointerdown', e => { down = true; light(e.target); addEventListener('pointerup', () => { down = false; }, {once: true}); });
    clue.addEventListener('pointermove', e => { if (down) light(document.elementFromPoint(e.clientX, e.clientY)); });
    count.textContent = 'Slide over the diamonds to light them';
  } else {
    clue.innerHTML = [1, 2, 3].map(k => `<figure>${ladderSVG(k, s.rows, 84)}<figcaption>picture ${k}</figcaption></figure>`).join('');
    count.textContent = 'What does each new picture add?';
  }
  host.append(clue, count, dial);
  return {get: dial.get, set: a => { dial.set(a); change(); }, reveal: () => clue.classList.add('glow')};
};

/* ---------- stack a pyramid ---------- */
A.pyramid = (host, s, change) => {
  let rows = [];
  const stack = el('div', 'stack'), meter = el('p', 'count'), pool = el('div', 'tray');
  const bar = n => `<span class="cubes">${'<i></i>'.repeat(n)}</span>`;
  const zone = space(stack, v => { if (typeof v !== 'string' || v[0] !== 'r' || rows.length >= 12) return; rows.push(+v.slice(1)); paint(); change(); });
  const paint = () => {
    const used = rows.reduce((a, b) => a + b, 0), last = rows[rows.length - 1];
    zone.innerHTML = rows.length ? rows.map(bar).join('') : '<p>Drag the top row here first</p>';
    zone.style.setProperty('--u', Math.min(40, Math.floor(1000 / Math.max(last || 1, 10)), Math.floor(280 / Math.max(rows.length, 6))) + 'px');
    meter.innerHTML = `Levels <b>${rows.length}</b> · Cubes <b class="${used > s.max ? 'over' : ''}">${used}</b> of ${s.max}`;
    pool.innerHTML = '';
    (last ? [last + 1, last + 2, last + 3] : [1, 2, 3]).forEach(n => { const b = piece(btn('chip row-piece', bar(n), () => {}), 'r' + n); b.dataset.v = 'r' + n; b.setAttribute('aria-label', 'row of ' + n); pool.append(b); });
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
const HUE = ['#c97b63', '#8aa877', '#7d9fc0'];
A.balloons = (host, s, change) => {
  let shots = [];
  const sky = el('div', 'sky'), meter = el('p', 'count');
  const paint = () => {
    const left = s.boxes.map(b => new Set(b));
    shots.forEach(([b, x]) => [b - 1, b, b + 1].forEach(k => left[k] && left[k].delete(x)));
    sky.innerHTML = '';
    s.boxes.forEach((box, i) => {
      const bunch = el('div', 'bunch'), fired = shots.some(x => x[0] === i);
      box.forEach(x => {
        const gone = !left[i].has(x);
        const b = btn('balloon' + (gone ? ' popped' : ''), shapeSVG(x, 60), () => { shots.push([i, x]); paint(); change(); });
        b.style.background = HUE[i]; b.disabled = gone || fired; b.setAttribute('aria-label', `${gone ? 'popped ' : 'pop '}${x} in bunch ${i + 1}`);
        bunch.append(b);
      });
      bunch.append(el('b', null, `Bunch ${i + 1}${fired ? ' ✓' : ''}`));
      sky.append(bunch);
    });
    meter.innerHTML = `Pops <b>${shots.length}</b> of 3 · Removed <b>${Math.max(0, shootAll(s.boxes, shots))}</b>`;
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

/* ---------- simulations: run the experiment first, then answer ---------- */
function experiment(host, s, change, scene) {
  const meter = el('p', 'count'), ans = slot(null, () => change(), 'answer');
  const line = el('div', 'sentence'); line.append(el('span', null, s.ask), ans);
  const bottom = el('div', 'split wait'); bottom.append(line, tray(s.tray)); bottom.inert = true;
  host.append(scene, meter, bottom);
  return {meter, ready: () => { bottom.inert = false; bottom.classList.remove('wait'); },
    api: {get: () => ans.val, set: a => { bottom.inert = false; bottom.classList.remove('wait'); ans.put(a); change(); }, reveal: () => meter.classList.add('glow')}};
}
const svg = (w, h, body, cls) => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${body}</svg>`;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* a frog hops along a number line; every hop is longer than the last */
A.frog = (host, s, change) => {
  const X = v => 60 + v * 56, scene = el('div', 'pond');
  scene.innerHTML = svg(1540, 250, `<line x1="30" y1="200" x2="1510" y2="200"/>${range(0, 26).map(v => `<text x="${X(v)}" y="236">${v}</text><circle cx="${X(v)}" cy="200" r="5"/>`).join('')}<g class="trails"></g>`, 'numline');
  const frog = el('div', 'frog', '<svg viewBox="0 0 90 70" aria-hidden="true"><ellipse cx="45" cy="44" rx="34" ry="24"/><circle cx="28" cy="20" r="13"/><circle cx="62" cy="20" r="13"/><circle class="eye" cx="28" cy="19" r="5"/><circle class="eye" cx="62" cy="19" r="5"/><path d="M30 48q15 12 30 0"/></svg>');
  const go = btn('tool labgo', 'Hop', () => hop());
  scene.append(frog, go);
  const lab = experiment(host, s, change, scene);
  let n = 0;
  const sit = v => { frog.style.left = X(v) + 'px'; };
  sit(s.lands[0]);
  lab.meter.textContent = 'Tap Hop and watch how far the frog jumps';
  const hop = () => {
    if (n >= s.lands.length - 1) return;
    const a = X(s.lands[n]), b = X(s.lands[n + 1]), jump = s.lands[n + 1] - s.lands[n], high = 40 + jump * 14;
    $trail(a, b, high, jump); n++; sit(s.lands[n]);
    if (frog.animate && !calm()) frog.animate(range(0, 12).map(i => ({left: a + (b - a) * i / 12 + 'px', transform: `translate(-50%,${-Math.sin(Math.PI * i / 12) * high}px)`})), {duration: 600, easing: 'linear'});
    lab.meter.innerHTML = `Hop <b>${n}</b> jumped <b>+${jump}</b> and landed on <b>${s.lands[n]}</b>`;
    if (n === s.lands.length - 1) { go.hidden = true; lab.ready(); }
  };
  const $trail = (a, b, high, jump) => scene.querySelector('.trails').insertAdjacentHTML('beforeend', `<path d="M${a} 196Q${(a + b) / 2} ${196 - high * 1.7} ${b} 196"/><text class="jump" x="${(a + b) / 2}" y="${186 - high * .85}">+${jump}</text>`);
  return lab.api;
};

/* each new border of tiles makes the next square */
A.garden = (host, s, change) => {
  const scene = el('div', 'garden'), grid = el('div', 'plot'), log = el('div', 'log');
  let side = 0;
  const go = btn('tool labgo', 'Plant a new border', () => plant());
  scene.append(grid, log, go);
  const lab = experiment(host, s, change, scene);
  const plant = () => {
    if (side >= s.upto) return;
    side++;
    grid.style.gridTemplateColumns = `repeat(${side},56px)`;
    grid.innerHTML = range(0, side * side - 1).map(i => { const layer = Math.max(Math.floor(i / side), i % side); return `<i class="l${layer % 2}${layer === side - 1 ? ' new' : ''}" style="animation-delay:${(Math.floor(i / side) + i % side) * 40}ms"></i>`; }).join('');
    const added = 2 * side - 1;
    log.insertAdjacentHTML('beforeend', `<span>side <b>${side}</b>: <b>${side * side}</b> tile${side > 1 ? 's' : ''}</span>`);
    lab.meter.innerHTML = `New tiles this time: <b>${added}</b>`;
    if (side === s.upto) { go.hidden = true; lab.ready(); }
  };
  plant();
  return lab.api;
};

/* every pair of friends holds one rope */
A.ropes = (host, s, change) => {
  const scene = el('div', 'ropes'), ring = el('div', 'ring'), log = el('div', 'log');
  const spot = i => { const a = -Math.PI / 2 + Math.PI * 2 * i / s.upto; return {x: 260 + 190 * Math.cos(a), y: 180 + 140 * Math.sin(a)}; };
  ring.innerHTML = svg(520, 360, '', 'lines');
  const lines = ring.firstChild, friends = [], tied = new Set();
  let first = null, count = 2;
  const full = () => tied.size === count * (count - 1) / 2;
  const go = btn('tool labgo', 'Bring one more friend', () => { join(count++); go.hidden = true; lab.meter.textContent = 'Tie the new friend to everyone'; });
  scene.append(ring, log, go);
  const lab = experiment(host, s, change, scene);
  const tap = i => {
    if (first == null || first === i) { first = first === i ? null : i; friends.forEach((f, k) => f.classList.toggle('on', k === first)); return; }
    const key = [first, i].sort().join('-'), p = spot(first), q = spot(i);
    friends[first].classList.remove('on'); first = null;
    if (tied.has(key)) return;
    tied.add(key);
    lines.insertAdjacentHTML('beforeend', `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>`);
    lab.meter.innerHTML = `Ropes <b>${tied.size}</b>`;
    if (!full()) return;
    log.insertAdjacentHTML('beforeend', `<span><b>${count}</b> friends: <b>${tied.size}</b> rope${tied.size > 1 ? 's' : ''}</span>`);
    if (count < s.upto) go.hidden = false; else lab.ready();
  };
  const join = i => { const p = spot(i), f = btn('friend', String.fromCharCode(65 + i), () => tap(i)); f.style.left = p.x + 'px'; f.style.top = p.y + 'px'; f.setAttribute('aria-label', 'friend ' + String.fromCharCode(65 + i)); friends.push(f); ring.append(f); };
  join(0); join(1); go.hidden = true;
  lab.meter.textContent = 'Tap one friend, then another, to tie a rope';
  return lab.api;
};

/* every side of a snowflake turns into four smaller sides */
A.snow = (host, s, change) => {
  const scene = el('div', 'snow'), view = el('div', 'flake'), log = el('div', 'log');
  const third = ([a, b]) => { const dx = (b[0] - a[0]) / 3, dy = (b[1] - a[1]) / 3, p = [a[0] + dx, a[1] + dy], q = [a[0] + 2 * dx, a[1] + 2 * dy];
    const tip = [p[0] + dx / 2 + dy * Math.sqrt(3) / 2, p[1] + dy / 2 - dx * Math.sqrt(3) / 2];
    return [[a, p], [p, tip], [tip, q], [q, b]]; };
  const corners = [[180, 10], [310, 235], [50, 235]];
  let sides = corners.map((c, i) => [c, corners[(i + 1) % 3]]), level = 0;
  const draw = () => {
    view.innerHTML = svg(360, 320, `<polygon points="${sides.map(e => e[0].join(',')).join(' ')}"/>`, 'koch');
    log.insertAdjacentHTML('beforeend', `<span>${level ? 'grow ' + level : 'start'}: <b>${sides.length}</b> sides</span>`);
  };
  const go = btn('tool labgo', 'Grow', () => {
    if (level >= s.upto) return;
    level++; sides = sides.flatMap(third); draw();
    if (view.firstChild.animate && !calm()) view.firstChild.animate([{transform: 'scale(.85)'}, {transform: 'scale(1)'}], {duration: 350, easing: 'ease-out'});
    lab.meter.innerHTML = 'Look at one side. It became <b>4</b> small sides';
    if (level === s.upto) { go.hidden = true; lab.ready(); }
  });
  scene.append(view, log, go);
  const lab = experiment(host, s, change, scene);
  draw();
  lab.meter.textContent = 'Tap Grow and count what happens to the sides';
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
  if (engine === 'tile') return ['figure', {layout: 'tile', shown: range(0, d.ask - 1).map(n => E.tile.grid(E.tile.term(d, n))), tray: near(right, r)}];
  if (engine === 'totem') return ['figure', {layout: 'totem', shown: range(0, d.ask - 1).map(n => E.totem.draw(E.totem.term(d, n))), tray: near(right, r)}];
  if (engine === 'stairs') return ['stairs', {shown: 3, more: d.more, tray: near([right], r)}];
  if (engine === 'honey') return ['lock', {kind: 'honey', hex: d.hex}];
  if (engine === 'ladder') return ['lock', {kind: 'ladder', rows: d.rows}];
  if (engine === 'pyramid') return ['pyramid', d];
  return ['balloons', d];
}

W.ACT = {A, fromEngine, unpick};
})(window);
