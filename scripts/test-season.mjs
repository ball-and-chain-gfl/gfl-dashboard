/* HOW A TICKET IS ROUTED: WHICH SEASON, AND WEEKLY OR SEASON-LONG.

   Two questions decide whether a bet can ever be graded, and both used to have
   wrong answers. The season on the ticket has to be a season the site can look
   up, and a leg has to be recognised as weekly if it is going to close when the
   football starts and settle off that week's scoreboard.

   ── PART ONE ───────────────────────────────────────────────────────────────

   Every bet is stamped with sbSeason() when it is struck, and betGrade looks a
   ticket's results up by the season written on it. If those two ever disagree
   the bet cannot be graded, so it never settles and the stake never comes back
   — silently, with nothing on screen to say so.

   That is not hypothetical. sbSeason() used to read "any game has been played"
   as "this season is finished" and answer with the following year, from the
   first Thursday night of the season onward: bets struck during 2026 were
   stamped 2027, _seasonMeta['2027'] did not exist, and every leg graded null.
   These cases walk the real functions through a season so it cannot come back.

   Run against the shipped source, like the rest of the suite. */
import fs from 'fs';
const SRC = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8')
  .split(String.fromCharCode(13)).join('');

function grab(startsWith) {
  const i = SRC.indexOf(startsWith);
  if (i < 0) throw new Error('not found: ' + startsWith);
  let j = i, depth = 0, started = false;
  for (; j < SRC.length; j++) {
    const c = SRC[j];
    if (c === '{') { depth++; started = true; }
    else if (c === '}') { depth--; if (started && depth === 0) { j++; break; } }
    else if (c === ';' && !started && depth === 0) { j++; break; }
  }
  return SRC.slice(i, j);
}

const parts = [
  'const _CFG={};',                       /* nothing set: the calendar answers */
  grab('function nflSeasonYear(){'),
  grab('function sbSeason(){'),
  grab('function poSeasonDone(season){'),
  grab('function poFinalWeek(season){'),
  grab('const SB_PO='),
  grab('const sbPoMk='),
  grab('const weekDecided='),
  grab('const weekScored='),
  grab('function weeksOf(schedule){'),
  grab('function weekOver(byWeek,w){'),
  grab('function betLegWeek('),
  grab('function betWeekResult(leg,season,wk){'),
  grab('function betLegResult(leg,season){'),
  grab('const bucks2='),          /* betGrade rounds its payouts to the cent */
  grab('function betGrade(bet){'),
  /* The one-off head to head, lifted rather than retyped. Its pids and its
     week are the ones on the board, so the key-shape cases below break the day
     somebody edits it into a shape the grader cannot read. */
  grab('const SB_DUEL='),
];

const harness = `
let _seasonMeta={}, ALL_SEASONS=[], _finalsCache={};
/* Season-long legs settle off sbFinals, which is its own body of work; these
   cases are about the weekly path, so it answers "loaded" or "not loaded". */
const sbFinals=s=>(_seasonMeta[s]?{}:null);
const regEndOf=()=>14;
const byeGame=()=>false, byeTeams=()=>new Set();   /* playoff byes are test-byes.mjs's job */
/* The top-scorer markets read the lineups feed — what each started player
   scored, per team per week. Handed in rather than fetched. */
let _lineups=null;
const loadLineups=()=>{};
${parts.join('\n')}
return { set(m,all){_seasonMeta=m; ALL_SEASONS=all; _finalsCache={};},
         setLineups(L){_lineups=L;},
         sbSeason, betGrade, betWeekResult, betLegWeek, SB_DUEL };`;
const api = new Function(harness)();

let pass = 0, fail = 0;
const eq = (n, g, w) => {
  const a = JSON.stringify(g), b = JSON.stringify(w);
  if (a === b) { pass++; console.log('  ok   ' + n); }
  else { fail++; console.log('  FAIL ' + n + '\n         got  ' + a + '\n         want ' + b); }
};

/* A season as ESPN serves it: 14 one-week matchup periods for twelve teams,
   then a bracket of 4, 4 and 2 — byes for the top two seeds and the bottom two.
   `scoredThrough` is how many weeks are FINISHED; `withBracket` is whether ESPN
   has published the playoff rounds yet, which it does during the season rather
   than up front.

   A finished week carries a winner. That is what ESPN does and it is what the
   app now reads: `winner` is UNDECIDED from the day the schedule goes up until
   the scoring period closes, so a week with points on it and no winner is a
   week still being played. `liveThrough` says how far the scores have got
   WITHOUT the period being closed — Sunday afternoon of the week after
   scoredThrough, in other words, which is the case the old test could not
   express and the old code got wrong. */
function season(scoredThrough, withBracket = true, liveThrough = 0) {
  const schedule = [];
  const weeks = withBracket ? 17 : 14;
  for (let w = 1; w <= weeks; w++) {
    const games = w <= 14 ? 6 : (w === 17 ? 2 : 4);
    for (let g = 0; g < games; g++) {
      const done = w <= scoredThrough;
      const played = done || w <= liveThrough;
      schedule.push({
        matchupPeriodId: w,
        winner: done ? 'HOME' : 'UNDECIDED',
        home: { teamId: g * 2 + 1, totalPoints: played ? 120 - g : 0 },
        away: { teamId: g * 2 + 2, totalPoints: played ?  95 + g : 0 },
      });
    }
  }
  return { schedule, regEnd: 14 };
}

const ALL = ['2022', '2023', '2024', '2025', '2026'];
const finished = season(17);
const past = { 2022: finished, 2023: finished, 2024: finished, 2025: finished };
const at = (meta) => { api.set({ ...past, ...meta }, ALL); return String(api.sbSeason()); };

console.log('\n1. the book prices the season being played');
{
  eq('2026 not published yet — price 2026',        at({}), '2026');
  eq('2026 published, nothing kicked off',        at({ 2026: season(0, false) }), '2026');
  eq('week 1 played — still 2026',                at({ 2026: season(1, false) }), '2026');
  eq('mid-season — still 2026',                   at({ 2026: season(8, false) }), '2026');
  eq('week 14 done, no bracket yet — still 2026', at({ 2026: season(14, false) }), '2026');
  eq('bracket published, unplayed — still 2026',  at({ 2026: season(14, true) }), '2026');
  eq('one playoff round in — still 2026',         at({ 2026: season(15, true) }), '2026');
  /* ESPN draws the rounds one at a time, so on the Sunday of week 15 every
     fixture that exists has points on it, and the answer used to be 2027 until
     week 16 was drawn. The same on the Sunday of the final. */
  const upTo = (n, s) => ({ ...s, schedule: s.schedule.filter(m => m.matchupPeriodId <= n) });
  eq('week 15 all scored, week 16 not drawn — still 2026', at({ 2026: upTo(15, season(14, true, 15)) }), '2026');
  eq('week 15 closed, week 16 not drawn — still 2026',     at({ 2026: upTo(15, season(15, true)) }), '2026');
  eq('the final being played — still 2026',                at({ 2026: season(16, true, 17) }), '2026');
}

console.log('\n2. and moves on only once the season is actually over');
{
  eq('2026 complete — futures are 2027', at({ 2026: season(17, true) }), '2027');
}

console.log('\n3. a ticket struck mid-season settles');
{
  api.set({ ...past, 2026: season(1, false) }, ALL);
  const stamp = String(api.sbSeason());
  const leg = { mk: 'wk1-1-2-ml', pick: 'bft', pickLabel: 'BFT', odds: -150 };
  /* team 1 (home, 120) beat team 2 (away, 95) in week 1 */
  api.set({ ...past, 2026: Object.assign(season(1, false), {
    owners: { 1: 'bft', 2: 'bi', 3: 'dorm', 4: 'fman', 5: 'goob', 6: 'kunk',
              7: 'kw', 8: 'mcm', 9: 'mm', 10: 'mwm', 11: 'ting', 12: 'wglr' },
  }) }, ALL);
  eq('the stamp is the season being played', stamp, '2026');
  eq('the winning leg reads as won', api.betWeekResult(leg, stamp, 1), true);
  eq('and the ticket grades', api.betGrade({ season: stamp, stake: 50, payout: 83, legs: [leg] }),
    { status: 'won', ret: 83 });
  /* the regression itself: a season nothing can be looked up under */
  eq('a ticket stamped with an unknown season cannot grade',
    api.betGrade({ season: '2099', stake: 50, payout: 83, legs: [leg] }), null);

  /* AND NOT A MINUTE EARLY. Every fixture in week one has somebody on the
     board, ESPN has not closed the period, and the late window, Sunday night
     and Monday night are all still to be played. This used to read as a
     finished week and grade the ticket off a third of a Sunday. */
  const owners = { 1: 'bft', 2: 'bi', 3: 'dorm', 4: 'fman', 5: 'goob', 6: 'kunk',
                   7: 'kw', 8: 'mcm', 9: 'mm', 10: 'mwm', 11: 'ting', 12: 'wglr' };
  api.set({ ...past, 2026: Object.assign(season(0, false, 1), { owners }) }, ALL);
  eq('a week still being played does not settle', api.betWeekResult(leg, '2026', 1), null);
  eq('and its ticket stays open',
    api.betGrade({ season: '2026', stake: 50, payout: 83, legs: [leg] }), null);
  api.set({ ...past, 2026: Object.assign(season(1, false), { owners }) }, ALL);
  eq('once ESPN closes the week it settles', api.betWeekResult(leg, '2026', 1), true);
}

/* ── PART TWO ────────────────────────────────────────────────────────────────
   betLegWeek is what tells a weekly leg from a season one. The kickoff lock
   reads it, and so does grading: a leg it does not recognise is treated as a
   season future, which stays open through Sunday and settles off the standings.

   The lock used to test /-(ml|sp|tot)$/ instead, which is only the three
   markets written on a single fixture — so Top Score, the Donut, the FAAB
   ladder and By Team's Top Scorer stayed bettable all afternoon with the
   scoreboard in plain sight. Every key shape the board can emit is listed here
   so a new market cannot quietly join that set. */
console.log('\n4. every weekly market is recognised as weekly');
{
  const weekly=[
    ['wk5-1-2-ml',   'a fixture moneyline'],
    ['wk5-1-2-sp',   'a fixture spread'],
    ['wk5-1-2-tot',  'a fixture total'],
    ['wk5-high',     'top score'],
    ['wk5-low',      'low score'],
    ['wk5-close',    'closest game'],
    ['wk5-blow',     'biggest blowout'],
    ['wk5-player',   'top player'],
    ['wk5-donut',    'the donut'],
    ['fa4262921-5',  'a FAAB over/under'],
    ['ttbft-5',      "By Team's top scorer"],
  ];
  weekly.forEach(([mk,label])=>eq(label+' ('+mk+')', api.betLegWeek(mk), 5));
}

console.log('\n5. and no season future is mistaken for one');
{
  const seasonMarkets=['champ','last','firstring','playoffs','mostpf','fewpf',
    'mostpa','highweek','most150','most80','wins','pf','pa','topseed','botseed'];
  seasonMarkets.forEach(mk=>eq(mk+' is season-long', api.betLegWeek(mk), null));
}

/* ── PART THREE ──────────────────────────────────────────────────────────────
   Top Player and By Team's Top Scorer had no grading case at all: they returned
   null every time, which reads as "not finished yet", so the ticket stayed open
   for good and the stake never came back. Both settle off the lineups feed now.

   The field entry is the interesting one. "Anyone else" only means something
   against the names it was offered beside, and those come from projections that
   cannot be reproduced after the week — so the named pids ride along on the
   pick and settlement reads them back off the ticket. */
console.log('\n6. the top-scorer markets settle off who was started');
{
  const owners={1:'bft',2:'bi',3:'dorm',4:'fman',5:'goob',6:'kunk',
                7:'kw',8:'mcm',9:'mm',10:'mwm',11:'ting',12:'wglr'};
  /* week 5 fully played, so betWeekResult gets past its "is the week final" gate */
  const meta=Object.assign(season(5,false),{owners});
  api.set({...past, 2026:meta}, ALL);
  /* bft started 3001 for 31.5 — the best in the league that week. bi's best is
     3010 on 22.0, so bi's own market has a different winner from the league's. */
  api.setLineups({2026:{weeks:{5:{
    1:[['3001',31.5],['3002',12.0]],
    2:[['3010',22.0],['3011', 8.5]],
    3:[['3020',19.0]],
  }}}});
  const leg=(mk,pick)=>({mk,pickLabel:'',pick,odds:200});

  eq('league: the top scorer wins',      api.betWeekResult(leg('wk5-player','p3001'),'2026',5), true);
  eq('league: anyone else loses',        api.betWeekResult(leg('wk5-player','p3010'),'2026',5), false);
  eq('league: field wins when the top scorer was not named',
     api.betWeekResult(leg('wk5-player','field:3010-3020'),'2026',5), true);
  eq('league: field loses when he was',
     api.betWeekResult(leg('wk5-player','field:3001-3010'),'2026',5), false);

  eq("by team: bft's own best wins",     api.betWeekResult(leg('ttbft-5','p3001'),'2026',5), true);
  eq("by team: bi's best is bi's own",   api.betWeekResult(leg('ttbi-5','p3010'),'2026',5), true);
  eq('by team: another roster does not count',
     api.betWeekResult(leg('ttbi-5','p3001'),'2026',5), false);
  eq("by team: bi's field excludes only bi's names",
     api.betWeekResult(leg('ttbi-5','field:3011'),'2026',5), true);

  /* a tie at the top pays nobody and takes nothing */
  api.setLineups({2026:{weeks:{5:{1:[['3001',30.0],['3002',30.0]]}}}});
  eq('a tie at the top is a push',       api.betWeekResult(leg('ttbft-5','p3001'),'2026',5), 'push');
  eq('and the loser still loses',        api.betWeekResult(leg('ttbft-5','p3003'),'2026',5), false);

  /* ── A NAMED HEAD TO HEAD ──────────────────────────────────────────────
     The one-off duel rides the Pick 'Em key shape, wk<week>-pe<pid>_<pid>, so
     that it settles on machinery that already exists rather than on a bespoke
     branch nobody would remember to write into settle-bets too. Two pids, not
     three, which the -pe branch has always allowed. */
  api.setLineups({2026:{weeks:{5:{
    1:[['3001',18.4]],
    2:[['3002',11.2]],
  }}}});
  eq('duel: the higher started score wins',
     api.betWeekResult(leg('wk5-pe3001_3002','p3001'),'2026',5), true);
  eq('duel: and the other one loses',
     api.betWeekResult(leg('wk5-pe3001_3002','p3002'),'2026',5), false);

  /* a benched player has no started score, so he scores nothing here */
  api.setLineups({2026:{weeks:{5:{1:[['3001',4.0]]}}}});
  eq('duel: a benched opponent cannot win it',
     api.betWeekResult(leg('wk5-pe3001_3002','p3002'),'2026',5), false);
  eq('duel: so the one who played takes it, however small the score',
     api.betWeekResult(leg('wk5-pe3001_3002','p3001'),'2026',5), true);

  /* THE ONE THAT COULD STRAND A STAKE. Neither started, so there is no result
     to grade -- and this used to answer null, which means "not yet" and leaves
     the ticket open for good with the stake already gone. A generated group is
     drawn FROM the starters so it cannot reach this; a hand-named pair can. */
  api.setLineups({2026:{weeks:{5:{1:[['9999',12.0]]}}}});
  eq('duel: neither one started, so the stake comes back',
     api.betWeekResult(leg('wk5-pe3001_3002','p3001'),'2026',5), 'push');
  eq('duel: and it is a push for the other side too',
     api.betWeekResult(leg('wk5-pe3001_3002','p3002'),'2026',5), 'push');

  /* both played and tied: nobody outscored anybody */
  api.setLineups({2026:{weeks:{5:{1:[['3001',15.0],['3002',15.0]]}}}});
  eq('duel: a dead heat is a push', api.betWeekResult(leg('wk5-pe3001_3002','p3001'),'2026',5), 'push');

  /* the trio form still behaves exactly as it did */
  api.setLineups({2026:{weeks:{5:{1:[['3001',20.0],['3002',9.0],['3003',14.0]]}}}});
  eq('the three-player group is unchanged',
     api.betWeekResult(leg('wk5-pe3001_3002_3003','p3001'),'2026',5), true);
  eq('and its losers still lose',
     api.betWeekResult(leg('wk5-pe3001_3002_3003','p3003'),'2026',5), false);

  /* a missing feed is still "not yet", not a push -- the two must not blur */
  api.setLineups(null);
  eq('duel: no feed at all still leaves it open',
     api.betWeekResult(leg('wk5-pe3001_3002','p3001'),'2026',5), null);

  /* ── THE KEY THE BOARD WRITES IS THE KEY THE GRADER READS ───────────────
     Everything above proves the -pe branch settles a pair. None of it proves
     that the pair the board actually SELLS arrives in that shape, and that is
     the seam worth guarding: sbDuelMarket sorts the two ids into the key and
     betWeekResult splits them back out. Sort them differently, pad them,
     separate them with anything but an underscore, and the regex misses. A
     miss is not a loud failure -- the leg grades null, which reads as "not
     yet", so the ticket sits open for good with the stake already gone.

     So the key is rebuilt here exactly as the generator builds it, out of the
     shipped SB_DUEL, and graded against a feed carrying those same two ids. */
  {
    const D=api.SB_DUEL;
    const pids=D.pids.slice().sort((a,b)=>a-b);
    const key='wk'+D.week+'-pe'+pids.join('_');
    const [lo,hi]=pids;
    eq('the shipped duel names exactly two players', D.pids.length, 2);
    api.setLineups({2026:{weeks:{[D.week]:{
      1:[[String(lo),21.7]],
      2:[[String(hi),13.1]],
    }}}});
    eq('the key the board writes grades the winner',
       api.betWeekResult(leg(key,'p'+lo),'2026',D.week), true);
    eq('and it grades the loser',
       api.betWeekResult(leg(key,'p'+hi),'2026',D.week), false);
    /* and it is this season's board it is written for, not a stale one */
    eq('the duel is gated to a season the site can grade',
       ['2022','2023','2024','2025','2026','2027'].includes(String(D.season)), true);
  }

  /* the feed not being in yet is not a result */
  api.setLineups(null);
  eq('no lineups feed leaves it open',   api.betWeekResult(leg('wk5-player','p3001'),'2026',5), null);
  api.setLineups({2026:{weeks:{5:{1:[['3001',31.5]]}}}});
  eq('a field pick with no names recorded stays open',
     api.betWeekResult(leg('wk5-player','field'),'2026',5), null);
}
/* ── PART SEVEN ──────────────────────────────────────────────────────────────
   THE SPREAD IS SOLD ON BOTH SIDES NOW, and the number a ticket was struck at
   lives in its label rather than in its key. That was safe while only the
   favourite was on the board, because the sign was always a minus and could be
   assumed. A dog ticket reads '+6.5': the old pattern matched nothing, grading
   came back null, and null means "not finished", so the ticket would have sat
   open for good with the stake gone.

   Week 5 game one is bft 120, bi 95 — the favourite home by twenty-five. */
console.log('\n7. both sides of a fixture spread settle');
{
  const owners={1:'bft',2:'bi',3:'dorm',4:'fman',5:'goob',6:'kunk',
                7:'kw',8:'mcm',9:'mm',10:'mwm',11:'ting',12:'wglr'};
  api.set({...past, 2026:Object.assign(season(5,false),{owners})}, ALL);
  const MINUS='−';
  const sp=(who,label)=>({mk:'wk5-1-2-sp',pick:who+':sp',pickLabel:label,odds:-115});

  eq('the favourite covers a short number',
     api.betWeekResult(sp('bft','The Bryan Football Team '+MINUS+'6.5'),'2026',5), true);
  eq('and the dog does not',
     api.betWeekResult(sp('bi','Bismuth +6.5'),'2026',5), false);

  eq('the favourite fails a long number',
     api.betWeekResult(sp('bft','The Bryan Football Team '+MINUS+'30.5'),'2026',5), false);
  eq('and the dog covers it',
     api.betWeekResult(sp('bi','Bismuth +30.5'),'2026',5), true);

  /* exactly the margin is a push on either side */
  eq('the number landing on the margin pushes the favourite',
     api.betWeekResult(sp('bft','The Bryan Football Team '+MINUS+'25.0'),'2026',5), 'push');
  eq('and pushes the dog too',
     api.betWeekResult(sp('bi','Bismuth +25.0'),'2026',5), 'push');

  /* every ticket written before the dog side existed used a real minus sign,
     and a few of the oldest use a plain hyphen — both still read as giving */
  eq('an old minus-sign ticket is unchanged',
     api.betWeekResult(sp('bft','The Bryan Football Team '+MINUS+'6.5'),'2026',5), true);
  eq('a plain hyphen still means giving the points',
     api.betWeekResult(sp('bft','The Bryan Football Team -6.5'),'2026',5), true);

  /* the sign is read off the END of the label, because a team name may carry a
     dash of its own and used to swallow the match */
  eq('a hyphenated team name does not eat the number',
     api.betWeekResult(sp('bi','Bi-Coastal Bismuth +30.5'),'2026',5), true);

  eq('a label with no number at all stays open',
     api.betWeekResult(sp('bft','The Bryan Football Team'),'2026',5), null);
}


/* The kickoff lock, and the whole live-week model it belongs to, are covered
   in scripts/test-ratings.mjs: what a team is priced on, and when the board is
   open to price it. */
console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
