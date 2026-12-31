/* The men that come ready made (docs/season-mode/men.bin, built by build-men.mjs) are the very pictures the painter draws today.
 *   node scripts/test-men.mjs          two hundred of them, spread over the lists, are drawn again and compared point by point */
import fs from 'node:fs'; import zlib from 'node:zlib'; import { painter, asked } from '../docs/season-mode/build-men.mjs';
let ok = 0, bad = 0; const t = (n, v, more) => { if (v) ok++; else { bad++; console.log('FAILED', n, more || ''); } };
const D = new URL('../docs/season-mode/', import.meta.url), bin = fs.readFileSync(new URL('men.bin', D)), raw = zlib.gunzipSync(bin), w = painter(), { MEN, BODY3: B, PAINTED: P } = w;
t('it opens', MEN.take(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))); t('it is small enough for a phone on the road', bin.length < 1.2e6, bin.length);
t('the app has the same one', bin.equals(fs.readFileSync(new URL('../../public/season/men.bin', D))));
/* every drawing the lists ask for: how many are in it, and every fortieth of them compared, with a stripe on the helmet and without */
let n = 0, there = 0, same = 0, seen = 0; const wrong = [], look = B.drawView, one = (F, v, o) => { const p = look(F, v, o); if (p.men == null) return; const a = MEN.open(p.men, p.plain), b = MEN.draw(F, v, o); seen++; if (a.W === b.W && a.H === b.H && a.Y === b.Y && a.every((x, i) => x === b[i])) same++; else wrong.push(v + ' ' + JSON.stringify(o)); };
B.drawView = (F, v, o) => { n++; const p = MEN.find(F, v, o) >= 0; if (p) there++; if (n % 40 === 0) { one(F, v, o); if (o && 'plain' in o) one(F, v, { ...o, plain: 1 }); } return p ? look(F, v, o) : { W: 1, H: 1 }; };
w.PACE._steps(); asked(w); console.log(there + ' of the ' + n + ' drawings in the lists are in the file' + (there < n ? ': the others are drawn on the phone. node docs/season-mode/build-men.mjs puts them in' : ''));
t('what is in it looks as it is drawn today (else: build-men.mjs)', seen > 100 && same === seen, same + ' of ' + seen + ' ' + wrong.slice(0, 3)); t('nearly all of the lists are in it', there > n * .8, there + ' of ' + n);
/* another browser works out a sine a hair differently: the same man all the same */
{ let k = 0, m = 0; const nudge = x => typeof x === 'number' ? x * (1 + 3e-15) : Array.isArray(x) ? x.map(nudge) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([a, b]) => [a, nudge(b)])) : x; for (const st of ['run', 'dLeap', 'tLift', 'stance', 'jog']) { const L = st === 'run' ? w.RUN3.run() : w.STATES3[st] ? w.STATES3[st].frames() : []; L.forEach(F => { for (const v of ['side', 'qfront', 'back']) { if (MEN.find(F, v, { plain: 0 }) < 0) continue; m++; if (MEN.find(nudge(F), v, { plain: 0 }) >= 0) k++; } }); } t('told apart by what is seen, not by the last digit', m > 20 && k >= m * .97, k + ' of ' + m); }
console.log(ok + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
