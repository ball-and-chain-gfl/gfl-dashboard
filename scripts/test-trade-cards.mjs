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
  'let _tradeNeed=', 'function tradeNeedSide(season,rec,teamId){', 'const tradeSg=', 'function tradePairs(got,gave){', 'function tradeSideColors(edge){', 'const tradeValColor=', 'const tradeVal=', 'function tradeCell(x,gave,top){', 'function tradeWhy(name,x,gave){', 'function tradeCardNeed(tr){', 'function tradeFans(tr,W,L){', 'function tradeHeadHTML(tr){', 'function tradeCardPoints(tr){', 'function tradeVoteHTML(tr,winner,loser){'],
  ['tradeNeedSide', 'tradePairs', 'tradeSideColors', 'tradeValColor', 'tradeCardNeed', 'tradeCardPoints', 'setNeed'], [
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
const row = (a, b, na, nb, edge = 1) => ({ season: 2026, week: 5, edge, top: 12.2, a: { teamId: a, total: 10, players: [] }, b: { teamId: b, total: 90, players: [] }, na, nb, voteId: 'td:2026:1-2:5' });
const txt = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const card = P.tradeCardNeed(row(1, 2, A, B)), flip = P.tradeCardNeed(row(2, 1, B, A));
ok('the better side is on the left, however the trade was filed', [txt(card), txt(flip)].map(s => s.indexOf('T1') < s.indexOf('T2')), [true, true]);
/* every row: the side it sits on (w the winner's, l the other), the name, then what it did to each side. */
const rows = h => [...h.matchAll(/<(?:summary|div) class="tk-r( l)?">([\s\S]*?)<\/(?:summary|div)>/g)].map(m => [m[1] ? 'l' : 'w', (m[2].match(/<span class="tk-n">.*?<b>(?:<span class="tk-full">)?([^<]+)/) || [])[1], ...[...m[2].matchAll(/class="tk-c"><b[^>]*>([^<]*)/g)].map(c => c[1])]);
ok('each man and the money is on the card once, on the side that got him', rows(card), [['w', 'P11', '+12.2', '−7.0'], ['w', '$10', '+3.9', '−3.9'], ['l', 'P21', '−4.0', '+6.0']]);
ok('filed the other way round, it is the same card', rows(flip), rows(card));
const num = s => s === '—' ? 0 : Number(s.replace('−', '-'));
ok('a side adds up to the number at its head', [2, 3].map(j => +rows(card).reduce((s, r) => s + num(r[j]), 0).toFixed(1)), [A.net, B.net]);
ok('a tap shows the average and the next man\'s', [/T1 15\.1 a game · next man up 9\.0/.test(txt(card)), /T2 17\.0 a game if kept · next man up 10\.0/.test(txt(card))], [true, true]);
ok('starts are spelled out, and say so when they are only what he would have had', [...card.matchAll(/<small>(\d+ start[^<]*)<\/small>/g)].map(m => m[1]), ['2 starts', '1 start if kept', '1 start if kept', '1 start']);
ok('each side\'s players are under that team\'s name', [...card.matchAll(/class="tk-g( l)?"><b>(\w+ got)<\/b>|class="tk-n">.*?<b>(?:<span class="tk-full">)?([^<]+)/g)].map(m => m[2] || m[3]), ['T1 got', 'P11', '$10', 'T2 got', 'P21']);
ok('a man one side has no row for still shows', P.tradePairs([{ pid: 1, pts: 2 }], [{ pid: 3, pts: 1 }]).map(p => p.map(x => x && x.pid)), [[1, null], [null, 3]]);
ok('a plus is signed, money is a row, and the gap is named', [/\+12\.1/.test(card), /\$10/.test(card), /T1 by 17\.0/.test(txt(card))], [true, true, true]);
const votes = h => [...h.matchAll(/<div class="tv-side (tv-w|tv-l)">(\**)<\/div>/g)].map(m => m[2].length);
const fans = h => [...h.matchAll(/<div class="tk-f( l)?" role="img" aria-label="(\d+) voted for (\w+)">(\**)<\/div>/g)].map(m => [m[1] ? 'l' : 'w', m[3], Number(m[2]), m[4].length]);
ok('team 1\'s two votes stand under team 1, with no heading over them', [fans(card), /thought won/.test(card)], [[['w', 'T1', 2, 2], ['l', 'T2', 1, 1]], false]);
const closer = P.tradeCardNeed(row(1, 2, A, { ...B, net: 20 })); ok('team 2 comes out ahead: it takes the left, and its one vote goes with it', fans(closer), [['w', 'T2', 1, 1], ['l', 'T1', 2, 2]]);
const rgb = c => c.match(/\d+/g).map(Number), hue = e => P.tradeSideColors(e).map(rgb);
ok('even is one amber on both sides, the most lopsided is full green against full red', [hue(0), hue(1)], [[[244, 192, 77], [244, 192, 77]], [[74, 222, 128], [251, 113, 133]]]);
ok('the further apart, the greener one side and the redder the other, all the way', [.05, .2, .5, 1].map(hue).every(([w, l], i, all) => !i || (w[0] < all[i - 1][0][0] && l[1] < all[i - 1][1][1])), true);
ok('each side carries its own colour', [/--w:rgb\(74,222,128\);--l:rgb\(251,113,133\)/.test(card)], [true]);
ok('a bar is sized against the biggest number on the card', [...card.matchAll(/class="tk-b">(.*?)<\/span>/g)].map(m => [...m[1].matchAll(/width:([\d.]+)%/g)].map(x => Number(x[1]))), [[100, 57.4], [32, 32], [32.8, 49.2]]);
/* on points team 2 won 90 to 10, so the old card puts team 2 on the left -- and the votes go with the teams */
const old = P.tradeCardPoints({ ...row(1, 2), a: { teamId: 1, total: 10, players: [] }, b: { teamId: 2, total: 90, players: [] } });
ok('the old card still draws, with the same three votes under the same teams', [txt(old).indexOf('T2') < txt(old).indexOf('T1'), votes(old), /90% of post-trade points/.test(old)], [true, [1, 2], true]);
/* a player's number is its own colour, whichever side it is on: plus greener than amber, minus redder */
const tone = c => { const [r, g] = c.match(/\d+/g).map(Number); return g > r ? 'green' : r > g ? 'red' : 'even'; };
const nums = [...card.matchAll(/class="tk-c"><b style="color:([^"]+)">([^<]*)/g)].map(m => [m[2], m[1]]), bars = [...card.matchAll(/<i style="width:[\d.]+%;background:([^"]+)"/g)].map(m => m[1]);
ok('plus is green and minus is red, on either side', nums.map(([v, c]) => v[0] === '+' ? tone(c) === 'green' : tone(c) === 'red'), [true, true, true, true, true, true]);
ok('a bar is the colour of the number over it', bars, nums.map(n => n[1]));
const far = v => P.tradeValColor(v, 80).match(/\d+/g).map(Number);
ok('the bigger the number the stronger the colour, nothing is grey, and the smallest still reads', [far(80), far(-80), far(40)[0] < far(5)[0], far(-40)[1] < far(-5)[1], P.tradeValColor(0, 80), tone(P.tradeValColor(.2, 80)), tone(P.tradeValColor(-.2, 80))], [[74, 222, 128], [251, 113, 133], true, true, 'var(--text2)', 'green', 'red']);
ok('no wash behind the card', /\.tk(-[a-z]+)?(\.l)?\{[^}]*gradient/.test(fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8')), false);
const both = P.tradeCardNeed(row(1, 2, { ...A, net: 5 }, { ...B, net: 2 })), none = P.tradeCardNeed(row(1, 2, { ...A, net: -1 }, { ...B, net: -2 }));
ok('both ahead, both behind', [/Good for both/.test(both), /Bad for both/.test(none), /for both/.test(card)], [true, true, false]);
const APP = fs.readFileSync(url, 'utf8');
/* a defense is its team's logo, off the id ESPN gives it; the shield is only for one that will not load */
const I = assemble(grab, ['const headshotURL=', 'const NFL_TEAMS=', 'const defenseLogoURL=', 'function playerImg(pid,size,name){'], ['playerImg', 'defenseLogoURL', 'NFL_TEAMS'], ['const proxyLogo=u=>u;']);
ok('every NFL team\'s defense has a logo address, and nobody else does', [Object.keys(I.NFL_TEAMS).every(t => I.defenseLogoURL(-16000 - t, 38).includes('/nfl/500-dark/' + I.NFL_TEAMS[t].toLowerCase() + '.png')), I.defenseLogoURL(4241389, 38), I.defenseLogoURL(-16099, 38)], [true, null, null]);
const eagles = I.playerImg(-16021, 38, 'Eagles D/ST'), man1 = I.playerImg(4241389, 38, 'CeeDee Lamb'), lost = I.playerImg(null, 38, 'Eagles D/ST');
ok('the logo shows with the shield held back; a player keeps his photo; no id, the shield', [/phi\.png/.test(eagles) && /fa-shield-halved"[^>]*display:none/.test(eagles), /headshots/.test(man1), /fa-shield-halved/.test(lost) && !/<img|display:none/.test(lost)], [true, true, true]);
ok('the colours are set before the team filter, so a trade never changes colour', APP.indexOf('t.edge=') > 0 && APP.indexOf('t.edge=') < APP.indexOf('const _f=tradeFilterPair();', APP.indexOf('async function renderTradesTab')), true);
ok('a vote is filed by the trade, never by the score', /voteId:ntTradeVoteId\(season,tr\)/.test(APP) && !/ntTradeVoteId\([^)]*net/.test(APP), true);
ok('the page redraws when the score behind it lands', /_tradeNeed\[season\]=r\.breakdown;[\s\S]{0,160}_activeTab==='trades'\) try\{ renderTradesTab/.test(APP), true);
console.log(NL + (fail ? 'FAILED  ' : 'ok  ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
