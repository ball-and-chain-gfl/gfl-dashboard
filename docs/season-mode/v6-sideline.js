/* ═══ GFL SEASONS: THE PEOPLE ALONG THE LINES ═══ (12-23, user: "i really would enjoy an improved game atmosphere, sideline, etc")
   v6-cast.js paints them; v6-crowd.js draws the benches and the chain crew and sorts everybody by where he stands. This file
   says who is there, where, and what he is doing.
   Each side has its head coach a few steps behind the ball, two of his staff, a trainer, a man with a camera ahead of the play
   and guards who watch the stand, never the game. Behind the far end line: photographers once the ball is near enough, the home
   side's cheerleaders, a few of its band. What they do follows what the stands feel (CROWD.mood), the down, who has
   the ball and whether he is loose. Whoever a runner comes close to steps back.
   (12-24) Everybody has a job and does it at his own moment: the quarterback whose side hasn't the ball sits with a tablet and a man
   beside him pointing at it (after an interception alone at the end of the bench with a towel over his head); the man who has just
   scored goes down the row with his helmet in his hand and they all slap the other one; on a fourth down the whole row comes up to
   the line and the get-back man has one of them by the shirt; a man of theirs away down the field, and they run along with him.
   Where they may be is the league's own rule: the coaches in front, the bench behind them, all of it between the two 32s; outside
   those only cameras, cheerleaders, guards and the ball kids.
   Looks only: nothing here rolls the game's dice, stores anything on the game or changes a play. Where they stand comes from the
   ball and the clock on the wall, so a film shows them too. */
const SIDEL=(()=>{
'use strict';
const cl=(v,a,b)=>v<a?a:v>b?b:v;
const H=(a,b,c)=>{ const v=Math.sin(a*12.9898+(b||0)*78.233+(c||0)*37.719)*43758.5453; return v-Math.floor(v); };
const calmMotion=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion:reduce)'), still=()=>!!(calmMotion&&calmMotion.matches);
let HOLD=false;   /* (12-25) a phone that can't keep up (v6-pace.js): they change what they do twice a second, all at once, and only walk where they have to be */
const PP=()=>typeof CAST!=='undefined'&&CAST.poses?CAST:null;
/* ── who they are ── the same faces every time for the same club: its number comes from its two colours */
let O=null, TM=[null,null], TK=['',''];
const num=s=>{ let h=7; for(const c of String(s)) h=(h*31+c.charCodeAt(0))%99991; return h; };
function team(n){ const c=O.sides[n], day=O.day||{}, chill=cold0(), key=c[0]+c[1]+(day.rain?'r':'')+(day.snow?'s':'')+(chill?'c':'')+(O.kits[n]?O.kits[n].jersey[1]:'')+(n?'':(O.img&&O.img.complete&&O.img.naturalWidth?O.img.src:'')); if(TK[n]===key) return TM[n];
  const C=PP(), t={p:c[0],q:c[1]}, s=num(c[0]+c[1]), wx={rain:day.rain,snow:day.snow,cold:day.cold}, who=(k,i,x)=>C.who(k,Object.assign({},t,x),s%97+i,wx);
  const T={s,coach:who('coach',1),a:who('staff',2),b:who('staff',5),trainer:who('trainer',3),a2:who('staff',11),kicker:who('player',27,{kit:O.kits[n]}),photo:who('photo',4),guard:[who('guard',6),who('guard',9)],bench:[0,1,2,3,4,5,6,7].map(i=>who('player',20+i,{kit:O.kits[n]})),gb:who('staff',16),tab:who('staff',23),water:who('trainer',8),kid:who('kid',4)}; T.kidB=C.also(T.kid,{prop:'ball'});
  /* dressed for it: the long coats in the snow, hoods up in the rain (every other one: some men never do). On a cold dry day all of them alike, coat and knit hat: men dressed alike share their drawings, so such a day paints no more of them than a warm one. When the snow or the rain comes to it later they keep their coats on, in the rain with the hood up */
  if(chill) T.bench=T.bench.map((w,i)=>C.also(w,{coat:1,hat:w.w.hat==='santa'?'santa':day.rain&&i%5!==2&&i%5!==4?'hood':'knit'})); else if(day.snow) T.bench=T.bench.map((w,i)=>i%4===3?w:C.also(w,{coat:1})); else if(day.rain) T.bench=T.bench.map((w,i)=>i%5===2||i%5===4?w:C.also(w,{hat:'hood'})); if(day.rain) ['a','a2','water'].forEach(k=>T[k]=C.also(T[k],{hat:'hood',headset:0}));
  if(!n){ T.cheer=[0,1,2,3,4].map(i=>who('cheer',30+i)); { let i=60, m; do m=who('cheer',i); while(m.w.b!=='man'&&++i<100); T.cheer.push(m); T.yell=C.also(m,{prop:null}); }   /* the sixth is a man: the push-ups are his */
    T.band=[['horn',40],['tuba',41],['sticks',42],['horn',43],['bass',44]].map(([inst,i])=>who('band',i,{inst})); T.ph=[0,1,2,3].map(i=>who('photo',50+i)); }
  TK[n]=key; TM[n]=T; AT.forEach((m,k)=>{ if(k[0]===String(n)) AT.delete(k); });
  /* who is on show, one drawing of each before all else, so nobody is missing; in which order, and both clubs' together (front, below); what else they may do some time waits behind it */
  const f=n?['left']:['right'], D=['down'], base=[[T.coach,'sheet',f],[T.a,'fold',f],[T.b,'hips',f],[T.trainer,'behind',f],[T.photo,'kneel',[n?'downLeft':'downRight']],[T.guard[0],'behind',[n?'right':'left']],[T.guard[1],'behind',[n?'right':'left']],...T.bench.slice(0,5).map((o,i)=>{ const p=(chill&&!day.snow?BPC:BP)[i]; return [o,p,/^sit/.test(p)?[n?'downLeft':'downRight']:D]; }),[T.gb,'hips',f],[T.tab,'show',[n?'right':'left']]];
  if(!n) base.push(...T.cheer.map(o=>[o,'ready',D]),...T.ph.map(o=>[o,'kneel',D]),...T.band.map(o=>[o,o.w.prop==='horn'||o.w.prop==='tuba'?'hornRest':'stand',D]));
  T.base=base;
  C.need(T.coach,'stroll',['up','down']); ['clap','head','fist','wind'].forEach(p=>C.need(T.coach,p,f)); C.need(T.a,'clap',f); C.need(T.b,'clap',f); if(!n) T.cheer.forEach(o=>C.need(o,'cheer',D));
  C.need(T.water,'hips',f); ['run','walk'].forEach(p=>C.need(T.water,p,[n?'left':'right',n?'right':'left','up','down'])); C.need(T.water,'pour',f); C.need(T.kid,'crouch',f); C.need(T.kid,'run',[n?'right':'left','up','down']); C.need(T.kidB,'run',['down',n?'left':'right']); C.need(T.kid,'give',[n?'right':'left']);
  T.bench.slice(0,5).forEach((o,i)=>{ C.need(o,'five',f); C.need(o,i===2?'strain':'crane',f); C.need(o,'walk',D); }); C.need(T.gb,'grab',f);
  acts(n,T,f,D); return T; }
/* (12-28) with the makers waiting for quiet moments a photographer stood sideways through the first touchdowns of a game, and a coach held his clipboard. So one drawing of each thing they turn to is made before anybody's second one: what a touchdown asks for (td), how they
   go along with the game (walk), the rest (idle). While the others are waited for that one does for them (get in v6-cast.js) */
function acts(n,T,f,D){ const UD=['up','down'], five=T.bench.slice(0,5), J=JUDGE(n), staff=[T.a,T.b,T.gb];
  T.td=[[T.coach,'arms',f],[T.coach,'fist',f],[T.coach,'clap',f],...staff.flatMap(o=>[[o,'arms',f],[o,'clap',f]]),[T.trainer,'clap',f],...five.flatMap(o=>[[o,'arms',D],[o,'clap',D]]),[J,'td',D]];
  if(!n) T.td.push(...T.ph.flatMap(o=>[[o,'walk',['right']],[o,'shoot',D]]),...T.cheer.flatMap(o=>[[o,'jump',D],[o,'cheer',D]]),...T.band.map(o=>[o,o.w.prop,D]),...T.guard.map(o=>[o,'stand',f]));
  T.walk=[[J,'run',UD],[J,'walk',UD],[J,'hips',f],[T.coach,'walk',UD],[T.coach,'stroll',UD],...[...staff,T.photo].map(o=>[o,'walk',UD]),[T.coach,'run',UD],[T.a2,'run',UD],[T.water,'walk',UD],[T.water,'hips',f],[T.kid,'crouch',f],[T.kid,'run',UD],[T.tab,'walk',UD],...five.map(o=>[o,'walk',UD]),
    /* (12-30) and when the view draws back after a good play, a second in which nobody may be painted: a coach and his people clap up the field, not across it, one of the bench whirls his towel, some of them stroll along the line, the official stands with his hands behind him. None of it was asked for before it was looked at, so five of them stood as before all through that second */
    ...[T.coach,...staff].map(o=>[o,'clap',['up']]),[T.coach,'fist',['up']],[five[2],'whirl',[n?'downLeft':'downRight']],...five.map(o=>[o,'walk',f]),[J,'behind',f]];
  T.idle=[...[T.coach,...staff].flatMap(o=>['hips','fold','talk','point','head'].map(p=>[o,p,f])),[T.coach,'knees',f],[T.coach,'yell',f],[T.trainer,'knees',f],[T.b,'behind',f],...five.filter((o,i)=>!cold0()||day0().snow||i<2||i>3).map(o=>[o,'head',D]),...(n?[]:T.cheer.map(o=>[o,'shake',D]))];   /* (12-30) the third and the fourth of the bench never do it (bench below): on a cold day two drawings less, for the two more it takes to stamp their feet */
  T.all=[...T.base,...[T.coach,...staff,T.photo].map(o=>[o,'walk',UD]),[T.coach,'stroll',UD],[J,'hips',f],[J,'run',UD],[J,'walk',UD],[T.coach,'hips',f],[T.coach,'fold',f],...[T.coach,...staff,T.trainer].map(o=>[o,'clap',f]),...five.map(o=>[o,'clap',D]),...(n?[]:T.ph.map(o=>[o,'walk',['right']]))]; }
/* both clubs are there, and this is the front of the line: everybody once, everything once, what the officials have to say (that is painted on the spot if it is not there), and then all the drawings of what is looked at longest */
function front(){ const C=PP(), q=TM.filter(Boolean), ask=(k,few)=>q.forEach(T=>T[k].forEach(([o,p,F])=>C.need(o,p,F,few))); C.first(()=>{ ['base','td','walk','idle'].forEach(k=>ask(k,1)); if(typeof PAINTX!=='undefined'&&PAINTX.people) PAINTX.people(4); ask('all'); }); }
/* the ones behind the far end line, once each (ahead in v6-stage.js: the walk to the middle comes first, but a touchdown soon after it). kneel: only the photographers, who go before everybody: four drawings, and without them they stand sideways through a touchdown */
const ends=kneel=>{ const T=TM[0], C=PP(); if(T) T.base.forEach(([o,p,F])=>{ if(!kneel&&p==='ready'||T.ph.includes(o)) C.need(o,p,F,1); }); };
/* ═══ WHAT HAS JUST HAPPENED ═══ (12-24) read off the field once a play: who scored, who threw it to them, who has the ball now. Whether something is done about it comes from the play itself (where, which down), so two phones watching the same game see the same */
const KA=[66.4,66.4], EV=[{},{}], ROW=[[],[]], WAY=[{k:'std',t:0},{k:'std',t:0}], LOW=[0,0], HERO=[null,null]; let GM=null, OFF=-1, SEEN=false, FAR=[-9,-9], PLAYS=0, TOS=null;
const DICE=k=>{ const S=O.S; return H(num((S.home&&S.home.name)||'')%991+(S.yd|0)*3+(S.down|0)*7,(S.togo|0)*13+k,O.off); };
const mineN=()=>((O.S.home&&O.S.home.k)||'o')==='o'?0:1, skinOf=w=>w&&(w.sk!=null?w.sk:((typeof POOL!=='undefined'&&POOL.find(x=>x.id===w.id))||{}).sk);
const five=n=>n===mineN()?((typeof MATCH!=='undefined'&&MATCH.M&&MATCH.M.lineup)||(typeof DR!=='undefined'&&DR.got?DR.got.slice(0,5):[])||[]):(typeof CPU!=='undefined'&&CPU&&CPU.roster)||[];
/* one of the five of side n without his helmet: his own skin, the club's kit; the same head of hair as in the scenes before and after the game (v6-stage.js) */
const bare=(n,i,si)=>{ const c=O.sides[n], day=O.day||{}, k=O.kits[n], C=PP(), w=five(n)[i], sk=si!=null?si:skinOf(w); return C.also(C.who('player',{p:c[0],q:c[1],kit:k,sk:sk!=null&&typeof SKIN!=='undefined'?SKIN[sk%SKIN.length]:null},40+i,{rain:day.rain,snow:day.snow,cold:day.cold}),{prop:null}); };
/* the picture goes to your bench behind the card after your extra point: {vis, lift} the part of the field the card leaves free. shot() is where to look, or null */
let CUT=null; const cut=o=>{ CUT=o?Object.assign({t:performance.now()/1000,on:false},o):null; };
function shot(){ if(!CUT||still()) return null; const n=mineN(), h=EV[n].hero, u=performance.now()/1000-CUT.t; if(!h||u<1.5) return null; if(!CUT.on){ CUT.on=true; h.c=0; } return {sd:n?1:-1,a:Math.max(A1,A0-VH*h.c)-1.2,y:CUT.lift+CUT.vis*.62,view:23}; }
const A0=61.5, A1=43.4, VH=2.1;
function news(){ const S=O.S, off=O.off; if(GM!==S.home){ GM=S.home; EV[0]={}; EV[1]={}; OFF=off; SEEN=false; CUT=null; } if(CUT&&CUT.on){ WAY[0].k=WAY[1].k='std'; return; } const r=S.phase==='done'&&(S.result||S.cr);
  if(off!==OFF){ OFF=off; Object.assign(EV[off],{pick:0,hero:null,took:EV[off].took0,took0:null}); EV[1-off].took=null; EV[1-off].q0=O.now; PLAYS=0; }
  if(!r){ if(S.phase!=='done') SEEN=false; } else if(!SEEN){ SEEN=true; const E=EV[off], kind=S.result?S.result.kind:S.cr.s===7&&S.cr.o?'td':S.cr.s===6?'to':'', c=S.carrier||(S.ball&&S.ball.holder);
    if(++PLAYS===8) ERR[0]=ERR[1]={at:O.now+.5};   /* eight plays in one drive: out with the bottles */
    if(kind==='inc'){ const w=S.landed||S.ball, d=w&&w.x!=null?O.SIDE-Math.abs(w.x-O.FC):99; if(d<9) KIDS[w.x<O.FC?0:1]={at:O.now+.25}; }
    if(kind==='td'&&!(typeof MATCH!=='undefined'&&MATCH.M&&MATCH.M.conv)&&c&&DICE(1)<.67){ const i=c.ri!=null&&c.ri<5?c.ri:(c.num||0)%5, w=bare(off,i,c.si), C=PP(); E.hero={w,c:0}; C.need(w,off?'rowL':'row',['down']); C.need(w,'drink',[off?'left':'right']); }
    /* one time in three the man who took it off them wears the chain until his side is back out there */
    if(kind==='to'&&!(typeof MATCH!=='undefined'&&MATCH.M&&MATCH.M.conv)&&DICE(5)<.34){ const d=S.picker||(S.P||[]).filter(p=>p.side===(off===mineN()?'d':'o')&&c).sort((p,q)=>Math.hypot(p.x-c.x,p.y-c.y)-Math.hypot(q.x-c.x,q.y-c.y))[0], C=PP(); if(d){ const w=C.also(bare(1-off,5+(d.num||0)%5,d.si),{chain:1}); EV[1-off].took0={w}; C.need(w,'flaunt',[off?'downRight':'downLeft']); C.need(w,'hips',[off?'right':'left']); } }
    if(kind==='to'&&(S.picker||/ntercept|pick/i.test((S.result&&S.result.head)||''))) E.pick=1; }
  { const M=typeof MATCH!=='undefined'&&MATCH.M, t=M&&M.tos!=null?M.tos+(M.otos||0):null; if(TOS!=null&&t!=null&&t<TOS&&!S.kick) ERR[0]=ERR[1]={at:O.now+.15}; TOS=t; }
  /* what the whole row is doing: up at the line for a fourth down or a two-point try, off down the field with a man of theirs who is away, or neither */
  const conv=!!(typeof MATCH!=='undefined'&&MATCH.M&&MATCH.M.conv), line=!S.ret&&!S.kick&&(conv||O.down===4&&!(S.phase==='done'&&S.down===4)); if(O.loose) FAR[off]=O.now;
  for(let n=0;n<2;n++){ const k=n===off&&(O.loose||(S.phase==='done'&&O.td&&O.now-FAR[n]<6))?'run':line?'line':'std'; if(WAY[n].k!==k){ WAY[n].k=k; WAY[n].t=O.now; } } }
/* ── where they are ── yards of the field itself, so they walk on with the game from one down to the next: he sets off once he should be more than 'slack' yards away, and is simply there after a jump of a whole drive */
const AT=new Map();
function go(k,want,slack,sp){ let m=AT.get(k); if(!m||Math.abs(want-m.a)>34||still()||O.fresh){ m={a:want,v:0,w:false,b:m?m.b:0}; AT.set(k,m); return m; }
  const d=want-m.a; if(!m.w&&Math.abs(d)>slack) m.w=true; m.v=0; if(m.w){ const st=Math.min(Math.abs(d),sp*O.dt); m.a+=Math.sign(d)*st; if(Math.abs(d)<=st+.05) m.w=false; else m.v=Math.sign(d)*sp; } return m; }
/* time cut into turns of len seconds, each man's at his own moment: which turn, and how long he has been at it */
const turn=(k,len)=>{ const u=O.now/len+H(k,3,1), i=Math.floor(u); return {h:H(i,k,11),t:(u-i)*len}; };
/* the ones a runner comes at step back, and drift in again: 0 where they stood, 1 all the way back */
const BK_=new Map(); function shy(k,sd,a){ if(!O) return 0; const c=O.carrier, cx=c?(c.x-O.FC)*sd-O.SIDE:-99, near=O.live&&cx>-4.4&&cx<4&&Math.abs(c.y-(a-O.yd))<4.4, b=BK_.get(k)||0, v=b+((near?1:0)-b)*Math.min(1,O.dt*(near?11:2)); BK_.set(k,v<.01?0:v); return v<.01?0:v; }
/* ── what the stands feel, and since when ── */
const MD=[{m:'calm',t:0},{m:'calm',t:0}];
/* once a frame, before anybody is drawn. o = what v6-crowd.js gets, and S, sides, kits, img, off (which side has the ball), loose (the man with it is away from everybody), carrier, goal, live */
let lastT=0; function begin(o){ LJ=[]; if(!PP()){ O=null; return false; } O=o; O.dt=cl(o.now-lastT,0,.1); lastT=o.now; if(HOLD&&!(CUT&&CUT.on)) o.now=Math.floor(o.now*2)/2; const m=typeof CROWD!=='undefined'?CROWD.mood():['calm','calm']; for(let n=0;n<2;n++) if(MD[n].m!==m[n]){ MD[n].m=m[n]; MD[n].t=o.now; }
  O.td=!!(o.S.cr&&o.S.cr.s===7&&o.S.cr.o); O.key=o.down>=3; veil+=((o.live?1:0)-veil)*Math.min(1,O.dt*4); { const a=TM[0], b=TM[1]; team(0); team(1); if(TM[0]!==a||TM[1]!==b) front(); } news(); return true; }
let veil=0;
/* the officials on the two lines stand on the paint itself, which goes on after everything outside it: they are drawn once the field is there, before the players */
const LAY=new Set(['j','w1','o1']); let LJ=[]; const line=()=>{ for(const e of LJ) e[1](); LJ=[]; };
const LV=(p,q)=>[p,q];
/* ── what each does ── [pose, how long he has been doing it] */
/* (12-30) how it stands for side n (v6-crowd.js): '' as ever, near: within a score in the last five minutes, easy: seventeen in front in the fourth quarter, lost: as far behind. Each man turns to it at his own moment (h) */
const mind=(n,h)=>typeof CROWD!=='undefined'&&CROWD.rest?CROWD.rest(n,h):'';
/* within a score at the end the head coach can't stand still: two yards down the line and back, with a look at the field at either end. No further than go() lets him stray from where he belongs, clear of his assistant and of the man with the back stick (sd > 0); true while he walks */
function pace(n,m){ if(HOLD||still()) return false; const p=m.p||(m.p={c:m.a,d:-1,s:-9,t:0,k:0,ph:0}), v=1.7, st=v*O.dt, A=AT.get(n+'a'); let hi=p.c+.3, lo=Math.max(33,p.c-1.9); for(const s of [A?A.a:99,n&&O.line!=null?O.line-10:99]) if(s>p.c-.2) hi=Math.min(hi,s-1.2); else lo=Math.max(lo,s+1.2); if(hi-lo<.9||O.now<p.t) return false; const to=p.d>0?hi:lo, d=to-m.a;
  if(Math.abs(d)<=st){ m.a=to; p.d=-p.d; p.s=O.now; p.t=O.now+1+1.6*H(n,++p.k,37); return false; } m.v=Math.sign(d)*v; m.a+=Math.sign(d)*st; p.ph+=O.dt*v/2.7; return true; }
function coach(n,off,m){ const md=MD[n].m, t=O.now-MD[n].t; if(O.loose&&off) return LV('wind',O.now); if(md==='roar') return O.td&&off&&t<5.5?LV('arms',t):t<1.9?LV('fist',t):LV('clap',t); if(md==='sunk') return t<3.2?LV('head',t):LV('fold',t); if(m.v){ m.p=null; return LV(off?'stroll':'walk',O.now); }
  const q=turn(n*31+7,6.5), h=q.h, k=mind(n,H(n,5,43)); if(k==='near'&&!O.live){ if(pace(n,m)) return LV(off?'stroll':'walk',m.p.ph); const p=m.p, u=p?O.now-p.s:9; if(p&&u<3) return LV(['hips','fold','point'][p.k%3],u); } else if(k!=='near') m.p=null;
  if(k==='lost') return h<.85||q.t>2.4?LV('fold',q.t):LV('head',q.t); if(k==='easy') return h<.36||q.t>2.9?LV('hips',q.t):h<.6?LV('fold',q.t):h<.84?LV('talk',q.t):q.t<1.3?LV('clap',q.t):LV('hips',q.t);
  if(O.live) return h<.26?LV('knees',q.t):h<.5?LV('hips',q.t):off?LV('sheet',q.t):LV('fold',q.t);
  if(off) return h<.55?LV('sheet',q.t):h<.76?(q.t<2.9?LV('talk',q.t):LV('sheet',q.t)):h<.9?(q.t<1.6?LV('point',q.t):LV('hips',q.t)):q.t<1.3?LV('clap',q.t):LV('sheet',q.t);
  return h<.36?LV('fold',q.t):h<.58?LV('hips',q.t):h<.78?(q.t<1.2?LV('yell',q.t):LV('hips',q.t)):h<.9?(q.t<1.6?LV('point',q.t):LV('fold',q.t)):q.t<1.3?LV('clap',q.t):LV('knees',q.t); }
function staff(n,i,m){ const md=MD[n].m, t=O.now-MD[n].t-.12*i; if(md==='roar'&&t>0) return O.td&&t<3?LV('arms',t):LV('clap',t); if(md==='sunk'&&t>0) return LV(i%2?'head':'behind',t); if(m.v) return LV('walk',O.now+i); const q=turn(n*17+i*5,7.5), k=mind(n,H(n,i,47)); if(k==='lost') return q.h<.85?LV('fold',q.t):LV(i===2?'behind':'hips',q.t); if(k==='easy') return q.h<.45?LV('hips',q.t):q.h<.8&&q.t<3?LV('talk',q.t):q.h>.9&&q.t<1.5?LV('clap',q.t):LV('fold',q.t); return q.h<.4?LV('fold',q.t):q.h<.72?LV('hips',q.t):q.t<3?LV(i%2?'point':'talk',q.t):LV('fold',q.t); }
/* ── everybody along one sideline ── [how far down the screen, a way to draw him] for v6-crowd.js to sort in with the bench. sd -1 is the home side */
function side(sd,away){ if(!O) return []; const o=O, n=sd<0?0:1, T=team(n), L=[], off=o.off===n, inn=sd<0?'right':'left', out=sd<0?'left':'right', C=PP(), s=o.SC;
  const add=(k,w,m,d,[p,t],face)=>{ m.b=shy(k+n,sd,m.a); const [x,y]=o.toS(o.FC+sd*(o.SIDE+d+m.b*1.5),m.a-o.yd); if(y<-6||y>o.H+62*s||x<-22*s||x>o.W+22*s) return; (LAY.has(k)?LJ:L).push([y,()=>{ if(m.al<1) o.ctx.globalAlpha=m.al; C.put(o.ctx,w,p,t,x,y,face,s,0,false); if(m.al<1) o.ctx.globalAlpha=1; if(k!=='p'&&p!=='towel'&&p!=='run') breath(x,y,k.charCodeAt(0)+n*31,face); }]); };
  if(away){ const w=WAT[n]; if(!w.st){ w.a=cl(o.ball-1.7,33.4,HI1(n)); w.d=4.4; } if(w.st||ERR[n]) water(n,sd,add,inn,out); return []; }   /* the line itself is out of the picture: only the one who runs on with the water comes into it */
  const walk=m=>m.v>0?'up':'down', b=o.ball; const HI=n=>WAY[n].kick?KA[n]-3.2:67.6; const top=WAY[n].kick?KA[n]-4.8:66; let cw=cl(b-4.6,33.6,top); if(sd>0&&o.line!=null&&Math.abs(cw-(o.line-10))<1.9) cw=cl(o.line-12.2,33.6,top);   /* not where the back stick stands */
  let m=go(n+'c',o.loose&&off?cl(o.yd+(o.carrier?o.carrier.y:0)-4,20,92):cw,2.4,o.loose&&off?5.2:2.7); { const q=coach(n,off,m); add('c',T.coach,m,2.05,o.loose&&off&&m.v?LV('run',o.now):q,m.v?walk(m):o.loose&&off?(sd<0?'upRight':'upLeft'):inn); }
  /* the official on this line: astride the ball before the snap, along with the runner once he is past it, and still there when the man is down, on the yard where the ball goes */
  { const c=o.carrier, S=o.S, on=o.live||S.phase==='done', ln=on?o.yd:b, y=on&&c?(o.live?Math.max(ln,o.yd+c.y):o.yd+c.y):ln, w=JUDGE(n); m=go(n+'j',cl(y,0,o.yd+(o.goal||100)),o.live?.7:.35,o.live?7.1:4.2); const td=O.td&&S.phase==='done';
      add('j',w,m,-.15,td&&!m.v?LV('td',O.now-JT(n,1)):(JT(n,0),m.v?LV(o.live||Math.abs(y-m.a)>3?'run':'walk',o.now):LV(o.live?'hips':'behind',o.now)),td&&!m.v?'down':m.v?walk(m):inn); }
  { const c=m.a; m=go(n+'a',cl(c-2.5<34?36.4:c-2.5,32.8,top-2),2.2,2.6); add('a',T.a,m,2.6,staff(n,1,m),m.v?walk(m):inn); }
  m=go(n+'b',cl(b+5.6,38.4,top===66?67.4:top+1.8),3,2.6); add('b',T.b,m,2.3,staff(n,2,m),m.v?walk(m):inn);
  m=go(n+'t',(n?65.4:66.2)-(top===66?0:71-KA[n]),1,2); add('t',T.trainer,m,3.5,MD[n].m==='roar'?LV('clap',o.now):turn(n+90,8).h<.5?LV('behind',o.now):LV('knees',o.now),inn);
  /* the cameras keep out of the box: up to the 30 or from the other one on, and round behind the bench to get there */
  { let q=cl(b+13,10,104); if(q>30.4&&q<69.6) q=q<((AT.get(n+'p')||{a:0}).a<50?54:46)?30.4:69.6; m=go(n+'p',q,4,3.6); m.d=(m.d==null?1.5:m.d)+cl((m.a>31&&m.a<69?5.62:1.5)-(m.d==null?1.5:m.d),-4*o.dt,4*o.dt); } add('p',T.photo,m,m.d,m.v?LV('walk',o.now):LV(m.b>.3?'shoot':'kneel',o.now),m.v?walk(m):sd<0?'downRight':'downLeft');
  /* somebody runs the length of the bench with something for somebody, now and then, while the ball is dead */
  { const q=turn(n*13+61,19), run=q.h<.6&&q.t<6.4&&!still(); if(run){ const up=q.h<.3, lo=Math.max(33,LOW[n]), hi=HI(n)-.6, a=up?Math.min(hi,lo+q.t*5.4):Math.max(lo,hi-q.t*5.4); add('r',T.a2,{a,v:up?1:-1},3.95,LV('run',o.now),up?'up':'down'); } }
  /* third down and their kicker could reach it: he takes a swing or two into his net */
  WAY[n].kick=off&&o.down>=3&&o.goal<=42&&!O.S.ret; if(WAY[n].kick){ let ka=66.4; for(const q of [o.line,b,sd>0&&o.line!=null?o.line-10:null]) if(q!=null&&q>ka-3.6&&q<ka+.3) ka=Math.max(60.4,q-.8); KA[n]=ka;   /* in front of whoever holds a stick there, never behind him */
    const u=(o.now+n)%3.1, w=o.live||still()?0:u; net(sd,L,ka+.2,4.95,w>.56&&w<1.15?1-Math.abs(w-.76)/.4:0); add('k',T.kicker,{a:ka},2.85,o.live?LV('hips',o.now):LV('swing',w),o.live?inn:out); }   /* side on to it, at the top end of the bench, the last of it you see from down there; the others leave him that corner */
  if(EV[n].took){ const q=turn(n+301,5.5), w=Math.abs(b-52)>5.5?52:b>=52?45.4:58.4, m=go(n+'g',Math.min(w,top),1.5,2.5); add('g',EV[n].took.w,m,2.95,m.v?LV('walk',o.now):q.h<.62?LV('flaunt',q.t):q.h<.8?LV('hips',q.t):LV('clap',q.t),m.v?walk(m):q.h<.62||q.h>=.8?(sd<0?'downRight':'downLeft'):inn); }
  water(n,sd,add,inn,out); kid(n,sd,add,inn,out);
  /* the guards look at the stand; only a home touchdown turns them round */
  [16,86].forEach((a,i)=>{ const g=go(n+'g'+i,a,1,2), look=O.td&&MD[0].m==='roar'&&!n; add('g'+i,T.guard[i],g,5.45,LV(look?'stand':'behind',o.now+i),look?inn:out); });
  passer(n,sd,add,inn,out); scorer(n,sd,add,inn); getback(n,add,inn); things(sd,L); return L; }
/* ═══ THE QUARTERBACK WHO IS OFF ═══ he comes in from the field, sits down at the near end of the bench and goes through the last drive on a tablet, a man of the staff bent over it with him. After an interception he sits by himself with a towel over his head, and they leave him room */
const SEAT=34.3; function passer(n,sd,add,inn,out){ const o=O, E=EV[n]; if(o.off===n){ LOW[n]=0; return; } const T=team(n), low=!!E.pick, w0=bare(n,0), w=cold()?PP().also(w0,{coat:1}):w0, t=o.now-(E.q0==null?-99:E.q0), W0=3.9, md=MD[n], glad=md.m==='roar'&&o.now-md.t<3.2&&!low; LOW[n]=low?41.6:38.4;
  if(t<W0&&!still()){ const k=t/W0; add('q',w,{a:45-(45-SEAT)*k,v:-1},.9+3.4*Math.min(1,k*1.15),LV(low?'trudge':'walk',t),'down'); }
  else add('q',w,{a:SEAT,v:0},glad?3.9:4.3,low?LV(t<W0+1.3?'sit':'towel',o.now):LV(glad?'clap':turn(n+211,9).h<.76||t<W0+7?'tablet':'sit',glad?o.now-md.t:o.now),low?(sd<0?'downRight':'downLeft'):inn);
  if(low) return; const u=t-W0+1.6; if(u<0) return; const k=still()?1:Math.min(1,u/2.4), tab=turn(n+211,9).h<.76||t<W0+7; add('u',T.tab,{a:41-(41-SEAT)*k,v:k<1?-1:0},2.6+.12*k,k<1?LV('walk',o.now):glad?LV('clap',o.now-md.t+.2):LV(tab?'show':'fold',o.now),k<1?'down':tab||glad?out:inn); }
/* ═══ THE MAN WHO JUST SCORED ═══ down the row with his helmet in his hand: whoever he passes slaps the other one, the ones he is coming to clap. Then a drink. He only walks while somebody can see him, so he is not done before you have looked */
function scorer(n,sd,add,inn){ const o=O, h=EV[n].hero; HERO[n]=null; if(!h||(o.off===n&&!CUT)) return; const [x]=o.toS(o.FC+sd*(o.SIDE+3),0); if(x>8&&x<o.W-8) h.c+=o.dt; const v=VH, T=(A0-A1)/v;
  if(h.c<T&&!still()){ const a=A0-v*h.c; HERO[n]={a,d:2.75}; add('h',h.w,{a,v:-1},2.75,LV(n?'rowL':'row',h.c),'down'); return; }
  const u=h.c-T; if(u<30) add('h',h.w,{a:A1,v:0},2.9,LV(u<.8?'stand':u<4.6?'drink':'hips',o.now),inn); }
/* ═══ THE GET-BACK MAN ═══ his one job is to keep them behind the line: on the big downs he has the keenest of them by the back of the shirt */
const KEEN=[6,6]; function getback(n,add,inn){ const o=O, k=WAY[n].k, on=k==='line'&&!!ROW[n][6]; if(!on) KEEN[n]=6; else if(!WAY[n].got){ let best=9e9; for(const i of [1,3,6,8,11]){ const a=ROW[n][i].a, c=Math.min(Math.abs(a+1.2-o.ball),Math.abs(a+1.2-(o.line==null?-99:o.line))), q=(c<3.4?40:0)+Math.abs(a-o.ball-5); if(q<best){ best=q; KEEN[n]=i; } } } WAY[n].got=on; const r=ROW[n][KEEN[n]], m=go(n+'x',on?r.a:n?54:46,on?.12:1.2,on?4.6:2.4); m.d=(m.d==null?3.95:m.d)+cl((on?r.d+1.02:3.95)-(m.d==null?3.95:m.d),-3.4*o.dt,3.4*o.dt);
  const there=on&&!m.v&&Math.abs(m.d-r.d-1.02)<.3; r&&(r.held=there); add('x',team(n).gb,m,m.d,there?LV('grab',o.now):m.v?LV('walk',o.now):staff(n,3,m),m.v?(m.v>0?'up':'down'):inn); }
/* ═══ THE ROW ═══ thirteen men a side. v6-crowd.js says where each would stand; this says where he is now: each has his own moment to start, his own pace, and goes back when a runner comes his way */
/* ═══ WATER ═══ a timeout, or eight plays without a rest: the one with the bottles runs out to the nearest man of his own, gives him a drink and is back behind the line. If the ball is snapped before that he runs for it; nobody waits for him */
const ERR=[null,null], WAT=[{},{}], KIDS=[null,null], KID=[{},{}];
function water(n,sd,add,inn,out){ const o=O, S=o.S, T=team(n), w=WAT[n], b=o.ball, home=cl(b-1.7,33.4,HI1(n)), E=ERR[n], x0=o.FC+sd*o.SIDE, dt=o.dt; if(w.a==null||o.fresh){ w.a=home; w.d=4.4; w.st=0; }
  if(E&&!w.st&&o.now>=E.at){ ERR[n]=null; const me=o.off===n?'o':'d', p=o.off===mineN()&&!o.live&&!S.kick&&!S.ret&&!still()&&(S.P||[]).filter(q=>q.side===me&&Math.abs(x0-(q.x0!=null&&S.phase==='regroup'?q.x0:q.x))<21).sort((p,q)=>Math.abs(x0-p.x)-Math.abs(x0-q.x))[0]; if(p&&Math.abs(b-w.a)<18){ w.st=1; w.p=p; w.t0=o.now; w.a=cl(w.a,33,67); } }
  if(E&&o.now>E.at+4) ERR[n]=null;
  let ta=home, td=4.4, sp=2.8, hold=false; if(w.st&&o.live) w.st=3; w.k=w.st&&o.live?Math.max(0,(w.k==null?1:w.k)-dt/.4):1; if(!w.k){ w.st=0; w.a=home; w.d=4.4; w.k=1; }
  if(w.st===1&&(o.now-w.t0>5||!(S.P||[]).includes(w.p))) w.st=3; if(w.st===1||w.st===2){ const p=w.p; ta=o.yd+p.y-.25; td=-(Math.abs(x0-p.x)-1.05); sp=9.2; if(w.st===1&&Math.hypot(ta-w.a,td-w.d)<.35){ w.st=2; w.t=o.now; } if(w.st===2){ hold=true; if(o.now-w.t>1.5) w.st=3; } }
  if(w.st===3){ sp=o.live?12:9; if(w.d>1.2) w.st=0; }
  const da=ta-w.a, dd=td-w.d, D=Math.hypot(da,dd), k=w.st===2?0:D<.05?0:Math.min(1,sp*dt/D); if(D>(w.st?0:1.4)) w.mv=true; if(D<.1) w.mv=false; const mv=w.mv&&!hold; if(mv){ w.a+=da*k; w.d+=dd*k; }
  add(w.st?'w1':'w0',T.water,{a:w.a,v:0,al:w.k},w.d,hold?LV('pour',o.now-w.t):mv?LV(w.st?'run':'walk',o.now):LV('hips',o.now),hold?inn:!mv?inn:Math.abs(dd)>Math.abs(da)*.8?(dd<0?inn:out):da>0?'up':'down'); }
const HI1=n=>WAY[n].kick?KA[n]-4:66.4;
/* ═══ THE BALL KID ═══ down on one knee by the line with the next ball. When one has gone away near his side he runs the new one to the official, and back */
function kid(n,sd,add,inn,out){ const o=O, T=team(n), k=KID[n], g=KIDS[n], home=cl(o.ball+8.6,6,97), j=AT.get(n+'j'); if(k.a==null||o.fresh){ k.a=home; k.d=1.2; k.st=0; k.mv=false; } if(g){ KIDS[n]=null; if(!still()&&!o.live){ k.st=1; k.at=g.at; } }
  let ta=home, td=1.2, sp=k.d<.9?6.4:4.6; const at=(j?j.a:o.ball)+.2; if(k.st===1&&o.now>=k.at){ ta=at; td=-1.6; sp=7.2; if(Math.abs(ta-k.a)<.2&&k.d<-1.4&&(!j||!j.v)){ k.st=2; k.t=o.now; } if(o.now>k.at+5) k.st=0; } if(k.st===2&&o.now-k.t>.85) k.st=0; if(o.live&&k.st) k.st=0;
  /* on the field side of the official, face to face with him */
  const go1=k.st===1&&o.now>=k.at, da=ta-k.a, dd=td-k.d, D=Math.hypot(da,dd); if(D>1.6||go1) k.mv=true; if(D<.06) k.mv=false; const mv=k.st!==2&&k.mv&&D>.06; if(mv){ const q=Math.min(1,sp*o.dt/D); k.a+=da*q; k.d+=dd*q; }
  add(k.d<1?'o1':'o0',go1?T.kidB:T.kid,{a:k.a,v:0},k.d,k.st===2?LV('give',o.now-k.t):mv?LV('run',o.now):LV('crouch',o.now),k.st===2?out:mv?(Math.abs(dd)>Math.abs(da)?(dd<0?inn:out):da>0?'up':'down'):inn); }
function spot(n,i,a,d){ const o=O, W=WAY[n], h=H(i,n,23), sd=n?1:-1, m=ROW[n][i]||(ROW[n][i]={a,d,v:0,ph:0,f:'down',t:-9,k:'std',at:0}), gap=o.now-m.t, was=m.v; m.t=o.now; let sp=2.4+h*.9;
  if(m.k!==W.k){ if(!m.at) m.at=o.now+(W.k==='std'?.3+h*1.5:h*.42); if(o.now>=m.at){ m.k=W.k; m.at=0; } } else m.at=0;
  if(LOW[n]||W.kick){ const lo=LOW[n]||32.3, hi=W.kick?KA[n]-3.2:67.6; a=lo+(a-32.3)*(hi-lo)/35.3; }
  if(m.k==='run'){ const c=o.carrier, ry=o.yd+(c?c.y:0); a=Math.max(a,Math.min(86+(i%5)*1.2,ry-1.5+(a-50)*.42)); d=2.8+((i*2)%3)*.62; sp=6+h*1.7; }
  else if(m.k==='line'){ d=i===KEEN[n]?2.35:2.95+((i*2)%3)*.38+h*.25; sp=3.3+h; }
  if(EV[n].took&&m.k==='std'&&AT.get(n+'g')&&Math.abs(m.a-AT.get(n+'g').a-.6)<1.9) d=Math.max(d,4.4);
  const q=HERO[n], near=q?m.a-q.a:99; if(near<1.5&&near>-5) d=q.d+1.62;   /* he is coming by: up to where he can reach them */
  if(gap>.6||gap<0||o.fresh||still()){ m.a=a; m.d=d; m.v=0; m.mv=false; }
  else { const da=a-m.a, dd=d-m.d, D=Math.hypot(da,dd), st=Math.min(D,sp*gap); if(D>.32) m.mv=true; if(m.mv&&D>0){ m.a+=da/D*st; m.d+=dd/D*st; m.ph+=st; m.v=sp; m.f=Math.abs(da)>Math.abs(dd)*.8?(da>0?'up':'down'):(dd<0)===(sd<0)?'right':'left'; if(D-st<.04){ m.mv=false; m.v=0; } } else m.v=0; }
  return [m.a,Math.min(4.85,m.d+shy('r'+i+'_'+n,sd,m.a)*1.5)]; }
/* the ones with their helmets on, in the players' own drawings: [state, frame, facing], or null for the way v6-crowd.js has him */
function stand(n,i,up){ if(!O) return null; const m=ROW[n][i], now=O.now, inn=n?'left':'right', h=H(i,n,29), br=()=>[0,1,2,1][Math.floor(now/(.9+h*.3)+h*4)%4]; if(!m) return null;
  if(m.v){ const L=typeof GAIT!=='undefined'&&GAIT.L||{walk:1.6,jog:3.2}; if(m.v>4.8) return ['run',(m.ph*1.5)%8,m.f]; const g=m.v>2.9?'jog':'walk', u=m.ph/L[g]; return [g,Math.min(7,Math.floor((u-Math.floor(u))*8)),m.f]; }
  const q=HERO[n], near=q?m.a-q.a:99; if(near<1.1&&near>-1.1) return ['highFive',1,inn]; if(up) return null;
  const ball=O.yd+(O.live&&O.carrier?O.carrier.y:0), look=(ball>m.a?'up':'down')+(n?'Left':'Right');
  const k=mind(n,H(i,n,51)); if(m.k==='line'||k==='near') return [h<.34?'stKnees':h<.6?'stHips':'stDeep',br(),h<.5?look:inn];
  const w=turn(n*53+i*7,10.5), a=w.h; if(k==='lost') return a<.7?['pFold',br()?24:16,'down']:['stRest',br(),a<.85?'down':look]; if(k==='easy') return [a<.55?'stRest':'stHips',br(),a<.3||a>.8?'down':look];
  return a<.3?null:[a<.56?'stHips':a<.68?'stKnees':'stRest',br(),H(i,Math.floor(now/10.5+h),31)<.3?'down':look]; }
/* the two of them, and since when their arms are up */
const JD=[null,null], JD0=[0,0]; const JUDGE=n=>JD[n]||(JD[n]=(()=>{ const C=PP(), w=C.who('ref',{p:'#ffffff',q:'#15171a'},n?17:12), f=[n?'left':'right']; C.need(w,'behind',f,1); C.need(w,'run',['up'],2); C.need(w,'behind',f); C.need(w,'hips',f); C.need(w,'run',['up','down']); C.need(w,'walk',['up','down']); C.need(w,'td',['down']); return w; })()), JT=(n,on)=>{ if(!on) return JD0[n]=0; return JD0[n]||(JD0[n]=O.now); };
/* the men on the bench leave the coaches some room: how much further back the one at yard a stands */
const room=(n,a)=>{ let k=0; for(const w of ['c','a','b']){ const m=AT.get(n+w); if(m) k=Math.max(k,1-Math.abs(m.a-a)/2.6); } return k>0?1.5*k:0; };
/* ── what stands about ── small things on the grass by the bench, on the players' pixel: the drinks on their table, the blue tent, and a heater when it's cold */
const ART={cool:['..WWWWW..WWWWW..','.WWWWWWWWWWWWWW.','.oOOOOO..oOOOOO.','.oOOOOO..oOOOOO.','.oWWWWO..oWWWWO.','.oOOOOO..oOOOOO.','.oOOOOO..oOOOOO.','TTTTTTTTTTTTTTTT','tttttttttttttttt','.t............t.','.t............t.','.t............t.'],
  tent:['........BB........','.......bBBL.......','......bbBBLL......','.....bbbBBLLL.....','....bbbbBBLLLL....','...bbbbbBBLLLLL...','..bbbbbbBBLLLLLL..','.bbbbbbbBBLLLLLLL.','.bbbbbbDBBDLLLLLL.','.bbbbbDDBBDDLLLLL.','.bbbbbDDBBDDLLLLL.','.bbbbDDDBBDDDLLLL.','.bbbbDDDBBDDDLLLL.'],
  heat:['.sSSSSs.','.sRRRRs.','.sRYYRs.','.sRYYRs.','.sRRRRs.','.sSSSSs.','...ss...','...ss...','...ss...','..ssss..','.ssssss.']}, INK={W:'#f3f5f4',o:'#c4560c',O:'#ff8a24',T:'#d9dee4',t:'#7f8790',B:'#1d4f9a',b:'#2a66bd',L:'#3f83de',D:'#12264a',s:'#3b4148',S:'#59616b',R:'#e0531c',Y:'#ffd35a'}, PIC={};
const thing=k=>{ if(PIC[k]) return PIC[k]; const R=ART[k], w=R[0].length+2, h=R.length+2, c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'), at=(i,j)=>{ const r=R[j-1], q=r&&r[i-1]; return q&&q!=='.'?q:null; }; for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const q=at(i,j); if(q||at(i-1,j)||at(i+1,j)||at(i,j-1)||at(i,j+1)){ x.fillStyle=q?INK[q]:'#140e12'; x.fillRect(i,j,1,1); } } return PIC[k]={c,w,h}; };
/* the kicker's net: a frame as tall as he is, the netting pushed out by the ball */
function net(sd,L,a,d,hit){ const o=O, s=o.SC, [x,y]=o.toS(o.FC+sd*(o.SIDE+d),a-o.yd); if(y<-4||y>o.H+40*s||x<-14*s||x>o.W+14*s) return; L.push([y,()=>{ const c=o.ctx, R=(i,j,w,h,k)=>{ c.fillStyle=k; c.fillRect(Math.round(x+i*s),Math.round(y+j*s),Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s))); }; R(-8,-1,16,2,'rgba(0,0,0,.35)');
    for(let j=-26;j<-3;j+=3) for(let i=-6;i<7;i+=3){ const b=hit?Math.max(0,1-Math.hypot(i,(j+13)*.8)/9)*hit*2.5:0; R(i,j-b,1,1,'rgba(236,240,243,.8)'); R(i+1.5,j+1.5-b,1,1,'rgba(236,240,243,.45)'); } R(-8,-29,2,29,'#c9ced5'); R(6,-29,2,29,'#8d959f'); R(-8,-30,16,2,'#e6eaef'); }]); }
function things(sd,L){ const o=O, s=o.SC, set=(k,a,d)=>{ const [x,y]=o.toS(o.FC+sd*(o.SIDE+d),a-o.yd), p=thing(k); if(y<-4||y>o.H+p.h*s||x<-p.w*s||x>o.W+p.w*s) return; L.push([y,()=>{ const c=o.ctx; c.save(); c.imageSmoothingEnabled=false; c.fillStyle='rgba(0,0,0,.35)'; c.fillRect(Math.round(x-p.w*s/2),Math.round(y-s),Math.round(p.w*s),Math.round(2*s)); c.drawImage(p.c,Math.round(x-p.w*s/2),Math.round(y-p.h*s),Math.round(p.w*s),Math.round(p.h*s)); c.restore(); }]); };
  set('cool',sd<0?37.2:63.2,4.7); set('tent',sd<0?22.5:77.5,4.5); if(cold()){ set('heat',46.7,3.3); set('heat',55.1,3.3);   /* in the gaps of the bench, not on somebody's feet */ } }
/* ── the men on the bench ── five of the thirteen have their helmets off: drawn here instead of in their helmets. Tells v6-crowd.js whether it did */
const BP0=['hips','sit','fold','sitBack','stand'], BP=BP0;
/* yards from the line for the ones who sit: on the bench itself */
const seat=(n,i)=>i%5===1||i%5===3?/^sit/.test(BP[((i%5===1?0:1)+2*(i/5|0))%5])&&MD[n].m!=='roar'&&WAY[n].k==='std'&&!HERO[n]?4.75:null:null;
const day0=()=>O&&O.day||{}, icy=()=>!!day0().snow, cold0=()=>!!(day0().cold||(day0().snow||day0().rain)&&O.S&&O.S.home&&O.S.home.cold), cold=()=>icy()||cold0(), /* cold0: a day that began cold and dry, also after its snow or its rain has come: the coats and the heaters stay */ BPC=['stamp','sit','blow','sitBack','fold','stamp','hips','blow'];
/* breath on a cold day: a little cloud that grows and thins, each man's own time */
function breath(x,y,k,face){ if(!cold()||still()||!icy()&&(O.live||day0().rain)) return; const s=O.SC, h=H(k,3,41), u=((O.now/(2.7+h)+h*7)%1)/.42; if(u>=1) return; const d=/ight/.test(face)?1:/eft/.test(face)?-1:.35, c=O.ctx, a=(.62*(1-u)*Math.min(1,u*6)).toFixed(2); c.fillStyle='rgba(240,246,252,'+a+')'; [[4.6,0,1.5],[6.4,-1.1,2.1],[8,-.3,1.4]].forEach(([dx,dy,r])=>{ const q=r*(.7+u*.8)*s, X=x+d*(dx+u*5)*s, Y=y+(-31.5+dy-u*3.4)*s; c.fillRect(Math.round(X-q/2),Math.round(Y-q/2),Math.max(1,Math.round(q)),Math.max(1,Math.round(q))); }); }
/* the bench is heated on such a night, and the two heaters are on: a little warmth on the grass and on whoever sits there. Laid on after the night (v6-crowd.js) */
function warm(ctx){ if(!O||!icy()||O.ctx!==ctx) return; const g=typeof GAME!=='undefined'&&GAME.ground, q=g&&g._night?g._night():0; if(q<.05) return; const o=O; ctx.save(); ctx.globalCompositeOperation='lighter';
  for(const sd of [-1,1]){ const [xa,y1]=o.toS(o.FC+sd*(o.SIDE+3.7),33-o.yd), [xb]=o.toS(o.FC+sd*(o.SIDE+5.15),0), [xc,y0]=o.toS(o.FC+sd*(o.SIDE+6),67-o.yd), lo=Math.min(xa,xc), hi=Math.max(xa,xc); if(hi<0||lo>o.W||y1<0||y0>o.H) continue; const G=ctx.createLinearGradient(xa,0,xc,0), m=Math.abs((xb-xa)/(xc-xa)); G.addColorStop(0,'rgba(255,120,40,0)'); G.addColorStop(m,'rgba(255,120,40,'+(.15*q).toFixed(3)+')'); G.addColorStop(1,'rgba(255,120,40,0)'); ctx.fillStyle=G; ctx.fillRect(lo,y0,hi-lo,y1-y0);
    for(const a of [44.6,56.2]){ const [x,y]=o.toS(o.FC+sd*(o.SIDE+3.3),a-o.yd), r=22*o.SC, y2=y-8*o.SC; if(y<-r||y>o.H+r) continue; const R=ctx.createRadialGradient(x,y2,1,x,y2,r); R.addColorStop(0,'rgba(255,130,50,'+(.2*q).toFixed(3)+')'); R.addColorStop(1,'rgba(255,120,40,0)'); ctx.fillStyle=R; ctx.fillRect(x-r,y2-r,2*r,2*r); } }
  ctx.restore(); }
function bench(n,i,x,y,up,hop){ if(!O||i%5!==1&&i%5!==3&&!(icy()&&i%5===0)) return false;   /* (12-30) three more of them only in the snow: a cold dry day paints no more people than a warm one */
   const T=team(n), j=i%5===0?5+i/5:(i%5===1?0:1)+2*(i/5|0), w=T.bench[j<5||i%5===0?j:j%5], BP=cold()?BPC:BP0, md=MD[n].m, t=O.now-MD[n].t; if(!w) return false;
  const m=ROW[n][i], inn=n?'left':'right', dg=n?'downLeft':'downRight', hr=HERO[n], near=hr&&m?m.a-hr.a:99; let p, q, face='down';
  if(m&&m.v){ [p,q]=LV(m.v>4.4?'run':'walk',O.now+i*.31); face=m.f; }
  else if(near<1.15&&near>-1.15){ [p,q]=LV('five',O.now+i*.2); face=inn; } else if(near<0&&near>-7){ [p,q]=LV('clap',O.now+i*.13); face=dg; }
  else if(up){ [p,q]=i===6&&!still()?LV('whirl',t+i*.13):O.td?LV('arms',t+i*.13):LV('clap',t+i*.09); if(i===6) face=dg; }
  else if(md==='sunk'&&t<4&&i%2) [p,q]=LV('head',t);
  else if(m&&m.k==='line'){ [p,q]=LV(m.held?'strain':'crane',O.now+i*.7); face=inn; }
  else { [p,q]=LV(BP[j%BP.length],O.now+i*.7); if(/^sit/.test(p)){ if(m&&m.d<4.4) p='stand'; else face=dg; } }
  if(!/^(sit|run|walk|five)/.test(p)&&typeof RITES!=='undefined'&&RITES.four()){ RITES.fingers(O.ctx,PP().put(O.ctx,w,'four',O.now,x,y,'down',O.SC,0,!w.f4),O.SC); w.f4=1; return true; }   /* (12-24) into the fourth quarter: four fingers up */
  PP().put(O.ctx,w,p,q,x,y,face,O.SC,/^(whirl|run|walk|five)$/.test(p)?0:hop,false); breath(x,y,i+n*20,face); return true; }
/* ── behind the far end line ── front 0: nearer the field than the posts, 1: behind them */
const BEAT=()=>{ let b=.385; try{ const c=typeof SND!=='undefined'&&SND._compose&&O.S.home&&O.S.home.name?SND._compose(O.S.home.name):null; if(c&&c.B) b=c.B; }catch(e){} return .54/(2*b); }; let BK='', BV=.7;
function far(end,back){ if(!O) return; const o=O, C=PP(), s=o.SC, [,yb]=o.toS(0,end); if(yb<-10||yb>o.H+70*s) return; const T=team(0), md=MD[0].m, t=o.now-MD[0].t, L=[], c=o.carrier, by=c?c.y-end:-99;
  const add=(k,w,x,d,[p,q],face)=>{ if((d>1.9)!==!!back) return; const m=AT.get('0e'+k)||{b:0}; AT.set('0e'+k,m); const near=by>-4&&c&&Math.abs(c.x-o.FC-x)<4.5; m.b+=((near?1:0)-m.b)*Math.min(1,o.dt*(near?11:2)); const [X,Y]=o.toS(o.FC+x+(near?Math.sign(x-(c.x-o.FC)||1)*m.b*.8:0),end+d+m.b*.9); if(X<-24*s||X>o.W+24*s||Y<-6||Y>o.H+62*s) return; L.push([Y,()=>C.put(o.ctx,w,p,q,X,Y,face,s,0,false)]); };
  /* the cheerleaders, in time with each other: a jump and the routine for something good, the poms up on the other side's big downs, now and then the routine for its own sake */
  const act=turn(71,17), ch=i=>md==='roar'?(t-i*.07<1.45?LV('jump',Math.max(0,t-i*.07)):LV('cheer',t)):md==='up'?LV('shake',o.now+(i&1)*.12):!o.live&&md==='calm'&&act.h<.55&&act.t<8?LV('cheer',act.t):LV('ready',o.now+i*.3);
  const gone=typeof ENTRY!=='undefined'&&ENTRY.out;   /* the ones who are out there for the entrance */
  const z=typeof RITES!=='undefined'?RITES.lead(o.now):null, inCart=gone&&ENTRY._e().p.club.lead==='cart'; if(z&&!gone) add('c5',T.yell,z.x,z.d,[z.p,z.t],z.face);   /* his push-ups are one of the touchdown shows, counted (v6-rites.js) */
  T.cheer.forEach((w,i)=>gone&&(i<4||i===5&&inCart)||i===5&&z||add('c'+i,w,-23.4+i*2.35,1.1+(i&1)*.65,ch(i),'down'));
  /* the band: horns down and waiting; the drums on the other side's big downs; all of it, on the beat of the song, for something good */
  { const nm=o.S.home&&o.S.home.name||''; if(nm!==BK){ BK=nm; BV=BEAT(); } T.band.forEach((w,i)=>{ const k=w.w.prop, dr=k==='sticks'||k==='bass'; if(!(gone&&i<4)) add('b'+i,w,13.6+i*2.35,1.2+(i&1)*.75,md==='roar'||(md==='up'&&dr)?LV(k,o.now*BV):LV(dr?'stand':'hornRest',o.now+i*.4),'down'); }); }
  /* photographers, once the ball is inside the forty: they come in along the line from the corners and go down on a knee */
  [-7.9,-5.4,6.2,9.0].forEach((x,i)=>{ const here=o.goal<=40||(c&&by>-46), m=AT.get('0x'+i)||{x:Math.sign(x)*27}; AT.set('0x'+i,m); const want=here?x:Math.sign(x)*27, d=want-m.x, st=Math.min(Math.abs(d),(o.fresh||still()?99:3.4*o.dt)); m.x+=Math.sign(d)*st; if(!here&&Math.abs(d)<.1) return; const mv=Math.abs(d)>st+.02; add('p'+i,T.ph[i],m.x,.95+(i%2)*.35,mv?LV('walk',o.now+i):LV((AT.get('0ep'+i)||{b:0}).b>.3?'shoot':'kneel',o.now+i),mv?(d>0?'right':'left'):'down'); });
  [-25.4,25.4].forEach((x,i)=>add('g'+i,T.guard[i],x,3.5,LV('behind',o.now+i),'up'));
  L.sort((a,b)=>a[0]-b[0]).forEach(e=>e[1]()); }
/* while a play is on, everything outside the lines goes a shade darker, so nobody out there is taken for a receiver */
function shade(end){ if(!O||veil<.02) return; const {ctx,W,toS,FC,SIDE}=O; ctx.fillStyle='rgba(7,12,14,'+(.3*veil).toFixed(3)+')'; const x0=toS(FC-SIDE-6,0)[0], x1=toS(FC-SIDE-.6,0)[0], x2=toS(FC+SIDE+.6,0)[0], x3=toS(FC+SIDE+6,0)[0], y1=toS(0,end+.6)[1], y0=toS(0,end+4)[1], H_=O.H;
  if(x1>0) ctx.fillRect(Math.floor(x0),Math.max(0,Math.floor(y0)),Math.ceil(x1-x0),H_); if(x2<W) ctx.fillRect(Math.ceil(x2),Math.max(0,Math.floor(y0)),Math.ceil(x3-x2),H_); if(y1>0) ctx.fillRect(Math.ceil(x1),Math.floor(y0),Math.floor(x2)-Math.ceil(x1),Math.floor(y1)-Math.floor(y0)); }
return {begin,side,line,warm,cut,shot,calm:v=>{ HOLD=!!v; },room,seat,spot,stand,_ev:EV,_bare:bare,_dice:DICE,_way:WAY,_row:ROW,_wat:WAT,shy,bench,people:n=>TM[n],ends,beat:()=>BEAT(),far,shade,_at:AT,_o:()=>O};
})();
