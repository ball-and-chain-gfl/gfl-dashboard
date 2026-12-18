/* WHAT SITS AT THE TOP OF THE HOMEPAGE.
 *
 * The stack under the video sorts on one rule: anything with business still
 * open rises, everything finished sinks, and ties break on the order of the
 * HOME_TODO registry. Your Forecast joined that stack and is a new kind of
 * card -- it is never outstanding, because it asks nothing of anybody. Being
 * first in the registry makes it the first of the FINISHED cards, so it leads
 * the page once the league has nothing left to ask you and gets pushed down by
 * anything that does.
 *
 * orderHomeTodo itself measures and animates real elements, so what is checked
 * here is the rule it sorts by, lifted with the registry.
 *
 * Run: node scripts/test-homeorder.mjs
 */
import { lifter, assemble } from './lib/lift.mjs';

const grab = lifter(new URL('../public/app.js', import.meta.url));

/* the registry's predicates reach for a dozen globals; every one is a stub the
   test drives, so each card can be put in either state on demand */
const PRELUDE = [
  'let S={cp:false,nt:false,pk:false,bk:false,aw:true,bkAsked:true,peOpen:false,daily:null,dwait:0};',
  /* the awards ballot (awards.js): done once your ballot is sent */
  'const awDone=()=>S.aw;',
  /* the daily drop: the pick'em card, and Ball Knowledge's daily mode */
  'const pkeOpen=()=>S.peOpen?[1]:[];',
  'const bkDailyAt=()=>S.daily;',
  'const bkDailyWaiting=()=>S.dwait;',
  'const _me={k1:"me"};',
  'let _cpJustSent=false;',
  'let _cpRows=[];',
  'const cpKey=()=>"cp_2026_w1";',
  'const ntDone=()=>S.nt;',
  'const pkSubmitted=()=>S.pk;',
  'const pkLocked=()=>false;',
  'const lpDone=()=>true;',
  'const lpLocked=()=>false;',
  'const bkQuestions=()=>S.bkAsked?[1,2,3]:[];',
  'const bkSubmitted=()=>S.bk;',
  'const setState=v=>{S={...S,...v};',
  '  _cpJustSent=!!S.cp; _cpRows=S.cp?[{id:"me","cp_2026_w1":"1"}]:[];};',
].join(String.fromCharCode(10));

const M = assemble(grab, ['const HOME_TODO=', 'const homeTodoRank=', 'const homeTodoCmp='],
  ['HOME_TODO', 'homeTodoCmp', 'setState'], PRELUDE);

/* the sort orderHomeTodo runs -- its own comparator, on ids alone */
function stack() {
  return M.HOME_TODO
    .map((t, i) => { let d = false; try { d = !!t.done(); } catch (e) {}
      return { id: t.id, d, done: d, i, sink: !!t.sinkWhenDone }; })
    .sort(M.homeTodoCmp);
}
const order = () => stack().map(r => r.id);
const outstanding = () => stack().filter(r => !r.d).map(r => r.id);

let pass = 0, fail = 0;
const ok = (name, got, want) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; return; }
  fail++;
  console.log('  FAIL  ' + name + '\n          got  ' + g + '\n          want ' + w);
};
const head = t => console.log('\n' + t);

const ALL_DONE = { cp: true, nt: true, pk: true, bk: true, aw: true };

head('the registry');
ok('Your Forecast is registered first', M.HOME_TODO[0].id, 'fc-sec');
ok('all eight cards are in the stack', M.HOME_TODO.length, 8);
ok('Who to Root For comes straight after it', M.HOME_TODO[1].id, 'rf-sec');
ok('then the awards ballot', M.HOME_TODO[2].id, 'aw-sec');

head('everything finished');
M.setState(ALL_DONE);
ok('nothing is outstanding', outstanding(), []);
ok('the forecast leads the page', order()[0], 'fc-sec');
/* cleared notifications have nothing left to show, so they go to the very
   bottom -- under Ball Knowledge -- rather than holding a slot above the picks */
ok('and the rest follow in registry order, notifications last',
  order(), ['fc-sec', 'rf-sec', 'aw-sec', 'cp-sec', 'pk-sec', 'pe-sec', 'bk-sec', 'nt-sec']);

head('seen notifications sink below everything finished');
M.setState({ ...ALL_DONE, bk: false });
ok('Ball Knowledge still open: it leads, and the notifications are still last',
  order(), ['bk-sec', 'fc-sec', 'rf-sec', 'aw-sec', 'cp-sec', 'pk-sec', 'pe-sec', 'nt-sec']);
M.setState({ ...ALL_DONE, pk: false, cp: false });
ok('whatever is outstanding, a cleared stack is the last card on the page',
  order()[order().length - 1], 'nt-sec');

head('the forecast is never outstanding');
[{}, ALL_DONE, { cp: false, nt: false, pk: false, bk: false }].forEach((s, i) => {
  M.setState({ ...ALL_DONE, ...s });
  ok('state ' + i + ': fc-sec is done', stack().find(r => r.id === 'fc-sec').d, true);
});

head('notifications with something to say go above it');
M.setState({ ...ALL_DONE, nt: false });
ok('nt-sec is outstanding', outstanding(), ['nt-sec']);
ok('and sits above the forecast', order().slice(0, 2), ['nt-sec', 'fc-sec']);

head('so does every other kind of unfinished business');
[['cp', 'cp-sec'], ['pk', 'pk-sec'], ['bk', 'bk-sec'], ['aw', 'aw-sec']].forEach(([k, id]) => {
  M.setState({ ...ALL_DONE, [k]: false });
  ok(id + ' rises above the forecast', order().slice(0, 2), [id, 'fc-sec']);
});

head('several at once');
M.setState({ cp: false, nt: false, pk: false, bk: false, aw: true, peOpen: true });
ok('all five outstanding, in registry order',
  order(), ['cp-sec', 'nt-sec', 'pk-sec', 'pe-sec', 'bk-sec', 'fc-sec', 'rf-sec', 'aw-sec']);
ok('the forecast, who to root for and a sent ballot are last when everything else wants something',
  order().slice(-3), ['fc-sec', 'rf-sec', 'aw-sec']);
M.setState({ cp: false, nt: false, pk: false, bk: false, aw: false, peOpen: true });
ok('an unsent ballot is outstanding with the rest, in registry order',
  order(), ['aw-sec', 'cp-sec', 'nt-sec', 'pk-sec', 'pe-sec', 'bk-sec', 'fc-sec', 'rf-sec']);

M.setState({ ...ALL_DONE, nt: false, pk: false, peOpen: false });
ok('two outstanding sit above it, finished ones below',
  order(), ['nt-sec', 'pk-sec', 'fc-sec', 'rf-sec', 'aw-sec', 'cp-sec', 'pe-sec', 'bk-sec']);

head('the daily drop, from week 10');
M.setState({ ...ALL_DONE, peOpen: true });
ok("a pick'em still open rises above the forecast", order().slice(0, 2), ['pe-sec', 'fc-sec']);
M.setState({ ...ALL_DONE, peOpen: false, daily: { week: 10, day: 2 }, dwait: 1 });
ok('a daily question waiting holds Ball Knowledge open, whatever the weekly flag says', outstanding(), ['bk-sec']);
M.setState({ ...ALL_DONE, bk: false, daily: { week: 10, day: 2 }, dwait: 0 });
ok('and none waiting is finished', outstanding(), []);
M.setState({ daily: null, dwait: 0 });

head('Ball Knowledge with no questions asked is finished, not outstanding');
M.setState({ ...ALL_DONE, bk: false, bkAsked: false });
ok('an empty set does not hold the page open', outstanding(), []);
ok('the forecast still leads', order()[0], 'fc-sec');

console.log('\n' + (fail ? 'FAILED  ' : 'ok  ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
