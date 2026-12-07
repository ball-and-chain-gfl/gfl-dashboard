/* THE SHARED WEEK OF ROSTERS -- rosterweek in api/espn.js (12-07).
 *
 * Seven season views read every week's rosters. Each used to download ESPN's
 * whole mRoster for all 18 weeks -- 84 MB a request -- and that was nearly all
 * the function's CPU (Vercel paused the site for Active CPU on 7 Dec 2026).
 * Now they read one cut-down copy of each week, held by the CDN. This holds:
 *
 *   1. slimRosterWeek drops only the player fields nothing reads and the stat
 *      rows for other weeks, keeps everything else exactly, in order.
 *   2. In every view that reads the shared copy, a stat row is only ever found
 *      by the week asked for, rows are never walked, whole player records are
 *      never copied out, and the dropped fields are never read.
 *   3. The shared copy is only fetched from the production address (never a
 *      host from the request), is checked before use, and anything wrong
 *      falls back to ESPN; the cache rules are an hour for a week that is
 *      over and five minutes otherwise.
 *
 * Old-vs-new on recorded ESPN data (every view, two seasons, the copy working,
 * off, erroring, junk and the wrong week) all came out byte-identical on
 * 12-07; this file keeps the reasons that is true from being broken.
 *
 * Run: node scripts/test-rosterweek.mjs
 */
import fs from 'fs';
import { lifter, assemble } from './lib/lift.mjs';

const API = fs.readFileSync(new URL('../api/espn.js', import.meta.url), 'utf8').split(String.fromCharCode(13)).join('');
const S = assemble(lifter(new URL('../api/espn.js', import.meta.url)),
  ['const ROSTERWEEK_V =', 'const ROSTERWEEK_PLAYER_DROP =', 'function slimRosterWeek('],
  ['ROSTERWEEK_V', 'ROSTERWEEK_PLAYER_DROP', 'slimRosterWeek']);

let pass = 0, fail = 0;
const ok = (name, cond, info = '') => { if (cond) { pass++; return; } fail++; console.log('  FAIL  ' + name + (info ? '\n          ' + info : '')); };
const head = t => console.log('\n' + t);
const clone = o => JSON.parse(JSON.stringify(o));

/* ── 1. THE SLIMMER ──────────────────────────────────────────────────────── */
head('slimRosterWeek');
const W = 8;
const row = (src, split, per, pts) => ({ statSourceId: src, statSplitTypeId: split, scoringPeriodId: per, seasonId: 2026,
  appliedTotal: pts, proTeamId: 12, stats: { 3: 250, 53: 20 }, appliedStats: { 3: 10 }, externalId: 'x' });
const player = id => ({ id, fullName: 'P' + id, defaultPositionId: 2, proTeamId: 12, injuryStatus: 'ACTIVE', injured: false, active: true,
  eligibleSlots: [2, 23], rankings: { 8: [{ rank: 1 }] }, outlooks: { outlooksByWeek: { 8: 'text' } }, seasonOutlook: 'long text',
  draftRanksByRankType: { PPR: { rank: 3 } }, ownership: { percentOwned: 99 },
  stats: [row(0, 0, 0, 200), row(1, 0, 0, 210), row(0, 1, 7, 15), row(0, 1, 8, 22.5), row(1, 1, 8, 18), row(1, 1, 9, 17), row(0, 1, '8', 1)] });
const entry = id => ({ playerId: id, lineupSlotId: id % 2 ? 20 : 2, injuryStatus: 'NORMAL', acquisitionType: 'TRADE', acquisitionDate: 1700000000000,
  pendingTransactionIds: null, status: 'ONTEAM', playerPoolEntry: { id, onTeamId: 1, appliedStatTotal: 22.5, player: player(id) } });
const week = { gameId: 1, id: 1327340807, scoringPeriodId: W, seasonId: 2026, segmentId: 0, draftDetail: { drafted: true },
  status: { finalScoringPeriod: 17, latestScoringPeriod: 14 },
  teams: [{ id: 1, roster: { appliedStatTotal: 100, entries: [entry(101), entry(102)] } }, { id: 2, roster: { entries: [entry(-16004)] } }, { id: 3 }] };
const before = clone(week), after = S.slimRosterWeek(clone(week), W);

ok('version is a number', typeof S.ROSTERWEEK_V === 'number');
ok('drops exactly rankings, outlooks, seasonOutlook, draftRanksByRankType, ownership',
  JSON.stringify(S.ROSTERWEEK_PLAYER_DROP.slice().sort()) === JSON.stringify(['draftRanksByRankType', 'outlooks', 'ownership', 'rankings', 'seasonOutlook']));
const pl = after.teams[0].roster.entries[0].playerPoolEntry.player;
S.ROSTERWEEK_PLAYER_DROP.forEach(k => ok('player.' + k + ' gone', !(k in pl)));
ok('stat rows: only this week, in order, untouched',
  JSON.stringify(pl.stats) === JSON.stringify(before.teams[0].roster.entries[0].playerPoolEntry.player.stats.filter(x => Number(x.scoringPeriodId) === W)),
  JSON.stringify(pl.stats.map(x => x.scoringPeriodId)));
// everything else is exactly what came in
const strip = d => { const c = clone(d); (c.teams || []).forEach(t => (t.roster && t.roster.entries || []).forEach(e => {
  const p = e.playerPoolEntry.player; S.ROSTERWEEK_PLAYER_DROP.forEach(k => delete p[k]); delete p.stats; })); return c; };
ok('every other field kept exactly (names, team, injury, slots, stamps, status, top level)', JSON.stringify(strip(after)) === JSON.stringify(strip(before)));
// every lookup the views make gives the same row
const finds = [
  (st, w) => st.find(s => s.statSourceId === 0 && s.scoringPeriodId === w),
  (st, w) => st.find(x => x.statSourceId === 1 && x.statSplitTypeId === 1 && Number(x.scoringPeriodId) === Number(w)),
];
before.teams.forEach((t, ti) => (t.roster && t.roster.entries || []).forEach((e, ei) => finds.forEach((fn, fi) => {
  const a = fn(e.playerPoolEntry.player.stats, W), b = fn(after.teams[ti].roster.entries[ei].playerPoolEntry.player.stats, W);
  ok(`lookup ${fi} same row, team ${t.id} player ${e.playerId}`, JSON.stringify(a) === JSON.stringify(b));
})));
ok('a reply with no teams, a team with no roster, a player with no stats: no throw', (() => { try {
  S.slimRosterWeek({}, 3); S.slimRosterWeek(null, 3); S.slimRosterWeek({ teams: [{ id: 1 }, null, { roster: { entries: [{ playerPoolEntry: { player: { id: 1 } } }, {}] } }] }, 3); return true; } catch (e) { return false; } })());
ok('size: the fixture loses most of its bytes', JSON.stringify(after).length < JSON.stringify(before).length * 0.7);

/* ── 2. THE VIEWS THAT READ IT ───────────────────────────────────────────── */
head('the views that read the shared copy');
const code = API.split('\n').map(l => l.replace(/^\s*\/\/.*$/, '').replace(/\s\/\/\s.*$/, '')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
const blocks = code.split(/\n  if \(type === '/).slice(1).map(b => ({ type: b.slice(0, b.indexOf("'")), body: b }));
const readers = blocks.filter(b => /rosterWeek\(/.test(b.body));
const names = readers.map(b => b.type).sort();
ok('the seven readers', JSON.stringify(names) === JSON.stringify(['lineupiq', 'lineups', 'playergames', 'rosterproj', 'seasontenure', 'seasontrades', 'topscorers']), JSON.stringify(names));
for (const b of readers) {
  const lines = b.body.split('\n');
  lines.forEach((l, i) => {
    if (/\.find\(/.test(l) && /statSourceId/.test(lines.slice(i, i + 3).join(' ')))
      ok(`${b.type}: stat row found by week (line ${i})`, /scoringPeriodId/.test(lines.slice(i, i + 3).join(' ')), l.trim());
  });
  // the one walk allowed: seasontrades' kona_playercard reply, a separate fetch that never touches a week
  const walks = lines.map((l, i) => /(\bstats\b|\.stats \|\| \[\]\))\s*\.(forEach|map|filter|reduce|some|every|slice|length)\b/.test(l) ? i : -1).filter(i => i >= 0);
  const konaWalk = i => b.type === 'seasontrades' && /kona_playercard/.test(lines.slice(Math.max(0, i - 15), i).join(' '));
  ok(`${b.type}: stat rows of a week never walked`, walks.every(konaWalk), walks.map(i => lines[i].trim()).join(' | '));
  ok(`${b.type}: no whole player record copied or walked`, !/Object\.(keys|values|entries|assign)\(\s*(pl|p|player|e\.playerPoolEntry)\b|\.\.\.\s*(pl|player|e\.playerPoolEntry)\b/.test(b.body));
  ok(`${b.type}: never reads ownership`, !/\.ownership\b/.test(b.body) || b.type === 'pool');
}
ok('rankings/outlooks/seasonOutlook/draftRanksByRankType are read nowhere in the API', !/\.(rankings|outlooks|seasonOutlook|draftRanksByRankType)\b/.test(code));
// seasontrades also walks kona_playercard stats -- that is its own fetch, never the shared copy
const tr = readers.find(b => b.type === 'seasontrades');
ok('seasontrades: the stats it walks come from kona_playercard, not a week', !tr || (tr.body.match(/stats \|\| \[\]\)\.forEach/g) || []).length <= 1);

/* ── 3. FETCHING IT ──────────────────────────────────────────────────────── */
head('fetching the shared copy');
const fn = code.slice(code.indexOf('async function rosterWeek('), code.indexOf("if (type === 'rosterweek')"));
ok('asked for at the production address from env, never a request header',
  /const SHARED_HOST = process\.env\.VERCEL_ENV === 'production' && process\.env\.VERCEL_PROJECT_PRODUCTION_URL/.test(code) && !/req\.headers/.test(fn));
ok('checked before use: teams present and the week asked for', /Array\.isArray\(j\.teams\)/.test(fn) && /Number\(j\.scoringPeriodId\) === Number\(w\)/.test(fn));
ok('falls back to ESPN with the old request', /leagueURL\('mRoster', \{ forceLive: true \}\) \+ `&scoringPeriodId=\$\{w\}`/.test(fn));
ok('a shared copy that hangs gives up after 20 s and goes to ESPN', fn.includes('{ signal: AbortSignal.timeout(20000) }'));
ok('the shared copy carries the version', /&v=\$\{ROSTERWEEK_V\}/.test(fn));
const rw = blocks.find(b => b.type === 'rosterweek');
ok('rosterweek: an hour for a week that is over, five minutes otherwise',
  !!rw && /over \? 'public, s-maxage=3600' : 'public, s-maxage=300'/.test(rw.body) && /isHistory \|\| \(latest > 0 && w < latest\)/.test(rw.body));
ok('rosterweek: errors are never cached', !!rw && (rw.body.match(/'no-store'/g) || []).length >= 2);
ok('rosterweek: only weeks 1-18', !!rw && /w >= 1 && w <= 18/.test(rw.body));
ok('rosterweek fetches ESPN itself, never the shared copy (no loop)', !!rw && !/rosterWeek\(/.test(rw.body));
const direct = (code.match(/leagueURL\('mRoster', \{ forceLive: true \}\) \+ `&scoringPeriodId=\$\{w\}`/g) || []).length;
ok('no view downloads whole weeks directly any more (only the fallback and rosterweek)', direct === 2, 'found ' + direct);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
