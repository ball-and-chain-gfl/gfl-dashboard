/* WHAT TAKES A PRICE OFF THE BOARD (user 12-07).
 *
 *   SEASON BETS       shut from a week's first kickoff until that week is over
 *                     and settled, the same window as the weekly board and the
 *                     share market (invLocked); they used to stay open all year
 *   ONE-SIDED LINES   -1000 or shorter is a result already in (BFT went -1900
 *                     to beat the Miners with Sunday played). Locked: both
 *                     sides of a two-way, only that team on an outright
 *   EVERY DOOR        the board's buttons, a tap, the slip when it is placed,
 *                     and a challenge sent to another manager all ask the same
 *                     sbMkShut
 *
 * Run: node scripts/test-sbshut.mjs
 */
import fs from 'node:fs';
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
const url = new URL('../public/app.js', import.meta.url);
const src = fs.readFileSync(url, 'utf8');

const M = assemble(lifter(url), [
  'function betLegWeek(mk){',
  'const SB_SHORT_MAX=',
  'const sbTooShort=',
  'const _sbShortOff=',
  'function sbMkShut(mk,pick){',
], ['sbMkShut', 'sbTooShort', '_sbShortOff', 'setWeek', 'setInv'],
  ['let _wkShut={}, _inv=false;',
   'const sbWeekLocked=(wk,mk)=>!!_wkShut[wk];',
   'const invLocked=()=>_inv;',
   'const setWeek=(wk,v)=>{_wkShut[wk]=v;};',
   'const setInv=v=>{_inv=v;};'].join(NL));

head('season bets shut while a week is played');
M.setInv(false); M.setWeek(14, false);
ok('between weeks a season future is open', M.sbMkShut('champ', 'owner1'), null);
M.setInv(true);
ok('with the week on the field it is shut', M.sbMkShut('champ', 'owner1'), 'week');
ok('...and so is a season win total', M.sbMkShut('wins', 'owner1:o'), 'week');
ok('the week ahead stays open while this one is played', M.sbMkShut('wk14-1-4-ml', 'owner1:ml'), null);
M.setWeek(13, true);
ok('the week being played is shut as before', M.sbMkShut('wk13-1-4-ml', 'owner1:ml'), 'week');
M.setInv(false);

head('one-sided lines');
ok('-1900 is too short', M.sbTooShort([-1900, 1100]), true);
ok('-1000 is the line', M.sbTooShort([-1000, 700]), true);
ok('-999 still bets', M.sbTooShort([-999, 650]), false);
ok('a long shot alone is not', M.sbTooShort([5000]), false);
ok('no price is not', M.sbTooShort([null, undefined]), false);
M._sbShortOff.add('wk14-1-4-ml|o1:ml'); M._sbShortOff.add('wk14-1-4-ml|o4:ml');
ok('a selection drawn locked for its price is shut, both sides', [M.sbMkShut('wk14-1-4-ml', 'o1:ml'), M.sbMkShut('wk14-1-4-ml', 'o4:ml')], ['short', 'short']);
ok('the same fixture\'s spread is not', M.sbMkShut('wk14-1-4-sp', 'o1:sp'), null);
M.setWeek(14, true);
ok('a week lock reads as the week, not the price', M.sbMkShut('wk14-1-4-ml', 'o1:ml'), 'week');

head('every door asks it');
const btn = src.slice(src.indexOf('function sbBtn('), src.indexOf('function sbDrift('));
ok('the button records a one-sided pair and draws it locked', [btn.includes("if(sbTooShort(pair||[odds])) _sbShortOff.add(mk+'|'+pick); else _sbShortOff.delete(mk+'|'+pick);"), btn.includes('const shut=sbMkShut(mk,pick);'), btn.includes("Off the board — too one-sided to bet")], [true, true, true]);
ok('two-ways pass both prices: moneylines, the ride card, yes/no, over/under', [
  src.split("'',[g.mlA,g.mlB])}").length - 1, src.includes("'Moneyline',[g.mlA,g.mlB])}"),
  src.split(',[p.yes,p.no])}').length - 1, src.split(',[p.over,p.under])}').length - 1], [2, true, 3, 2]);
ok('an outright passes only its own price', src.includes("sbDoneCell('Clinched'):sbBtn(m.key,m.title,p.owner,p.name,p.odds)}"), true);
ok('a tap, the slip and a challenge all ask sbMkShut', [
  src.includes('const mkWeek=betLegWeek(mk), shut=sbMkShut(mk,pick);'),
  src.includes('if(_slip.some(x=>sbMkShut(x.mk,x.pick))){'),
  src.includes("if(sbMkShut(leg.mk,leg.pick)){ _pvpErr='locked';")], [true, true, true]);
ok('nothing says season futures stay open any more', /Season futures stay open/.test(src), false);

console.log(NL + (fail ? 'FAIL' : 'ok') + '  ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
