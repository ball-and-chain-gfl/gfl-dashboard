/* THE PHONE DOESN'T GET IN THE WAY OF A GAME (12-30, round 5, job "phone").
 *
 *   NO RELOAD IN A GAME   a new build is found by asking, by coming back, by a
 *                         new worker taking over, or the read limit lifts: in
 *                         a game, on its final page or in a pack it waits, and
 *                         comes once, thirty quiet seconds after he is out
 *   THE SCREEN STAYS ON   while their drive runs from its film, and is let go
 *                         by every way out of it
 *   A LOSS IS LOWER       in the little squares of a head to head plaque, not
 *                         only red; the row stays as tall as it was
 *
 * The reload pieces are cut out of app.js and index.html as they stand and run
 * in a small made-up browser: its own clock, a server whose build can change,
 * a worker that installs and takes over, a page that is gone when it reloads
 * and boots again, and the season frame, which says what the game's own
 * screen() says. Their drive is the game's own pvpReplay() with a field that
 * does nothing and a made-up navigator.wakeLock.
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

/* ── the made-up browser ──  o.hold:false = with the switch off; o.app:false = index.html without this app.js; o.broken: app.js stops before it gets to the update block */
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
    if (o.broken && srv.etag === 1) { const h = {}; try { new Function(...Object.keys(args), 'h', 'h.f=updLater; throw 0;' + NL + UPD)(...Object.values(args), h); } catch (e) {} p.api = { updLater: h.f }; }
    else p.api = new Function(...Object.keys(args), src)(...Object.values(args));
    if (o.app !== false) window.updLater = p.api.updLater;     // a plain script's function is the window's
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
  ok('the home, the hub and Dynasty\'s pages are not', ['match', 'hub', 'dyn'].map(n => say(n)[2]), [false, false, false]);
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

  B = browser({ broken: 1 }); await B.go(10 * SEC); B.srv.etag++; B.srv.sw++; await B.focus(); await B.go(6 * SEC); const b8 = B.log.length;
  ok('a release whose app.js broke on its way down: the page takes the repair by itself, as today', [b8, typeof B.page().api.lift], [1, 'function']);

  B = browser(); await B.go(10 * SEC); B.season().screen('game'); B.srv.etag++; B.srv.sw++; await B.play(6 * MIN); B.screen('hub'); await B.go(5 * SEC); B.tap(); await B.focus(); await B.go(25 * SEC); const b9 = B.log.length; await B.go(10 * SEC);
  ok('out of it, and a touch on the site\'s own menu (a focus, and the new worker comes in): still thirty quiet seconds', [b9, B.log.length], [0, 1]);

  B = browser(); await B.go(10 * SEC); B.season().screen('final'); B.srv.etag++; await B.play(6 * MIN); B.page().frame = null; await B.go(5 * SEC); B.tap(); await B.go(31 * SEC);
  ok('signed out on the final page, the frame is gone: thirty seconds after his next touch', B.log.length, 1);

  B = browser({ app: false }); await B.go(10 * SEC); B.srv.sw++; await B.focus(); await B.go(4 * SEC);
  ok('a new index.html with an older app.js: as today', B.log.length, 1);
}

/* ═══ 73. THE SCREEN STAYS ON ═══ */
const ENV = R('public/season/match.js'), cut = lifter(new URL('../public/season/match.js', import.meta.url));
const WATCH = ['const LIT_FOR=', 'let litLeft=', 'const LITEV=', 'async function litTap(', "if(typeof addEventListener==='function')", 'function stayLit(', 'async function pvpReplay('].map(n => cut(n)).join(NL);
/* one drive of theirs, n plays of 8 seconds each. o.mode: how the phone answers when the screen is asked for */
function drive(o = {}) {
  let T = 0, n = 0, tapUp = -1e9; const timers = new Map(), log = { asked: 0, open: 0, most: 0, ended: 0, sim: 0, errs: 0 }, L = { win: {}, doc: {} };
  const later = (f, ms) => { timers.set(++n, { at: T + Math.max(0, +ms || 0), f }); return n; }, clear = k => timers.delete(k);
  const add = who => (ev, f) => { (L[who][ev] ||= new Set()).add(f); }, del = who => (ev, f) => { if (L[who][ev]) L[who][ev].delete(f); };
  const el = () => { const kids = {}; return { style: {}, className: '', innerHTML: '', textContent: '', remove() {}, appendChild() {}, querySelector: s => kids[s] ||= el() }; }, page = {}, $ = s => s === '#rpbar' ? page.bar || null : page[s] ||= el();
  const document = { hidden: false, createElement: () => page.bar = el(), addEventListener: add('doc'), removeEventListener: del('doc') };
  const locks = new Set(), lock = () => { const w = new Set(), l = { addEventListener: (e, f) => w.add(f), async release() { if (!locks.delete(l)) return; log.open--; w.forEach(f => f()); } }; locks.add(l); log.open++; log.most = Math.max(log.most, log.open); return l; };
  const wakeLock = { request(kind) { log.asked++; log.kind = kind; if (o.mode === 'iphone' && !log.yes) { if (T - tapUp > 5000) return new Promise((res, rej) => later(() => rej(new Error('NotAllowedError')), 40)); log.yes = 1; } if (o.mode === 'throws') throw new Error('no'); if (o.mode === 'refused') return Promise.reject(new Error('NotAllowedError')); return new Promise((res, rej) => later(() => document.hidden ? rej(new Error('hidden')) : res(lock()), o.slow || 5)); } };
  const navigator = o.mode === 'none' ? {} : { wakeLock }, window = o.lab ? { LAB: o.lab } : {}, P = { role: 'a', id: 'g', doc: { b: { name: 'X Y' } } }, M = { pvp: P, score: [0, 0], tos: 3, q: 1 };
  let film = null; const GAME = { filmPlaying: () => !!film, filmAbort() { const f = film; film = null; if (f) { clear(f.t); f.end(); } }, filmSpeed() {}, playFilm(F, op) { film = { end: op.onEnd, t: later(() => { film = null; op.onEnd(); }, o.film || 8000) }; } };
  const plays = Array.from({ length: o.n || 5 }, (_, i) => ({ kind: 'run', f: i, call: 'c', s: 5 })), d = { by: 'b', fk: 'k', start: 25, plays };
  const args = { M, GAME, MATCH: { cpuTick() {} }, $, document, navigator, window, LAB: o.lab, setTimeout: later, clearTimeout: clear, addEventListener: add('win'), removeEventListener: del('win'),
    view() {}, bug() {}, newDrive() {}, driveBar() {}, crest: () => '', esc: s => s, ini: s => s, ME: {}, CPU: {}, DR: { got: [] }, stPlay: () => false, stLab: () => null, rOf: () => ({}), filmId: () => 'f', unzipJ: async z => z,
    pvpGet: async () => o.nofilm ? null : { drives: [{ fk: 'k', z: plays.map(() => ({ fr: [1] })) }] }, replayEnd() { log.ended++; if (o.bad) throw new Error('bad'); }, pvpReplaySim() { log.sim++; } };
  const go = new Function(...Object.keys(args), WATCH + NL + 'return pvpReplay;')(...Object.values(args));
  const flush = () => new Promise(r => setImmediate(r)); let out = 0; const start = () => go(d).then(() => { out = 1; }, () => { out = 1; log.errs++; }); if (!o.wait) start();
  const B = { log, M, d, start, up() { tapUp = T; ['touchend', 'click'].forEach(e => [...(L.win[e] || [])].forEach(f => f({}))); }, isOut: () => out, listeners: () => (L.win.pointerdown || new Set()).size + (L.win.touchend || new Set()).size + (L.win.click || new Set()).size - 2 /* litTap's own two */ + (L.doc.visibilitychange || new Set()).size,
    async run(ms) { const end = T + ms; await flush(); for (;;) { let k = null, a = null; for (const [i, t] of timers) if (t.at <= end && (!a || t.at < a.at)) { k = i; a = t; } if (!a) break; T = Math.max(T, a.at); timers.delete(k); a.f(); await flush(); await flush(); } T = end; },
    touch() { [...(L.win.pointerdown || [])].forEach(f => f({})); }, skip() { B.touch(); page.bar.querySelector('#rp-sk').onclick(); },
    async hide() { document.hidden = true; [...locks].forEach(l => l.release()); [...(L.doc.visibilitychange || [])].forEach(f => f({})); await flush(); }, async show() { document.hidden = false; [...(L.doc.visibilitychange || [])].forEach(f => f({})); await flush(); } };
  return B;
}

head('73. the screen stays on while their drive runs');
{
  let B = drive(); await B.run(20 * SEC);
  ok('asked for once, and held while the plays run', [B.log.asked, B.log.kind, B.log.open, B.isOut()], [1, 'screen', 1, 0]);
  await B.run(25 * SEC);
  ok('the drive is over: given back, nothing left listening', [B.isOut(), B.log.ended, B.log.open, B.log.asked, B.listeners()], [1, 1, 0, 1, 0]);

  B = drive(); await B.run(10 * SEC); B.skip(); await B.run(1 * SEC);
  ok('Skip: given back', [B.isOut(), B.log.ended, B.log.open, B.log.asked, B.listeners()], [1, 1, 0, 1, 0]);

  B = drive(); await B.run(10 * SEC); B.M.pvp = null; const h0 = B.log.open; await B.run(8 * SEC);
  ok('he left the game: given back at the next play', [h0, B.isOut(), B.log.ended, B.log.open, B.listeners()], [1, 1, 0, 0, 0]);

  B = drive(); await B.run(10 * SEC); B.M.pvp = null; B.touch(); await B.run(100);
  ok('or at his next touch', [B.isOut(), B.log.open, B.listeners()], [0, 0, 0]);

  /* (12-30, the parts together) Leave is a tap itself, and the film does not end once he is gone: a minute of film left */
  B = drive({ film: 60 * SEC }); await B.run(10 * SEC); B.up(); B.M.pvp = null; const hL = B.log.open; await B.run(200);
  ok('the tap was Leave: given back at once, with nothing touched after it', [hL, B.isOut(), B.log.open, B.listeners()], [1, 0, 0, 0]);

  B = drive(); await B.run(10 * SEC); await B.hide(); const h1 = B.log.open; await B.run(5 * SEC); await B.show(); await B.run(1 * SEC);
  ok('another app: the phone takes it back; back again, it is asked for again', [h1, B.log.asked, B.log.open], [0, 2, 1]);
  await B.run(40 * SEC);
  ok('   and given back at the end', [B.isOut(), B.log.open, B.listeners()], [1, 0, 0]);

  B = drive({ n: 20 }); await B.run(119 * SEC); const h2 = B.log.open; await B.run(2 * SEC); const h3 = B.log.open; B.touch(); await B.run(1 * SEC);
  ok('two minutes without a touch: given back though the drive runs on; a touch, and it is asked for again', [h2, h3, B.isOut(), B.log.asked, B.log.open], [1, 0, 0, 2, 1]);

  B = drive({ n: 30 }); for (let i = 0; i < 6; i++) { await B.run(30 * SEC); B.touch(); }
  ok('touches in between: never more than one at a time, asked for once', [B.log.asked, B.log.open, B.log.most], [1, 1, 1]);

  B = drive({ slow: 3000 }); await B.run(1 * SEC); B.skip(); await B.run(1 * SEC); const h4 = [B.isOut(), B.log.open]; await B.run(5 * SEC);
  ok('it comes when the drive is over already: given back at once', [h4, B.log.most, B.log.open], [[1, 0], 1, 0]);

  const S = []; for (const mode of ['refused', 'throws', 'none']) { B = drive({ mode }); await B.run(45 * SEC); S.push([B.isOut(), B.log.ended, B.log.open, B.log.errs]); }
  ok('the phone says no, or has never heard of it: the drive runs as ever', S, [[1, 1, 0, 0], [1, 1, 0, 0], [1, 1, 0, 0]]);

  /* an iPhone's rule (WebKit, WakeLock.cpp): yes only within some seconds of a finger that came up, or when it has said yes on this page before */
  B = drive({ mode: 'iphone', wait: 1 }); await B.run(1 * SEC); B.up(); await B.run(60 * SEC); const i1 = [B.log.asked, B.log.open]; B.start(); await B.run(10 * SEC);
  ok('an iPhone: his tap before the drive asks and gives it back; the drive that starts by itself a minute later has it', [i1[1], B.log.open, B.isOut()], [0, 1, 0]);
  B = drive({ mode: 'iphone' }); await B.run(10 * SEC); const i2 = B.log.open; B.touch(); await B.run(20); B.up(); await B.run(1 * SEC); const i3 = B.log.open; await B.run(60 * SEC);
  ok('   no tap before it: refused, and the first tap in the film brings it, though the finger going down was refused', [i2, i3, B.log.most <= 2, B.log.open, B.listeners()], [0, 1, true, 0, 0]);
  B = drive({ mode: 'refused', wait: 1 }); for (let i = 0; i < 9; i++) { B.up(); await B.run(1 * SEC); } const i4 = B.log.asked; B.M.pvp = null; B = drive({ wait: 1 }); B.M.pvp = null; B.up(); await B.run(1 * SEC);
  ok('   a phone that always says no is asked six times, and nobody outside head to head', [i4, B.log.asked], [6, 0]);

  B = drive({ bad: 1 }); await B.run(45 * SEC);
  ok('something breaks: still given back', [B.isOut(), B.log.open, B.listeners()], [1, 0, 0]);

  B = drive({ lab: { wakeOn: 0 } }); await B.run(45 * SEC); const off = [B.log.asked, B.log.ended]; B = drive({ nofilm: 1 }); await B.run(1 * SEC);
  ok('switched off, and on the bars without a film: never asked for', [off, B.log.sim, B.log.asked], [[0, 1], 1, 0]);

  ok('nowhere else in the game', [ENV.split('stayLit(').length - 1, fs.readdirSync(new URL('../public/season/', import.meta.url)).filter(f => f.endsWith('.js') && R('public/season/' + f).includes('wakeLock'))], [2, ['match.js']]);
  ok('and the frame may ask', /class="season-frame" allow="[^"]*screen-wake-lock/.test(APP), true);
}

/* ═══ 74. A LOSS IS LOW AS WELL AS RED ═══ */
head('74. the squares of a head to head plaque');
{
  const css = R('public/season/index.html'), rule = sel => { const i = css.indexOf(sel + '{'); return i < 0 ? '' : css.slice(i + sel.length + 1, css.indexOf('}', i)); }, px = (t, k) => { const m = t.match(new RegExp('(?:^|;)' + k + ':(\\d+)px')); return m ? +m[1] : null; };
  const all = rule('.hs-sq i'), w = rule('.hs-sq .w'), l = rule('.hs-sq .l');
  ok('a win fills the square, a loss its lower half', [px(all, 'height'), px(w, 'height'), px(l, 'height'), px(l, 'margin-top')], [14, null, 7, 7]);
  ok('a line of nothing but losses is as tall as any other', px(l, 'height') + px(l, 'margin-top'), px(all, 'height'));
}

console.log(NL + (fail ? 'FAIL' : 'ok') + '  ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
