/* A WIPED WEEK GETS PUT BACK, AND THE RECORDER STAYS AWAKE.
 *
 * Week 14, December 2026. The win-probability curves on the homepage came up as
 * flat lines: the week's document held nothing before Sunday 8:45 PM, so every
 * curve opened on its pregame number and leapt straight to 100% or 0%.
 * Thursday night and the whole Sunday afternoon had been recorded -- by
 * browsers -- and then written over, because every writer replaces the whole
 * series and one of them held almost none of it.
 *
 * Three things now stand in the way of that:
 *
 *   NO BLIND WRITES   a browser that could not read the document saves nothing
 *                     (test-livefinal.mjs)
 *   PUT BACK          the poller folds everything it has seen, and a backup
 *                     copy, into the document before every write
 *   ALWAYS AWAKE      the poller hands its watch to a fresh run of itself, so it
 *                     no longer depends on GitHub delivering a cron on time
 *
 * Run: node scripts/test-livekeep.mjs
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
const { liveMergeRows } = assemble(grab, ['function liveMergeRows(dst,src){'], ['liveMergeRows']);

head('the week 14 wipe, replayed');
{
  /* [minute, a, b, p, left a, left b, old left a, old left b] -- the shape both
     recorders write. Thursday night, Sunday afternoon, then Sunday night. */
  const thu = [[29950000, 12.5, 8.1, 0.6, 90, 92, 90, 92], [29950005, 18.2, 8.1, 0.66, 85, 92, 85, 92]];
  const sun = [[29953000, 40.1, 35.0, 0.58, 60, 62, 60, 62], [29953005, 44.9, 35.0, 0.62, 58, 62, 58, 62]];
  const night = [[29953605, 81.92, 148.04, 0.01, 12.83, 7.44, 14.3, 8.89]];
  const kept = { 'a~b': [...thu, ...sun, ...night].map(r => r.slice()) };
  /* what the document said after the wipe: only the minutes from 8:45 PM on */
  const doc = { 'a~b': night.map(r => r.slice()) };
  const n = liveMergeRows(doc, kept);
  ok('every lost reading is put back', n, 4);
  ok('in time order', doc['a~b'].map(r => r[0]), [29950000, 29950005, 29953000, 29953005, 29953605]);
  ok('and nothing is put back twice', liveMergeRows(doc, kept), 0);
}

head('the document as read wins wherever it has a value');
{
  const doc = { k: [[10, 20, 30, 0.4, null, 5, 5, 5]] };
  const kept = { k: [[10, 20, 30, 0.9, 7, 6, 6, 6]] };
  liveMergeRows(doc, kept);
  ok('its probability is kept', doc.k[0][3], 0.4);
  ok('a field it left empty is filled', doc.k[0][4], 7);
  ok('its other fields are kept', doc.k[0].slice(5), [5, 5, 5]);
  const doc2 = { k: [[10, 20, 30]] };
  liveMergeRows(doc2, { k: [[10, 25, 31]] });
  ok('of two looks at one minute the higher score is the later one', doc2.k[0].slice(0, 3), [10, 25, 31]);
  const doc3 = { k: [[10, 25, 31]] };
  liveMergeRows(doc3, { k: [[10, 20, 30]] });
  ok('and an older, lower look never replaces it', doc3.k[0].slice(0, 3), [10, 25, 31]);
}

head('the edges');
{
  const doc = {};
  ok('a matchup only the kept copy has comes back whole', liveMergeRows(doc, { x: [[1, 2, 3], [6, 4, 5]] }), 2);
  ok('nothing kept, nothing changes', liveMergeRows(doc, {}), 0);
  ok('an empty or broken kept copy is ignored', liveMergeRows(doc, { y: [], z: null, w: ['bad'] }), 0);
  ok('and leaves no empty matchup behind', Object.keys(doc), ['x']);
  const src = { x: [[9, 1, 1]] };
  liveMergeRows(doc, src);
  doc.x[doc.x.length - 1][1] = 99;
  ok('the kept copy is copied, not shared', src.x[0][1], 1);
}

head('the poller');
{
  const POLL = fs.readFileSync(new URL('./poll-live.mjs', import.meta.url), 'utf8');
  ok('lifts the repair rather than restating it', POLL.includes("'function liveMergeRows(dst,src){',"), true);
  ok('puts lost readings back before it records anything',
    POLL.indexOf('const restored = await restore(key, series);') > POLL.indexOf("is sealed — nothing to record")
    && POLL.indexOf('const restored = await restore(key, series);') < POLL.indexOf('const onField = app.liveProTeams(state);'), true);
  ok('writes when it put something back, even with nothing new', POLL.includes('if (!changed && !restored) {'), true);
  ok('remembers what it wrote', POLL.includes('if (ok) await keep(key, series);'), true);
  ok('and what others wrote', POLL.includes("app.liveMergeRows(_held[key] || (_held[key] = {}), series);   // remember others' minutes too"), true);
  ok('reads the backup once a run, and again only if that read failed',
    POLL.includes('if (bak != null) { app.liveMergeRows(held, bak); _backupRead[key] = true; }'), true);
  ok('keeps the backup out of every page\'s way', POLL.includes('const BACKUP = k => `${k}-backup`;'), true);
  ok('a chained watch does not stand down in the quiet', POLL.includes('if (!CHAIN && quiet >= grace) {'), true);
  ok('it hands on while the regular season is on', POLL.includes('const go = type == null || type === 2;'), true);
  ok('and says so in a file the workflow reads', POLL.includes("fs.writeFileSync(CHAIN_FILE, go ? '1' : '0');"), true);
}

head('the workflow');
{
  const WF = fs.readFileSync(new URL('../.github/workflows/poll-live.yml', import.meta.url), 'utf8');
  ok('may start a run of itself', /permissions:\s*\n\s*contents: read\s*\n\s*actions: write/.test(WF), true);
  ok('every scheduled run is a link in the chain',
    WF.includes("CHAIN: ${{ (github.event_name == 'schedule' || github.event.inputs.chain == 'true') && '1' || '' }}"), true);
  ok('it hands on only when the watch said to',
    WF.includes('if [ "$(cat .chain-next 2>/dev/null)" != "1" ]; then'), true);
  ok('with a full watch, still chained',
    WF.includes('gh workflow run poll-live.yml --ref "${GITHUB_REF_NAME}" -f loop=18000 -f chain=true'), true);
  ok('it looks even after a failed watch (which leaves no go-ahead, so it stops)',
    WF.includes("if: ${{ always() && (github.event_name == 'schedule' || github.event.inputs.chain == 'true') }}"), true);
  ok('one run at a time', /concurrency:\s*\n\s*group: poll-live\s*\n\s*cancel-in-progress: false/.test(WF), true);
  const m = WF.match(/timeout-minutes:\s*(\d+)/);
  ok('the job outlasts its five hour watch', !!m && Number(m[1]) > 300 + 10, true);
}

console.log(NL + (fail ? 'FAILED  ' : 'ok  ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
