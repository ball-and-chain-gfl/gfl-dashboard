/* THE LEAGUE'S GAMES, BEFORE AND AFTER THE COMMISSIONER FIXES ESPN.
 *
 * Week 15 of 2026 is played as Silly Willys v Mulligans and Miners v Lebron's.
 * ESPN drew it the other way and will change when it is edited by hand, at any
 * moment: before kickoff, or with points already on the board. Every state has
 * to come out as the same two games, and every ticket has to settle right.
 *
 * Run: node scripts/test-leaguegames.mjs
 */
import { lifter, assemble } from './lib/lift.mjs';

let pass = 0, fail = 0;
const ok = (name, got, want = true) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; console.log('  PASS  ' + name); return; }
  fail++; console.log(`  FAIL  ${name}\n          got  ${g}\n          want ${w}`);
};
const { leagueGames } = assemble(lifter(new URL('../api/espn.js', import.meta.url)),
  ['const LEAGUE_GAMES =', 'function leagueGames(data) {'], ['leagueGames']);

const PTS = { 1: 90, 2: 120, 3: 99, 4: 88, 5: 111, 6: 101, 7: 130, 9: 95, 11: 70, 12: 60 };
/* a side carries its own roster and chance to win, so a move can be seen to take them along */
const side = (id, on) => ({ teamId: id, totalPoints: on ? PTS[id] : 0, winProbability: 0.5, rosterForCurrentScoringPeriod: { entries: ['roster ' + id] } });
const game = (id, h, a, on, over) => ({ id, matchupPeriodId: 15, home: side(h, on), away: side(a, on),
  winner: over ? (PTS[h] > PTS[a] ? 'HOME' : 'AWAY') : 'UNDECIDED' });
const week = (pairs, on, over, seasonId = 2026) => ({ seasonId, schedule: [
  { id: 1, matchupPeriodId: 14, home: { teamId: 6, totalPoints: 80 }, away: { teamId: 7, totalPoints: 70 }, winner: 'HOME' },
  { id: 85, matchupPeriodId: 15, home: { teamId: 10 }, winner: 'UNDECIDED' },
  game(86, 5, 1, on, over), game(87, 3, 4, on, over), ...pairs.map(([h, a], i) => game(89 + i, h, a, on, over)), game(91, 11, 12, on, over)] });
const show = d => d.schedule.filter(m => m.id === 89 || m.id === 90)
  .map(m => `${m.home.teamId} v ${m.away.teamId}`).sort();
const LEAGUE = ['6 v 2', '9 v 7'];
const states = { 'ESPN as it drew it': [[6, 7], [9, 2]], 'fixed, the way expected': [[6, 2], [9, 7]], 'fixed, one round the other way': [[6, 2], [7, 9]],
  'fixed, both round the other way': [[2, 6], [7, 9]], 'fixed, in the other order': [[9, 7], [6, 2]] };

for (const [name, pairs] of Object.entries(states)) {
  console.log('\n' + name);
  for (const [when, on, over] of [['before kickoff', false, false], ['mid-game', true, false], ['week over', true, true]]) {
    const d = leagueGames(week(pairs, on, over)), gs = d.schedule.filter(m => m.id === 89 || m.id === 90);
    ok(`${when}: the league's two games`, show(d), LEAGUE);
    ok(`${when}: each team keeps its own roster and points`, gs.flatMap(m => [m.home, m.away]).every(s =>
      s.rosterForCurrentScoringPeriod.entries[0] === 'roster ' + s.teamId && s.totalPoints === (on ? PTS[s.teamId] : 0)));
    ok(`${when}: the winner`, gs.map(m => m.winner === 'UNDECIDED' ? '-' : m[m.winner.toLowerCase()].teamId).sort(), over ? [2, 7] : ['-', '-']);
    ok(`${when}: nothing else moves`, d.schedule.filter(m => m.id !== 89 && m.id !== 90), week(pairs, on, over).schedule.filter(m => m.id !== 89 && m.id !== 90));
    ok(`${when}: asking twice changes nothing`, leagueGames(JSON.parse(JSON.stringify(d))), JSON.parse(JSON.stringify(d)));
  }
}
console.log('\nwhen it stays out of the way');
ok('ESPN shows a third pairing: ESPN stands', show(leagueGames(week([[6, 9], [7, 2]]))), ['6 v 9', '7 v 2']);
ok('another season', show(leagueGames(week([[6, 7], [9, 2]], false, false, 2025))), ['6 v 7', '9 v 2']);
ok('a reply with no games in it', leagueGames({ seasonId: 2026, teams: [] }), { seasonId: 2026, teams: [] });
ok('a week-14 game between the same two teams is left alone', leagueGames(week([[6, 7], [9, 2]])).schedule[0].away.teamId, 7);
ok('ESPN\'s chance to win goes with the game it was for', leagueGames(week([[6, 7], [9, 2]])).schedule.find(m => m.id === 89).home.winProbability === undefined);
ok('and is kept once ESPN has the game right', leagueGames(week([[6, 2], [9, 7]])).schedule.find(m => m.id === 89).home.winProbability, 0.5);

console.log('\nhow the tickets settle');
const M = assemble(lifter(new URL('../public/app.js', import.meta.url)), [
  'const weekDecided=', 'const weekScored=', 'function weeksOf(schedule){', 'function weekOver(byWeek,w){',
  'const REGULAR_SEASON_END=', 'function regEndOf(season){', 'const pkPairKey=', 'function poSeedTable(season){', 'function pkSeeds(season){',
  'function pkPlayoffFiller(season,wk){', 'function poFillerOf(season,week){', 'const BYES_FROM=', 'const byeGame=',
  'function byeTeams(season,week){', 'function betWeekResult(leg,season,wk){', 'const pkFixKey=', 'function pkNormalise(p,games){',
], ['betWeekResult', 'pkNormalise', 'set'], 'let _seasonMeta={}; const set=m=>{ _seasonMeta=m; };');
const owners = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, 'o' + (i + 1)]));
for (const [name, pairs] of Object.entries(states)) {
  const settle = (mk, pick, pickLabel, over = true) => { M.set({ 2026: { owners, regEnd: 14, playoffTeamCount: 6, schedule: leagueGames(week(pairs, true, over)).schedule } });
    return M.betWeekResult({ mk, pick, pickLabel }, '2026', 15); };
  ok(`${name}: a ticket on Willys v Lebron's gets its stake back`, [settle('wk15-6-7-ml', 'o6'), settle('wk15-9-2-ml', 'o2')], ['push', 'push']);
  ok(`${name}: not before the week is over`, settle('wk15-6-7-ml', 'o6', '', false), null);
  ok(`${name}: tickets on the league's games are graded`, [settle('wk15-6-2-ml', 'o6'), settle('wk15-6-2-ml', 'o2'), settle('wk15-9-7-ml', 'o7')], [false, true, true]);
  ok(`${name}: spread and total too`, [settle('wk15-9-7-sp', 'o9', 'Miners +40.5'), settle('wk15-9-7-tot', 'over', 'Over 230.5')], [true, false]);
}
const slate = leagueGames(week([[6, 7], [9, 2]])).schedule.filter(m => m.matchupPeriodId === 15 && m.away);
ok('a pick made on the old pairing follows its team', M.pkNormalise({ '6-7': '6', '2-9': '2' , }, slate)['2-6'] !== undefined);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
