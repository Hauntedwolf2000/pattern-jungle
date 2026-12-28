/* node tools/build.js : writes assets/audio/audio_script.txt and docs/content_sheet.csv from content.js */
const fs = require('fs'), path = require('path');
require('../assets/js/content.js'); require('../assets/js/engines.js'); require('../assets/js/guides.js');
const {CONTENT: C, ENGINES: E} = globalThis;
const root = path.join(__dirname, '..');
const plain = h => String(h).replace(/<br>/g, ' ').replace(/<[^>]+>/g, '').replace(/…/g, ', and so on').replace(/\s+/g, ' ').trim();
const out = [
  'PATTERN JUNGLE - AUDIO SCRIPT (Grade 6, Chapter 1: Patterns in Mathematics)',
  'Voice: Tiko, one consistent natural Indian English voice, 140-160 words per minute, no music under speech (CT-1112, CT-1113).',
  'Save each recording as assets/audio/<FILE>.mp3, then add <FILE> (without .mp3) to AUDIO_FILES in assets/js/content.js.',
  'The voice explains and guides. Text shown on screen, feedback and hints are never spoken.',
  ''
];
const add = (id, text) => out.push(`[${id}.mp3]`, plain(text), '');
for (const [cid, c] of Object.entries(C.CLASSES)) {
  const lessons = c.screens.filter(s => s.t === 'act' && s.mode === 'learn' && s.concept);
  if (!lessons.length) continue;
  out.push(`=== ${cid}: ${c.name} (${c.sub}) ===`, '');
  for (const s of lessons) globalThis.GUIDES[s.concept].forEach((x, i) => add(`${cid}-${s.id}-${i + 1}`, x.say));
}
out.push('=== Guidance on the other screens ===', '');
Object.entries(globalThis.VO).forEach(([id, text]) => add(id, text));
fs.writeFileSync(path.join(root, 'assets/audio/audio_script.txt'), out.join('\n'));

const csv = v => `"${String(v).replace(/"/g, '""')}"`;
const PAGE = {Q01: 11, Q02: 11, Q03: 11, Q04: 11, Q05: 11, Q06: 12, Q07: 12, Q08: 12, Q09: 12, Q10: 13, Q11: 13};
const rows = [['QID', 'grade', 'chapter', 'page', 'ILM', 'original text', 'screen text', 'engine', 'engine data', 'answer', 'solution steps', 'CT skill', 'Bloom', 'class slot', 'verification']];
for (const [q, b] of Object.entries(C.BOOK)) {
  const slots = [];
  for (const [cid, c] of Object.entries(C.CLASSES)) for (const s of c.screens) {
    if (s.qid === q) slots.push(`${cid} ${s.mode === 'together' ? 'Together' : s.variant ? 'Your turn (variant)' : 'Your turn'}`);
    if (s.mode === 'mission' && s.engine === b.engine) slots.push('ASMT (variant)');
  }
  const eng = E[b.engine], a = eng.solve(b.data);
  rows.push([`G6-C1-${q}`, 6, 1, PAGE[q], C.ilm, b.original, plain(eng.prompt(b.data)), b.engine, JSON.stringify(b.data), eng.show(a, b.data), eng.steps(b.data).join(' / '),
    C.TYPES[b.type] ? C.TYPES[b.type].skill : 'Algorithmic Thinking', b.bloom, slots.join('; '), 'AI solution + code solver agree; designer and subject-expert sign-off pending']);
}
fs.writeFileSync(path.join(root, 'docs/content_sheet.csv'), rows.map(r => r.map(csv).join(',')).join('\n'));
console.log('audio lines:', out.filter(l => l.endsWith('.mp3]')).length, '| questions:', rows.length - 1);
