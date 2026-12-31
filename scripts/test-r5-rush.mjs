/* THE RUSH AFTER THE THROW (12-30): the man who is on the passer as he lets go hits him, a later one pulls up (81), and two of the defense are not drawn inside each other (82). */
import fs from 'node:fs'; import vm from 'node:vm';
const rd = f => fs.readFileSync(new URL('../docs/season-mode/' + f, import.meta.url), 'utf8').split(String.fromCharCode(13)).join(''), E = rd('v6-engine.js'), M = rd('v6-moves.js'), P = rd('v6-pace.js');
let pass = 0, fail = 0; const ok = (n, c, i = '') => { if (c) { pass++; return; } fail++; console.log('  FAIL  ' + n + (i !== '' ? '\n          ' + i : '')); };
const i0 = E.indexOf('  const freeR=e=>'), i1 = E.indexOf('  /* THE SIDELINE. Every time'), SRC = E.slice(i0, i1);

/* what it may touch */
ok('the block is found', i0 > 0 && i1 > i0);
ok('no dice of the game', !/Math\.random|\bdraws\b/.test(SRC));
ok('nobody is moved, slowed or put down', !/\b(e|q|Q|a|b)\.(x|y|vx|vy|down|spd|state|tx|ty)\s*[-+*\/]?=[^=]/.test(SRC), (SRC.match(/\b(e|q|Q|a|b)\.(x|y|vx|vy|down|spd|state|tx|ty)\s*[-+*\/]?=[^=]/) || [])[0]);
ok('armed once, as the last line of the throw; run right after the handoff', (E.match(/\bhitArm\(/g) || []).length === 2 && (E.match(/hitTick\(t\)/g) || []).length === 2 && /hoTick\(t\); hitTick\(t\);/.test(E));
ok('the drawing asks for the place once a man', /const mo=offOf\(p\), \[x,y\]=toS\(p\.x\+\(mo\?mo\[0\]:0\)/.test(E));
ok('one new piece, one way (the other is its mirror)', /xBack:\['7',\.42\]/.test(E) && /xone\('xBack','hit','7',\{len:\.42/.test(M) && /'xBack'/.test(M.slice(M.indexOf('SOLO=new Set'), M.indexOf('SOLO=new Set') + 90)) && /\*xBack\.7/.test(P));
ok('its pictures are made ahead', fs.readFileSync(new URL('../docs/season-mode/men.bin', import.meta.url)).length > 1e5);

/* the block by itself, with men that are only places */
function world(lab = {}, has = () => true) {
  const go = [], LAB = lab, S = { t: 1, P: [], ball: { holder: null, air: { to: { x: 0, y: 20 } } }, phase: 'live', thrown: true, carrier: null }, W = { MOVES: { has1: has, off: () => null } };
  const c = { S, W, window: W, MOVES: W.MOVES, WeakMap, Map, Math, KNOB: (k, d) => LAB[k] ?? d, dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y), clamp: (x, a, b) => Math.max(a, Math.min(b, x)), xMix: () => c.mix, mix: .2,
    xWay: (dx, dy) => ((Math.round(Math.atan2(dy, dx) * 4 / Math.PI) % 8) + 8) % 8, xGo: (p, n, w) => { p.xk = n; p.xt0 = S.t; p.xd = w; go.push([n, w, +S.t.toFixed(2), p]); return true; }, xOff: p => { p.xk = undefined; }, xOn: p => S.t - p.xt0 < .43 };
  vm.createContext(c); vm.runInContext(SRC + '\nthis.F={hitArm,hitTick,offOf};', c); return { ...c.F, S, go, c, LAB };
}
const D = (x, y, vx = 0, vy = 0, o = {}) => ({ side: 'd', state: 'run', x, y, vx, vy, num: 90 + (x * 3 | 0), ...o }), QB = (o = {}) => ({ side: 'o', state: 'throw', x: 0, y: 0, vx: 0, vy: 0, num: 12, throwStyle: 'jump', ...o });
const play = (w, Q, men, T = 1.2, each) => { w.S.P = [Q, ...men]; w.S.QB = Q; const t0 = w.S.t; w.hitArm(Q, .09); for (let i = 1; i <= T * 60; i++) { w.S.t = t0 + i / 60; if (w.S.t > t0 + .36 && Q.state === 'throw') Q.state = 'stance'; w.hitTick(w.S.t); each && each(i / 60); } return w.go.map(g => g[0]); };
const names = (lab, Qo, men, set, has) => { const w = world(lab, has); set && set(w); return play(w, QB(Qo), men(), 1.2).join(); };

ok('a man on him as he throws hits him, and he is rocked after the throw', names({}, {}, () => [D(.8, 0, -3, 0)]) === 'xShove,xBack', names({}, {}, () => [D(.8, 0, -3, 0)]));
{ const w = world(); play(w, QB(), [D(.8, 0, -3, 0)]); ok('the hit begins as the ball leaves his hand, not a moment later', Math.abs(w.go[0][2] - 1.09) < .02, w.go[0][2]); ok('he goes back the way he is pushed', w.go[1][1] === 7 && (() => { const v = world(); play(v, QB(), [D(-.8, 0, 3, 0)]); return v.go[1][1] === 5; })()); ok('and nothing stays on them', w.S.P.every(p => !p.xk) && w.S.lh === null); }
ok('a man a step too late pulls up and never hits', names({}, {}, () => [D(1.3, 0, -5, 0)]) === 'xPull');
ok('that one is every second throw', names({}, {}, () => [D(1.3, 0, -5, 0)], w => { w.c.mix = .7; }) === '');
ok('from behind him: no hit', !/xShove/.test(names({}, {}, () => [D(0, -.8, 0, 3)])));
for (const [n, Qo, set] of [['a throw on the run', { throwStyle: 'run' }], ['a flea flicker', {}, w => { w.S.flea = true; }], ['a handoff still going', {}, w => { w.S.hx = {}; }], ['a ball batted down at once', {}, w => { w.S.ball.air = null; }]]) ok('nothing on ' + n, names({}, Qo, () => [D(.8, 0, -3, 0)], set) === '');
for (const [n, o] of [['down', { down: true }], ['blocked', { blocked: true }], ['in a scene', { fxd: 1 }], ['in a scene of two', { seqd: 1 }]]) ok('not by a man who is ' + n, names({}, {}, () => [D(.8, 0, -3, 0, o)]) === '');
ok('without its pictures nothing begins', names({}, {}, () => [D(.8, 0, -3, 0)], null, () => false) === '');
ok('two of them at the most', names({}, {}, () => [D(.8, 0, -3, 0), D(1.3, 0, -5, 0), D(-1.3, 0, 5, 0), D(0, 1.3, 0, -5)]).split(',').filter(x => x !== 'xBack').length === 2);
ok('off with its switch', names({ lateHit: 0 }, {}, () => [D(.8, 0, -3, 0)]) === '');
{ const w = world(), Q = QB(), d = D(.8, 0, -3, 0); let min = 9, jump = 0, was = null; play(w, Q, [d], .5, t => { d.x -= t < .25 ? .05 : 0; const o = w.offOf(d) || [0, 0], X = d.x + o[0], Y = d.y + o[1]; if (t > .2) min = Math.min(min, Math.hypot(X, Y)); if (was !== null && t > .05) jump = Math.max(jump, Math.abs(X - was)); was = X; }); ok('he is drawn at arm\'s length, not in him', min > .75, min); ok('and gets there without a jump', jump < .35, jump); ok('with nothing written on him but the piece', Object.keys(d).every(k => ['side', 'state', 'x', 'y', 'vx', 'vy', 'num', 'xk', 'xt0', 'xd'].includes(k)), Object.keys(d).join()); }

/* two men apart */
const apart = (men, o = {}, lab = {}, T = 30) => { const w = world(lab); w.S.thrown = false; w.S.QB = QB({ x: 0, y: -9 }); w.S.ball = { holder: o.H || w.S.QB, air: null }; w.S.phase = o.phase || 'live'; w.S.P = [w.S.QB, ...men, ...(o.H ? [o.H] : [])]; let r, first; const X = men.map(m => m.x); men[men.length - 1].x += 3; for (let i = 1; i <= T; i++) { if (i === 5) men.forEach((m, j) => { m.x = X[j]; }); w.S.t = 1 + i / 60; r = men.map(m => { const q = w.offOf(m); return [m.x + (q ? q[0] : 0), m.y + (q ? q[1] : 0)]; }); if (i === 5) first = Math.abs(r[1][0] - r[0][0]); } return { gap: Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]), r, first }; };
{ const a = apart([D(5, 5), D(5.1, 5)]); ok('two in one stand beside each other', a.gap > .9 && a.gap < 1.1, a.gap); ok('over a tenth of a second, not at once', a.first < .5, a.first); ok('each at most half a yard', Math.abs(a.r[0][0] - 5) <= .5 && Math.abs(a.r[1][0] - 5.1) <= .5); }
ok('a yard apart: left alone', apart([D(5, 5), D(6.05, 5)]).gap.toFixed(3) === '1.050');
ok('at the ball carrier a man is where he is', (() => { const H = { side: 'o', state: 'run', x: 5, y: 6 }; const a = apart([D(5, 5), D(5.1, 5)], { H }); return a.gap < .11; })());
for (const [n, o] of [['down', { down: true }], ['blocked', { blocked: true }], ['in a scene', { fxd: 1 }], ['in a piece of his own', { xk: 'xHand', xt0: 1 }]]) ok('not a man who is ' + n, apart([D(5, 5, 0, 0, o), D(5.1, 5, 0, 0, o)]).gap < .11);
ok('not before the snap', apart([D(5, 5), D(5.1, 5)], { phase: 'pre' }).gap < .11);
ok('never the offense', apart([{ ...D(5, 5), side: 'o' }, { ...D(5.1, 5), side: 'o' }]).gap < .11);
ok('off with its switch', apart([D(5, 5), D(5.1, 5)], {}, { apart: 0 }).gap < .11);
console.log(fail ? `\n${fail} FAILED, ${pass} passed` : `all ${pass} passed`); process.exit(fail ? 1 : 0);
