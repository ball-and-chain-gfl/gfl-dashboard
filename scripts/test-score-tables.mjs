/* TRADE ROI, WAIVER ROI AND LINEUP IQ, 2026 ON: one table, whose columns are the
   parts of the score and add up to it, and no paragraph above it.
   Run: node scripts/test-score-tables.mjs */
import fs from 'fs';
import { lifter, assemble } from './lib/lift.mjs';
const NL = String.fromCharCode(10);
let pass = 0, fail = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; console.log('  PASS  ' + name); return; }
  fail++; console.log('  FAIL  ' + name + NL + '          got  ' + g + NL + '          want ' + w); };
const head = t => console.log(NL + t);
const url = new URL('../public/app.js', import.meta.url), grab = lifter(url);
const M = assemble(grab, ['const scN=', 'const scC=', 'const scTd=', 'const scEnd=', 'const scShort=', 'const scMan=', 'const scKey=', 'const _scSort=', 'function scSortOf(k,end){', 'function scSort(k,col,end){',
  'const scInOrder=', 'const scHead=', 'function scTable(k,cols,rows,cur,pick){', 'const C2_COLS=', 'function c2Parts(d,rec){', 'function c2TableRow(t,bd){', 'function c2CardNeed(t,bd){',
  'const C3_COLS=', 'const C3_RANK=', 'const c3Mar=', 'function c3Parts(list){', 'function c3TableRow(t,bd){', 'function renderC3Repl(el,t,bd,opts){'],
['scN', 'scShort', 'scSort', 'scTable', 'C2_COLS', 'c2Parts', 'c2TableRow', 'c2CardNeed', 'C3_COLS', 'c3TableRow', 'renderC3Repl', 'set', 'drew'], [
  'let _teams=[{id:1,name:"Alpha"},{id:2,name:"Beta"},{id:3,name:"Gamma"}], _cmBreakdown={}, _ownerMap={}, _liqOpen={}, _c3Team="1";',
  'const set=b=>{ _cmBreakdown=b; }, drew=[], renderC2Breakdown=()=>drew.push("c2"), renderC3Breakdown=()=>drew.push("c3"), renderLineupIQ=()=>drew.push("liq");',
  'const cc=v=>v>0?"g":v<0?"r":"n", logoImg=id=>`<i data-logo="${id}"></i>`, sbTeamAb=(o,n)=>n.slice(0,2).toUpperCase(), playerImg=()=>"", pName=p=>"Player "+p, getSeason=()=>2026;'].join(NL));
const txt = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const order = h => [...h.matchAll(/class="sc-row sc-team[\s\S]*?data-logo="(\d)"/g)].map(m => m[1]);

head('numbers');
ok('a plus is signed, a minus is a real minus, and nothing is not "+0.0"', [M.scN(3.04), M.scN(-3.04), M.scN(0), M.scN(-0.04), M.scN(2.376, 2)], ['+3.0', '−3.0', '0.0', '0.0', '+2.38']);
ok('a phone gets the first initial; a defence keeps its name', [M.scShort('Christian Watson'), M.scShort('Broncos D/ST')], ['C. Watson', 'Broncos D/ST']);

/* team 1: two trades. A with team 2 (+12 got, 4 given up, $10 in), B with team 3 (−3 got, and one who would never have started) */
const p = (pid, pts, rec, k, n, raw, nx, week) => ({ pid, pts, rec, week, [k]: Array.from({ length: n }, (_, i) => i + 5), raw, nx });
const one = { c2: 1.29, c3: -2, detail: { c2Repl: true, c3League: { rate: 0.5 },
  tradesReceived: [p(11, 12, 'A', 'on', 2, 30, 18, 5), { faab: 10, pts: 3.9, rec: 'A', week: 5 }, p(12, -3, 'B', 'on', 1, 6, 9, 9)], tradesSent: [p(21, 4, 'A', 'cfw', 1, 14, 10, 5), p(31, -4, 'B', 'cfw', 0, 0, 0, 9)],
  waiverPickups: [{ pid: 41, week: 7, bid: 13, next: 3, margin: 10, pos: 'TE', starts: 2, vs: 5, cost: 5, c3: 0, byWeek: [{ w: 7, pts: 12, line: 5 }, { w: 8, pts: 3, line: 5 }] },
    { pid: 42, week: 9, bid: 40, next: 0, margin: 40, starts: 0, vs: 0, cost: 20, c3: -2, byWeek: [] }] } };
const two = { c2: 2, c3: 1, detail: { c2Repl: true, tradesReceived: [p(21, 20, 'A', 'on', 2, 30, 10, 5)], tradesSent: [], waiverPickups: [] } };
const three = { c2: 0, c3: -5, detail: { c2Repl: true, tradesReceived: [], tradesSent: [p(12, 0, 'B', 'cfw', 0, 0, 0, 9)], waiverPickups: [] } };
M.set({ 1: one, 2: two, 3: three });
const T = [{ id: 1, name: 'Alpha' }, { id: 2, name: 'Beta' }, { id: 3, name: 'Gamma' }], B = { 1: one, 2: two, 3: three };

head('the table');
const tab = M.scTable('c2', M.C2_COLS, T.map(t => M.c2TableRow(t, B[t.id])), '2', 'c2Pick');
ok('the parts in order, the score last, best score first', [txt(tab).slice(0, 27), order(tab)], ['Team Got Gave FAAB C2 ↓ 1 B', ['2', '1', '3']]);
ok('got, gave and FAAB add up to ten times the score', (q => [q.got, q.gave, q.faab, Math.round(q.c2 * 1000) / 1000])(M.c2Parts(one.detail)), [9, 0, 3.9, 1.29]);
ok('the team on show is picked out, and a tap or a key picks another', [(tab.match(/sc-team on"/g) || []).length, /onclick="c2Pick\(3\)" onkeydown/.test(tab)], [1, true]);
M.scSort('c2', 'got', 'c2'); const g1 = order(M.scTable('c2', M.C2_COLS, T.map(t => M.c2TableRow(t, B[t.id])), '2', 'c2Pick'));
M.scSort('c2', 'got', 'c2'); const g2 = order(M.scTable('c2', M.C2_COLS, T.map(t => M.c2TableRow(t, B[t.id])), '2', 'c2Pick'));
ok('a head sorts highest first, again turns it round, and only its own page redraws', [g1, g2, M.drew], [['2', '1', '3'], ['3', '1', '2'], ['c2', 'c2']]);

head('Trade ROI\'s card');
const c = M.c2CardNeed(T[0], one), body = c.split('<tbody').slice(1).map(txt);
ok('the season, then a trade a row, newest first, with who it was', [body.length, /Season \+9\.0 0\.0 \+3\.9 \+1\.29/.test(body[0]), /Wk 9 with Gamma/.test(body[1]), /Wk 5 with Beta/.test(body[2])], [3, true, true, true]);
ok('the newest is open, the rest wait for a tap', (c.match(/<tbody class="lc-w open"/g) || []).length === 1 && c.indexOf('lc-w open') < c.indexOf('Wk 9'), true);
ok('a man reads starts and his average against the next man\'s', [/2 starts · 15\.0 vs 9\.0 next man up/.test(txt(c)), /1 start if kept · 14\.0 vs 10\.0/.test(txt(c)), /wouldn’t have started/.test(c)], [true, true, true]);
ok('a man given up who would have helped is a minus in Gave; money is in FAAB', [/1 start if kept[^−]*— −4\.0 — −0\.40/.test(txt(c)), /\$10 0\.390 pts a dollar — — \+3\.9 \+0\.39/.test(txt(c))], [true, true]);
ok('no trades says so', /No trades this season/.test(M.c2CardNeed(T[2], { c2: 0, detail: {} })), true);

head('Waiver ROI');
const el = {}; M.renderC3Repl(el, T[0], one, ''); const w = el.innerHTML, rows = w.split('<tbody').slice(1).map(txt);
ok('the league first: vs the line, the overbid, what it cost, the score', /Team vs Line Overbid Cost C3 ↓/.test(txt(w)) && order(w).join() === '2,1,3', true);
ok('the season row is the pickups added up', /Season \+5\.0 \$50 −25\.0 −2\.00/.test(rows[0]), true);
ok('a pickup says his starts, the line he is against and when he came', [/2 starts vs TE18 · added wk 7 \+5\.0 \$10 −5\.0 0\.00/.test(rows[1]), /never started · added wk 9 0\.0 \$40 −20\.0 −2\.00/.test(rows[2])], [true, true]);
ok('...and opens onto the bid and each week, which add up to him', [/Bid \$13 next \$3 — \$10 −5\.0 −0\.50/.test(rows[1]), /Wk 7 12\.0 vs 5\.0 \+7\.0 — — \+0\.70/.test(rows[1]), /Wk 8 3\.0 vs 5\.0 −2\.0 — — −0\.20/.test(rows[1])], [true, true, true]);

head('no paragraphs');
const APP = fs.readFileSync(url, 'utf8'), cut = APP.slice(APP.indexOf('function renderC2Breakdown(){'), APP.indexOf("ONE TEAM'S CALLS, WEEK BY WEEK"));
ok('none of the three opens with a description, any season', /line-height:1\.6"><b>/.test(cut), false);
ok('Lineup IQ has no column the score leaves out', /vs Proj|liq-vp/.test(cut), false);
/* a key above every table, and it names every column the table has */
const APPJS = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const fn = (a, b) => APPJS.slice(APPJS.indexOf(a), APPJS.indexOf(b, APPJS.indexOf(a)));
for (const [what, from, to, cols] of [['Trade ROI', 'function renderC2Breakdown(){', 'function c2Pick', 'Got|Gave|FAAB|C2'], ['Waiver ROI', 'function renderC3Repl(', 'function renderC3Ratio', 'vs Line|Overbid|Cost|C3'], ['Lineup IQ', 'function renderLineupIQ(){', 'function liqTableHTML', 'Right|Usual|Cost|C4'], ['the overall list', 'function renderStatsCM(){', 'function cmSourceNote', 'Score|C1|C2|C3|C4']])
  ok(what + ': the key names every column', cols.split('|').filter(c => !fn(from, to).includes("['" + c + "',")), []);
/* What If's round faces were once called .pf, which is every points column in the app: they came out as 46px circles */
const CSS = ['whatif', 'playoffs', 'rootfor'].map(f => fs.readFileSync(new URL('../public/' + f + '.css', import.meta.url), 'utf8')).join(NL);
ok('no page\'s own stylesheet restyles the points columns', /\.pf(?![\w-])/.test(CSS), false);
console.log(NL + (fail ? 'FAILED  ' : 'ok  ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
