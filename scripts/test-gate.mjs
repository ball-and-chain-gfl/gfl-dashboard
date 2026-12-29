/* NOTHING IS PAINTED WHILE ANYTHING MOVES (12-27). node scripts/test-gate.mjs   no browser, no network, nothing written anywhere.
   The fault this is here for: four separate makers of pictures ran by timers and by the page's own clock, while the men ran back to the line, while the view zoomed out and while the ball was in the air. On a computer each took a
   thousandth of a second; on a phone it was every second frame. So here the whole game is played without a browser (scripts/lib/season-page.cjs): a menu, a matchup card, a dozen plays, a field goal and a touchdown. The clock stands
   still inside a frame and there is no requestIdleCallback, as on an iPhone; at 60, at 120 and (its battery saver) at 30 frames a second; once with drawings that take their time, once as an Android. What is made is counted, never timed. */
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const ME = fileURLToPath(import.meta.url);

if (process.argv[2] === '--play') {
  const P = createRequire(import.meta.url)('./lib/season-page.cjs'), { G, W: Win, Ev, step, flush, real, run, F, errs } = P, T0 = Date.now();
  (Win._l.load || []).forEach(f => f(new Ev('load')));
  for (let i = 0; i < 900; i++) { step(); if (i % 4 === 0) await flush(); if (i > 60 && i % 10 === 0) { await real(4); if (run("typeof quickGame==='function'&&typeof POOL!=='undefined'&&!!POOL&&POOL.length>0&&typeof DEFS!=='undefined'&&DEFS&&DEFS.length>0&&typeof ME!=='undefined'&&!!ME&&typeof MATCH!=='undefined'&&!!MATCH", 'ready')) break; } }
  const GAME = run('GAME', 'g'), MATCH = run('MATCH', 'g'), wait = ms => new Promise(r => G.setTimeout(r, ms)), $ = s => G.document.querySelector(s);
  const until = async (f, ms = 15000) => { const t = P.now(); while (P.now() - t < ms) { try { if (f()) return true; } catch (e) { } await wait(40); } return false; }, tap = async (re, ms = 8000) => { let b; await until(() => b = [...G.document.querySelectorAll('button')].find(b => re.test(b.textContent)), ms); if (b) b.click(); await wait(120); };
  /* how often the people behind a kick are painted while its needle runs */
  let kicks = 0, ran = 0; { const C = run('CROWD', 'c'), k = C.kick; C.kick = o => { const K = GAME.S.kick; if (K && K.st === 'meter') kicks++; return k(o); }; }
  const film = async () => { await wait(4000); run('window.quickDone=window.leaveGame=window.leaveDraft=()=>{}; quickGame(true);', 'q'); await wait(200); await tap(/game day/i); await tap(/kick off/i); await wait(2300); await tap(/kick off/i, 1500); await tap(/touchback/i, 1500); const S = GAME.S, M = MATCH.M; await until(() => S.hand && S.phase === 'pre', 6000);
    const sit = (yd, down) => { const b = $('#ban'); if (b) b.className = 'banner'; $('#scr-game').classList.remove('ban'); M.pend = null; GAME.fresh(); M.poss = 'me'; M.yd = yd; M.down = down; M.togo = Math.min(10, 100 - yd); S.kick = null; GAME.sit(yd, down, M.togo, 0); };
    for (let i = 0; i < 13; i++) { P.PLAY(i + 1); if (i === 5) { sit(80, 4); await wait(2500); const b = $('#fgk') || $('#fg'); if (b) b.click(); await until(() => S.kick && S.kick.st === 'meter', 3000); await wait(300); { const k = kicks, t = P.now(); await wait(1200); ran = (kicks - k) / (P.now() - t) * 1000; } const o = $('#fgm'); if (o) o.dispatchEvent(new Ev('pointerdown', { bubbles: true })); await until(() => !S.kick || S.kick.held, 9000); await wait(1500); continue; }
      if (i % 4 === 0 || i === 6 || i === 11 || S.phase !== 'pre' && S.phase !== 'regroup') sit(i === 11 ? 94 : [30, 86, 55, 70][i / 4 & 3], 1);
      await until(() => S.phase === 'pre', 8000); await wait(2600); { const b = $(i % 3 === 2 ? '.k-run' : '.k-pass'); if (b) b.click(); } await wait(350); { const c = [...G.document.querySelectorAll('.four4 button')], b = c[(i * 3 + 1) % c.length]; if (b) b.click(); } await wait(900); S.fourth = false; GAME.hike(); await until(() => S.phase === 'live', 3000);
      if (i === 11) { await until(() => S.carrier && S.t > .8, 2500); for (const p of S.P) if (p.side === 'd') { p.x = 2; p.y = 60; } }
      if (!S.runCall) { await until(() => S.t > 1.35 || S.phase !== 'live', 9000); if (S.phase === 'live' && S.ball.holder === S.QB) { const r = S.rec.filter(q => q.route && !q.down).sort((a, b) => b.y - a.y)[i % 2] || S.rec[0], [x, y] = GAME._toS(r.x, r.y + 4); S.qThrow = { px: x, py: y, power: .25, r: null }; } }
      await until(() => S.phase === 'done', 14000); await wait(1600); if (M.pend && M.pk && M.pk.t === 'drive') { M.down = 1; M.togo = Math.min(10, 100 - M.yd); GAME.hike(); await until(() => S.phase === 'regroup' || S.phase === 'pre', 2500); } } };
  let over = false; film().then(() => { over = true; }, e => { over = true; errs.push(String(e && e.stack || e).slice(0, 300)); }); for (let q = 0; !over && Date.now() - T0 < 90000;) { step(); if (++q % 2 === 0) await flush(); }
  /* the gate decides before the picture is drawn, so it goes by how the frame before ended */
  const ahead = f => Math.max(f.ab, f.ac) + f.as, R = { errs, over, plays: new Set(F.map(f => f.pl)).size, parts: {}, bad: [], ran, folk: 0, two: 0, slabs: 0, rest: 0, made: 0, empty: 0, card: 0, menu: 0 }, REST = /^(choosing|card|menu|load|whistle|kick held)$/;
  let done = 0, rest = 0; F.forEach((f, i) => { const p = F[i - 1] || f, n = ahead(f), g = R.parts[f.ph] || (R.parts[f.ph] = [0, 0, 0]); g[0]++; g[1] += n; g[2] += f.base - f.ab; done = p.ph === 'whistle' ? done + f.g : 0; const page = /^(card|menu|load)$/.test(p.ph);
    if (n && !(p.need === 3 && f.strip && !f.ab)) { if (!REST.test(p.ph) || !page && (p.men > .02 || p.v > .05) || p.ph === 'whistle' && done < 1400) R.bad.push(p.ph + ' ' + i + ' men ' + p.men.toFixed(3) + ' view ' + p.v.toFixed(3) + ' after ' + Math.round(done)); }
    if (!page && !/^(card|menu)$/.test(f.ph)) { const jump = i && f.cuts !== p.cuts; if (n + (jump ? 0 : f.slab + f.ez) > (process.env.FPS === '30' ? 2 : 1) && !(f.pl !== p.pl)) R.two++; if (!n) R.folk = Math.max(R.folk, f.cast); if (!jump && f.slab > 1) R.slabs++; if (p.ph === 'choosing' && f.ph === 'choosing' && f.md === 1) { R.rest += f.g; R.made += n + f.slab + f.ez; } } if (f.ph === 'card') R.card += n; if (f.ph === 'menu') R.menu += n;
    if (f.need === 3) R.empty += f.g; });
  R.bad = [R.bad.length, ...R.bad.slice(0, 5)]; process.send(R, () => process.exit(0)); await new Promise(() => { });
}

let pass = 0, fail = 0; const ok = (name, got, want) => { const a = JSON.stringify(got), b = JSON.stringify(want); if (a === b) { pass++; console.log('  PASS  ' + name); } else { fail++; console.log('  FAIL  ' + name + '\n        got  ' + a + '\n        want ' + b); } };
const play = env => new Promise(r => { let R = null; const c = fork(ME, ['--play'], { env: { ...process.env, SEED: process.env.SEED || '5', ...env }, execArgv: ['--max-old-space-size=1500'] }); c.on('message', m => { R = m; }); c.on('exit', () => r(R || { errs: ['it stopped'], parts: {}, bad: [-1] })); });
const HOW = [['60 frames a second, a clock that stands still, no requestIdleCallback', { FPS: 60 }], ['120 frames a second, the same', { FPS: 120 }], ['a slow iPhone: every drawing takes five thousandths', { FPS: 60, COST: 5 }], ['an Android at 120: with requestIdleCallback and a finer clock', { FPS: 120, RIC: 1 }], ['30 frames a second: the battery saver', { FPS: 30 }]];
const L = await Promise.all(HOW.map(h => play(h[1]))); const per = [];
HOW.forEach(([name], i) => { const R = L[i], q = R.parts, sum = (re, k) => Object.entries(q).filter(([p]) => re.test(p)).reduce((s, [, v]) => s + v[k], 0); console.log(name); if (process.env.SEE) console.log(JSON.stringify(R));
  ok('  a game goes through: menu, card, thirteen plays with a kick and a touchdown, every part of a play was there, no error', [R.errs, R.over, R.plays, ['menu', 'card', 'choosing', 'first second', 'air mid', 'run', 'whistle', 'walk back', 'kick'].filter(p => !q[p])], [[], true, 14, []]);
  ok('  nothing is made ahead while a man or the view moves, in a play, in a kick, on the way back to the line, or in the moment after the whistle', R.bad, [0]);
  ok('  and while he chooses one piece a frame in all (two at thirty a second), the stand and the end zones among them', [R.two, R.slabs], [0, 0]);
  ok('  somebody round the field nobody has seen yet is painted as the view opens on him, one a frame (and the man with the marker, who is never left out)', R.folk <= 2, true);
  ok('  behind the card and on the menu page it is busy, and with the men set it is too', [R.card > 300, R.menu > 100, R.made > 300], [true, true, true]);
  ok('  so little is left for the frames that count: from the snap to the catch, on the run and on the way back', [sum(/^(first second|pocket|air|run)/, 2) < 450, sum(/^walk back/, 2) < 40], [true, true]);
  ok('  the stand has people in it from the first picture of it', R.empty, 0); per.push(R.made / R.rest * 1000); });
console.log('a screen that shows twice as many'); ok('  gets no more made in a second than the other, nor more of the people behind a kick while its needle runs', [per[1] <= 61, per[1] < per[0] * 1.15, L[1].ran < L[0].ran * 1.25, L[0].ran > 20], [true, true, true, true]);
console.log('a screen that shows half as many'); ok('  gets as much', per[4] > per[0] * .85, true);
console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
