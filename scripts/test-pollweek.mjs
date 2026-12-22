/* THE COACHES' POLL IS A WEEKLY BALLOT, NOT A SEASON-LONG LIST.
 *
 * It used to be one field per manager per season, revised in place — so it was
 * the only card on the homepage that never came back, and the archive filed
 * whatever that field happened to say on a Tuesday morning as "that week's
 * poll" even when half the league had last touched it a fortnight before.
 *
 * Week 1 is the exception and has to stay one: those ballots predate the change
 * and are what week 1 was already archived from, so they keep the bare key.
 * Re-keying them would have asked twelve managers to vote again for a week that
 * was over.
 *
 * The app and scripts/archive-poll.mjs both derive the key, separately. If they
 * disagree, a Tuesday silently files nothing — so this holds them level.
 *
 * Run: node scripts/test-pollweek.mjs
 */
import fs from 'fs';
import { lifter, assemble } from './lib/lift.mjs';

const NL = String.fromCharCode(10);
let pass = 0, fail = 0;
const ok = (name, got, want) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; return; }
  fail++;
  console.log('  FAIL  ' + name + NL + '          got  ' + g + NL + '          want ' + w);
};
const head = t => console.log(NL + t);

const grab = lifter(new URL('../public/app.js', import.meta.url));
const M = assemble(grab, [
  'const cpWeek=', 'const cpKeyFor=', 'const cpKey=',
], ['cpKey', 'cpKeyFor', 'cpWeek', 'setWeek'],
  ['let _liveInfo=null;', 'const getSeason=()=>2026;',
   'const setWeek=w=>{_liveInfo=w==null?null:{week:w};};'].join(NL));

head('the key carries the week');
M.setWeek(1);
ok('week 1 keeps the legacy field', M.cpKey(), 'cp_2026');
M.setWeek(2);
ok('week 2 gets its own', M.cpKey(), 'cp_2026_w2');
M.setWeek(14);
ok('and so does week 14', M.cpKey(), 'cp_2026_w14');

head('every week from 2 on is distinct');
const keys = [1, 2, 3, 4, 5].map(w => M.cpKeyFor(w));
ok('no two weeks share a field', new Set(keys).size, keys.length);

head('an unknown week falls back to week 1 rather than inventing a field');
M.setWeek(null);
ok('no live info', M.cpKey(), 'cp_2026');

/* ── no seed ──────────────────────────────────────────────────────────────
   Each week used to open pre-filled with last week's order. That armed the
   submit button the moment the card appeared: one tap sent last week's
   ranking verbatim and the poll counted it. The Tinglers did exactly that in
   week 2 -- a ballot byte-identical to their week 1 one -- and reported, quite
   reasonably, that they had never been given a chance to rank anybody.

   A new week opens blank now and all twelve are placed by hand.

   Plain string checks rather than patterns: every one of these is an exact
   line of source, and a regex here only adds a way to be wrong. */
head('nothing carries a previous week forward');
const SRC = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
ok('the seeding function is gone', SRC.includes('function cpSeedBallot'), false);
ok('and nothing calls it', SRC.includes('cpSeedBallot('), false);
ok('the name appears nowhere at all', SRC.includes('cpSeedBallot'), false);
ok('no draft is filled from an earlier key', SRC.includes('_cpBallot=seed'), false);

head('a ballot already sent for THIS week still follows the manager');
/* the one carry-over that stays: what you submitted this week should reach
   your other devices. It reads this week's key and no other. */
ok('cpMyBallot still adopts the server row for this week',
  SRC.includes('const srv=JSON.parse(row[cpKey()])'), true);

head('and a partial ballot cannot be sent');
/* this is what makes "fill in all twelve" a rule rather than a hope: with no
   seed the draft starts empty, and submit refuses until every slot is placed */
ok('submit refuses anything short of the full slate',
  SRC.includes('if(b.length!==_teams.length) return;'), true);

/* ── the two copies must agree ────────────────────────────────────────────── */
head('the archiver derives the same key');
const arch = fs.readFileSync(new URL('./archive-poll.mjs', import.meta.url), 'utf8');
ok('it has a week-aware key', /cpKeyFor\s*=\s*w\s*=>/.test(arch), true);
ok('week 1 is the bare field there too',
  /Number\(w\)\s*<=\s*1\s*\?\s*`cp_\$\{SEASON\}`/.test(arch), true);
ok('and later weeks carry _w', /cp_\$\{SEASON\}_w\$\{Number\(w\)\}/.test(arch), true);
ok('it reads the ballot through that key', /p\[cpKeyFor\(week\)\]/.test(arch), true);
ok('and no longer reads the season field directly',
  /p\[`cp_\$\{SEASON\}`\]/.test(arch), false);

/* ── the archive runs as long as the poll does ───────────────────────────────
   It used to stop at the last regular-season week, so the polls cast in the
   playoffs were never filed. */
head('the playoff polls are archived too');
const A = assemble(lifter(new URL('./archive-poll.mjs', import.meta.url)), [
  'const wkDecided = ', 'const wkScored = ', 'function weekOver(byWeek, w) {', 'function newestFinished(d) {',
], ['newestFinished'], '');
const gm = (w, done) => ({ matchupPeriodId: w, winner: done ? 'HOME' : 'UNDECIDED',
  home: { teamId: 1, totalPoints: done ? 100 : 0 }, away: { teamId: 2, totalPoints: done ? 90 : 0 } });
const year = (upTo, drawn, set = {}) => ({ settings: { scheduleSettings: { matchupPeriodCount: 14, playoffTeamCount: 6, ...set } },
  schedule: Array.from({ length: drawn }, (_, i) => gm(i + 1, i + 1 <= upTo)) });
ok('week 14 over, week 15 being played: still week 14', A.newestFinished(year(14, 15)), 14);
ok('week 15 over: still week 14, no poll in the playoffs (user 12-22)', A.newestFinished(year(15, 16)), 14);
ok('a bye, with one side only, does not hold the week up',
  A.newestFinished({ ...year(15, 16, { matchupPeriodCount: 15 }), schedule: [...year(15, 16).schedule, { matchupPeriodId: 15, home: { teamId: 3 } }] }), 15);
ok('the final over: week 14', A.newestFinished(year(17, 17)), 14);
ok('and nothing past the final', A.newestFinished(year(18, 18)), 14);
ok('a four-team field ends the same way', A.newestFinished(year(18, 18, { playoffTeamCount: 4 })), 14);
ok('mid-season as before', A.newestFinished(year(6, 14)), 6);

/* ── the homepage card reopens ────────────────────────────────────────────── */
head('the homepage card is outstanding again each week');
const todo = grab('const HOME_TODO=');
ok('the poll card tests this week\'s key', /p\[cpKey\(\)\]/.test(todo), true);


/* ── a reopened ballot is reopened on the device too ─────────────────────────
   cpMyBallot mirrors a submitted ballot into localStorage. That mirror outlives
   what it mirrors: delete the server row so a manager can rank again and their
   own device still hands the card back the twelve they sent. Reopened on the
   server, unchanged on the screen — which is not reopened at all. */
const S = assemble(grab, [
  'const cpWeek=', 'const cpKeyFor=', 'const cpKey=',
  'function cpMyBallot(){', 'let _cpStaleChecked=false;', 'function cpDropStaleDraft(){',
], ['cpKey', 'cpMyBallot', 'cpDropStaleDraft', 'setRows', 'setLocal', 'getLocal', 'reset'],
  ['let _liveInfo={week:2};', 'const getSeason=()=>2026;',
   'let _me={k1:"ting"};', 'let _cpRows=null; let _cpBallot=null;',
   'const _teams=[1,2,3,4,5,6,7,8,9,10,11,12].map(i=>({id:i}));',
   'const store={};',
   'const lsKey=k=>"gfl:"+k;',
   'const localStorage={getItem:k=>(k in store?store[k]:null),' +
     'setItem:(k,v)=>{store[k]=String(v);}};',
   'const setRows=r=>{_cpRows=r;};',
   'const setLocal=b=>{_cpBallot=null;store[lsKey(cpKey())]=JSON.stringify(b);};',
   'const getLocal=()=>{try{return JSON.parse(store[lsKey(cpKey())]||"[]");}catch(e){return [];}};',
   'const reset=()=>{_cpStaleChecked=false;_cpBallot=null;};'].join(NL));

const FULL = [6, 4, 3, 9, 7, 10, 5, 1, 8, 11, 12, 2];   // the Tinglers' actual ballot

head('a full slate cached with nothing on the server is dropped');
S.setLocal(FULL);
S.setRows([{ id: 'ting' }]);                 // row present, no cp_2026_w2 on it
S.reset(); S.cpDropStaleDraft();
ok('the card opens blank', S.cpMyBallot(), []);
ok('and the device copy goes with it', S.getLocal(), []);

head('a ballot that IS still on the server is left alone');
S.setLocal(FULL);
S.setRows([{ id: 'ting', 'cp_2026_w2': JSON.stringify(FULL) }]);
S.reset(); S.cpDropStaleDraft();
ok('nothing is dropped', S.cpMyBallot(), FULL);

head('a part-finished draft is never touched');
S.setLocal([6, 4, 3]);
S.setRows([{ id: 'ting' }]);
S.reset(); S.cpDropStaleDraft();
ok('three of twelve survives', S.cpMyBallot(), [6, 4, 3]);

head('it runs once a page, not once a render');
/* on every render it would wipe a ballot the instant its twelfth team was
   placed, before submit could be pressed — voting would be impossible */
S.setLocal(FULL);
S.setRows([{ id: 'ting' }]);
S.reset();
S.cpDropStaleDraft();
ok('the first pass clears', S.cpMyBallot(), []);
S.setLocal(FULL);                            // they re-rank all twelve
S.cpDropStaleDraft(); S.cpDropStaleDraft(); S.cpDropStaleDraft();
ok('later passes leave the new one alone', S.cpMyBallot(), FULL);

head('and it waits until it actually knows');
S.setLocal(FULL);
S.setRows(null);                             // profiles not in yet
S.reset(); S.cpDropStaleDraft();
ok('no rows, no decision', S.cpMyBallot(), FULL);
S.setRows([{ id: 'ting' }]);
S.cpDropStaleDraft();
ok('and it still gets its one pass once they land', S.cpMyBallot(), []);

/* ── the current week has to REACH the Standings poll ────────────────────────
   pollLiveWeekEntry publishes the week everybody has voted in without waiting
   for Tuesday, and it reads the ballots out of _cpRows. Those land well after
   the page is built, so the section is drawn once while _cpRows is still null
   -- with the current week missing from the chart AND from the folds -- and
   only a repaint afterwards puts it there.

   That repaint was guarded on Standings being the open tab. It never is: the
   rows land while the homepage is up. So the poll was a week short for anyone
   whose session cache was cold, and correct on their second visit, which is
   exactly the shape of bug that survives being looked at.

   Four things assign _cpRows. cpRowsWarm is the session cache and runs before
   the first render, so it needs nothing. The other three land over the network
   afterwards and each has to repaint. Counted rather than named, so a fifth
   path added later fails here instead of quietly shipping the same hole. */
head('every path that lands the ballots repaints Standings');
ok('four things assign the rows',
  (SRC.match(/_cpRows\s*=\s*(rows|r|j\.rows)\b/g) || []).length, 4);
ok('one of them is the pre-render session cache',
  /function cpRowsWarm\(\)[\s\S]{0,400}?_cpRows\s*=\s*j\.rows/.test(SRC), true);
/* three for the ballots, one for the archive landing that always had one, and
   one for the moment voting closes at Sunday kickoff (cpLockWatch), when the
   week goes on the chart with nothing having landed at all */
ok('and there are five guarded repaints',
  (SRC.match(/document\.getElementById\('standings-poll'\)\) renderStandingsPoll\(\)/g) || []).length,
  5);
ok('none of them waits for the tab to be open',
  SRC.includes("if(_activeTab==='standings') try{ renderStandingsPoll(); }"), false);
/* those five, the one in renderStandings, and the declaration itself */
ok('and nothing else calls it unguarded',
  (SRC.match(/renderStandingsPoll\(\)/g) || []).length, 7);

console.log(NL + (fail ? 'FAILED  ' : 'ok  ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
