/* THE TRADES PAGE, 2026 ON: each side graded as Trade ROI grades it, and the votes
   under the team they were cast for whichever side comes out ahead. */
import fs from 'fs';
import { lifter, assemble } from './lib/lift.mjs';
const NL = String.fromCharCode(10);
let pass = 0, fail = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; console.log('  PASS  ' + name); return; }
  fail++; console.log('  FAIL  ' + name + NL + '          got  ' + g + NL + '          want ' + w); };
const url = new URL('../public/app.js', import.meta.url), grab = lifter(url);
const P = assemble(grab, ["const TRADE_RED=", 'let _tradeSpread=', 'function mixHex(a,b,t){', 'function tradeShareColor(share){', 'function tradeShareTint(share){',
  'let _tradeNeed=', 'function tradeNeedSide(season,rec,teamId){', 'const tradeSg=', 'function tradePairs(got,gave){', 'function tradeCell(x,gave,win){', 'function tradeWhy(name,x,gave){', 'function tradeCardNeed(tr){', 'function tradeVoteLines(tr,W,L){', 'function tradeHeadHTML(tr){', 'function tradeCardPoints(tr){', 'function tradeVoteHTML(tr,winner,loser){'],
  ['tradeNeedSide', 'tradePairs', 'tradeCardNeed', 'tradeCardPoints', 'setNeed'], [
  'const setNeed=(s,b)=>{ _tradeNeed[s]=b; };', "let _tradeScope='season';", 'const tradeWhen=()=>"";',
  'const tradeTeamAvatar=()=>"", tradeTeamAb=(s,t)=>"T"+t, playerImg=()=>"", pName=p=>"P"+p, scShort=n=>n, _playerSpot={21:"TE"}, _ownerMap={};',
  'const ntVoteSides=()=>({a:1,b:1,c:2}), ntVoteTally=()=>({1:2,2:1}), voterTeamId=v=>v, ntCrest=()=>"*";'].join(NL));
const det = (got, sent) => ({ detail: { c2Repl: true, tradesReceived: got, tradesSent: sent } });
const man = (pid, pts, k, n, raw, nx) => ({ pid, pts, rec: 'x', [k]: Array.from({ length: n }, (_, i) => i + 5), raw, nx });
/* team 1 got P11 (+12.2 over 2 starts) and $10, and gave P21, who would have cost it 4; team 2 the other way round */
P.setNeed(2026, { 1: det([man(11, 12.2, 'on', 2, 30.2, 18), { faab: 10, pts: 3.9, rec: 'x' }, { ...man(99, 50, 'on', 1, 60, 10), rec: 'other' }], [man(21, 4, 'cfw', 1, 14, 10)]),
  2: det([man(21, 6, 'on', 1, 16, 10)], [man(11, 7, 'cfw', 1, 17, 10), { faab: 10, pts: 3.9, rec: 'x' }]) });
const A = P.tradeNeedSide(2026, 'x', 1), B = P.tradeNeedSide(2026, 'x', 2);
ok('a side is what it got less what it gave, this trade only', [A.net, B.net, A.got.length], [12.1, -4.9, 2]);
ok('no score yet, or a season before 2026: no side, so the old card draws', [P.tradeNeedSide(2025, 'x', 1), P.tradeNeedSide(2026, 'zzz', 1)], [null, null]);
const row = (a, b, na, nb) => ({ season: 2026, week: 5, a: { teamId: a, total: 10, players: [] }, b: { teamId: b, total: 90, players: [] }, na, nb, voteId: 'td:2026:1-2:5' });
const txt = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const card = P.tradeCardNeed(row(1, 2, A, B)), flip = P.tradeCardNeed(row(2, 1, B, A));
ok('the better side is on the left, however the trade was filed', [txt(card), txt(flip)].map(s => s.indexOf('T1') < s.indexOf('T2')), [true, true]);
/* every row: the name, then what it did to the first column's team and to the second's */
const rows = h => [...h.matchAll(/<(?:summary|div) class="tk-r">([\s\S]*?)<\/(?:summary|div)>/g)].map(m => [(m[1].match(/<b>(?:<span class="tk-full">)?([^<]+)/) || [])[1], ...[...m[1].matchAll(/class="tk-c[^"]*"><b[^>]*>([^<]*)/g)].map(c => c[1])]);
ok('each player and the money is on the card once, with both teams\' numbers', rows(card), [['P11', '+12.2', '−7.0'], ['$10 FAAB', '+3.9', '−3.9'], ['P21', '−4.0', '+6.0']]);
ok('filed the other way round, it is the same card', rows(flip), rows(card));
const num = s => s === '—' ? 0 : Number(s.replace('−', '-'));
ok('a column adds up to the number at its head', [1, 2].map(j => +rows(card).reduce((s, r) => s + num(r[j]), 0).toFixed(1)), [A.net, B.net]);
ok('a tap shows the average and the next man\'s', [/T1 2 starts · 15\.1 a game · next man up 9\.0/.test(txt(card)), /T2 1 if kept · 17\.0 a game · next man up 10\.0/.test(txt(card))], [true, true]);
ok('a man one side has no row for still shows', P.tradePairs([{ pid: 1, pts: 2 }], [{ pid: 3, pts: 1 }]).map(p => p.map(x => x && x.pid)), [[1, null], [null, 3]]);
ok('a plus is signed, money is a row, and the gap is named', [/\+12\.1/.test(card), /\$10/.test(card), /T1 by 17\.0/.test(txt(card))], [true, true, true]);
const votes = h => [...h.matchAll(/<div class="tv-side (tv-w|tv-l)">(\**)<\/div>/g)].map(m => m[2].length);
const lines = h => [...h.matchAll(/<div class="tk-vl"><b>(\w+)<\/b><span>(\**)<\/span><em>(\d+)<\/em>/g)].map(m => [m[1], m[2].length, Number(m[3])]);
ok('team 1\'s two votes are beside team 1 on the new card', lines(card), [['T1', 2, 2], ['T2', 1, 1]]);
/* on points team 2 won 90 to 10, so the old card puts team 2 on the left -- and the votes go with the teams */
const old = P.tradeCardPoints({ ...row(1, 2), a: { teamId: 1, total: 10, players: [] }, b: { teamId: 2, total: 90, players: [] } });
ok('the old card still draws, with the same three votes under the same teams', [txt(old).indexOf('T2') < txt(old).indexOf('T1'), votes(old), /90% of post-trade points/.test(old)], [true, [1, 2], true]);
const both = P.tradeCardNeed(row(1, 2, { ...A, net: 5 }, { ...B, net: 2 })), none = P.tradeCardNeed(row(1, 2, { ...A, net: -1 }, { ...B, net: -2 }));
ok('both ahead, both behind', [/Good for both/.test(both), /Bad for both/.test(none), /for both/.test(card)], [true, true, false]);
const APP = fs.readFileSync(url, 'utf8');
ok('a vote is filed by the trade, never by the score', /voteId:ntTradeVoteId\(season,tr\)/.test(APP) && !/ntTradeVoteId\([^)]*net/.test(APP), true);
ok('the page redraws when the score behind it lands', /_tradeNeed\[season\]=r\.breakdown;[\s\S]{0,160}_activeTab==='trades'\) try\{ renderTradesTab/.test(APP), true);
console.log(NL + (fail ? 'FAILED  ' : 'ok  ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
