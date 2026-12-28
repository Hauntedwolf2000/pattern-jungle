/* Makes the lesson voice-over with VO Studio + VoiceStudio (VoiceStudio must be running).
   node tools/make_voice.js "<VO_Studio folder>" "<voice name>"      only new or changed lines are made
   Writes assets/audio/<id>.mp3 and lists the clips in content.js (AUDIO_FILES). */
'use strict';
const fs = require('fs'), path = require('path'), {spawnSync} = require('child_process');
const root = path.join(__dirname, '..'), dir = path.join(root, 'assets/audio'), log = path.join(dir, '_voice.json');
const VS = require(path.join(path.resolve(process.argv[2]), 'voicestudio.js')), who = process.argv[3];
require('../assets/js/content.js'); require('../assets/js/engines.js'); require('../assets/js/guides.js');

const lines = [];
for (const [cid, c] of Object.entries(globalThis.CONTENT.CLASSES)) for (const s of c.screens) if (s.t === 'act' && s.mode === 'learn' && s.concept) globalThis.GUIDES[s.concept].forEach((x, i) => lines.push({id: `${cid}-${s.id}-${i + 1}`, text: x.say}));
Object.entries(globalThis.VO).forEach(([id, text]) => lines.push({id, text}));

(async () => {
  const voice = (await VS.voices({})).find(v => v.name.toLowerCase() === who.toLowerCase());
  if (!voice) throw new Error('No voice called ' + who);
  const made = fs.existsSync(log) ? JSON.parse(fs.readFileSync(log, 'utf8')) : {};
  for (const l of lines) {
    const out = path.join(dir, l.id + '.mp3');
    if (fs.existsSync(out) && made[l.id] && made[l.id].text === l.text && made[l.id].voice === voice.id) continue;
    const r = await VS.speak({}, {voice: voice.id, text: l.text, out, engine: 'voxcpm2', language: 'English', ffmpeg: 'ffmpeg',
      runFF: (f, a) => spawnSync(f, a, {encoding: 'utf8'}), isMp3: f => { const b = fs.readFileSync(f); return b.slice(0, 3).toString() === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0); },
      settings: {fixedSeed: true, seed: 42, padEnd: .2}});
    made[l.id] = {text: l.text, voice: voice.id, accuracy: r.accuracy};
    fs.writeFileSync(log, JSON.stringify(made, null, 1));
    console.log(l.id, r.accuracy == null ? 'words not checked' : r.accuracy, r.low ? 'LOW: ' + r.heard : '');
  }
  const p = path.join(root, 'assets/js/content.js'), ids = lines.map(l => l.id).filter(id => fs.existsSync(path.join(dir, id + '.mp3')));
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/const AUDIO_FILES = \[[^\]]*\];/, `const AUDIO_FILES = [${ids.map(i => `'${i}'`).join(', ')}];`));
  console.log('clips ready:', ids.length, 'of', lines.length);
})().catch(e => { console.error(e.message); process.exit(1); });
