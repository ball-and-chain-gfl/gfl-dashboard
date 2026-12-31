/* THE HUB'S PAGES (12-23): public/season/hub.js run on its own over the season's real small helpers, with stand-ins for the
   screen. What it draws may change; these are the things that may not: a team's whole name, what a bid can be, the order things
   happen in, and that a season is never lost without a yes. Reads files only: no network, no database.
   Run: node scripts/test-hub.mjs */
import fs from 'node:fs';
import vm from 'node:vm';
import { lifter } from './lib/lift.mjs';
const url = n => new URL('../public/season/' + n, import.meta.url), rd = n => fs.readFileSync(url(n), 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (name, got, want = true) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) { pass++; console.log('  PASS  ' + name); return; } fail++; console.log('  FAIL  ' + name + '\n          got  ' + g + '\n          want ' + w); };
const sea = rd('season.js'), hub = rd('hub.js'), eng = rd('engine.js'), grab = lifter(url('season.js')), row = s => { const l = sea.split('\n').find(x => x.startsWith(s)); if (!l) throw new Error('no line ' + s); return l; };

/* the season's own helpers, word for word */
const REAL = ['const isBackup=', 'const keyOf=', 'const wireOpen=', 'const myBids=', 'const myGame=', 'const recTxt=', 'const ordinal=', 'const wkShort=', 'const myRes=', 'const lastN=', 'const hexRgb='].map(row)
  .concat(['function standings(', 'function rgbHsl(', 'function hslRgb(', 'function startPlayer(', 'function record('].map(s => grab(s))).join('\n');
const did = [], store = {}, timers = [];
const C = vm.createContext({ console, Date, Math, did, matchMedia: () => ({ matches: false }), localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
  document: { querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {}, classList: { add() {} }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }) }, getComputedStyle: () => ({ fontSize: '12' }),
  setTimeout: (f, ms) => { timers.push({ f, ms }); return timers.length; }, clearTimeout: i => { if (timers[i - 1]) timers[i - 1].f = null; }, setInterval: () => 0, clearInterval: () => {}, requestAnimationFrame: f => f(),
  ICONS: {}, HOME_ICON: '', ACH_ICON: '', BENCH_CAP: 6, OSLOTS: ['QB', 'RB', 'WR', 'WR', 'TE'], TCOL: {}, PURPC: '#A855F7', esc: s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), crest: t => `<img alt="${t.name}">`,
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)), lumC: () => .5, pct: s => (s.g ? (s.w + s.t / 2) / s.g : 0), teamCol: t => (t.col || ['#7A1F2B'])[0], tcol: t => (t.col || ['#7A1F2B'])[0], TIER: () => 'gold', PURP: () => '', isPurp: () => false, SHOT: id => id + '.png', nflImg: () => '', pxIcon: n => `<svg data-i="${n}"></svg>`,
  $: () => null, LG: null, DR: { got: [] }, HUBTAB: 'next', LGTAB: 'table', LGSORT: { tab: '', k: 0 }, POOL: [], SETUP: null, titles: () => [], tcHTML: p => `<div class="tc">${p.n}</div>`, sceneImg: k => `<canvas data-art="${k}"></canvas>`,
  save: () => did.push('save'), hub: t => did.push('hub ' + t), screen: s => did.push('screen ' + s), stageSpin: () => did.push('spin'), kickoff: () => did.push('kickoff'), simRound: () => did.push('sim'), leaguePicker: () => did.push('picker'), newSeason: () => did.push('let go'), seasonPack: () => did.push('pack'), setupScreen: () => did.push('home'), runWaivers: () => { did.push('claims run'); C.LG.wireDone = C.LG.cur; return []; }, upOver: () => ({ d: 0 }), paintArt() {}, paintTrophies() {}, midOf: () => C.LG && C.LG.mid || null, packKept: () => C.LG && C.LG.dpk ? C.LG.dpk.opts : null, slotsHTML() {}, stageChoose: (pos, tier, k) => did.push('the same ' + k.length + ' cards'), offerOf: () => C.LG && C.LG.offer && C.LG.offer[0] || null, stagePick: () => did.push('the pick'), pickEnd: j => did.push('end ' + j), leaveDraft: () => did.push('later'), onBye: () => false, byeWeek: () => null });
vm.runInContext(REAL.replace(/^const /gm, 'var ') + '\n' + hub.replace('return { calm,', 'return { bid, hold, nm, line, calm,').replace(/^const HX=/m, 'globalThis.HX=') + '\n' + rd('menus.js').match(/function newSeasonAsk\(go\)[\s\S]*?danger:true\},clear\); \}/)[0] + '\nglobalThis.startPlayer=startPlayer; globalThis.keyOf=keyOf; globalThis.record=record; globalThis.standings=standings;', C);
const HX = C.HX, flush = () => did.splice(0, did.length), words = h => h.replace(/<wbr>/g, '').replace(/<[^>]*>/g, '|').replace(/\s*\|[\s|]*/g, '|').replace(/^\||\|$/g, '');

const NAMES = ['The Bryan Football Team', 'West Coast Wigglers', 'Somewhere The Goobers', 'SKOL (Formerly Gang Green)', '#BeatJimmy2025', 'New York TikTok Guy', 'Mommy’s Flat Breasts', 'Who Gibbs A 💩'];
const man = (n, pos, r = 80, x) => Object.assign({ id: n.toLowerCase().replace(/\W/g, ''), n, pos, r, season: 2025, a: [r, r, r, r] }, x);
const team = (n, i) => ({ name: n, col: ['#7A1F2B', '#1E5B3A'], faab: 100, st: { w: 8 - i, l: i, t: 0, g: 8, pf: 200 - i * 9, pa: 100 + i * 9 }, roster: ['QB', 'RB', 'WR', 'WR', 'TE'].map((p, k) => man(`Starter ${p}${k}`, p, 80 - k)), bench: [man('Bench Back', 'RB', 77), man('Bench Wideout', 'WR', 74)] });
const league = (o = {}) => Object.assign({ v: 1, sid: 7, name: 'The GFL', phase: 'reg', po: 6, cur: 0, teams: NAMES.map(team), rounds: [{ label: 'Week 1', kind: 'reg', games: [{ h: 0, a: 1 }, { h: 2, a: 3 }] }], wire: [man('Free Agent', 'RB', 91)], wireDone: -1, bids: {}, dstRound: -1, dst: [], pl: {}, newIds: [] }, o);

console.log('\nwhole names');
ok('a team is never shortened, and only a long single word may turn the line', NAMES.map(n => HX.nm({ name: n }).replace(/<wbr>/g, '')), NAMES);
ok('it turns where its words meet', [HX.nm({ name: '#BeatJimmy2025' }), HX.nm({ name: 'Marathon Men' })], ['#Beat<wbr>Jimmy<wbr>2025', 'Marathon Men']);
ok('no look-behind in a pattern anywhere: one stops the whole file on an iPhone from before iOS 16.4', fs.readdirSync(url('')).filter(f => /\.js$/.test(f) && /\(\?<[=!]/.test(rd(f))), []);

console.log('\nthe bracket');
{ const po = (label, games, x) => Object.assign({ label, kind: 'po', games }, x), WC = [{ h: 2, a: 5, s: [20, 27], ot: 1 }, { h: 3, a: 4, s: [31, 10] }];
  C.LG = league({ phase: 'po', seeds: [0, 1, 2, 3, 4, 5], rounds: [po('Wild card', WC, { bye: [0, 1] }), po('Semifinals', [{ h: 0, a: 5, s: [24, 17] }, { h: 1, a: 3 }])], cur: 1 });
  const h = HX.bracketHTML(), w = words(h);
  ok('six in it: every team by its whole name, three rounds, one trophy', [NAMES.slice(0, 6).every(n => w.includes(n)), ['The final', 'Semifinals', 'Wild card'].every(l => w.includes(l)), (h.match(/class="trophy"/g) || []).length], [true, true, 1]);
  ok('the winner of a game is lit, the loser is not, and a game still to come has neither', [(h.match(/hx-bt w/g) || []).length, (h.match(/hx-bt l/g) || []).length], [3, 3]);
  ok('a wild-card game stands under the semifinal its winner plays in, so no two lines cross', w.indexOf(NAMES[2]) < w.lastIndexOf(NAMES[4]) && w.slice(w.indexOf('Wild card')).indexOf(NAMES[5]) < w.slice(w.indexOf('Wild card')).indexOf(NAMES[4]));
  ok('overtime is marked on the game it was in', (h.match(/>OT</g) || []).length, 1);
  C.LG = league({ phase: 'po', po: 4, seeds: [0, 1, 2, 3], rounds: [po('Semifinals', [{ h: 0, a: 3 }, { h: 1, a: 2 }])] }); const h4 = words(HX.bracketHTML());
  C.LG = league({ phase: 'po', po: 2, seeds: [0, 1], rounds: [po('The final', [{ h: 0, a: 1 }])] }); const h2 = words(HX.bracketHTML());
  ok('four in it has no wild card, two in it has the final alone', [h4.includes('Wild card'), h4.includes('Semifinals'), h2.includes('Semifinals'), h2.includes(NAMES[1])], [false, true, false, true]);
  C.LG = league(); ok('in the regular season there is none', HX.bracketHTML(), ''); }

console.log('\nbids');
{ C.LG = league(); flush(); const k = 'freeagent-2025', at = (v, t) => { HX.bid(k, v, t); return C.LG.bids[k] ?? 0; };
  ok('never under nothing, never over what you have left to spend', [at(12), at(-4), at(500), at(100), at(NaN)], [12, 0, 100, 100, 0]);
  ok('nothing bid leaves nothing behind', Object.keys(C.LG.bids), []);
  flush(); at(5, true); at(5, true); at(52, true); ok('typed or tapped, every change is saved at once, and only a change', did, ['save', 'save']);
  C.LG.teams[0].faab = 30; ok('and what you have is what your team has', at(52), 30); }
{ const mk = () => { const L = {}, b = { addEventListener: (k, f) => (L[k] = L[k] || []).push(f) }, fire = (k, e = {}) => (L[k] || []).forEach(f => f(Object.assign({ preventDefault() {} }, e))), run = () => { const t = timers.filter(x => x.f).pop(); if (t) { const f = t.f; t.f = null; f(); } return t && t.ms; }; return { b, fire, run }; };
  let n = 0; const t = mk(); HX.hold(t.b, () => n++); const tap = () => { t.fire('pointerdown'); t.fire('pointerup'); t.fire('click'); };
  tap(); tap(); ok('a tap on + is one', n, 2);
  n = 0; t.fire('pointerdown'); t.fire('pointercancel'); t.run(); ok('a thumb that lands on it and scrolls the page bids nothing', n, 0);
  n = 0; t.fire('pointerdown'); const ms = Array.from({ length: 9 }, () => t.run()); t.fire('pointerup'); t.fire('click'); ok('held it runs, then runs faster, and letting go adds none', [n, ms[0], ms[1] > ms[8]], [9, 300, true]);
  t.run(); ok('and it stops when you let go', n, 9); tap(); ok('the next tap is one again', n, 10); }

console.log('\nthe way on');
{ const g = o => { C.LG = league(o); C.DR.got = []; flush(); };
  g({ bids: {} }); HX.go(); ok('no defense yet: it is spun', did.includes('spin'), true); ok('and the claims are left open', did.includes('claims run'), false);
  g({ dpk: { tier: 'gold', opts: [1, 2, 3, 4] } }); HX.go(); ok('(12-24) a pack already spun this week shows the same cards, no new spin', [did.includes('the same 4 cards'), did.includes('spin')], [true, false]);
  g({ dstRound: 0, mid: { s: { score: [7, 14] } } }); HX.go(); ok('(12-24) a game that is on: straight back to it, nothing else first', did, ['kickoff']);
  g({ offer: [{ wk: 0, c: [1, 2, 3] }] }); ok('(12-24) a pick that waits comes before the defense, and the button says so', [HX.wayOn(), (HX.go(), did)], ['Pick a player', ['the pick']]);
  g({ offer: [{ wk: 0, c: [1, 2, 3] }], bids: { x: 5 } }); C.$ = () => ({ querySelectorAll: () => [], classList: { add() {}, toggle() {} }, style: { setProperty() {} } }); ok('(12-24) but claims you have put in are settled first: the man you pick could fill the bench, and then none of them would count', [HX.wayOn(), (HX.go(), did.includes('the pick')), did.includes('screen hub'), (C.LG.wireDone = 0, HX.wayOn())], ['Run waivers', false, true, 'Pick a player']); C.$ = () => null;
  g({ bids: { x: 5 } }); const w1 = HX.wayOn(); g({}); const w2 = HX.wayOn(); g({ dstRound: 0 }); C.DR.got[5] = { r: 90 }; const w3 = HX.wayOn(); g({ rounds: [{ label: 'Week 1', kind: 'reg', games: [{ h: 1, a: 2 }] }] }); ok('then your claims, the defense and the kickoff, or the week without you', [w1, w2, w3, HX.wayOn()], ['Run waivers', 'Spin your defense', 'Kick off', 'Sim week 1']);
  g({ dstRound: 0, offer: [{ wk: 0, c: [1, 2, 3] }], mid: { s: { score: [7, 14] } } }); ok('a game that is on still comes first', [HX.wayOn(), (HX.go(), did)], ['Back to the game', ['kickoff']]);
  g({ dstRound: 0 }); C.DR.got[5] = { r: 90 }; HX.go(); ok('defense in: claims close, then the kickoff, in that order', did, ['claims run', 'kickoff']);
  g({ rounds: [{ label: 'Week 1', kind: 'reg', games: [{ h: 1, a: 2 }] }] }); HX.go(); ok('a week without a game is played for you', did, ['claims run', 'sim', 'hub next']);
  g({ phase: 'done' }); HX.go(); ok('a season that is over leads to the leagues, and stays until the next one is opened', did, ['picker']); }
ok('the hub draws its four pages from here', sea.includes('({next:hubNext,sched:HX.sched,team:HX.team,league:hubLeague})[HUBTAB]()'));

console.log('\nnothing is lost without a yes');
{ const M = { innerHTML: '', querySelectorAll: () => [] }, go = {}, back = {}; let asked = null; C.ME = { name: NAMES[0], col: ['#7A1F2B'] }; C.PRESETS = [{ id: 'standard', name: 'Standard', teams: 8, po: 4 }]; C.leaguePool = () => []; C.$ = s => ({ '#scr-match': M, '#go': go, '#lp-back': back }[s] || null); C.ask = (o, yes) => { asked = { o, yes }; };
  C.LG = league(); flush(); HX.leagues(); ok('opening the leagues with a season on takes nothing', did, []);
  go.onclick(); ok('Open Season Pack asks first, by name of what it does', [did.length, asked.o.title, asked.o.yes, asked.o.no, asked.o.danger], [0, 'Start a new season?', 'New season', 'Keep this one', true]);
  asked.yes(); ok('and only a yes lets it go, then opens the pack', did, ['let go', 'pack']);
  C.LG = league({ phase: 'done' }); flush(); asked = null; HX.leagues(); go.onclick(); ok('a season that is over is not asked about', [asked, did], [null, ['let go', 'pack']]);
  C.LG = null; flush(); HX.leagues(); go.onclick(); ok('with no season there is nothing to let go', did, ['pack']); }
ok('New season itself only opens the leagues, from the hub and from the home', [/\$\('#hb-new'\); if\(ns\) ns\.onclick=\(\)=>leaguePicker\(\);/.test(sea), /\$\('#bt-new'\); if\(nb\) nb\.onclick=\(\)=>leaguePicker\(\);/.test(sea), (sea.match(/[^.\w]confirm\('/g) || []).length], [true, true, 0]);
{ C.LG = league(); flush(); let q = null, then = 0; C.ask = (o, yes) => { q = { o, yes }; }; HX.release(0, () => then++);
  ok('letting a man go asks with his card', [q.o.title, q.o.card.n, C.LG.teams[0].bench.length, did.length], ['Release Back?', 'Bench Back', 2, 0]); q.yes(); ok('and only then is he gone, and saved', [C.LG.teams[0].bench.map(p => p.n), did, then], [['Bench Wideout'], ['save'], 1]); }

console.log('\nwho the teams picked');
{ C.LGTAB = 'picks'; C.LG = league({ pickLog: [{ t: 2, p: man('Second Best', 'TE', 84) }, { t: 0, p: man('My Man', 'WR', 81) }, { t: 4, p: man('Very Best', 'QB', 97) }] }); const h = HX.league(), w = words(h);
  ok('(12-24) the League page has them in the waivers\' own rows, the best first, yours marked, and no price', [w.indexOf('Very Best') < w.indexOf('Second Best') && w.indexOf('Second Best') < w.indexOf('My Man'), w.includes(NAMES[4]), (h.match(/class="hx-won me"/g) || []).length, /\$\d/.test(w)], [true, true, 1, false]);
  C.LG = league(); HX.league(); ok('a season without picks has no such page', [C.LGTAB, /data-k="picks"/.test(HX.league())], ['table', false]); C.LGTAB = 'table'; }

console.log('\na full bench and a man you picked');
{ const was = { $: C.$, ce: C.document.createElement, tc: C.tcHTML }, seen = []; C.tcHTML = (p, o) => { seen.push(o); return `<div class="tc">${p.n}</div>`; };
  const open = () => { C.LG = league({ offer: [{ wk: 0, c: [man('Picked Man', 'WR', 91), 2, 3], t: 0 }], newIds: ['benchback-2025'], pl: { '0:benchwideout-2025': { g: 2, rec: 9, recy: 120, rtd: 1 } } }); flush(); timers.length = 0; seen.length = 0; const x = {}, pass = {}, cards = C.LG.teams[0].bench.map((_, k) => ({ parentNode: { dataset: { k } } })), el = { style: { setProperty() {} }, dataset: {}, classList: { add() {} }, addEventListener() {}, remove() {}, querySelector: s => s === '.hx-x' ? x : null, querySelectorAll: s => s === '.hx-al .hx-sc>.tc' ? cards : [] };
    C.document.createElement = () => el; C.$ = s => ({ '#scr-draft': { querySelectorAll: () => [], appendChild() {} }, '#hx-pass': pass })[s] || null; HX.room(j => did.push('then ' + j)); return { el, x, pass, cards }; };
  const a = open(); a.cards[1].onclick(); a.pass.onclick(); const early = did.slice(), t = timers.find(q => q.ms >= 500 && q.ms <= 800); t.f(); a.cards[1].onclick(); a.cards[0].onclick(); a.pass.onclick();
  ok('(12-24) a tap in the first moment counts for nobody: the tray comes up under a thumb still going for one of the three; after it one tap is one man, once', [early, did], [[], ['end 1', 'then 1']]);
  ok('no words on it that say nothing: no "no games yet", no New; a season he has had is there', seen.map(o => [o.stat, !!o.isNew]), [['', false], ['9 rec · 120 yds · 1 TD', false], ['', false]]);
  const b = open(); b.x.onclick(); ok('the X leaves it for later, from the first moment, and nobody is gone', did, ['later']);
  const pg = rd('index.html'); ok('Leave stays in reach: only the tray itself takes taps, not the empty part over it', [hub.includes("{cls:'rm',gone:"), pg.includes('.hx-tray.rm{pointer-events:none;} .hx-tray.rm>.hx-tb{pointer-events:auto;}')], [true, true]);
  { const m = pg.match(/\.hx-sw \.hx-sc\{width:min\((\d+)px,calc\(50vw - (\d+)px\)\);\}/), at = w => { const c = Math.min(+m[1], w / 2 - m[2]); return Math.round(w - (12 + c + 16 + c + 8)); }; ok('on every phone some of the second man shows beside the first, so it is plain there are more', [320, 360, 375, 390].map(w => at(w) >= 20), [true, true, true, true]); }
  ok('the man who goes drops off the screen; two who only change places still do', [hub.includes('then(j); },true); });'), /fly\(b,B,gone\?\{x:B\.x,y:H\.height\/z\}:A,!gone\)/.test(hub), hub.includes('setTimeout(t.close,calm()?0:140); }); });')], [true, true, true]);
  C.$ = was.$; C.document.createElement = was.ce; C.tcHTML = was.tc; }

console.log('\nswaps');
{ C.LG = league({ newIds: ['benchback-2025'] }); flush(); const me = C.LG.teams[0], all = () => [...me.roster, ...me.bench].map(p => p.n).sort().join(), was = all(); C.startPlayer(0, 1, true);
  ok('the two change places and nobody is lost', [me.roster[1].n, me.bench[0].n, all() === was, did, C.LG.newIds], ['Bench Back', 'Starter RB1', true, ['save'], []]);
  C.startPlayer(1, 0, true); ok('only for a man at his own position', [me.roster[0].n, all() === was], ['Starter QB0', true]); }
ok('between plays the ball cannot be snapped under an open tray', eng.includes("document.querySelector('.subs.show,.hx-tray')"));
ok('a man comes in between two plays or not at all, a tray that was closed stays closed, and one left open does not reach the next game',
  [/if\(!between\(\)\) return t\.close\(\); if\(out&&/.test(hub), /const between=\(\)=>\['pre','regroup'\]\.includes\(GAME\.S\.phase\)/.test(hub), /if\(!t\.el\.dataset\.gone\) subs\(sel\)/.test(hub), /all\('#scr-game>\.hx-tray'\)\.forEach\(x=>\{ x\.remove\(\)/.test(hub)], [true, true, true, true]);

console.log('\nwhat a week moved');
{ const wk = (n, G) => ({ label: 'Week ' + n, kind: 'reg', games: G.map(([h, a, x, y]) => ({ h, a, s: x == null ? null : [x, y] })) }), T = NAMES.slice(0, 4), L = { teams: T.map((n, i) => Object.assign(team(n, i), { st: { w: 0, l: 0, t: 0, g: 0, pf: 0, pa: 0, py: 0, ry: 0, ya: 0, give: 0, take: 0, sk: 0 } })) };
  const S = (p) => ({ pts: p, py: 0, ry: 0, give: 0, sk: 0 }), R = [wk(1, [[0, 1], [2, 3]]), wk(2, [[0, 2], [1, 3]]), wk(3, [[3, 0], [2, 1]])], pts = [[[24, 7], [10, 13]], [[3, 20], [17, 17]], [[31, 14], [6, 27]]], tables = [];
  C.LG = league({ teams: L.teams, rounds: R, seeds: null }); R.forEach((r, k) => { r.games.forEach((g, j) => C.record(g, S(pts[k][j][0]), S(pts[k][j][1]))); tables.push(C.standings().map(x => x.i)); });
  const at = o => { Object.assign(C.LG, o); return HX.lastWeek(); };
  ok('the table before the last week is the one there was, ties and all, and working it out changes nothing', [at({ cur: 3, phase: 'po' }), C.LG.teams.map(t => t.st.g), C.standings().map(x => x.i)], [tables[1], [3, 3, 3, 3], tables[2]]);
  ok('no arrows before there was a table to move in, nor once the season is over', [at({ cur: 0, phase: 'reg' }), at({ cur: 1 }), at({ cur: 3, phase: 'done' })], [null, null, null]); }

console.log('\na man’s season');
{ C.LG = league({ pl: { '0:benchback-2025': { g: 3, ry: 210, rushtd: 2 }, '0:2': { id: 'starterwr2', g: 5, rec: 20, recy: 301, rtd: 3 } } }); const me = C.LG.teams[0];
  ok('his line is found by who he is, or, in a season from before that, by his place', [HX.line(me.bench[0]), HX.line(me.roster[2]), HX.line(me.roster[3])], ['210 yds · 2 TD', '20 rec · 301 yds · 3 TD', '2025 · no games yet']); }

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
