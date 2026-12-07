/* PLAYER DATA: WHEN A WEEK COUNTS -- tenureAvailable in api/espn.js (12-07).
 *
 * A roster week counts toward a player's tenure (roster weeks, starts) only
 * once his game has kicked off and never from the IR slot. From 2026 on, a
 * player projected 0 that week was out -- the rule Lineup IQ already used.
 * Tenure used to count any week with a stat line, and ESPN gives a player who
 * sat out an empty one: 113 of this season's roster weeks were counted that
 * way, and not one of those players scored. A player who plays and records
 * nothing still counts, because he was projected above 0.
 *
 * Seasons before 2026 keep the old rule, so their numbers never move.
 *
 * Run: node scripts/test-tenure-rule.mjs
 */
import fs from 'fs';
import { lifter, assemble } from './lib/lift.mjs';

const S = assemble(lifter(new URL('../api/espn.js', import.meta.url)),
  ['const TENURE_OUT_STATUSES =', 'function tenureAvailable('],
  ['tenureAvailable']);

let pass = 0, fail = 0;
const ok = (name, got, want) => {
  if (got === want) { pass++; return; }
  fail++; console.log('  FAIL  ' + name + '\n          got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want));
};
const head = t => console.log('\n' + t);

const W = 9;
const row = (src, pts, per = W) => ({ statSourceId: src, statSplitTypeId: 1, scoringPeriodId: per, appliedTotal: pts, stats: {} });
const entry = ({ act, proj, slot = 2, entryStatus = 'NORMAL', status = 'ACTIVE', other = true }) => ({
  playerId: 1, lineupSlotId: slot, injuryStatus: entryStatus,
  playerPoolEntry: { player: { injuryStatus: status, stats: [
    ...(other ? [row(0, 30, W - 1), row(1, 15, W - 1)] : []),   // last week: played and projected
    ...(act === undefined ? [] : [row(0, act)]),
    ...(proj === undefined ? [] : [row(1, proj)]),
  ] } },
});
const at = (e, rules26) => S.tenureAvailable(e, W, rules26);

head('2026 on: projected 0 = out');
ok('played and scored', at(entry({ act: 18.4, proj: 14.2 }), true), true);
ok('played and recorded nothing still counts', at(entry({ act: 0, proj: 9.1 }), true), true);
ok('projected 0 is out, even with a stat line', at(entry({ act: 0, proj: 0 }), true), false);
ok('no projection that week is out', at(entry({ act: 0 }), true), false);
ok('game not kicked off yet: not counted', at(entry({ proj: 12 }), true), false);
ok('bye: no lines at all', at(entry({}), true), false);
ok('IR slot never counts', at(entry({ act: 6, proj: 8, slot: 21 }), true), false);
ok('bench counts as a roster week', at(entry({ act: 3, proj: 7, slot: 20 }), true), true);
ok("today's injury status is ignored (OUT now, played then)", at(entry({ act: 12, proj: 11, status: 'OUT', entryStatus: 'OUT' }), true), true);
ok("another week's projection is not this week's", at(entry({ act: 0, proj: undefined, other: true }), true), false);
ok('a projection given as text still reads', at(entry({ act: 4, proj: '6.5' }), true), true);

head('before 2026: the old rule, unchanged');
ok('empty stat line still counts', at(entry({ act: 0, proj: 0 }), false), true);
ok('no projection still counts', at(entry({ act: 0 }), false), true);
ok('not kicked off: not counted', at(entry({ proj: 12 }), false), false);
ok('IR slot never counts', at(entry({ act: 6, proj: 8, slot: 21 }), false), false);
ok('an OUT status on the entry is out', at(entry({ act: 0, proj: 0, entryStatus: 'OUT' }), false), false);
ok('NORMAL on the entry wins over the player status, as before', at(entry({ act: 0, proj: 0, status: 'OUT' }), false), true);
ok('no player record at all: no throw, not counted', (() => { try { return S.tenureAvailable({ lineupSlotId: 2 }, W, true); } catch { return 'threw'; } })(), false);

head('the tenure view uses it');
const API = fs.readFileSync(new URL('../api/espn.js', import.meta.url), 'utf8').split(String.fromCharCode(13)).join('');
const block = API.slice(API.indexOf("if (type === 'seasontenure')"), API.indexOf("if (type === 'topscorers')"));
ok('availability comes from tenureAvailable, 2026 rules from 2026', /const available = tenureAvailable\(e, wr\.week, Number\(season\) >= 2026\);/.test(block), true);
ok('the view reads no injury status itself', /injuryStatus/.test(block), false);
ok('points still add up every week, available or not', /rec\.p \+= pts;/.test(block), true);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
