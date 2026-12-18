/* THE PLAYOFFS TURN OVER BY THEMSELVES (user 12-15).
 *
 * Week 15 of 2026 opened with the schedule tab empty for the 1 seed (it has no
 * game, and the page gave up at "no unplayed games"), the punishment bar still
 * asking for a week-15 punishment, and the 11 v 12 filler game on the homepage
 * as if it were a game. Everything here keys off the league's regEnd, so next
 * season does the same without anyone touching it:
 *
 *   SEEDS        the regular season's table, record then points for
 *   FILLER       round one: the 11 v 12 game is a bye -- four games, not five
 *   SEASON OVER  the newest season is over when its final round is, not when
 *                every game ESPN has drawn so far has been played
 *   COUNTS       a filler game in an unfinished postseason counts for nothing
 *   BYES         the schedule page shows a Bye for a playoff week with no game
 *                that counts: the top two in round one, and 11 and 12
 *   BRACKETS     drawn from the real seeds and ESPN's real pairings, filled in
 *                and dimmed as the playoffs are played
 *   PUNISHMENT   none from the first playoff week on, unless pinned by hand
 *
 * Run: node scripts/test-postseason.mjs
 */
import fs from 'fs';
import { lifter, assemble } from './lib/lift.mjs';

const NL = String.fromCharCode(10);
let pass = 0, fail = 0;
const ok = (name, got, want) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; console.log('  PASS  ' + name); return; }
  fail++;
  console.log('  FAIL  ' + name + NL + '          got  ' + g + NL + '          want ' + w);
};
const head = t => console.log(NL + t);
const grab = lifter(new URL('../public/app.js', import.meta.url));

const M = assemble(grab, [
  'const weekDecided=', 'const weekScored=', 'function weeksOf(schedule){', 'function weekOver(byWeek,w){',
  'function regEndOf(season){', 'const pkPairKey=', 'function poSeedTable(season){', 'function pkSeeds(season){',
  'function pkPlayoffFiller(season,wk){', 'function poRegOver(season){', 'function poFillerOf(season,week){',
  'function poSeasonDone(season){', 'function poFinalWeek(season){', 'function poAlive(season,week){',
  'function pkAllDouble(season,wk){', 'const PK_TITLE_FROM=', 'const pkTitleWeek=', 'function pkTitleIndex(season,wk,games){', 'function pkWeight(season,wk,big){',
  'const LP_FROM=', 'function lpOn(){', 'function lpGrade(season,wk,kind,tid){', 'function lpPickScore(p){', 'function postGameCounts(season,mu){', 'function schedByes(owner,info){',
  'function schedFinalSeeds(info){', 'function schedBracketsHTML(){',
  'function punishWeek(){', 'function punishOff(){',
  'const poStdOrder=', 'function poBookP(a,b,week,season,meta){', 'function poProjBracket(season,kind){',
  'const PO_PAGE_FROM=', 'const poPageOn=',
], ['poPageOn', 'poSeedTable', 'poStdOrder', 'poProjBracket', 'setBook', 'pkPlayoffFiller', 'poRegOver', 'poSeasonDone', 'postGameCounts', 'schedByes',
  'schedBracketsHTML', 'punishOff', 'poFinalWeek', 'poAlive', 'pkTitleIndex', 'pkWeight', 'lpOn', 'lpGrade', 'lpPickScore', 'set'], `
const REGULAR_SEASON_END=14, ALL_SEASONS=['2025','2026'], PK_ALL_DOUBLE_FROM=2026;
let _seasonMeta={}, _info=null, _CFG={}, _liveInfo=null;
const set=(k,v)=>{ if(k==='meta') _seasonMeta=v; if(k==='info') _info=v; if(k==='cfg') _CFG=v; if(k==='live') _liveInfo=v; };
const getSeason=()=>'2026', liveWeekInfo=()=>_liveInfo;
const finalRoundWeek=()=>17, postRealSet=()=>new Set();
const schedSeason=()=>_info, schedProjSeeds=()=>null;
const schedTeamOf=o=>({name:'Team '+o});
/* the book: a fair price by seed, 60% to the better one, unless a test sets its own */
let _bp=null; const setBook=f=>{ _bp=f; };
const nflWeekBegun=()=>false, sbTeamWeek=()=>null, sbWkSd=()=>0, sbNormCdf=()=>0.5;
const sbBuild=()=>({rows:Array.from({length:12},(_,i)=>({owner:'o'+(i+1),tid:i+1}))});
const schedBookPrice=(a,b,w)=>({p:_bp?_bp(a.tid,b.tid,w):(a.tid<b.tid?0.6:0.4)});
const schedCall=(a,b,p)=>({win:p>0.5});
const sbAvatar=o=>'', sbTeamAb=o=>o.toUpperCase();`);

/* twelve teams; team i is owner oi. Week 14 settles the table: 1-6 win, and
   points for fall with the team number, so team i is seed i. */
const O = i => 'o' + i;
const owners = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, O(i + 1)]));
const g = (w, h, a, hp, ap, winner) => ({ matchupPeriodId: w, home: { teamId: h, totalPoints: hp }, away: { teamId: a, totalPoints: ap }, winner });
const reg = [];
for (let i = 1; i <= 6; i++) reg.push(g(14, i, 13 - i, 200 - i * 5, 100 + i, 'HOME'));
/* round one as ESPN drew it in 2026: 3 v 6, 4 v 5, 7 v 8, 9 v 10, and 11 v 12 for nothing */
const r1 = (done) => [[3, 6], [4, 5], [7, 8], [9, 10], [11, 12]].map(([h, a]) =>
  g(15, h, a, done ? 120 : 0, done ? (h === 4 || h === 9 ? 130 : 110) : 0, done ? (h === 4 || h === 9 ? 'AWAY' : 'HOME') : undefined));
const meta = sched => ({ owners, regEnd: 14, playoffTeamCount: 6, schedule: sched });
const past = meta([...reg, ...r1(true), g(16, 1, 5, 100, 90, 'HOME'), g(17, 1, 2, 100, 90, 'HOME')]);
const info = m => ({ season: '2026', meta: m, regEnd: 14, post: true });

head('seeds: record, then points for');
M.set('meta', { 2025: past, 2026: meta([...reg, ...r1(false)]) });
const T = M.poSeedTable('2026');
ok('team i is seed i', T.map(x => x.id), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
ok('each row carries its owner and record', [T[0].owner, T[0].w, T[0].l, T[11].w, T[11].l], ['o1', 1, 0, 0, 1]);

head('round one: four games, 11 v 12 is a bye');
ok('the filler is the bottom two\'s game', [...M.pkPlayoffFiller('2026', 15)], ['11-12']);
ok('and nothing in the regular season is', [...M.pkPlayoffFiller('2026', 14)], []);

head('when the season is over');
ok('the regular season is over once week 14 is', M.poRegOver('2026'), true);
ok('round one to play: not over', M.poSeasonDone('2026'), false);
M.set('meta', { 2025: past, 2026: meta([...reg, ...r1(true)]) });
ok('round one played, round two not drawn yet: still not over', M.poSeasonDone('2026'), false);
M.set('meta', { 2025: past, 2026: meta([...reg, ...r1(true), g(16, 1, 5, 100, 90, 'HOME'), g(17, 1, 2, 100, 90, 'HOME')]) });
ok('the final round over: over', M.poSeasonDone('2026'), true);
ok('a past season: over once every game is played', M.poSeasonDone('2025'), true);

head('what counts while the playoffs are on');
M.set('meta', { 2025: past, 2026: meta([...reg, ...r1(true)]) });
ok('11 v 12 in round one counts for nothing', M.postGameCounts('2026', g(15, 11, 12, 120, 110, 'HOME')), false);
ok('3 v 6 counts', M.postGameCounts('2026', g(15, 3, 6, 120, 110, 'HOME')), true);
ok('a regular-season game always counts', M.postGameCounts('2026', reg[0]), true);

head('byes on the schedule page');
M.set('meta', { 2025: past, 2026: meta([...reg, ...r1(false)]) });
const I = info(meta([...reg, ...r1(false)]));
ok('the 1 seed: a round-one bye, still to come', M.schedByes('o1', I), [{ week: 15, bye: true, playoff: true, over: false }]);
ok('the 2 seed too', M.schedByes('o2', I).map(b => b.week), [15]);
ok('11 and 12: their game is filler, so a bye', [M.schedByes('o11', I).length, M.schedByes('o12', I).length], [1, 1]);
ok('a team with a real game: no bye', [M.schedByes('o3', I).length, M.schedByes('o7', I).length], [0, 0]);
ok('weeks ESPN has not drawn are left out', M.schedByes('o1', I).some(b => b.week > 15), false);

head('the brackets, from the real seeds and ESPN\'s draw');
M.set('info', I);
let H = M.schedBracketsHTML();
const games = html => [...html.matchAll(/<div class="spb-game[^"]*"[^>]*>([\s\S]*?)<\/div><\/div>(?=<div class="spb-(?:game|link)|<\/div><\/div>)/g)];
const sides = html => (html.match(/<div class="spb-team[^"]*"[^>]*>(?:<span class="spb-seed">\d+<\/span>)?/g) || [])
  .map(t => (/spb-tbd/.test(t) ? 'tbd' : (t.match(/spb-seed">(\d+)/) || [])[1] + (/spb-out/.test(t) ? 'x' : '')));
ok('weeks named off regEnd', /Week 15<\/div><div class="spb-rh spb-w16">Week 16/.test(H), true);
ok('round one as drawn, round two waiting', sides(H),
  ['4', '5', '1', 'tbd', '3', '6', '2', 'tbd', '7', '8', '9', '10', '12', 'tbd', '11', 'tbd']);
M.set('meta', { 2025: past, 2026: meta([...reg, ...r1(true)]) });
M.set('info', info(meta([...reg, ...r1(true)])));
H = M.schedBracketsHTML();
ok('round one played: championship losers step back, winners go through',
  sides(H).slice(0, 8), ['4x', '5', '1', '5', '3', '6x', '2', '3']);
ok('and in the losers\' bracket the WINNERS step back -- the losers carry on, 12 meeting the better seed',
  sides(H).slice(8), ['7x', '8', '9', '10x', '12', '8', '11', '9']);
ok('a filled slot keeps the line that feeds it', (H.match(/spb-fed/g) || []).length, 4);

head('who is still alive, week by week');
/* week 16 as the brackets have it after round one: 1 v 5 and 2 v 3 for the
   title, 12 v 8 and 11 v 9 at the bottom, and the two filler games */
const r2 = [g(16, 1, 5, 100, 90, 'HOME'), g(16, 2, 3, 90, 100, 'AWAY'), g(16, 12, 8, 100, 90, 'HOME'), g(16, 11, 9, 90, 100, 'AWAY'),
  g(16, 4, 6, 100, 90, 'HOME'), g(16, 7, 10, 100, 90, 'HOME')];
const r3 = [[1, 3], [2, 5], [4, 6], [7, 10], [8, 11], [9, 12]].map(([h, a]) => g(17, h, a, 0, 0));
M.set('meta', { 2026: meta([...reg, ...r1(true), ...r2, ...r3]) });
ok('round one: the top six and the bottom six', M.poAlive('2026', 15), { champ: [1, 2, 3, 4, 5, 6], loser: [7, 8, 9, 10, 11, 12] });
ok('round two: the round-one losers are out of the title race, the round-one WINNERS out of the bottom one',
  M.poAlive('2026', 16), { champ: [1, 2, 3, 5], loser: [8, 9, 11, 12] });
ok('the final: two left in each', M.poAlive('2026', 17), { champ: [1, 3], loser: [8, 11] });
M.set('meta', { 2026: meta([...reg, ...r1(false)]) });
ok('a round not yet settled moves nobody', M.poAlive('2026', 16), { champ: [1, 2, 3, 4, 5, 6], loser: [7, 8, 9, 10, 11, 12] });
M.set('meta', { 2026: meta([g(14, 1, 12, 0, 0), ...reg.slice(1)]) });
ok('nothing before the regular season is over', M.poAlive('2026', 15), null);

head('the title game is the last Matchup of the Week, at 4x');
M.set('meta', { 2026: meta([...reg, ...r1(true), ...r2, ...r3]), 2025: past });
ok('the final round is week 17, off regEnd and the field', M.poFinalWeek('2026'), 17);
ok('week 17: the game between the two still alive', M.pkTitleIndex('2026', 17, r3), 0);
ok('no title game in any other week', [M.pkTitleIndex('2026', 16, r2), M.pkTitleIndex('2026', 15, r1(true))], [-1, -1]);
ok('worth 4x; every other playoff game double', [M.pkWeight('2026', 17, true), M.pkWeight('2026', 17, false), M.pkWeight('2026', 15, false)], [4, 2, 2]);
ok('forward-only: 2025 keeps its old scoring', [M.pkTitleIndex('2025', 17, r3), M.pkWeight('2025', 17, true), M.pkWeight('2025', 17, false)], [-1, 2, 1]);

head('the league winner and loser pickers');
M.set('live', { season: '2026', week: 16 });
ok('a playoff week: the pickers are on, with the field still alive', M.lpOn(), { season: '2026', wk: 16, alive: { champ: [1, 2, 3, 5], loser: [8, 9, 11, 12] } });
M.set('live', { season: '2026', week: 17 });
ok('the final week: two a side', M.lpOn().alive, { champ: [1, 3], loser: [8, 11] });
M.set('live', { season: '2026', week: 14 });
ok('the regular season: off', M.lpOn(), null);
M.set('live', { season: '2025', week: 15 });
ok('a past season: off', M.lpOn(), null);

head('the playoffs, projected on the book');
ok('seeds laid out so the top two meet last', M.poStdOrder(8), [1, 8, 4, 5, 2, 7, 3, 6]);
const line = B => B.rounds.map(r => r.games.map(x => `${x.a.seed}v${x.b.seed}>${x.adv.seed}`).join(' '));
M.set('meta', { 2026: meta([...reg, ...r1(false)]) });
let PW = M.poProjBracket('2026', 'w'), PL = M.poProjBracket('2026', 'l');
ok('title side: favourites through, 1 takes the 4/5 winner and 2 the 3/6', line(PW), ['4v5>4 3v6>3', '1v4>1 2v3>2', '1v2>1']);
ok('losers\' side on ESPN\'s 7v8 and 9v10: the LOSER goes on, 12 meets the better seed', line(PL), ['8v7>8 10v9>10', '12v8>12 11v10>11', '12v11>12']);
ok('weeks follow regEnd', PW.rounds.map(r => r.week), [15, 16, 17]);
const share = (B, seed) => Number(B.shares.find(x => x.seed === seed).v.toFixed(4));
/* every possible matchup: the 4 seed could meet 5, then 1, then any of 2, 3 and 6 */
const many = (B, seed) => B.shares.find(x => x.seed === seed).n;
ok('the 4 seed: 60% v 5 and 6, 40% v 1, 2 and 3, over five', [share(PW, 4), many(PW, 4)], [Number(((0.6 * 2 + 0.4 * 3) / 5).toFixed(4)), 5]);
ok('a bye team: 60% v all five it could meet', [share(PW, 1), many(PW, 1)], [0.6, 5]);
ok('the 6 seed counts its later rounds too, not just the one it is expected to lose', [share(PW, 6), many(PW, 6)], [0.4, 5]);
ok('loser shares: 12 is 60% to lose to anyone', share(PL, 12), 0.6);
ok('loser shares: 8 loses 60% to 7 and 40% to the other four', share(PL, 8), Number(((0.6 + 0.4 * 4) / 5).toFixed(4)));
/* nothing drawn yet: 7 v 10 and 8 v 9, then 12 and 11 take whoever comes out by seed, so the byes have more */
M.set('meta', { 2026: meta([...reg]) });
{ const B = M.poProjBracket('2026', 'l');
  ok('the re-paired losers\' side: 11 and 12 have seven possible matchups, 7 and 10 five', [12, 11, 7, 10, 8, 9].map(s => many(B, s)), [7, 7, 5, 5, 7, 7]); }
/* a chance that depends on the week is asked for that week, and each pairing once */
{ const asked = []; M.setBook((a, b, w) => { asked.push(w + ':' + [a, b].sort((x, y) => x - y).join('-')); return a < b ? 0.6 : 0.4; });
  M.set('meta', { 2026: meta([...reg, ...r1(false)]) });
  M.poProjBracket('2026', 'w');
  ok('all fifteen pairings priced, none of them twice', [asked.length, new Set(asked).size], [15, 15]);
  M.setBook(null); }
/* round one in, round two not drawn: what is still possible narrows */
M.set('meta', { 2026: meta([...reg, ...r1(true)]) });
PW = M.poProjBracket('2026', 'w');
ok('3 has won, and the win counts for nothing: 2, then 1 or 5, over three', [share(PW, 3), many(PW, 3)], [Number(((0.4 + 0.4 + 0.6) / 3).toFixed(4)), 3]);
ok('1 had the bye: 5, then 2 or 3, over three', [share(PW, 1), many(PW, 1)], [0.6, 3]);
ok('4 and 6 are out, so they have no share', PW.shares.map(x => x.seed).sort(), [1, 2, 3, 5]);
M.set('meta', { 2026: meta([...reg, ...r1(true), ...r2, ...r3]) });
PW = M.poProjBracket('2026', 'w'); PL = M.poProjBracket('2026', 'l');
ok('settled games are their results: 5 beat 4, 3 beat 2 in ESPN\'s draw', line(PW).slice(0, 2), ['4v5>5 3v6>3', '1v5>1 2v3>3']);
ok('two rounds in, only the final is left: 1 at 60%, 3 at 40%', PW.shares.map(x => [x.seed, x.v, x.n]), [[1, 0.6, 1], [3, 0.4, 1]]);
{ const fin = [...reg, ...r1(true), ...r2, g(17, 1, 3, 120, 100, 'HOME'), g(17, 8, 11, 120, 100, 'HOME')];
  M.set('meta', { 2026: meta(fin) });
  ok('the final played: nothing left, so no shares on either side', ['w', 'l'].map(k => [M.poProjBracket('2026', k).shares.length, M.poProjBracket('2026', k).done]), [[0, true], [0, true]]);
  M.set('meta', { 2026: meta([...reg, ...r1(true), ...r2, ...r3]) }); }
ok('the losers\' side follows the played losers: 8 and 11', line(PL)[2], '11v8>11');
M.set('meta', { 2026: meta([g(14, 1, 12, 0, 0), ...reg.slice(1)]) });
ok('nothing before the regular season is over', M.poProjBracket('2026', 'w'), null);

head('winner and loser picks, scored by week');
/* the final played: 1 beats 3 for the title, 11 loses to 8 at the bottom */
const r3done = [g(17, 1, 3, 120, 100, 'HOME'), g(17, 2, 5, 100, 90, 'HOME'), g(17, 4, 6, 100, 90, 'HOME'), g(17, 7, 10, 100, 90, 'HOME'),
  g(17, 8, 11, 120, 100, 'HOME'), g(17, 9, 12, 100, 90, 'HOME')];
M.set('meta', { 2026: meta([...reg, ...r1(true), ...r2, ...r3]) });
ok('a champion pick still alive is not scored yet', M.lpGrade('2026', 15, 'w', '1'), null);
ok('one knocked out is wrong at once: -1', M.lpGrade('2026', 15, 'w', '4'), { right: false, calls: -1 });
ok('a loser pick whose team WON its way out is wrong', M.lpGrade('2026', 15, 'l', '7'), { right: false, calls: -1 });
M.set('meta', { 2026: meta([...reg, ...r1(true), ...r2, ...r3done]) });
ok('the champion, picked from six in week 15: +5', M.lpGrade('2026', 15, 'w', '1'), { right: true, calls: 5 });
ok('from four in week 16: +3', M.lpGrade('2026', 16, 'w', '1'), { right: true, calls: 3 });
ok('from two in week 17: +1', M.lpGrade('2026', 17, 'w', '1'), { right: true, calls: 1 });
ok('the league loser, from six: +5', M.lpGrade('2026', 15, 'l', '11'), { right: true, calls: 5 });
ok('the beaten finalist: -1', M.lpGrade('2026', 17, 'w', '3'), { right: false, calls: -1 });
ok('a team that was not in that bracket that week scores nothing', M.lpGrade('2026', 16, 'w', '4'), null);
ok('a profile\'s weeks add up: +5 +3 -1 -1 +1', M.lpPickScore({ lw_2026_w15: '1', lw_2026_w16: '1', ll_2026_w15: '7', ll_2026_w16: '12', lw_2026_w17: '1', lps_2026_w15: '1', pk_2026_w15: '{}' }), 7);
ok('forward-only: nothing for a past season', M.lpPickScore({ lw_2025_w15: '1' }), 0);

head('with nothing to name, the picks wait for BFT to open them');
const G = assemble(grab, ['const pkOpenKey=', 'function pkOpened(){', 'const motwIsSet=', 'function ntMotwPick(out){'],
  ['motwIsSet', 'ntMotwPick', 'S'], `
const S={rows:[], dbl:true, chosen:null, me:{k1:'bft'}, wk:15};
const MOTW_PICKER='bft';
const motwInfo=()=>({season:'2026',week:S.wk}), motwWeek=()=>S.wk, bkLeagueSeason=()=>'2026';
const pkAllDoubleNow=()=>S.dbl, motwChosen=()=>S.chosen;
let _cpRows=[]; let _me=null; let _motwArmed=null, _motwSetBusy=false, _pkOpenBusy=false;
const _teams=[1,2,3,4].map(id=>({id,name:'Team '+id,abbrev:'T'+id}));
const teamInitials=n=>n; const logoImg=id=>'<l'+id+'>';
const ntResultsDay=()=>0;
const pkGames=()=>[{home:{teamId:1,totalPoints:0},away:{teamId:2,totalPoints:0}},{home:{teamId:3,totalPoints:0},away:{teamId:4,totalPoints:0}}];
Object.defineProperty(S,'sync',{get(){ _cpRows=S.rows; _me=S.me; return true; }});`);
const card = () => { G.S.sync; const out = []; G.ntMotwPick(out); return out; };
G.S.sync;
ok('week 15, nothing from BFT yet: closed', (G.S.sync, G.motwIsSet()), false);
ok('BFT gets the card to open them, listing the slate', card().map(n => [n.id, n.title, /pkOpenWeek\(\)/.test(n.art), (n.art.match(/nt-mw-ro/g) || []).length]),
  [['pkopen:2026:15', "Open this week's picks", true, 2]]);
G.S.me = { k1: 'goob' };
ok('nobody else does', card().length, 0);
G.S.me = { k1: 'bft' }; G.S.rows = [{ id: 'bft', pkopen_2026_w15: '1' }];
ok('BFT opens week 15: open', (G.S.sync, G.motwIsSet()), true);
ok('and the card goes', card().length, 0);
G.S.wk = 16;
ok('week 16 starts closed again', (G.S.sync, G.motwIsSet()), false);
G.S.dbl = false; G.S.wk = 5; G.S.rows = [];
ok('a week with a Matchup to name still waits on the naming', (G.S.sync, G.motwIsSet()), false);
G.S.chosen = [1, 2];
ok('and opens when it is named', (G.S.sync, G.motwIsSet()), true);

head('no weekly punishment in the playoffs');
M.set('cfg', { punishment: { schedule: { 14: 'Hot & Spicy' } } });
M.set('meta', { 2026: meta([...reg]) });
M.set('live', { season: '2026', week: 14 });
ok('week 14: there is one', M.punishOff(), false);
M.set('live', { season: '2026', week: 15 });
ok('week 15: none', M.punishOff(), true);
M.set('cfg', { punishment: { week: 15, schedule: {} } });
ok('unless one is pinned by hand', M.punishOff(), false);

/* ── the schedule page turns over by itself, every year ──────────────────────
   Brackets above the schedule and no Playoff Field, from the week after the
   league's own last regular-season week -- never a week number. */
head('the schedule page in the playoffs');
{
  const wk = (w, done) => ({ ...g(w, 1, 2, done ? 100 : 0, done ? 90 : 0, done ? 'HOME' : 'UNDECIDED') });
  const year = (regEnd, over) => ({ owners, regEnd, playoffTeamCount: 6, schedule: Array.from({ length: regEnd + 1 }, (_, i) => wk(i + 1, i + 1 <= over)) });
  M.set('meta', { 2025: past, 2026: year(14, 13) });
  ok('week 14 still being played: not yet', M.poRegOver('2026'), false);
  M.set('meta', { 2025: past, 2026: year(14, 14) });
  ok('week 14 final: on', M.poRegOver('2026'), true);
  M.set('meta', { 2025: past, 2026: year(13, 13) });
  ok('a 13-week season: on a week earlier', M.poRegOver('2026'), true);
  const r = grab('function renderSchedule(){'), res = grab('function schedResultsHTML(owner){');
  ok('the brackets go above the schedule only then', /schedTop\(poPageOn\(done\)\?poProjBracketsHTML\(String\(done\.season\)\):''\)/.test(r), true);
  ok('not before the playoffs', M.poPageOn({ season: '2026', post: false, complete: false }), false);
  ok('on through them', M.poPageOn({ season: '2026', post: true, complete: false }), true);
  ok('still there once the final is in', M.poPageOn({ season: '2026', post: false, complete: true }), true);
  ok('and on every season after', M.poPageOn({ season: '2027', post: false, complete: true }), true);
  ok('seasons before 2026 keep the page they had', M.poPageOn({ season: '2025', post: false, complete: true }), false);
  ok('Playoff Field is drawn only before then', /post\?''\s*:schedBracketsHTML\(\)\+playoffOutcomesHTML\(owner\)\+playoffOutlookHTML\(\)/.test(r) && r.split('playoffOutlookHTML(').length === 2, true);
  ok('and not once its final is in', /poPageOn\(info\)\?'':playoffOutlookHTML\(\)/.test(res), true);
  ok('no week number is written into either', /\b1[4-7]\b/.test(r.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\d+px/g, '')), false);
}

head('winner and loser picks stay open until Sunday kickoff; the slate does not (user 12-18)');
/* the real clock: the poll's Sunday-kickoff lock, run on week 15 of 2026 with
   a Thursday game, a Saturday game and the Sunday 1pm slate */
const L = assemble(grab, ['function nflWeekKickoffMs(season,w){', 'function nflKickoffIn(k,week,season){',
  'const CP_ET_DAY=', 'const CP_ET_HOUR=', 'function cpLockInfo(){', 'function lpLocked(){'], ['lpLocked', 'S'], `
const S={now:0, games:null};
class D extends globalThis.Date { static now(){ return S.now; } }
const Date=D;
const _liveInfo={season:'2026', week:15}, liveWeekInfo=()=>_liveInfo;
const nflWeekGames=()=>S.games;`);
const at = s => globalThis.Date.parse(s);
const THU = at('2026-12-18T01:15:00Z'), SAT = at('2026-12-19T21:30:00Z'), SUN = at('2026-12-20T18:00:00Z');
const wk15 = (thu, sat, sun) => ({ games: [{ k: THU, s: thu }, { k: SAT, s: sat }, { k: SUN, s: sun }, { k: SUN, s: sun }, { k: at('2026-12-20T21:25:00Z'), s: 'pre' }] });
const lockAt = (now, g) => { L.S.now = now; L.S.games = g || null; return L.lpLocked(); };
ok('Thursday night, its game over: still open', lockAt(at('2026-12-18T05:00:00Z'), wk15('post', 'pre', 'pre')), false);
ok('Saturday, a game on: still open', lockAt(at('2026-12-19T22:00:00Z'), wk15('post', 'in', 'pre')), false);
ok('Sunday 12:59 Eastern: still open', lockAt(SUN - 60000, wk15('post', 'post', 'pre')), false);
ok('Sunday 1:00 Eastern: locked', lockAt(SUN, wk15('post', 'post', 'pre')), true);
ok('a Sunday game under way locks it whatever the clock says', lockAt(SUN - 3600000, wk15('post', 'post', 'in')), true);
ok('no scoreboard yet: open on Saturday', lockAt(at('2026-12-19T22:00:00Z'), null), false);
ok('no scoreboard yet: locked from 1pm Eastern Sunday', lockAt(SUN + 60000, null), true);
const SRCL = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const fnOf = n => grab(n);
ok('picking, submitting and reopening all close at Sunday kickoff', ['function lpPick(kind,tid,el){', 'async function lpSubmit(){', 'function lpReopen(){', 'function renderLeaguePicks(){']
  .every(n => /lpLocked\(\)/.test(fnOf(n)) && !/pkLocked\(\)/.test(fnOf(n))), true);
ok('the matchup slate still closes at the first game', /function pkLocked\(\)\{ return weekHasStarted\(\); \}/.test(SRCL), true);
ok('the homepage card is done only when both parts are in or closed', SRCL.includes("{id:'pk-sec', done:()=>(pkLocked()||pkSubmitted())&&(lpLocked()||lpDone())},"), true);
ok('a page left open across Sunday kickoff closes them', /cpLockWatch\(\)\{[\s\S]{0,700}renderLeaguePicks\(\)/.test(SRCL), true);

console.log(NL + (fail ? 'FAILED  ' : 'ok  ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
