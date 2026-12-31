/* ═══ DYNASTY ═══ (12-23)
   A team you keep. One Captain and five cards on the first night, a yard in the bank for every yard you gain, packs for
   the yards, and a better real season of the same man once he has earned it. Nothing resets, nothing runs out.

   THIS HALF IS THE RULES: no page, no screens, no network, and it runs in Node (scripts/test-dyn.mjs). Everything the
   screens may do goes through DYN.core; what a game needs from the page (kits, the kickoff, the hooks in v6-match.js)
   is DYN.start, right under it. The screens come after both, in the second half of this file. */
const DYN=(()=>{
const TIERS=['bronze','silver','gold','legend'], SPOTS=['QB','RB','WR','WR','TE','D/ST'];

/* ── FOUR SWITCHES ── (12-29) what the team remembers, each thing with its own: off, it is neither drawn nor written, and the game is what it was before
   SHOW_REC   your record and the run you are on, by the bank and on the home
   SEASONS    eight games to a season, and a title game for five wins or more
   HIS_STORY  what each man has done for you, on his card
   REMEMBER   the last time you met this team, on the plate; the score, the day and the man of every Road game you won
   LAB.<name>=false turns one off for a look */
const SHOW_REC=true, SEASONS=true, HIS_STORY=true, REMEMBER=true;
const sw=(k,d)=>typeof LAB!=='undefined'&&LAB&&LAB[k]!=null?!!LAB[k]:d, recOn=()=>sw('SHOW_REC',SHOW_REC), seaOn=()=>sw('SEASONS',SEASONS), stoOn=()=>sw('HIS_STORY',HIS_STORY), memOn=()=>sw('REMEMBER',REMEMBER);
/* ROUND 2 (12-30), each with its own switch as well:
   FIT2   the paid page and the packs page fit: the two scores stand apart, no letter over a face, five packs in a row, the price on the pack
   EARN   the card after each of your drives shows what it earned, and the ball rolls on up the field with it
   (BEATS, a Legend who shows himself first, is in v6-screens.js) */
const FIT2=true, EARN=true, fitOn=()=>sw('FIT2',FIT2), earnOn=()=>sw('EARN',EARN);
/* and two more (12-29, evening): ROOM, the room for what you won with the record book; FILL, the binder's plates fill up */
const ROOM=true, FILL=true, romOn=()=>sw('ROOM',ROOM), filOn=()=>sw('FILL',FILL);
/* ROUND 3 (12-30): SEAROWS, this season's games in the room, one row each; CUPS, a cup on every card that won a title with you; LOST, a title game that was lost has a page of its own, as one that was won has */
const SEAROWS=true, CUPS=true, LOST=true, losOn=()=>sw('LOST',LOST), gmsOn=()=>sw('SEAROWS',SEAROWS)&&seaOn(), cupOn=()=>sw('CUPS',CUPS)&&stoOn();
/* ROUND 4 (12-30): LOSTB, a lost title game stays in the room as a silver cup, and the club that took it is the one you meet in the next title game, if a season of theirs is as strong as your six;
   LEAD, who has gained the most for you at each spot, in the room under the records; ROOMPIC, the room's own picture behind it (art2/dyn-room.webp);
   NFLK, an NFL team in its own helmet and pants (T.kit, and nflKit in v6-sprites.js) */
const LOSTB=true, LEAD=true, ROOMPIC=true, NFLK=true, lobOn=()=>sw('LOSTB',LOSTB)&&seaOn(), leaOn=()=>sw('LEAD',LEAD);
/* ROUND 5 (12-30): MILES, a man's tenth touchdown or thousandth yard for you, over all his games, is said over him as today's hundredth yard is; FACES, in the room each of this season's games has the face of the man with the most yards on the ground and after a catch that day, by the score */
const MILES=true, FACES=true;

/* ── EVERY NUMBER IS HERE ──────────────────────────────────────────────────────────────────────────────────────────────
   Prices, odds, pay, notches, stickers, the Road, the challenges, the field. Change them here and nowhere else.
   A row of four goes Bronze, Silver, Gold, Legend. After people play, prices only ever go down. */
const T={
  key:'gfl-dyn-v1', v:1,                               /* the save on this phone, and its version */

  pay:{yard:1, win:50, road:25, star:25},              /* a yard gained; a win; the star of a Road game; each new star of a challenge */

  packs:{                                              /* spot: you choose it (otherwise a random one); up: you see the four before you pick */
    short:{price:100,  odds:[65,27,7.5,.5]},
    long: {price:300,  odds:[38,43,17.5,1.5], spot:true},
    gold: {price:1000, odds:[0,0,95,5],       spot:true, up:true},
    want: {price:10000}},                              /* the one you want: any Legend, by name */
  chain:{yards:100, gold:10, legend:100},              /* this many yards spent move the ball one yard: a first down is a Gold or better, a touchdown a Legend */
  back:[10,30,150,1500],                               /* yards back for a card you have, when he already wears five stickers */

  notch:{QB:[0,2,4,6], RB:[0,1,2,3], WR:[0,1,2,3], TE:[0,1,2,3], 'D/ST':[0,2,4,6]},
  cap:[8,10,12],                                       /* the line-up's notches in chapter one, two, and from three on */
  captain:1,                                           /* the Captain counts this many less, never below none */

  sticker:{per:[1,3,6,12], full:5},                    /* drives in the line-up for one sticker; five open a Breakout */
  breakout:[0,50,500,5000],                            /* what the better season costs, by its tier; the Captain's next one is free */

  starter:[2,1,0,0,0],                                 /* the first night: 1 Gold, 1 Silver, 3 Bronze on random spots */
  captains:[['4361741',2024,2023,2026],['3916387',2022,2023,2024],['4239996',2022,2025,2023],   /* Purdy, Lamar Jackson, Etienne */
    ['4426515',2024,2026,2025],['3121422',2023,2022,2024],['4432665',2025,2026,2024]],          /* Nacua, McLaurin, Bowers: Silver, Gold, Legend */

  game:{half:true, qlen:240},                          /* a short game: the second half, two quarters of four minutes */
  next:{near:12, back:1},                              /* the next opponent is one of this many closest to your line-up; back: how near a season of the club that took a title game from you has to be for them to be the next title game */

  chapter:{from:[2026,12,21], days:28,                 /* four weeks each, from this Monday */
    spots:['RB','WR','TE','D/ST','WR','QB'],           /* the goal line's Legend, chapter by chapter, then again */
    yard:20,                                           /* yards gained for one yard line: 2,000 is the field */
    prizes:[[10,'short'],[20,'short'],[30,'short'],[40,'four:1'],[50,'short'],[60,'long'],[70,'short'],[80,'four:2'],[90,'long'],[100,'goal']],   /* 20 and 50 are looks one day */
    lap:{each:1000, quarters:4, prize:'short', last:'four:2'}},                                 /* the second lap: a pack each quarter, a Gold at the end; after it a short pack every 1,000 */

  road:{odds:'long', prize:'4243537-2023', fill:72,    /* a stop's pack is rolled like a long one; all 96 stars: Gabe Davis; a team with no tight end gets a Bronze one about this good */
    snow:['BUF','GB','CHI','CLE','NE','DEN','PIT'], rain:['SEA','MIA'], time:['day','dusk','night'],
    stops:['TEN 2026 2024 2025','CAR 2024 2026 2025','IND 2026 2025 2023','NYG 2025 2024 2026','ARI 2023 2025 2024','LAC 2023 2022 2024',
      'PIT 2022 2023 2024','CHI 2022 2025 2026','LAR 2023 2024 2026','NE 2024 2023 2022','WSH 2023 2024 2022','ATL 2022 2023 2025',
      'CLE 2024 2026 2023','HOU 2022 2023 2025','LV 2022 2025 2023','NYJ 2025 2024 2023','GB 2025 2022 2024','JAX 2024 2022 2026',
      'CIN 2025 2022 2026','NO 2024 2022 2025','BAL 2026 2024 2023','DEN 2023 2026 2024','MIN 2022 2025 2026','SEA 2023 2024 2025',
      'TB 2022 2025 2026','DET 2022 2025 2024','KC 2025 2026 2023','SF 2025 2023 2022','BUF 2026 2024 2023','MIA 2025 2022 2023',
      'DAL 2026 2024 2023','PHI 2026 2025 2022']},

  /* THE CHALLENGES. yd: your own yard line; clock in seconds; q: the quarter; tos, otos: timeouts, yours and theirs; score: yours and
     theirs; two: a touchdown is followed by the two-point try; d: the defense; lent: cards you get for the drive (spot, card);
     plays: the only four that are dealt; goal: each star in a word; time: the light (night if none); at: the numbers those stars ask for (JUDGE, below) */
  ch:[
    {n:1,  name:'Two-minute drill', yd:60, q:4, clock:65,  tos:1, score:[17,21], d:'DAL 2026', goal:['Touchdown','0:20 left','Timeout left'], at:{left:20,tos:1}},
    {n:2,  name:'A kick is enough', yd:60, q:4, clock:45,  tos:2, score:[20,22], d:'KC 2023',  time:'dusk', goal:['Win','Kick from 40','Touchdown'], at:{kick:40}},
    {n:3,  name:'Answer them',      yd:70, q:4, clock:47,  tos:2, score:[14,22], d:'JAX 2024', two:true, goal:['Touchdown','Two points','0:30 left'], at:{left:30}},
    {n:9,  name:'Perfect drive',    yd:65, q:3, clock:420, tos:3, score:[14,14], d:'SEA 2023', time:'day', goal:['Touchdown','No incompletion','No loss'], at:{}},
    {n:13, name:'Screen day',       yd:15, q:2, clock:35,  tos:1, score:[14,14], d:'NYJ 2022', time:'day', lent:[[1,'4429795-2024']], plays:['screen','bubble','tscreen','tunnel'],
      goal:['2 first downs','Gain of 20','Touchdown'], at:{fd:2,gain:20}},
    {n:14, name:'Read day',         yd:45, q:2, clock:65,  tos:1, score:[14,14], d:'BUF 2026', time:'dusk', lent:[[0,'3916387-2024']], plays:['zread','zreadL','rpoSlant','rpoBubble'],
      goal:['2 first downs','Touchdown','Keep and give'], at:{fd:2}},
    {n:15, name:'Go deep',          yd:10, q:3, clock:420, tos:3, score:[14,14], d:'WSH 2023', time:'day', lent:[[0,'3918298-2023'],[2,'3116406-2022']], plays:['verts','posts','yankee','sluggo'],
      goal:['Catch of 25','Catch of 40','TD of 40'], at:{one:25,two:40,td:40}},
    {n:17, name:'Tight end day',    yd:10, q:3, clock:420, tos:3, score:[14,14], d:'ARI 2025', lent:[[4,'15847-2022']], plays:['ystick','teSeam','tdelay','pateseam'],
      goal:['3 catches','50 yards','Touchdown'], at:{rec:3,yds:50}}],

  season:{games:8, wins:5, keep:60},                   /* (12-29) games to a season, wins for the title game, titles kept */
  mile:{td:[10,25,50,100], yd:[1000,2500,5000]},       /* (12-30) what is said over a man when he gets there, over all he has done for you */
  book:{first:5},                                      /* (12-29) the record book: what falls in its first games is written down and not made a thing of */
  how:['','First night','Short pack','Long pack','Gold pack','Prize','Road','Breakout','Legend'],   /* how a card came, by its place in this row: only ever add to the end of it */

  rich:{y:20000, cards:[24,20,12,4], stickers:[5,4], road:[3,2,1], ch:[2,0,3], field:740},   /* ?dyn=rich, on this computer only: yards, cards by tier, the stickers of the Captain and of the next man, the first stops' stars, the first challenges', and how far the ball is */

  nfl:{ARI:['Cardinals','#97233F','#FFB612'],ATL:['Falcons','#A71930','#101010'],BAL:['Ravens','#241773','#9E7C0C'],BUF:['Bills','#00338D','#C60C30'],
    CAR:['Panthers','#0085CA','#101820'],CHI:['Bears','#0B162A','#C83803'],CIN:['Bengals','#FB4F14','#101010'],CLE:['Browns','#311D00','#FF3C00'],
    DAL:['Cowboys','#003594','#869397'],DEN:['Broncos','#FB4F14','#002244'],DET:['Lions','#0076B6','#B0B7BC'],GB:['Packers','#203731','#FFB612'],
    HOU:['Texans','#03202F','#A71930'],IND:['Colts','#002C5F','#A2AAAD'],JAX:['Jaguars','#006778','#D7A22A'],KC:['Chiefs','#E31837','#FFB81C'],
    LAC:['Chargers','#0080C6','#FFC20E'],LAR:['Rams','#003594','#FFD100'],LV:['Raiders','#101010','#A5ACAF'],MIA:['Dolphins','#008E97','#FC4C02'],
    MIN:['Vikings','#4F2683','#FFC62F'],NE:['Patriots','#002244','#C60C30'],NO:['Saints','#101820','#D3BC8D'],NYG:['Giants','#0B2265','#A71930'],
    NYJ:['Jets','#125740','#F4F6F8'],PHI:['Eagles','#004C54','#A5ACAF'],PIT:['Steelers','#101820','#FFB612'],SEA:['Seahawks','#002244','#69BE28'],
    SF:['49ers','#AA0000','#B3995D'],TB:['Buccaneers','#D50A0A','#34302B'],TEN:['Titans','#4B92DB','#0C2340'],WSH:['Commanders','#5A1414','#FFB612']},
  /* (12-30, NFLK) what each of them wears besides its jersey: the helmet, the stripe over it (0: none), the mask, then the pants and their stripe under a coloured jersey and under a white one. As they were worn most often in 2024 and
     2025, looked up in the Gridiron Uniform Database (gridiron-uniforms.com, Who Wore What When, 2024) and in the weekly uniform lists of ESPN, 2025. A stripe of several colours is its strongest one; a horn, a wing, a bolt or a
     tiger's stripes on a helmet can't be drawn and stand as none, but for the Bengals' */
  kit:{ARI:['#e8ebef',0,'#c9ced5','#e8ebef','#97233F','#e8ebef','#97233F'],ATL:['#101010',0,'#c9ced5','#101010','#A71930','#101010','#A71930'],BAL:['#101010',0,'#101010','#e8ebef','#241773','#241773','#101010'],
    BUF:['#e8ebef','#C60C30','#e8ebef','#e8ebef','#00338D','#e8ebef','#00338D'],CAR:['#b0b7bc','#101820','#101820','#e8ebef','#0085CA','#e8ebef','#0085CA'],CHI:['#0B162A',0,'#0B162A','#e8ebef','#C83803','#0B162A','#C83803'],
    CIN:['#FB4F14','#101010','#101010','#e8ebef','#FB4F14','#e8ebef','#101010'],CLE:['#FF3C00','#311D00','#e8ebef','#e8ebef','#FF3C00','#e8ebef','#311D00'],DAL:['#b0b7bc','#003594','#9aa3ab','#e8ebef','#003594','#b0b7bc','#003594'],
    DEN:['#002244',0,'#002244','#e8ebef','#002244','#002244','#FB4F14'],DET:['#b0b7bc','#0076B6','#0076B6','#0076B6','#b0b7bc','#e8ebef','#0076B6'],GB:['#FFB612','#203731','#203731','#FFB612','#203731','#FFB612','#203731'],
    HOU:['#03202F',0,'#03202F','#03202F','#A71930','#03202F','#A71930'],IND:['#e8ebef','#002C5F','#c9ced5','#e8ebef','#002C5F','#e8ebef','#002C5F'],JAX:['#101820',0,'#101820','#e8ebef','#006778','#101820','#006778'],
    KC:['#E31837',0,'#e8ebef','#e8ebef','#E31837','#E31837','#FFB81C'],LAC:['#e8ebef',0,'#FFC20E','#e8ebef','#0080C6','#e8ebef','#0080C6'],LAR:['#003594',0,'#003594','#FFD100','#003594','#003594','#FFD100'],
    LV:['#A5ACAF','#101010','#c9ced5','#A5ACAF','#101010','#A5ACAF','#101010'],MIA:['#e8ebef','#008E97','#e8ebef','#e8ebef','#008E97','#e8ebef','#008E97'],MIN:['#4F2683',0,'#101010','#e8ebef','#4F2683','#4F2683','#FFC62F'],
    NE:['#b0b7bc',0,'#C60C30','#b0b7bc','#002244','#b0b7bc','#002244'],NO:['#D3BC8D','#101820','#101820','#101820','#D3BC8D','#101820','#D3BC8D'],NYG:['#0B2265','#A71930','#c9ced5','#e8ebef','#A71930','#e8ebef','#A71930'],
    NYJ:['#125740',0,'#e8ebef','#e8ebef','#125740','#125740','#F4F6F8'],PHI:['#004C54',0,'#101010','#e8ebef','#101010','#004C54','#101010'],PIT:['#101820','#FFB612','#101820','#FFB612','#101820','#FFB612','#101820'],
    SEA:['#002244',0,'#002244','#002244','#69BE28','#002244','#69BE28'],SF:['#B3995D','#AA0000','#9aa3ab','#B3995D','#AA0000','#B3995D','#AA0000'],TB:['#5B554E',0,'#101010','#5B554E','#D50A0A','#5B554E','#D50A0A'],
    TEN:['#0C2340',0,'#c9ced5','#e8ebef','#0C2340','#4B92DB','#0C2340'],WSH:['#5A1414','#FFB612','#5A1414','#FFB612','#5A1414','#5A1414','#FFB612']}};

/* ── DICE ── the same words always roll the same numbers: a pack is the save's seed and how many packs came before it */
function dice(str){ let h=1779033703^str.length;
  for(let i=0;i<str.length;i++){ h=Math.imul(h^str.charCodeAt(i),3432918353); h=h<<13|h>>>19; }
  h=Math.imul(h^h>>>16,2246822507); h=Math.imul(h^h>>>13,3266489909); let a=(h^h>>>16)>>>0;
  return ()=>{ a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const shuffled=(a,r)=>{ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)), x=a[i]; a[i]=a[j]; a[j]=x; } return a; };
const rollTier=(odds,r)=>{ let u=r()*100; for(let t=3;t>0;t--) if((u-=odds[t])<0) return t; return odds.findIndex(x=>x>0); };

/* ── THE STARS OF A CHALLENGE ── what each of the three asks of the drive; you get the highest one you met. r is the drive's result (DYN.start
   puts it together): how it ended, won, td, two, kick (a good field goal's yards), clock and tos left, st (its totals), ps (the five men's lines)
   and rows (each play: k how it ended, y, at whose ball, caught, keep (a zone read he kept), pull (an RPO he threw), give, fd a first down) */
const most=(r,f)=>r.rows.reduce((m,p)=>f(p)?Math.max(m,p.y):m,0), firsts=r=>r.rows.filter(p=>p.fd).length;
const JUDGE={
  1:(r,a)=>[r.td, r.td&&r.clock>=a.left, r.td&&r.clock>=a.left&&r.tos>=a.tos],
  2:(r,a)=>[r.won, r.won&&r.kick!=null&&r.kick<=a.kick, r.won&&r.td],
  3:(r,a)=>[r.td, r.two, r.two&&r.clock>=a.left],
  9:r=>{ const clean=r.td&&r.st.att===r.st.comp; return [r.td, clean, clean&&!r.st.sk&&!r.rows.some(p=>p.y<0)]; },
  13:(r,a)=>[firsts(r)>=a.fd, most(r,()=>true)>=a.gain, r.td],
  14:(r,a)=>[firsts(r)>=a.fd, r.td, r.td&&r.rows.some(p=>p.keep)&&r.rows.some(p=>p.give)],
  15:(r,a)=>[most(r,p=>p.caught)>=a.one, most(r,p=>p.caught)>=a.two, r.rows.some(p=>p.k==='td'&&p.caught&&p.y>=a.td)],
  17:(r,a)=>[r.ps[4].rec>=a.rec, r.ps[4].recy>=a.yds, r.ps[4].rtd>0]};
function judge(n,r){ const c=T.ch.find(x=>x.n===n); if(!c||!r) return 0; const m=JUDGE[n](r,c.at); return m[2]?3:m[1]?2:m[0]?1:0; }

/* ── THE RULES ─────────────────────────────────────────────────────────────────────────────────────────────────────────
   env: pool and defs (the game's cards, ratings already on them), tier(card) and prize(card) (the game's TIER and isPurp),
   store {get(key), set(key,text)}, and for the tests now() and rnd(). A card is its KEY everywhere: the player's id and the
   season, '4426515-2024'; a defense 'd-16010-2026'. Whatever changes the team is saved, in one write, before it returns. */
function core(env){
  const now=env.now||(()=>Date.now()), rnd=env.rnd||Math.random, store=env.store;

  /* THE CARDS: 720 seasons of 295 players and 160 defenses. x.man: who he is, whatever the season */
  const C=new Map(), LIST=[], TEAM={}, CODE={}; Object.keys(T.nfl).forEach(k=>{ CODE[T.nfl[k][0]]=k; TEAM[k]=[]; });
  const add=(k,c,tm,man)=>{ const x={k,c,man,tm,pos:c.pos,r:c.r,season:c.season,t:TIERS.indexOf(env.tier(c)),prize:!!(env.prize&&env.prize(c))}; C.set(k,x); LIST.push(x); if(TEAM[tm]) TEAM[tm].push(x); };
  env.pool.forEach(p=>add(p.id+'-'+p.season,p,p.tm,String(p.id)));
  env.defs.forEach(d=>{ const c={id:'d'+d.id+'-'+d.season,n:d.n,pos:'D/ST',season:d.season,r:d.r,a:d.a}; add(c.id,c,CODE[d.n],'d'+d.id); });
  /* what a pack can hold: every card at a spot and tier but Gabe Davis, who is only ever won */
  const AT={}; Object.keys(T.notch).forEach(pos=>AT[pos]=TIERS.map((_,t)=>LIST.filter(x=>x.pos===pos&&x.t===t&&!x.prize)));
  const man=k=>{ const x=C.get(k); return x?x.man:null; };

  /* ── WHEN ── chapters go by the phone's own calendar day */
  const dayNo=ms=>{ const d=new Date(ms); return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5); };
  const DAY0=Math.floor(Date.UTC(T.chapter.from[0],T.chapter.from[1]-1,T.chapter.from[2])/864e5);
  const chapter=()=>Math.max(1,1+Math.floor((dayNo(now())-DAY0)/T.chapter.days));
  const spotOf=ch=>T.chapter.spots[(ch-1)%T.chapter.spots.length];
  /* the notches grow with the chapters and never shrink again, even if the phone's clock slips back */
  const cap=()=>T.cap[Math.min(T.cap.length,Math.max(chapter(),s&&s.top||1))-1];

  /* ── THE SAVE ── */
  let s=null, last=null, status='new', broken=false, kept=true;
  const blank=()=>({v:T.v,rev:0,at:now(),y:0,tot:0,cap:null,capCh:0,line:SPOTS.map(()=>null),chains:[0,0],seed:Math.floor(rnd()*2176782336).toString(36)+Math.floor(rnd()*2176782336).toString(36),
    np:0,gp:0,opp:null,field:{ch:chapter(),y:0,got:0},lap:{y:0,got:0},road:T.road.stops.map(()=>0),last:null,rec:[0,0],ch:Array(30).fill(0),want:null,gifts:[],pend:null,live:null,rc:null,face:[],top:1,c:{},
    /* (12-29) sk: the run, 6 is six wins, -2 two losses. sn: the season that is on, its number and its games so far (1 won, 0 lost). tr: the titles, oldest first. m: what each card has done, beside c because
       c is cut to four numbers when it is read. vs: each team, won, lost and the last score. rm: each Road game won, 'stop.game': the score, the day, your best man. A day is a whole number, as dayNo gives it */
    sk:0,sn:{n:1,g:[]},tr:[],m:{},vs:{},rm:{},
    /* rb: the record book (BOOK, below) */
    rb:{},
    /* (12-30) sl: the games of the season that is on: [their side, your points, theirs, your best man, his yards, which of its games it was]. The next season starts it afresh */
    sl:[],
    /* (12-30) ts: the title games that were lost, oldest first: the season, its record with this game, the score, the opponent, the season's results, your best man and his yards, the day, and done once a title was won against that club. Beside tr, where an app from before would take them for titles */
    ts:[]});
  /* UP[n] takes a save of version n to n+1. Never remove one: an old phone may still hold it */
  const UP={0:o=>{ o.v=1; }};
  const num=(v,d,hi)=>typeof v!=='boolean'&&v!==null&&v!==''&&Number.isFinite(+v)?Math.min(hi==null?Number.MAX_SAFE_INTEGER:hi,Math.max(0,+v)):d, int=(v,d,hi)=>Math.floor(num(v,d,hi));
  const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v), few=(a,n,hi)=>Array.from({length:n},(_,i)=>int(Array.isArray(a)?a[i]:0,0,hi));
  const results=a=>(Array.isArray(a)?a:[]).slice(0,T.season.games).map(v=>v===1||v===true||v==='1'?1:0);
  /* any save at all, put right: what is missing is filled in, what makes no sense is dropped, and every card that is in it stays */
  function mend(o){ const b=blank(), q=Object.assign({},b,o);
    q.v=T.v; ['rev','y','tot','np','gp','capCh','at','top'].forEach(k=>q[k]=int(o[k],b[k])); q.seed=typeof o.seed==='string'&&o.seed?o.seed:b.seed;
    q.chains=[0,1].map(i=>num(Array.isArray(o.chains)?o.chains[i]:0,0,T.chain.legend)); q.rec=few(o.rec,2); q.road=few(o.road,T.road.stops.length,3); q.ch=few(o.ch,30,3);
    q.field=obj(o.field)?{ch:Math.max(1,int(o.field.ch,b.field.ch)),y:int(o.field.y,0,T.chapter.yard*100),got:int(o.field.got,0,T.chapter.prizes.length)}:b.field;
    q.lap=obj(o.lap)?{y:int(o.lap.y,0),got:int(o.lap.got,0)}:b.lap;
    q.c={}; if(obj(o.c)) for(const k of Object.keys(o.c)) if(/^d?-?\d+-\d{4}$/.test(k)&&Array.isArray(o.c[k])){ const c=few(o.c[k],4); c[0]=Math.max(1,c[0]); c[3]=Math.min(T.sticker.full,c[3]); q.c[k]=c; }
    q.last=T.nfl[o.last]?o.last:null; q.opp=C.has(o.opp)?o.opp:null; q.gifts=(Array.isArray(o.gifts)?o.gifts:[]).filter(g=>typeof g==='string'&&parse(g));
    q.cap=typeof o.cap==='string'&&C.has(o.cap)?o.cap:null; if(!q.cap){ const k=Object.keys(q.c).find(k=>C.has(k)&&C.get(k).pos!=='D/ST'); if(k) q.cap=k; }
    if(q.cap&&!q.c[q.cap]) q.c[q.cap]=[1,0,0,0];
    q.want=C.has(o.want)&&C.get(o.want).t===3&&!C.get(o.want).prize&&!q.c[o.want]?o.want:null;
    q.pend=obj(o.pend)&&Array.isArray(o.pend.four)&&o.pend.four.length===4&&o.pend.four.every(k=>C.has(k))?o.pend:null;
    if(obj(o.pend)&&!q.pend){ if(o.pend.paid>0) q.y+=int(o.pend.paid,0); else q.gifts.push('short'); }   /* a pack whose cards are gone from the game: the yards come back */
    { const k=Number.isFinite(+o.sk)&&typeof o.sk!=='boolean'?Math.trunc(+o.sk):0; q.sk=Math.max(-q.rec[1],Math.min(q.rec[0],k)); }
    q.sn=obj(o.sn)?{n:Math.max(1,int(o.sn.n,1)),g:results(o.sn.g)}:b.sn; if(over(q.sn)&&!title(q.sn)) q.sn={n:q.sn.n+1,g:[]};
    q.tr=(Array.isArray(o.tr)?o.tr:[]).filter(t=>obj(t)&&known(t.opp)).slice(-T.season.keep).map(t=>({n:Math.max(1,int(t.n,1)),rec:few(t.rec,2),score:few(t.score,2),opp:t.opp,at:int(t.at,0),six:(Array.isArray(t.six)?t.six:[]).filter(k=>C.has(k)).slice(0,SPOTS.length)}));
    q.ts=(Array.isArray(o.ts)?o.ts:[]).filter(t=>obj(t)&&known(t.opp)).slice(-T.season.keep).map(t=>({n:Math.max(1,int(t.n,1)),rec:few(t.rec,2),score:few(t.score,2),opp:t.opp,g:results(t.g),k:C.has(t.k)?t.k:0,y:C.has(t.k)?int(t.y,0,1999):0,at:int(t.at,0),done:t.done?1:0}));
    q.m={}; if(obj(o.m)) for(const k of Object.keys(o.m)) if(q.c[k]&&Array.isArray(o.m[k])){ const a=o.m[k], opp=known(a[3])&&int(a[2],0)?a[3]:0; q.m[k]=[int(a[0],0),int(a[1],0),opp?int(a[2],0):0,opp,int(a[4],0),int(a[5],0),int(a[6],0)]; }
    q.vs={}; if(obj(o.vs)) for(const tm of Object.keys(o.vs)) if(T.nfl[tm]&&Array.isArray(o.vs[tm])){ const a=few(o.vs[tm],4); if(a[0]+a[1]) q.vs[tm]=a; }
    q.rm={}; if(obj(o.rm)) for(const k of Object.keys(o.rm)){ const [i,g]=k.split('.').map(Number), a=o.rm[k]; if(/^\d+\.[0-2]$/.test(k)&&T.road.stops[i]&&g<q.road[i]&&Array.isArray(a)) q.rm[k]=[int(a[0],0),int(a[1],0),int(a[2],0),C.has(a[3])?a[3]:0]; }
    q.rb=bookOf(o.rb,q); q.sl=gamesOf(o.sl,q.sn);
    q.live=lively(o.live); if(q.live) q.live.ttl=!!q.live.ttl&&q.live.k==='next'&&title(q.sn); q.rc=obj(o.rc)&&obj(o.rc.pay)&&Array.isArray(o.rc.score)?o.rc:null;
    q.line=SPOTS.map((_,i)=>Array.isArray(o.line)?o.line[i]:null); q.face=[...new Set(Array.isArray(o.face)?o.face:[])].filter(i=>Number.isInteger(i)&&i>=0&&i<SPOTS.length);
    if(q.cap) seatAll(q); return q; }
  /* a game that was on when the app went away, if it can be told what it was. mid: the whole game as it stood (v6-match.js, soloPack), t: how often it has been written */
  function lively(L){ if(!obj(L)||!Array.isArray(L.line)||!(L.k==='next'||(L.k==='road'&&T.road.stops[L.i]&&L.g>=0&&L.g<3)||(L.k==='ch'&&T.ch.some(c=>c.n===L.n)))) return null;
    return Object.assign({},L,{yd:int(L.yd,0),dr:int(L.dr,0),by:few(L.by,5),td:few(L.td,5),s:few(L.s,2),lent:Array.isArray(L.lent)?L.lent:[],t:int(L.t,0),st:L.k==='ch'?int(L.st,0,3):0,mid:L.k!=='ch'&&obj(L.mid)&&obj(L.mid.s)&&Array.isArray(L.mid.s.score)&&typeof L.o==='string'&&!!side(...sideArgs(L.o))&&L.line.length===6&&L.line.every(k=>C.has(k))?L.mid:null}); }
  /* a side as the save writes one, 'KC 2025' */
  const known=x=>typeof x==='string'&&/^[A-Z]{2,3} \d{4}$/.test(x)&&!!side(...sideArgs(x)), today=()=>dayNo(now());
  /* A SEASON (12-29) is eight games: every next game, and every Road game until it is won. Five wins or more of them and the next one is for the title; it waits as long as it takes, and what is
     played on the Road meanwhile counts for the record alone. A challenge and a Road game already won count for nothing here */
  const wins=S=>S.g.reduce((a,b)=>a+b,0), over=S=>S.g.length>=T.season.games, title=S=>over(S)&&wins(S)>=T.season.wins;
  /* its games at any rate, put right: one that can't be told, or doesn't go with the square it stands for, is left out by itself, the others stay. A game won or lost while this was off, or in an app from before, has no row, nor has one that broke off while you were ahead */
  const gamesOf=(a,S)=>{ const at={}; (Array.isArray(a)?a:[]).forEach(x=>{ if(!Array.isArray(x)||!known(x[0])) return; const p=[x[1],x[2]].map(v=>int(v,-1,299)), n=int(x[5],0); if(p[0]<0||p[1]<0||S.g[n-1]!==(p[0]>p[1]?1:0)) return;
    const k=C.has(x[3])?x[3]:0; at[n]=[x[0],p[0],p[1],k,k?int(x[4],0,1999):0,n]; }); return Object.keys(at).map(n=>at[n]).sort((a,b)=>a[5]-b[5]); };
  /* six men who may play together: owned, at their spot, one card a man, inside the notches */
  function seatAll(q){ const S0=s; s=q; try{
    const own=pos=>LIST.filter(x=>x.pos===pos&&q.c[x.k]).sort((a,b)=>b.r-a.r), used=new Set();
    q.line=q.line.map((k,i)=>{ const x=C.get(k); if(!x||!q.c[k]||x.pos!==SPOTS[i]||used.has(x.man)) return null; used.add(x.man); return k; });
    SPOTS.forEach((pos,i)=>{ if(q.line[i]) return; let x=own(pos).filter(x=>!used.has(x.man)).pop(); if(!x){ x=AT[pos][0].find(x=>!used.has(x.man)); q.c[x.k]=q.c[x.k]||[1,0,0,0]; } used.add(x.man); q.line[i]=x.k; });
    for(let n=0;n<24&&sum(q.line)>cap();n++){ const i=q.line.map((k,i)=>[notch(k),i]).sort((a,b)=>b[0]-a[0])[0][1], less=own(SPOTS[i]).find(x=>notch(x.k)<notch(q.line[i])&&!q.line.some((k,j)=>j!==i&&man(k)===x.man));
      const x=less||AT[SPOTS[i]][0].find(x=>!q.line.some(k=>man(k)===x.man)); q.c[x.k]=q.c[x.k]||[1,0,0,0]; q.line[i]=x.k; }
    }finally{ s=S0; } }
  /* a save this app doesn't know yet (from a newer version of it) is left exactly as it is, and nothing here changes it */
  const ready=()=>{ sync(); return status==='ok'; };
  function save(){ s.rev++; s.at=now(); s.top=Math.max(s.top,chapter()); const raw=JSON.stringify(s); try{ store.set(T.key,raw); last=raw; kept=true; }catch(e){ kept=false; } }
  /* another tab may have played on: then its team is the one that counts */
  function sync(){ let raw=null; try{ raw=store.get(T.key); }catch(e){ return; } if((raw||null)!==(last||null)) read(raw); }
  function read(raw){ last=raw||null;
    if(!raw){ s=blank(); status='new'; return; }
    let o=null; try{ o=JSON.parse(raw); }catch(e){}
    if(!obj(o)){ broken=true; try{ store.set(T.key+'-bad',raw); }catch(e){} s=blank(); status='new'; return; }   /* can't be read at all: the text is kept beside it, never thrown away */
    if(int(o.v,0)>T.v){ try{ s=mend(o); }catch(e){ s=blank(); } status='newer'; return; }
    for(let v=int(o.v,0);v<T.v;v++) if(UP[v]) UP[v](o);
    s=mend(o); status=s.cap?'ok':'new';
    if(status==='ok'){ turn(); if(s.live&&!s.live.mid){ const L=s.live; settle(L,{done:false,score:L.s,yd:L.yd,dr:L.dr,by:L.by,stars:L.st||0}); save(); } } }   /* a game whose place was kept waits for him (waiting()); a try at a challenge that was left ends there, and pays what it had */

  /* ── THE LINE-UP ── */
  const isCap=k=>!!s.cap&&man(k)!=null&&man(k)===man(s.cap);   /* the Captain is the man, whichever season of his */
  const notch=k=>{ const x=C.get(k); if(!x) return 0; const n=T.notch[x.pos][x.t]; return isCap(k)?Math.max(0,n-T.captain):n; };
  const sum=L=>L.reduce((a,k)=>a+notch(k),0);
  /* the line-up with this card at this spot, and whether it goes. If he (or another season of him) is at the other receiver spot, the two trade places */
  function seat(i,k){ const x=C.get(k), L=s.line.slice(); if(!x||!s.c[k]||x.pos!==SPOTS[i]) return {ok:false,line:null,sum:sum(s.line),cap:cap()};
    const j=L.findIndex((q,n)=>n!==i&&man(q)===x.man); if(j>=0) L[j]=L[i]; L[i]=k; const n=sum(L); return {ok:n<=cap(),line:L,sum:n,cap:cap()}; }
  function put(i,k){ if(!ready()) return false; const q=seat(i,k); if(!q.ok) return false; s.line=q.line; save(); return true; }
  /* the cards you own for a spot, best first: what each would cost there and whether it goes in */
  const options=i=>LIST.filter(x=>x.pos===SPOTS[i]&&s.c[x.k]).sort((a,b)=>b.r-a.r||(a.k<b.k?-1:1)).map(x=>{ const q=seat(i,x.k); return Object.assign(info(x.k),{in:s.line[i]===x.k,ok:q.ok,sum:q.sum}); });
  /* where a card could go right now: each spot of his, who would leave, and whether it goes */
  const seats=k=>SPOTS.map((pos,i)=>({i,pos})).filter(q=>C.get(k)&&C.get(k).pos===q.pos&&!s.line.includes(k)).map(q=>{ const z=seat(q.i,k); return {i:q.i,out:s.line[q.i],ok:z.ok,sum:z.sum,cap:z.cap}; });

  /* one card and how you stand with it */
  function info(k){ const x=C.get(k); if(!x) return null; const c=s.c[k]||null;
    return {k,card:x.c,pos:x.pos,t:x.t,tier:TIERS[x.t],r:x.r,tm:x.tm,season:x.season,own:!!c,copies:c?c[0]:0,drives:c?c[1]:0,yards:c?c[2]:0,stickers:c?c[3]:0,
      per:T.sticker.per[x.t],toNext:T.sticker.per[x.t]-(c?c[1]%T.sticker.per[x.t]:0),notch:notch(k),captain:isCap(k),prize:x.prize,grow:grow(k)}; }

  /* ── A CARD COMES IN ── a new one goes in the binder; one you have puts a sticker on, and yards back once he wears five */
  const got=(k,how)=>{ if(stoOn()) s.m[k]=[0,0,0,0,Math.max(0,T.how.indexOf(how)),today(),0]; };
  function take(k,how){ const x=C.get(k), c=s.c[k], R={k,t:x.t,fresh:!c,sticker:0,back:0,page:null};
    if(!c){ const full=page(x.tm).full; s.c[k]=[1,0,0,0]; got(k,how); if(s.want===k) s.want=null; if(!full&&page(x.tm).full) R.page=x.tm; }
    else { c[0]++; if(c[3]<T.sticker.full) R.sticker=++c[3]; else { R.back=T.back[x.t]; s.y+=R.back; } }
    return R; }

  /* ── THE FIRST NIGHT ── */
  const captains=()=>T.captains.map(([id,a,b,c],i)=>({i,start:info(id+'-'+a),path:[id+'-'+a,id+'-'+b,id+'-'+c]}));
  /* the Captain and his five: always the same mix, on spots that fall as they may */
  function begin(i){ sync(); if(status!=='new'||!T.captains[i]) return null; const k=T.captains[i][0]+'-'+T.captains[i][1], r=dice(s.seed+'|first'), at=SPOTS.indexOf(C.get(k).pos), used=new Set([man(k)]);
    s.cap=k; s.capCh=chapter(); s.c[k]=[1,0,0,0]; s.line[at]=k; s.field.ch=chapter(); const tiers=shuffled(T.starter,r), five=[];
    SPOTS.forEach((pos,j)=>{ if(j===at) return; const t=tiers.pop(), x=shuffled(AT[pos][t].filter(x=>!used.has(x.man)),r)[0]; used.add(x.man); s.c[x.k]=[1,0,0,0]; s.line[j]=x.k; five.push({i:j,k:x.k,t}); });
    s.line.forEach(k=>got(k,'First night')); s.face=five.map(q=>q.i); status='ok'; save(); return {captain:k,five}; }
  /* s.face: the spots of that night whose cards still lie face down; the screens say so as each one is turned */
  function turned(i){ if(!ready()||!s.face.includes(i)) return false; s.face=s.face.filter(j=>j!==i); save(); return true; }

  /* ── PACKS ── */
  /* a pack you were given waits in s.gifts as a word: 'short', 'long', 'four:1' (one of four Silvers, your spot), 'four:3:RB', 'road:TEN' */
  function parse(g){ const [k,a,b]=String(g).split(':'); if(k==='short'||k==='long') return {k,spot:!!T.packs[k].spot,up:!!T.packs[k].up,pos:null,t:null,tm:null};
    if(k==='four'&&+a>=1&&+a<=3&&(!b||T.notch[b])) return {k,t:+a,pos:b||null,spot:!b,up:true,tm:null}; if(k==='road'&&T.nfl[a]) return {k,tm:a,spot:false,up:true,pos:null,t:null}; return null; }
  const gifts=()=>s.gifts.map((g,i)=>Object.assign({i},parse(g)));
  /* THE FOUR CARDS are ones you don't own as long as four are left; then the ones that are left, filled up with ones you have */
  const fourOf=(L,r)=>{ const no=L.filter(x=>!s.c[x.k]), f=shuffled(no,r).slice(0,4); if(f.length<4) f.push(...shuffled(L.filter(x=>s.c[x.k]),r).slice(0,4-f.length)); return f; };
  /* a Road stop's four are that team's own, at any spot: of the tier that was rolled, or the nearest one under it with somebody you don't have, then
     filled from the tiers below. Two teams have no Legend at all, so the four can be of two tiers: that is why they lie face up */
  function fourOfTeam(tm,t,r){ const all=TEAM[tm].filter(x=>!x.prize), no=all.filter(x=>!s.c[x.k]), order=n=>[n,n-1,n-2,n-3,n+1,n+2,n+3].filter(q=>q>=0&&q<=3), src=no.length?no:all;
    t=order(t).find(n=>src.some(x=>x.t===n)); const f=[]; for(const L of [no,all]) for(const n of order(t)) if(f.length<4) f.push(...shuffled(L.filter(x=>x.t===n&&!f.includes(x)),r).slice(0,4-f.length)); return {t,four:f}; }
  const price=k=>T.packs[k]?T.packs[k].price:null, can=k=>status==='ok'&&!s.pend&&price(k)!=null&&s.y>=price(k);
  /* OPEN ONE. kind: 'short', 'long', 'gold', or 'gift' with o.i; o.pos where you choose the spot. The yards are paid, the dice are cast and
     all of it is saved before this returns, so there is nothing to see twice by closing the app. What comes back is s.pend:
     {k, pos, t, four, up, paid, luck (the tier the dice gave), by ('gold' or 'legend' when the chains made it one), from, to (the chains before and at the opening), tm} */
  function open(kind,o){ o=o||{}; if(!ready()||s.pend) return null; let P, g=null, paid=0;
    if(kind==='gift'){ g=parse(s.gifts[o.i||0]||''); if(!g) return null; P=g.k==='four'?{}:T.packs[g.k==='road'?T.road.odds:g.k]; } else { P=T.packs[kind]; if(!P||!P.odds||!can(kind)) return null; paid=P.price; }
    const choose=g?g.spot:!!P.spot; if(choose&&!T.notch[o.pos]) return null;
    if(g) s.gifts.splice(o.i||0,1); else s.y-=paid; s.np++; const r=dice(s.seed+'|'+s.np);
    let t=g&&g.k==='four'?g.t:rollTier(P.odds,r), by=null; const luck=t, from=s.chains.slice();
    if(paid){ const n=paid/T.chain.yards; s.chains=s.chains.map(v=>v+n); if(s.chains[1]>=T.chain.legend&&t<3){ t=3; by='legend'; } else if(s.chains[0]>=T.chain.gold&&t<2){ t=2; by='gold'; } }
    const to=s.chains.slice(); if(paid){ if(t>=2) s.chains[0]=0; if(t===3) s.chains[1]=0; }
    let pos=choose?o.pos:g&&g.pos||null, four;
    if(g&&g.k==='road'){ const q=fourOfTeam(g.tm,t,r); t=q.t; four=q.four; } else { if(!pos) pos=SPOTS[Math.floor(r()*SPOTS.length)]; four=fourOf(AT[pos][t],r); }
    s.pend={k:g?g.k:kind,pos,t,four:shuffled(four,r).map(x=>x.k),up:g?g.up:!!P.up,paid,luck,by,from,to,tm:g?g.tm:null}; save(); return s.pend; }
  /* the pack has been torn: whoever comes back to it sees the four, not the wrapper */
  function ripped(){ if(ready()&&s.pend&&!s.pend.seen){ s.pend.seen=1; save(); } }
  /* TAKE ONE of the four (0 to 3). Back comes what it was: fresh, or a sticker, or yards back; page: a team page it just filled; seats: where he could play */
  function pick(i){ if(!ready()||!s.pend||!s.pend.four[i]) return null; const p=s.pend, R=take(p.four[i],p.k==='four'?(p.t===3?'Legend':'Prize'):p.k==='road'?'Road':p.k[0].toUpperCase()+p.k.slice(1)+' pack'); s.pend=null; save(); return Object.assign(R,{four:p.four,seats:seats(R.k)}); }
  /* THE ONE YOU WANT: pin a Legend, and buy him by name */
  const wantable=k=>{ const x=C.get(k); return !!x&&x.t===3&&!x.prize&&!s.c[k]; };
  function pin(k){ if(!ready()||(k!=null&&!wantable(k))) return false; s.want=k==null?null:k; save(); return true; }
  function buyWant(k){ k=k||s.want; if(!ready()||s.pend||!wantable(k)||s.y<T.packs.want.price) return null; s.y-=T.packs.want.price; const R=take(k,'Legend'); save(); return Object.assign(R,{seats:seats(k)}); }

  /* ── BREAKOUTS ── the better seasons of the same man (a better year of the same team, for a defense) */
  /* what he could still grow into: price, and free for the Captain's next tier up (once: a man you already have better pays like anyone) */
  function grow(k){ const x=C.get(k); if(!x||x.prize) return []; const more=LIST.filter(q=>q.man===x.man&&q.t>x.t&&!q.prize), free=isCap(k)&&!more.some(q=>s.c[q.k]);
    return more.filter(q=>!s.c[q.k]).sort((a,b)=>a.t-b.t||b.r-a.r).map(q=>{ const f=free&&q.t===x.t+1; return {k:q.k,t:q.t,r:q.r,season:q.season,price:f?0:T.breakout[q.t],free:f}; }); }
  const ripe=k=>!!s.c[k]&&s.c[k][3]>=T.sticker.full;
  const breakouts=()=>Object.keys(s.c).filter(k=>ripe(k)&&grow(k).length).map(k=>({k,to:grow(k)}));
  function breakout(k,to){ if(!ready()||s.pend||!ripe(k)) return null; const q=grow(k).find(q=>q.k===to); if(!q||s.y<q.price) return null; s.y-=q.price; const R=take(to,'Breakout'); if(isCap(k)) s.cap=to; save(); return Object.assign(R,{price:q.price,seats:seats(to)}); }
  /* a new Captain, once a chapter: any player you own (never a defense) */
  const canName=()=>status==='ok'&&chapter()>s.capCh;
  const captainFits=k=>{ const old=s.cap; s.cap=k; const n=sum(s.line); s.cap=old; return {ok:n<=cap(),sum:n,cap:cap()}; };   /* the six as they would count with him: the old one loses his notch */
  function nameCaptain(k){ const x=C.get(k); if(!ready()||!canName()||!x||!s.c[k]||x.pos==='D/ST'||isCap(k)||!captainFits(k).ok) return false; s.cap=k; s.capCh=chapter(); save(); return true; }

  /* ── THE FIELD ── each chapter has one, with a Legend at the end. An unfinished one waits; the next opens when its chapter has come and this
     one is done. Until then the yards go round again */
  const FULL=T.chapter.yard*100, prizeOf=(p,ch)=>p==='goal'?'four:3:'+spotOf(ch):p;
  function turn(){ if(s.field.y>=FULL&&s.field.ch<chapter()){ s.field={ch:s.field.ch+1,y:0,got:0}; const L=T.chapter.lap, all=L.each*L.quarters; if(s.lap.y>=all){ const y=(s.lap.y-all)%L.each; s.lap={y,got:0}; } return true; } return false; }
  function gain(yd){ const out=[], give=(p,at)=>{ s.gifts.push(p); out.push({at,gift:parse(p)}); }; let n=yd;
    while(n>0){ if(s.field.y<FULL){ const go=Math.min(n,FULL-s.field.y); s.field.y+=go; n-=go;
        while(s.field.got<T.chapter.prizes.length&&s.field.y>=T.chapter.prizes[s.field.got][0]*T.chapter.yard){ const [at,p]=T.chapter.prizes[s.field.got++]; give(prizeOf(p,s.field.ch),at); } }
      else if(!turn()){ const L=T.chapter.lap; s.lap.y+=n; n=0; while(s.lap.y>=(s.lap.got+1)*L.each){ s.lap.got++; give(s.lap.got===L.quarters?L.last:L.prize,null); } } }
    turn(); return out; }
  /* the field as it stands: the ball's yard line, each prize with its line, what it is and whether you have it, and the extra lap once it's done */
  function field(){ if(status==='ok') turn(); const F=s.field, L=T.chapter.lap; return {ch:F.ch,now:chapter(),spot:spotOf(F.ch),y:F.y,full:FULL,line:F.y/T.chapter.yard,done:F.y>=FULL,
    prizes:T.chapter.prizes.map(([at,p],i)=>Object.assign({at,got:i<F.got},parse(prizeOf(p,F.ch)))), lap:F.y>=FULL?{y:s.lap.y,got:s.lap.got,next:(s.lap.got+1)*L.each,each:L.each}:null}; }

  /* ── WHO YOU PLAY ── a real defense and the five of that same year; a spot without one is filled from the team's nearest season */
  const SIDES={};
  function side(tm,season){ const id=tm+' '+season; if(SIDES[id]) return SIDES[id]; const d=(TEAM[tm]||[]).find(x=>x.pos==='D/ST'&&x.season===season); if(!d) return null; const used=new Set();
    const five=SPOTS.slice(0,5).map(pos=>{ const L=TEAM[tm].filter(x=>x.pos===pos&&!x.prize&&!used.has(x.man));
      const x=L.sort((a,b)=>Math.abs(a.season-season)-Math.abs(b.season-season)||b.r-a.r)[0]||AT[pos][0].filter(x=>x.season===season).sort((a,b)=>Math.abs(a.r-T.road.fill)-Math.abs(b.r-T.road.fill)||(a.k<b.k?-1:1))[0]; used.add(x.man); return x.c; });
    const off=Math.round(five.reduce((a,p)=>a+p.r,0)/5); return SIDES[id]={id,tm,n:T.nfl[tm][0],season,d:d.k,dst:d.c,dr:d.r,dt:d.t,five,off,str:(off+d.r)/2}; }
  const strength=L=>{ const v=L.map(k=>C.get(k)?C.get(k).r:72); return (Math.round(v.slice(0,5).reduce((a,b)=>a+b,0)/5)+v[5])/2; };
  /* THE NEXT GAME: a side as strong as the six you have in. The dice are cast by how many games you have played, so the same six always meet the
     same side until they have played it: coming back later or closing the app doesn't bring another one */
  function opponent(){ const me=strength(s.line), r=dice(s.seed+'|g'+s.gp);
    const L=LIST.filter(x=>x.pos==='D/ST'&&x.k!==s.opp).map(x=>side(x.tm,x.season)).sort((a,b)=>Math.abs(a.str-me)-Math.abs(b.str-me)||(a.id<b.id?-1:1)).slice(0,T.next.near);
    const o=L[Math.floor(r()*L.length)]; return {o,home:r()<.5,time:T.road.time[Math.floor(r()*3)]}; }
  /* THEY ARE BACK (12-30, LOSTB): the title game is against the club that took the last one from you, the later one first if there are two, in the season of theirs that is nearest to your six. Only if that is as
     near as the ordinary ones are (T.next.back): otherwise it is the side the dice gave, o, and they come another time. The dice are not touched */
  function again(o){ if(!lobOn()) return o; const me=strength(s.line), off=q=>Math.abs(q.str-me);
    for(const t of s.ts.slice().reverse()){ if(t.done) continue; const tm=sideArgs(t.opp)[0], q=TEAM[tm].filter(x=>x.pos==='D/ST').map(x=>side(tm,x.season)).sort((a,b)=>off(a)-off(b)||(a.id<b.id?-1:1))[0]; if(q&&off(q)<=T.next.back) return q; }
    return o; }
  const STOPS=T.road.stops.map((x,i)=>{ const [tm,...y]=x.split(' '); return {i,tm,years:y.map(Number)}; });
  const sky=tm=>T.road.snow.includes(tm)?'snow':T.road.rain.includes(tm)?'rain':'clear';
  const openStop=i=>i===0||s.road[i-1]>0;
  /* the 32 stops. open: you may play here; shut: you lost here, so somebody else first; g: the game that is next (0 to 2), or null with all three won */
  const road=()=>STOPS.map((q,i)=>({i,tm:q.tm,n:T.nfl[q.tm][0],stars:s.road[i],open:openStop(i),shut:s.last===q.tm,g:s.road[i]<3?s.road[i]:null,sky:sky(q.tm)}));
  const roadGame=(i,g)=>{ const q=STOPS[i], o=q&&side(q.tm,q.years[g]); return o?Object.assign({i,g,won:g<s.road[i],sky:sky(q.tm),time:T.road.time[g]},o):null; };
  const stars=()=>s.road.reduce((a,b)=>a+b,0);
  const challenges=()=>T.ch.map(c=>({n:c.n,name:c.name,goal:c.goal,stars:s.ch[c.n-1],d:side(...sideArgs(c.d)),lent:(c.lent||[]).map(([i,k])=>({i,k}))}));
  const sideArgs=x=>[x.split(' ')[0],+x.split(' ')[1]];
  const titled=()=>seaOn()&&title(s.sn);
  /* the season as it stands: its number, its games, what is won and lost, ttl: the title game is next. Null with the switch off */
  const season=()=>seaOn()&&status==='ok'?{n:s.sn.n,g:s.sn.g.slice(),w:wins(s.sn),l:s.sn.g.length-wins(s.sn),ttl:title(s.sn)}:null;
  /* what a man has done for you, in every season of his you own; how and when this card of his came */
  function story(k){ const x=C.get(k); if(!stoOn()||!x||!s.c[k]) return null; const R={games:0,td:0,yards:0,drives:0,titles:0,best:0,opp:null,how:null,at:0}, a=s.m[k];
    LIST.forEach(q=>{ const c=q.man===x.man&&s.c[q.k], a=s.m[q.k]; if(!c) return; R.drives+=c[1]; R.yards+=c[2]; if(!a) return; R.games+=a[0]; R.td+=a[1]; R.titles+=a[6]; if(a[2]>R.best){ R.best=a[2]; R.opp=a[3]; } });
    if(a&&T.how[a[4]]){ R.how=T.how[a[4]]; R.at=a[5]; } return R; }
  /* the last time you met them, any season of theirs: won, lost, the last score. And a Road game you won: the score, the day, your best man */
  const met=tm=>{ const a=memOn()&&s.vs[tm]; return a?{w:a[0],l:a[1],score:[a[2],a[3]]}:null; }, beat=(i,g)=>{ const a=memOn()&&g<s.road[i]&&s.rm[i+'.'+g]; return a?{score:[a[0],a[1]],at:a[2],k:a[3]||null}:null; };

  /* ── A GAME FROM START TO END ── plan, snap, play (after every play), finish or quit.
     plan(kind,a,b): 'next'; 'road' with the stop and the game; 'ch' with the challenge's number. Null when you may not: a stop that isn't open, a
     team you just lost to, a game that isn't up yet, or while another one waits to be finished. It changes nothing. pays: whether this one can pay (a Road game you have won doesn't) */
  function plan(kind,a,b){ if(status!=='ok'||s.live) return null; const line=s.line.slice(), base={kind,i:null,g:null,n:null,line,lent:[],five:null,dst:C.get(line[5]).c,gp:s.gp,pays:true,home:true,time:'day',sky:'clear',ttl:false,drill:null,plays:null};
    const mk=(o,x)=>{ const p=Object.assign(base,{opp:o.id,o,label:o.season+' '+o.n},x); p.five=p.line.slice(0,5).map(k=>C.get(k).c); return p; };
    if(kind==='next'){ const q=opponent(); if(titled()) return mk(again(q.o),{time:'night',ttl:true});   /* the side the dice gave, or the club that is back: at home, at night, in the dry */
      return mk(q.o,{home:q.home,time:q.time,sky:q.home?'clear':sky(q.o.tm)}); }
    if(kind==='road'){ const i=+a, g=b==null?Math.min(2,s.road[i]):+b, q=roadGame(i,g); if(!q||!openStop(i)||g>s.road[i]||s.last===q.tm) return null; return mk(side(q.tm,q.season),{i,g,home:false,time:q.time,sky:q.sky,pays:!q.won}); }
    if(kind==='ch'){ const c=T.ch.find(c=>c.n===+a); if(!c) return null;
      (c.lent||[]).forEach(([i,k])=>{ const j=line.findIndex(q=>man(q)===man(k)), at=j>=0?j:i; line[at]=k; base.lent.push(at); });   /* he takes his own spot if you have him in already */
      return mk(side(...sideArgs(c.d)),{n:c.n,label:c.name,time:c.time||'night',plays:c.plays||null,drill:{yd:c.yd,q:c.q,clock:c.clock,tos:c.tos,otos:c.otos||0,s0:c.score[0],def:c.score[1]-c.score[0],down:c.down||0,togo:c.togo||0,two:!!c.two}}); }
    return null; }
  /* THE FIRST SNAP: from here on it counts. No game is ever played twice (12-24, Bryan: "nobody should be able to retry a loss"): the whole of it is
     kept after every play and gone back to, a play he leaves in the middle of counts as if it went badly, and a challenge he leaves is over */
  /* a plan is good only as long as nothing has been played since that changes it, here or in another tab: the next game is still that one, the stop still open,
     the team there still willing, and it still pays */
  function fits(p){ if(!ready()||!p||s.live) return false; const q=plan(p.kind,p.kind==='ch'?p.n:p.i,p.g); return !!q&&q.opp===p.opp&&q.pays===p.pays&&!!q.ttl===!!p.ttl&&(p.kind!=='next'||q.gp===p.gp); }
  function snap(p){ if(!fits(p)) return false; s.live={k:p.kind,i:p.i,g:p.g,n:p.n,o:p.opp,line:p.line,lent:p.lent,home:!!p.home,time:p.time,sky:p.sky,ttl:!!p.ttl,yd:0,dr:0,by:[0,0,0,0,0],td:[0,0,0,0,0],s:[0,0],t:1,mid:null}; if(p.kind!=='ch') s.gp++; if(p.kind==='next') s.opp=p.o.d; save(); return true; }
  /* after every play: yd gained in the game so far, dr drives begun, by the yards and td the touchdowns of each of the five, score */
  const note=q=>Object.assign(s.live,{yd:int(q.yd,0),dr:int(q.dr,0),by:few(q.by,5),td:few(q.td,5),s:few(q.score,2)});
  function play(q){ if(!ready()||!s.live) return false; note(q); save(); return true; }
  /* the game as it stands (mid, from v6-match.js) goes in the save, with q as in play. t: the count of writes the caller knows of; if the save has another
     one, this game has been played on somewhere else, and nothing of it is written (0). Back comes the new count */
  function keep(mid,t,q){ if(!ready()||!s.live||s.live.t!==t) return 0; if(q) note(q); s.live.mid=mid; s.live.t++; save(); if(!kept&&mid.story){ s.live.mid=Object.assign({},mid,{story:null}); save(); } return s.live.t; }
  /* the game that waits for him, as a plan to go on with: plan()'s, and mid, t, score, q and clock, dr. Null when there is none */
  function waiting(){ const L=s.live; if(status!=='ok'||!L||!L.mid) return null; const o=side(...sideArgs(L.o)), m=L.mid.s;
    return {kind:L.k,i:L.i,g:L.g,n:L.n,line:L.line.slice(),lent:[],five:L.line.slice(0,5).map(k=>C.get(k).c),dst:C.get(L.line[5]).c,pays:true,home:!!L.home,time:T.road.time.includes(L.time)?L.time:'day',sky:L.sky||'clear',ttl:!!L.ttl,drill:null,plays:null,
      opp:o.id,o,label:o.season+' '+o.n,mid:L.mid,t:L.t,dr:L.dr,score:m.score.slice(0,2),qtr:m.q,clock:m.clock,ot:!!m.otS}; }
  /* a challenge that goes on after its touchdown (the two points): the stars it has by now are kept, whatever happens to the try */
  function hold(q){ if(!ready()||!s.live||s.live.k!=='ch') return false; note(q); s.live.st=judge(s.live.n,q.res); save(); return true; }
  /* the whistle: q as in play, and for a challenge q.res, the drive's result. Leaving with the X is quit() */
  function finish(q,t){ if(!ready()||!s.live||t!=null&&s.live.t!==t) return null; if(q) note(q); const L=s.live, R=settle(L,{done:true,score:L.s,yd:L.yd,dr:L.dr,by:L.by,pl:q&&q.pl,stars:L.k==='ch'?judge(L.n,q&&q.res):0}); save(); return R; }
  function quit(){ if(!ready()||!s.live) return null; const L=s.live, R=settle(L,{done:false,score:L.s,yd:L.yd,dr:L.dr,by:L.by,stars:L.st||0}); save(); return R; }

  /* WHAT IT PAYS, and nothing else does (a season, a tournament, a quick game and head to head never come here).
     Three things pay nothing at all, no yards, no stickers, no step on the field: a Road game already won, a challenge try that adds no star, and any other kind of game */
  function payOf(k,q){ const P=T.pay, no={yards:0,win:0,star:0,sum:0,counts:false}, yd=Math.max(0,q.yd||0)*P.yard; let w=0, st=0;
    if(k==='next') w=q.won?P.win:0;
    else if(k==='road'){ if(q.old) return no; w=q.won?P.win:0; st=q.won?P.road:0; }
    else if(k==='ch'){ if(!(q.stars>0)) return no; st=q.stars*P.star; }
    else return no;
    return {yards:yd,win:w,star:st,sum:yd+w+st,counts:true}; }
  /* THE RECEIPT, what the after-game screen counts up:
     {k, i, g, n, opp, done, won, score, y0, y1 (the bank before and after), pay {yards, win, star, sum, counts}, stickers [{k, i, from, to, full}], field {from, to, ch}, prizes [{at, gift}],
      road {i, from, to, opened (a new stop), pack}, ch {n, from, to}, prize (Gabe's key, the day the last star falls), rec,
      line, by, dr (the six, the yards of each of the five, the drives), home, time, sky,
      sk [before, after] (the run), sn {n, g, i, ttl} (the season with this game in it, i the square it filled, -1 for none; ttl: this was its title game), cup {n, rec} (a title won)} */
  function settle(L,q){ const won=!!q.done&&q.score[0]>q.score[1], R={k:L.k,i:L.i,g:L.g,n:L.n,opp:L.o,done:!!q.done,won,score:q.score,y0:s.y,y1:s.y,pay:null,stickers:[],field:null,prizes:[],road:null,ch:null,prize:null,rec:null,
      line:(L.line||[]).slice(),by:few(q.by,5),dr:int(q.dr,0),home:!!L.home,time:L.time||'day',sky:L.sky||'clear'}; s.live=null; if(leaOn()) leadNow();
    const best=L.k==='ch'?s.ch[L.n-1]||0:0, old=L.k==='road'&&L.g<s.road[L.i], more=L.k==='ch'?Math.max(0,q.stars-best):0;
    R.pay=payOf(L.k,{yd:q.yd,won,old,stars:more}); s.y+=R.pay.sum; s.tot+=R.pay.sum;
    if(R.pay.counts){ /* every man who was yours and played gets the drives; stickers come as they add up */
      (L.line||[]).forEach((k,i)=>{ const c=s.c[k], x=C.get(k); if(!c||!x||(L.lent||[]).includes(i)) return; const per=T.sticker.per[x.t], was=c[3], n=Math.floor((c[1]+q.dr)/per)-Math.floor(c[1]/per); c[1]+=q.dr; c[2]+=Math.max(0,Math.round((q.by||[])[i]||0));
        c[3]=Math.min(T.sticker.full,was+n); if(c[3]>was) R.stickers.push({k,i,from:was,to:c[3],full:c[3]>=T.sticker.full}); });
      const F={ch:s.field.ch,from:s.field.y}; R.prizes=gain(Math.max(0,q.yd)); R.field=Object.assign(F,{to:s.field.ch===F.ch?s.field.y:FULL}); }
    if(L.k==='ch'){ s.ch[L.n-1]=Math.max(best,q.stars); R.ch={n:L.n,from:best,to:s.ch[L.n-1]}; }
    else { s.last=null; if(!old){ s.rec[won?0:1]++; R.rec=s.rec.slice(); remember(L,q,R); if(q.done&&romOn()) book(L,q,R); } }
    if(L.k==='road'){ const i=L.i, tm=STOPS[i].tm; R.road={i,from:s.road[i],to:s.road[i],opened:false,pack:false};
      if(!won&&!old) s.last=tm;   /* he won't play you again until you have played somebody else */
      else if(won&&!old&&L.g===s.road[i]){ s.road[i]++; R.road.to=s.road[i]; if(s.road[i]===1){ s.gifts.push('road:'+tm); R.road.pack=true; R.road.opened=i+1<STOPS.length; }
        if(stars()===STOPS.length*3&&!s.c[T.road.prize]){ take(T.road.prize,'Prize'); R.prize=T.road.prize; } } }
    if(leaOn()) leadNow(); R.y1=s.y; s.rc=R; return R; }

  /* WHAT STAYS OF IT (12-29), of a next game and a Road game not won before; nothing here pays or changes who comes next */
  function remember(L,q,R){ const won=R.won, ttl=!!L.ttl&&seaOn()&&title(s.sn), day=today(), sc=few(q.score,2), tm=sideArgs(L.o)[0];
    if(recOn()){ const was=s.sk; s.sk=won?Math.max(0,was)+1:Math.min(0,was)-1; R.sk=[was,s.sk]; }
    if(seaOn()){ const S=s.sn, w=wins(S), next=()=>{ s.sn={n:S.n+1,g:[]}; s.sl=[]; };
      if(ttl){ R.sn={n:S.n,g:S.g.slice(),i:-1,ttl:true}; if(won){ R.cup={n:S.n,rec:[w+1,S.g.length-w]}; s.tr.push({n:S.n,rec:R.cup.rec.slice(),score:sc,opp:L.o,at:day,six:L.line.slice()}); if(s.tr.length>T.season.keep) s.tr.shift(); if(lobOn()) s.ts.forEach(t=>{ if(sideArgs(t.opp)[0]===tm) t.done=1; }); }
        else if(lobOn()){ const y=Math.max(0,...R.by), k=y>0?L.line[R.by.indexOf(y)]||0:0; s.ts.push({n:S.n,rec:[w,S.g.length-w+1],score:sc,opp:L.o,g:S.g.slice(),k,y:k?y:0,at:day,done:0}); if(s.ts.length>T.season.keep) s.ts.shift(); } next(); }
      else { if(!over(S)){ S.g.push(won?1:0); if(gmsOn()&&won===sc[0]>sc[1]){ const on=sw('FACES',FACES)&&q.pl?few(q.pl[1],5).map((v,i)=>v+few(q.pl[2],5)[i]):R.by, y=Math.max(...on), k=y>0?L.line[on.indexOf(y)]||0:0, n=S.g.length;   /* (12-30, FACES) with the ball in his hands: a pass is the catcher's. With the passer's own yards it was his face in five games of six */ s.sl=s.sl.filter(x=>x[5]<n).concat([[L.o,sc[0],sc[1],k,k?y:0,n]]); } } else R.sn={n:S.n,g:S.g.slice(),i:-1,ttl:false}; if(!R.sn) R.sn={n:S.n,g:S.g.slice(),i:S.g.length-1,ttl:false}; if(over(S)&&!title(S)) next(); } }
    if(stoOn()) (L.line||[]).forEach((k,i)=>{ if(!s.c[k]||(L.lent||[]).includes(i)) return; const a=s.m[k]||(s.m[k]=[0,0,0,0,0,0,0]), y=R.by[i]||0; a[0]++; if(i<5){ a[1]+=few(L.td,5)[i]; if(y>a[2]){ a[2]=y; a[3]=L.o; } } if(ttl&&won) a[6]++; });
    if(memOn()){ const v=s.vs[tm]||(s.vs[tm]=[0,0,0,0]); v[won?0:1]++; v[2]=sc[0]; v[3]=sc[1];
      if(L.k==='road'&&won){ const i=R.by.indexOf(Math.max(...R.by)); s.rm[L.i+'.'+L.g]=[sc[0],sc[1],day,L.line[i]||0]; } } }

  /* ── THE RECORD BOOK ── (12-29) your best game in six things: [the number, against whom, the day], for the three of one man [the number, his card, against whom, the day]. Out of the same numbers the
     page after the game shows; a challenge, a man who was lent to you and a Road game already won count for none, and the first to get there keeps it. n: the games in the book, nw: what has fallen and
     not been looked at yet, on: the run that is on is the longest already (it falls once, when it passes the old one, and then it only grows) */
  const BOOK=['pts','yds','py','ry','recy','run'], ofMan=k=>k==='py'||k==='ry'||k==='recy';
  /* any book at all, put right. The longest run is never shorter than the one that is on: that is also where an older save's starts */
  function bookOf(b,q){ const o=obj(b)?b:{}, R={}, most={pts:299,run:q.rec[0]};
    BOOK.forEach(k=>{ const a=o[k], n=Array.isArray(a)?int(a[0],0):0; if(!n||n>(most[k]==null?1999:most[k])) return; R[k]=ofMan(k)?[n,C.has(a[1])?a[1]:0,known(a[2])?a[2]:0,int(a[3],0)]:[n,known(a[1])?a[1]:0,int(a[2],0)]; });
    let on=o.on===1&&!!R.run&&R.run[0]===q.sk; if(romOn()&&q.sk>(R.run?R.run[0]:0)){ R.run=[q.sk,0,0]; on=true; } if(!Object.keys(R).length) return R;
    R.n=int(o.n,0); R.on=on?1:0; R.nw=[...new Set(Array.isArray(o.nw)?o.nw:[])].filter(k=>BOOK.includes(k)&&R[k]); return R; }
  function book(L,q,R){ const B=s.rb, day=today(), was=(B.nw||[]).length, fell=[], lent=L.lent||[]; let now=false;
    const set=(k,n,...more)=>{ const b=B[k]?B[k][0]:0; if(!(n>b)) return false; B[k]=[n,...more]; if(b&&!(k==='run'&&B.on)) fell.push(k); return true; };
    set('pts',few(q.score,2)[0],L.o,day); set('yds',int(q.yd,0),L.o,day);
    ['py','ry','recy'].forEach((k,j)=>{ const a=few(q.pl&&q.pl[j],5).map((v,i)=>lent.includes(i)?0:v), v=Math.max(...a), i=a.indexOf(v); if(L.line&&C.has(L.line[i])) set(k,v,L.line[i],L.o,day); });
    if(recOn()) now=R.won?set('run',s.sk,L.o,day)||!!B.on:false; else now=!!B.on;
    B.on=now?1:0; B.n=(B.n||0)+1; B.nw=[...new Set((B.nw||[]).concat(B.n>T.book.first?fell:[]))]; s.rb=bookOf(B,s); R.rb=[was,B.nw.length]; }
  /* the book as the screens read it: what there is of it (a run from two on), and how many of them are new. bookSeen: they have been looked at */
  const records=()=>{ if(!romOn()||status!=='ok') return null; const B=s.rb, nw=B.nw||[]; return {n:nw.length,list:BOOK.filter(k=>B[k]&&(k!=='run'||B[k][0]>1)).map(k=>{ const a=B[k], m=ofMan(k); return {k,n:a[0],man:m&&a[1]||null,opp:(m?a[2]:a[1])||null,at:m?a[3]:a[2],fresh:nw.includes(k)}; })}; };
  function bookSeen(){ if(!romOn()||!ready()||!(s.rb.nw||[]).length) return false; s.rb.nw=[]; save(); return true; }

  /* ── OF ALL TIME ── (12-30, LEAD) the man at each spot with the most yards for you, every season of his you own added up as on his card; a defense goes by its games (they are counted since 12-29, for everybody). Worked out
     from the save in one go, nothing of it is kept there. led: who it was when the room was last looked at, in this page only: somebody else since then is new */
  let led=null; const LEADS=['QB','RB','WR','TE','D/ST'];
  function tops(){ const M={}, top={}; for(const k in s.c){ const x=C.get(k); if(!x) continue; const v=x.pos==='D/ST'?(s.m[k]||[0])[0]:s.c[k][2], q=M[x.man]||(M[x.man]={pos:x.pos,man:x.man,k,n:0,b:0}); q.n+=v; if(v>q.b){ q.b=v; q.k=k; } }
    for(const m in M){ const q=M[m], a=top[q.pos]; if(q.n>0&&(!a||q.n>a.n)) top[q.pos]=q; } return top; }
  const leadNow=()=>{ const t=tops(); led=led||{}; LEADS.forEach(p=>{ if(!led[p]&&t[p]) led[p]=t[p].man; }); return t; };
  /* the five as the room reads them, a spot where nobody has any yet left out. leadSeen: they have been looked at */
  const leaders=()=>{ if(!leaOn()||status!=='ok') return []; const t=leadNow(); return LEADS.filter(p=>t[p]).map(p=>({k:p,n:t[p].n,man:t[p].k,opp:null,all:1,fresh:led[p]!==t[p].man})); };
  function leadSeen(){ led=null; if(leaOn()&&status==='ok') leadNow(); }

  /* ── THE BINDER ── a page is one team, any season: QB, RB, two receivers, a tight end and a defense. The Titans and the Broncos have no tight end */
  const NEED={}, fill=(L,none)=>{ const used=new Set(); return SPOTS.map(pos=>{ const x=L.find(x=>x.pos===pos&&!used.has(x.man)); if(x) used.add(x.man); return x?x.k:none; }); };
  const BEST={}, teamList=tm=>BEST[tm]||(BEST[tm]=TEAM[tm].slice().sort((a,b)=>b.r-a.r||(a.k<b.k?-1:1)));
  function page(tm){ const L=teamList(tm); if(!NEED[tm]) NEED[tm]=fill(L.filter(x=>!x.prize),null).map(k=>!!k); const own=L.filter(x=>s.c[x.k]), slots=fill(own,null), need=NEED[tm].filter(Boolean).length, have=slots.filter((k,i)=>k&&NEED[tm][i]).length;
    return {tm,n:T.nfl[tm][0],slots,spots:NEED[tm],have,need,full:have===need,cards:own.map(x=>x.k),all:L.length}; }
  const pages=()=>Object.keys(T.nfl).map(page);
  /* the 57 true line-ups: all five of one team and one real season */
  let TRUE5=null;
  function trueFives(){ if(!TRUE5){ TRUE5=[]; for(const tm of Object.keys(T.nfl)) for(const season of [...new Set(TEAM[tm].map(x=>x.season))].sort()){ const L=teamList(tm).filter(x=>x.season===season&&x.pos!=='D/ST'); if(fill(L,null).slice(0,5).every(Boolean)) TRUE5.push({tm,season,L}); } }
    return TRUE5.map(q=>{ const slots=fill(q.L.filter(x=>s.c[x.k]),null).slice(0,5); return {tm:q.tm,n:T.nfl[q.tm][0],season:q.season,slots,have:slots.filter(Boolean).length,need:5}; }); }
  const legends=()=>Object.keys(T.notch).map(pos=>({pos,all:AT[pos][3].length,own:AT[pos][3].filter(x=>s.c[x.k]).map(x=>x.k)}));
  const owned=()=>LIST.filter(x=>s.c[x.k]).map(x=>x.k);

  /* ── EVERYTHING ELSE ── */
  /* start over (the page only offers it on this computer, ?dyn=new), and a full bank to try things with (?dyn=rich) */
  function wipe(){ s=blank(); status='new'; broken=false; led=null; save(); }
  function rich(){ wipe(); begin(3); s.face=[]; const r=dice(s.seed+'|rich'); s.y=T.rich.y; s.tot=T.rich.y; T.rich.cards.forEach((n,t)=>{ const L=shuffled(LIST.filter(x=>x.t===t&&!x.prize&&!s.c[x.k]),r).slice(0,n); L.forEach(x=>{ s.c[x.k]=[1,0,0,0]; }); });
    [s.cap,s.line.find(k=>!isCap(k)&&grow(k).length)].forEach((k,i)=>{ if(k){ const n=T.rich.stickers[i]; s.c[k][3]=n; s.c[k][1]=n*T.sticker.per[C.get(k).t]; } }); T.rich.road.forEach((n,i)=>s.road[i]=n); T.rich.ch.forEach((n,i)=>s.ch[i]=n); gain(T.rich.field); save(); }

  let first=null; try{ first=store.get(T.key); }catch(e){} read(first);
  return {T,TIERS,SPOTS,
    /* the team as it stands (read it, never write to it) and the save's state: 'new' (no Captain yet), 'ok', or 'newer' (leave it alone) */
    get s(){ return s; }, get status(){ return status; }, get broken(){ return broken; }, get kept(){ return kept; }, 
    /* the last game's receipt until the screens say they have shown it: also the one of a game that was lost by closing the app */
    get receipt(){ return s.rc; }, seen(){ if(ready()&&s.rc){ s.rc=null; save(); } },
    captains,begin,turned,info,card:k=>C.has(k)?C.get(k).c:null,owned,
    cap,sum:()=>sum(s.line),notch,isCap,seat,seats,options,put,canName,captainFits,nameCaptain,
    price,can,open,ripped,pick,gifts,pin,buyWant,wantable,wants:()=>LIST.filter(x=>wantable(x.k)).sort((a,b)=>b.r-a.r).map(x=>x.k),
    grow,breakouts,breakout,chapter,spotOf,field,road,roadGame,stars,challenges,strength:()=>strength(s.line),side,
    records,bookSeen,leaders,leadSeen,season,story,met,beat,today,plan,fits,snap,play,keep,waiting,hold,finish,quit,payOf,page,pages,trueFives,legends,wipe,rich,sync,_C:C,_AT:AT,_gain:n=>{ const o=gain(n); save(); return o; }}; }

/* ── A GAME ON THE PAGE ────────────────────────────────────────────────────────────────────────────────────────────────
   What one of these games needs from the game itself: the rules with this phone's save, the kits, the kickoff, and the
   calls v6-match.js makes while it is on (M.dyn). No screens here either. */
let K=null, G=null, TURN=0;
/* the rules on this phone (null until the page has its cards and their ratings: from the start screen on they are there). On this
   computer only, ?dyn=rich and ?dyn=new set the save up for trying things out, once a tab */
function rules(){ if(K||typeof MATCH==='undefined'||!MATCH) return K;
  K=core({pool:POOL,defs:DEFS,tier:TIER,prize:isPurp,store:{get:k=>localStorage.getItem(k),set:(k,v)=>{ Promise.resolve().then(full); localStorage.setItem(k,v); }}});
  try{ const q=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&(location.search.match(/[?&]dyn=(rich|new)\b/)||[])[1]; if(q&&sessionStorage.getItem('gfl-dyn-q')!==q){ sessionStorage.setItem('gfl-dyn-q',q); K[q==='rich'?'rich':'wipe'](); } }catch(e){}
  return K; }
/* a phone with no room left says so, once, as a season's does (scStore): what he has goes on in the page, but it is gone when the app is closed */
let told=false; function full(){ if(K.kept){ told=false; return; } if(!told){ told=true; if(typeof toastS==='function') toastS('No room left on this phone to save'); } }
/* an NFL side the way the game knows a team */
const team=o=>({name:o.n,abbrev:o.tm,season:o.season,teamId:null,logo:'https://a.espncdn.com/i/teamlogos/nfl/500/'+o.tm.toLowerCase()+'.png',cols:T.nfl[o.tm].slice(1),roster:o.five.slice(),dst:o.dst});
/* START ONE: p from rules().plan(...). on.done(receipt, result) when it is over (result: a challenge's drive), on.left(receipt, began) when they leave it
   with the X; the receipt is null when nothing had been snapped (or another tab has played on since). Both come with the page free again (the season's own line-up back in its place) */
async function start(p,on){ if(!p) return false; on=on||{}; const turn=TURN, them=team(p.o), home=p.home, mine=await logoColors(ME), myT=pvpTid();
  if(turn!==TURN) return false;   /* they went somewhere else while the crest was still on its way */
  let [hk,ak]=dressTeams(home?mine:them.cols,home?them.cols:mine,home?myT:null,home?null:myT);
  if(sw('NFLK',NFLK)&&T.kit[p.o.tm]&&typeof nflKit==='function'){ if(home) ak=nflKit(ak,T.kit[p.o.tm]); else hk=nflKit(hk,T.kit[p.o.tm]); }   /* over what they were dressed in: the jersey stays, it keeps the two sides apart */
  setKits(home?hk:ak,home?ak:hk);
  SETUP=null; QUICK=true; DR.gen=(DR.gen||0)+1; DR.i=SLOTS.length; DR.got=[...p.five,p.dst]; CPU=them; const me=G={p,on,go:!!p.mid,dr:p.dr||0,rows:[],t:p.t||1};   /* p.mid: a game that waited (rules().waiting()), gone on with */
  const now=(M,more)=>({yd:M.st.py+M.st.ry,dr:me.dr+(more||0),by:M.ps.map(x=>x.py+x.ry+x.recy),td:M.ps.map(x=>(x.ptd||0)+(x.rushtd||0)+(x.rtd||0)),score:M.score.slice(),pl:['py','ry','recy'].map(f=>M.ps.map(x=>x[f]||0))});
  const free=()=>{ if(me.free) return; me.free=true; if(G===me) G=null; if(MATCH.M&&MATCH.M.dyn===dyn) MATCH.M.dyn=null; GAME.show(false); QUICK=false; DR.i=0; DR.got=[]; resume(); };
  /* the save has gone on without this game (another tab): it ends here, and nothing of it is written */
  if(earnOn()&&!p.drill&&(p.pays!==false&&!wonStop(p))) me.e0=p.mid?earnFrom(p.mid):0;   /* EARN: the yards at the last card */
  const gone=()=>{ if(me.lost) return; me.lost=true; setTimeout(()=>{ if(G!==me) return; if(typeof askOff==='function') askOff(); MATCH.M.away=true; offField(); free(); if(typeof toastS==='function') toastS('Played on somewhere else'); if(on.left) on.left(null,true); },0); };
  /* a challenge is over: its result is written the moment the drive is, before the card that says so, and closing the app on that card costs nothing */
  const seal=res=>{ if(me.fin) return me.fin; dyn.act(); res.rows=me.rows; return me.fin={R:me.lost?null:rules().finish(Object.assign(now(MATCH.M),{res})),res}; };
  /* MILES: what each of the five had done for you before this game, and how far he has been looked at (a game gone on with: as far as the save has it, or as ml has it, which waits with the game only while a mark lies between the two: he has lost yards since it was said, or it is still to be said). Not in a challenge, not of a man who was lent, not in a Road game
     already won: those are not written down either (settle) */
  const his=sw('MILES',MILES)&&!p.drill&&p.pays!==false&&!wonStop(p)?p.line.slice(0,5).map((k,i)=>{ const h=(p.lent||[]).includes(i)?null:rules().story(k), L=p.mid&&rules().s.live, w=p.mid&&(p.mid.ml||[])[i]; return h&&{td0:h.td,yd0:h.yards,td:w?w[0]:h.td+(L?L.td[i]:0),yd:w?w[1]:h.yards+(L?L.by[i]:0)}; }):null;
  const apart=q=>his.some((h,i)=>h&&[[T.mile.td,h.td,h.td0+q.td[i]],[T.mile.yd,h.yd,h.yd0+q.by[i]]].some(([L,a,b])=>L.some(n=>Math.min(a,b)<n&&n<=Math.max(a,b))));
  const dyn={ face:p.ttl&&!p.mid&&!calm()?titleFace(()=>G===me&&!me.free&&!me.lost,()=>{ dyn.face=null; }):null,
    label:'Dynasty'+(p.kind==='road'?' · The Road':p.ttl?' · Title game':''),   /* on the picture he shares */
    on:()=>me.go&&!me.fin, act(){ if(me.go||me.lost) return; if(rules().snap(p)) me.go=true; else gone(); },
    /* the whole game as it stands, after every play and before every one (v6-match.js, soloPut). The first play of a drive counts as a drive even when he leaves in the middle of it */
    card:me.e0==null?null:M=>earnCard(M,me),
    keep:p.drill?null:c=>{ if(his&&apart(now(MATCH.M))) c.ml=his.map(h=>h&&[h.td,h.yd]); if(me.e0!=null) c.e0=me.ed&&me.ed===MATCH.M.drv?me.e1:me.e0; if(me.lost||me.over||me.free) return; if(!me.go) return rules().fits(p)?undefined:gone(); const M=MATCH.M, d=c.s.drv, more=d&&d.me&&d.plays.length===1&&M.drv&&!M.drv.plays.length?1:0, t=rules().keep(c,me.t,now(M,more)); if(t) me.t=t; else gone(); },
    /* asked after every play: the men who had the ball, the runner or the receiver before the passer; dead: the other side has it now. Back comes {text, p} for the first who got to one of T.mile, his touchdowns before his yards. One a play; yards that were
       not said then (two men at once, a lost ball) are said at his next gain. The passer is out of the picture by the whistle (12 yards are enough for that), so his stands over the man who has the ball, with his name in front */
    mark:his?(M,men,dead)=>{ const q=now(M), over=(m,t)=>({text:(m===men[0]?'':lastN(p.five[m.slot].n)+' ')+t,p:men[0]}); let hit=null; for(const m of men){ const i=m.slot, h=his[i]; if(!h) continue; const td=h.td0+q.td[i], yd=h.yd0+q.by[i], a=T.mile.td.find(n=>h.td<n&&n<=td), b=T.mile.yd.find(n=>h.yd<n&&n<=yd);
      h.td=Math.max(h.td,td); if(!b) h.yd=Math.max(h.yd,yd); if(hit||dead) continue; if(a) hit=over(m,a+' touchdowns'); else if(b){ hit=over(m,nf(b)+' yards'); h.yd=yd; } } return hit; }:null,
    play(M,r,y){ const S=GAME.S, n=M.drv?M.drv.plays.length:0; if(n===1) me.dr++;
      const at=S.thrown?(S.caught&&S.catcher?S.catcher.slot:null):S.carrier?S.carrier.slot:null, kept=!!(S.read&&S.read.kept);
      me.rows.push({k:r.kind,y:r.kind==='inc'||r.kind==='to'?0:y,at,caught:!!(S.thrown&&S.caught),keep:kept,pull:!!S.rpoPull,give:!!(S.runCall&&S.read&&!kept&&!S.rpoPull&&S.carrier&&S.carrier.slot===1),fd:r.kind==='gain'&&M.down===1});
      if(p.drill) rules().play(now(M)); },   /* a game that is kept has them written with it, right after this */
    end(M){ dyn.act(); me.over=true; { const r=$('#rematch'); if(r) r.remove(); }   /* the end card's own Rematch is a quick game's */ const R=rules().finish(now(M),p.drill?null:me.t), b=$('#again'), go=()=>{ if(!me.free&&on.done) on.done(R,null,free); }; if(b){ b.textContent='Continue'; b.onclick=go; } if(on.whistle) on.whistle(go); },
    ask:()=>p.drill?{title:'Leave '+p.label+'?',yes:'Leave'}:null,   /* on the game's own question card; a game that waits is asked about like a season's */
    leave(){ const R=me.fin?me.fin.R:me.go&&p.drill?rules().quit():null, was=me.go; free(); if(on.left) on.left(R,was); }};
  /* another page has come up over it (off(), below): left where it stands, as with the X, and nothing of it comes back by itself */
  me.off=()=>{ if(!me.over&&!me.fin&&!me.lost){ MATCH.keep(true); if(me.go&&p.drill) rules().quit(); } offField(); free(); };
  screen('game');
  const o={team:them,dst:p.dst&&p.o.dst,off:p.o.off,home,label:p.ttl?'Title game':p.label,mustWin:false,lineup:p.five,time:p.time,rain:p.sky==='rain',snow:p.sky==='snow',dyn,mid:p.mid||null};
  if(p.ttl) o.event={label:'Title game',big:true};   /* (12-29) the long run-out, the painted end zone and, if you win it, the cup walk come with that (v6-story.js, v6-engine.js, v6-stage.js) */
  if(p.drill) MATCH.start(Object.assign(o,{deal:p.plays?{run:p.plays,pass:p.plays}:null,drill:Object.assign({},p.drill,{card:false,   /* the tray it was started from has shown the score, the clock and the spot */
    seal, hold(res){ res.rows=me.rows; rules().hold(Object.assign(now(MATCH.M),{res})); },
    done(res){ if(me.free) return; const q=seal(res); if(me.lost) return; free(); if(on.done) on.done(q.R,q.res,free); }})}));
  else MATCH.start(Object.assign(o,T.game));
  return true; }
/* a challenge on one line: the score and the time, or the spot when the clock doesn't matter */
const card=d=>d.q%2===0?(d.def>0?'Down '+d.def:d.def<0?'Up '+(-d.def):'Tied')+' · '+Math.floor(d.clock/60)+':'+String(d.clock%60).padStart(2,'0'):d.yd===50?'Midfield':d.yd<50?'Your '+d.yd:'Their '+(100-d.yd);

/* ═══ THE SCREENS ═══ (12-24) one screen of its own, #scr-dyn, one colour (mint, --dy), and the game's own card, pack and end screens for the rest. All of
   its classes start with dy-, its CSS is under DYNASTY in concept-v6.html. The rules above decide everything: nothing here writes to the save.
   What the next screens need is in EX, at the end */
const nf=n=>typeof n==="string"?n:Math.round(n).toLocaleString('en-US'), q$=(s,h)=>(h||document).querySelector(s), qa=(s,h)=>[...(h||document).querySelectorAll(s)], fx=(k,...a)=>{ if(typeof SND!=='undefined'&&SND.fx) SND.fx(k,...a); }, calm=()=>PKS.rm();
const YDS=n=>`<b class="dy-yd"><em>${nf(n)}</em><i>YDS</i></b>`, EO='cubic-bezier(.16,.84,.3,1)', EB='cubic-bezier(.2,1.3,.4,1)';
/* a pennant in a team's two colours, for the Road (12-29) */
const pennant=(a,b)=>`<svg class="dy-pn" viewBox="0 0 13 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="#F2F4F7" d="M0 0h1v8h-1z"/><path fill="${a}" d="M1 0h3v1h3v1h3v1h3v1h-3v1h-3v1h-3v1h-3z"/><path fill="${b}" d="M1 0h2v7h-2z"/></svg>`;
/* a day of the save as '29 Dec' (12-29) */
const dayOf=n=>{ const d=new Date(n*864e5); return d.getUTCDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getUTCMonth()]; };
/* the record, and the run from two in a row (12-29) */
const wl=r=>r[0]+'-'+r[1], runs=k=>Math.abs(k)>1?`<i class="${k>0?'w':'l'}">${(k>0?'W':'L')+Math.abs(k)}</i>`:'';
const px=rows=>{ let r=''; rows.forEach((row,y)=>[...row].forEach((c,x)=>{ if(c==='#') r+=`<rect x="${x}" y="${y}" width="1" height="1"/>`; })); return `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">${r}</svg>`; };
const UP=px(['...##...','..####..','.######.','########','..####..','..####..','..####..','..####..']);
const STAR=px(['...#...','...#...','#######','.#####.','..###..','.##.##.','.#...#.']);
const CUPI=px(['###########','#.#######.#','#.#######.#','.#########.','...#####...','....###....','.....#.....','....###....','..#######..']);
const IC={box:px(['............','.##########.','............','.####..#..#.','............','.####..#..#.','............','.####..#..#.','............','.####..#..#.','............','............']),packs:px(['............','..########..','..#.#..#.#..','..########..','..#......#..','..#..##..#..','..#.####.#..','..#..##..#..','..#......#..','..########..','............','............'])};
/* its tile on the home, beside Run it back's (12-24): the crest, the name, and one thing under it: Play, or the bank once there is something in it; a game that waits says Continue, as a season's does. The whole tile is the button */
function row(){ const R=rules(), on=R&&R.status==='ok', w=on&&R.waiting(), g=on&&!w&&recOn()&&R.s.rec[0]+R.s.rec[1]>0;   /* (12-29) once a game has been played: the record and the run instead of the bank */
  return `<section class="bt bt-dyn">${sceneImg('playoff')}<div class="bt-in"><div class="bt-crest">${crest(ME)}</div><div class="dy-hm"><h2 class="hm-h">Dynasty</h2>${g?`<span class="dy-wl"><b>${wl(R.s.rec)}</b>${runs(R.s.sk)}</span>`:on&&!w&&R.s.y?YDS(R.s.y):`<span class="dy-go">${w?'Continue':'Play'}</span>`}</div></div><button type="button" class="bt-all" id="bt-dyn" aria-label="${w?'Continue Dynasty':'Dynasty'}"></button></section>`; }

/* ── THE WAY IN ── always to the place it was left at: the first night, its cards still face down, a pack with its four, a game to be shown its yards,
   a game that waits, or the team */
let TAB='team', LOOSE=null, DECK=false;
/* WHERE THE OTHER SCREENS HANG (the Road, the challenges, the chapter's field, Breakouts, the binder; each fills its own place below).
   tabs   more buttons in the menu bar under the team and the packs: push {k, l: one short word, ic: a name pxIcon knows or an svg (px draws one), draw(page, how), n(): a number on it, 0 for none}
   room   {html(), on(page)}: a strip between the six and the next game (the field)
   after  {html(receipt), on(page, receipt, now), move(page, now)}: a strip on the page after a game, between what it paid and the six (the field; move runs the ball to where the yards bring it, now: without the run)
   card   (place, key, tray): the top of the tray that opens on a spot, about the man who plays there now (his Breakouts)
   took   (what the rules gave back, the card on the page): a card was just taken (a team page filled) */
const EX={tabs:[],room:null,after:null,card:null,took:null};
function enter(){ if(typeof window!=='undefined'&&window.SHUT) return; const R=rules(); if(!R) return; R.sync(); TAB='team';
  if(filOn()&&!HAD) HAD=haves(R.pages());
  if(R.status==='newer'){ let once=0; try{ once=sessionStorage.getItem('gfl-dyn-up'); sessionStorage.setItem('gfl-dyn-up','1'); }catch(e){ once=1; } if(!once) return location.reload(); if(typeof toastS==='function') toastS('Update the app'); return; }
  if(R.status==='new') return night(); if(R.s.face.length) return turning(); const Q=R.receipt;
  if(R.s.pend){ if(Q) BACK=()=>after(Q,null,true); return four(); } if(Q) return after(Q); const w=R.waiting(); if(w) return play(w);
  room(); }
function home(){ BACK=null; loosen(); setupScreen(); }
/* the page as a game or a pack leaves it is put back when the next screen comes, not before: until then the end screen still has its game behind it */
function loosen(){ if(SEEN){ SEEN=null; rules().seen(); } const f=LOOSE; LOOSE=null; if(f) f(); if(DECK){ DECK=false; DR.gen=(DR.gen||0)+1; DR.i=0; DR.got=[]; resume(); } }
/* ANY PAGE THAT IS NOT ITS OWN (12-24): screen() calls this, as it does BACK.off(). An invite's card opens over whatever is there, so there is no page to leave Dynasty from: what it still holds goes back
   here, and what is opened next is never played, headed or left as one of its games. A game that waits goes on waiting. Nothing happens when it holds nothing */
function off(){ TURN++; ON=false; BACK=null; loosen(); { const h=q$('#scr-dyn .dy-help'); if(h) h.remove(); } if(G) G.off(); }
/* the pack screens are the draft's: the team in the bar over them, and the way back (draftWhere and leaveDraft in v6-season.js ask here first) */
function deck(got){ loosen(); DECK=true; DR.gen=(DR.gen||0)+1; DR.i=SLOTS.length; DR.got=got; screen('draft'); slotsHTML(); }
const where=()=>'Dynasty', leave=()=>{ if(rules().s.pend) room('packs'); else home(); };

/* ── ITS OWN SCREEN ── the stadium at night in your colour, drawn once and kept; over it the top, the page and the menu bar */
function shell(mode){ TURN++; ON=false; loosen(); const el=q$('#scr-dyn'); el.classList.toggle('f2',fitOn()); if(!q$('.dy-bg',el)) el.innerHTML='<div class="dy-bg"></div><i class="dy-v"></i><header class="dy-top"></header><main class="dy-b"></main><nav class="hb-tabs gnav dy-nav"></nav>';
  el.dataset.m=mode; qa('.hx-tray,.dy-help',el).forEach(x=>x.remove()); screen('dyn'); q$('.dy-b',el).scrollTop=0;
  const put=c=>{ const h=q$('.dy-bg',el); if(h.dataset.t===c&&h.firstChild) return; h.dataset.t=c; h.innerHTML=sceneImg('night',c); paintArt(); }, k=typeof kitCols==='function'?kitCols(pvpTid()):null; if(k) put(k[0]); else logoColors(ME).then(c=>put(c&&c[0]||'')).catch(()=>put(''));
  return el; }
/* the two buttons at the top right of every page of its own: how to play (12-29), and the main menu */
const homeB=()=>`<button type="button" class="dy-hw" onclick="DYN.help()">How to play</button><button class="home-btn" id="dy-home" aria-label="Main menu">${HOME_ICON}</button>`;
/* HOW TO PLAY FROM HERE (12-29): v6-howto.js opens on its tab Dynasty in a layer OVER this page. Nothing under it is drawn again or let go, so Back is the very page it was: the Captain looked at, a pack that waits, how far
   it was scrolled, the game behind the page after one. What that page is still counting up is shown at its end first. The Captain just taken has his cards on the way: not then */
function help(){ const el=q$('#scr-dyn'), b=q$('.dy-b',el); if(typeof HOWTO==='undefined'||!el.classList.contains('on')||q$('.dy-help',el)||q$('.dy-p-night .dy-c.off',el)) return; if(b.classList.contains('run')) b.click();
  const h=document.createElement('div'); h.className='dy-help'; el.appendChild(h); fx('tap'); HOWTO.open({tab:'dyn',host:h,back:()=>h.remove()}); }
function top(el,was){ const R=rules(); q$('.dy-top',el).className='dy-top'; q$('.dy-top',el).innerHTML=`${door()}<div class="dy-id"><span class="dy-run"></span><b>${esc(ME.name)}</b><span class="dy-bank">${YDS(R.s.y)}</span><span class="dy-wl"></span></div>${homeB()}`; q$('#dy-home').onclick=home; doorOn(el); record(el,was||R.s.rec,was?was[2]:R.s.sk); }
/* the record and the run at the top; nothing before the first game. pop: it has just changed */
function record(el,r,k,pop){ if(!recOn()) return; const a=q$('.dy-top .dy-wl',el), b=q$('.dy-top .dy-run',el); if(!a) return; a.textContent=r[0]+r[1]?wl(r):''; b.innerHTML=runs(k); q$('.dy-top',el).classList.toggle('dy-wide',a.textContent.length>6); fitTop(el);
  if(pop&&!calm()) [a,b.firstChild].forEach(u=>u&&u.animate([{transform:'scale(1.5)'},{transform:'scale(.94)',offset:.7},{transform:'none'}],{duration:280,easing:'ease-out'})); }
/* (12-29) the top has a button more: what doesn't fit beside it gets smaller, nothing is cut: a long name first (on two lines when even small letters don't do it), then the word YDS goes, then the bank and the record stand in the small type, and in smaller letters still when both are very long */
function fitTop(el){ const t=q$('.dy-top',el), id=q$('.dy-id',t), nm=id&&q$('b',id); if(!nm||!id.clientWidth) return; const cut=()=>nm.scrollWidth>nm.clientWidth; t.classList.remove('dy-n2'); for(const [s,l] of [[14,0],[13,0],[12,0],[12,-.5]]){ nm.style.fontSize=s+'px'; nm.style.letterSpacing=l?l+'px':''; if(!cut()) break; } if(cut()){ nm.style.letterSpacing=''; t.classList.add('dy-n2'); }
  const tight=()=>q$('.dy-bank .dy-yd',t).offsetWidth+q$('.dy-wl',t).offsetWidth+8>id.clientWidth; t.classList.remove('dy-nu','dy-sm','dy-xs'); for(const c of ['dy-nu','dy-sm','dy-xs']) if(tight()) t.classList.add(c); }
/* the menu bar: the team and the packs, and whatever EX.tabs adds. A tab: {k, l: its word, ic: its picture (an svg, or a name pxIcon knows), draw(page element), n(): a number on it} */
const tabs=()=>[{k:'team',l:'Team',ic:'team',draw:teamTab,n:()=>ready_().length},{k:'packs',l:'Packs',ic:IC.packs,draw:packsTab,n:()=>rules().s.gifts.length}].concat(EX.tabs);
function nav(el){ const L=tabs(), n=q$('.dy-nav',el); n.style.gridTemplateColumns=L.map(t=>t.l.length>7?'1.36fr':'1fr').join(' '); n.innerHTML=L.map(t=>{ const c=t.n?t.n():0; return `<button data-k="${t.k}" class="${t.k===TAB?'on':''}">${/^</.test(t.ic)?t.ic:pxIcon(t.ic)}<span>${t.l}</span>${c?`<u>${c}</u>`:''}</button>`; }).join('');
  qa('button',n).forEach(b=>b.onclick=()=>{ if(b.dataset.k===TAB) return; TAB=b.dataset.k; room(); }); }
/* another number on a tab, without drawing the bar again; pop: it has just grown */
function tabN(el,k,n,pop){ const b=q$(`.dy-nav [data-k=${k}]`,el); let u=q$('u',b); if(!n){ if(u) u.remove(); return; } if(!u){ u=document.createElement('u'); b.appendChild(u); } u.textContent=n; if(pop&&!calm()) u.animate([{transform:'scale(1.9)'},{transform:'scale(.9)',offset:.7},{transform:'none'}],{duration:280,easing:'ease-out'}); }
/* THE TEAM ROOM, on one of its tabs. how: 'deal' when the six have just come */
function room(tab,how){ BACK=null; if(tab) TAB=tab; const el=shell('room'), t=tabs().find(x=>x.k===TAB)||tabs()[0]; TAB=t.k; top(el); nav(el); const b=q$('.dy-b',el); b.className='dy-b dy-p-'+TAB; t.draw(b,how); HX.fit(b); }

/* ── THE CARDS ── the season's own card three to a row, with what a card is here on its foot: its five sticker spots, and what it costs in the line-up */
const ORDER=[2,4,3,1,0,5];   /* as they line up: receivers wide, the tight end between them; the back, the quarterback, the defense */
const stars=n=>`<span class="dy-st">${[0,1,2,3,4].map(i=>`<i class="${i<n?'on':''}">${STAR}</i>`).join('')}</span>`, pips=(n,t)=>`<span class="dy-pp t-${TIERS[t]}">${'<i></i>'.repeat(n)}</span>`;
/* CUPS: how many titles this very card has won with you; the cup stands on its upper edge, the one place that is free on every card in every size */
function cardIn(k,pos,o){ o=o||{}; const R=rules(), q=R.info(k), won=cupOn()&&q.own&&R.s.m[k]?R.s.m[k][6]:0; return `<div class="dy-c${o.cls?' '+o.cls:''}" role="button" tabindex="0" data-k="${k}"${o.i!=null?` data-i="${o.i}"`:''}>${tcHTML(R.card(k),{noSta:true,noBye:true,noInj:true,pos:pos||q.pos,extra:`<div class="dy-ft">${stars(q.stickers||0)}${pips(q.notch,q.t)}</div>`})}${won?`<i class="dy-cw">${CUPI}${won>1?`<b>${won}</b>`:''}</i>`:''}${q.captain?'<i class="dy-cp">C</i>':''}${q.stickers>=T.sticker.full&&q.grow.length?`<i class="dy-up">${UP}</i>`:''}</div>`; }
/* a handful of squares in a card's colour, for what lands on this screen (PFX has only the pack screens) */
function spark(el,col,n){ if(!el||calm()) return; const h=q$('#scr-dyn'), a=h.getBoundingClientRect(), r=el.getBoundingClientRect(), x=r.left-a.left+r.width/2, y=r.top-a.top+r.height/2;
  for(let i=0;i<n;i++){ const d=document.createElement('i'), g=Math.PI*2*(i+Math.random()*.6)/n, k=.55+Math.random()*.5; d.className='dy-sp'; d.style.cssText=`left:${x}px;top:${y}px;background:${col}`; h.appendChild(d); d.animate([{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:`translate(${Math.cos(g)*r.width*k}px,${Math.sin(g)*r.height*k+12}px) scale(.4)`,opacity:0}],{duration:520+Math.random()*260,easing:EO}).onfinish=()=>d.remove(); } }
const colOf=t=>({bronze:'#C08552',silver:'#C9CED6',gold:'#F0CE26',legend:'#2F86EB'})[TIERS[t]];

/* ── THE FIRST NIGHT ── six Captains, one of them yours. Under them the one you look at, as he is and as he can become */
let CAPT=0;
function night(){ const R=rules(), L=R.captains(), el=shell('night'); q$('.dy-top',el).innerHTML=`<b class="dy-ttl">Dynasty</b>${homeB()}`; q$('#dy-home').onclick=home; const b=q$('.dy-b',el); b.className='dy-b dy-p-night'; let busy=false;
  b.innerHTML=`<div class="dy-six hx-k">${L.map((q,i)=>cardIn(q.start.k,null,{i})).join('')}</div><div class="dy-path"></div><button class="btn w dy-main" id="dy-capt">Captain</button>`; HX.fit(b);
  const path=()=>{ const q=L[CAPT]; qa('.dy-six>.dy-c',b).forEach((c,i)=>c.classList.toggle('on',i===CAPT)); q$('.dy-path',b).innerHTML=q.path.map((k,j)=>{ const x=R.info(k), p=R.card(k); return `${j?'<s></s>':''}<div class="dy-pt t-${x.tier}"><img src="${SHOT(p.id)}" alt="" onerror="this.style.visibility='hidden'"><em>${x.r}</em><small>${x.season}</small></div>`; }).join('');
    if(!calm()) qa('.dy-pt',b).forEach((c,j)=>c.animate([{transform:'translateY(14px)',opacity:0},{transform:'none',opacity:1}],{duration:240,delay:j*60,easing:EO,fill:'backwards'})); };
  qa('.dy-six>.dy-c',b).forEach((c,i)=>c.onclick=()=>{ if(busy||i===CAPT) return; CAPT=i; fx('tap'); path(); }); path();
  if(!calm()) qa('.dy-six>.dy-c',b).forEach((c,i)=>{ c.animate([{transform:'translateY(40px)',opacity:0},{transform:'none',opacity:1}],{duration:340,delay:60+i*60,easing:EO,fill:'backwards'}); });
  q$('#dy-capt').onclick=()=>{ if(busy) return; busy=true; const c=qa('.dy-six>.dy-c',b)[CAPT]; if(!R.begin(CAPT)) return room(); c.insertAdjacentHTML('beforeend','<i class="dy-cp">C</i>'); fx('land','silver'); if(typeof SND!=='undefined'&&SND.cheer) SND.cheer(.5); spark(c,'#5BD6A6',18);
    qa('.dy-six>.dy-c',b).forEach(x=>x.classList.toggle('off',x!==c)); if(!calm()) c.animate([{transform:'none'},{transform:'scale(1.08)',offset:.35},{transform:'none'}],{duration:420,easing:EO}); setTimeout(()=>{ if(q$('#scr-dyn').classList.contains('on')) turning(); },calm()?200:900); }; }
/* the other five, face down in the season's own deck: each tap turns one, and a turned one stays turned */
function turning(){ const R=rules(), L=R.s.line, face=R.s.face.slice(); deck(L.map((k,i)=>face.includes(i)?null:R.card(k)));
  PKS.turn({cards:face.map(i=>R.card(L[i])),at:face,each:i=>R.turned(face[i]),done:()=>room('team','deal')}); }

/* ── THE TEAM ── the notches along the top, the six as they line up, the next game under them */
const notches=(R,L)=>{ let h='', n=0; ORDER.forEach(i=>{ const q=R.info(L[i]); h+=`<i class="t-${q.tier} on"></i>`.repeat(q.notch); n+=q.notch; }); const cap=R.cap(); return `<div class="dy-nb"><div>${h}${'<i></i>'.repeat(Math.max(0,cap-n))}</div><b>${n}<i>/${cap}</i></b></div>`; };
function teamTab(b,how){ const R=rules(), L=R.s.line; b.innerHTML=`${notches(R,L)}<div class="dy-six hx-k">${ORDER.map(i=>cardIn(L[i],SPOTS[i],{i})).join('')}</div>${EX.room?EX.room.html():''}${plate(R)}`; paintArt(); if(EX.room&&EX.room.on) EX.room.on(b);
  qa('.dy-six>.dy-c',b).forEach(c=>c.onclick=()=>swap(+c.dataset.i)); plateOn(b);
  if(how==='deal'&&!calm()) qa('.dy-six>.dy-c',b).forEach((c,i)=>{ c.animate([{transform:'translateY(60px) scale(.9)',opacity:0},{transform:'none',opacity:1}],{duration:420,delay:80+i*80,easing:EB,fill:'backwards'}); setTimeout(()=>fx('tick',.6),240+i*80); }); }
/* (12-29) THE SEASON along the foot of a plate: its number, its eight games, won and lost; for its title game the words in their place. new: the square this game fills, open until run() or
   seasonIn() closes it; out: how the title game went, as a square of its own beside them */
const seasonLine=(n,g,ttl,o)=>{ o=o||{}; const w=g.reduce((a,b)=>a+b,0)+(o.out===1?1:0), l=g.filter(x=>!x).length+(o.out===0?1:0), fresh=o.out!=null?[o.out]:o.i>=0?[g[o.i]]:[], w0=w-(fresh[0]===1?1:0), l0=l-(fresh[0]===0?1:0), sq=(x,now)=>x==null?'<i></i>':now?`<i class="new" data-r="${x}"></i>`:`<i class="${x?'w':'l'}">${x?'W':'L'}</i>`;
  return `<div class="dy-sn"><b>Season ${n}</b><div>${ttl?`<strong>${CUPI}Title game</strong>${o.out!=null?sq(o.out,true):''}`:Array.from({length:T.season.games},(_,j)=>sq(g[j],j===o.i)).join('')}</div><em data-to="${w}-${l}">${w0}-${l0}</em></div>`; };
const seasonIn=(b,pop)=>{ const e=q$('.dy-fin>.dy-sn',b), i=e&&q$('.new',e), z=q$('.dy-next>.dy-sn',b); if(z&&z.style.visibility){ z.style.visibility=''; if(pop&&!calm()) z.animate([{transform:'translateY(8px)',opacity:0},{transform:'none',opacity:1}],{duration:300,delay:260,easing:EO,fill:'backwards'}); } if(!e) return; const m=q$('em',e); m.textContent=m.dataset.to; if(!i) return; const w=i.dataset.r==='1'; i.className=w?'w':'l'; i.textContent=w?'W':'L'; if(!pop||calm()) return;
  [i,m].forEach(u=>u.animate([{transform:'scale(2.4)'},{transform:'scale(.86)',offset:.7},{transform:'none'}],{duration:300,easing:'ease-out'})); fx('land',w?'gold':'silver'); if(w) spark(i,'#4ade80',10); };
/* the next game, or the one that waits. q: another game to offer than the next one (the Road's). bare: under the page of a game that is over, where the season has its place by the score: only a title game says so here */
function plate(R,q,bare){ const w=R.waiting(), p=w||q||R.plan('next'); if(!p) return ''; const o=p.o, ch=p.kind==='ch', n=(v,l,t)=>`<span class="t-${t}"><em>${v}</em><i>${l}</i></span>`, m=!ch&&!w?R.met(o.tm):null, S=!ch&&(!bare||p.ttl)?R.season():null;
  return `<div class="dy-next${S?' sn':''}" data-o="${o.id}">${sceneImg(p.ttl?'playoff':p.sky==='snow'?'snow':p.time,'',p.sky==='rain')}<div class="hv-c">${crest(team(o))}</div><div class="dy-op"><b>${ch?esc(p.label):`${esc(o.n)}<small>${o.season}</small>`}</b>${m?`<p class="dy-mt"><i>${m.w}-${m.l}</i><i class="${m.score[0]>m.score[1]?'w':'l'}">${m.score[0]>m.score[1]?'W':'L'} ${m.score[0]}-${m.score[1]}</i></p>`:''}<div>${ch?star3(R.s.ch[p.n-1]):w?`<span class="sc"><em>${p.score[0]}–${p.score[1]}</em><i>${p.ot?'OT':(p.qtr===4?'4th ':'3rd ')+Math.floor(Math.ceil(p.clock)/60)+':'+String(Math.ceil(p.clock)%60).padStart(2,'0')}</i></span>`:n(o.off,'OFF',TIER(o.off))+n(o.dr,'DEF',TIER(o.dr,1))}</div></div><button class="btn w" id="dy-go">${w?'Continue':'Kick off'}</button>${S?seasonLine(S.n,S.g,p.ttl):''}</div>`; }
const plateOn=(b,p)=>{ const n=q$('.dy-next',b); if(n) n.onclick=()=>p?play(rules().waiting()||p):next(); };
/* A SPOT: who plays there, and everybody you own who could. One tap changes them; one who costs more notches than are left goes back, and the bar says why */
const shake=el=>{ if(!el) return; fx('shake'); if(!calm()) el.animate([0,-7,7,-5,5,-2,0].map(x=>({transform:`translateX(${x}px)`})),{duration:300}); };
function flash(sel){ const e=q$(sel,q$('#scr-dyn')); if(!e) return; e.classList.remove('bad'); void e.offsetWidth; e.classList.add('bad'); setTimeout(()=>e.classList.remove('bad'),620); }
function tray(ttl,html,o){ const t=HX.tray(q$('#scr-dyn'),ttl,html,Object.assign({cls:'dy-tr'},o)), t0=Date.now(); t.el.addEventListener('click',e=>{ if(e.target===t.el&&Date.now()-t0<400) e.stopImmediatePropagation(); },true); return t; }   /* (12-30) the second half of a double tap on what opened it lands beside it: that doesn't close it again */
function swap(i){ const R=rules(), L=R.options(i).sort((a,b)=>b.in-a.in), now=R.s.line[i], cap=R.canName()&&!R.isCap(now)&&SPOTS[i]!=='D/ST'&&R.captainFits(now).ok;
  const T=tray(SPOTS[i],`<div class="dy-ex"></div><div class="hx-g3 hx-k dy-opt">${L.map(q=>cardIn(q.k,SPOTS[i],{cls:q.in?'in':q.ok?'':'no'})).join('')}<div class="dy-add" role="button" tabindex="0">${foil('long')}<span class="btn w">${nf(R.price('long'))} YDS</span></div></div>`);
  fx('tick',.4); const X=q$('.dy-ex',T.el); if(cap){ X.innerHTML='<button class="btn w dy-nc"><i class="dy-cp">C</i>Captain</button>'; X.firstChild.onclick=()=>{ if(R.nameCaptain(now)){ T.close(); fx('land','silver'); redo(i); } }; } if(EX.card) EX.card(X,now,T);
  q$('.dy-add',T.el).onclick=e=>buy('long',e.currentTarget,{pos:SPOTS[i]});
  qa('.dy-opt>.dy-c',T.el).forEach(c=>c.onclick=()=>{ const k=c.dataset.k; if(k===now) return T.close(); const r=c.getBoundingClientRect(); if(!R.put(i,k)){ shake(c); flash('.dy-nb'); return; } T.close(); redo(i,r); }); }
/* only what changed is drawn again: the card flies up out of the tray to its spot, the bar fills, and the next opponent may be another one */
function redo(i,from){ const R=rules(), b=q$('.dy-b',q$('#scr-dyn')), L=R.s.line, tmp=document.createElement('div'); if(!q$('.dy-six',b)) return room();
  qa('.dy-six>.dy-c',b).forEach(c=>{ const j=+c.dataset.i; tmp.innerHTML=cardIn(L[j],SPOTS[j],{i:j}); const n=tmp.firstChild; if(n.outerHTML===c.outerHTML) return; const was=c.dataset.k; c.replaceWith(n); HX.fit(n); n.onclick=()=>swap(j);
    if(j===i&&from&&!calm()){ const r=n.getBoundingClientRect(); n.style.zIndex=50; n.animate([{transform:`translate(${from.left+from.width/2-r.left-r.width/2}px,${from.top+from.height/2-r.top-r.height/2}px) scale(${from.width/r.width})`},{transform:'none'}],{duration:320,easing:EO}).onfinish=()=>{ n.style.zIndex=''; spark(n,colOf(R.info(L[j]).t),12); }; fx('whoosh',.1); setTimeout(()=>fx('land',R.info(L[j]).tier),280); }
    else if(was!==L[j]&&!calm()) n.animate([{opacity:.2},{opacity:1}],{duration:260}); });
  tmp.innerHTML=notches(R,L); q$('.dy-nb',b).replaceWith(tmp.firstChild); tmp.innerHTML=plate(R); const o=q$('.dy-next',b), n=tmp.firstChild; if(o&&n&&o.dataset.o!==n.dataset.o){ o.replaceWith(n); paintArt(); plateOn(b); if(!calm()) n.animate([{opacity:0},{opacity:1}],{duration:260}); } }

/* ── THE PACKS ── the game's own flat packs with their price, and under each what the four in it can be, in percent. What was won is on top and free */
const PK={short:['Short','neutral'],long:['Long','dyn'],gold:['Gold','gold']}, gName=g=>g.k==='four'?[TIERS[g.t],TIERS[g.t]]:g.k==='road'?[T.nfl[g.tm][0],'dyn']:PK[g.k];
const foil=(k,g)=>{ const [n,f]=g?gName(g):PK[k]; return `<div class="dy-fo f-${f}" style="background-image:url(${PKS.foilURL(f)})"><i>${g&&g.k==='road'?crest(team(rules().side(g.tm,2026))):crest(ME)}</i><b>${n}</b></div>`; };
const pct=v=>(v%1?v.toFixed(1):v)+'%', odds=k=>`<div class="dy-od">${T.packs[k].odds.map((v,t)=>`<span class="t-${TIERS[t]}"><s style="width:${v?Math.max(3,Math.round(Math.sqrt(v/95)*100)):0}%"></s><b>${v?pct(v):''}</b></span>`).reverse().join('')}</div>`;
let BACK=null;   /* where a pack goes back to: the packs, or the end of a game. A page of its own (the room, the home) forgets it */
function packsTab(b){ const R=rules(), G=R.gifts(), P=R.s.pend, C=R.s.chains;
  b.innerHTML=`${P||G.length?`<div class="dy-gf">${P?`<div class="dy-g" data-p="1" role="button" tabindex="0">${foil(P.k in PK?P.k:'short',P.k in PK?null:{k:P.k,t:P.t,tm:P.tm})}</div>`:''}${G.map(g=>`<div class="dy-g" data-g="${g.i}" role="button" tabindex="0">${foil(null,g)}</div>`).join('')}</div>`:''}
    <div class="dy-pks">${Object.keys(PK).map(k=>`<div class="dy-pk" data-k="${k}" role="button" tabindex="0">${fitOn()?priced(k):`${foil(k)}<button class="btn w">${nf(T.packs[k].price)} YDS</button>`}${odds(k)}</div>`).join('')}</div>
    <div class="dy-ch">${chain(C[0],T.chain.gold,'gold')}${chain(C[1],T.chain.legend,'legend')}</div>${want(R)}`;
  qa('.dy-g',b).forEach(e=>e.onclick=()=>{ BACK=null; if(e.dataset.p) return four(e); gift(+e.dataset.g,e); }); qa('.dy-pk',b).forEach(e=>e.onclick=()=>{ BACK=null; buy(e.dataset.k,e); });
  const w=q$('.dy-wt',b); w.onclick=e=>{ if(!R.s.want||!e.target.closest('.btn')) return legends(); if(!R.wantable(R.s.want)) return legends(); if(R.s.pend||R.s.y<T.packs.want.price) return poor(w); const k=R.s.want, r=R.buyWant(k); if(r) won(k,r); }; }
/* the yards spent on packs, on their way to the pack at the end */
const chain=(v,n,t)=>`<div class="dy-cn t-${t}"><b>${nf(Math.floor(v*T.chain.yards))}<i>/${nf(n*T.chain.yards)} YDS</i></b><div class="${n>10?'ln':''}">${n>10?`<s style="width:${v/n*100}%"></s><u style="left:${v/n*100}%"></u>`:Array.from({length:n},(_,i)=>`<i class="${i<v?'on':''}"></i>`).join('')}</div><em style="background-image:url(${PKS.foilURL(t)})"></em></div>`;
/* the one you want, by name */
function want(R){ const k=R.s.want&&R.wantable(R.s.want)?R.s.want:null, p=k&&R.card(k), g=Math.min(1,R.s.y/T.packs.want.price);
  return `<div class="dy-wt t-legend" role="button" tabindex="0">${k?`<div class="dy-wp">${p.pos==='D/ST'?nflImg(p.n,''):`<img src="${SHOT(p.id)}" alt="" onerror="this.style.visibility='hidden'">`}</div>`:`<em style="background-image:url(${PKS.foilURL('legend')})"></em>`}<div class="dy-wn">${k?`<b>${esc(p.n)}</b><span><em>${p.r}</em>${p.pos} ${p.season}</span>`:'<b>Any Legend</b>'}<s><i style="width:${(g*100).toFixed(1)}%"></i></s></div><button class="btn w">${k?nf(T.packs.want.price)+' YDS':'Choose'}</button></div>`; }
function legends(){ const R=rules(), L=R.wants(); let pos='QB'; const T1=tray('Legends',`<div class="dy-ps">${Object.keys(T.notch).map(p=>`<button data-p="${p}">${p}</button>`).join('')}</div><div class="hx-g3 hx-k dy-opt"></div>`);
  const draw=()=>{ qa('.dy-ps button',T1.el).forEach(b=>b.classList.toggle('on',b.dataset.p===pos)); const g=q$('.dy-opt',T1.el); g.innerHTML=L.filter(k=>R.card(k).pos===pos).map(k=>cardIn(k,null,{cls:k===R.s.want?'in':''})).join(''); qa('.dy-c',g).forEach(c=>c.onclick=()=>{ R.pin(c.dataset.k); T1.close(); pinned(); }); q$('.hx-tb',T1.el).scrollTop=0; };
  qa('.dy-ps button',T1.el).forEach(b=>b.onclick=()=>{ pos=b.dataset.p; draw(); }); draw(); }
/* the one he wants is named: the page stands on him, and he drops in */
function pinned(){ fx('land','legend'); room('packs'); const b=q$('#scr-dyn .dy-b'), w=q$('.dy-wt',b), f=w&&q$('.dy-wp',w); if(!w) return; b.scrollTop=b.scrollHeight; if(!f||calm()) return; f.firstElementChild.animate([{transform:'translateY(-46px) scale(1.5)',opacity:0},{transform:'translateY(3px) scale(.96)',opacity:1,offset:.7},{transform:'none'}],{duration:420,easing:'ease-in'}); setTimeout(()=>{ if(w.isConnected) spark(f,colOf(3),16); },300); }
function poor(el){ shake(el); flash('.dy-bank'); }
/* a bought one: at once, or after the spot it is for. o.pos: the spot is known already */
function buy(kind,el,o){ const R=rules(); if(!R.can(kind)) return poor(el); if(T.packs[kind].spot&&!(o&&o.pos)) return spots(PK[kind][0],pos=>rip(kind,{pos},el)); rip(kind,o||{},el); }
function gift(i,el){ const R=rules(), g=R.gifts()[i]; if(!g) return; if(R.s.pend) return shake(el); if(g.spot) return spots(gName(g)[0],pos=>rip('gift',{i,pos},el)); rip('gift',{i},el); }
/* which spot: your six as they stand, the one to beat at each */
function spots(ttl,then){ const L=rules().s.line, X=tray(ttl,`<div class="hx-g3 hx-k dy-opt">${ORDER.map(i=>cardIn(L[i],SPOTS[i],{i})).join('')}</div>`); qa('.dy-c',X.el).forEach(c=>c.onclick=()=>{ X.close(); then(SPOTS[+c.dataset.i]); }); }
function rip(kind,o,el){ const R=rules(); if(!R.open(kind,o)) return poor(el); four(el); }
/* THE FOUR of the pack that was dealt: the wrapper first, unless it has been torn already. They stay these four until one is taken */
function four(el){ const R=rules(), p=R.s.pend; if(!p) return room(); const f=el&&q$('.dy-fo',el), r=f&&f.getBoundingClientRect(), tier=TIERS[p.t], g=p.k in PK?null:{k:p.k,t:p.t,tm:p.tm}, [n,ink]=g?gName(g):PK[p.k]; deck(R.s.line.map(k=>R.card(k)));
  if(p.seen) return choose(true); if(r) PKS.from(r); PKS.open({t:p.by?tier:ink,lab:n,glow:tier,title:p.pos,backs:p.four.map(()=>p.pos),z:PKS.fourZ(),then:()=>{ R.ripped(); choose(); }}); }
const nowAt=i=>{ const c=q$('#slots').children[i]; if(c) c.classList.add('now'); };
function choose(again){ const R=rules(), p=R.s.pend, tier=TIERS[p.t], L=p.four.map(k=>R.card(k)), gen=DR.gen; PKS.place('four',tier); let busy=false;
  q$('#stage').innerHTML=`<span class="q">${p.pos}</span><div class="four" style="--z:${PKS.fourZ().toFixed(3)}">${L.map(c=>PKS.flipHTML(c,p.pos)).join('')}</div><div class="fcd-a dy-fa"></div>`; const F=qa('#stage .fcd'), one=again?-1:firstOne(L,p.four), bt=PKS.dealt(one<0?null:{last:one,p:L[one]});
  F.forEach((f,i)=>{ const q=R.info(p.four[i]); if(q.own||q.copies) q$('.nc-art',f).insertAdjacentHTML('beforeend',`<div class="dy-ow">${stars(q.stickers||0)}</div>`); if(p.up&&!(bt&&i===one)) setTimeout(()=>{ if(gen===DR.gen) PKS.numbers(q$('.cd',f)); },420+i*85);
    f.addEventListener('click',()=>{ if(busy||gen!==DR.gen) return; if(bt&&bt.on()){ bt.turn(i!==one); if(i===one) return; setTimeout(()=>{ if(gen===DR.gen) PKS.numbers(q$('.cd',F[one])); },260); } const r=R.pick(i); if(!r) return; busy=true; fx('flip',tier); PKS.took(i); F.forEach((x,j)=>{ if(!p.up) setTimeout(()=>PKS.numbers(q$('.cd',x)),j===i?0:260); }); took(f,p.four[i],r); }); }); }
/* TAKEN: he starts with one tap when he is better than the man there and the notches allow it; one you had already gives a sticker, or yards */
function took(f,k,r){ const R=rules(), c=R.card(k), gen=DR.gen, S=(r.seats||[]).filter(q=>q.ok&&c.r>R.card(q.out).r).sort((a,b)=>R.card(a.out).r-R.card(b.out).r)[0], a=q$('#stage .dy-fa'), on=()=>{ const B=BACK, was=TAB; BACK=null; if(r.page){ room('binder'); return page(r.page,k,()=>B?B():room(was||'team')); } if(B) B(); else room(TAB); };   /* the card that fills a team's page: the binder opens on it first */
  if(r.sticker||r.back){ const h=q$('.nc-art',f), o=q$('.dy-ow',h); if(o) o.remove(); f.insertAdjacentHTML('beforeend',`<div class="dy-got">${r.sticker?stars(R.info(k).stickers):YDS(r.back)}</div>`); const g=f.lastChild, s=r.sticker&&qa('.dy-st i.on',g).pop(); setTimeout(()=>{ if(gen===DR.gen) fx('tick',1); },240); if(s&&!calm()) s.animate([{transform:'scale(3.4)',opacity:0},{transform:'scale(.8)',opacity:1,offset:.7},{transform:'none'}],{duration:420,easing:'ease-in'}); }
  a.innerHTML=S?'<button class="btn w" id="dy-in">Start</button><button class="btn" id="dy-ok">Bench</button>':`<button class="btn w" id="dy-ok">${r.fresh?'Bench':'Next'}</button>`; if(!calm()) a.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:220,delay:320,fill:'backwards'}); if(S) nowAt(S.i); let done=false;
  q$('#dy-ok').onclick=()=>{ if(done) return; done=true; on(); }; if(S) q$('#dy-in').onclick=()=>{ if(done) return; done=true; if(!R.put(S.i,k)) return on(); a.style.visibility='hidden'; DR.got[S.i]=c; PKS.toSlot(f,S.i,()=>{ const e=q$('#slots').children[S.i]; PFX.burst(e,TIER(c),16,{sp:150,up:40,life:.7,tw:0}); setTimeout(()=>{ if(gen===DR.gen) on(); },420); }); };
  if(EX.took) EX.took(r,f); }
/* A CARD WON OUTRIGHT (the one you wanted; a Breakout, the Road's prize), alone and large: k, and what the rules gave back with it */
function won(k,r){ const R=rules(), c=R.card(k), t=TIER(c), gen=(deck(R.s.line.map(x=>R.card(x))),DR.gen); if(r&&r.seats&&r.seats.every(q=>R.s.line[q.i]!==q.out)) r.seats=R.seats(k); PKS.place('four',t);
  q$('#stage').innerHTML=`<span class="q">${c.pos}</span><div class="four one" style="--z:${Math.min(1.8,PKS.deckZ()*.87).toFixed(3)}">${PKS.flipHTML(c,c.pos)}</div><div class="fcd-a dy-fa"></div>`; const bt=PKS.dealt({last:0,p:c,quiet:true,then:()=>show(470)}), show=ms=>setTimeout(()=>{ if(gen!==DR.gen) return; fx('flip',t); PKS.took(0); const f=q$('#stage .fcd'); PKS.numbers(q$('.cd',f)); took(f,k,r); },ms); if(!bt) show(calm()?0:640); }
/* ── A GAME ── next(): the one that waits, or the next one. play(p) starts any game of Dynasty's from any of its screens, p as rules().plan(...) or waiting()
   gives it, and brings what it paid to the screen below when it is over; left in the middle it comes back to the team, where it waits */
let ON=false, SEEN=null;
const next=()=>play(rules().waiting()||rules().plan('next'));
function play(p){ if(ON||!p) return false; ON=true; loosen(); const from=TAB||{ch:'dare',road:'road'}[p.kind]||'team', off=(R,was)=>{ ON=false; R?after(R):room(was?'team':from); };   /* nothing snapped yet: back to where it was started from */
  start(p,{done:(R,res,free)=>{ ON=false; if(!R){ free(); return room('team'); } after(R,res?null:free); },left:off,whistle}).catch(e=>{ console.error(e); if(G) G=null; if(MATCH.M) MATCH.M.dyn=null; QUICK=false; DECK=true; ON=false; room('team'); }); return true; }
/* the two teams walk off the field first (v6-stage.js); the moment the end card would come, this comes in its place */
function whistle(go){ const f=q$('#scr-final'), up=()=>f.classList.contains('on'); setTimeout(()=>{ if(up()) return go(); const o=new MutationObserver(()=>{ if(up()){ o.disconnect(); go(); } }); o.observe(f,{attributes:true,attributeFilter:['class']}); },40); }

/* WHAT IT PAID ── the score, the yards running into the bank, the six with their stickers, what can be opened now, and the next game under it.
   free: the game is still behind it (its box score); without it (closed at the whistle, or back from a pack) the same page stands still or runs again.
   A pack opened here comes back here */
function after(R,free,still){ const K=rules(); if(!R) return room(); if(R.cup&&!still&&!R.cup.up) return cup(R,free); if(losOn()&&R.sn&&R.sn.ttl&&Array.isArray(R.sn.g)&&R.done&&!R.won&&!still&&!R.sn.up) return lost(R,free); const el=shell('after'), b=q$('.dy-b',el), P=R.pay||{}, S3=R.road||R.ch, a=R.score[0], c=R.score[1], [tm,yr]=R.opp.split(' '), o=K.side(tm,+yr), L=R.line||K.s.line, was=K.s.y-(still?0:P.sum), sea=K.season(), go=R.road&&!(sea&&sea.ttl&&R.sn&&R.sn.i>=0)?onRoad(K):R.ch?K.plan('ch',(R.ch.to<3?R.ch:K.challenges().find(q=>q.stars<3)||R.ch).n):null; if(R.road&&!still) STOOD=R.road.i; if(free){ LOOSE=free; GAME.show(false); } SEEN=R;   /* a Road game is followed by the next one of the Road (by the title game, when it was the one that opened it), a challenge by the same one until it has its three stars */
   const was2=R.rec&&R.sk&&!still&&!calm()?[R.rec[0]-(R.won?1:0),R.rec[1]-(R.won?0:1),R.sk[0]]:null;   /* until the bank has counted they stand as they were before the game */
   TAB=''; top(el,was2); nav(el); b.className='dy-b dy-p-after'+(R.ch?' ch':'');   /* after one drive the six stand in one row: there are the goals to show as well */
  if(free){ q$('#dy-home').insertAdjacentHTML('beforebegin',`<button class="home-btn" id="dy-box" aria-label="Box score">${IC.box}</button>`); q$('.dy-top',el).classList.add('dy-two'); fitTop(el); q$('#dy-box').onclick=()=>{ const g=q$('#again'); if(g){ g.textContent='Back'; g.onclick=()=>screen('dyn'); } screen('final'); }; }
  const chip=(n,l)=>n?`<div class="dy-pc" data-n="${n}"><b>${nf(n)}</b><i>${l}</i></div>`:'';
  b.innerHTML=`<div class="dy-fin${R.road?' st':''}${sea&&R.sn?' sn':''}">${sceneImg(R.sn&&R.sn.ttl?'playoff':R.sky==='snow'?'snow':R.time||'night','',R.sky==='rain')}<div class="hv-c">${crest(ME)}</div><b class="${a<c?'lo':''}">${a}</b><b class="${c<a?'lo':''}">${c}</b><div class="hv-c">${crest(team(o))}</div>${R.road?star3(still||calm()?S3.to:S3.from):''}${sea&&R.sn?seasonLine(R.sn.n,R.sn.g,R.sn.ttl,R.sn.ttl?{out:R.won?1:0}:{i:R.sn.i}):''}</div>${R.ch?goals(R.ch.n,still||calm()?R.ch.to:R.ch.from):''}
    ${P.sum?`<div class="dy-pay">${chip(P.yards,P.yards===1?'Yard':'Yards')}${chip(P.win,'Win')}${chip(P.star,'Star')}</div>`:''}${EX.after?EX.after.html(R)||'':''}<div class="dy-men">${ORDER.map(i=>man(K,R,L[i],i)).join('')}</div>${buys(K)}${plate(K,go,true)}`; paintArt(); plateOn(b,go); HX.fit(b); if(EX.after&&EX.after.on) EX.after.on(b,R,still||calm());
  hallFin(el,b,R,still||calm());
  const back=()=>after(R,null,true); qa('.dy-buy>div',b).forEach(e=>e.onclick=()=>{ if(!e.dataset.k&&!e.dataset.g&&!e.dataset.p) return; BACK=back; if(e.dataset.p) return four(e); if(e.dataset.g) gift(+e.dataset.g,e); else buy(e.dataset.k,e); });
  if(still||calm()){ seasonIn(b); return void K.seen(); } if(R.sn&&R.sn.i>=0){ const z=q$('.dy-next>.dy-sn',b); if(z) z.style.visibility='hidden'; }   /* the title game under it says so when the eighth square has closed, not before */ run(el,b,R,was); }
/* THE TITLE GAME'S CARD (12-29): both crests and the cup over the stadium for a second and a half, on the sheet every other mode shows its matchup on (v6-match.js, teamsSheet). Dynasty goes
   straight onto the field, and nobody is there yet to run out of the tunnel; behind this card they are drawn. It goes by itself, a tap is quicker, and it is gone for good after that (shut) */
const titleFace=(on,shut)=>({ html(o){ const S=rules().season(), side=(t,i)=>`<div class="fof-t" data-i="${i}"><div class="hv-c">${crest(t)}</div><b>${esc(t.name)}</b></div>`; return `<div class="fof dy-night"><div class="fof-p">${sceneImg('playoff')}<i></i></div><button class="lv fof-x" id="tms-x" aria-label="Leave game">✕</button><h1>Title game</h1>${S?`<p>Season ${S.n}<b>${S.w}-${S.l}</b></p>`:''}<div class="fof-h">${side(o.me,0)}<canvas class="dy-cupc"></canvas>${side(o.them,1)}</div></div>`; },
  on(el){ const F=el.firstElementChild, t0=performance.now(), age=()=>performance.now()-t0, lg=typeof STAGE!=='undefined'&&STAGE.long(); paintArt(); cupArt(q$('.dy-cupc',F)); qa('.fof-t',F).forEach((t,i)=>t.animate([{transform:`translateX(${i?60:-60}px)`,opacity:0},{transform:'none',opacity:1}],{duration:420,easing:'cubic-bezier(.2,.8,.3,1)'}));
    if(lg){ const c=q$('.fof-p canvas',F), a=q$('.dy-cupc',F), at=y=>({transform:'translate(-50%,'+y+'%) scale(1.07)'}); if(c) c.animate([at(2.6),at(-2.6)],{duration:5200,easing:'ease-out',fill:'both'}); if(a) a.animate([{transform:'translateY(26px)',opacity:0},{transform:'none',opacity:1}],{duration:520,delay:300,easing:'cubic-bezier(.2,.8,.3,1)',fill:'backwards'}); }   /* (12-30) it stays a second longer: the stadium drifts by behind it, and the cup comes up between the two */
    const go=()=>{ clearInterval(iv); if(!F.isConnected||!on()||!MATCH.waits()) return; shut(); MATCH.kickOff(); }, iv=setInterval(()=>{ const P=typeof SIDEL!=='undefined'?SIDEL.people(0):null; if(!F.isConnected||!on()||!MATCH.waits()) return clearInterval(iv); if(age()>5000||age()>(lg?2500:1500)&&P&&P.cheer) go(); },100); F.onclick=e=>{ if(!e.target.closest('#tms-x')) go(); }; },   /* a double tap on Play is let go in v6-menus.js */
  out(){ shut(); leaveNow(); } });
const cupArt=c=>{ const x=pxTrophy(c).getContext('2d'); x.fillStyle='#262C37'; x.fillRect(5,23,14,5); x.fillStyle='#3A4352'; x.fillRect(6,24,12,3); x.fillStyle='#5BD6A6'; x.fillRect(9,25,6,1); };   /* its foot is of stone here, with a mint plate */
/* the same cup in silver, for a title game that was lost: the metal of v6-back.js, colour for colour */
const SILVER={'255,244,194':[255,255,255],'240,206,38':[204,213,223],'224,180,58':[174,185,198],'201,154,30':[132,146,163],'217,165,20':[151,164,180]};
const cupSilver=c=>{ cupArt(c); const x=c.getContext('2d'), I=x.getImageData(0,0,c.width,c.height), d=I.data; for(let i=0;i<d.length;i+=4){ const q=d[i+3]&&SILVER[d[i]+','+d[i+1]+','+d[i+2]]; if(q) d.set(q,i); } x.putImageData(I,0,0); };
/* THE CUP (12-29), a page of its own before what the title game paid: the cup, the season with its record, the score, the six who won it */
function cup(R,free){ const K=rules(), el=shell('cup'), b=q$('.dy-b',el), [tm,yr]=R.opp.split(' '), o=K.side(tm,+yr), L=R.line, big=innerHeight>=760?8:innerHeight>=640?6:5; if(free){ LOOSE=free; GAME.show(false); } TAB=''; q$('.dy-top',el).innerHTML=''; b.className='dy-b dy-p-cup';
  const face=i=>{ const p=K.card(L[i]); if(!p) return ''; const d=p.pos==='D/ST'; return `<div class="dy-m t-${K.info(L[i]).tier}"><div class="im">${d?nflImg(p.n,''):`<img src="${SHOT(p.id)}" alt="" onerror="this.style.visibility='hidden'">`}</div><b>${esc(d?p.n:lastN(p.n))}</b></div>`; };
  b.innerHTML=`<canvas class="dy-cupc" style="width:${24*big}px;height:${30*big}px"></canvas><h1>Season ${R.cup.n}</h1><em>${wl(R.cup.rec)}</em><div class="dy-fin">${sceneImg('playoff')}<div class="hv-c">${crest(ME)}</div><b>${R.score[0]}</b><b class="lo">${R.score[1]}</b><div class="hv-c">${crest(team(o))}</div></div><div class="dy-men dy-sc">${ORDER.map(face).join('')}</div><button class="btn w dy-main" id="dy-cup">Continue</button>`;
  const c=q$('.dy-cupc',b); cupArt(c); paintArt();
  let done=false; q$('#dy-cup').onclick=()=>{ if(done) return; done=true; R.cup.up=1; const f=LOOSE; LOOSE=null; after(R,f); };
  if(calm()) return; const up=(e,at)=>e.animate([{transform:'translateY(26px)',opacity:0},{transform:'none',opacity:1}],{duration:300,delay:at,easing:EO,fill:'backwards'});
  c.animate([{transform:'translateY(-120px) scale(1.5)',opacity:0},{transform:'translateY(6px) scale(.96)',opacity:1,offset:.7},{transform:'none'}],{duration:560,easing:'ease-in'}); setTimeout(()=>{ if(!c.isConnected) return; fx('land','legend'); if(!R.cup.old&&typeof SND!=='undefined'&&SND.cheer) SND.cheer(1); spark(c,'#F0CE26',26); },400);
  qa('h1,em,.dy-fin',b).forEach((e,i)=>up(e,560+i*110)); qa('.dy-m',b).forEach((e,i)=>up(e,900+i*70)); up(q$('#dy-cup'),1360); }
/* THE TITLE GAME THAT WAS LOST (12-30, LOST), a page of its own in the shape of the cup's: the season with its record, the score, its eight games and the one for the cup, and the man who gained the most in it. Quiet:
   nothing falls, nothing is heard. It stays until he goes on, and he can at once */
function lost(R,free){ const K=rules(), el=shell('cup'), b=q$('.dy-b',el), [tm,yr]=R.opp.split(' '), S=R.sn, w=S.g.reduce((a,x)=>a+x,0), y=Math.max(0,...(R.by||[])), k=y>0?(R.line||[])[R.by.indexOf(y)]:null, q=k?K.info(k):null, sq=x=>`<i class="${x?'w':'l'}">${x?'W':'L'}</i>`; if(free){ LOOSE=free; GAME.show(false); } TAB=''; q$('.dy-top',el).innerHTML=''; b.className='dy-b dy-p-cup dy-p-lost';
  b.innerHTML=`<h1>Season ${S.n}</h1><em>${w}-${S.g.length-w+1}</em><div class="dy-fin">${sceneImg('playoff')}<div class="hv-c">${crest(ME)}</div><b class="lo">${R.score[0]}</b><b>${R.score[1]}</b><div class="hv-c">${crest(team(K.side(tm,+yr)))}</div></div><div class="dy-sn dy-sq">${S.g.map(sq).join('')}<u>${CUPI}</u>${sq(0)}</div>${q?`<div class="dy-m dy-bm t-${q.tier}"><div class="im"><img src="${SHOT(q.card.id)}" alt="" onerror="this.style.visibility='hidden'"></div><b>${esc(q.card.n)}</b><em>${nf(y)}<u>YDS</u></em></div>`:''}<button class="btn w dy-main" id="dy-cup">Continue</button>`; paintArt();
  let done=false; q$('#dy-cup').onclick=()=>{ if(done) return; done=true; S.up=1; const f=LOOSE; LOOSE=null; after(R,f); };
  if(!calm()) qa('h1,em,.dy-fin,.dy-sq,.dy-bm',b).filter(e=>e.parentNode===b).forEach((e,i)=>e.animate([{transform:'translateY(14px)',opacity:0},{transform:'none',opacity:1}],{duration:420,delay:120+i*160,easing:EO,fill:'backwards'})); }
/* one of the six: the yards he made in it, his stickers, and how far the next one is */
function man(K,R,k,i){ const q=K.info(k); if(!q) return ''; const p=q.card, d=R.dr||0, st=(R.stickers||[]).find(x=>x.k===k), full=q.stickers>=T.sticker.full, now=full?100:q.drives%q.per/q.per*100, was=st&&!full?0:full&&!st?100:Math.max(0,(q.drives-d)%q.per/q.per*100), y=(R.by||[])[i];
  return `<div class="dy-m t-${q.tier}" data-k="${k}" data-was="${st?st.from:q.stickers}" data-now="${q.stickers}" style="--w:${was.toFixed(0)}%;--n:${now.toFixed(0)}%"><div class="im${p.pos==='D/ST'?' d':''}">${p.pos==='D/ST'?nflImg(p.n,''):`<img src="${SHOT(p.id)}" alt="" onerror="this.style.visibility='hidden'">`}</div><b>${esc(p.pos==='D/ST'?p.n:lastN(p.n))}</b>${y?`<em>${Math.round(y)}${y>=99.5&&!R.ch&&fitOn()?'':'<u>YDS</u>'}</em>`:''}<div class="dy-mf">${q.own?stars(q.stickers):''}<s><i></i></s></div></div>`; }
/* what can be opened now: what was won, and each pack the bank buys. With neither, how far the first one is */
function buys(K){ const G=K.gifts(), can=Object.keys(PK).filter(k=>K.s.y>=T.packs[k].price), Q=K.s.pend, one=T.packs.short.price;
  return `<div class="dy-buy${rowOf(G.length+can.length+(Q?1:0))}">${Q?`<div data-p="1" role="button" tabindex="0">${foil(Q.k in PK?Q.k:'short',Q.k in PK?null:{k:Q.k,t:Q.t,tm:Q.tm})}</div>`:''}${G.map(g=>`<div class="g" data-g="${g.i}" role="button" tabindex="0">${foil(null,g)}</div>`).join('')}${can.map(k=>`<div data-k="${k}" role="button" tabindex="0">${foil(k)}<span>${nf(T.packs[k].price)} YDS</span></div>`).join('')}${!Q&&!G.length&&!can.length?`<div class="to">${foil('short')}<b>${nf(K.s.y)}<i>/${one}</i></b><s><i style="width:${Math.min(100,K.s.y/one*100)}%"></i></s></div>`:''}</div>`; }
/* it all arrives: the score, then each sum out of its place and up into the bank, then the drives and the stickers, then the packs. A tap anywhere shows the end of it */
function run(el,b,R,was){ const K=rules(), bank=q$('.dy-bank em',el), chips=qa('.dy-pc',b), men=qa('.dy-m',b), W=[], ok=()=>SEEN===R&&el.dataset.m==='after', at=(ms,f)=>W.push(setTimeout(()=>{ if(ok()) f(); },ms)); S3=R.road||R.ch||{from:0,to:0}, q3=qa(R.ch?'.dy-gl>div>i':'.dy-fin .dy-s3 i',b), lit=(i,on)=>(R.ch?q3[i].parentNode:q3[i]).classList.toggle('on',on); let sum=was, over=false, said=!(R.rec&&R.sk); const rec=pop=>{ if(said) return; said=true; record(el,R.rec,R.sk[1],pop); }; let filled=false; const fill=pop=>{ if(filled) return; filled=true; seasonIn(b,pop); };
  /* the bar under it doesn't tell what is coming: its numbers are the ones from before the game, and grow as each thing lands */
  const G1=K.gifts().length, G0=Math.max(0,G1-(R.prizes||[]).length-(R.road&&R.road.pack?1:0)), T1=ready_().length, T0=ready_(R.y0).filter(q=>!(R.stickers||[]).some(x=>x.full&&x.k===q.k)).length; let gn=G0; tabN(el,'packs',G0); tabN(el,'team',T0);
  const fin=()=>{ if(over) return; over=true; W.forEach(clearTimeout); b.removeEventListener('click',skip,true); if(!ok()) return; bank.textContent=nf(K.s.y); rec(); fill(); b.classList.remove('run'); men.forEach(m=>land(m,true)); EX.after.move(b,true); q3.forEach((s,i)=>lit(i,i<S3.to)); tabN(el,'packs',G1); tabN(el,'team',T1); hallN(el); K.seen(); }, skip=e=>{ if(over) return; const here=ok(), t=e.target.closest('.dy-next,.dy-buy>div,button'); fin(); if(here) qa('.dy-buy>div,.dy-pc',b).forEach(d=>d.getAnimations().forEach(a=>a.finish())); if(here&&!t){ e.stopPropagation(); } };   /* left before the end of it: the tap is another page's */
  const land=(m,quiet)=>{ const S=qa('.dy-st i',m), a=+m.dataset.was, z=+m.dataset.now; m.classList.add('go'); S.forEach((s,i)=>s.classList.toggle('on',i<z)); if(!quiet) for(let i=a;i<z;i++){ S[i].animate([{transform:'scale(4)',opacity:0},{transform:'scale(.8)',opacity:1,offset:.7},{transform:'none'}],{duration:380,easing:'ease-in'}); setTimeout(()=>{ if(ok()&&!over){ fx('land','silver'); spark(S[i],'#5BD6A6',8); } },260); } };
  b.classList.add('run'); bank.textContent=nf(was); men.forEach(m=>qa('.dy-st i',m).forEach((s,i)=>s.classList.toggle('on',i<+m.dataset.was))); b.addEventListener('click',skip,true);
  const cs=qa('.dy-fin>.hv-c,.dy-fin>b',b); cs.forEach((c,i)=>c.animate([{transform:`translateX(${i%4<2?-70:70}px)`,opacity:0},{transform:'none',opacity:1}],{duration:320,delay:i===1||i===2?120:0,easing:EO,fill:'backwards'}));
  let t=380; for(let i=S3.from;i<S3.to&&q3[i];i++){ at(t,()=>{ lit(i,true); q3[i].animate([{transform:'translateY(-60px) scale(5)',opacity:0},{transform:'scale(.8)',opacity:1,offset:.7},{transform:'none'}],{duration:460,easing:'ease-in'}); }); at(t+330,()=>{ fx('land','gold'); if(typeof SND!=='undefined'&&SND.cheer) SND.cheer(.7); spark(q3[i],'#5BD6A6',20); }); t+=560; }
  const go=t; let ran=0; if(R.field) at(go+260,()=>EX.after.move(b)); if(R.field) ran=Math.min(1100,350+(EX.after.to-EX.after.from)*22)+((R.prizes||[]).length?420:80);
  chips.forEach(c=>{ const n=+c.dataset.n, d=Math.min(700,260+n*2); c.animate([{transform:'scale(.4)',opacity:0},{transform:'none',opacity:1}],{duration:240,delay:t,easing:EB,fill:'backwards'}); at(t+260,()=>flow(c,bank,n,d,v=>{ if(ok()&&!over) bank.textContent=nf(sum+v); },()=>{ sum+=n; })); t+=d+330; });
  at(t+(chips.length?140:0),()=>{ if(!said) fx('tick',.9); rec(true); }); at(t+(chips.length?360:200),()=>fill(true));   /* the record and the run once the bank has counted */
  at(t+(chips.length?640:480),()=>hallN(el,null,true));   /* and after them what has fallen in the record book */
  if(chips.length) at(t-60,()=>{ fx('coin'); q$('.dy-bank',el).animate([{transform:'scale(1.12)'},{transform:'none'}],{duration:260,easing:EO}); }); t=Math.max(t+80,go+260+ran);
  men.forEach((m,i)=>{ const got=+m.dataset.now>+m.dataset.was; at(t+(got?i*110:0),()=>land(m)); }); if(T1!==T0) at(t+820,()=>tabN(el,'team',T1,T1>T0)); t+=men.some(m=>+m.dataset.now>+m.dataset.was)?900:420;
  qa('.dy-buy>div',b).forEach((d,i)=>{ d.animate([{transform:'translateY(46px)',opacity:0},{transform:'none',opacity:1}],{duration:320,delay:t+i*80,easing:EB,fill:'backwards'}); at(t+i*80+60,()=>{ fx('tick',.7); if(d.dataset.g!=null&&+d.dataset.g>=G0) tabN(el,'packs',++gn,true); }); }); at(t+400,fin); }
/* n yards on their way: a line of squares from the sum up to the bank, and the bank counts as they come in */
function flow(from,to,n,ms,each,done){ const h=q$('#scr-dyn'), A=h.getBoundingClientRect(), f=from.getBoundingClientRect(), t=to.getBoundingClientRect(), N=Math.min(14,4+Math.round(n/16)), x0=f.left-A.left+f.width/2, y0=f.top-A.top+f.height/2, x1=t.left-A.left+t.width/2, y1=t.top-A.top+t.height/2; let i=0;
  const one=()=>{ if(!h.classList.contains('on')||h.dataset.m!=='after') return; const d=document.createElement('i'), sx=(Math.random()-.5)*f.width*.6; d.className='dy-sp'; d.style.cssText=`left:${x0+sx}px;top:${y0}px;background:#5BD6A6`; h.appendChild(d); i++; const k=i;
    d.animate([{transform:'translate(-50%,-50%) scale(1)'},{transform:`translate(${(x1-x0-sx)*.4+(k%2?26:-18)}px,${(y1-y0)*.55}px) scale(1.2)`,offset:.5},{transform:`translate(${x1-x0-sx}px,${y1-y0}px) scale(.7)`}],{duration:300,easing:'ease-in'}).onfinish=()=>{ d.remove(); each(Math.round(n*k/N)); if(k%2) fx('tick',.5+k/N*.5); if(k===N) done(); }; if(i<N) setTimeout(one,ms/N); }; one(); }

/* ═══ THE ROAD ═══ (12-24) three teams to a row, one row runs right and the next one back, from the bottom up; Gabe Davis after the last of them. Your
   crest stands where you play next. A tap on a team opens its three seasons side by side */
const star3=n=>`<span class="dy-s3">${[0,1,2].map(i=>`<i class="${i<n?'on':''}">${STAR}</i>`).join('')}</span>`;
/* the Road game the plate offers: the furthest team you have not beaten yet, unless you just lost there; then the first one with a star left */
function onRoad(R){ const L=R.road(), k=L.map(q=>q.open&&!q.stars&&!q.shut).lastIndexOf(true), i=k>=0?k:L.findIndex(q=>q.open&&!q.shut&&q.stars<3); return i<0?null:R.plan('road',i); }
/* where your crest stands: the stop of the game that waits, or of the one that is next */
const standAt=R=>{ const w=R.waiting(), p=w&&w.kind==='road'?w:onRoad(R); return p?p.i:R.road().findIndex(q=>q.open&&q.stars<3); };
let STOOD=null;   /* where it stood the last time the map was drawn: it walks on from there */
function roadTab(b){ const R=rules(), L=R.road(), n=R.stars(), N=L.length, rows=Math.ceil((N+1)/3), me=standAt(R), P=R.card(T.road.prize), got=!!R.s.c[T.road.prize], way=i=>i>=N?'':i%3===2?'u':(i/3|0)%2?'l':'r', spot=i=>`grid-area:${rows-(i/3|0)}/${1+((i/3|0)%2?2-i%3:i%3)}`;
  b.innerHTML=`<div class="dy-rb"><i>${STAR}</i><b>${n}<u>/${N*3}</u></b><div>${L.map(q=>`<s style="--v:${q.stars*100/3}%"></s>`).join('')}</div><img src="${SHOT(P.id)}" alt="" onerror="this.style.visibility='hidden'"></div>
    <div class="dy-map"><div>${L.map((q,i)=>`<div class="dy-rs ${way(i)}${q.stars?' on':''}${i===me?' at':''}${q.shut?' lost':''}" data-i="${i}" role="button" tabindex="0" style="--c1:${T.nfl[q.tm][1]};--c2:${T.nfl[q.tm][2]};${spot(i)}"><div class="hv-c">${crest(team(R.side(q.tm,T.road.stops[i].split(' ')[1]*1)))}</div>${q.stars===3&&memOn()?pennant(T.nfl[q.tm][1],T.nfl[q.tm][2]):''}${star3(q.stars)}</div>`).join('')}
      <div class="dy-rs end t-legend" data-i="end" role="button" tabindex="0" style="${spot(N)}"><div class="hv-c"><img src="${SHOT(P.id)}" alt="" onerror="this.style.visibility='hidden'"></div><b>${STAR}${N*3}</b></div></div></div>${plate(R,onRoad(R))}`;
  paintArt(); plateOn(b,onRoad(R)); const M=q$('.dy-map',b), S=qa('.dy-rs',b), here=S[me]||S[0], h=here.offsetTop+here.offsetHeight/2;
  M.scrollTop=h-M.clientHeight*.56; q$('.dy-rb',b).onclick=()=>gabe(); S.forEach(e=>e.onclick=()=>{ if(e.dataset.i==='end') return gabe(); stop(+e.dataset.i); });
  if(me>=0){ const you=document.createElement('div'); you.className='dy-you'; you.innerHTML=crest(ME); const put=e=>{ const c=q$('.hv-c',e); you.style.left=e.offsetLeft+c.offsetLeft+'px'; you.style.top=e.offsetTop+c.offsetTop+'px'; }; q$('.dy-map>div',b).appendChild(you); put(here);
    if(STOOD!=null&&STOOD!==me&&!calm()){ const f=S[STOOD], d=[f.offsetLeft-here.offsetLeft,f.offsetTop-here.offsetTop], legs=Math.max(1,Math.min(4,Math.abs(me-STOOD))); you.animate([{transform:`translate(${d[0]}px,${d[1]}px)`},{transform:'none'}],{duration:320+legs*160,delay:260,easing:'steps('+(6+legs*5)+')',fill:'backwards'}); setTimeout(()=>{ if(you.isConnected){ fx('land','silver'); spark(q$('.hv-c',here),'#5BD6A6',12); } },600+legs*160); }
    else if(!calm()) you.animate([{transform:'translateY(-14px)',opacity:0},{transform:'none',opacity:1}],{duration:260,delay:120,easing:EO,fill:'backwards'}); STOOD=me; } 
  if(got) S[N].classList.add('on'); }
/* the one the whole Road is for, as the card he is */
function gabe(){ const k=T.road.prize; fx('tick',.4); tray(esc(rules().card(k).n),`<div class="dy-one hx-k">${cardIn(k)}</div>`); }
/* a game is waiting: its own page says Continue, any other one also whose game it is */
const goOn=(w,here)=>(here?'':`<i class="hv-c">${crest(team(w.o))}</i>`)+'Continue';
/* A STOP: the crest, its three seasons, the one you look at with its six, and what beating it brings */
function stop(i,g){ const R=rules(), q=R.road()[i], w=R.waiting(), Y=[0,1,2].map(j=>R.roadGame(i,j)); let at=g!=null?g:w&&w.kind==='road'&&w.i===i?w.g:Math.min(2,q.stars);
  const X=tray(`<i class="hv-c">${crest(team(Y[0]))}</i>${q.n}`,`<div class="dy-yrs">${Y.map((o,j)=>{ const z=o.won&&R.beat(i,j), p=z&&z.k&&R.card(z.k); return `<button data-g="${j}"${z?' class="dy-bt"':''}>${sceneImg(o.sky==='snow'?'snow':o.time,'',o.sky==='rain')}${p?`<img src="${SHOT(p.id)}" alt="" onerror="this.style.visibility='hidden'">`:''}<b>${o.season}</b><i class="${o.won?'on':''}">${STAR}</i>${z?`<em>${z.score[0]}-${z.score[1]}</em><small>${dayOf(z.at)}</small>`:''}</button>`; }).join('')}</div><div class="dy-men dy-sc"></div><div class="dy-win"></div>`), E=X.el; E.classList.add('dy-stop'); fx('tick',.4);
  const face=(p,j)=>{ const d=p.pos==='D/ST', t=TIERS[d?Y[at].dt:TIERS.indexOf(TIER(p))]; return `<div class="dy-m t-${t}"><div class="im">${d?nflImg(p.n,''):`<img src="${SHOT(p.id)}" alt="" onerror="this.style.visibility='hidden'">`}</div><b>${esc(d?p.n:lastN(p.n))}</b><em>${p.r}</em></div>`; };
  const draw=()=>{ const o=Y[at], pay=o.won?null:T.pay.win+T.pay.road; qa('.dy-yrs button',E).forEach((x,j)=>x.classList.toggle('on',j===at)); q$('.dy-sc',E).innerHTML=[2,4,3,1,0].map(j=>face(o.five[j],j)).concat(face(o.dst,5)).join('');
    const F=q$('.dy-win',E), go=(l,f)=>{ const x=document.createElement('button'); x.className='btn w'; x.innerHTML=l; x.onclick=f; F.appendChild(x); }, first=!q.stars&&at===0;
    F.innerHTML=pay?`${first?foil(null,{k:'road',tm:q.tm}):''}<i class="st">${STAR}</i>${YDS('+'+pay)}`:''; F.classList.toggle('no',!pay);
    if(w) go(goOn(w,w.kind==='road'&&w.i===i),()=>{ X.close(); play(w); });
    else if(!q.open){ let k=i; while(k>0&&!R.road()[k-1].stars) k--; const p=R.road()[k-1>=0&&!R.road()[k].open?k-1:k]; go('Beat the '+T.nfl[p.tm][0],()=>stop(p.i)); }
    else if(q.shut){ const p=onRoad(R)||R.plan('next'); go(`<i class="hv-c">${crest(team(p.o))}</i>Kick off`,()=>{ X.close(); play(p); }); }   /* the very game the page under it offers */
    else if(at>q.stars) go('Beat '+Y[q.stars].season,()=>{ at=q.stars; fx('tap'); draw(); });
    else go('Kick off',()=>{ const p=R.plan('road',i,at); if(p){ X.close(); play(p); } }); };
  qa('.dy-yrs button',E).forEach(x=>x.onclick=()=>{ if(+x.dataset.g===at) return; at=+x.dataset.g; fx('tap'); draw(); }); draw(); paintArt(); }
/* ═══ THE CHALLENGES ═══ (12-24) eight drives, each with its score, its clock and three stars. A tap shows the drive the way the board in the stadium would, and starts it */
const ROW=n=>T.ch.find(c=>c.n===n), late=c=>c.q%2===0, mm=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
/* the three stars, each with what it asks for; to: how many are yours */
const goals=(n,to,pay)=>`<div class="dy-gl">${ROW(n).goal.map((g,i)=>`<div class="${i<to?'on':''}"><i>${STAR}</i><b>${g}</b>${pay&&i>=to?`<em>+${T.pay.star}</em>`:''}</div>`).join('')}</div>`;
function darTab(b){ const R=rules(); b.innerHTML=`<div class="dy-cg">${R.challenges().map(q=>{ const c=ROW(q.n), who=q.lent.length&&R.card(q.lent[0].k);
    return `<div class="dy-cx" data-n="${q.n}" role="button" tabindex="0">${sceneImg(c.time||'night')}${who?`<img class="im" src="${SHOT(who.id)}" alt="" onerror="this.style.visibility='hidden'">`:`<div class="hv-c">${crest(team(q.d))}</div>`}<b>${esc(q.name)}</b><em>${late(c)?mm(c.clock):100-c.yd+'<i>YDS</i>'}</em>${star3(q.stars)}</div>`; }).join('')}</div>`;
  paintArt(); qa('.dy-cx',b).forEach(e=>e.onclick=()=>dare(+e.dataset.n)); }
/* THE DRIVE before it starts: the board, where the ball lies, what each star asks for, who is lent to you and the four plays you get */
function dare(n){ const R=rules(), c=ROW(n), q=R.challenges().find(x=>x.n===n), w=R.waiting(), tos=v=>`<s>${[0,1,2].map(i=>`<i class="${i<v?'on':''}"></i>`).join('')}</s>`, ord=['','1st','2nd','3rd','4th'][c.q];
  const X=tray(esc(q.name),`<div class="dy-sb">${sceneImg(c.time||'night')}<div class="hv-c">${crest(ME)}</div><b>${c.score[0]}</b><div class="ck"><em>${mm(c.clock)}</em><i>${ord}</i></div><b>${c.score[1]}</b><div class="hv-c">${crest(team(q.d))}</div>${tos(c.tos)}${tos(c.otos||0)}</div>
    <div class="dy-tf">${turf()}<u style="left:${spotX(c.yd)}"></u><b style="left:${spotX(c.yd)}"><canvas width="24" height="24"></canvas><i>${c.yd===50?'50':c.yd<50?'Your '+c.yd:'Their '+(100-c.yd)}</i></b></div>${goals(n,q.stars,true)}
    ${q.lent.length?`<div class="dy-lt"><div class="hx-k l${q.lent.length}">${q.lent.map(l=>cardIn(l.k,SPOTS[l.i])).join('')}</div><div class="dy-cl">${(c.plays||[]).map(k=>`<span>${playSVG(k)}<b>${PLAYS[k].name}</b></span>`).join('')}</div></div>`:''}<div class="dy-win no"><button class="btn w">${w?goOn(w):'Take the field'}</button></div>`), E=X.el; E.classList.add('dy-dare'); fx('tick',.4); paintArt(); ballOn(q$('.dy-tf canvas',E));
  q$('.dy-win .btn',E).onclick=()=>{ const p=w||R.plan('ch',n); if(p){ X.close(); play(p); } }; }
/* a football field on its side: ten stripes between the goal lines, an end zone at each end */
const turf=()=>'<div class="tf"><s></s><s></s></div>', spotX=y=>(7+y*.86).toFixed(2)+'%';
const ballOn=c=>{ if(!c||typeof drawBall!=='function') return; const x=c.getContext('2d'); x.clearRect(0,0,24,24); drawBall(x,12,12,0,2,0,true); };
/* ═══ THE FIELD ═══ (12-24) a chapter is a hundred yards, twenty of yours to one of them: the packs lie on their lines, the chapter's Legend in the end zone,
   the ball where you are. A strip in the team room and after a game; a tap stands it up. Done before the next chapter comes, the same field is run again (the lap) */
function lie(R){ const F=R.field(), L=T.chapter.lap; if(!F.lap) return {ch:F.ch,y:F.y,full:F.full,line:F.line,m:F.prizes.map(p=>Object.assign({},p)),pos:F.spot};
  const all=L.each*L.quarters, more=F.lap.y>=all, y=more?(F.lap.y-all)%L.each:F.lap.y, full=more?L.each:all;   /* four quarters with a Gold at the end, then a pack every thousand */
  return {ch:F.ch,y,full,line:y*100/full,lap:true,pos:null,m:more?[{at:100,got:false,k:'short',t:null}]:Array.from({length:L.quarters},(_,i)=>({at:(i+1)*100/L.quarters,got:i<F.lap.got,k:i+1<L.quarters?'short':'four',t:i+1<L.quarters?null:2}))}; }
const INK={neutral:'#FDFEFC',dyn:'#5BD6A6',bronze:'#C08552',silver:'#AEB7C4',gold:'#F0CE26',legend:'#2F86EB'}, inkOf=m=>gName(m)[1], markX=at=>at>=100?'96.5%':spotX(at);
const zone=f=>{ const k=inkOf(f.m[f.m.length-1]); return `style="--z:${k==='neutral'?'#4C5667':INK[k]}"`; };   /* the end zone has the colour of what waits in it */
const strip=f=>`<div class="dy-fd" ${zone(f)} role="button" tabindex="0">${turf()}<s class="go" style="width:${(f.line*.86).toFixed(2)}%"></s>${f.m.filter(m=>!m.got).map(m=>`<em data-at="${m.at}" class="${m.at>=100?'z':''}" style="left:${markX(m.at)};--k:${INK[inkOf(m)]}"></em>`).join('')}<b style="left:${spotX(f.line)}"><canvas width="24" height="24"></canvas></b></div>`;
const stripOn=b=>{ const e=q$('.dy-fd',b); if(!e) return; ballOn(q$('canvas',e)); e.onclick=()=>field(); };
EX.room={html:()=>strip(lie(rules())),on:stripOn};
/* AFTER A GAME: the ball runs on from where it was, and every pack it passes jumps up off its line */
EX.after={html(R){ if(!R.field) return ''; const f=lie(rules()), F=R.field, was=F.from>=f.full&&!f.lap||F.ch!==f.ch, y0=f.lap&&F.from>=FULL_?f.y-(R.pay.yards||0):null;
    const g=f.lap&&y0!=null?Object.assign({},f,{y:Math.max(0,y0)}):{ch:F.ch,y:F.from,full:FULL_,m:T.chapter.prizes.map(([at,p])=>{ const [k,t]=p==='goal'?['four','3']:p.split(':'); return {at,k,t:t==null?null:+t}; })};
    g.line=g.y*100/g.full; g.m=g.m.map(m=>Object.assign({},m,{got:g.line>=m.at&&m.at<=g.line})); this.to=y0!=null?f.line:Math.min(100,F.to*100/FULL_); this.from=g.line; return strip(g); },
  on(b,R,now){ stripOn(b); if(now) this.move(b,true); },
  move(b,now){ const e=q$('.dy-fd',b); if(!e) return 0; const to=this.to, from=this.from, ball=q$('b',e), go=q$('.go',e), gone=()=>qa('em',e).filter(m=>+m.dataset.at<=to); if(now) e.getAnimations({subtree:true}).forEach(a=>a.finish()); if(e.dataset.ran&&!now) return 0; e.dataset.ran=1; const ms=now?0:Math.min(1100,350+(to-from)*22), W0=(from*.86).toFixed(2)+'%', W1=(to*.86).toFixed(2)+'%';
    ball.style.left=spotX(to); go.style.width=W1; if(now){ gone().forEach(m=>m.remove()); return 0; }
    ball.animate([{left:spotX(from)},{left:spotX(to)}],{duration:ms,easing:'linear'}); go.animate([{width:W0},{width:W1}],{duration:ms,easing:'linear'}); const L=gone();
    L.forEach(m=>{ const at=to>from?ms*(Math.min(+m.dataset.at,to)-from)/(to-from):0; setTimeout(()=>{ if(!m.isConnected) return; fx('land','gold'); spark(m,'#5BD6A6',10); m.style.zIndex=4; m.animate([{transform:'translate(-50%,0)'},{transform:'translate(-50%,-34px) scale(2)',opacity:1,offset:.45},{transform:'translate(-50%,-10px) scale(2.3)',opacity:0}],{duration:620,easing:EO}).onfinish=()=>m.remove(); },at); });
    return ms+(L.length?420:80); }};
const FULL_=T.chapter.yard*100;
/* THE WHOLE FIELD, standing up: your end at the bottom, the goal line at the top with the Legends who wait behind it */
function field(){ const R=rules(), f=lie(R), n=f.pos?R._AT[f.pos][3].slice().sort((a,b)=>b.r-a.r).filter((x,i,L)=>L.findIndex(q=>q.man===x.man)===i).slice(0,3):[], Y=v=>(100-v)+'%';
  const X=tray('Chapter '+f.ch,`<div class="dy-big" ${zone(f)}><div class="ez">${n.length?`<b>${f.pos}</b><div>${n.map(x=>x.pos==='D/ST'?nflImg(x.c.n,''):`<img src="${SHOT(x.c.id)}" alt="" onerror="this.style.visibility='hidden'">`).join('')}</div>`:''}</div><div class="yd">${[10,20,30,40,50,60,70,80,90].map(v=>`<u style="top:${Y(v)}"><i>${v>50?100-v:v}</i><i>${v>50?100-v:v}</i></u>`).join('')}<s style="height:${f.line}%"></s>
      ${f.m.map(m=>`<div class="fp${m.got?' got':''}${m.at>=100?' z':''}" style="top:${Y(m.at)}">${m.got?`<i class="ok">${STAR}</i>`:foil(null,m)}</div>`).join('')}<div class="bl" style="top:${Y(f.line)}"><canvas width="24" height="24"></canvas><b>${nf(f.y)}</b></div></div></div>`), E=X.el; E.classList.add('dy-far'); fx('tick',.4); ballOn(q$('.bl canvas',E)); const t=q$('.hx-tb',E), bl=q$('.bl',E); t.scrollTop=Math.max(0,bl.offsetTop+bl.offsetParent.offsetTop-t.clientHeight*.6); }
/* ═══ STICKERS AND BREAKOUTS ═══ (12-24) a man's five stickers, how far the next one is, and the better seasons he can break out into, as the first night
   showed his Captain's. In the tray of the spot he plays, and on his card in the binder */
/* who can break out right now: one of the six, into a season better than any of his you own, with the yards for it (y: the bank to go by) */
const ready_=y=>{ const R=rules(); if(R.status!=='ok') return []; const has=R.owned().map(k=>R._C.get(k)), top=k=>{ const m=R._C.get(k).man; return Math.max(...has.filter(x=>x.man===m).map(x=>x.r)); };
  return R.breakouts().filter(q=>R.s.line.includes(q.k)&&q.to.some(t=>t.price<=(y==null?R.s.y:y)&&t.r>top(q.k))); };
function growth(k){ const R=rules(), q=R.info(k), full=q.stickers>=T.sticker.full, part=full?0:(q.drives%q.per)/q.per, p=q.card, face=c=>c.pos==='D/ST'?nflImg(c.n,'lg'):`<img src="${SHOT(c.id)}" alt="" onerror="this.style.visibility='hidden'">`;
  return `<div class="dy-gw"><div class="dy-s5">${[0,1,2,3,4].map(i=>`<i class="${i<q.stickers?'on':''}" style="--f:${i===q.stickers?(part*100).toFixed(0):0}%">${STAR}<u>${STAR}</u></i>`).join('')}</div>${q.grow.length?`<div class="dy-path"><div class="dy-pt t-${q.tier}">${face(p)}<em>${q.r}</em><small>${q.season}</small></div>${q.grow.slice().sort((a,b)=>a.r-b.r).map(g=>`<s></s><div class="dy-pt go t-${TIERS[g.t]}" data-to="${g.k}" data-p="${g.price}" role="button" tabindex="0">${face(R.card(g.k))}<em>${g.r}</em><small>${g.season}</small><b class="${full?'on':''}">${g.free?'Free':nf(g.price)+' YDS'}</b></div>`).join('')}</div>`:''}</div>`; }
/* a tap on a better season: his five stickers first, then the yards; then the card is yours and comes in on the big screen */
function growOn(h,k,X,back){ qa('.dy-pt.go',h).forEach(e=>e.onclick=()=>{ const R=rules(); if(R.info(k).stickers<T.sticker.full){ const s=q$('.dy-s5',h); shake(s); s.classList.remove('bad'); void s.offsetWidth; s.classList.add('bad'); return; }
    if(+e.dataset.p>R.s.y) return poor(e); if(R.s.pend) return four(); const to=e.dataset.to, r=R.breakout(k,to); if(!r) return shake(e); X.close(); fx('coin'); BACK=back||null; won(to,r); }); }
EX.card=(X,k,Tr)=>{ if(!rules().info(k).own) return; const h=document.createElement('div'); h.innerHTML=growth(k); X.appendChild(h); growOn(h,k,Tr); };
/* ═══ THE BINDER ═══ (12-24) every team on one sheet with its six pockets, a page for each, and the Legends by spot. A full page is in the team's own colour */
let SHEET='teams', LEG='QB';
function bindTab(b){ const R=rules(), P=R.pages(), L=R.legends(), n=(a,z)=>`<u>${a}<s>/${z}</s></u>`;
  b.innerHTML=`<div class="dy-ps two"><button data-s="teams">Teams${n(P.filter(p=>p.full).length,P.length)}</button><button data-s="leg">Legends${n(L.reduce((a,q)=>a+q.own.length,0),L.reduce((a,q)=>a+q.all,0))}</button></div><div class="dy-sh"></div>`; const H=q$('.dy-sh',b);
  const draw=()=>{ qa('.two button',b).forEach(x=>x.classList.toggle('on',x.dataset.s===SHEET)); H.className='dy-sh '+SHEET; H.scrollTop=0;
    if(SHEET==='teams'){ H.innerHTML=filOn()?fills(P):P.map(p=>`<div class="dy-tp${p.full?' full':''}" data-tm="${p.tm}" role="button" tabindex="0" style="--c1:${T.nfl[p.tm][1]}">${crest(crestOf(p.tm))}<span>${p.slots.map((k,i)=>p.spots[i]?`<i class="${k?'on t-'+R.info(k).tier:''}"></i>`:'').join('')}</span></div>`).join(''); qa('.dy-tp',H).forEach(e=>e.onclick=()=>page(e.dataset.tm)); if(filOn()) fillOn(H); return; }
    const own=L.find(q=>q.pos===LEG).own, all=R._AT[LEG][3].slice().sort((a,b)=>b.r-a.r||(a.k<b.k?-1:1)), pz=T.road.prize, pr=R.s.c[pz]&&R.card(pz).pos===LEG?[pz]:[];
    H.innerHTML=`<div class="dy-ps">${L.map(q=>`<button data-p="${q.pos}" class="${q.pos===LEG?'on':''}">${q.pos}${n(q.own.length,q.all)}</button>`).join('')}</div><div class="dy-lg">${pr.concat(all.map(x=>x.k)).map(k=>{ const p=R.card(k), has=!!R.s.c[k]; return `<div class="dy-lc${has?' own':''}" data-k="${k}" role="button" tabindex="0"><div class="im">${p.pos==='D/ST'?nflImg(p.n,''):`<img src="${SHOT(p.id)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`}</div><em>${p.r}</em><b>${esc(p.pos==='D/ST'?p.n:lastN(p.n))}</b><small>${p.season}</small></div>`; }).join('')}</div>`;
    qa('.dy-ps button',H).forEach(x=>x.onclick=()=>{ LEG=x.dataset.p; fx('tap'); draw(); }); qa('.dy-lc',H).forEach(e=>e.onclick=()=>look(e.dataset.k)); };
  qa('.two button',b).forEach(x=>x.onclick=()=>{ if(SHEET===x.dataset.s) return; SHEET=x.dataset.s; fx('tap'); draw(); }); draw(); }
const crestOf=tm=>team(rules().side(tm,+T.road.stops.find(x=>x.startsWith(tm+' ')).split(' ')[1]));
/* A PAGE: the best you own at each of its six spots, the others you own under them, and the team's stop on the Road. drop: the card that has just filled it; then: where it goes on */
function page(tm,drop,then){ const R=rules(), all=Object.keys(T.nfl), i=R.road().findIndex(q=>q.tm===tm), q=R.road()[i];
  const go=d=>page(all[(all.indexOf(tm)+d+all.length)%all.length]), p=R.page(tm), more=p.cards.filter(k=>!p.slots.includes(k)), slot=(k,j)=>k?cardIn(k,SPOTS[j]):p.spots[j]?`<div class="dy-pocket"><b>${SPOTS[j]}</b></div>`:'';
  const X=tray(`<i class="hv-c">${crest(crestOf(tm))}</i>${p.n}`,`<div class="dy-pg"><div class="hx-g3 hx-k dy-opt">${ORDER.map(j=>slot(p.slots[j],j)).join('')}</div>${more.length?`<div class="hx-g3 hx-k dy-opt more">${more.map(k=>cardIn(k)).join('')}</div>`:''}</div>
    <div class="dy-ar">${then?'<button class="btn w" data-n="1">Next</button>':`<button class="btn" data-d="-1" aria-label="Previous team">${ARW}</button><button class="btn st">${star3(q.stars)}Road</button><button class="btn" data-d="1" aria-label="Next team">${ARW}</button>`}</div>`,{gone:then}), E=X.el; E.classList.add('dy-page'); if(p.full) E.classList.add('full'); E.style.setProperty('--c1',T.nfl[tm][1]); fx('tick',.4);
  qa('.dy-pg .dy-c',E).forEach(c=>c.onclick=()=>{ if(!then) look(c.dataset.k,()=>page(tm)); }); qa('[data-d]',E).forEach(x=>x.onclick=()=>go(+x.dataset.d)); const s=q$('.btn.st',E); if(s) s.onclick=()=>stop(i); const nx=q$('[data-n]',E); if(nx) nx.onclick=()=>X.close();
  if(!then){ let x0=null, y0=0; E.addEventListener('touchstart',e=>{ x0=e.touches[0].clientX; y0=e.touches[0].clientY; },{passive:true}); E.addEventListener('touchend',e=>{ if(x0==null) return; const t=e.changedTouches[0], dx=t.clientX-x0, dy=t.clientY-y0; x0=null; if(Math.abs(dx)>60&&Math.abs(dy)<50) go(dx<0?1:-1); }); }
  if(drop){ const c=qa('.dy-pg .dy-c',E).find(x=>x.dataset.k===drop); if(c&&!calm()){ c.style.zIndex=9; c.animate([{transform:'translateY(-190px) scale(1.7) rotate(-5deg)',opacity:0},{transform:'translateY(-190px) scale(1.7) rotate(-5deg)',opacity:1,offset:.25},{transform:'scale(.96)',offset:.8},{transform:'none'}],{duration:900,easing:'ease-in',fill:'backwards'}); }
    setTimeout(()=>{ if(!E.isConnected) return; fx('land','legend'); if(typeof SND!=='undefined'&&SND.cheer) SND.cheer(1); qa('.dy-pg .dy-opt:first-child .dy-c',E).forEach((x,j)=>setTimeout(()=>{ if(x.isConnected) spark(x,'#5BD6A6',14); },j*70)); },calm()?0:760); } }
/* ═══ ROUND 2 (12-30): WHAT FIT2, EARN AND BEATS NEED ═══ */
/* FIT2: a pack with its price on its foot; the packs of the paid page by how many there are: three or four as large as they fit, five side by side, more to the side with half of the sixth looking in */
const priced=k=>foil(k).replace(/<\/div>$/,`<span class="dy-pr">${nf(T.packs[k].price)} YDS</span></div>`), rowOf=n=>n<4?'':!fitOn()||n===4?' n4':n===5?' n5':' n6';
/* BEATS: the one Legend among the four, when he is new to you; -1 with none, with two, and when you own him */
const firstOne=(L,keys)=>{ const G=L.map((c,i)=>TIER(c)==='legend'?i:-1).filter(i=>i>=0); return G.length===1&&!rules().info(keys[G[0]]).own?G[0]:-1; };
/* EARN: the yards of a game as the bank will count them (never less than none), and those at the last card in a game that waited: it is kept with the game; without it (a game from before) it is worked out
   from the drive that is on. A drive that is over has had its card, also when the two-point try after it is still to come (s.conv) */
const earned=st=>Math.max(0,((st||{}).py||0)+((st||{}).ry||0)), wonStop=p=>p.kind==='road'&&p.g!=null&&p.g<rules().s.road[p.i];
function earnFrom(c){ const s=c.s||{}, all=earned(s.st), t=(c.pk||{}).t||'drive', d=s.drv; if(!d||!d.me||s.conv||t!=='drive'&&t!=='td') return all;
  return c.e0>=0?+c.e0:Math.max(0,all-(d.plays||[]).reduce((a,p)=>a+(p.k==='loss'&&p.v==='pass'?0:p.y||0),0)); }
/* where the ball stands with n yards of this game: on the field as it was when the game began */
const earnAt=(f,n)=>Math.min(100,(f.y+n)*100/f.full);
/* the row on the card (v6-match.js, banner): what this drive brought, and the field with the ball where it stood before it. It rolls on .3 s later, and a pack it passes jumps off its line */
function earnCard(M,me){ const d=M.drv; if(!d||!d.me) return ''; const all=earned(M.st); if(me.ed!==d){ me.ed=d; me.e1=me.e0; } me.e0=all; if(!(d.plays||[]).length) return '';   /* kicked at once: no play, no chart, no row */ const f=lie(rules()), a=earnAt(f,me.e1), z=earnAt(f,all), still=calm(), at=still?z:a, m=f.m.filter(q=>!q.got&&q.at>a&&!(still&&q.at<=z));
  if(!still) requestAnimationFrame(()=>earnRoll(a,z)); else requestAnimationFrame(()=>ballOn(q$('#ban .dy-er canvas')));
  return `<div class="dy-er"><em>+${nf(Math.max(0,all-me.e1))}</em><div class="dy-fd" ${zone(f)}>${turf()}<s class="go" style="width:${(at*.86).toFixed(2)}%"></s>${m.map(q=>`<em data-at="${q.at}" class="${q.at>=100?'z':''}" style="left:${markX(q.at)};--k:${INK[inkOf(q)]}"></em>`).join('')}<b style="left:${spotX(at)}"><canvas width="24" height="24"></canvas></b></div></div>`; }
function earnRoll(a,z){ const e=q$('#ban .dy-er'), ball=e&&q$('.dy-fd>b',e), go=e&&q$('.go',e); if(!e) return; ballOn(q$('canvas',e)); if(a===z) return; const o={duration:700,delay:300,easing:'cubic-bezier(.35,0,.3,1)',fill:'backwards'};
  ball.style.left=spotX(z); go.style.width=(z*.86).toFixed(2)+'%'; const run=ball.animate([{left:spotX(a)},{left:spotX(z)}],o); go.animate([{width:(a*.86).toFixed(2)+'%'},{width:(z*.86).toFixed(2)+'%'}],o);
  const L=qa('.dy-fd em',e).filter(m=>+m.dataset.at<=z), hop=m=>{ fx('land','gold'); m.style.zIndex=4; m.animate([{transform:'translate(-50%,0)'},{transform:'translate(-50%,-26px) scale(2)',opacity:1,offset:.45},{transform:'translate(-50%,-8px) scale(2.3)',opacity:0}],{duration:620,easing:EO}).onfinish=()=>m.remove(); };
  const step=()=>{ if(!e.isConnected||!q$('#ban.show')) return; const k=run.effect.getComputedTiming().progress, x=k==null?(run.currentTime>300?z:a):a+(z-a)*k; while(L.length&&x>=+L[0].dataset.at) hop(L.shift()); if(L.length) requestAnimationFrame(step); }; if(L.length) requestAnimationFrame(step); }
const ARW=px(['..#.....','.##.....','########','########','.##.....','..#.....']);
/* ONE CARD, large, with its stickers, what it can break out into, and what he has done for you; one you don't have: the one you want */
function look(k,back){ const R=rules(), q=R.info(k), p=q.card, w=!q.own&&R.wantable(k), chip=(n,l,x)=>`<div class="dy-pc"><b>${nf(n)}${x||''}</b><i>${l}</i></div>`, H=q.own&&R.story(k); let quiet=false;
  /* (12-29) all he has done for you, every season of his you own added up; what he has none of has no chip. Under it how this card came, and when */
  const did=H&&[[H.games,'Games'],[H.td,'Touchdowns'],[p.pos==='D/ST'?0:H.yards,'Yards'],[H.drives,'Drives'],[H.titles,'Titles'],[H.best,'Best',H.opp?`<u class="hv-c">${crest(team(R.side(H.opp.split(' ')[0],+H.opp.split(' ')[1])))}</u>`:'']].filter(x=>x[0]);
  const X=tray(esc(p.n),`<div class="dy-one hx-k">${cardIn(k)}</div>${H?`${did.length?`<div class="dy-did">${did.map(x=>chip(...x)).join('')}</div>`:''}${H.how?`<div class="dy-how"><b>${H.how}</b><i>${dayOf(H.at)}</i></div>`:''}${growth(k)}`:q.own?`<div class="dy-pay">${chip(q.drives,'Drives')}${p.pos==='D/ST'?'':chip(q.yards,'Yards')}</div>${growth(k)}`:''}${w?`<div class="dy-win no"><button class="btn w">Choose</button></div>`:''}`,{gone:()=>{ if(back&&!quiet) back(); }}), E=X.el; E.classList.add('dy-look'); fx('tick',.4);
  growOn(E,k,{close:()=>{ quiet=true; X.close(); }}); const c=q$('.dy-win .btn',E); if(c) c.onclick=()=>{ R.pin(k); quiet=true; X.close(); pinned(); }; }
/* ═══ THE ROOM ═══ (12-29, ROOM) what you have won: your team, this season's games, the last one on top (12-30, SEAROWS), a tile for every title and every title game that was lost (12-30, LOSTB), the record book, and who leads at each spot over all the games (12-30, LEAD). Behind your crest at the top of every page that has the bank beside it */
/* the crest as a door: a cup at its corner once there is something to see, and how many records are new */
const hallMark=(B,n)=>`${B.list.length||(seaOn()&&rules().s.tr.length)||(lobOn()&&rules().s.ts.length)?`<i class="dy-dc">${CUPI}</i>`:''}${n?`<u>${n}</u>`:''}`;
const door=()=>{ const B=rules().records(); return B?`<button type="button" class="dy-door" aria-label="${esc(ME.name)}"><span class="hv-c">${crest(ME)}</span>${hallMark(B,B.n)}</button>`:`<div class="hv-c">${crest(ME)}</div>`; };
const doorOn=el=>{ const d=q$('.dy-top>.dy-door',el); if(!d) return; if(!doorOn.im&&typeof Image!=='undefined'&&sw('ROOMPIC',ROOMPIC)) (doorOn.im=new Image()).src='art2/dyn-room.webp';   /* there before it is opened */  d.onclick=()=>hall(); q$('.dy-id',el).onclick=()=>{ if(!d.getClientRects().length) hall(); }; };   /* a phone 320 wide has no place for the crest beside a long record: there the name is the door */
/* the number on it, on every crest that is a door here; n null: as it stands now */
function hallN(el,n,pop){ const B=rules().records(); if(!B) return; if(n==null) n=B.n; qa('.dy-door',el).forEach(d=>{ let u=q$('u',d); const was=u?+u.textContent:0; if(!n){ if(u) u.remove(); return; } if(!u){ u=document.createElement('u'); d.appendChild(u); } u.textContent=n;
    if(pop&&n>was&&!calm()&&d.getClientRects().length){ fx('land','gold'); u.animate([{transform:'scale(1.9)'},{transform:'scale(.9)',offset:.7},{transform:'none'}],{duration:280,easing:'ease-out'}); } }); }
/* the page after a game: while the box score's button has the crest's place at the top, the one by the score is the door. The number is the one from before the game until the yards are in (run) */
function hallFin(el,b,R,now){ const B=rules().records(), c=q$('.dy-fin>.hv-c',b); if(!B) return; if(c&&q$('.dy-top.dy-two',el)){ c.classList.add('dy-door'); c.setAttribute('role','button'); c.tabIndex=0; c.insertAdjacentHTML('beforeend',hallMark(B,0)); c.onclick=()=>hall(); } hallN(el,now||!R.rb?null:Math.min(R.rb[0],B.n)); }
const RECS={pts:'Most points',yds:'Most yards',py:'Pass yards',ry:'Rush yards',recy:'Catch yards',run:'Longest win streak',QB:'QB yards',RB:'RB yards',WR:'WR yards',TE:'TE yards','D/ST':'Defense games'};
/* this season's games in the room, one row each: whom, the man of the day, most yards with the ball in his hands (FACES; s.sl has him since 12-30, a row from before has none, and he stays there when his card is gone), and the score */
function gameRows(G){ const R=rules(), f=sw('FACES',FACES); return `<div class="dy-gms${f?' fc':''}">${G.map(([o,a,b,k])=>{ const t=crestSide(o), p=f&&k&&R.card(k); return `<div class="dy-gm"><i class="hv-c op">${crest(t)}</i><b>${f?`<span>${esc(t.name)}</span>`:esc(t.name)}<small>${t.season}</small></b>${p?`<i class="im t-${R.info(k).tier}"><img src="${SHOT(p.id)}" alt="" onerror="this.style.visibility='hidden'"></i>`:''}<em class="${a>b?'w':'l'}">${a}-${b}</em></div>`; }).join('')}</div>`; }
const crestSide=x=>{ const [tm,y]=x.split(' '); return team(rules().side(tm,+y)); };
/* o: come back to from a title's page: as it was left, without rising again */
function hall(o){ const R=rules(), B=R.records(), el=q$('#scr-dyn'); if(!B) return; R.bookSeen(); hallN(el,0); const S=R.s, gone=lobOn()?S.ts:[], cups=seaOn()?(gone.length?S.tr.concat(gone).sort((a,b)=>a.n-b.n):S.tr.slice()).reverse():[], G=gmsOn()?S.sl.slice().reverse():[], L=(o&&o.L)||B.list.filter(x=>x.fresh).concat(B.list.filter(x=>!x.fresh)), A=(o&&o.A)||R.leaders(), them=crestSide;
  R.leadSeen(); const line=x=>{ const p=x.man&&R.card(x.man), d=p&&p.pos==='D/ST', t=d?them(R.info(x.man).tm+' '+p.season):x.opp&&them(x.opp); return `<div class="dy-rc${x.fresh?' new':''}">${p&&!d?`<div class="im t-${R.info(x.man).tier}"><img src="${SHOT(p.id)}" alt="" onerror="this.style.visibility='hidden'"></div>`:`<div class="hv-c${t?' op':''}">${crest(t||ME)}</div>`}<div><b>${RECS[x.k]}</b>${p||t?`<span>${p?esc(x.all&&(d||innerWidth>350||p.n.length<18)?p.n:lastN(p.n)):esc(t.name)}${t&&!d?`${p?`<i class="hv-c op">${crest(t)}</i>`:''}<s>${t.season}</s>`:''}</span>`:''}</div><em>${nf(x.n)}</em></div>`; };
  const X=tray(`<i class="hv-c">${crest(ME)}</i><span class="dy-hh"><b>${esc(ME.name)}</b><span>${recOn()?`<em${wl(S.rec).length>5?' class="l"':''}>${wl(S.rec)}</em>`:''}${seaOn()?`<i>Season${S.sn.n>1?'s':''}<b>${S.sn.n}</b></i>`:''}</span></span>`,`${G.length?gameRows(G):''}${cups.length?`${gone.length?'<h3 class="dy-hd">Title games</h3>':'<h3 class="dy-hd">Titles</h3>'}<div class="dy-cps">${cups.map((t,i)=>`<button type="button" data-i="${i}"><canvas class="dy-cupc"></canvas><em>${wl(t.rec)}</em><i>${wl(t.score)}</i><b>Season ${t.n}</b></button>`).join('')}</div>`:''}${L.length?`<h3 class="dy-hd">Records</h3><div class="dy-rcs">${L.map(line).join('')}</div>`:''}${A.length?`<h3 class="dy-hd">All time</h3><div class="dy-rcs">${A.map(line).join('')}</div>`:''}`), E=X.el; E.classList.add('dy-hall'); if(sw('ROOMPIC',ROOMPIC)) E.classList.add('pic'); if(o) E.classList.add('still'); else fx('tick',.4);
  qa('.dy-cps .dy-cupc',E).forEach((c,i)=>(cups[i].g?cupSilver:cupArt)(c)); const H=q$('.hx-tb',E); qa('.dy-cps button',E).forEach(e=>e.onclick=()=>titleAgain(cups[+e.dataset.i],{L,A,y:H.scrollTop})); if(o){ H.scrollTop=o.y; return; }
  const n=qa('.dy-rc.new',E); if(!n.length) return; H.scrollTop=Math.max(0,n[0].offsetTop+n[0].offsetHeight+10-H.clientHeight); if(!calm()) n.forEach((e,i)=>q$('em',e).animate([{transform:'scale(1.7)'},{transform:'scale(.94)',offset:.7},{transform:'none'}],{duration:300,delay:240+i*90,easing:'ease-out',fill:'backwards'})); }
/* a title's own page again, or the one of a title game that was lost, from its tile; Back is the page it was opened over, with the room still up */
function titleAgain(t,o){ const tab=TAB, was=SEEN; fx('tap'); if(t.g) lost({opp:t.opp,score:t.score,sn:{n:t.n,g:t.g},by:[t.y],line:[t.k]}); else cup({opp:t.opp,score:t.score,line:t.six,cup:{n:t.n,rec:t.rec,old:1}}); const b=q$('#dy-cup'); b.textContent='Back'; b.onclick=()=>{ if(was) after(was,null,true); else room(tab||'team'); hall(o); }; }

/* ═══ THE PLATES FILL UP ═══ (12-29, FILL) a team's plate in the binder fills with its colour from the bottom, by the part of its pockets you own; over it the colour of the best card you have there */
/* looked at one by one, empty, half and full: the crest would vanish in the first colour (DET IND LAR NYG NYJ), or the first is so near to black that a full plate would look like an empty one. These fill with their second */
const FILL2=new Set('DET GB HOU IND LAR LV NE NO NYG NYJ PIT SEA'.split(' ')), fillC=tm=>T.nfl[tm][FILL2.has(tm)?2:1];
/* how full each plate was when it was last looked at (when Dynasty was opened, before the first look): kept on the page, not in the save */
let HAD=null; const haves=P=>Object.fromEntries(P.map(p=>[p.tm,p.have]));
const fills=P=>P.map(p=>{ const R=rules(), best=Math.max(-1,...p.cards.map(k=>R.info(k).t)); return `<div class="dy-tp f2${p.full?' full':''}" data-tm="${p.tm}" data-n="${p.have}" data-of="${p.need}" role="button" tabindex="0" style="--c1:${fillC(p.tm)};--h:${p.have/p.need}"><u></u>${crest(crestOf(p.tm))}${best>=0?`<s class="t-${TIERS[best]}"></s>`:''}<span>${p.slots.map((k,i)=>p.spots[i]?`<i class="${k?'on t-'+R.info(k).tier:''}"></i>`:'').join('')}</span>${p.full?`<b>${STAR}</b>`:''}</div>`; }).join('');
function fillOn(H){ const was=HAD||{}; HAD={}; qa('.dy-tp',H).forEach(e=>{ const tm=e.dataset.tm, n=+e.dataset.n, a=was[tm]; HAD[tm]=n; if(a==null||a>=n||calm()) return; const h=v=>`calc((100% - var(--ft)) * ${v/+e.dataset.of})`; q$('u',e).animate([{height:h(a)},{height:h(n)}],{duration:400,delay:260,easing:'steps(10)',fill:'backwards'}); const st=q$('b',e); if(st) st.animate([{transform:'scale(0)'},{transform:'scale(1.4)',offset:.6},{transform:'none'}],{duration:240,delay:640,easing:'ease-out',fill:'backwards'}); }); }

EX.tabs.push({k:'road',l:'Road',ic:px(['.........###','.........###','.........#..','......####..','.....#......','.....#......','......####..','..........#.','..........#.','..#########.','.###........','..#.........']),draw:roadTab},
  {k:'dare',l:'Challenges',ic:px(['............','..########..','.##......##.','.#...##...#.','.#..####..#.','.#...##...#.','.#..#..#..#.','.##......##.','..########..','.....##.....','...######...','............']),draw:darTab},
  {k:'binder',l:'Binder',ic:px(['............','.##########.','.#.#......#.','.#.#.####.#.','.#.#.####.#.','.#.#.####.#.','.#.#......#.','.#.#.####.#.','.#.#......#.','.##########.','............','............']),draw:bindTab});

/* ═══ FOR HOW TO PLAY ═══ (12-29) the tab Dynasty in v6-howto.js explains all of this with the drawings of these very pages and the numbers of T, so neither can go out of date there. The field is one of nobody's: its own
   packs, the ball on the line it is asked for */
const HOW={tabs,stars,star3,pips,notches,seasonLine,foil,odds,crestOf,ballOn,strip:line=>strip({line,m:T.chapter.prizes.map(([at,p])=>{ const [k,t]=p==='goal'?['four',3]:p.split(':'); return {at,k,t:t==null?null:+t,got:at<=line}; })})};

return {T,TIERS,SPOTS,help,HOW,dice,judge,core,rules,start,team,row,enter,room,off,where,leave,EX,play,next,after,won,cup,four,tray,cardIn,px,_:{onRoad,standAt,lie,gameRows},get deck(){ return DECK; }}; })();
