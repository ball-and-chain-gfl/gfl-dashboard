/* NEW YEAR'S EVE (user 12-15).
 *
 * The title game is played in January. Anything that took "this season" from
 * the calendar year went wrong at midnight UTC on 1 January, which is 6 PM
 * Central on New Year's Eve and before week 17 has kicked off: the server asked
 * ESPN's history address for a season still being played and got a 404 for
 * standings, rosters and trades, and the Tuesday jobs would have looked for a
 * 2027 season and saved nothing of week 17.
 *
 *   THE SERVER    the season being played is live until ESPN turns the year
 *                 over (25 March); last year's is history all along
 *   THE JOBS      January and February belong to last year's season
 *   NO CALENDAR   nothing that picks a season asks for getFullYear() bare
 *   TEAM DATA     who made the playoffs, before there is a bracket to trace
 *   THE BOARD     between rounds the season is not complete
 *
 * Run: node scripts/test-newyear.mjs   (no network)
 */
import fs from 'fs';
import { lifter, assemble } from './lib/lift.mjs';
import { calendarSeason } from './lib/nfl-season.mjs';

const NL = String.fromCharCode(10);
let pass = 0, fail = 0;
const ok = (name, got, want) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; console.log('  PASS  ' + name); return; }
  fail++;
  console.log('  FAIL  ' + name + NL + '          got  ' + g + NL + '          want ' + w);
};
const head = t => console.log(NL + t);
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

head('the server, with the clock moved');
/* the handler itself, with ESPN answered here: which address does it ask? */
process.env.ESPN_S2 = process.env.ESPN_S2 || 'x'; process.env.ESPN_SWID = process.env.ESPN_SWID || 'x';
const handler = (await import('../api/espn.js')).default;
const RealDate = Date, realFetch = globalThis.fetch;
async function asks(at, season) {
  const off = RealDate.parse(at) - RealDate.now();
  globalThis.Date = class extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(RealDate.now() + off); }
    static now() { return RealDate.now() + off; }
  };
  const urls = [];
  globalThis.fetch = async u => { urls.push(String(u)); return { ok: true, status: 200, json: async () => ({ teams: [] }), text: async () => '' }; };
  const res = { setHeader() {}, status() { return res; }, json() { return res; }, end() { return res; } };
  try { await handler({ method: 'GET', query: { view: 'mTeam', seasonId: season }, headers: {} }, res); }
  finally { globalThis.Date = RealDate; globalThis.fetch = realFetch; }
  return urls.length === 1 ? (/leagueHistory/.test(urls[0]) ? 'history' : 'live') : urls;
}
ok('mid-December, the season being played', await asks('2026-12-15T18:00:00Z', '2026'), 'live');
ok('New Year\'s Eve, 6:30 PM Central', await asks('2027-01-01T00:30:00Z', '2026'), 'live');
ok('the Tuesday after the title game', await asks('2027-01-05T15:00:00Z', '2026'), 'live');
ok('March, while ESPN has not turned over yet', await asks('2027-03-20T15:00:00Z', '2026'), 'live');
ok('April, once it has', await asks('2027-04-02T15:00:00Z', '2026'), 'history');
ok('last season is history in December', await asks('2026-12-15T18:00:00Z', '2025'), 'history');
ok('and in January', await asks('2027-01-02T18:00:00Z', '2025'), 'history');
ok('next season in the autumn is live', await asks('2027-09-10T15:00:00Z', '2027'), 'live');

head('the jobs');
const y = s => calendarSeason(new Date(s));
ok('December, January, February are one season', [y('2026-12-29T10:00:00Z'), y('2027-01-05T10:00:00Z'), y('2027-02-20T10:00:00Z')], [2026, 2026, 2026]);
ok('September is the new one', y('2027-09-14T10:00:00Z'), 2027);
for (const f of ['scripts/archive-week.mjs', 'scripts/archive-poll.mjs', 'scripts/archive-charts.mjs', 'scripts/poll-live.mjs'])
  ok(f + ' takes the NFL\'s year', [/nflSeasonYear\(\)/.test(read(f)), /new Date\(\)\.get(UTC)?FullYear\(\)/.test(read(f))], [true, false]);
for (const f of ['api/espn.js', 'api/archive.js', 'scripts/settle-bets.mjs', 'scripts/archive-trades.mjs', 'scripts/archive-transactions.mjs'])
  ok(f + ' never takes the calendar\'s', /new Date\(\)\.get(UTC)?FullYear\(\)/.test(read(f)), false);

/* ── the pages ───────────────────────────────────────────────────────────── */
const grab = lifter(new URL('../public/app.js', import.meta.url));
const M = assemble(grab, ['const weekDecided=', 'const weekScored=', 'function weeksOf(schedule){', 'function weekOver(byWeek,w){',
  'function regEndOf(season){', 'function poSeedTable(season){', 'function pkSeeds(season){', 'function poRegOver(season){',
  'function poSeasonDone(season){', 'function poFinalWeek(season){', 'function poField(season){', 'function profileOverviewHTML(owner,draftOnly){', 'function sbWeekHTML(){'],
['poField', 'set', 'label', 'line'], `
const REGULAR_SEASON_END=14, ALL_SEASONS=['2025','2026'], PPG_GRADES=['F','A'];
let _seasonMeta={}, _br=null, _wk=null, _draftAllCache=null, _sbOpenMk={}; const set=(k,v)=>{ if(k==='meta') _seasonMeta=v; if(k==='br') _br=v; if(k==='wk') _wk=v; };
const bracketOf=s=>s==='2026'?_br:null, awardsForOwner=()=>[], gradeColor=()=>'', sbSplits=()=>[{season:'2026',w:12,l:2,g:14,pf:1,pa:1}];
const sbWeekData=()=>_wk, sbMarketHTML=()=>'', sbAvatar=()=>'', sbTeamAb=()=>'';
const label=o=>(/ov-po"[^>]*>([^<]*)</.exec(profileOverviewHTML(o))||[])[1];
const line=()=>(/sb-msub-in">([^<]*)</.exec(sbWeekHTML())||[])[1];
`);
/* twelve teams, the lower id always winning, so seeds run 1 to 12 */
const game = (w, h, a, st) => ({ matchupPeriodId: w, winner: st === 'done' ? (h < a ? 'HOME' : 'AWAY') : 'UNDECIDED',
  home: { teamId: h, totalPoints: st === 'done' ? 200 - h : 0 }, away: { teamId: a, totalPoints: st === 'done' ? 200 - a : 0 } });
const reg = done => { const g = []; for (let w = 1; w <= 14; w++) for (let i = 1; i <= 6; i++) g.push(game(w, i, 13 - i, w <= done ? 'done' : '')); return g; };
const owners = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, 'o' + (i + 1)]));
const teams = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, { rank: 0, div: 0 }]));
const meta = schedule => M.set('meta', { 2026: { owners, teams, schedule, divisions: {}, playoffTeamCount: 6, regEnd: 14 } });
const r1 = st => [[3, 6], [4, 5], [7, 10], [8, 9], [11, 12]].map(([h, a]) => game(15, h, a, st));

head('Team Data');
meta(reg(13));
ok('nothing is said before the regular season is over', [M.poField('2026'), M.label('o1'), M.label('o12')], [null, '—', '—']);
meta([...reg(14), ...r1('')]);
ok('the top six made it, the other six did not', [1, 2, 6, 7, 12].map(i => M.label('o' + i)), ['Playoffs', 'Playoffs', 'Playoffs', 'Missed', 'Missed']);
meta([...reg(14), ...r1('done')]);
ok('and going out in round one does not change that', [M.label('o6'), M.label('o7')], ['Playoffs', 'Missed']);
M.set('br', { rounds: [{ games: [{ a: { tid: 1, win: true }, b: { tid: 2, win: false } }], byes: [] }] });
ok('the real bracket answers once there is one', [M.label('o1'), M.label('o6')], ['Playoffs · 1W', 'Missed']);
ok('a past season has no field', M.poField('2025'), null);

head('the board between rounds');
const day = { season: '2026', week: 15, live: false, games: [], weekly: [], book: { rows: [] } };
M.set('wk', day);
ok('week 15 is final, the season is not complete', M.line(), 'Week 15 is final. Week 16 opens when ESPN posts the matchups.');
meta([...reg(14), ...r1('done'), game(16, 1, 4, 'done'), game(17, 1, 2, 'done')]);
M.set('wk', { ...day, week: 17 });
ok('after the title game it is', /^The 2026 season is complete/.test(M.line()), true);

console.log(NL + (fail ? 'FAILED  ' : 'ok  ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
