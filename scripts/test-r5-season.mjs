/* ROUND 5, THE PARTS TOGETHER (12-30): what was found playing the joined round through a season, on the game's own lines.
 *   THE CUT AND THE SHUFFLE   nobody shows another way for one picture while a runner cuts or the man across from him shuffles (KNOB faceFix)
 *   A MAN RUN OVER            lies where his scene left him from the first picture on, not on his real spot for one
 *   THE DOWN LINE             your first and ten is written again after their drive, also when it is the same one as before
 * Run: node scripts/test-r5-season.mjs     SRC=<another public/season folder> runs it on another copy */
import fs from 'node:fs'; import path from 'node:path';
const DIR = process.env.SRC || new URL('../public/season', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), rd = f => fs.readFileSync(path.join(DIR, f), 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0; const ok = (n, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) { pass++; console.log('  PASS  ' + n); } else { fail++; console.log('  FAIL  ' + n + '\n          got  ' + g + '\n          want ' + w); } };
const cut = (s, a, z) => { const i = s.indexOf(a), j = s.indexOf(z, i + a.length); if (i < 0 || j < 0) throw new Error('not in the page: ' + (i < 0 ? a : z)); return s.slice(i, j); };
const en = rd('engine.js');

console.log('THE CUT AND THE SHUFFLE');
{ const src = cut(en, 'const sp=Math.hypot(p.vx,p.vy); if(p===carrier&&S.cut&&t<S.cut.until+.12)', '      feet(p,sp,t,dt,carrier,hold);'), f8 = cut(en, 'function face8(vx,vy,cur){', '\n  const FACE='), F8 = 'const FACE8=' + en.match(/FACE8=(\[[^\]]+\])/)[1] + ';';
  const step = L => new Function('p', 't', 'carrier', 'S', 'KNOB', F8 + f8 + ';' + src), go = (L, who) => { const f = step(L), S = { cut: who === 'runner' ? { until: 2 } : null }, p = { pos: 'RB', side: 'o', vx: -6, vy: .6, facing: 'left', x: 0, y: 4 }; if (who === 'across') Object.assign(p, { pos: 'LB', side: 'd', mir: 2, mirC: { y: 0 } });
    const w = []; for (let i = 0; i < 60; i++) { f(p, 1 + i / 60, who === 'runner' ? p : null, S, (k, d) => L[k] != null ? L[k] : d); w.push(p.facing); } return w.filter((x, i) => i > 1 && w[i - 2] === x && w[i - 1] !== x).length; };
  ok('a runner who cuts to the side for a second: not one picture of his back; switched off some nine', [go({}, 'runner'), go({ faceFix: 0 }, 'runner') > 6], [0, true]);
  ok('the man who shuffles across from him: the same', [go({}, 'across'), go({ faceFix: 0 }, 'across') > 6], [0, true]); }

console.log('A MAN RUN OVER');
{ const mv = rd('moves.js'), src = cut(mv, 'off(p){', ' };'), MEN = new WeakMap(), M = new Function('MEN', 'LIE', 'return {' + src + '};')(MEN, new Set(['down', 'downB', 'dive'])), p = { mox: -1.9, moy: .2, mvt: 3.06, state: 'down' }, at = () => M.off(p);
  const first = at(); MEN.set(p, { mvt: 3.06, k: 1 }); const next = at(); MEN.set(p, { mvt: 3.06, k: null }); const up = at(); MEN.set(p, { mvt: 1.2, k: null }); const again = at();
  ok('the picture after the scene and the one after that: the same place', [first, next], [[-1.9, .2], [-1.9, .2]]);
  ok('up again he is on his real spot; run over a second time, where that one left him', [up, again], [null, [-1.9, .2]]);
  p.state = 'run'; MEN.delete(p); ok('a man on his feet is never drawn off it by this', at(), null); }

console.log('THE DOWN LINE');
{ const mt = rd('match.js'), one = a => cut(mt, a, '\n'), them = cut(mt, 'function ddThem(st){', ' bug(); }') + ' bug(); }', el = { h: '', n: 0, firstChild: null, get innerHTML() { return this.h; }, set innerHTML(v) { this.h = v; this.n++; this.firstChild = {}; } },
    M = { yd: 25, down: 1, togo: 10, oppO: 84, oppD: { n: 'X', r: 78, season: 2022 }, tos: 3 },
    G = new Function('M', '$', 'let ddAuto=false; const GAME={}, bug=()=>{}, kickTo=()=>0, nflImg=()=>"", esc=x=>x, strip=(a,b)=>a+"/"+b, ord=n=>n+"th", mine=y=>"your "+y, theirs=y=>"their "+y, SIM={myD:()=>80};' + one('const setHTML=(el,h)=>') + '\n' + one('function ddMe(){') + '\n' + them + '\nreturn {ddMe,ddThem};')(M, () => el);
  G.ddMe(); const a = el.innerHTML; G.ddThem({ down: 2, yd: 96, togo: 4 }); const b = el.innerHTML; G.ddMe(); const n = el.n; G.ddMe();
  ok('first and ten on the 25, their drive to the goal line, first and ten on the 25 again: the line says so, and is not written twice', [/1th/.test(a), /2th/.test(b) && /Goal/.test(b), el.innerHTML === a, el.n - n], [true, true, true, 0]); }

console.log((fail ? 'FAILED  ' : 'ok  ') + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
