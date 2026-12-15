/* Does the locker-room plant still keep time, and does it bill correctly?
 *
 * The plant used to be a one-way trip: six stages, thriving to dead, and it sat
 * dead until somebody watered it. It is a CYCLE now — a stage a day, dead on
 * the fifth, dead for two more, and on the seventh the league revives it and
 * charges the owner a Plant Revival Fee.
 *
 * That turns a decoration into part of the economy, which is why this suite
 * exists. Three things have to agree and none of them is written down anywhere:
 *
 *   the stage    what the locker room draws
 *   the fee      what bucksBalance takes off, every cycle, for ever
 *   the card     what the owner is told they were charged
 *
 * All three are DERIVED from one timestamp, so they cannot drift apart by being
 * updated at different times — but they can drift apart by being computed with
 * three slightly different pieces of arithmetic, which is exactly the failure
 * this catches. A balance that quietly bills $60 while the notification says
 * $20 is worse than either number being wrong on its own.
 *
 * As with the other suites the functions are lifted out of app.js by string
 * match rather than reimplemented, so a rename breaks this loudly instead of
 * letting the site and the tests drift apart.
 *
 * THIS IS THE ONLY SUITE THAT SEES THE FEE IN THE BALANCE. test-bank-egg also
 * lifts the real bucksBalance, but not plantFee — so its `try{...}catch{}`
 * around the charge swallows a ReferenceError and the term reads zero there.
 * That is the same defensive shape bucksIdleCost and invNetSpent already have
 * and it is deliberate, but it does mean a broken fee would pass over there.
 * Section 7 is where it would be caught.
 *
 *   node scripts/test-plant.mjs
 */
import fs from 'fs';

const SRC = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8')
  .split(String.fromCharCode(13)).join('');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  -> ' + extra : '')); }
};

/* The other suites stop a `const` grab at the first closing brace, which works
   until the declaration contains an object literal — and bucksCents does:

     const bucksCents=v=>bucks2(v)
       .toLocaleString(undefined,{minimumFractionDigits:2,...});

   The old rule stopped on the brace closing the options object and handed back
   a line missing its final ')'. The harness then failed to build with "missing
   ) after argument list", which points at the harness rather than at the grab
   that cut it in half.

   So: a `function` grab still ends at the brace closing its body, and anything
   else runs to the first semicolon that is outside every bracket. */
function grab(startsWith) {
  const i = SRC.indexOf(startsWith);
  if (i < 0) throw new Error('cannot find "' + startsWith + '" in app.js');
  const isFn = startsWith.slice(0, 8) === 'function';
  let j = i, curly = 0, paren = 0, sq = 0, opened = false;
  for (; j < SRC.length; j++) {
    const c = SRC[j];
    if (c === '{') { curly++; opened = true; }
    else if (c === '(') paren++;
    else if (c === '[') sq++;
    else if (c === '}') { curly--; if (isFn && opened && curly === 0) { j++; break; } }
    else if (c === ')') paren--;
    else if (c === ']') sq--;
    else if (c === ';' && !curly && !paren && !sq) { j++; break; }
  }
  return SRC.slice(i, j);
}

console.log('\n1. every declaration the plant needs is still there');
const NEEDED = [
  'const PLANT_STAGES=', 'const plantKey=',
  'const PLANT_STEP_MS=', 'const PLANT_DRY_STEPS=', 'const PLANT_DEAD_STEPS=',
  'const PLANT_CYCLE_STEPS=', 'const plantMsFor=', 'function plantStageOf(',
  'const PLANT_REVIVAL_FEE=', 'function bkPlant(', 'function plantRevivals(',
  'function plantFee(', 'let _bkNoPlant=',
  'function bucksBalance(',
  'const bucks2=', 'const bucksCents=', 'const bucksFmt=',
  'function ntPlants(', 'function plantDryLabel(',
  /* the replay, and the scope machinery it leans on */
  'let _bkAsOf=', 'const bkNow=', 'const bkEggTimes=', 'const bkBets=',
  'const bkEggCount=', 'const bkLots=', 'function bucksFor(', 'const betIsLive=',
  'const betsLiveAll=', 'function bucksStaked(', 'function bucksReturned(',
  'function invNetSpent(', 'function eggBucks(', 'function bucksIdleCost(',
  'function bucksBaseAt(', 'const PLANT_REPLAY_MAX=', 'function plantWalk(',
  'function plantRevivalCharges(', 'function plantForScope(', 'function plantFeeFor(',
  'function plantLastCharge(', 'function plantOutstanding(',
  /* the death record, so a watering can no longer un-happen one */
  'function plantDeathsIn(', 'const PLANT_NEWS_MS=', 'const PLANT_DEATHS_MAX=',
  'function plantDeathsOf(',
  'let _plantFeeCache=', 'function plantFeeKey(',
  /* a Build a Manager title, the bank's newest money */
  'const lsKey=', 'function realWeekStart(', 'const BAM_PRIZE=', 'const BAM_PRIZE_FROM=', 'const bamPaidKey=',
  'const bamPaidParse=', 'function bamPaidClean(', 'function bamWinTimes(', 'const bamPaidOf=', 'function bamPaidMine(',
  'const bkBamTimes=', 'function bamBucks(',
  /* and its achievements, paid the same way */
  'const bkAch=', 'function bamAchBucks(', 'const BAM_ACH_FROM=', 'const BAM_ACH=', 'const BAM_ACH_GRANTS=', 'const bamAchGrants=', 'const bamAchKey=', 'const bamAchBlank=',
  'const BAM_ACH_MAX=', 'function bamAchClean(', 'function bamAchMerge(', 'const bamAchOf=', 'let _bamAchMemo=',
  'function bamAchMine(', 'function bamAchPaid(',
];
const parts = {};
for (const n of NEEDED) {
  let got = null;
  try { got = grab(n); } catch (e) {}
  ok(n, !!got && got.length > n.length, got ? null : 'not found');
  parts[n] = got || '';
}

const DAY = 24 * 3600 * 1000;

/* ── the world app.js expects ───────────────────────────────────────────────
   Only what the plant actually touches. The balance's other terms are stubbed
   to zero so the fee is the only thing moving it — that is the whole point of
   pulling the real bucksBalance in rather than trusting that somebody wired the
   subtraction up. */
const harness = `
const TEST_PROFILE='test';
const leagueNow=(t=Date.now())=>t, newsNow=()=>Date.now(), seasonShut=()=>false;
let _CFG={plantTestMinutes:0, plantRevivalFee:20};
let _me={k1:'me'};
let _bkScope=null;
let _store={};
const localStorage={getItem:k=>(k in _store?_store[k]:null), setItem:(k,v)=>{_store[k]=String(v);}};
function setCfg(c){ _CFG=c; }
function setMe(m){ _me=m; }
function setWatered(t){ if(t==null) delete _store[plantKey()]; else _store[plantKey()]=String(t); }
function setScope(p){ _bkScope=p?{bets:[],eggs:0,lots:[],plant:p}:null; }
function setBamPaid(ts){ _store[(_me?_me.k1:'guest')+':bampaid']=JSON.stringify(ts||[]); }

/* ── A BANK WITH A HISTORY ──────────────────────────────────────────────────
   The replay is only worth testing against an allowance that CHANGES over
   time — a constant one makes every past instant look like the present and the
   whole thing passes without proving anything.

   So the allowance here is a schedule: a list of {from, amount}, read through
   bkNow. Point the bank at last Tuesday and it answers with last Tuesday's
   money. Everything else on the balance — stakes, returns, eggs, shares — is
   the real function lifted out of app.js, because filtering those to a moment
   is exactly what bucksBaseAt has to get right. */
let _sched=[{from:0,amount:100}];
function setAllowSchedule(rows){ _sched=rows; }
function setAllow(v){ _sched=[{from:0,amount:v}]; }
function bucksAllowance(){
  const now=bkNow();
  let v=0;
  _sched.forEach(r=>{ if(now>=r.from) v=r.amount; });
  return v;
}
const EGG_PRIZE=10;
let _eggs=new Set(), _lots=[], _bets=[];
function eggsFound(){ return _eggs; }
function invLots(){ return _lots; }
function betsMine(){ return _bets; }
function setEggs(ts){ _eggs=new Set(ts); }
function setLots(l){ _lots=l; }
function setBets(b){ _bets=b; }
function bucksIdleWeeks(){ return 0; }
function BUCKS_IDLE_COST(){ return 0; }

/* what a notification card needs to exist */
let _cpRows=[], _teams=[{id:7,name:'Dry Bones'}], _ownerMap={7:'own7'};
function setRows(r){ _cpRows=r; }
function ntStat(owner,name,value,label){ return 'STAT|'+value+'|'+label; }
/* the cards carry the poll rank for the week they are from now; this suite is
   about when a plant card fires, not what the rank was */
const ntWeekOf=()=>0;
const ntToday=()=>{const d=new Date(); d.setHours(0,0,0,0); return d.getTime();};
const ntDayOf=t=>{const d=new Date(t); d.setHours(0,0,0,0); return d.getTime();};

${NEEDED.map(n => parts[n]).join(';\n')}
module.exports={PLANT_STAGES,PLANT_STEP_MS,PLANT_DRY_STEPS,PLANT_DEAD_STEPS,
  PLANT_CYCLE_STEPS,plantMsFor,plantStageOf,PLANT_REVIVAL_FEE,bkPlant,
  plantRevivals,plantFee,plantFeeFor,plantLastCharge,plantWalk,bucksBalance,bucksFmt,plantDryLabel,
  ntPlants,setCfg,setMe,setWatered,setScope,setRows,setAllow,bucksBaseAt,plantForScope,
  plantRevivalCharges,setAllowSchedule,setEggs,setLots,setBets,bucksAllowance,
  plantDeathsIn,plantDeathsOf,plantOutstanding,PLANT_NEWS_MS,setBamPaid,bamBucks};
`;
const mod = { exports: {} };
let built = true;
try { new Function('module', harness)(mod); }
catch (e) { built = false; console.log('  FAIL harness does not build -> ' + e.message); fail++; }

if (built) {
  const M = mod.exports;
  const fresh = () => { M.setCfg({ plantTestMinutes: 0, plantRevivalFee: 20 }); M.setMe({ k1: 'me' }); M.setScope(null); M.setRows([]); M.setAllow(100);
    M.setEggs([]); M.setLots([]); M.setBets([]); M.setBamPaid([]); };
  /* a plant watered `d` days ago */
  const ago = d => Date.now() - d * DAY;
  const at = d => M.plantStageOf(ago(d), 'me');

  console.log('\n2. the clock is a day a stage, five to dead, two dead, seven round');
  ok('a stage is exactly one day', M.PLANT_STEP_MS === DAY, M.PLANT_STEP_MS);
  ok('six labels, five steps between them', M.PLANT_DRY_STEPS === 5 && M.PLANT_STAGES.length === 6);
  ok('it lies dead for two of them', M.PLANT_DEAD_STEPS === 2);
  ok('so a full cycle is seven days', M.PLANT_CYCLE_STEPS === 7
    && M.PLANT_CYCLE_STEPS * M.PLANT_STEP_MS === 7 * DAY);
  ok('a real plant is on the real clock', M.plantMsFor('me') === DAY);

  console.log('\n3. one stage a day, and both dead days are Dead');
  fresh();
  const want = ['Thriving', 'Healthy', 'Getting dry', 'Drooping', 'Wilting', 'Dead', 'Dead'];
  want.forEach((label, d) => {
    const st = at(d + 0.5);                       // mid-day, away from the boundary
    ok(`day ${d} is ${label}`, st.label === label, st.label + ' (stage ' + st.stage + ')');
  });
  ok('day 7 has come back to Thriving', at(7.5).label === 'Thriving', at(7.5).label);
  ok('never leaves the label list, four cycles deep', (() => {
    for (let h = 0; h < 28 * 24; h++) {
      const st = M.plantStageOf(Date.now() - h * 3600 * 1000, 'me');
      if (!st.label || st.stage < 0 || st.stage > 5) return false;
    }
    return true;
  })());

  console.log('\n4. the boundaries, where an off-by-one would live');
  ok('a minute short of day 5 is still Wilting', at(5 - 1 / 1440).label === 'Wilting');
  ok('day 5 exactly is Dead', at(5).label === 'Dead');
  ok('a minute short of day 7 is still Dead', at(7 - 1 / 1440).label === 'Dead');
  ok('day 7 exactly is Thriving again', at(7).label === 'Thriving');
  ok('and has one revival on it', at(7).revivals === 1, at(7).revivals);
  ok('a minute short of day 7 has none', at(7 - 1 / 1440).revivals === 0);

  console.log('\n5. revivals count every cycle, not just the first');
  [[0.5, 0], [4.9, 0], [6.9, 0], [7.1, 1], [13.9, 1], [14.1, 2], [28.1, 4], [365, 52]]
    .forEach(([d, n]) => ok(`day ${d} -> ${n} revival${n === 1 ? '' : 's'}`,
      at(d).revivals === n, at(d).revivals));

  console.log('\n6. a plant nobody ever watered is not billed for dying');
  fresh(); M.setWatered(null);
  const never = M.plantStageOf(null, 'me');
  ok('reads as thriving and fresh', never.stage === 0 && never.fresh === true);
  ok('with no revivals', never.revivals === 0);
  ok('and no fee', M.plantFee() === 0, M.plantFee());

  console.log('\n7. the fee: $20 a revival, off the balance, to the cent');
  fresh();
  [[3, 0], [6.9, 0], [7.1, 20], [14.1, 40], [28.1, 80]].forEach(([d, amt]) => {
    M.setWatered(ago(d));
    ok(`day ${d} costs ${amt}`, M.plantFee() === amt, M.plantFee());
  });
  M.setWatered(ago(7.1));
  ok('and it actually comes off bucksBalance', M.bucksBalance() === 80, M.bucksBalance());
  M.setWatered(ago(28.1));
  ok('four of them take $80 of a $100 allowance', M.bucksBalance() === 20, M.bucksBalance());
  M.setWatered(ago(60));
  ok('a balance never goes negative', M.bucksBalance() === 0, M.bucksBalance());
  ok('the fee is money, so never more than two decimals', (() => {
    for (let d = 7; d < 200; d += 0.37) {
      M.setWatered(ago(d));
      const f = M.plantFee();
      if (Math.round(f * 100) !== f * 100) return false;
    }
    return true;
  })());

  console.log('\n8. watering stops the meter');
  fresh(); M.setWatered(ago(30));
  ok('thirty days abandoned is $80', M.plantFee() === 80, M.plantFee());
  M.setWatered(Date.now());
  ok('watered just now is thriving', M.plantStageOf(Date.now(), 'me').stage === 0);
  ok('and charges nothing more', M.plantFee() === 0, M.plantFee());

  console.log('\n9. the fast test cycle animates but is never charged');
  fresh(); M.setCfg({ plantTestMinutes: 0.25, plantRevivalFee: 20 }); M.setMe({ k1: 'test' });
  M.setWatered(Date.now() - 10 * 60 * 1000);          // ten minutes = ~5 test cycles
  ok('a test plant is on the short clock', M.plantMsFor('test') === 15000);
  ok('and really has cycled', M.plantStageOf(Date.now() - 10 * 60 * 1000, 'test').revivals > 3);
  ok('but plantRevivals refuses to bill it', M.plantRevivals() === 0);
  ok('so the fee is zero', M.plantFee() === 0, M.plantFee());
  ok('and the balance is untouched', M.bucksBalance() === 100, M.bucksBalance());
  ok('while a REAL plant on the same page still pays', (() => {
    M.setCfg({ plantTestMinutes: 0.25, plantRevivalFee: 20 });
    return M.plantStageOf(ago(14.1), 'someone-else').revivals === 2;
  })());

  console.log('\n10. the fee can be switched off without stopping the plant');
  fresh(); M.setCfg({ plantTestMinutes: 0, plantRevivalFee: 0 }); M.setWatered(ago(14.1));
  ok('no fee configured, no charge', M.plantFee() === 0);
  ok('but it still died and came back twice', M.plantStageOf(ago(14.1), 'me').revivals === 2);

  console.log('\n11. somebody else\'s balance reads somebody else\'s plant');
  fresh(); M.setWatered(Date.now());                  // mine is spotless
  ok('unscoped, that is my plant and no fee', M.plantFee() === 0);
  M.setScope({ t: ago(21.1), id: 'them' });
  ok('scoped, it is theirs and it is $60', M.plantFee() === 60, M.plantFee());
  ok('and their balance is docked, not mine', M.bucksBalance() === 40, M.bucksBalance());
  M.setScope({ t: 0, id: 'them' });
  ok('a manager with no plant on file is not billed', M.plantFee() === 0);
  M.setScope(null);
  ok('and the scope comes back off cleanly', M.plantFee() === 0);

  console.log('\n12. how long it took, in words');
  ok('five days', M.plantDryLabel(5 * DAY) === '5 days', M.plantDryLabel(5 * DAY));
  ok('two days', M.plantDryLabel(2 * DAY) === '2 days', M.plantDryLabel(2 * DAY));
  ok('one day is singular', M.plantDryLabel(DAY) === '1 day', M.plantDryLabel(DAY));

  /* ── the card ─────────────────────────────────────────────────────────────
     The notification is the ONLY place a manager is told about the charge —
     there is no line item on the sportsbook — so a missing card is a silent
     $20. It matters as much as the arithmetic. */
  console.log('\n13. the cards: a public death, a private bill');
  const cards = (d, ownerId) => {
    M.setRows([{ id: ownerId || 'me', teamId: 7, plantWatered: d == null ? 0 : ago(d) }]);
    const out = []; M.ntPlants(out); return out;
  };
  fresh();
  ok('a plant three days dry says nothing', cards(3).length === 0);
  ok('a plant that has just died posts one card', (() => {
    const c = cards(5.5); return c.length === 1 && c[0].kind === 'plant';
  })());
  ok('and no bill, because it has not been revived yet', cards(5.5).every(c => c.kind !== 'revive'));
  ok('past day 7 there is a death AND a bill', (() => {
    const c = cards(7.5);
    return c.length === 2 && c.some(x => x.kind === 'plant') && c.some(x => x.kind === 'revive');
  })());
  ok('the bill says $20', (() => {
    const c = cards(7.5).find(x => x.kind === 'revive');
    return c && /\$20\.00/.test(c.body) && c.title === 'Plant Revival Fee';
  })(), JSON.stringify((cards(7.5).find(x => x.kind === 'revive') || {}).body));
  /* ── NO CARD MAY INVENT A NUMBER NOBODY WAS CHARGED ──────────────────────
     A revival costs $20 and is settled on the day. Multiplying the count by the
     fee produces a figure — $280 for fourteen — that has never been anybody's
     bill: fourteen separate charges, most of them settled at nothing, are not
     one $280 fee. An earlier card led with exactly that and told a manager they
     owed it. Nothing on a card may be arithmetic the bank never did. */
  ok('a fourteen-revival card never claims a $280 fee', (() => {
    M.setAllow(40);
    const c = cards(100).find(x => x.kind === 'revive');
    return c && !/\$280/.test(c.body) && !/\$280/.test(c.art);
  })(), JSON.stringify((cards(100).find(x => x.kind === 'revive') || {}).body));
  ok('the only figure on a card is the fee, whatever the account holds', (() => {
    for (let d = 7.2; d < 90; d += 1.7) {
      for (const had of [0, 5, 40, 1000]) {
        M.setAllow(had);
        const c = cards(d).find(x => x.kind === 'revive');
        if (!c) continue;
        const only = M.bucksFmt(M.PLANT_REVIVAL_FEE());
        const money = (c.body + ' ' + c.art).match(/\$[\d,]+\.\d\d/g) || [];
        if (!money.every(m => m === only)) return false;
      }
    }
    return true;
  })());

  console.log('\n14. the bill is only ever shown to the person paying it');
  fresh();
  ok('somebody else\'s plant still posts the death', (() => {
    const c = cards(7.5, 'them'); return c.some(x => x.kind === 'plant');
  })());
  ok('but never their bill', cards(7.5, 'them').every(x => x.kind !== 'revive'));
  M.setMe(null);
  ok('and a signed-out visitor sees no bill at all', cards(7.5, 'me').every(x => x.kind !== 'revive'));

  console.log('\n15. one card per run, not one per week away');
  fresh();
  ok('three weeks away is still two cards, not six', cards(21.5).length === 2, cards(21.5).length);
  /* ── THE CARD IS ONE EVENT, NOT A STATEMENT OF ACCOUNT ───────────────────
     A revival costs $20 and is settled the day it happens. Three weeks away is
     three of those, each already dealt with, and the card is about the one that
     just happened — so it reads $20, not $60. An earlier version totalled the
     run and then had to explain the total, which is a paragraph of arithmetic
     in place of a number. */
  ok('the card reports the revival that just happened, at $20', (() => {
    const c = cards(21.5).find(x => x.kind === 'revive');
    return c && /\$20\.00/.test(c.body) && !/\$60/.test(c.body);
  })(), JSON.stringify((cards(21.5).find(x => x.kind === 'revive') || {}).body));
  ok('and it is short — one sentence and a number', (() => {
    const c = cards(21.5).find(x => x.kind === 'revive');
    if (!c) return false;
    /* money out first: the decimal point in $20.00 is not the end of a
       sentence, and counting it as one is how this read three */
    const plain = c.body.replace(/<[^>]+>/g, ' ').replace(/\$[\d,]+\.\d\d/g, 'X')
      .replace(/\s+/g, ' ').trim();
    return plain.length < 110 && (plain.match(/\./g) || []).length <= 2;
  })(), JSON.stringify((cards(21.5).find(x => x.kind === 'revive') || {}).body));
  ok('a year away is STILL two cards', cards(365).length === 2, cards(365).length);

  console.log('\n16. the card and the balance never disagree');
  /* ONE SENTENCE, EVERY TIME. The card used to report whatever had actually
     been scraped together, which meant three different sentences for one event.
     A revival is a revival: same fee, same words, however rich the manager is
     and however many have piled up. */
  ok('every card, at every age and every balance, says the same thing', (() => {
    let seen = null;
    for (let d = 7.1; d < 120; d += 0.83) {
      for (const had of [0, 5, 40, 1000]) {
        M.setAllow(had); M.setWatered(ago(d));
        const c = cards(d).find(x => x.kind === 'revive');
        if (!c) return false;
        if (seen === null) seen = c.body;
        else if (c.body !== seen) return false;
      }
    }
    return !!seen && seen.indexOf(M.bucksFmt(M.PLANT_REVIVAL_FEE())) >= 0;
  })());
  ok('no fee configured means no card claiming one', (() => {
    M.setCfg({ plantTestMinutes: 0, plantRevivalFee: 0 });
    return cards(21.5).every(x => x.kind !== 'revive');
  })());
  ok('a test plant is never billed and never told it was', (() => {
    M.setCfg({ plantTestMinutes: 0.25, plantRevivalFee: 20 }); M.setMe({ k1: 'test' });
    M.setRows([{ id: 'test', teamId: 7, plantWatered: Date.now() - 10 * 60 * 1000 }]);
    const out = []; M.ntPlants(out);
    return out.every(x => x.kind !== 'revive');
  })());

  console.log('\n17. an id describes its own event, so a swipe stays swiped');
  fresh();
  const idsAt = d => cards(d).map(c => c.id);
  /* The id is the DEATH now, not the watering that led to it, which is what
     makes a swipe survive the owner watering. Two deaths in one history must
     still be two ids: watered fifteen days ago is a death on day 5 and another
     on day 12, and they are a week apart. (The old form of this compared
     cards(7.5) with cards(14.5), which is not two events in one history but two
     different histories whose latest death happens to land on the same
     instant - 7.5 minus 5 and 14.5 minus 12 are both 2.5 days ago.) */
  ok('successive deaths in one history are different ids', (() => {
    const t = ago(15);
    const ds = M.plantDeathsIn(t, 'me');
    return ds.length === 2 && ds[0] !== ds[1];
  })());
  ok('and the death id survives the owner watering', (() => {
    const t = ago(7.5);
    const died = M.plantDeathsIn(t, 'me')[0];
    /* before: derived off a live timestamp. after: read back off the record */
    const before = M.plantDeathsOf({ id: 'me', teamId: 7, plantWatered: t });
    const after = M.plantDeathsOf({ id: 'me', teamId: 7, plantWatered: Date.now(),
      plantDeaths: JSON.stringify([died]) });
    return before[before.length - 1] === died && after[after.length - 1] === died;
  })());
  /* Pinned to one timestamp rather than calling ago() twice. The first version
     asked for ago(9.5) on each side of the comparison, which is two different
     milliseconds and therefore two different ids — it passed only while both
     landed in the same one, and started failing the moment the card did enough
     work to cross a boundary. A test that depends on how fast the code is, is
     not testing what it says it is. */
  ok('the same plant gives the same ids twice running', (() => {
    const pinned = ago(9.5);
    const run = () => { M.setRows([{ id: 'me', teamId: 7, plantWatered: pinned }]);
      const o = []; M.ntPlants(o); return o.map(c => c.id); };
    return JSON.stringify(run()) === JSON.stringify(run());
  })());
  ok('a bill id names which revival it is', /:1$/.test(idsAt(7.5).find(i => i.startsWith('plr:'))),
    idsAt(7.5).find(i => i.startsWith('plr:')));
  ok('no card id is ever built off a negative cycle', (() => {
    for (let d = 5; d < 60; d += 0.11) {
      if (cards(d).some(c => /-1/.test(c.id))) return false;
    }
    return true;
  })());
  ok('a card is never dated in the future', (() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    for (let d = 5; d < 60; d += 0.29) {
      if (cards(d).some(c => c.day > today.getTime())) return false;
    }
    return true;
  })());

  /* ── A FEE BIGGER THAN THE BALANCE ────────────────────────────────────────
     bucksBalance floors its whole sum at zero, which is the same subtraction
     seen from the other side: a manager holding $5 against a $20 bill pays the
     $5 and stops. Nobody is ever taken below nought and nobody is ever billed
     for money they do not have.

     The clamp is one Math.max deep inside one function, and it protects every
     balance on the site. It is worth a section of its own precisely because it
     is that easy to lose in a refactor and that quiet when it goes. */
  console.log('\n18. a fee bigger than the balance waits, it does not part-pay');
  fresh();
  const pay = (had, days) => { M.setAllow(had); M.setWatered(ago(days));
    return { billed: M.plantFee(), took: M.plantFee(), left: M.bucksBalance() }; };

  let r = pay(100, 7.5);
  ok('$100 against a $20 fee pays it in full', r.took === 20 && r.left === 80,
    JSON.stringify(r));
  r = pay(20, 7.5);
  ok('exactly $20 pays exactly $20 and lands on nought', r.took === 20 && r.left === 0,
    JSON.stringify(r));
  r = pay(5, 7.5);
  /* WHOLE FEES ONLY. There is no such thing as a $5 revival, so $5 buys nothing
     and the manager keeps it until a whole fee is affordable. */
  ok('$5 against a $20 fee pays nothing and keeps the $5', r.billed === 0 && r.took === 0 && r.left === 5,
    JSON.stringify(r));
  r = pay(0, 7.5);
  ok('nothing in the account means nothing is taken', r.took === 0 && r.left === 0,
    JSON.stringify(r));
  r = pay(0, 28.5);
  ok('and four revivals against nothing is still nothing', r.billed === 0 && r.took === 0 && r.left === 0,
    JSON.stringify(r));
  r = pay(5, 28.5);
  ok('and four revivals do not make it any more affordable', r.took === 0 && r.left === 5, JSON.stringify(r));
  r = pay(25, 28.5);
  ok('$25 against four revivals settles exactly one', r.took === 20 && r.left === 5, JSON.stringify(r));

  ok('NO balance anywhere in the space is negative', (() => {
    for (let had = 0; had <= 300; had += 5)
      for (let d = 0; d < 400; d += 3.5) {
        M.setAllow(had); M.setWatered(ago(d));
        if (M.bucksBalance() < 0) return false;
      }
    return true;
  })());
  ok('and nothing is ever taken that was not there', (() => {
    for (let had = 0; had <= 300; had += 5)
      for (let d = 0; d < 400; d += 3.5) {
        M.setAllow(had); M.setWatered(ago(d));
        const took = M.plantFee();
        if (took < 0 || took > had + 1e-9) return false;
      }
    return true;
  })());

  console.log('\n19. and the card owns up to a part payment');
  fresh(); M.setAllow(5);
  const shortCard = (() => { M.setWatered(ago(7.5));
    M.setRows([{ id: 'me', teamId: 7, plantWatered: ago(7.5) }]);
    const o = []; M.ntPlants(o); return o.find(x => x.kind === 'revive'); })();
  ok('the card names the fee, not whatever happened to be free',
    shortCard && /\$20\.00/.test(shortCard.body) && !/\$5\.00/.test(shortCard.body),
    shortCard && shortCard.body);
  ok('and it says where the fee comes from',
    shortCard && /allowance/.test(shortCard.body), shortCard && shortCard.body);
  ok('the headline number is the fee', shortCard && shortCard.art.indexOf('|$20.00|') >= 0,
    shortCard && shortCard.art);

  /* NOTHING IN THE ACCOUNT IS A DELAY, NOT A PARDON. This card used to say
     the revival was free; it is owed instead, and the card has to say so or
     it becomes the one thing on the page disagreeing with the balance. */
  fresh(); M.setAllow(0);
  const freeCard = (() => { M.setWatered(ago(7.5));
    M.setRows([{ id: 'me', teamId: 7, plantWatered: ago(7.5) }]);
    const o = []; M.ntPlants(o); return o.find(x => x.kind === 'revive'); })();
  /* ONE SENTENCE, EVERY TIME. An empty account gets the same card a full one
     does, because it is the same event and the same fee - it just comes off
     the allowance a week later. This card used to have three endings and one
     of them called the revival FREE. */
  ok('an empty account gets the same sentence and the same fee',
    freeCard && /\$20\.00/.test(freeCard.body) && /allowance/.test(freeCard.body),
    freeCard && freeCard.body);
  ok('and it never calls a revival free', freeCard && !/free/.test(freeCard.body),
    freeCard && freeCard.body);
  ok('its headline is the fee, off the allowance',
    freeCard && freeCard.art.indexOf('|$20.00|') >= 0 && /allowance/.test(freeCard.art),
    freeCard && freeCard.art);

  fresh();
  const fullCard = (() => { M.setWatered(ago(7.5));
    M.setRows([{ id: 'me', teamId: 7, plantWatered: ago(7.5) }]);
    const o = []; M.ntPlants(o); return o.find(x => x.kind === 'revive'); })();
  ok('a manager who could pay is not told anything about being empty',
    fullCard && !/empty/.test(fullCard.body), fullCard && fullCard.body);
  ok('and the card reads $20.00 off the allowance',
    fullCard && /\|\$20\.00\|off your allowance$/.test(fullCard.art),
    fullCard && fullCard.art);

  /* ── THE CARD AND THE FEE READ THE SAME PLANT ────────────────────────────
     plantFee reads whichever plant is in scope, which unscoped is the one in
     localStorage; the card is describing one off the profile. plantSync only
     copies the server's value down when it is NEWER, so a device that has not
     synced holds nothing while the profile says the plant has died three times.
     Reading one and counting the other is a card that says a plant was revived
     three times for $0.00, and this is the arrangement that stops it. */
  fresh(); M.setAllow(500); M.setWatered(null);      // nothing on this device yet
  const synced = (() => {
    M.setRows([{ id: 'me', teamId: 7, plantWatered: ago(21.5) }]);
    const o = []; M.ntPlants(o); return o.find(x => x.kind === 'revive'); })();
  ok('a card still prices a plant this device has never seen',
    synced && /\$20\.00/.test(synced.body), synced && synced.body);
  ok('and it is not the $0.00 an unread localStorage would have given it',
    synced && !/\$0\.00/.test(synced.body), synced && synced.body);
  ok('the walk behind it saw all three revivals',
    M.plantForScope(ago(21.5), 'me', () => M.plantWalk().n) === 3,
    M.plantForScope(ago(21.5), 'me', () => M.plantWalk().n));

  /* ── A REVIVAL NOBODY COULD PAY FOR IS SETTLED, NOT DEFERRED ──────────────
     This is the difference between the fee being count x $20 and the fee being
     a walk through the revivals. Under the multiply, a manager sitting at zero
     still ran up $20 a week that nobody could see, and the debt came out of
     whatever landed next — two months away and the next two allowances were
     gone the moment they came back.

     Here each revival is charged against the money that was actually in the
     account on the day it happened, and whatever could not be paid then is
     never asked for again. The test that matters is the third one: money
     arrives AFTER a revival went unpaid, and the shortfall does not follow it
     in. */
  console.log('\n20. what cannot be paid yet waits for the money');
  const DAY_MS = DAY;
  fresh();

  /* poor the whole way through: $5, and it never grows */
  M.setAllow(5);
  const poor = d => { M.setWatered(ago(d)); return M.plantRevivalCharges(); };
  ok('one revival on $5 collects nothing yet', poor(7.5) === 0, poor(7.5));
  ok('four revivals on $5 still collects nothing', poor(28.5) === 0, poor(28.5));
  ok('fifty weeks on $5 still collects nothing', poor(351) === 0, poor(351));
  ok('and every penny of it is still owed',
    (() => { M.setWatered(ago(351)); const w = M.plantWalk();
      return w.paid === 0 && w.outstanding === w.owed && w.owed > 0; })());
  ok('the old arithmetic would have wanted $1,000 for that',
    Math.floor(351 / 7) * 20 === 1000);

  /* rich the whole way through: every revival paid in full */
  M.setAllow(1000);
  ok('four revivals with money pays all four', poor(28.5) === 80, poor(28.5));

  /* THE ONE THAT MATTERS: broke for the first revival, paid from then on */
  fresh();
  const t0 = ago(21.5);
  M.setAllowSchedule([{ from: 0, amount: 5 }, { from: t0 + 10 * DAY_MS, amount: 105 }]);
  M.setWatered(t0);
  const walked = M.plantRevivalCharges();
  /* THREE REVIVALS AT $20 IS $60 OWED, and $105 turned up along the way, so all
     three are collected. Being broke on the day is a delay now, not a pardon:
     the old walk charged each revival against the balance at that instant and
     forgave the rest, which came to $45 and let $15 go for good. */
  ok('the shortfall is collected later, not written off', walked === 60, walked);
  ok('which is every revival at the full fee', 3 * 20 === walked);

  /* the same, from nothing at all: the money arrives after every revival and
     still settles all of them */
  fresh();
  M.setAllowSchedule([{ from: 0, amount: 0 }, { from: t0 + 10 * DAY_MS, amount: 500 }]);
  M.setWatered(t0);
  ok('broke throughout, then paying for all of it when the money lands',
    M.plantRevivalCharges() === 60, M.plantRevivalCharges());
  /* and it can never take more than there is */
  fresh(); M.setAllow(25); M.setWatered(t0);
  ok('$25 against three revivals settles exactly one', M.plantRevivalCharges() === 20,
    M.plantRevivalCharges());
  ok('with the other two left standing as a debt',
    M.plantWalk().outstanding === 40, M.plantWalk().outstanding);
  ok('and the balance never goes under', M.bucksBalance() >= 0, M.bucksBalance());

  console.log('\n21. the past is read as the past, not as today');
  fresh();
  /* watered nine days ago, so its ONE revival landed two days ago - a full day
     before the money did. The first draft of this used a plant with a second
     revival sitting after the money arrived, which is charged and should be:
     the assertion was wrong, not the walk. */
  const t1 = ago(9);
  M.setAllowSchedule([{ from: 0, amount: 0 }, { from: Date.now() - DAY_MS, amount: 900 }]);
  M.setWatered(t1);
  /* THE DEBT DOES NOT CARE WHICH ORDER THEY HAPPENED IN. A revival that landed
     on an empty account is owed, and yesterday's money settles it today. This
     used to assert the opposite - that money arriving after the fact could
     never reach back - which was the pardon rule and is gone. */
  ok('money that arrives after the revival still pays for it',
    M.plantRevivalCharges() === 20, M.plantRevivalCharges());
  ok('and two revivals owe twice as much',
    (() => { M.setWatered(ago(15)); return M.plantRevivalCharges() === 40; })(),
    M.plantRevivalCharges());
  M.setWatered(t1);
  ok('bucksBaseAt reports the old balance, not the new one',
    M.bucksBaseAt(t1 + 7 * DAY_MS) === 0 && M.bucksBaseAt(Date.now()) === 900,
    M.bucksBaseAt(t1 + 7 * DAY_MS) + ' / ' + M.bucksBaseAt(Date.now()));
  ok('and the as-of lever is put back afterwards',
    M.bucksAllowance() === 900, M.bucksAllowance());

  console.log('\n22. an egg or a bet counts only from the moment it happened');
  fresh();
  const t2 = ago(21.5);
  M.setAllow(0);
  M.setEggs([t2 + 17 * DAY_MS]);                 // one $10 egg, found after revival 2
  M.setWatered(t2);
  /* The plant reads one balance now rather than replaying one per revival,
     so these point at bucksBaseAt itself - the as-of filtering still has to
     be right, it is just no longer the plant doing the asking. */
  ok('an egg found in week 3 is not in the balance in week 1',
    M.bucksBaseAt(t2 + 7 * DAY_MS) === 0, M.bucksBaseAt(t2 + 7 * DAY_MS));
  ok('and it is there once it has been found',
    M.bucksBaseAt(Date.now()) === 10, M.bucksBaseAt(Date.now()));
  fresh();
  M.setAllow(0);
  M.setEggs([t2 - DAY_MS]);                       // found before the plant was watered
  M.setWatered(t2);
  ok('an egg found before any of it is in the balance throughout',
    M.bucksBaseAt(t2 + 7 * DAY_MS) === 10, M.bucksBaseAt(t2 + 7 * DAY_MS));

  fresh();
  M.setAllow(200);
  M.setWatered(t2);
  /* a $100 stake placed on day 3 and lost, settled on day 17 */
  M.setBets([{ owner: 'me', status: 'lost', ts: t2 + 3 * DAY_MS,
    settledTs: t2 + 17 * DAY_MS, stake: 100, ret: 0 }]);
  ok('a stake is out of the balance from the day it was placed',
    M.bucksBaseAt(t2 + 7 * DAY_MS) === 100, M.bucksBaseAt(t2 + 7 * DAY_MS));
  M.setBets([{ owner: 'me', status: 'won', ts: t2 + 3 * DAY_MS,
    settledTs: t2 + 17 * DAY_MS, stake: 100, ret: 250 }]);
  ok('but its winnings are not, until it is graded',
    M.bucksBaseAt(t2 + 7 * DAY_MS) === 100, M.bucksBaseAt(t2 + 7 * DAY_MS));
  ok('and they are there afterwards',
    M.bucksBaseAt(t2 + 18 * DAY_MS) === 350, M.bucksBaseAt(t2 + 18 * DAY_MS));
  ok('a bet with no settle time on it is treated as not yet graded',
    (() => { M.setBets([{ owner: 'me', status: 'won', ts: t2 + 3 * DAY_MS,
      settledTs: 0, stake: 100, ret: 250 }]);
      return M.bucksBaseAt(t2 + 7 * DAY_MS) === 100; })());

  console.log('\n23. the replay is bounded and cached');
  fresh(); M.setAllow(100000);
  ok('a corrupt timestamp cannot spin the loop forever', (() => {
    M.setWatered(1);                              // 1970, i.e. ~2,900 revivals
    const t = Date.now();
    const v = M.plantRevivalCharges();
    return Date.now() - t < 4000 && v === 520 * 20;
  })());
  fresh(); M.setAllow(1000); M.setWatered(ago(28.5));
  ok('the same question twice gives the same answer',
    M.plantFee() === 80 && M.plantFee() === 80, M.plantFee());
  ok('and a changed balance is not served from the cache', (() => {
    const before = M.plantFee();
    M.setAllow(5);
    const after = M.plantFee();
    return before === 80 && after === 0;
  })());

  console.log('\n24. a Build a Manager title: $10 from the moment it was won, every one');
  fresh(); M.setWatered(null);
  const won = Date.now() - 2000;
  M.setBamPaid([won]);
  ok('a paid title is ten dollars in the balance', M.bucksBalance() === 110, M.bucksBalance());
  ok('it was not there before it was won', M.bucksBaseAt(won - 1000) === 100, M.bucksBaseAt(won - 1000));
  ok('and is from then on', M.bucksBaseAt(Date.now()) === 110, M.bucksBaseAt(Date.now()));
  M.setBamPaid([won, won + 1000, won + 1000]);
  ok('two titles are twenty dollars, and one written down twice is still one', M.bucksBalance() === 120, M.bucksBalance());
  M.setBamPaid([won]);
  M.setScope({ t: 0, id: 'them' });
  ok('somebody else\'s balance does not get yours', M.bamBucks() === 0, M.bamBucks());
  M.setScope(null);
  ok('a plant named off a profile is charged against the same bank, title and all',
    M.plantForScope(0, 'me', () => M.bucksBalance()) === 110, M.plantForScope(0, 'me', () => M.bucksBalance()));
  M.setWatered(ago(7.1));
  ok('and a revival comes off it like any other money', M.bucksBalance() === 90, M.bucksBalance());
}

console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
