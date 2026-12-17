/* LINEUP IQ'S 2026 RULES, AND C4 IN THE COACHING METRIC.
 *
 *   AVAILABLE   projected above 0 that week -- projected 0 is out -- and not on IR
 *   A CALL      a starting spot a bench player could have filled; no bench
 *               option, no call
 *   NOBODY      out, on a bye (projected 0) or empty: always a wrong call, bench
 *   THERE       or no bench, charged in full, nothing allowed for it
 *   NOT HIS     hurt after lineups locked, ruled out too late to swap, or left
 *   FAULT       open on a won matchup: not a call at all
 *   A TIE       always a right call: the best lineup prefers the man started
 *   WEEKS       finished only
 *   C4          (usual - cost) / 10, each miss once: its points x the chance the
 *               projections gave the bench man, against what the league loses on
 *               calls that close
 *
 * Run: node scripts/test-c4.mjs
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
const r3 = v => Math.round(v * 1000) / 1000;

/* ── the server's week ── */
const S = assemble(lifter(new URL('../api/espn.js', import.meta.url)), ['function liqWeek(', 'function liqCurve(', 'const LIQ_LATE ='], ['liqWeek', 'liqCurve', 'LIQ_LATE']);
const W = 3;
let id = 0;
const e = (pos, slot, pts, proj, x = {}) => ({ playerId: ++id, lineupSlotId: slot, playerPoolEntry: { player: { defaultPositionId: pos, proTeamId: x.pro,
  stats: [...(pts == null ? [] : [{ statSourceId: 0, scoringPeriodId: W, appliedTotal: pts, ...(x.gp == null ? {} : { stats: x.gp ? { 210: 1 } : {} }) }]), { statSourceId: 1, scoringPeriodId: W, appliedTotal: proj }] } } });
const QB = 1, RB = 2, WR = 3, TE = 4, K = 5, DST = 16, BN = 20, IR = 21;
const LEAGUE = [0, 2, 2, 4, 4, 6, 23, 16, 17];

head('a full week');
/* starters: QB 20, RB 10 and 8, WR 12 and 9, TE 6, FLEX WR 7, D/ST 5, K 8 = 85.
   bench: RB 10 (a tie with the starter), WR 15, an RB projected 0, a WR on IR.
   best: QB 20, RB 10 + 10, WR 15 + 12, TE 6, FLEX 9, D/ST 5, K 8 = 95. */
const full = [e(QB, 0, 20, 18), e(RB, 2, 10, 9), e(RB, 2, 8, 9), e(WR, 4, 12, 9), e(WR, 4, 9, 9), e(TE, 6, 6, 6), e(WR, 23, 7, 8),
  e(DST, 16, 5, 6), e(K, 17, 8, 8), e(RB, BN, 10, 9), e(WR, BN, 15, 10), e(RB, BN, 0, 0), e(WR, IR, 20, 12)];
const F = S.liqWeek(full, W, LEAGUE);
ok('best lineup 95, the one set 85, 10 left on the bench', [F.opt, F.act, F.missed], [95, 85, 10]);
ok('five calls -- QB, TE, D/ST and K had nobody behind them -- three right', [F.decisions, F.correct], [5, 3]);
ok('each call carries how close its best bench option was projected, and whether it was right', F.gaps.length, 5);
ok('and the week what starting the projections would have left on the bench', typeof F.projMissed, 'number');

head('the rules one at a time');
ok('a tie goes to the man started: a right call', S.liqWeek([e(RB, 2, 10, 9), e(RB, BN, 10, 9)], W, [2]), { decisions: 1, correct: 1, opt: 10, act: 10, missed: 0, projMissed: 0, gaps: [[0, 1, 0]], gone: [], two: [] });
ok('no bench option at the spot: not a call at all', S.liqWeek([e(RB, 2, 10, 9), e(RB, 2, 8, 9), e(WR, BN, 30, 9)], W, [2, 2]).decisions, 0);
ok('a man projected 0 on the bench is not an option', S.liqWeek([e(DST, 16, 5, 6), e(DST, BN, 0, 0)], W, [16]).decisions, 0);
ok('starting a man projected 0 is a wrong call, kept apart from the close ones: the bench man is what it cost',
  S.liqWeek([e(DST, 16, 0, 0), e(DST, BN, 4, 6)], W, [16]), { decisions: 1, correct: 0, opt: 4, act: 0, missed: 4, projMissed: 0, gaps: [], gone: [[W, [DST], 4]], two: [] });
ok('and with nobody on the bench it is still one: somebody could have been picked up',
  S.liqWeek([e(RB, 2, 0, 0), e(WR, BN, 9, 9)], W, [2]), { decisions: 1, correct: 0, opt: 0, act: 0, missed: 0, projMissed: 0, gaps: [], gone: [[W, [RB], null]], two: [] });
ok('a man on IR is not an option, whatever he scored', S.liqWeek([e(WR, 4, 9, 9), e(WR, IR, 25, 12)], W, [4]).decisions, 0);
ok('an empty spot with a bench option: a wrong call, and its points are missed',
  S.liqWeek([e(QB, 0, 20, 18), e(K, BN, 9, 7)], W, [0, 17]), { decisions: 1, correct: 0, opt: 29, act: 20, missed: 9, projMissed: 0, gaps: [], gone: [[W, [K], 9]], two: [] });
ok('and with none', S.liqWeek([e(QB, 0, 20, 18)], W, [0, 17]).gone, [[W, [K], null]]);

head('what a miss costs');
const half = { chance: () => 0.5 };
ok('its points times the chance the bench man had', S.liqWeek([e(RB, 2, 10, 10), e(RB, BN, 25, 10)], W, [2], false, half).gaps, [[0, 0, 7.5]]);
ok('and the chance is asked of his projection and the starter\'s', (() => { const a = []; S.liqWeek([e(RB, 2, 10, 11), e(RB, BN, 25, 7)], W, [2], false, { chance: (x, y) => { a.push(x, y); return 1; } }); return a; })(), [7, 11]);
/* TE 3 at TE, TE 8 at FLEX, bench WR 12: the fix is the 8 to TE and the 12 to FLEX */
const tw = S.liqWeek([e(TE, 6, 3, 9), e(TE, 23, 8, 8), e(WR, BN, 12, 7)], W, [6, 23], true, half);
ok('a miss that takes two moves to fix costs, but is not a call of its own', [tw.decisions, tw.correct, tw.missed, tw.two, tw.calls.filter(c => c.two).length], [1, 1, 9, [4.5], 1]);
ok('every missed point is in exactly one place', +(F.gaps.reduce((a, g) => a + g[2], 0) * 2 + F.two.reduce((a, c) => a + c, 0) * 2).toFixed(2), F.missed);
const PAIRS = [{ week: W, data: { teams: [{ roster: { entries: [e(RB, 2, 20, 15), e(RB, 2, 12, 10), e(RB, BN, 11, 12), e(WR, 4, 3, 9), e(WR, 4, 0, 0)] } }] } }];
ok('the curve: the higher projected won 2 of 3, so it leans his way', S.liqCurve(PAIRS) > 0, true);
ok('no pairs, no lean: every call a coin flip', S.liqCurve([{ week: W, data: { teams: [] } }]), 0);

head('not his fault, so not a call');
const hurt = S.liqWeek([e(WR, 4, 0, 10.8, { gp: false }), e(WR, BN, 11.2, 4.8, { gp: true })], W, [4], true, half);
ok('projected, then never took the field: nothing counted, nothing missed', [hurt.decisions, hurt.missed, hurt.gaps, hurt.gone, hurt.calls[0].ex], [0, 0, [], [], 'hurt']);
ok('played and scored nothing: that one counts', S.liqWeek([e(WR, 4, 0, 10.8, { gp: true }), e(WR, BN, 11.2, 4.8, { gp: true })], W, [4], false, half).gaps.length, 1);
id = 900;
ok('ruled out too late to swap, by the hand-checked list', S.liqWeek([e(WR, 4, 0, 0), e(WR, BN, 6.6, 10.8)], W, [4], true, { ...half, late: [901] }).calls[0].ex, 'late');
ok('2026 week 5 is the only one on it', S.LIQ_LATE, { 2026: { 5: [3915416] } });
/* his QB early, the bench TE's game last; the other side all done */
const SUN = 1000, MON = 2000, kick = { 1: SUN, 2: MON };
const pulled = (me, opp) => S.liqWeek([e(QB, 0, me, 18, { pro: 1 }), e(TE, BN, 5.8, 8.6, { pro: 2 })], W, [0, 6], true, { ...half, kick, opp });
ok('ahead with the other side finished before the last man kicked off: leaving it empty was right',
  [pulled(132.48, [{ pro: 1, pts: 132.38 }]).decisions, pulled(132.48, [{ pro: 1, pts: 132.38 }]).missed, pulled(132.48, [{ pro: 1, pts: 132.38 }]).calls.find(c => c.ex).ex], [0, 0, 'won']);
ok('behind: charged', pulled(45.9, [{ pro: 1, pts: 77 }]).gone, [[W, [TE], 5.8]]);
ok('ahead, but the other side had a man left: charged', pulled(100, [{ pro: 1, pts: 60 }, { pro: 2, pts: 0 }]).gone, [[W, [TE], 5.8]]);
ok('nobody on the bench to hold back: charged, whatever the score', S.liqWeek([e(QB, 0, 132, 18, { pro: 1 })], W, [0, 6], false, { ...half, kick, opp: [{ pro: 1, pts: 1 }] }).gone, [[W, [TE], null]]);

head('finished weeks only, 2026 on');
const API = fs.readFileSync(new URL('../api/espn.js', import.meta.url), 'utf8');
ok('the last week read is the one before ESPN\'s current week', /const lastWeek = rules26 \? Math\.min\(regEnd, current - 1\) : regEnd;/.test(API), true);
ok('2026 on uses the new week; before it, the old rules', /const rules26 = Number\(season\) >= 2026;/.test(API) && /if \(rules26\) \{\s+const r = liqWeek\(entries, wr\.week, template, callsTeam === team\.id, liqOpts\(wr, team\)\);/.test(API), true);

head('one team\'s calls, for the Lineup IQ card');
ok('the week everyone loads carries no calls', 'calls' in F, false);
id = 0;
const FC = S.liqWeek(full.map(x => ({ ...x })), W, LEAGUE, true);
ok('asked for, the same week numbers and every call', [FC.decisions, FC.correct, FC.missed, FC.calls.length], [F.decisions, F.correct, F.missed, 5]);
const pidOf = i => full[i].playerId;
/* RB 10 right (ties the bench RB 10), RB 8 wrong (the bench RB 10 instead), WR 12 and
   WR 9 right (the best lineup has WR 9 at FLEX), FLEX WR 7 wrong (the bench WR 15 instead) */
const wrongs = FC.calls.filter(c => !c.ok);
ok('the two wrong calls: RB 8 for the bench RB 10, FLEX WR 7 for the bench WR 15',
  wrongs.map(c => [c.sl, c.s[1], c.b[1]]), [[2, 8, 10], [23, 7, 15]]);
ok('each wrong call names the bench man the best lineup started', wrongs.every(c => [pidOf(9), pidOf(10)].includes(c.b[0])), true);
ok('a call is [pid, pts, proj] for the starter and the bench option', FC.calls.every(c => c.s.length === 3 && c.b.length === 3), true);
/* WR 3.8 and WR 5.7 started, TE 11.5 at FLEX; the bench WR 20.7 and WR 2.0.
   The best lineup starts the 20.7 at WR for the 3.8, so the 5.7 and the TE were
   right -- and the man they kept out is the 2.0, not the 20.7 who started too */
const dl = S.liqWeek([e(WR, 4, 3.8, 9), e(WR, 4, 5.7, 8), e(TE, 23, 11.5, 9), e(WR, BN, 20.7, 10), e(WR, BN, 2, 5)], W, [4, 4, 23], true);
ok('a right call is set against the bench man who rightly sat, not one the best lineup started elsewhere',
  dl.calls.map(c => [c.s[1], c.ok, c.b[1]]), [[3.8, 0, 20.7], [5.7, 1, 2], [11.5, 1, 2]]);
ok('an empty spot is a wrong call with nobody started',
  S.liqWeek([e(QB, 0, 20, 18), e(K, BN, 9, 7)], W, [0, 17], true).calls, [{ sl: 17, s: null, b: [id, 9, 7], ok: 0, g: null, gone: [K] }]);
ok('each call carries the same difficulty and cost the week\'s gaps do', FC.calls.map(c => [c.g, c.c]), F.gaps.map(g => [g[0], g[2]]));
ok('kickoffs that would not load are not kept for an hour', API.includes("if (liqShort) res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=60');"), true);
/* his week against ESPN's: TE 2.4 (proj 7.2) over TE 12.3 (7.5), WR 7.9 (10.6) over RB 6.1 (11.5) */
const gw = S.liqWeek([e(RB, 2, 20, 15), e(TE, 6, 2.4, 7.2), e(WR, 23, 7.9, 10.6), e(TE, BN, 12.3, 7.5), e(RB, BN, 6.1, 11.5)], W, [2, 6, 23], true);
ok('the week\'s gain, man for man: same position first, the rest across the flex, biggest swing first',
  gw.sw.map(x => [x[0], x[1][1], x[2][1]]), [[6, 2.4, 12.3], [23, 7.9, 6.1]]);
ok('the swaps add up to the gain', +gw.sw.reduce((a, x) => a + x[1][1] - x[2][1], 0).toFixed(1), +(gw.projMissed - gw.missed).toFixed(1));
ok('ESPN\'s own lineup is no swaps at all', S.liqWeek([e(RB, 2, 3, 12), e(RB, BN, 30, 9)], W, [2], true).sw, []);
ok('an empty spot: nobody beside the man ESPN would have started', S.liqWeek([e(QB, 0, 20, 18), e(K, BN, 9, 7)], W, [0, 17], true).sw, [[17, null, [id, 9, 7]]]);
const es = S.liqWeek([e(RB, 2, 20, 15), e(WR, 23, 18.8, 7), e(TE, BN, 5.8, 8.6), e(RB, BN, 7.9, 12)], W, [2, 6, 23], true);
ok('and it keeps its own spot, whoever else was swapped', es.sw.map(x => [x[0], x[1] && x[1][1], x[2] && x[2][1]]), [[23, 18.8, 7.9], [6, null, 5.8]]);
ok('the week everyone loads carries no swaps', 'sw' in F, false);
ok('the server answers ?calls=<team> with that team\'s weeks and names only',
  API.includes("const callsTeam = rules26 && req.query.calls ? Number(req.query.calls) : null;")
  && API.includes('return res.status(200).json({ season, team: callsTeam, weeks: callWeeks, names: callNames });'), true);
ok('the lineup is the league\'s own', /rosterSettings\?\.lineupSlotCounts/.test(API), true);

/* ── C4 in the metric ── */
const grab = lifter(new URL('../public/app.js', import.meta.url));
const M = assemble(grab, [
  'function nflWeekKickoffMs(season,w){', 'const nflSeasonOfMs=', 'const C3_SHARE_FROM=',
  'const C4_FROM=', 'function liqFor(season){', 'const liqGonePts=', 'const liqMissed=', 'function c4Score(', 'let _liq=',
  'const C3_REPL_FROM=', 'const C3_POS=', 'let _c3Lines=', 'function c3LinesFor(season){', 'function c3Score(', 'function c3ScoreRepl(',
  'const FAAB_VALUE_FROM=', 'function faabRateFrom(pool){', 'function c2ScoreFaab(', 'const C2_TRADES_FROM=', 'function c2Txns(season,transactions){',
  'const C2_WEIGHT_FROM=', 'function c2WeighTrades(season,teams,c2,detail){', 'async function computeCoaching(teams, transactions, weeklyData, season){',
], ['computeCoaching', 'setLiq', 'setLines', 'liqMissed'], 'const TOTAL_WEEKS=17;' + NL + 'const setLiq=(s,d)=>{ _liq[s]=d; }; const setLines=(s,w)=>{ _c3Lines[s]={weeks:w}; };');
const TEAMS = [1, 2, 3].map(i => ({ id: i, pf: 100 }));
/* ten calls each, all equally close. 100 points of cost in the league, so 3.33 a call is usual:
   team 1 cost 13.33, team 2 33.33, team 3 53.33 -> +2, 0, -2 */
const ten = cost => Array.from({ length: 10 }, (_, i) => [-1, i ? 1 : 0, i ? 0 : cost]);
const T3 = (a, b, c) => ({ 1: { decisions: 10, correct: 9, missed: 20, projMissed: 0, gaps: ten(a), gone: [], two: [] }, 2: { decisions: 10, correct: 9, missed: 40, projMissed: 0, gaps: ten(b), gone: [], two: [] }, 3: { decisions: 10, correct: 9, missed: 60, projMissed: 0, gaps: ten(c), gone: [], two: [] } });
M.setLiq('2026', T3(40 / 3, 100 / 3, 160 / 3));
const B = (await M.computeCoaching(TEAMS, [], {}, 2026)).breakdown;

head('C4: usual minus cost, each miss once');
ok('the league\'s usual is its own average cost, so 33.33 a team', [1, 2, 3].map(i => r3(B[i].detail.c4Detail.usual)), [33.333, 33.333, 33.333]);
ok('20 under it is +2, on it 0, 20 over -2', [r3(B[1].c4), r3(B[2].c4), r3(B[3].c4)], [2, 0, -2]);
ok('the same calls right, and the points decide it: a miss is not charged for being a miss as well', [B[1].detail.c4Detail.calls, B[1].detail.c4Detail.pts], [undefined, undefined]);
ok('and C4 is in the sum the final is standardised from', [r3(B[1].raw), r3(B[3].raw)], [0.919, -0.919]);

head('2026: each part standardised, then weighed -- C1 at half, C4 at three quarters');
/* C4 2, 0, -2: its own z-score is +-1.2247, at 3/4 weight +-0.919. C1 to C3 have no spread here: 0 */
ok('the weights', B[1].weights, { c1: 0.5, c2: 1, c3: 1, c4: 0.75 });
ok('a part with no spread adds nothing; C4 adds three quarters of its standing', [B[1].w.c1, B[1].w.c2, B[1].w.c3, r3(B[1].w.c4)], [0, 0, 0, 0.919]);
const PF = [1, 2, 3].map(i => ({ id: i, pf: [130, 100, 70][i - 1] }));
const P = (await M.computeCoaching(PF, [], {}, 2026)).breakdown;
ok('C1 and C4 the same shape: C4 adds one and a half times what C1 does', [r3(P[1].w.c1), r3(P[1].w.c4), r3(P[1].w.c4 / P[1].w.c1)], [0.612, 0.919, 1.5]);
ok('the final is the weighted sum, standardised', [r3(P[1].final), r3(P[2].final), r3(P[3].final)], [1.225, 0, -1.225]);
const P25 = (await M.computeCoaching(PF, [], {}, 2025)).breakdown;
ok('2025 keeps the plain sum and carries no weights', [r3(P25[1].raw), P25[1].w], [3, undefined]);

head('how close a call was');
/* projections: starter 10, bench 9 -> 1 below; starter 10, bench 12 -> 2 above */
const g1 = S.liqWeek([e(RB, 2, 10, 10), e(RB, BN, 4, 9)], W, [2]);
ok('a call\'s difficulty is the best bench projection minus the starter\'s', g1.gaps, [[-1, 1, 0]]);
const g2 = S.liqWeek([e(RB, 2, 10, 10), e(RB, BN, 15, 12), e(RB, BN, 2, 3)], W, [2]);
ok('the best bench option is the highest PROJECTED one, and starting it would have missed nothing', [g2.gaps, g2.projMissed, g2.missed], [[[2, 0, 2.5]], 0, 5]);
/* five groups by how far apart the two were projected: ten calls each at 9, 7, 5, 3 and 1 apart */
const at = (gap, n, cost) => Array.from({ length: n }, () => [gap, cost ? 0 : 1, cost]);
const five = c => [...at(-9, 2, 0), ...at(-7, 2, 0), ...at(5, 2, 0), ...at(-3, 2, 0), ...at(1, 2, c)];
M.setLiq('2026', { 1: { decisions: 12, correct: 8, missed: 12, projMissed: 0, gaps: [...five(6), [1, 1, 0], [1, 1, 0]], gone: [], two: [] }, 2: { decisions: 10, correct: 8, missed: 12, projMissed: 0, gaps: five(6), gone: [], two: [] },
  3: { decisions: 10, correct: 10, missed: 0, projMissed: 0, gaps: five(0), gone: [], two: [] } });
const X = (await M.computeCoaching(TEAMS, [], {}, 2026)).breakdown;
ok('a close call is allowed what close calls cost the league, an easy one nothing, whichever man was favoured', X[1].detail.c4League.groups.usual.map(r3), [0, 0, 0, 0, 3]);
ok('same misses, two more close calls got right: 6 more allowed', [r3(X[1].detail.c4Detail.usual), r3(X[2].detail.c4Detail.usual), r3(X[1].c4 - X[2].c4)], [12, 6, 0.6]);
ok('with nobody out, the league sums to zero', r3(X[1].c4 + X[2].c4 + X[3].c4), 0);
/* a miss that took two moves has no call of its own: its cost is spread over the calls */
const T4 = T3(10, 20, 30); T4[1].two = [12]; M.setLiq('2026', T4);
const Y = (await M.computeCoaching(TEAMS, [], {}, 2026)).breakdown;
ok('a two-move miss is charged to him and allowed for across the league', [r3(Y[1].detail.c4Detail.cost), r3(Y[2].detail.c4Detail.usual), r3(Y[1].c4 + Y[2].c4 + Y[3].c4)], [22, 24, 0]);

head('a spot nobody could score in');
M.setLines('2026', { 7: { QB: 13.9, RB: 13.2, WR: 7.8, TE: 9.5, K: 8, DST: 3 } });
const T5 = T3(20, 20, 20); Object.assign(T5[1], { decisions: 13, gone: [[7, [RB], 19.4], [7, [RB], null], [7, [DST], -1]] }); M.setLiq('2026', T5);
const Z = (await M.computeCoaching(TEAMS, [], {}, 2026)).breakdown;
ok('charged in full: the better of the bench man and the replacement line (19.4, 13.2 and 3)', [r3(Z[1].detail.c4Detail.out), r3(Z[1].detail.c4Detail.cost)], [35.6, 55.6]);
ok('nothing is allowed for it, his or anybody\'s', [1, 2, 3].map(i => r3(Z[i].detail.c4Detail.usual)), [20, 20, 20]);
ok('C4 is down by exactly that', [r3(Z[1].c4), r3(Z[2].c4)], [-3.56, 0]);
ok('and the page\'s missed points carry the line where he had nobody', r3(M.liqMissed({ missed: 20, gone: T5[1].gone }, { 7: { RB: 13.2, DST: 3 } })), 37.2);
ok('a flex left empty with no bench: the best of the three lines', r3(M.liqMissed({ missed: 0, gone: [[7, [RB, WR, TE], null]] }, { 7: { RB: 13.2, WR: 7.8, TE: 9.5 } })), 13.2);

head('without it');
M.setLiq('2025', { 1: { decisions: 10, correct: 9, missed: 10 }, 2: { decisions: 10, correct: 5, missed: 50 } });
ok('a season before 2026 shows the missed points it always did', M.liqMissed({ missed: 10 }, null), 10);
const O = (await M.computeCoaching(TEAMS, [], {}, 2025)).breakdown;
ok('2025 has no C4 and its score is what it was', [O[1].c4, O[1].detail.c4League], [0, undefined]);
M.setLiq('2026', {});
const E = (await M.computeCoaching(TEAMS, [], {}, 2026)).breakdown;
ok('no Lineup IQ loaded: C4 is 0, nothing invented', [E[1].c4, E[3].c4], [0, 0]);

head('the page');
const APP = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
ok('Lineup IQ reads the new rules\' numbers, with each miss\'s cost (v=5), and so does the archive', APP.includes('type=lineupiq&seasonId=${season}&v=5`') && fs.readFileSync(new URL('./archive-season.mjs', import.meta.url), 'utf8').includes('type=lineupiq&v=5'), true);
ok('boot waits for Lineup IQ before scoring', APP.includes('loadLineupIQ(String(season)).catch(()=>null):null]);'), true);
ok('the score breakdown shows C4, the Lineup IQ list carries it',
  APP.includes('>C4</span><span style="color:var(--text2);flex:1">Lineup IQ</span>') && APP.includes('class="right liq-c4v"'), true);

ok('2026 rows read as abbreviations, every number on the league\'s A+-to-F scale (fewer missed points the good end)',
  APP.includes('sbTeamAb(_ownerMap[t.id],t.name)') && APP.includes('grade(missVals,r.miss,false)')
  && APP.includes('grade(c4Vals,c4Of(r.t),true)') && APP.includes('c4lg?grade(pctVals,r.pct,true):liqColor(r.pct)'), true);

ok('2026 on, the list is followed by a team dropdown and that team\'s calls, read on demand',
  APP.includes("Number(season)>=C4_FROM?liqCallsHTML(season,c4lg):''") && APP.includes('c4c((us-co)/10)') && APP.includes('type=lineupiq&seasonId=${season}&v=5&calls=${team}')
  && APP.includes('<select id="liq-team-select" onchange="_liqTeam=this.value;renderLineupIQ()">'), true);

ok('a week opens onto its calls and what each cost, then its gain, which says it is not in C4; an empty spot is never a gain',
  APP.includes('${iqHead(r,n)}${callRows(w)}${gainRows(w)}') && APP.includes('<i>not in C4</i>') && APP.includes('Math.min(0,-(e?e[1]:0))') && APP.includes('Same lineup as ESPN'), true);

console.log(NL + (fail ? 'FAILED  ' : 'ok  ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
