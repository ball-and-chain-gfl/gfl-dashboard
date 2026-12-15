/* THE SEASON BETS BECOME PLAYOFF BETS (user 12-15).
 *
 * "the season bets in the sports book need to be converted to playoff style
 * bets. (winner and loser odds should be calculated based off these win shares)"
 *
 *   THE PRICE    a share once for every round a team has left, brought to one
 *                across the field: a bye is a round fewer
 *   THE GRADE    a team's ticket is lost the week it goes out, and won when it
 *                is the only one left -- in the league's own losers' bracket too
 *   THE SEASON   every regular-season bet settles when the regular season is
 *                over, not when the title game is; and not a day before that
 *   THE TABS     Season reads Playoffs from then on; no Coins tab while the
 *                coin market is suspended
 *   THE SLIP     a team's title and its own game are not a parlay
 *
 * Run: node scripts/test-playoff-bets.mjs
 */
import fs from 'fs';
import { lifter, assemble } from './lib/lift.mjs';

let pass = 0, fail = 0;
const ok = (name, got, want = true) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; console.log('  PASS  ' + name); return; }
  fail++; console.log(`  FAIL  ${name}\n          got  ${g}\n          want ${w}`);
};
const head = t => console.log('\n' + t);
const grab = lifter(new URL('../public/app.js', import.meta.url));

const build = suspended => assemble(grab, [
  'const weekDecided=', 'const weekScored=', 'function weeksOf(schedule){', 'function weekOver(byWeek,w){',
  'const REGULAR_SEASON_END=', 'function regEndOf(season){', 'const pkPairKey=', 'function poSeedTable(season){', 'function pkSeeds(season){',
  'function pkPlayoffFiller(season,wk){', 'function poRegOver(season){', 'function poFillerOf(season,week){',
  'function poFinalWeek(season){', 'function poAlive(season,week){', 'function poTitleOdds(B){',
  'const bucks2=', 'const sbPoMk=', 'function poBetResult(mk,owner,season){', 'function betLegWeek(', 'function betLegResult(leg,season){',
  'function sbFinalsStamp(meta){', 'function sbFinals(season){', 'function betGrade(bet){',
  'const SB_GROUPS=', 'const sbGroups=', 'const SB_EXCLUSIVE=', 'function sbSameGame(mk,owner){', 'function sbConflict(mk,pick){',
], ['poTitleOdds', 'betGrade', 'sbFinals', 'sbGroups', 'sbConflict', 'poRegOver', 'set'], `
let _seasonMeta={}, _finalsCache={}, _slip=[];
const set=(k,v)=>{ if(k==='meta') _seasonMeta=v; if(k==='slip') _slip=v; };
const INV_COINS_SUSPENDED=${suspended}, sbSeason=()=>2026, betWeekResult=()=>null;
const sbAllMarkets=()=>[{key:'champ',type:'outright'},{key:'last',type:'outright'}], sbSeatCap=()=>null, sbWeekOpposite=()=>null;
const sbBuild=()=>({rows:Array.from({length:12},(_,i)=>({owner:'o'+(i+1),tid:i+1}))});`);
const M = build(true);

/* twelve teams, team i is seed i: 1-6 win week 14, points fall with the number */
const owners = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, 'o' + (i + 1)]));
const teams = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, { rank: 0, div: i % 2 }]));
const g = (w, h, a, hp, ap, winner = 'UNDECIDED') => ({ matchupPeriodId: w, winner,
  home: { teamId: h, totalPoints: hp }, away: { teamId: a, totalPoints: ap } });
const reg = (win = 'HOME') => [1, 2, 3, 4, 5, 6].map(i => g(14, i, 13 - i, 200 - i * 5, 100 + i, win));
const r15 = [g(15, 3, 6, 120, 100, 'HOME'), g(15, 4, 5, 100, 120, 'AWAY'), g(15, 7, 8, 120, 100, 'HOME'),
  g(15, 9, 10, 100, 120, 'AWAY'), g(15, 11, 12, 120, 100, 'HOME')];
/* 1 beats 5, 3 beats 2; in the losers' bracket 12 loses to 8 and 9 beats 11 */
const r16 = [g(16, 1, 5, 120, 100, 'HOME'), g(16, 2, 3, 100, 120, 'AWAY'), g(16, 12, 8, 100, 120, 'AWAY'), g(16, 11, 9, 100, 120, 'AWAY')];
const r17 = [g(17, 1, 3, 100, 120, 'AWAY'), g(17, 11, 12, 120, 100, 'HOME')];
const at = (...s) => M.set('meta', { 2026: { owners, teams, divisions: { 0: 'East', 1: 'West' }, regEnd: 14, playoffTeamCount: 6, schedule: s.flat() } });
const T = (mk, pick, pickLabel) => M.betGrade({ season: '2026', stake: 10, payout: 40, legs: [{ mk, pick, pickLabel }] });
const st = r => r && r.status;

head('1. THE PRICE');
{
  const B = (rounds, shares) => ({ rounds, shares });
  const G = (a, b, settled) => ({ a: { id: a }, b: { id: b }, settled });
  /* round one: 3 v 6 and 4 v 5; the byes 1 and 2 appear in round two */
  const all = [1, 2, 3, 4, 5, 6].map(i => ({ id: i, owner: 'o' + i, v: 0.5 }));
  const first = [{ games: [G(3, 6), G(4, 5)] }, { games: [G(1, 4), G(2, 3)] }, { games: [G(1, 2)] }];
  const p = M.poTitleOdds(B(first, all));
  const sum = x => +x.reduce((a, y) => a + y.p, 0).toFixed(9);
  ok('somebody wins it: the field is one between them', sum(p), 1);
  ok('level shares, and a bye is worth twice a first-round game', +(p[0].p / p[2].p).toFixed(9), 2);
  const sh = all.map(x => ({ ...x, v: x.id === 3 ? 0.6 : 0.5 })), q = M.poTitleOdds(B(first, sh));
  ok('a better share is a better price, once a round', +(q[2].p / q[3].p).toFixed(9), +(1.2 ** 3).toFixed(9));
  const second = [{ games: [G(3, 6, true), G(4, 5, true)] }, { games: [G(1, 4), G(2, 3)] }, { games: [G(1, 2)] }];
  const r = M.poTitleOdds(B(second, all.slice(0, 4)));
  ok('round two: four left, level shares, level prices', r.map(x => +x.p.toFixed(9)), [0.25, 0.25, 0.25, 0.25]);
  const last = [{ games: [G(3, 6, true)] }, { games: [G(1, 4, true)] }, { games: [G(1, 2)] }];
  ok('the final is the game itself', M.poTitleOdds(B(last, [{ id: 1, v: 0.62 }, { id: 2, v: 0.38 }])).map(x => +x.p.toFixed(9)), [0.62, 0.38]);
  ok('no bracket, or nothing left to play: nothing to sell', [M.poTitleOdds(null), M.poTitleOdds(B(last, []))], [[], []]);
}

head('2. THE GRADE');
{
  at(reg(), g(15, 3, 6, 0, 0), g(15, 4, 5, 0, 0), g(15, 7, 8, 0, 0), g(15, 9, 10, 0, 0), g(15, 11, 12, 0, 0));
  ok('before round one everyone in a bracket is open', [st(T('champ', 'o1')), st(T('champ', 'o6')), st(T('last', 'o12')), st(T('last', 'o7'))], [null, null, null, null]);
  at(reg(), r15);
  ok('round one: the losers of 3 v 6 and 4 v 5 cannot win it', [st(T('champ', 'o6')), st(T('champ', 'o4')), st(T('champ', 'o3')), st(T('champ', 'o1'))], ['lost', 'lost', null, null]);
  ok('and the winners of 7 v 8 and 9 v 10 cannot lose it', [st(T('last', 'o7')), st(T('last', 'o10')), st(T('last', 'o8')), st(T('last', 'o9'))], ['lost', 'lost', null, null]);
  ok('the 11 v 12 filler game settles neither of them', [st(T('last', 'o11')), st(T('last', 'o12'))], [null, null]);
  at(reg(), r15, r16);
  ok('two left at each end', [st(T('champ', 'o1')), st(T('champ', 'o3')), st(T('champ', 'o2')), st(T('last', 'o11')), st(T('last', 'o12')), st(T('last', 'o8'))], [null, null, 'lost', null, null, 'lost']);
  at(reg(), r15, r16, r17.map(m => ({ ...m, winner: 'UNDECIDED' })));
  ok('the final with every point on it and not closed: still open', [st(T('champ', 'o3')), st(T('last', 'o12'))], [null, null]);
  at(reg(), r15, r16, r17);
  ok('the title game pays', T('champ', 'o3'), { status: 'won', ret: 40 });
  ok('and so does the bottom one', T('last', 'o12'), { status: 'won', ret: 40 });
  ok('the runner-up and the one that got away do not', [st(T('champ', 'o1')), st(T('last', 'o11'))], ['lost', 'lost']);
}

head('3. THE SEASON SETTLES WHEN THE SEASON IS OVER');
{
  at(reg('UNDECIDED'));
  ok('week 14 with every point on it, not closed: nothing settles', [st(T('playoffs', 'o1:yes')), st(T('mostpf', 'o1'))], [null, null]);
  at(reg());
  ok('closed: it all does, with no champion yet',
    [st(T('playoffs', 'o1:yes')), st(T('playoffs', 'o7:yes')), st(T('playoffs', 'o7:no')), st(T('mostpf', 'o1')), st(T('fewpf', 'o12')),
      st(T('highweek', 'o1')), st(T('conf-East', 'o1')), st(T('conf-West', 'o1')), st(T('wins', 'o1:o', 'O1 — Over 0.5')), st(T('wins', 'o1:u', 'O1 — Under 0.5'))],
    ['won', 'lost', 'won', 'won', 'won', 'won', 'won', 'lost', 'won', 'lost']);
  ok('the champion is the one thing it does not claim to know', M.sbFinals('2026').champ, null);
  at(reg(), r15);
  ok('and a playoff week moves none of it', [st(T('mostpf', 'o1')), st(T('fewpf', 'o12'))], ['won', 'won']);
}

head('4. THE TABS');
{
  at(reg('UNDECIDED'));
  ok('Season until the regular season is over', M.sbGroups().map(x => x.label), ['Weekly', 'Season', 'Investments', 'Social']);
  at(reg());
  ok('then Playoffs, on the same tab', M.sbGroups().map(x => x.k + ':' + x.label), ['week:Weekly', 'season:Playoffs', 'invest:Investments', 'social:Social']);
  const N = build(false); N.set('meta', {});
  ok('Coins comes back with the coin market', N.sbGroups().map(x => x.label), ['Weekly', 'Season', 'Coins', 'Investments', 'Social']);
}

head('5. THE SLIP');
{
  const put = (mk, pick) => M.set('slip', [{ k: mk + '|' + pick, mk, pick, odds: 100 }]);
  const c = (mk, pick) => { const x = M.sbConflict(mk, pick); return x ? x.leg.mk : null; };
  put('champ', 'o3');
  ok('a title and that team\'s own moneyline or spread', [c('wk15-3-6-ml', 'o3'), c('wk15-3-6-sp', 'o3')], ['champ', 'champ']);
  ok('or the other side of that game, which it cannot survive', c('wk15-3-6-ml', 'o6'), 'champ');
  ok('its total, and somebody else\'s game, are fine', [c('wk15-3-6-tot', 'o'), c('wk15-4-5-ml', 'o4')], [null, null]);
  ok('the other bracket is fine, a second winner is not', [c('last', 'o12'), c('champ', 'o1')], [null, 'champ']);
  put('wk15-7-8-ml', 'o8');
  ok('and the other way round', [c('last', 'o7'), c('last', 'o8'), c('last', 'o9')], ['wk15-7-8-ml', 'wk15-7-8-ml', null]);
}

head('6. THE WEEKLY SETTLER CARRIES THE SAME RULES');
{
  const S = fs.readFileSync(new URL('./settle-bets.mjs', import.meta.url), 'utf8');
  ok('every helper the grader calls is lifted', ['function poRegOver(season){', 'function poAlive(season,week){', 'function poBetResult(mk,owner,season){',
    'function poFinalWeek(season){', 'function pkPlayoffFiller(season,wk){', 'const sbPoMk='].every(x => S.includes(`grab('${x}')`)));
}

console.log(`\n${fail ? 'FAILED  ' : 'ok  '}${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
