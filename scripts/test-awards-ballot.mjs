/* THE AWARDS BALLOT (public/awards.js).
 *
 *   THE AWARDS    the same five keys as awards.json, so a winner can be written
 *                 into the record under the award it was voted for
 *   NOMINEES      each a team that played the season, each id once per award;
 *                 the vote is stored as that id, so two alike would merge
 *   THE FIELDS    plain identifiers: they go straight into a Firestore update
 *                 mask, where anything else would need quoting
 *   THE FACTS     the fixed ones on the ballot, checked against the season's own
 *                 saved scores, so a typo in a record or a points total fails here
 *   ONE WRITE     the ballot is sent with one profile write and nothing else
 *
 * Run: node scripts/test-awards-ballot.mjs
 */
import fs from 'fs';
import vm from 'vm';

const NL = String.fromCharCode(10);
let pass = 0, fail = 0;
const ok = (name, got, want) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; console.log('  PASS  ' + name); return; }
  fail++;
  console.log('  FAIL  ' + name + NL + '          got  ' + g + NL + '          want ' + w);
};
const head = t => console.log(NL + t);

const src = fs.readFileSync('public/awards.js', 'utf8');
const ctx = { window: {}, document: { addEventListener() {} }, console };
vm.runInNewContext(src, ctx);
const { AWARDS, field, SEASON, ART } = ctx.window.awKit;
const labels = JSON.parse(fs.readFileSync('public/data/awards.json', 'utf8')).labels;
const W = JSON.parse(fs.readFileSync(`public/data/wrapped-${SEASON}.json`, 'utf8'));
const T = W.T, WR = W.WR;

head('the awards');
ok('five awards', AWARDS.length, 5);
ok('the same keys as awards.json', AWARDS.map(a => a.k).sort(), Object.keys(labels).sort());
// the descriptions and the opening are the 2026 survey's, word for word
ok('the survey descriptions', Object.fromEntries(AWARDS.map(a => [a.k, a.d])), {
  punishment: 'This award goes to the best punishment performance of the year.',
  commitment: 'This award goes to the manager that has shown the most exceptional league engagement, commitment, and dedication to the GFL week in and week out.',
  comeback: 'This award goes to the team that has beaten all the odds and was able to mount the best comeback over the course of the regular season.',
  disappoint: 'Awarded to the manager whose team fell furthest below expectations this year.',
  coy: "Awarded to the manager who demonstrated exceptional trades, budget management, and in-season roster adjustments to maximize their team's success throughout the regular season.",
});
ok('the survey opening', src.includes("Hello all, it is that time of year again where we get the privilege to honor our fellow managers for all of their hard work this season. Take your votes seriously, as these awards will echo across GFL history for decades to come. Remember, 1 vote per person, 1 vote per award."), true);
AWARDS.forEach(a => ok(`${a.k}: a name and a description`, !!(a.name && a.d), true));

head('nominees');
AWARDS.forEach(a => {
  ok(`${a.k}: at least two`, a.n.length >= 2, true);
  ok(`${a.k}: every id once`, new Set(a.n.map(n => n.id)).size, a.n.length);
  ok(`${a.k}: every team played ${SEASON}`, a.n.every(n => !!T[n.t]), true);
});
const coy = AWARDS.find(a => a.k === 'coy');
ok('coach of the year: the six playoff teams', coy.n.map(n => n.t).sort((x, y) => x - y), [1, 3, 4, 5, 8, 10]);

head('the fields');
AWARDS.forEach(a => ok(`${a.k}: ${field(a.k)}`, /^[a-z0-9_]+$/.test(field(a.k)), true));

head('the facts');
const res = t => (WR[t].wk || []).slice().sort((x, y) => x.w - y.w);
const rec = (t, upTo) => { const r = res(t).filter(x => x.w <= upTo); const w = r.filter(x => x.m > 0).length; return `${w}-${r.length - w}`; };
const pf = t => Number(T[t].pf);
const ordN = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : Math.min(n % 10, 4) % 4] || 'th');
const facts = (k, t) => (AWARDS.find(a => a.k === k).n.find(n => n.t === t).f || []).map(f => f[0] + ' ' + f[1]);
const has = (k, t, s) => ok(`${k} ${T[t].a}: "${s}"`, facts(k, t).some(f => f.startsWith(s)), true);
// comeback
ok('Bismuth 3-5 after week 8', rec(4, 8), '3-5');
ok('Bismuth won weeks 9 to 12', res(4).filter(x => x.w >= 9 && x.w <= 12).every(x => x.m > 0), true);
has('comeback', 4, '3-5 after week 8');
ok('BFT 0-2 start', rec(10, 2), '0-2');
ok('BFT won weeks 3 to 9', res(10).filter(x => x.w >= 3 && x.w <= 9).every(x => x.m > 0), true);
ok('BFT 1,979.9 points', pf(10).toFixed(1), '1979.9');
ok('BFT comeback: no points line (user, 12-17)', facts('comeback', 10).some(f => /1,979.9/.test(f)), false);
ok('Motor City 2-5 after week 7', rec(2, 7), '2-5');
ok('Motor City 4-3 after that', rec(2, 14) === '6-8' && rec(2, 7) === '2-5', true);
// disappointing
ok('Willys and Bismuth both 7-7', [rec(6, 14), rec(4, 14)], ['7-7', '7-7']);
ok('Willys 6.8 points behind Bismuth', (pf(4) - pf(6)).toFixed(1), '6.8');
has('disappoint', 6, '7-7 and out, 6.8 points short of the 6 seed');
ok('Willys lost week 14', res(6).find(x => x.w === 14).m < 0, true);
ok('Wigglers 0-4 start', rec(12, 4), '0-4');
ok('Wigglers 4-10', rec(12, 14), '4-10');
ok('Wigglers the fewest points', Object.keys(T).every(t => pf(t) >= pf(12)), true);
ok('Wigglers 1,415.9 points', pf(12).toFixed(1), '1415.9');
ok('Lebron 6-8', rec(7, 14), '6-8');
ok('Lebron lost week 12', res(7).find(x => x.w === 12).m < 0, true);
ok('Miners 0-3 start', rec(9, 3), '0-3');
ok('Miners 6-8', rec(9, 14), '6-8');
// the Coaches Poll lines, against the saved polls: a poll's week is the one it was cast before
/* the regular season's polls only: the playoffs have none (user 12-22), and 2026's week-15 poll on file is never read */
const PL = Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(`public/data/polls-${SEASON}.json`, 'utf8')).weeks).filter(([w]) => Number(w) <= 14));
const pr = (t, w) => (PL[w].rank.find(x => x.teamId === t) || {}).rank;
ok('Bismuth 11th at 3-5, 5th by week 13', [pr(4, 9), pr(4, 13)], [11, 5]);
has('comeback', 4, '11th in the Coaches Poll at 3-5, 5th by week 13');
ok('BFT 6th at 0-2', pr(10, 3), 6);
ok('BFT 1st in the polls of weeks 8 to 14', [8, 9, 10, 11, 12, 13, 14].every(w => pr(10, w) === 1), true);
has('comeback', 10, '1st in every Coaches Poll since week 8');
ok('BFT: the 7-game win streak is said once', facts('comeback', 10).filter(f => /7 straight/.test(f)).length, 1);
ok('Motor City last in the poll after week 7', pr(2, 8), 12);
ok('Willys 1st preseason, 8th by week 11', [pr(6, 1), pr(6, 11)], [1, 8]);
ok('Wigglers last in 9 of 14 polls', Object.keys(PL).filter(w => pr(12, w) === 12).length + ' of ' + Object.keys(PL).length, '9 of 14');
has('disappoint', 12, '12th in 9 of 14 Coaches Polls');
ok('Lebron 1st after week 1, 9th by week 10', [pr(7, 2), pr(7, 10)], [1, 9]);
ok('Miners 2nd preseason, 12th a week later', [pr(9, 1), pr(9, 2)], [2, 12]);
// Willys had the top scorer, taken 1st overall
const st6 = W.WR[6].steal;
ok('Gibbs: Willys, round 1, 1st overall, RB1, 352.9', [st6.who, st6.r, st6.ov, st6.fp, st6.pts.toFixed(1)], ['Jahmyr Gibbs', 1, 1, 1, '352.9']);
has('disappoint', 6, '352.9 points from Jahmyr Gibbs');
// the Miners' run: 5-2 from week 4 to 10, then three losses
const span = (t, a, b) => { const r = res(t).filter(x => x.w >= a && x.w <= b); const w = r.filter(x => x.m > 0).length; return `${w}-${r.length - w}`; };
ok('Miners 5-2 in weeks 4 to 10', span(9, 4, 10), '5-2');
ok('Miners 5-5 after week 10, 5th in the next poll', [rec(9, 10), pr(9, 11)], ['5-5', 5]);
ok('Miners lost weeks 11 to 13', span(9, 11, 13), '0-3');
has('disappoint', 9, '5-2 in weeks 4 to 10, then lost 3 straight');
ok('Most Disappointing: no nominee has a green line (a good stat there is a setup, not praise)', AWARDS.find(a => a.k === 'disappoint').n.every(n => n.f.every(f => f[2] !== 'g')), true);
// coach of the year: the pickup and the moves, against Wrapped
[[10, 'Jared Goff', ''], [4, 'Jaguars D/ST', 'the '], [3, 'Jakobi Meyers', ''], [1, 'Jordan Love', ''], [8, 'Kyle Pitts Sr.', ''], [5, 'Anthony Richardson Sr.', '']].forEach(([t, who, the]) => {
  const pk = W.WR[t].pick, x = W.WX[t];
  ok(`${T[t].a}: best pickup ${who}`, pk.who, who);
  has('coy', t, `${pk.pts.toFixed(1)} points from $${pk.bid} pickup ${who}`);
});
// points for: the order of the nominees, a line on each, every figure green, no adds-and-trades line
const pfRank = t => 1 + Object.keys(T).filter(u => pf(u) > pf(t)).length;
ok('coach of the year: nominees in points-for order', coy.n.map(n => n.t), coy.n.map(n => n.t).slice().sort((x, y) => pf(y) - pf(x)));
coy.n.forEach(n => has('coy', n.t, `${pf(n.t).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} points for${pfRank(n.t) === 1 ? '' : ', ' + ordN(pfRank(n.t))}`));   // first carries a tag instead
ok('coach of the year: points for comes right after the seed', coy.n.every(n => /seed$/.test(n.f[0][0]) && /points for/.test(n.f[1][1])), true);
ok('coach of the year: every figure green', coy.n.every(n => n.f.every(f => f[2] === 'g')), true);
ok('coach of the year: no adds-and-trades line', coy.n.every(n => n.f.every(f => !/waiver adds/.test(f[1]))), true);
ok('coach of the year: the best trade goes in after points for', /f=\[f\[0\],f\[1\],bestTrade\(n\.t\)\]/.test(src), true);
ok('coach of the year: drawn in Coaching Metric order, the listed order (points for) until the scores are in (12-18)', [/\(a\.coach\?coachOrder\(a\.n\):a\.n\)\.map\(/.test(src), /return list\.slice\(\)\.sort\(\(x,y\)=>Number\(S\[y\.t\]\)-Number\(S\[x\.t\]\)\)/.test(src), /if\(!list\.every\(n=>S\[n\.t\]!=null/.test(src)], [true, true, true]);
ok('coach of the year: the strip has the Metric and all four parts, C1 points for first (12-18)', /\['Coaching Metric',rk\(sc\)\],\['Points For',rk\(part\('c1'\)\)\],\['Trade ROI',rk\(part\('c2'\)\)\],\['Waiver ROI',rk\(part\('c3'\)\)\],\['Lineup IQ',rk\(part\('c4'\)\)\]/.test(src), true);
ok('coach of the year: every Coaching Metric place shows, in green: the four parts in the strip, the Metric in a green tag hanging under them (12-18)', [/r\.cells\.filter/.test(src), /const \[cm,\.\.\.parts\]=r\.cells;/.test(src), /<b class="awb-up">\$\{ord\(k\)\}<\/b>/.test(src), /<div class="awb-cmtag"><small>\$\{cm\[0\]\}<\/small><b>\$\{ord\(cm\[1\]\)\}<\/b><\/div>/.test(src)], [false, true, true, true]);

// if they had played everyone every week: Wrapped's own record and place
const evLine = t => { const x = W.WX[t]; return `${x.evw}-${x.evl} playing everyone every week${x.evr === 1 || x.evr === Object.keys(T).length ? '' : ', ' + ordN(x.evr)}`; };   // first and last carry a tag
[10, 4, 3, 1, 8, 5].forEach(t => has('coy', t, evLine(t)));
[12, 9].forEach(t => has('disappoint', t, evLine(t)));
// rivals: whoever they played in weeks 12 to 14 of 2025, as the app reads them (rivalsFor);
// this season's meetings out of the saved live files, the results out of Wrapped
const S25 = JSON.parse(fs.readFileSync('public/data/season-2025.json', 'utf8'));
const own = Object.fromEntries(S25.teams.map(t => [t.id, t.primaryOwner || (t.owners || [])[0]]));
const rivals = t => S25.schedule.filter(m => [12, 13, 14].includes(m.matchupPeriodId) && m.home && m.away && (m.home.teamId === t || m.away.teamId === t)).map(m => m.home.teamId === t ? m.away.teamId : m.home.teamId);
const liveKeys = {};
const met = (t, r, w) => { const f = `public/data/live-${SEASON}-w${w}.json`; if (!fs.existsSync(f)) return false;
  const ks = liveKeys[w] || (liveKeys[w] = Object.keys(JSON.parse(fs.readFileSync(f, 'utf8'))));
  return ks.some(k => { const o = k.split('~'); return o.includes(own[t]) && o.includes(own[r]); }); };
const rivalRec = t => { const rv = rivals(t); let w = 0, l = 0, rw = 0, rl = 0;
  for (let wk = 1; wk <= 14; wk++) { if (!rv.some(r => met(t, r, wk))) continue; const g = res(t).find(x => x.w === wk); const won = g.m > 0;
    if (won) w++; else l++; if (wk >= 12) { if (won) rw++; else rl++; } }
  return `${w}-${l} against their rivals, ${rw}-${rl} in rivalry weeks`; };
[10, 4, 3, 1, 8, 5].forEach(t => ok(`${T[t].a}: three rivals, played again in weeks 12 to 14`, [rivals(t).length, [12, 13, 14].every((wk, i) => met(t, rivals(t)[i], wk))], [3, true]));
[10, 4, 3, 1, 8, 5].forEach(t => has('coy', t, rivalRec(t)));
// most disappointing: what got away, the bench, the close ones, the stars they had
const aw6 = WR[6].away, aw7 = WR[7].away, st7 = WR[7].steal, st9 = WR[9].steal;
ok('Willys traded Javonte Williams to the Mulligans after week 6: 123.3', [aw6.k, aw6.w, aw6.o, aw6.gem, aw6.raw], ['trade', 6, 'MCM', 'Javonte Williams', 123.3]);
has('disappoint', 6, '123.3 points Javonte Williams scored for the Mulligans after the trade');
ok('Lebron left the most on the bench: 224.3', [W.WX[7].left, Object.keys(T).every(t => W.WX[t].left <= W.WX[7].left)], [224.3, true]);
has('disappoint', 7, '224.3 bench points');
ok('Lebron traded Chuba Hubbard, RB2, to the Marathon Men in week 12: 96.7', [aw7.k, aw7.w, aw7.o, aw7.gem, aw7.raw, st7.who, st7.pos, st7.fp], ['trade', 12, 'MM', 'Chuba Hubbard', 96.7, 'Chuba Hubbard', 'RB', 2]);
// WHAT IF (public/data/whatif-2026.json, the page's own file): One Move Away and the moves that turned weeks
const WI = JSON.parse(fs.readFileSync(`public/data/whatif-${SEASON}.json`, 'utf8')).M;
const best = t => WI[t].best.join('-'), flips = t => WI[t].best[0] - WI[t].r[0];
ok('What If: real records match Wrapped', [6, 12, 7, 9].map(t => WI[t].r.join('-')), [6, 12, 7, 9].map(t => `${T[t].w}-${T[t].l}`));
ok('One Move Away: Willys 9-5, Wigglers 9-5, Lebron 10-4, Miners 7-7', [6, 12, 7, 9].map(best), ['9-5', '9-5', '10-4', '7-7']);
has('disappoint', 12, `${best(12)} with one better move in each of ${flips(12)} losses`);
has('disappoint', 7, `${best(7)} with one better move in each of ${flips(7)} losses`);
const move = (t, f) => WI[t].bad.find(f) || {};
const hill = move(6, x => x.k === 'bench' && x.w === 14 && x.who === 'Justice Hill');
ok('Willys week 14: Hill 12.9 on the bench over Estime 0.8, lost by 8.1, a playoff spot', [hill.x, hill.a, hill.b, hill.m, hill.flip, hill.po], ['Audric Estime', 12.9, 0.8, 8.1, true, 1]);
has('disappoint', 6, '12.9 bench points from Justice Hill in the week 14 loss');
has('disappoint', 6, '99% week 14 win chance, lost the playoff spot by 8.1');   // ESPN's own peak, not the model's 96% (user, 12-17)
// WEEK 14 WAS SAVED FROM SUNDAY 9:45 PM ET ON (12-17). Thursday and Sunday afternoon were rebuilt from ESPN's NFL
// play-by-play: each starter's points by the clock time of his plays, scaled to his ESPN final, defences scored live
// on points and yards allowed. Rebuilt readings carry no ESPN number (null); the saved ones are untouched.
{
  const L14 = JSON.parse(fs.readFileSync(`public/data/live-${SEASON}-w14.json`, 'utf8'));
  const own = {}; S25.teams.forEach(t => { own[t.primaryOwner] = t.id; });
  const SAVED = 29953605, SUN1 = Date.UTC(2026, 11, 13, 18) / 60000, SUN8 = Date.UTC(2026, 11, 14, 1) / 60000;
  const ks = Object.keys(L14);
  ok('week 14: all six games have their Sunday afternoon now', ks.map(k => L14[k].filter(r => r[0] >= SUN1 && r[0] <= SUN8).length >= 50), Array(6).fill(true));
  ok('week 14: rebuilt readings come before the saved ones and carry no ESPN number', ks.every(k => { const first = L14[k].findIndex(r => r[3] != null); return first > 0 && L14[k].slice(0, first).every(r => r[3] === null) && L14[k].every((r, i) => !i || r[0] > L14[k][i - 1][0]); }), true);
  ok('week 14: the saved Sunday night is untouched (Tinglers v Willys, 9:45 PM)', L14[ks.find(k => k.split('~').map(o => own[o]).sort().join() === '6,8')].find(r => r[0] === SAVED), [29953605, 88.76, 98.06, 0.11, 8.08, 11.47, 9.33, 11.32]);
  // the Willys' 99% is ESPN's own number, saved: Sunday night game, Q3 with about 6 minutes left, Packers up 30-20
  const kW = ks.find(k => k.split('~').map(o => own[o]).sort().join() === '6,8'), wFirst = own[kW.split('~')[0]] === 6;
  const espnW = r => Math.round(100 * (wFirst ? r[3] : 1 - r[3]));
  const peak = Math.max(...L14[kW].filter(r => r[3] != null).map(espnW));
  const first99 = L14[kW].find(r => r[3] != null && espnW(r) === peak);
  ok('ESPN\'s peak for the Willys in week 14 is the 99% on the ballot, first at 10:35 PM Sunday, up 97.96 to 89.46', [peak, first99[0] === Date.UTC(2026, 11, 14, 3, 35) / 60000, wFirst ? first99[1] : first99[2], wFirst ? first99[2] : first99[1]], [99, true, 97.96, 89.46]);
}
const wgT = move(12, x => x.k === 'trade' && x.w === 7 && x.o === 'BFT');
ok('Wigglers week 7 trade with BFT turned weeks 7, 10 and 11', [wgT.flip, (wgT.z || []).map(z => z.w)], [true, [7, 10, 11]]);
has('disappoint', 12, '3 losses from the week 7 trade with BFT');
const huT = move(7, x => x.k === 'trade' && x.w === 12 && (x.x || []).includes('Chuba Hubbard'));
ok('Lebron: the Hubbard trade turned weeks 12 and 14, lost by 3.9 and 4.9', [huT.flip, (huT.z || []).map(z => [z.w, z.m])], [true, [[12, 3.9], [14, 4.9]]]);
has('disappoint', 7, '2 losses from trading Chuba Hubbard, fantasy’s RB2');
const sha = move(9, x => x.k === 'bench' && x.w === 13 && x.who === 'Khalil Shakir');
ok('Miners week 13: Shakir 20 on the bench over Rodriguez, lost by 16.4', [sha.x, sha.a, sha.m, sha.flip], ['Chris Rodriguez Jr.', 20, 16.4, true]);
has('disappoint', 9, '20.0 bench points from Khalil Shakir in a week 13 loss');
ok('Wigglers 1-4 in games under 10', W.WX[12].close, [1, 4]);
has('disappoint', 12, '1-4 in games under 10 points');
ok('Miners had QB1, Joe Burrow: 296.3', [st9.who, st9.pos, st9.fp, st9.pts], ['Joe Burrow', 'QB', 1, 296.3]);
has('disappoint', 9, '296.3 points from Joe Burrow, fantasy’s top QB, and no playoffs');
// coach of the year: no Coaching Metric figures among the lines
ok('coy: no start/sit line', /liqLine|start\/sit/.test(src), false);
ok('no (What If) tags on any line (user, 12-17)', /\(What If\)/.test(src), false);
ok('every line kept short: 10 words or fewer after the figure (user, 12-17)', AWARDS.every(a => a.n.every(n => (n.f || []).every(f => f[1].split(/\s+/).length <= 10) && (n.notes || []).every(x => x[0].split(/\s+/).length <= 6))), true);
// FIRST OR LAST IN THE LEAGUE: every tag on a line, proved against all twelve teams
head('first or last in the league');
const CSS = fs.readFileSync('public/awards.css', 'utf8');
const ESPN = { 6: 1, 3: 2, 1: 3, 8: 4, 10: 5, 4: 6, 5: 7, 9: 8, 12: 9, 7: 10, 11: 11, 2: 12 };   // ESPN's draft-day board, read off mTeam 12-17
const ids = Object.keys(T).map(Number), wks = Object.keys(PL).map(Number);
const order = ids.slice().sort((a, b) => T[b].w - T[a].w || pf(b) - pf(a)), fin = t => 1 + order.indexOf(t);
const alone = (f, t) => ids.every(i => i === t || f(i) < f(t));                                   // t higher than everyone
const level = (f, t) => ids.every(i => f(i) <= f(t)) && ids.some(i => i !== t && f(i) === f(t));  // t level at the top
const tagOf = (k, t, s) => ((AWARDS.find(a => a.k === k).n.find(n => n.t === t) || {}).f || []).find(f => (f[0] + ' ' + f[1]).startsWith(s))?.[5];
const rrN = t => { const rv = rivals(t); let w = 0, rw = 0; for (let wk = 1; wk <= 14; wk++) { if (!rv.some(r => met(t, r, wk))) continue; const g = res(t).find(x => x.w === wk); if (g && g.m > 0) { w++; if (wk >= 12) rw++; } } return [w, rw]; };
const atOne = t => wks.filter(w => pr(t, w) === 1).length, atLast = t => wks.filter(w => pr(t, w) === 12).length;
const skid0 = t => { let n = 0; for (const g of res(t)) { if (g.m > 0) break; n++; } return n; };
const drop1 = t => Math.max(...wks.filter(w => PL[w - 1]).map(w => pr(t, w) - pr(t, w - 1)));
const tradeCost = t => Math.max(0, ...WI[t].bad.filter(m => m.k === 'trade').map(m => (m.z || []).length));
ok('BFT, Coach of the Year: no ESPN-climb tag and no rivalry-weeks tag (user, 12-17)', [tagOf('coy', 10, '1 seed'), tagOf('coy', 10, '4-2 against their rivals')], [undefined, undefined]);
ok('the links stand out: a box in the award colour, at full strength', [/\.awb \.awb-src\{[^}]*color:var\(--ac\);[^}]*border:1px solid var\(--ac2\);background:var\(--acs\)/.test(CSS), /\.awb \.awb-src\{[^}]*opacity/.test(CSS)], [true, false]);
ok('the standings behind the seeds and "finished 7th"', [[10, 8, 3, 5, 1, 4].map(fin), fin(6), fin(12)], [[1, 2, 3, 4, 5, 6], 7, 12]);
const PROOF = [
  // [award, team, line starts with, tag, true when the tag is earned]
  ['coy', 8, '2 seed', 'best:Biggest climb from the poll', alone(t => pr(t, 1) - fin(t), 8)],
  // the most points for in any season on record (user, 12-17): 2022's best was 1,952.6, and over 15 games
  ['coy', 10, '1,979.9 points for', 'best:All-Time Best', alone(pf, 10) && [2022, 2023, 2024, 2025].every(y =>
    JSON.parse(fs.readFileSync(`public/data/season-${y}.json`, 'utf8')).teams.every(x => x.record.overall.pointsFor < pf(10)))],
  ['coy', 10, '159.4 points from $3 pickup', 'best', alone(t => WR[t].pick ? WR[t].pick.pts : 0, 10)],
  ['coy', 10, '111-43 playing everyone', 'best', alone(t => W.WX[t].evw, 10)],
  ['coy', 8, '6-0 against their rivals', 'best', alone(t => rrN(t)[0], 8)],
  ['comeback', 10, '0-2 start, then won 7', 'best:Longest streak', alone(t => W.WX[t].streak.n, 10) && W.WX[10].streak.n === 7],
  ['comeback', 10, '1st in every Coaches Poll since week 8', 'best:Most weeks at No. 1', alone(atOne, 10)],
  // Wrapped saves each team's biggest comeback; Bi's and BFT's both bottom out at 0.1%, the floor
  ['comeback', 4, '0.1% week 10', 'tied:Tied biggest comeback', level(t => -(W.WX[t].back ? W.WX[t].back.mn : 1), 4) && W.WX[4].back.w === 10],
  // counted with the Schedule graph's own model in the browser, 12-17: MCM 5, then TING, WGLR and BFT 3 (no saved file holds it)
  ['comeback', 2, '5 wins from under 20% odds', 'best', true],
  // the Sportsbook's own count, live, 12-17
  ['commitment', 2, '66 Sportsbook bets', 'best', true],
  ['disappoint', 6, '#1 on ESPN', 'worst:Biggest fall from ESPN', alone(t => fin(t) - ESPN[t], 6) && ESPN[6] === 1],
  ['disappoint', 12, '4-10 and last, after an 0-4 start', 'worst', fin(12) === 12 && alone(skid0, 12) && skid0(12) === 4],
  ['disappoint', 12, '1,415.9 points for', 'worst', alone(t => -pf(t), 12)],
  ['disappoint', 12, '12th in 9 of 14', 'worst', alone(atLast, 12)],
  ['disappoint', 12, '47-107 playing everyone', 'worst', alone(t => -W.WX[t].evw, 12)],
  ['disappoint', 12, '9-5 with one better move', 'worst', alone(t => flips(t), 12)],
  ['disappoint', 12, '3 losses from the week 7 trade', 'worst:Costliest trade', alone(tradeCost, 12) && tradeCost(12) === 3],
  // BFT came back on KUNK in week 12 from the 0.1% floor; Bi did the same to TING in week 10, so the collapse is shared
  ['disappoint', 7, '99.9% week 12', 'tiedw:Tied worst collapse', [W.WX[10].back.w, W.WX[10].back.o, W.WX[4].back.o].join() === '12,7,8' && W.WX[10].back.mn === W.WX[4].back.mn && W.WX[4].back.mn <= 0.001],
  ['disappoint', 7, '224.3 bench points', 'worst', alone(t => W.WX[t].left, 7)],
  ['disappoint', 9, '2nd in the preseason poll, 12th a week later', 'worst:Biggest one-week drop', alone(drop1, 9) && pr(9, 1) === 2 && pr(9, 2) === 12],
];
PROOF.forEach(([k, t, s, tag, earned]) => ok(`${k} ${T[t].a}: "${s}…" tagged ${tag}, and earns it`, [tagOf(k, t, s), earned], [tag, true]));
const tagged = AWARDS.flatMap(a => a.n.flatMap(n => (n.f || []).filter(f => f[5]).map(f => `${a.k}|${n.t}|${f[0]} ${f[1]}`)));
ok('every tag on the ballot is one proved above', tagged.length === PROOF.length && tagged.every(x => PROOF.some(([k, t, s]) => x.startsWith(`${k}|${t}|${s}`))), true);
ok('Most Disappointing tags only the worst; the other awards only the best', AWARDS.every(a => a.n.every(n => (n.f || []).every(f => !f[5] || (a.k === 'disappoint' ? /^(worst|tiedw)/ : /^(best|tied)(:|$)/).test(f[5])))), true);
ok('no ranking left in the words where a tag says it', AWARDS.every(a => a.n.every(n => (n.f || []).every(f => !f[5] || !/(most|fewest|best|worst) in the league|, (1st|12th)$/.test(f[1])))), true);
ok('the live lines rank themselves against every team: activity and the best trade', [/lead\(n,each\)/.test(src), /lead\(\+b\.net\.toFixed\(1\),nets\)/.test(src), /function lead\(v,all\)\{ if\(!\(v>0\)\|\|!all\.length\) return null; const top=Math\.max\(\.\.\.all\); if\(v<top\) return null; return all\.filter\(x=>x===top\)\.length>1\?'tied':'best'; \}/.test(src)], [true, true, true]);

// SOURCES: every line links to the page that shows it, unless the app has no such page
const WC = fs.readFileSync('public/wrapped/cards.js', 'utf8'), APP = fs.readFileSync('public/app.js', 'utf8'), WIF = fs.readFileSync('public/whatif.js', 'utf8');
const TABS = Object.keys(eval('(' + APP.match(/const TAB_LABELS=(\{[^;]*\});/)[1] + ')'));
const NOSRC = [/draft-day board/, /guest co-host/, /group chat/, /intros/, /side bet/, /Punishment Czar/, /games under 10 points/];
const srcOk = x => { if (!x) return false; const [p, a, c] = x.split(':'); if (p === 'wrapped') return a === '@' && c != null && new RegExp(`(card|pl)\\([^,]*,'[^']*\\b${c}\\b`).test(WC); return TABS.includes(p) && (a == null || (a === '@' && (p === 'whatif' ? c == null : p === 'week' && (c == null || /^\d+$/.test(c))))); };
AWARDS.forEach(a => a.n.forEach(n => {
  (n.f || []).forEach(f => ok(`${a.k} ${n.t}: "${f[0]} ${f[1]}" ${NOSRC.some(r => r.test(f[1])) ? 'has no page, so no link' : 'links to ' + f[4]}`, NOSRC.some(r => r.test(f[1])) ? f[4] == null : srcOk(f[4]), true));
  (n.notes || []).forEach(x => ok(`${a.k} ${n.t}: "${x[0]}" ${NOSRC.some(r => r.test(x[0])) ? 'has no page' : 'links to ' + x[2]}`, NOSRC.some(r => r.test(x[0])) ? x[2] === undefined : srcOk(x[2]), true));
}));
ok('the live lines link too: activity and the best trade', [(src.match(/^  \['(Coaches Poll ballots|weekly pick slates|Ball Knowledge weeks|trade votes)',.*,'(standings|leaders|trades)'\],$/gm) || []).length, /'fa-right-left','trades'\]/.test(src)], [4, true]);
ok('a win chance opens that game on the Schedule, not Bad Beat (it shows luck, not odds)', [AWARDS.flatMap(a => a.n.flatMap(n => (n.f || []).filter(f => /win chance/.test(f[1])).map(f => f[4]))).sort(), /'badbeat'/.test(src)], [['week:@:10', 'week:@:12', 'week:@:14'], false]);
ok('the Schedule opens one game: the matchup card and the ballot share it', [/function schedOpenGame\(week,opp\)/.test(APP), /schedOpenGame\(n\.goWeek,n\.goOpp\);/.test(APP), /schedOpenGame\(Number\(b\)\)/.test(src)], [true, true, true]);
ok('the Coaching Metric strip links to its page', /\$\{srcHTML\('cm'\)\}<\/div>`/.test(src), true);
ok('no links inside a button: the nominee card is a box, the pick is its header button', [/<button[^>]*class="awb-n/.test(src), /<button type="button" class="awb-who"[^`]*<\/button>\s*\$\{top\}/.test(src)], [false, true]);
ok('a tap on a link opens the page and never picks the nominee', /const l=e\.target\.closest\('#aw-body \.awb-src'\); if\(l\)\{ e\.preventDefault\(\); goSrc\(l\.dataset\.src\); return; \}/.test(src), true);
ok('Wrapped opens on a team and a card', [/function wrapOpen\(t,c\)/.test(APP), /'\?t='\+encodeURIComponent\(t\)\+\(c!=null&&c!==''\?'&c='/.test(APP), /onclick="wrapOpen\(\)"/.test(fs.readFileSync('public/index.html', 'utf8'))], [true, true, true]);
ok('Wrapped reads the team and the card off its address, a card by number or by name', [/t=Number\(q\.get\('t'\)\);me=LG\.T\[t\]\?t:.*?;\{const c=q\.get\('c'\)\|\|'';if\(\/\^\[a-z\]\[a-z-\]\*\$\/\.test\(c\)\)want=c;else i=Number\(c\)\|\|0;\}/.test(WC), /if\(want\)\{const k=cards\.findIndex\(c=>c\.classList\.contains\(want\)\);if\(k>=0\)i=k;want=null;\} go\(/.test(WC)], [true, true]);
ok('every Wrapped line names its card, and each name is on one card only', ['evr', 'k-mvp', 'k-pick', 'k-sum'].map(k => (WC.match(new RegExp(`(card|pl)\\([^,]*,'[^']*\\b${k}\\b`, 'g')) || []).length), [1, 1, 1, 1]);
ok('the Wrapped cards say what the ballot says: MVP, best pickup, bench total', [WR[6].mvp[0].n, WR[9].mvp[0].n, facts('disappoint', 6).some(f => f.startsWith(`${WR[6].mvp[0].p.toFixed(1)} points from Jahmyr Gibbs`)), facts('disappoint', 9).some(f => f.startsWith(`${WR[9].mvp[0].p.toFixed(1)} points from Joe Burrow`)), W.WX[7].left, W.WX[7].lfr], ['Jahmyr Gibbs', 'Joe Burrow', true, true, 224.3, 1]);
ok('What If opens on a team', /window\.whatIfShow=function\(t\)\{ me=Number\(t\); yr=NOW;/.test(WIF), true);
ok('the Schedule opens on a team the way the app already does it', [/_schedTeam=String\(a\); _schedOpenKey=null;/.test(src), /let _schedTeam=/.test(APP), /let _schedOpenKey=/.test(APP)], [true, true, true]);
ok('Florida Man: great intros (user, 12-17)', AWARDS.find(a => a.k === 'commitment').n.find(n => n.t === 5).notes.map(x => x[0]).includes('Made great Ball & Chain intros'), true);

head('icons and colours');
const isIc = s => /^fa-[a-z0-9-]+$/.test(String(s || ''));
AWARDS.forEach(a => {
  ok(`${a.k}: a drawn emblem and a colour of its own`, [/<path|<rect|<circle/.test(ART[a.k] || ''), /^#[0-9A-F]{6}$/i.test(a.c || '')], [true, true]);
  ok(`${a.k}: an icon on every line`, a.n.every(n => (n.f || []).every(f => isIc(f[3])) && (n.notes || []).every(x => isIc(x[1]))), true);
});
ok('five different colours, five different emblems', [new Set(AWARDS.map(a => a.c.toLowerCase())).size, new Set(AWARDS.map(a => ART[a.k])).size], [5, 5]);
ok('the medals are drawn, not from the icon font', [/medal\(a\.icon|fa-envelope-circle-check/.test(src), AWARDS.some(a => 'icon' in a), /<i class="fa \$\{a\.icon\}/.test(src)], [false, false, false]);
ok('the emblems draw in the award colour only', Object.values(ART).every(x => !/#[0-9a-f]{3,6}"/i.test(x.replace('stroke="#171717"', ''))), true);
ok('the live lines carry icons too', [/'fa-ranking-star','standings'\],?\s*$/m.test(src), /'g','fa-right-left','trades',lead\(/.test(src)], [true, true]);

// commitment: what each line rests on
const cm = AWARDS.find(a => a.k === 'commitment');
ok('commitment: a stat on each nominee', cm.n.every(n => (n.f || []).length > 0), true);
ok('trade votes count only this season\'s trades', /tv_td_2026_/.test(src), true);

// punishment: the punishments stand on their own, no stats and no dropdown (user, 12-17)
const pun = AWARDS.find(a => a.k === 'punishment');
ok('punishment: no stats or notes on any nominee', pun.n.every(n => !(n.f || []).length && !(n.notes || []).length), true);
ok('punishment: each still says what the punishment was', pun.n.every(n => !!n.what), true);
ok('a nominee with nothing to show gets no dropdown', /if\(!fs&&!cm\) return '';/.test(src), true);

head('one write');
ok('one profile write in the file', (src.match(/gflPatchProfile\(/g) || []).length, 1);
ok('and it is only the ballot', /gflPatchProfile\(_me\.k1,obj\)/.test(src), true);

// A FIRST LOOK (user, 12-17): BFT and the Tinglers see it, signed in; nobody can send a ballot yet.
// The Mulligans too from 12-18 ("push the ballots live for the mulligans as well")
head('first look: three teams, no ballots');
const CFGSRC = fs.readFileSync('public/config.js', 'utf8');
ok('config (12-20): every team, casting on, open all of Sunday to 11:59 PM Central', /awardsBallot: \{ on: true, open: true, results: false, cast: true, closeAt: '2026-12-21T05:59:00Z' \}/.test(CFGSRC), true);
const gateSrc = (src.match(/const canSee=\(\)=>\{[\s\S]*?\};\nconst canCast=\(\)=>cfg\(\)\.cast!==false;/) || [''])[0];
const gate = (conf, me) => new Function('cfg', '_me', gateSrc + '\nreturn [canSee(), canCast()];')(() => conf, me);
const FL = { teams: [10, 8, 2], cast: false };
ok('signed in as BFT: sees it, cannot cast', gate(FL, { teamId: '10' }), [true, false]);
ok('signed in as the Tinglers: sees it, cannot cast', gate(FL, { teamId: 8 }), [true, false]);
ok('signed in as the Mulligans: sees it, cannot cast', gate(FL, { teamId: '2' }), [true, false]);
ok('every other team: hidden', [1, 3, 4, 5, 6, 7, 9, 11, 12].map(t => gate(FL, { teamId: String(t) })[0]), Array(9).fill(false));
ok('signed out: hidden', gate(FL, null), [false, false]);
ok('with no team list and casting on, everyone again', gate({}, null), [true, true]);
ok('hidden means the section is hidden, and no summary is left up', /sec\.hidden=!cfg\(\)\.on\|\|!canSee\(\); if\(sec\.hidden\)\{ _confirm=false; dlg\(\); return; \}/.test(src), true);
ok('cast() refuses while casting is off, before any write', /if\(_busy\|\|!canSee\(\)\|\|!canCast\(\)\|\|!AWARDS\.every\(a=>_pick\[a\.k\]\)\) return;[\s\S]*?gflPatchProfile/.test(src), true);
ok('the send button is a locked "Voting opens soon" with no data-cast', /!canCast\(\)&&\(last\|\|all\)\?`<button type="button" class="awb-btn awb-gold" disabled><i class="fa fa-lock"><\/i>Voting opens soon<\/button>`/.test(src), true);
ok('the to-do list does not chase a ballot nobody can send', /window\.awDone=\(\)=>!cfg\(\)\.on\|\|!canSee\(\)\|\|!canCast\(\)/.test(src), true);
ok('signing in or out repaints it', /function applyMe\(\)\{[\s\S]{0,400}awRender\(\)/.test(fs.readFileSync('public/app.js', 'utf8')), true);

// (user, 12-19) "a brief pop-up of a summary of who they voted for ... an option to proceed", "open until the Sunday games
// start ... so they can resubmit and change their votes", "On the BFT side of the app only ... who has voted for what award"
head('a summary before it is sent, open until Sunday kickoff, the ballot box for BFT (12-19)');
const closeSrc = (src.match(/function closeInfo\(\)\{[\s\S]*?\nconst isOpen=\(\)=>cfg\(\)\.open!==false&&!closedNow\(\);/) || [''])[0];
const openAt = (conf, live, lock, now) => new Function('cfg', '_liveInfo', 'cpLockInfo', 'SEASON', 'Date',
  closeSrc + '\nreturn isOpen();')(() => conf, live, () => lock, 2026, { now: () => now, parse: Date.parse });
const C15 = { closeWeek: 15, closeAt: '2026-12-20T18:00:00Z' }, SUN = Date.parse('2026-12-20T18:00:00Z');
ok('week 15 before Sunday kickoff: open', openAt(C15, { week: 15, season: '2026' }, { at: SUN, begun: false }, SUN - 3600e3), true);
ok('week 15 at Sunday kickoff: closed', openAt(C15, { week: 15, season: '2026' }, { at: SUN, begun: false }, SUN), false);
ok('a Sunday game already under way closes it whatever the clock says', openAt(C15, { week: 15, season: '2026' }, { at: SUN, begun: true }, SUN - 3600e3), false);
ok('a London morning: the schedule\'s own Sunday kickoff, not the 1pm fallback', openAt(C15, { week: 15, season: '2026' }, { at: SUN - 3.5 * 3600e3, begun: false }, SUN - 3600e3), false);
ok('week 16 and later: closed', openAt(C15, { week: 16, season: '2026' }, null, SUN - 864e5), false);
ok('no week in hand: closeAt decides', [openAt(C15, null, null, SUN - 1), openAt(C15, null, null, SUN)], [true, false]);
// (user, 12-20) "keep the award ballots open for the whole of today": no closeWeek, so Sunday kickoff no longer closes it
const ALLDAY = { closeAt: '2026-12-21T05:59:00Z' }, EOD = Date.parse(ALLDAY.closeAt);
ok('open all of Sunday: through kickoff and the games, closed at 11:59 PM Central',
  [openAt(ALLDAY, { week: 15, season: '2026' }, { at: SUN, begun: true }, SUN + 3600e3), openAt(ALLDAY, { week: 15, season: '2026' }, { at: SUN, begun: true }, EOD - 1), openAt(ALLDAY, { week: 15, season: '2026' }, null, EOD)], [true, true, false]);
ok('and the line under the ballot gives that time, not the Sunday games', /Number\(cfg\(\)\.closeWeek\)\?`You can change your ballot until the Sunday games kick off[\s\S]{0,80}:`You can change your ballot until \$\{w\|\|'voting closes'\}\.`/.test(src), true);
ok('open:false still closes it', openAt({ ...C15, open: false }, { week: 15, season: '2026' }, { at: SUN, begun: false }, SUN - 864e5), false);
ok('the cast button only opens the summary', /data-review \$\{all&&!_busy\?'':'disabled'\}/.test(src) && !/class="awb-btn awb-gold" data-cast/.test(src)
  && /if\(t\.dataset\.review!=null\)\{ if\(isOpen\(\)&&canCast\(\)&&AWARDS\.every\(a=>_pick\[a\.k\]\)\)\{ _confirm=true;/.test(src), true);
ok('only Confirm ballot sends it; Change picks, a tap outside and Escape put it back', [/if\(b&&b\.dataset\.dlgYes!=null&&!b\.disabled\)\{ cast\(\); return; \}/.test(src),
  /if\(\(b&&b\.dataset\.dlgNo!=null\)\|\|\(!b&&e\.target\.matches\('\[data-dlg-bg\]'\)&&!_busy\)\)\{ _confirm=false; render\(\); \}/.test(src),
  /e\.key==='Escape'&&_confirm&&!_busy/.test(src), (src.match(/cast\(\);/g) || []).length], [true, true, true, 1]);
ok('the summary shows all five picks', /function confirmHTML\(\)\{[\s\S]{0,400}\$\{rowsHTML\(a=>_pick\[a\.k\]\)\}/.test(src), true);
ok('cast() refuses once Sunday has kicked off, before any write', /if\(!isOpen\(\)\)\{ _confirm=_editing=false; render\(\); return; \}[\s\S]{0,600}gflPatchProfile/.test(src), true);
ok('a cast ballot can be changed only while open and casting', /function mineHTML\(p\)\{\n  const can=isOpen\(\)&&canCast\(\);/.test(src)
  && /if\(t\.dataset\.edit!=null\)\{ const p=mine\(\); if\(!p\|\|!isOpen\(\)\|\|!canCast\(\)\) return;/.test(src), true);
ok('changing it starts from the ballot already cast', /_pick=\{\}; AWARDS\.forEach\(a=>\{ const v=String\(p\[field\(a\.k\)\]\|\|''\); if\(nomOf\(a,v\)\) _pick\[a\.k\]=v; \}\)/.test(src), true);
ok('no "final once it is cast" line any more', /final once it is cast/.test(src), false);
ok('the ballot box is BFT\'s and, for now, the Tinglers\' (user, 12-21)', [/const seesBox=\(\)=>typeof _me!=='undefined'&&!!_me&&\(_me\.k1==='bft'\|\|Number\(_me\.teamId\)===8\);/.test(src), /function boxHTML\(\)\{\n  if\(!seesBox\(\)\) return '';/.test(src)], [true, true]);
const boxGate = new Function('_me', (src.match(/const seesBox=\(\)=>[^\n]*/) || [''])[0] + '\nreturn seesBox();');
ok('BFT and the Tinglers see it; another team, a signed-out page and a team named bft do not', [boxGate({ k1: 'bft', teamId: '10' }), boxGate({ k1: 'x', teamId: '8' }), boxGate({ k1: 'x', teamId: 8 }), boxGate({ k1: 'x', teamId: '5' }), boxGate({ k1: 'x', teamId: '1' }), boxGate(undefined), boxGate({ k1: 'x', teamId: 'bft' })], [true, true, true, false, false, false, false]);
ok('the box says nothing about who sees it (user, 12-19: "I don\'t want other managers to know at all")', /only BFT|BFT's alone|BFT ONLY|BFT account alone/i.test(src + fs.readFileSync('public/awards.css', 'utf8')), false);
ok('the box reads nothing on its own: its refresh is one tap', (src.match(/boxRefresh\(\); return;/g) || []).length === 1 && (src.match(/boxRefresh\(\)/g) || []).length === 2 && /async function boxRefresh\(\)\{\n  if\(_boxBusy\|\|\(typeof _fsQuota/.test(src), true);

head('the lines sit in a dropdown, closed to start (user, 12-17)');
ok('a nominee card holds the dropdown, not the lines', /\$\{top\}\$\{moreHTML\(a,n\)\}<\/div>`/.test(src), true);
ok('the dropdown holds the Coaching Metric places and every line', /fs=nomFacts\(a,n\), cm=a\.coach\?strip\(n\.t\):''[\s\S]{0,80}const body=cm\+`<div class="awb-fs">\$\{fs\}<\/div>`/.test(src), true);
ok('closed unless it was opened', /<details class="awb-more" data-more="\$\{k\}"\$\{_open\.has\(k\)\?' open':''\}>/.test(src), true);
ok('opening it is not a pick', /closest\('#aw-body \.awb-more>summary'\)\) return;/.test(src), true);
ok('an open one stays open when a pick redraws the ballot', /addEventListener\('toggle',[\s\S]{0,200}_open\.add\(d\.dataset\.more\)[\s\S]{0,60}_open\.delete\(d\.dataset\.more\)/.test(src), true);

head('the opening, on every award (user, 12-17)');
ok('every step of the ballot opens with it', /return `\$\{kickHTML\(\)\}\$\{preHTML\(\)\}\$\{stepsHTML\(\)\}/.test(src) && !/_step===0\?`<p class="awb-pre">/.test(src), true);
ok('it is the survey text, split only before the rule', /const cut=PREAMBLE\.lastIndexOf\('Remember,'\)/.test(src) && /PREAMBLE\.slice\(0,cut\)\.trim\(\)[\s\S]{0,60}PREAMBLE\.slice\(cut\)/.test(src), true);

console.log(NL + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
