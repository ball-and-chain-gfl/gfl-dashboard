/* THE MENUS (12-23): public/season/menus.js run on its own, with stand-ins for the little it asks of the other files. Reads
   files only: no network, no database. node scripts/test-menus.mjs */
import fs from 'node:fs';
import vm from 'node:vm';
const rd = n => fs.readFileSync(new URL('../public/season/' + n, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (name, got, want = true) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) { pass++; console.log('  PASS  ' + name); } else { fail++; console.log('  FAIL  ' + name + '\n          got  ' + g + '\n          want ' + w); } };
const store = {};
const C = vm.createContext({ console, esc: s => String(s == null ? '' : s).replace(/</g, '&lt;'), crest: o => `<img alt="${o && o.name}">`, ME: { name: 'Me' }, pvpTid: () => '1', SLOTS: ['QB', 'RB', 'WR', 'WR', 'TE', 'D/ST'],
  sceneImg: (k, t, rain) => `<canvas data-art="${k || 'day'}"${rain ? ' data-rain="1"' : ''}></canvas>`, packHTML: t => `<div class="pk t-${t}"><b>GFL</b><span>${t}</span></div>`, POOL: [], isPurp: () => false, SHOT: id => id, PVP_NS: 'x_',
  tPrizeTxt: T => '$' + T.prize, pvpTermsHTML: () => '<div class="pv-terms"></div>', LG: null, DR: { i: 3, got: [1] }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, $: () => null, document: { querySelectorAll: () => [] } });
vm.runInContext(rd('menus.js') + ';globalThis.X={gmRow,mnFive,mnNext,mnTeams,mnOpps,mnTime,mnSky,mnPack,mnInvite,mnPrize,mnSeason,tourKeep,tourLast,newSeasonAsk,MN_TI};', C);
const X = C.X, words = h => h.replace(/<[^>]*>/g, '|').replace(/\s*\|[\s|]*/g, '|').replace(/^\||\|$/g, '');

console.log('\na game in the head-to-head list');
const g = o => Object.assign({ id: 'g1', opp: { tid: '2', name: 'Lebron’s 3rd Leg' }, role: 'a', st: 'active', n: 5, turn: '1', score: { a: 24, b: 17 }, time: 'dusk', wx: 'rain' }, o);
ok('your move, their move, the coin: the words it always had, and never a score', [g({}), g({ turn: '2' }), g({ toss: 1 }), g({ toss: 1, turn: '2' })].map(x => words(X.gmRow(x))), ['vs|Lebron’s 3rd Leg|Your move|Play', 'vs|Lebron’s 3rd Leg|Their move|Watch', 'vs|Lebron’s 3rd Leg|Coin toss · your call|Play', 'vs|Lebron’s 3rd Leg|Coin toss|Watch']);
ok('an invitation to you has its two buttons, one you sent has none, a declined one says so', [g({ st: 'invited', role: 'b' }), g({ st: 'invited', turn: '2' }), g({ st: 'declined', turn: '' })].map(x => words(X.gmRow(x))), ['vs|Lebron’s 3rd Leg|Invited you|Decline|See terms', 'vs|Lebron’s 3rd Leg|Invite sent', 'vs|Lebron’s 3rd Leg|Declined']);
ok('a final shows the score, yours first whichever side you were; a forfeit shows none', [g({ st: 'done', turn: '' }), g({ st: 'done', turn: '', role: 'b' }), g({ st: 'done', turn: '', ff: 'b' }), g({ st: 'done', turn: '', ff: 'a' })].map(x => words(X.gmRow(x))), ['24|17|Lebron’s 3rd Leg|Final|See it', '17|24|Lebron’s 3rd Leg|Final|See it', 'vs|Lebron’s 3rd Leg|They forfeited|See it', 'vs|Lebron’s 3rd Leg|You forfeited|See it']);
ok('the red edge is for your move alone', [g({}), g({ turn: '2' }), g({ st: 'invited', role: 'b' }), g({ st: 'done', turn: '1' })].map(x => /class="gm-g you/.test(X.gmRow(x))), [true, false, true, false]);
ok('it stands in the stadium it is played in', [/data-art="dusk" data-rain="1"/.test(X.gmRow(g({}))), /data-art="snow"/.test(X.gmRow(g({ wx: 'snow' }))), /data-art="night"/.test(X.gmRow(g({ wx: 'clear', time: undefined })))], [true, true, true]);

console.log('\nsetting a game up');
const P0 = { legend: 1, gold: 1, silver: 1, bronze: 2 };
ok('the pack opens on the five it always had', X.mnFive(P0), ['legend', 'gold', 'silver', 'bronze', 'bronze']);
{ const PK = [...X.mnFive(P0)], T4 = ['legend', 'gold', 'silver', 'bronze'], R = { pack: { ...P0 } }; let bad = 0; for (let n = 0; n < 400; n++) { const i = (n * 7) % 5; PK[i] = X.mnNext(PK[i], T4); T4.forEach(t => R.pack[t] = PK.filter(x => x === t).length); if (Object.values(R.pack).reduce((a, b) => a + b, 0) !== 5) bad++; }
  ok('however the packs are tapped there are five of them, saved under the same names', [bad, Object.keys(R.pack)], [0, ['legend', 'gold', 'silver', 'bronze']]); }
{ const seen = new Set(); let t = 'any'; for (let i = 0; i < 5; i++) { seen.add(t); t = X.mnNext(t, X.MN_TI); } ok('a spot steps through random and the four tiers, and back', [[...seen], t], [['any', 'bronze', 'silver', 'gold', 'legend'], 'any']); }
{ const R = { mode: 'spin', pos: ['any', 'any', 'any', 'any', 'any', 'any'], pack: { ...P0 }, dst: 'any', time: 'dusk', wx: 'clear' }, all = m => X.mnTeams(Object.assign({}, R, { mode: m }), X.mnFive(P0));
  ok('all five ways to build the teams are there with the values they save', [...all('spin').matchAll(/data-k="mode" data-v="([^"]+)"/g)].map(m => m[1]), ['spin', 'pos', 'pack', 'bank', 'gabe']);
  ok('five spots to tap, or five packs, or neither; no defense to set in a Gabe game', ['spin', 'pos', 'pack', 'bank', 'gabe'].map(m => [(all(m).match(/data-ps=/g) || []).length, (all(m).match(/data-pi=/g) || []).length, (all(m).match(/data-k="dst"/g) || []).length]), [[0, 0, 5], [5, 0, 5], [0, 5, 5], [0, 5, 5], [0, 0, 0]]);
  ok('time and weather keep their values', [[...X.mnTime(R).matchAll(/data-v="([^"]+)"/g)].map(m => m[1]), [...X.mnSky(R).matchAll(/data-v="([^"]+)"/g)].map(m => m[1])], [['day', 'dusk', 'night'], ['clear', 'rain', 'snow']]); }
ok('a manager you already have a game with is shown, with a football, and still taps', (h => [/class="mn-bl"/.test(h), /disabled/.test(h), (h.match(/<button/g) || []).length])(X.mnOpps([{ tid: '2', name: 'A', busy: true }, { tid: '3', name: 'B' }], o => o.tid === '3', 'data-o')), [true, false, 2]);
{ const pv = rd('pvp.js'), tr = rd('tour.js');
  ok('what is saved has not changed by a field: the rules, the game, the tournament', [
    pv.includes("rules={qlen:+R.qlen||420,mode:R.mode,pos:R.pos.slice(0,5).concat(R.dst),pack:{...R.pack},dst:R.mode==='gabe'?'legend':R.dst}"),
    pv.includes("g={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),v:1,created:Date.now(),status:'invited',time:R.time,wx:R.wx,rules,"),
    pv.includes("a:Object.assign(pvpMe(),{team}),b:{tid:o.tid,name:o.name,logo:o.logo,team:null},next:'a',drives:[],score:{a:0,b:0},toss:{}};"),
    tr.includes("size:n,invite:auto?'open':R.invite,invited:!auto&&R.invite==='direct'?R.invited.slice():[],seed:R.seed,rules,prize:tPrize(R.prize),status:'join',teams:{},order:[],games:[],hist:hist.slice(-30)}"),
    !/localStorage\.(set|remove)Item\((?!tourLastKey)/.test(rd('menus.js')) && !/pvpPut|pvpSave|pvpBoxSet|pvpBoxes|tourWrite|fetch\(/.test(rd('menus.js'))], [true, true, true, true, true]);
  ok('there is no browser box, drop-down or number box left on these pages', [/[^.\w]confirm\(/.test(rd('season.js') + tr + pv), /<select|type="number"/.test(pv.slice(pv.indexOf('async function pvpNew'), pv.indexOf('function toastS'))), /<select|type="number"/.test(tr.slice(tr.indexOf('function tourNew'), tr.indexOf('function tourCancel')))], [false, false, false]); }

{ const eng = rd('engine.js'), css = rd('index.html'), i = eng.indexOf('ASK_UP){'), j = eng.indexOf('return; }', i);
  ok('under a question the field holds still, a kick\'s needle too, and the stands go quiet', [i > 0, eng.slice(i, j).includes('Kk.m0+=ms'), eng.slice(i, j).includes('SND.idle(rdt)'), /update\(|runFx|filmTick/.test(eng.slice(i, j))], [true, true, true, false]);
  ok('the packs to tap are the foil packs of the pack screens: just the foil in a small picture, the crest over the tier in a row', [css.includes('#app .mn-md .pk .fpk-c{display:none;}'), css.includes('#app .mn-pk .pk[style] b{display:none;}')], [true, true]); }

console.log('\nan invite');
{ const h = m => X.mnInvite({ a: { name: 'Bismuth' }, time: 'day', wx: 'snow', rules: { mode: m, pos: ['gold', 'any', 'silver', 'legend', 'bronze', 'gold'], pack: { ...P0 }, dst: 'gold' } }), n = s => (s.match(/class="pk /g) || []).length;
  ok('the packs it comes with are drawn, and the defense’s; the terms are all still there', [n(h('spin')), n(h('pos')), n(h('pack')), n(h('bank')), n(h('gabe')), h('spin').includes('pv-terms'), h('spin').includes('id="pv-acc"') && h('spin').includes('id="pv-dec"')], [6, 6, 6, 6, 0, true, true]); }

console.log('\nthe home');
{ const T = undefined; ok('a phone that has never read the tournament has nothing saved', X.tourLast() === T, true); X.tourKeep(null); ok('then it remembers there is none', X.tourLast(), null);
  X.tourKeep({ id: 't1', status: 'groups', teams: { a: 1 }, games: [1, 2, 3] }); ok('or how one stood, and nothing else of it', [X.tourLast(), Object.keys(store)], [{ id: 't1', status: 'groups' }, ['gfl-tour-last-x_']]); }
{ const s = rd('season.js') + rd('hub.js') /* the league picker is drawn there (12-23) */, i = s.indexOf("$('#go').onclick"); ok('a season is only let go when its packs are opened: New season itself opens the league picker', [(s.match(/newSeason\(true\)/g) || []).length, (rd('menus.js').match(/newSeason\(true\)/g) || []).length, /newSeasonAsk\(/.test(s.slice(i, i + 200))], [0, 1, true]); }

console.log('\na double tap');
{ /* the page's own listeners, with a stand-in window: tap a button, it goes, Hike is under the thumb, tap again gap ms later. True = the second tap reached Hike */
  const tap = (txt, card, gap, fresh) => { const L = {}, on = (n, fn) => { L[n] = fn; }; let now = 1000; const el = (text, inCard) => { const e = { id: '', className: '', textContent: text, gone: false, getClientRects() { return this.gone ? [] : [1]; } }; e.closest = s => s === 'button' || s === 'button,.bt' ? e : s === '#scr-game' ? {} : (s === '#ban' || s === '#ban,.sty-go') && inCard ? {} : null; return e; };
    const D = Object.assign({}, C, { window: { addEventListener: on }, performance: { now: () => now }, requestAnimationFrame: fn => fn() }); if (fresh) D.BACK = { fresh: true }; vm.runInContext(rd('menus.js'), vm.createContext(D));
    const ev = target => ({ target, isTrusted: true, detail: 1, clientX: 5, clientY: 5, timeStamp: now, n: 0, stopImmediatePropagation() { this.n++; }, preventDefault() {} }), hit = target => { const p = ev(target), c = ev(target); L.pointerdown(p); L.click(c); return !p.n && !c.n; };
    const one = el(txt, card); hit(one); one.gone = true; now += gap; return hit(el('Hike', false)); };
  ok('the second tap on Touchback never snaps the ball, in any game; a later tap does', [tap('Touchback', true, 0), tap('Touchback', true, 250), tap('Touchback', true, 600)], [false, false, true]);
  ok('the kick you run back and the buttons of a play answer a quick tap as before', [tap('Return it', true, 100), tap('Return it', true, 100, true), tap('Next', false, 100)], [true, true, true]);
  ok('before the first snap of Run it back as well', [tap('Continue', true, 100, true)], [false]);
  ok('nor after any other card: the line, the two-point try, the extra point, overtime, the next card', ['Fair catch','Take the field','Your ball','Go for two','Kick the extra point','Your try','Next','Onside kick','Continue'].map(b => tap(b, true, 180)), Array(9).fill(false));
  ok('a tap that is meant, a moment later, counts', ['Go for two','Kick the extra point','Continue'].map(b => tap(b, true, 600)), [true, true, true]);
  /* (12-30) what comes up under a tap on the game itself: from (Next, the field, a scene) to (a card's button, a button of the final page, the scene that begins) */
  const under = (from, to, gap, dx) => { const L = {}; let now = 1000; const el = (id, inside) => { const e = { id, className: '', textContent: id, gone: false, getClientRects() { return this.gone ? [] : [1]; } }; e.closest = s => s.split(',').some(q => q === inside || q === '#scr-game' && inside !== '#scr-final button') || (inside && inside.endsWith(' button') || id === 'hike') && (s === 'button' || s === 'button,.bt') || inside && s.split(',').includes(inside.split(' ')[0]) ? e : null; return e; };
    vm.runInContext(rd('menus.js'), vm.createContext(Object.assign({}, C, { window: { addEventListener: (n, fn) => { L[n] = fn; } }, performance: { now: () => now }, requestAnimationFrame: fn => fn() })));
    const hit = (target, x) => { const mk = () => ({ target, isTrusted: true, detail: 1, clientX: x, clientY: 5, timeStamp: now, n: 0, stopImmediatePropagation() { this.n++; }, preventDefault() {} }), p = mk(), c = mk(); L.pointerdown(p); L.click(c); return !p.n && !c.n; };
    const a = el(...from); const first = hit(a, 5); a.gone = from[1] === '.sty-ro'; now += gap; return [first, hit(el(...to), 5 + (dx || 0))]; };
  const NEXT = ['hike', null], FIELD = ['fld', null], CARD = ['card', '#ban button'], ROW = ['rematch', '#scr-final button'], SCENE = ['ro', '.sty-ro'], HALF = ['half', '.sty-go button'];
  ok('12-30 the second tap on Next or on the field never answers the card that came up under it, nor ends the scene that began, nor presses what the final page has there', [[NEXT, CARD], [FIELD, CARD], [NEXT, HALF], [NEXT, SCENE], [SCENE, CARD], [SCENE, ROW]].map(([a, b]) => under(a, b, 150)), Array(6).fill([true, false]));
  ok('12-30 anywhere else on the screen, or a moment later, a tap goes on at once', [under(NEXT, SCENE, 60, 200), under(SCENE, ROW, 700), under(NEXT, CARD, 700), under(NEXT, NEXT, 100)], Array(4).fill([true, true])); }

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
