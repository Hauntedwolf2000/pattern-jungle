/* node tools/test.js : solver answers for the book questions + 1,000-seed variant test (CT-502, CT-704, CT-803) */
require('../assets/js/content.js'); require('../assets/js/engines.js'); require('../assets/js/guides.js');
const {CONTENT: C, ENGINES: E, KIT: K} = globalThis;
const KEY = {Q01: 3, Q02: [5, 27], Q03: '#17#', Q04: 6, Q05: [5, 6, 6, 7], Q06: [18, 37, 19], Q07: 121, Q08: [22, 21], Q09: 184, Q10: 5, Q11: 7};
let bad = 0;
for (const [q, b] of Object.entries(C.BOOK)) {
  const a = E[b.engine].solve(b.data), ok = K.same(a, KEY[q]);
  if (!ok) bad++;
  console.log(q, ok ? 'ok  ' : 'FAIL', JSON.stringify(a));
}
for (const [name, eng] of Object.entries(E)) {
  let fail = 0;
  for (let s = 0; s < 1000; s++) {
    const d = eng.vary(K.rng(s)), a = eng.solve(d);
    const good = a != null && a !== 0 && K.same(d, eng.vary(K.rng(s))) && typeof eng.prompt(d) === 'string' && eng.steps(d).length === 3;
    if (!good) fail++;
  }
  if (fail) bad++;
  console.log(name.padEnd(8), fail ? `FAIL ${fail}` : '1000 seeds ok');
}
/* every hand-written practice screen: its answer can be built from its tray */
for (const [cid, c] of Object.entries(C.CLASSES)) for (const s of c.screens) {
  const x = s.spec;
  let fail = !!(s.ask && !s.ask.every(a => a.a >= 0 && a.a < a.options.length));
  if (x && s.kind === 'path') fail = fail || x.answer.length !== x.seq.filter(v => v === null).length || !x.answer.every(v => x.tray.includes(v));
  if (x && s.kind === 'fix') fail = fail || !x.tray.includes(x.answer[1]) || x.seq[x.answer[0]] === x.answer[1];
  if (x && s.kind === 'sort') fail = fail || !x.cards.every(k => k.b < x.baskets.length);
  if (x && ['frog', 'honeylab', 'circles', 'repeats', 'turns', 'spots', 'stairlab', 'rowlab', 'poplab'].includes(s.kind)) fail = fail || !x.tray.includes(x.answer);
  if (x && s.kind === 'pick') fail = fail || !(x.answer < x.cards.length);
  if (fail) { bad++; console.log('screen FAIL', cid, s.id); }
}
/* every concept problem has its lesson before it */
for (const [cid, c] of Object.entries(C.CLASSES)) c.screens.forEach((s, i) => {
  if (s.t !== 'act' || s.mode !== 'you') return;
  if (!c.screens.slice(0, i).some(x => x.mode === 'learn' && x.concept === s.concept) || !globalThis.GUIDES[s.concept]) { bad++; console.log('lesson FAIL', cid, s.id); }
});
for (const [cid, c] of Object.entries(C.CLASSES)) c.screens.forEach(s => { if (!(s.t === 'act' && s.mode === 'learn' && s.concept) && !globalThis.VO[`${cid}-${s.id}`]) { bad++; console.log('voice FAIL', cid, s.id); } });
process.exit(bad ? 1 : 0);
