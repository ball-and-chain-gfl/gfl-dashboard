/* A FINISHED SEASON, WRITTEN DOWN FOR GOOD.
 *
 * Runs when the last whistle of the league's last week blows, then again until
 * ESPN has posted the final standings and its stat corrections, and locks a
 * week later. From then on the files are the record and nothing rewrites them
 * (scripts/test-record.mjs fails the moment one changes).
 *
 * Three stages, worked out fresh on every run, so a run that never fired costs
 * nothing and running it twice changes nothing:
 *
 *   not over   nothing is written
 *   whistle    every NFL game of the last week is final. What people can still
 *              change or ESPN deletes is saved: picks, ballots, votes, bets,
 *              logos. (The waiver log, with the second-highest bids, is saved
 *              by archive-transactions, which runs just before this.)
 *   decided    ESPN has closed the week. The season itself: schedule, scores,
 *              standings, draft, lineups, player scores, and the final numbers
 *              exactly as the site shows them. Rewritten for a week, so stat
 *              corrections land, then locked.
 *
 * No season is named in here. It works out which one it is in.
 *
 *   node scripts/archive-season.mjs             # the season just ended
 *   node scripts/archive-season.mjs 2025        # a particular one
 *   GFL_OUT=/some/dir node scripts/archive-season.mjs 2025     # a rehearsal
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { nflSeasonYear } from './lib/nfl-season.mjs';
import { siteFinal } from './lib/site-final.mjs';
import { saveLogos } from './lib/logos.mjs';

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

const BASE = process.env.GFL_BASE || 'https://gfl-dashboard.vercel.app/api/espn';
const OUT = path.resolve(process.env.GFL_OUT || 'public/data');
const NOW = process.env.GFL_NOW ? Date.parse(process.env.GFL_NOW) : Date.now();
const LOCK_AFTER = 7 * 864e5;
const current = nflSeasonYear();
const season = String(process.argv[2] || current);
const say = (...a) => console.log(season, '–', ...a);

const get = async q => {
  for (let a = 0; a < 4; a++) {
    try {
      const r = await fetch(`${BASE}?${q}`);
      if (r.ok) return await r.json();
      if (r.status < 500) return null;
    } catch {}
    await new Promise(s => setTimeout(s, 1500 * (a + 1)));
  }
  return null;
};
const file = n => path.join(OUT, `${n}.json`);
const read = n => { try { return JSON.parse(fs.readFileSync(file(n), 'utf8')); } catch { return null; } };
const bare = o => { if (!o || typeof o !== 'object') return o; const { savedAt, fetchedAt, ...rest } = o; return JSON.stringify(rest); };

const missing = [];
/* Written only when it says something new, and never replaced by much less than
   what is already there: a feed having a bad minute is not a correction. */
function save(name, data, good) {
  const was = read(name);
  if (!data || !good) {
    if (was) say(`${name}: bad answer, the saved copy stays`); else { missing.push(name); say(`${name}: NOT SAVED`); }
    return false;
  }
  const next = bare(data), prev = bare(was);
  if (prev === next) { say(`${name}: unchanged`); return true; }
  if (prev && next.length < prev.length * 0.9) { say(`${name}: much smaller than the saved copy, not replaced`); return true; }
  fs.writeFileSync(file(name), JSON.stringify({ ...data, savedAt: new Date(NOW).toISOString() }));
  say(`${name}: ${was ? 'updated' : 'saved'} (${Math.round(next.length / 1024)} KB)`);
  return true;
}

/* ---- which stage is it ---------------------------------------------------- */
const REC = `record-${season}`;
const rec = read(REC) || { season };
if (rec.locked) { say(`locked on ${rec.lockedAt.slice(0, 10)}, nothing to do`); process.exit(0); }

const core = await get(`view=mMatchup&view=mTeam&view=mSettings&seasonId=${season}`);
if (!core || !Array.isArray(core.schedule)) { say('ESPN did not answer'); process.exit(1); }
const games = core.schedule.filter(m => m && m.home && m.away && (m.matchupPeriodId || 0) > 0);
const byWeek = {}; games.forEach(m => (byWeek[m.matchupPeriodId] ||= []).push(m));
const lastWeek = Math.max(0, ...Object.keys(byWeek).map(Number));
const decided = games.length > 0 && games.every(wkDecided) && weekOver(byWeek, lastWeek);
let whistle = decided;
if (!whistle && lastWeek) {
  const nfl = await get('type=nflstate');
  const over = !!(nfl && Array.isArray(nfl.games) && nfl.games.length && nfl.games.every(g => g && g.s === 'post'));
  whistle = !!nfl && String(nfl.season) === season
    && (Number(nfl.week) > lastWeek || (Number(nfl.week) === lastWeek && over));
}
if (!whistle) {
  const left = games.filter(m => !wkDecided(m)).length;
  say(`the season is not over (${left} of ${games.length} games to settle), nothing written`);
  process.exit(0);
}
fs.mkdirSync(OUT, { recursive: true });
rec.whistleAt ||= new Date(NOW).toISOString();
say(decided ? 'every game decided' : 'the last whistle has blown, ESPN has not closed the week yet');

/* ---- what people entered -------------------------------------------------- */
/* The repo is public. Nothing is copied off a profile unless it is named here:
   anything filed under this season, and the bank's own ledger. The sign-in
   fields are neither, so they cannot come along. */
const BANK = ['inv', 'invSplit', 'eggs', 'bamAch', 'bamPaid', 'bamWin', 'plantDeaths', 'plantWatered'];
const SEASON_KEY = new RegExp(`^(pk|pkd|bk|bkd|bkt|lw|ll|lps|cp|pg|motw|motwwk|tv_td)_${season}(_|$)`);
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const db = app.match(/const GFL_DB=\{project:'([^']+)',key:'([^']+)'\}/);
const DOCS = process.env.GFL_DOCS || `https://firestore.googleapis.com/v1/projects/${db[1]}/databases/(default)/documents`;
const plain = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, Object.values(v)[0]]));
/* only a season still in play has its picks and bets in the database */
if (Number(season) >= 2026) {
  const pr = await fetch(`${DOCS}/profiles?key=${db[2]}&pageSize=300`).then(r => (r.ok ? r.json() : null)).catch(() => null);
  const managers = {};
  ((pr && pr.documents) || []).forEach(d => {
    const f = plain(d.fields), id = decodeURIComponent(d.name.split('/').pop());
    if (!f.teamId || id === 'test') return;
    const keep = {};
    Object.keys(f).sort().forEach(k => { if (SEASON_KEY.test(k) || BANK.includes(k)) keep[k] = f[k]; });
    managers[id] = { teamId: f.teamId, ...keep };
  });
  save(`picks-${season}`, { season, managers }, Object.keys(managers).length >= 8);

  const bq = await fetch(`${DOCS}:runQuery?key=${db[2]}`, { method: 'POST', body: JSON.stringify({ structuredQuery: {
    from: [{ collectionId: 'bets' }], where: { fieldFilter: { field: { fieldPath: 'season' }, op: 'EQUAL', value: { stringValue: season } } } } }) })
    .then(r => (r.ok ? r.json() : null)).catch(() => null);
  const bets = (Array.isArray(bq) ? bq : []).filter(x => x.document)
    .map(x => ({ id: x.document.name.split('/').pop(), ...plain(x.document.fields) }))
    .filter(b => b.owner !== 'test').sort((a, b) => Number(a.ts) - Number(b.ts) || (a.id < b.id ? -1 : 1));
  save(`bets-${season}`, { season, count: bets.length, open: bets.filter(b => b.status === 'open').length, bets }, bets.length > 0);
}

/* ---- the logos, as pictures rather than links ----------------------------- */
const logos = await saveLogos(core.teams || [], { base: BASE, out: OUT, say });

/* ---- the season itself ---------------------------------------------------- */
const teamsN = (core.teams || []).length;
const ranked = decided && teamsN > 0 && core.teams.every(t => Number(t.rankCalculatedFinal) > 0);
if (decided) {
  save(`season-${season}`, core, true);
  const n = o => Object.keys(o || {}).length;
  const one = async (name, q, good) => { const d = await get(`${q}&seasonId=${season}`); save(`${name}-${season}`, d, !!d && good(d)); };
  await one('draft', 'type=draft&v=2', d => (d.picks || []).length > 100);
  await one('seasonstats', 'type=seasonstats&v=2', d => (d.players || []).length > 300);
  await one('tenure', 'type=seasontenure&v=9', d => n(d.teams) === teamsN);
  await one('topscorers', 'type=topscorers&v=1', d => n(d.teams) === teamsN);
  await one('lineups', 'type=lineups&v=1', d => n(d.weeks) >= lastWeek);
  await one('lineupiq', 'type=lineupiq&v=3', d => n(d.teams) === teamsN);
  await one('rosterproj', 'type=rosterproj', d => n(d) > 1);

  const weeks = {};
  for (let w = 1; w <= lastWeek; w++) weeks[w] = ((await get(`type=playerscores&seasonId=${season}&scoringPeriodId=${w}`)) || {}).players || {};
  save(`weekly-${season}`, { season, maxWeek: lastWeek, weeks }, Object.values(weeks).every(w => n(w) > 100));

  /* ---- the final numbers, as the site shows them ---- */
  if (Number(season) >= 2026) {
    const f = process.env.GFL_FINAL ? JSON.parse(fs.readFileSync(process.env.GFL_FINAL, 'utf8')) : await siteFinal(season, { data: OUT }).catch(e => { say(`site numbers: ${e.message}`); return null; });
    save(`cm-${season}`, f && f.cm, !!f && n(f.cm.scores) === teamsN);
    const table = [...core.teams].sort((a, b) => a.rankCalculatedFinal - b.rankCalculatedFinal).map(t => ({
      rank: t.rankCalculatedFinal, teamId: t.id, owner: t.primaryOwner || (t.owners || [])[0], name: String(t.name || `${t.location || ''} ${t.nickname || ''}`).trim(),
      wins: t.record.overall.wins, losses: t.record.overall.losses, ties: t.record.overall.ties,
      pf: t.record.overall.pointsFor, pa: t.record.overall.pointsAgainst, seed: t.playoffSeed }));
    save(`final-${season}`, { season, standings: table, leaderboards: f && f.leaderboards }, ranked && !!f && f.leaderboards.length === teamsN);
  }
}

/* ---- the record: what was saved, and a fingerprint of each ---------------- */
const need = ['season', 'draft', 'seasonstats', 'tenure', 'topscorers', 'lineups', 'lineupiq', 'weekly', 'trades']
  .concat(Number(season) >= 2026 ? ['transactions', 'polls', 'charts', 'picks', 'bets', 'cm', 'final'] : []).map(x => `${x}-${season}`);
const gaps = need.filter(x => !fs.existsSync(file(x)));
const mine = fs.readdirSync(OUT).filter(f => f.endsWith('.json') && new RegExp(`-${season}(-w\\d+)?\\.json$`).test(f) && f !== `${REC}.json`).sort();
const sha = f => crypto.createHash('sha256').update(/\.(svg|json)$/.test(f) ? fs.readFileSync(f, 'utf8').replace(/\r/g, '') : fs.readFileSync(f)).digest('hex');
const files = {};
[...mine, ...logos.files].forEach(f => { files[f] = sha(path.join(OUT, f)); });
/* a ticket still open at a week is waited for, but not for ever */
const openBets = (() => { try { return JSON.parse(fs.readFileSync(file(`bets-${season}`), 'utf8')).open || 0; } catch { return 0; } })();
const due = Number(season) < current || NOW - Date.parse(rec.whistleAt) >= (openBets ? 3 * LOCK_AFTER : LOCK_AFTER);
const locked = decided && ranked && !gaps.length && !missing.length && due;
const next = { season, whistleAt: rec.whistleAt, decided, locked, ...(locked ? { lockedAt: new Date(NOW).toISOString() } : {}),
  missing: gaps, deadLogos: logos.dead, files };
if (JSON.stringify(next) !== JSON.stringify(rec)) fs.writeFileSync(file(REC), JSON.stringify(next, null, 1) + '\n');
say(`${Object.keys(files).length} files on record${gaps.length ? `, still to come: ${gaps.join(', ')}` : ''}${locked ? ', LOCKED' : ''}`);
/* a season that is decided and still has a hole in it should turn the run red */
process.exit(decided && (gaps.length || missing.length) ? 1 : 0);
