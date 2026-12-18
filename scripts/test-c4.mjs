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
 *   CLOSE       judged by position: the gap on that spot's own odds curve (a
 *               defense 1.3 behind has a quarterback 4 behind's odds)
 *   THE LINE    a starter favoured past the boldest start anyone made against
 *               the projections, on his spot's odds, is not a call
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
const S = assemble(lifter(new URL('../api/espn.js', import.meta.url)), ['function liqWeek(', 'function liqCurve(', 'function liqCurves(', 'function liqLine(', 'const LIQ_LATE ='], ['liqWeek', 'liqCurve', 'liqCurves', 'liqLine', 'LIQ_LATE']);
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
ok('one call per bench man who could have played -- the RB 10 and the WR 15 -- and the best lineup started both', [F.decisions, F.correct], [2, 0]);
ok('each call carries how close he was projected to the starter he is graded against, and whether it was right', F.gaps.length, 2);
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
ok('a miss that takes two moves to fix is the bench man\'s call, against the man the best lineup drops', [tw.decisions, tw.correct, tw.missed, tw.two, tw.gaps, tw.calls.map(c => [c.sl, c.s[1], c.b[1], c.mv])], [1, 0, 9, [], [[-2, 0, 4.5]], [[6, 3, 12, 1]]]);
ok('a two-move fix reads as two swaps: the FLEX TE over to TE, the WR in at FLEX', tw.lineup.map(l => [l[0], l[1][1], l[2][1]]), [[6, 3, 8], [23, 8, 12]]);
ok('every missed point is in exactly one place', +(F.gaps.reduce((a, g) => a + g[2], 0) * 2 + F.two.reduce((a, c) => a + c, 0) * 2).toFixed(2), F.missed);
const PAIRS = [{ week: W, data: { teams: [{ roster: { entries: [e(RB, 2, 20, 15), e(RB, 2, 12, 10), e(RB, BN, 11, 12), e(WR, 4, 3, 9), e(WR, 4, 0, 0)] } }] } }];
ok('the curve: the higher projected won 2 of 3, so it leans his way', S.liqCurve(PAIRS) > 0, true);
ok('no pairs, no lean: every call a coin flip', S.liqCurve([{ week: W, data: { teams: [] } }]), 0);

head('who sits is the decision (user 12-18)');
/* four backs for RB, RB and FLEX, as one team had in week 14: 18/14.4, 16.8/6.4 and 17/24.8 started,
   17.2/12.1 sat. The best lineup starts him for the 16.8: one call, a miss, against that man alone */
id = 0;
const four = S.liqWeek([e(RB, 2, 14.4, 18), e(RB, 2, 6.4, 16.8), e(RB, 23, 24.8, 17), e(RB, BN, 12.1, 17.2)], W, [2, 2, 23], true, { chance: () => 0.5, curves: { 2: 0.17, 23: 0.16 } });
ok('four backs, three spots: one call, not three', [four.decisions, four.correct, four.calls.length], [1, 0, 1]);
ok('graded against the man the best lineup drops for him, and it costs what they scored apart x his chance', [four.calls[0].s[1], four.calls[0].b[1], four.calls[0].c, four.missed], [6.4, 12.1, 2.85, 5.7]);
ok('the perfect lineup keeps each man at his own spot and puts him in for the man it drops', four.lineup.map(l => [l[0], l[1][1], l[2][1]]), [[2, 14.4, 14.4], [2, 6.4, 12.1], [23, 24.8, 24.8]]);
/* a right call is closest on each spot's own odds: a WR projected 5 is 2 behind the WR and 1 behind the FLEX,
   but the FLEX odds are steeper */
id = 0;
const near = cv => S.liqWeek([e(WR, 4, 9, 7), e(WR, 23, 9, 6), e(WR, BN, 3, 5)], W, [4, 23], true, cv ? { curves: { 4: 0.1, 23: 0.5 } } : {}).calls[0].sl;
ok('on points alone he is closest to the FLEX; on each spot\'s odds, the WR', [near(false), near(true)], [23, 4]);
/* a bench man whose spot was not the manager's fault is not counted again as a call of his own */
id = 900;
const hx = S.liqWeek([e(WR, 4, 0, 10.8, { gp: false }), e(WR, 4, 7, 9, { gp: true }), e(WR, BN, 11.2, 4.8, { gp: true })], W, [4, 4], true, half);
ok('excused: the bench man paired with it is no call of his own', [hx.decisions, hx.calls.map(c => c.ex || c.ok)], [0, ['hurt']]);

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
ok('the week everyone loads carries no calls and no lineup', ['calls' in F, 'lineup' in F], [false, false]);
id = 0;
const FC = S.liqWeek(full.map(x => ({ ...x })), W, LEAGUE, true);
ok('asked for, the same week numbers and every call', [FC.decisions, FC.correct, FC.missed, FC.calls.length], [F.decisions, F.correct, F.missed, 2]);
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
ok('a right call is set against the starter he came closest to replacing',
  dl.calls.map(c => [c.s[1], c.ok, c.b[1]]), [[3.8, 0, 20.7], [5.7, 1, 2]]);
ok('the week carries its perfect lineup spot by spot: [spot, man started, best lineup\'s man], the 20.7 in for the 3.8', dl.lineup.map(l => [l[0], l[1][1], l[2][1]]), [[4, 3.8, 20.7], [4, 5.7, 5.7], [23, 11.5, 11.5]]);
ok('an empty spot is a wrong call with nobody started',
  S.liqWeek([e(QB, 0, 20, 18), e(K, BN, 9, 7)], W, [0, 17], true).calls, [{ sl: 17, s: null, b: [id, 9, 7], ok: 0, g: null, gone: [K] }]);
ok('each call carries the same difficulty and cost the week\'s gaps do', FC.calls.map(c => [c.g, c.c]), F.gaps.map(g => [g[0], g[2]]));
ok('kickoffs that would not load are not kept for an hour', API.includes("if (liqShort) res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=60');"), true);

ok('each week sent carries its perfect lineup, and its men\'s names', API.includes('calls: r.calls, lineup: r.lineup });') && API.includes('...r.lineup.flatMap(l => [l[1] && l[1][0], l[2] && l[2][0]])'), true);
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
  'const FAAB_VALUE_FROM=', 'function faabRateFrom(pool){', 'function faabTradeRate(pool,next){', 'function c2ScoreFaab(', 'const C2_TRADES_FROM=', 'function c2Txns(season,transactions){',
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
ok('each bench man is his own call: the 15 should have started, the 2 rightly sat; the projections would have missed nothing', [g2.gaps, g2.projMissed, g2.missed], [[[2, 0, 2.5], [-7, 1, 0]], 0, 5]);
/* five groups by how far apart the two were projected: ten calls each at 9, 7, 5, 3 and 1 apart */
const at = (gap, n, cost) => Array.from({ length: n }, () => [gap, cost ? 0 : 1, cost]);
const five = c => [...at(-9, 2, 0), ...at(-7, 2, 0), ...at(5, 2, 0), ...at(-3, 2, 0), ...at(1, 2, c)];
M.setLiq('2026', { 1: { decisions: 12, correct: 8, missed: 12, projMissed: 0, gaps: [...five(6), [1, 1, 0], [1, 1, 0]], gone: [], two: [] }, 2: { decisions: 10, correct: 8, missed: 12, projMissed: 0, gaps: five(6), gone: [], two: [] },
  3: { decisions: 10, correct: 10, missed: 0, projMissed: 0, gaps: five(0), gone: [], two: [] } });
const X = (await M.computeCoaching(TEAMS, [], {}, 2026)).breakdown;
ok('a close call is allowed what close calls cost the league, an easy one nothing, whichever man was favoured', X[1].detail.c4League.groups.usual.map(r3), [0, 0, 0, 0, 3]);
ok('same misses, two more close calls got right: 6 more allowed', [r3(X[1].detail.c4Detail.usual), r3(X[2].detail.c4Detail.usual), r3(X[1].c4 - X[2].c4)], [12, 6, 0.6]);
ok('with nobody out, the league sums to zero', r3(X[1].c4 + X[2].c4 + X[3].c4), 0);

head('how close, by position (user 12-18)');
/* one week: quarterbacks 20, 18, 16, 14 projected, the higher one won 4 of 6 pairs; defenses 8, 7, 6, 5,
   the higher won 5 of 6 over smaller gaps. A quarterback on IR projected 40 who scored 0 is not available */
id = 0;
const qbs = [e(QB, 0, 25, 20), e(QB, BN, 10, 18), e(QB, BN, 20, 16), e(QB, BN, 12, 14)], ds = [e(DST, 16, 12, 8), e(DST, BN, 9, 7), e(DST, BN, 10, 6), e(DST, BN, 2, 5)];
const CV = S.liqCurves([{ week: W, data: { teams: [{ roster: { entries: [...qbs, ...ds] } }] } }], { 0: [1], 16: [16] }, [0, 16, 0]);
const CI = S.liqCurves([{ week: W, data: { teams: [{ roster: { entries: [...qbs, ...ds, e(QB, IR, 0, 40)] } }] } }], { 0: [1], 16: [16] }, [0, 16]);
ok('each spot gets its own odds, surer for the defenses', [Object.keys(CV), CV[16] > CV[0], CV[0] > 0], [['0', '16'], true, true]);
ok('a man on IR is left out', CI, CV);
id = 0;
const half3 = (a, me, sl) => (sl === 16 ? 0.25 : 0.5);
const dmiss = S.liqWeek([e(DST, 16, 2, 6), e(DST, BN, 10, 4)], W, [16], true, { chance: half3, curves: { 16: 0.3 } });
ok('a miss costs his points x the chance on that spot\'s odds, and the gap carries k x gap', [dmiss.gaps, dmiss.calls[0].d, dmiss.calls[0].c], [[[-2, 0, 2, -0.6]], -0.6, 2]);
ok('the same 2 points behind on a flatter spot is closer', S.liqWeek([e(RB, 2, 5, 14), e(RB, BN, 2, 12)], W, [2], true, { curves: { 2: 0.15 } }).gaps, [[-2, 1, 0, -0.3]]);
ok('without curves the gap is what it was', S.liqWeek([e(DST, 16, 5, 6), e(DST, BN, 2, 4)], W, [16]).gaps, [[-2, 1, 0]]);

head('past the league\'s line, not a call (user 12-18)');
/* the boldest start against the projections is 0.9 on its spot's odds: a starter favoured by more is not a call */
const LT = { 1: { decisions: 3, correct: 2, gaps: [[-5, 1, 0, -1.5], [1, 0, 2, 0.4], [-2, 0, 3, -0.6]] }, 2: { decisions: 2, correct: 2, gaps: [[-9, 1, 0, -3], [0.5, 1, 0, 0.9]] } };
const LW = [{ w: 1, calls: [{ sl: 16, s: [1, 5, 6], b: [2, 2, 4], ok: 1, g: -5, d: -1.5, c: 0 }, { sl: 2, s: [3, 4, 9], b: [4, 9, 7], ok: 0, g: -2, d: -0.6, c: 3 }] }];
const LN = S.liqLine(LT, LW, { 16: 0.3, 2: 0.15 });
ok('the line: the bench man\'s chance at the boldest start, and in points at each spot', LN, { pct: 28.9, pts: { 2: 6, 16: 3 } });
ok('calls past it leave the record, right ones out of the right count', [LT[1].decisions, LT[1].correct, LT[1].gaps.length, LT[2].decisions, LT[2].correct, LT[2].gaps.length], [2, 1, 2, 1, 1, 1]);
ok('a start against the projections stays a call however far behind', LT[1].gaps[0], [1, 0, 2, 0.4]);
ok('on the card it shows, not counted, and still says who against whom', [LW[0].calls.map(c => c.ex || c.ok), LW[0].calls[0].s, LW[0].calls[0].b], [['far', 0], [1, 5, 6], [2, 2, 4]]);
ok('with no start against the projections there is no line', S.liqLine({ 1: { decisions: 1, correct: 1, gaps: [[-9, 1, 0, -3]] } }, [], { 2: 0.15 }), null);

/* thirty calls, all 2 points apart: one team's ten are between defenses (far apart on their odds), the
   others' between backs (close on theirs), and the two misses are on back calls. On points they are all alike, so the team
   facing defenses is credited for easy calls; by position its calls were easy and the backs' were close */
const pos = (d, n, cost) => Array.from({ length: n }, (_, i) => [-2, cost && !i ? 0 : 1, cost && !i ? cost : 0, d]);
const PT = () => ({ 1: { decisions: 10, correct: 10, missed: 0, projMissed: 0, gaps: pos(-2, 10, 0), gone: [], two: [] },
  2: { decisions: 10, correct: 9, missed: 4, projMissed: 0, gaps: pos(-0.5, 10, 4), gone: [], two: [] },
  3: { decisions: 10, correct: 9, missed: 4, projMissed: 0, gaps: pos(-0.5, 10, 4), gone: [], two: [] } });
M.setLiq('2026', PT());
const BP = (await M.computeCoaching(TEAMS, [], {}, 2026)).breakdown;
const raw = PT(); Object.values(raw).forEach(d => { d.gaps = d.gaps.map(g => g.slice(0, 3)); }); M.setLiq('2026', raw);
const BR = (await M.computeCoaching(TEAMS, [], {}, 2026)).breakdown;
ok('grouped by position', [BP[1].detail.c4League.groups.byPos, BR[1].detail.c4League.groups.byPos], [true, false]);
ok('the defense calls are the easy group, the back calls the close one', BP[1].detail.c4League.groups.usual.map(r3), [0, 0, 0, 0, 0.4]);
ok('by position: no credit for easy defense calls, and a back miss costs only what the league loses there', [r3(BP[1].c4), r3(BP[2].c4), r3(BP[3].c4)], [0, 0, 0]);
ok('on points the same calls give the defense team +0.27 and the others -0.13', [r3(BR[1].c4), r3(BR[2].c4), r3(BR[3].c4)], [0.267, -0.133, -0.133]);
ok('a season without each spot\'s odds is grouped on points', X[1].detail.c4League.groups.byPos, false);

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
ok('Lineup IQ reads the new rules\' numbers, each call judged on its spot\'s odds and the league\'s line (v=9), and so does the archive', APP.includes('type=lineupiq&seasonId=${season}&v=9`') && fs.readFileSync(new URL('./archive-season.mjs', import.meta.url), 'utf8').includes('type=lineupiq&v=9'), true);
ok('boot waits for Lineup IQ before scoring', APP.includes('loadLineupIQ(String(season)).catch(()=>null):null]);'), true);
ok('the score breakdown shows C4, the Lineup IQ list carries it',
  APP.includes('>C4</span><span style="color:var(--text2);flex:1">Lineup IQ</span>') && APP.includes("const LIQ_COLS=[['right','Right'],['usual','Usual'],['cost','Cost'],['c4','C4']];"), true);

ok('2026 rows are on the league\'s A+-to-F scale (a lower cost the good end), and usual is neither good nor bad',
  APP.includes('cost:grade(cost,x.v.cost,false)') && APP.includes("usual:'var(--text2)'")
  && APP.includes('c4:grade(c4,x.v.c4,true)') && APP.includes('c4lg?liqTableHTML(rows):liqListHTML(rows)'), true);

ok('2026 on, the list is followed by a team dropdown and that team\'s calls, read on demand',
  APP.includes("Number(season)>=C4_FROM?liqCallsHTML(season,c4lg):''") && APP.includes('c4c((us-co)/10)') && APP.includes('net=(w,c)=>(usual(c)-costOf(w,c))/10') && APP.includes('type=lineupiq&seasonId=${season}&v=9&calls=${team}')
  && APP.includes('<select id="liq-team-select" onchange="_liqTeam=this.value;renderLineupIQ()">'), true);

ok('a week opens onto its calls in the table\'s own columns, costliest first, and nothing C4 leaves out',
  APP.includes('inOrder(w).map(c=>callRow(w,c))') && APP.includes('${c4c(net(w,c))}</tr>') && !APP.includes('Gain vs ESPN') && !API.includes('sw: r.sw'), true);

ok('the card judges each call by position too, and the key says so', APP.includes('G.usual[G.edges.filter(e=>-Math.abs(Number(G.byPos&&c.d!=null?c.d:c.g))>=e).length]') && APP.includes('calls this close at that position') && APP.includes("Not a call: ${pct(c.d)}%, under ") && APP.includes('...liqLineKey(season)]') && APP.includes('${bestHTML(w)}</tbody>') && APP.includes('function liqPL(tr,k,w){') && APP.includes('_liqLine[season]=(d&&d.line)||null'), true);

console.log(NL + (fail ? 'FAILED  ' : 'ok  ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
