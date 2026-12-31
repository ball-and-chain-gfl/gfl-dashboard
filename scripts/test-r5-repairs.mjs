/* ROUND 5, THE REPAIRS (12-30): the pages' own code on small stand-ins. Each repair with its switch on, and off: off it has to show the fault, or the test proves nothing.
 *
 *   THE WAY HE FACES   in the step a man breaks into a run he is shown the way he goes (KNOB faceFix)
 *   THE WHISTLE        a hold, a press and the holes go with it, a drawn route does not (KNOB endHold)
 *   HOME AND AWAY      half and half, never more than two in a row, the same pairs in the same weeks (LAB fairHome)
 *   A QUESTION         the second tap of a double tap does not answer it (LAB askTwo)
 *   A SLOW LINE        a game is only gone into while the page it was tapped on is up (LAB openStill)
 *   THE PICTURE        a tournament game goes by its round, never Final twice (LAB tourName)
 *   THEIR TOUCHDOWN    how long its film may go on (LAB quietEnd)
 *
 * Run: node scripts/test-r5-repairs.mjs     nothing is read from or written to the database
 *      SRC=<another public/season folder> runs the same on another copy (one without the switches fails, which is the fault)
 */
import fs from 'node:fs'; import path from 'node:path';
const NL = String.fromCharCode(10), DIR = process.env.SRC || new URL('../public/season', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), rd = f => fs.readFileSync(path.join(DIR, f), 'utf8').replace(/\r\n/g, NL);
let pass = 0, fail = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) { pass++; console.log('  PASS  ' + name); return; } fail++; console.log('  FAIL  ' + name + NL + '          got  ' + String(g).slice(0, 700) + NL + '          want ' + String(w).slice(0, 700)); };
const group = async (n, f) => { console.log(n); try { await f(); } catch (e) { fail++; console.log('  FAIL  ' + n + ': ' + (e && e.message)); } };
const cut = (s, a, z) => { const i = s.indexOf(a), j = s.indexOf(z, i + a.length); if (i < 0 || j < 0) throw new Error('not in the page: ' + (i < 0 ? a : z)); return s.slice(i, j); };
const en = rd('engine.js'), se = rd('season.js'), mn = rd('menus.js'), pv = rd('pvp.js');
const run = (src, env, ret) => { const e = new Proxy(env, { has: (o, k) => typeof k === 'string' && k !== 'arguments' && (k in o || !(k in globalThis)), get: (o, k) => k === Symbol.unscopables ? undefined : o[k], set: (o, k, v) => { o[k] = v; return true; } }); return new Function('$env', 'with($env){' + NL + src + NL + ';return (' + ret + ');}')(e); };
const knob = L => (k, d) => L[k] != null ? L[k] : d;

await group('THE WAY HE FACES', () => {
  const src = cut(en, '  function feet(p,sp,t,dt,c,hold){', NL + '  /* '), f8 = (x, y) => (y > .4 ? 'up' : y < -.4 ? 'down' : '') + (x > .4 ? 'Right' : x < -.4 ? 'Left' : '');
  const go = (L, o) => { const S = { P: [], ball: { holder: null, air: null } }, p = Object.assign({ side: 'd', pos: 'CB', role: 'man', state: 'run', vx: 3.2, vy: 1, facing: 'down', lk: 'right', hT: 1, ph: 0, x: 0, y: 5 }, o); new Function('S', 'HOLD', 'KNOB', 'face8', src + ';return feet;')(S, new Set(['dive']), knob(L), (x, y) => f8(x / 3, y / 3))(p, Math.hypot(p.vx, p.vy), 1, 1 / 60, null, null); return p.lk || p.facing; };
  ok('the step he breaks into a run: the way he goes; switched off the old way shows', [go({}), go({ faceFix: 0 })], ['Right', 'down']);
  ok('in the step after it, and for a man who was not shown another way, p.facing is right and is used', [go({}, { hT: .98, facing: 'Right' }), go({}, { lk: '', facing: 'up' })], ['Right', 'up']);
  ok('a man on the ground or in a move of his own is left alone', [go({}, { down: true }), go({}, { state: 'dive' })], ['down', 'down']); });

await group('THE WHISTLE', () => {
  const line = en.slice(en.indexOf('if(S.over) return; S.over=true;'), en.indexOf('S.endT=S.t;', en.indexOf('if(S.over) return; S.over=true;'))), go = (L, over) => { const S = { over, hold: { id: 1 }, press: { id: 2 }, gaps: [1], drawR: { id: 3 } }; new Function('S', 'KNOB', line)(S, knob(L)); return [S.over, S.hold && 1, S.press && 1, S.gaps && 1, S.drawR && 1]; };
  ok('a hold, a press and the holes are gone with it, the drawn route is not', go({}, false), [true, null, null, null, 1]);
  ok('switched off they stay until the thumb comes up', go({ endHold: 0 }, false), [true, 1, 1, 1, 1]);
  ok('a play that is over is not ended twice', go({}, true), [true, 1, 1, 1, 1]);
  ok('lifting the thumb later does nothing: no hold, no throw', [/const h=S\.hold; if\(!byF\(h,e\)\) return;/.test(en), /const P=S\.press; if\(!byF\(P,e\)\) return;/.test(en), /byF=\(o,e\)=>!!o&&/.test(en)], [true, true, true]); });

await group('HOME AND AWAY', () => {
  const src = cut(se, 'function roundRobin(ids){', 'return R; }') + 'return R; }', rr = L => new Function('window', 'LAB', src + ';return roundRobin;')({ LAB: L }, L);
  const tell = (L, n) => { const h = Array(n).fill(0), r = Array(n).fill(0), last = [], P = []; let mx = 0; rr(L)([...Array(n).keys()]).forEach((g, w) => g.forEach(x => { h[x.h]++; P.push(w + ':' + Math.min(x.h, x.a) + '-' + Math.max(x.h, x.a)); [[x.h, 'h'], [x.a, 'a']].forEach(([t, s]) => { r[t] = last[t] === s ? r[t] + 1 : 1; last[t] = s; mx = Math.max(mx, r[t]); }); })); return { h, mx, P }; };
  for (const n of [6, 8, 10, 12]) { const a = tell({}, n), b = tell({ fairHome: 0 }, n); ok(n + ' teams: as many at home as away, give or take one, two in a row at most, everybody once, the same weeks', [Math.max(...a.h) - Math.min(...a.h), a.mx, new Set(a.P.map(p => p.split(':')[1])).size, JSON.stringify(a.P) === JSON.stringify(b.P)], [1, 2, n * (n - 1) / 2, true]); }
  const o = tell({}, 9); ok('nine teams, a week off each: three to five at home, three in a row at most', [Math.min(...o.h), Math.max(...o.h), o.mx], [3, 5, 3]);
  ok('switched off, twelve teams: eleven at home for one, one for another', (h => [Math.max(...h), Math.min(...h)])(tell({ fairHome: 0 }, 12).h), [11, 1]); });

await group('A QUESTION', () => {
  const src = mn.slice(mn.indexOf('{ let b=null, id='), mn.indexOf('/* NEW SEASON:')), go = (L, gap, dx = 0, same) => { const H = {}, raf = []; let now = 1000; const win = { LAB: L, addEventListener: (t, f) => { H[t] = f; } }; new Function('window', 'LAB', 'requestAnimationFrame', 'performance', src)(win, L, f => raf.push(f), { now: () => now });
    const node = (id, cls, sel) => ({ id, className: cls, textContent: id, getClientRects: () => [1], closest(q) { return q.split(',').some(s => sel.includes(s.trim())) ? this : null; } });
    const X = node('x', 'lv', ['button', 'button,.bt', '#scr-game', '.bt']), Q = node('ak', 'ak', ['.ak']), hit = (target, x) => { let n = 0; const mk = () => ({ target, isTrusted: true, detail: 1, clientX: x, clientY: 9, timeStamp: now, changedTouches: [{ clientX: x, clientY: 9 }], stopImmediatePropagation() { n++; }, preventDefault() {} }); H.pointerdown(mk()); H.click(mk()); return !n; };
    const one = hit(X, 9); now += 30; while (raf.length) raf.shift()(); now += gap; const two = hit(same ? X : Q, 9 + dx); return [one, two]; };
  ok('X, and once more on the same spot 170, 260 and 370 ms later: only the first is heard', [170, 260, 370].map(g => go({}, g)), [[true, false], [true, false], [true, false]]);
  ok('half a second later, or on a button elsewhere in the question: heard', [go({}, 470), go({}, 260, 60)], [[true, true], [true, true]]);
  ok('switched off the second one reaches the question', go({ askTwo: 0 }, 260), [true, true]);
  ok('a button tapped twice that is still there is heard twice', go({}, 260, 0, true), [true, true]); });

await group('A SLOW LINE', async () => {
  const el = o => Object.assign({ style: {}, dataset: {}, isConnected: true, classList: { add() {}, remove() {}, toggle() {}, contains: () => true }, innerHTML: '', querySelector: () => null, querySelectorAll: () => [], closest: () => null, remove() {} }, o);
  const page = L => { const at = { page: '' }, log = [], row = el({ dataset: { open: 'g1' } }), crest = el({ dataset: { o: '10' } }), win = { LAB: L }; win.window = win; win.parent = win; let come, fail_;
    const team = { five: [], dst: {} }, G = { id: 'g1', status: 'active', next: 'a', a: { tid: '1', name: 'A', team }, b: { tid: '10', name: 'B', team }, drives: [], score: {} };
    const env = { window: win, LAB: L, ME: { name: 'Us', teamId: '1' }, POOL: [], DEFS: [], TEAMS: [], DR: {}, MATCH: { M: {}, start: () => log.push('in the game') }, screen: n => { log.push(n); at.page = n; }, location: { search: '?pvptest=1', hostname: 'localhost' }, navigator: {}, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, addEventListener() {}, setTimeout: () => 0, clearTimeout() {}, clearInterval() {}, setInterval: () => 0, fetch: () => Promise.reject(new Error('no net')), esc: s => s, crest: () => '',
      mnHead: () => '', mnFoot: () => '', mnOpps: () => '', mnTime: () => '', mnSky: () => '', mnTeams: () => '', mnFive: () => ({}), mnWire() {}, gmRow: () => '', paintArt() {}, logoColors: async () => ['#111111', '#222222'], dressTeams: () => [{}, {}], setKits() {}, offR: () => 80, setupScreen() {}, document: { querySelector: () => null, querySelectorAll: s => s === '[data-open]' ? [row] : s === '.mn-op [data-o]' ? [crest] : [], getElementById: () => null, createElement: () => el(), addEventListener() {}, body: el() },
      $: s => /^#scr-match\.on #pv-list$/.test(s) ? (at.page === 'list' ? el() : null) : /^#scr-match\.on #pv-go$/.test(s) ? (at.page === 'new' ? el() : null) : el() };
    const box = { games: [{ id: 'g1', st: 'active', role: 'a', turn: '1', opp: { tid: '10', name: 'B' }, n: 0 }] };
    const X = run(pv.replace(/\bconst (pvpLoad|pvpSave|pvpTeams)=/g, 'let $1=') + NL + "pvpBoxGet=async()=>BOX; pvpLoad=()=>new Promise((a,b)=>{ COME(a,b); }); pvpBoxes=async()=>{}; pvpTeams=()=>[{tid:'10',name:'B'},{tid:'11',name:'C'}]; toastS=s=>LOG.push('says '+s); pvbOld=()=>{}; pvbRows=()=>''; pvbWire=()=>{}; pvbAuto=()=>{}; pvpQuit=()=>{};", Object.assign(env, { BOX: box, LOG: log, COME: (a, b) => { come = () => a(G); fail_ = () => b(new Error('x')); } }), '{pvpHub,pvpNew,setBox:b=>{ PVP_BOX=b; }}');
    return { X, at, log, row, crest, box, come: () => come(), fail: () => fail_() }; };
  const wait = () => new Promise(r => setTimeout(r, 4));
  const list = async (L, leave, bad) => { const p = page(L); p.at.page = 'list'; const h = p.X.pvpHub(); p.at.page = 'list'; await h; p.at.page = 'list'; p.log.length = 0; p.row.onclick(); await wait(); if (leave) p.at.page = leave; bad ? p.fail() : p.come(); await wait(); return p.log; };
  const fresh = async (L, leave) => { const p = page(L); p.at.page = 'list'; p.X.setBox(p.box); await p.X.pvpNew(); p.at.page = 'new'; p.log.length = 0; p.crest.onclick(); await wait(); if (leave) p.at.page = leave; p.come(); await wait(); return p.log; };
  ok('the list: he stays, and the game opens', await list({}), ['game', 'in the game']);
  ok('  he has gone to the front page, or on to a new game: it does not', [await list({}, 'home'), await list({}, 'new')], [[], []]);
  ok('  and a game that cannot be loaded says so only to a man who still waits for it', [await list({}, '', true), await list({}, 'home', true)], [['says Couldn’t load the game'], []]);
  ok('a manager in New game: he stays, and it opens; back on the list it does not', [await fresh({}), await fresh({}, 'list')], [['game', 'in the game'], []]);
  /* the page itself, watched: here it is told of every change of page by hand */
  const src=cut(pv,'const openStill=id=>',NL+'async function pvpHub(){'), watch=L=>{ let page='list', told=[]; const O=function(f){ this.observe=()=>told.push(f); this.disconnect=()=>{ told=told.filter(g=>g!==f); }; }, win={LAB:L}, st=new Function('window','LAB','$','MutationObserver','let OPN=0;'+src+';return openStill;')(win,L,s=>s==='#scr-match'?{}:s==='#scr-match.on #pv-list'&&page==='list'?{}:null,O); return {st,to:p=>{ page=p; told.slice().forEach(f=>f()); },n:()=>told.length}; };
  { const a=watch({}), one=a.st('#pv-list'); a.to('list'); const redrawn=one(); a.to('home'); a.to('list'); const back=one(), two=a.st('#pv-list'), b=watch({}), p=b.st('#pv-list'), q=b.st('#pv-list');
    ok('  the list draws itself anew: still up; gone to the front page and back on the list: he had left it, and a new tap there counts', [redrawn,back,two(),a.n()],[true,false,true,1]); ok('  two games tapped one after the other: only the last one opens',[p(),q()],[false,true]); }
  ok('switched off he is pulled in, from both', [await list({ openStill: 0 }, 'home'), await fresh({ openStill: 0 }, 'list')], [['game', 'in the game'], ['game', 'in the game']]); });

await group('THE PICTURE', () => {
  const src = cut(se, 'function gameShareData(M){', NL + 'function '), hd = /shBase\(x,(d\.label\+[^;]*?),d\.col\);/.exec(se)[1], M = (pvp, ot) => ({ lineup: [{ n: 'A', pos: 'QB' }], ps: [{}], score: [24, 20], pvp, ot, st: { py: 1, ry: 1 }, opp: {}, dst: { int: 0, fum: 0, sk: 0 } });
  const head = (L, pvp, ot) => { const win = { LAB: L }, d = run(src, { window: win, LAB: L, DR: { got: [] }, shScore: () => 0, shLines: () => [], CPU: { name: 'B' }, ME: { name: 'A' }, LG: null, teamN: t => t.name, gameLineOn: () => false }, 'gameShareData')(M(pvp, ot)); return new Function('d', 'return ' + hd)(d); }, tour = lab => ({ doc: { tour: { lab } } });
  ok('it goes by its round', ['Group A', 'First round', 'Round of 16', 'Quarterfinals', 'Semifinals'].map(l => head({}, tour(l))), ['Group A · Final', 'First round · Final', 'Round of 16 · Final', 'Quarterfinals · Final', 'Semifinals · Final']);
  ok('the title game never says Final twice, in overtime neither', [head({}, tour('Final')), head({}, tour('Final'), true)], ['Tournament · Final', 'Tournament · Final · OT']);
  ok('any other head to head game, and switched off, as before', [head({}, { doc: {} }), head({}, {}), head({ tourName: 0 }, tour('Final'))], Array(3).fill('Head to head · Final'));
  ok('a game that is not head to head is not touched', head({}, null), 'Quick game · Final'); });

await group('THEIR TOUCHDOWN', () => { const x = /rE:own\?Q\.rW\*1000\+(.+?):rT,own/.exec(rd('reel.js')), go = L => new Function('window', 'LAB', 'return ' + x[1])({ LAB: L }, L);
  ok('6.2 seconds after the whistle at the most, long enough for the man who waves the others along (5.8); switched off three and a half', [go({}), go({ quietEnd: 0 })], [6200, 3500]);
  ok('a man who is done sooner still ends it himself, and a tap at once', [/a\.rE=Math\.min\(a\.rE,o\*1000\+350\)/.test(rd('reel.js')), /a\.rE=0; return true; \}/.test(rd('reel.js'))], [true, true]); });
console.log(NL + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
