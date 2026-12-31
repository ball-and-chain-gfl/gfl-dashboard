/* THE PHONE DOESN'T GET IN THE WAY OF A GAME (12-30, round 5, job "phone").
 *
 *   NO RELOAD IN A GAME   a new build is found by asking, by coming back, by a
 *                         new worker taking over, or the read limit lifts: in
 *                         a game, on its final page or in a pack it waits, and
 *                         comes once, thirty quiet seconds after he is out
 *
 * The reload pieces are cut out of app.js and index.html as they stand and run
 * in a small made-up browser: its own clock, a server whose build can change,
 * a worker that installs and takes over, a page that is gone when it reloads
 * and boots again, and the season frame, which says what the game's own
 * screen() says.
 *
 * Run: node scripts/test-r5-phone.mjs
 */
import fs from 'fs';
import { lifter } from './lib/lift.mjs';

const NL = String.fromCharCode(10);
let pass = 0, fail = 0;
const ok = (name, got, want) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; console.log('  PASS  ' + name); return; }
  fail++;
  console.log('  FAIL  ' + name + NL + '          got  ' + g + NL + '          want ' + w);
};
const head = t => console.log(NL + t);
const R = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8').split(String.fromCharCode(13)).join('');
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('not found: ' + a + ' ... ' + b); return s.slice(i, j); };
const SEC = 1000, MIN = 60000;

/* ── what is cut out ── */
const APP = R('public/app.js'), grab = lifter(new URL('../public/app.js', import.meta.url));
const UPD = between(APP, 'const UPD_WATCH=', "window.addEventListener('resize',()=>{ clearTimeout(window._ddRsz)");
const SAYS = APP.split(NL).find(l => l.includes("'season-screen'"));
const LIFT = grab('let _fsLiftT=') + NL + grab('function fsLift(') + NL + APP.split(NL).find(l => l.includes("addEventListener('visibilitychange'") && l.includes('fsLift()'));
const INDEX = (s => s.slice(s.indexOf("if ('serviceWorker' in navigator)")))(between(R('public/index.html'), "if ('serviceWorker' in navigator)", '</script>'));
const SCREEN = between(R('public/season/index.html'), 'function screen(n){', '/* the film grain, made here */');

/* ── the made-up browser ──  o.hold:false = with the switch off; o.app:false = index.html without this app.js; o.dead = a release whose app.js stops halfway, before the part that updates */
function browser(o = {}) {
  let T = Date.UTC(2026, 11, 30, 20), n = 0, page = null, vis = 'visible';
  const T0 = T, timers = new Map(), log = [], store = new Map(), srv = { etag: 1, sw: 1 };
  const reg = { active: 1, installing: null }, INSTALL = o.install || 3000;      // longer than a page needs to come back, as in a real browser: today that makes two reloads
  const later = (f, ms, every, p) => { timers.set(++n, { at: T + Math.max(0, +ms || 0), f, every, p }); return n; };
  const fire = (p, who, ev) => (p[who][ev] || []).slice().forEach(f => f({ type: ev }));
  function boot() {
    const p = page = { win: {}, doc: {}, sw: {}, frame: null, gone: false };
    const on = who => (ev, f) => { (p[who][ev] ||= []).push(f); };
    const window = { addEventListener: on('win') };
    const document = { readyState: 'complete', addEventListener: on('doc'), get visibilityState() { return vis; }, querySelector: s => s === '.season-frame' ? p.frame : null };
    const Date_ = { now: () => T };
    const location = { origin: 'o', reload() { if (p.gone) return; p.gone = true; log.push((T - T0) / SEC); for (const [k, t] of timers) if (t.p === p) timers.delete(k); later(boot, 1500, 0, null); } };
    const r = { addEventListener() {}, async update() { if (srv.slow) await new Promise(q => later(q, srv.slow, 0, null)); if (srv.sw !== reg.active && !reg.installing) { reg.installing = srv.sw; later(() => { reg.active = reg.installing; reg.installing = null; if (page && !page.gone) fire(page, 'sw', 'controllerchange'); }, INSTALL, 0, null); } }, get installing() { return reg.installing; } };
    const navigator = { serviceWorker: { controller: {}, addEventListener: on('sw'), getRegistration: async () => r, register: async () => r } };
    const fetch = async () => ({ ok: true, headers: { get: h => h === 'etag' ? 'W/' + srv.etag : null } });
    const sessionStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, v) };
    const args = { window, document, navigator, fetch, location, sessionStorage, Date: Date_, setTimeout: (f, ms) => later(f, ms, 0, p), clearTimeout: k => timers.delete(k), setInterval: (f, ms) => later(f, ms, ms, p), addEventListener: on('win') };
    const src = 'let _seasonGame=false; const seasonNavSync=()=>{};' + NL + LIFT + NL + SAYS + NL + (o.hold === false ? UPD.replace('const SEA_HOLD=true;', 'const SEA_HOLD=false;') : UPD)
      + NL + 'return { updLater:typeof updLater==="function"?updLater:null, lift:due=>{ _fsLiftDue=due; _fsLiftT=setTimeout(fsLift,due-Date.now()); } };';
    if (o.dead) { try { new Function(...Object.keys(args), 'window.updLater=updLater; throw new Error("broken");' + NL + UPD)(...Object.values(args)); } catch (e) { p.dead = e.message; } }
    else { p.api = new Function(...Object.keys(args), src)(...Object.values(args));
      if (o.app !== false) window.updLater = p.api.updLater; }     // a plain script's function is the window's
    new Function(...Object.keys(args), INDEX)(...Object.values(args));
    fire(p, 'win', 'load');
  }
  const flush = () => new Promise(r => setImmediate(r));
  const B = {
    log, srv, page: () => page, now: () => (T - T0) / SEC,
    async go(ms) { const end = T + ms; await flush();
      for (;;) { let k = null, a = null; for (const [i, t] of timers) if (t.at <= end && (!a || t.at < a.at)) { k = i; a = t; } if (!a) break;
        T = Math.max(T, a.at); if (a.every) a.at += a.every; else timers.delete(k); a.f(); await flush(); await flush(); }
      T = end; },
    /* the game's page in its frame: screen() is the game's own */
    season() { const L = new Map(); page.frame = { L, contentWindow: { addEventListener: (ev, f) => { if (!L.has(ev)) L.set(ev, new Set()); L.get(ev).add(f); } } }; return B.screen('match'); },
    screen(name) { if (!page.frame) return B; const w = page.frame.contentWindow, p = page, parent = { postMessage: d => fire2(p, { origin: 'o', data: d, source: w }) };
      new Function('DYN', 'document', 'GAME', 'window', 'parent', 'location', SCREEN + ';screen(' + JSON.stringify(name) + ');')({ off() {} }, { querySelectorAll: () => [] }, { size() {} }, { parent }, parent, { origin: 'o' }); return B; },
    touch() { if (page.frame) (page.frame.L.get('pointerdown') || []).forEach(f => f({ type: 'pointerdown' })); return B; },
    listeners: () => (page.frame.L.get('pointerdown') || new Set()).size,
    tap() { fire(page, 'win', 'pointerdown'); return B; },
    async away(ms) { vis = 'hidden'; fire(page, 'doc', 'visibilitychange'); await B.go(ms); vis = 'visible'; fire(page, 'doc', 'visibilitychange'); await flush(); await flush(); },
    /* asleep: the clock goes on and nothing else does */
    async asleep(ms) { vis = 'hidden'; fire(page, 'doc', 'visibilitychange'); T += ms; vis = 'visible'; fire(page, 'doc', 'visibilitychange'); await flush(); await flush(); },
    async focus() { fire(page, 'win', 'focus'); await flush(); await flush(); },
    async play(ms, every = 12 * SEC) { for (let t = 0; t < ms; t += every) { B.touch(); await B.go(Math.min(every, ms - t)); } },
  };
  const fire2 = (p, e) => (p.win.message || []).forEach(f => f(e));
  boot();
  return B;
}

/* the four ways a reload comes: way(B) lets it happen, and is over a second after it would have */
const WAYS = {
  'a new build, found by asking every five minutes': async (B, wait) => { B.srv.etag++; B.srv.sw++; await wait(5 * MIN + 31 * SEC); },
  'a new build, found on coming back from another app': async (B, wait) => { B.srv.etag++; B.srv.sw++; await B.away(20 * SEC); await wait(1 * SEC); },
  'a new worker takes over, and nothing but the game is new': async (B, wait) => { B.srv.sw++; await B.focus(); await wait(4 * SEC); },
  'the read limit lifts': async (B, wait) => { B.page().api.lift(Date.UTC(2026, 11, 30, 20) + B.now() * SEC + 40 * SEC); await wait(41 * SEC); },
};

head('72. which pages of the game are busy: what screen() itself says');
{
  const B = browser(), said = []; B.season(); B.page().win.message.push(e => said.push(e.data));
  const say = n => { said.length = 0; B.screen(n); return said.map(d => [d.gfl, d.game, d.busy]).flat(); };
  ok('a game: full screen, and busy', say('game'), ['season-screen', true, true]);
  ok('its final page and a pack: busy, and the nav stays', [say('final'), say('draft')], [['season-screen', false, true], ['season-screen', false, true]]);
  ok('the home and the hub are not', ['match', 'hub'].map(n => say(n)[2]), [false, false]);
  ok('however often it says so, one listener on the frame', B.listeners(), 1);
}

head('72. each of the four ways, in a game and on the hub');
for (const [name, way] of Object.entries(WAYS)) {
  const at = {};
  for (const [who, o] of [['with it', {}], ['switched off', { hold: false }]]) {
    const H = browser(o); await H.go(10 * SEC); H.season().screen('hub'); await way(H, ms => H.go(ms)); at[who + ', hub'] = H.log.slice();
    const N = browser(o); await N.go(10 * SEC); await way(N, ms => N.go(ms)); await N.go(12 * MIN); at[who + ', no frame'] = N.log.slice();
    const G = browser(o); await G.go(10 * SEC); G.season().screen('game'); await way(G, ms => G.play(ms)); at[who + ', game'] = G.log.length;
    if (o.hold === false) continue;
    /* and on: two more minutes of the game, the final page, and then he is out of it */
    await G.play(2 * MIN); G.screen('final'); await G.go(40 * SEC); at.final = G.log.length;
    const out = G.now(); G.screen('hub'); await G.go(29 * SEC); at.soon = G.log.length; await G.go(5 * SEC); at.then = G.log.length; await G.go(12 * MIN); at.ever = G.log.length;
  }
  ok(name + ': on the hub it reloads as ever, to the second', [at['with it, hub'], at['with it, hub'].length > 0], [at['switched off, hub'], true]);
  ok('   in a game: today it does, now not at all, nor on the final page', [at['switched off, game'] > 0, at['with it, game'], at.final], [true, 0, 0]);
  ok('   out of it: nothing for 29 seconds, then one, and no second one', [at.soon, at.then, at.ever], [0, 1, 1]);
  ok('   without the season frame: the same as today, to the second', at['with it, no frame'], at['switched off, no frame']);
}

head('72. the rest of it');
{
  let B = browser(); await B.go(10 * SEC); B.season().screen('game'); B.touch(); B.srv.etag++; B.srv.sw++; await B.go(29 * MIN);
  const before = B.log.length; await B.go(2 * MIN);
  ok('a game put down: 29 minutes without a touch nothing, after 31 it has reloaded', [before, B.log.length], [0, 1]);

  B = browser(); await B.go(10 * SEC); B.season().screen('game'); B.touch(); B.srv.sw++; await B.focus(); await B.go(29 * MIN); const b1 = B.log.length; await B.go(2 * MIN);
  ok('the same when only the worker is new', [b1, B.log.length], [0, 1]);

  B = browser(); await B.go(10 * SEC); B.season().screen('game'); B.touch(); B.srv.etag++; await B.go(29 * MIN); B.touch(); await B.go(29 * MIN); const b2 = B.log.length; await B.go(2 * MIN);
  ok('one touch, and the half hour starts again', [b2, B.log.length], [0, 1]);

  B = browser(); await B.go(10 * SEC); B.season().screen('game'); B.touch(); B.srv.etag++; await B.away(20 * MIN); const b3 = B.log.length; await B.away(11 * MIN);
  ok('time in another app counts: back after 20 minutes the game stands, after 31 it does not', [b3, B.log.length], [0, 1]);

  B = browser(); await B.go(10 * SEC); B.season().screen('game'); B.srv.etag++; await B.play(6 * MIN); B.screen('hub'); await B.go(5 * SEC); await B.away(4 * SEC); await B.go(100);
  ok('out of it and back from another app: at once', B.log.length, 1);

  B = browser(); await B.go(10 * SEC); B.season().screen('game'); B.srv.etag++; await B.play(6 * MIN); B.screen('hub'); for (let i = 0; i < 6; i++) { await B.go(20 * SEC); B.touch(); } const b4 = B.log.length; await B.go(31 * SEC);
  ok('a thumb at work on the hub is heard too: it waits for a quiet moment', [b4, B.log.length], [0, 1]);

  B = browser(); await B.go(10 * SEC); B.season().screen('draft'); B.srv.etag++; await B.play(6 * MIN); B.screen('game'); await B.play(6 * MIN); const b5 = B.log.length; B.screen('match'); await B.go(31 * SEC);
  ok('from a pack into the game: nothing until he is home', [b5, B.log.length], [0, 1]);

  B = browser(); await B.go(10 * SEC); B.season().screen('game'); B.srv.etag++; B.touch(); await B.go(6 * MIN); for (let i = 0; i < 5; i++) { B.tap(); await B.go(40 * SEC); }
  ok('the game goes on behind another tab: still not', B.log.length, 0);

  B = browser(); await B.go(10 * SEC); B.season().screen('hub'); B.srv.etag++; B.srv.slow = 4 * SEC; await B.focus(); await B.go(2 * SEC); B.screen('game'); await B.play(2 * MIN);
  ok('a game begun while the new build is being fetched', B.log.length, 0);

  B = browser({ install: 1e9 }); await B.go(10 * SEC); B.season().screen('game'); B.srv.etag++; B.srv.sw++; await B.play(6 * MIN); B.screen('hub'); await B.go(74 * SEC); const b6 = B.log.length; await B.go(3 * SEC);
  ok('the new worker never takes over: it reloads all the same, three quarters of a minute later', [b6, B.log.length], [0, 1]);

  B = browser(); await B.go(10 * SEC); B.season().screen('game'); B.srv.etag++; B.srv.sw++; await B.play(6 * MIN); B.screen('hub'); await B.go(31 * SEC); B.screen('game'); await B.play(5 * MIN); const b7 = B.log.length; B.screen('hub'); await B.go(35 * SEC);
  ok('the next game begun while the new worker comes in: that one is left alone too', [b7, B.log.length], [0, 1]);

  B = browser({ app: false }); await B.go(10 * SEC); B.srv.sw++; await B.focus(); await B.go(4 * SEC);
  ok('a new index.html with an older app.js: as today', B.log.length, 1);

  B = browser({ dead: true }); await B.go(10 * SEC); const dead = B.page().dead; B.srv.sw++; await B.focus(); await B.go(4 * SEC);
  ok('a release that stopped app.js halfway: the next worker still reloads the page', [dead, B.log.length], ['broken', 1]);

  for (const [n, scr] of [['on the scores page', null], ['with the game\'s page open on its menu', 'match'], ['in the middle of a game', 'game']]) {
    const wake = async o => { const Z = browser(o); await Z.go(10 * SEC); if (scr) { Z.season().screen(scr); Z.touch(); } Z.srv.etag++; Z.srv.sw++; await Z.asleep(24 * 60 * MIN); const t = Z.now(); await Z.go(20 * MIN); return Z.log.map(x => +(x - t).toFixed(1)); }, on = await wake({});
    ok('the phone slept a day ' + n + ': renewed the moment it wakes, exactly as with the switch off', [on.length > 0 && Math.abs(on[0]) < 1, on], [true, await wake({ hold: false })]); }

  /* made-up evenings: any order of screens, touches, other apps, sleep and releases. Never a reload in a game touched in the last half hour, and nobody is left on an old version */
  let seed = 7, inGame = 0, stuck = 0, all = 0; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, pick = a => a[Math.floor(rnd() * a.length)];
  for (let g = 0; g < 60; g++) { B = browser({ install: pick([500, 3000, 9000, 30000]) }); await B.go(3 * SEC); let busy = false, last = 0, seen = 0;
    const go = async ms => { await B.go(ms); for (; B.log.length > seen; seen++) { all++; if (busy && B.log[seen] - last < 30 * 60 - .1) inGame++; busy = false; } };
    for (let k = 0; k < 40; k++) { const a = pick(['screen', 'screen', 'touch', 'play', 'tap', 'away', 'focus', 'quiet', 'release', 'sleep']); if (B.page().gone) { await go(2 * SEC); continue; }
      if (a === 'screen') { if (!B.page().frame) B.season(); const s = pick(['game', 'game', 'final', 'draft', 'hub', 'match']), was = busy; busy = /game|final|draft/.test(s); if (busy && !was) last = B.now(); B.screen(s); }
      if (a === 'play' || a === 'touch') for (let i = a === 'play' ? 20 : 1; i-- && B.page().frame;) { B.touch(); last = B.now(); await go((2 + rnd() * 20) * SEC); }
      if (a === 'tap') { B.tap(); await B.focus(); } if (a === 'focus') await B.focus(); if (a === 'quiet') await go(rnd() * 4 * MIN);
      if (a === 'away') await B.away((1 + rnd() * 600) * SEC); if (a === 'sleep') await B[pick(['away', 'asleep'])]((1 + rnd() * 9) * 60 * MIN);
      if (a === 'release') { B.srv.etag++; if (rnd() < .8) B.srv.sw++; } await go(rnd() * 3 * SEC); }
    await go(37 * MIN); const at = B.log.length; B.srv.etag++; B.srv.sw++; await go(37 * MIN); if (B.log.length === at) stuck++; }
  ok('sixty made-up evenings: no reload in a game, and nobody left on an old version', [inGame, stuck, all > 100], [0, 0, true]);
}

console.log(NL + (fail ? 'FAIL' : 'ok') + '  ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
