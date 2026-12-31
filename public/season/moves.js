/* ═══ GFL SEASONS: THE CONTACT ═══ (12-23)
   More ways for two men to meet. The game still decides who wins, where the runner goes down, how long a scene lasts and
   what happens next; this file only says what it looks like. When a tackle, a truck or a stiff arm starts, one of several
   drawings of it is picked from where the two men are, how fast they are going and how strong they are, and its name is
   kept on the scene (S.fx.v, S.seq.v), so a film of the play shows the very same one. An old film without it shows the
   old scene.
   HOW A SCENE IS WRITTEN HERE. Each man has a list of moments. A moment says where his hips are, how he leans, tips, twists
   and faces, where each foot is and where each hand is. A foot can be planted: it stays on that blade of grass while the body
   goes over it. A hand can be put ON the other man (his waist, his chest, his knee, his ankle), so arms connect whatever the
   two bodies do. The knees and elbows are worked out with limbs of their real length. Then it is painted like every other
   player: same body, same size, same palette, from all eight ways he can face.
   It loads after painted.js and before engine.js, and hooks in by wrapping what they already call. No network, no storage. */
(function(){
'use strict';
const W=window, P=W.PAINTED, B3=W.BODY3, FL=W.FLUID3, S3=W.STATES3;
if(!P||!B3||!FL||!S3||!W.drawScene) return;
const DK=B3.DK, DROP=.9, TH=9.0, SHN=8.6, UPR=6.0, FOR=5.5, LEG=(TH+SHN)*.995, ARM=(UPR+FOR)*.995, Q8=Math.PI/4;
const cl=(v,a,b)=>v<a?a:v>b?b:v, ez=s=>s*s*(3-2*s), hyp=Math.hypot;
/* a smooth path through one number's keys (as the painted falls use: never overshoots, keeps moving through a key) */
const path=FL.path;

/* ── a man's body at one moment, in his own frame: x forward, y down (0 the grass), z to his right ── */
function trunk(b){ const l=b.l, r=b.r, cr=Math.cos(r), sr=Math.sin(r), fw=[Math.cos(l),Math.sin(l),0], up=[Math.sin(l)*cr,-Math.cos(l)*cr,sr], lat=[0,sr,cr], H=[0,-b.h,0];
  const T=(a,c,z)=>[H[0]+fw[0]*a+up[0]*c, H[1]+fw[1]*a+up[1]*c+lat[1]*(z||0), up[2]*c+lat[2]*(z||0)];
  const th=Math.asin(cl(b.w/5.5,-.95,.95)), Sc=T(.18,10.8), sn=Math.sin(th)*5.5, cs=Math.cos(th)*5.5;
  const sh=s=>[Sc[0]+s*fw[0]*sn, Sc[1]+s*fw[1]*sn+s*lat[1]*cs, Sc[2]+s*lat[2]*cs];
  return {fw,up,lat,H,T,sR:sh(1),sL:sh(-1),head:T(.79,15.3)}; }
/* two bones from A to C (C brought in if it is out of reach), the middle joint toward the pole p */
function bones(A,C,l1,l2,p){ let d=[C[0]-A[0],C[1]-A[1],C[2]-A[2]], n=hyp(d[0],d[1],d[2])||.01; const mx=(l1+l2)*.995; if(n>mx){ d=d.map(v=>v*mx/n); n=mx; } const mn=Math.abs(l1-l2)+1.2; if(n<mn){ d=d.map(v=>v*mn/n); n=mn; }
  const u=d.map(v=>v/n), a=(l1*l1-l2*l2+n*n)/(2*n), ht=Math.sqrt(Math.max(0,l1*l1-a*a)), k=p[0]*u[0]+p[1]*u[1]+p[2]*u[2]; let q=[p[0]-k*u[0],p[1]-k*u[1],p[2]-k*u[2]], m=hyp(q[0],q[1],q[2]);
  if(m<.05){ q=[-u[1]*u[0],1-u[1]*u[1],-u[1]*u[2]]; m=hyp(q[0],q[1],q[2])||1; }
  return [[A[0]+u[0]*a+q[0]/m*ht,A[1]+u[1]*a+q[1]/m*ht,A[2]+u[2]*a+q[2]/m*ht],[A[0]+d[0],A[1]+d[1],A[2]+d[2]]]; }
/* his frame to the scene's and back (x the way the scene goes, z to its right) */
const out=(b,p)=>{ const c=Math.cos(b.u*Q8), s=Math.sin(b.u*Q8); return [b.x+p[0]*c-(p[2]||0)*s, p[1], b.z+p[0]*s+(p[2]||0)*c]; };
const inn=(b,p)=>{ const c=Math.cos(b.u*Q8), s=Math.sin(b.u*Q8), X=p[0]-b.x, Z=p[2]-b.z; return [X*c+Z*s, p[1], -X*s+Z*c]; };

/* ═══ FROM MOMENTS TO FRAMES ═══
   k: {t, x,z (where his hips are over), h (hips off the grass), l lean, r tip to his right, w shoulders' twist (right one
   forward), u turned to his right in eighths, hd head nudge [x,y,z], hit (a landing), R/L feet, a/b right and left hand}
   A number left out is simply passed through. A foot: [forward, off the grass, right] from under his hips at that moment, or
   'p' where it was (['p',h] with the heel up h). A hand: [forward, down, right, pole] from its shoulder; {on:[f,up,r]} a
   point of the other man's trunk; {at:'kR'} his knee or ankle; {gr:[f,h,r]} a spot on the grass; 'ball' tucked round it. */
const NUM=['x','z','h','l','r','w','u','bl'];
function build(V){ if(V.fr) return V.fr;
  const roles=['B','A','C'].filter(r=>V[r]), M={};
  for(const r of roles){ const K=V[r].k, m=M[r]={K,ch:{},ball:V[r].ball,o:V[r].o};
    for(const n of NUM){ const ks=K.filter(k=>k[n]!=null), ts=ks.map(k=>k.t), hits=ks.map(k=>!!k.hit); m.ch[n]=ks.length?path(ts,ks.map(k=>k[n]),n==='h'||n==='l'||n==='r'?hits:null):()=>0; }
    for(const i of [0,1,2]){ const ks=K.filter(k=>k.hd); m.ch['hd'+i]=ks.length?path(ks.map(k=>k.t),ks.map(k=>k.hd[i]||0)):()=>0; }
    const at=t=>{ const b={}; for(const n of NUM) b[n]=m.ch[n](t); b.hd=[m.ch.hd0(t),m.ch.hd1(t),m.ch.hd2(t)]; return b; }; m.at=at;
    /* the feet, as spots in the scene */
    m.ft={}; for(const s of ['R','L']){ const L=[]; K.forEach(k=>{ const f=k[s]; if(f==null) return; const pr=L[L.length-1];
        if(f==='p'||f[0]==='p') L.push({t:k.t,p:[pr.p[0],-(f[1]!=null&&f!=='p'?f[1]:1),pr.p[2]]}); else { const b=at(k.t), q=out(b,[f[0],-f[1],f[2]!=null?f[2]:(s==='R'?2.4:-2.4)]); L.push({t:k.t,p:q}); } }); m.ft[s]=L; }
    m.hn={}; for(const s of ['a','b']){ const L=[]; K.forEach(k=>{ let f=k[s]; if(f==null) return; if(f.gr){ const b=at(k.t); f={sp:out(b,[f.gr[0],-(f.gr[1]||.9),f.gr[2]||0]),pole:f.pole}; } L.push({t:k.t,f}); }); m.hn[s]=L; }
    m.sp={}; }
  const seg=(L,t)=>{ let i=0; while(i<L.length-1&&t>=L[i+1].t) i++; const A=L[i], B=L[Math.min(L.length-1,i+1)]; return [A,B,B===A?0:cl((t-A.t)/Math.max(1e-6,B.t-A.t),0,1)]; };
  const foot=(m,s,t)=>{ const [A,B,q]=seg(m.ft[s],t), e=ez(q)*.7+q*.3, d=hyp(B.p[0]-A.p[0],B.p[2]-A.p[2]), low=A.p[1]>-3.6&&B.p[1]>-3.6, lift=low&&d>2?Math.min(3.6,d*.28)*Math.sin(Math.PI*q):0; return [A.p[0]+(B.p[0]-A.p[0])*e,A.p[1]+(B.p[1]-A.p[1])*e-lift,A.p[2]+(B.p[2]-A.p[2])*e]; };
  /* one hand's aim at this moment, in his own frame: [point, how fixed it is (0 free, 1 held on something), pole] */
  const aim=(m,b,T,f,s,oth)=>{ const sd=s==='a'?1:-1, Sh=sd>0?T.sR:T.sL;
    if(f==='ball') return [T.T(3.6,7.0,sd*3.6),1,null];
    if(f==='cover') return [T.T(5.0,7.6,sd*1.2),.8,[-.2,.7,sd]];
    if(!Array.isArray(f)&&(f.on||f.at)){ const o=oth[f.of||(m===M.B?'A':'B')]; let q=f.on?out(o.b,o.T.T(f.on[0],f.on[1],f.on[2])):o.pt[f.at].slice(); if(f.o) q=[q[0]+f.o[0],q[1]+f.o[1],q[2]+f.o[2]]; return [inn(b,q),1,f.pole]; }
    if(f.sp) return [inn(b,f.sp),1,f.pole];
    return [[Sh[0]+f[0],Sh[1]+f[1],Sh[2]+f[2]],0,f[3]]; };
  const fps=V.fps||30, st1=Math.round(120/fps), len=V.len, H=1/120, n=Math.round(len*120), frames=[]; let last=null, lastT=-1;
  for(let i=0;i<=n;i++){ const t=Math.min(len,i*H), st={};
    for(const r of roles){ const m=M[r], b=m.at(t), T=trunk(b), g={b,T,pt:{}};
      for(const s of ['R','L']){ const sg=s==='R'?1:-1, hp=[T.H[0],T.H[1]+T.lat[1]*sg*2.1,T.lat[2]*sg*2.1], C=inn(b,foot(m,s,t)); C[1]=Math.min(-.9,C[1]);
        const [kn,an]=bones(hp,C,TH,SHN,[T.fw[0]+.05,T.fw[1],T.lat[2]*sg*.22]); kn[1]=Math.min(-1.7,kn[1]); an[1]=Math.min(-.9,an[1]);
        /* the foot at the end of the shin: flat on the grass when it stands on it, else hanging off it */
        const sx=an[0]-kn[0], sy=an[1]-kn[1], sl=hyp(sx,sy)||1, d=[sx/sl,sy/sl], flat=an[1]>-1.7&&d[1]>.35&&Math.abs(b.r)<.9; let to;
        if(flat) to=[2.4,.75]; else { const up=an[1]<-1.7&&an[1]>-4.6&&d[1]>.25&&Math.abs(b.r)<.9, pf=up?.95:.55; to=[d[1]*Math.cos(pf)+d[0]*Math.sin(pf),-d[0]*Math.cos(pf)+d[1]*Math.sin(pf)].map(v=>v*2.5); }
        const toe=[an[0]+to[0],Math.min(-.15,an[1]+to[1]),an[2]];
        g['leg'+s]={knee:kn,ankle:an,toe}; g.pt['k'+s]=out(b,kn); g.pt['a'+s]=out(b,an); }
      g.pt.hd=out(b,T.head); st[r]=g; }
    for(const r of roles){ const m=M[r], g=st[r];
      for(const s of ['a','b']){ const sd=s==='a'?1:-1, Sh=sd>0?g.T.sR:g.T.sL, [A,B,q]=seg(m.hn[s],t), e=ez(q)*.6+q*.4, x=aim(m,g.b,g.T,A.f,s,st), y=B===A?x:aim(m,g.b,g.T,B.f,s,st);
        const w=x[1]+(y[1]-x[1])*e, raw=[0,1,2].map(j=>x[0][j]+(y[0][j]-x[0][j])*e-Sh[j]), p0=x[2]||[-.5,.8,sd*.55], p1=y[2]||[-.5,.8,sd*.55], pole=[0,1,2].map(j=>p0[j]+(p1[j]-p0[j])*e);
        /* a free hand trails the body on a light spring; a hand that holds something does not let go */
        let sp=m.sp[s]; if(!sp) sp=m.sp[s]={p:raw.slice(),v:[0,0,0]}; else for(let j=0;j<3;j++){ const wn=2*Math.PI*8.5; sp.v[j]+=(wn*wn*(raw[j]-sp.p[j])-1.35*wn*sp.v[j])*H; sp.p[j]+=sp.v[j]*H; }
        const o=[0,1,2].map(j=>sp.p[j]*(1-w)+raw[j]*w), tgt=[Sh[0]+o[0],Math.min(-.8,Sh[1]+o[1]),Sh[2]+o[2]];
        const isB=(A.f==='ball'&&B.f==='ball');
        let [el,ha]=isB?[g.T.T(-1.6,5.2,sd*5.4),g.T.T(3.6,7.0,sd*3.6)]:bones(Sh,tgt,UPR,FOR,pole); el[1]=Math.min(-1.2,el[1]); ha[1]=Math.min(-.8,ha[1]);
        g['arm'+(sd>0?'R':'L')]={elbow:el,hand:ha,sleeve:.5}; } }
    if(i%st1===0||(i===n&&!V.loop)){ /* thirty looks a second; one that has hardly moved since the last picture is the same picture */
      const F={t}; let mv=0; for(const r of roles){ const g=st[r], b=g.b, T=g.T, f={hip:[0,-b.h],lean:b.l,roll:b.r,tw:b.w,legR:g.legR,legL:g.legL,armR:g.armR,armL:g.armL,head:[T.head[0]+b.hd[0],Math.min(-2.6,T.head[1]+b.hd[1]),T.head[2]+b.hd[2]]};
          if(M[r].ball){ const s=M[r].ball; f.ball={a:T.T(-.6,7.2,s*4.4),b:T.T(4.4,8.4,s*3.6),hh:1.95,hand:s>0?'R':'L',flank:s*3.0};
            if(b.bl>.02){ const h=(s>0?g.armR:g.armL).hand, e=(s>0?g.armR:g.armL).elbow, k=b.bl, n=hyp(h[0]-e[0],h[1]-e[1],h[2]-e[2])||1, up=[(h[0]-e[0])/n,(h[1]-e[1])/n,(h[2]-e[2])/n], c=[h[0]+up[0]*1.4,h[1]+up[1]*1.4,h[2]+up[2]*1.4], lp=(p,q)=>[0,1,2].map(j=>p[j]+(q[j]-p[j])*k);
              f.ball.a=lp(f.ball.a,[c[0]-2.7,c[1]+.5,c[2]]); f.ball.b=lp(f.ball.b,[c[0]+2.7,c[1]-.5,c[2]]); if(k>.5) f.ball.flank=0; } }
          F[r]={f,x:b.x,z:b.z,u:b.u,h:b.h};
          if(last){ const o=last[r].f, D=(p,q)=>hyp(p[0]-q[0],p[1]-q[1],(p[2]||0)-(q[2]||0)); mv=Math.max(mv,D(f.hip,o.hip),D(f.head,o.head),D(f.armR.hand,o.armR.hand),D(f.armL.hand,o.armL.hand),D(f.legR.ankle,o.legR.ankle),D(f.legL.ankle,o.legL.ankle),D(f.legR.knee,o.legR.knee),D(f.legL.knee,o.legL.knee),Math.abs(b.u-last[r].u)*6,Math.abs(b.r-o.roll)*8,Math.abs(b.l-o.lean)*8); } }
      if(!last||mv>.55||(i===n&&mv>.2)){ F.i=frames.length; frames.push(F); last=F; } } }
  /* where each man is, moment by moment (his travel stays smooth between two pictures) */
  V.fr={frames,pos:r=>t=>{ const m=M[r], u=Math.min(len,t); return [m.ch.x(u),m.ch.z(u)]; },at:t=>{ let a=0,b=frames.length-1; while(a<b){ const m=(a+b+1)>>1; if(frames[m].t<=t+1e-6) a=m; else b=m-1; } return a; },roles};
  return V.fr; }

/* ═══ PAINTING ═══ */
const RING=[['side',1],['qfront',1],['front',1],['qfront',-1],['side',-1],['qback',-1],['back',1],['qback',1]];
/* the same man in a mirror: his right for his left. A picture shown flipped is painted from this, so near stays near */
const mz=p=>[p[0],p[1],-(p[2]||0)], mo=(o)=>{ const q={}; for(const k in o) q[k]=Array.isArray(o[k])?mz(o[k]):o[k]; return q; };
const mir=F=>({...F,roll:-F.roll,tw:-F.tw,yaw:-(F.yaw||0),legR:mo(F.legL),legL:mo(F.legR),armR:mo(F.armL),armL:mo(F.armR),head:mz(F.head),ball:F.ball?{...F.ball,a:mz(F.ball.a),b:mz(F.ball.b),hand:F.ball.hand==='R'?'L':'R',flank:-F.ball.flank}:undefined});
const PICS=new Map(), IMGS=new Map(), KEEP=600;
/* one man of one frame, seen from one of the eight ways: parts and tones, cut to his own outline */
function picOf(key,F,view){ let e=PICS.get(key); if(e) return e;
  const v=B3.V[view], cy=Math.cos(F.yaw||0), sy=Math.sin(F.yaw||0), pj=p=>{ const z=p[2]||0, x=p[0]*cy-z*sy, zz=p[0]*sy+z*cy; return B3.prj(v,view==='side'?[p[0],p[1],0]:[x,p[1],zz]); };
  const pts=[F.head,F.hip,F.legR.knee,F.legR.ankle,F.legR.toe,F.legL.knee,F.legL.ankle,F.legL.toe,F.armR.elbow,F.armR.hand,F.armL.elbow,F.armL.hand].map(pj); if(F.ball) pts.push(pj(F.ball.a),pj(F.ball.b));
  const T=trunk({l:F.lean,r:F.roll,w:F.tw,h:-F.hip[1]}); pts.push(pj(T.sR),pj(T.sL),pj(T.T(-4,9,0)),pj(T.T(4.6,9,0)));
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; for(const p of pts){ x0=Math.min(x0,p[0]); x1=Math.max(x1,p[0]); y0=Math.min(y0,p[1]); y1=Math.max(y1,p[1]); }
  const X=Math.ceil(7-x0), Y=Math.ceil(7-y0), size={X,Y,W:X+Math.ceil(x1+7),H:Y+Math.ceil(y1+6)};
  e=W.sameDrawing?W.sameDrawing(F,view,{m:1},()=>({pic:B3.drawView(F,view,{size}),x0,x1,y0,y1,X,Y,W:size.W,H:size.H,key})):{pic:B3.drawView(F,view,{size}),x0,x1,y0,y1,X,Y,W:size.W,H:size.H,key}; PICS.set(key,e); return e; }   /* (12-30) the size comes from the body and the view, so the same body the same way is the same picture (v6-painted.js); key: the name it was first made under, its colouring goes by that */
function imgOf(key,e,k,si){ const c=KIT[k], kk=c||PICS; let by=IMGS.get(kk);
  if(!by){ shelf(IMGS,300); by=new Map(); IMGS.set(kk,by); }
  const ik=(e.key||key)+'|'+si; let im=by.get(ik); if(!im){ im=P.color(e.pic,c,SKIN[si]); by.set(ik,im); if(by.size>KEEP) by.delete(by.keys().next().value); } else if(by.size>KEEP*.75){ by.delete(ik); by.set(ik,im); } return im; }   /* (12-27) full: the one nobody has looked at for longest goes. It used to be all of them, in the middle of a play */
const flushOld=W.paintedFlush; W.paintedFlush=()=>{ if(flushOld) flushOld(); IMGS.clear(); };

const VAR={};
/* the scene's way (0 right, clockwise by eighths) and which way it lies as it ends: men running straight up or down the
   screen go down at a slant, because a body lying straight up the screen reads as a short man standing */
const slantOf=d=>d===6?1:d===2?-1:0;
const smooth=(t,a,b)=>ez(cl((t-a)/Math.max(1e-6,b-a),0,1));
/* where the engine's own scene (its name, its way) leaves the runner, in sprite px on the screen */
function engEnd(kind,sdir,role){ const sc=SCENES[kind], v=sdir==='up'||sdir==='down', ds=sceneDir(sdir), e=sceneAt(sc[role].k,sc.len)[11]; return v?[role==='A'?(sc.wide||9):0,-ds*e*DK]:[ds*e,0]; }
/* a man's spot on the screen at a moment, from the scene's own spot, before the last correction */
function spot(V,E,r,t){ const fl=E.fl?1:0, d=E.dr!=null?E.dr:fl?(4-E.d8+8)%8:E.d8, sl=V.flat?0:slantOf(d)*smooth(t,V.turn?V.turn[0]:.12,V.turn?V.turn[1]:.5), [x,z]=V.still?[0,0]:V.fr.pos(r)(t);
  let ox=0, oz=0; if(r==='A'&&E.ox!=null){ const k=1-cl(t/(V.ease||.17),0,1); ox=E.ox*k*k; oz=E.oz*k*k; }
  else if(r==='C'&&E.cx!=null){ const k=1-cl(t/.3,0,1); ox=E.cx*k*k; oz=E.cz*k*k; }
  const th=(d+sl)*Q8, c=Math.cos(th), s=Math.sin(th), X=x+ox, Z=z+oz; return {sx:(X*c-Z*s)*(fl?-1:1),sy:(X*s+Z*c)*DK,d,sl,fl}; }
/* how far the runner has to be moved over so he ends exactly where the game puts him */
const CORR=new WeakMap();
function corr(V,E,t){ if(V.one) return [0,0]; let q=CORR.get(E); if(!q){ const end=engEnd(E.kind||E.name,E.sdir,'B'), g=spot(V,E,'B',V.len); q={x:end[0]-g.sx,y:end[1]-g.sy}; CORR.set(E,q); } const k=smooth(t,.02,V.len*.72); return [q.x*k,q.y*k]; }
const FACES=['right','downRight','down','downLeft','left','upLeft','up','upRight'];
const turnIdx=(s,u)=>{ const e=s.d+s.sl+u, n=Math.round(e); return {n:((n%8)+8)%8,res:(e-n)*Q8}; };
/* the way he faces once the scene is over, in the game's own words */
const faceEnd=(V,E,r)=>{ const g=spot(V,E,r,V.len), f=V.fr.frames[V.fr.frames.length-1][r], n=turnIdx(g,f.u).n; return FACES[g.fl?(4-n+8)%8:n]; };
/* (12-24) BEHIND A KICK both lines go at once, and every man of them shows a picture that may never have been painted. paintEasy(true) before they are drawn: this frame spends about three thousandths of a
   second on new ones, a man whose picture has to wait keeps the one he had (or his stance), and it is painted in one of the next frames. paintEasy(false) after: everywhere else nothing waits */
let EASY=null, EMAN=null; W.paintEasy=on=>{ EASY=on?0:null; };
/* (12-27) ONE FRAME IS ONE PICTURE: how far over he is turned (slantOf) is that of the frame. It was that of the very moment, so the same frame was painted again and again a hair apart, and nothing made ahead was ever the one asked for */
const turnAt=(V,E,i,u)=>{ const d=E.dr!=null?E.dr:E.fl?(4-E.d8+8)%8:E.d8; return turnIdx({d,sl:V.flat?0:slantOf(d)*smooth(V.fr.frames[i].t+.0005,V.turn?V.turn[0]:.12,V.turn?V.turn[1]:.5)},u); };
const nameOf=(V,r,i,a,nb)=>V.name+'|'+r+'|'+i+'|'+a.n+'|'+Math.round(a.res*50)+(nb?'|n':'');
function bodyOf(key,q,a,nb){ const [view,m]=RING[a.n]; let F=q.f; if(Math.abs(a.res)>.04&&view!=='side') F={...F,yaw:a.res}; if(nb) F={...F,ball:undefined}; if(m<0) F=mir(F); return picOf(key,F,view); }
function drawVar(ctx,V,E,t,x,y,s,who,noBall,big){ build(V); const i=V.fr.at(Math.min(t,V.len)), fr=V.fr.frames[i], co=corr(V,E,t), it=[];
  for(const r of V.fr.roles){ if(!who[r]) continue; const g=spot(V,E,r,t), q=fr[r], a=turnAt(V,E,i,q.u), [view,m]=RING[a.n], nb=q.f.ball&&noBall, key=nameOf(V,r,i,a,nb), im=EMAN&&IMGS.get(KIT[who[r].k]);
    if(EMAN&&EASY>=3&&!(PICS.has(key)&&im&&im.has(PICS.get(key).key+'|'+who[r].si))){ const w=EMAN.kp; if(!w||w.k!==who[r].k) return 'wait'; it.push({...w,bx:x+(g.sx+co[0])*s,gy:y+(g.sy+co[1])*s}); continue; }
    const t0=EMAN?performance.now():0; const e=PICS.get(key)||bodyOf(key,q,a,nb);
    it.push({r,e,key,mx:m*(g.fl?-1:1),bx:x+(g.sx+co[0])*s,gy:y+(g.sy+co[1])*s,h:q.h,view,k:who[r].k,si:who[r].si}); if(EMAN){ EMAN.kp=it[it.length-1]; imgOf(key,e,who[r].k,who[r].si); EASY+=performance.now()-t0; } }
  { let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; for(const {e,mx,bx,gy} of it){ const a=bx+Math.min(mx*e.x0,mx*e.x1)*s, b=bx+Math.max(mx*e.x0,mx*e.x1)*s; x0=Math.min(x0,a); x1=Math.max(x1,b); y0=Math.min(y0,gy+e.y0*s); y1=Math.max(y1,gy+e.y1*s); } W.drawScene.box=it.length?{x0:x0-4*s,x1:x1+4*s,y0:y0-5*s,y1}:null; }
  /* who is in front: on their feet the man nearer to us; in the pile, whoever the scene lays on top */
  const top=V.top?V.top.filter(q=>t>=q[0]).pop():null, rank={}; (top?top[1]:'BCA').split('').forEach((r,j)=>rank[r]=j);
  const near=!top||!top[2]; it.sort((a,b)=>near&&Math.abs(a.gy-b.gy)>2.4*s?a.gy-b.gy:rank[a.r]-rank[b.r]);
  /* the shadows go under both of them; (12-30) first the large ones of the light (big: a scene; a man alone has had his from the engine) */
  if(big&&typeof GAME!=='undefined'&&GAME&&GAME.ground&&GAME.ground.under) for(const {bx,gy,h} of it) GAME.ground.under(ctx,bx,gy,h,s);
  for(const {e,mx,bx,gy,h,view} of it){ const lo=Math.min(mx*e.x0,mx*e.x1)*s, hi=Math.max(mx*e.x0,mx*e.x1)*s, low=h<9; ctx.fillStyle='rgba(0,0,0,.4)';
    if(low&&view!=='side'){ ctx.globalAlpha=.6; ctx.beginPath(); ctx.ellipse(bx+(lo+hi)/2,gy+(e.y0+e.y1)/2*s+3*s,(hi-lo)*.4+s,Math.max(2*s,(e.y1-e.y0)*.3*s),0,0,Math.PI*2); ctx.fill(); ctx.globalAlpha=1; }
    else { const w=low?1:.72, c=(lo+hi)/2, hw=(hi-lo)/2*w+2*s; ctx.fillRect(Math.round(bx+c-hw),Math.round(gy-s),Math.round(hw*2),Math.round(2*s)); } }
  for(const q of it){ const im=imgOf(q.key,q.e,q.k,q.si); ctx.save(); ctx.imageSmoothingEnabled=false; ctx.translate(Math.round(q.bx),Math.round(q.gy)); if(q.mx<0) ctx.scale(-1,1); ctx.drawImage(im,-q.e.X*s,-q.e.Y*s,q.e.W*s,q.e.H*s); ctx.restore(); }
  return null; }
const sceneOld=W.drawScene;
W.drawScene=function(ctx,kind,t,x,y,dir,s,who){ const E=who&&who.sc, V=E&&E.v&&VAR[E.v]; if(!V||!M.on) return sceneOld(ctx,kind,t,x,y,dir,s,who);
  return drawVar(ctx,V,E,t,x,y,s,{B:who.B,A:who.A,C:who.C},who.nb,1); };

/* ═══ THE TACKLES ═══
   B is the man with the ball, A the tackler, C a second one. x runs the way the scene goes. */
const def=(name,o)=>{ o.name=name; VAR[name]=o; };
/* a runner in mid stride with the ball tucked, and a man closing on him */
const RUN0=o=>({t:0,x:0,z:0,u:0,h:17.2,l:.36,r:0,w:1.2,R:[6.6,1,2.2],L:[-7.6,3.8,-2.2],a:'ball',b:[4.6,3.4,-1.2],...o});
const CLOSE=o=>({t:0,z:0,u:0,h:15.6,l:.62,r:0,w:0,R:[-6.6,3.4,2.4],L:[6.4,1,-2.4],a:[7.2,2.4,-1],b:[6.8,2.8,1],...o});
/* caught from behind round the waist, pulled back and sat down into the man's lap */
def('drag',{len:1.12,top:[[0,'BA'],[.34,'AB',1]],
  B:{ball:1,k:[RUN0(),
    {t:.11,x:4.2,h:16.9,l:.22,w:-1.2,L:[5.8,2.2,-2.2],R:['p',2.4],b:[1.6,-2.4,-5.6],hd:[.6,.2]},
    {t:.24,x:7.4,h:16.2,l:-.12,w:-2.4,L:[6.4,1,-2.6],R:['p',3.6],b:[-1.2,-8.2,-5.2],hd:[-.4,.4]},
    {t:.4,x:8.4,h:11.6,l:-.5,r:.12,w:-1.6,L:'p',R:[6.6,2.2,3],b:[1.8,-9,-4.6],hd:[-.6,.5]},
    {t:.54,hit:1,x:8.6,h:4.6,l:-.92,r:.16,w:-.6,L:[10.6,3.4,-2.6],R:[11.4,5.4,3],b:[4,-6.6,-5.4],hd:[-.4,.8]},
    {t:.7,x:8.9,h:3.8,l:-1.22,r:.1,w:0,L:[13.8,2.2,-2.8],R:[10.6,3.2,3.2],b:[5.2,1.2,-3],hd:[.2,.2]},
    {t:1.12,x:9,h:3.5,l:-1.3,r:.08,L:[15.4,1.1,-2.8],R:[10.2,1.1,3.2],b:'cover',hd:[.4,0]}]},
  A:{k:[CLOSE({x:-13.5}),
    {t:.11,x:-6.4,h:14.2,l:.78,L:'p',R:[5.6,1.4,3.4],a:{on:[3.4,3.6,2.4]},b:{on:[3.4,4.4,-2.2]},hd:[.3,.2]},
    {t:.24,x:-3.4,h:11.8,l:.5,L:[3.8,1.2,-3.4],R:'p',a:{on:[3.6,4.6,1.6]},b:{on:[3.6,5.4,-1.6]},hd:[-.4,-.2]},
    {t:.4,x:-3.6,h:7.4,l:.02,L:'p',R:[7.6,1,3.8],a:{on:[3.8,5.4,1.4]},b:{on:[3.8,6.2,-1.4]},hd:[-.6,-.2]},
    {t:.54,hit:1,x:-4.4,h:3.7,l:-.4,L:[9.4,1.6,-4.2],R:[11,1.6,4.6],a:{on:[4,6,1.2]},b:{on:[4,6.8,-1.4]},hd:[-.6,-.3]},
    {t:.7,x:-4.9,h:3.4,l:-.72,L:[11.6,1.1,-4.6],R:[13.2,1.1,5],a:{on:[4,6,1.2]},b:{on:[4,6.8,-1.4]},hd:[-.2,-.4]},
    {t:1.12,x:-5,h:3.4,l:-.82,L:[12,1.1,-4.8],R:[13.4,1.1,5.2],a:{on:[4,6,1.2]},b:{on:[4,6.8,-1.4]},hd:[.4,-.4]}]}});
/* a dive at the ankles: he has hold of the back foot, and the runner stumbles, reaches and goes down on his chest */
def('ankle',{len:1.1,top:[[0,'AB']],
  B:{ball:1,k:[RUN0(),
    {t:.1,x:4.6,h:16.6,l:.5,w:-1,R:'p',L:[-9.4,5.2,-2.2],b:[2.6,1.6,-4.2]},
    {t:.21,x:8,h:14.6,l:.86,w:-2.2,R:['p',2.6],L:[-12.6,3.2,-2.2],b:[7.8,-3.6,-3.6],hd:[.8,-.4]},
    {t:.34,x:10.6,h:9.8,l:1.12,w:-1.8,R:[4.6,1.2,2.6],L:'p',b:[9.4,1.2,-3],hd:[1,-.6]},
    {t:.47,hit:1,x:12.6,h:4.4,l:1.52,w:-.8,R:[-10.6,5.6,2.6],L:[-15.2,3.6,-2.4],b:[10.2,3,-2.2],hd:[.6,-.4]},
    {t:.62,x:13.6,h:3.5,l:1.56,w:0,R:[-14.8,4,2.6],L:[-16.4,1.6,-2.4],b:[10.4,2.8,-2],hd:[.8,-.6]},
    {t:1.1,x:14,h:3.4,l:1.55,R:[-16.3,1,2.7],L:[-16.5,1,-2.6],b:[9.2,2.9,-2.4],hd:[.6,-.1]}]},
  A:{k:[CLOSE({x:-18.5,z:-1.6,h:14.6,l:.86,a:[8.8,3.4,-1.2],b:[8.4,3.8,1.2]}),
    {t:.09,x:-14.6,z:-1.8,h:11,l:1.24,L:['p',3],R:[-13.4,6.4,2.4],a:[10.4,2.6,-1],b:[10.2,3,1],hd:[.8,-1.2]},
    {t:.19,hit:1,x:-13.4,z:-2,h:4.6,l:1.52,L:[-14.6,6,-2.4],R:[-14.8,7.6,2.4],a:{at:'aL',o:[-.8,-.6,1.4]},b:{at:'aL',o:[-1.4,-.4,-1.2]},hd:[.8,-1.4]},
    {t:.34,x:-11.4,h:3.6,l:1.54,L:[-16,3.6,-2.6],R:[-16,4.4,2.6],a:{at:'aL',o:[-.8,-.6,1.4]},b:{at:'aL',o:[-1.4,-.4,-1.2]},hd:[.6,-1.2]},
    {t:.62,x:-10.2,h:3.4,l:1.55,L:[-16.5,1,-2.8],R:[-16.4,1.4,2.8],a:{at:'aL',o:[-1,-.6,1.4]},b:{at:'aL',o:[-1.6,-.4,-1.2]},hd:[.5,-1]},
    {t:1.1,x:-10,h:3.4,l:1.55,L:[-16.5,1,-2.8],R:[-16.4,1,2.8],a:{at:'aL',o:[-1.4,-.6,1.4]},b:{at:'aL',o:[-2,-.4,-1.2]},hd:[.5,-.6]}]}});
/* met head on by a stronger man: stood up, walked back a step and a half, and put down on his back with the man on top */
def('front',{len:1.16,top:[[0,'BA'],[.5,'BA',1]],
  B:{ball:1,k:[RUN0(),
    {t:.09,x:2.2,h:16.2,l:.5,R:'p',L:[-6.4,2.6,-2.4],b:[5.2,1.4,-3.4],hd:[.8,.4]},
    {t:.21,x:.6,h:16.6,l:.16,w:-1.4,R:['p',2],L:'p',b:[4.6,-3.4,-4.6],hd:[1,.8]},
    {t:.34,x:-3.4,h:16.4,l:-.1,w:.6,R:'p',L:[-7.6,2.6,-2.6],b:[3,-6.4,-4.8],hd:[.6,.6]},
    {t:.48,x:-6.8,h:13.6,l:-.42,w:1,R:[3.2,1.6,2.6],L:'p',b:[2.4,-8.2,-4.6],hd:[-.4,.6]},
    {t:.62,hit:1,x:-9.2,h:4.8,l:-1.08,w:0,R:[11.6,6.4,2.8],L:[10,4,-2.8],b:[-2.6,-8,-5],hd:[-.5,.8]},
    {t:.76,x:-9.9,h:3.7,l:-1.46,R:[11.8,5.2,3],L:[14.6,2.4,-2.8],b:[-5.4,1.6,-4.6],hd:[-.5,.2]},
    {t:1.16,x:-10,h:3.4,l:-1.5,R:[11.4,1.1,3.2],L:[15.8,1.1,-2.8],b:'cover',hd:[-.3,0]}]},
  A:{k:[CLOSE({x:15.5,z:6,u:4,h:15,l:.7}),
    {t:.09,x:10.4,z:5.6,h:13.4,l:.86,L:'p',R:[4.8,1.6,3],a:{on:[-1.4,3.4,-4]},b:{on:[-1.4,3.4,4]},hd:[-.2,.6]},
    {t:.21,x:7.6,z:5,h:12.4,l:.92,L:['p',2.2],R:'p',a:{on:[-3.2,3.2,-3]},b:{on:[-3.2,3.2,3]},hd:[-.2,.4]},
    {t:.34,x:4,z:4.6,h:12.6,l:.88,L:[5.4,1,-3.2],R:['p',2.6],a:{on:[-3.4,3.4,-2.4]},b:{on:[-3.4,3.4,2.4]},hd:[-.2,.2]},
    {t:.48,x:1,z:3.6,h:10.6,l:1.02,L:['p',2.6],R:[2.6,1,3.4],a:{on:[-3.4,3.2,-2.4]},b:{on:[-3.4,3.2,2.4]}},
    {t:.62,hit:1,x:-.9,z:2.6,h:6,l:1.3,L:[-9.6,1.4,-3.2],R:[-6.8,1.2,3.4],a:{on:[-2.6,3.4,-3.6]},b:{on:[-2.6,3.4,3.6]},hd:[.2,-.4]},
    {t:.8,x:-1.4,z:2.2,h:5,l:1.42,L:[-13.4,1.2,-3.2],R:[-11.8,1.2,3.4],a:{on:[-1,4,-4.2]},b:{on:[-1,4,4.2]},hd:[.4,-.8]},
    {t:1.16,x:-1.4,z:2.2,h:4.8,l:1.4,L:[-13.8,1,-3.2],R:[-12.6,1,3.4],a:{on:[-1,4,-4.4]},b:{on:[-1,4,4.4]},hd:[.4,-1]}]}});
/* the big one in the open field: he runs through him, the runner's feet leave the grass and he lands flat on his back */
def('boom',{len:1.2,top:[[0,'BA'],[.4,'BA',1]],
  B:{ball:1,k:[RUN0(),
    {t:.07,x:2,h:16.8,l:.42,R:'p',L:[-6.4,4,-2.2],b:[5,1.6,-3],hd:[.9,.5]},
    {t:.15,x:-1.6,h:17.2,l:-.18,w:-2.6,R:['p',3.4],L:[1.4,4.6,-2.4],b:[6,-4.6,-4.8],hd:[1.4,1.2]},
    {t:.25,x:-9,h:15.4,l:-.84,w:-1.4,R:[9.6,9,2.6],L:[11,5.8,-2.6],b:[5.4,-8.2,-4.4],hd:[.6,1]},
    {t:.36,hit:1,x:-15.8,h:5.4,l:-1.34,w:0,R:[13,9.8,2.8],L:[13.6,6.4,-2.8],b:[-1.6,-9.4,-4.4],hd:[-.4,1]},
    {t:.46,x:-18.4,h:4.6,l:-1.56,R:[11.4,12,2.8],L:[13.2,8.6,-2.8],b:[-7.4,-3.4,-5],hd:[-.8,-.2]},
    {t:.62,x:-20.2,h:3.6,l:-1.5,R:[12.8,5,3],L:[15.2,2.2,-2.8],b:[-6.8,2.4,-4.8],hd:[-.4,.3]},
    {t:1.2,x:-21,h:3.4,l:-1.5,R:[11.6,1.1,3.2],L:[16,1.1,-2.8],b:[-3.8,3,-4],hd:[-.4,.2]}]},
  A:{k:[CLOSE({x:17,z:5,u:4,h:14.6,l:.78,a:[4.6,4,-1.6],b:[4.4,4.4,1.6]}),
    {t:.07,x:10,z:4.6,h:13,l:.94,w:3.2,L:'p',R:[-4,4,2.6],a:[4.4,3.6,-3.6],b:[3.2,5,2.4],hd:[-.2,.5]},
    {t:.15,x:6,z:4,h:14.4,l:.82,w:3.6,L:['p',2.8],R:[5.6,2.4,2.6],a:{on:[4.4,8,-1.6]},b:{on:[3.6,6,3]},hd:[0,.2]},
    {t:.25,x:2.2,z:3.6,h:15,l:.7,w:2,R:[5.8,1,2.6],L:[-7.6,3.4,-2.6],a:[8.6,-2.6,-.6],b:[6.4,1.6,1.4]},
    {t:.38,x:-1.8,z:3.4,h:14.6,l:.52,w:-.6,R:'p',L:[5.4,1.6,-3],a:[7,2.6,1.2],b:[5,5,-1.4]},
    {t:.54,x:-4.2,z:4,h:15.4,l:.34,L:[3.4,1,-3.6],R:['p',2.8],a:[3.4,7.4,3.6],b:[3,7.6,-3.6]},
    {t:.72,x:-5,z:4.6,h:16.8,l:.16,L:'p',R:[-3.4,1,3.6],a:[2.4,8.2,4.8],b:[2.2,8.4,-4.8],hd:[.3,.3]},
    {t:1.2,x:-5.2,z:4.8,h:17,l:.14,L:'p',R:'p',a:[2.6,8,5],b:[2.4,8.2,-5],hd:[.4,.4]}]}});
/* he drags the man on his back two more steps and falls forward for all he can get */
def('fwd',{len:1.08,top:[[0,'BA'],[.4,'BA',1]],
  B:{ball:1,k:[RUN0(),
    {t:.12,x:3,h:16,l:.62,w:-1.4,R:'p',L:[1,3.8,-2.4],b:[5,1.6,-3]},
    {t:.25,x:5,h:15,l:.8,w:-2.4,R:['p',2.8],L:[6.6,1,-2.6],b:[2.6,5,-3.6],hd:[.8,-.2]},
    {t:.4,x:6.9,h:12.4,l:1.0,w:1.6,R:[4.8,1.8,2.6],L:['p',2],b:[8.2,2.2,-2.6],hd:[1,-.5]},
    {t:.56,hit:1,x:8.4,h:4.6,l:1.46,w:.6,R:[-8,3.6,2.8],L:[-13.8,2.4,-2.6],b:[9.8,3.4,-1.6],hd:[1,-.6]},
    {t:.72,x:8.9,h:3.6,l:1.56,w:0,R:[-13.8,2.4,2.8],L:[-16.2,1.2,-2.6],b:[10,3,-1.4],hd:[.8,-.4]},
    {t:1.08,x:9,h:3.4,l:1.55,R:[-15.4,1,2.9],L:[-16.4,1,-2.7],b:'cover',hd:[.5,-.1]}]},
  A:{k:[CLOSE({x:-13,z:1.4}),
    {t:.12,x:-5.6,z:1.2,h:14.4,l:.7,L:'p',R:[4.4,1.6,3],a:{on:[2.6,5,3.4]},b:{on:[3,6,-2.6]},hd:[.2,.2]},
    {t:.25,x:-3.4,z:1,h:12,l:.74,L:['p',3],R:['p',1.8],a:{on:[3,5,2.8]},b:{on:[3.4,6,-2]},hd:[.2,0]},
    {t:.4,x:-3,z:.8,h:9.2,l:.84,L:[-11.4,2.8,-3],R:[-9.6,2.8,3.2],a:{on:[2.6,4,3.2]},b:{on:[3,5,-2.6]},hd:[.2,-.3]},
    {t:.56,hit:1,x:-3.6,z:.6,h:5.2,l:1.22,L:[-14.6,2.4,-3],R:[-13.6,2.4,3.2],a:{on:[1,2.6,4]},b:{on:[1,3,-3.8]},hd:[.4,-.5]},
    {t:.76,x:-4,z:.6,h:4.4,l:1.42,L:[-15,1.2,-3],R:[-14.4,1.4,3.2],a:{on:[0,2,4]},b:{on:[0,2.4,-3.8]},hd:[.4,-.6]},
    {t:1.08,x:-4,h:4.3,l:1.42,L:[-15.2,1,-3],R:[-14.8,1,3.2],a:{on:[0,2,4]},b:{on:[0,2.4,-3.8]},hd:[.4,-.4]}]}});
/* hit from the side at the waist: he folds over the shoulder, they go down together and roll right over once */
def('side',{len:1.16,flat:0,top:[[0,'BA'],[.4,'BA',1],[.78,'AB',1]],
  B:{ball:1,k:[RUN0(),
    {t:.1,x:3.4,z:-.6,h:16.6,l:.4,r:.22,u:.3,R:'p',L:[1.4,3.4,-2.6],b:[4.2,-1.4,-5]},
    {t:.22,x:6,z:-3.4,h:15,l:.42,r:.1,u:.9,w:-1.4,R:['p',3],L:[4.4,1,-4.4],b:[5.6,-3.6,-5.6],hd:[.6,.4]},
    {t:.36,x:8.4,z:-5.6,h:9.6,l:.3,r:-.85,u:1.6,w:-1,L:'p',R:[2.4,5.4,6.4],b:[7,1.2,-6],hd:[.3,.6]},
    {t:.48,hit:1,x:9.6,z:-6.6,h:4.4,l:-.2,r:-1.36,u:2,w:0,L:[3.4,1.6,11.4],R:[4,6.4,12],b:[6.4,3,-3.6],hd:[0,.4]},
    {t:.62,x:10,z:-7.6,h:3.8,l:-1.2,r:-1.42,u:2,L:[4,4.6,13.6],R:[2,7.6,13],b:'cover'},
    {t:.8,x:9.6,z:-9.4,h:4.2,l:-2.2,r:-1.42,u:2,L:[-1.6,6.4,14],R:[-3.6,3.4,13.6],b:'cover'},
    {t:1.16,x:9,z:-10,h:4,l:-1.86,r:-1.42,u:2,L:[1.8,4.4,13.4],R:[-2.6,1.6,14.2],b:'cover'}]},
  A:{k:[CLOSE({x:-3,z:15,u:-1.7,h:14.6,l:.76}),
    {t:.1,x:1.2,z:7.8,h:12.8,l:.92,u:-1.8,L:'p',R:[4,1.4,3.2],a:{on:[4,3.4,-2.4]},b:{on:[-3.4,3,-2.4]},hd:[-.2,.4]},
    {t:.22,x:4.4,z:3.4,h:11,l:1,u:-1.9,L:['p',2.6],R:[-1,1.6,3.6],a:{on:[4,3.4,-3]},b:{on:[-3.4,3,-3]}},
    {t:.36,x:6.4,z:.6,h:8.6,l:.9,r:.55,u:-2,L:[-8,2.6,-2.6],R:[-7.4,2.6,1],a:{on:[3.8,4,-3]},b:{on:[-3.4,3.6,-3]}},
    {t:.48,hit:1,x:7.4,z:-2.4,h:7.6,l:.5,r:1.1,u:-2,L:[-4.6,4.6,-9.4],R:[-5,2.8,-10.6],a:{on:[-1,5,-4.4]},b:{on:[-3.4,4,2]}},
    {t:.62,x:7.6,z:-7,h:9,l:1.4,r:1.32,u:-2,L:[-2,6.6,-12],R:[-2.6,3.4,-13],a:{on:[-2,5,-4]},b:{on:[-3,4,3]}},
    {t:.8,x:7.4,z:-13.6,h:5,l:2.3,r:1.4,u:-2,L:[2,4.6,-13],R:[1,2.4,-14],a:{on:[-3,5,-3]},b:{on:[-2,4,4]}},
    {t:1.16,x:7,z:-16.6,h:4,l:2.7,r:1.42,u:-2,L:[4,2,-13],R:[3,1.4,-15],a:[4,-3,2],b:[6,2,-2]}]}});
/* two of them: one round his chest from the side, one low from behind; he churns, folds and goes down under both */
def('gang',{len:1.16,top:[[0,'CBA'],[.44,'BCA',1]],
  B:{ball:1,k:[RUN0(),
    {t:.11,x:3.6,h:16.4,l:.48,w:-1.4,R:'p',L:[2.2,3.6,-2.4],b:[4.6,1,-3.4]},
    {t:.24,x:5.6,z:-.6,h:15.4,l:.3,r:-.16,w:1.6,R:['p',2.8],L:[5,1,-3.2],b:[4.6,-4.4,-4.8],hd:[.4,.4]},
    {t:.38,x:7,z:-1.4,h:14,l:.5,r:-.24,w:-1.2,R:[4.4,1.4,3],L:['p',1.6],b:[6.6,-2.4,-4.4],hd:[.6,-.2]},
    {t:.54,x:8,z:-1.8,h:9.6,l:.96,r:-.24,w:-.4,R:'p',L:[-5.6,2.4,-3],b:[8,2.6,-3],hd:[.6,-.3]},
    {t:.66,hit:1,x:8.7,z:-1.8,h:4.6,l:1.44,r:-.1,w:0,R:[-9.6,3.6,3],L:[-13.6,1.8,-3],b:[8.8,3.2,-1.8],hd:[.7,-.5]},
    {t:.82,x:9,z:-1.8,h:3.6,l:1.55,r:0,R:[-13.4,2,3],L:[-16,1.1,-2.8],b:'cover',hd:[.7,-.2]},
    {t:1.16,x:9,z:-1.8,h:3.4,l:1.55,R:[-14.8,1,3.2],L:[-16.4,1,-2.8],b:'cover',hd:[.6,-.1]}]},
  A:{k:[CLOSE({x:7,z:15,u:-2.3,h:15,l:.7}),
    {t:.11,x:7.4,z:8,h:13.6,l:.8,u:-2.2,L:'p',R:[4,1.2,3],a:{on:[4,7,-2]},b:{on:[-3.4,6.4,-1]},hd:[-.2,.3]},
    {t:.24,x:8,z:5.6,h:13,l:.74,u:-2.1,L:['p',2.4],R:'p',a:{on:[4.2,7.4,-3]},b:{on:[-3.8,7,-2]}},
    {t:.38,x:9,z:4.4,h:12.4,l:.8,u:-2,L:[3.4,1,-3.6],R:['p',2.4],a:{on:[4.2,7.4,-3]},b:{on:[-3.8,7,-2]}},
    {t:.54,x:10,z:3.4,h:10,l:1.02,u:-1.8,L:'p',R:[-6.6,2.4,3],a:{on:[2,8,-4.4]},b:{on:[-3.8,7,-2.6]}},
    {t:.68,hit:1,x:9.8,z:3.4,h:7,l:1.34,u:-1.6,L:[-10.4,3,-3],R:[-12,2,3],a:{on:[0,9,-5]},b:{on:[-3.4,6,-4]},hd:[.4,-.4]},
    {t:.86,x:9.6,z:3.6,h:6,l:1.46,u:-1.5,L:[-13.4,1.4,-3],R:[-14,1.1,3],a:{on:[0,9,-5.4]},b:{on:[-2,6,-4.6]},hd:[.4,-.6]},
    {t:1.16,x:9.6,z:3.6,h:5.8,l:1.46,u:-1.5,L:[-13.8,1,-3],R:[-14.2,1,3],a:{on:[0,9,-5.4]},b:{on:[-2,6,-4.6]},hd:[.4,-.8]}]},
  C:{k:[CLOSE({x:-17,z:-6,u:.5,h:14.4,l:.84}),
    {t:.13,x:-9.4,z:-3.6,h:12.6,l:1,u:.4,L:'p',R:[3.6,1.4,2.8],a:{on:[2,0,4]},b:{on:[3,1,-2]}},
    {t:.26,x:-6,z:-2.6,h:10.4,l:1.06,u:.3,L:['p',3],R:['p',2],a:{on:[2,-1,4]},b:{on:[3,0,-2]}},
    {t:.4,x:-4.8,z:-2,h:7.6,l:1.14,u:.2,L:[-11.6,2.4,-3],R:[-10,2.4,3],a:{at:'kR',o:[1.6,-1,1]},b:{at:'kL',o:[1.4,-1,-1]},hd:[.4,-.6]},
    {t:.56,hit:1,x:-5.6,z:-1.8,h:4.6,l:1.4,u:.1,L:[-14.6,1.8,-3],R:[-13.6,2.2,3],a:{at:'kR',o:[1.4,-1,1]},b:{at:'kL',o:[1.2,-1,-1]},hd:[.5,-1]},
    {t:.8,x:-6.4,h:3.7,l:1.52,u:0,L:[-16,1,-3],R:[-15.6,1.2,3],a:{at:'kR',o:[1,-1.4,1]},b:{at:'kL',o:[.8,-1.4,-1]},hd:[.5,-1]},
    {t:1.16,x:-6.4,h:3.5,l:1.54,L:[-16.2,1,-3],R:[-16,1,3],a:{at:'kR',o:[1,-1.4,1]},b:{at:'kL',o:[.8,-1.4,-1]},hd:[.4,-.6]}]}});

/* ═══ THE SACKS ═══ he stands in the pocket, the ball in his hand or up by his ear, and never sees it or sees it too late */
const QB0=o=>({t:0,x:0,z:0,u:0,h:17.3,l:.04,r:0,w:2.2,R:[-3.6,1,3.2],L:[4.4,1,-3],a:'ball',b:'cover',...o});
/* wrapped up high and driven down on his back */
def('sackWrap',{len:1.16,top:[[0,'BA'],[.46,'BA',1]],
  B:{ball:1,k:[QB0(),
    {t:.1,x:-.4,h:16.9,l:-.06,w:.6,R:'p',L:'p',b:[3.6,2,-3],hd:[.5,.4]},
    {t:.24,x:-3.4,h:16.4,l:-.24,w:-1.4,R:'p',L:['p',2.6],b:[2.6,-5,-4.8],hd:[.6,.8]},
    {t:.38,x:-6.6,h:14.4,l:-.46,w:.4,R:[-1.6,1,3.4],L:[4.6,3.4,-3],b:[1.2,-8.4,-5],hd:[-.2,.8]},
    {t:.54,hit:1,x:-9,h:5.2,l:-1.06,w:0,R:[11,5,3],L:[12,7.4,-3],b:[-3.4,-7.4,-5.4],hd:[-.6,.9]},
    {t:.68,x:-9.8,h:3.8,l:-1.46,R:[11.6,4,3.2],L:[13.4,4,-3],b:[-6,1,-5],hd:[-.6,.2]},
    {t:1.16,x:-10,h:3.4,l:-1.5,R:[11.2,1.1,3.4],L:[15.6,1.1,-3],b:'cover',hd:[-.4,.1]}]},
  A:{k:[CLOSE({x:16,z:3.4,u:4,h:15.4,l:.66,a:[6.6,-1.4,-2.6],b:[6.4,-.6,2.6]}),
    {t:.1,x:9.6,z:3,h:14.8,l:.66,L:'p',R:[4.6,1.2,3],a:{on:[-2,7.4,-4.6]},b:{on:[-2,7,4.6]},hd:[-.3,.3]},
    {t:.24,x:5.8,z:2.6,h:14.2,l:.7,L:['p',2.6],R:'p',a:{on:[-3.8,7.8,-2.6]},b:{on:[-3.8,7,2.6]},hd:[-.4,.1]},
    {t:.38,x:2,z:2.2,h:12.8,l:.84,L:[4.8,1.2,-3.2],R:['p',2.8],a:{on:[-3.8,7.8,-2.6]},b:{on:[-3.8,7,2.6]},hd:[-.2,0]},
    {t:.54,hit:1,x:-1,z:1.8,h:6.6,l:1.24,L:[-5.6,1.4,-3.2],R:[-9.4,2.6,3.2],a:{on:[-2.4,8,-4.6]},b:{on:[-2.4,7.4,4.6]},hd:[.2,-.4]},
    {t:.72,x:-1.8,z:1.6,h:5.2,l:1.42,L:[-12.6,1.2,-3.2],R:[-13.6,1.4,3.2],a:{on:[0,9,-5]},b:{on:[0,8,5]},hd:[.4,-.8]},
    {t:1.16,x:-1.8,z:1.6,h:5,l:1.38,L:[-13,1,-3.2],R:[-13.8,1,3.2],a:{on:[0,9,-5]},b:{on:[0,8,5]},hd:[.4,-1.2]}]}});
/* from the blind side with his arm up to throw: his back bends over the hit, the arm whips through, and he goes down face first */
def('sackBlind',{len:1.1,top:[[0,'AB'],[.42,'BA',1]],
  B:{ball:1,k:[QB0({w:-3.6,l:-.06,a:[-3.4,-8.6,3.4,[-.6,-.2,.8]],b:[6.4,-1.6,-1.6],bl:1}),
    {t:.08,x:1.2,h:17.1,l:-.02,w:-2.4,R:'p',L:'p',a:[-4.4,-8.8,3,[-.6,-.2,.8]],b:[6.6,-2.4,-2.6],bl:1,hd:[-.8,.4]},
    {t:.2,x:4.8,h:16.6,l:-.16,w:2,R:['p',3.4],L:'p',a:[1.4,-10.2,3.4,[-.4,-.2,.8]],b:[2.4,-6.6,-6],bl:1,hd:[-1.4,1]},
    {t:.33,x:7,h:13.6,l:.42,w:2.6,R:[1.8,3.4,3],L:['p',1.8],a:[8,-4.6,2],b:[6.6,-1.6,-5.4],bl:.8,hd:[-.6,.6]},
    {t:.47,hit:1,x:8.4,h:5.8,l:1.26,w:.6,R:[-7,3.4,3],L:[-9.6,2.4,-3],a:[7.4,4.6,.6],b:[8.6,3.6,-3],bl:.3,hd:[.8,-.6]},
    {t:.62,x:8.9,h:3.7,l:1.54,w:0,R:[-14,3.4,3],L:[-15.6,2,-2.8],a:'ball',b:[8.8,3,-2.4],bl:0,hd:[.8,-.4]},
    {t:1.1,x:9,h:3.4,l:1.55,R:[-16,1,3],L:[-16.4,1,-2.8],a:'ball',b:'cover',bl:0,hd:[.5,-.1]}]},
  A:{k:[CLOSE({x:-15,z:-2,h:15,l:.74,a:[7.4,.4,-1],b:[7,1,1]}),
    {t:.08,x:-8,z:-1.6,h:14,l:.84,L:'p',R:[4.4,2,3],a:{on:[-.6,6,4.6]},b:{on:[-.6,6.6,-4.6]},hd:[.2,.2]},
    {t:.2,x:-3.4,z:-1.2,h:13.6,l:.82,L:['p',3],R:[5.6,1,3.2],a:{on:[3,6.4,3.2]},b:{on:[3,7,-3.2]},hd:[-.2,.2]},
    {t:.33,x:0,z:-1,h:11.6,l:.92,L:[1.6,3,-3],R:['p',2],a:{on:[3.6,5.6,2.4]},b:{on:[3.6,6.2,-2.4]}},
    {t:.47,hit:1,x:1.4,z:-1,h:7,l:1.26,L:[-9.6,2.4,-3],R:[-8.6,1.8,3.2],a:{on:[1,5,4.6]},b:{on:[1,5.6,-4.6]},hd:[.3,-.3]},
    {t:.64,x:1.6,z:-1,h:5.4,l:1.44,L:[-14,1.4,-3],R:[-13.4,1.4,3.2],a:{on:[0,5,5]},b:{on:[0,5.6,-5]},hd:[.4,-.6]},
    {t:1.1,x:1.6,z:-1,h:5.2,l:1.42,L:[-14.2,1,-3],R:[-13.8,1,3.2],a:{on:[0,5,5]},b:{on:[0,5.6,-5]},hd:[.4,-1]}]}});
/* round both legs: his feet are gone and he comes down like a tree */
def('sackLegs',{len:1.12,top:[[0,'BA'],[.5,'BA',1]],
  B:{ball:1,k:[QB0(),
    {t:.1,x:.8,h:17,l:.02,w:1,R:'p',L:'p',b:[4.4,.6,-3.4],hd:[.5,.5]},
    {t:.23,x:3.6,h:16.4,l:.34,w:-1,R:['p',2.2],L:['p',1.4],b:[6.4,-5.4,-4.8],hd:[.5,-.3]},
    {t:.37,x:7.6,h:12.8,l:.92,w:-2,R:'p',L:'p',b:[9,-2.6,-4],hd:[.8,-.8]},
    {t:.5,hit:1,x:11.8,h:5,l:1.44,w:-1,R:[-13.4,2.8,3],L:[-13.2,2,-3],b:[9.6,3.2,-3],hd:[.6,-.6]},
    {t:.66,x:13.4,h:3.7,l:1.56,w:0,R:[-15.4,2.4,2.8],L:[-15.8,1.6,-2.8],b:[9.6,2.8,-2.4],hd:[.8,-.5]},
    {t:1.12,x:14,h:3.4,l:1.55,R:[-16.2,1,2.8],L:[-16.4,1,-2.8],b:'cover',hd:[.6,-.1]}]},
  A:{k:[CLOSE({x:-16,z:1.4,h:13.4,l:.96,a:[8.4,4.4,-1.6],b:[8.2,4.6,1.6]}),
    {t:.1,x:-10,z:1.2,h:9.4,l:1.24,L:['p',2.4],R:[-9.4,3.4,3],a:{at:'kL',o:[1.4,1.4,-1.4]},b:{at:'kR',o:[1.4,1.4,1.4]},hd:[.4,-.4]},
    {t:.23,hit:1,x:-6.6,z:1,h:6,l:1.4,L:[-13,3.4,-3],R:[-12.4,4.4,3],a:{at:'kR',o:[1.6,2,1]},b:{at:'kL',o:[1.6,2,-1]},hd:[.4,-.6]},
    {t:.37,x:-4.6,z:.8,h:4.6,l:1.48,L:[-14.6,2.2,-3],R:[-14.4,3,3],a:{at:'kR',o:[1,1.4,1]},b:{at:'kL',o:[1,1.4,-1]},hd:[.4,-.8]},
    {t:.54,x:-3.4,z:.6,h:4,l:1.52,L:[-15.6,1.2,-3],R:[-15.4,1.6,3],a:{at:'kR',o:[.6,-.6,1.6]},b:{at:'kL',o:[.6,-.6,-1.6]},hd:[.4,-1]},
    {t:1.12,x:-3,z:.6,h:3.8,l:1.52,L:[-16,1,-3],R:[-15.8,1,3],a:{at:'kR',o:[.6,-.6,1.6]},b:{at:'kL',o:[.6,-.6,-1.6]},hd:[.5,-1.2]}]}});

/* (12-29) SLUNG DOWN: the rusher gets a hand on his shoulder and a fist in the jersey at his waist, digs in as he goes by, swings him right round him and lets go. The passer comes off his feet, level with the grass but never over himself, and lands on his hip and shoulder with the ball held in; the other man has gone a step past and stands */
def('sling',{len:1.12,flat:1,
  B:{ball:1,k:[QB0(),
    {t:.1,x:.4,z:0,h:17,l:-.04,w:1.6,u:0,R:'p',L:'p',b:'cover',hd:[-.5,.5]},
    {t:.2,x:-2,z:-.4,h:16.4,l:-.2,w:-1.4,u:.4,R:['p',1.6],L:'p',b:'cover',hd:[.4,.6]},
    {t:.27,x:-3,z:-.2,h:16.2,l:-.26,r:.04,w:-1.6,u:.6,R:[1.4,1.6,3.2],L:'p',b:'cover',hd:[.6,.6]},
    {t:.36,x:-4.4,z:.8,h:15.8,l:-.46,r:.1,w:-1,u:1.6,R:[6.4,1.4,3.6],L:[5,2.2,-3],b:'cover',hd:[.7,.7]},
    {t:.46,x:-5,z:1.6,h:15,l:-.86,r:.14,w:0,u:2.5,R:[10.6,4.4,3.4],L:[9,3.6,-3],b:'cover',hd:[.6,.8]},
    {t:.6,x:-6,z:.8,h:12.8,l:-1.36,r:.18,u:3.5,R:[13.6,12.4,3.2],L:[14.4,10.4,-3],b:'cover',hd:[.4,.8]},
    {t:.72,hit:1,x:-9.4,z:1,h:4.8,l:-1.42,r:.4,u:3.8,R:[11.6,8.4,3.6],L:[13.4,5.4,-2.6],b:'cover',hd:[-.2,.8]},
    {t:.84,x:-12.6,z:1.4,h:3.9,l:-1.5,r:.5,u:3.9,R:[12.4,5.4,4],L:[14.6,2.6,-2.4],b:'cover',hd:[-.4,.2]},
    {t:1.12,x:-13.4,z:1.4,h:3.6,l:-1.5,r:.5,u:3.9,R:[10.6,3.4,4.4],L:[15.4,1.1,-2.4],b:'cover',hd:[-.3,.1]}]},
  A:{k:[CLOSE({x:-14,z:-1,h:15.4,l:.5,a:[6.4,1,-1],b:[6.2,3,1]}),
    {t:.1,x:-8.6,z:-1.8,h:14.8,l:.42,u:0,L:'p',R:[4.6,1.4,3],a:{on:[-1.6,10,3.4]},b:{on:[-.6,3.4,-4.6]},hd:[.2,.1]},
    {t:.2,x:-8.4,z:-5,h:12.4,l:.16,u:.5,L:[5.4,1,-3.4],R:'p',a:{on:[-1.8,10,3]},b:{on:[-.4,3.4,-4.8]},hd:[.2,.1]},
    {t:.27,x:-8.2,z:-6.6,h:12.2,l:.06,u:.9,L:'p',R:'p',a:{on:[-1.8,10,2.6]},b:{on:[-.4,3.4,-4.8]},hd:[.2,.1]},
    {t:.36,x:-6,z:-9.4,h:12.6,l:-.04,w:-1.4,u:1.7,L:['p',2],R:[4.4,1,4.6],a:{on:[-1.8,10,2]},b:{on:[-.4,3.4,-4.8]}},
    {t:.46,x:-.4,z:-10.4,h:13.2,l:0,w:-1.8,u:2.6,L:[2,1.2,-5],R:'p',a:{on:[-1.8,10,1.4]},b:{on:[-.4,3.6,-4.8]}},
    {t:.6,x:7.4,z:-7,h:14,l:.3,w:-3.4,u:3.4,L:'p',R:[5.4,1.4,4],a:[10.6,.6,-3],b:[9.4,2.4,1],hd:[.4,0]},
    {t:.74,x:11.4,z:-4.4,h:15.2,l:.34,w:-4,u:3.6,L:[4.6,2,-4],R:'p',a:[6.4,5,-6.4],b:[4.4,6.6,-2]},
    {t:.92,x:13.4,z:-3.4,h:16.6,l:.16,w:-1,u:3.7,L:[2.4,1,-3.6],R:'p',a:[2.4,8,1],b:[1.8,8.2,-2.4],hd:[.4,.4]},
    {t:1.12,x:13.4,z:-3.4,h:17,l:.12,w:0,u:3.7,L:'p',R:'p',a:[1.8,8.4,2.4],b:[1.6,8.4,-2.6],hd:[.5,.6]}]}});

/* ═══ THE TRUCKS ═══ (the runner is off again the moment they end) */
const RUNON=o=>({h:17.2,l:.36,r:0,w:-1.2,u:0,b:[-3.6,6.6,-2.6],...o});
/* the pads meet and both men stop dead; then the bigger one wins, and the other goes over backward */
def('truckStop',{len:.55,ease:.1,top:[[0,'AB'],[.4,'AB',1]],
  B:{ball:1,k:[RUN0(),
    {t:.09,x:5.4,h:14.8,l:.74,w:-2.6,R:'p',L:[-3.6,3.6,-2.6],b:[4.4,2.4,-2.8],hd:[-.2,.5]},
    {t:.17,x:6.6,h:14.2,l:.7,w:-3,R:['p',2.2],L:[-6.2,2,-2.8],b:[5,1.4,-2.4],hd:[-.6,.5]},
    {t:.27,x:7.2,h:14,l:.76,w:-2.8,R:['p',3],L:'p',b:[5.2,2,-2.4],hd:[-.5,.3]},
    {t:.38,x:11.8,h:15,l:.72,w:-1,R:[5.8,1.4,2.6],L:['p',3.4],b:[8.4,.4,-2],hd:[.2,0]},
    {t:.47,x:17,h:16.6,l:.46,w:1.4,R:'p',L:[1.6,6.4,-2.4],b:[5,4,-2.6]},
    RUNON({t:.55,x:23,L:[6.6,1.4,-2.4],R:['p',4.4],w:-1.2})]},
  A:{k:[CLOSE({x:25,z:2.6,u:4,h:15.2,l:.56}),
    {t:.09,x:19.6,h:14.6,l:.4,w:2,L:'p',R:[-5,2,2.8],a:{on:[2,11,-5]},b:{on:[2,11,5]},hd:[-.8,.6]},
    {t:.17,x:20.2,h:14.4,l:.28,w:2.4,L:'p',R:['p',2.4],a:{on:[2,11,-5]},b:{on:[2,11,5]},hd:[-1.4,.9]},
    {t:.27,x:20.8,h:14.6,l:.16,w:1.6,L:['p',1.6],R:['p',2.6],a:{on:[2,11,-5]},b:{on:[2,11,5]},hd:[-1,.7]},
    {t:.38,x:24.2,h:13,l:-.56,w:0,L:[6.4,4.6,-2.8],R:[2,1.6,3],a:[4.6,-6.4,3.4],b:[4,-7.4,-4],hd:[-.6,.8]},
    {t:.48,hit:1,x:27,h:5,l:-1.26,L:[12.4,8,-2.8],R:[11.2,5.4,3],a:[-4.4,-5.4,2.6],b:[-.4,-6.8,-4.4],hd:[-.6,.6]},
    {t:.55,x:28,h:3.8,l:-1.46,L:[13.6,5.4,-2.8],R:[12.4,3,3],a:[-7,-1.4,1.8],b:[4.6,-1.4,-3],hd:[-.5,.2]}]}});
/* he drops his shoulder and runs up through him: the man is turned right round and thrown off to the side */
def('truckThru',{len:.55,ease:.1,top:[[0,'BA'],[.3,'BA',1]],
  B:{ball:1,k:[RUN0(),
    {t:.08,x:4.2,h:14,l:.92,w:-3.4,R:'p',L:[-1,4,-2.6],b:[3.4,4,-2.4],hd:[-.2,.6]},
    {t:.18,x:8,h:14.6,l:.8,w:-4,R:['p',3.2],L:[6,1,-2.8],b:[6.6,1.4,-1.6],hd:[0,.4]},
    {t:.29,x:12.4,h:16.4,l:.5,w:-1,R:[1.6,6.4,2.6],L:['p',1.4],b:[7,-2.8,-1.8],hd:[.2,.2]},
    {t:.41,x:17,h:17.2,l:.34,w:2,R:[6.8,1.2,2.4],L:[-5.4,6.4,-2.4],b:[1.6,6,-3]},
    RUNON({t:.55,x:23,L:[5.6,3.4,-2.4],R:['p',2.4]})]},
  A:{end:'down',k:[CLOSE({x:18,z:5,u:4,h:15.2,l:.6}),
    {t:.08,x:13.4,z:5,h:14.6,l:.62,L:'p',R:[-4.6,2.4,2.8],a:{on:[2,8.6,-1]},b:{on:[0,8,5]},hd:[-.4,.4]},
    {t:.18,x:15,z:7,h:15,l:.1,r:.16,u:5,w:-3,L:['p',3],R:[-1,3,3.6],a:[4,-6.6,4.6],b:[1,-6.4,-6],hd:[-1,.8]},
    {t:.29,x:17.4,z:10,h:13,l:.42,r:.1,u:6.6,w:-3,L:[4.6,2.2,-3],R:[-4,4.4,3.4],a:[7.6,-2.4,4],b:[-3.6,-3.6,-6],hd:[-.2,.4]},
    {t:.42,hit:1,x:20,z:13,h:5.6,l:1.3,r:0,u:8,w:0,L:[-7.6,4.4,-3],R:[-11.6,5.4,3],a:[8.6,3.2,2.2],b:[8.2,3.4,-2.4],hd:[.6,-.5]},
    {t:.55,x:21.4,z:14.4,h:3.7,l:1.54,u:8.2,L:[-14.6,3,-2.8],R:[-15.4,4,2.8],a:[9.4,2.6,2.4],b:[9.2,2.9,-2.4],hd:[.6,-.4]}]}});

/* ═══ THE STIFF ARMS ═══ (the ball is in the arm away from the man, R is the arm that hits) */
/* from the side: a jab under the chin, his knees go, and he drops onto them and then onto his face */
def('stiffJab',{len:.5,ease:.1,top:[[0,'BA']],
  B:{ball:-1,k:[RUN0({a:[4,3,2],b:'ball',w:-1.6}),
    {t:.08,x:4,h:16.8,l:.24,r:.06,w:-3.4,R:'p',L:[-1,4.2,-2.4],a:[-1.6,1.6,5.2,[-.8,.6,.4]],b:'ball',hd:[.1,.1]},
    {t:.17,x:8,h:16.6,l:.24,r:.12,w:2.6,R:[-4.6,5.2,2.6],L:[6.4,1,-2.8],a:{on:[4.4,9.6,0],of:'A'},b:'ball',hd:[-.2,.1]},
    {t:.28,x:11.6,z:-1.2,h:16.6,l:.28,r:.02,w:1.8,R:[1.6,6.6,2.6],L:'p',a:{on:[3.6,10.6,0],of:'A'},b:'ball'},
    {t:.39,x:15,z:-1.6,h:17,l:.34,r:-.04,w:.4,R:[6.8,1.1,2.4],L:[-5.6,6.2,-2.4],a:[4.6,3.4,5],b:'ball'},
    RUNON({t:.5,x:19,z:-1.6,L:[4.6,4.6,-2.4],R:['p',2],a:[1.6,6.8,3.2],b:'ball',w:0})]},
  A:{end:'down',k:[CLOSE({x:10,z:19,u:-2.4,h:15.4,l:.62}),
    {t:.08,x:11.4,z:14,h:15,l:.56,u:-2.3,L:'p',R:[4,1.4,3],a:[7.6,.4,-.6],b:[7.4,1.4,.8],hd:[0,0]},
    {t:.17,x:13.4,z:11.4,h:14.6,l:.12,u:-2,w:-1.4,L:['p',1],R:'p',a:[6.4,-3.6,2.6],b:[5.4,-3,-3.6],hd:[-1.6,-.6]},
    {t:.28,x:15.2,z:12,h:10,l:-.1,u:-1.7,w:-.6,L:[-3.6,2.6,-3],R:[-4.6,3,3],a:[3.6,-5.6,4.6],b:[2.6,-5,-5],hd:[-.8,-.2]},
    {t:.38,hit:1,x:16.6,z:12.4,h:7.6,l:.6,u:-1.4,w:0,L:[-7.6,1.3,-3],R:[-8,1.3,3],a:[7,1.6,3.4],b:[6.6,2.6,-3.4],hd:[.4,.2]},
    {t:.5,x:18,z:12.6,h:4.4,l:1.38,u:-1.2,L:[-13.4,1.4,-2.8],R:[-13.8,1.6,2.8],a:[8.4,3.6,2.6],b:[8,4,-2.6],hd:[.6,-.4]}]}});
/* from behind at an angle: a hand on his back, and he is thrown on past, running to catch up with his own feet, onto his face */
def('stiffThrow',{len:.5,ease:.1,top:[[0,'BA'],[.24,'BA']],
  B:{ball:-1,k:[RUN0({a:[2,5,3],b:'ball',w:-1.4}),
    {t:.08,x:4,h:16.9,l:.26,w:-4.4,R:'p',L:[-1,4.2,-2.4],a:[-6.4,1.4,5.6,[0,-.8,.5]],b:'ball',hd:[-.3,.1]},
    {t:.18,x:8,h:16.8,l:.24,r:.08,w:-1,u:.2,R:[-4.6,5.2,2.6],L:[6.4,1,-2.8],a:{on:[-3.4,9.4,-1],of:'A'},b:'ball',hd:[-.2,.1]},
    {t:.3,x:12,h:16.8,l:.32,r:.06,w:3.6,u:.2,R:[1.6,6.6,2.6],L:'p',a:{on:[-3.4,8,-1],of:'A'},b:'ball'},
    {t:.4,x:15.4,h:17.1,l:.36,w:2.6,u:0,R:[6.8,1.1,2.4],L:[-5.6,6.2,-2.4],a:[7.6,1.6,4.4],b:'ball'},
    RUNON({t:.5,x:19,L:[4.6,4.6,-2.4],R:['p',2],a:[4,5,3.4],b:'ball',w:.6})]},
  A:{end:'down',k:[CLOSE({x:-10,z:9,u:-.5,h:15.6,l:.6}),
    {t:.08,x:-3,z:8.6,h:15.2,l:.62,u:-.5,L:'p',R:[5.4,1.6,3],a:[8,.8,-1.4],b:[7.8,1.4,.8]},
    {t:.18,x:7,z:9,h:14.8,l:.84,u:-.1,L:[5.6,1.6,-3],R:['p',2.4],a:[8.4,2.4,1.4],b:[7.6,2,-2.4],hd:[.4,-.3]},
    {t:.3,x:19,z:10,h:12.4,l:1.08,u:.1,L:['p',3],R:[4.6,2,3],a:[8.6,3.4,3.4],b:[8,2.8,-4],hd:[.8,-.8]},
    {t:.4,hit:1,x:27,z:10.8,h:5.6,l:1.46,u:.2,L:[-13,5.4,-2.8],R:[-9.6,4.4,3],a:[9.6,3,2.4],b:[9.4,3.3,-2.6],hd:[.8,-.8]},
    {t:.5,x:32,z:11.2,h:3.8,l:1.56,u:.2,L:[-15.6,4.4,-2.8],R:[-14.6,6,2.8],a:[10.2,2.8,2.6],b:[10,3,-2.8],hd:[.8,-.6]}]}});
/* head on, and far too strong for him: the arm stays straight, his feet run on without him, and he is laid out flat */
def('stiffFlat',{len:.5,ease:.1,top:[[0,'AB'],[.3,'AB',1]],
  B:{ball:-1,k:[RUN0({a:[3,3.6,2],b:'ball',w:-1.6}),
    {t:.07,x:4,h:16.8,l:.3,w:-3.6,R:'p',L:[-1,4.2,-2.4],a:[-1.4,3,4,[-.8,.6,.4]],b:'ball'},
    {t:.16,x:8,h:16.4,l:.42,w:3.8,R:[-4.6,5.2,2.6],L:[6.4,1,-2.6],a:{on:[4.6,10,0],of:'A'},b:'ball',hd:[.2,-.1]},
    {t:.27,x:12,z:-1.4,h:16.6,l:.4,w:3.4,R:[1.6,6.6,2.6],L:'p',a:{on:[4.4,10,0],of:'A'},b:'ball'},
    {t:.38,x:15.4,z:-2,h:17.2,l:.34,w:1.2,R:[6.8,1.1,2.4],L:[-5.6,6.2,-2.4],a:[6.4,5,3],b:'ball',hd:[.3,.4]},
    RUNON({t:.5,x:19,z:-2,L:[4.6,4.6,-2.4],R:['p',2],a:[1,7,3],b:'ball',w:0})]},
  A:{end:'downB',k:[CLOSE({x:26,z:3.6,u:4,h:15.4,l:.56}),
    {t:.07,x:21.4,h:15.2,l:.46,L:'p',R:[4,1.6,3],a:[7.6,-.6,-1],b:[7.4,.4,1],hd:[0,.1]},
    {t:.16,x:19.2,h:14.8,l:-.2,L:['p',1.4],R:[6,3.4,3],a:[5.6,-5.4,3],b:[4.6,-5.6,-4],hd:[-1.4,-.4]},
    {t:.27,x:20.4,h:12.2,l:-.92,L:[10.4,6,-2.8],R:[12,10,3],a:[2.4,-8.4,4.6],b:[1.4,-8.2,-5],hd:[-1,.2]},
    {t:.37,hit:1,x:22.6,h:4.8,l:-1.4,L:[12.8,8.4,-2.8],R:[13,10.6,3],a:[-4.4,-6,5.4],b:[-5.4,-5,-5.4],hd:[-.7,.6]},
    {t:.5,x:23.6,h:3.7,l:-1.52,L:[14.6,3.6,-2.8],R:[12.6,5,3],a:[-7,.4,5.6],b:[-7.4,1.4,-5.4],hd:[-.5,-.1]}]}});

/* the same scene with the ball in his other arm (a tackler who comes from that side): the free hand's moments change arms */
const mh=f=>Array.isArray(f)?[f[0],f[1],-f[2],f[3]?[f[3][0],f[3][1],-f[3][2]]:undefined]:f&&f.on?{...f,on:[f.on[0],f.on[1],-f.on[2]]}:f;
for(const n of ['side','gang']){ const V=VAR[n]; def(n+'L',{...V,fr:null,B:{...V.B,ball:-V.B.ball,k:V.B.k.map(k=>{ const q={...k}, a=k.a, b=k.b; if(b!=null) q.a=mh(b); else delete q.a; if(a!=null) q.b=mh(a); else delete q.b; return q; })}}); }

/* ═══ ONE MAN ON HIS OWN ═══ the misses, the lines and getting up: written the same way, one man in each */
const ONE={}, one=(name,o)=>{ ONE[name]=Object.assign(o,{name,one:1}); if(!o.top) o.top=null; };
/* THE MISSES. m1 grabs air: both arms shut on nothing. m2 goes down on a knee and claws. m3 slides past on his stomach.
   m4 gets a hand on the jersey and loses it. All of them have already missed: the game decided it */
const DIVE0=o=>({t:0,x:0,z:0,u:0,h:15.4,l:.66,r:0,w:0,R:[6.2,1,2.4],L:[-7.4,3.6,-2.4],a:[7,1.4,1],b:[6.6,2,-1],...o});
one('m1',{len:.86,B:{k:[DIVE0(),
  {t:.1,x:1.6,h:13.8,l:.94,R:'p',L:[-9.6,4,-2.6],a:[8.4,-.6,5.6],b:[8.2,0,-5.6],hd:[.5,-.8]},
  {t:.21,x:4,h:11,l:1.14,R:['p',4],L:[-13.4,6.4,-2.6],a:[7.6,1.4,-4.6],b:[7.4,2.4,4.4],hd:[.4,-.6]},
  {t:.32,hit:1,x:6,h:5,l:1.46,R:[-13.4,6.2,2.6],L:[-14.6,7.4,-2.6],a:[5.6,3.4,-5],b:[5.4,4,4.6],hd:[.8,-.8]},
  {t:.46,x:7.4,h:3.7,l:1.55,R:[-15.4,3.4,2.8],L:[-15.8,3,-2.8],a:[6.4,2.8,-3.6],b:[6.2,3,3.4],hd:[.8,-1]},
  {t:.62,x:8,h:3.5,l:1.5,w:.6,R:[-16.2,1.2,2.8],L:[-16.4,1,-2.8],a:[8.6,2,2],b:[7.4,3,-1.4],hd:[.6,-2.2]},
  {t:.86,x:8,h:3.5,l:1.5,w:0,R:[-16.4,1,2.8],L:[-16.4,1,-2.8],a:[8.8,2.8,2.4],b:[7.6,3,-1.6],hd:[.5,-1.6]}]}});
one('m2',{len:.8,flat:1,B:{k:[DIVE0(),
  {t:.1,x:1.4,h:13.4,l:.62,w:1.6,R:'p',L:[5.4,1.6,-3.2],a:[8.6,-2.4,3.6],b:[3,3.6,-3.4],hd:[.4,-.2]},
  {t:.22,x:4,h:9.4,l:.6,r:.12,w:3.6,L:'p',R:[-6.4,2.2,3],a:[10,-1.6,4],b:[1.4,5,-4],hd:[.4,.2]},
  {t:.34,hit:1,x:5.4,h:7.8,l:.74,r:.16,w:2.6,R:[-8,1.4,3],a:[8.6,4.6,.6],b:{gr:[4.6,.9,-6.4]},hd:[.4,.2]},
  {t:.46,x:5.8,h:7.7,l:.62,r:.06,w:-.4,a:[5.4,6.6,-3.4],hd:[.6,-.6]},
  {t:.6,x:5.8,h:7.9,l:.46,r:0,w:0,a:[3.4,7.4,1.6],b:{gr:[4.6,.9,-6.4]},hd:[.4,-.6]},
  {t:.8,x:5.8,h:7.9,l:.5,R:[-8,1.4,3],L:[1.2,1,-3.2],a:[3.4,7.6,1.8],b:{gr:[4.6,.9,-6.4]},hd:[.3,.2]}]}});
one('m3',{len:.9,B:{k:[DIVE0({h:14.4,l:.86,a:[8.4,.6,1.6],b:[8.2,1,-1.6]}),
  {t:.09,x:2.4,h:11.6,l:1.3,R:['p',4],L:[-13.4,6,-2.6],a:[10.6,.4,1],b:[10.4,.8,-1],hd:[.7,-1]},
  {t:.19,hit:1,x:6.6,h:4.8,l:1.6,R:[-13.4,8,2.6],L:[-14,9,-2.6],a:[10.8,1,2],b:[10.6,1.4,-2],hd:[.8,-1.6]},
  {t:.32,x:12,h:3.6,l:1.52,R:[-14.6,6.6,2.8],L:[-15.6,5,-2.8],a:[10.6,2.2,3],b:[10.4,2.6,-3],hd:[.7,-1.8]},
  {t:.5,x:17,h:3.5,l:1.54,R:[-15.8,3.4,2.8],L:[-16.2,2.2,-2.8],a:[9.8,2.6,3.6],b:[9.4,2.8,-3.6],hd:[.7,-1.2]},
  {t:.68,x:18.6,h:3.4,l:1.55,R:[-16.4,1.2,2.8],L:[-16.5,1,-2.8],a:[8.4,2.9,3],b:[8.4,3,-3],hd:[.6,-.4]},
  {t:.9,x:18.8,h:3.4,l:1.55,R:[-16.4,1,2.8],L:[-16.5,1,-2.8],a:[8.2,3,3],b:[8.2,3,-3],hd:[.5,0]}]}});
one('m4',{len:.92,B:{k:[DIVE0(),
  {t:.09,x:1.8,h:14.8,l:.6,w:3.4,R:'p',L:[5.6,1.4,-2.8],a:[10.6,-2,1.4],b:[1.6,5,-4],hd:[.3,-.2]},
  {t:.2,x:5,h:14.6,l:.76,w:4.2,L:'p',R:[-7.6,3.4,2.8],a:[11,-1.4,.6],b:[-1.4,5.4,-5],hd:[.4,-.1]},
  {t:.32,x:8.6,h:13.2,l:1.0,w:3.6,L:['p',3],R:[4.4,1.6,3],a:[11,.4,.4],b:[-.6,5,-6],hd:[.6,-.3]},
  {t:.43,x:11.4,h:9.8,l:1.12,w:.4,R:['p',2],L:[-9.4,3.4,-3],a:[6.6,-3.6,4.4],b:[6.4,2.6,-3.4],hd:[.6,-.5]},
  {t:.55,hit:1,x:13.4,h:6,l:1.24,w:0,R:[-9,1.6,3],L:[-11,1.8,-3],a:[7.6,5,2.6],b:[7.4,5.4,-3],hd:[.6,-.8]},
  {t:.7,x:14.2,h:5.6,l:1.2,R:[-9.6,1.2,3],L:[-11,1.2,-3],a:[6.8,5.4,2.6],b:[6.8,5.6,-3],hd:[.6,-1.6]},
  {t:.92,x:14.2,h:5.6,l:1.22,R:[-9.6,1.2,3],L:[-11,1.2,-3],a:[6.8,5.4,2.6],b:[6.8,5.6,-3],hd:[.4,.4]}]}});
/* A PANCAKE: driven back on his heels, his feet go, and he is flat on his back */
one('cake',{len:.74,B:{k:[{t:0,x:0,z:0,u:0,h:14.8,l:.3,r:0,w:0,R:[3,1,3.6],L:[-4.4,1.4,-3.6],a:[7,-.6,-.6],b:[7,-.4,.6]},
  {t:.1,x:-3,h:15,l:-.06,w:1.4,L:'p',R:[-3.4,1.8,3.6],a:[5.6,-4.6,3],b:[5,-4.4,-3.4],hd:[-.6,.3]},
  {t:.22,x:-7.4,h:13,l:-.56,R:'p',L:[4.4,3.6,-3.6],a:[2.4,-7.8,5],b:[1.6,-7.6,-5.2],hd:[.2,.6]},
  {t:.35,hit:1,x:-11.4,h:4.6,l:-1.3,w:0,R:[11.6,7.6,3.4],L:[12.6,9,-3.4],a:[-3,-6.4,5.6],b:[-3.6,-6,-5.6],hd:[-.3,1]},
  {t:.48,x:-12.6,h:3.8,l:-1.52,R:[12.6,6,3.6],L:[14,4.4,-3.4],a:[-5.4,.6,5.8],b:[-6,1,-5.6],hd:[-.6,.2]},
  {t:.74,x:-12.8,h:3.4,l:-1.5,R:[11.4,1.1,3.8],L:[15.6,1.1,-3.4],a:[-4.4,2.6,5.6],b:[-5.4,2.6,-5.6],hd:[-.4,.2]}]}});

/* THE LINES. Loops: a man driving, a man giving ground, two ways of fighting for the hands, a man sitting down against it,
   a swim over the top, and the set of a blocker with nobody on him yet. fps 15: eight to twelve pictures in each */
/* each man works a shoulder: he is drawn a little to his right and turned back in, so the two of them do not hide each other */
const loop=(name,len,k)=>{ k=k.map((q,i)=>({...q,z:(q.z||0)+3,...(i?{}:{u:-.36})})); one(name,{len,flat:1,loop:1,fps:15,B:{k:[...k,{...k[0],t:len}]}}); };
loop('push',.54,[{t:0,x:0,z:0,u:0,h:13.8,l:.68,r:0,w:.8,R:[3.6,1,3.6],L:[-8,2.4,-3.6],a:[8.6,-.8,-1.4],b:[8.4,.2,1.2],hd:[-.7,-.4]},
  {t:.14,x:.8,h:13.4,l:.74,w:0,R:[-1,1,3.6],L:[-1,4.4,-3.6],a:[8.4,-1.2,-1.4],b:[8.6,-.6,1.2]},
  {t:.27,x:0,h:13.8,l:.68,w:-.8,R:[-8,2.4,3.6],L:[3.6,1,-3.6],a:[8.4,.2,-1.2],b:[8.6,-.8,1.4]},
  {t:.41,x:.8,h:13.4,l:.74,w:0,R:[-1,4.4,3.6],L:[-1,1,-3.6],a:[8.6,-.6,-1.2],b:[8.4,-1.2,1.4]}]);
loop('give',.6,[{t:0,x:0,z:0,u:0,h:14.2,l:.2,r:.05,w:-1,R:[4.6,1,3.8],L:[-3,3.2,-3.8],a:[6.6,.4,-1.4],b:[5.6,2.2,.6],hd:[-.6,.2]},
  {t:.15,x:-.8,h:14.6,l:.12,r:0,w:.6,R:[1.6,1,3.8],L:[-5,1,-3.8],a:[6.2,-1.4,-1],b:[6.4,.4,1],hd:[-.9,.4]},
  {t:.3,x:0,h:14.2,l:.2,r:-.05,w:1,R:[-3,3.2,3.8],L:[4.6,1,-3.8],a:[5.6,2.2,-.6],b:[6.6,.4,1.4],hd:[-.6,.2]},
  {t:.45,x:-.8,h:14.6,l:.12,r:0,w:-.6,R:[-5,1,3.8],L:[1.6,1,-3.8],a:[6.4,.4,-1],b:[6.2,-1.4,1],hd:[-.9,.4]}]);
loop('hands',.92,[{t:0,x:0,z:0,u:0,h:13.8,l:.44,r:0,w:-1.6,R:[-3.4,1,4.4],L:[3.6,1,-4.2],a:[3,4,2.6],b:[8.4,-.4,1.4],hd:[-.3,0]},
  {t:.14,x:.6,z:1.4,w:2.8,l:.52,a:[9.4,-1.4,-1.6],b:[4.4,2,-1.6]},
  {t:.28,x:.4,w:1.6,h:14.2,a:[6,3.4,-4.4],b:[4.4,3.4,-2]},
  {t:.44,x:-.4,z:-1.4,w:-2.4,l:.36,R:'p',L:'p',a:[3.4,1.4,3.4],b:[9.2,-2.2,1.8],hd:[-.6,.1]},
  {t:.6,x:.4,w:-1,l:.5,h:13.6,a:[7.6,-2.4,1],b:[6.8,1.6,3.6]},
  {t:.76,x:.8,w:1.4,l:.54,a:[8.8,.2,-1.2],b:[5,3.8,-1]}]);
loop('anchor',1.06,[{t:0,x:0,z:0,u:0,h:12.8,l:.4,r:0,w:.4,R:[3.2,1,5],L:[-4.4,1,-4.8],a:[8,-.8,-1.6],b:[7.8,-.2,1.4],hd:[-.7,.1]},
  {t:.18,x:-.8,h:12.2,l:.3,r:.06,w:-.6,a:[6.4,0,-1.6],b:[6.2,.6,1.4]},
  {t:.36,x:.6,h:13,l:.5,r:0,w:.8,R:'p',L:'p',a:[8.8,-1.4,-1.6],b:[8.4,-.8,1.4]},
  {t:.54,x:.2,h:12.8,l:.42,r:-.05,w:0,R:[1,1,5],L:[-4.4,1,-4.8],a:[7.6,-.6,-1.6],b:[7.4,0,1.4]},
  {t:.72,x:-.9,h:12.3,l:.3,r:0,w:-.8,R:'p',L:[-6.4,1,-4.8],a:[6.2,.2,-1.4],b:[6.2,.4,1.4]},
  {t:.9,x:.5,h:13,l:.52,w:.6,R:'p',L:'p',a:[8.8,-1.4,-1.6],b:[8.4,-1,1.4]}]);
loop('swim',1.0,[{t:0,x:0,z:0,u:0,h:13.8,l:.5,r:0,w:-.6,R:[3.6,1,3.6],L:[-6,1.4,-3.6],a:[7.6,-.6,-1],b:[7.8,.2,1],hd:[-.5,0]},
  {t:.16,x:.4,h:14.8,l:.36,r:-.14,w:-3,L:[-1,3.4,-4],R:'p',a:[2.4,-6.4,3.6,[-.4,-.6,.8]],b:[8.6,1,3]},
  {t:.32,x:1,z:2.4,h:15.6,l:.4,r:-.2,w:1,L:[4.4,1,-4.4],R:['p',2.6],a:[5.4,-10,1.4,[-.2,-.6,.8]],b:[6.4,4,3.4],hd:[-.2,.4]},
  {t:.48,x:1.6,z:3.4,h:14.6,l:.58,r:-.1,w:3.4,L:'p',R:[1.4,3.4,3],a:[9.4,-3.4,-2.6],b:[3.4,5.6,-1]},
  {t:.64,x:1,z:2,h:13.6,l:.62,r:0,w:2,R:[5.4,1,3.4],L:'p',a:[7.4,4.6,-2.4],b:[4.6,3.4,-1]},
  {t:.82,x:.4,h:13.6,l:.56,w:0,R:'p',L:[-4.4,2.4,-3.6],a:[7.8,.6,-1],b:[7,1,.4]}]);
loop('set',.6,[{t:0,x:0,z:0,u:0,h:13.6,l:.3,r:0,w:0,R:[2.4,1,4.6],L:[-3.4,1,-4.4],a:[5.4,1.4,-1.4],b:[5.4,1.4,1.4],hd:[-.2,.2]},
  {t:.15,h:14,l:.26,R:[1.4,2.6,5],L:'p',a:[5,.6,-1.2],b:[5.2,1.6,1.2]},
  {t:.3,h:13.6,l:.3,R:[-.4,1,4.8],L:'p',a:[5.4,1.6,-1.4],b:[5.2,.8,1.4]},
  {t:.45,h:14,l:.26,R:'p',L:[-1.6,2.4,-4.8],a:[5.2,1.4,-1.2],b:[5,.6,1.2]}]);

/* ═══ SHORT PIECES OF ONE MAN ═══ (12-29) the handoff and the fake, the sideline, the hand on the grass, the men who come late to a pile.
   The game writes on the man what is shown: xk its name, xt0 since when, xd the way he faces in it (eighths), xf in a mirror. Nothing here moves anybody: he is drawn where the game has him (still), and
   his feet go back under him at about the pace he has. Whatever else happens to him (a scene, a tackle, a tap) comes first, and where the pictures are not there yet he is drawn as ever.
   ways: the ways it is made for, unmirrored. legs: pose after pose over his ten running legs, as the catches are. hold: the last picture stands until the game says otherwise */
const RUNL=W.RUN3?W.RUN3.run():null, xSets={}, xone=(name,set,ways,o)=>{ one(name,{flat:1,still:1,ways,set,...o}); (xSets[set]=xSets[set]||[]).push(name); };
function onLegs(name,set,ways,S,ball){ if(!RUNL) return; const fr=[]; S.forEach((s,j)=>RUNL.forEach((F0,i)=>{ const h=-F0.hip[1], b={l:s.l,r:0,w:(F0.tw||0)*(s.tw==null?.3:s.tw),h}, T=trunk(b), arm=(p,sd)=>{ const Sh=sd>0?T.sR:T.sL, [el,ha]=bones(Sh,[Sh[0]+p[0],Sh[1]+p[1],Sh[2]+p[2]],UPR,FOR,p[3]||[-.5,.8,sd*.55]); return {elbow:el,hand:ha,sleeve:.5}; };
    const hd=s.hd||[0,0,0], f={...F0,hip:[F0.hip[0],-h],lean:s.l,roll:0,tw:b.w,armR:arm(s.a,1),armL:arm(s.b,-1),head:[T.head[0]+hd[0],T.head[1]+hd[1],T.head[2]+hd[2]]}; delete f.ball;
    if(ball){ const p=f.armR.hand, q=f.armL.hand, c=[0,1,2].map(k=>(p[k]+q[k])/2); f.ball={a:[c[0]-1.6,c[1]+.4,c[2]-1.4],b:[c[0]+3.4,c[1]-.8,c[2]+1.4],hh:1.95,hand:'R',flank:0}; }
    fr.push({i:fr.length,t:fr.length*.01,B:{f,x:0,z:0,u:0,h}}); }));
  xone(name,set,ways,{len:fr.length*.01,legs:1,B:{ball:ball?1:0,k:[]},fr:{frames:fr,pos:()=>()=>[0,0],at:t=>cl(Math.floor(t*100+.01),0,fr.length-1),roles:['B']}}); }
/* THE HANDOFF. The passer: the ball at his belt, out to the runner at arm's length, a little low, and there it stays until he comes by. Then the hands are empty and one goes to his hip, or he takes it back to that hip himself */
const QG={h:14.8,l:.24,R:[-3.8,1,3.2],L:[5.2,1,-3.4]};
xone('xOut','ho','07',{len:.2,hold:1,B:{ball:1,k:[{t:0,x:0,z:0,u:0,h:16.9,l:.1,r:0,w:0,R:[-2.6,1,3],L:[2,1,-3],a:[4.4,6.8,-4.6],b:[4.6,6.6,4.4],bl:1,hd:[.2,0]},
  {t:.06,h:16,l:.16,L:[4,2,-3.6],R:'p',a:[7.6,5,-5],b:[7.8,4.8,5],bl:1},
  {t:.12,...QG,R:'p',a:[10.6,3.8,-5.2],b:[10.6,3.6,5.2],bl:1,hd:[.4,.2]},{t:.2,...QG,R:'p',L:'p',a:[10.8,3.8,-5.2],b:[10.8,3.6,5.2],bl:1,hd:[.4,.2]}]}});
xone('xGive','ho','07',{len:.44,B:{ball:0,k:[{t:0,x:0,z:0,u:0,r:0,w:0,...QG,a:[10.6,3.6,-3.4],b:[10.4,3.4,3.4],hd:[.4,.2]},
  {t:.07,h:15,l:.2,w:-1.4,R:'p',L:'p',a:[3.4,6.6,1.4],b:[7.4,5.4,2]},
  {t:.15,h:15.2,l:.18,w:-2.4,R:'p',L:'p',a:[-3.2,8.2,1.6,[-1,.2,.6]],b:[3.4,8.2,-.6],hd:[.5,.1]},{t:.44,h:15.6,l:.16,w:-2.2,R:'p',L:'p',a:[-3,8.4,1.6,[-1,.2,.6]],b:[2.8,8.4,-1],hd:[.5,.1]}]}});
xone('xKeep','ho','07',{len:.24,B:{ball:1,k:[{t:0,x:0,z:0,u:0,r:0,w:0,...QG,a:[10.6,3.8,-5.2],b:[10.6,3.6,5.2],bl:1,hd:[.4,.2]},
  {t:.06,h:15.2,l:.18,w:-1.8,R:'p',L:'p',a:[4,6.6,-1],b:[6.4,5.8,2.4],bl:1},
  {t:.12,h:15.8,l:.12,w:-3,R:'p',L:'p',a:[-2,8.4,1.8,[-1,.2,.6]],b:[3.2,8,-.4],bl:1,hd:[.4,0]},{t:.24,h:16.9,l:.06,w:-1,R:[-2.6,1,3],L:'p',a:[2.6,6.6,-2.4],b:[4.4,6,3.4],bl:1,hd:[0,0]}]}});
onLegs('xDrop','ho','2',[{l:.3,a:[9.8,4.2,-5],b:[9.8,4,5],hd:[.4,0]}],1);
/* the runner over his own legs: the elbow on the passer's side up at his chin and the other arm at his belt; then both shut and he is folded over them, whether there is a ball in there or not */
onLegs('xPocket','ho','04567',[{l:.27,a:[6.4,1.2,-6.4,[.5,-.6,1]],b:[5.2,6.8,5.6],hd:[.2,.1]}]);
onLegs('xFold','ho','04567',[{l:.52,a:[4.6,4.4,-6.4],b:[5,6,5.4],hd:[.5,.3]}]);
/* THE SIDELINE. The man who shoves him: both hands into his ribs, then he stops himself at the paint. ways: toward the stand */
xone('xShove','side','017',{len:.42,fps:24,B:{k:[{t:0,x:0,z:0,u:0,h:15.6,l:.34,r:0,w:0,R:[-6,2.6,2.8],L:[5.6,1,-2.8],a:[1,3.4,1.6,[-1,.3,.7]],b:[1,3.4,-1.6,[-1,.3,-.7]],hd:[.2,0]},
  {t:.06,x:3,h:15,l:.38,L:'p',R:[1,3,3],a:[7.4,.6,-2],b:[7.4,.8,2]},
  {t:.12,x:6,h:14.4,l:.5,L:'p',R:[7.4,1,3],a:[11.2,-.4,-2.4],b:[11.2,-.2,2.4],hd:[-.3,.2]},{t:.2,x:8.6,h:14.4,l:.48,L:['p',2.4],R:'p',a:[11.2,.2,-2.4],b:[11.2,.4,2.4],hd:[-.3,.2]},
  {t:.27,x:10.4,h:14,l:.16,R:'p',L:[7.6,1.4,-3],a:[7.4,1.6,2],b:[7.4,1.8,-2]},
  {t:.33,x:11.6,h:13.6,l:-.14,R:['p',1.4],L:'p',a:[4.4,3.6,5],b:[4.4,3.8,-5],hd:[.4,.2]},
  {t:.42,x:12,h:16.4,l:.04,R:[1,1,3.2],L:[2,1,-3.2],a:[1.8,8.4,2],b:[1.8,8.4,-2],hd:[.2,0]}]}});
/* HE IS HIT AS HE THROWS (12-30): two hands in his chest as he comes down out of the throw. Back on his heels, a foot goes behind him and takes it, and he stands where he stood. ways: the way he looks, at the man who hit him */
xone('xBack','hit','7',{len:.42,fps:17,B:{k:[{t:0,x:0,z:0,u:0,h:16.4,l:.02,r:0,w:2.4,R:[-1.4,1.6,3],L:[4.4,1,-3],a:[7,2.4,-1.6],b:[4.4,5.4,-2.6],hd:[.5,.5]},
  {t:.06,x:-1.8,h:15.8,l:-.3,w:1.2,L:'p',R:[-5.4,3.6,3.2],a:[8.4,-1.6,2.2],b:[7.4,.6,-3.4],hd:[1,.7]},
  {t:.13,x:-4.2,h:14.2,l:-.46,w:0,L:['p',1],R:[-8.4,1,3.4],a:[6.4,-4.4,5],b:[6,-3.6,-5.4],hd:[1.1,.8]},
  {t:.2,x:-5.6,h:13.6,l:-.4,w:-1,R:'p',L:[5.4,2.6,-3.2],a:[4.4,-1.4,8],b:[4.4,-.8,-8],hd:[.8,.5]},
  {t:.28,x:-6,h:14.6,l:-.14,w:-.6,R:'p',L:[1.6,2.4,-3.2],a:[4.4,4.4,5.4],b:[4.4,4.6,-5.4],hd:[.4,.3]},
  {t:.36,x:-5.4,h:16,l:.1,w:0,R:'p',L:[-1.4,1,-3.2],a:[3.4,6.8,3],b:[3.4,7,-3],hd:[.2,.1]},
  {t:.42,x:-5,h:16.8,l:.08,R:[-1.6,1,3],L:[1.2,1,-3],a:[2,8.2,2],b:[2,8.2,-2],hd:[0,0]}]}});
/* the man who is shoved: tipped over toward the stand, a foot across, a hop, then he digs in and stands. s: the stand is on his right (1) or his left (-1); the ball stays where he carries it */
const pushed=s=>{ const I=s>0?'L':'R', O=s>0?'R':'L'; return [RUN0({l:.3,h:17}),
  {t:.08,x:4.6,z:s*1,h:16.8,l:.22,r:s*.27,[O]:'p',[I]:[1.4,4.4,-s*1.4],b:[2,-2.4,-6.4]},
  {t:.16,x:8.4,z:s*2.6,h:16.4,l:.2,r:s*.5,[O]:['p',2],[I]:[5.6,1,s*4.6],b:[3.4,-3,-6]},
  {t:.24,x:11.6,z:s*4.4,h:17.2,l:.18,r:s*.58,[I]:['p',3.4],[O]:[4.4,1.6,s*8.4],b:'cover',hd:[.2,.2]},
  {t:.34,x:14.8,z:s*5.8,h:13.4,l:-.04,r:s*.24,[O]:'p',[I]:[8.8,1,s*1.4],b:'cover'},
  {t:.42,x:16.4,z:s*6.4,h:13.8,l:-.2,r:s*.06,[I]:'p',[O]:[7.4,1.2,s*4],b:[4.4,2.4,-4],hd:[.5,.3]},
  {t:.49,x:17,z:s*6.6,h:15.8,l:-.04,r:0,[O]:'p',[I]:[1,2.4,-s*2.6],b:[2.4,6.4,-2.6]},
  {t:.56,x:17.4,z:s*6.6,h:17,l:.06,r:0,w:0,R:[1.4,1,2.6],L:[-1,1,-2.8],b:[1.8,8.2,-1.8],hd:[0,0]}]; };
xone('xPushR','side','367',{len:.56,fps:24,B:{ball:1,k:pushed(1)}}); xone('xPushL','side','156',{len:.56,fps:24,B:{ball:1,k:pushed(-1)}});
/* running straight at the stand he is tipped over forward */
xone('xPushF','side','04',{len:.56,fps:24,B:{ball:1,k:[RUN0({l:.34,h:17}),
  {t:.08,x:5,h:16.4,l:.56,w:-1.4,R:'p',L:[1.4,4.4,-2.4],b:[3.4,-2,-6.4],hd:[-.4,.2]},
  {t:.16,x:9.6,h:15.2,l:.68,w:-2,R:['p',2.4],L:[7.6,1,-2.6],b:[7,-.6,-5],hd:[-.2,-.2]},
  {t:.24,x:13.6,h:14.8,l:.6,w:1,L:'p',R:[6.4,3.4,2.6],b:'cover'},
  {t:.33,x:17,h:12.8,l:.12,w:1.6,L:['p',2],R:[9.6,1.2,2.6],b:'cover',hd:[.2,.2]},
  {t:.42,x:18.8,h:13.6,l:-.18,w:.4,R:'p',L:[6.4,1,-3],b:[4.4,2.4,-4],hd:[.5,.3]},
  {t:.49,x:19.2,h:15.8,l:-.04,w:0,R:[1,2.4,2.6],L:'p',b:[2.4,6.4,-2.6]},
  {t:.56,x:19.6,h:17,l:.06,R:[1.4,1,2.6],L:[-1,1,-2.8],b:[1.8,8.2,-1.8],hd:[0,0]}]}});
/* nobody near: he eases up over the line, two short steps with the shoulders back */
xone('xEase','side','0134567',{len:.46,fps:20,B:{ball:1,k:[RUN0({l:.21,h:17,w:.6}),
  {t:.1,x:5,h:16.4,l:.04,w:-.6,R:'p',L:[4.6,1.6,-2.4],b:[2.4,5.4,-3.4]},
  {t:.2,x:9,h:15.8,l:-.1,w:.4,L:'p',R:[4.8,1.4,2.4],b:[3.4,6,-4],hd:[.3,.1]},
  {t:.31,x:12.4,h:16,l:-.06,w:-.4,R:'p',L:[4.2,1.2,-2.4],b:[4.6,6.8,-4.4],hd:[.3,.1]},
  {t:.46,x:15.4,h:16.8,l:.08,w:.4,L:'p',R:[3.4,1.4,2.4],b:[2.6,7.2,-2.6],hd:[0,0]}]}});
/* HE KEEPS HIS FEET: over too far, his free hand on the grass, a long step under him, and he runs on */
xone('xHand','feet','013457',{len:.44,B:{ball:1,k:[RUN0({l:.4}),
  {t:.05,x:3,h:15.8,l:.6,r:-.08,w:-1,R:'p',L:[-5.4,4.4,-2.4],b:[2.4,-2,-8.4]},
  {t:.1,x:6.2,h:12.6,l:.94,r:-.22,w:-2,R:['p',1.8],L:[2.4,3.4,-3],b:[8.4,3.6,-3.4],hd:[.4,-.6]},
  {t:.16,x:10,h:9.8,l:1.24,r:-.34,w:-2.4,L:[5.4,1,-3.4],R:[-13.6,2.4,2.4],b:{gr:[13,.9,-3.6]},hd:[.6,-1.4]},
  {t:.21,x:13.2,h:10.4,l:1.2,r:-.32,w:-2,L:'p',R:[-7.4,5.4,2.6],b:{gr:[9.8,.9,-3.6]},hd:[.6,-1.6]},
  {t:.27,x:17,h:12.6,l:.94,r:-.12,w:.6,L:['p',2],R:[12.4,1.4,2.6],b:[4.4,6.4,-3.4],hd:[.5,-1]},
  {t:.33,x:20.8,h:14.4,l:.68,r:0,w:1.4,R:'p',L:[1,4,-2.4],b:[-1.6,6.8,-3.6],hd:[.3,-.4]},
  {t:.38,x:24,h:16,l:.5,w:-.4,R:['p',2.4],L:[7,1,-2.4],b:[1.6,5.6,-3]},
  {t:.44,x:27.6,h:17,l:.36,w:-1.2,L:'p',R:[-1,5,2.4],b:[-2.4,6.4,-2.6],hd:[0,0]}]}});
xone('xTrip','feet','013457',{len:.23,B:{ball:1,k:[RUN0({l:.42}),
  {t:.05,x:3,h:16,l:.6,w:-1.4,R:'p',L:[-1.4,4,-2.4],b:[3,-1.4,-8]},
  {t:.11,x:6.6,h:14,l:.7,w:-2,R:['p',2.6],L:[10,1.2,-2.4],b:[6.4,-1,-6.4],hd:[.3,-.4]},
  {t:.17,x:10.4,h:15.4,l:.54,w:.4,L:'p',R:[1.4,4.4,2.4],b:[2,4,-4.4]},
  {t:.23,x:14,h:16.9,l:.38,w:1.2,L:['p',2],R:[6.8,1,2.4],b:[3.4,4.4,-2],hd:[0,0]}]}});
/* THE LATE MEN. He pulls up at the edge of it: a heel in, arms out in front of him, and a small step back */
xone('xPull','late','01267',{len:.44,fps:24,B:{k:[{t:0,x:0,z:0,u:0,h:16.6,l:.3,r:0,w:1,R:[-6.6,3.6,2.4],L:[5.8,1,-2.4],a:[4.4,3.4,1],b:[-3.6,6.4,-2.6]},
  {t:.06,x:2.6,h:16,l:.04,w:0,L:'p',R:[3.4,3,2.8],a:[3.4,3.4,3],b:[2.4,3.8,-3.4]},
  {t:.13,x:4.6,h:13.8,l:-.14,L:'p',R:[9.4,1.4,3],a:[7,1.6,4.4],b:[6.6,1.8,-4.6],hd:[.3,.2]},
  {t:.19,x:5.6,h:13.6,l:-.24,R:'p',L:[5.6,1,-3.4],a:[9.4,2.4,4.6],b:[9.4,2.6,-4.6],hd:[.6,.3]},{t:.29,x:6.2,h:13.8,l:-.22,R:'p',L:'p',a:[9.2,2.8,4.6],b:[9.2,3,-4.6],hd:[.7,.4]},
  {t:.36,x:6.2,h:15.4,l:.04,R:['p',2],L:'p',a:[5,6,3.4],b:[5,6.2,-3.4],hd:[.7,1]},
  {t:.44,x:5.6,h:16.7,l:.08,R:[-1.4,1,3],L:[1.4,1,-3],a:[1.8,8.4,1.8],b:[1.8,8.4,-1.8],hd:[.5,.6]}]}});
/* are all the pictures of a set there? once they are, they stay */
const xThere={}, SOLO=new Set(['xEase','xHand','xTrip','xPull','xBack']); function xReady(C,E){ if(SOLO.has(C.name)&&E) return oneReady(C,E); const s=C.set; if(xThere[s]===true) return true; const now=typeof performance!=='undefined'?performance.now():0; if(xThere[s]&&now-xThere[s]<400) return false;
  for(const n of xSets[s]){ const V=ONE[n]; build(V); for(const w of V.ways) for(let i=0;i<V.fr.frames.length;i++){ if(!PICS.has(nameOf(V,'B',i,turnAt(V,{d8:+w,fl:0},i,V.fr.frames[i].B.u),false))){ xThere[s]=now||1; return false; } } } xThere[s]=true; return true; }

/* (12-30) one that is about him alone, and nobody else shows his half of it, only needs its own few pictures the way he faces in it: the stumble to the right is there long before the one to the left */
function oneReady(V,E){ const w=V.name+(E.d8|0)+(E.fl?'m':''); if(xThere[w]===true) return true; const now=typeof performance!=='undefined'?performance.now():0; if(xThere[w]&&now-xThere[w]<400) return false; build(V);
  for(let i=0;i<V.fr.frames.length;i++) if(!PICS.has(nameOf(V,'B',i,turnAt(V,E,i,V.fr.frames[i].B.u),false))){ xThere[w]=now||1; return false; } return xThere[w]=true; }

/* and a scene of two, whether all of it is there in the ways it is asked for: slung down stays as it always was until then */
function vReady(n,ways){ const k='v '+n; if(xThere[k]===true) return true; const V=VAR[n], now=typeof performance!=='undefined'?performance.now():0; if(!V||xThere[k]&&now-xThere[k]<400) return false; build(V);
  for(const w of ways) for(let i=0;i<V.fr.frames.length;i++) for(const r of ['A','B']){ if(!PICS.has(nameOf(V,r,i,turnAt(V,{d8:+w,fl:0},i,V.fr.frames[i][r].u),false))){ xThere[k]=now||1; return false; } } return xThere[k]=true; }

/* ═══ GETTING UP ═══ out of the very drawing a scene left him in, turning to where he will face. style 0 straight up,
   1 slow (a big hit: he lies there, gets to a knee, then his feet), 2 he pounds the turf first, 3 up on a knee he points
   the way he is going, then stands */
const UPS=new Map();
function poseOf(V,r){ const q=build(V).frames[V.fr.frames.length-1][r], f=q.f, h=-f.hip[1], T=trunk({l:f.lean,r:f.roll,w:f.tw,h}); let l=f.lean, ro=f.roll, w=f.tw, dl=0, T2=T;
  /* on his side, tipped over a shoulder: the same body said the other way, along the line he lies on (dl: how far that is turned
     from the way he faced, in eighths), so he rolls up out of it instead of spinning round on the grass */
  if(Math.abs(ro)>1){ const back=T.fw[1]<0, sg=T.up[2]>0?1:-1; dl=(back?-sg:sg)*2; l=(back?-1:1)*Math.acos(cl(-T.up[1],-1,1)); w=cl((T.sL[1]-T.sR[1])/2,-5.2,5.2)*(back?1:-1); ro=0; T2=trunk({l,r:0,w,h}); }
  const c=Math.cos(dl*Q8), s=Math.sin(dl*Q8), tn=p=>dl?[p[0]*c+(p[2]||0)*s,p[1],-p[0]*s+(p[2]||0)*c]:p, ft=g=>{ const p=tn(g.ankle); return [p[0],Math.max(.9,-p[1]),p[2]]; }, hn=(g,S)=>{ const p=tn(g.hand); return [p[0]-S[0],p[1]-S[1],p[2]-S[2]]; }, hd=tn(f.head);
  return {k:{t:0,x:0,z:0,u:0,h,l,r:ro,w,hd:[hd[0]-T2.head[0],hd[1]-T2.head[1],hd[2]-T2.head[2]],R:ft(f.legR),L:ft(f.legL),a:hn(f.armR,T2.sR),b:hn(f.armL,T2.sL)},ball:V[r].ball,u:q.u,dl}; }
function upClip(V,r,style,du){ const key=V.name+r+style+'|'+Math.round(du*2); let C=UPS.get(key); if(C) return C;
  const P0=poseOf(V,r), k0=P0.k, bl=P0.ball, lie=k0.l>.9?1:k0.l<-.75?-1:0, K=[k0], q=(k)=>{ if(bl>0) delete k.a; if(bl<0) delete k.b; if(k.u!=null) k.u*=du; K.push(k); }; let t=0;
  if(bl) k0[bl>0?'a':'b']='ball';
  if(k0.h>12){ q({t:.2,h:16.6,l:.14,r:0,w:0,u:1,R:[1,1,3],L:[-1,1,-3],a:[1.6,8.4,1.6],b:[1.6,8.4,-1.6],hd:[0,0]}); t=.2; }
  else { /* what he does before he gets up */
    if(style===1){ if(lie<0){ q({t:.22,h:3.5,l:-1.42,a:[-3,-2.6,-2.6],b:[-4,2.8,-5],hd:[.4,-.2]}); q({t:.42,h:3.4,l:-1.5,a:[-3.4,-2.4,-2.6],R:[8.4,1.1,3.4],hd:[-.3,.2]}); } else { q({t:.2,h:3.7,l:1.46,a:[6,2.4,-2.6],b:[5.6,2.8,2.6],hd:[.6,.4]}); q({t:.42,h:3.5,l:1.52,hd:[.4,.8]}); } t=.42; }
    if(style===2){ if(lie<0){ q({t:.16,h:3.5,l:-.7,b:[1,-6,-6],a:[1,-6,6],hd:[.6,.6]}); q({t:.26,h:3.5,l:-.66,b:[-2,6.4,-6],a:[-2,6.4,6],hd:[.8,1]}); q({t:.4,h:3.5,l:-.6,b:[1,-5,-6],a:[1,-5,6]}); q({t:.5,h:3.5,l:-.56,b:[-2,6.4,-6],a:[-2,6.4,6]}); t=.56; }
      else { q({t:.14,h:4.4,l:1.3,a:[4,-6.6,3.6],b:[3.6,-6.6,-3.6],hd:[.6,-.8]}); q({t:.24,h:3.8,l:1.44,a:[7.4,3.6,3],b:[7.4,3.6,-3],hd:[.8,.6]}); q({t:.38,h:4.4,l:1.3,a:[4,-6,3.6],b:[3.6,-6,-3.6],hd:[.6,-.6]}); q({t:.48,h:3.8,l:1.44,a:[7.4,3.6,3],b:[7.4,3.6,-3],hd:[.8,.6]}); t=.54; } }
    if(lie>0){ q({t:t+.13,h:5,l:1.3,r:0,w:0,R:[-9.6,1.2,2.8],L:[-10.6,1.2,-2.8],a:{gr:[10.6,.9,5]},b:{gr:[10.6,.9,-5]},hd:[.5,-1]});
      q({t:t+.28,x:.4,h:7.8,l:1.02,u:.4,R:[-7.4,1,2.8],L:[3.6,1,-3.2],a:{gr:[8.6,.9,4]},b:{gr:[8.4,.9,-5]},hd:[.4,-.6]}); }
    else { q({t:t+.14,h:3.6,l:lie<0?-.8:Math.min(.2,k0.l),r:0,w:.6,R:[7,1,3.4],L:[10.6,1.1,-3.2],a:[4.6,2.6,3],b:{gr:[-8.4,.9,-6]},hd:[1,-.3]});
      q({t:t+.28,x:1.4,h:6.6,l:.34,u:.4,w:2,R:[3.4,1,3.4],L:[-4.6,1,-2.6],a:[5.6,3.4,2],b:{gr:[.6,.9,-7]},hd:[.4,.2]}); }
    const s=lie>0?'R':'L', o=lie>0?'L':'R', sd=lie>0?-1:1;   /* the knee that is down, the foot that is planted */
    if(style===3){ q({t:t+.42,x:.6,h:8.4,l:.16,u:1,[s]:[-7.6,1.2,-sd*2.8],[o]:[4.8,1,sd*3.2],a:bl>0?null:[7,-3,2.4],b:bl<0?null:[7,-3,-2.4],hd:[.2,0]}); if(K[K.length-1].a===null) delete K[K.length-1].a; if(K[K.length-1].b===null) delete K[K.length-1].b;
      q({t:t+.54,h:8.6,l:.2,u:1,a:[10.4,-1.6,1.6],b:[10.4,-1.6,-1.6],hd:[.4,-.2]}); q({t:t+.86,h:8.6,l:.2,u:1,a:[10.6,-1.2,1.6],b:[10.6,-1.2,-1.6],hd:[.4,0]}); t+=.5; }
    if(style===1){ q({t:t+.46,h:8,l:.5,u:.6,[s]:[-7.4,1.2,-sd*2.8],[o]:[4.6,1,sd*3.2],a:[4.6,5.4,1],b:[4.6,5.4,-1],hd:[.5,1.2]}); q({t:t+.62,h:8,l:.56,u:.6,hd:[.5,1.4]}); t+=.3; }
    q({t:t+.44,x:1,h:12.2,l:.7,u:style===3?1:.7,r:0,w:0,[o]:'p',[s]:[-6.4,2.4,-sd*2.8],a:[3.4,6.4,1.6],b:[3.4,6.4,-1.6],hd:[.2,.2]});
    q({t:t+.57,x:.4,h:15.6,l:.34,u:1,[o]:'p',[s]:[-1,2,-sd*3],a:[2.4,7.4,2],b:[2.4,7.4,-2],hd:[0,0]});
    q({t:t+.68,x:0,z:0,h:16.8,l:.1,u:1,R:[.8,1,3],L:[-.8,1,-3],a:[1.4,8.6,1.6],b:[1.4,8.6,-1.6],hd:[0,0]}); t+=.68; }
  K[0].x=0; C=one('up'+key,{len:t,flat:1,up:1,B:{ball:bl,k:K}}); C=ONE['up'+key]; UPS.set(key,C); return C; }

/* ═══ WHICH ONE ═══ */
/* the pick: a number made from where they are and who they are (never from the game's dice), so nothing else in the play moves */
const mix=(...a)=>{ let h=2166136261; for(const v of a){ h^=Math.round((+v||0)*997)|0; h=Math.imul(h,16777619); h^=h>>>13; } return ((h>>>0)%9973)/9973; };
const way=(vx,vy)=>((Math.round(Math.atan2(-vy,vx)/Q8)%8)+8)%8, DIRW={'1':0,down:2,'-1':4,up:6};
/* which side of the way he is going a man is, and how far round: 0 dead ahead, 180 right behind; + on his right */
const bear=(d8,dx,dy)=>{ const a=d8*Q8, ux=Math.cos(a), uy=-Math.sin(a), n=hyp(dx,dy); if(n<.05) return 0; return Math.acos(cl((dx*ux+dy*uy)/n,-1,1))*180/Math.PI*(dx*uy-dy*ux<0?-1:1); };
/* set the scene up: its way, which side it is played on, and where the other man really is as it starts, so he comes in from there */
function start(e,name,d8,fl,dx,dy,sz,g){ const V=VAR[name]; build(V); e.v=name; e.d8=d8; e.fl=fl?1:0; const d=fl?(4-d8+8)%8:d8, c=Math.cos(d*Q8), s=Math.sin(d*Q8);
  const from=(r,dx,dy,cap)=>{ const sx=dx*sz*(fl?-1:1), sy=-dy*sz/DK, a=V.fr.pos(r)(0); let ox=sx*c+sy*s-a[0], oz=-sx*s+sy*c-a[1]; const n=hyp(ox,oz); if(n>cap){ ox*=cap/n; oz*=cap/n; } return [Math.round(ox*10)/10,Math.round(oz*10)/10]; };
  [e.ox,e.oz]=from('A',dx,dy,20); if(g&&V.C) [e.cx,e.cz]=from('C',g[0],g[1],34); }   /* the second man too */
const lr=(n,left)=>left&&VAR[n+'L']?n+'L':n;
const M=W.MOVES={on:true,VAR,ONE,build,drawVar,spot,faceEnd,upClip,poseOf,
  /* how long he still needs to stand up from where a scene left him (0: this file isn't getting him up) */
  rising(p,t){ const U=(MEN.get(p)||{}).up; return M.on&&U?Math.max(0,U.C.len/(U.fast?1.5:1)-(U.t0==null?0:t-U.t0)):0; },
  /* a tackle or a sack. h: {K,SC, y0 the runner's true spot, gap yards to the goal line, sack, pw his power} */
  fx(e,p,c,h){ if(!M.on||!e||!e.scene||(h.gap!=null&&h.gap<=.5)) return; const dx=p.x-c.x, dy=p.y-(h.y0!=null?h.y0:c.y), v=hyp(c.vx,c.vy), sz=h.K/h.SC, away=way(-dx,-dy), to=way(dx,dy), near=hyp(dx,dy)<.12, sd=DIRW[e.sdir];
    const run=v>1.2?way(c.vx,c.vy):sd, b=near?180:bear(run,dx,dy), ab=Math.abs(b), left=b<0, k=mix(c.x,c.y,p.num,c.num,S_t(h)), f3=d=>d>=3&&d<=5; let n='', d=run, fl=null;
    if(h.sack){ const up=way(0,1), bk=near?180:Math.abs(bear(up,dx,dy));
      if(e.kind==='shoe'){ if(k<.8){ n='sackLegs'; d=near?sd:away; } }
      else if(e.kind==='wrap'){ if(k<.8){ n='sackWrap'; d=to; } }
      else if(e.kind==='hit'){ if(k<.6){ n='boom'; d=to; } }
      else if(e.kind==='sling'){ n='sling'; d=near?sd:away; d=d===6?(dx<=0?7:5):d===2?(dx<=0?0:4):d===1?0:d===3?4:d; }   /* (12-29) always: the word on the screen says so */
      else if(e.kind==='tackle'&&v<=1.2){ if(bk<70?k<.8:k<.35){ n='sackWrap'; d=near?(sd+4)%8:to; } else if(bk>=70&&k<.85){ n='sackBlind'; d=near?sd:away; } }
      else if(e.kind==='tackle'){ if(ab>110&&k<.7) n='sackBlind'; else if(ab<=110&&k<.6) n=lr('side',left); } }
    else if(e.kind==='hit'){ if(k<.62){ n='boom'; d=near?sd:to; } }
    else if(e.kind==='wrap'){ if(k<.72){ n='front'; d=near?sd:to; } }
    else if(e.kind==='shoe'){ if(k<.7){ n='ankle'; d=near?sd:away; } }
    else if(e.kind==='tackle'){ const strong=h.pw>.62&&k>.4, last=h.gap<3||(h.need>0&&h.need<1.6);
      if(e.c2&&k<.66){ n=lr('gang',left); }
      else if(ab>115){ n=strong||last?(k<.8?'fwd':''):k<.42?'drag':k<.56?'fwd':k<.68&&v>4?'ankle':''; }
      else if(ab>45){ n=k<.5?lr('side',left):k<.68||last?'fwd':''; }
      else n=k<.4||last?'fwd':k<.66?lr('side',left):''; }
    if(!n) return; if(/^(side|gang)/.test(n)) fl=left; else fl=f3(d);
    start(e,n,d,fl,dx,dy,sz,e.c2?[e.c2.x-c.x,e.c2.y-(h.y0!=null?h.y0:c.y)]:null); },
  /* a truck or a stiff arm: by where the man is, and head on only the strongest lay him out */
  seq(q,h){ if(!M.on||!q||!q.scene||(q.name!=='truck'&&q.name!=='stiff')) return; const a=q.a, b=q.b, dx=b.x-a.x, dy=b.y-a.y, d=way(q.ux,q.uy), w=bear(d,dx,dy), aw=Math.abs(w), left=w<0, k=mix(a.x,a.y,b.num,a.num,h.t); let n='';
    if(q.name==='truck') n=k<.36?'truckStop':k<.74?'truckThru':''; else n=aw>112?(k<.85?'stiffThrow':''):aw>34||h.pw<.7?(k<.85?'stiffJab':''):k<.9?'stiffFlat':'';
    if(n) start(q,n,d,n==='truckStop'||n==='stiffFlat'?d>=3&&d<=5:left,dx,dy,h.K/h.SC); },
  /* the scene is over: the tackler is put where it leaves him, and how each of them gets up is settled */
  place(e,h){ if(!e.v||!VAR[e.v]) return; const V=VAR[e.v], sz=h.SC/h.K; build(V); const at=r=>{ const g=spot(V,e,r,V.len), c=corr(V,e,V.len); return [e.ax+(g.sx+c[0])*sz,e.ay-(g.sy+c[1])*sz]; };
    [e.a.x,e.a.y]=at('A'); if(e.c2&&V.C) [e.c2.x,e.c2.y]=at('C'); const S=h.S, k=mix(e.ax,e.ay,e.t0,e.b.num,3), y=Math.round(e.b.y), aw=S.aw&&S.aw.c===e.b?S.aw:null, off=e.b.side==='o'&&!S.ret;
    e.us=aw&&aw.help||e.end!=null?0:e.kind==='hit'?(k<.75?1:0):off&&S.down>=3&&y<S.togo&&!(S.result&&S.result.kind==='td')?(k<.6?2:0):off&&y>=S.togo&&S.togo>0&&!(aw&&(aw.first||aw.dance))?(k<.6?3:0):0; },
  /* a man beaten by one of mine lies where the drawing leaves him; his real spot, and when he gets up, are the game's */
  left(q,h){ if(!q.v||!VAR[q.v]) return; const V=VAR[q.v], b=q.b, sz=h.SC/h.K, g=spot(V,q,'A',V.len), c=corr(V,q,V.len), e=engEnd(q.name,q.sdir,'A'); b.mox=(g.sx+c[0]-e[0])*sz; b.moy=-(g.sy+c[1]-e[1])*sz; b.mvl=q.v; b.mvd=q.d8; b.mvf=q.fl; b.mvt=h.t; b.mvk=0; b.state=V.A.end==='down'?'down':'downB'; },
  /* a miss: one of four, or the plain dive. toward: the way he goes */
  miss(p,vx,vy,t){ if(!M.on) return; const k=mix(p.x,p.y,p.num,t); p.mvk=k<.2?1:k<.4?2:k<.6?3:k<.82?4:0; p.mvd=way(vx||0,vy||(p.facing==='up'?1:-1)); p.mvf=mix(p.num,t)<.5?1:0; p.mvt=t; p.mvl=''; p.mox=p.moy=0; },
  cake(p,o,t){ if(!M.on) return; p.mvk=5; p.mvd=way(o.x-p.x,o.y-p.y); p.mvf=mix(p.num,t)<.5?1:0; p.mvt=t; p.mvl=''; p.mox=p.moy=0; },
  /* where he is drawn, off his real spot (yards): all of it while he is down, gone by the time he is on his feet. (12-30, seen in the joined round) The first picture after his scene is asked for before he has been drawn once himself: he lay up to two yards away for that one picture, and then where the scene left him */
  off(p){ const m=MEN.get(p); if(!p.mox&&!p.moy) return null; const k=m&&m.mvt===p.mvt?m.k||0:LIE.has(p.state)?1:0; return k?[p.mox*k,p.moy*k]:null; } };
const S_t=h=>h.t||0;

/* ═══ WHO IS DRAWN BY THIS FILE, OUTSIDE A SCENE ═══ the one place that says so: a man left lying by one of these scenes, a
   man who has just missed, a man flat on his back off a block, and men locked up in one. Everybody else goes on as before */
const XON=new Set(['run','stance','kneel']);
const MEN=new WeakMap(), LIE=new Set(['down','downB','dive']), UPOKS=new Set(['run','stance','block','kneel']); let pend=null, held=false;
const FI={right:0,downRight:1,down:2,downLeft:3,left:4,upLeft:5,up:6,upRight:7};
const turnTo=(from,to)=>((((to-from)%8)+12)%8)-4;
/* up out of a drawing: V's man r, last seen facing dr (eighths, in the scene's own mirror) */
function rise(m,V,r,dr,fl,to,style,t){ const T=fl?(4-to+8)%8:to; let du=turnTo(dr,T); if(Math.abs(du)>3.9) du=3.9; m.up={C:upClip(V,r,style,du),E:{dr,fl},t0:null,off:1}; }
function mine(p,st,fr,face,t,lift,holder,fx){ let m=MEN.get(p); if(!m||t<m.seen-.02||t-m.seen>.5){ m={seen:t}; MEN.set(p,m); } m.seen=t; m.k=null;
  const put=(C,E,u,st2)=>{ pend={C,E,t:u,nb:!holder,m}; held=!!(C.B.ball&&holder); return [st2,st2==='down'?1:0,face,lift]; };
  /* (12-29) a short piece the game has put on him, as long as he is on his feet and in nothing else. The ball in it is the one that is in play, whoever the game says has it by now */
  if(p.xk&&XON.has(st)&&!(fx&&(p===fx.a||p===fx.b||p===fx.c2))){ const C=ONE[p.xk], u=t-p.xt0; if(C&&C.still&&u>-.001&&(C.legs||C.hold?u<1.6:u<C.len)&&xReady(C,{d8:p.xd|0,fl:p.xf?1:0})){ held=!!holder; m.up=m.lie=m.act=null; pend={C,E:{d8:p.xd|0,fl:p.xf?1:0},t:C.legs?((((p.ph||0)%8)+8)%8/8*10|0)*.01+.005:u,nb:false,m}; return ['stance',0,face,lift]; } }
  if(fx&&fx.scene&&fx.v&&VAR[fx.v]&&m.fx!==fx){ const r=p===fx.a?'A':p===fx.b?'B':p===fx.c2&&VAR[fx.v].C?'C':null;
    if(r){ m.fx=fx; m.act=null; (p._pv||(p._pv={seen:-9})).sc=fx; const V=VAR[fx.v]; build(V); const g=spot(V,fx,r,V.len), f=V.fr.frames[V.fr.frames.length-1][r]; rise(m,V,r,g.d+g.sl+f.u+poseOf(V,r).dl,g.fl,r==='B'?6:2,r==='B'?(fx.us||0):0,t); if(r==='A'?fx.upA!=null:r==='B'&&fx.end!=null) m.up.fast=1; } }
  if(p.mvt!=null&&m.mvt!==p.mvt&&LIE.has(st)){ m.mvt=p.mvt; m.up=null; m.act=null;
    if(p.mvl&&VAR[p.mvl]){ const V=VAR[p.mvl], E={d8:p.mvd,fl:p.mvf}; build(V); const g=spot(V,E,'A',V.len), f=V.fr.frames[V.fr.frames.length-1].A; m.lie={V,r:'A',dr:g.d+g.sl+f.u+poseOf(V,'A').dl,fl:g.fl}; }
    else if(p.mvk>0&&t-p.mvt<.5){ const C=ONE[p.mvk===5?'cake':'m'+p.mvk], E={d8:p.mvd,fl:p.mvf}; m.act={C,E,t0:p.mvt}; build(C); const g=spot(C,E,'B',C.len), f=C.fr.frames[C.fr.frames.length-1].B; m.lie={V:C,r:'B',dr:g.d+g.sl+f.u+poseOf(C,'B').dl,fl:g.fl,x:1}; } }
  /* lying where it left him, or still on his way there */
  if(LIE.has(st)&&(m.lie||m.act)&&!m.up){ m.k=1; if(m.act) return put(m.act.C,m.act.E,t-m.act.t0,'down'); const L=m.lie, C=upClip(L.V,L.r,0,0); return put(C,{dr:L.dr,fl:L.fl},0,'down'); }
  if(m.lie&&UPOKS.has(st)&&!m.up){ const L=m.lie; m.lie=null; let ex=null; if(m.act&&L.x){ const C=m.act.C, g=spot(C,m.act.E,'B',C.len); ex=[g.sx,g.sy]; } m.act=null; rise(m,L.V,L.r,L.dr,L.fl,FI[face]!=null?FI[face]:2,0,t); m.up.ex=ex; m.up.fast=1; }
  if(m.up){ const U=m.up; if(LIE.has(st)&&U.t0==null){ return put(U.C,U.E,0,'down'); }
    if(U.t0==null) U.t0=t; const u=(t-U.t0)*(U.fast?1.5:1), end=U.C.len;
    if(u<end&&!(LIE.has(st)&&u>.1)&&(UPOKS.has(st)||u<.62||U.C.len<.8&&u<end)){ m.k=1-ez(cl(u/end,0,1)); const q=put(U.C,U.E,u,u<end*.55?'getup':'stance'); if(U.ex) pend.ex=[U.ex[0]*m.k,U.ex[1]*m.k]; return q; }
    m.up=null; m.k=null; }
  if(st==='block'){ const L=line(p,m,t); if(L) return L==='x'?null:put(L.C,L.E,L.u,'block'); } else m.ln=null;
  return null; }
const pfOld=W.paintedFrame; let wK=null; if(pfOld) W.paintedFrame=function(p,st,fr,face,t,lift,holder,fx){ pend=null; held=false; if(KIT.o!==wK){ wK=KIT.o; warmAll(); } if(M.on){ const q=mine(p,st,fr,face,t,lift,holder,fx); if(q) return q; } return pfOld(p,st,fr,face,t,lift,holder,fx); };
const pbOld=W.paintedBall; if(pbOld) W.paintedBall=function(st,f){ return held?true:pbOld(st,f); };
const dpOld=W.drawPlayer; W.drawPlayer=function(ctx,k,num,x,y,facing,state,f,s,lift,si){ if(!pend) return dpOld(ctx,k,num,x,y,facing,state,f,s,lift,si);
  const q=pend; pend=null; const bx=W.drawScene.box, u=q.C.loop?((q.t%q.C.len)+q.C.len)%q.C.len:q.t; EMAN=EASY!=null?q.m:null; const w=drawVar(ctx,q.C,q.E,u,Math.round(x)+(q.ex?q.ex[0]*s:0),Math.round(y)-(lift||0)+(q.ex?q.ex[1]*s:0),s,{B:{k,si:si!=null?si:((num||0)*7)%SKIN.length}},q.nb); EMAN=null; W.drawScene.box=bx; if(w==='wait') dpOld(ctx,k,num,x,y,facing,'stance',0,s,lift,si); };
/* two men locked up: what each is doing comes from which way the two of them are going. If neither is winning, each fights
   it his own way for a second or so, then changes. Every man has his own place in the loop and his own pace */
function line(p,m,t){ const P=typeof GAME!=='undefined'&&GAME&&GAME.S&&GAME.S.P; if(!P) return null; let L=m.ln;
  if(!L||t-L.t>.4){ L=m.ln={t,x:p.x,y:p.y,vx:0,vy:0,d:null,ph:mix(p.num,p.side==='o'?1:2,7)*3,sp:.9+.2*mix(p.num,5),at:-9,c:null}; }
  const dt=t-L.t; if(dt>.001){ const a=Math.min(1,dt*7); L.vx+=((p.x-L.x)/dt-L.vx)*a; L.vy+=((p.y-L.y)/dt-L.vy)*a; L.x=p.x; L.y=p.y; L.t=t; }
  let o=null, bd=1.75; for(const q of P){ if(q.side===p.side||q.down||(q.state!=='block'&&q!==p.lockedBy&&q!==p.blocking)) continue; const d=hyp(q.x-p.x,q.y-p.y)-(q===L.o?.4:0); if(d<bd){ bd=d; o=q; } } L.o=o;   /* between two men he stays on the one he has */
  if(!o&&p.pos!=='OL') return 'x';
  /* by his position, not his side: when their drive is shown in a solo game the men with the ball are the other side (v6-reel.js) */
  const D=p.pos?!/^(QB|OL|RB|WR|TE)$/.test(p.pos):p.side==='d';
  let w=o?Math.atan2(-(o.y-p.y),o.x-p.x)/Q8:D?2:-2; if(L.d==null||Math.abs(turnTo(L.d,w))>.72) L.d=((Math.round(w)%8)+8)%8;
  let n='set'; if(o){ L.fl=mix((p.num||0)+(o.num||0),9)<.5?1:0; const a=L.d*Q8, f=L.vx*Math.cos(a)-L.vy*Math.sin(a), sl=Math.floor((t+L.ph)/1.15), k=mix(p.num,sl,p.side==='o'?3:4); n=f>.42?'push':f<-.42?'give':k<.36?'hands':k<.7?'anchor':D?'swim':'hands'; if(D&&n==='give'&&p.pos==='DL'&&f>-.9&&k<.3) n='anchor'; }
  /* he finishes what he is doing before he changes, unless he starts to win or lose */
  if(n!==L.c&&(L.c==null||t-L.at>.3)){ L.c=n; L.at=t; }
  return {C:ONE[L.c],E:{d8:L.d,fl:o?L.fl:0},u:(t+L.ph)*L.sp}; }

/* ═══ READY BEFORE THEY ARE NEEDED ═══ one picture at a time while the page has nothing else to do, never more than a third
   of the time (as painted.js does it): the lines first, every play has them, then the tackles the way most plays end */
const WARM=[]; let wOn=false, wAt=0;
function warm(){ if(typeof PACE!=='undefined'&&PACE.on) return void(WARM.length=wAt=0,wOn=false); if(wAt>=WARM.length){ wOn=false; return; } if(W.PAINTX&&PAINTX.kicking&&PAINTX.kicking()) return void setTimeout(warm,300); const go=dl=>{ const t0=performance.now(); let n=0; do{ const w=WARM[wAt++]; try{ w(); }catch(e){} n++; }while(wAt<WARM.length&&performance.now()-t0<4&&dl&&dl.timeRemaining&&dl.timeRemaining()>6); setTimeout(warm,Math.max(12,(performance.now()-t0)*2)); };
  if(W.requestIdleCallback) requestIdleCallback(go); else requestAnimationFrame(()=>setTimeout(go,0)); }
const NULLC=typeof document!=='undefined'&&document.createElement?document.createElement('canvas').getContext('2d'):null;
function warmV(V,d8,fl,who){ build(V); for(let i=0;i<V.fr.frames.length;i++) WARM.push(()=>{ const bx=W.drawScene.box; drawVar(NULLC,V,{d8,fl},V.fr.frames[i].t+.0005,-9e3,-9e3,1,who); W.drawScene.box=bx; }); }
function warmAll(){ if(!NULLC||typeof PACE!=='undefined'&&PACE.on) return; const run=!wOn; wOn=true; const o={k:'o',si:0}, d={k:'d',si:0};   /* (12-25) the skin linemen and defenders are drawn with; it was 1 and 2, so every colouring made here was thrown away and made again in the play */ WARM.length=0; wAt=0;
  for(const n of ['set','push','give','hands','anchor']) WARM.push(()=>warmV(ONE[n],6,0,{B:o})); for(const n of ['push','give','hands','anchor','swim']) WARM.push(()=>warmV(ONE[n],2,0,{B:d}));
  for(const [n,ds] of [['drag',[6,7]],['side',[6,7]],['sideL',[6]],['fwd',[6,7]],['front',[6,7]],['boom',[6,7]],['ankle',[6,7]],['gang',[6]],['sackWrap',[6]],['truckStop',[6]],['truckThru',[6]],['stiffJab',[6]],['stiffThrow',[6]],['stiffFlat',[6]]]) for(const q of ds) WARM.push(()=>warmV(VAR[n],q,0,{A:d,B:o,C:d}));
  if(run) warm(); }
/* (12-30) from when on a man of this scene (r; without one: all of them) moves no more, in seconds: he may be let go of then */
const STILL={}; M.stillAt=(n,r)=>{ const k=n+r; if(STILL[k]!=null) return STILL[k]; const V=VAR[n]; if(!V) return 1.3; build(V); if(!r) return STILL[k]=Math.max(...V.fr.roles.map(q=>M.stillAt(n,q))); const F=V.fr.frames, P=q=>{ const f=q.f; return [f.hip,f.head,f.armR.hand,f.armL.hand,f.legR.ankle,f.legL.ankle]; }, Z=P(F[F.length-1][r]), at=V.fr.pos(r), z=at(V.len); let i=F.length-1;
  while(i>0&&P(F[i-1][r]).every((p,j)=>hyp(hyp(p[0]-Z[j][0],p[1]-Z[j][1]),(p[2]||0)-(Z[j][2]||0))<2)&&(p=>hyp(p[0]-z[0],p[1]-z[1])<1.2)(at(F[i-1].t))) i--; return STILL[k]=Math.min(V.len,F[i].t+.03); };
M.warm=warmAll; M.has1=(n,d8,fl)=>!!ONE[n]&&xReady(ONE[n],{d8,fl});
/* (12-27) for the gate (v6-pace.js): one man of one frame of a scene, made ahead. 0 there already, 1 only coloured, 2 drawn. k and si: in whose shirt and skin as well; without them only the drawing.
   This does not ask where the scene will leave anybody. The list above did, without saying which scene, so four fifths of it failed and nobody was told: every tackle was drawn in the frame of contact */
M.ready=vReady; M.count=()=>PICS.size; M.frames=V=>{ build(V); return V.fr.frames.length; }; M.roles=V=>{ build(V); return V.fr.roles; };
M.make=(V,r,i,E,k,si)=>{ build(V); const q=V.fr.frames[i]&&V.fr.frames[i][r]; if(!q) return 0; const a=turnAt(V,E,i,q.u), key=nameOf(V,r,i,a,false); let e=PICS.get(key), did=0; if(!e){ const n=W.sameDrawing&&W.sameDrawing.n; e=bodyOf(key,q,a,false); did=W.sameDrawing&&W.sameDrawing.n===n?0:2; } if(k&&KIT[k]){ const by=IMGS.get(KIT[k]); if(!(by&&by.has(e.key+'|'+si))){ imgOf(key,e,k,si); did=did||1; } } return did; };
/* how the two of them get up out of it: the same turn as rise() takes, he to his feet facing the way he plays */
M.ups=(V,E)=>{ build(V); return ['B','A'].filter(r=>V.fr.roles.includes(r)).map(r=>{ const g=spot(V,E,r,V.len), f=V.fr.frames[V.fr.frames.length-1][r], dr=g.d+g.sl+f.u+poseOf(V,r).dl, to=r==='B'?6:2, T=g.fl?(4-to+8)%8:to; let du=turnTo(dr,T); if(Math.abs(du)>3.9) du=3.9; return {C:upClip(V,r,0,du),E:{dr,fl:g.fl}}; }); };
})();
