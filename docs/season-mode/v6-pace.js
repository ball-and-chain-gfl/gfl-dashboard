/* ═══ KEEPING UP ═══ (12-25, Bryan: "still seeing massive lag ... it lags the most when it zooms out and you see a lot of the crowd, and ... when the play starts and the ball is in the air";
   12-27: "I see it on almost every play, zooming out, passes in the air, running back to the line after a play")
   An iPhone's browser hands every copy and every line to another program and says at once that it is done, so a script can never see there what drawing cost. Nothing in here, and nothing
   in the stands or on the benches, asks. Everything goes by counting, and by the time between the game's own frames:
     GATE   everybody who makes pictures asks here (the men, their tackles, the people round the field, the rows of the stand, the kick, the end zones, the entrance). While the men run back or walk up, while the view
            moves, in a play, a return, a kick, a celebration and the moment after the whistle nothing is made. With the men set and the view at rest: one piece at a time. Behind the matchup card and on the menu pages: many
     AHEAD  what is made, and in which order: what the coming play needs first
     NET    whatever the cause: it watches the gaps between the frames from the snap until the men are back at the line, and when play after play is slow it draws less, a step at a time, between two plays; and it keeps
            trying to do without
     ?fps=1 in the address (the dashboard's or the game's): a small readout. Without it, nothing of it exists
   No Math.random here, and nothing in here touches how a play turns out. */
const PACE=(()=>{
const D=typeof document!=='undefined'?document:null, LS=(()=>{ try{ return typeof localStorage!=='undefined'?localStorage:null; }catch(e){ return null; } })(), KEY='gfl-season-pace';
/* the bots play in a page without sound, and without a screen anybody looks at: no gate and no steps there, as with the camera's own moves (FEEL.off in the engine) */
const NONE=typeof AudioContext==='undefined'&&typeof webkitAudioContext==='undefined';

/* ═══ GATE ═══ mode: 0 shut, 1 one piece at a time, 2 a menu page, 3 the matchup card is over the field. One turn comes every sixtieth of a second, however many frames a second the screen shows (acc) */
const TURN=16.7, REST=120, AFTER=1500, CELE=6000; let mode=0, acc=0, free=false, asked=false, lent=false, made=false, rest=0, over=0, per=TURN, gaps=[], gn=0, half=0;
const has_=(id,c)=>{ const e=D&&D.getElementById(id); return !!e&&e.classList.contains(c); };
/* has anything moved since the last frame: a man (yards), or the view (a part of its width: at the edge of a phone less than a fifth of a point from one picture to the next is standing still) */
const AT={v:0,x:0,y:0,P:null,L:[]};
function moved(ms,E){ const S=E.S, e=E.eye, v=e?e.v:E.view||0, c=e||S.cam||AT, lim=v*1e-3*Math.max(.5,ms/TURN); let m=Math.abs(v-AT.v)>lim||Math.abs(c.x-AT.x)>lim||Math.abs(c.y-AT.y)>lim; AT.v=v; AT.x=c.x; AT.y=c.y;
  const P=S.P||[], L=AT.L; if(P!==AT.P||L.length!==P.length*2){ AT.P=P; L.length=P.length*2; m=true; } for(let i=0;i<P.length;i++){ const p=P[i], x=p.x||0, y=p.y||0; if(Math.abs(x-L[2*i])+Math.abs(y-L[2*i+1])>.02) m=true; L[2*i]=x; L[2*i+1]=y; } return m; }
function gate(ms,E){ const S=E.S; if(has_('tms','show')) return 3; if(!S.on) return 2; rest=moved(ms,E)||ms>400?0:rest+ms; if(rest<REST||E.held) return 0;
  if(S.kick) return S.kick.held?1:0; if(/^(live|ret|motion|regroup|kick)$/.test(S.phase)) return 0;
  if(S.phase==='done'&&!has_('scr-game','ban')&&over<(S.result&&S.result.kind==='td'?CELE:AFTER)) return 0; return 1; }
/* how often this phone's screen shows a picture: the quicker quarter of the last gaps, taken while the men stand and on the menu pages, never in a play or behind the card, where a late picture is the phone's doing and not the screen's.
   A phone that saves its battery shows thirty a second, evenly, whatever is drawn: there everything goes by 33 thousandths. One that is slow even at rest, but not evenly, or slower than that, has a screen of sixty all the same.
   And where every second one is left out (rhythm), twice as far apart is that same screen with a picture that takes its time, or one of sixty, where nothing is left out by it: neither is news */
function beat(ms){ gaps.push(ms); if(gaps.length>48) gaps.shift(); if(++gn%24) return; const q=gaps.slice().sort((a,b)=>a-b), a=q[q.length>>2], was=per; if(half&&a>per*1.7&&a<per*2.3) return; per=a<=20?Math.max(6,a):a<36&&q[q.length>>1]<a*1.25?a:TURN; if(per>12) half=0; if(per>was*1.3||per<was*.77) other(); }
/* from one picture of the game to the next: with every second one left out (rhythm) twice the screen's */
const step=()=>half?per*2:per;
/* somebody else's piece (a slab of the stand, the paint of an end zone): may it be made in this frame? If not, a turn is left for it soon, every other one at the most */
const grab=()=>{ if(NONE) return true; if(!free){ asked=true; return false; } free=mode===3; made=true; return true; };

/* ═══ AHEAD ═══ what each man is drawn as in a play, counted over sixteen plays of every kind: [state, views, frames], the first needed first */
const n=k=>Array.from({length:k},(_,i)=>i), RUN=n(10), JOG=n(8), A5=['side','qback','qfront','back','front'];
const NEED={
  QB:[[['stance',['back'],[0]],['dropB',['back'],n(6)],['thSet',['qback'],n(17)],['pockB',['back'],n(5)],['pedal',['back'],n(3)],['thRun',['qback'],n(13)],['thCross',['qback'],n(13)]],[['carry',['back','side','qback'],RUN],['jogB',['side'],JOG],['stRest',['back','qfront'],n(2)],['walkB',['back'],n(4)],['thSet',['back'],n(17)],['thSide',['back'],n(17)],['thJump',['back'],n(17)]]],
  RB:[[['stance',['back','qback'],[0]],['run',['qback','side','back'],RUN],['block',['back'],[0]],['jog',['qback','side'],JOG],['carry',['back','qback'],RUN]],[['walk',['qback','side'],JOG],['stRest',['qback'],n(3)],['plant',['back','qback'],[0]],['stSit',['qback','back'],n(4)],['cHigh',['back'],n(4)],['jog',['back'],n(4)],['carry',['side'],RUN]]],
  WR:[[['stance',['qfront','side','qback','back'],[0]],['run',['back','side','qback'],RUN],['jog',['back'],JOG],['plant',['back','qback'],[0]],['cHigh',['back','side'],n(4)],['block',['back'],[0]]],[['jog',['qback','side'],JOG],['run',['qfront'],RUN],['carry',['back','qback'],RUN],['walk',['back','side'],JOG],['stSit',['back','qfront','side'],n(4)],['reach',['side','back'],[10,21,32]],['cHands',['qfront'],n(5)],['cHigh',['qback','qfront'],n(4)]]],
  TE:[[['stance',['side','qback','back'],[0]],['run',['side','back','qback'],RUN],['jog',['back','qback'],n(3)],['plant',['qback','side'],[0]],['cHigh',['side'],n(4)]],[['jog',['side'],JOG],['walk',['side','back'],JOG],['carry',['back','side'],RUN],['stSit',['side','qfront','back'],n(4)],['cHands',['side'],n(9)]]],
  OL:[[['stance3',['back'],[0]],['block',['back','qback','side','front','qfront'],[0]],['pedal',['back'],n(6)]],[['jog',['qback','side'],JOG],['run',['back','side'],RUN],['walk',['back','side'],JOG],['stance',['qfront'],[0]],['stKnees',['front'],n(2)],['walk',['front'],JOG]]],
  DF:[[['stance',['front','qfront'],[0]],['stance3',['front'],[0]],['block',['front','qfront'],n(2)],['pedal',['front'],n(6)],['run',A5,RUN],['stZone',['front','qfront','side'],n(4)],['block',['side','back'],[0]]],[['jog',A5,JOG],['walk',A5,JOG],['pedal',['side'],n(6)],['leap',['side','qback'],n(4)],['stZone',['back','qback'],n(4)],['plant',['back','side','qback'],[0]]]]};
/* how he stands as they line up, breathing: the first picture of them on the field, so made before all else (a linebacker's is not a corner's, so by position) */
const START={QB:[['stQB',['back'],n(3)]],RB:[['stRB',['back'],n(3)]],WR:[['stWR',['back'],n(3)],['stWL',['back'],n(3)]],TE:[['stance3',['back'],[0]]],OL:[['stance3',['back'],[0]],['stTL',['back'],n(3)],['stTR',['back'],n(3)]],
  DL:[['stance3',['front'],[0]],['stER',['front'],n(3)],['stEL',['front'],n(3)]],LB:[['stLB',['front'],n(3)]],CB:[['stCB',['front'],n(3)],['stDeep',['front'],n(3)]],S:[['stDeep',['front'],n(3)]]};
/* the way back to the line after a play, down the field: everybody who came up it */
const BACK=[['run',['qfront','front'],RUN],['jog',['qfront','front'],JOG],['walk',['qfront','front'],JOG]];
/* and the men on the bench as the camera first finds them: seven skins, both clubs */
const SIT=[['stance',['front','qfront'],[0]],['stRest',['qback','front'],n(3)],['stHips',['front'],n(3)],['stHips',['qback'],[1,2]],['stKnees',['front'],n(3)]];
const roleOf=p=>NEED[p.pos]?p.pos:'DF';
let WANT=[], WI=0, MUST=0, SIG='';
const had=(v,s,i)=>typeof paintedHas!=='function'||paintedHas(v,s,i);
/* who: [[role, kit, skin, position], ...]. Asked again only when one of them changes (another lineup, mud on somebody, the other side's film) */
function plan(who,kits){ const seen=new Set(), once=f=>who.filter(w=>{ const k=f(w); return !seen.has(k)&&seen.add(k); }), men=once(w=>w.slice(0,3).join()), pos=once(w=>'at '+[w[3],w[1],w[2]].join()); WANT=[]; WI=0;
  const put=(L,k,si)=>{ for(const [st,vs,fs] of L) for(const v of vs) for(const f of fs) WANT.push([k,v,st,f,si]); };
  for(const [,k,si,p] of pos) if(START[p]) put(START[p],k,si); for(let r=0;r<2;r++){ for(const [role,k,si] of men) put(NEED[role][r],k,si); if(!r) MUST=WANT.length; } for(const [role,k,si] of men) if(role!=='DF') put(BACK,k,si); for(let si=0;si<7;si++) for(const k of kits) put(SIT,k,si); }
function lineup(E){ const S=E.S; if(typeof KIT==='undefined'||typeof SPR==='undefined') return; const P=S.P&&S.P.length?S.P:null; let sig=''; if(P) for(const p of P) sig+=p.pos+E.kitOf(p)+(p.si|0); else for(let i=0;i<5;i++) sig+=skin(E.who(i));
  if(KIT.o!==K0||KIT.d!==K1){ LI=0; const h=''+bare('o')+bare('d'); if(h!==HB){ HB=h; NI=FI=0; } } if(sig!==SIG||KIT.o!==K0||KIT.d!==K1){ SIG=sig; K0=KIT.o; K1=KIT.d; plan(P?P.map(p=>[roleOf(p),E.kitOf(p),p.si|0,p.pos]):[...['QB','RB','WR','WR','TE'].map((r,i)=>[r,'o',skin(E.who(i)),r]),['OL','o',0,'OL'],...['DL','LB','CB','S'].map(p=>['DF','d',0,p])],['o','d']); } }
/* the next picture of the men who are there, up to place n of their list. 0 none left, 1 only coloured, 2 drawn as well */
function paint(n){ while(WI<n){ const [k,v,st,f,si]=WANT[WI++]; if(!KIT[k]||SPR.has(k+v+st+f+':null:'+si)) continue; const q=had(v,st,f)?1:2; sprite(k,v,st,f,null,si); return q; } return 0; }
/* ALL THE DRAWINGS, the ones most plays show first: counted over 480 plays of every kind. With the first 600 of them made a play finds all but a hundred of its 460 there, with 1500 all but forty.
   name.views: s from the side, b the back, f the front, u and d turned halfway up and down the field. #scene.man.views of the old scenes; *what a man on the line does.ways (eighths, 0 to the right, 6 up the field);
   !tackle.ways: everybody in it, and how they get up. A tackle is one in twenty of its kind, but it is where a late picture shows most: it counts two and a half times */
const NEAR='stance3.fb run.s stDeep.f stance.u jog.s block.f stance.s *set.6 run.ud pedal.f jog.u *push.6 stZone.f stWR.b stWL.b run.b jog.b stance.d stER.f stRB.b *push.2 stEL.f walk.s *give.6 run.f *hands.6 stTL.b stTR.b pedal.b jog.d dropB.b walk.u jog.f stLB.f stSit.b stRest.b *anchor.6 carry.b *hands.2 walk.f stRest.u *push.1 stCB.f walk.d stQB.b pockB.b *push.3 plant.u walk.b *anchor.2 stance.fb *swim.2 pedal.s stHips.u plant.b stRest.f *give.5 stHips.b stRest.d *push.5 stZone.d *give.7 *push.7 stRest.s #swat.A.f #swat.B.b *hands.1 thSet.u *hands.7 block.d *hands.35 plant.s stHips.fd stZone.s stKnees.bu *give.2 stHips.s stZone.u carry.u stKnees.f cHigh.b stQB.u stZone.b stKnees.s *anchor.31 stQBu.b *swim.1 stSit.s #contest.A.u carry.s #contest.B.ub #contest.A.b stKnees.d *anchor.57 plant.d block.b stSit.d',
  FAR='*give.3 *swim.3 *give.1 thSet.b stSit.u *hands.4 !fwd.7 !ankle.2 *hands.0 cOverS.b leap.b thCross.u leap.u !fwd.6 !drag.6 thRun.u walkB.b block.s #tackle.A.b #tackle.B.b *anchor.0 *cake.21 jogB.b !gang.6 block.u cOverS.u *anchor.4 !ankle.7 lHips.d !ankle.0 !side.6 kneel.s kick.u jogB.s dropB.s !ankle.6 *push.4 leap.f jogB.u helpUp.s !ankle.1 !sideL.5 *give.4 carry.df cHigh.u dive.f *give.0 lKnee.s celebrate.f reach.b leap.s tShow.f fallF.f pFlex.f pockB.f *push.0 #swat.A.b #swat.B.f !sideL.6 !side.5 walkB.u stSit.f leap.d *set.7 #shoe.A.s #shoe.B.s !gangL.6 cHighB.b *set.5 pKneel.f pFold.f throw.b getupS.b #contest.B.d #boxout.A.b #boxout.B.bu #boxout.A.u down.b #tackle.A.s #tackle.B.s aProud.f !truckThru.5 #contest.A.d #contest.B.f #contest.A.f down.f cHigh.s *swim.54 getupS.u down.s reach.f mUp.b aProud.s *swim.06 getup.b dive.s !gangL.5 !fwd.2 !sideL.4 !truckStop.7 !front.1 !boom.6 !side.7 jogB.f cOverS.s #rip.A.u #rip.B.ub #rip.A.b';
const VW={s:'side',b:'back',f:'front',u:'qback',d:'qfront'}, sideOf=(n,d)=>n==='swim'||n==='cake'||d>0&&d<4?'d':'o';
/* a helmet without a stripe is another drawing: they are made for the helmets of the two sides (bare). HB: which these were */
const bare=k=>typeof KIT!=='undefined'&&KIT[k]&&KIT[k].plain?1:0; let HB='';
/* a list of steps: each makes one picture and says what it was (as paint). The list is written as it is needed, a name at a time (more): written at once it held up the first picture of the menu. more: 0 the end, 1 a name, 2 a tackle, whose bodies are worked out here and are a piece by themselves */
function steps(T){ const L=[], Q=T.split(' '), X=typeof window!=='undefined'&&window.PAINTX&&PAINTX.make, M=typeof window!=='undefined'&&window.MOVES&&MOVES.make?MOVES:null, both=f=>{ L.push(()=>f(bare('o'))?2:0,()=>bare('d')!==bare('o')&&f(bare('d'))?2:0); };
  L.more=()=>{ const w=Q.shift(); if(!w) return 0; const q=w.split('.'), n=q[0], ways=q[q.length-1]; for(const v of ways){
    if(n[0]==='*'){ const V=M&&M.ONE[n.slice(1)]; if(V) for(let i=0,N=M.frames(V);i<N;i++) L.push(()=>M.make(V,'B',i,{d8:+v,fl:0})); }
    else if(n[0]==='!'){ const V=M&&M.VAR[n.slice(1)], E={d8:+v,fl:0}; if(!V) continue; for(let i=0,N=M.frames(V);i<N;i++) for(const r of M.roles(V)) L.push(()=>M.make(V,r,i,E)); let U=null; for(let i=0;i<12;i++) for(const j of [0,1]) L.push(()=>{ U=U||M.ups(V,E); const u=U[j]; return u&&i<M.frames(u.C)?M.make(u.C,'B',i,u.E):0; }); }
    else if(!X) continue; else if(n[0]==='#'){ const k=n.slice(1); for(let i=0,N=X.track(k,q[1]);i<N;i++) both(b=>X.scene(k,q[1],i,VW[v],b)); }
    else for(let i=0,N=X.frames(n);i<N;i++) both(b=>X.man(VW[v],n,i,b)); } return n[0]==='!'||n[0]==='*'?2:1; }; return L; }
let LN=null, LF=null, NI=0, FI=0, LL=null, LI=0, walk=null, told=null;
const run=(L,i,put)=>{ let q=0, n=0; while(!q&&n++<400){ if(i<L.length){ q=L[i++](); continue; } const m=L.more(); if(!m) break; if(m===2) q=1; } put(i); return q; };
const near=()=>{ if(!LN) LN=steps(NEAR); return run(LN,NI,i=>{ NI=i; }); }, far=()=>{ if(!LF) LF=steps(FAR); return run(LF,FI,i=>{ FI=i; }); }, long=()=>typeof window!=='undefined'&&window.PAINTX&&PAINTX.make&&PAINTX.make.next()?2:0;
/* the men on the line in this game's colours: every play has ten of them locked up, each in his own place of it */
function lines(){ const M=typeof window!=='undefined'&&window.MOVES&&MOVES.make?MOVES:null; if(!M) return 0; if(!LL){ LL=[]; const Q=NEAR.split(' ').filter(w=>w[0]==='*'); LL.more=()=>{ const w=Q.shift(); if(!w) return 0; const [n,ways]=w.slice(1).split('.'), V=M.ONE[n]; for(const v of ways) for(let i=0,N=M.frames(V);i<N;i++) LL.push(()=>M.make(V,'B',i,{d8:+v,fl:0},sideOf(n,+v),0)); return 2; }; } return run(LL,LI,i=>{ LI=i; }); }
/* everybody round the field, and the rows of the stand */
const folk=()=>{ if(typeof CAST==='undefined'||!CAST.next) return 0; if(told!==CAST&&typeof PAINTX!=='undefined'&&PAINTX.people){ told=CAST; PAINTX.people(); } return CAST.next()?1:0; }, strips=n=>typeof CROWD!=='undefined'&&CROWD.work?CROWD.work(n/.6)|0:0, empty=()=>typeof CROWD!=='undefined'&&CROWD.need?CROWD.need():0;
/* one piece for a play: the ones who are on the field now, a bench man who waits for his, then the drawings in their order */
const one=E=>paint(MUST)||(E.bench&&E.bench()?1:0)||lines()||near()||paint(WANT.length)||far()||long();
let turn=0, dose=2, calm=0, much=4, open=0; function piece(E){ const q=empty(); if(q>1&&strips(1)||E.kick&&E.kick()) return 1; turn=turn+1&7; if(q&&(turn&1||WI>=MUST)&&strips(1)) return 1;   /* the rest of what a crowd can do: every other turn, and every one once the men have what the play needs */ if(turn===3&&folk()||turn===7&&(strips(1)||folk())) return 1; return one(E)||folk()||strips(1); }
/* E: what the engine hands over (S, film, kitOf, who, sharp, held, view, eye, kick, bench). n: the turns of this frame: one, and two where the screen shows thirty a second (there is twice the time) */
function make(ms,E){ const late=made&&ms>step()*1.5, most=per>24?2:1; let n=0; made=free=false; mode=gate(ms,E); acc+=Math.min(ms,20*most); if(!mode){ if(acc>=14&&empty()===3){ acc-=TURN; strips(1); } acc=Math.max(0,Math.min(acc,TURN)); asked=lent=false; return; }   /* a stand without anybody in it is the one thing that does not wait */ while(acc>=14&&n<most){ acc=Math.max(0,acc-TURN); n++; } if(!n) return;
  if(mode===2){ if(++open<40) return; dose=late?dose>1?1:0:dose||1; if(late) calm=0; else if(++calm>90) dose=2; for(n*=dose;n--;) made=!!(near()||far()||long())||made; return; }   /* two a turn, on a slow phone one, or one every other turn: the page is being read. open: and it shows itself first */
  lineup(E); if(mode===3){ free=made=true; much=ms>step()*1.3?Math.max(1,much*.75):Math.min(6,much+.1); for(let b=much*n,k=0,none=0;b>0&&none<4;k++){ const w=!none&&empty()>1?0:k&3, q=w===0?strips(1):w===2?folk():walk&&walk()?1:one(E); if(q){ none=0; b-=w===0?.5:w===2?.8:q>1?1.2:.2; } else none++; } return; }   /* first a stand with this game's people in it, if only sitting; then fans, men, people round the field, men: so many a turn (much: in drawings; a row of fans is less than half of one, a colouring a fifth), more as long as the card runs smoothly, fewer when it does not */
  if(late) return;   /* the piece before held the picture up: this turn is the phone's own */
  let lend=false; for(;n--;){ if(asked&&!lent){ lent=lend=true; continue; } lent=asked=false; if(piece(E)) made=true; } free=lend||!made; }
let K0=null, K1=null; const skin=w=>{ const s=w&&(w.sk!=null?w.sk:((typeof POOL!=='undefined'&&POOL&&POOL.find(x=>x.id===w.id))||{}).sk); return s==null?0:s; };

/* ═══ NET ═══ the steps: 1 the crowd and the benches stand still, 2 no confetti, no lights and nothing carried about, 3 the picture at 1.5 points a point, 4 at 1.25.
   (12-27) A phone is slow for a second now and then whatever is drawn: another app, a message coming in, a warm battery. One such second once took the life out of the crowd for good. So:
     half a second is slow when its pictures come half as far apart again as this screen shows them, and never when they are closer than 24 thousandths;
     a step is asked for when that was so for two and a half seconds in all, in at least two of the last four plays;
     steps go on and off between two plays, never in one;
     a step is on trial for a play or two: if it brought nothing it comes off and the next one is tried; after three such all of them at once, and if that brings nothing either it is not the drawing, and the full picture stays;
     and after a dozen good seconds the last one comes off again, in the same game. If the lag is back within three plays the phone needs it: on it goes, for twice as long before the next try. A smooth game takes a little of that back */
const LONG=24, BIN=480, LAG=2500, SOME=300, PLAYS=4, WELL=12e3, SURE=3e3, STEPS=4;
let on=0, bad=0, falls=[0,0,0,0], trial=null, gone=null, last=[], ring=[], sum=0, pm=0, pn=0, ps=0, good=0, again=false, smooth=0, rough=0, home=null, E0=null, set=0, READ=false, wasPh='';
const bit=k=>1<<(k-1), has=k=>!!(on&bit(k)), top=q=>{ let k=0; for(let i=1;i<=STEPS;i++) if(q&bit(i)) k=i; return k; };
/* the middle of the gaps: a single hitch, or two, says nothing about a phone */
const mid=L=>{ const q=L.slice().sort((a,b)=>a-b), m=Math.max(1,q.length-Math.ceil(q.length*.15)); let t=0; for(let i=0;i<m;i++) t+=q[i]; return t/m; };
/* v: raised with every release that changes how much is drawn, so what an older game asked of the phone is forgotten (load) */
const keep=()=>{ try{ LS&&LS.setItem(KEY,JSON.stringify({v:2,on:trial?trial.was:gone?on|bit(gone.k):on,bad,falls})); }catch(e){} };
function load(){ if(READ) return; READ=true; try{ const q=JSON.parse(LS&&LS.getItem(KEY)||'null'); if(q&&q.v===2){ on=q.on&15; bad=q.bad&15; falls=[0,1,2,3].map(i=>+(q.falls||[])[i]||0); } }catch(e){} }
/* put on what is on. The size of the picture changes in the frame it is asked for and before anything is drawn in it, and the view with it stays where it is */
function wear(E){ if(set===on&&E0===E) return; const was=set; set=on; E0=E; API.plain=has(2); if(typeof CROWD!=='undefined'&&CROWD.calm) CROWD.calm(has(1)); if(typeof SIDEL!=='undefined'&&SIDEL.calm) SIDEL.calm(has(1));
  if((was^on)&12) E.sharp(has(4)?1.25:has(3)?1.5:9); }
/* a new game, or another screen than a moment ago (the battery saver went on or off): what was seen so far says nothing any more. A step on trial comes off, one that was taken off to see stays off */
function other(){ last=[]; ring=[]; sum=pm=pn=ps=good=0; gone=null; if(trial){ on=trial.was; trial=null; } }
/* one more frame of a play, ms after the one before it. A frame in which a picture was made for the first time says nothing about how much there is to draw (12-27): it does not count */
const drawn=()=>(typeof PAINTX!=='undefined'&&PAINTX.make?PAINTX.make.count():0)+(typeof MOVES!=='undefined'&&MOVES.count?MOVES.count():0);
function judge(ms){ pm+=ms; pn++; ring.push(ms); sum+=ms; if(sum<BIN||ring.length<5) return; if(mid(ring)>=Math.max(LONG,step()*1.45)) ps+=sum; ring=[]; sum=0; }
/* some plays taken together: how long, how far apart their pictures, and what part of it was slow */
const all=L=>{ let t=0, n=0, s=0; for(const p of L){ t+=p[0]; n+=p[1]; s+=p[2]; } return {t,m:t/n,s,q:s/t}; };
/* a play is over. One too short to say anything is weighed with the next */
function closed(){ if(pm<1e3) return; const p=[pm,pn,ps]; ring=[]; sum=pm=pn=ps=0; rough+=p[2]; smooth+=p[0]-p[2]; good=p[2]<SOME?good+p[0]:0;
  if(trial){ const T=trial; T.p.push(p); const q=all(T.p); if(q.t<SURE) return; trial=null; good=0; if(q.m<=T.m*.9&&q.m<=T.m-2.5||q.q<=T.q*.5){ if(T.all) bad=0; if(q.q>.25) more(q); else last=T.p; } else { on=T.was; bad|=T.all?15&~on:T.now; more(T); } return keep(); }
  last.push(p); if(last.length>PLAYS) last.shift();
  if(gone){ gone.n++; gone.s+=p[2]; if(gone.s>=800){ on|=bit(gone.k); falls[gone.k-1]=Math.min(6,falls[gone.k-1]+1); gone=null; last=[]; return keep(); } if(gone.n>2){ gone=null; keep(); } return; }
  if(all(last).s>=LAG&&last.filter(p=>p[2]>=SOME).length>1){ more(all(last)); return keep(); }
  if(bad&&!again&&good>=WELL){ again=true; bad=0; keep(); }   /* at full speed again: whatever held it back is over, and what was tried then may be tried once more */
  const k=top(on); if(k&&good>=WELL*2**Math.min(5,falls[k-1])){ gone={k,n:0,s:0}; on&=~bit(k); good=0; } }
/* one step further, from what it was like before (q). The ones that brought nothing are left out */
function more(q){ const left=15&~(on|bad); if(!left) return; const every=(bad&7)===7||left===8&&!!(bad&4), now=every?15&~on:left&-left; trial={was:on,now,all:every,m:q.m,q:q.q,p:[]}; on|=now; last=[]; }
function fresh(){ other(); if(smooth>2e4&&rough<smooth*.02){ falls=falls.map(f=>Math.max(0,f-1)); bad=0; } again=false; smooth=rough=0; keep(); }

/* ═══ THE READOUT ═══ */
const FPS=(()=>{ const q=/[?&]fps=1(&|$)/; try{ if(q.test(location.search)) return true; }catch(e){} try{ return parent!==window&&q.test(parent.location.search); }catch(e){ return false; } })();
let box=null, cop=0, rep=0, lastC=null, fr=0, ft=0;
function count(){ const C=typeof CanvasRenderingContext2D!=='undefined'&&CanvasRenderingContext2D.prototype; if(!C||C._pace) return; C._pace=1; const fld=()=>D.getElementById('fld'); let f=null;
  for(const m of ['drawImage','putImageData','fillText']){ const was=C[m]; C[m]=function(...a){ const c=this.canvas; if(!f) f=fld(); if(c===f){ if(m==='drawImage') cop++; lastC=null; } else if(c!==lastC){ lastC=c; rep++; } return was.apply(this,a); }; } }
function show(ms){ if(!box){ if(!D||!D.body) return; count(); box=D.createElement('div'); box.id='pace'; box.style.cssText='position:fixed;left:4px;top:calc(env(safe-area-inset-top,0px) + 4px);z-index:2147483647;pointer-events:none;background:#000;color:#fff;font:11px/1.5 ui-monospace,Menlo,Consolas,monospace;padding:1px 5px;white-space:pre'; D.body.appendChild(box); }
  fr++; ft+=ms; if(ft<500) return; let s=0; for(let k=1;k<=STEPS;k++) if(has(k)) s=k; box.textContent=Math.round(fr*1000/ft)+' fps  step '+s+'  '+Math.round(cop/fr)+' copies  '+Math.round(rep*1000/ft)+' repaints/s'; fr=ft=cop=rep=0; }

/* once a frame, first thing: ms since the last one */
let hid=0; if(D&&D.addEventListener) D.addEventListener('visibilitychange',()=>{ hid=1; });
/* A SCREEN THAT SHOWS 120 A SECOND, on a phone that keeps up with it only now and then: a step of 8 thousandths, one of 16, two of 8 again. No gap is long, and still it looks jerky. Every second one, evenly, looks better.
   Only when it is really uneven: one in seven to four in five of the frames late, twice running, about two seconds in all. A screen of 90 has nothing between that and 45, so it stays as it is.
   (12-27) And not for good: while every second one is left out, skip sees how often the one after a picture of the game came late. If hardly any did for ten seconds of play the phone could show them all again, and does from the next huddle on; each time it had to come back it waits twice as long */
let rn=0, rl=0, bumpy=0, DN=0, hn=0, hl=0, hk=0, at=0, drew=false, playing=false;
function rhythm(ms){ if(half||per>9.5||ms>100) return; rn++; if(ms>per*1.5) rl++; if(rn<100) return; const q=rl/rn; bumpy=q>=.15&&q<=.8?bumpy+1:0; rn=rl=0; if(bumpy>1){ half=Math.min(13.5,per*1.5); hn=hl=bumpy=0; hk++; } }
/* once for every picture the screen could show, before anything else: now, and when the game drew last. True: this one is left out */
function skip(now,then){ const g=now-at; at=now; if(NONE) return false; if(g>0&&g<=100){ if(mode===1||mode===2) beat(g); if(half&&drew&&playing){ hn++; if(g>per*1.5) hl++; } } if(half&&mode===1&&hn>=600*2**Math.min(5,hk-1)){ if(hl<hn*.05) half=0; hn=hl=0; }
  drew=!(half&&now>then&&now-then<half); return !drew; }
function tick(ms,E){ if(FPS) show(ms); const S=E.S; if(NONE) return; API.ms=ms; API.n++; over=S.on&&S.phase==='done'?over+ms:0; make(ms,E); API.mode=mode; API.half=half; if(!S.on) return; load();
  if(S.home!==home){ home=S.home; fresh(); }
  const dn=drawn(), film=E.film, play=!S.kick&&(/^(live|ret|motion|regroup)$/.test(S.phase)||S.phase==='done'&&over<2600), slow=film&&film.sp<1, end=S.phase!==wasPh&&(/^(pre|kick|ret)$/.test(S.phase)||S.phase==='live'&&wasPh==='done');
  if(end) closed(); if(!S.kick&&(end||S.phase==='pre'||E0!==E)) wear(E); wasPh=S.phase; playing=false;   /* a play: from the snap until they are back at the line, a return, or one play of a film */
  if(hid||ms>400){ hid=0; ring=[]; sum=0; } else if(play&&!slow&&!E.held&&!(D&&D.hidden)&&!(typeof ASK_UP!=='undefined'&&ASK_UP)){ playing=true; if(dn===DN){ judge(ms); rhythm(ms); } } DN=dn; }
const API={tick,skip,on:!NONE,ms:TURN,n:0,mode:0,half:0,plain:false,grab,set walk(f){ walk=f; },again(){ SIG=''; LI=0; },_plan:plan,_need:NEED,_left:()=>WANT.length-WI,_at:()=>({mode,rest,per,near:LN?LN.length-NI:-1,far:LF?LF.length-FI:-1,lines:LL?LL.length-LI:-1,half}),_now:()=>({on,bad,falls:falls.slice(),trial,gone,good,smooth,rough}),_put:q=>{ other(); on=q.on|0; bad=q.bad|0; falls=(q.falls||[0,0,0,0]).slice(); READ=true; }};
return API;
})();
