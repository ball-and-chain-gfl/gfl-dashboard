/* ═══ THE GROUND ═══ (12-23)
   What the field itself does: it keeps the marks of the game, the light moves over it from the first quarter to the last, weather can come in, and what stands on it can be hit.
   The engine draws the field and calls in here at a few places. Nothing here decides a play. The one thing that reaches the odds is weather coming in: from that moment they are those of
   any rain or snow game, for both teams alike, from the start of a quarter to the end of the game.
     marks    worked out once a frame from how the men move, so a film of a play leaves them too (once: a play already seen live, or a film already watched, adds nothing). They are kept in
              field yards on a low-resolution sheet of turf cut in strips of ten yards; only the strips in sight are drawn and only the strip a man marks is touched.
     light    day, late sun, dusk, night by the quarter, two seconds from one to the next
     weather  the game's own roll (home.arrive: {q, w}); the look builds up while the field is on the screen
   No Math.random in here (its own small generator), so the game's rolls are left as they were. */
const GROUND={marks:true,light:true,arrive:true};   /* the off switches */
function makeGround(E){
  const S=E.S, ctx=E.ctx, toS=E.toS, toY=E.toY, SIDE=E.SIDE, TAU=Math.PI*2;
  const clamp=(v,a,b)=>v<a?a:v>b?b:v, snap=v=>Math.round(v*E.DPR)/E.DPR;
  const CALM=(()=>{ try{ return !!matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } })();
  let sd=7; const rnd=()=>{ sd=(sd+0x6D2B79F5)|0; let t=Math.imul(sd^(sd>>>15),1|sd); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; };
  const hashU=(a,b)=>{ const v=Math.sin(a*12.9898+b*78.233)*43758.5453; return v-Math.floor(v); };   /* the engine's own, so the puddles are where it paints them */

  /* ── the sheet: ten pixels a yard (about one pixel of a player), the whole field and the grass to the walls, thirteen strips made as they are first marked ── */
  const PX=10, XH=SIDE+6, YT=114, YB=-14, TH=10, SH=TH*PX, TW=Math.ceil(XH*2*PX), NS=Math.ceil((YT-YB)/TH), GX=Math.ceil(XH*2), GY=YT-YB;
  let T=[], Q=[], QI=0, WR=new Float32Array(GX*GY), fades=[], frameN=0;
  const strip=i=>T[i]||(T[i]=(()=>{ const cv=document.createElement('canvas'); cv.width=TW; cv.height=SH; return {cv,x:cv.getContext('2d',{willReadFrequently:true}),c:null}; })());   /* off the graphics chip, so a graphics reset can't wipe the game's marks */
  const U=X=>Math.round((X+XH)*PX), V=Y=>Math.round((YT-Y)*PX);
  const rect=(u,v,w,h,c)=>{ Q.push(u,v,w,h,c); };
  function flush(max){ let n=0; while(QI<Q.length&&n++<max){ const u=Q[QI], v=Q[QI+1], w=Q[QI+2], h=Q[QI+3], c=Q[QI+4]; QI+=5;
      for(let i=Math.max(0,Math.floor(v/SH)),e=Math.min(NS-1,Math.floor((v+h-1)/SH));i<=e;i++){ const q=strip(i); if(q.c!==c){ q.x.fillStyle=c; q.c=c; } q.x.fillRect(u,v-i*SH,w,h); } }
    if(QI>=Q.length){ Q.length=0; QI=0; } }
  /* new snow over old marks: a strip a frame */
  function fadeStep(){ const f=fades[0]; if(!f) return; const q=T[f.i]; if(q){ q.x.globalCompositeOperation='destination-out'; q.x.fillStyle='rgba(0,0,0,'+f.a+')'; q.c=null; q.x.fillRect(0,0,TW,SH); q.x.globalCompositeOperation='source-over'; } if(++f.i>=NS) fades.shift(); }

  /* ── what the ground is made of, where ── */
  const zone=(X,Y)=>{ const a=Math.abs(X); if(a>SIDE+.6||Y<-10.6||Y>110.6) return 's'; if(a>SIDE-.05||Y<-9.95||Y>109.95) return 'b'; return Y<0||Y>100?'e':'f'; };   /* side, the white border (kept clean), end zone, field */
  const wx=()=>{ const h=S.home; return !h?'':h.snow&&cov>.45?'snow':h.rain&&cov>.25?'rain':''; };
  const STEPS={snow:[4,7,11,16,22],rain:[5,8,12,17,23],'':[7,12,17,23,30]};   /* by the end of a game half the yards between the hashes have been run over 5 times or more, one in ten 12 times, the worst about 25 */
  /* the torn-up turf at each point: the rim of a patch, its middle, how much of the ground it takes */
  const CHURN={snow:[['rgba(112,144,124,.8)','rgba(92,128,104,.85)',.12],['rgba(96,132,108,.85)','rgba(74,114,88,.9)',.21],['rgba(80,120,94,.9)','rgba(60,101,74,.95)',.31],['rgba(70,110,84,.92)','rgba(52,93,66,.95)',.4],['rgba(64,103,78,.94)','rgba(82,84,58,.9)',.47]],
    rain:[['rgba(10,28,16,.36)','rgba(48,52,30,.5)',.1],['rgba(30,38,22,.42)','rgba(70,64,38,.62)',.18],['rgba(52,50,29,.55)','rgba(84,73,43,.74)',.27],['rgba(62,56,33,.64)','rgba(92,78,46,.82)',.35],['rgba(68,59,35,.72)','rgba(62,52,31,.9)',.42]],
    '':[['rgba(98,128,66,.26)','rgba(112,132,70,.32)',.09],['rgba(108,126,70,.3)','rgba(124,130,76,.38)',.16],['rgba(114,122,72,.34)','rgba(122,118,72,.46)',.23],['rgba(116,116,70,.4)','rgba(116,106,66,.55)',.3],['rgba(112,106,64,.46)','rgba(102,92,58,.62)',.37]]};
  /* how worn each yard is: the more it has been run over the less a new step adds, so it never turns to soup, and at a few points along the way it gets torn up */
  function wear(X,Y,a){ const i=clamp(Math.floor(YT-Y),0,GY-1)*GX+clamp(Math.floor(X+XH),0,GX-1), b=WR[i], n=b+a, L=STEPS[wx()]; WR[i]=n; for(let l=0;l<L.length;l++) if(b<L[l]&&n>=L[l]) churn(X,Y,l); return b; }
  function churn(X,Y,l){ if(zone(X,Y)!=='f') return; const [rim,mid,lim]=CHURN[wx()][l], N=noise(), u0=U(X), v0=V(Y), uL=U(-SIDE)+1, uR=U(SIDE)-1, vT=V(100)+1, vB=V(0)-1;
    for(let j=-8;j<=8;j++){ const v=v0+j; if(v<vT||v>vB) continue; let run=0, at=0, col=null; for(let i=-10;i<=11;i++){ const u=u0+i, e=1-(i*i/100+j*j/64), n=e>0&&u>=uL&&u<=uR?N[(v%NH)*NW+(u-uL+1)%NW]:9, m=lim*Math.min(1,.3+e*1.25), c=n<m?(n<m*.52?mid:rim):null; if(c===col){ run++; continue; } if(col) rect(at,v,run,1,col); col=c; at=u; run=1; } } }

  /* ── the marks ── */
  function print(X,Y,ux,uy){ const z=zone(X,Y); if(z==='b') return; const w=wear(X,Y,1), k=wx(), u=U(X), v=V(Y), up=Math.abs(uy)>=Math.abs(ux);
    if(z==='e'){ if(rnd()<.45) rect(u,v,2,1,k==='snow'?'rgba(238,244,246,.34)':'rgba(0,0,0,.17)'); return; }
    if(k==='snow'){ if(rnd()>.9/(1+w/4.5)) return; if(w<5&&rnd()<.45) rect(u+1,v+(up?2:1),up?1:2,1,'rgba(214,226,221,.55)'); rect(u,v,up?1:2,up?2:1,z==='s'?'rgba(124,150,134,.8)':'rgba(84,121,97,.82)'); if(rnd()<.4) rect(u+(up?1:0),v+(up?0:1),1,1,z==='s'?'rgba(142,164,151,.7)':'rgba(104,138,116,.75)'); }
    else if(k==='rain'){ if(rnd()>.8/(1+w/7)) return; rect(u,v,up?1:2,up?2:1,'rgba(5,18,10,.42)'); if(rnd()<.12) rect(u+(rnd()<.5?-1:2),v+1,1,1,'rgba(104,90,56,.75)'); }
    else { if(rnd()>.26/(1+w/16)) return; rect(u,v,up?1:2,1,rnd()<.65?'rgba(12,40,20,.36)':'rgba(140,132,72,.42)'); } }
  /* a clod out of the turf: the hole, its shadow, the grass thrown the way the foot pushed */
  function divot(X,Y,ux,uy){ const z=zone(X,Y); if(z==='b'||z==='e') return; const k=wx(), u=U(X), v=V(Y), tx=Math.round(ux*4), ty=Math.round(-uy*3);
    if(k==='snow'){ rect(u-1,v,4,2,'rgba(62,103,77,.92)'); rect(u,v,2,1,'rgba(82,78,54,.8)'); rect(u+tx,v+ty+1,2,1,'rgba(222,232,228,.7)'); }
    else if(k==='rain'){ rect(u-1,v,4,2,'rgba(76,66,39,.85)'); rect(u,v+1,2,1,'rgba(38,34,20,.9)'); rect(u+tx,v+ty,2,1,'rgba(104,90,56,.75)'); }
    else { rect(u-1,v,3,1,'rgba(80,70,44,.72)'); rect(u,v+1,2,1,'rgba(16,40,22,.5)'); rect(u+tx,v+ty,2,1,'rgba(92,146,76,.55)'); } }
  /* a foot or a body dragged from here along (ux,uy) for some yards, so many pixels wide */
  function skid(X,Y,ux,uy,len,wd){ const k=wx(), n=Math.max(1,Math.round(len*PX)), up=Math.abs(uy)>Math.abs(ux);
    for(let i=0;i<n;i++){ if(rnd()<.1) continue; const x=X+ux*i/PX, y=Y+uy*i/PX, z=zone(x,y); if(z==='b') continue; const j=wd>2?Math.round((rnd()-.5)*1.6):0, w=Math.max(1,wd-(rnd()<.35?1:0)), u=U(x)-(up?w>>1:0)+(up?j:0), v=V(y)-(up?0:w>>1)+(up?0:j);
      if(z==='e'){ rect(u,v,up?w:1,up?1:w,k==='snow'?'rgba(238,244,246,.3)':'rgba(0,0,0,.15)'); continue; }
      if(k==='snow'){ if(wd>2&&rnd()<.5) rect(u+(up?w:0),v+(up?0:w),1,1,'rgba(222,232,228,.75)'); rect(u,v,up?w:1,up?1:w,z==='s'?'rgba(108,138,120,.85)':rnd()<.72?'rgba(58,102,72,.9)':'rgba(44,88,58,.95)'); }
      else if(k==='rain') rect(u,v,up?w:1,up?1:w,rnd()<.6?'rgba(88,76,45,.72)':'rgba(60,52,31,.8)');
      else rect(u,v,up?w:1,up?1:w,rnd()<.5?'rgba(94,72,42,.42)':'rgba(22,58,30,.34)'); } }
  /* where a man lay: head, chest, arms and legs, never quite the same twice; long across the field, shorter up and down it as he is drawn */
  function body(X,Y,hz,sg){ const z=zone(X,Y), k=wx(), GW=36, GH=26, j=n=>(rnd()-.5)*n, L=[], cx=GW/2, cy=GH/2, along=hz?1:.74, wide=hz?.8:.86, at=(a,b)=>hz?[cx+a*sg*along,cy+b*wide]:[cx+b*wide,cy-a*sg*along];
    const limb=(a0,b0,a1,b1,r)=>{ const p=at(a0,b0), q=at(a1,b1); L.push([p[0],p[1],q[0],q[1],r]); }, bend=j(4);
    limb(12.5,j(3),12.5,j(3),2.1); limb(7,0,-1,bend*.4,3.7); limb(-1,bend*.4,-4,bend*.6,3);
    for(const e of [-1,1]){ const r=rnd(); if(k&&r>.2) limb(6,e*2.5,r<.6?9.5+j(3):1.5+j(3),e*(5.6+j(1.6)),1.2); if(r>.15) limb(-4,e*1.5+bend*.6,-9.5+j(2),e*(3+rnd()*2)+bend*.6,1.6), limb(-9.5,e*3.6+bend*.6,-14+j(2.5),e*(2.6+rnd()*3)+bend*.6,1.3); }
    const D=new Float32Array(GW*GH).fill(9); for(let y=0,i=0;y<GH;y++) for(let x=0;x<GW;x++,i++) for(const [x0,y0,x1,y1,r] of L){ const vx=x1-x0, vy=y1-y0, l=vx*vx+vy*vy, t=l?clamp(((x-x0)*vx+(y-y0)*vy)/l,0,1):0, d=Math.hypot(x-x0-vx*t,y-y0-vy*t)-r; if(d<D[i]) D[i]=d; }
    const u0=U(X)-(GW>>1), v0=V(Y)-(GH>>1), put=(lim,rough,c,dv)=>{ for(let y=0;y<GH;y++){ let run=0; for(let x=0;x<=GW;x++){ const on=x<GW&&D[y*GW+x]<=lim-rnd()*rough; if(on) run++; else if(run){ rect(u0+x-run,v0+y+(dv||0),run,1,c); run=0; } } } };
    if(z==='e'){ put(0,.8,k==='snow'?'rgba(238,244,246,.22)':'rgba(0,0,0,.13)'); return; }
    if(k==='snow'){ const g=z==='f'||z==='b'; put(.9,1.3,'rgba(214,226,221,.55)',1); put(.4,.7,g?'rgba(116,145,128,.9)':'rgba(134,158,145,.85)'); put(-1,1.2,g?'rgba(80,118,94,.9)':'rgba(116,143,128,.85)'); put(-2.3,1,g?'rgba(62,104,76,.92)':'rgba(108,136,120,.85)'); }
    else if(k==='rain'){ put(.6,1.6,'rgba(34,36,21,.36)'); put(-.7,1.4,'rgba(84,73,43,.5)'); put(-2.2,1.2,'rgba(56,48,28,.6)'); for(let i=0;i<4;i++) rect(u0+cx-5+Math.floor(rnd()*10),v0+cy-3+Math.floor(rnd()*6),2,1,'rgba(126,156,182,.4)'); }
    else { put(.2,1,'rgba(8,36,18,.13)'); put(-1.6,1,'rgba(8,36,18,.11)'); } }
  /* a man brought down there: his shape, and the grass torn up round it by the pile */
  function fall(X,Y,hz,sg,men){ body(X,Y,hz,sg); wear(X,Y,2); const n=1+men; for(let i=0;i<n;i++) divot(X+(rnd()-.5)*2.6,Y+(rnd()-.5)*1.5,rnd()-.5,rnd()-.5); }
  const onLine=(X,Y)=>{ const a=Math.abs(X); return (Y>-.5&&Y<100.5&&a<SIDE+.5&&Math.abs(Y-Math.round(Y/5)*5)<.5)||(Math.abs(a-SIDE)<.5&&Y>-10&&Y<110); };
  const CHALK=['#F4F6F2','#e6ebe4','#d3dad1'];
  function chalk(X,Y,x,y,n){ if(wx()||!onLine(X,Y)) return; E.burst(x,y,n||9,{foot:1,cols:CHALK,sp:1.7,vz:1.5,g:5,life:.75,s:2}); if(fmark&&!off) for(let i=0;i<7;i++) rect(U(X+(rnd()-.5)*1.5),V(Y+(rnd()-.5)*.8),1+Math.floor(rnd()*2),1,'rgba(240,243,238,.3)'); }

  /* ── the men, watched once a frame ── */
  const LIES=st=>LYING.has(st)||st==='slide'||st==='tdFall', AIR=new Set(['hurdle','leap']);
  const GRASS=['#7cb85a','#5a8f3c','#a3d36e','#6b4f2e'], WET={snow:['#ffffff','#ffffff','#eef4fa'],rain:['#3d86e0','#2f74cc','#5b9cec']};
  let fmark=true, fl=false, curF=null, off=null, FXS=new WeakMap(), lastT=0, lastYd=null, KEYS=new Set(), LC=null, PT=-9, LB0=null;
  const filmKey=F=>{ const a=F.fr[0], b=F.fr[Math.min(12,F.fr.length-1)]; return (a.q||[]).slice(0,30).join()+'|'+(b.q||[]).join(); };
  const knows=F=>{ try{ fresh(); if(F&&F.fr&&F.fr.length) KEYS.add(filmKey(F)); }catch(e){} };
  let PUD=null; const puddles=()=>PUD||(PUD=Array.from({length:70},(_,i)=>({X:(hashU(i,9)-.5)*2*(SIDE-1.5),Y:hashU(i,5)*120-10,w:(1.2+hashU(i,11)*2.4)/2,h:(.35+hashU(i,17)*.5)/2})));
  function foot(p,X,Y,ux,uy,v,F,run){ if(fmark&&!off&&GROUND.marks) print(X,Y,ux,uy); const k=wx();
    if(k){ if(F&&v>2.8) E.burst(p.x,p.y,F.them?2:5,{foot:1,cols:WET[k],sp:2.2,vz:k==='snow'?2.6:3.2,g:9,life:.55,s:k==='snow'?4:3});   /* live, the engine throws up its own; a film had none. Their drives in a solo game go by at twice the speed: twice the steps, so less at each */
      if(k==='rain'&&v>1){ const x=p.x-E.FC, y=S.yd+p.y; for(const q of puddles()) if(Math.abs(q.Y-y)<q.h+.35&&Math.abs(q.X-x)<q.w+.2){ E.burst(p.x,p.y,1,{foot:1,cols:['#6ea3e6'],sh:'ring',sp:0,vz:0,g:0,r0:.12,gr:1.9,life:.45}); break; } } }
    else if(run&&v>3&&(p===run||Math.hypot(p.x-run.x,p.y-run.y)<8)) E.burst(p.x,p.y,2,{foot:1,u:1,cols:GRASS,sp:1.3,vz:2,vx:-ux*1.4,g:9,life:.42,s:2}); }
  /* a hard cut: the foot digs in and slides on the way he was going */
  function cut(p,X,Y,ux,uy,sg,run){ if(fmark&&!off&&GROUND.marks){ wear(X,Y,2); skid(X,Y,ux,uy,.35+rnd()*.35,2); divot(X+ux*.5,Y+uy*.5,ux,uy); }
    if(run&&p!==run&&Math.hypot(p.x-run.x,p.y-run.y)>10) return; const k=wx(); E.burst(p.x,p.y,4,{foot:1,u:k?0:1,cols:k?WET[k]:GRASS,sp:1.8,vz:2.2,vx:ux*sg*1.6,g:9,life:.5,s:k==='snow'?3:2}); }
  function men(dt,F){ const t=S.t, FC=E.FC, fx=S.fx, sq=S.seq&&S.seq.scene?S.seq:null, ps=S.ps, run=S.carrier||(S.ret&&S.ret.R)||null, sg=fl?-1:1, on=fmark&&!off&&GROUND.marks, snow=wx()==='snow';
    if(fx&&fx.b&&!off&&FXS.get(fx.b)!==fx.t0&&t-fx.t0>.5){ FXS.set(fx.b,fx.t0); if(t-fx.t0<2.2){ const x=fx.scene?fx.ax:fx.b.x, y=fx.scene?fx.ay:fx.b.y, d=fx.scene?fx.sdir:fx.dir, hz=d===1||d===-1, X=(x-FC)*sg, Y=fl?100-S.yd-y:S.yd+y;
        if(on) fall(X,Y,hz,(hz?d:d==='up'?1:-1)*sg,fx.c2?4:1); chalk(X,Y,x,y); } }
    for(const p of S.P){ const ly=LIES(p.state); let g=p._gr; if(!g){ p._gr={x:p.x,y:p.y,d:rnd(),f:1,ly,st:ly,tl:t,pl:p.plantUntil||0,ux:0,uy:0,tc:-9,tb:-9}; continue; }
      const dx=p.x-g.x, dy=p.y-g.y, d=Math.hypot(dx,dy); g.x=p.x; g.y=p.y;
      const held=(fx&&fx.scene&&(p===fx.a||p===fx.b)&&t-fx.t0<1.35)||(sq&&(p===sq.a||p===sq.b))||(ps&&(p===ps.a||p===ps.b));
      if(held||d>1.6){ if(held) g.st=true; g.ly=ly; g.ux=g.uy=0; continue; }
      const v=d/Math.max(.004,dt), X=(p.x-FC)*sg, Y=fl?100-S.yd-p.y:S.yd+p.y, ux=d>1e-5?dx/d*sg:0, uy=d>1e-5?dy/d*sg:0;
      if(ly){ if(!g.ly){ g.ly=true; g.tl=t; g.st=false; g.land=v>1.2; }
        if(g.land&&t-g.tl>.12){ g.land=false; chalk(X,Y,p.x,p.y,7); }
        if(d>.015&&t-g.tl>.1){ if(on) skid(X-ux*d,Y-uy*d,ux,uy,d+.05,4); if(wx()&&v>2&&rnd()<.35) E.burst(p.x,p.y,2,{foot:1,cols:WET[wx()],sp:1.8,vz:1.8,g:9,life:.4,s:3}); }
        else if(!g.st&&t-g.tl>.3){ g.st=true; if(on&&!(fx&&(p===fx.a||p===fx.b||p===fx.c2))){ const f=p.facing, hz=!(f==='up'||f==='down'); body(X,Y,hz,(hz?(/[Ll]eft|upL$/.test(f||'')?-1:1):f==='up'?1:-1)*sg); wear(X,Y,1); } }
        things(p,X*sg,v,true,t); continue; }
      g.ly=false;
      if((p.plantUntil||0)!==g.pl){ g.pl=p.plantUntil||0; if(g.pl>t-.05&&v>1.5&&t-g.tc>.3){ g.tc=t; cut(p,X,Y,-(p.plantDir||0)*sg,0,sg,run); } }
      if((p.lift||0)>2||AIR.has(p.state)||v<.7) { g.ux*=.9; g.uy*=.9; continue; }
      if(v>4.2){ const m=Math.hypot(g.ux,g.uy); if(m>.6&&(ux*g.ux+uy*g.uy)/m<.35&&t-g.tc>.6){ g.tc=t; cut(p,X,Y,g.ux/m,g.uy/m,sg,run); } }
      { const a=Math.min(1,dt*8); g.ux+=(ux-g.ux)*a; g.uy+=(uy-g.uy)*a; }
      g.d+=d/(v>5?1.25:v>2.5?1:.8); if(g.d>=1){ g.d=0; g.f=-g.f; foot(p,X-uy*.17*g.f,Y+ux*.11*g.f,ux,uy,v,F,run); }
      things(p,X*sg,v,false,t);
      /* the snow banked along the wall */
      if(snow&&t-g.tb>.9&&v>1.1&&((X>XH-1.9&&ux>.2)||(X<1.9-XH&&ux<-.2)||(Y>YT-1.9&&uy>.2)||(Y<YB+1.9&&uy<-.2))){ g.tb=t; if(on&&Math.abs(Y-50)>60) bankHit(X,Y>50?1:0); E.burst(p.x,p.y,p===LP?34:20,{foot:1,cols:WET.snow,sp:3.2,vz:3.6,g:8,life:.9,s:4}); if(p===LP&&p.celeAt!=null){ p.celeAt=t+.3; p.vx*=.3; p.vy*=.35; LP=null; } } } }

  /* ── the snow banked along the wall behind each end zone (the engine has it along the sides): a man who runs into it goes through, and the gap stays ── */
  const BW=.75, BN=Math.ceil(XH*2/BW); let GAP=null; const bankH=(e,i)=>{ const j=Math.floor(i/4), f=i/4-j, u=f*f*(3-2*f), a=hashU(j,40+e), b=hashU(j+1,40+e); return .75+(a+(b-a)*u)*1.25+hashU(i,50+e)*.2; };
  function bankHit(X,e){ GAP=GAP||new Float32Array(BN*2); const c=(X+XH)/BW; for(let i=Math.max(0,Math.floor(c-1.6));i<Math.min(BN,c+1.6);i++) GAP[e*BN+i]=Math.min(.86,GAP[e*BN+i]+.75-Math.abs(i+.5-c)*.28); }
  function bank(){ if(!BANK||!S.home||!S.home.snow) return; const K=E.K, H=E.H, W=E.W, FC=E.FC, py=Math.max(1,Math.round(K*.16));
    for(const e of [0,1]){ const far=(e===1)!==fl, sy=toS(0,(far?YT:YB)-S.yd)[1], s=far?1:-1; if(sy<-K*3||sy>H+K*3) continue;
      for(let i=0;i<BN;i++){ const X=i*BW-XH, [x0]=toS(FC+(fl?-X-BW:X),0), x1=x0+BW*K; if(x1<0||x0>W||(far&&Math.abs(X+BW/2)<1.3)) continue; const h=bankH(e,i)*(1-(GAP?GAP[e*BN+i]:0))*K, a=Math.round(x0), w=Math.round(x1)-a, y=Math.round(sy), d=Math.round(h)*s;
        ctx.fillStyle='#b9c7cd'; ctx.fillRect(a,Math.min(y,y+d+py*s),w,Math.abs(d)+py); ctx.fillStyle='#eef2f4'; ctx.fillRect(a,Math.min(y,y+d),w,Math.abs(d)); ctx.fillStyle='#dbe4e9'; ctx.fillRect(a,Math.min(y+d,y+d-py*s),w,py); } } }

  /* ── what can be hit: the pylons (they go back up for the next play) ── */
  let PYL=new Map(); const gone=(far,i)=>PYL.has((far?'f':'n')+i);
  function things(p,x,v,lying,t){ const y=S.yd+p.y; if(v<(lying?1.4:3.2)||Math.abs(x)<SIDE-1.5) return; const R=lying?1.5:1;
    for(const far of [true,false]) for(const e of [0,1]){ const py=(far?100:-10)+(e?10:0); if(Math.abs(py-y)>R) continue; const i=(x>0?2:0)+e, k=(far?'f':'n')+i; if(PYL.has(k)||Math.abs(Math.abs(x)-SIDE)>R) continue;
      const g=p._gr, m=Math.hypot(g.ux,g.uy)||1, s=fl?-1:1, ux=g.ux/m*s, uy=g.uy/m*s; PYL.set(k,{x:Math.sign(x)*SIDE,y:py,z:.3,vx:ux*Math.min(5,v*.55)+Math.sign(x)*1.2,vy:uy*Math.min(5,v*.55),vz:3.6+rnd()*1.4,a:0,w:(rnd()<.5?-1:1)*(9+rnd()*6)}); } }
  function thingsStep(dt){ for(const q of PYL.values()){ if(q.still) continue; q.x+=q.vx*dt; q.y+=q.vy*dt; q.vz-=11*dt; q.z+=q.vz*dt; q.a+=q.w*dt; if(q.z<0){ q.z=0; if(q.vz<-1.2){ q.vz*=-.42; q.vx*=.6; q.vy*=.6; q.w*=.55; } else { q.vz=0; q.vx*=.86; q.vy*=.86; q.w=0; q.a=Math.round((q.a-Math.PI/2)/Math.PI)*Math.PI+Math.PI/2; if(Math.hypot(q.vx,q.vy)<.1) q.still=true; } } } }
  function over(){ if(!PYL.size) return; const K=E.K; for(const q of PYL.values()){ const [x,y]=toS(q.x+E.FC,q.y-S.yd), w=Math.max(3,Math.round(K*.45)), h=Math.round(w*1.7), a=Math.round(q.a/(Math.PI/8))*Math.PI/8;
      ctx.fillStyle='rgba(0,0,0,.35)'; ctx.fillRect(Math.round(x-w*.7),Math.round(y),Math.round(w*1.4),2); ctx.save(); ctx.translate(Math.round(x),Math.round(y-q.z*K*.6-w*.5)); ctx.rotate(a); ctx.fillStyle='#FF6A1C'; ctx.fillRect(-w/2,-h/2,w,h); ctx.fillStyle='#C9480C'; ctx.fillRect(w/2-Math.max(1,w*.3),-h/2,Math.max(1,w*.3),h); ctx.restore(); } }
  /* the loose ball: off its own bounces, end over end, and rolling to a stop where the engine has it */
  const BNC=[.25,.18,.12,.08], BNH=[19,9,4,1.6];
  function loose(L){ const t=S.t-L.t0, SC=E.SC, u=clamp(t/1.25,0,1), a=t<.7?.92*(1-Math.pow(1-t/.7,1.7)):.92+.08*(1-Math.pow(1-clamp((t-.7)/.55,0,1),2)), dx=L.to.x-L.x0, dy=L.to.y-L.y0, d=Math.hypot(dx,dy)||1, w=Math.sin(t*11+L.x0)*.16*(1-u)*Math.min(1,d);
    const [bx,by]=toS(L.x0+dx*a-dy/d*w,L.y0+dy*a+dx/d*w); let z=0, s=L.h0?.16:0; if(t<s) z=L.h0*PU*SC*(1-(t/s)*(t/s)); else for(let i=0;i<4;i++){ if(t<s+BNC[i]){ const q=(t-s)/BNC[i]; z=4*q*(1-q)*BNH[i]*SC/1.2; break; } s+=BNC[i]; }
    drawBall(ctx,bx,by,2+z,SC,(dx<0?-1:1)*Math.PI*4*(1-Math.pow(1-u,2.2))); return true; }
  function looseStep(){ const L=S.loose; if(!L||S.t<L.t0){ LB0=null; return; } const t=S.t-L.t0; if(!LB0||LB0.t0!==L.t0) LB0={t0:L.t0,i:t>.6?9:0}; let s=(L.h0?.16:0); for(let i=0;i<LB0.i&&i<4;i++) s+=BNC[i];
    if(LB0.i<3&&t>=s){ LB0.i++; const a=clamp(t/.7,0,1), k=wx(); E.burst(L.x0+(L.to.x-L.x0)*a,L.y0+(L.to.y-L.y0)*a,4-LB0.i,{foot:1,cols:k?WET[k]:GRASS,sp:1.1,vz:1.4,g:9,life:.35,s:2}); } }
  /* the yellow line: one short pulse as he crosses it */
  function lineStep(){ const c=S.carrier; if(c&&S.togo<S.goal&&S.phase==='live'&&!S.ret){ if(LC&&LC.p===c&&LC.y<S.togo&&c.y>=S.togo) PT=S.t; LC={p:c,y:c.y}; } else LC=null; }
  function pulse(sl,sr,fd){ const a=S.t-PT; if(!(a>=0&&a<.45)) return; const e=Math.min(1,a/.06)*(1-a/.45), h=2+Math.round(e*3)*2/2; ctx.fillStyle='rgba(240,206,38,'+(.3*e).toFixed(2)+')'; ctx.fillRect(sl,Math.round(fd)-Math.round(h*1.5),sr-sl,Math.round(h*3)); ctx.fillStyle='rgba(255,247,196,'+Math.min(1,e*1.2).toFixed(2)+')'; ctx.fillRect(sl,Math.round(fd-h/2),sr-sl,h); }

  /* ── the light ── */
  let T0='day', LA='day', LB='day', LK=1, QN=null, seen=false, last=0;
  /* (12-30) the time of year: a season's first games are played in daylight and end in a low sun, its last ones start in that sun and are played out under the lights (the sun sets at 7:11 in Green Bay in the middle of September, at 4:15 in the
     middle of December). yr: how much of the regular season has been played, 0 to 1 (kickoff in v6-season.js); any other game has none and goes as it always did, and so do the weeks in the middle */
  const YEAR={day:['day day late late','day late dusk night','late dusk night night'],dusk:['late dusk dusk night','dusk dusk night night','dusk night night night']};
  const phase=(t0,q,yr)=>YEAR[t0]?YEAR[t0][yr==null?1:yr<.34?0:yr>.67?2:1].split(' ')[Math.max(1,Math.min(4,q))-1]:t0, plain=t=>t==='late'?'day':t;
  const yearOf=h=>typeof window!=='undefined'&&window.LAB&&LAB.yearSun!=null&&!LAB.yearSun?null:h.yr;
  const dry=()=>{ const h=S.home; return h&&(h.rain||h.snow)?1-cov:1; };   /* how much of the sun gets through */
  const nightK=()=>(LA==='night'?1-LK:0)+(LB==='night'?LK:0);
  let GC={k:''};
  function grads(){ const W=E.W, H=E.H, k=W+'|'+H; if(GC.k===k) return GC; const put=(g,s)=>{ s.forEach(([o,c])=>g.addColorStop(o,c)); return g; };
    const sun=(r,s)=>put(ctx.createRadialGradient(W*.05,-H*.05,4,W*.05,-H*.05,H*r),s);
    GC={k,late:[put(ctx.createLinearGradient(0,0,W,H*.8),[[0,'rgba(255,190,84,.17)'],[.5,'rgba(255,164,78,.09)'],[1,'rgba(150,84,60,.07)']]),sun(.5,[[0,'rgba(255,226,150,.26)'],[.4,'rgba(255,196,104,.09)'],[1,'rgba(255,196,104,0)']])],
      dusk:[put(ctx.createLinearGradient(0,0,W,H*.6),[[0,'rgba(255,140,50,.20)'],[.55,'rgba(230,90,70,.10)'],[1,'rgba(70,30,110,.18)']]),sun(.55,[[0,'rgba(255,214,140,.32)'],[.35,'rgba(255,170,90,.12)'],[1,'rgba(255,170,90,0)']])]}; return GC; }
  function light(){ const W=E.W, H=E.H, G=grads(), sun=dry(), fill=(a,s)=>{ if(a<=.004) return; ctx.globalAlpha=a; ctx.fillStyle=s; ctx.fillRect(0,0,W,H); };
    const one=(tm,a)=>{ if(tm==='day') fill(a*sun,'rgba(255,244,210,.05)'); else if(tm==='late'){ fill(a*(.35+.65*sun),G.late[0]); fill(a*sun,G.late[1]); } else if(tm==='dusk'){ fill(a,G.dusk[0]); fill(a*sun,G.dusk[1]); } };
    if(LA===LB) one(LB,1); else { one(LA,1-LK); one(LB,LK); }
    if(S.home&&S.home.rain) fill(cov,'rgba(28,42,62,.2)'); ctx.globalAlpha=1; }
  /* the men's shadows: short at noon, longer and to one side as the sun goes down, then four soft ones under the lights */
  const SUN={day:[2.5,.4,7.5,1.9,.06,.17],late:[10,.35,13,2.2,.13,.31],dusk:[13.5,.3,16.5,2.2,.15,.28]};
  /* (12-30) a man in the air leaves his on the grass: smaller the higher he is, and further off on the side away from the light. up: how high (WEIGHT, at the end of this file); half of that in snow, and at night, where he has four.
     OFF: how far for every pixel he is up. A quarter was tried: the shadow gets shorter by as much as it goes, so past the ring under his feet nothing was seen to move */
  const OFF=.55;
  function shade(x,y,tall=1,high){ const SC=E.SC, up=high==null?WEIGHT.take():WEIGHT.on()?high:0, half=up/2, sm=u=>(1-Math.min(.7,u/60))*tall, u=S.home&&S.home.snow?half:up, k=sm(u); if(E.lean){ ctx.fillStyle='rgba(20,8,30,.3)'; ctx.fillRect(Math.round(x-9*SC*k),Math.round(y-SC),Math.round(18*SC*k),Math.max(2,Math.round(2.5*SC*k))); return; } const n=nightK(), sun=dry(), a=SUN[LA], b=SUN[LB];
    if(sun>.02&&n<1&&(a||b)){ const A=a||b, B=b||a, m=A.map((v,i)=>v+(B[i]-v)*LK), al=m[5]*sun*(1-n); ctx.fillStyle='rgba(30,10,40,'+al.toFixed(3)+')'; const d=SC*tall+u*OFF/Math.hypot(m[0],m[1]); ctx.beginPath(); ctx.ellipse(x+m[0]*d,y+m[1]*d,m[2]*SC*k,m[3]*SC*k,m[4],0,TAU); ctx.fill(); }
    if(n>0){ const k4=sm(half), d=SC*tall+half*OFF/8.12; ctx.fillStyle='rgba(20,8,30,'+(.27*n).toFixed(3)+')'; [[1,1],[-1,1],[1,-1],[-1,-1]].forEach(([dx,dy])=>{ ctx.beginPath(); ctx.ellipse(x+dx*8*d,y+dy*1.4*d,10*SC*k4,1.9*SC*k4,dx*dy*.18,0,TAU); ctx.fill(); }); } }
  /* the men of a two-man scene (12-30): most leaps for the ball are one a tenth of a second after the man has left the ground, and in a scene nobody had his large shadow. h: how high his hips are in the drawing (17 on his
     feet, 31 at the top of a leap, 3 on the grass), s: the size he is drawn at. Going down he has less and less of it, lying none, as everywhere */
  function under(c,x,y,h,s){ const tall=Math.min(1,(h-5)/11); if(c===ctx&&tall>.05&&WEIGHT.on()) shade(x,y,tall,Math.max(0,h-17.5)*s); }
  /* the night's rays: the same every twenty yards, so one stretch is painted once and laid down as often as it is in sight (it was painted again every frame) */
  const NB=[92,100,132], nmix=v=>'rgb('+NB.map(c=>Math.round(c+(255-c)*v)).join(',')+')', RW=SIDE+5; let RT=null, SLIT=.8;
  function rayTile(){ if(RT) return RT; const k=8, cv=document.createElement('canvas'); cv.width=Math.round(RW*2*k); cv.height=20*k; const x=cv.getContext('2d',{willReadFrequently:true}), X=f=>(f+RW)*k, Y=f=>(20-f)*k, edge=5/(SIDE+19);
    x.fillStyle=nmix(0); x.fillRect(0,0,cv.width,cv.height); x.globalCompositeOperation='lighten';
    /* (12-24) what the lamps leave for the men along the lines: enough to see who they are, well under the field */
    if(SLIT) [-1,1].forEach(sd=>{ const g=x.createLinearGradient(X(sd*SIDE),0,X(sd*RW),0); g.addColorStop(0,nmix(SLIT)); g.addColorStop(1,nmix(SLIT*.7)); x.fillStyle=g; x.fillRect(sd<0?0:X(SIDE),0,(RW-SIDE)*k,cv.height); });
    for(let ab=-40;ab<=60;ab+=20) [-1,1].forEach(sd=>{ const sx=sd*RW, ex=-sd*14; [[25,.3],[21,.5],[17,.68],[13,.84],[9,1]].forEach(([hh,v])=>{ const g=x.createLinearGradient(X(sx),0,X(ex),0); g.addColorStop(0,nmix(0)); g.addColorStop(edge,nmix(v)); g.addColorStop(.6,nmix(v*.8)); g.addColorStop(1,nmix(0));
        x.fillStyle=g; x.beginPath(); x.moveTo(X(sx),Y(ab+hh*.16)); x.lineTo(X(ex),Y(ab+hh)); x.lineTo(X(ex),Y(ab-hh)); x.lineTo(X(sx),Y(ab-hh*.16)); x.closePath(); x.fill(); }); });
    return RT=cv; }
  function rays(){ const a=nightK(); if(a<=.004) return; const t=rayTile(), W=E.W, H=E.H, xl=snap(toS(E.FC-RW,0)[0]), xr=snap(toS(E.FC+RW,0)[0]); ctx.save(); ctx.globalCompositeOperation='multiply'; ctx.globalAlpha=a; ctx.imageSmoothingEnabled=true;
    const wl=Math.min(xl,snap(toS(E.FC-SIDE-6,0)[0])), wr=Math.max(xr,snap(toS(E.FC+SIDE+6,0)[0]));   /* (12-24) the same light as far as the wall, and the stands beyond it as dark as they were */
    ctx.fillStyle=nmix(0); if(wl>-20) ctx.fillRect(-20,-20,wl+20,H+40); if(wr<W+20) ctx.fillRect(wr,-20,W+20-wr,H+40); ctx.fillStyle=nmix(SLIT*.7); if(xl>-20) ctx.fillRect(wl,-20,xl-wl,H+40); if(xr<W+20) ctx.fillRect(xr,-20,wr-xr,H+40);
    for(let b=Math.floor((toY(0,H).y+S.yd)/20)*20-20,i=0;i<9;b+=20,i++){ const y1=snap(toS(0,b-S.yd)[1]), y0=snap(toS(0,b+20-S.yd)[1]); if(y0>H+20) continue; if(y1<-20) break; ctx.drawImage(t,xl,y0,xr-xl,y1-y0); } ctx.restore(); }

  /* ── the field goal, seen from behind the kicker ── */
  const SKY={day:['#3a7cc2','#75abe0','#cfe5f5'],late:['#3b6ea6','#8fb0cc','#f2d8a6'],dusk:['#2a1d44','#93506c','#ef9f68'],night:['#04060c','#0b1120','#18213a'],grey:['#58636f','#848f9b','#a9b2bb']};
  function sky(){ const h=S.home||{}, wet=h.rain||h.snow, at=t=>wet&&(t==='day'||t==='late')?SKY[t].map((c,i)=>mixC(c,SKY.grey[i],cov)):SKY[t]||SKY.day; return LK>=1||LA===LB?at(LB):at(LA).map((c,i)=>mixC(c,at(LB)[i],LK)); }
  function kickLight(){ const W=E.W, H=E.H, one=(t,a)=>{ if(a<=.004||(t!=='dusk'&&t!=='late')) return; const g=ctx.createLinearGradient(0,0,W,H); g.addColorStop(0,t==='dusk'?'rgba(255,140,50,.16)':'rgba(255,186,84,.17)'); g.addColorStop(1,t==='dusk'?'rgba(70,30,110,.14)':'rgba(150,84,60,.07)'); ctx.globalAlpha=t==='late'?a*(.35+.65*dry()):a; ctx.fillStyle=g; ctx.fillRect(0,0,W,H); ctx.globalAlpha=1; }; if(LA===LB) one(LB,1); else { one(LA,1-LK); one(LB,LK); } }
  /* a miss by an inch comes back off the upright (it was no good before and it is no good now): the ball drops in front of the posts, the posts ring and the pad shakes */
  function upright(Kk){ const F=Kk.F, r=Kk.pos-Kk.c; if(Kk.good||Math.abs(r)-Kk.w>.05) return; F.hit=r<0?-1:1; F.at=E.FC+F.hit*3.08; }
  function clank(F,v,end){ const e=v-F.fe, z=4*F.zpk*F.fe*(1-F.fe), T=(1-F.fe)*.86, k=Math.min(1,e/T); return [F.at+F.hit*k*1.9,end-k*3.6,Math.max(.16,z*(1-k*k))]; }
  function wob(Kk){ if(CALM||!Kk.F||!Kk.F.hit||!Kk.said) return 0; const t=(performance.now()-Kk.said)/1000; return t<0||t>1.4?0:Math.sin(t*36)*Math.exp(-t*3.6)*.42*Kk.F.hit; }
  /* after the whistle in the snow, a man running out of the back of the end zone can't stop: on into the bank along the wall */
  const drag=p=>p===LP&&p.celeAt!=null?.1:S.yd+p.y>109.6&&wx()==='snow'?.9:3.1;
  /* and a scorer on the run, not quite every other time, keeps going: through the end zone, into the bank, and celebrates there */
  let LP=null; const leap=p=>{ LP=null; if(!BANK||wx()!=='snow'||!p||p.side!=='o'||p.state!=='run'||!(p.vy>4.5)||rnd()>.45) return false; LP=p; const x=p.x-E.FC; if(Math.abs(x)<2.4&&Math.abs(p.vx)<1.2) p.vx=(x<0?-1:1)*1.2; p.vy=Math.max(6.2,p.vy); return true; };

  /* ── weather ── */
  let cov=0, AR=null, BANK=false; const RAMP=55;   /* seconds of the field in sight, from the first drops to the full look */
  const fallN=n=>{ const h=S.home; return !h||cov>=1?n:Math.round(n*Math.min(1,.07+cov*1.5)); };
  const dust=()=>{ const k=wx(); return k==='snow'?['#ffffff','#f1f6fa','#dde7ee']:k==='rain'?['#3d86e0','#5b9cec','#6b5231','#4e3b22']:null; };
  let PC={k:null,P:null};
  function pal(of){ const h=S.home||{}, w=h.snow?'snow':h.rain?'rain':'', k=[LA,LB,LK.toFixed(2),w,cov.toFixed(2),BANK].join(); if(PC.k===k) return PC.P;
    const at=(tm,q)=>of({time:plain(tm),snow:q==='snow',rain:q==='rain'}), two=(a,b,m)=>m<=0?a:m>=1?b:{w:b.w,tm:b.tm,f1:mixC(a.f1,b.f1,m),f2:mixC(a.f2,b.f2,m),s1:mixC(a.s1,b.s1,m),s2:mixC(a.s2,b.s2,m)};
    const lit=q=>LA===LB?at(LB,q):two(at(LA,q),at(LB,q),LK); let P=lit(w);
    if(w&&cov<1) P=Object.assign({},two(lit(''),P,w==='snow'?(m=>m*m*(3-2*m))(clamp((cov-.3)/.6,0,1)):cov*cov*(3-2*cov)));
    else P=Object.assign({},P); P.wx=w; P.wk=!w?0:cov>=1?1:w==='snow'?clamp((cov-.5)*2,0,1):cov; P.w=w==='snow'&&!BANK?'':w; PC={k,P}; return P; }
  /* snow gathering: specks, then patches that grow, each stage holding the one before it. One smooth random picture as wide as the field and forty yards long (the torn-up turf comes out of it too) */
  let NZ=null, TILES=[]; const NW=533, NH=400;
  function noise(){ if(NZ) return NZ; let s=99; const r=()=>{ s=(Math.imul(s,1103515245)+12345)&0x7fffffff; return s/0x7fffffff; }, N=new Float32Array(NW*NH), H=new Uint32Array(1024), F=new Float32Array(1024);
    for(const [q,k] of [[20,.45],[8,.33]]){ const c=Math.ceil(NW/q)+2, n=NH/q, g=Float32Array.from({length:c*n},r), ex=Float32Array.from({length:NW},(_,x)=>{ const t=x/q%1; return t*t*(3-2*t); }); for(let y=0,i=0;y<NH;y++){ const j=Math.floor(y/q), t=y/q-j, v=t*t*(3-2*t), A=j*c, B=(j+1)%n*c; for(let x=0;x<NW;x++,i++){ const m=Math.floor(x/q), u=ex[x], p=g[A+m]+(g[A+m+1]-g[A+m])*u, w=g[B+m]+(g[B+m+1]-g[B+m])*u; N[i]+=(p+(w-p)*v)*k; } } }
    for(let i=0;i<N.length;i++){ N[i]=Math.min(.9999,N[i]+r()*.22); H[Math.floor(N[i]*1024)]++; } let c=0; for(let i=0;i<1024;i++){ c+=H[i]; F[i]=c/N.length; } for(let i=0;i<N.length;i++) N[i]=F[Math.floor(N[i]*1024)]; return NZ=N; }
  function tile(n){ if(n<0||n>9) return null; if(TILES[n]) return TILES[n]; const N=noise(), cv=document.createElement('canvas'); cv.width=NW; cv.height=NH; const x=cv.getContext('2d',{willReadFrequently:true}), id=x.createImageData(NW,NH), d=id.data, c=(n+1)/10.5; for(let i=0;i<N.length;i++){ if(N[i]>c) continue; const o=i*4, e=N[i]>c-.05; d[o]=e?164:148; d[o+1]=e?182:168; d[o+2]=e?174:159; d[o+3]=255; } x.putImageData(id,0,0); if(n>1) TILES[n-2]=null; return TILES[n]=cv; }
  function cover(sl,sr,yf,yb){ const h=S.home; if(!h||!h.snow||cov>=1||cov<=.03) return; const c=(cov-.03)/.97*10, n=Math.min(9,Math.floor(c)), H=E.H, out=1-clamp((cov-.88)/.12,0,1); ctx.save(); ctx.beginPath(); ctx.rect(sl,yf,sr-sl,yb-yf); ctx.clip(); ctx.imageSmoothingEnabled=false;
    const x0=snap(toS(E.FC-SIDE,0)[0]), x1=snap(toS(E.FC+SIDE,0)[0]), Y=j=>snap(toS(0,j*40-S.yd)[1]), lay=(t,a)=>{ if(!t||a<=0) return; ctx.globalAlpha=a*out; for(let j=Math.floor((toY(0,H).y+S.yd)/40);Y(j)>0;j++) ctx.drawImage(t,x0,Y(j+1),x1-x0,Y(j)-Y(j+1)); };
    lay(tile(n-1),1); lay(tile(n),c-n); ctx.restore(); }

  /* ── a new game starts clean ── */
  let HM; const fresh=()=>{ if(S.home!==HM) home(S.home); };
  function home(h){ HM=h; noise(); T=[]; Q=[]; QI=0; fades=[]; WR.fill(0); KEYS.clear(); PYL.clear(); GAP=null; LP=null; sd=7; QN=null; seen=false; curF=null; off=null; fmark=true; fl=false; PT=-9; LC=null; h=h||{}; if(h.t0===undefined) h.t0=h.time; T0=h.t0; LA=LB=T0; LK=1; cov=h.rain||h.snow?1:0; BANK=cov>=1; AR=h.arrive&&GROUND.arrive&&!cov?h.arrive:null; TILES=[]; PC.k=null; }
  /* the quarter it is now: the light follows it, and the weather comes in with the one it was rolled for */
  function qtr(q){ fresh(); if(!q||q===QN) return; QN=q; const h=S.home; if(!h) return; const to=GROUND.light?phase(T0,q,yearOf(h)):T0; if(!seen){ LA=LB=to; LK=1; h.time=q>1?plain(to):T0; /* it kicks off at the time that is on its card, however low the sun is: the matchup's picture is the week's */ } else if(to!==LB){ if(LK>=.5) LA=LB; LB=to; LK=0; }
    if(AR&&q>=AR.q){ if(q<=3&&!h.rain&&!h.snow){ h[AR.w]=true; cov=seen?0:1; BANK=!seen; } AR=null; } }
  function watch(fdt){ fresh(); const n=performance.now(), rdt=fdt!=null?fdt:clamp((n-last)/1000,0,.1); last=n; seen=true;
    if(LK<1){ LK=Math.min(1,LK+rdt/2); const h=S.home; if(h&&LK>=.5&&h.time!==plain(LB)) h.time=plain(LB); if(LK>=1) LA=LB; }
    if(cov<1&&S.home&&(S.home.rain||S.home.snow)){ const c0=cov, c1=cov=Math.min(1,cov+rdt/RAMP); if(S.home.snow){ if(Math.floor(c0*10)!==Math.floor(c1*10)&&c1<.95) fades.push({i:0,a:.16}); if(c0<=.45&&c1>.45) WR=WR.map(v=>v*.12); } else if(c0<=.25&&c1>.25) WR=WR.map(v=>v*.6); }
    const F=E.film(); if(F!==curF){ curF=F; if(F){ let k=''; try{ k=filmKey(F.F); }catch(e){} fmark=!KEYS.has(k); KEYS.add(k); fl=!!(F.swap||F.them); } else { fmark=true; fl=false; off=S.P&&S.P[0]||null; }   /* a film has just ended: its men are still on the field, and they have left their marks */ LC=null; PT=-9; PYL.clear(); }
    if(!F) fl=!!(S.ret&&S.ret.sw);   /* the other manager's punt, watched: no film, but he kicks the other way */
    const t=S.t, dt=t>lastT&&t-lastT<.3?t-lastT:rdt; if(t<lastT-.05||S.yd!==lastYd){ PT=-9; LC=null; PYL.clear(); LB0=null; if(cov>.5) BANK=true; } lastT=t; lastYd=S.yd; if(off&&(!S.P||S.P[0]!==off)) off=null;
    if(S.P&&S.P.length&&!S.kick){ men(dt,F); lineStep(); looseStep(); if(PYL.size) thingsStep(dt); }
    if(fades.length) fadeStep(); if(++frameN%6===0||Q.length-QI>9000) flush(500); }
  /* the sheet under the players, with the field's own measure and hard pixels; the other side's film has the field turned round */
  /* the turf thrown up at the feet lies under the men, never over a shirt */
  function specks(){ if(!S.parts||!S.parts.length) return; const K=E.K; for(const p of S.parts){ if(!p.u) continue; const [x,y]=toS(p.x,p.y); ctx.globalAlpha=Math.max(0,1-p.age/p.life); ctx.fillStyle=p.col; ctx.fillRect(Math.round(x-p.s/2),Math.round(y-p.z*K*.6-p.s/2),p.s,p.s); } ctx.globalAlpha=1; }
  function marks(){ bank(); sheet(); specks(); }
  function sheet(){ if(!T.length||!GROUND.marks) return; const H=E.H, FC=E.FC, w=TW/PX*E.K; ctx.save(); ctx.imageSmoothingEnabled=false;
    for(let i=0;i<NS;i++){ const q=T[i]; if(!q) continue; const yt=YT-i*TH, yb=yt-TH;
      if(!fl){ const a=snap(toS(0,yt-S.yd)[1]), b=snap(toS(0,yb-S.yd)[1]); if(b<0||a>H) continue; ctx.drawImage(q.cv,snap(toS(FC-XH,0)[0]),a,w,b-a); }
      else { const a=snap(toS(0,100-yb-S.yd)[1]), b=snap(toS(0,100-yt-S.yd)[1]); if(b<0||a>H) continue; ctx.save(); ctx.translate(snap(toS(FC+XH,0)[0]),b); ctx.scale(-1,-1); ctx.drawImage(q.cv,0,0,w,b-a); ctx.restore(); } }
    ctx.restore(); }
  /* the same sheet from behind the kicker: a yard at a time, each laid down flat in that view (P3 is the kick view's own way from the field to the screen) */
  function persp(P3,C,near,far){ if(!T.length||!GROUND.marks) return; const FC=E.FC; ctx.save(); ctx.imageSmoothingEnabled=true;
    for(let y=Math.ceil(near+S.yd);y<Math.min(YT,far+S.yd);y++){ const r=YT-y-1, i=Math.floor(r/TH), q=T[i]; if(!q||r<0) continue; const Y=y-S.yd, L=P3(C,FC-XH,Y+.5,0), R=P3(C,FC+XH,Y+.5,0), A=P3(C,FC,Y+1,0), B=P3(C,FC,Y,0); if(!L||!R||!A||!B) continue;
      const a=(R[0]-L[0])/TW, b=(R[1]-L[1])/TW, c=(B[0]-A[0])/PX, d=(B[1]-A[1])/PX; ctx.save(); ctx.transform(a,b,c,d,A[0]-a*TW/2,A[1]-b*TW/2); ctx.drawImage(q.cv,0,(r-i*TH)*PX,TW,PX,0,0,TW,PX+.6); ctx.restore(); }
    ctx.restore(); }
  /* a play that was only told, not seen (their drives, your simulated ones): the grass was run over there all the same */
  function told(own,p){ if(!GROUND.marks||!p||p.from==null) return; fresh(); const k=own?1:-1, x0=(rnd()-.5)*11, a=clamp(p.from,1,99), b=clamp(p.to==null?a:p.to,-3,103), at=(x,y)=>[x*k,own?y:100-y], step=(x,y,ux,uy)=>{ const [X,Y]=at(x,y); print(X,Y,ux*k,uy*k); };
    for(let i=0;i<24;i++) step(x0+(rnd()-.5)*8,a+(rnd()-.45)*4.5,rnd()-.5,rnd()-.5); if(p.kind==='punt'||p.kind==='fg') return;
    const trail=(x1,y1,x2,y2)=>{ const n=Math.max(1,Math.round(Math.hypot(x2-x1,y2-y1)/1.2)), ux=(x2-x1)/n/1.2, uy=(y2-y1)/n/1.2, w=(rnd()-.5)*3; for(let i=0;i<=n;i++) step(x1+(x2-x1)*i/n+Math.sin(i/n*Math.PI)*w+(i%2?.17:-.17),y1+(y2-y1)*i/n,ux,uy); };
    const inc=p.kind==='inc', yE=inc?a+4+rnd()*12:b, x1=clamp(x0+(rnd()-.5)*(p.kind==='pass'||inc?26:12),-SIDE+1,SIDE-1); trail(x0-1.5,a-4,x1,yE); for(let i=0;i<3;i++) trail(x0+(rnd()-.5)*16,a+1+rnd()*3,clamp(x1+(rnd()-.5)*5,-SIDE+1,SIDE-1),yE+(rnd()-.5)*3); for(let i=0;i<2;i++) trail((i?1:-1)*(9+rnd()*6),a,(i?1:-1)*(8+rnd()*9),a+5+rnd()*9);
    if(!inc&&b<100){ const [X,Y]=at(x1,b), hz=rnd()<.6; fall(X,Y,hz,rnd()<.5?1:-1,rnd()<.4?3:1); } }
  return {phase:()=>LK>=.5?LB:LA,wet:()=>cov>=.5,home,qtr,watch,marks,persp,cover,pal,light,shade,under,rays,over,gone,loose,pulse,dust,told,knows,sky,kickLight,upright,clank,wob,drag,leap,fall:fallN,calm:CALM,
    _s:()=>({strips:T.filter(Boolean).length,queue:(Q.length-QI)/5,wear:WR.reduce((a,b)=>a+b,0),LA,LB,LK,cov,q:QN,pylons:[...PYL.keys()],T0,AR}),_cov(v){ cov=v; if(v>=1) BANK=true; PC.k=null; },_light(t){ LA=LB=t; LK=1; if(S.home) S.home.time=plain(t); PC.k=null; },_flush(){ flush(1e9); while(fades.length) fadeStep(); },_T:()=>T,_W:()=>({WR,GX,GY,YT,XH}),_hit(k,o){ PYL.set(k,o); },_gap:()=>GAP,_night:nightK,_side(v){ if(v!=null){ SLIT=v; RT=null; } return SLIT; }};
}

/* ═══ WEIGHT ═══ (12-30)
   How the field hears about the man who is being drawn: the engine asks paintedFrame which drawing he is in, and this, the last file to wrap it, reads the answer on its way back. Looks only: it all comes from
   what is drawn, so a film of a play has it too.
     up   how high he is off the grass, in pixels of the screen (LAB.shLift 0: nobody is, and the men of a scene have no large shadow, as before). shade() takes it, once: whoever is drawn after him without being
          asked about (a flag bearer, a band) stands on the grass */
const WEIGHT={up:0,on:()=>!(typeof window!=='undefined'&&window.LAB&&window.LAB.shLift===0),take(){ const v=WEIGHT.up; WEIGHT.up=0; return v; }};
(function(G){ const OLD=G&&G.paintedFrame, FLAT=new Set(['down','downB','dive','fallF','fallB','slip']); if(!OLD) return;
  G.paintedFrame=function(p,st,fr,face,t,lift,holder,fx){ const q=OLD(p,st,fr,face,t,lift,holder,fx); WEIGHT.up=q[3]>0&&!FLAT.has(q[0])&&WEIGHT.on()?q[3]:0; return q; };
})(typeof window!=='undefined'?window:null);
