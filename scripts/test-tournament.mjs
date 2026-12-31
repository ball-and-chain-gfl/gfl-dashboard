/* GFL SEASONS TOURNAMENTS (user 12-01): the bracket for every size, the group stage, the seeds it makes, tie-breaks,
 * forfeits, the stats, and where the tournament sits on the menu.
 *
 *   SHAPES          4 and 8 have no byes; 6, 10 and 12 give the top 2, 6 and 4 seeds a bye; 5 gives 1, 2 and 3 a bye
 *                   (4 plays 5), 7 gives only the 1 seed a bye (user 12-07)
 *   PLAYED OUT      every size runs from the first game to a champion in N-1 games, nobody plays after losing
 *   GROUP STAGE     4 = one group of 4, 5 = one of 5, 6 = two of 3, 7 = one of 7, 8 = two of 4, 10 = two of 5, 12 = four of 3, everyone plays everyone; the finish sets the
 *                   seeds (winners first), the top places get the byes, groupmates don't meet in their first game
 *   TIES            head to head, then point differential, points scored, coin flip; a forfeit is a win and a loss
 *                   but no points
 *   THE MENU        the tournament has the quick game's spot; only the BFT can start one
 *
 * Run: node scripts/test-tournament.mjs
 */
import fs from 'node:fs';
import vm from 'node:vm';
import { lifter } from './lib/lift.mjs';

const NL = String.fromCharCode(10);
let pass = 0, fail = 0;
const ok = (name, got, want) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; console.log('  PASS  ' + name); return; }
  fail++; console.log('  FAIL  ' + name + NL + '          got  ' + g + NL + '          want ' + w);
};
const src = fs.readFileSync(new URL('../public/season/tour.js', import.meta.url), 'utf8');
const ctx = vm.createContext({ window: {}, PVP_NS: 'pvptest', Math, JSON, Object, Array, Set, String, Date, URLSearchParams, location: { search: '' }, addEventListener: () => {} });
vm.runInContext(src + NL + 'this.X={tTree,tRoundName,tBegin,tAdvance,tApply,tGroupRows,tGroupSeeds,tKnownPairs,tResOf,tLeaders,tSummary,tRecord,tGroupsFor,tByesFor,tKoSeeds,tCutN,tPlaces,tCoin};', ctx);
const X = ctx.X;
const ids = n => Array.from({ length: n }, (_, i) => 't' + (i + 1));
const mkT = (n, seed) => ({ id: 'abc' + n + seed, size: n, seed, status: 'join', teams: Object.fromEntries(ids(n).map(t => [t, { tid: t, name: t, team: { five: [], dst: null } }])), order: ids(n), games: [] });
const sn = (T, t) => T.seeds.indexOf(t) + 1;

console.log('the bracket for every size');
const shape = n => { const T = mkT(n, 'random'); T.seeds = ids(n); const R = X.tTree(T);
  return { byes: R[0].filter(m => m.bye).map(m => sn(T, m.w)), games: R[0].filter(m => !m.bye).map(m => [sn(T, m.a), sn(T, m.b)]), names: R.map((_, r) => X.tRoundName(R, r)) }; };
ok('4 teams: semifinals 1v4, 2v3, then the final', shape(4), { byes: [], games: [[1, 4], [2, 3]], names: ['Semifinals', 'Final'] });
ok('6 teams: 1 and 2 have byes, 4v5 and 3v6 first', shape(6), { byes: [1, 2], games: [[4, 5], [3, 6]], names: ['First round', 'Semifinals', 'Final'] });
ok('5 teams: 1, 2 and 3 have byes, 4v5 first', shape(5), { byes: [1, 3, 2], games: [[4, 5]], names: ['First round', 'Semifinals', 'Final'] });
ok('7 teams: only 1 has a bye, 4v5, 3v6 and 2v7 first', shape(7), { byes: [1], games: [[4, 5], [3, 6], [2, 7]], names: ['First round', 'Semifinals', 'Final'] });
{ const T = mkT(5, 'random'); T.seeds = ids(5); const R = X.tTree(T); ok('5 teams: seed 1 meets the 4v5 winner, seed 2 meets seed 3', [[sn(T, R[1][0].a), R[1][0].b], [sn(T, R[1][1].a), sn(T, R[1][1].b)]], [[1, null], [3, 2]]); }
{ const T = mkT(7, 'random'); T.seeds = ids(7); const R = X.tTree(T); ok('7 teams: seed 1 meets the 4v5 winner', [sn(T, R[1][0].a), R[1][0].b], [1, null]); }
ok('8 teams: quarterfinals 1v8, 4v5, 3v6, 2v7', shape(8), { byes: [], games: [[1, 8], [4, 5], [3, 6], [2, 7]], names: ['Quarterfinals', 'Semifinals', 'Final'] });
ok('10 teams: 1 to 6 have byes, 8v9 and 7v10 first', shape(10), { byes: [1, 4, 5, 2, 3, 6], games: [[8, 9], [7, 10]], names: ['First round', 'Quarterfinals', 'Semifinals', 'Final'] });
ok('12 teams: 1 to 4 have byes, 8v9, 5v12, 7v10, 6v11 first', shape(12), { byes: [1, 4, 2, 3], games: [[8, 9], [5, 12], [7, 10], [6, 11]], names: ['First round', 'Quarterfinals', 'Semifinals', 'Final'] });
{ const T = mkT(6, 'random'); T.seeds = ids(6); const R = X.tTree(T); ok('6 teams: seed 1 meets the 4v5 winner, seed 2 the 3v6 winner', [[sn(T, R[1][0].a), R[1][0].b], [R[1][1].a, sn(T, R[1][1].b)]], [[1, null], [null, 2]]); }

console.log(NL + 'every size plays out to a champion');
/* results: the higher seed wins unless told otherwise; the home side (a) is always the higher seed in the bracket */
const play = (T, pick) => { let guard = 0, now = 1e12; const out = [];
  while (T.status !== 'done' && guard++ < 200) { const open = T.games.filter(g => !g.res); if (!open.length) break;
    open.forEach(g => { const aw = pick ? pick(T, g) : true; X.tApply(T, g.k, { a: aw ? 21 : 10, b: aw ? 14 : 24, box: { a: null, b: null } }); out.push(g); });
    X.tAdvance(T, now += 1000); }
  return out; };
for (const n of [4, 5, 6, 7, 8, 10, 12]) {
  const T = mkT(n, 'random'); const first = X.tBegin(T, 1e12); const before = T.games.length; play(T);
  const ko = T.games.filter(g => g.grp == null), out = new Set(); let late = 0;
  ko.slice().sort((a, b) => a.r - b.r).forEach(g => { if (out.has(g.a) || out.has(g.b)) late++; out.add(g.res.w === g.a ? g.b : g.a); });
  ok(n + ' teams, random seeds: ' + (n - 1) + ' games, a champion, nobody plays after losing', { games: ko.length, done: T.status, champ: T.champ === T.seeds[0], late, firstMade: first.length === before }, { games: n - 1, done: 'done', champ: true, late: 0, firstMade: true });
  ok(n + ' teams: the higher seed is home in every game', ko.every(g => sn(T, g.a) < sn(T, g.b)), true);
  ok(n + ' teams: every game is due two days after it is made', ko.every(g => g.due - g.at === 2 * 864e5), true);
}
{ const T = mkT(6, 'random'); X.tBegin(T, 1e12); play(T); const pl = X.tSummary(T).pl, by = p => Object.keys(pl).filter(t => pl[t].p === p).map(t => sn(T, t)).sort();
  ok('every team finish is kept: champion, runner-up, semifinals, first round', [by('Champion'), by('Runner-up'), by('Semifinals'), by('First round'), pl[T.seeds[0]].rec], [[1], [2], [3, 4], [5, 6], '2–0']); }
{ const T = mkT(8, 'manual'); X.tBegin(T, 1e12); ok('manual seeding waits for the BFT with no games made', { st: T.status, games: T.games.length }, { st: 'seeding', games: 0 }); }

console.log(NL + 'the group stage');
for (const [n, ng, per, games] of [[4, 1, 4, 6], [5, 1, 5, 10], [6, 2, 3, 6], [7, 1, 7, 21], [8, 2, 4, 12], [10, 2, 5, 20], [12, 4, 3, 12]]) {
  const T = mkT(n, 'group'); X.tBegin(T, 1e12);
  ok(n + ' teams: ' + ng + ' groups of ' + per + ', ' + games + ' group games', { st: T.status, groups: T.groups.map(g => g.length), games: T.games.length, all: T.games.every(g => g.grp != null) }, { st: 'groups', groups: Array.isArray(per) ? per : Array(ng).fill(per), games, all: true });
  const pairs = new Set(T.games.map(g => [g.a, g.b].sort().join('|'))); ok(n + ' teams: everyone plays everyone in their group once', pairs.size === games && T.groups.every(G => G.every((a, i) => G.every((b, j) => i === j || pairs.has([a, b].sort().join('|'))))), true);
  /* the group results: the lower team number wins every group game, so in each group the order is by number */
  play(T, (T2, g) => +g.a.slice(1) < +g.b.slice(1));
  const winners = T.groups.map(G => G.slice().sort((a, b) => +a.slice(1) - +b.slice(1))[0]).sort();
  ok(n + ' teams: the group winners are the top seeds', T.seeds.slice(0, ng).slice().sort(), winners);
  const grp = {}; T.groups.forEach((G, gi) => G.forEach(t => grp[t] = gi));
  const clash = X.tKnownPairs(n).filter(([x, y]) => grp[T.seeds[x - 1]] === grp[T.seeds[y - 1]]).length;
  if (ng > 1) ok(n + ' teams: groupmates kept apart in their first game', clash, 0);
  const byes = X.tTree(T)[0].filter(m => m.bye).map(m => m.w); const k = X.tByesFor(n);
  ok(n + ' teams: the top ' + k + ' of each group have the byes', byes.slice().sort(), T.groups.flatMap(G => G.slice().sort((a, b) => +a.slice(1) - +b.slice(1)).slice(0, k)).sort());
  ok(n + ' teams: then the bracket plays out', { st: T.status, ko: T.games.filter(g => g.grp == null).length }, { st: 'done', ko: n - 1 });
}
ok('group play at every size: 4 in one group, 8 in two', [X.tGroupsFor(4), X.tGroupsFor(8)], [1, 2]);
ok('5 and 7 are one pool: the top 3 of 5 and the top 1 of 7 get byes', [X.tGroupsFor(5), X.tByesFor(5), X.tGroupsFor(7), X.tByesFor(7)], [1, 3, 1, 1]);
{ /* 7 in one pool: the finish 1 to 7 is the seeds, the pool winner has the only bye */
  const T = { ...mkT(7, 'group') }; X.tBegin(T, 1); play(T, (T2, g) => +g.a.slice(1) < +g.b.slice(1));
  ok('7: one pool of 7, the seeds are the pool finish 1 to 7, and the winner (6-0) has the only bye',
    [T.groups.length, T.seeds, X.tTree(T)[0].filter(m => m.bye).map(m => m.w)], [1, ids(7), ['t1']]); }
ok('the setup screen always offers all three seedings', src.includes("seg('seed',[['group','Group stage'],['random','Random'],['manual','Manual']])"), true);

console.log(NL + 'tie-breaks and forfeits');
{ /* three teams all 1-1: point differential decides */
  const T = { id: 'tie', groups: [['x', 'y', 'z']], games: [
    { k: 'g0-0', grp: 0, a: 'x', b: 'y', res: { a: 30, b: 10, w: 'x' } }, { k: 'g0-1', grp: 0, a: 'y', b: 'z', res: { a: 21, b: 20, w: 'y' } }, { k: 'g0-2', grp: 0, a: 'z', b: 'x', res: { a: 14, b: 7, w: 'z' } }] };
  ok('all 1-1: point differential (+13, -6 or so) orders them', X.tGroupRows(T, 0).map(r => r.tid), ['x', 'z', 'y']); }
{ /* two teams 2-1 in a group of four: head to head first, even with the worse differential */
  const g = (k, a, b, sa, sb) => ({ k, grp: 0, a, b, res: { a: sa, b: sb, w: sa > sb ? a : b } });
  const T = { id: 'h2h', groups: [['p', 'q', 'r', 's']], games: [g('1', 'p', 'q', 10, 7), g('2', 'q', 'r', 50, 0), g('3', 'q', 's', 40, 0), g('4', 'p', 'r', 0, 3), g('5', 'p', 's', 7, 0), g('6', 'r', 's', 0, 7)] };
  ok('2-1 and 2-1: the head-to-head winner is ahead', X.tGroupRows(T, 0).slice(0, 2).map(r => r.tid), ['p', 'q']); }
{ const T = { id: 'ff', games: [{ k: 'g0-0', grp: 0, a: 'x', b: 'y' }], groups: [['x', 'y']] };
  X.tApply(T, 'g0-0', { a: 28, b: 0, ff: 'a', box: {} });
  const rows = X.tGroupRows(T, 0);
  ok('a forfeit by the home side: the away side wins, and no points count', { w: T.games[0].res.w, rows: rows.map(r => [r.tid, r.w, r.l, r.pf, r.pa]) }, { w: 'y', rows: [['y', 1, 0, 0, 0], ['x', 0, 1, 0, 0]] });
  ok('a result goes in once', X.tApply(T, 'g0-0', { a: 1, b: 0 }), false); }

console.log(NL + 'results and stats');
{ const ps = (py, ry, recy) => [{ att: 10, comp: 6, py, ptd: 1, int: 1, sk: 2, car: 3, ry: 4, rushtd: 0, tgt: 0, rec: 0, recy: 0, rtd: 0, long: 0, fum: 0 }, { car: 12, ry, rushtd: 1, rec: 2, recy: 9, tgt: 3, long: 6, fum: 1 }, { tgt: 5, rec: 4, recy, rtd: 1, long: 30 }, {}, {}];
  const g = { drives: [{ by: 'a', ps: ps(100, 50, 60), after: { score: { a: 7, b: 0 } } }, { by: 'b', ps: ps(80, 20, 40), after: { score: { a: 7, b: 3 } } }, { by: 'a', ps: ps(150, 70, 90), after: { score: { a: 14, b: 3 }, ot: null } }] };
  const r = X.tResOf(g, null);
  ok('a result is the last score and each side\'s latest lines', { a: r.a, b: r.b, ff: r.ff, apy: r.box.a[0][2], bpy: r.box.b[0][2], len: r.box.a[0].length }, { a: 14, b: 3, ff: null, apy: 150, bpy: 80, len: 15 });
  const five = ['QB', 'RB', 'WR', 'WR', 'TE'].map((pos, i) => ({ id: 100 + i, n: 'Player ' + i, pos, season: 2024, r: 80 }));
  const T = { teams: { x: { tid: 'x', name: 'X', team: { five, dst: { n: 'Bills' } } }, y: { tid: 'y', name: 'Y', team: { five, dst: { n: 'Jets' } } } },
    games: [{ k: 'k0-0', a: 'x', b: 'y', res: Object.assign(r, { w: 'x' }) }, { k: 'k1-0', a: 'y', b: 'x', res: Object.assign(X.tResOf(g, null), { w: 'y' }) }] };
  const L = X.tLeaders(T), qx = L.P.find(p => p.key === 'x:0'), dx = L.D.find(d => d.tid === 'x');
  ok('passing adds up over games', { py: qx.py, g: qx.g }, { py: 150 + 80, g: 2 });
  ok('a defense\'s sacks and picks come from the other offense', { sk: dx.sk, int: dx.int, pa: dx.pa }, { sk: 4, int: 2, pa: 3 + 14 });
  ok('record in the tournament', [X.tRecord(T, 'x'), X.tRecord(T, 'y')], ['1–1', '1–1']); }
ok('a game nobody started is a forfeit by the home side', (() => { const r = X.tResOf(null, 'a'); return [r.ff, r.a, r.b]; })(), ['a', 0, 0]);

console.log(NL + 'a starter who got hurt (12-07)');
{ const five = ['QB', 'RB', 'WR', 'WR', 'TE'].map((pos, i) => ({ id: 200 + i, n: 'Man ' + i, pos, season: 2025, r: 80 }));
  const ln = o => Object.assign({ att: 0, comp: 0, py: 0, ptd: 0, int: 0, sk: 0, car: 0, ry: 0, rushtd: 0, tgt: 0, rec: 0, recy: 0, rtd: 0, long: 0, fum: 0 }, o);
  /* the back (slot 1) had 40 yards and a fumble, got hurt; the backup in his slot then ran for 6 */
  const g = { a: { team: { five } }, b: { team: { five } }, drives: [
    { by: 'a', ps: [ln({ att: 5, comp: 3, py: 30 }), ln({ car: 2, ry: 6 }), ln({}), ln({ rec: 3, recy: 30, tgt: 4, long: 15 }), ln({})], sub: [{ i: 1, id: 201, season: 2025, n: 'Man 1', pos: 'RB', s: ln({ car: 8, ry: 40, fum: 1, long: 0 }) }],
      after: { score: { a: 7, b: 0 }, out: { a: ['201-2025'], b: [] } } }] };
  const r = X.tResOf(g, null);
  ok('his own 40 yards stay his, not the backup\'s 6', [r.box.a[1][7], r.box.a[1][6], r.box.a[1][14]], [40, 8, 1]);
  ok('a man who never left keeps his slot', r.box.a[0][2], 30);
  ok('the defense took the fumble, whoever had the ball', r.take.a, { sk: 0, int: 0, fum: 1 });
  const legacy = X.tResOf({ drives: [{ by: 'a', ps: [ln({}), ln({ car: 2, ry: 6 })], after: { score: { a: 0, b: 0 }, out: { a: ['201-2025'] } } }] }, null);
  ok('an older game with no sub reads its slot as before', [legacy.box.a[1][7], legacy.take], [6, undefined]);
  const T = { teams: { x: { tid: 'x', name: 'X', team: { five, dst: { n: 'Bills' } } }, y: { tid: 'y', name: 'Y', team: { five, dst: { n: 'Jets' } } } },
    games: [{ k: 'k0-0', a: 'x', b: 'y', res: Object.assign(legacy, { w: 'x' }), hurt: { a: { 1: X.tResOf(g, null).box.a[1] } } }] };
  const L = X.tLeaders(T), rb = L.P.find(p => p.key === 'x:1'), dy = L.D.find(d => d.tid === 'y');
  ok('a line rebuilt for an older game is the one the leaders use', [rb.ry, rb.car, rb.g], [40, 8, 1]);
  ok('...and his fumble counts for the defense that forced it', dy.fum, 1);
  const m = fs.readFileSync(new URL('../public/season/match.js', import.meta.url), 'utf8');
  ok('the drive and the checkpoint carry sub, and a drive\'s lines are a copy', [m.includes('ps:JSON.parse(JSON.stringify(M.ps)),sub:subRec(),done:'), m.includes('ps:M.ps,sub:subRec(),out:M.out'), m.includes('if(s.sub) linesFrom({sub:s.sub});')], [true, true, true]);
  ok('putting the backup back in only changes the man', /function benchHurt\(\)\{[^\n]*M\.lineup\[i\]=p; GAME\.sub\(i,p\);/.test(m) && !/function benchHurt\(\)\{[^\n]*subSlot/.test(m), true);
  ok('the box score lists a starter who left, after the five', m.includes("(M.out||[]).includes(keyOf(g.p))?'hurt':'subbed out'"), true); }

console.log(NL + 'the menu and the BFT');
const season = fs.readFileSync(new URL('../public/season/season.js', import.meta.url), 'utf8'), page = fs.readFileSync(new URL('../public/season/index.html', import.meta.url), 'utf8');
ok('the tournament has the quick game\'s spot on the menu', [season.includes('<section class="bt bt-quick bt-tour">'), season.includes('id="qg">Play</button>')], [true, false]);
ok('the page loads the tournament', /<script src="tour\.js\?v=\w+"><\/script>/.test(page), true);
ok('only the BFT can start one', src.includes("const tourAdmin=()=>window.ACCT==='bft';") && src.includes("const canNew=adm&&(!live||T.status==='done'), both=live&&canNew;") && src.includes("const start=canNew?`<button class=\"btn${live?'':' w'}\" id=\"tour-new\">${both?'Start new':'Start new tournament'}</button>`:'';"), true);
ok('everyone else sees no tournament or View tournament', src.includes("'<span class=\"bt-none\">No tournament in progress</span>'") && src.includes("id=\"tour-view\" data-tour>${both?'View':'View tournament'}</button>"), true);
ok('the BFT sets the quarter length and defense level (15 minutes and Legend to start; Gabe games stay Legend)', src.includes("const dz=R.mode==='gabe'?'legend':R.dst, rules={qlen:+R.qlen||TOUR_QLEN,mode:R.mode,pos:R.pos.slice(0,5).concat(dz),pack:{...R.pack},dst:dz};") && src.includes("qlen:String(TOUR_QLEN)") && src.includes("dst:'legend',prize:'100',cut:'0'};") && src.includes('const TOUR_QLEN=900') && src.includes("seg('qlen',") && src.includes('${mnTeams(R,PK)}') && fs.readFileSync(new URL('../public/season/menus.js', import.meta.url), 'utf8').includes("mnPic(R,'dst',t,MN_TL[t]"), true);
ok('live scores: every drive puts the score and clock on the tournament, the groups and the bracket show them, the hub looks again while one is live', [fs.readFileSync(new URL('../public/season/pvp.js', import.meta.url), 'utf8').includes("g.tour&&typeof tourLiveScore==='function'?tourLiveScore(g):null;"), src.includes('G.live=live; return T;'), src.includes("Live · '+tLiveTxt(G.live)"), src.includes('esc(tLiveTxt(L))'), src.includes('tourLivePoll(T);')], [true, true, true, true, true]);
{ const c = vm.createContext({ Math, Number, String }); vm.runInContext('const TOUR_QLEN=900; ' + src.slice(src.indexOf('const tClock='), src.indexOf('let TOUR_POLL')) + ' this.f=tGameLeft; this.q=tLiveTxt;', c);
  ok('live games show the quarter clock and how much of the game is left', [c.q({ q: 3, clock: 699.79 }), c.f({ q: 3, clock: 699.79 }, 900), c.f({ q: 1, clock: 420 }, 420), c.f({ q: 4, clock: 5 }, 900), c.f({ q: 5, clock: 300 }, 900)], ['Q3 11:40', '26:40 left', '28:00 left', '0:05 left', 'Overtime']); }
ok('the small bracket uses the ESPN abbreviations the dashboard passes in (saved on joining), made-up ones only as a fallback', [fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8').includes("_logoMap[t.id]||'',t.abbrev||''"), src.includes('abbrev:pvpAbbr(me)||null'), src.includes("((T.teams[t]||{}).abbrev)||(typeof pvpAbbr==='function'&&pvpAbbr(t))||AB[t]")], [true, true, true]);
ok('groups and leaders: pixel heroes, group tabs opening on yours, games as bracket cards, a top-three podium', [src.includes('function tGroupsHero(T)'), src.includes('const m=T.groups.findIndex(g=>g.includes(me)); TOUR_GRP=m>=0?m:0;'), src.includes("tGameCard(T,x,'Game '+num.get(x.k))"), src.includes("HX.podium(L,val,c[0])+HX.table(cols,by,L,'data-ts')")], [true, true, true, true]);
ok('Seasons History (12-10): tournaments for everyone in a wooden case with the champion and MVP (kept in the summary), head-to-head plaques, every finished season on the shelf (titles counted alone); its classes are hs- only, so the wood never reaches the win probability bar or the streak strip', [src.includes('async function tourHistHTML(){'), src.includes('prize:tPrize(T.prize),mvp:tMvpRec(T)}; }'), season.includes("let TRO_TAB='tour';"), season.includes("tabs=[['tour','Tournaments'],['h2h','Head to head'],['sea','Seasons']]"), season.includes("if(!won) Object.assign(T,{kind:'res'},seasonFinish());"), season.includes("const titles=()=>trophies().filter(t=>t.kind!=='res');"), season.includes('<h2 class="hm-h">Seasons History</h2><div class="bt-acts"><button class="btn w" id="st-tro">View history</button>'), fs.readFileSync(new URL('../public/season/pvp.js', import.meta.url), 'utf8').includes('<div class="hs-wall">'), page.includes('.hs-plate{position:relative;'), !page.includes('\n.wp{'), !page.includes('\n.wc{'), page.includes('.hs-shelf .hs-in{')], [true, true, true, true, true, true, true, true, true, true, true, true]);
{ const E=fs.readFileSync(new URL('../public/season/engine.js', import.meta.url), 'utf8'), MJ=fs.readFileSync(new URL('../public/season/match.js', import.meta.url), 'utf8'), PJ=fs.readFileSync(new URL('../public/season/pvp.js', import.meta.url), 'utf8');
  ok('12-10 round: the MVP card on Leaders (photo with team badge, four stat cells, next two as rows) and a team badge on each MVP in the case; a celebrating man drawn in front; a touchdown film that runs through the celebration and can\'t be skipped by the side that gave it up; a coin toss to open new head-to-head games, the second half going to whoever didn\'t have the opening ball', [src.includes('<span class="tmv-bd">'), src.includes('<span class="hs-bd">'), page.includes('.tmv-st{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));'), E.includes('(CELS.has(p.state)?1e4:0)'), E.includes("on=k<(sc?8:6)&&(S.result&&S.result.kind==='td'"), MJ.includes("tdL=lockTD&&p.kind==='td'"), MJ.includes('sk.onclick=()=>{ if(locked) return;'), PJ.includes('function pvpToss(g,role)'), PJ.includes('score:{a:0,b:0},toss:{}};'), PJ.includes('if(g.status===\'active\'&&g.toss&&!(g.toss.pick&&pvpTossSeen(g.id))) return pvpToss(g,role);'), MJ.includes("rcv=T0&&T0.first?oppR(T0.first):'b'"), page.includes('.pv-coin i.t{transform:rotateX(180deg);}')], [true, true, true, true, true, true, true, true, true, true, true, true]);
  ok('tournament games made from v1054 on open with the coin toss: side a calls, the higher seed in the knockout rounds and the home team in a group; the call keeps that note', [src.includes("toss:{by:G.grp!=null?'home':'seed'}}; }"), PJ.includes('f.toss=Object.assign({},f.toss,{call,res,win});'), PJ.includes("const why=T.by==='seed'?'the higher seed':T.by==='home'?'the home team':null;"), src.includes("e&&e.toss?(yours?'Coin toss · your call':'Coin toss')")], [true, true, true, true]); }
ok('the tournament MVP (12-10): the Season MVP points over every game, leading the Leaders tab while it is on and named under the champion when it is done', [src.includes('function tMvp(T){'), src.includes("const tPts=s=>typeof shScore==='function'?shScore(s):"), src.includes("GFL Bucks</span>`:''}</div>`+tMvpHTML(T):'')"), src.includes('return tLeadersHero(T)+tMvpHTML(T)+pills+'), src.includes("${done?'Tournament MVP':'MVP race · leader'}")], [true, true, true, true, true]);
ok('spectating: a drive without film plays through the simulator from its own side, never a blank field', [fs.readFileSync(new URL('../public/season/match.js', import.meta.url), 'utf8').includes('if(!hasF) return pvpReplaySim(d,own);'), fs.readFileSync(new URL('../public/season/match.js', import.meta.url), 'utf8').includes('if(!dr) return pvpReplaySim(d,own);'), fs.readFileSync(new URL('../public/season/match.js', import.meta.url), 'utf8').includes('script:d.plays.filter(p=>p.kind!==\'two\'&&p.kind!==\'pat\'&&p.kind!==\'ret\'&&p.kind!==\'onside\').map(p=>Object.assign({},p)),mine:own,def:M.oppD')], [true, true, true]);
ok('tournament film is kept per drive for spectators, read first, and cleared when the next tournament starts', [fs.readFileSync(new URL('../public/season/match.js', import.meta.url), 'utf8').includes("if(!ck&&P.doc&&P.doc.tour&&FZ.length) pvpPut(filmId(P.id,P.role)+'_'+fk"), fs.readFileSync(new URL('../public/season/match.js', import.meta.url), 'utf8').includes("const k=await pvpGet(filmId(P.id,d.by)+'_'+d.fk)"), src.includes('if(old&&old.id) tFilmSweep(old.id).catch(()=>{});'), src.includes("const pre=PVP_NS+'film_tr'+id")], [true, true, true, true]);
{ const A=fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), SP=fs.readFileSync(new URL('../public/season/sprites.js', import.meta.url), 'utf8');
  ok('team colors and uniforms: every manager edits their own in their locker room, saved on the profile, handed to GFL Seasons, worn in every game', [A.includes("String(_me.teamId||'')!==String(_kitEd.tid)) return;"), A.includes("visiting?kitViewHTML(t):kitEditorHTML(t)"), A.includes('gflPatchProfile(_me.k1,{kit:JSON.stringify(k)})'), A.includes('kitArg(kitOfTeam(t.id))]'), SP.includes('function dressTeams(home,away,hTid,aTid)'), ['dressTeams(hc,ac,home.tid,away.tid)'].every(x=>fs.readFileSync(new URL('../public/season/pvp.js', import.meta.url), 'utf8').includes(x))], [true, true, true, true, true, true]);
  ok('the uniform preview is the game sprite (no numbers), colors come off a wheel', [A.includes("fetch('/season/sprites.js',{cache:'no-cache'})"), A.includes("im=S.renderSprite('o',side?'side':'front',side?'run':'stand',side?3:0,null,2)"), A.includes('function kitWheelDraw(cv,v,fit)'), A.includes('function kitSVG')], [true, true, true, false]);
  { const c = vm.createContext({ Math, Number, String, parseInt });
    vm.runInContext(A.slice(A.indexOf('const kitRGB='), A.indexOf('const KIT_PARTS=')) + A.slice(A.indexOf('const KIT_PARTS='), A.indexOf('function kitOfTeam(tid)')) +'; this.J=kitJersey; this.L=kitLum; this.up=kitUniUp;', c);
    const h = c.J('#f0ce26', 'home'), a = c.J('#1c5cae', 'away');
    ok('home jerseys stay dark, away jerseys light, in their own hue (dashboard)', [c.L(h) <= .5, c.L(a) >= .75, c.J('#1c5cae', 'home'), c.J('#eef0f3', 'away')], [true, true, '#1c5cae', '#eef0f3']);
    ok('an older saved uniform comes up to six colours', c.up({ helmet: '#111111', jersey: '#222222', pants: '#333333', trim: '#444444' }), { stripeOn: false, stripe: '#444444', helmet: '#111111', jersey: '#222222', pants: '#333333', arms: '#444444', socks: '#222222', shoes: '#111318' }); }
  { const SPs = fs.readFileSync(new URL('../public/season/sprites.js', import.meta.url), 'utf8'), c = vm.createContext({ Math, Number, String, parseInt, URLSearchParams, location: { search: '' } });
    vm.runInContext(SPs.slice(0, SPs.indexOf('/* put the kits on')) + '; this.U=uniKit; this.L=lumC;', c);
    const k = c.U({ helmet: '#7a182c', jersey: '#f0ce26', pants: '#e8ebef', arms: '#111318', socks: '#7a182c', shoes: '#ffffff' }, 'home');
    const ks = c.U({ helmet: '#7a182c', stripeOn: true, stripe: '#ffffff', jersey: '#111111', pants: '#e8ebef', arms: '#111318', socks: '#7a182c', shoes: '#ffffff' }, 'home');
    ok('a helmet stripe, switched on, in its own colour', [ks.plain, ks.stripe], [0, '#ffffff']);
    ok('in the game: one-colour helmet, arms, socks and shoes of their own, and the home jersey kept dark', [k.plain, k.acc, k.sock[1], k.shoe[0], c.L(k.jersey[1]) <= .5], [1, '#111318', '#7a182c', '#ffffff', true]); }
  ok('the leaders\' rows wear each team color, not gold (drawn by the season\'s table since 12-23)', src.includes('tcol:r.tid') && fs.readFileSync(new URL('../public/season/hub.js', import.meta.url), 'utf8').includes('data-tcol="${o.tcol}"') && src.includes('tColorize(T);'), true); }
ok('the bracket: round tabs on the round being played, full-width game cards, the whole bracket small with Watch and Play', [src.includes('<div class="br-rd${R.length'), src.includes('if(R[r].some(m=>!m.bye&&m.w==null)) return r;'), src.includes('class="br-m'), src.includes('class="kt-wrap"'), src.includes('function tBracketHero(T,proj)'), src.includes('data-play="${G.k}"')], [true, true, true, true, true, true]);
ok('the bracket shows during the group stage, projected from the tables, without the teams the cut takes', src.includes("const P=Object.assign({},T,{seeds:tKoSeeds(T).seeds}), v=tBracketView(P,true); return tBracketHero(P,true)"), true);
ok('it lives under the test names in a test', src.includes("const tourDoc=()=>PVP_NS+'tour_cur';"), true);

const eng = fs.readFileSync(new URL('../public/season/engine.js', import.meta.url), 'utf8'), mat = fs.readFileSync(new URL('../public/season/match.js', import.meta.url), 'utf8');
ok('stamina (12-09) and injuries (tournaments 12-07, every h2h game 12-18) are off in every head-to-head game', [mat.includes('GAME.staOn(!(o&&o.pvp))'), mat.includes('GAME.hurtOn(!(o&&o.pvp))'), eng.includes('s0=STA_ON?STA[i]:100'), eng.includes('if(HURT_ON&&!S.injury&&Math.random()<(HURT[kind]||.004)'), eng.includes('hurtOn(v){ HURT_ON=v!==false; }')], [true, true, true, true, true]);
{ const a = mat.indexOf('function pvpOppSync(){'), b = mat.indexOf('function pvpPump(){', a), c = vm.createContext({ Math });
  vm.runInContext('const oppR=r=>r===\'a\'?\'b\':\'a\'; let M; ' + mat.slice(a, b) + ' this.run=(m)=>{ M=m; pvpOppSync(); return M; };', c);
  const st = (py, ry, att, ra, sk, int) => ({ py, ry, att, ra, sk, int, ptd: 0, rtd: 0 }), fum = n => [{ fum: n }, { fum: 0 }];
  /* you are b; their (a) drives carry running totals: 40, then 95, then 160 yards. You reopened after drive 1 and watched only the last one. */
  const doc = { drives: [{ by: 'a', st: st(30, 10, 4, 2, 0, 0), ps: fum(0) }, { by: 'b', st: st(5, 5, 1, 1, 0, 0) }, { by: 'a', st: st(60, 35, 9, 6, 1, 1), ps: fum(0) }, { by: 'b', st: st(9, 9, 2, 2, 0, 0) }, { by: 'a', st: st(110, 50, 15, 10, 3, 1), ps: fum(1) }] };
  const m = c.run({ pvp: { role: 'b', idx: 5, doc }, opp: { plays: 3, yds: 65, drives: 1 }, dst: { sk: 2, int: 0, fum: 1 } });
  ok('head to head: yards allowed, sacks and takeaways cover the whole game, not just the drives watched', [m.opp.yds, m.opp.plays, m.opp.drives, m.dst.sk, m.dst.int + m.dst.fum], [160, 28, 3, 3, 2]);
  const m2 = c.run({ pvp: { role: 'b', idx: 3, doc }, opp: {}, dst: {} });
  ok('...and only up to the drive on screen', [m2.opp.yds, m2.opp.drives], [95, 2]); }
ok('offensive speed tops out at 96, nothing rescaled', page.includes('POOL.forEach(p=>{ const k=SPI[p.pos]; if(k!=null&&p.a&&p.a[k]>96) p.a[k]=96; });'), true);
console.log(NL + 'the whole league hears when one starts and ends');
{ const grab = lifter(new URL('../public/app.js', import.meta.url));
  const cards = (tour, now, games) => { const c = vm.createContext({ _me: { teamId: '5' }, seasonAllowed: () => true, _ownerMap: { 1: 'Mara' }, _gsInv: { games: games || [], tour }, Date: { now: () => now || 2e12 }, Number, String,
      ntDayOf: t => 'd' + t, ntStat: (o, n, v, l) => [o, n, v, l].join('|') });
    vm.runInContext(grab('function ntGflInvites(out){') + NL + 'this.f=ntGflInvites;', c); const out = []; c.f(out); return out.map(x => [x.kind, x.title, x.art, x.go]); };
  ok('a tournament opens: a card for everyone', cards({ id: 't1', st: 'open', size: 8, invite: 'open', at: 2e12 - 1000 }), [['gstour', 'Tournament started', '|GFL Seasons|8 teams|open to join', 'gftour']]);
  ok('it ends: the champion, crest and final score', cards({ id: 't1', st: 'done', size: 8, at: 2e12, champ: { tid: '1', name: 'Marathon Men' }, opp: { name: 'Florida Man' }, final: { m: 27, t: 20 } }), [['gschamp', 'Tournament champion', 'Mara|Marathon Men|27–20|won the final', 'gftour']]);
  ok('called off: no card', cards({ id: 't1', st: 'cancelled', size: 8, at: 2e12 }), []);
  ok('three days on: gone', cards({ id: 't1', st: 'open', size: 8, at: 2e12 - 3 * 864e5 - 1 }), []);
  const opp = { tid: '1', name: 'Marathon Men' }, tg = [{ id: 'g1', tour: 1, role: 'a', st: 'active', turn: '5', opp, score: { a: 7, b: 3 }, at: 2e12 }, { id: 'g2', tour: 1, role: 'a', st: 'done', opp, score: { a: 7, b: 3 }, at: 2e12 }];
  ok('a tournament game\'s cards open the tournament, not head to head', cards(null, 0, tg).map(x => [x[0], x[3]]), [['gsturn', 'gftour'], ['gswin', 'gftour']]);
  ok('a head-to-head game\'s cards still open head to head', cards(null, 0, tg.map(x => ({ ...x, tour: undefined }))).map(x => x[3]), ['gflseasons', 'gflseasons']);
  const pvp = fs.readFileSync(new URL('../public/season/pvp.js', import.meta.url), 'utf8');
  { const ses = fs.readFileSync(new URL('../public/season/season.js', import.meta.url), 'utf8'), mt = fs.readFileSync(new URL('../public/season/match.js', import.meta.url), 'utf8');
    ok('leaving a tournament game goes back to the tournament', [pvp.includes("function pvpLeave(doc){ pvpSpecEnd(); if(!(doc&&doc.tour&&typeof tourOpen==='function')) return pvpHub();"), ses.includes('return pvpLeave(MATCH.M.pvp.doc); }'), mt.includes('pvpLeave(P.doc); };'), mt.includes("$('#again').onclick=(d=>()=>pvpLeave(d))(M.pvp.doc)")], [true, true, true, true]); }
  ok('spectating: both sides replayed from where this phone left off, live, nothing written or deleted', [mat.includes("if(P.spec){ if(P.idx<D.length) return pvpReplay(D[P.idx]);"), mat.includes('swap:!own'), mat.includes("if(M.pvp&&!M.pvp.spec){ const P=M.pvp; pvpFilmDel(P);"), mat.includes("doc.drives.length>P.idx||doc.status==='done'"), pvp.includes('async function pvpWatch(id,still)'), pvp.includes('return pvpOpen(id,still);   /* your own game plays as yours */'), src.includes('data-watch="${G.id}"'), src.includes("b.onclick=()=>pvpWatch(b.dataset.watch,openStill('#tr-root'))"), src.slice(src.indexOf('function tGameCard'), src.indexOf('function tLeadersHero')).includes('data-watch'), pvp.includes("Group games can’t be watched")], [true, true, true, true, true, true, true, true, true, false]);
  { const tr = fs.readFileSync(new URL('../public/season/tour.js', import.meta.url), 'utf8'), line = tr.split(/\r?\n/).find(l => l.startsWith('const tFilmNew='));
    const seen = { g1: 0, g2: 4, g3: 9999, g4: 3 }, tFilmNew = new Function('pvpSeenGet', 'PVP_SEEN_ALL', line + ' return tFilmNew;')(id => seen[id] || 0, 9999);
    ok('the Watch button lights only for footage this phone has not seen', [tFilmNew({ id: 'g1', live: { n: 2 } }), tFilmNew({ id: 'g2', live: { n: 4 } }), tFilmNew({ id: 'g2', live: { n: 5 } }), tFilmNew({ id: 'g3', res: { a: 1 } }), tFilmNew({ id: 'g4', res: { a: 1 } }), tFilmNew({ id: 'g1' })], [true, false, true, false, true, false]);
    { const eng = fs.readFileSync(new URL('../public/season/engine.js', import.meta.url), 'utf8');
      ok('fourth down keeps the timeout button, and it calls the timeout', [/if\(pre&&S\.fourth\)\{[\s\S]{0,500}id="tmo"/.test(eng), eng.includes("$('#fg').onclick=()=>{ if(!fg) return; land(); fgStart(fgd); }; $('#tmo').onclick=()=>MATCH.timeout();")], [true, true]);
      ok('between plays the clocks run 6x at the line and 2x walking back to it', mat.includes('const PLAYCLOCK=40, RUNOFF=6, REGROUP=2;')&&mat.includes("dt*(GAME.S.phase==='regroup'?REGROUP:RUNOFF)"), true); }
    ok('watched to the end marks a game fully seen', mat.includes('pvpSeen(P.id,PVP_SEEN_ALL); M.q=5; bug(); return final();'), true);
    { const a = tr.indexOf('const TOUR_HEALED='), b = tr.indexOf('const tClock='), calls = [];
      const mk = new Function('TOUR', 'tourLiveScore', 'tourReportGame', tr.slice(a, b) + ' return tourHeal;');
      const T = { id: 't', games: [{ k: 'k1', live: { n: 3 } }, { k: 'k2', live: { n: 9 } }, { k: 'k3', res: { a: 1 } }, { k: 'k4', live: { n: 5 } }] };
      const heal = mk(T, g => { calls.push('live:' + g.id); return Promise.resolve(); }, g => { calls.push('res:' + g.id); return Promise.resolve(); });
      const gm = (id, k, n, st) => ({ id, tour: { id: 't', k }, drives: Array(n).fill({}), status: st || 'active' });
      heal(gm('g1', 'k1', 4)); heal(gm('g1', 'k1', 4)); heal(gm('g2', 'k2', 9)); heal(gm('g3', 'k3', 12, 'done')); heal(gm('g4', 'k4', 8, 'done')); heal({ ...gm('g5', 'k1', 4), tour: { id: 'other', k: 'k1' } });
      ok('a bracket behind its game catches up once per drive; up to date or finished games are left alone', calls, ['live:g1', 'res:g4']); }
    ok('the tournament score is saved before the lists, and any game load can repair it', [pvp.includes("const F=pvpFollow(g); await F.lists;"), pvp.includes("if(g&&g.tour&&typeof tourHeal==='function') tourHeal(g); return g;"), tr.includes('TOUR_POLL=setTimeout(async()=>{ TOUR_POLLN++;')], [true, true, true]); }
  ok('a drive updates both lists; a stale entry heals when its game opens', [pvp.includes('await F.lists;   /* both lists, every drive'), pvp.includes("if(!e||String(e.turn)!==String(g[g.next].tid)) pvpBoxes(g,null,'me')")], [true, true]);
  ok('waiting on the other side, opening the game puts their list right once a drive', pvp.includes("if(g.status==='active'&&g.next!==role){ const k='gfl-pvp-oppfix-'+PVP_NS+'-'+g.id")&&pvp.includes("if(had!==n) pvpBoxes(g,null,'opp')"), true);
  /* NEVER BACKWARDS: the list guard against a fake database that keeps a version and refuses a write made against an old one */
  { const a = pvp.indexOf('const pvpRank='), b = pvp.indexOf("/* this phone's own copy");
    const db = {}; let ver = 0, cut = null;
    const fake = async (u, o) => { const m = (o && o.method) || 'GET', doc = decodeURIComponent(u.split('/live/')[1].split('?')[0]);
      if (m === 'GET') { const d = db[doc]; if (!d) return { ok: false, status: 404 }; const f = new URL(u).searchParams.get('mask.fieldPaths');
        return { ok: true, status: 200, json: async () => ({ updateTime: d.ut, fields: d.fields[f] ? { [f]: d.fields[f] } : {} }) }; }
      if (cut) { const c = cut; cut = null; await c(); }   /* another writer lands between this one's read and its write */
      const q = new URL(u).searchParams, d = db[doc], want = q.get('currentDocument.updateTime'), none = q.get('currentDocument.exists') === 'false';
      if ((want && (!d || d.ut !== want)) || (none && d)) return { ok: false, status: 400 };
      const nd = d || (db[doc] = { fields: {} }); Object.assign(nd.fields, JSON.parse(o.body).fields); nd.ut = 't' + (++ver); return { ok: true, status: 200, json: async () => ({ updateTime: nd.ut }) }; };
    const { pvpBoxSet } = new Function('pvpUrl', 'PVP_NS', 'fetch', pvp.slice(a, b) + ' return {pvpBoxSet};')(id => 'https://x/live/' + encodeURIComponent(id) + '?key=k', 'pvp', fake);
    const get = id => JSON.parse(db.pvpbox_7.fields['g_' + id].stringValue), e = (n, turn, st, x) => Object.assign({ id: 'g', st: st || 'active', n, turn }, x || {});
    const out = [];
    out.push(await pvpBoxSet('7', e(3, '7')), await pvpBoxSet('7', e(4, '2')), await pvpBoxSet('7', e(3, '7')), get('g').n);
    cut = () => pvpBoxSet('7', e(5, '7'));   /* drive 5 lands while a repair from drive 4 is between its read and its write */
    out.push(await pvpBoxSet('7', e(4, '2')), get('g').n, get('g').turn);
    out.push(await pvpBoxSet('7', e(9, '', 'done')), await pvpBoxSet('7', e(9, '', 'done', { seen: 1 })), await pvpBoxSet('7', e(9, '', 'done')), get('g').seen, await pvpBoxSet('7', e(12, '2')));
    ok('a list never goes back to an earlier point in its game, even with two writers at once; seen is kept', out, [true, true, false, 4, false, 5, '7', true, true, true, 1, false]); }
  /* OWED SAVES: a drive whose follow-up saves are cut off is sent again when the app next opens, and crossed off once it lands */
  { const a = pvp.indexOf('const PVP_OWE='), b = pvp.indexOf('/* a drive goes on the end of the game');
    const store = {}, ls = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
    let listsUp = false, sent = [], tourSent = [];
    const mk = new Function('localStorage', 'PVP_NS', 'pvpLoad', 'pvpBoxes', 'tourLiveScore', 'tourReportGame', pvp.slice(a, b) + ' return {pvpOwe,pvpFollow,pvpOwedRetry};');
    const game = { id: 'g9', status: 'active', tour: { id: 't', k: 'k' }, drives: [{}, {}, {}, {}] };
    const api = mk(ls, 'pvp', async id => id === 'g9' ? game : null, async g => { if (!listsUp) throw new Error('offline'); sent.push(g.id); }, async g => { tourSent.push(g.id); }, async () => {});
    api.pvpOwe('g9', true); const F = api.pvpFollow(game); let failed = false; try { await F.lists; } catch (x) { failed = true; }
    const owedAfterCut = Object.keys(JSON.parse(store['gfl-pvp-owe-pvp'])).length;
    listsUp = true; await api.pvpOwedRetry(); const owedAfterRetry = Object.keys(JSON.parse(store['gfl-pvp-owe-pvp'])).length;
    ok('a drive cut off before its lists saved is sent again on the next open, then crossed off', [failed, owedAfterCut, sent, owedAfterRetry, tourSent.includes('g9')], [true, 1, ['g9'], 0, true]);
    ok('every drive notes what it owes before it starts, and the Seasons screen sends what is still owed', [pvp.includes("async function pvpAppend(id,rec,known){ pvpOwe(id,true);"), pvp.includes('F.tour.then(ok=>{ if(ok) pvpOwe(g.id,false); });'), pvp.includes('async function pvpBadge(){ pvpOwedRetry().catch(()=>{});')], [true, true, true]); }
  { const ses = fs.readFileSync(new URL('../public/season/season.js', import.meta.url), 'utf8'), app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  ok('forfeit: the ✕ menu confirms, the game ends as a loss for whoever forfeited, everywhere', [ses.includes("function gameMenu(step)"), ses.includes("The game ends now as a loss for you, whatever the score."), pvp.includes("f.status='done'; f.ff=P.role;"), pvp.includes("g.ff?{ff:g.ff}:{}"), pvp.includes("o[x.ff?(x.ff===x.role?'l':'w')"), src.includes("tResOf(g,g.ff||null)"), mat.includes("ffMe?'You forfeited'"), app.includes("won=x.ff?x.ff!==x.role:mine>theirs")], [true, true, true, true, true, true, true, true]); }
  { const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), vh = app.slice(app.indexOf('function kitViewHTML'), app.indexOf('function kitPaintView'));
    ok('a visited locker room shows their home and away uniforms and nothing to change', [app.includes("${t&&_me?(visiting?kitViewHTML(t):kitEditorHTML(t)+clubHTML(t)):''}"), /<button|<input|onclick|kitSave/.test(vh), vh.includes('data-w="${w}" data-view="front"')], [true, false, true]); }
  ok('the head-to-head list leaves tournament games out', [pvp.includes('const hh=box.games.filter(x=>!x.tour);'), pvp.includes("const live=hh.filter("), pvp.includes("'Tournament · '")], [true, true, false]);
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  ok('a phone copy of its own list entry counts for ten minutes at most', [pvp.includes("&&Date.now()-(o.at||0)<PVP_OWN_FOR) games[i]=o; else localStorage.removeItem(pvpOwnKey(g.id));"), app.includes("&&Date.now()-(o.at||0)<10*60*1000) games[i]=o; else localStorage.removeItem('gfl-pvp-own-pvp-'+g.id);")], [true, true]);
  ok('the Seasons badge leaves out finished tournament games', app.includes("if(x.st==='done'){ if(x.seen||x.tour) return false;"), true);
  ok('the homepage reads the note from the list it already reads (no read of its own)', app.includes("if(k==='tour') try{ tour=JSON.parse(v.stringValue); }catch(e){} });") && app.includes('gsInvTake(tid,games,tour);'), true);
  { const c = vm.createContext({ Math, Number, String, JSON });
    vm.runInContext('const bucks2=v=>Math.round(((Number(v)||0)+Number.EPSILON)*100)/100; let _tourWins=null; ' + grab('function tourWinsFrom(T){') + NL + 'this.f=tourWinsFrom;', c);
    const T = { id: 'now', status: 'done', champ: '5', done: 300, prize: 100, hist: [{ id: 'old', champ: { tid: '10' }, done: 100, prize: 50 }, { id: 'free', champ: { tid: '1' }, done: 200, prize: 0 }] };
    ok('tournament winnings: every paid title on record, with who and when (a free one pays nothing)', c.f(T).map(x => [x.id, x.tid, x.t, x.v]), [['old', '10', 100, 50], ['now', '5', 300, 100]]);
    ok('...and a tournament still going pays nobody yet', c.f({ ...T, status: 'ko', hist: [] }), []); }
  ok('the winnings are in the balance, the board and the replay, from the moment they were won', [app.includes("bamAchPaid(bamAchMine()).concat(_me&&typeof tourWinsFor==='function'?tourWinsFor(_me.teamId):[])"), app.includes("ach=ach.concat(typeof tourWinsFor==='function'?tourWinsFor(tid):[])"), app.includes('try{ tourWinsPoll(); }catch(e){}')], [true, true, true]);
  ok('the BFT sets the winnings; the bracket shows them', [src.includes('${mnPrize(R.prize)}') && fs.readFileSync(new URL('../public/season/menus.js', import.meta.url), 'utf8').includes('id="tr-prize"'), src.includes('prize:tPrize(R.prize)'), src.includes("Winner gets"), src.includes('Winner takes the title and <b>${tPrizeTxt(T)}</b>'), src.includes(',prize:tPrize(T.prize)}; }')], [true, true, true, true, true]);
  ok('start, end and cancel each send it', [src.includes('tourNotify(TOUR).catch(()=>{}); TOUR_TAB=null;'), src.split("if(N&&N.status==='done') await tourNotify(N);").length - 1, src.includes('if(N) await tourNotify(N);')], [true, 2, true]); }
console.log(NL + 'auto (12-06): open to all, the BFT starts it when the count fits a bracket');
{ const c = vm.createContext({ window: {}, PVP_NS: 'pvptest', Math, JSON, Object, Array, Set, String, Date, URLSearchParams, location: { search: '' }, addEventListener: () => {} });
  vm.runInContext(src + NL + 'this.Y={tSizeOk,tAutoJoin,tSizeTxt,tBegin,T_AUTO_MAX};', c); const Y = c.Y;
  ok('only 4, 5, 6, 7, 8, 10 and 12 can start', [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].filter(n => Y.tSizeOk(n)), [4, 5, 6, 7, 8, 10, 12]);
  const T = { ...mkT(6, 'random'), auto: true, size: Y.T_AUTO_MAX, order: ids(6) };
  ok('while joining it has no size and reads Auto; it takes up to 12', [Y.tAutoJoin(T), Y.tSizeTxt(T), T.size], [true, 'Auto', 12]);
  T.size = 6; const made = Y.tBegin(T, 1);
  ok('starting with 6 makes the 6-team bracket and its first games', [T.status, made.length, Y.tAutoJoin(T), Y.tSizeTxt(T)], ['ko', 2, false, '6 teams']);
  const G = { ...mkT(10, 'group'), auto: true }; Y.tBegin(G, 1);
  ok('...and group seeding still works with the count it started with (10 = two groups of 5)', [G.status, G.groups.map(g => g.length)], ['groups', [5, 5]]);
  { const G7 = { ...mkT(7, 'group'), auto: true, size: Y.T_AUTO_MAX }; G7.size = G7.order.length; const m7 = Y.tBegin(G7, 1);
    ok('an Auto one started with 7 on group seeding (the open one on 12-07): one pool of 7, 21 games', [G7.status, G7.groups.map(g => g.length), m7.length], ['groups', [7], 21]); }
  { const F5 = { ...mkT(5, 'random'), auto: true }; const m5 = Y.tBegin(F5, 1);
    ok('an Auto one started with 5 on random seeding: 4v5, and 2v3 (two bye teams) ready at once', [F5.status, m5.map(g => [F5.seeds.indexOf(g.a) + 1, F5.seeds.indexOf(g.b) + 1])], ['ko', [[4, 5], [2, 3]]]); }
  ok('joining never starts an Auto one; Start rechecks the count fresh and refuses one that does not fit', [src.includes('if(F.order.length>=F.size&&!F.auto) made=tBegin'), src.includes("if(!tSizeOk(n)) throw new Error('size'); if(n!==n0) throw new Error('moved'); F.size=n; made=tBegin(F,Date.now());")], [true, true]);
  ok('only the BFT sees Start, greyed out until the count fits', [src.includes('adm&&T.auto?'), src.includes('id="tr-start"'), src.includes("'Start · needs '+T_SIZES_TXT") && src.includes("T_SIZES_TXT='4 to 8, 10 or 12'")], [true, true, true]);
  ok('the setup offers 5 and 7, as a 4x2 grid', [src.includes("seg('size',[['4','4'],['5','5'],['6','6'],['7','7'],['8','8'],['10','10'],['12','12'],['auto','Auto']])"), page.includes('.mu.pv .qs-seg[data-k=size]{grid-template-columns:repeat(4,minmax(0,1fr));}')], [true, true]);
  ok('Auto hides the invite choice and is always open', [src.includes("['12','12'],['auto','Auto']"), src.includes("invite:auto?'open':R.invite")], [true, true]); }

console.log(NL + 'eliminated: the bottom of the group stage goes out (user 12-22)');
ok('how many go out: group seeding only, never more than 4, and at least 4 always stay in',
  [X.tCutN({ seed: 'group', cut: 1 }, 7), X.tCutN({ seed: 'group', cut: 3 }, 7), X.tCutN({ seed: 'group', cut: 4 }, 7), X.tCutN({ seed: 'group', cut: 2 }, 5), X.tCutN({ seed: 'group', cut: 2 }, 4),
   X.tCutN({ seed: 'group', cut: 9 }, 12), X.tCutN({ seed: 'random', cut: 2 }, 8), X.tCutN({ seed: 'manual', cut: 2 }, 8), X.tCutN({ seed: 'group' }, 8), X.tCutN({ seed: 'group', cut: 0 }, 8)],
  [1, 3, 3, 1, 0, 4, 0, 0, 0, 0]);
/* the order the tables make, before any groupmate shuffling: a place at a time, record, differential, points, coin */
const rawOrder = T => { const tabs = T.groups.map((_, gi) => X.tGroupRows(T, gi)), per = Math.max(...T.groups.map(g => g.length)), pct = r => r.w + r.l ? r.w / (r.w + r.l) : 0, out = [];
  for (let q = 0; q < per; q++) out.push(...tabs.map(t => t[q]).filter(Boolean).sort((a, b) => pct(b) - pct(a) || (b.pf - b.pa) - (a.pf - a.pa) || b.pf - a.pf || X.tCoin(T, b.tid) - X.tCoin(T, a.tid)).map(r => r.tid));
  return out; };
const lowWins = (T2, g) => +g.a.slice(1) < +g.b.slice(1);
const coinWins = (T2, g) => X.tCoin(T2, g.k + g.a) < .5;
let allOk = true, bad = [];
for (const n of [5, 6, 7, 8, 10, 12]) for (const cut of [0, 1, 2, 3, 4]) for (const pick of [lowWins, coinWins]) for (let rep = 0; rep < 4; rep++) {
  const T = { ...mkT(n, 'group'), cut }; T.id = 'cut' + n + '-' + cut + '-' + rep + (pick === lowWins ? 'l' : 'c'); X.tBegin(T, 1e12); play(T, pick);
  const c = Math.max(0, Math.min(cut, n - 4)), B = n - c, raw = rawOrder(T), out = T.out || [], ko = T.games.filter(g => g.grp == null), gone = new Set(out); const lost = new Set(); let late = 0;
  ko.slice().sort((a, b) => a.r - b.r).forEach(g => { if (lost.has(g.a) || lost.has(g.b)) late++; lost.add(g.res.w === g.a ? g.b : g.a); });
  const pl = X.tPlaces(T), want = {
    done: 'done', seeds: B, out: c, sameSet: [...T.seeds, ...out].sort().join() === ids(n).sort().join(),
    outAreBottom: out.slice().sort().join() === raw.slice(B).sort().join(), byesAreTop: X.tTree(T)[0].filter(m => m.bye).map(m => m.w).sort().join() === raw.slice(0, Math.max(0, (B <= 4 ? 4 : B <= 8 ? 8 : 16) - B)).sort().join(),
    koGames: B - 1, outPlayKo: ko.some(g => gone.has(g.a) || gone.has(g.b)), late: 0, placesOut: out.every(t => pl[t] && pl[t].p === 'Group stage'), champIn: T.seeds.includes(T.champ) };
  const got = { done: T.status, seeds: T.seeds.length, out: out.length, sameSet: want.sameSet, outAreBottom: want.outAreBottom, byesAreTop: want.byesAreTop, koGames: ko.length, outPlayKo: want.outPlayKo, late, placesOut: want.placesOut, champIn: want.champIn };
  const exp = { done: 'done', seeds: B, out: c, sameSet: true, outAreBottom: true, byesAreTop: true, koGames: B - 1, outPlayKo: false, late: 0, placesOut: true, champIn: true };
  if (JSON.stringify(got) !== JSON.stringify(exp)) { allOk = false; bad.push([n, cut, rep, got]); }
}
ok('every size, 0 to 4 out, 240 tournaments played out: the bottom goes out, the top gets the byes, the rest play to a champion, the out teams finish "Group stage"', allOk ? 'all fine' : bad.slice(0, 3), 'all fine');
{ const same = [5, 6, 7, 8, 10, 12].every(n => [0, 1, 2].every(r => { const T = mkT(n, 'group'); T.id = 'same' + n + r; X.tBegin(T, 1e12); play(T, coinWins);
    const U = JSON.parse(JSON.stringify(T)); return X.tGroupSeeds(U).join() === X.tKoSeeds(U).seeds.join() && !T.out; }));
  ok('with nobody out, a tournament seeds exactly as before', same, true); }
const shapeCut = (n, cut) => { const T = { ...mkT(n, 'group'), cut }; X.tBegin(T, 1e12); play(T, lowWins); const R = X.tTree(T);
  return { byes: R[0].filter(m => m.bye).map(m => sn(T, m.w)), games: R[0].filter(m => !m.bye).map(m => [sn(T, m.a), sn(T, m.b)]), out: (T.out || []).map(t => +t.slice(1)).sort((a, b) => a - b) }; };
ok('7 teams, 1 out: the 7th goes, 1 and 2 have byes, 4v5 and 3v6', shapeCut(7, 1), { byes: [1, 2], games: [[4, 5], [3, 6]], out: [7] });
ok('7 teams, 2 out: 6th and 7th go, 1, 2 and 3 have byes, 4v5', shapeCut(7, 2), { byes: [1, 3, 2], games: [[4, 5]], out: [6, 7] });
ok('7 teams, 3 out: semifinals 1v4 and 2v3', shapeCut(7, 3), { byes: [], games: [[1, 4], [2, 3]], out: [5, 6, 7] });
ok('12 teams, 4 out: the 8 left play quarterfinals', shapeCut(12, 4).games.length, 4);
{ const T = { ...mkT(8, 'group'), cut: 1 }; X.tBegin(T, 1e12); play(T, lowWins); const raw = rawOrder(T), R = X.tTree(T);
  ok('8 teams in two groups, 1 out: the better group winner gets the one bye, the worse 4th place goes', [R[0].filter(m => m.bye).map(m => m.w), T.out], [[raw[0]], [raw[7]]]); }
{ const G = { ...mkT(5, 'group'), auto: true, cut: 4 }; X.tBegin(G, 1); play(G, lowWins);
  ok('an Auto one set to 4 out that starts with 5 teams cuts only 1', [G.seeds.length, (G.out || []).length], [4, 1]); }
{ const T = { ...mkT(7, 'random'), cut: 2 }; X.tBegin(T, 1); play(T);
  ok('random seeding ignores the setting: all 7 in the bracket', [T.seeds.length, !!T.out], [7, false]); }
{ const T = { ...mkT(7, 'group'), cut: 1 }; X.tBegin(T, 1e12); const proj = X.tKoSeeds(T);
  ok('before a game is played the projected bracket already leaves one team out', [proj.seeds.length, proj.out.length], [6, 1]); }
ok('setup: "Eliminated" under Seeding, for a group stage only, 0 up to what the size allows (Auto: up to 4), saved only when above 0',
  [src.includes("const cmax=R.seed!=='group'?0:auto?T_CUT_MAX:Math.max(0,Math.min(T_CUT_MAX,n-4))"), src.includes("${cmax?`<span class=\"qs-l\">Eliminated</span>${seg('cut'"), src.includes("R.seed==='group'&&+R.cut?{cut:+R.cut}:{}")], [true, true, true]);
ok('the group table: yellow number above the bye line, red below a red cut line with no word on it, and no sentence under the group name when there is a cut',
  [src.includes("'<div class=\"tg-line tg-cut\"></div>'"), src.includes("${cut?'':`<small>"), fs.readFileSync(new URL('../public/season/index.html', import.meta.url), 'utf8').includes('.tg-row.out .tg-pos{color:#ff6b7a;}')], [true, true, true]);
{ /* NO GABE DAVIS IN A TOURNAMENT (user 12-22): the real four() from match.js, run on a pool where he is the only legend WR */
  const m = fs.readFileSync(new URL('../public/season/match.js', import.meta.url), 'utf8'), at = m.indexOf('function four(pos,tier){'), fn = m.slice(at, m.indexOf(NL + '}', at) + 2);
  const run = build => { const c = vm.createContext({ Math, Set, PVP_BUILD: build, DR: { got: [] }, LG: null, pvpActive: () => !!build, DEFS: [], TIER: p => p.t,
      isPurp: p => p.id === 4243537, POOL: [{ id: 4243537, pos: 'WR', t: 'legend', n: 'Gabe' }, { id: 1, pos: 'WR', t: 'legend', n: 'A' }, { id: 2, pos: 'WR', t: 'legend', n: 'B' }] });
    vm.runInContext(fn + NL + 'this.F=four;', c); return c.F('WR', 'legend').map(p => p.n).sort(); };
  ok('a team built to join a tournament is never dealt Gabe Davis; head to head and a season still can be',
    [run({ rules: { mode: 'spin', tour: true } }), run({ rules: { mode: 'spin' } }), run(null)], [['A', 'B'], ['A', 'B', 'Gabe'], ['A', 'B', 'Gabe']]);
  ok('joining a tournament builds with the tour flag, and its saved rules are left alone', src.includes('pvpBuild(Object.assign({},T.rules,{tour:true}),async team=>'), true); }
console.log(NL + 'no time limit (12-25): the games of a tournament with nolimit never run out');
{ const run = async (T, docs, box) => { const puts = [], c = vm.createContext({ window: {}, PVP_NS: 'pvptest', Math, JSON, Object, Array, Set, String, Number, Date, URLSearchParams, location: { search: '' }, addEventListener: () => {}, fetch: async () => { throw new Error('no net'); },
      PVP_BOX: box ? { games: box } : null, pvpTid: () => '1', pvpGet: async id => id === 'pvptesttour_cur' ? T : docs[id], pvpPut: async (id, o) => { puts.push(id); T = JSON.parse(JSON.stringify(o)); }, pvpLoad: async id => docs[id], pvpSave: async g => { puts.push('game ' + g.id); }, pvpBoxes: async () => {}, pvpBoxSet: async () => {} });
    vm.runInContext(src + NL + 'this.go=async t=>{ TOUR=t; tMakeAll=async()=>{}; tourNotify=async()=>{}; await tourSweep(); return TOUR; };', c); const out = await c.go(JSON.parse(JSON.stringify(T))); return { T: out, puts }; };
  const DAY = 864e5, now = Date.now(), mk = free => { const T = { ...mkT(6, 'group'), id: 'x', prize: 0 }; if (free) T.nolimit = true; X.tBegin(T, now - 3 * DAY); return T; };
  const docs = T => Object.fromEntries(T.games.map(g => [g.id, { id: g.id, status: 'active', next: 'b', score: { a: 7, b: 3 }, drives: [], tour: { id: 'x', k: g.k } }]));
  { const T = mk(false), r = await run(T, docs(T)); ok('a tournament with the limit still forfeits every game two days old', [r.T.games.filter(g => g.grp != null).every(g => g.res && g.res.ff === 'b'), r.T.status], [true, 'ko']); }
  { const T = mk(true); ok('without it every game is dated a year off', T.games.every(g => g.due - g.at === 365 * DAY), true); const r = await run(T, docs(T)); ok('...and three days on nothing is forfeited or written', [r.T.games.some(g => g.res), r.puts], [false, []]); }
  { const T = mk(true); T.games.forEach(g => { g.due = now - DAY; }); const r = await run(T, docs(T)); ok('games that came with two days on them are put right, not forfeited', [r.T.games.some(g => g.res), r.T.games.every(g => g.due > now + 300 * DAY), r.puts], [false, true, ['pvptesttour_cur']]); }
  { const T = mk(true), D = docs(T), g0 = T.games[0]; D[g0.id].status = 'done'; D[g0.id].score = { a: 7, b: 10 }; const r = await run(T, D, [{ id: g0.id, st: 'done' }, { id: T.games[1].id, st: 'active' }]), n = r.T.games.filter(g => g.res);
    ok('a game of mine that is over but never reached the bracket goes in as it ended', [n.length, n[0] && n[0].k === g0.k, n[0] && n[0].res.w === g0.b, n[0] && n[0].res.ff], [1, true, true, null]); }
  { const T = mk(true); play(T); ok('the rounds after the groups have no limit either', T.games.filter(g => g.grp == null).every(g => g.due - g.at === 365 * DAY), true); }
  ok('no time left is shown anywhere in one', [src.includes("${tFree(T)?'':' · '+left(G)}"), src.includes("'Not started'+(tFree(T)?'':' · '+tLeftTxt(G))"), src.includes("Not started${tFree(T)?'':' · '+tLeftTxt(x)}"), src.split('tLeftTxt(').length - 1, src.split('left(G)').length - 1], [true, true, true, 2, 1]); }
ok('a tournament that could not be read afresh is never swept', [src.includes('await tourGet(); fresh=true;'), src.includes('if(fresh) tourSweep()'), src.split('tourSweep()').length - 1], [true, true, 3]);
console.log(NL + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
