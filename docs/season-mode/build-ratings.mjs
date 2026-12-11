/* Season Mode ratings rebuild (12-10), PREVIEW: every offensive card's new overall, four ratings and style tag.
 *   node docs/season-mode/build-ratings.mjs   -> ratings-preview.json (nothing in the game reads it yet)
 * Reads stats.json (build-stats.mjs), rated.json (the real season's overall), attrs.json (the old ratings, for the page) and
 * forty.json / proday40.json (the 40s).
 *
 * 1. STYLE. Each rating is a blend of rate stats (how he plays, not how big his season was), each ranked against the cards at
 *    his position; the blend is ranked again, so every rating is a 0-1 "style score". Small samples are pulled toward the
 *    position's average first (a few lucky contested catches don't make a star), and a stat from a handful of plays
 *    (short-yardage, jump balls, end-zone and traffic catches) counts toward the middle in step with how few it has.
 * 2. SPEED. Straight from his 40, on ONE scale for every position: 4.22 is a 99 and every tenth of a second slower is 3.6
 *    points less (4.36 = 94, 4.55 = 87, 4.70 = 82), so a tight end and a back with the same 40 have the same Speed. A season
 *    past his sixth adds 0.02 to his time. A player with no 40 gets his position's middle.
 * 3. OVERALL. The real season still sets it; speed moves it: receivers and backs 0.7 a point of Speed off the position's
 *    median, tight ends 0.42 (the same pull as before, on the new scale), then the cards are put back on the position's
 *    old ladder of overalls (as many 99s and legends as before). A quarterback's real season already counts his running,
 *    so his is unchanged.
 * 4. SPLIT. Speed is his 40 and a tight end's Blocking is 55 + 44 x his blocking style score, neither tied to the
 *    overall. Of the rest, his best rating IS his overall. Each other rating sits below it by how far his
 *    style score trails his best one, each style score taken against what cards of his overall usually have. A 99 gets
 *    SPREAD points for the whole 0-1 range (a quarterback 75% of it) and at least MINSPAN between best and worst; the gaps
 *    shrink in step with his room above the 55 floor (a 77 gets half). 55 at the lowest.
 * 5. TAG. His best rating, or Speed (TE Blocking) when it's in the top 30% at his position and stands
 *    out most against the cards at his position and tier (Speed against the whole position). One rating, one tag, no combos. */
import fs from 'node:fs';
const D = new URL('./', import.meta.url);
const J = f => JSON.parse(fs.readFileSync(new URL(f, D), 'utf8'));
const rated = J('rated.json'), attrs = J('attrs.json'), stats = J('stats.json'), forty = J('forty.json'), proday = J('proday40.json');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SPREAD = +(process.env.SPREAD || 52), MINSPAN = +(process.env.MINSPAN || 15), GAPMAX = +(process.env.GAPMAX || 30);
const OFF = ['QB', 'RB', 'WR', 'TE'];
const NAMES = { QB: ['Arm', 'Accuracy', 'Legs', 'Escape'], RB: ['Speed', 'Elusiveness', 'Power', 'Receiving'], WR: ['Speed', 'Route running', 'Hands', 'Contested'], TE: ['Blocking', 'Hands', 'Speed', 'Contested'] };
const SPD = { RB: 0, WR: 0, TE: 2 };
/* ratings on their own scale, not tied to the overall: Speed (his 40) and a tight end's Blocking (a role, not a reward for
   catching passes: 55 + 44 x his blocking style score) */
const FIXED = { QB: [], RB: [0], WR: [0], TE: [2, 0] };
const TIER = r => r >= 96 ? 'legend' : r >= 88 ? 'gold' : r >= 80 ? 'silver' : 'bronze';
/* THE GAME'S CARD SCALE (user 11-17): the files run 60-99, the game shows 68-99 by squeezing everything under 88 up
   (60 -> 68, 76 -> 80, 79 -> 82; 88 and up never move). Overalls and tiers here are the game's, so a card reads the same
   as in the game, and the ratings built from the overall get the same lift (12-10), so a number means what a defender's
   does. Speed and a tight end's Blocking sit on their own scales and keep theirs. */
const RESC = r => r >= 88 ? r : r >= 76 ? Math.round(80 + (r - 76) * 7 / 11) : Math.round(68 + (Math.max(60, r) - 60) * 11 / 15);
/* HIS CARD IN THE GAME TODAY, worked out the way the game's loader does it (public/season/index.html): the stored four
   kept in shape around his lifted overall, Speed on the game's own speed scale (capped at 96), a quarterback's Legs as
   stored. The page shows the new numbers against these. */
const G_BASE = { WR: [5.3, 2.2], RB: [5.92, 1.8], TE: [5.0, 1.8] }, G_POSW = { QB: [.25, .25, .25, .25], RB: [.3, .25, .2, .25], WR: [.25, .3, .3, .15], TE: [.3, .3, .1, .3] };
const toG = v => Math.round(Math.max(40, Math.min(99, 99 - (7.5 - v) * 8.5)));
function gameNow(c) { const raw = c.a0, r = RESC(c.r), W = G_POSW[c.pos], ks = SPD[c.pos];
  if (c.id === 4243537) return [99, 99, 99, 99];   /* Gabe Davis: 99 in all four, in purple */
  if (ks != null) { const B = G_BASE[c.pos], o = [0, 1, 2, 3].filter(i => i !== ks), wo = o.reduce((x, i) => x + W[i], 0), m = o.reduce((s, i) => s + raw[i], 0) / 3;
    const a = raw.map((v, i) => i === ks ? toG(B[0] + clamp((v - 55) / 44, 0, 1) * B[1]) : clamp(r + (v - m) * .7, 50, 99));
    for (let it = 0; it < 4; it++) { const d = r - o.reduce((x, i) => x + W[i] * a[i], 0) / wo; o.forEach(i => a[i] = clamp(a[i] + d, 50, 99)); }
    o.forEach(i => a[i] = Math.round(a[i])); a[ks] = Math.min(96, a[ks]); return a; }
  const m = raw.reduce((s, v) => s + v, 0) / 4, a = raw.map(v => Math.round(clamp(r + (v - m) * .7, 50, 99))); a[2] = Math.round(clamp(raw[2], 50, 99));
  const o = [0, 1, 3], wo = o.reduce((x, i) => x + W[i], 0), d = (r - W.reduce((x, w, i) => x + w * a[i], 0)) / wo; o.forEach(i => a[i] = Math.round(clamp(a[i] + d, 50, 99))); return a; }
const cards = rated.filter(p => OFF.includes(p.pos)).map(p => ({ ...p, key: p.id + '-' + p.season, s: stats[p.id + '-' + p.season], a0: (attrs[p.id + '-' + p.season] || {}).a }));
const missing = cards.filter(c => !c.s || !c.a0); if (missing.length) throw new Error('no stats/attrs for ' + missing.map(c => c.key));

/* a pooled rate across the position's cards, and pulling one player's rate toward it */
const pool = (g, f) => { let s = 0, n = 0; for (const c of g) { const [a, b] = f(c.s); s += a || 0; n += b || 0; } return n ? s / n : 0; };
const shrunk = (a, n, prior, k) => ((a || 0) + prior * k) / ((n || 0) + k);
const v = x => (x == null || Number.isNaN(x)) ? null : x;
/* how much a stat from a handful of plays counts: n plays against K. Its rank is pulled toward the middle by the rest
   (15 short-yardage runs at K 30 count a third: 2 more conversions can't move him from the bottom third to the top fifth) */
const rel = (n, K) => (n || 0) / ((n || 0) + K);

/* the same player's other seasons, for a 2026 tight end (no participation data yet) */
const byGsis = {}; for (const c of cards) (byGsis[c.s.gsis] ||= []).push(c);
const otherSeasons = (c, f) => { const xs = (byGsis[c.s.gsis] || []).filter(o => o !== c).map(o => f(o.s)).filter(x => x != null); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null; };

/* separation over expected: a receiver's average separation, less what his cushion and depth of target predict (least squares) */
function sepOE(g) { const pts = g.map(c => { const n = c.s.ngs.receiving; return n && n.avg_separation != null ? [n.avg_separation, n.avg_cushion, n.avg_intended_air_yards] : null; });
  const P = pts.filter(Boolean); if (P.length < 10) return new Map();
  const X = P.map(p => [1, p[1], p[2]]), Y = P.map(p => p[0]);
  const XtX = [0, 1, 2].map(i => [0, 1, 2].map(j => X.reduce((s, x) => s + x[i] * x[j], 0))), XtY = [0, 1, 2].map(i => X.reduce((s, x, k) => s + x[i] * Y[k], 0));
  const inv3 = m => { const [a, b, c] = m[0], [d, e, f] = m[1], [g2, h, i] = m[2]; const A = e * i - f * h, B = -(d * i - f * g2), C = d * h - e * g2, det = a * A + b * B + c * C;
    return [[A, -(b * i - c * h), b * f - c * e], [B, a * i - c * g2, -(a * f - c * d)], [C, -(a * h - b * g2), a * e - b * d]].map(r => r.map(x => x / det)); };
  const I = inv3(XtX), beta = I.map(r => r.reduce((s, x, k) => s + x * XtY[k], 0));
  const m = new Map(); g.forEach((c, k) => { const p = pts[k]; if (p) m.set(c, p[0] - (beta[0] + beta[1] * p[1] + beta[2] * p[2])); }); return m; }

/* a player's 40 and draft year: the Combine, else his pro day */
const f40 = c => { let f = forty[c.id]; if (!f) { const t = proday[c.n]; if (t && t.forty) { const y = String(t.event || '').match(/(19|20)\d\d/); f = { forty: t.forty, draft: y ? +y[0] : Math.min(...rated.filter(x => x.id === c.id).map(x => x.season)) }; } } return f || null; };
/* SPEED on one scale for everyone: 4.22 = 99, 3.6 points a tenth of a second, 0.02 s a season past his sixth */
const speed40 = c => { const f = f40(c); return f ? Math.round(clamp(99 - 36 * (f.forty + .02 * Math.max(0, c.season - f.draft - 6) - 4.22), 55, 99)) : null; };

/* a quarterback's 40 (only its rank among quarterbacks is used), on the same scale build-attrs.mjs uses (4.40 = 99, 5.05 = 55, two points a season after his sixth) */
const qb40 = c => { let f = forty[c.id]; if (!f) { const t = proday[c.n]; if (t && t.forty) { const y = String(t.event || '').match(/(19|20)\d\d/); f = { forty: t.forty, draft: y ? +y[0] : c.season - 3 }; } }
  if (!f) return null; return 99 - 44 * clamp((f.forty - 4.40) / 0.65, 0, 1) - Math.max(0, c.season - f.draft - 6) * 2; };

/* the stats behind each rating: [name, weight, value, higher is better?] */
function parts(pos, g) {
  const P = {
    drop: pool(g, s => [s.rec.drop, s.rec.catchable]), pdrop: pool(g, s => [s.adv.rec && s.adv.rec.drop, s.rec.tgt]), contJ: pool(g, s => [s.rec.contJRec, s.rec.contJ]), contU: pool(g, s => [s.rec.contURec, s.rec.contU]),
    created: pool(g, s => [s.rec.created, s.rec.tgt]), ez: pool(g, s => [s.rec.ezRec, s.rec.ezTgt]), deep: pool(g, s => [(s.rec.dRec || 0) + (s.rec.ezRec || 0), (s.rec.dTgt || 0) + (s.rec.ezTgt || 0)]),
    man: pool(g, s => [s.rec.manEpa, s.rec.manT]), brk: pool(g, s => [(s.adv.rush && s.adv.rush.brk_tkl || 0) + (s.adv.rec && s.adv.rec.brk_tkl || 0), (s.adv.rush && s.adv.rush.att || 0) + (s.adv.rec && s.adv.rec.rec || 0)]),
    sy: pool(g, s => [s.rush.syConv, s.rush.sy]), epaT: pool(g, s => [s.rec.epa, s.rec.tgt]), yacOE: pool(g, s => [(s.rec.yac || 0) - (s.rec.xyac || 0), s.rec.xyacN]),
    adot: pool(g, s => [s.rec.air, s.rec.airN]), yac: pool(g, s => [s.adv.rush && s.adv.rush.yac_att * s.adv.rush.att, s.adv.rush && s.adv.rush.att]),
    ryoe: pool(g, s => [s.ngs.rushing && s.ngs.rushing.rush_yards_over_expected_per_att * s.ngs.rushing.rush_attempts, s.ngs.rushing && s.ngs.rushing.rush_attempts]),
    dComp: pool(g, s => [s.pass.dComp, s.pass.dAtt]), intW: pool(g, s => [s.pass.intW, s.pass.att]), pSack: pool(g, s => [s.pass.pressSack, s.pass.press]),
    fault: pool(g, s => [s.pass.faultSack, s.pass.db]), oop: pool(g, s => [s.pass.oopEpa, s.pass.oop]) };
  const sep = sepOE(g);
  /* HANDS: drops, plus catches in traffic underneath (a contested ball thrown under 15 yards and short of the end zone) */
  const hands = (k) => [['drops (FTN, catchable balls)', .45, c => shrunk(c.s.rec.drop, c.s.rec.catchable, P.drop, k), false],
    ['drops (PFR, targets)', .3, c => c.s.adv.rec ? shrunk(c.s.adv.rec.drop, c.s.rec.tgt, P.pdrop, k) : null, false],
    ['catches in traffic underneath (FTN, contested under 15 yards)', .25, c => shrunk(c.s.rec.contURec, c.s.rec.contU, P.contU, 8), true, c => rel(c.s.rec.contU, 8)]];
  /* CONTESTED: jump balls only (a contested ball 15+ yards downfield or into the end zone), and the body to win them */
  const contested = [['jump balls caught (FTN, contested 15+ yards or in the end zone)', .3, c => shrunk(c.s.rec.contJRec, c.s.rec.contJ, P.contJ, 8), true, c => rel(c.s.rec.contJ, 8)],
    ['jump balls caught a target (how often he goes up and gets one)', .2, c => c.s.rec.tgt ? (c.s.rec.contJRec || 0) / c.s.rec.tgt : null, true],
    ['end-zone catch rate', .1, c => shrunk(c.s.rec.ezRec, c.s.rec.ezTgt, P.ez, 10), true, c => rel(c.s.rec.ezTgt, 8)],
    ['exceptional catches a target (FTN)', .05, c => shrunk(c.s.rec.created, c.s.rec.tgt, P.created, 60), true],
    ['height', .15, c => c.s.body.ht, true], ['vertical jump', .15, c => c.s.body.vert, true], ['weight', .05, c => c.s.body.wt, true]];
  if (pos === 'WR') return {
    1: [['separation over expected (Next Gen)', .55, c => v(sep.get(c)), true], ['EPA a target against man coverage', .3, c => c.s.rec.manT ? shrunk(c.s.rec.manEpa, c.s.rec.manT, P.man, 25) : null, true], ['3-cone', .15, c => c.s.body.cone, false]],
    2: hands(40), 3: contested };
  if (pos === 'TE') {
    const run = s => s.snap && s.snap.n >= 50 ? s.snap.run / s.snap.n : null, route = s => s.snap && s.snap.pass >= 50 ? (s.rec.tgt || 0) / s.snap.pass : s.offSnaps ? (s.rec.tgt || 0) / (s.offSnaps * .58) : null;
    return { 0: [['share of his snaps on running plays', .45, c => run(c.s), true], ['the same, from his other seasons (2026: no data yet)', .2, c => run(c.s) == null ? otherSeasons(c, run) : null, true], ['targets a pass-play snap (fewer = stays in)', .25, c => route(c.s), false],
      ['weight', .2, c => c.s.body.wt, true], ['bench press', .1, c => c.s.body.bench, true]], 1: hands(40), 3: contested }; }
  if (pos === 'RB') return {
    1: [['broken tackles a touch (PFR)', .45, c => { const a = c.s.adv; const t = (a.rush && a.rush.att || 0) + (a.rec && a.rec.rec || 0); return t ? shrunk((a.rush && a.rush.brk_tkl || 0) + (a.rec && a.rec.brk_tkl || 0), t, P.brk, 60) : null; }, true],
      ['rush yards over expected a carry (Next Gen)', .35, c => { const n = c.s.ngs.rushing; return n && n.rush_yards_over_expected_per_att != null ? shrunk(n.rush_yards_over_expected_per_att * n.rush_attempts, n.rush_attempts, P.ryoe, 80) : null; }, true],
      ['3-cone', .1, c => c.s.body.cone, false], ['shuttle', .1, c => c.s.body.shuttle, false]],
    2: [['yards after contact a carry (PFR)', .45, c => c.s.adv.rush && c.s.adv.rush.att ? shrunk(c.s.adv.rush.yac_att * c.s.adv.rush.att, c.s.adv.rush.att, P.yac, 60) : null, true],
      ['short-yardage and goal-line conversions', .35, c => shrunk(c.s.rush.syConv, c.s.rush.sy, P.sy, 10), true, c => rel(c.s.rush.sy, 30)], ['weight', .2, c => c.s.body.wt, true]],
    /* RECEIVING: routes and hands (with catches in traffic underneath) in one, like a quarterback's Legs. No jump balls. */
    3: [...hands(25).map(([n, w, f, b, r]) => [n, w * .5, f, b, r]), ['catches a snap (how much he is used as a receiver)', .2, c => c.s.offSnaps ? (c.s.rec.rec || 0) / c.s.offSnaps : null, true], ['catches, the season (2026: on a 17-game pace, 13 weeks in)', .3, c => (c.s.rec.rec || 0) * (c.season === 2026 ? 17 / 13 : 1), true],
      ['EPA a target', .15, c => shrunk(c.s.rec.epa, c.s.rec.tgt, P.epaT, 25), true], ['EPA a target against man coverage (beating a linebacker)', .1, c => shrunk(c.s.rec.manEpa, c.s.rec.manT, P.man, 15), true],
      ['depth of his targets (real routes, not just checkdowns)', .1, c => shrunk(c.s.rec.air, c.s.rec.airN, P.adot, 15), true],
      ['yards after the catch over expected', .1, c => shrunk((c.s.rec.yac || 0) - (c.s.rec.xyac || 0), c.s.rec.xyacN, P.yacOE, 20), true]] };
  return { /* QB */
    0: [['longest throws in the air, his career (Next Gen, best two seasons)', .45, c => { const m = [...(c.s.maxAir || [])].sort((x, y) => y - x).slice(0, 2); return m.length ? m.reduce((x, y) => x + y, 0) / m.length : null; }, true],
      ['longest throw in the air this season', .15, c => c.s.ngs.passing && c.s.ngs.passing.max_air_distance, true], ['completion rate on 20+ yard throws', .25, c => shrunk(c.s.pass.dComp, c.s.pass.dAtt, P.dComp, 25), true],
      ['share of throws 20+ yards', .15, c => c.s.pass.att ? (c.s.pass.dAtt || 0) / c.s.pass.att : null, true]],
    1: [['completion % over expected', .45, c => c.s.pass.cpoeN ? c.s.pass.cpoe / (c.s.pass.cpoeN + 100) : null, true], ['on-target throws (PFR)', .35, c => c.s.adv.pass && c.s.adv.pass.on_tgt_pct, true],
      ['interception-worthy throws (FTN)', .2, c => shrunk(c.s.pass.intW, c.s.pass.att, P.intW, 150), false]],
    2: [['40-yard dash', .5, c => qb40(c), true], ['rushing yards a play he is in', .3, c => (c.s.pass.db || 0) + (c.s.rush.designed || 0) ? (c.s.rush.yds || 0) / ((c.s.pass.db || 0) + (c.s.rush.designed || 0)) : null, true],
      ['scramble yards a dropback', .2, c => c.s.pass.db ? (c.s.pass.scrYds || 0) / c.s.pass.db : null, true]],
    3: [['sacks when pressured', .4, c => c.s.pass.press ? shrunk(c.s.pass.pressSack, c.s.pass.press, P.pSack, 40) : null, false],
      ['sacks that were his fault (FTN)', .35, c => shrunk(c.s.pass.faultSack, c.s.pass.db, P.fault, 200), false], ['EPA a play outside the pocket (FTN)', .25, c => shrunk(c.s.pass.oopEpa, c.s.pass.oop, P.oop, 30), true]] };
}
/* rank 0-1 within the group (ties share), null stays null */
const rank = (g, f) => { const vals = g.map(f), sorted = vals.filter(x => x != null).sort((a, b) => a - b), n = sorted.length;
  const lo = x => { let a = 0, b = n; while (a < b) { const m = (a + b) >> 1; if (sorted[m] < x) a = m + 1; else b = m; } return a; };
  const hi = x => { let a = 0, b = n; while (a < b) { const m = (a + b) >> 1; if (sorted[m] <= x) a = m + 1; else b = m; } return a; };
  return vals.map(x => x == null ? null : n > 1 ? ((lo(x) + hi(x) - 1) / 2) / (n - 1) : .5); };

const out = [];
for (const pos of OFF) {
  const g = cards.filter(c => c.pos === pos), defs = parts(pos, g), z = {}, comp = {}, blends = {};
  for (const [slot, list] of Object.entries(defs)) {
    const ranks = list.map(([name, w, f, up, rl]) => { const r = rank(g, f); return r.map((x, i) => { if (x == null) return null; const y = up ? x : 1 - x; return rl ? .5 + (y - .5) * rl(g[i]) : y; }); });
    const blend = g.map((c, i) => { let s = 0, ws = 0; list.forEach(([, w], k) => { const x = ranks[k][i]; if (x != null) { s += w * x; ws += w; } }); return ws ? s / ws : null; });
    blends[slot] = blend; const zr = rank(g, (c) => blend[g.indexOf(c)]); z[slot] = zr.map(x => x ?? .5);
    comp[slot] = g.map((c, i) => Object.fromEntries(list.map(([name], k) => [name, ranks[k][i] == null ? null : Math.round(99 * ranks[k][i])]))); }
  /* overall: the real season, moved by speed, then put back on the same ladder of numbers this position had (so there are
     just as many 99s, legends and golds as before; who holds them changes) */
  const timed = g.map(c => SPD[pos] != null ? speed40(c) : null), tsort = timed.filter(x => x != null).sort((a, b) => a - b), med = tsort.length ? tsort[tsort.length >> 1] : 0;
  const spd = timed.map(x => x ?? (SPD[pos] != null ? med : null));
  const wS = pos === 'TE' ? .42 : pos === 'QB' ? 0 : .7, raw = g.map((c, i) => c.r + wS * ((spd[i] ?? med) - med) + c.r * 1e-6);
  const ladder = g.map(c => c.r).sort((a, b) => b - a), order = g.map((c, i) => i).sort((x, y) => raw[y] - raw[x]), O1 = [];
  order.forEach((i, k) => { O1[i] = ladder[k]; });
  /* what he is good at is judged against what a card of his overall usually has: each style score less the straight line
     that predicts it from the overall (across the position), ranked 0-1. So a legend's weak spot is where he trails other
     legends, and a bronze's strength is where he beats other bronzes. */
  const zw = {}; for (const slot of Object.keys(blends)) { const b = blends[slot], pts = g.map((c, i) => b[i] == null ? null : [O1[i], b[i]]).filter(Boolean);
    const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
    /* only a skill that better cards usually have more of is taken against the overall (a star TE isn't a good blocker just
       because star TEs usually block less) */
    const beta = Math.max(0, pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / (pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0) || 1));
    const res = g.map((c, i) => b[i] == null ? null : b[i] - (my + beta * (O1[i] - mx))); zw[slot] = rank(g, (c) => res[g.indexOf(c)]).map(x => x ?? .5); }
  g.forEach((c, i) => {
    /* the split: his best rating is his overall, the others trail it by how far their style scores trail his best */
    const O = O1[i], free = [0, 1, 2, 3].filter(k => !FIXED[pos].includes(k)), a = [0, 0, 0, 0];
    if (SPD[pos] != null) a[SPD[pos]] = spd[i];
    if (pos === 'TE') a[0] = Math.round(55 + 44 * z[0][i]);
    const zs = free.map(k => zw[k][i]), ztop = Math.max(...zs);
    /* gaps shrink with the room above the 55 floor: a 99 gets them in full, a 77 half, a 60 hardly any */
    const room = clamp((O - 55) / 44, 0, 1), minSpan = MINSPAN * room;
    /* a gap levels off toward GAPMAX, so even a legend's worst stays around the low 70s */
    let gap = zs.map(x => GAPMAX * Math.tanh((pos === 'QB' ? .75 : 1) * SPREAD * (ztop - x) / GAPMAX) * room);   /* a quarterback has four to spread, so a bit less each */
    const span = Math.max(...gap); if (span < minSpan) gap = span > 0 ? gap.map(x => x * minSpan / span) : gap.map((x, j) => j === zs.indexOf(Math.min(...zs)) && j !== zs.indexOf(ztop) ? minSpan : x);
    const lift = RESC(O) - O;   /* the game's lift on his overall, on every rating built from it */
    free.forEach((k, j) => { a[k] = Math.round(clamp(O - gap[j], 55, 99)) + lift; });
    out.push({ key: c.key, id: c.id, n: c.n, pos, season: c.season, r0: c.id === 4243537 ? 99 : RESC(c.r), r1: RESC(O), raw0: c.r, raw1: O, t0: TIER(c.id === 4243537 ? 99 : RESC(c.r)), t1: TIER(RESC(O)), a0: c.a0, g0: gameNow(c), a1: a, timed: SPD[pos] != null ? timed[i] != null : undefined, forty: SPD[pos] != null ? (f40(c) || {}).forty : undefined, med: SPD[pos] != null ? med : undefined, z: [0, 1, 2, 3].map(k => z[k] ? Math.round(99 * z[k][i]) : null), zw: [0, 1, 2, 3].map(k => zw[k] ? Math.round(99 * zw[k][i]) : null), comp: Object.fromEntries(Object.keys(comp).map(k => [k, comp[k][i]])) }); });
}

/* tags: his ratings against the other cards at his position and tier */
const TAGS = { QB: ['Cannon', 'Surgeon', 'Dual Threat', 'Escape Artist'], RB: ['Home-Run Hitter', 'Ankle Breaker', 'Wrecking Ball', 'Swiss Army Knife'],
  WR: ['Burner', 'Route Artist', 'Velcro', 'Jump Ball King'], TE: ['Sixth Lineman', 'Safety Blanket', 'Seam Ripper', 'Vertical Threat'] };
const peers = {}, posAll = {}; for (const c of out) { (peers[c.pos + c.t1] ||= []).push(c); (posAll[c.pos] ||= []).push(c); }
const pctIn = (P, k, x) => { const xs = P.map(o => o.a1[k]); return P.length > 1 ? (xs.filter(y => y < x).length + (xs.filter(y => y === x).length - 1) / 2) / (P.length - 1) : .5; };
for (const c of out) { const P = peers[c.pos + c.t1], mean = [0, 1, 2, 3].map(k => P.reduce((s, o) => s + o.a1[k], 0) / P.length), dev = c.a1.map((x, k) => x - mean[k]);
  /* his tag comes from his best rating (Speed and TE Blocking aside), or one of those two when
     they are in the top 30% of all the cards at his position. Between them, the one where he stands highest: a rating
     against the cards at his position and tier, Speed and Blocking against everyone at his position. One rating, one tag:
     no combos (user 12-10, easier to read at a glance). */
  const fx = FIXED[c.pos], pct = [0, 1, 2, 3].map(k => fx.includes(k) ? pctIn(posAll[c.pos], k, c.a1[k]) : pctIn(P, k, c.a1[k]));
  const top = Math.max(...c.a1.filter((x, k) => !fx.includes(k))), cand = [0, 1, 2, 3].filter(k => fx.includes(k) ? pct[k] >= .7 : c.a1[k] === top), order = [...cand].sort((x, y) => pct[y] - pct[x] || dev[y] - dev[x]); let tag = TAGS[c.pos][order[0]];
  c.pct = pct.map(x => Math.round(x * 100));
  c.tag = tag; c.dev = dev.map(x => Math.round(x)); }

fs.writeFileSync(new URL('ratings-preview.json', D), JSON.stringify({ names: NAMES, cards: out }));
/* what the game reads (build-app.mjs copies it to public/season/): overall, four and tag per card, on the game's scale */
fs.writeFileSync(new URL('ratings.json', D), JSON.stringify(Object.fromEntries(out.map(c => [c.key, { r: c.r1, a: c.a1, t: c.tag }]))));
/* summary */
for (const pos of OFF) { const g = out.filter(c => c.pos === pos), moved = g.filter(c => c.t0 !== c.t1);
  const L = g.filter(c => c.t1 === 'legend'), spreadOf = c => { const fr = [0, 1, 2, 3]; return Math.max(...fr.map(k => c.a1[k])) - Math.min(...fr.map(k => c.a1[k])); };
  const med = a => a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : '-';
  const tags = {}; g.forEach(c => { tags[c.tag] = (tags[c.tag] || 0) + 1; });
  console.log(pos, 'cards', g.length, '| tier changes', moved.length, '(up', moved.filter(c => c.r1 > c.r0).length + ', down', moved.filter(c => c.r1 < c.r0).length + ')',
    '| legends', L.length, 'best/worst median', med(L.map(c => Math.max(...c.a1))) + '/' + med(L.map(c => Math.min(...c.a1))), 'spread median', med(L.map(spreadOf)),
    '| old legend spread median', med(g.filter(c => c.t0 === 'legend').map(c => Math.max(...c.a0) - Math.min(...c.a0))));
  console.log('   tags', JSON.stringify(tags)); }
