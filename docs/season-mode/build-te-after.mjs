/* AFTER CATCH, the tight end's fourth rating (12-23). Test build only: the game reads it when TE_AFTER (v6-engine.js) is on.
 *   node docs/season-mode/build-te-after.mjs   -> te-after.json { "<id>-<season>": { a: [Blocking, Hands, Speed, After catch], t: tag } }
 * ratings.json and ratings-preview.json are read, never written: overall, Blocking and Speed are the card's as they are, and so is
 * every other position. Made the way build-ratings.mjs makes the rest, from the same stats.json:
 *   AFTER CATCH  yards after the catch above what the play was expected to give, a catch (nflverse play by play: yards_after_catch
 *                less xyac_mean_yardage); broken tackles a catch (PFR); Next Gen's own count of the same yards; and a little of his
 *                other seasons, because a season is only 45 to 70 catches.
 *   HANDS        as before (drops, catches in traffic underneath) with the balls he went up for (the old Contested's) counted in.
 * Each is ranked against the 100 tight end cards, small samples pulled to the middle; his best of the two IS his overall and the
 * other trails it by how far its style score trails, as in build-ratings (the same SPREAD 52 and GAPMAX 30). The least the second
 * trails by is 8, not 15: with two to choose from, 15 called a man who is good at both (Kittle, three seasons of five) ordinary at one.
 * Tight ends of 2022 to 2026 only, like all the cards (so no Gronkowski). With any word after it, it prints the best and lowest 15. */
import fs from 'node:fs';
const D = new URL('./', import.meta.url), J = f => JSON.parse(fs.readFileSync(new URL(f, D), 'utf8')), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const stats = J('stats.json'), all = J('ratings-preview.json').cards, g = all.filter(c => c.pos === 'TE').map(c => ({ ...c, s: stats[c.key] }));
const SPREAD = 52, MINSPAN = 8, GAPMAX = 30;
const pool = f => { let s = 0, n = 0; for (const c of g) { const [a, b] = f(c.s); s += a || 0; n += b || 0; } return n ? s / n : 0; }, shrunk = (a, n, prior, k) => ((a || 0) + prior * k) / ((n || 0) + k), rel = (n, K) => (n || 0) / ((n || 0) + K);
const byId = {}; for (const c of g) (byId[c.id] ||= []).push(c);
const others = (c, f) => { const x = byId[c.id].filter(o => o !== c).map(f).filter(v => v != null); return x.length ? x.reduce((a, b) => a + b, 0) / x.length : null; };
const P = { yac: pool(s => [(s.rec.yac || 0) - (s.rec.xyac || 0), s.rec.xyacN]), brk: pool(s => [s.adv.rec && s.adv.rec.brk_tkl, s.adv.rec && s.adv.rec.rec]), drop: pool(s => [s.rec.drop, s.rec.catchable]), pdrop: pool(s => [s.adv.rec && s.adv.rec.drop, s.rec.tgt]),
  contU: pool(s => [s.rec.contURec, s.rec.contU]), contJ: pool(s => [s.rec.contJRec, s.rec.contJ]) };
const yac = c => shrunk((c.s.rec.yac || 0) - (c.s.rec.xyac || 0), c.s.rec.xyacN, P.yac, 20), brk = c => c.s.adv.rec ? shrunk(c.s.adv.rec.brk_tkl, c.s.adv.rec.rec, P.brk, 40) : null;
const PARTS = {
  1: [['drops (FTN, catchable balls)', .4, c => shrunk(c.s.rec.drop, c.s.rec.catchable, P.drop, 40), false], ['drops (PFR, targets)', .25, c => c.s.adv.rec ? shrunk(c.s.adv.rec.drop, c.s.rec.tgt, P.pdrop, 40) : null, false],
    ['catches in traffic underneath (FTN, contested under 15 yards)', .2, c => shrunk(c.s.rec.contURec, c.s.rec.contU, P.contU, 8), true, c => rel(c.s.rec.contU, 8)], ['jump balls caught (FTN, contested 15+ yards or in the end zone)', .15, c => shrunk(c.s.rec.contJRec, c.s.rec.contJ, P.contJ, 8), true, c => rel(c.s.rec.contJ, 8)]],
  3: [['yards after the catch above expected, a catch (nflverse)', .4, yac, true], ['broken tackles a catch (PFR)', .3, brk, true], ['yards after the catch above expected, a catch (Next Gen)', .1, c => c.s.ngs.receiving ? c.s.ngs.receiving.avg_yac_above_expectation ?? null : null, true],
    ['his other seasons: the same yards', .1, c => others(c, yac), true], ['his other seasons: broken tackles', .1, c => others(c, brk), true]] };
const rank = vals => { const s = vals.filter(x => x != null).sort((a, b) => a - b), n = s.length; return vals.map(x => { if (x == null) return null; let lo = s.findIndex(y => y >= x), hi = n; while (hi > 0 && s[hi - 1] > x) hi--; return n > 1 ? ((lo + hi - 1) / 2) / (n - 1) : .5; }); };
const zw = {}, blends = {};
for (const slot of [1, 3]) { const R = PARTS[slot].map(([, w, f, up, rl]) => [w, rank(g.map(f)).map((x, i) => { if (x == null) return null; const y = up ? x : 1 - x; return rl ? .5 + (y - .5) * rl(g[i]) : y; })]);
  const b = blends[slot] = g.map((c, i) => { let s = 0, w = 0; for (const [q, r] of R) if (r[i] != null) { s += q * r[i]; w += q; } return s / w; }), n = g.length, mx = g.reduce((s, c) => s + c.raw1, 0) / n, my = b.reduce((a, x) => a + x, 0) / n;
  const beta = Math.max(0, g.reduce((s, c, i) => s + (c.raw1 - mx) * (b[i] - my), 0) / g.reduce((s, c) => s + (c.raw1 - mx) ** 2, 0)); zw[slot] = rank(g.map((c, i) => b[i] - (my + beta * (c.raw1 - mx)))); }
const out = {}, rows = [];
g.forEach((c, i) => { const O = c.raw1, room = clamp((O - 55) / 44, 0, 1), top = Math.max(zw[1][i], zw[3][i]), lift = c.r1 - O, a = c.a1.slice(), gap = {};
  const lo = zw[1][i] < zw[3][i] ? 1 : 3; gap[4 - lo] = 0; gap[lo] = Math.max(MINSPAN, GAPMAX * Math.tanh(SPREAD * (Math.max(top, .5) - zw[lo][i]) / GAPMAX)) * room;   /* from the middle at least: a man poor at both isn't called good at the second */
  for (const k of [1, 3]) a[k] = Math.round(clamp(O - gap[k], 55, 99)) + lift; rows.push({ ...c, b: a }); });
/* the tag, as in build-ratings: his best of the two, or Speed or Blocking when it is in the top 30% of all tight ends; whichever stands highest (the two against his own tier) */
const TAGS = ['Sixth Lineman', 'Safety Blanket', 'Seam Ripper', 'Tow Truck'], pct = (L, k, x) => { const v = L.map(o => o.b[k]); return L.length > 1 ? (v.filter(y => y < x).length + (v.filter(y => y === x).length - 1) / 2) / (L.length - 1) : .5; };
for (const c of rows) { const T = rows.filter(o => o.t1 === c.t1), p = [0, 1, 2, 3].map(k => pct(k === 0 || k === 2 ? rows : T, k, c.b[k])), dev = [0, 1, 2, 3].map(k => c.b[k] - T.reduce((s, o) => s + o.b[k], 0) / T.length), best = Math.max(c.b[1], c.b[3]);
  const k = [0, 1, 2, 3].filter(k => k === 0 || k === 2 ? p[k] >= .7 : c.b[k] === best).sort((x, y) => p[y] - p[x] || dev[y] - dev[x])[0]; c.tag = TAGS[k]; out[c.key] = { a: c.b, t: c.tag }; }
fs.writeFileSync(new URL('te-after.json', D), JSON.stringify(out));
if (process.argv[2]) { const L = [...rows].sort((x, y) => y.b[3] - x.b[3] || y.r1 - x.r1), f = c => c.n + ' ' + c.season + ' ' + c.b[3] + ' (overall ' + c.r1 + ', was Hands ' + c.a1[1] + ' Contested ' + c.a1[3] + ', now Hands ' + c.b[1] + ')';
  console.log('best 15\n ' + L.slice(0, 15).map(f).join('\n ') + '\nlowest 15\n ' + L.slice(-15).reverse().map(f).join('\n ')); const q = k => { const v = rows.map(c => c.b[k]).sort((a, b) => a - b); return [0, .1, .25, .5, .75, .9, 1].map(x => v[Math.round(x * (v.length - 1))]).join('/'); };
  console.log('low/10/25/half/75/90/high: Blocking ' + q(0) + '  Hands ' + q(1) + '  Speed ' + q(2) + '  After catch ' + q(3)); const t = {}; rows.forEach(c => t[c.tag] = (t[c.tag] || 0) + 1); console.log('tags', JSON.stringify(t)); }
