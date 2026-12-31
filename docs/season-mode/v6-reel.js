/* v6-reel.js: THEIR DRIVES, WITH REAL PLAYERS (12-23). makeSim() (v6-match.js) still decides every play of the other
   team's drive, exactly as before: how far, who takes it away, when they kick. This only shows it. A few hundred plays
   were recorded once with the no-browser bot on the real engine (reel.json); for each result the closest one is picked,
   fitted to the yards, dressed in both teams' colours with their real cards, and played on the field at the speed it was
   run (12-24, Bryan: "it's always fast forwarded"), straight into the next line-up; a tap ends the play, Skip the drive. Head to head doesn't come through here: that shows the other manager's own plays.
   No file yet, or nothing that fits: the bars, as before.

   reel.json: {hz, tail, d:[a man's looks: "state facing held backing"], f:[plays]}. A play: [kind, yards, who, whistle (1/100 s),
   the field's middle (1/10 yd), yards to the goal it was run from, defense b/m/z, how it fell incomplete, run?, line-up,
   furthest man up the field (yds), spots, looks, odd moments, ball and two-man scenes].
   Spots are tenths of a yard ten times a second, each the change in the change from the one before, one character apiece. */
const REEL=(()=>{
  const ON=true;
  const HZ=30, SIDE=26.65, TAU=.5, clampR=(v,a,b)=>Math.max(a,Math.min(b,v)), q$=s=>document.querySelector(s);
  let LIB=null, loading=null, used=new Map(), nUsed=0, Z=null, on=false, raf=0, cur=null, log=[];
  /* its own dice: which film shows never touches the game's */
  let seed=(Date.now()%2147483646)+1; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const calm=()=>{ try{ return matchMedia('(prefers-reduced-motion:reduce)').matches; }catch(e){ return false; } };

  /* ── the file ── */
  const K={kind:0,y:1,who:2,T:3,fc:4,goal:5,def:6,inc:7,run:8,form:9,far:10,pos:11,looks:12,odd:13,ball:14};
  /* asked for quietly when a solo game starts, never as the page opens */
  function load(){ if(!ON||LIB||loading||typeof fetch!=='function') return loading; const go=()=>fetch('reel.json').then(r=>r.ok?r.json():null).then(j=>{ if(j&&j.f&&j.f.length) LIB=j; loading=null; }).catch(()=>{ loading=null; });
    return loading=new Promise(res=>{ const f=()=>go().then(res,res); setTimeout(()=>window.requestIdleCallback?requestIdleCallback(f,{timeout:4000}):f(),1200); }); }
  const ready=()=>ON&&!!LIB&&typeof GAME!=='undefined'&&!!GAME.playFilm;
  const newGame=()=>{ used=new Map(); load(); };

  /* ── unpacking ── */
  const C=(s,i)=>{ const c=s.charCodeAt(i); return c>92?c-36:c-35; }, C2=(s,i)=>C(s,i)*90+C(s,i+1);
  const FLIP={left:'right',right:'left',upLeft:'upRight',upRight:'upLeft',downLeft:'downRight',downRight:'downLeft'};
  /* m: the other way round (left for right); f: how far up the field each yard goes, to fit the yards; b: the same behind the line */
  function unpack(R,m,f,b){ const T=R[K.T]/100, hz=LIB.hz, n=Math.ceil((T+LIB.tail)*hz-.001)+1, s=R[K.pos], X=[], sx=m?-1:1, fy=y=>y>0?y*f:y*b; let i=0;
    for(let k=0;k<20;k++) for(let a=0;a<2;a++){ const A=new Float32Array(n); let p=C2(s,i)-4000, v=0; i+=2; A[0]=a?fy(p/10):sx*p/10; for(let j=1;j<n;j++){ let c=C(s,i++); if(c===89){ c=C2(s,i)-4000; i+=2; } else c-=44; v+=c; p+=v; A[j]=a?fy(p/10):sx*p/10; } X.push(A); }
    const D=LIB.d, look=c=>{ const [st,fc,h,bk]=D[c].split(' '); return {state:st,facing:m?FLIP[fc]||fc:fc,fxd:h!=='0',ff:h==='0'?0:+h-1,bkp:+bk||0}; }, L=[], q=R[K.looks]; i=0;
    for(let k=0;k<20;k++){ const E=[[-9,look(C2(q,i))]]; i+=2; let t=0; for(;;){ const d=C(q,i++); if(d===89) break; t+=d; const c=C2(q,i); i+=2; if(c>=8099) continue; E.push([t/20,look(c)]); } L.push(E); }
    /* the odd moments of one man: a cut, a throw, a leap, the tuck, a lift, a stretched arm, a pile, the ball's side */
    const O=(R[K.odd]?R[K.odd].split(';'):[]).map(e=>{ const v=e.split(',').map(Number), t=v[1]/1000, i2=v[2]; let c;
      if(v[0]===0) c={plantUntil:v[3]/1000,plantDir:v[4]*sx}; else if(v[0]===1) c={throw0:v[3]/1000,throwIv:v[4]/100,throwStyle:['standard','quick','lob','run','jump'][v[5]]}; else if(v[0]===2) c={leap0:v[3]/1000,leapH:v[4]};
      else if(v[0]===3) c={tuck:v[3]/1000}; else if(v[0]===4) c={lift:v[3]/10}; else if(v[0]===5) c={reachL:m?!v[3]:!!v[3]}; else if(v[0]===6) c={pileZ:v[3]}; else c={ballSd:v[3]*sx}; return [t,i2,c]; });
    /* and of the play: the ball, who has it, the two-man scenes */
    const at=i3=>i3==null?null:{$:i3}, dir=d=>typeof d==='number'?d*sx:d, x=v=>v==null?0:v*sx, B=[], hold=[];
    (R[K.ball]||[]).forEach(e=>{ const t=e[0]/1000, k=e[1], v=e.slice(2); let c=null;
      if(k===0){ if(v.length>2){ const air={from:{x:x(v[2]),y:fy(v[3])},to:{x:x(v[4]),y:fy(v[5])},aim:{x:x(v[6]),y:fy(v[7])},t0:v[0]/1000,dur:v[1]/1000,arc:v[8],power:v[9],rocket:v[10]===1,laser:v[10]===2}; hold.push([t,null,air]); c={ball:{holder:null,air}}; } else { hold.push([t,v[0],null]); c={ball:{holder:at(v[0]),air:null}}; } }
      else if(k===1) c={carrier:at(v[0]),catcher:at(v[1]),picker:at(v[2]),tgt:at(v[3])};
      else if(k===2) c={fx:{kind:v[0],a:at(v[1]),b:at(v[2]),t0:v[3]/1000,dir:x(v[4]),scene:true,ax:x(v[5]),ay:fy(v[6]),sdir:dir(v[7]),drv:v[8]}};
      else if(k===3) c={ps:v.length?{kind:v[0],a:at(v[1]),b:at(v[2]),t0:v[3]/1000,ax:x(v[4]),ay:fy(v[5]),sdir:dir(v[6])}:null};
      else if(k===4) c={seq:v.length?{name:v[0],a:at(v[1]),b:at(v[2]),t0:v[3]/1000,ax:x(v[4]),ay:fy(v[5]),sdir:dir(v[6]),L:v[7]*sx,scene:true}:null};
      else if(k===5) c={loose:v.length?{t0:v[0]/1000,x0:x(v[1]),y0:fy(v[2]),to:{x:x(v[3]),y:fy(v[4])},h0:v[5],jug:v.length>6?{x:x(v[6]),y:fy(v[7])}:null}:null};
      else if(k===6) c={pitchV:{x:x(v[0]),y:fy(v[1]),t0:v[2]/1000}}; else if(k===7) c={bobble:{r:at(v[0]),t0:v[1]/1000,tip:!!v[2]}};
      else if(k===8) c={stretch:{t0:v[0]/1000,x:x(v[1]),y:fy(v[2]),y1:fy(v[3]),c:at(v[4]),ok:!!v[5]}}; else if(k===9) c={landed:{x:x(v[0]),y:fy(v[1])}};
      else if(k===10) c={pop:{text:v[0],col:v[1],p:at(v[2]),t0:v[3]/1000,big:!!v[4]}};
      if(c) B.push([t,c]); });
    const spot=(j,t)=>{ const A=X[j], u=clampR(t*hz,0,n-1), a=Math.floor(u), k=u-a; if(a>=n-1) return A[n-1]; const p1=A[a], p2=A[a+1], p0=a?A[a-1]:2*p1-p2, p3=a+2<n?A[a+2]:p2; return p1+.5*k*(p2-p0+k*(2*p0-5*p1+4*p2-p3+k*(3*(p1-p2)+p3-p0))); };
    /* where the ball is, for the camera */
    const ballAt=t=>{ let h=hold[0]||[0,5,null], w=5; for(const e of hold){ if(e[0]>t) break; h=e; if(e[1]!=null) w=e[1]; } if(h[2]){ const A=h[2], k=clampR((t-A.t0)/A.dur,0,1); return [A.from.x+(A.to.x-A.from.x)*k,A.from.y+(A.to.y-A.from.y)*k]; } return [spot(w*2,t),spot(w*2+1,t)]; }, held=t=>{ let h=null; for(const e of hold){ if(e[0]>t) break; h=e; } return h&&h[1]; };
    return {R,T,n,hz,X,L,O,B,spot,ballAt,held,fc:R[K.fc]/10*sx,end:T+LIB.tail}; }

  /* ── choosing ──
     The same kind of play, the same yards (stretched a little up the field when nothing has exactly them), a line-up that
     suits the down, and never the same one twice in a game. */
  const TIGHT=/^(under|tight|heavy|heavyR|pistol|wide)$/;
  function pick(p,st,want){ want=want||{}; const y=p.to-p.from, g=100-p.from, td=p.kind==='td', run=td?p.via!=='pass':p.kind==='run'||(p.kind==='loss'&&p.call!=='Sacked');
    const kind=td?(run?6:7):p.kind==='inc'?2:p.call==='Sacked'?3:p.kind==='to'?(p.call==='Fumble'?5:4):run?0:1, big=important(p,st), bf=cur?cur.hash:0; let best=null, bs=1e9;
    LIB.f.forEach((R,i)=>{ const k=R[K.kind], ry=R[K.y]; let f=1, b=1, c=0, cut=0;
      if(td&&k===kind-6&&ry>=g*.8&&ry>9){ cut=1; f=Math.max(1,(g+1.5)/ry); c=2.2+Math.max(0,ry*f-g)*.12; }   /* no touchdown film from there: a long gain that crosses the line */
      else if(k!==kind) return;
      else if(td){ f=g/R[K.goal]; c=Math.abs(Math.log(f))*3.4; }
      else if(kind===2) c=0;
      else if(kind===3){ b=y/(ry||-7); c=Math.abs(Math.log(b))*1.2; }
      else if(kind===4){ f=ry>2?y/ry:1; c=Math.abs(Math.log(f))*2.6; }
      else if(kind===5) c=Math.abs(ry-y)*.35;
      else if(y>5&&ry>3){ f=y/ry; c=Math.abs(Math.log(f))*5; if(Math.abs(y-ry)<1) c=0; }
      else c=Math.abs(ry-y)*2.6;
      if(f>1.7||f<.55) c+=6; if(b>1.5||b<.6) c+=2;
      if(R[K.far]*f>g+9.3) c+=(R[K.far]*f-g-9.3)*1.2;                 /* nobody runs out of the back of the end zone */
      if(R[K.goal]<22&&g>30&&!td) c+=.7; if(R[K.goal]>=22&&g<16&&!td) c+=.35;
      const T=R[K.T]/100; c+=Math.max(0,T-(big?3.4:2.8))*(big?.5:.9);
      if(st.togo<=2&&st.down>1&&!TIGHT.test(R[K.form])) c+=.45; if(st.togo>=8&&TIGHT.test(R[K.form])) c+=.2;
      if(want.def&&R[K.def]!==want.def) c+=2.5; if(want.form&&R[K.form]!==want.form) c+=1.6;
      if(used.has(i)) c+=9-Math.min(4,(nUsed-used.get(i))/40); const m=Math.abs(-R[K.fc]/10-bf)<=Math.abs(R[K.fc]/10-bf)?0:1; c+=rnd()*.9; if(c<bs){ bs=c; best={i,R,m,f,b,cut,cost:c,kind}; } });
    if(best) used.set(best.i,++nUsed); return best; }
  /* the plays that matter: third and fourth down, their red zone, fifteen yards or more, a sack, a takeaway, a score */
  const important=(p,st)=>st.down>=3||st.yd>=80||p.kind==='td'||p.kind==='to'||p.call==='Sacked'||p.to-p.from>=15;

  /* THEIR FIELD GOAL, from above, made here rather than recorded: the line holds, he takes his steps, and it goes up between
     the posts or it doesn't. The same shape unpack() gives back. The spots are the kick view's own (fgSet in v6-engine.js). */
  function kickP(p,g){ const SP=[[-2.6,-.9],[-1.3,-.9],[0,-.9],[1.3,-.9],[2.6,-.9],[.5,-7],[-1.7,-9.7],[-3.9,-1],[3.9,-1],[5.1,-1.9],[-1.95,.95],[-.65,.95],[.65,.95],[1.95,.95],[-3.25,1],[3.25,1],[-4.6,1.1],[4.6,1.1],[.2,6.4],[6,1.4]];
    const fc=cur?-cur.hash:0, K0=.4, dur=1.25, fe=.82, T=K0+fe*dur, off=(p.good?rnd()*1.4:4+rnd()*1.5)*(rnd()<.5?-1:1), end=g+10, from={x:.2,y:-7.1}, to={x:from.x+(fc+off-from.x)/fe,y:from.y+(end-from.y)/fe}, lk=(state,facing)=>({state,facing,fxd:false,ff:0,bkp:0});
    const spot=(j,t)=>{ const i=j>>1, [x,y]=SP[i], ay=j&1, e=clampR(t/.35,0,1), a=clampR(t/K0,0,1); if(i===5) return ay?y:x; if(i===6) return ay?y+2.4*a:x+1.4*a; if(i<10) return ay?y-.2*e:x; if(i<14) return ay?y-.6*e:x;
      if(i>17&&y>4) return ay?y:x; const q=clampR(t/.7,0,1); return ay?y-1.8*q:x*(1-.22*q); };
    const L=SP.map(([x,y],i)=>i<5?[[-9,lk('stance3','up')],[.02,lk('block','up')]]:i===5?[[-9,lk('kneel','left')]]:i===6?[[-9,lk('stance','upRight')],[.02,lk('run','upRight')],[K0,lk('kick','upRight')]]:i<10?[[-9,lk('stance','up')],[.02,lk('block','up')]]
      :i<14?[[-9,lk('stance','down')],[.02,lk('block','down')],...(i===11||i===12?[[.2,lk('reach','down')],[1.05,lk('block','down')]]:[])]:y>4?[[-9,lk('stance','down')],[.28,lk('reach','down')],[.95,lk('stance','down')]]:[[-9,lk('stance','down')],[.02,lk('run',x<0?'downRight':'downLeft')],[.7,lk('stance',x<0?'downRight':'downLeft')]]);
    const O=[]; for(let k=0;k<=12;k++){ const u=k/12; [[11,.18,.62,14],[12,.18,.62,14],[18,.26,.6,18]].forEach(([i,t0,d,h])=>O.push([t0+u*d,i,{lift:u<1?Math.sin(Math.PI*u)*h:0}])); } O.sort((a,b)=>a[0]-b[0]);
    const air={from,to,aim:{x:1e4,y:1e4},t0:K0,dur,arc:20,power:0,rocket:false,laser:false}, B=[[0,{ball:{holder:{$:5},air:null},carrier:null}],[K0,{ball:{holder:null,air}}],[K0+dur,{ball:{holder:null,air:null}}]];
    const R=[]; R[K.run]=1; R[K.kind]=9; return {R,T,L,O,B,spot,fc,kick:K0+.15,end:T+1,held:()=>null,ballAt:t=>{ const u=clampR((t-K0)/dur,0,1); return [from.x+(to.x-from.x)*u,from.y+(to.y-from.y)*u]; }}; }

  /* ── who is out there ── */
  let CAST=null;
  function cast(){ const five=((typeof CPU!=='undefined'&&CPU&&CPU.roster)||[]).slice(0,5).map(w=>w&&(typeof cardNow==='function'&&cardNow(w))||w), rO=(MATCH.M&&MATCH.M.oppO)||80, NO=[72,66,60,63,77,15,28,13,16,81,97,90,99,94,54,52,24,21,31,42], PO=['OL','OL','OL','OL','OL','QB','RB','WR','WR','TE','DL','DL','DL','DL','LB','LB','CB','CB','S','S'];
    let U=null; try{ U=GAME.men(DR.got[5]); }catch(e){} const rd=(DR.got&&DR.got[5]&&DR.got[5].r)||80, used2={};
    return PO.map((pos,i)=>{ const them=i<10, o={side:them?'d':'o',pos,num:NO[i],r:them?rO:rd};
      if(i>4&&i<10){ const w=five[i-5]; if(w){ o.r=w.r||rO; o.them=1; if(w.n) o.name=w.n; const sk=w.sk!=null?w.sk:((typeof POOL!=='undefined'&&POOL.find(q=>q.id===w.id))||{}).sk; if(sk!=null) o.si=sk; if(typeof isPurp==='function'&&isPurp(w)) o.purp=true; const t=typeof tagOf==='function'?tagOf(w):w.tag; if(t) o.tag=t; } }
      if(i<5) o.r=82; if(i===2) o.ctr=true;   /* the ball sits at his feet until the snap */ if(i>9&&U&&U[pos]){ const k=used2[pos]||0, m=U[pos][k]; used2[pos]=k+1; if(m){ o.r=m.r; if(m.name) o.name=m.name; } } return o; }); }

  /* ── one play on the field ── */
  const ease=k=>k*k*(3-2*k);
  function film(P,p,st,plan){ const F=[], R=P.R, S0=GAME.S, M=20, prev=cur&&cur.men, fc=P.fc, dx=cur?fc-cur.fc:0, dy=cur?cur.yd-st.yd:0, T=P.T, sit0=calm(), L=plan.lead, H=plan.hold, T0=L+H;
    const who=CAST||(CAST=cast()), at0=[], from=[]; for(let i=0;i<M;i++){ const x=P.spot(i*2,0), y=P.spot(i*2+1,0); at0.push([x,y]);
      let fx,fy; if(prev){ fx=prev[i][0]+dx; fy=prev[i][1]+dy; const ddx=fx-x, ddy=fy-y, d=Math.hypot(ddx,ddy), mx=7.5*L;   /* the last few steps up to the line, at a jog */ if(d>mx){ fx=x+ddx/d*mx; fy=y+ddy/d*mx; } } else { fx=x+(x-0)*.12; fy=y+(i<10?-4.2-(i%3)*.5:3.4+(i%3)*.5); }
      if(sit0){ fx=x; fy=y; } from.push([clampR(fx,fc-SIDE+.6,fc+SIDE-.6),fy]); }
    /* the film's own clock for each moment of real time */
    const speed=()=>1;
    const rt=[], step=1/HZ; for(let r=0;r<T0-.001;r+=step) rt.push([r,r<L?-(T0-r):-(T0-r)]); let t=0, r=T0; if(!plan.still) rt.push([T0,0]); let rW=null, rE=null; const stop=T+1.3;
    while(!plan.still&&t<stop&&rt.length<900){ const v=speed(t); let n=t+v*step; r+=step; if(rW==null&&n>=T){ rW=r-(n-T)/v; } if(rE==null&&n>=T+TAU){ rE=r-(n-T-TAU)/v; } t=n; rt.push([r,t]); }
    /* and then nothing moves but what loops, for as long as a card is up */
    const li=P.L.map(()=>-1); let oi=0, bi=0, pops=[], phase='', px=null, ph=new Float32Array(M), cam=cur?[cur.cam[0]+dx,cur.cam[1]+dy]:null, view=cur?cur.view:34;
    /* how wide to look: the men going out for it, while it can still be thrown to them */
    let span=0, thrownT=0; if(!R[K.run]){ const a=P.B.find(e=>e[1].ball&&e[1].ball.air); thrownT=a?a[0]:T; for(let i=6;i<10;i++) for(let u=0;u<=thrownT;u+=.25) span=Math.max(span,Math.abs(P.spot(i*2,u)-0)); }
    const box=q$('#fld').getBoundingClientRect(), tall=box.width?box.height/box.width:1.4;   /* how much field shows up and down for each yard across: more on a tall phone */
    const wideV=R[K.run]?30:clampR(span*1.5+5,32,37), star=p.kind==='td'||p.kind==='to', camT=tt=>{ const [bx,by]=P.ballAt(Math.min(tt,P.end)), up=tt>=0&&!R[K.run]&&tt>thrownT, near=(star&&tt>=T)||tt>P.kick, V=near?25:tt<0?wideV:(R[K.run]||tt>thrownT+.15?29:wideV), down=near?.58:tt<.3?.7:up?.6:.66;
      const past=tt<.35?2:2+2.8*clampR((tt-.35)/.6,0,1);   /* (12-24) a play that goes to the edge takes the bench in with it */
      return [clampR(bx*(tt<.35?.4:1),fc-SIDE+V/2-past,fc+SIDE-V/2+past),(tt<.3?0:Math.min(by,st.goal+5))-(.71-down)*V*tall,V]; };
    const first={}; let shown=0;
    rt.forEach(([rr,tt],k)=>{ const real=Math.max(0,tt), fr={r:Math.round(rr*1000),t:Math.round(tt*1000)}, X=new Array(M*3), pc=[], sc={}; let any=0, mode=tt<0?(rr<L?'go':'set'):'play';
      for(let i=0;i<M;i++){ let x,y; if(mode==='play'){ x=P.spot(i*2,real); y=P.spot(i*2+1,real); } else if(mode==='set'){ [x,y]=at0[i]; } else { const d=i%4*.05, u=ease(clampR((rr/L-d)/(1-.15),0,1)); x=from[i][0]+(at0[i][0]-from[i][0])*u; y=from[i][1]+(at0[i][1]-from[i][1])*u; }
        if(px){ const mv=Math.hypot(x-px[i*2],y-px[i*2+1]); ph[i]+=mv*1.5; }
        X[i*3]=x*10; X[i*3+1]=y*10; X[i*3+2]=ph[i]*10;
        /* walking up to the line he runs the way he is going; from the snap he does what he did */
        let ch=null; if(!k) ch=Object.assign({},who[i]);
        if(mode==='go'){ const ex=at0[i][0]-x, ey=at0[i][1]-y, far=Math.hypot(ex,ey), going=far>.3; const key=going?'g':'s'; if(li[i]!==key){ li[i]=key; const lk=P.L[i][0][1]; ch=Object.assign(ch||{},going?{state:'run',facing:Math.abs(ex)>Math.abs(ey)*1.6?(ex>0?'right':'left'):ey>0?'up':'down',fxd:false,ff:0}:lk); } }
        else { if(typeof li[i]==='string'||li[i]<0){ li[i]=0; ch=Object.assign(ch||{},P.L[i][0][1]); } if(mode==='play') while(li[i]+1<P.L[i].length&&P.L[i][li[i]+1][0]<=real+.001){ li[i]++; const lk=P.L[i][li[i]][1]; ch=Object.assign(ch||{},lk); if(CEL.test(lk.state)) ch.cele0=P.L[i][li[i]][0]; } }
        if(ch) pc.push(i,ch); }
      if(mode==='play'){ while(oi<P.O.length&&P.O[oi][0]<=real+.001){ pc.push(P.O[oi][1],P.O[oi][2]); oi++; }
        while(bi<P.B.length&&P.B[bi][0]<=real+.001){ const c=P.B[bi++][1]; if(c.pop){ if(plan.big&&CALL.test(c.pop.text)){ pops=pops.concat([Object.assign({},c.pop,{col:SIDEC[c.pop.col]||c.pop.col})]); sc.pops=pops; } } else { if(c.ps) c.ps.who={A:c.ps.a?scn(who[c.ps.a.$]):null,B:scn(who[c.ps.b.$])}; Object.assign(sc,c); } any=1; } }
      const ph0=tt<0?'regroup':real<T?'live':'done'; if(ph0!==phase){ phase=ph0; sc.phase=ph0; any=1; if(ph0==='done'){ sc.result={kind:p.kind==='td'?'td':p.kind==='to'?'to':p.kind==='inc'?'inc':p.to<p.from?'loss':'gain',yards:p.to-p.from,head:p.call}; if(p.kind==='td') sc.flashT=T; } }
      if(!k){ any=1; Object.assign(sc,{ball:{holder:null,air:null},carrier:null,catcher:null,picker:null,tgt:null,QB:{$:5},RB:{$:6},runCall:!!R[K.run],yd:st.yd,goal:100-st.yd,togo:st.togo,down:st.down,slow:-99,result:null,read:null,rpoPull:null,gaps:null,press:null,thrown:false,caught:false,cut:null,fx:null,ps:null,seq:null,loose:null,landed:null,pitchV:null,bobble:null,stretch:null,flashT:null,snapV:null,aw:null,scr:null,jet:null,cr:null,form:R[K.form]||null}); }
      if(tt===0){ if(!sc.ball) sc.ball={holder:{$:5},air:null}; const C=at0[2], q5=at0[5]; sc.snapV={x:C[0],y:C[1]+.3,d:Math.max(.12,Math.hypot(C[0]-q5[0],C[1]-q5[1])/12)}; any=1; }
      /* the camera glides over to the new line, then follows the ball */
      { const [cx,cy,V]=camT(tt<0?-1:real+.12*speed(real)), a=cam==null?1:1-Math.exp(-step*(sit0?40:tt<0?9:5.2)); if(!cam) cam=[cx,cy]; cam=[cam[0]+(cx-cam[0])*a,cam[1]+(cy-cam[1])*a]; view+=(V-view)*Math.min(1,step*(V>view?6:3.4)); }
      fr.v=view*100; fr.c=[cam[0]*10,cam[1]*10]; fr.X=X; if(pc.length) fr.p=pc; if(any) fr.s=sc; F.push(fr);
      px=px||new Float32Array(M*2); for(let i=0;i<M;i++){ px[i*2]=X[i*3]/10; px[i*2+1]=X[i*3+1]/10; } });
    { const l=F[F.length-1]; F.push({r:l.r+60000,t:l.t+60000,v:l.v,c:l.c,X:l.X}); }
    F.forEach((f,k)=>{ f.q=k?f.X.map((v,i)=>v-F[k-1].X[i]):f.X; }); F.forEach(f=>{ delete f.X; });
    const fx=P.B.find(e=>e[1].fx), ev=fx?[[Math.round((fx[1].fx.t0+.28)*1000),fx[1].fx.ax,fx[1].fx.ay,plan.big?12:6,{cols:['#8f8a80','#b8b2a6','#6d685f'],sp:2.2,vz:1.6,life:.55}]]:[];
    return {F:{m:{fc,bf:-fc,n:M},fr:F,ev},rW:rW==null?r:rW,rE:rE==null?r:rE}; }
  const CEL=/^(celebrate|spike|dance|bow|sky|flex|wings|cross|scuba|mgun|griddy|bowArrow|spinFlex|sprinkler|tdFall|ballUp)$/;
  /* the callouts there already are, only when they say what happened */
  const CALL=/^(Dropped|Sack|Slung down|Chased down|Strip sack|Over the top|Gang tackle|Broken up|Batted down|Tipped|Stripped|Big hit|Diving pick|One-hand pick|Undercut|Picked off|Tipped & picked|Steamrolled|Broke his ankles|Flying hurdle|Mossed|Ripped away|Stopped short)$/;
  /* a callout's colour as you see it: good for them is bad for you */
  const SIDEC={'#D9325E':'#4ade80','#4ade80':'#D9325E'};
  const scn=q=>q?{k:q.side,si:q.si!=null?q.si:((q.num||0)*7)%SKIN.length}:null;

  /* ── pace ── every play at the speed it was run, never faster (until 12-24 a drive took no longer than the bars had: up to three times
     as fast). Before it the last steps up to the line, and a moment to see how they stand */
  const LEAD=.8, HOLD=.35;
  /* open the field for a drive; the field as you left it goes back when they are done */
  function open(){ if(on) return; Z=GAME.snap(); on=true; cur=null; CAST=null; q$('#sim').style.display='none'; q$('#fld').style.display=''; GAME.S.kick=null; GAME.show(true); }
  function off(){ cancelAnimationFrame(raf); raf=0; act=null; lined=null; if(!on) return; on=false; if(GAME.filmPlaying()) GAME.filmAbort(); GAME.restore(Z); Z=null; cur=null; chart(null); }
  /* back to the bars from here on (Skip ahead) */
  function bars(){ if(!on) return; const v=GAME.S.on; off(); GAME.show(false); q$('#fld').style.display='none'; q$('#sim').style.display=''; }
  let act=null;
  /* show one play: whistle() when he is down (the clock and the score move then), next() when the next one may line up.
     want: {def:'b'|'m'|'z', form} asks for a film against that kind of defense */
  function show(p,st,whistle,next,want){ const s={yd:st.yd,goal:100-st.yd,down:st.down,togo:st.togo}, fg=p.kind==='fg', B=fg?{i:-1,f:1,cost:0}:pick(p,s,Object.assign({},lined&&{form:lined.form},want)); if(!B) return false;
    const end=p.kind==='td'||p.kind==='to'||(!fg&&st.down===4&&p.to-p.from<st.togo), big=important(p,s), P=fg?kickP(p,s.goal):unpack(B.R,B.m,B.f,B.b); if(B.cut) for(let t=.4;t<P.T;t+=.02) if(P.held(t)!=null&&P.ballAt(t)[1]>=s.goal-.2){ P.T=t; break; }
    /* (12-30) THEIR TOUCHDOWN: he has his moment. Where the recording has him begin one (or stops), the field lets go of it and goes on by itself (filmLoose in v6-engine.js) until he is done, six seconds and a fifth at most (LAB.quietEnd=0: three and a half, which cut off the man who puts the ball down and waves the others along; of 23 of them he needs 3.9 to 5.8, longest when he was tackled at the line. Whoever dances is done after 4.1 at the latest and ends it himself); what he did in the recording,
       cut off after half a second, is left out (a look is kept to a twentieth of a second, so his own may stand up to .03 before the whistle: one touchdown in eight did, and he began one dance and then another). A tap ends it at once, as ever */
    const own=p.kind==='td'&&!calm()&&!(window.LAB&&LAB.scenes===0)&&!!GAME.filmShown; let go=P.T+.45; if(own){ const j=P.held(P.T), his=e=>e[0]>P.T-.06&&CEL.test(e[1].state)&&!/^(tdFall|ballUp)$/.test(e[1].state), d=j==null?null:P.L[j].find(his); if(d){ go=clampR(d[0],P.T+.03,go); P.L[j]=P.L[j].filter(e=>!his(e)); } }
    if(lined){ settled(); lined=null; } const plan={lead:LEAD,hold:HOLD,big:fg||big}, Q=film(P,p,s,plan);
    GAME.playFilm(Q.F,{hold:1e6,them:true}); const extra=end?(p.kind==='td'?.55:.35):0, rT=(Q.rE+extra)*1000;
    if(own) GAME.filmFx({free:Q.rW*1000+(go-P.T)*1000,u:rnd()});
    act={p,P,Q,rW:Q.rW*1000,rT,rE:own?Q.rW*1000+(window.LAB&&LAB.quietEnd!=null&&!+LAB.quietEnd?3500:6200):rT,own,whistle,next,done:0,s}; log.push({kind:p.kind,call:p.call,y:p.to-p.from,film:B.i,f:+B.f.toFixed(2),cost:+B.cost.toFixed(2),big,s:+Q.rE.toFixed(2)}); if(log.length>300) log.shift();
    cancelAnimationFrame(raf); raf=requestAnimationFrame(poll); return true; }
  /* THE NEXT LINE-UP, HELD (for a question before the snap): they come up to the line and stand there until show() is called,
     which then runs a play from that line-up if there is one that fits. want: {form} (a name from forms()) or {tight:true|false}.
     Returns {form, tight}, what can be read off it, or null when nothing can be shown */
  let lined=null;
  function lineup(st,want){ if(!on) return null; want=want||{}; const s={yd:st.yd,goal:100-st.yd,down:st.down,togo:st.togo}, C=LIB.f.filter(R=>R[K.kind]<3&&(want.form?R[K.form]===want.form:want.tight==null||TIGHT.test(R[K.form])===want.tight)&&(s.goal>16||R[K.goal]<30)); if(!C.length) return null;
    const R=C[Math.floor(rnd()*C.length)], P=unpack(R,rnd()<.5,1,1), Q=film(P,{kind:'run',from:st.yd,to:st.yd},s,{lead:LEAD,hold:.1,big:false,still:true}); act=null; cancelAnimationFrame(raf); GAME.playFilm(Q.F,{hold:1e6,them:true}); lined={form:R[K.form],P,s}; return {form:R[K.form],tight:TIGHT.test(R[K.form])}; }
  const settled=()=>{ keep({P:lined.P,s:lined.s}); cur.hash=clampR(-lined.P.fc,-6.67,6.67); }, forms=()=>LIB?[...new Set(LIB.f.map(R=>R[K.form]))]:[];
  function poll(){ if(!on||!act) return; const a=act, r=GAME.filmAt();
    if(r==null){ act=null; cur=null; if(!a.done){ a.done=1; a.whistle(); if(!on) return; } a.next(); return; }   /* the film was stopped by something else: the drive goes on all the same */
    if(!a.done&&r>=a.rW){ a.done=1; keep(a); a.whistle(); if(act!==a||!on) return; } if(a.own){ const o=GAME.filmShown(); if(o!=null){ a.own=0; a.rE=Math.min(a.rE,o*1000+350); } } if(a.done&&r>=a.rE){ act=null; keep(a); a.next(); return; } raf=requestAnimationFrame(poll); }
  /* where everybody ended up, for the next line-up to start from */
  function keep(a){ const S=GAME.S; cur={men:S.P.map(q=>[q.x,q.y]),cam:[S.cam.x,S.cam.y],view:a.P?viewNow():34,fc:a.P.fc,yd:a.s.yd,hash:clampR(ballX(a),-6.67,6.67)}; }
  const viewNow=()=>{ const v=GAME.filmView&&GAME.filmView(); return v||34; }, ballX=a=>a.P.ballAt(a.P.T)[0]-a.P.fc;
  /* a tap: straight to the end of this play */
  function tap(){ if(!on||!act) return false; const a=act; GAME.filmSeek(a.rT); if(!a.done){ a.done=1; keep(a); a.whistle(); if(act!==a||!on) return true; } a.rE=0; return true; }
  let tap0=-1e3;   /* (12-30) the second tap of a double tap is not for the play after it */
  if(typeof document!=='undefined') document.addEventListener('pointerdown',e=>{ if(!on||!act||!e.target||!e.target.closest||!e.target.closest('#fw')||e.target.closest('button,.banner,.subs')) return; const n=performance.now(); if(n-tap0<300) return; if(tap()) tap0=n; });
  /* finish the play being shown at once, without the film (Skip ahead, Sim the rest) */
  function cut(){ const a=act; bars(); if(!a) return; if(!a.done){ a.done=1; a.whistle(); } a.next(); }

  /* ── the drive so far ── a thin strip along the bottom of the field: a bar for each play, where it was gained */
  const COLR={run:'#FF8E1C',pass:'#4C9EFF',loss:'#D9325E',to:'#D9325E',td:'#4ade80',fg:'#F0CE26',inc:'rgba(253,254,252,.6)',punt:'rgba(253,254,252,.6)'};
  function chart(L){ let el=q$('#rl'); if(!L||!on){ if(el) el.remove(); return; } if(!el){ el=document.createElement('div'); el.id='rl'; q$('#fw').appendChild(el); } const X=y=>(10+clampR(100-y,-10,110))/120*100;
    el.innerHTML=L.filter(p=>p.kind!=='punt').map(p=>{ const a=X(Math.max(p.from,p.to)), b=X(Math.min(p.from,p.to)), w=b-a; return w<.5||p.kind==='inc'?`<i class="t" style="left:${X(p.from).toFixed(2)}%;background:${COLR[p.kind]||COLR.inc}"></i>`:`<i style="left:${a.toFixed(2)}%;width:${w.toFixed(2)}%;background:${COLR[p.kind]||COLR.run}"></i>`; }).join(''); }
  return {load,ready,newGame,open,off,bars,show,lineup,forms,cut,tap,chart,get on(){ return on; }, _lib(j){ if(j!==undefined) LIB=j; return LIB; }, _log:log, _seed(n){ seed=n; }, _pick:pick, _unpack:unpack, _busy(){ return !!act; }, _act(){ return act; }};
})();
if(typeof window!=='undefined') window.REEL=REEL;
