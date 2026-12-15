/* A BYE'S SCORE COUNTS FOR NOTHING, ANYWHERE.
 *
 * In the playoffs some teams set a lineup for a week that decides nothing: the
 * top two and bottom two seeds in round one, and two pairs in round two. ESPN
 * still scores them. This plays the same two rounds twice, once with ordinary
 * bye scores and once with absurd ones, and every answer has to be the same.
 *
 * Run: node scripts/test-byes.mjs
 */
import { lifter, assemble } from './lib/lift.mjs';

let pass = 0, fail = 0;
const ok = (name, got, want = true) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; console.log('  PASS  ' + name); return; }
  fail++; console.log(`  FAIL  ${name}\n          got  ${g}\n          want ${w}`);
};
const head = t => console.log('\n' + t);
const grab = lifter(new URL('../public/app.js', import.meta.url));

const M = assemble(grab, [
  'const weekDecided=', 'const weekScored=', 'function weeksOf(schedule){', 'function weekOver(byWeek,w){',
  'const REGULAR_SEASON_END=', 'function regEndOf(season){', 'const pkPairKey=', 'function poSeedTable(season){', 'function pkSeeds(season){',
  'function pkPlayoffFiller(season,wk){', 'function poFillerOf(season,week){', 'const BYES_FROM=', 'const byeGame=',
  'function byeTeams(season,week){', 'function byeBenched(season,weekly){', 'function betWeekResult(leg,season,wk){',
  'function h2hGames(ownerA,ownerB){', 'function lastMeeting(ownerA,ownerB){', 'function enemiesFor(owner){',
  'let _wkScRank=', 'function weekScoreRanks(week){', 'const poDeadId=', 'function invStats(season,throughWeek){',
  'function ntLastWeek(season){', 'function ntTable(season,throughWeek){',
  'function sbWeekMarkets(book,games,week){', 'const PICKEM_GROUPS=', 'const PICKEM_MIN_PROJ=', 'function sbPickEmMarkets(book,week){',
], ['byeTeams', 'byeBenched', 'betWeekResult', 'h2hGames', 'lastMeeting', 'enemiesFor', 'weekScoreRanks', 'invStats',
  'ntLastWeek', 'ntTable', 'sbWeekMarkets', 'sbPickEmMarkets', 'set'], `
const ALL_SEASONS=['2025','2026'], poDeadGames=()=>new Set(), loadLineups=()=>{};
let _seasonMeta={}, _lineups=null;
const set=(meta,lu)=>{ _seasonMeta=meta; _lineups=lu; _wkScRank={}; _wkScStamp=''; };
const schedSeason=()=>({season:'2026',meta:_seasonMeta['2026'],played:_seasonMeta['2026'].schedule.filter(m=>m.home&&m.away&&m.home.totalPoints>0)});
/* the board, with the pricing left out: who is on sale is the question here */
const sbBoardSeason=()=>'2026', BENCH_SLOTS=[20,21,24], SLOT_NAMES={}, pName=String, playerImg=()=>'', sbAvatar=()=>'', sbTeamAb=o=>o;
const sbProbs=v=>v.map(()=>1/v.length), sbTopProbs=sbProbs;
const sbOutrightAny=(key,t,s,ents)=>({key,on:ents.map(e=>e.k)}), sbYesNoAny=sbOutrightAny;
/* three starters a team, player ids team*10 up, the bye teams' projected best */
const sbRosters=()=>Object.fromEntries(Array.from({length:12},(_,i)=>[i+1,[1,2,3].map(n=>({pid:(i+1)*10+n,slot:2}))]));
const sbPlayerProj=()=>Object.fromEntries(Array.from({length:12},(_,i)=>[1,2,3].map(n=>[(i+1)*10+n,{name:'p',wk:15+(i<2||i>9?20:0)+n}])).flat());`);

/* twelve teams, team i is seed i */
const owners = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, 'o' + (i + 1)]));
const g = (w, h, a, hp, ap) => ({ matchupPeriodId: w, winner: hp > ap ? 'HOME' : 'AWAY',
  home: { teamId: h, totalPoints: hp }, away: { teamId: a, totalPoints: ap } });
const reg = [1, 2, 3, 4, 5, 6].map(i => g(14, i, 13 - i, 200 - i * 5, 100 + i));
/* round one, with ESPN's one-sided rows for the top two; 11 v 12 is for nothing */
const r1 = (x, y) => [{ matchupPeriodId: 15, winner: 'UNDECIDED', home: { teamId: 1, totalPoints: x } },
  { matchupPeriodId: 15, winner: 'UNDECIDED', home: { teamId: 2, totalPoints: y } },
  g(15, 3, 6, 120, 100), g(15, 4, 5, 101, 119), g(15, 7, 8, 131, 99), g(15, 9, 10, 100, 112), g(15, 11, 12, x, y)];
/* round two: 4 v 6 both lost, 7 v 10 both won, so neither decides anything */
const r2 = (x, y) => [g(16, 1, 5, 120, 90), g(16, 2, 3, 99, 111), g(16, 4, 6, x, y), g(16, 8, 12, 98, 121), g(16, 9, 11, 105, 125), g(16, 7, 10, y, x)];
const meta = sched => ({ owners, regEnd: 14, playoffTeamCount: 6, schedule: sched });
/* what each starter scored: ten a man, or whatever a bye team put up */
const weeks = (x, byeIds) => Object.fromEntries(Array.from({ length: 12 }, (_, i) => i + 1)
  .map(t => [t, Array.from({ length: 5 }, (_, n) => [t * 10 + n + 1, byeIds.includes(t) ? x - n : 10 + t + n])]));
const world = (x, y) => [{ 2025: meta([]), 2026: meta([...reg, ...r1(x, y), ...r2(x, y)]) },
  { 2026: { weeks: { 15: weeks(x / 5, [1, 2, 11, 12]), 16: weeks(x / 5, [4, 6, 7, 10]) } } }];
const both = f => { M.set(...world(110, 95)); const a = f(); M.set(...world(400, 1)); return [a, f()]; };
const same = (name, f) => { const [a, b] = both(f); ok(name, b, a); };
const bet = (mk, pick, wk) => M.betWeekResult({ mk: `wk${wk}-${mk}`, pick }, '2026', wk);

head('who is on a bye');
M.set(...world(110, 95));
const list = w => [...M.byeTeams('2026', w)].sort((a, b) => a - b);
ok('round one: the top two and the bottom two', list(15), [1, 2, 11, 12]);
ok('round two: the pair that both lost and the pair that both won', list(16), [4, 6, 7, 10]);
ok('nobody in the regular season', list(14), []);
ok('nobody in a week ESPN has not drawn', list(17), []);
ok('and nobody before 2026', [...M.byeTeams('2025', 15)], []);

head('what is on sale');
const book = { rows: Array.from({ length: 12 }, (_, i) => ({ owner: 'o' + (i + 1), name: 'T' + (i + 1), tid: i + 1, z: {} })) };
const sold = key => (M.sbWeekMarkets(book, [], 15).find(m => m.key === 'wk15-' + key) || {}).on;
const eight = ['o3', 'o4', 'o5', 'o6', 'o7', 'o8', 'o9', 'o10'];
ok('Top Score: the eight playing', sold('high'), eight);
ok('Low Score: the eight playing', sold('low'), eight);
ok('Donut: the eight playing', sold('donut'), eight);
const onBye = k => [1, 2, 11, 12].includes(Math.floor(Number(k.slice(1)) / 10));
ok('Top Player: nobody off a bye team, though theirs project best', sold('player').filter(k => k[0] === 'p' && onBye(k)), []);
ok("Pick 'Em: nobody off a bye team", M.sbPickEmMarkets(book, 15).flatMap(m => m.on).filter(onBye), []);
ok("and there are Pick 'Em groups", M.sbPickEmMarkets(book, 15).length > 0);

head('how the week settles');
ok('Top Score pays the best team that played', bet('high', 'o7', 15), true);
ok('Low Score pays the worst team that played', bet('low', 'o8', 15), true);
['high', 'low'].forEach(k => ['o1', 'o2', 'o11', 'o12'].forEach(o => ok(`${k}: a ticket on ${o} gets its stake back`, bet(k, o, 15), 'push')));
ok('Donut on a bye team: stake back', bet('donut', 'o1:yes', 15), 'push');
ok('Biggest Blowout on the game for nothing: stake back', bet('blow', 'g11-12', 15), 'push');
ok('Top Player off a bye team: stake back', bet('player', 'p11', 15), 'push');
ok("Pick 'Em on a bye team's player: stake back", bet('pe11_31_101', 'p11', 15), 'push');
for (const wk of [15, 16]) {
  same(`week ${wk}: every Top, Low and Donut ticket`, () => Object.values(owners).flatMap(o => [bet('high', o, wk), bet('low', o, wk), bet('donut', o + ':yes', wk)]));
  same(`week ${wk}: Closest Game and Biggest Blowout`, () => ['g3-6', 'g4-5', 'g7-8', 'g9-10', 'g1-5', 'g2-3', 'g8-12', 'g9-11'].flatMap(k => [bet('close', k, wk), bet('blow', k, wk)]));
  same(`week ${wk}: Top Player and Pick 'Em`, () => [35, 85, 105, 125].flatMap(p => [bet('player', 'p' + p, wk), bet('pe35_85_105', 'p' + p, wk)]));
}

head('the rest of the site');
same('past matchups', () => [M.h2hGames('o11', 'o12'), M.h2hGames('o4', 'o6'), M.h2hGames('o3', 'o6')]);
ok('a game for nothing is not a meeting', M.h2hGames('o11', 'o12'), []);
ok('a playoff game is', M.h2hGames('o3', 'o6').length, 1);
same('the last meeting', () => M.lastMeeting('o11', 'o12'));
same('biggest enemies', () => Object.values(owners).map(o => M.enemiesFor(o)));
same("where each score placed that week", () => [M.weekScoreRanks(15), M.weekScoreRanks(16)]);
ok('eight teams placed in round one', Object.keys(M.weekScoreRanks(15)).length, 8);
same('share price stats', () => M.invStats('2026', 16));
same("Tuesday's table", () => M.ntTable('2026', 16).rows);
M.set(...world(110, 95));
ok("Tuesday's table stops at the regular season", [15, 16, 17].map(w => JSON.stringify(M.ntTable('2026', w)) === JSON.stringify(M.ntTable('2026', 14))), [true, true, true]);
ok('so every record is the final one', M.ntTable('2026', 16).rows.every(r => r.w + r.l + r.t === 1));
same("Tuesday's results", () => M.ntLastWeek('2026').games.map(m => [m.home.teamId, m.home.totalPoints, m.away.totalPoints]));
ok('four games in round two', M.ntLastWeek('2026').games.length, 4);

head('trades and pickups in the Coaching Metric');
M.set(...world(110, 95));
const wk = { 14: { 5: { team: 1, started: true, pts: 9 } }, 15: { 5: { team: 1, started: true, pts: 30 }, 6: { team: 3, started: true, pts: 12 } } };
const was = wk[15], B = M.byeBenched('2026', wk);
ok("a bye team's starter scores nobody lineup points, and stays on the roster", [B[15][5].started, B[15][5].team], [false, 1]);
ok('a playing team\'s starter still does', B[15][6].started, true);
ok('the regular season is as it was', B[14][5].started, true);
ok('the archived week it came from is not changed', was[5].started, true);

head('the server agrees on who is on a bye (player tenure)');
const P = assemble(lifter(new URL('../api/espn.js', import.meta.url)), ['function playoffByes('], ['playoffByes']);
for (const [x, y] of [[110, 95], [400, 1]]) {
  M.set(...world(x, y));
  const s = P.playoffByes(world(x, y)[0][2026].schedule, Object.keys(owners).map(Number), 14);
  ok(`rounds one and two, scores ${x} and ${y}`, [15, 16].map(w => [...s[w]].sort((a, b) => a - b)), [list(15), list(16)]);
}
ok('a schedule it does not recognise drops nobody who has a game',
  [...P.playoffByes([g(14, 1, 2, 100, 90), g(15, 1, 2, 100, 90)], [1, 2], 14)[15]], []);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
