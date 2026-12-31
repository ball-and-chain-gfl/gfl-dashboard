/* ROUND 5, THE PARTS TOGETHER (12-30): a slow line on the tournament's page, and an invite that is slow to come. The pages' own code on small stand-ins, with LAB.openStill on, and off: off it has to show the fault.
 *
 *   PLAY     a tournament game is only gone into while the tournament's page is up; twice tapped it starts once
 *   WATCH    the same for somebody else's game, and he is himself again when it does not come up
 *   ACCEPT   an invite only comes up while the list (or New game) it was tapped on has not been left since
 *
 * Run: node scripts/test-r5-slowline.mjs     nothing is read from or written to the database */
import fs from 'node:fs'; import path from 'node:path';
const DIR = process.env.SRC || new URL('../public/season', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), rd = f => fs.readFileSync(path.join(DIR, f), 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0; const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) { pass++; console.log('  PASS  ' + name); return; } fail++; console.log('  FAIL  ' + name + '\n          got  ' + g + '\n          want ' + w); };
const cut = (s, a, z) => { const i = s.indexOf(a), j = s.indexOf(z, i + a.length); if (i < 0 || j < 0) throw new Error('not in the page: ' + (i < 0 ? a : z)); return s.slice(i, j); };
const pv = rd('pvp.js'), tr = rd('tour.js');
const src = 'let OPN=0,PVP_SPEC_ME=null,QUICK=false,CPU=null; const TOUR={games:[{k:"k0-0",id:"g1"},{k:"k0-1",id:"g2"}]};' + cut(pv, 'const openStill=id=>', '\nasync function pvpHub(){') + '\n' + cut(pv, 'function pvpSpecEnd(){', '\nasync function pvpWatch') + '\n' + cut(pv, 'async function pvpWatch(', '\n/* leaving a game goes back') + '\n' + cut(pv, 'async function pvpAccept(', '\nasync function pvpDecline(') + '\n' + cut(tr, 'async function tourPlay(', '\n\n/* ') + '\nconst tap={play:k=>tourPlay(k),watch:id=>' + /onclick=\(\)=>(pvpWatch\(b\.dataset\.watch[^\n]*?\))\);/.exec(tr)[1].replace('b.dataset.watch', 'id') + ',accept:id=>pvpAccept(id)};';
const phone = LAB => { let page = 'tour', told = []; const log = [], come = [], T = { five: [], dst: {} }, act = id => ({ id, status: 'active', tour: { id: 't' }, a: { tid: '5', name: 'Home', team: T }, b: { tid: '6', name: 'Away', team: T } });
  const IN = { '#scr-hub.on #tr-root': 'tour', '#scr-match.on #pv-list': 'list', '#scr-match.on #pv-go': 'new' };
  const $ = s => { if (s === '#scr-hub' || s === '#scr-match') return { set innerHTML(v) {} }; for (const q of s.split(',')) if (IN[q] === page) return { id: q.split('#').pop() }; return /^#pv-(back|dec|acc)$/.test(s) ? {} : null; };
  class MO { constructor(f) { this.f = f; } observe() { told.push(this.f); } disconnect() { told = told.filter(f => f !== this.f); } }
  const env = { window: { LAB }, LAB, $, MutationObserver: MO, POOL: [], DR: {}, ME: { name: 'Us' }, KIT: 0, MATCH: { start: o => log.push('watching ' + o.pvp.id) }, screen: p => { to(p); log.push(p); }, pvpLoad: id => new Promise((a, b) => come.push({ id, a: g => a(g || act(id)), b: () => b(new Error('x')) })), pvpGet: async () => null, tMake: async () => {}, toastS: s => log.push('says ' + s), pvpTid: () => '1', logoColors: async () => ['#111', '#222'], dressTeams: () => [{}, {}], setKits() {}, offR: () => 80,
    pvpOpen: async (id, still) => { if (!still || still()) log.push('in ' + id); }, tapOn: () => true, pvpHub: () => log.push('the list'), pvpBoxGet: async () => ({ games: [] }), pvpOpenWith: () => null, mnInvite: () => '', paintArt() {}, tapTaken() {}, pvbFor() {}, pvpBuild() {}, pvbDone() {} };
  const to = p => { page = p; told.slice().forEach(f => f()); }, X = new Function(...Object.keys(env), src + ';return {tap,me:()=>ME.name};')(...Object.values(env));
  return { X, log, to, come: async (n = 0, bad) => { const c = come.splice(n, 1)[0]; bad ? c.b() : c.a(c.id === 'inv' || c.id === 'inv2' ? { id: c.id, status: 'invited', a: { tid: '5', name: 'Home' }, b: { tid: '1' } } : null); for (let i = 0; i < 12; i++) await null; await new Promise(r => setTimeout(r, 1)); } }; };
const go = async (L, start, kind, id, moves, bad) => { const p = phone(L); p.to(start); p.X.tap[kind](id); for (const m of moves) p.to(m); await p.come(0, bad); return p; }, OFF = { openStill: 0 };
console.log('PLAY'); {
  ok('he stays: it opens', (await go({}, 'tour', 'play', 'k0-0', [])).log, ['in g1']);
  ok('the page draws itself anew under him: it opens', (await go({}, 'tour', 'play', 'k0-0', ['tour'])).log, ['in g1']);
  ok('on the front page, or back in the tournament by then: it does not', [(await go({}, 'tour', 'play', 'k0-0', ['front'])).log, (await go({}, 'tour', 'play', 'k0-0', ['front', 'tour'])).log], [[], []]);
  ok('it cannot be loaded: said only to a man who waits for it', [(await go({}, 'tour', 'play', 'k0-0', [], 1)).log, (await go({}, 'tour', 'play', 'k0-0', ['front'], 1)).log], [['says Couldn’t load the game'], []]);
  const twice = async L => { const p = phone(L); p.X.tap.play('k0-0'); p.X.tap.play('k0-0'); await p.come(); await p.come(); return p.log; };
  ok('tapped twice: once', await twice({}), ['in g1']);
  ok('switched off: pulled in from the front page, and twice tapped it starts twice', [(await go(OFF, 'tour', 'play', 'k0-0', ['front'])).log, await twice(OFF)], [['in g1'], ['in g1', 'in g1']]); }
console.log('WATCH'); {
  ok('he stays: he watches', (await go({}, 'tour', 'watch', 'g2', [])).log, ['game', 'watching g2']);
  const p = await go({}, 'tour', 'watch', 'g2', ['front']); ok('on the front page by then: not, and he is himself', [p.log, p.X.me()], [[], 'Us']);
  ok('switched off he is pulled in', (await go(OFF, 'tour', 'watch', 'g2', ['front'])).log, ['game', 'watching g2']); }
console.log('ACCEPT'); {
  ok('he stays, on the list or in New game: the invite comes up', [(await go({}, 'list', 'accept', 'inv', [])).log, (await go({}, 'new', 'accept', 'inv', [])).log], [['match'], ['match']]);
  ok('on the front page by then, or gone and back on the list: it does not', [(await go({}, 'list', 'accept', 'inv', ['front'])).log, (await go({}, 'list', 'accept', 'inv', ['front', 'list'])).log], [[], []]);
  { const q = phone({}); q.to('list'); q.X.tap.accept('inv'); q.to('front'); q.to('list'); q.X.tap.accept('inv2'); await q.come(1); await q.come(0); ok('gone, back, and Accept on another one: only that one', q.log, ['match']); }
  ok('from a page that is neither (a rematch from the final page): as it was', (await go({}, 'final', 'accept', 'inv', [])).log, ['match']);
  ok('switched off it takes him off the list he came back to', (await go(OFF, 'list', 'accept', 'inv', ['front', 'list'])).log, ['match']); }
console.log(`\n${fail ? 'FAIL' : 'ok'}  ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
