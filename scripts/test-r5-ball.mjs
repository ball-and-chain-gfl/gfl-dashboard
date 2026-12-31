/* The man who made the tackle is up first (v6-engine.js: soonUp and runFx, KNOB upFirst).
 *   node scripts/test-r5-ball.mjs      the two functions as they stand in the engine, run on made-up tackles; no browser and no saved data */
import fs from 'node:fs'; import { painter } from '../docs/season-mode/build-men.mjs';
let ok = 0, bad = 0; const t = (n, v, more) => { if (v) ok++; else { bad++; console.log('FAILED', n, more === undefined ? '' : more); } };
const src = fs.readFileSync(new URL('../docs/season-mode/v6-engine.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('not found: ' + a); return src.slice(i, j); };
const code = cut('  const endOf=', '\n  function soonUp(') + cut('\n  function soonUp(', '\n  function runFx(') + cut('\n  function runFx(', '\n  }\n') + '\n  }\n', end = +/SCENE_END=([\d.]+)/.exec(src)[1];
const w = painter(), M = w.MOVES, real = (n, r) => M.stillAt(n, r);
/* one tackle, stepped as the game steps it: what the two men do, and when */
function tackle(o = {}) { const LAB = o.lab || {}, a = { num: o.num || 54, side: 'd', x: 10, y: 20, state: 'run', facing: 'up' }, b = { num: 22, side: 'o', x: 10.4, y: 20, state: 'run' };
  const fx = { kind: 'tackle', scene: 1, v: 'fwd', a, b, t0: 5, ax: o.ax || 10.2, ay: o.ay || 20.1, sdir: 1, d8: 6, fl: 0, ...o.fx }, S = { t: 5.02, fx, down: o.down || 1, togo: 10, carrier: b, ball: { holder: b }, P: [a, b], result: { head: o.head || 'Tackled', kind: o.kind || 'gain', yards: o.yards === undefined ? 4 : o.yards }, aw: o.aw || null, ...o.S }; if (o.awm) a.awm = 1;
  let shows = 0; const any = { len: 1.1, A: { k: [] }, B: { k: [] } }, env = { S, LAB, SCENE_END: end, SCENES: new Proxy({}, { get: () => any }), SCENES_ON: () => true, KNOB: (k, d) => k in LAB ? LAB[k] : d, sceneSpot: () => {}, sceneAt: () => Array(12).fill(0), celebrateD: () => { shows++; }, K: 1, SC: 1, xMix: (...n) => { let h = 7; for (const v of n) h = (h * 31 + Math.round((v || 0) * 97)) >>> 0; h ^= h >>> 13; h = Math.imul(h, 1540483477) >>> 0; return ((h ^ h >>> 15) >>> 0) / 4294967296; }, window: { PARTY: { on: true }, MOVES: { on: true, stillAt: real, place: () => {} } } }; env.PARTY = env.window.PARTY; env.MOVES = env.window.MOVES;
  const run = new Function('env', 'with(env){' + code + '; return {soonUp,runFx}; }')(new Proxy(env, { has: (_, k) => typeof k === 'string' && !(k in globalThis && !(k in env)), get: (q, k) => k in q ? q[k] : k === Symbol.unscopables ? undefined : () => {} }));
  run.soonUp(o.kind || 'gain'); const L = []; for (let i = 0; i < 140 && S.fx; i++) { S.t += 1 / 60; run.runFx(1 / 60); if (S.fx) L.push([S.t - fx.t0, a.state, b.state, a.facing]); if (fx.placed && !fx.pt) fx.pt = S.t - fx.t0; } const first = (i, s) => { const q = L.find(r => r[i] === s); return q ? q[0] : null; };
  return { fx, a, b, L, shows, aUp: (L.find(r => r[1] !== 'down') || [null])[0], bUp: (L.find(r => r[2] !== 'down') || [null])[0], kneel: first(1, 'kneel') }; }
const all = { upFirst: 1 }, on = tackle({ lab: all }), off = tackle({ lab: { upFirst: 0 } });
t('he gets up while the runner lies there', on.fx.uf === 1 && on.aUp < 1 && on.bUp > 1.29, [on.aUp, on.bUp]);
t('never before his own fall is over', on.fx.upA >= real('fwd', 'A') + .05 - 1e-9 && on.fx.upA <= real('fwd', 'A') + .2 + 1e-9, [on.fx.upA, real('fwd', 'A')]);
t('he stands and does not kneel down again', on.kneel === null && on.L.filter(r => r[0] > on.fx.upA + .02).every(r => r[1] === 'stance' && r[3] === 'down'));
t('the runner gets up when he always did, and as he always did', on.bUp === off.bUp && on.L.length === off.L.length && on.L.every((r, i) => r[2] === off.L[i][2]));
t('switched off it is as it was: both at 1.3 s, through one knee', off.fx.uf === undefined && off.fx.upA === undefined && off.aUp === off.bUp && off.kneel > 1.29 && off.kneel < 1.33, [off.aUp, off.kneel]);
t('the end of it is the same', on.a.state === off.a.state && on.b.state === off.b.state && on.a.facing === off.a.facing);
t('nothing new on a man (it would travel with every film)', Object.keys(on.a).sort().join() === Object.keys(off.a).sort().join() && Object.keys(on.b).sort().join() === Object.keys(off.b).sort().join());
/* who does not */
const no = (n, o) => { const r = tackle({ lab: all, ...o }); t('not ' + n, !r.fx.uf, r.fx.upA); return r; };
no('out of a pile of three', { fx: { c2: { num: 9, side: 'd', state: 'run' } } }); no('with the old drawing', { fx: { v: undefined } }); no('off a big hit', { fx: { kind: 'hit' } }); no('when the ball came loose', { head: 'Fumble' }); no('on a turnover', { kind: 'to', head: 'Strip sack' }); no('on a touchdown', { kind: 'td' });
no('on a return', { S: { ret: 1 } }); no('on a knee', { S: { knee: 1 } }); no('when a team mate helps the runner up', { aw: { help: 1 } }); no('on a stop on fourth down', { down: 4, yards: 2 }); no('where he falls as long as the runner lies', { fx: { v: 'side' } });
/* and only where he is free to go: whoever the drawing leaves on top is still on top when it lets go of the tackler */
for (let d8 = 0; d8 < 8; d8++) no('when he was slung down with the runner in his lap, way ' + d8, { fx: { v: 'drag', d8, fl: d8 > 2 && d8 < 6 ? 1 : 0 } });
for (const v of ['fwd', 'front', 'ankle']) for (let d8 = 0; d8 < 8; d8++) { const fl = d8 > 2 && d8 < 6 ? 1 : 0, V = M.VAR[v]; M.build(V); const q = r => M.spot(V, { d8, fl }, r, V.len), dy = q('A').sy - q('B').sy, onTop = V.top.filter(z => V.len >= z[0]).pop()[1].slice(-1) === 'A', r = tackle({ lab: all, fx: { v, d8, fl } });
  t('nobody changes places with the man under him: ' + v + ' ' + d8, !!r.fx.uf === !(onTop && dy < -.5), [r.fx.uf, onTop, dy]); }
{ const r = no('when he has something to show', { fx: { flex: 1 } }); t('and then the show still starts', r.shows === 1, r.shows); } { const f = tackle({ lab: all, awm: 1 }); t('a man who is busy with a show is left to it', f.L.filter(r => r[0] > f.fx.upA + .02 && r[0] < 1.28).every(r => r[1] === 'down')); }
{ const r = tackle({ lab: all }), q = tackle({ lab: all }); t('the same tackle always looks the same', r.fx.upA === q.fx.upA); }
/* the film: fifteen pictures a second, and a man slides from his spot in one to his spot in the next. So where the drawing leaves them is known more than a fifteenth of a second before it lets go of anybody */
t('both have their spot a tenth of a second before he gets up', on.fx.pt <= on.fx.upA - 1 / 15 - 1 / 60 && on.fx.pt > .4, [on.fx.pt, on.fx.upA]); t('as before where nobody is early', Math.abs(off.fx.pt - 1.1) < .03, off.fx.pt);
{ const r = tackle({ fx: { flex: 1 } }); t('and before the man with a show gets up', r.fx.pt <= r.fx.upA - 1 / 15 - 1 / 60, [r.fx.pt, r.fx.upA]); }
/* the film stops 1.3 s after the whistle, by the clock on the wall: he is up by then, or he doesn't start */
{ const len = v => M.ups(M.VAR[v], { d8: 0, fl: 0 }).at(-1).C.len / 1.5; for (const v of ['fwd', 'front', 'ankle']) { let late = 0; for (let i = 0; i < 60; i++) { const r = tackle({ lab: all, fx: { v, d8: 0 }, ax: 3 + i * .37, ay: 12 + i * .91 }); late = Math.max(late, r.fx.upA + len(v) - end); } t('up before the film stops: ' + v, late < .02, late); }
  no('in the slow motion of a callout', { S: { slow: 5.02 + .5 } }); const q = tackle({ lab: all, S: { slow: 5.02 + .1 }, fx: { v: 'ankle' } }); t('a short one leaves the quickest of them time', q.fx.uf === 1 && q.fx.upA + len('ankle') <= end - .15 + .02, q.fx.upA); }
/* not every single time, and which one it is comes from where it was, not from the dice */
{ const was = Math.random; let dice = 0; Math.random = () => { dice++; return was(); }; let n = 0; const T = 400; for (let i = 0; i < T; i++) n += tackle({ num: 20 + i % 70, ax: 3 + i * .117 % 40, ay: 12 + i * .731 % 80 }).fx.uf ? 1 : 0; Math.random = was; t('most of them and not all of them', n > T * .8 && n < T * .97, n + ' of ' + T); t('no dice', dice === 0, dice); }
t('the drawings it is for: his fall is over well before the runner is up', ['fwd', 'front', 'ankle'].every(n => real(n, 'A') + .2 < end - .25), ['fwd', 'front', 'ankle'].map(n => real(n, 'A')));
console.log(ok + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
