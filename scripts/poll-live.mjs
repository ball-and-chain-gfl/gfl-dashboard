/* THE LIVE SCOREBOARD, POLLED BY SOMETHING THAT IS ALWAYS AWAKE.
 *
 * The win-probability curve on Your Forecast is built from _liveSeries: a list
 * of [minute, a, b] readings per matchup, written to one Firestore document per
 * week. Until now the only thing that ever wrote it was a BROWSER — livePoll,
 * running on a timer in whoever happened to have the site open. Which means the
 * curve had a hole in it for every stretch of Sunday afternoon when nobody was
 * looking, and the shape of a game depended on who was watching it.
 *
 * This does the same job from a cron. It writes into the same document, in the
 * same shape, keyed the same way, and MERGES rather than overwrites — so a
 * browser and this can both be running and neither loses the other's minutes.
 *
 *   node scripts/poll-live.mjs           # poll once and exit
 *   LOOP=21600 node scripts/poll-live.mjs   # poll every 60s for six hours
 *
 * IT DOES NOTHING WHEN NO FOOTBALL IS BEING PLAYED. The first thing it asks is
 * whether any NFL game is live; if not it exits without touching ESPN's matchup
 * feed or Firestore at all. That is not just politeness about quota -- a
 * reading taken when nothing is moving is a point on the graph at a moment
 * nothing happened, and enough of those turn the shape of an afternoon into a
 * staircase of flat steps.
 *
 * WHAT IT RECORDS, it records on a clock rather than on events: one reading per
 * five minute bucket for as long as a matchup has somebody in its starting
 * lineup on the field, whether or not the score moved. A stretch of two evenly
 * matched teams trading nothing is a real part of the story of a matchup and
 * has to take up its real share of the panel. The rule, the bucket size and
 * the on-the-field test are all lifted out of app.js below rather than
 * restated, so the browser and this cannot disagree about them -- see WHEN A
 * READING IS WORTH TAKING over there.
 */
import fs from 'fs';
import { lifter, assemble } from './lib/lift.mjs';
import { closeLapsedInvites, weekBegunVia } from './lib/close-invites.mjs';
import { nflSeasonYear } from './lib/nfl-season.mjs';

const BASE = process.env.GFL_BASE || 'https://gfl-dashboard.vercel.app/api/espn';
const LOOP = Number(process.env.LOOP || 0);          // seconds to keep going; 0 = once
const EVERY = Number(process.env.EVERY || 60) * 1000;        // while football is on
/* Five minutes while nothing is being played. A run starts before kickoff on
   purpose (see the workflow), and sixty second polling through two hours of
   pregame is a hundred and twenty requests to learn nothing. */
const IDLE_EVERY = Number(process.env.IDLE_EVERY || 300) * 1000;
/* How long a watch waits before giving up. Two and a half hours if it has
   never seen a game -- enough to start well before kickoff and absorb a
   scheduler that runs late -- and forty five minutes after the last live
   check, which is the football being over rather than a lull. */
const NO_GAME_MS = Number(process.env.NO_GAME_MIN || 150) * 60000;
const AFTER_GAME_MS = Number(process.env.AFTER_GAME_MIN || 45) * 60000;
const DRY = !!process.env.DRY_RUN;
/* how often the backup copy beside the week's document is refreshed */
const BACKUP_EVERY_MS = 30 * 60000;
/* Only for checking the thing works before a real kickoff -- it skips the
   is-anything-live gate. Never set in the workflow. */
const FORCE = !!process.env.FORCE;

const APP = new URL('../public/app.js', import.meta.url);
const SRC = fs.readFileSync(APP, 'utf8');
const GFL_DB = new Function(SRC.match(/const GFL_DB=\{[^}]*\}/)[0] + '; return GFL_DB;')();

/* The week rules come out of app.js rather than being restated here. Which week
   is live, and whether a week is over, must be the same answer in both places
   or the poller writes into a document the browser is not reading. */
const grab = lifter(APP);
const app = assemble(grab, [
  'const weekDecided=',
  'const weekScored=',
  'function weeksOf(schedule){',
  'function weekOver(byWeek,w){',
  'const liveMKey=',
  /* the recording rule, so it is the same rule in both places */
  'const BENCH_SLOTS=',
  'const NFL_TEAMS=',
  'const LIVE_BUCKET_MIN=',
  'const liveBucket=',
  'const liveProTeams=',
  'const liveSideOn=',
  'const liveMatchupOn=',
  'function liveSideScore(side){',
  'function liveWithScores(m){',
  'const liveProProgress=',
  'const LIVE_VOLUME=',
  'const LIVE_USAGE_R=',
  'const liveUsageW=',
  /* The efficiency trio arrived with "Sigma rides the lineups" and this list
     was never told. livePlayerLeft only reaches for LIVE_EFF_SKIP once a game
     is genuinely in progress, so the poller started clean, ran all week, and
     then threw ReferenceError on the first live snap — every run of week 1's
     Sunday slate died inside a minute while the quiet runs either side of it
     passed. scripts/test-poller-lift.mjs now fails when a lifted function
     reaches for anything this list does not carry. */
  'const LIVE_EFF_R=',
  'const LIVE_EFF_SKIP=',
  'const liveEffW=',
  'function liveScoreLine(line,rules){',
  'function livePlayerLeft(entry,f,rules){',
  'function liveSideProj(side){',
  'function liveSideLeft(side,prog,rules){',
  'function liveWpOf(m,aFirst){',
  /* the stop rule travels with the recorder that obeys it */
  'function liveRowDecided(r){',
  /* and the last reading of the week, with the same rule for what one is */
  'function liveFinalRow(t,a,b){',
  'const liveRowFinal=',
  'function liveSeal(arr,row){',
  'const liveSlateOver=',
  'function liveNote(arr,t,a,b,p,la,lb,fa,fb){',
  /* and the repair: folding back what a wiped record lost */
  'function liveMergeRows(dst,src){',
], ['weekScored', 'weekOver', 'weeksOf', 'liveMKey', 'liveMergeRows',
    'liveFinalRow', 'liveRowFinal', 'liveSeal', 'liveSlateOver',
    'liveBucket', 'liveProTeams', 'liveMatchupOn', 'liveNote', 'liveWpOf',
    'liveSideScore', 'liveWithScores', 'liveProProgress', 'liveSideLeft', 'liveSideProj']);

/* what the invitation sweep needs to read and write a bet, lifted like the rest */
const bets = assemble(grab, ['const fsOut=', 'const fsIn=', 'const betDocRow=', 'function betLegWeek('],
  ['fsOut', 'betDocRow', 'betLegWeek']);
const BETDOCS = `https://firestore.googleapis.com/v1/projects/${GFL_DB.project}/databases/(default)/documents`;
const weekBegun = weekBegunVia(BASE);
/* An invitation dies the moment its bet could no longer be placed -- the
   week's first kickoff for a weekly bet -- so the sweep rides along with the
   poller, which is awake for exactly those moments. Every ten minutes is
   plenty: the app already refuses a late accept, this only closes the ticket. */
const INVITE_SWEEP_MS = 10 * 60000;
let lastSweep = 0;
async function sweepInvites() {
  if (Date.now() - lastSweep < INVITE_SWEEP_MS) return;
  lastSweep = Date.now();
  try {
    const n = await closeLapsedInvites({ docs: BETDOCS, key: `key=${GFL_DB.key}`, fsOut: bets.fsOut,
      betDocRow: bets.betDocRow, legWeek: bets.betLegWeek, weekBegun, dry: DRY });
    if (n) console.log(`  closed ${n} invitation(s) whose bet can no longer be placed`);
  } catch (e) { console.log(`  invitation sweep: ${e.message}`); }
}

const DOC = k => `https://firestore.googleapis.com/v1/projects/${GFL_DB.project}`
  + `/databases/(default)/documents/live/${encodeURIComponent(k)}?key=${GFL_DB.key}`;
const COLL = k => `https://firestore.googleapis.com/v1/projects/${GFL_DB.project}`
  + `/databases/(default)/documents/live?documentId=${encodeURIComponent(k)}&key=${GFL_DB.key}`;

const get = async q => {
  try {
    const r = await fetch(`${BASE}?${q}`, { cache: 'no-store' });
    return r.ok ? await r.json() : null;
  } catch { return null; }
};

const ownerOf = t => t?.primaryOwner || (t?.owners && t.owners[0]) || `team:${t?.id}`;

let _proj = {};
/* the minute the document says the week was sealed, 0 if it has not been */
let _final = 0;
async function loadSeries(key) {
  try {
    const r = await fetch(DOC(key), { cache: 'no-store' });
    if (r.status === 404) { _proj = {}; _final = 0; return {}; }
    if (!r.ok) return null;
    const f = (await r.json()).fields || {};
    _final = Number((f.final || {}).stringValue) || 0;
    try { _proj = JSON.parse((f.proj || {}).stringValue || '{}') || {}; } catch { _proj = {}; }
    try { return JSON.parse((f.series || {}).stringValue || '{}') || {}; } catch { return {}; }
  } catch { return null; }
}

async function saveSeries(key, series, final) {
  const fields = {
    series: { stringValue: JSON.stringify(series) },
    proj: { stringValue: JSON.stringify(_proj || {}) },
    updated: { stringValue: String(Date.now()) },
  };
  if (final) fields.final = { stringValue: String(final) };
  const body = JSON.stringify({ fields });
  const hdr = { 'Content-Type': 'application/json' };
  const mask = '&updateMask.fieldPaths=series&updateMask.fieldPaths=proj'
    + '&updateMask.fieldPaths=updated' + (final ? '&updateMask.fieldPaths=final' : '');
  const r = await fetch(DOC(key) + mask, { method: 'PATCH', headers: hdr, body });
  if (r.ok) return true;
  const c = await fetch(COLL(key), { method: 'POST', headers: hdr, body });
  return c.ok;
}

/* ── A SECOND COPY, AND A MEMORY ──────────────────────────────────────────────
   Every writer replaces the whole series, so a writer holding less than the
   document wipes the difference (see PUTTING BACK WHAT A RECORD HAS LOST in
   app.js). Two things put it back:

     _held     everything this run has read or written, folded into whatever
               it reads before it writes -- a wipe is undone by the next save
     -backup   the same, saved beside the document every half hour and read
               once when a run starts, so the repair outlives the run

   The backup sits in the live collection (the rules allow no other) under a
   name no page asks for: only this script reads it. */
const _held = {}, _backupAt = {}, _backupRead = {};
const BACKUP = k => `${k}-backup`;
async function loadBackup(key) {
  try {
    const r = await fetch(DOC(BACKUP(key)), { cache: 'no-store' });
    if (r.status === 404) return {};
    if (!r.ok) return null;
    const f = (await r.json()).fields || {};
    try { return JSON.parse((f.series || {}).stringValue || '{}') || {}; } catch { return {}; }
  } catch { return null; }
}
async function saveBackup(key, series) {
  const body = JSON.stringify({ fields: {
    series: { stringValue: JSON.stringify(series) },
    updated: { stringValue: String(Date.now()) },
  } });
  const hdr = { 'Content-Type': 'application/json' };
  try {
    const r = await fetch(DOC(BACKUP(key)) + '&updateMask.fieldPaths=series&updateMask.fieldPaths=updated',
      { method: 'PATCH', headers: hdr, body });
    if (r.ok) return true;
    const c = await fetch(COLL(BACKUP(key)), { method: 'POST', headers: hdr, body });
    return c.ok;
  } catch { return false; }
}
/* fold the kept copy into the document just read; returns readings put back */
async function restore(key, series) {
  const held = _held[key] || (_held[key] = {});
  if (!_backupRead[key]) {
    const bak = await loadBackup(key);
    if (bak != null) { app.liveMergeRows(held, bak); _backupRead[key] = true; }
  }
  return app.liveMergeRows(series, held);
}
/* after a write: remember all of it, and refresh the backup on its clock */
async function keep(key, series) {
  app.liveMergeRows(_held[key] || (_held[key] = {}), series);
  if (DRY || Date.now() - (_backupAt[key] || 0) < BACKUP_EVERY_MS) return;
  if (await saveBackup(key, series)) _backupAt[key] = Date.now();
}

/* the first week that is not finished, exactly as liveWeekInfo picks it */
function liveWeek(schedule, regEnd) {
  const byWeek = {};
  (schedule || []).forEach(m => {
    if (!m.home || !m.away) return;
    const w = m.matchupPeriodId || 0;
    if (!w || w > (regEnd || 14) + 3) return;
    (byWeek[w] || (byWeek[w] = [])).push(m);
  });
  const weeks = Object.keys(byWeek).map(Number).sort((a, b) => a - b);
  let live = null, last = null;
  weeks.forEach(w => {
    if (byWeek[w].some(app.weekScored)) last = w;
    if (live == null && !app.weekOver(byWeek, w)) live = w;
  });
  return live || last || weeks[0] || null;
}

/* ── THE LEAGUE, ONCE A HALF HOUR ─────────────────────────────────────────────
   Owners, the schedule's shape and which week is live do not change inside a
   game window, and this was a full-season mMatchup read -- every week, every
   roster -- every minute of every window, on top of the live read. That is a
   large part of what paused the site on 3 Nov 2026 (LIVE DATA BUDGET in
   api/espn.js). A run now asks once and again every META_TTL; a failed ask
   keeps the last good answer rather than costing the minute. */
const META_TTL = 30 * 60 * 1000;
let _meta = null, _metaAt = 0, _metaSeason = '';
async function leagueMeta(season) {
  if (_meta && _metaSeason === season && Date.now() - _metaAt < META_TTL) return _meta;
  const m = await get(`view=mMatchup&view=mTeam&view=mSettings&seasonId=${season}`);
  if (m) { _meta = m; _metaAt = Date.now(); _metaSeason = season; }
  return _metaSeason === season ? _meta : null;
}

/* ── THE LAST WHISTLE OF THE SEASON ─────────────────────────────────────────
   When the league's final week is sealed the season is over, and the record of
   it starts here rather than whenever a schedule next happens to fire. Once a
   run; the save itself decides what is ready and is safe to start twice. */
let _seasonTold = false;
async function seasonOver(meta, week) {
  const last = Math.max(0, ...(meta.schedule || []).filter(m => m.home && m.away).map(m => m.matchupPeriodId || 0));
  const fin = Number(meta.status?.finalScoringPeriod) || last;
  if (_seasonTold || DRY || !last || week < Math.max(last, fin)) return;
  const { GITHUB_TOKEN, GITHUB_REPOSITORY } = process.env;
  if (!GITHUB_TOKEN || !GITHUB_REPOSITORY) return;
  const r = await fetch(`https://api.github.com/repos/${GITHUB_REPOSITORY}/actions/workflows/archive-season.yml/dispatches`, {
    method: 'POST', headers: { Authorization: `Bearer ${GITHUB_TOKEN}`, Accept: 'application/vnd.github+json' },
    body: JSON.stringify({ ref: 'main' }) }).catch(() => null);
  _seasonTold = !!(r && r.ok);
  console.log(`the season is over — ${_seasonTold ? 'saving it now' : 'could not start the save (' + (r ? r.status : 'no answer') + '), the rollover will'}`);
}

async function once() {
  const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');

  /* ── nothing is being played, so there is nothing to record ─────────────── */
  const state = await get('type=nflstate');
  if (!state) { console.log(`${stamp}  nfl state unavailable — skipping`); return 'skip'; }
  /* ── THE LAST GAME OF THE WEEK HAS ENDED ──────────────────────────────────
     Nothing live is normally nothing to do. The one exception is the first
     look after the week's final whistle: every game on the digest is post,
     and the week has not been sealed yet. That is when the last reading is
     taken -- see THE WEEK'S LAST READING IS THE RESULT in app.js. */
  const slateOver = app.liveSlateOver(state);
  if (!state.anyLive && !FORCE && !slateOver) {
    console.log(`${stamp}  no NFL game live (week ${state.week}) — nothing to poll`);
    return 'idle';
  }
  if (!state.anyLive && FORCE) console.log(`${stamp}  FORCE: running with nothing live`);

  const season = String(nflSeasonYear());
  /* the NFL is on to its next year and the site is not, until somebody turns it */
  if (state.season && String(state.season) !== season) {
    console.log(`${stamp}  the NFL is on ${state.season}, the site on ${season} — nothing to poll`); return 'idle';
  }
  const meta = await leagueMeta(season);
  if (!meta) { console.log(`${stamp}  league data unavailable — skipping`); return 'skip'; }

  const owners = {};
  (meta.teams || []).forEach(t => { owners[t.id] = ownerOf(t); });
  const mpc = meta.settings?.scheduleSettings?.matchupPeriodCount;
  const regEnd = (mpc >= 8 && mpc <= 18) ? mpc : 14;
  const week = liveWeek(meta.schedule, regEnd);
  if (!week) { console.log(`${stamp}  no live week — skipping`); return 'skip'; }

  /* the current minute's scores, from the same feed livePoll reads */
  /* mMatchupScore rides along: it carries winProbability, and a reading
     without one is a point the graph has to guess at later. */
  const fresh = await get(`view=mMatchup&view=mMatchupScore`
    + `&seasonId=${season}&scoringPeriodId=${week}&live=1`);
  /* NO FALLBACK. This used to drop back to meta.schedule when the live call
     failed -- a different request, cached on its own clock -- and a reading
     written from it is the scores of some earlier minute stamped with this
     one. The 'moved' rule below would then take it for a stat correction.
     No live answer this minute is no reading this minute. */
  if (!fresh || !Array.isArray(fresh.schedule)) {
    console.log(`${stamp}  live scores unavailable — skipping`); return 'skip';
  }
  const games = (fresh.schedule || [])
    .filter(m => (m.matchupPeriodId || 0) === week && m.home && m.away)
    /* ESPN's matchup total does not move during a game; the starters do. */
    .map(app.liveWithScores);
  if (!games.length) { console.log(`${stamp}  week ${week} has no fixtures — skipping`); return 'skip'; }

  const key = `${season}-w${week}`;
  const series = await loadSeries(key);
  if (series == null) { console.log(`${stamp}  could not read ${key} — skipping`); return 'skip'; }

  /* a sealed week is finished: nothing more is written to it */
  if (_final) {
    if (!state.anyLive && slateOver && Number(state.week) === Number(week)) await seasonOver(meta, week);
    console.log(`${stamp}  ${key} is sealed — nothing to record`); return 'sealed';
  }
  /* anything the document has lost since this run (or the backup) last saw it
     goes back in before a single new reading is added */
  const restored = await restore(key, series);
  if (restored) console.log(`${stamp}  ${key}: ${restored} reading${restored === 1 ? '' : 's'}`
    + ' missing from the document — put back');
  /* the week's football is over and the result has not been taken: take it.
     Only when the digest and the league agree on which week this is -- a
     scoreboard that has already rolled on is not a word on THIS week. */
  if (!state.anyLive && slateOver) {
    if (Number(state.week) !== Number(week)) {
      console.log(`${stamp}  scoreboard is on week ${state.week}, league on ${week} — not sealing`);
      return 'idle';
    }
    const t = app.liveBucket(Date.now());
    let n = 0;
    games.forEach(m => {
      const ao = owners[m.home.teamId], bo = owners[m.away.teamId];
      if (!ao || !bo) return;
      const aFirst = [ao, bo].sort()[0] === ao;
      const a = aFirst ? (m.home.totalPoints || 0) : (m.away.totalPoints || 0);
      const b = aFirst ? (m.away.totalPoints || 0) : (m.home.totalPoints || 0);
      const k = app.liveMKey(ao, bo);
      app.liveSeal(series[k] || (series[k] = []), app.liveFinalRow(t, a, b));
      n++;
    });
    if (DRY) { console.log(`${stamp}  ${key}: would seal ${n} results (DRY RUN)`); return 'dry'; }
    const ok = await saveSeries(key, series, t);
    if (ok) { _backupAt[key] = 0; await keep(key, series); }   // the sealed week, backed up at once
    console.log(`${stamp}  ${key}: last game final — ${n} results sealed — ${ok ? 'written' : 'WRITE FAILED'}`);
    if (ok) await seasonOver(meta, week);
    return ok ? 'sealed' : 'failed';
  }

  /* the pro teams with a game in progress this minute, straight off the digest
     that got us past the gate above -- no second request for it */
  const onField = app.liveProTeams(state);
  const proProg = app.liveProProgress(state);
  /* the league's own statId -> points, so a re-projected stat line is scored
     exactly the way ESPN scores it */
  const rules = {};
  ((meta.settings?.scoringSettings?.scoringItems) || []).forEach(it => {
    const p = (it && it.points != null) ? Number(it.points) : 0;
    if (it && it.statId != null && isFinite(p) && p !== 0) rules[it.statId] = p;
  });
  const t = app.liveBucket(Date.now());
  let changed = 0, on = 0;
  games.forEach(m => {
    const ao = owners[m.home.teamId], bo = owners[m.away.teamId];
    if (!ao || !bo) return;
    const k = app.liveMKey(ao, bo);
    const aFirst = [ao, bo].sort()[0] === ao;
    const a = aFirst ? (m.home.totalPoints || 0) : (m.away.totalPoints || 0);
    const b = aFirst ? (m.away.totalPoints || 0) : (m.home.totalPoints || 0);
    const arr = series[k];
    const live = app.liveMatchupOn(m, onField);
    if (live) on++;
    /* a moved score is the second way in: the stat correction that lands after
       the last whistle, and the minutes when nobody looks live but is */
    const moved = !!arr && arr.length
      && (arr[arr.length - 1][1] !== a || arr[arr.length - 1][2] !== b);
    if (!live && !moved) return;
    const sA = aFirst ? m.home : m.away, sB = aFirst ? m.away : m.home;
    /* the two lineups' whole projected weeks, which do not move once locked */
    const pA = app.liveSideProj(sA), pB = app.liveSideProj(sB);
    if (pA != null && _proj[aFirst ? ao : bo] !== pA) { _proj[aFirst ? ao : bo] = pA; changed++; }
    if (pB != null && _proj[aFirst ? bo : ao] !== pB) { _proj[aFirst ? bo : ao] = pB; changed++; }
    if (app.liveNote(arr || (series[k] = []), t, a, b, app.liveWpOf(m, aFirst),
      app.liveSideLeft(sA, proProg, rules), app.liveSideLeft(sB, proProg, rules),
      /* the old model, recorded beside the new one so the two can be scored
         against each other once the week is done */
      app.liveSideLeft(sA, proProg, null), app.liveSideLeft(sB, proProg, null))) changed++;
  });

  if (!changed && !restored) {
    app.liveMergeRows(_held[key] || (_held[key] = {}), series);   // remember others' minutes too
    console.log(`${stamp}  week ${week}: ${on} matchup${on === 1 ? '' : 's'} on the field`
      + `, nothing new to record`);
    return 'nochange';
  }
  /* a merge writer has to leave the order it found: a browser's minutes and
     these can interleave, and the curve is drawn in array order */
  Object.keys(series).forEach(k => series[k].sort((x, y) => x[0] - y[0]));
  if (DRY) { console.log(`${stamp}  week ${week}: ${changed} moved (DRY RUN)`); return 'dry'; }
  const ok = await saveSeries(key, series);
  if (ok) await keep(key, series);
  console.log(`${stamp}  week ${week}: ${on} on the field, ${changed} recorded`
    + `, ${Object.keys(series).length} tracked — ${ok ? 'written' : 'WRITE FAILED'}`);
  return ok ? 'wrote' : 'failed';
}

if (!LOOP) {
  const r = await once();
  process.exit(r === 'failed' ? 1 : 0);
} else {
  /* ── A WATCH, NOT A TICK ──────────────────────────────────────────────────
     This was built as a five minute tick and that was the wrong shape for the
     thing running it. GitHub's scheduler is best effort, and in this repo it
     is late by HOURS, not minutes -- on one ordinary Wednesday
     archive-transactions fired 3h25m after its cron, settle-bets 4h21m, the
     price freezer 4h14m, and the trade archive ran on the wrong DAY. The night
     this was written the poller's own window opened at 00:00 UTC and had not
     fired once by 00:24. Nothing built on a punctual cron survives that, and
     adding more cron entries does not help: they are all late together.

     So a run is not a tick, it is a WATCH. Whichever of a window's crons lands
     first -- on time, or three hours late -- stays awake for the rest of the
     night and keeps its own clock, which is a clock GitHub cannot be late for.
     The concurrency group in the workflow keeps the later ones queued behind
     it rather than piling up, and they find the football over and leave in
     minutes.

     Two ways it gives up, and they are different questions. Having never seen
     a game it waits NO_GAME_MS -- long enough to have started before kickoff
     and still be there when it comes. Having seen one it waits AFTER_GAME_MS
     from the last live check, which is long enough that a gap between the
     afternoon and evening windows does not read as the day being over. */
  const until = Date.now() + LOOP * 1000;
  console.log(`watching until ${new Date(until).toISOString().slice(11, 16)}Z`
    + ` — ${EVERY / 1000}s while live, ${IDLE_EVERY / 1000}s while not`);
  const started = Date.now();
  let sawLive = false, lastLive = 0, r = null;
  while (Date.now() < until) {
    await sweepInvites();
    r = await once();
    /* 'skip' is ESPN being unreachable, which is not an answer either way: it
       neither proves a game is on nor that one is over, so it moves nothing. */
    /* 'sealed' is the week over and written up, which is not football either */
    if (r !== 'idle' && r !== 'skip' && r !== 'sealed') { sawLive = true; lastLive = Date.now(); }
    const quiet = Date.now() - (sawLive ? lastLive : started);
    const grace = sawLive ? AFTER_GAME_MS : NO_GAME_MS;
    if (quiet >= grace) {
      console.log(sawLive
        ? `no football for ${Math.round(quiet / 60000)} minutes — the night is over`
        : `nothing has kicked off in ${Math.round(quiet / 60000)} minutes — standing down`);
      break;
    }
    const left = until - Date.now();
    if (left <= 0) break;
    await new Promise(res => setTimeout(res, Math.min(r === 'idle' || r === 'sealed' ? IDLE_EVERY : EVERY, left)));
  }
  console.log('watch closed');
}
