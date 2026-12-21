/* ── B&C AWARDS ──────────────────────────────────────────────────────────────
   The league's yearly superlatives, voted on the homepage instead of a Google
   form (user, 12-17). Five awards, one vote each, sent as one ballot.

   A ballot is five fields on the voter's own profile, aw_<season>_<award>,
   each holding the id of a nominee below. Same home as the trade votes, so it
   needs no new collection and no new rules, and it is read out of the profile
   list the homepage already pulls for the Coaches' Poll: no read of its own.
   One write, when the ballot is sent.

   Nominees are team ids, never names (managers rename teams). Punishment
   nominees carry their own id because one manager is nominated twice.

   Results stay hidden until config.awardsBallot.results is set: until then a
   voter sees their own ballot and how many are in, nothing else. Voting closes
   when config.awardsBallot.open is false, or at the first Sunday kickoff of
   config closeWeek (closeInfo, below); until then a ballot can be sent again,
   and the newest one is the ballot. Classes are awb-. */
(function(){
'use strict';
const esc=s=>takesEsc(String(s==null?'':s)), $=(s,r)=>(r||document).querySelector(s);
const SEASON=2026;
const cfg=()=>((typeof _CFG!=='undefined'&&_CFG)||window.GFL_CONFIG||{}).awardsBallot||{};
const showResults=()=>!!cfg().results;
/* A FIRST LOOK (user, 12-17): config teams names who sees the section at all, by team id and signed in;
   config cast:false lets them pick but never send, here and in cast() below. */
const canSee=()=>{ const t=cfg().teams; if(!Array.isArray(t)) return true;
  const me=(typeof _me!=='undefined'&&_me)||null; return !!me&&t.map(Number).includes(Number(me.teamId)); };
const canCast=()=>cfg().cast!==false;
/* OPEN UNTIL THE SUNDAY GAMES START (user, 12-19: "I do want the ballot to be open until the Sunday games start ... so
   they can resubmit and change their votes"). config closeWeek names the NFL week whose first Sunday kickoff closes it,
   on the Coaches' Poll's own clock (cpLockInfo): a London morning, a schedule not yet in, a Sunday game already under
   way are answered the same way for both. config closeAt is the time to fall back on when the week is not in hand,
   and a later week means it has closed. With no closeWeek, closeAt alone is the close (user, 12-20: "keep the award
   ballots open for the whole of today": 11:59 PM Central, Sunday 12-20). */
function closeInfo(){
  const c=cfg(), wk=Number(c.closeWeek)||0, fb=Date.parse(c.closeAt||'')||0;
  let i=null; try{ i=(typeof _liveInfo!=='undefined'&&_liveInfo)||(typeof liveWeekInfo==='function'?liveWeekInfo():null); }catch(e){}
  if(wk&&i&&i.week){ const se=Number(i.season), w=Number(i.week);
    if(se>SEASON||(se===SEASON&&w>wk)) return {at:fb||1,begun:true};
    if(se===SEASON&&w===wk&&typeof cpLockInfo==='function'){ try{ const l=cpLockInfo(); if(l&&l.at) return l; }catch(e){} } }
  return fb?{at:fb,begun:false}:null;
}
const closedNow=()=>{ const l=closeInfo(); return !!l&&(!!l.begun||Date.now()>=l.at); };
const isOpen=()=>cfg().open!==false&&!closedNow();
/* the closing time in the reader's own clock, "Sun 1:00 PM", or '' when there is none to give */
const closeWhen=()=>{ const l=closeInfo(); if(!l||l.begun||!(l.at>1)) return '';
  try{ return new Date(l.at).toLocaleString('en-US',{weekday:'short',hour:'numeric',minute:'2-digit'}); }catch(e){ return ''; } };
const untilLine=()=>{ const w=closeWhen();
  return Number(cfg().closeWeek)?`You can change your ballot until the Sunday games kick off${w?` (${w})`:''}.`:`You can change your ballot until ${w||'voting closes'}.`; };
/* who sees the ballot box: BFT, and for now the Tinglers too, by their team (8), not their login (user, 12-21: "also
   make that section visible to the tinglers, but only them. For the time being") */
const seesBox=()=>typeof _me!=='undefined'&&!!_me&&(_me.k1==='bft'||Number(_me.teamId)===8);

/* ── the ballot ──
   A fact is [value, words, tone, icon]. The words finish the value's sentence,
   so a line reads alone. Tone: g good, r bad, n neither. A note is [words, icon].
   Each award wears its own colour (c) and medal (icon); the colour runs through
   its medal, title, rules, picked plate and the icons on its lines. */
const AWARDS=[
  /* the punishments stand on their own: no stats and no dropdown (user, 12-17) */
  {k:'punishment', name:'Punishment of the Year', c:'#FF8A4C',
   d:'This award goes to the best punishment performance of the year.',
   n:[
    {id:'p1', t:12, ic:'fa-clapperboard', what:'Re-Enactment: White Lotus Scene'},
    {id:'p2', t:7,  ic:'fa-pepper-hot', what:'Hot and Spicy: Double Pepper'},
    {id:'p3', t:2,  ic:'fa-clapperboard', what:'Re-Enactment: Milk Boy'},
    {id:'p4', t:8,  ic:'fa-beer-mug-empty', what:'Side Bet Pour: Suit Beer Pour'},
    {id:'p5', t:2,  ic:'fa-beer-mug-empty', what:'Side Bet Pours: Sauce, Milk, Buzz Ball, Beer'},
   ]},
  {k:'commitment', name:'League Commitment Award', c:'#6FB4FF', activity:true,
   d:'This award goes to the manager that has shown the most exceptional league engagement, commitment, and dedication to the GFL week in and week out.',
   n:[
    {id:'2', t:2, f:[['66','Sportsbook bets','g','fa-coins','book','best'],['4','side bet pours paid','n','fa-beer-mug-empty'],['39','GFL Seasons head-to-head games, 3rd most','g','fa-football','season']],
     notes:[['Kept the group chat going','fa-comments'],['A Hot Takes regular','fa-fire','takes']]},
    {id:'5', t:5, f:[['Wk 10','Ball & Chain guest co-host','g','fa-microphone'],['234','Ball Knowledge IQ, 3rd in the league','g','fa-graduation-cap','leaders'],['30','Build a Manager titles since Nov. 6, tied 3rd','g','fa-dice','bam']],
     notes:[['Our glorious Punishment Czar','fa-gavel'],['Made great Ball & Chain intros','fa-film'],['A group chat fixture','fa-comments']]},
   ]},
  {k:'comeback', name:'Comeback Team of the Year', c:'#3DD6B5',
   d:'This award goes to the team that has beaten all the odds and was able to mount the best comeback over the course of the regular season.',
   n:[
    {id:'4', t:4, f:[['3-5','after week 8, then won 4 straight','r','fa-list-ol','week:@'],['11th','in the Coaches Poll at 3-5, 5th by week 13','r','fa-ranking-star','standings'],['0.1%','week 10 win chance, and won','g','fa-percent','week:@:10','tied:Tied biggest comeback']]},
    {id:'10', t:10, f:[['0-2','start, then won 7 straight','r','fa-list-ol','week:@','best:Longest streak'],['1st','in every Coaches Poll since week 8','g','fa-ranking-star','standings','best:Most weeks at No. 1'],['1 of 2','playoff teams ever under .500','n','fa-flag-checkered','standings']]},
    {id:'2', t:2, f:[['5','wins from under 20% odds','g','fa-percent','week:@','best'],['2-5','and last after week 7','r','fa-list-ol','standings'],['4-3','the rest of the way','g','fa-arrow-trend-up','week:@']]},
   ]},
  {k:'disappoint', name:'Most Disappointing Team', c:'#A895FF',
   d:'Awarded to the manager whose team fell furthest below expectations this year.',
   n:[
    {id:'6', t:6, f:[['#1','on ESPN’s draft-day board, finished 7th','n','fa-tv',null,'worst:Biggest fall from ESPN'],['1st','in the preseason poll, 8th by week 11','n','fa-ranking-star','standings'],['352.9','points from Jahmyr Gibbs, fantasy’s top scorer','n','fa-star','wrapped:@:k-mvp'],['7-7','and out, 6.8 points short of the 6 seed','r','fa-list-ol','standings'],['99%','week 14 win chance, lost the playoff spot by 8.1','r','fa-percent','week:@:14'],['12.9','bench points from Justice Hill in the week 14 loss','r','fa-chair','whatif:@'],['123.3','points Javonte Williams scored for the Mulligans after the trade','r','fa-right-left','trades']]},
    {id:'12', t:12, f:[['4-10','and last, after an 0-4 start','r','fa-list-ol','standings','worst'],['1,415.9','points for','r','fa-chart-column','standings','worst'],['12th','in 9 of 14 Coaches Polls','r','fa-ranking-star','standings','worst'],['47-107','playing everyone every week','r','fa-users','wrapped:@:evr','worst'],['1-4','in games under 10 points','r','fa-scale-balanced'],['9-5','with one better move in each of 5 losses','r','fa-shuffle','whatif:@','worst'],['3','losses from the week 7 trade with BFT','r','fa-right-left','whatif:@','worst:Costliest trade']]},
    {id:'7', t:7, f:[['2025','champion','n','fa-trophy','legacy'],['1st','in the week 1 Coaches Poll, 9th by week 10','n','fa-ranking-star','standings'],['6-8','and missed the playoffs','r','fa-list-ol','standings'],['99.9%','week 12 win chance, and lost','r','fa-percent','week:@:12','tiedw:Tied worst collapse'],['224.3','bench points','r','fa-chair','wrapped:@:k-sum','worst'],['10-4','with one better move in each of 4 losses','r','fa-shuffle','whatif:@'],['2','losses from trading Chuba Hubbard, fantasy’s RB2','r','fa-right-left','whatif:@']]},
    {id:'9', t:9, f:[['2nd','in the preseason poll, 12th a week later','n','fa-ranking-star','standings','worst:Biggest one-week drop'],['0-3','start','r','fa-list-ol','week:@'],['5-2','in weeks 4 to 10, then lost 3 straight','r','fa-arrow-trend-down','week:@'],['296.3','points from Joe Burrow, fantasy’s top QB, and no playoffs','n','fa-star','wrapped:@:k-mvp'],['63-91','playing everyone every week, 10th','r','fa-users','wrapped:@:evr'],['20.0','bench points from Khalil Shakir in a week 13 loss','r','fa-chair','whatif:@']]},
   ]},
  {k:'coy', name:'Coach of the Year', c:'#E0B24A', coach:true,
   d:'Awarded to the manager who demonstrated exceptional trades, budget management, and in-season roster adjustments to maximize their team\'s success throughout the regular season.',
   n:[
    {id:'10', t:10, f:[['1 seed','from 5th in the preseason poll and on ESPN','g','fa-flag-checkered','standings'],['1,979.9','points for','g','fa-chart-column','standings','best:All-Time Best'],['159.4','points from $3 pickup Jared Goff','g','fa-user-plus','wrapped:@:k-pick','best'],['111-43','playing everyone every week','g','fa-users','wrapped:@:evr','best'],['4-2','against their rivals, 3-0 in rivalry weeks','g','fa-hand-fist','week:@']]},
    {id:'3',  t:3,  f:[['3 seed','from 4th in the preseason poll, 2nd on ESPN','g','fa-flag-checkered','standings'],['1,776.1','points for, 2nd','g','fa-chart-column','standings'],['53.1','points from $175 pickup Jakobi Meyers','g','fa-user-plus','wrapped:@:k-pick'],['103-51','playing everyone every week, 2nd','g','fa-users','wrapped:@:evr'],['3-3','against their rivals, 1-2 in rivalry weeks','g','fa-hand-fist','week:@']]},
    {id:'5',  t:5,  f:[['4 seed','from 8th in the preseason poll, 7th on ESPN','g','fa-flag-checkered','standings'],['1,713.2','points for, 3rd','g','fa-chart-column','standings'],['26.5','points from $20 pickup Anthony Richardson Sr.','g','fa-user-plus','wrapped:@:k-pick'],['83-71','playing everyone every week, 4th','g','fa-users','wrapped:@:evr'],['4-2','against their rivals, 1-2 in rivalry weeks','g','fa-hand-fist','week:@']]},
    {id:'8',  t:8,  f:[['2 seed','from 9th in the preseason poll, 4th on ESPN','g','fa-flag-checkered','standings','best:Biggest climb from the poll'],['1,661.1','points for, 4th','g','fa-chart-column','standings'],['38.8','points from $1 pickup Kyle Pitts Sr.','g','fa-user-plus','wrapped:@:k-pick'],['84-70','playing everyone every week, 3rd','g','fa-users','wrapped:@:evr'],['6-0','against their rivals, 3-0 in rivalry weeks','g','fa-hand-fist','week:@','best']]},
    {id:'4',  t:4,  f:[['6 seed','from 7th in the preseason poll, 6th on ESPN','g','fa-flag-checkered','standings'],['1,644.2','points for, 5th','g','fa-chart-column','standings'],['10.0','points from $99 pickup Jaguars D/ST','g','fa-user-plus','wrapped:@:k-pick'],['80-74','playing everyone every week, 6th','g','fa-users','wrapped:@:evr'],['3-3','against their rivals, 1-2 in rivalry weeks','g','fa-hand-fist','week:@']]},
    {id:'1',  t:1,  f:[['5 seed','from 6th in the preseason poll, 3rd on ESPN','g','fa-flag-checkered','standings'],['1,638.4','points for, 6th','g','fa-chart-column','standings'],['89.4','points from $45 pickup Jordan Love','g','fa-user-plus','wrapped:@:k-pick'],['78-76','playing everyone every week, 7th','g','fa-users','wrapped:@:evr'],['3-3','against their rivals, 2-1 in rivalry weeks','g','fa-hand-fist','week:@']]},
   ]},
];
/* THE EMBLEMS, drawn for these awards (12-17), not taken from an icon set. One 48-unit
   grid, one stroke weight, a light fill: all in currentColor, so each wears its award's
   colour wherever it sits (medal, program button, sealed ballot, results).
     punishment  the gavel and a foaming beer: the league's pours and re-enactments
     commitment  the league conversation: a message being typed, and one with a heart
     comeback    an arrow that hits rock bottom and bounces back higher than it started
     disappoint  the title hopes: a cracked trophy, a chip falling off
     coy         the sideline headset over a clipboard with a play drawn up
     seal        the cast ballot: an envelope under a checked seal */
const TF='fill="currentColor" fill-opacity=".18"', LN='stroke-width="1.6"';
const ART={
  punishment:`<path d="M8 21v16a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3V21" ${TF}/><path d="M25 24h3a4 4 0 0 1 4 4v2a4 4 0 0 1-4 4h-3"/><path d="M13 26v9M20 26v9" ${LN} opacity=".7"/>`
   +`<path d="M7 21a3.5 3.5 0 0 1 1.5-6.6a5 5 0 0 1 9-1.6a4.2 4.2 0 0 1 7.2 3a2.8 2.8 0 0 1 .8 5.2z" fill="currentColor" fill-opacity=".42"/>`
   +`<g transform="translate(35 13) rotate(-40)"><rect x="-7" y="-3.6" width="14" height="7.2" rx="1.6" ${TF}/><path d="M-4.2-3.6v7.2M4.2-3.6v7.2" ${LN}/><rect x="-1.5" y="3.6" width="3" height="12" rx="1.5" ${TF}/></g>`,
  commitment:`<path d="M27 4h12a5 5 0 0 1 5 5v5a5 5 0 0 1-5 5h-1v5l-5-5h-6a5 5 0 0 1-5-5v-5a5 5 0 0 1 5-5z" ${TF}/>`
   +`<path d="M0 7C-6 3-7.5-1-6-4c1.3-2.6 4.6-3 6-.5c1.4-2.5 4.7-2.1 6 .5c1.5 3 0 7-6 11z" transform="translate(33 11.6) scale(.46)" fill="currentColor" stroke="none"/>`
   +`<path d="M9 21h17a5 5 0 0 1 5 5v7a5 5 0 0 1-5 5h-9l-6 5.5v-5.5h-2a5 5 0 0 1-5-5v-7a5 5 0 0 1 5-5z" ${TF}/>`
   +`<circle cx="11.5" cy="29.5" r="1.9" fill="currentColor" stroke="none"/><circle cx="17.5" cy="29.5" r="1.9" fill="currentColor" stroke="none"/><circle cx="23.5" cy="29.5" r="1.9" fill="currentColor" stroke="none"/>`,
  comeback:`<path d="M6 16C9 28 13 38 20 38C27 38 31 22 37 12" stroke-width="3.2"/><path d="M41.5 6.5L33 10l7 6.5z" fill="currentColor"/>`
   +`<path d="M8 42.5h24" ${LN}/><path d="M13.5 39.5l-3-1.6M26.5 39.5l3-1.6" ${LN} opacity=".7"/>`,
  disappoint:`<path d="M14 8h20v8a10 10 0 0 1-20 0z" ${TF}/><path d="M14 11H9.5a3.5 3.5 0 0 0 0 7H15M34 11h4.5a3.5 3.5 0 0 1 0 7H33"/>`
   +`<path d="M24 26v6M19 32h10l2.5 8h-15z" ${TF}/><path d="M25.5 8l-2.6 4.6 3.2 2-2.6 4.2 1.8 3" stroke-width="1.9"/>`
   +`<path d="M37.5 25.5l3.4 1.4-1.8 3z" fill="currentColor"/><path d="M36.6 22.4l1 1.2" ${LN} opacity=".6"/>`,
  coy:`<path d="M8 21v-1a16 16 0 0 1 32 0v1"/><rect x="4" y="20" width="8" height="12" rx="3" ${TF}/><rect x="36" y="20" width="8" height="12" rx="3" ${TF}/>`
   +`<rect x="15" y="13" width="18" height="29" rx="2" ${TF}/><rect x="20" y="10.5" width="8" height="5" rx="1.5" fill="currentColor"/>`
   +`<path d="M18 18.5l3 3M21 18.5l-3 3" ${LN}/><circle cx="28.5" cy="20" r="1.8" ${LN}/><path d="M20 25c1 5 4 7.5 8 8M28 33l-2.6-2.1M28 33l-2.8 1.6" ${LN}/>`
   +`<path d="M8 32c0 6 4 9 9 9"/><rect x="16.5" y="38.5" width="5" height="5" rx="2.5" fill="currentColor"/>`,
  seal:`<rect x="6" y="13" width="36" height="24" rx="2.5" ${TF}/><path d="M7 14.5l17 12 17-12"/><circle cx="24" cy="27" r="5.5" fill="currentColor"/><path d="M21.6 27.2l1.7 1.7 3.2-3.4" stroke="#171717" stroke-width="1.8"/>`,
};
const emblem=k=>`<svg class="awb-em" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ART[k]||''}</svg>`;
/* an award's colour as the CSS its card reads: the colour, a soft rule, a glow, a dark fill */
function theme(a){
  const h=String(a&&a.c||'#E0B24A').replace('#',''), v=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)), rgb=v.join(',');
  const bg=v.map(x=>Math.round(25+(x-25)*.1)).join(',');
  return `--ac:#${h};--ac2:rgba(${rgb},.38);--acs:rgba(${rgb},.16);--acbg:rgb(${bg})`;
}
/* the survey's own opening, word for word (user, 12-17): shown over the first award */
const PREAMBLE='Hello all, it is that time of year again where we get the privilege to honor our fellow managers for all of their hard work this season. Take your votes seriously, as these awards will echo across GFL history for decades to come. Remember, 1 vote per person, 1 vote per award.';
const field=k=>`aw_${SEASON}_${k}`;
const team=id=>(_teams||[]).find(t=>Number(t.id)===Number(id))||null;
const tname=id=>{ const t=team(id); return t?tName(t):'Team '+id; };
const crest=(id,s)=>{ try{ return tradeTeamAvatar(String(SEASON),Number(id),s); }catch(e){ return ''; } };
const ord=n=>n+(['th','st','nd','rd'][(n%100>10&&n%100<14)?0:Math.min(n%10,4)%4]||'th');

/* ── what the profiles say ── */
const rows=()=>(typeof _cpRows!=='undefined'&&_cpRows)||[];
const mine=()=>(typeof _me!=='undefined'&&_me)?rows().find(p=>p.id===_me.k1)||null:null;
const castOf=p=>p&&AWARDS.every(a=>String(p[field(a.k)]||''));
const ballots=()=>rows().filter(castOf);
let _pick={}, _step=0, _busy=false, _msg=null;
/* _confirm: the summary is up over the page; _editing: a cast ballot is being changed; the ballot box's own state */
let _confirm=false, _editing=false, _boxOpen=false, _boxView='award', _boxBusy=false;
/* nominees whose lines are open: a pick redraws the ballot, and an open one stays open */
const _open=new Set();

/* LEAGUE COMMITMENT: what the app itself saw, off the same profiles. Each count
   is out of every week (or trade) that anyone in the league answered. Ball
   Knowledge counts a week from either kind: the weekly set, or the daily drops
   that replaced it. */
const KINDS=[
  ['Coaches Poll ballots',[/^cp_2026(?:_w(\d+))?$/],'fa-ranking-star','standings'],
  ['weekly pick slates',[/^pk_2026_w(\d+)_sub$/],'fa-burst','leaders'],
  ['Ball Knowledge weeks',[/^bk_2026_w(\d+)_sub$/,/^bkd_2026_w(\d+)$/],'fa-brain','leaders'],
  ['trade votes',[/^tv_td_2026_(.+)$/],'fa-check-to-slot','trades'],
];
function tokens(p,res){
  const out=new Set(); Object.keys(p||{}).forEach(k=>{ const v=p[k]; if(v==null||v===''||(typeof v==='object'&&!Object.keys(v).length)) return;
    res.forEach(re=>{ const m=re.exec(k); if(m) out.add(m[1]||'pre'); }); });
  return out;
}
/* first in the league at a live figure: alone, or level with others. Nothing when it is not first. */
function lead(v,all){ if(!(v>0)||!all.length) return null; const top=Math.max(...all); if(v<top) return null; return all.filter(x=>x===top).length>1?'tied':'best'; }
function activity(teamId){
  const all=rows(), me=all.find(p=>Number(p.teamId)===Number(teamId)); if(!me) return [];
  return KINDS.map(([w,res,ic,src])=>{
    const seen=new Set(); all.forEach(p=>tokens(p,res).forEach(x=>seen.add(x)));
    const n=tokens(me,res).size, each=all.filter(p=>p.teamId!=null).map(p=>tokens(p,res).size);
    return seen.size?[`${n} of ${seen.size}`,w,n>=seen.size?'g':'n',ic,src,lead(n,each)]:null;
  }).filter(Boolean);
}

/* COACH OF THE YEAR: where the Coaching Metric puts them, live off the same
   numbers as its own page, so the ballot and the page cannot disagree. Every
   place is drawn (strip, below): the Metric, then its four parts, C1 (points
   for, against the league) to C4 (user, 12-18: "We should have the points for in
   there as well"). */
function coachRanks(teamId){
  const B=(typeof _cmBreakdown!=='undefined'&&_cmBreakdown)||{}, ids=Object.keys(B).map(Number);
  if(ids.length<2||!B[teamId]) return null;
  const rk=f=>{ const v=f(teamId); return 1+ids.filter(i=>f(i)>v).length; };
  const sc=i=>Number((typeof _scores!=='undefined'&&_scores||{})[i])||0, part=k=>i=>Number((B[i]||{})[k])||0;
  return {n:ids.length,cells:[['Coaching Metric',rk(sc)],['Points For',rk(part('c1'))],['Trade ROI',rk(part('c2'))],['Waiver ROI',rk(part('c3'))],['Lineup IQ',rk(part('c4'))]]};
}
/* (user, 12-18) THE NOMINEES IN COACHING METRIC ORDER, "based on where they are on the coaches' coaching metric": the same
   live scores as its page and the strip. Until every nominee's score is in, the list's own order (points for). */
function coachOrder(list){ const S=(typeof _scores!=='undefined'&&_scores)||{};
  if(!list.every(n=>S[n.t]!=null&&isFinite(Number(S[n.t])))) return list;
  return list.slice().sort((x,y)=>Number(S[y.t])-Number(S[x.t])); }
/* the best trade, the same sum the Trades page draws: each man against that team's next man up */
function bestTrade(teamId){
  const d=((typeof _cmBreakdown!=='undefined'&&_cmBreakdown||{})[teamId]||{}).detail; if(!d||!d.c2Repl) return null;
  const by={}; const add=(l,s)=>(l||[]).forEach(x=>{ const r=by[x.rec]||(by[x.rec]={net:0,got:[],w:x.week}); r.net+=s*(Number(x.pts)||0); if(s>0&&x.pid!=null) r.got.push(x); });
  add(d.tradesReceived,1); add(d.tradesSent,-1);
  const b=Object.values(by).sort((a,b)=>b.net-a.net)[0]; if(!b||b.net<=0) return null;
  const who=b.got.sort((a,b)=>(Number(b.pts)||0)-(Number(a.pts)||0))[0];
  const nets=Object.keys(_cmBreakdown).map(id=>bestNet(id)).filter(v=>v!=null);
  return ['+'+b.net.toFixed(1),`points from the week ${b.w} ${who?esc(pName(who.pid))+' ':''}trade`,'g','fa-right-left','trades',lead(+b.net.toFixed(1),nets)];
}
/* any team's best trade, as one figure, to rank the one above against */
function bestNet(teamId){
  const d=((typeof _cmBreakdown!=='undefined'&&_cmBreakdown||{})[teamId]||{}).detail; if(!d||!d.c2Repl) return null;
  const by={}; (d.tradesReceived||[]).forEach(x=>{ by[x.rec]=(by[x.rec]||0)+(Number(x.pts)||0); }); (d.tradesSent||[]).forEach(x=>{ by[x.rec]=(by[x.rec]||0)-(Number(x.pts)||0); });
  const v=Object.values(by); return v.length?+Math.max(...v).toFixed(1):null;
}

/* ── drawing ── */
const TONE={g:'up',r:'dn',n:'eq'};
/* a fact reads as one sentence: the figure in its colour, then the words */
/* WHERE EACH LINE COMES FROM (user, 12-17): a line with a source ends in a small link to the page that shows it.
   A source is a page name; ":@" is the nominee's own team (What If, Schedule, Wrapped). Wrapped can add a card by name, and
   the Schedule a week, whose game it opens with its win-chance graph. A line with nothing in the app behind it
   (ESPN's board, the show, side bets, the group chat) has no link. */
const srcLabel=src=>{ const p=String(src).split(':')[0]; return p==='wrapped'?'Season Wrapped':(typeof TAB_LABELS!=='undefined'&&TAB_LABELS[p])||p; };
const srcHTML=src=>src?`<a class="awb-src" href="#" data-src="${esc(src)}" aria-label="Open ${esc(srcLabel(src))}" title="${esc(srcLabel(src))}"><i class="fa fa-arrow-up-right-from-square" aria-hidden="true"></i></a>`:'';
function goSrc(src){ const [p,a,b]=String(src).split(':');
  if(p==='wrapped'){ if(typeof wrapOpen==='function') wrapOpen(a,b); return; }
  if(p==='whatif'&&a&&window.whatIfShow) window.whatIfShow(Number(a));
  if(p==='week'&&a){ try{ _schedTeam=String(a); _schedOpenKey=null; }catch(e){} }
  if(typeof switchTab==='function') switchTab(p);
  if(p==='week'&&b&&typeof schedOpenGame==='function'){ schedOpenGame(Number(b)); return; }   // it scrolls to the game itself
  const m=document.querySelector('main'); if(m) m.scrollIntoView({block:'start'});
}
/* FIRST OR LAST IN THE LEAGUE (user, 12-17): a line that leads all twelve teams says so in a tag at its end, green on
   the three good awards; a line that trails them all says so in red on Most Disappointing. A tag can name what it
   leads in when the line alone would not say (a climb, a streak). Every one is checked against the season in the test. */
const LEAD={best:['up','fa-crown','League best'],tied:['up','fa-crown','Tied best'],worst:['dn','fa-arrow-down','League worst'],tiedw:['dn','fa-arrow-down','Tied worst']};
const leadHTML=l=>{ if(!l) return ''; const [k,txt]=String(l).split(':'), d=LEAD[k]; if(!d) return '';
  return ` <span class="awb-lead awb-lead-${d[0]}"><i class="fa ${d[1]}" aria-hidden="true"></i>${esc(txt||d[2])}</span>`; };
const factHTML=f=>`<div class="awb-f"><i class="fa ${f[3]||'fa-circle-info'}" aria-hidden="true"></i><span><b class="awb-${TONE[f[2]]||'eq'}">${esc(f[0])}</b> ${f[1]}${leadHTML(f[5])}</span>${srcHTML(f[4])}</div>`;
function nomFacts(a,n){
  const own=x=>x?String(x).replace('@',n.t):'';
  let f=(n.f||[]).map(x=>[x[0],esc(x[1]),x[2],x[3],own(x[4]),x[5]]);
  if(a.activity) f=f.concat(activity(n.t));
  /* the seed, points for, then the best trade, then the rest: the best pickup, everyone every week, the rivals.
     No Coaching Metric figures down here: the strip above carries those (user, 12-17). */
  if(a.coach){ f=[f[0],f[1],bestTrade(n.t)].concat(f.slice(2)).filter(Boolean); }
  return f.map(factHTML).join('')+(n.notes||[]).map(x=>`<div class="awb-f awb-note"><i class="fa ${x[1]||'fa-circle-info'}" aria-hidden="true"></i><span>${esc(x[0])}</span>${srcHTML(own(x[2]))}</div>`).join('');
}
/* every Coaching Metric place, in green like every figure on this award (user, 12-17: all of them, not only the top three).
   The four parts sit in the strip; the Metric itself hangs under them in a green tag the width of the four, the way the
   New Video bar hangs under the nav (user, 12-18: "a tag that spans all 4 ... dont make it orange tho"). */
function strip(teamId){
  const r=coachRanks(teamId); if(!r) return '';
  const [cm,...parts]=r.cells;
  return `<div class="awb-cmw"><div class="awb-strip" style="--n:${parts.length}">${parts.map(([l,k])=>`<div><small>${l}</small><b class="awb-up">${ord(k)}</b></div>`).join('')}${srcHTML('cm')}</div>`+
    `<div class="awb-cmtag"><small>${cm[0]}</small><b>${ord(cm[1])}</b></div></div>`;
}

const medal=(k,sm)=>`<div class="awb-med${sm?' awb-med-sm':''}">${emblem(k)}</div>`;
function kickHTML(){
  const t=showResults()?`${SEASON} winners`:!isOpen()?`${SEASON} season · Voting closed`:canCast()?`${SEASON} season · Voting open`:`${SEASON} season · Preview`;
  return `<div class="awb-kick"><i class="fa fa-star"></i><span>${t}</span><i class="fa fa-star"></i></div>`;
}
function nomHTML(a,n,sel,locked){
  const top=n.what?`<div class="awb-what"><i class="fa ${n.ic||'fa-gavel'}"></i>${esc(n.what)}</div>`:'';
  /* the pick is the header button; the card around it is a plain box, so the source links in it are real links,
     not links inside a button. A tap anywhere else on the card still picks it (the click handler below). */
  return `<div class="awb-n${sel?' awb-on':''}${locked?' awb-lock':''}" data-card="${a.k}:${n.id}">
    <button type="button" class="awb-who" ${locked?'disabled':''} data-aw="${a.k}" data-n="${n.id}" aria-pressed="${sel}">${crest(n.t,40)}<span class="awb-nm"><span class="awb-tn">${esc(tname(n.t))}</span></span><span class="awb-tick"><i class="fa fa-check"></i></span></button>
    ${top}${moreHTML(a,n)}</div>`;
}

/* the lines and the Coaching Metric places sit in a dropdown, closed to start (user, 12-17) */
function moreHTML(a,n){
  const k=`${a.k}:${n.id}`, fs=nomFacts(a,n), cm=a.coach?strip(n.t):''; if(!fs&&!cm) return '';
  const body=cm+`<div class="awb-fs">${fs}</div>`;
  return `<details class="awb-more" data-more="${k}"${_open.has(k)?' open':''}><summary><span>Why they’re nominated</span><i class="fa fa-chevron-down" aria-hidden="true"></i></summary>${body}</details>`;
}
function stepsHTML(){
  return `<div class="awb-steps" role="tablist">${AWARDS.map((a,i)=>`<button type="button" role="tab" class="awb-st${i===_step?' awb-cur':''}${_pick[a.k]?' awb-done':''}" style="${theme(a)}" data-step="${i}" aria-selected="${i===_step}" aria-label="${esc(a.name)}">${_pick[a.k]?'<i class="fa fa-check"></i>':emblem(a.k)}</button>`).join('')}</div>`;
}
function headHTML(a,i){
  return `<div class="awb-h">${medal(a.k)}<span class="awb-of">Award ${i+1} of ${AWARDS.length}</span><h3>${esc(a.name)}</h3><p>${esc(a.d)}</p></div>`;
}
const divHTML=t=>`<div class="awb-div"><span>${t}</span></div>`;
/* the survey's opening, on every award and set off in gold; its closing rule in gold too (user, 12-17) */
function preHTML(){
  const cut=PREAMBLE.lastIndexOf('Remember,');
  return `<div class="awb-pre"><p>${esc(PREAMBLE.slice(0,cut).trim())}</p><p class="awb-rule">${esc(PREAMBLE.slice(cut))}</p></div>`;
}
function ballotHTML(){
  const a=AWARDS[_step], all=AWARDS.every(x=>_pick[x.k]), last=_step===AWARDS.length-1;
  const msg=_msg?`<div class="awb-msg${_msg.err?' awb-bad':''}">${esc(_msg.err||_msg.ok)}</div>`:'';
  const left=AWARDS.filter(x=>!_pick[x.k]).length;
  return `${kickHTML()}${preHTML()}${stepsHTML()}
    <div class="awb-card" style="${theme(a)}">${headHTML(a,_step)}${divHTML('The nominees')}
      <div class="awb-ns">${(a.coach?coachOrder(a.n):a.n).map(n=>nomHTML(a,n,_pick[a.k]===n.id,!isOpen())).join('')}</div>
    </div>
    ${msg}
    <div class="awb-foot">
      <button type="button" class="awb-btn awb-ghost" data-go="-1" ${_step?'':'disabled'}><i class="fa fa-arrow-left"></i>Back</button>
      ${!canCast()&&(last||all)?`<button type="button" class="awb-btn awb-gold" disabled><i class="fa fa-lock"></i>Voting opens soon</button>`
        :last||all?`<button type="button" class="awb-btn awb-gold" data-review ${all&&!_busy?'':'disabled'}>${_busy?'Sending…':all?`<i class="fa fa-envelope"></i>${_editing?'Cast my new ballot':'Cast my ballot'}`:`${left} left to pick`}</button>`
        :`<button type="button" class="awb-btn" data-go="1">Next<i class="fa fa-arrow-right"></i></button>`}
    </div>
    <div class="awb-sub">${!canCast()?'A first look. Ballots can’t be cast yet.':_editing?'Your ballot stays as it is until you cast the new one.':untilLine()}</div>
    ${_editing?`<button type="button" class="awb-btn awb-ghost awb-wide" data-edit-off>Keep my ballot as it is</button>`:''}`;
}
function nomOf(a,id){ return a.n.find(n=>n.id===String(id))||null; }
/* the five picks, one row each: the sealed ballot, and the summary before it is sent */
function rowsHTML(pick){
  return `<div class="awb-mine">${AWARDS.map(a=>{ const n=nomOf(a,pick(a));
    return `<div class="awb-row" style="${theme(a)}">${emblem(a.k)}<span class="awb-an">${esc(a.name)}</span><span class="awb-pk">${n?crest(n.t,26)+'<b>'+esc(tname(n.t))+'</b>'+(n.what?`<small>${esc(n.what)}</small>`:''):'—'}</span></div>`; }).join('')}</div>`;
}
function mineHTML(p){
  const can=isOpen()&&canCast();
  return `<div class="awb-card awb-seal"><div class="awb-h">${medal('seal')}<span class="awb-of">Ballot cast</span><h3>Your ${SEASON} picks</h3></div>
    ${rowsHTML(a=>p[field(a.k)])}
    ${can?`<button type="button" class="awb-btn awb-ghost awb-wide" data-edit><i class="fa fa-pen"></i>Change my ballot</button><div class="awb-sub">${esc(untilLine())}</div>`:''}</div>`;
}
/* SUMMARY BEFORE IT IS SENT (user, 12-19: "a brief pop-up of a summary of who they voted for, and then with an option
   to proceed if they want to confirm that this is their ballot"). Over the page, not in it; Change picks, a tap
   outside or Escape puts them back on the ballot with every pick kept. */
function confirmHTML(){
  return `<div class="awb awb-dlg-bg" data-dlg-bg><div class="awb-dlg" role="dialog" aria-modal="true" aria-labelledby="awb-dlg-h">
    <div class="awb-dlg-h"><span class="awb-of">Your ${SEASON} ballot</span><h3 id="awb-dlg-h">Is this your ballot?</h3></div>
    ${rowsHTML(a=>_pick[a.k])}
    <div class="awb-sub">${esc(untilLine())}</div>
    <div class="awb-foot awb-dlg-foot"><button type="button" class="awb-btn awb-ghost" data-dlg-no><i class="fa fa-arrow-left"></i>Change picks</button><button type="button" class="awb-btn awb-gold" data-dlg-yes ${_busy?'disabled':''}>${_busy?'Sending…':'<i class="fa fa-check"></i>Confirm ballot'}</button></div>
  </div></div>`;
}
/* the ballot box: by award, each nominee with the teams that picked them; by voter, each team's five picks. Off the
   profiles already in hand; the refresh is one tap, one read of the profile list, never on a timer. */
function boxHTML(){
  if(!seesBox()) return '';
  const bs=ballots().slice().sort((x,y)=>String(tname(x.teamId)).localeCompare(String(tname(y.teamId))));
  const by=new Set(bs.map(p=>Number(p.teamId))), wait=(_teams||[]).filter(t=>!by.has(Number(t.id)));
  const who=id=>`<span class="awb-vr">${crest(id,18)}<span>${esc(tname(id))}</span></span>`;
  const byAward=()=>AWARDS.map(a=>{ const c={}; bs.forEach(p=>{ const v=String(p[field(a.k)]||''); (c[v]=c[v]||[]).push(p); });
    const list=[...a.n].sort((x,y)=>(c[y.id]||[]).length-(c[x.id]||[]).length);
    return `<div class="awb-bx" style="${theme(a)}"><div class="awb-bx-h">${emblem(a.k)}<span>${esc(a.name)}</span></div>${list.map(n=>{ const v=c[n.id]||[];
      return `<div class="awb-bx-n"><div class="awb-bx-t">${crest(n.t,22)}<span class="awb-rn">${esc(tname(n.t))}${n.what?`<small>${esc(n.what)}</small>`:''}</span><b>${v.length}</b></div>${v.length?`<div class="awb-bx-v">${v.map(p=>who(p.teamId)).join('')}</div>`:''}</div>`; }).join('')}</div>`; }).join('');
  const byVoter=()=>bs.length?bs.map(p=>`<div class="awb-bv"><div class="awb-bv-h">${crest(p.teamId,24)}<b>${esc(tname(p.teamId))}</b></div>${AWARDS.map(a=>{ const n=nomOf(a,p[field(a.k)]);
      return `<div class="awb-bv-r" style="${theme(a)}">${emblem(a.k)}<span><small>${esc(a.name)}</small>${n?esc(tname(n.t))+(n.what?` · ${esc(n.what)}`:''):'—'}</span></div>`; }).join('')}</div>`).join(''):'<div class="awb-count">No ballots yet.</div>';
  return `<details class="awb-box" data-box${_boxOpen?' open':''}><summary><i class="fa fa-inbox"></i><span>Ballot box</span><i class="fa fa-chevron-down"></i></summary>
    <div class="awb-bx-top"><span><b>${bs.length} of ${Math.max(bs.length,(_teams||[]).length||12)}</b> ballots in</span><button type="button" class="awb-bx-rf" data-box-refresh ${_boxBusy?'disabled':''} aria-label="Check for new ballots" title="Check for new ballots"><i class="fa fa-rotate${_boxBusy?' fa-spin':''}"></i></button></div>
    ${wait.length?`<div class="awb-bx-wait"><small>Still to vote</small><div class="awb-bx-v">${wait.map(t=>who(t.id)).join('')}</div></div>`:''}
    <div class="awb-bx-tabs" role="tablist"><button type="button" role="tab" data-box-view="award" aria-selected="${_boxView==='award'}">By award</button><button type="button" role="tab" data-box-view="voter" aria-selected="${_boxView==='voter'}">By voter</button></div>
    ${_boxView==='voter'?byVoter():byAward()}</details>`;
}
function resultsHTML(){
  const bs=ballots();
  return AWARDS.map((a,i)=>{ const c={}; bs.forEach(p=>{ const v=String(p[field(a.k)]||''); if(v) c[v]=(c[v]||0)+1; });
    const top=Math.max(0,...Object.values(c));
    const list=[...a.n].sort((x,y)=>(c[y.id]||0)-(c[x.id]||0));
    const win=top?list.filter(n=>(c[n.id]||0)===top):[], rest=list.filter(n=>!win.includes(n));
    const vt=v=>`<span class="awb-vt"><b>${v}</b><small>vote${v===1?'':'s'}</small></span>`;
    return `<div class="awb-card awb-res" style="${theme(a)}"><div class="awb-h">${medal(a.k,1)}<span class="awb-of">Award ${i+1} of ${AWARDS.length}</span><h3>${esc(a.name)}</h3></div>
      ${divHTML(win.length>1?'And the winners are':'And the winner is')}
      ${win.map(n=>`<div class="awb-wn">${crest(n.t,48)}<span class="awb-rn"><b>${esc(tname(n.t))}</b>${n.what?`<small>${esc(n.what)}</small>`:''}</span>${vt(c[n.id])}</div>`).join('')||'<div class="awb-count">No votes.</div>'}
      ${rest.map(n=>{ const v=c[n.id]||0;
        return `<div class="awb-rr">${crest(n.t,24)}<span class="awb-rn">${esc(tname(n.t))}${n.what?`<small>${esc(n.what)}</small>`:''}</span><b>${v}</b><i class="awb-bar" style="--w:${bs.length?Math.round(100*v/bs.length):0}%"></i></div>`; }).join('')}</div>`; }).join('');
}
function countHTML(){
  const n=ballots().length, of=Math.max(n,(_teams||[]).length||12);
  return `<div class="awb-count"><b>${n} of ${of}</b> ballots in${showResults()?'':isOpen()?'. Winners revealed when voting closes.':'. Voting is closed.'}</div>`;
}
function bodyHTML(){ return mainHTML()+boxHTML(); }
function mainHTML(){
  if(showResults()) return kickHTML()+countHTML()+resultsHTML();
  const p=mine();
  if(castOf(p)&&!(_editing&&isOpen()&&canCast())) return kickHTML()+mineHTML(p)+countHTML();
  if(!isOpen()) return kickHTML()+countHTML();
  if(!(typeof _me!=='undefined'&&_me)) return `${ballotHTML()}<button type="button" class="awb-btn awb-sign" data-sign>Sign in to vote</button>`;
  return ballotHTML();
}
function render(){
  const sec=document.getElementById('aw-sec'), el=document.getElementById('aw-body'); if(!sec||!el) return;
  sec.hidden=!cfg().on||!canSee(); if(sec.hidden){ _confirm=false; dlg(); return; }
  if(!isOpen()) _confirm=_editing=false;
  try{ el.innerHTML=`<div class="awb">${bodyHTML()}</div>`; }catch(e){ console.error('awards',e); }
  dlg(); closeWatch();
}
/* the summary lives on the body, outside the section, so nothing the homepage does to its cards can clip it */
function dlg(){
  let d=document.getElementById('awb-dlg');
  const on=_confirm&&AWARDS.every(a=>_pick[a.k]);
  document.documentElement.classList.toggle('awb-locked',on);
  if(!on){ if(d) d.remove(); return; }
  const fresh=!d; if(!d){ d=document.createElement('div'); d.id='awb-dlg'; document.body.appendChild(d); }
  d.innerHTML=confirmHTML();
  if(fresh){ const y=d.querySelector('[data-dlg-yes]'); if(y) try{ y.focus({preventScroll:true}); }catch(e){} }
}
/* a page left open across the close (Sunday kickoff, or closeAt) closes itself at that moment */
let _closeT=null;
function closeWatch(){
  clearTimeout(_closeT); _closeT=null; const l=closeInfo(); if(!l||l.begun||!isOpen()) return;
  const ms=l.at-Date.now(); if(ms>0&&ms<7*86400000) _closeT=setTimeout(()=>{ _closeT=null; render(); try{ orderHomeTodo(); }catch(e){} },ms+500);
}
/* the homepage's to-do list asks this: a ballot still to send */
window.awDone=()=>!cfg().on||!canSee()||!canCast()||showResults()||!isOpen()||!!castOf(mine());

async function cast(){
  if(typeof _me==='undefined'||!_me){ openSignIn(); return; }
  if(_busy||!canSee()||!canCast()||!AWARDS.every(a=>_pick[a.k])) return;
  if(!isOpen()){ _confirm=_editing=false; render(); return; }      // Sunday has kicked off
  const obj={}; AWARDS.forEach(a=>obj[field(a.k)]=String(_pick[a.k]));
  _busy=true; _msg=null; render();
  /* ONLY COUNTS IF IT SAVED, as with the trade votes: a refused write keeps the ballot and says so */
  let res=null; try{ res=await gflPatchProfile(_me.k1,obj); }catch(e){ res={error:'offline'}; }
  _busy=false;
  if(!res||res.error){
    _msg={err:res&&res.error==='quota'?`${fsLimitText().head}. Your ballot did not send. Try again ${fsLimitText().when}.`:'Your ballot did not send. Check your connection and try again.'};
    _confirm=false; render(); return;
  }
  const me=mine(); if(me) Object.assign(me,obj);
  else if(Array.isArray(_cpRows)) _cpRows.push({id:_me.k1,teamId:_me.teamId,...obj});
  _pick={}; _step=0; _confirm=false; _editing=false; render();
  try{ orderHomeTodo(); }catch(e){}
  /* a sent ballot sinks to the finished cards, sliding there; once it has landed, bring it back into view so the
     sealed picks are what they see, the head clear of the nav */
  setTimeout(()=>{ const sec=document.getElementById('aw-sec'); if(!sec) return; const r=sec.getBoundingClientRect();
    if(r.top<90||r.top>innerHeight*.5) window.scrollTo({top:Math.max(0,r.top+scrollY-140),behavior:'smooth'}); },520);
}
async function boxRefresh(){
  if(_boxBusy||(typeof _fsQuota!=='undefined'&&_fsQuota)||typeof leaguePoll!=='function') return;
  _boxBusy=true; render();
  try{ await leaguePoll(true); }catch(e){}
  _boxBusy=false; render();
}
document.addEventListener('click',e=>{
  if(!e.target.closest) return;
  const dg=e.target.closest('#awb-dlg');
  if(dg){ const b=e.target.closest('button');
    if(b&&b.dataset.dlgYes!=null&&!b.disabled){ cast(); return; }
    if((b&&b.dataset.dlgNo!=null)||(!b&&e.target.matches('[data-dlg-bg]')&&!_busy)){ _confirm=false; render(); }
    return; }
  const l=e.target.closest('#aw-body .awb-src'); if(l){ e.preventDefault(); goSrc(l.dataset.src); return; }
  if(e.target.closest('#aw-body .awb-more>summary')) return;      // opening the lines is not a pick
  let t=e.target.closest('#aw-body button');
  if(!t){ const c=e.target.closest('#aw-body .awb-n'); if(c&&!c.classList.contains('awb-lock')) t=c.querySelector('.awb-who'); }
  if(!t||t.disabled) return;
  if(t.dataset.sign!=null){ openSignIn(); return; }
  if(t.dataset.review!=null){ if(isOpen()&&canCast()&&AWARDS.every(a=>_pick[a.k])){ _confirm=true; _msg=null; render(); } return; }
  if(t.dataset.edit!=null){ const p=mine(); if(!p||!isOpen()||!canCast()) return;
    _pick={}; AWARDS.forEach(a=>{ const v=String(p[field(a.k)]||''); if(nomOf(a,v)) _pick[a.k]=v; }); _step=0; _editing=true; _msg=null; render();
    const s=document.getElementById('aw-sec'); if(s&&s.getBoundingClientRect().top<0) s.scrollIntoView({block:'start'}); return; }
  if(t.dataset.editOff!=null){ _editing=false; _pick={}; _step=0; _msg=null; render(); return; }
  if(t.dataset.boxRefresh!=null){ boxRefresh(); return; }
  if(t.dataset.boxView!=null){ _boxView=t.dataset.boxView==='voter'?'voter':'award'; render(); return; }
  if(t.dataset.step!=null){ _step=Number(t.dataset.step)||0; _msg=null; render(); return; }
  if(t.dataset.go!=null){ _step=Math.max(0,Math.min(AWARDS.length-1,_step+Number(t.dataset.go))); _msg=null; render();
    const s=document.getElementById('aw-sec'); if(s&&s.getBoundingClientRect().top<0) s.scrollIntoView({block:'start'}); return; }
  if(t.dataset.n!=null){
    if(typeof _me==='undefined'||!_me){ openSignIn(); return; }
    const k=t.dataset.aw, id=t.dataset.n;
    _pick[k]=_pick[k]===id?null:id; _msg=null; render();
  }
});
document.addEventListener('toggle',e=>{ const d=e.target;
  if(d&&d.matches&&d.matches('#aw-body .awb-more')){ if(d.open) _open.add(d.dataset.more); else _open.delete(d.dataset.more); }
  if(d&&d.matches&&d.matches('#aw-body .awb-box')) _boxOpen=d.open; },true);
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&_confirm&&!_busy){ _confirm=false; render(); } });
window.awRender=()=>{ try{ render(); }catch(e){ console.error('awards',e); } };
window.awKit={AWARDS,field,SEASON,ART};
})();
