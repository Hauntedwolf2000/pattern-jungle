/* Shell, guided screen flow, scoring, lock after submit, voice, saving and reporting. No eval, no network (CT-1106, CT-1304). */
(function () {
'use strict';
const C = window.CONTENT, E = window.ENGINES, K = window.KIT, LMS = window.LMS, {A, fromEngine, unpick} = window.ACT;
const {el, btn, rng, hash, range} = K;
const $ = (s, r = document) => r.querySelector(s);
const ORDER = ['Ci', 'C1', 'C2', 'Cc', 'ASMT'];
const CREDIT = [1, .7, .1], TRIES = 3;
const BANDS = [[85, 'Gold'], [60, 'Silver'], [0, 'Bronze']];
const REVIEW = /[?&]review=1/.test(location.search) && /^(file:|http:\/\/(localhost|127\.0\.0\.1))/.test(location.href);
const KEY = `pattern-jungle6-v7-${C.ilm}-${LMS.learner.id || 'local'}${REVIEW ? '-review' : ''}`;
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'a-' + Date.now().toString(36) + Math.random().toString(36).slice(2));
const plain = h => String(h).replace(/<br>/g, ' ').replace(/<[^>]+>/g, '');

/* ---------- state (CT-1203) ---------- */
const fresh = () => ({seed: LMS.learner.id ? hash(LMS.learner.id) : Math.floor(Math.random() * 1e9), voice: true, xp: 0, won: {}, perch: 0, classes: {}, shown: {}, charms: {}, heard: {}});
let S = fresh();
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* start fresh */ }
let cls = null; /* current class id, or null for the map */
const cs = () => S.classes[cls];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage blocked */ } if (cls) LMS.saveProgress(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
addEventListener('pagehide', () => save());

/* ---------- stage ---------- */
const stage = $('#stage');
function fit() {
  const k = Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.style.transform = `translate(${(innerWidth - 1920 * k) / 2}px,${(innerHeight - 1080 * k) / 2}px) scale(${k})`;
  stage.dataset.k = k;
  $('#rotate').hidden = !(innerHeight > innerWidth);
}
addEventListener('resize', fit);
/* ---------- background music: one quiet loop, quieter still while the voice speaks ---------- */
const bgm = new Audio('assets/audio/bgm.wav'); bgm.loop = true;
const duck = on => { bgm.volume = on ? .06 : .22; };
const music = () => { if (touched && S.voice && !document.hidden) { if (bgm.paused) bgm.play().catch(() => {}); } else bgm.pause(); };
duck(false);
document.addEventListener('visibilitychange', music);
/* ---------- voice: a recording if one is listed, otherwise the device voice (CT-1111) ---------- */
let touched = false, lines = [], player = null, VO = null;
const TTS = 'speechSynthesis' in window;
const pickVoice = () => { const v = speechSynthesis.getVoices(); VO = v.find(x => /en[-_]IN/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || null; };
if (TTS) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function hush() { if (TTS) speechSynthesis.cancel(); if (player) { player.onended = null; player.pause(); player = null; } duck(false); }
function speakNow(i = 0) {
  if (i === 0) hush();
  const l = lines[i];
  if (!touched || !S.voice || !l) return duck(false);
  duck(true);
  if (C.AUDIO_FILES.includes(l.id) && !l.broken) {
    player = new Audio(`assets/audio/${l.id}.mp3`); player.onended = () => speakNow(i + 1);
    player.onerror = () => { if (lines[i] === l) { l.broken = true; player = null; speakNow(i); } }; /* no clip: the device voice reads the line */
    player.play().catch(() => {}); return;
  }
  if (!TTS) return duck(false);
  const u = new SpeechSynthesisUtterance(l.text);
  if (VO) { u.voice = VO; u.lang = VO.lang; } else u.lang = 'en-IN';
  u.rate = .95; u.onend = () => { if (lines[i] === l) speakNow(i + 1); };
  u.onerror = () => { if (lines[i] === l) duck(false); };
  speechSynthesis.speak(u);
}
/* speak(id, text, id, text, ...) reads the lines in order; browsers stay silent until the first tap */
const speak = (...pairs) => { lines = []; for (let i = 0; i < pairs.length; i += 2) lines.push({id: pairs[i], text: plain(pairs[i + 1])}); speakNow(); };
/* A screen is read aloud once while a bar fills; its main button stays locked until the bar is full.
   With sound off, or no device voice, the bar still runs for the reading time. */
const PACE = 1;
let voDone = true, voTimer = 0;
function stopNarration() { clearInterval(voTimer); voDone = true; }
function narrate(key, ...pairs) {
  stopNarration();
  speak(...pairs);
  if (S.heard[key]) return;
  voDone = false;
  const old = $('.vobar', board()); if (old) old.remove();
  const words = lines.map(l => l.text).join(' ').split(/\s+/).length;
  const need = (words * 380 + 500 * lines.length) * PACE, started = Date.now();
  const bar = el('div', 'vobar', '<span>Listen</span><i><b></b></i>');
  bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', 'voice over');
  board().append(bar);
  voTimer = setInterval(() => {
    const t = Date.now() - started;
    const on = touched && S.voice, clip = on && player, length = clip && isFinite(player.duration) ? player.duration * 1000 : 0;
    const talking = on && (clip ? !player.paused && !player.ended : TTS && (speechSynthesis.speaking || speechSynthesis.pending));
    if (length) { /* a recorded clip: the bar follows the recording itself */
      $('b', bar).style.width = 100 * player.currentTime * 1000 / length + '%';
      if (talking && t < length * 2 + 3000) return;
    }
    /* hold near the end while the voice is still talking, but never for ever */
    const done = t >= need * 2 + 3000 || (t >= need && !talking) || (length && player.ended) || (t > 1500 && on && TTS && !talking && t >= need * .6);
    $('b', bar).style.width = (done ? 100 : Math.min(95, 100 * t / need)) + '%';
    if (done) { clearInterval(voTimer); voDone = true; S.heard[key] = 1; save(); bar.classList.add('full'); $('span', bar).textContent = 'Your turn'; sync(); }
  }, 100);
}
const firstTouch = () => { if (!touched) { touched = true; setTimeout(speakNow, 0); } };
addEventListener('pointerdown', firstTouch, true); addEventListener('keydown', firstTouch, true);
/* touch screens only allow sound once the finger lifts */
addEventListener('pointerup', music, true); addEventListener('keydown', music, true);

/* ---------- the hand shows the drag gesture once per kind (never the answer) ---------- */
const hand = $('#hand');
function showDrag(kind) {
  if (S.shown[kind]) return;
  const from = $('#board .piece'), to = $('#board .drop:not(.piece)') || $('#board .drop');
  if (!from || !to || !hand.animate || from.closest('[inert]')) return;
  S.shown[kind] = 1;
  const at = node => { const r = node.getBoundingClientRect(), s = stage.getBoundingClientRect(), k = +stage.dataset.k; return {left: (r.left - s.left + r.width / 2) / k + 'px', top: (r.top - s.top + r.height / 2) / k + 'px'}; };
  hand.removeAttribute('hidden');
  const run = hand.animate([at(from), at(to)], {duration: 1400, iterations: 2, easing: 'ease-in-out'});
  run.onfinish = run.oncancel = () => hand.setAttribute('hidden', '');
  addEventListener('pointerdown', () => run.cancel(), {once: true});
}

/* ---------- XP: paid once per activity, fewer for later tries ---------- */
const XP = [10, 7, 5];
const emblem = (key, cls = 'coin') => `<img class="${cls}" src="assets/img/${key ? 'charm-' + key : 'coin'}.webp" alt="">`;
const conceptNow = () => (cls && !cs().done ? (screens()[cs().i] || {}).concept : null);
function award(id, points, then) {
  const key = `${cls}-${id}`;
  if (S.won[key]) return then();
  S.won[key] = points; S.xp += points;
  /* the charm is won with the last screen of its idea */
  const here = screens()[cs().i], idea = here && here.concept;
  let charm = null;
  if (idea && cls !== 'ASMT' && !S.charms[idea] && !screens().slice(cs().i + 1).some(x => x.concept === idea)) { S.charms[idea] = 1; charm = C.CONCEPTS[idea].charm; }
  save();
  /* the screen holds still until the coins have landed */
  let moved = false;
  const next = () => { if (moved) return; moved = true; $('#app').inert = false; then(); };
  $('#app').inert = true; unpick(); hand.setAttribute('hidden', '');
  celebrate(points, next, idea, charm);
  setTimeout(next, 2600); /* in case the browser pauses the animation */
}
/* "+10 XP" pops in the middle, then spinning coins burst out and arc into the counter, which counts up as they land */
function celebrate(points, done, idea, charm) {
  const count = v => { const n = $('#top .xp b'); if (n) n.textContent = v; };
  const pill = $('#top .xp');
  if (!pill || !stage.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { count(S.xp); setTimeout(done, 300); return; }
  const r = pill.querySelector('.coin').getBoundingClientRect(), s = stage.getBoundingClientRect(), k = +stage.dataset.k;
  const dx = (r.left - s.left + r.width / 2) / k - 960, dy = (r.top - s.top + r.height / 2) / k - 540;
  const at = (x, y, z) => `translate(-50%,-50%) translate(${x}px,${y}px) scale(${z})`;
  const before = S.xp - points; count(before);
  const chip = el('div', 'xpfly', `${emblem(idea)}<b>+${points} XP${charm ? '<small>' + charm + ' won!</small>' : ''}</b>`);
  chip.setAttribute('aria-hidden', 'true'); stage.append(chip);
  chip.animate([{transform: at(0, 0, .3), opacity: 0}, {transform: at(0, 0, 1.15), opacity: 1, offset: .25}, {transform: at(0, 0, 1), opacity: 1, offset: .75}, {transform: at(0, -60, .9), opacity: 0}],
    {duration: 1200, easing: 'ease-out', fill: 'forwards'}).onfinish = () => chip.remove();
  const n = Math.min(12, points + 2);
  let landed = 0;
  for (let i = 0; i < n; i++) {
    const c = el('div', 'flycoin', emblem(idea)); c.setAttribute('aria-hidden', 'true'); stage.append(c);
    const angle = Math.PI * 2 * i / n, bx = Math.cos(angle) * (170 + 60 * (i % 3)), by = Math.sin(angle) * (120 + 40 * (i % 3));
    $('img', c).animate([{transform: 'scaleX(1)'}, {transform: 'scaleX(.15)'}, {transform: 'scaleX(1)'}], {duration: 420, iterations: Infinity, delay: -i * 60});
    c.animate([{transform: at(0, 0, .2), opacity: 0}, {transform: at(bx, by, 1), opacity: 1, offset: .3}, {transform: at(bx * 1.05, by + 50, 1), opacity: 1, offset: .45},
      {transform: at((bx + dx) / 2 + 120, (by + dy) / 2 - 60, .9), opacity: 1, offset: .72}, {transform: at(dx, dy, .5), opacity: 1}],
      {duration: 1100, delay: 100 + i * 55, easing: 'ease-in-out', fill: 'both'}).onfinish = () => {
      c.remove(); landed++;
      count(before + Math.round(points * landed / n));
      const now = $('#top .xp .coin');
      if (now) now.animate([{transform: 'scale(1)'}, {transform: 'scale(1.45)'}, {transform: 'scale(1)'}], {duration: 180});
      if (landed === n) setTimeout(done, 250);
    };
  }
}

/* ---------- header: title | hint, sound, restart | logo ---------- */
const ICON = {
  voice: '<path d="M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6"/>',
  mute: '<path d="M4 9h4l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6"/>',
  help: '<path d="M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 18h.01"/><circle cx="12" cy="12" r="10"/>',
  restart: '<path d="M5 12a7 7 0 1 0 2-5M7 2v5h5"/>'
};
const icon = (name, label, fn) => { const b = btn('ib ' + name, `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`, fn); b.setAttribute('aria-label', label); b.title = label; return b; };
function header(title, sub) {
  const h = $('#top'); h.innerHTML = '';
  const bar = el('div', 'bar');
  bar.append(el('div', 'nm', `${title}<small>${sub}</small>`), el('span', 'sp'), el('span', 'xp', `${emblem(conceptNow())}<b>${S.xp}</b> XP`));
  if (cls && !cs().done) bar.append(icon('help', 'Hint', hint));
  bar.append(icon(S.voice ? 'voice' : 'mute', S.voice ? 'Sound on' : 'Sound off', () => { S.voice = !S.voice; save(); S.voice ? speakNow() : hush(); const p = $('.says', board()); if (p) p.hidden = S.voice && (TTS || C.AUDIO_FILES.length > 0); music(); header(title, sub); }));
  bar.append(icon('restart', 'Restart course', restart));
  h.append(bar);
  h.insertAdjacentHTML('beforeend', '<div class="logobox"><img class="logo" src="assets/img/ulipsu-logo.svg" alt="Ulipsu"></div>');
}

/* ---------- footer: Back | hint or progress | main button ---------- */
const board = () => $('#board'), panel = () => $('#panel'), foot = () => $('#foot');
let nudge = '', act = null, hints = 0, gate = null, wrong = null;
const sync = () => { if (gate) gate(); };
const GLYPH = {Back: 'M19 12H5M11 6l-6 6 6 6', Next: 'M5 12h14M13 6l6 6-6 6', Check: 'M4 13l5 5L20 7', Submit: 'M3 11l18-8-8 18-2-8z', Finish: 'M6 21V4h12l-3 4 3 4H6'};
const face = label => (GLYPH[label] ? `<svg class="gl" viewBox="0 0 24 24" aria-hidden="true"><path d="${GLYPH[label]}"/></svg>` : '') + `<span>${label}</span>`;
/* using the activity puts the progress bar back */
let walk = null;
const unmark = () => { document.querySelectorAll('.next-step').forEach(n => n.classList.remove('next-step')); if (walk) { walk.cancel(); walk = null; } };
const closeHint = () => { panel().classList.remove('showhow'); unmark(); clearNote(); };
for (const type of ['pointerdown', 'keydown']) $('#board').addEventListener(type, () => closeHint(), true);
function frame(mode) {
  hush(); stopNarration(); lines = []; wrong = null; unpick(); hand.setAttribute('hidden', '');
  $('#app').dataset.mode = mode || 'play';
  for (const n of [board(), panel(), foot()]) { n.innerHTML = ''; n.className = n.id; }
  nudge = ''; act = null; hints = 0; gate = null;
}
function footer(back, label, fn, ready) {
  const f = foot(); f.innerHTML = ''; gate = null;
  if (back) f.append(btn('ghost', face('Back'), back));
  f.append(el('span', 'sp'));
  if (!label) return;
  const main = btn('primary', face(label), fn); f.append(main);
  gate = () => { main.disabled = !voDone || (ready ? !ready() : false); }; gate();
}
/* where am I: one numbered dot per screen of this stop */
function progress() {
  const list = screens(), i = cs().i;
  panel().prepend(el('div', 'progress', `<p><b>${list[i].title}</b><small>Step ${i + 1} of ${list.length}</small></p><ol>${list.map((x, k) => `<li class="${k < i ? 'done' : k === i ? 'now' : ''}${x.concept && cls === 'ASMT' ? ' charm' : ''}"${k === i ? ' aria-current="step"' : ''}>${x.concept && cls === 'ASMT' ? emblem(x.concept, '') : k + 1}</li>`).join('')}</ol>`));
}
/* What should the learner do now? Returns the words, what to light up, and where the hand travels from. */
function nextStep() {
  const b = s => $(s, board()), all = s => [...board().querySelectorAll(s)];
  const main = $('.primary', foot()), label = main ? main.textContent : '';
  const work = b('.work'), kind = work ? work.className.match(/k-(\w+)/)[1] : '';
  const tray = b('.work .tray'), blank = b('.work .stone.blank');
  const go = {say: `Now tap ${label}.`, at: [main]};
  if (work && work.inert) return go;
  if (kind === 'pyramid') {
    if (!b('.stack .cubes')) return {say: 'Tap a small row. It becomes the top of your pyramid.', at: [tray, b('.stack')], from: tray, to: b('.stack')};
    return {say: `Add rows with 2 more cubes each time. Stop before the bar is full, then tap ${label}.`, at: [tray, main], from: tray, to: b('.stack')};
  }
  if (work && main && !main.disabled) {
    if (wrong != null && JSON.stringify(act.get()) === wrong) return {say: `Change your answer, then tap ${label} again.`, at: [b('.work .pathrow') || work]};
    return {say: `Happy with your answer? Tap ${label}.`, at: [main]};
  }
  if (b('.charms')) { const c = b('.charmcard:not(.seen)'); return c ? {say: 'Tap a charm you have not opened yet.', at: [c], to: c} : go; }
  if (b('.teach')) { const t = b('.tapme'); if (t) return {say: t.getAttribute('aria-label') + '.', at: [t], to: t}; if (b('.target')) return {say: 'Listen first.', at: [b('.vobar')]}; return go; }
  if (main && main.disabled && !voDone) return {say: 'Listen to the end first.', at: [b('.vobar')]};
  if (b('.work .split.wait')) {
    const goal = b('.goals li:not(.on)'), control = b('.controls');
    return {say: `Try this: ${goal.lastChild.textContent}. Use the controls under the picture.`, at: [goal, control], to: control};
  }
  if (kind === 'paint') {
    if (!b('.stampkey.on') && !b('.place.inked')) return {say: 'Tap one number stamp.', at: [b('.stamps')], to: b('.stampkey')};
    if (!b('.place.inked')) return {say: 'Now slide across the empty places to stamp them.', at: [b('.places')], to: b('.place:not(.fixed)')};
    return {say: 'Keep stamping. The small number counts for you. Then tap the answer.', at: [b('.places'), blank], from: b('.split .tray'), to: blank};
  }
  if (kind === 'stairs') return {say: 'Tap the column that is one block taller. When the bar is passed, tap that stair number.', at: [tray, b('.stairview'), blank], from: tray, to: b('.stairview')};
  if (kind === 'lock' && b('.finder .light:not(.on)')) return {say: 'Tap + until you find your wall.', at: [b('.finder')], to: all('.finder .step')[1]};
  if (kind === 'lock') return {say: 'Look at the pictures. Then tap the arrows to set your number.', at: [b('.clue'), b('.lock')], to: b('.turn')};
  if (kind === 'figure') return {say: 'Follow the glowing spot across. Then tap its next number.', at: [b('.follower'), tray], to: tray};
  if (kind === 'balloons') {
    if (!b('.balloon:not(:disabled)')) return {say: 'No balloon left to pop. Tap Blow up again.', at: [b('.work .tool')], to: b('.work .tool')};
    return {say: b('.takes') ? 'The number shows how many shapes go. Tap a balloon.' : 'Tap one balloon in a bunch you have not used.', at: [b('.sky')], to: b('.balloon:not(:disabled)')};
  }
  if (kind === 'fix') return {say: 'Find the wrong stone. Drag a new number onto it.', at: [tray, b('.pathrow')], from: tray, to: b('.pathrow')};
  if (kind === 'swap') return {say: 'Drag one stone onto a stone in the other row.', at: [b('.swaprows')], from: b('.pathrow'), to: all('.swaprows .pathrow')[1]};
  if (kind === 'sort') return {say: 'Drag a card into the basket where it belongs.', at: [tray, b('.bins')], from: tray, to: b('.bins')};
  if (kind === 'pick') return {say: 'Drag one card into the empty space.', at: [tray, b('.hole')], from: tray, to: b('.hole')};
  if (work && blank) return {say: 'Tap the tile that belongs in the space.', at: [tray, blank], from: tray, to: blank};
  if (b('.faces')) return main.disabled ? {say: 'Tap the face that shows how you feel.', at: [b('.faces')], to: b('.face')} : go;
  if (b('.locks')) return main.disabled ? {say: 'Tap an empty lock and answer it.', at: all('.lockcard:not(.done)'), to: b('.lockcard:not(.done)')} : {say: `All locks answered. Tap ${label}.`, at: [main]};
  return go;
}
function point(from, to) {
  if (!to || !hand.animate) return;
  const at = node => { const r = node.getBoundingClientRect(), s = stage.getBoundingClientRect(), k = +stage.dataset.k; return {left: (r.left - s.left + r.width / 2) / k + 'px', top: (r.top - s.top + r.height / 2) / k + 'px'}; };
  const end = at(to);
  hand.removeAttribute('hidden');
  walk = hand.animate(from ? [at(from), end] : [{...end, transform: 'translateY(30px)'}, {...end, transform: 'translateY(0)'}], {duration: from ? 1400 : 600, iterations: from ? 2 : 4, easing: 'ease-in-out'});
  walk.onfinish = walk.oncancel = () => hand.setAttribute('hidden', '');
}
/* Hint: the footer bar swaps between progress and the next step. Asking twice adds a clue. */
function hint() {
  let box = $('.how', panel());
  if (!box) { box = el('p', 'how'); box.setAttribute('aria-live', 'polite'); panel().append(box); }
  if (panel().classList.contains('showhow')) return closeHint();
  unmark(); clearNote(); panel().classList.add('showhow');
  const step = nextStep(), clue = ++hints > 1 && act && cls !== 'ASMT';
  const text = step.say + (clue && nudge ? ' Clue: ' + nudge : '');
  box.textContent = text;
  step.at.forEach(n => n && n.classList.add('next-step'));
  point(step.from, step.to);
  if (clue) act.reveal();
}
const note = text => { let p = $('.note', panel()); if (!p) { p = el('p', 'note'); p.setAttribute('aria-live', 'polite'); panel().append(p); } panel().classList.remove('showhow'); unmark(); p.textContent = text; };
const clearNote = () => { const p = $('.note', panel()); if (p) p.remove(); };

function overlay(build) {
  const o = $('#overlay'); o.innerHTML = ''; o.hidden = false;
  const card = el('div', 'card'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true');
  o.append(card); $('#app').inert = true;
  const close = () => { o.hidden = true; o.innerHTML = ''; $('#app').inert = false; };
  build(card, close);
  const f = $('button', card); if (f) f.focus();
}
function restart() {
  overlay((card, close) => {
    const r = el('div', 'row');
    r.append(btn('ghost', 'No', close), btn('primary', 'Yes, restart', () => { close(); restartCourse(); }));
    card.append(el('h2', null, only ? 'Start again from the beginning?' : 'Start the whole course again?'), el('p', null, 'All your answers and progress will be cleared.'), r);
  });
}

/* wipes every stop, submitted ones too; only the sound setting is kept */
function restartCourse() {
  try { localStorage.removeItem(KEY); } catch (e) { /* storage blocked */ }
  S = Object.assign(fresh(), {voice: S.voice}); cls = null; page = 0; save(); go(only || null);
}

/* ---------- class flow ---------- */
const screens = () => C.CLASSES[cls].screens;
function go(id) {
  cls = id;
  if (!id) return home();
  if (!S.classes[id]) S.classes[id] = {i: 0, data: {}, items: {}, done: false, attemptId: uid(), startedAt: new Date().toISOString()};
  LMS.init({activityId: `${C.ilm}_${id}`, version: C.version, getState: () => cs(), setState: s => { S.classes[id] = s; save(); go(id); }});
  save();
  if (cs().done) return id === 'ASMT' ? report() : summary();
  render();
}
function move(d) {
  if (cs().done) return go(cls); /* locked */
  const n = cs().i + d;
  if (n >= screens().length) return finish();
  cs().i = Math.max(0, n); save(); render();
}
const back = () => (cs().i > 0 ? () => move(-1) : document.body.dataset.class ? null : () => go(null));
function render() {
  if (cs().done) return go(cls);
  const c = C.CLASSES[cls], s = screens()[cs().i];
  frame(); header(c.name, `${c.sub} · ${s.title}`);
  VIEW[s.t](s);
  progress(); sync();
}
const banner = say => {
  const h = el('h2', 'bh', say);
  board().append(h);
  return h;
};
const lockUp = host => { host.inert = true; host.classList.add('solved'); };

/* one mounted activity */
function mount(kind, spec, value, change) {
  const host = el('div', 'work k-' + kind);
  board().append(host);
  let ready = false;
  act = A[kind](host, spec, () => { if (ready) { closeHint(); change(); sync(); } });
  if (value != null) act.set(value);
  ready = true;
  act.host = host;
  return act;
}
const shake = () => { const h = act.host; h.classList.remove('shake'); void h.offsetWidth; h.classList.add('shake'); };

const VIEW = {
  story(s) {
    board().append(el('div', 'story', `<img src="assets/img/tiko-wave.webp" alt="Tiko the parrot"><p>${s.say}</p>`));
    footer(back(), 'Next', () => move(1));
  },
  /* one idea of the introduction: its picture plays by itself, over and over */
  slide(s) {
    const c = C.CONCEPTS[s.idea], scenes = window.LESSONS[s.idea].slice(0, 3);
    banner(s.say);
    const scene = el('div', 'teach'), last = screens().filter(x => x.t === 'slide').pop() === s;
    board().append(scene, el('div', 'idea', `${emblem(s.idea, '')}<p>${c.learn}</p>`));
    nudge = 'Watch the picture, then go on.';
    let at = matchMedia('(prefers-reduced-motion: reduce)').matches ? 2 : 0;
    const show = () => { scene.innerHTML = scenes[at].html; };
    show();
    if (!at) { const t = setInterval(() => { if (!scene.isConnected) return clearInterval(t); at = (at + 1) % 3; show(); }, 1900); }
    footer(back(), 'Next', () => (last ? award('tour', 5, () => move(1)) : move(1)));
  },
  /* the lesson: the child touches the glowing thing in the picture, the picture changes, one sentence explains it */
  teach(s) {
    const d = cs().data[s.id] || (cs().data[s.id] = {at: 0});
    const list = window.LESSONS[s.concept];
    banner(s.say);
    const scene = el('div', 'teach'), says = el('p', 'says'), doit = el('p', 'doit'), dots = el('div', 'ldots');
    board().append(scene, says, doit, dots);
    nudge = 'Touch the glowing part of the picture.';
    footer(back(), 'Next', () => award(s.id, 5, () => move(1)), () => d.at >= list.length - 1);
    const gateMain = gate;
    let target = null, shown = false;
    const advance = () => { if (!voDone || d.at >= list.length - 1) return; d.at++; save(); unmark(); hand.setAttribute('hidden', ''); paint(); };
    /* once the sentence has been read, the thing to touch starts to glow and the hand shows it */
    gate = () => {
      gateMain();
      if (!target || !voDone) return;
      target.classList.add('tapme');
      doit.hidden = false;
      if (!shown) { shown = true; point(null, target); }
    };
    const paint = () => {
      const step = list[d.at], after = list[d.at + 1];
      scene.innerHTML = step.html;
      says.textContent = step.say;
      says.hidden = S.voice && (TTS || C.AUDIO_FILES.length > 0);
      target = null; shown = false; doit.hidden = true;
      if (after) {
        target = after.tap ? $(after.tap, scene) : null;
        if (!target) { target = el('span', 'ghost-next', '?'); ($('.lrow, .lstairs, .lpyr, .lstack', scene) || scene).append(target); }
        target.classList.add('target');
        target.setAttribute('role', 'button'); target.setAttribute('tabindex', '0'); target.setAttribute('aria-label', after.btn);
        target.addEventListener('click', advance);
        target.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); advance(); } });
        doit.textContent = '\u261d ' + after.btn;
      }
      dots.innerHTML = list.map((_, i) => `<i class="${i <= d.at ? 'on' : ''}"></i>`).join('');
      narrate(`${cls}-${s.id}-${d.at}`, `${cls}-${s.id}-${d.at + 1}`, step.say);
      sync();
    };
    paint();
  },
  /* nine charms: tap each one to see its idea move. In the introduction it says what is coming, at the end what was learnt. */
  tour(s) {
    const d = cs().data[s.id] || (cs().data[s.id] = {seen: {}});
    const keys = Object.keys(C.CONCEPTS);
    nudge = 'Tap a charm you have not opened yet.';
    banner(s.say);
    const grid = el('div', 'charms'), show = el('div', 'showcase');
    board().append(el('div', 'tour'));
    $('.tour', board()).append(grid, show);
    const open = key => {
      const c = C.CONCEPTS[key], line = c[s.mode];
      d.seen[key] = 1; save();
      [...grid.children].forEach(b => { b.classList.toggle('seen', !!d.seen[b.dataset.k]); b.classList.toggle('on', b.dataset.k === key); });
      show.innerHTML = `${emblem(key, 'big')}<h3>${c.name}</h3><div class="demo">${c.demo.map((t, i) => `<span style="animation-delay:${i * 260}ms">${t}</span>`).join('')}</div><p>${line}</p>`;
      sync();
    };
    keys.forEach(key => {
      const b = btn('charmcard', `${emblem(key, '')}<b>${C.CONCEPTS[key].name}</b>`, () => open(key));
      b.dataset.k = key; b.classList.toggle('seen', !!d.seen[key]); grid.append(b);
    });
    show.innerHTML = '<p class="wait">Tap a charm</p>';
    footer(back(), 'Next', () => award(s.id, 5, () => move(1)), () => keys.every(k => d.seen[k]));
  },
  act(s) {
    if (s.mode === 'you') return scored(s);
    if (s.mode === 'mission') return mission(s);
    const d = cs().data[s.id] || (cs().data[s.id] = {});
    const [kind, spec] = [s.kind, s.spec];
    const answer = () => (s.kind === 'sort' ? s.spec.cards.map(c => c.b) : s.spec.answer);
    nudge = s.nudge;
    banner(s.say);
    mount(kind, spec, d.val, () => { d.val = act.get(); save(); });
    if (d.done) { act.set(answer()); lockUp(act.host); return footer(back(), 'Next', () => move(1)); }
    showDrag(kind);
    const ready = () => act.get() != null;
    footer(back(), 'Check', () => {
      if (!ready()) return;
      const a = act.get();
      if (K.same(a, answer())) { d.done = true; d.val = a; save(); award(s.id, XP[Math.min(d.fails || 0, 2)], () => move(1)); return; } /* right: straight on */
      d.fails = (d.fails || 0) + 1; save(); wrong = JSON.stringify(a); shake(); note('Not yet. Try again.');
      if (d.fails >= 2 && !$('.showme', panel())) panel().append(btn('tool showme', 'Show me', () => { d.done = true; d.val = answer(); save(); render(); }));
    }, ready);
  },
  self(s) {
    const d = cs().data[s.id] || (cs().data[s.id] = {});
    nudge = 'Think about how easy today felt.';
    banner(s.say);
    const row = el('div', 'faces'); board().append(row);
    [['Not sure yet', 'think'], ['Getting there', 'point'], ['Very sure', 'cheer']].forEach(([label, img]) =>
      row.append(btn('face' + (d.v === label ? ' sel' : ''), `<img src="assets/img/tiko-${img}.webp" alt=""><b>${label}</b>`, () => { d.v = label; save(); render(); })));
    footer(back(), 'Finish', () => award(s.id, 5, () => move(1)), () => !!d.v);
  },
  submit(s) {
    nudge = 'Tap a lock to change its answer.';
    banner(s.say);
    const list = screens().filter(x => x.mode === 'mission');
    const grid = el('div', 'locks'); board().append(grid);
    list.forEach((m, i) => { const done = missionRec(m).response != null; grid.append(btn('lockcard' + (done ? ' done' : ''), `${emblem(m.concept, '')}<b>${i + 1}</b><span>${done ? 'Answered' : 'Empty'}</span>`, () => { cs().i = screens().indexOf(m); save(); render(); })); });
    footer(back(), 'Submit', () => {
      overlay((card, close) => {
        const r = el('div', 'row');
        r.append(btn('ghost', 'Go back', close), btn('primary', 'Submit now', e => { e.currentTarget.disabled = true; close(); finish(); }));
        card.append(el('h2', null, 'Submit your assessment?'), el('p', null, 'You cannot change anything after this.'), r);
      });
    }, () => list.every(m => missionRec(m).response != null));
  }
};

/* ---------- scored practice: three tries, then locked (CT-901) ---------- */
function scored(s) {
  const b = C.BOOK[s.qid], d = cs().data[s.id] || (cs().data[s.id] = {});
  const rec = cs().items[s.id] || (cs().items[s.id] = {qid: s.qid, engine: b.engine, type: b.type, bloom: b.bloom, variant: s.variant,
    data: s.variant ? E[b.engine].vary(rng(hash(`${S.seed}-${cls}-${s.id}`))) : b.data, tries: 0, done: false});
  const eng = E[b.engine], [kind, plain0] = fromEngine(b.engine, rec.data), spec = {...plain0, help: true}; /* practice shows the working; the final challenge does not */
  nudge = s.nudge;
  banner(s.say);
  board().append(el('p', 'sub', eng.prompt(rec.data)));
  const stars = el('p', 'stars'); board().append(stars);
  const paintStars = () => {
    const n = rec.done && !rec.correct ? 0 : TRIES - rec.tries + (rec.done ? 1 : 0);
    stars.innerHTML = range(1, 3).map(i => `<svg viewBox="0 0 48 48" class="${i <= n ? 'on' : ''}" aria-hidden="true"><path d="M24 4l6 13 14 2-10 10 2 15-12-7-12 7 2-15L4 19l14-2z"/></svg>`).join('');
    stars.setAttribute('aria-label', `${n} stars`);
  };
  mount(kind, spec, d.val, () => { d.val = act.get(); save(); });
  paintStars();
  if (rec.done) { act.set(eng.solve(rec.data)); lockUp(act.host); return footer(back(), 'Next', () => move(1)); }
  showDrag(kind);
  footer(back(), 'Submit', () => {
    const a = act.get();
    if (rec.done || a == null) return;
    rec.tries++; rec.response = a;
    const ok = K.same(a, eng.solve(rec.data));
    if (ok || rec.tries >= TRIES) {
      rec.done = true; rec.correct = ok; rec.revealed = !ok; rec.credit = ok ? CREDIT[rec.tries - 1] : CREDIT[2];
      if (ok) return award(s.id, XP[rec.tries - 1], () => move(1)); /* right: straight on */
      save(); render(); return;
    }
    wrong = JSON.stringify(a); save(); paintStars(); shake(); note('Not yet. Try again.');
  }, () => act.get() != null);
}

/* ---------- assessment: answers can be changed until Submit ---------- */
function missionRec(s) {
  const book = Object.values(C.BOOK).find(q => q.engine === s.engine);
  return cs().items[s.id] || (cs().items[s.id] = {qid: s.engine, engine: s.engine, type: C.META[s.engine][0], bloom: C.META[s.engine][1], variant: false,
    data: book.data, response: null});
}
function mission(s) {
  const rec = missionRec(s), [kind, spec] = fromEngine(s.engine, rec.data);
  banner(s.say);
  board().append(el('p', 'sub', E[s.engine].prompt(rec.data)));
  mount(kind, spec, rec.response, () => { rec.response = act.get(); save(); });
  showDrag(kind);
  footer(back(), 'Next', () => award(s.id, 5, () => move(1)), () => act.get() != null);
}

/* ---------- submit, summary, report (CT-1202, CT-1205, CT-907) ---------- */
const QNUM = {runs: 'Q01', bridge: 'Q02', symbols: 'Q03', stairs: 'Q04', tile: 'Q05', totem: 'Q06', honey: 'Q07', swap: 'Q08', ladder: 'Q09', pyramid: 'Q10', gallery: 'Q11'};
function finish() {
  const st = cs();
  if (st.done) return;
  const ia = cls === 'ASMT';
  const items = Object.entries(st.items).map(([id, r]) => {
    if (ia) { r.correct = r.response != null && K.same(r.response, E[r.engine].solve(r.data)); r.credit = r.correct ? 1 : 0; r.tries = 1; }
    return {qid: `G6-C1-${QNUM[r.engine]}${r.variant ? '-V' + (hash(S.seed + cls + id) % 900 + 100) : ''}`, engine: r.engine, ctSkill: C.TYPES[r.type] ? C.TYPES[r.type].skill : 'Algorithmic Thinking',
      bloom: r.bloom, response: r.response, attempts: r.tries, correct: !!r.correct, revealed: !!r.revealed, points: Math.round((r.credit || 0) * 100), max: 100};
  });
  const by = key => Object.values(items.reduce((m, it) => { const g = m[it[key]] || (m[it[key]] = {[key]: it[key], points: 0, max: 0}); g.points += it.points; g.max += it.max; return m; }, {}));
  const points = items.reduce((a, i) => a + i.points, 0), max = items.reduce((a, i) => a + i.max, 0);
  if (!ia) screens().forEach(x => { if (x.concept) S.charms[x.concept] = 1; });
  st.done = true; st.submittedAt = new Date().toISOString();
  st.payload = {schema: 'ulipsu.ct-result.v1', ilmId: C.ilm, classId: cls, grade: C.grade, version: C.version, attempt_id: st.attemptId, startedAt: st.startedAt, submittedAt: st.submittedAt,
    durationSec: Math.round((Date.parse(st.submittedAt) - Date.parse(st.startedAt)) / 1000), completion: 'completed',
    score: max ? {points_obtained: points, max_points: max, score_percent: Math.round(1000 * points / max) / 10} : null,
    activity_data: {question_responses: items, byCtSkill: by('ctSkill'), byBloom: by('bloom'), selfCheck: (st.data.self && st.data.self.v) || null}};
  save(); LMS.complete(st.payload);
  if (ia) { page = 0; report(); parentPDF(); } else summary();
}
const bandOf = p => BANDS.find(b => p >= b[0])[1];
function summary() {
  frame(); const c = C.CLASSES[cls], p = cs().payload.score, items = cs().payload.activity_data.question_responses;
  header(c.name, c.sub + ' · Complete');
  board().append(el('div', 'story', `<img src="assets/img/tiko-cheer.webp" alt=""><p>${c.name} is complete.${p ? `<br><b>${items.filter(i => i.correct).length} of ${items.length}</b> solved on your own.` : '<br>The trail is open.'}</p>`));
  if (!document.body.dataset.class) footer(null, 'Back to map', () => go(null));
}
let page = 0;
function report() {
  frame(); const st = cs(), p = st.payload.score, list = screens().filter(x => x.mode === 'mission');
  header('Treasure Peak', page ? `Lock ${page} of ${list.length}` : 'Your report');
  const goPage = n => () => { page = n; report(); };
  const map = document.body.dataset.class ? null : () => { page = 0; go(null); };
  if (!page) {
    const bars = (rows, key) => rows.map(r => `<p class="meter"><span>${r[key]}</span><i><b style="width:${100 * r.points / r.max}%"></b></i><em>${Math.round(r.points / 100)} of ${r.max / 100}</em></p>`).join('');
    const won = list.map(x => emblem(x.concept, st.items[x.id] && st.items[x.id].correct ? '' : 'dim')).join('');
    board().append(el('div', 'report', `<h2>${Math.round(p.score_percent)} out of 100 · ${bandOf(p.score_percent)}</h2><div class="wall">${won}</div>${bars(st.payload.activity_data.byCtSkill, 'ctSkill')}<p>Submitted. Your answers are locked.</p>`));
    footer(map, 'See answers', goPage(1));
    foot().insertBefore(btn('ghost', 'Parent report', parentPDF), foot().lastChild);
  } else {
    const s = list[page - 1], r = st.items[s.id], eng = E[r.engine], right = eng.solve(r.data), [kind, spec] = fromEngine(r.engine, r.data);
    board().append(el('p', 'verdict ' + (r.correct ? 'good' : 'bad'), `${r.correct ? 'Correct' : r.response == null ? 'Not answered' : 'Not correct'} · Answer: ${eng.show(right, r.data)}`), el('p', 'sub', eng.prompt(r.data)));
    mount(kind, spec, r.response, () => {});
    lockUp(act.host);
    footer(goPage(page - 1), page < list.length ? 'Next answer' : 'Summary', goPage(page < list.length ? page + 1 : 0));
  }
}
const practiseNext = () => { const items = Object.values(S.classes.ASMT.items); return Object.keys(C.TYPES).filter(t => items.some(r => r.type === t && !r.correct)); };
/* a one-page text PDF written by hand, so no library is needed (D10) */
function parentPDF() {
  const st = S.classes.ASMT, p = st.payload.score, weak = practiseNext();
  const lines = [['Pattern Jungle: parent report', 20], [`Grade 6 · ${C.chapter}`, 13], [`Learner: ${LMS.learner.name || 'not named'}`, 13], [`Date: ${st.submittedAt.slice(0, 10)}`, 13], ['', 13],
    [`Score: ${Math.round(p.score_percent)} out of 100 (${bandOf(p.score_percent)} band)`, 16], ['', 13], ['By thinking skill', 14],
    ...st.payload.activity_data.byCtSkill.map(r => [`  ${r.ctSkill}: ${r.points / 100} of ${r.max / 100}`, 12]), ['', 13], ['What to practise next', 14],
    ...(weak.length ? weak.map(t => [`  ${C.TYPES[t].name}: ${C.TYPES[t].can}`, 12]) : [['  All four skills are strong.', 12]]), ['', 13],
    ['At home: ask your child to find a pattern on a calendar, a bus timetable or floor tiles,', 12], ['and to say the rule in their own words.', 12], ['', 13], ['This activity is for educational purposes.', 10]];
  const esc = s => s.replace(/·/g, '-').replace(/[^\x20-\x7e]/g, '').replace(/[\\()]/g, '\\$&');
  let y = 790; const body = lines.map(([t, z]) => { y -= z + 10; return `BT /F1 ${z} Tf 60 ${y} Td (${esc(t)}) Tj ET`; }).join('\n');
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', `<< /Length ${body.length} >>\nstream\n${body}\nendstream`];
  let out = '%PDF-1.4\n'; const off = objs.map((o, i) => { const at = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return at; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([out], {type: 'application/pdf'}));
  a.download = 'pattern-jungle-parent-report.pdf';
  document.body.append(a); a.click(); a.remove();
}

/* ---------- journey map ---------- */
const SPOTS = {Ci: [200, 560], C1: [560, 340], C2: [920, 580], Cc: [1280, 340], ASMT: [1640, 560]};
const LEGS = ['M200 560C300 560 420 340 560 340', 'M560 340C700 340 780 580 920 580', 'M920 580C1060 580 1140 340 1280 340', 'M1280 340C1420 340 1500 560 1640 560'];
const PICS = ['camp', 'bridge', 'temple', 'gate', 'peak'];
/* Tiko waits beside the open stop. When a new stop unlocks it takes off, flaps across (four wing frames) and lands. */
const roost = i => { const [x, y] = SPOTS[ORDER[i]]; return {x: x + 130, y: y - 120}; };
function parrot(to, lock) {
  const bird = el('img', 'flyer'); bird.alt = ''; bird.src = 'assets/img/tiko-wave.webp';
  const sit = i => { const p = roost(i); bird.style.left = p.x + 'px'; bird.style.top = p.y + 'px'; };
  const from = Math.min(S.perch || 0, to);
  board().append(bird); sit(to);
  if (from === to || !bird.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { S.perch = to; save(); return; }
  sit(from); lock(true);
  const a = roost(from), b = roost(to), air = el('div', 'airbird', '<i></i>'), wings = $('i', air);
  air.setAttribute('aria-hidden', 'true'); air.style.opacity = 0; board().append(air);
  /* a curve that climbs steeply, cruises, then glides down onto the perch */
  const lift = Math.max(110, Math.min(a.y, b.y) - 200);
  const spot = t => { const u = 1 - t; return {x: a.x + (b.x - a.x) * (3 * u * t * t * .9 + 3 * u * u * t * .15 + t * t * t), y: u * u * u * a.y + 3 * u * u * t * lift + 3 * u * t * t * lift + t * t * t * b.y}; };
  const path = range(0, 40).map(n => { const t = n / 40, p = spot(t), q = spot(Math.min(1, t + .03)), o = spot(Math.max(0, t - .03));
    const tilt = Math.max(-22, Math.min(18, Math.atan2(q.y - o.y, Math.abs(q.x - o.x) + 1) * 180 / Math.PI * .6));
    return {left: p.x + 'px', top: p.y + 'px', transform: `translate(-50%,-50%) rotate(${n === 40 ? 0 : tilt}deg) scale(${1 + .3 * Math.sin(Math.PI * t)})`}; });
  const beat = {duration: 440, iterations: Infinity};
  const flap = wings.animate([0, 1, 2, 3].map(f => ({backgroundPosition: `${f * 100 / 3}% 0`, offset: f / 4, easing: 'steps(1, end)'})).concat({backgroundPosition: '0% 0', offset: 1}), beat);
  /* the body rises on the down stroke and sinks as the wings come back up */
  wings.animate([{transform: 'translateY(8px)'}, {transform: 'translateY(2px)'}, {transform: 'translateY(-10px)'}, {transform: 'translateY(-3px)'}, {transform: 'translateY(8px)'}], beat);
  const trip = air.animate(path, {duration: 3200, delay: 500, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'both'});
  setTimeout(() => { if (air.isConnected) { bird.style.visibility = 'hidden'; air.style.opacity = 1; } }, 500);
  setTimeout(() => flap.updatePlaybackRate(1.6), 3000); /* quick back-beats to brake before landing */
  trip.onfinish = () => {
    if (!air.isConnected) return; /* left the map mid-flight */
    air.remove(); sit(to); bird.style.visibility = '';
    bird.animate([{transform: 'translate(-50%,-62%) scale(1.08)'}, {transform: 'translate(-50%,-46%) scale(1.04,.92)'}, {transform: 'translate(-50%,-50%) scale(1)'}], {duration: 360, easing: 'ease-out'});
    S.perch = to; save(); lock(false);
  };
}

function home() {
  frame('map'); header(C.title, `${C.chapter}${REVIEW ? ' · Preview' : ''}`);
  const isDone = k => !!(S.classes[k] && S.classes[k].done);
  const next = ORDER.find(k => !isDone(k));
  board().classList.add('mapboard');
  board().innerHTML = `<img class="mapart" src="assets/img/ground.webp" alt="Jungle map with a trail through five places"><svg class="trail" viewBox="0 0 1840 820" preserveAspectRatio="none" aria-hidden="true">${LEGS.map((d, i) => `<path d="${d}" class="${isDone(ORDER[i]) ? 'walked' : ''}"/>`).join('')}</svg>`;
  ORDER.forEach((k, i) => {
    const c = C.CLASSES[k], [x, y] = SPOTS[k], done = isDone(k), locked = !done && k !== next;
    board().insertAdjacentHTML('beforeend', `<img class="mark" src="assets/img/${PICS[i]}.webp" alt="" style="left:${x}px;top:${y - 190}px">`);
    const b = btn(`stop${done ? ' done' : ''}${k === next ? ' next' : ''}`, `<span class="num">${i + 1}</span><span class="code">${c.sub}</span><b>${c.name}</b><em>${done ? (k === 'ASMT' ? 'See report' : 'Complete ✓') : S.classes[k] ? 'Continue' : 'Explore'}</em>`, () => { page = 0; go(k); });
    if (locked) { b.disabled = true; b.classList.add('locked'); $('em', b).textContent = 'Locked'; }
    b.style.left = x + 'px'; b.style.top = y + 'px'; b.setAttribute('aria-label', `${c.name}, ${c.sub}${done ? ', complete' : locked ? ', locked' : ''}`);
    board().append(b);
  });
  board().insertAdjacentHTML('beforeend', `<div class="gems"><b>Charms</b>${Object.keys(C.CONCEPTS).map(k => emblem(k, S.charms[k] ? '' : 'dim')).join('')}<span>${Object.keys(S.charms).length} of 9</span></div>`);
  const open = next ? ORDER.indexOf(next) : ORDER.length - 1;
  parrot(open, flying => { const b = board().querySelectorAll('.stop')[open]; if (!next || !b) return; b.disabled = flying; b.classList.toggle('locked', flying); b.classList.toggle('next', !flying); $('em', b).textContent = flying ? 'Locked' : S.classes[next] ? 'Continue' : 'Explore'; });
  if (REVIEW) foot().append(btn('ghost', 'Reset preview', () => { localStorage.removeItem(KEY); S = fresh(); home(); }));
}

fit();
const only = document.body.dataset.class; /* set by tools/package.py: one class per package */
if (only) go(only); else home();
})();
