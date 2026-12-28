/* ═══ GFL SEASONS: BEFORE THE KICKOFF AND AFTER THE WHISTLE ═══ (12-23, user: "anything to improve that would be great. Like i really
   would enjoy an improved game atmosphere, sideline, etc")
   Two scenes at midfield, on the real field with the real men.
   WARM: while the opening kickoff card is up, both teams get loose behind it. On your half your quarterback throws to his receivers
   one after the other and your back runs his cuts between the cones; on theirs they stretch in rows with a coach walking along them
   and their kicker sends one away now and then. The head coaches have a word on the logo, with a photographer round them. The button
   ends it at once and the kicking team is there: nobody waits for it.
   WALK: the last whistle has gone. The coaches meet and shake hands, men from both sides find each other, the winners go to their
   people with their arms up and the others walk off, and the official takes the ball in. Three seconds, a tap ends it, then the final.
   CUP (12-24): after a title the cup goes from hand to hand instead, in front of the end stand.
   Looks only: it never touches the men of the play, the clock or the dice, and it is not there for anyone who asked for less motion. */
const STAGE=(()=>{
'use strict';
let Z=null; const calmQ=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion:reduce)'), calm=()=>!!(calmQ&&calmQ.matches), $g=q=>document.querySelector(q);
const now=()=>performance.now()/1000, G_=()=>typeof GAME!=='undefined'&&GAME, S_=()=>GAME.S, atHome=()=>((S_().home&&S_().home.k)||'o')==='o';
const crew=()=>typeof CAST!=='undefined'&&CAST.who&&CAST.first&&typeof SIDEL!=='undefined'&&SIDEL.people(0)&&SIDEL.people(1)?CAST:null, staffOf=mine=>SIDEL.people((mine===atHome())?0:1);
const cols=n=>{ const k=KIT[n]; return k?[k.jersey[1],k.pants[1]]:['#3f8fea','#ffffff']; };
const five=()=>{ const l=typeof MATCH!=='undefined'&&MATCH.M&&MATCH.M.lineup; return l&&l.length?l:(typeof DR!=='undefined'?DR.got.slice(0,5):[]); }, skin=w=>w&&(w.sk!=null?w.sk:((typeof POOL!=='undefined'&&POOL.find(x=>x.id===w.id))||{}).sk);
/* a man of theirs or yours with his helmet off, the same one every time */
const MEN={}; function bare(n,i,sk){ const c=cols(n), k=n+c[0]+c[1]+i+(sk!=null?'s'+sk:''); return MEN[k]||(MEN[k]=CAST.who('player',{p:c[0],q:c[1],kit:KIT[n],sk:sk!=null&&typeof SKIN!=='undefined'?SKIN[sk]:null},40+i)); }
const ref=()=>MEN.ref||(MEN.ref=CAST.who('ref',{p:'#17191d',q:'#ffffff',prop:'ball'},5)), lens=i=>MEN['l'+i]||(MEN['l'+i]=CAST.who('photo',{p:'#3a4048',q:'#d9dee4'},70+i));
/* ── a way across the grass ── [t, x, y] in seconds and yards, taken as a smooth line; how far he has come decides his feet, how fast he goes his step, where he goes the way he looks */
function way(K){ const n=Math.round(K[K.length-1][0]*30), T=[]; let d=0, px=null, py; const at=t=>{ let i=0; while(i<K.length-2&&t>K[i+1][0]) i++; const a=K[Math.max(0,i-1)], b=K[i], c=K[i+1], e=K[Math.min(K.length-1,i+2)], h=c[0]-b[0], u=h?(t-b[0])/h:0, u2=u*u, u3=u2*u, f=j=>{ const m0=c===b||b===a||Math.hypot(b[1]-c[1],b[2]-c[2])<.05?0:(c[j]-a[j])/(c[0]-a[0]||1)*h, m1=e===c||Math.hypot(b[1]-c[1],b[2]-c[2])<.05?0:(e[j]-b[j])/(e[0]-b[0]||1)*h; return (2*u3-3*u2+1)*b[j]+(u3-2*u2+u)*m0+(3*u2-2*u3)*c[j]+(u3-u2)*m1; }; return [f(1),f(2)]; };
  for(let i=0;i<=n;i++){ const [x,y]=at(i/30); if(px!=null) d+=Math.hypot(x-px,y-py); T.push({x,y,d,v:0,a:0}); px=x; py=y; }
  T.forEach((q,i)=>{ const a=T[Math.max(0,i-2)], b=T[Math.min(n,i+2)], dt=(Math.min(n,i+2)-Math.max(0,i-2))/30; q.v=(b.d-a.d)/dt; q.a=q.v>.4?Math.atan2(b.y-a.y,b.x-a.x):null; }); let la=T.find(q=>q.a!=null); la=la?la.a:0; T.forEach(q=>{ if(q.a==null) q.a=la; else la=q.a; }); T.len=n/30; return T; }
const on=(T,t)=>T[Math.max(0,Math.min(T.length-1,Math.round(t*30)))], FACE=['right','upRight','up','upLeft','left','downLeft','down','downRight'], look=a=>FACE[((Math.round(a/(Math.PI/4))%8)+8)%8];
const LG_=()=>(typeof GAIT!=='undefined'&&GAIT.L)||{jog:3.4,walk:2.2};
/* his step at that speed, the ball in his arm or not: [state, frame] */
const step=(q,ball)=>{ if(q.v<.4) return ['stance',0]; if(q.v>5.2) return [ball?'carry':'run',(q.d*1.5)%8]; const g=q.v<2.5?'walk':'jog', u=q.d/LG_()[g]; return [ball?g+'B':g,Math.min(7,Math.floor((u-Math.floor(u))*8))]; };
/* ── the list ── what the engine draws instead of the men of the play: whoever is further up the field goes first */
function people(L){ const C=CAST, q=Z.q, Y=y=>50+(y-50)*q;
  return { cast:(o,p,t,x,y,face)=>L.push({x,y:Y(y),state:'',xt:(ctx,X,Yy,s)=>C.put(ctx,o,p,t,X,Yy,face,s,0,false)}),
    man:(k,num,si,x,y,face,st,fr,lift)=>L.push({x,y:Y(y),state:'',xt:(ctx,X,Yy,s)=>{ if(GAME.ground&&GAME.ground.shade) GAME.ground.shade(X,Yy); drawPlayer(ctx,k,num,X,Yy,face,st,fr,s,lift||0,si); }}),
    ball:(x,y,h,ang)=>L.push({x,y:Y(y)-.05,state:'',xt:(ctx,X,Yy,s)=>drawBall(ctx,X,Yy,h*s,s,ang||0,h<3)}),
    cone:(x,y)=>L.push({x,y:Y(y),state:'',xt:(ctx,X,Yy,s)=>{ const R=(i,j,w,h,c)=>{ ctx.fillStyle=c; ctx.fillRect(Math.round(X+i*s),Math.round(Yy+j*s),Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s))); }; R(-4,-2,8,2,'#140e12'); R(-3,-3,6,2,'#c4560c'); R(-2,-6,4,3,'#ff7a1a'); R(-1,-8,2,2,'#ffa04f'); }}) }; }

/* ═══ WARM ═══ */
/* a receiver's round, 7.8 seconds: off, the break, the catch, on a little, back along the near side with the ball, a flip to the quarterback, and in line again */
const TC=2.6, REC=way([[0,-8.4,46.3],[.9,-3.0,46.7],[1.5,.4,46.3],[2.05,3.6,44.3],[2.7,6.6,42.7],[3.3,6.4,41.0],[4.2,1.8,40.0],[5.3,-4.6,39.9],[6.1,-8.0,41.9],[6.8,-10.6,45.2],[7.3,-8.6,46.3],[7.8,-8.4,46.3]]);
const CUT=way([[0,11.4,39.8],[.75,13.4,42.2],[1.25,10.4,43.9],[1.8,13.4,45.8],[2.4,11.2,48.0],[3.1,9.4,48.6],[3.8,9.0,46.2],[5.0,8.9,41.6],[5.9,10.4,39.7],[6.4,11.4,39.8]]), ALONG=way([[0,-11.4,57.0],[4.6,-.6,57.0],[6.0,-.6,57.0],[10.6,-11.4,57.0],[12,-11.4,57.0]]);
function warm(t){ const L=[], A=people(L), M=Z.M, me=staffOf(true), them=staffOf(false), QB=[-12.0,41.6];
  /* your quarterback: a ball every TC seconds, and one coming back to him in between */
  const c=((t%TC)+TC)%TC, has=c>.86&&c<1.3; { const st=c<.3?['stance',0]:c<.86?['stance',0]:c<1.16?['throwB',0]:c<1.3?['throwB',1]:c<1.42?['throw',2]:c<1.72?['throw',3]:['stance',0]; A.man('o',15,M.s[0],QB[0],QB[1],'right',st[0],st[1]); }
  [0,1,2].forEach(i=>{ const u=((t-i*TC)%(3*TC)+3*TC)%(3*TC), q=on(REC,u), num=[13,16,81][i], si=M.s[i+2], ball=u>2.0&&u<5.3; let [st,fr]=step(q,ball), f=look(q.a);
    if(u>1.7&&u<2.12){ st='catch'; fr=(q.d*1.5)%8+100*(u<1.86?0:u<1.97?1:2); } if(u<.12||u>7.3) f='right'; A.man('o',num,si,q.x,q.y,f,st,fr);
    if(u>=1.3&&u<1.96){ const k=(u-1.3)/.66, e=on(REC,1.96); A.ball(QB[0]+1+(e.x-QB[0]-1)*k,QB[1]+(e.y-QB[1])*k,23+30*k*(1-k),k*7); }
    if(u>=5.3&&u<6.0){ const k=(u-5.3)/.7, e=on(REC,5.3); A.ball(e.x+(QB[0]+.6-e.x)*k,e.y+(QB[1]-e.y)*k,16+34*k*(1-k),-k*4); } });
  /* your back between the cones */
  { const q=on(CUT,((t+1)%CUT.len)), [st,fr]=step(q,true); A.man('o',28,M.s[1],q.x,q.y,look(q.a),st==='stance'?'walkB':st,fr); [[12.5,42.4],[11.3,44.0],[12.5,45.9]].forEach(p=>A.cone(p[0],p[1])); }
  /* theirs in two rows, all together, and one of the staff along between them */
  [0,1].forEach(r=>[0,1,2].forEach(i=>A.cast(M.d[(i+r)%3],'limber',t-r*.1,-10.6+i*4.3+r*1.1,r?59.4:55.0,'down')));
  { const q=on(ALONG,t%ALONG.len); A.cast(them.b,q.v>.4?'walk':'clap',t,q.x,q.y,q.v>.4?look(q.a):'down'); }
  /* their kicker: one into the sky every few seconds */
  { const P=4.4, u=(t+3.4)%P; A.cast(M.k,u<1.4?'swing':'stand',u,8.4,55.2,'up'); if(u>.56&&u<2.2){ const k=(u-.56); A.ball(8.6+k*1.2,55.8+k*13,4+k*70,k*11); } else if(u>=2.6||u<=.56) A.ball(8.8,55.7,3,Math.PI/2); }
  /* the two head coaches on the logo, one talking and one listening, and a man with a camera going round them */
  { const w=Math.floor(t/3.2)%2; A.cast(me.coach,w?'hips':'talk',t,-1.15,50.1,'right'); A.cast(them.coach,w?'talk':'fold',t,1.15,50.1,'left'); }
  { const q=on(Z.ph,t%Z.ph.len), mv=q.v>.4; A.cast(lens(0),mv?'walk':'shoot',t,q.x,q.y,mv?look(q.a):q.x<0?'upRight':'upLeft'); }
  return L; }
/* asked for while the matchup is still up, a few at a time, so nobody is missing when the card comes */
function ahead(n){ const C=crew(); if(!C||calm()){ if(!(n>25)&&!calm()) setTimeout(()=>ahead((n||0)+1),200); return; } const M=cast(), me=staffOf(true), them=staffOf(false);
  const all=[...M.d.map(o=>[o,'limber',['down']]),[me.coach,'hips',['right']],[them.coach,'talk',['left']],[lens(0),'shoot',['upRight','upLeft']],[M.k,'stand',['up']],[M.k,'swing',['up']],[them.b,'walk',['right','left']],[me.coach,'talk',['right']],[them.coach,'fold',['left']],[lens(0),'walk',['right','left']],[them.b,'clap',['down']]];
  C.first(()=>{ all.forEach(a=>C.need(a[0],a[1],a[2],1)); all.forEach(a=>C.need(a[0],a[1],a[2])); }); }
const cast=()=>({s:five().map(skin),d:[0,1,2].map(i=>bare('d',i)),k:bare('d',7)});

/* ═══ WALK ═══ */
const WLEN=3.3;
function walk(t){ const L=[], A=people(L), M=Z.M, W=Z.w, sd=Z.sd, me=staffOf(true), them=staffOf(false), go=(o,T,mood,u)=>{ const q=on(T,u); A.cast(o,q.v>.4?(q.v>4.4?'run':mood||'walk'):'stand',u+M.off,q.x,q.y,look(q.a)); };
  /* the coaches: up to each other, the handshake, a word, and off */
  { const a=on(Z.ca,t), b=on(Z.cb,t), sh=t>1.3&&t<2.3, one=(o,q,f)=>A.cast(o,sh?'grip':q.v>.4?'walk':'talk',t,q.x,q.y,sh||q.v<=.4?f:look(q.a)); one(sd<0?me.coach:them.coach,a,'right'); one(sd<0?them.coach:me.coach,b,'left'); }
  { const q=on(Z.aa,t), o=(Z.sd<0?me:them).a; A.cast(o,q.v>.4?'walk':Z.w*Z.sd>0?'fold':'clap',t,q.x,q.y,'right'); }
  A.cast(lens(0),'shoot',t,-2.9,46.6,'upRight'); A.cast(lens(1),'kneel',t,3.6,46.2,'upLeft');
  /* two pairs who know each other */
  Z.pairs.forEach(([a,b,Ta,Tb,t0])=>{ const sh=t>t0&&t<t0+1.1, p=on(Ta,t), q=on(Tb,t); A.cast(a,sh?'grip':p.v>.4?'walk':'stand',t,p.x,p.y,sh?'right':look(p.a)); A.cast(b,sh?'grip':q.v>.4?'walk':'stand',t+.4,q.x,q.y,sh?'left':look(q.a)); });
  /* the winners to their people, arms up when they get there; the others off the other way, one of them not yet */
  if(W) M.w.forEach((o,i)=>{ const T=Z.win[i], q=on(T,t); A.cast(o,q.v>.6?'run':'arms',t+i*.17,q.x,q.y,q.v>.6?look(q.a):sd*W<0?'downLeft':'downRight'); });
  if(W) M.l.forEach((o,i)=>go(o,Z.los[i],'trudge',t)); if(W) A.cast(M.last,'head',t,Z.sl*7.4,60.2,'down');
  { const q=on(Z.ref,t); A.cast(ref(),'walk',t,q.x,q.y,look(q.a)); }
  if(Z.c) L.push({x:0,y:-999,state:'',xt:ctx=>rain(ctx,t,51)});
  return L; }
/* w: 1 you won, -1 they did, 0 nobody. The home side's people are on the left */
/* one drawing of everybody first, then the rest of them */
function plan(w){ let R; CAST.first(()=>{ plan1(w,1); R=plan1(w); }); return R; }
function plan1(w,few){ const sd=atHome()?-1:1, C=CAST, mine=five().map(skin), N=n=>[0,1,2,3,4].map(i=>bare(n,i,n==='o'?mine[i]:null)), O=N('o'), D=N('d'), won=w>0?O:D, lost=w>0?D:O, sw=(w>0?sd:-sd), sl=-sw, left=sd<0?O:D, right=sd<0?D:O;
  const Z={k:'walk',t0:now(),w,sd,sl,q:1,mid:52,M:{off:0,w:[won[0],won[1],won[4]],l:[lost[0],lost[4]],last:lost[1]},
    ca:way([[0,-6.2,51.4],[1.3,-1.15,50.1],[2.35,-1.15,50.1],[WLEN,-3.4,48.0]]),cb:way([[0,6.2,49.2],[1.3,1.15,50.1],[2.35,1.15,50.1],[WLEN,3.6,52.2]]),ref:way([[0,-1.6,55.4],[WLEN,-6.4,57.2]]),aa:way([[0,-9.0,52.6],[1.7,-3.6,52.2],[WLEN,-3.6,52.2]]),
    pairs:[[left[2],right[2],way([[0,-11.4,45.0],[1.05,-8.4,44.2],[2.15,-8.4,44.2],[WLEN,-5.6,43.0]]),way([[0,-3.0,42.4],[1.05,-6.2,44.2],[2.15,-6.2,44.2],[WLEN,-9.4,45.8]]),1.05],[left[3],right[3],way([[0,2.4,42.2],[.75,4.9,41.0],[1.85,4.9,41.0],[WLEN,8.4,39.6]]),way([[0,9.6,41.6],[.75,7.1,41.0],[1.85,7.1,41.0],[WLEN,3.4,42.6]]),.75]],
    win:[0,1,2].map(i=>way([[0,sw*(1.4+i*1.9),60.6+(i%2)*2.6],[1.35+i*.22,sw*(8.8+(i%2)*1.7),61.4+i*2.1],[WLEN,sw*(8.8+(i%2)*1.7),61.4+i*2.1]])), los:[0,1].map(i=>way([[0,sl*(5.2+i*3.0),54.6+i*1.5],[WLEN,sl*(9.6+i*3.2),53.4+i*1.4]]))};
  const f=T=>look(on(T,.3).a), g=T=>look(on(T,2.9).a), nd=(o,p,F)=>C.need(o,p,[...new Set(F)],few), me=staffOf(true), them=staffOf(false), cl=sd<0?me.coach:them.coach, cr=sd<0?them.coach:me.coach;
  nd(cl,'walk',[f(Z.ca)]); nd(cr,'walk',[f(Z.cb)]); nd((sd<0?me:them).a,'walk',['right']); nd((sd<0?me:them).a,w*sd>0?'fold':'clap',['right']); nd(cl,'grip',['right']); nd(cr,'grip',['left']); if(w){ Z.M.w.forEach((o,i)=>{ nd(o,'run',[f(Z.win[i])]); nd(o,'arms',[sw<0?'downLeft':'downRight']); }); Z.M.l.forEach((o,i)=>nd(o,'trudge',[f(Z.los[i])])); nd(Z.M.last,'head',['down']); }
  Z.pairs.forEach(([a,b,Ta,Tb])=>{ nd(a,'walk',[f(Ta)]); nd(b,'walk',[f(Tb)]); nd(a,'grip',['right']); nd(b,'grip',['left']); }); nd(lens(0),'shoot',['upRight']); nd(lens(1),'kneel',['upLeft']); nd(ref(),'walk',[f(Z.ref)]); nd(cl,'walk',[g(Z.ca)]); nd(cr,'walk',[g(Z.cb)]); return Z; }
/* ═══ THE CUP ═══ (12-24) only after a title: the season's last game or the last game of a tournament. The winners' five stand on a small
   stage in front of the end stand and the cup goes from hand to hand, each with his name; paper falls away from us in their two
   colours. Won at home: rows of the stand empty, and forty of them are on the grass behind the stage. Who loses to a friend sees the
   friend's; who loses to the computer sees the walk, with their paper coming down on it. */
const CLEN=6.2, C0=.95, CD=.8, title=()=>{ const h=S_().home, p=typeof MATCH!=='undefined'&&MATCH.M&&MATCH.M.pvp; return typeof SHOW==='undefined'||!SHOW.ON.cup?0:p?(SHOW.fin({pvp:p})?2:0):h&&h.event&&h.event.big?1:0; };
const FAN={}; function fans(c){ const k=c[0]+c[1]; if(FAN[k]) return FAN[k]; const L=[]; for(let i=300;L.length<6&&i<420;i++){ const o=CAST.who('staff',{p:c[0],q:c[1]},i); if(!o.w.headset&&!o.w.prop&&!o.w.lanyard) L.push(o); } return FAN[k]=L; }
function cupPlan(w){ let R; CAST.first(()=>{ cup1(w,1); R=cup1(w); }); return R; }
function cup1(w,few){ const n=w>0?'o':'d', C=CAST, c=cols(n), R=w>0?five():((typeof CPU!=='undefined'&&CPU&&CPU.roster)||[]).slice(0,5), G=S_().goal||100, y0=G-4.5, men=[0,1,2,3,4].map(i=>bare(n,i,skin(R[i]))), rush=(w>0)===atHome()&&SHOW.ON.rush, F=rush?fans(c):[], h=SHOW.H;
  men.forEach(o=>{ C.need(o,'arms',['down'],few); C.need(o,'clap',['down'],few); }); F.forEach(o=>{ C.need(o,'run',['down'],few); C.need(o,'arms',['down'],few); });
  const run=F.length?Array.from({length:40},(_,i)=>{ const r=i%4, x=((i>>2)-4.5)*2.55+(r&1?.9:-.4)+(h(i,3)-.5)*.9, y=y0+2.5+r*2.25+(h(i,4)-.5)*.8, a=.2+r*.32+h(i,5)*.55, x0=x*1.12+(h(i,6)-.5)*3, d=Math.hypot(x-x0,G+14.4-y)/(7.4+h(i,7)*1.6); return {o:F[Math.floor(h(i,8)*F.length)],a,e:a+d,T:way([[0,x0,G+14.4],[a,x0,G+14.4],[a+d,x,y]])}; }):[];
  return {k:'walk',cup:1,t0:now(),w,q:1,mid:G+3.5,y0,c,men,run,len:CLEN,names:R.map(p=>p&&p.n&&typeof ENTRY!=='undefined'?ENTRY.last(p):'')}; }
function cup(t){ const L=[], C=CAST, y0=Z.y0, add=(y,f)=>L.push({x:0,y,state:'',xt:f}), i=Math.floor((t-C0)/CD), all=i>4, X_=j=>(j-2)*3.35;
  if(Z.run.length&&typeof CROWD!=='undefined'&&CROWD.left) CROWD.left(Math.max(Z.gone||0,Math.min(.95,t*.5)));
  Z.run.forEach((m,j)=>{ if(t<m.a) return; const q=on(m.T,t), go=t<m.e; L.push({x:q.x,y:q.y,state:'',xt:(ctx,X,Y,s)=>C.put(ctx,m.o,go?'run':'arms',t+j*.21,X,Y,'down',s,0,false)}); });
  add(y0+1.2,(ctx,X,Y,s)=>SHOW.deck(ctx,GAME._toS,y0,8.7,s,Z.c));
  Z.men.forEach((o,j)=>L.push({x:X_(j),y:y0,state:'',xt:(ctx,X,Y,s)=>C.put(ctx,o,all||j===Math.max(0,i)?'arms':'clap',t+j*.17,X,Y-9*s,'down',s,0,false)}));
  add(y0-.6,(ctx,_,__,s)=>{ const j=Math.max(0,Math.min(4,i)), u=t<C0?0:all?1:(t-C0)/CD-i, k=j&&u<.28?u/.28:1, e=k*k*(3-2*k), x=X_(j)-(1-e)*3.35, h=j?40-16*Math.sin(Math.PI*e):24+16*Math.max(0,Math.min(1,t/.7)), [px,py]=GAME._toS(x,y0); SHOW.cup(ctx,px,py-(9+h)*s,s);
  });
  add(-999,ctx=>{ rain(ctx,t,y0); const u=(t-C0)/CD-i; if(i>=0&&i<5&&u>.12&&u<.97&&Z.names[i]&&typeof ENTRY!=='undefined'){ const cv=ctx.canvas, d=(typeof devicePixelRatio==='number'&&devicePixelRatio)||1, [nx,ny]=GAME._toS(X_(i),y0-.9); ENTRY.name(ctx,cv.clientWidth||cv.width/d,Z.names[i],nx,ny+6,1); } }); return L; }
const rain=(ctx,t,y)=>{ const cv=ctx.canvas, d=(typeof devicePixelRatio==='number'&&devicePixelRatio)||1; SHOW.rain(ctx,cv.clientWidth||cv.width/d,cv.clientHeight||cv.height/d,GAME._toS,t,y,Z.c); };
/* the last two minutes: asked for early, going by who is ahead */
function soon(w){ if(Z||!crew()||calm()) return; const k=title(); k===2||(k&&w>0)?cupPlan(w):plan(w); }

/* ═══ ON AND OFF ═══ */
let CAM=null;
/* the card is up. vis: how much of the field shows above it, in pixels */
function begin(vis){ if(Z||!crew()||calm()||!G_()||!S_().ret||!S_().ret.ready) return false; CAM={x:S_().cam.x,y:S_().cam.y}; Z={k:'warm',t0:now()-1.1,q:1,mid:50.2,vis,M:cast(),ph:way([[0,-3.9,47.4],[4.2,-3.9,47.4],[7.4,3.9,47.2],[11.6,3.9,47.2],[14.8,-3.9,47.4]])}; return true; }
/* the walk after the last whistle. The final screen is filled in and the game written down before this: it only steps aside for three seconds, so nothing can be lost here. A tap anywhere brings it */
let end=null;
function after(w){ const g=$g('#scr-game'), fn=$g('#scr-final'), fw=$g('#fw'); if(Z||end||!crew()||calm()||!G_()||!g||!fn||!fw||!fn.classList.contains('on')||!GAME.ret||GAME.filmPlaying()) return false; let ov=null, tm=0; const gone=typeof CROWD!=='undefined'&&CROWD.left?CROWD.left():0, big=w?title():0, snd=v=>{ if(typeof SND!=='undefined'&&SND.stadium) SND.stadium(v); }, born=performance.now(), tap=e=>{ e.stopPropagation(); e.preventDefault(); if(performance.now()-born>300) stop(); };   /* the tap that ended the play is not the one that ends this */
  const stop=()=>{ if(!end) return; end=null; clearTimeout(tm); Z=null; if(typeof CROWD!=='undefined'&&CROWD.left) CROWD.left(gone); if(ov) ov.remove(); g.removeEventListener('click',tap,true); const here=g.classList.contains('on'); g.classList.remove('sty-w','sty-in','on'); if(here) fn.classList.add('on'); const S=S_(); S.ret=null; S.P=[]; S.phase='done'; GAME.show(false); snd(.5); };
  try{ fn.classList.remove('on'); g.classList.add('on','sty-w','sty-in'); GAME.show(true); GAME.ret({kind:'ko',wait:true}); if(!S_().ret) throw new Error('no field for the walk'); GAME.size(); Z=big===2||(big&&w>0)?cupPlan(w):plan(w); if(big&&!Z.cup) Z.c=cols('d'); Z.gone=gone; CAST.work(70); Z.t0=now(); ov=document.createElement('div'); ov.className='sty-rp sty-ro'; fw.appendChild(ov); g.addEventListener('click',tap,true); end=stop; snd(Z.cup?1:.85); tm=setTimeout(stop,(Z.len||WLEN)*1000);
    if(w&&typeof CROWD!=='undefined'&&CROWD.react) CROWD.react((w>0)===atHome()?0:1,(Z.len||WLEN)+1); return true;
  }catch(e){ console.error(e); end=stop; stop(); return false; } }
/* the button on the card: the field as it was set up behind it */
function off(){ if(!Z||Z.k!=='warm') return; Z=null; const S=S_(); if(CAM&&S.ret&&S.ret.ready){ S.cam.x=CAM.x; S.cam.y=CAM.y; } CAM=null; }
/* the engine, once a frame before it draws: the men to draw instead of the play's, or null. px: pixels to a yard, h: how far down the screen the camera's own yard is, H: the height of the field */
function men(px,h,H){ if(!Z) return null; const S=S_(); if(!S.ret||!S.ret.ready||!crew()){ if(Z.k==='warm'&&!GAME.filmPlaying()){ Z=null; CAM=null; }   /* (12-25) a play watched from the card: they are still there when it is over */ return null; } const v=Z.vis||H, y=v/px; if(Z.k==='warm') Z.q=Math.max(.6,Math.min(1,(y-4.6)/18.6)); S.cam.x=0; S.cam.y=Z.mid+(Z.k==='warm'?1.1:-1)-(h-v/2)/px; const t=now()-Z.t0; return Z.k==='warm'?warm(t):Z.cup?cup(t):walk(t); }
return {begin,after,off,men,ahead,soon,kit:{way,on,look,step,bare,five,skin,fans},get on(){ return !!Z; },get kind(){ return Z&&Z.k; },_z:()=>Z};
})();
