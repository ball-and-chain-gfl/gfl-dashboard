/* FREEZE A FINISHED WEEK'S SHARE PRICES AND BETTING RESULT.
 *
 * WHY THIS EXISTS. The portfolio chart replays the share ledger against prices
 * that are RECOMPUTED every time somebody opens it. That is fine while the
 * formula never changes and wrong the moment it does: change how a team is
 * priced — as happened when the roster projection went in — and every point in
 * the chart's history moves with it, including weeks that were settled months
 * ago. A finished week cannot change, so its prices should not either.
 *
 * So once a week is over its price board is written here, into
 * public/data/charts-<season>.json, and the dashboard prices that week off the
 * file from then on. Weeks not yet frozen are still computed live, which is the
 * only way an in-progress week can work.
 *
 * The week's betting result goes in beside it: what each manager won or lost on
 * bets settled in that week. That one is already stable — a settled bet does not
 * re-grade and Firestore refuses to delete one — so it is a record rather than a
 * repair, and it is what lets the bankroll line be read without the database.
 *
 * THE PRICING IS NOT REIMPLEMENTED HERE. invPricesAt and everything under it are
 * lifted out of public/app.js by string match and run as-is, the same way
 * settle-bets.mjs and the test suites do it. Two pricers that agree today would
 * drift apart, and the one nobody watches would be the one quietly freezing the
 * wrong numbers. Rename something it grabs and this breaks loudly, which is the
 * intended failure.
 *
 *   node scripts/archive-charts.mjs             # newest finished week, this year
 *   node scripts/archive-charts.mjs 2026 3      # one specific week
 *   node scripts/archive-charts.mjs 2026 3 --force
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { nflSeasonYear } from './lib/nfl-season.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, '..', 'public', 'data');
const BASE = process.env.GFL_BASE || 'https://gfl-dashboard.vercel.app/api/espn';
const PROJECT = process.env.GFL_FB_PROJECT || 'ball-and-chain-dashboard';
const KEY = process.env.GFL_FB_KEY || 'AIzaSyCOfZYqsD3VZmym7AW0DDX_JQnBYCZhJDA';

const args = process.argv.slice(2).filter(a => a !== '--force');
const FORCE = process.argv.includes('--force');
const SEASON = String(args[0] || nflSeasonYear());
const WEEK_ARG = args[1] ? Number(args[1]) : null;

const SRC = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8')
  .split(String.fromCharCode(13)).join('');
const CFG = fs.readFileSync(new URL('../public/config.js', import.meta.url), 'utf8');

/* ── LIFTING A DECLARATION OUT OF app.js ─────────────────────────────────────
   Counts all three kinds of bracket AND steps over strings, template literals
   and comments, because a walker that does not has now been wrong three
   separate times in this repo. The failure is always the same shape: a `${` in
   a template literal reads as an opening brace, its `}` reads as the end of the
   declaration, and half a function comes back — which then fails to parse with
   "Unexpected end of input" a long way from the cause. */
function skipQuote(src, i) {
  const q = src[i];
  let j = i + 1;
  while (j < src.length) {
    if (src[j] === '\\') { j += 2; continue; }
    if (src[j] === q) return j + 1;
    j++;
  }
  return j;
}
function skipTemplate(src, i) {
  let j = i + 1;
  while (j < src.length) {
    if (src[j] === '\\') { j += 2; continue; }
    if (src[j] === '`') return j + 1;
    if (src[j] === '$' && src[j + 1] === '{') {
      let d = 1; j += 2;
      while (j < src.length && d > 0) {
        const c = src[j];
        if (c === '\\') { j += 2; continue; }
        if (c === "'" || c === '"') { j = skipQuote(src, j); continue; }
        if (c === '`') { j = skipTemplate(src, j); continue; }
        if (c === '{') d++; else if (c === '}') d--;
        j++;
      }
      continue;
    }
    j++;
  }
  return j;
}
function grab(startsWith) {
  const i = SRC.indexOf(startsWith);
  if (i < 0) throw new Error('cannot find "' + startsWith + '" in app.js');
  let j = i, depth = 0;
  while (j < SRC.length) {
    const c = SRC[j];
    if (c === "'" || c === '"') { j = skipQuote(SRC, j); continue; }
    if (c === '`') { j = skipTemplate(SRC, j); continue; }
    if (c === '/' && SRC[j + 1] === '/') { const e = SRC.indexOf('\n', j); j = e < 0 ? SRC.length : e; continue; }
    if (c === '/' && SRC[j + 1] === '*') { const e = SRC.indexOf('*/', j); j = e < 0 ? SRC.length : e + 2; continue; }
    if (c === '(' || c === '[' || c === '{') { depth++; j++; continue; }
    if (c === ')' || c === ']' || c === '}') {
      depth--; j++;
      if (depth === 0 && (c === '}' || c === ']')) return SRC.slice(i, j);
      continue;
    }
    if (c === ';' && depth === 0) return SRC.slice(i, j + 1);
    j++;
  }
  return SRC.slice(i, j);
}

const get = async q => {
  for (let a = 0; a < 3; a++) {
    try {
      const r = await fetch(`${BASE}?${q}`);
      if (r.ok) return await r.json();
      if (r.status < 500) return null;
    } catch {}
    await new Promise(s => setTimeout(s, 1500));
  }
  return null;
};

// ── the league, as the browser would have it ────────────────────────────────
const seasonData = await get(`view=mMatchup&view=mTeam&view=mSettings&seasonId=${SEASON}`);
if (!seasonData) { console.error(`${SEASON} – season data unavailable`); process.exit(1); }
const ownerOf = t => t?.primaryOwner || (t?.owners && t.owners[0]) || `team:${t?.id}`;
const owners = {}, teamsMeta = {}, divisions = seasonData.settings?.scheduleSettings?.divisions || {};
(seasonData.teams || []).forEach(t => {
  const o = ownerOf(t);
  owners[t.id] = o;
  teamsMeta[t.id] = { name: (t.name || '').trim(), owner: o, div: t.divisionId ?? 0 };
});
const franchises = (seasonData.teams || []).map(t => ({ owner: ownerOf(t), name: (t.name || '').trim(), teamId: t.id }));
const mpc = seasonData.settings?.scheduleSettings?.matchupPeriodCount;
const REG_END = (mpc >= 8 && mpc <= 18) ? mpc : 14;

/* -- WHEN A WEEK IS OVER -----------------------------------------------------
 * ESPN's own word for it. `winner` reads "UNDECIDED" on every fixture until the
 * scoring period closes, and HOME/AWAY/TIE from then on. NOT "every fixture
 * holds a point": that is true from about ten past one on the Sunday, with the
 * late window, Sunday night and Monday night all still to come, and a third of
 * a week frozen into the repo is not something a later run undoes.
 * The release valve -- all scored AND a later week scoring -- is football
 * having moved on, which is proof enough if the flag never lands.
 * Mirrors weekOver in app.js. scripts/test-weeks.mjs holds the copies level. */
const wkDecided = m => ['HOME', 'AWAY', 'TIE'].includes(String((m && m.winner) || '').toUpperCase());
const wkScored = m => ((m.home && m.home.totalPoints) || 0) > 0 || ((m.away && m.away.totalPoints) || 0) > 0;
function weekOver(byWeek, w) {
  const g = byWeek[w];
  if (!g || !g.length) return false;
  if (g.every(wkDecided)) return true;
  if (!g.every(wkScored)) return false;
  return Object.keys(byWeek).some(k => Number(k) > Number(w) && byWeek[k].some(wkScored));
}

function latestFinishedWeek() {
  const byWeek = {};
  (seasonData.schedule || []).forEach(m => {
    if (!m.home || !m.away) return;
    const w = Number(m.matchupPeriodId) || 0;
    if (!w || w > REG_END) return;
    (byWeek[w] || (byWeek[w] = [])).push(m);
  });
  let last = 0;
  for (let w = 1; w <= REG_END; w++) {
    if (!weekOver(byWeek, w)) break;
    last = w;
  }
  return last;
}
const week = WEEK_ARG != null ? WEEK_ARG : latestFinishedWeek();
if (!week) { console.log(`${SEASON} – no finished week yet, nothing to freeze`); process.exit(0); }

const OUT = path.join(OUT_DIR, `charts-${SEASON}.json`);
let file = { season: Number(SEASON), weeks: {} };
try { file = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch {}
file.weeks = file.weeks || {};
const auto = WEEK_ARG == null;
if (file.weeks[week] && !auto && !FORCE) {
  console.log(`${SEASON} week ${week} – already frozen, pass --force to replace it`);
  process.exit(0);
}

// ── the roster feed and player pool the pricer reads ────────────────────────
const rosterRaw = await get(`view=mRoster&seasonId=${SEASON}&scoringPeriodId=${week}&live=1`);
const pool = await get(`type=pool&seasonId=${SEASON}&limit=700`);
/* The per-week projection feed the pricer now reads. Fetched here and handed
   to the harness, because rosterProjWeekly in the browser is a fire-and-forget
   cache that returns null on its first call — fine for a page that repaints,
   useless for a script that runs once. Without it the pricer falls back to the
   season total, and a frozen week would disagree with the live board forever. */
const rpFeed = await get(`type=rosterproj&seasonId=${SEASON}`);
if (!rpFeed || !rpFeed.teams || !Object.keys(rpFeed.teams).length) {
  console.error(`${SEASON} – rosterproj unavailable, refusing to freeze a price computed without it`);
  process.exit(1);
}
const BENCH = [20, 21, 24];
const rosters = {};
((rosterRaw && rosterRaw.teams) || []).forEach(t => {
  rosters[t.id] = ((t.roster && t.roster.entries) || []).map(e => {
    const pl = (e.playerPoolEntry && e.playerPoolEntry.player) || {};
    return { pid: e.playerId, n: pl.fullName || null, slot: e.lineupSlotId,
      pos: pl.defaultPositionId || 0, wkProj: null, wkAct: null };
  });
});

// ── run the real pricer ─────────────────────────────────────────────────────
const harness = `
${CFG}
const _CFG = window.GFL_CONFIG || {};
const _seasonMeta = ${JSON.stringify({ [SEASON]: {
  owners, teams: teamsMeta, divisions,
  schedule: seasonData.schedule || [],
  slots: seasonData.settings?.rosterSettings?.lineupSlotCounts || null,
} })};
const _franchises = ${JSON.stringify(franchises)};
const _bkPools = ${JSON.stringify({ [String(SEASON)]: (pool && pool.players) || [] })};
/* invCoinPrices reads the singular one, which in the browser is whichever
   season's pool is live. There is only ever one here. */
const _bkPool = ${JSON.stringify((pool && pool.players) || [])};
/* Keyed for the week being frozen AND the one after it: rosterProjByOwner
   starts its forward sum at done+1 and sbReplLevel reads _sbRosters by that
   key directly rather than through sbRosters(), so without the second entry
   the replacement level comes back empty here and full in the browser. */
const _sbRosters = ${JSON.stringify({ [SEASON + ':' + week]: rosters,
  [SEASON + ':' + (week + 1)]: rosters })};
const BENCH_SLOTS = ${JSON.stringify(BENCH)};
function sbBoardSeason(){ return ${JSON.stringify(String(SEASON))}; }
function sbRosters(season,wk){ return _sbRosters[String(season)+':'+wk] || _sbRosters[${JSON.stringify(String(SEASON) + ':' + week)}] || null; }
function bkLoadPool(){}
const _rpFeed = ${JSON.stringify(rpFeed)};
function rosterProjWeekly(){ return _rpFeed; }
let _rpMemo = {};
/* poDeadGames memoises into this. It is a bare top-level in app.js, so lifting
   the function does not bring it with -- and the pricer only reaches
   poDeadGames once there is a finished week to price, which is why nothing
   noticed until the first real freeze. test-charts.mjs declared it in ITS
   prelude and not here, so the pre-flight passed green over a run that threw
   ReferenceError. scripts/test-lifts.mjs now holds the two preludes level. */
let _poDeadCache = {};
/* invPricesAt short-circuits to a frozen board when one exists. THE FREEZER MUST
   NEVER TAKE THAT PATH: reading its own output would re-freeze a frozen number
   and the first mistake would be permanent. It always computes. */
function frozenPrices(){ return null; }
${grab('const LINEUP_SHAPE_FALLBACK=')}
${grab('function sbSlotShape(')}
${grab('function sbBestLineup(')}
${grab('function rosterProjByOwner(')}
${grab('const INV_BASE=')}
${grab('const INV_FORM_WEEKS=')}
${grab('const INV_PROJ_MAX=')}
${grab('const INV_PROJ_MIN=')}
${grab('const INV_SEASON_WEEKS=')}
${grab('const INV_PROJ_POW=')}
${grab('const INV_GAIN=')}
${grab('const RP_WEEKS=')}
${grab('const INV_FUNDS=')}
${grab('function invFundMembers(')}
/* the week rule, because rest-of-season starts at the first week not finished */
${grab('const weekDecided=')}
${grab('const weekScored=')}
${grab('function weeksOf(schedule){')}
${grab('function weekOver(byWeek,w){')}
${grab('function weeksOverCount(schedule){')}
/* and the playoff filter, so a frozen week discards the same three dead games
   the live board does — otherwise history and the market disagree */
${grab('const REGULAR_SEASON_END=')}
${grab('function regEndOf(season){')}
${grab('function buildBracket(season){')}
${grab('function poDeadGames(season){')}
${grab('const poDeadId=')}
/* a playoff bye is out of the price while the playoffs are on, too */
${grab('const pkPairKey=')}
${grab('function poSeedTable(season){')}
${grab('function pkSeeds(season){')}
${grab('function pkPlayoffFiller(season,wk){')}
${grab('function poFillerOf(season,week){')}
${grab('const BYES_FROM=')}
${grab('const byeGame=')}
/* the reweighted blend: the curved slide, form's share of scoring, the
   win/scoring split and the shrink toward the league's own middle */
${grab('const INV_RAMP_POW=')}
${grab('const INV_FORM_PRICE=')}
${grab('const INV_FORM_FROM=')}
${grab('const INV_FORM_FULL=')}
${grab('const INV_WIN_W=')}
${grab('const INV_SHRINK=')}
/* and the waiver level, because rosterProjByOwner fills a hole with it now
   -- without these the freezer wouldvalue a bye at nothing while the
   browser valued it at the wire, which is the split this was meant to end */
${grab('const SB_REPL_N=')}
${grab('let _sbRepl=')}
${grab('function sbPlayerProj(week){')}
${grab('function sbReplLevel(week){')}
${grab('function invStats(')}
/* THE COINS FREEZE TOO. invPricesAt merges them into the same map, so a week
   archived without them would serve a board that has teams and funds on it
   and no coins -- and the portfolio chart replays off exactly this file. */
${grab('const INV_COINS=')}
${grab('const INV_COIN_CUT=')}
${grab('const INV_COIN_TOP=')}
${grab('const INV_COIN_P=')}
${grab('const INV_COIN_FLOOR=')}
${grab('const invCoinKey=')}
${grab('function invCoinPrices(){')}
${grab('function invPricesAt(')}
module.exports = { invPricesAt, rosterProjByOwner, invStats };
`;
const window = { GFL_CONFIG: null };
const mod = { exports: {} };
new Function('module', 'window', harness)(mod, window);
if (process.env.GFL_DEBUG) {
  const pj = mod.exports.rosterProjByOwner(String(SEASON), week);
  console.log('projections:', Object.entries(pj).sort((a, b) => b[1] - a[1])
    .map(([o, v]) => `${(franchises.find(f => f.owner === o) || {}).name || o}=${Math.round(v)}`).join('  '));
}
const prices = mod.exports.invPricesAt(String(SEASON), week);
if (!prices || !Object.keys(prices).length) {
  console.error(`${SEASON} week ${week} – pricer returned nothing`); process.exit(1);
}

// ── what the league's bets did in that week ─────────────────────────────────
/* EVERY BET IN THE SEASON, IN ONE QUERY WITH NO LIMIT -- the way settle-bets
   reads them. This was a list call asking for a thousand a page, and Firestore
   answers a list with three hundred at most and a token for the rest, which
   was never followed. Week 8 froze when the season had 305 bets, and two
   managers' results were drawn from the wrong subset of them. A runQuery has
   no page size, so there is no token to miss. */
const queryUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT}`
  + `/databases/(default)/documents:runQuery?key=${KEY}`;
const seasonQuery = { structuredQuery: { from: [{ collectionId: 'bets' }],
  where: { fieldFilter: { field: { fieldPath: 'season' }, op: 'EQUAL',
                          value: { stringValue: String(SEASON) } } } } };
function fsIn(doc) {
  const out = {};
  for (const [k, v] of Object.entries((doc && doc.fields) || {})) {
    out[k] = v.stringValue !== undefined ? v.stringValue
      : v.integerValue !== undefined ? Number(v.integerValue)
      : v.doubleValue !== undefined ? Number(v.doubleValue) : null;
  }
  return out;
}
const bets = {};
try {
  const r = await fetch(queryUrl, { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(seasonQuery) });
  if (r.ok) {
    const j = await r.json();
    const cut = Number((window.GFL_CONFIG || {}).betsResetBefore) || 0;
    /* runQuery answers with an array, one entry per match -- and a single
       entry carrying only a readTime when nothing matched */
    (Array.isArray(j) ? j : []).filter(x => x && x.document).map(x => fsIn(x.document)).forEach(b => {
      if (String(b.season || '') !== String(SEASON)) return;
      if ((Number(b.ts) || 0) < cut) return;
      const st = String(b.status || '');
      if (st === 'open' || st === 'invite' || st === 'declined' || st === 'void') return;
      const o = String(b.owner || ''); if (!o) return;
      bets[o] = +((bets[o] || 0) + ((Number(b.ret) || 0) - (Number(b.stake) || 0))).toFixed(2);
    });
  }
} catch {}

/* THE FREEZER AND THE SETTLER RACE, AND THE FREEZER CAN WIN.

   Both are cron'd at 10:00 on the Tuesday, in separate workflows, so they start
   together. `bets` above counts only bets that are no longer open -- and until
   settle-bets has finished, every bet for the week just gone is still open. Lose
   that race and the week freezes with an empty book, which the "already frozen"
   guard then makes permanent: the Wednesday net exits before it gets here, and
   the bankroll line reads a week of betting as nothing forever.

   Prices are never touched again -- that is the whole point of freezing them,
   and recomputing on a later day could legitimately give a different number. The
   book is different: it is a RECORD of settled bets, not a computation, so an
   empty one is missing rather than decided. Fill it in, once, and leave
   everything else exactly as frozen. */
const prior = file.weeks[week];
if (prior && !FORCE) {
  const had = Object.keys(prior.bets || {}).length;
  const now = Object.keys(bets).length;
  if (had === 0 && now > 0) {
    prior.bets = bets;
    file.savedAt = new Date().toISOString();
    fs.writeFileSync(OUT, JSON.stringify(file, null, 1));
    console.log(`${SEASON} week ${week} – prices left as frozen, filled in ${now} betting results`);
    process.exit(0);
  }
}

const entry = { prices, bets };
if (JSON.stringify(file.weeks[week]) === JSON.stringify(entry)) {
  console.log(`${SEASON} week ${week} – unchanged, not rewriting`);
  process.exit(0);
}
file.season = Number(SEASON);
file.savedAt = new Date().toISOString();
file.weeks[week] = entry;
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(file, null, 1));
const top = Object.entries(prices).filter(([k]) => !/^ETF_/.test(k))
  .sort((a, b) => b[1] - a[1]).slice(0, 3)
  .map(([o, p]) => `${(franchises.find(f => f.owner === o) || {}).name || o} $${p}`);
console.log(`${SEASON} week ${week} – froze ${Object.keys(prices).length} prices `
  + `and ${Object.keys(bets).length} betting results (${Math.round(fs.statSync(OUT).size / 1024)} KB)`);
console.log('  ' + top.join('  ·  '));
