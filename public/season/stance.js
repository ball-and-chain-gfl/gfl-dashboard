/* ═══ HOW A MAN STANDS WHILE HE WAITS ═══ (12-23)
   Until now everybody up from the line stood in one drawing, hands on his knees, before the snap, in a zone and after the
   whistle. Each now waits the way his position does:
     before the snap  the quarterback with his hands out for the ball (now and then he points out the backer, checks a
                      side or lifts a heel), or under the center; receivers with one foot back; the tight end down in his
                      stance when he is on the line; the back with his hands on his thighs; tackles standing up in the
                      shotgun; edge rushers in a sprinter's stance; linebackers low with their hands out; corners up close
                      crouched with their hands ready, everyone deeper standing easier
     in the play      a defender waiting in his zone keeps his feet moving; a receiver who has stopped shows his hands
     after it         hands on hips, hands on knees, or just standing
   Looks only. It answers paintedFrame (which drawing of him to use) and touches nothing else: his state, his place and
   everything the play is worked out from stay the engine's, so a play goes exactly as it did. Nothing in it is there to
   read: the same man stands the same way whatever the play or the coverage is. */
(function(G){
'use strict';
const S3=G.STATES3, FL=G.FLUID3, OLD=G.paintedFrame; if(!S3||!FL||!FL.seq||!OLD) return;
const cp=o=>JSON.parse(JSON.stringify(o));
const A=(x,y,z,px,py,pz)=>({h3:[x,y,z],p:[px,py,pz]});
const both=(x,y,z,px,py,pz)=>({aR:A(x,y,z,px,py,pz),aL:A(x,y,-z,px,py,-pz)});
/* his left side for his right */
const flip=K=>{ const m=a=>a&&a.h3?{h3:[a.h3[0],a.h3[1],-a.h3[2]],p:[a.p[0],a.p[1],-a.p[2]]}:a, l=g=>Object.assign({},g,g.z?{z:g.z.map(v=>-v)}:{});
  return Object.assign({},K,{R:l(K.L),L:l(K.R),aR:m(K.aL),aL:m(K.aR),roll:-(K.roll||0),tw:-(K.tw||0),yaw:-(K.yaw||0)}); };
/* a breath: everything from the hips up settles by d, the feet stay where they are */
const down=(K,d)=>{ const q=cp(K); q.hip[1]+=d; q.R.a[1]-=d; q.L.a[1]-=d; return q; };
const st=(name,keys)=>{ const s=FL.seq(keys.map((k,i)=>Object.assign({},k,{t:i})),{fps:1}); S3[name]={frames:()=>s.frames}; };
const breath=(K,d)=>[K,down(K,d*.5),down(K,d)];

/* ── the quarterback ── */
const QBR={hip:[0,-16.5],lean:.2,R:{a:[1.8,15.5],toe:[2.4,.7],z:[3.4,3.9,4.3]},L:{a:[-1.4,15.4],toe:[2.3,.9],z:[-3.4,-3.9,-4.3]},...both(6.4,6.2,-2.9,-.4,1,.7)};
st('stQB',[...breath(QBR,.7),
  /* 3: a heel up, his signal to the center */
  Object.assign(cp(QBR),{R:{a:[-2.2,13.2],toe:[2.0,1.9],z:[3.3,3.7,4.0]}}),
  /* 4, 5: his arm comes up and points */
  Object.assign(cp(QBR),{hip:[0,-17.0],R:{a:[2.0,16.0],toe:[2.4,.7],z:[3.2,3.6,4.0]},L:{a:[-1.8,15.9],toe:[2.3,.9],z:[-3.2,-3.6,-4.0]},aR:A(6.6,2.6,1.0,-.2,1,.5)}),
  Object.assign(cp(QBR),{hip:[0,-17.2],lean:.1,tw:1.4,R:{a:[2.2,16.2],toe:[2.4,.7],z:[3.2,3.6,4.0]},L:{a:[-2.0,16.1],toe:[2.3,.9],z:[-3.2,-3.6,-4.0]},aR:A(10.6,-.6,1.2,0,1,.2),aL:A(2.2,7.6,2.4,-1,.3,-.7)})]);
const QBU={hip:[-1.4,-14.6],lean:.62,R:{a:[2.6,13.5],toe:[2.4,.7],z:[3.8,4.3,4.7]},L:{a:[-.4,13.6],toe:[2.3,.8],z:[-3.8,-4.3,-4.7]},...both(6.4,7.6,-3.6,-.3,.6,1),head:[.6,-.9]};
st('stQBu',breath(QBU,.6));

/* ── receivers: one foot up, one back, arms loose. stWR has his right foot up, stWL his left ── */
const WRR={hip:[-.2,-16.0],lean:.44,R:{a:[5.0,14.9],toe:[2.4,.6],z:[2.8,2.9,3.0]},L:{a:[-5.4,14.0],toe:[1.7,1.9],z:[-2.7,-2.9,-3.0]},aR:A(-1.2,8.0,.8,-1,.2,.5),aL:A(4.8,6.4,.2,-.8,.8,-.6),head:[.5,-.5]};
st('stWR',breath(WRR,.8)); st('stWL',breath(flip(WRR),.8));

/* ── the back: hands on his thighs, eyes up ── */
const RBK={hip:[-1.0,-15.4],lean:.72,R:{a:[2.0,14.4],toe:[2.4,.7],z:[3.4,3.7,4.1]},L:{a:[-.2,14.4],toe:[2.4,.8],z:[-3.4,-3.7,-4.1]},aR:A(-.6,10.2,-1.2,-.7,.2,1),aL:A(-.6,10.2,1.2,-.7,.2,-1),head:[.8,-1.2]};
st('stRB',breath(RBK,.8));

/* ── a tackle standing up: knees bent, outside foot back, hands ready. stTR is the right one ── */
const OTR={hip:[-1.6,-14.4],lean:.66,R:{a:[-2.4,13.1],toe:[2.2,1.1],z:[4.3,4.8,5.3]},L:{a:[3.4,13.3],toe:[2.4,.6],z:[-3.7,-4.0,-4.2]},aR:A(2.0,9.6,-.4,-.8,.5,.7),aL:A(2.4,9.4,.4,-.8,.5,-.7),head:[.7,-1.0]};
st('stTR',breath(OTR,.5)); st('stTL',breath(flip(OTR),.5));

/* ── an edge rusher: hips high, one hand on the grass. stER has his right hand down ── */
const EDR={hip:[-1.0,-13.8],lean:1.34,R:{a:[-7.6,12.0],toe:[1.6,2.0],z:[3.0,3.2,3.3]},L:{a:[2.8,12.6],toe:[2.4,.7],z:[-3.4,-3.7,-4.0]},aR:A(1.4,10.9,-1.6,-1,.1,.3),aL:A(-.8,7.4,.8,-1,-.2,-.9),head:[.8,-1.4]};
st('stER',breath(EDR,.4)); st('stEL',breath(flip(EDR),.4));

/* ── linebackers: low and wide, hands out in front; and a man in his zone, on the balls of his feet ── */
const LBK={hip:[-.4,-14.8],lean:.52,R:{a:[1.8,13.8],toe:[2.4,.7],z:[4.4,5.2,5.8]},L:{a:[.2,13.9],toe:[2.4,.7],z:[-4.4,-5.2,-5.8]},...both(5.2,7.0,.4,-.5,.5,.9),head:[.5,-.7]};
const lift=(K,s,a)=>{ const q=cp(K); q[s].a=[q[s].a[0]+a[0],q[s].a[1]+a[1]]; return q; };
st('stLB',[...breath(LBK,.8),
  /* 3, 4: he calls it out, an arm to one side or the other */
  Object.assign(cp(LBK),{hip:[0,-16.4],lean:.24,R:{a:[1.8,15.4],toe:[2.4,.7],z:[4.0,4.6,5.0]},L:{a:[-.4,15.5],toe:[2.4,.7],z:[-4.0,-4.6,-5.0]},aR:A(2.6,-2.4,8.6,0,1,.2),aL:A(4.4,6.6,.6,-.6,.6,-.8)}),
  Object.assign(cp(LBK),{hip:[0,-16.4],lean:.24,R:{a:[1.8,15.4],toe:[2.4,.7],z:[4.0,4.6,5.0]},L:{a:[-.4,15.5],toe:[2.4,.7],z:[-4.0,-4.6,-5.0]},aR:A(4.4,6.6,-.6,-.6,.6,.8),aL:A(2.6,-2.4,-8.6,0,1,-.2)})]);
const ZON={hip:[-.2,-15.6],lean:.4,R:{a:[1.6,14.7],toe:[2.4,.9],z:[3.9,4.6,5.1]},L:{a:[.2,14.7],toe:[2.4,.9],z:[-3.9,-4.6,-5.1]},...both(5.4,5.4,.6,-.5,.7,.8)};
st('stZone',[ZON,lift(ZON,'R',[-.8,-3.0]),ZON,lift(ZON,'L',[-.8,-3.0])]);
/* a corner up on his man: feet square, hands up in front of his chest */
const CBP={hip:[-.6,-14.6],lean:.56,R:{a:[2.0,13.6],toe:[2.4,.7],z:[3.8,4.4,4.8]},L:{a:[.4,13.7],toe:[2.4,.7],z:[-3.8,-4.4,-4.8]},...both(6.0,2.6,-1.4,-.4,1,.6),head:[.4,-.6]};
st('stCB',breath(CBP,.8));
/* deep, or off his man: standing easier, knees soft, arms hanging */
const DEP={hip:[-.2,-16.8],lean:.26,R:{a:[2.4,15.8],toe:[2.4,.7],z:[3.2,3.6,3.9]},L:{a:[-1.8,15.7],toe:[2.3,.9],z:[-3.2,-3.6,-3.9]},aR:A(2.6,8.2,.2,-1,.2,.6),aL:A(2.0,8.4,-.2,-1,.2,-.6)};
st('stDeep',breath(DEP,.7));

/* ── a receiver who has stopped: turned to the ball with his hands up, feet going ── */
const SIT={hip:[0,-16.0],lean:.24,R:{a:[1.8,15.0],toe:[2.4,.9],z:[3.4,3.9,4.2]},L:{a:[-1.0,15.0],toe:[2.4,.9],z:[-3.4,-3.9,-4.2]},...both(6.0,3.6,-2.2,-.3,1,.6)};
st('stSit',[SIT,lift(SIT,'R',[-.5,-2.0]),SIT,lift(SIT,'L',[-.5,-2.0])]);

/* ── after the whistle ── */
const UP={hip:[0,-17.3],lean:.08,R:{a:[1.8,16.4],toe:[2.4,.6],z:[2.9,3.2,3.6]},L:{a:[-1.6,16.3],toe:[2.3,.8],z:[-2.9,-3.2,-3.6]}};
st('stHips',breath(Object.assign({},UP,both(-.4,8.6,-1.0,-.9,.1,1.6),{hip:[0,-17.3]}),.6));
st('stRest',breath(Object.assign({},UP,{aR:A(1.4,9.6,.6,-1,.2,.4),aL:A(.4,9.8,-.6,-1,.2,-.4)}),.6));
const KNE={hip:[-2.6,-16.6],lean:1.0,R:{a:[4.0,15.6],toe:[2.4,.6],z:[3.2,3.5,3.8]},L:{a:[1.2,15.8],toe:[2.4,.7],z:[-3.2,-3.5,-3.8]},aR:A(-.4,10.8,-1.4,-.5,-.1,1),aL:A(-.4,10.8,1.4,-.5,-.1,-1),head:[.2,1.0]};
st('stKnees',breath(KNE,1.2));

/* the man under a punt with an arm up, waving: he will not run it back */
const FCW=(x,y,z)=>Object.assign({},UP,{hip:[0,-17.3],lean:-.04,aR:A(x,y,z,0,0,1),aL:A(1.4,9.6,-.6,-1,.2,-.4),head:[-.2,-.4]});
st('stFair',[FCW(1.2,-10.8,2.4),FCW(1.2,-10.1,5.2),FCW(1.2,-11.1,-.4)]);

/* ── a word with the stands (12-24) ── a hand cupped at the ear hole: he can't hear them; and both arms out, patting the noise down */
const EAR=(x,y,z,l)=>Object.assign({},UP,{hip:[0,-17.3],lean:l,aR:A(x,y,z,-.1,.9,1.6),aL:A(-.4,8.6,1.0,-.9,.1,-1.6),head:[.4,.1]});
st('stEar',[EAR(.6,-5.2,.8,.06),EAR(.8,-5.4,3.4,.02),EAR(.6,-4.8,.6,.06)]);
const PAT=(y,d)=>Object.assign({},UP,{hip:[0,-17.3+d],lean:.05,R:{a:[1.8,16.4-d],toe:[2.4,.6],z:[3.2,3.7,4.2]},L:{a:[-1.6,16.3-d],toe:[2.3,.8],z:[-3.2,-3.7,-4.2]},...both(2.6,y,4.6,-.2,-.5,1)});
st('stPat',[PAT(.4,0),PAT(3.4,.3),PAT(6.2,.7)]);

/* ═══ WHO STANDS HOW ═══ */
const H=(a,b)=>{ const x=Math.sin(a*12.9898+b*78.233)*43758.5453; return x-Math.floor(x); };
/* with the ball or against it goes by his position, not by his side: on a drive of theirs in a solo game (v6-reel.js) their offense is side d and your defense side o */
const OFF=/^(QB|OL|RB|WR|TE)$/, off=p=>OFF.test(p.pos);
const BR=[0,1,2,1], id=p=>(p.num||0)+(p.side==='o'?0:101)+(p.pos==='OL'?7:0);
/* a slow breath, everyone at his own moment, so the line-up is never moving all at once */
const br=(p,now,sec)=>BR[Math.floor(now/(sec||.95)+H(id(p),3)*4)%4];
const seenAt=new WeakMap();
/* the quarterback, two seconds or so at a time: mostly he just waits, hands out */
function qbIdle(p,now){ const T=2.3, k=Math.floor(now/T), u=now-k*T, h=H(k,p.num||1);
  if(h<.13&&u>.3&&u<1.7) return ['stQB',u<.45||u>1.55?4:5,H(k,5)<.34?'upLeft':H(k,5)<.67?'up':'upRight'];
  if(h<.3&&u>.3&&u<1.5) return ['stQB',br(p,now),h<.215?'upLeft':'upRight'];
  if(h<.4&&u>.5&&u<.85) return ['stQB',3,'up'];
  return ['stQB',br(p,now),'up']; }
/* ── he and the stands ── (12-24) third or fourth down and everybody is up: one time in three somebody answers them. Away from home the widest receiver taps his ear hole; at home the quarterback pats the noise down.
   Once, for a couple of seconds, over at the snap; it comes from the game and the down, so it is the same on two phones, and it changes nothing: not where he stands, not when the ball goes */
const TK={k:'',t:0,p:null}; const calm=()=>typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
function talk(p,s,now){ if(s.phase!=='pre'||!(s.down>=3)) return null; const nm=String((s.home&&s.home.name)||''), k=[nm,s.yd,s.down,s.togo].join('|');
  if(TK.k!==k){ TK.k=k; TK.t=now; TK.p=null; let n=0; for(let i=0;i<nm.length;i++) n=(n*31+nm.charCodeAt(i))%9973; const Q=s.P.find(q=>q.pos==='QB'), away=Q&&Q.side!==((s.home&&s.home.k)||'o');
    if(Q&&H(n+(s.yd|0)*3,(s.down|0)*17+(s.togo|0)*5)<.34&&!calm()&&(typeof RITES==='undefined'||!RITES.may||RITES.may('stands'))) TK.p=!away?(s.form==='under'||Q.y>-2?null:'QB'):'WR'; }
  const u=now-TK.t-.8; if(!TK.p||u<0||u>2.8||p.pos!==TK.p) return null;
  if(TK.p==='WR'&&s.P.some(q=>q!==p&&q.pos==='WR'&&q.side===p.side&&(Math.abs(q.x)>Math.abs(p.x)+.01||Math.abs(q.x)>Math.abs(p.x)-.01&&q.x<p.x))) return null;
  return TK.p==='WR'?['stEar',u>2.5?0:[0,1][Math.floor(u/.17)%2],'down']:['stPat',[0,1,2,2,1,0][Math.floor(u/.15)%6],'down']; }
function waiting(p,s,now){ const o=off(p), ax=Math.abs(p.x);
  if(o){ const tk=s.down>=3&&talk(p,s,now); if(tk) return tk; if(p.pos==='QB') return s.form==='under'||p.y>-2?['stQBu',br(p,now),'up']:qbIdle(p,now);
    if(p.pos==='OL') return !p.ctr&&ax>2.6&&s.QB&&s.QB.y<-3?[p.x<0?'stTL':'stTR',br(p,now,1.3),'up']:null;
    if(p.pos==='RB'&&ax<5&&p.y<-2.2||p.pos==='TE'&&ax<1.5&&p.y<-2.2) return ['stRB',br(p,now),'up'];   /* (12-23) and the tight end behind the quarterback in the Push */
    if(p.pos==='TE'&&ax<6.7&&p.y>-1.2) return ['stance3',0,'up'];
    return [p.x<0?'stWR':'stWL',br(p,now),'up']; }
  if(p.pos==='DL') return ax>2.4?[p.x<0?'stER':'stEL',br(p,now,1.3),'down']:null;
  if(p.pos==='LB'){ const mid=!s.P.some(q=>q!==p&&q.pos==='LB'&&q.side===p.side&&Math.abs(q.x)<ax-.01), T=3.1, k=Math.floor(now/T), u=now-k*T;
    if(mid&&H(k,17)<.2&&u>.4&&u<1.5) return ['stLB',H(k,23)<.5?3:4,'down'];
    return ['stLB',br(p,now),'down']; }
  const up=p.y<2.6&&s.P.some(q=>q.side!==p.side&&q.pos!=='OL'&&Math.abs(q.x-p.x)<2.2&&Math.abs(q.y-p.y)<4.6);
  return [up?'stCB':'stDeep',br(p,now),'down']; }
function after(p,s,now){ const h=H(id(p),Math.floor((s.endT||0)*7)+(s.yd||0));
  return [h<.36?'stHips':h<.5?'stKnees':'stRest',br(p,now,h<.5&&h>=.36?.42:1.05)]; }

G.paintedFrame=function(p,stt,fr,face,t,lift,holder,fx){
  const q=OLD(p,stt,fr,face,t,lift,holder,fx);
  if(!STANCE.on||(q[0]!=='stance'&&q[0]!=='stance3')||p.fxd) return q;
  const s=typeof GAME!=='undefined'&&GAME&&GAME.S; if(!s||!s.P||!s.P.includes(p)) return q; const ph=s.phase, now=performance.now()/1000;
  if(Math.hypot(p.vx||0,p.vy||0)>1.1&&ph!=='done') return q;
  let w=null;
  if(ph==='pre'||ph==='motion'||ph==='regroup') w=waiting(p,s,now);
  else if(ph==='live'&&q[0]==='stance'&&!holder&&!p.down){
    if(!off(p)&&p.pos!=='DL') w=['stZone',Math.floor(s.t*7.5+H(id(p),3)*4)%4];
    else if(p.pos==='QB') w=['stRest',br(p,now)];   /* he has let it go: he watches, breathing */
    else if(/^(WR|TE|RB)$/.test(p.pos)&&!s.runCall&&!s.carrier) w=['stSit',Math.floor(s.t*7+H(id(p),3)*4)%4]; }
  else if(ph==='done'&&q[0]==='stance'&&!holder){ if(!seenAt.has(p)||seenAt.get(p)[0]!==s.endT) seenAt.set(p,[s.endT,now]); if(now-seenAt.get(p)[1]>.25+H(id(p),9)*.8) w=after(p,s,now); }
  if(!w) return q;
  return [w[0],w[1],w[2]||q[2],q[3]]; };
const STANCE=G.STANCE={on:true,waiting,after,_tk:TK};

/* painted ahead with the rest, the ones before the snap first: they are the first thing on the field */
const X=G.PAINTX, W=X&&X.WARM; if(W){ const add=[]; const put=(v,n)=>{ for(let i=0;i<S3[n].frames().length;i++) add.push([v,n,i]); };
  ['stQB','stQBu','stWR','stWL','stRB','stTR','stTL'].forEach(n=>put('back',n)); ['stER','stEL','stLB','stCB','stDeep'].forEach(n=>put('front',n)); put('qback','stQB');
  W.unshift(...add); const late=[]; ['front','qfront','side','back','qback'].forEach(v=>['stZone','stSit','stHips','stRest','stKnees'].forEach(n=>{ for(let i=0;i<S3[n].frames().length;i++) late.push([v,n,i]); })); late.push(['front','stFair',0],['front','stFair',1],['front','stFair',2]); ['stEar','stPat'].forEach(n=>[0,1,2].forEach(i=>late.push(['front',n,i]))); W.push(...late); }
})(window);

/* ═══ A MAN WHO ISN'T SPRINTING ═══ (12-23)
   There was one way to move: the ten drawings of the sprint, played slower the slower he went, so a man easing up hung in
   the air between his steps. Now the step fits the speed: a walk, a jog, and the sprint as it was. A man giving ground
   backs up low on short steps, a quarterback drops with the ball in both hands at his chest, and the back waits for his
   hole while you hold to pick one: short quick steps, both arms round the ball, eyes up (asked for 12-05).
   Looks only. The feet are placed by how far he has really gone, so they stay put on the grass, and going from one step to
   another keeps the foot he is on. The replay the other manager sees works it out from the same places. */
(function(G){
'use strict';
const S3=G.STATES3, FL=G.FLUID3, R3=G.RUN3, OLD=G.paintedFrame, PB=G.paintedBall; if(!S3||!FL||!R3||!OLD) return;
const A=(x,y,z,px,py,pz)=>({h3:[x,y,z],p:[px,py,pz]}), on=R3.onTrunk;
/* one full stride in n drawings. st half a step's length on the grass, on = how much of the stride a foot is down, l how high it comes up,
   hy the hips, bob their rise and fall, sw how far the arms swing, back: he is going backwards */
function stride(o){ const K=[], n=o.n; for(let i=0;i<n;i++){ const u=i/n, foot=p=>{ p=((p%1)+1)%1; if(p<o.on){ const q=p/o.on; return [o.st*(1-2*q),0,q>.65?(q-.65)*2.2*o.tip:0]; } const q=(p-o.on)/(1-o.on), e=q*q*(3-2*q); return [o.st*(2*e-1)-(o.kick||0)*Math.sin(q*Math.PI)*(1-q),Math.sin(Math.pow(q,.8)*Math.PI)*o.l,q<.6?.77*o.tip*(1-q/.6):-.3*(q-.6)/.4]; };
    const v=o.back?1-u:u, hy=o.hy+o.bob*Math.cos((u*2+(o.at||0))*Math.PI*2), leg=(p,z)=>{ const [x,up,t]=foot(p), dn=Math.max(0,t); return {a:[x+(o.fx||0),-hy-.8-up-dn*.9],toe:[2.45-dn*1.1-(t<0?.2:0),.75+dn*1.5+(t<0?t*3:0)],z:[z*(o.kn||.95),z,z*1.06]}; }, c=Math.cos(v*Math.PI*2), w=o.sw||0;
    /* the arms go against the legs; bent for a jog, hanging for a walk */
    const arm=(g,z)=>o.bent?A(1.2+w*g,(g>0?4.6-3.2*g:4.6-1.8*g)+.8,(g>0?-1.8*g:.5)*z,-1,.5+.3*g,.45*z):A(.8+w*g,10.4-Math.abs(g)*.7,.6*z,-1,.2,.45*z);
    K.push(Object.assign({t:i,hip:[0,hy],lean:o.lean,tw:-c*(o.tw||0),head:o.head,R:leg(v,o.w||2.7),L:leg(v+.5,-(o.w||2.7)),aR:arm(-c,1),aL:arm(c,-1)},o.arms||{})); }
  return FL.seq(K,{fps:1}).frames; }
const carried=F=>{ F.armR={elbow:on(F,-1.6,5.2,5.4),hand:on(F,3.6,7.0,3.6),sleeve:.5}; F.ball={a:on(F,-.6,7.2,4.4),b:on(F,4.4,8.4,3.6),hh:1.95,hand:'R',flank:3.0}; return F; };
const add=(n,mk)=>{ let q=null; S3[n]={frames:()=>q||(q=mk())}; };
const JOG={n:8,st:7.4,on:.44,l:5.4,hy:-16.9,bob:-.75,at:.06,lean:.24,sw:3.9,bent:1,tw:1.5,tip:1,kick:4.2}, WALK={n:8,st:5.0,on:.6,l:2.0,hy:-17.4,bob:-.35,at:.12,lean:.09,sw:3.8,tw:.6,tip:.8}, PED={n:6,st:4.0,on:.56,l:2.8,hy:-15.5,bob:-.4,lean:.5,back:1,tip:.5,w:3.2,fx:.6,head:[.5,-.8]};
add('jog',()=>stride(JOG)); add('jogB',()=>stride(JOG).map(carried)); add('walk',()=>stride(WALK)); add('walkB',()=>stride(WALK).map(carried));
add('pedal',()=>stride(Object.assign({},PED,{sw:1.6,bent:1})));
/* the drop: the ball in both hands up by his right shoulder, where it can be seen from behind him too */
const HOLD=F=>{ F.ball={a:on(F,4.0,8.2,2.0),b:on(F,5.2,11.0,4.8),hh:1.95,hand:'both',flank:2.4}; return F; }, HARMS={aR:A(4.6,1.6,-1.2,-.6,1,.9),aL:A(4.9,1.9,7.8,-.2,1,-.5)};
add('dropB',()=>stride(Object.assign({},PED,{hy:-16.6,lean:.1,w:2.9,head:null,arms:HARMS})).map(HOLD));
/* in the pocket: the same hold, light on his feet. Standing still he held it in front of him, and from behind the ball was gone until he threw it */
add('pockB',()=>stride({n:6,st:1.5,on:.62,l:1.7,hy:-16.7,bob:-.35,at:.1,lean:.1,tip:.5,w:3.2,head:null,arms:HARMS}).map(HOLD));
/* waiting on his hole: low, quick short steps on the balls of his feet, the left arm come across over the ball */
add('patB',()=>stride({n:6,st:3.1,on:.5,l:3.4,hy:-15.4,bob:-.3,lean:.42,tip:.7,w:3.3,head:[.4,-1.0]}).map(F=>{ carried(F); F.armL={elbow:on(F,3.4,4.6,-4.6),hand:on(F,5.2,7.4,1.2),sleeve:.5}; return F; }));
/* yards to a full stride, so a planted foot stays planted: the length of the step over how long the foot is down (10.4 pixels of a man to a yard) */
const OFFS={run:.3,jog:.46,walk:.62}, len=o=>2*o.st/o.on/10.4, L={run:8/1.5,jog:len(JOG),walk:len(WALK),pedal:len(PED),pat:1.35}, N={jog:8,walk:8,pedal:6,pat:6};
const seen=new WeakMap();
/* ── a sharp turn ── (12-30) It was one picture, held: always his right foot, and a man coming down the field was shown from behind for it. Now he sinks on his feet, puts the foot on the outside of the turn out wide, and pushes off it into the new way
   (cutB, cutQ and cutS in v6-painted.js), by his own clock from the moment the game says he plants. Without the ball only: the cut you tap, the men who bite on it and the linemen stay as they were. A drawing that isn't there yet is never waited for: he runs on.
   out: the way he goes in his own eyes, 1 left (off his right foot), -1 right */
const CUTS=/^(WR|TE|RB|LB|CB|S)$/, cut3=()=>GAIT.on&&!(G.LAB&&LAB.cut3!=null&&!LAB.cut3), made=(st,f,i)=>typeof PACE==='undefined'||!PACE.on||!G.paintedHas||paintedHas(viewOf(f),st,i);
const cutPic=(f,out,k)=>{ if(f==='up'||f==='upL'||f==='down') return ['cutB',k,out>0?(f==='down'?'down':'up'):f==='down'?'downL':'upL']; return [f==='left'||f==='right'?'cutS':'cutQ',k+(out>0!==mirrored(f)?0:3),f]; };
const cutHas=q=>made(q[0],q[2],q[1]);
/* the first two, the way he faces as it starts; from then on he is seen to have turned (cutPush). His speed is taken from where he was: a man in a film carries none */
function cutGo(p,V,t){ let C=V.c; if(!C||C.u!==p.plantUntil){ const f=p.lk||p.facing, d=p.plantDir<0?-1:1, has=f=>f&&[0,1].every(k=>cutHas(cutPic(f,C.out,k))), sq=/^up/.test(f)?'up':/^down/.test(f)?'down':''; C=V.c={u:p.plantUntil,t0:t,f,d,out:p.bkp?-d:d}; C.ok=has(f); if(!C.ok&&has(sq)){ C.f=sq; C.ok=true; } }   /* from right behind (or in front) it is painted first: that one until the others are there */
  return C.ok?cutPic(C.f,C.out,t-C.t0<.04&&C.u-t>.07?0:1):null; }
/* the side a man turns over when he goes right round: the one he is on or comes out on, out of a cut the one he cuts to. (It was the one nearer the middle of the field, so half of them flashed the wrong way for a tenth of a second) */
const half=f=>/right$/i.test(f||'')?'right':/left$/i.test(f||'')?'left':'';
function sideOn(p,V,t,f){ const C=V.c; return half(V.lf)||half(f)||(C&&t>=C.t0&&t-C.u<.2?/^up/.test(C.f)===C.d>0?'left':'right':''); }
function cutPush(p,V,t,f){ const C=V.c; if(!C||!C.ok||p.plantUntil!==C.u||t<C.t0) return null; const a=Math.max(C.u,C.t0+.03); if(t<a) return cutPic(C.f,C.out,1); if(t>=a+.07||V.sp<2) return null; const q=cutPic(f,C.out,2), o=cutPic(C.f,C.out,2); return cutHas(q)?q:/^(up|down)$/.test(C.f)&&f.startsWith(C.f)&&cutHas(o)?o:null; }
G.paintedFrame=function(p,stt,fr,face,t,lift,holder,fx){ const q=OLD(p,stt,fr,face,t,lift,holder,fx); if(GAIT.on&&q[0]==='throw'&&!q[1]&&holder&&p.state==='stance') return ['pockB',Math.floor(t*7)%6,q[2],q[3]]; const cuts=q[0]==='plant'&&p.state==='run'&&!holder&&!(p.mir&&t<p.mir)&&CUTS.test(p.pos)&&cut3(); if(!GAIT.on||q[0]!=='run'&&!cuts||p.fxd) return q;
  const s=typeof GAME!=='undefined'&&GAME&&GAME.S; if(!s||!s.P||!s.P.includes(p)) return q;
  const ph=s.phase, now=ph==='live'||ph==='done'?s.t:performance.now()/1000; let V=seen.get(p); if(!V){ V={g:'run',off:0,sp:9,up:0,x:p.x,y:p.y,t:now,s}; seen.set(p,V); }
  const dt=now-V.t; if(dt<0||dt>.25){ V.x=p.x; V.y=p.y; V.t=now; V.sp=Math.hypot(p.vx||0,p.vy||0)||9; V.up=0; }
  else if(dt>.004){ const v=Math.hypot(p.x-V.x,p.y-V.y)/dt, k=Math.min(1,dt*14); if(v<16){ const w=V.sp; V.sp+=(v-V.sp)*k; V.up+=((V.sp-w)/dt-V.up)*Math.min(1,dt*10); } V.x=p.x; V.y=p.y; V.t=now; }
  if(cuts){ const c=cutGo(p,V,t); if(c) return [c[0],c[1],c[2],q[3]]; q[0]='run'; q[1]=(p.bkp?8-(p.ph||0)%8:p.ph||0)%8; q[2]=p.lk||p.facing; }
  /* turning right round he opens his hips first: a tenth of a second side on, not front one picture and back the next */
  const way=/^down/.test(q[2])?1:/^up/.test(q[2])?-1:0; if(way&&V.way&&way!==V.way){ V.tn=now; V.sd=cut3()?sideOn(p,V,t,q[2]):''; } if(way) V.way=way; V.lf=q[2]; if(now-V.tn<.1&&now>=V.tn) q[2]=V.sd||(p.x<0?'right':'left');
  const off=V.c&&!holder&&cut3()?cutPush(p,V,t,q[2]):null; if(off){ V.foot=off[1]>2?.5:0; if(off[1]%3>1) V.at=1; return [off[0],off[1],off[2],q[3]]; }
  /* holding to pick his hole: a number on the man, so the other manager's replay has it too */
  const wait=p===s.carrier&&s.press&&s.press.hold&&ph==='live'&&p.y<-.1; if(wait){ if(!V.w){ V.w=1; p.pat=1; } } else if(V.w){ V.w=0; p.pat=0; }
  const v=V.sp, was=V.g; let g=p.pat&&ph==='live'?'pat':p.bkp?'pedal':V.up>5?'run':v<(was==='walk'?2.7:2.1)?'walk':v<(was==='jog'||was==='walk'?5.4:4.7)?'jog':'run';
  if(p.bkp&&v<.5) g='pedal'; const d=(p.ph||0)/(p.bkp?1.1:1.5); if(g!==was){ V.off=V.off+(V.d0!=null?V.d0:d)/L[was]-d/L[g]; V.g=g; } V.d0=d; if(V.at){ V.at=0; if(OFFS[g]!=null) V.off=OFFS[g]+V.foot-d/L[g]; }   /* and he runs on out of the push: that foot has just left the grass */
  let u=d/L[g]+V.off; u-=Math.floor(u); if(g==='run') return V.off?['run',u*8,q[2],q[3]]:q;
  /* the ball is painted in unless the engine is showing it somewhere else just now (the snap, a pitch, a bobble) */
  const ball=holder&&!(s.bobble&&s.bobble.r===p&&s.t-s.bobble.t0<.45)&&!(p===s.QB&&s.snapV&&ph==='live'&&s.t<s.snapV.d)&&!(s.pitchV&&p===s.carrier&&s.t-s.pitchV.t0<.32);
  const n=g==='pat'?(ball?'patB':'jog'):g==='pedal'?(ball?'dropB':'pedal'):ball?g+'B':g, k=g==='pat'&&!ball?8:N[g];
  return [n,Math.min(k-1,Math.floor(u*k)),q[2],q[3]]; };
const GAIT=G.GAIT={on:true,L}, BALLED=new Set(['jogB','walkB','dropB','patB','pockB']);
G.paintedBall=function(st,f){ return BALLED.has(st)||PB(st,f); };
/* painted ahead after everything a play always needs */
const X=G.PAINTX; if(X&&X.WARM) for(const [n,k,vs] of [['jog',8,['back','front','side','qback','qfront']],['dropB',6,['back']],['pockB',6,['back']],['pedal',6,['front']],['walk',8,['front','back','qfront','side']],['jogB',8,['back','side','qback']],['patB',6,['back','side','qback']]]) for(const v of vs) for(let i=0;i<k;i++) X.WARM.push([v,n,i]);
})(window);
