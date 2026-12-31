/* ═══ GFL SEASONS: THE ENTRANCE ═══ (12-23, user: "there is a lot of pregame pagentry to set the scene. I really enjoy it being immersive";
   12-24: it belongs to the HOST) The club whose house it is comes out of the far end zone: two big flags in front, its band and
   its cheerleaders, its song, its own things in the air (the table in v6-show.js). The visitors already stand on the near side with their
   helmets off. At home your men gather in front of you and jump together; away your own then jog on, and are booed.
   Head to head both phones show the same thing: the one who visits walks into his friend's house, the other sees him standing there.
   In the title game and a tournament's final the five you play with come one after the other, each with his name.
   At night a playoff game starts in the dark: the host's best man alone in the smoke. Then the light and the noise are back at once.
   v6-story.js runs it as a film (the camera, the smoke, the tap that ends it); everybody in it is drawn from here, by the film's clock.
   Looks only: nothing here rolls the game's dice or stores anything on the game. */
const ENTRY=(()=>{
'use strict';
let E=null, P=null; const PIC={}, WHO={};
const PP=()=>typeof CAST!=='undefined'&&CAST.who&&typeof SIDEL!=='undefined'&&typeof SHOW!=='undefined'&&typeof STAGE!=='undefined'&&STAGE.kit?CAST:null;
const cl=(v,a,b)=>v<a?a:v>b?b:v, long=()=>STAGE.long(), sm=x=>{ x=cl(x,0,1); return x*x*(3-2*x); };
const logo=src=>{ if(!src) return null; if(PIC[src]) return PIC[src]; const im=new Image(); im.crossOrigin='anonymous'; im.src=src; return PIC[src]=im; }, ready_=im=>!!(im&&im.complete&&im.naturalWidth);
/* the two with the flags, always the same two for the same club, each flag flying to its own side, away from the men behind; the crest goes on the cloth as soon as the logo is there */
const riders=p=>STAGE.kit.fans(p.c).slice(0,2);
function bearers(h,c){ const C=PP(), k=h.name+c[0]+c[1], L=WHO[k]||(WHO[k]=[C.who('flag',{p:c[0],q:c[1]},3),C.who('flag',{p:c[0],q:c[1]},8)].map((o,i)=>Object.assign({},o,{dir:i?1:-1,last:null}))), im=logo(h.logo); if(ready_(im)) L.forEach(o=>{ if(!o.crest) o.crest=C.crest(im,26); }); return L; }
const cols=n=>{ const k=KIT[n]; return k?[k.jersey[1],(k.trim||k.pants)[1]]:['#3f8fea','#ffffff']; };
const skin=w=>w&&(w.sk!=null?w.sk:((typeof POOL!=='undefined'&&POOL.find(x=>x.id===w.id))||{}).sk), last=w=>String(w&&w.n||'').split(' ').slice(1).join(' ')||String(w&&w.n||'');
const mine=()=>STAGE.kit.five().slice(0,5), theirs=()=>((typeof CPU!=='undefined'&&CPU&&CPU.roster)||[]).slice(0,5), five=k=>k==='o'?mine():theirs();
const best=(p,sk)=>PP().who('player',{p:p.c[0],q:p.c[1],kit:KIT[p.k],sk:sk!=null&&typeof SKIN!=='undefined'?SKIN[sk]:null},21);

/* ═══ THE PLAN ═══ worked out once, when the matchup comes up; null when this game has no entrance */
function plan(o){ if(P&&P.o===o) return P.z?P:null; P={o,z:0}; if(!o||!PP()) return null; const z=SHOW.size(o); if(!z) return null; const h=SHOW.host(o); if(z===1&&SHOW.tired(h.id,o)) return null;
  const S=GAME.S, night=!!(S.home&&S.home.time==='night'), wet=!!(S.home&&(S.home.rain||S.home.snow)), fin=z===2&&SHOW.fin(o), away=h.k==='d', nm=fin&&SHOW.ON.names;
  Object.assign(P,{z,h,k:h.k,v:away?'o':'d',c:cols(h.k),club:h.club,away,fin,names:!!nm,jet:fin&&SHOW.ON.jets&&S.home&&S.home.time==='day'&&!wet,lead:0,star:null});
  if(z===2&&night&&!nm){ const w=five(h.k).filter(Boolean).sort((a,b)=>(b.r||0)-(a.r||0))[0]; if(w){ P.star={sk:skin(w),name:last(w)}; P.lead=1.2; } }
  /* when the host has run, and when it is over */
  P.lg=long(); P.nd=P.lg?.9:.5;   /* (12-30) longer: a name stays .9 of a second (.83 is the shortest one line may stay up: Netflix's rule for subtitles), and the host's men stay in the picture and jump instead of running out of it */
  P.run=P.lg&&away&&!nm?3.3:2.5; P.len=P.lead+(P.lg?(z===1?3.6:nm?9:P.lead?5.8:6.5):z===1?2.65:nm?5.9:P.lead?4.7:5.4); return P; }

/* ═══ WHERE EVERYBODY GOES ═══ g is the goal line they come over; every way is a line through a few spots, in seconds and yards */
const NM0=.55;   /* the first of the five by name sets off */
function cast(p,g){ const {way}=STAGE.kit, big=p.z===2, sm_=p.z===1&&p.lg,   /* sm_ (12-30): the small one ends in the bunch as well, so its men come a little closer together */
     L=[], W=p.club.way, V=8.6, few=p.z===1, nm=p.names&&!p.away, HF=five(p.k), sk=HF.map(skin), N=[15,28,13,16,81,50,92,33,24], n=9, off=nm?(p.lg?4.35:2.75):0, pap=W==='paper';
  /* where a man goes once he is out on the grass: at home into the bunch in front of you, away round to his own bench on the left */
  const BUNCH=[[-1.1,-8.6],[1.1,-8.4],[-3.1,-8.9],[3.1,-8.8],[0,-9.9],[-2.1,-10.4],[2.1,-10.5],[-4.4,-10.2],[4.3,-10.1]];
  const SIDE=[[-5.9,-6.9],[-7.7,-6.7],[-9.4,-7.0],[-6.5,-8.4],[-8.2,-8.5],[-9.8,-8.7],[-7.1,-10],[-8.8,-10.2],[-5.2,-5.6]];   /* (12-30) away: together in front of their own bench, on the left, in the picture */
  const tail=(i,t,x,y)=>{ const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]); if(p.lg&&p.away&&!few){ const b=SIDE[i], t1=t+d([x,y],b)/(V*.86); return [[t1,b[0],g+b[1]],[t1+.6,b[0],g+b[1]]]; } if(!sm_&&(p.away||few)){ const q=few?[x*1.5,-15]:[-5-(i%3)*1.2,-5-Math.floor(i/3)*1.9], r=few?[x*1.5,-26]:[-15.5,-7.6-Math.floor(i/3)*2.3]; const t1=t+d([x,y],q)/V; return [[t1,q[0],g+q[1]],[t1+d(q,r)/V,r[0],g+r[1]]]; }
    const b=sm_?[BUNCH[i][0],BUNCH[i][1]+2.2]:BUNCH[i], t1=t+d([x,y],b)/(V*.86); return [[t1,b[0],g+b[1]],[t1+.6,b[0],g+b[1]]]; };
  for(let i=0;i<n;i++){ let K, t0; if(nm&&i<5){ /* one at a time, his name with him */ t0=NM0+i*p.nd; const x=(i%2?1:-1)*1.75; K=[[0,0,g+12.2],[t0,0,g+12.2],[t0+.62,x*.35,g+7],[t0+1.32,x,g+1.2]]; K.push(...tail(i,t0+1.32,x,1.2)); }
    else if(W==='snake'){ t0=.1+off+(nm?(i-5)*.19:i*(sm_?.1:.19)); K=[[0,0,g+12.2],[t0,0,g+12.2]]; const A=3.3, Y=sm_?[7,2]:p.lg&&p.away?[8.4,4.2,0]:[8.4,4.2,0,-4.2]; let t=t0, a=[0,12.2]; Y.forEach((y,j)=>{ const b=[(j%2?1:-1)*A*(j===3?.9:1),y], m=Math.hypot(b[0]-a[0],b[1]-a[1]); t+=m/(V*1.04); K.push([t,b[0],g+b[1]]); a=b; }); K.push(...tail(i,t,a[0],a[1])); }
    else if(W==='walk'){ /* three abreast, slow, in step; then all of them at once */ const r=Math.floor(i/3), c=(i%3-1)*1.75, tw=few?.75:1.15, y0=9.6+r*1.9; t0=off+(nm?0:.05); K=[[0,c,g+y0+(nm?2.6:0)],[t0,c,g+y0],[t0+tw,c,g+y0-2.5*tw],[t0+tw+.4,c*1.04,g+y0-2.5*tw-1.9]]; const y1=y0-2.5*tw-1.9, y2=y1-6, t2=t0+tw+.4+6/V; K.push([t2,c*1.15,g+y2],...tail(i,t2,c*1.15,y2)); }
    else if(W==='paper'&&!nm){ /* one man first, through the paper, and the others after him */ const j=i?1+Math.floor((i-1)/2):0, x=i?(i%2?-1:1)*(1.05+.1*(i%3)):0; t0=i?.62+(j-1)*(sm_?.2:.3)+(i%2)*.1:.08; K=[[0,x,g+12.2],[t0,x,g+12.2],[t0+(12.2-1)/V,x*1.15,g+1]]; K.push(...tail(i,t0+(12.2-1)/V,x*1.15,1)); }
    else { const q=nm?i-5:i, x=(i%2?1:-1)*((p.lead?1.5:1.05)+.12*((i*7)%3)); t0=.12+off+Math.floor(q/2)*(sm_?.22:.34)+(q%2)*(sm_?.09:.13); K=[[0,x,g+12.2],[t0,x,g+12.2],[t0+(12.2-.5)/V,x*1.18,g+.5]]; K.push(...tail(i,t0+(12.2-.5)/V,x*1.18,.5)); }
    for(let j=1;j<K.length;j++) if(K[j][0]<=K[j-1][0]) K[j][0]=K[j-1][0]+.02;
    L.push({num:N[i],si:sk[i]!=null&&i<5?sk[i]:(N[i]*7)%SKIN.length,T:way(K),t0:W==='walk'?0:t0,arr:K[K.length-2][0],i}); }
  /* the flags lead, or the small cart */
  const ld=pap?[[0,0,g+1.9],[.25,0,g+1.8]]:[[0,0,g+10.9],[.02,0,g+10.6]], fl=sd=>pap?[[0,sd*4.3,g+3],[.25,sd*4.3,g+2.9]]:[[0,sd*1.9,g+11],[.06,sd*1.95,g+11]]; const VM=8.9, M=ld.concat(p.away&&!sm_?[[1.3,.4,g+.6],[2.15,p.lg?4.6:-4.6,g-4.6],[2.6,p.lg?5.6:-5.6,g-5.2],[3.2,p.lg?5.6:-5.6,g-5.2]]:few&&!sm_?[[2.6,.3,g-11.4],[3.4,.3,g-18]]:[[1.3,.5,g+.4],[2.5,-1.2,g-8.4],[3.05,-4.6,g-12.3],[3.4,-4.6,g-12.3]]);
  /* down the middle ahead of the men, and out to the side past the band: the cloth never hangs over anybody who is standing there */
  const F=[-1,1].map(sd=>way(fl(sd).concat(few&&!sm_?[[2.6,sd*2.6,g-10.8],[3.4,sd*2.7,g-18]]:(pap?[[1.15,sd*4.3,g+2.6]]:[[1.15,sd*2.3,g+1.5]]).concat(p.away&&!sm_?[[pap?1.75:1.6,sd*(pap?4.4:3),g-2.5],[2.25,sd*8.3,g-3.5],[3.4,sd*8.3,g-3.5]]:[[1.75,sd*(pap?3.4:2.5),g-(pap?2.4:4.2)],[2.25,sd*3.4,g-7.3],[2.85,sd*7.9,g-8.8],[3.4,sd*7.9,g-8.8]]))));
  /* the visitors: on the near side, on the right, looking on. Away, later, they jog on */
  const VX=p.names&&p.away?[[-7.7,-15.6],[-3.9,-15.4],[0,-15.7],[3.9,-15.4],[7.7,-15.6]]:[[2.9,-15.7],[4.9,-14.9],[6.8,-15.8],[8.8,-15],[5.9,-17.3]], vs=five(p.v).map(skin), go=i=>p.names?p.run+.12+i*p.nd+.42:p.run+.1+i*.17;
  const G=VX.map(([x,y],i)=>{ const t0=p.away&&big?go(i):0, tx=p.names?x*.36:[-2.7,-1.1,.6,2.6,1.3][i], m=Math.hypot(tx-x,9.5); return {o:STAGE.kit.bare(p.v,i,vs[i]),x,y:g+y,t0,w:vs[i],T:t0?way([[0,x,g+y],[t0,x,g+y],[t0+m*.45/5.2,x+(tx-x)*(p.lg&&p.names?.6:.35),g+y+m*.4],[t0+m/5.6,tx,g+y+9.5],[t0+m/5.6+.9,tx,g+y+14]]):null}; });
  return {L,M:way(M),F,G,tear:pap?(nm?NM0+.84:.08+(12.2-5.2)/V):0}; }

/* asked for while the matchup is still up, so everybody is painted when the smoke goes up. False when this game has no entrance */
let SQ=[], TM=0;
function prep(o,n){ const C=PP(), p=plan(o); if(!C||!p) return false; const T=SIDEL.people(0); if(!T||!T.cheer){ if(!(n>40)) setTimeout(()=>{ if(P===p) prep(o,(n||0)+1); },150); return true; }
  const X=cast(p,0), few=k=>{ if(p.star){ const m=best(p,p.star.sk); C.need(m,'stand',['down'],k); C.need(m,'arms',['down'],k); } bearers(p.h,p.c).forEach(o=>{ if(p.club.lead==='bikes') return; C.need(o,'runFlag',['down'],k); if(p.z===2) C.need(o,'pole',['down'],k); }); if(p.club.lead==='bikes') riders(p).forEach(o=>C.need(o,'sit',['down'],k)); if(p.club.lead==='cart') C.need(T.cheer[5],'cheer',['down'],k); T.cheer.slice(0,4).forEach(o=>C.need(o,'cheer',['down'],k)); band(T,p).forEach(b=>C.need(b[0],b[0].w.prop,[b[3]],k)); X.G.forEach((m,i)=>{ C.need(m.o,POSE[i],['up'],k); if(m.T) C.need(m.o,'run',['up','upLeft'],k); if(m.T&&p.names) C.need(m.o,'arms',['up'],k); }); };
  C.first(()=>{ few(1); few(); }); logo(p.h.logo);
  /* the men in helmets are painted a few at a time as well, while nothing moves */
  const seen=new Set(); SQ=[]; const st=p.club.way==='walk'?['run','walk','jog']:['run']; X.L.forEach(m=>st.forEach(q=>{ for(let f=0;f<(q==='run'?10:8);f++){ const k=q+f+':'+m.si; if(!seen.has(k)){ seen.add(k); SQ.push([p.k,m.num,'down',q,q==='run'?f*.8+.01:f,m.si]); } } })); if(p.lg||p.z===2&&!p.away) X.L.forEach(m=>[0,1].forEach(f=>{ const k='c'+f+':'+m.si; if(!seen.has(k)){ seen.add(k); SQ.push([p.k,m.num,'down','celebrate',f,m.si]); } }));
  clearTimeout(TM); const cv=document.createElement('canvas'); cv.width=cv.height=2; const x=cv.getContext('2d'), one=()=>{ if(P!==p||E||!SQ.length) return false; const n=SPR.size; while(SQ.length&&SPR.size===n){ const [k,num,face,st,f,si]=SQ.shift(); drawPlayer(x,k,num,-900,-900,face,st,f,1,0,si); } return SPR.size>n; }, go=()=>{ if(P!==p||E||!SQ.length) return; const t0=performance.now(); while(SQ.length&&performance.now()-t0<5){ const [k,num,face,st,f,si]=SQ.shift(); drawPlayer(x,k,num,-900,-900,face,st,f,1,0,si); } TM=setTimeout(go,34); }; if(typeof PACE!=='undefined'&&PACE.on) PACE.walk=one; else TM=setTimeout(go,500); return true; }   /* (12-27) through the gate, behind the matchup card */
const POSE=['hips','fold','stand','hips','fold'];
/* the band: down both sides of the way out when they run between its lines, wider apart for the others. [who, x, yards from the goal line, face, a stride later] */
function band(T,p){ const B=T.band.slice(0,5); if(p.club.way==='lines'){ const at=[7,2.7,-1.6,-5.9], l=[0,2,1,3], r=[3,4,0,2]; return [...at.map((y,i)=>[B[l[i]],-3.75,y,'downRight',i]),...at.map((y,i)=>[B[r[i]],3.75,y,'downLeft',i])].filter(b=>b[0]); }
  return B.slice(0,4).map((o,i)=>[o,(i&1?1:-1)*(6.5+(i>>1)*.4),i>>1?-4.4:-.6,'down',0]); }

/* ═══ ON AND OFF ═══ film(): the camera and the smoke, for v6-story.js to run. on(): the people start with it */
function film(p){ const G0=GAME.S.goal, HZ=1/15, N=Math.ceil(p.len/HZ)+6, fr=[], few=p.z===1, w0=few?25.5:27, w1=p.names&&p.away?22.6:21.5; for(let k=0;k<N;k++){ const t=k*HZ, e=sm((t-p.lead)/(few?2.2:2.6)), f={r:Math.round(t*1000),t:Math.round(t*1000),v:Math.round((w0-(w0-w1)*e)*100),c:[0,Math.round((G0-3.5-6.5*e)*10)],q:[]}; if(!k) f.s={phase:'done',ball:{},carrier:null,catcher:null,picker:null,QB:null,RB:null,runCall:false,thrown:false,caught:false,togo:999,slow:0,pops:[],flashT:null}; fr.push(f); }
  return {m:{fc:0,bf:0,n:0,dd:{}},fr,ev:SHOW.smoke(p.club,v=>G0+v,p.lead,few),res:''}; }
function on(p){ const C=PP(); if(!C||!p) return false; clearTimeout(TM); const g=GAME.S.goal, T=SIDEL.people(0); if(!T||!T.cheer) return false; E=Object.assign({p,g,T,f:bearers(p.h,p.c),b:SIDEL.beat(),B:band(T,p),man:p.star?best(p,p.star.sk):null,cr:null,step:0},cast(p,g)); const im=logo(p.h.logo); if(p.club.way==='paper'&&ready_(im)) E.cr=C.crest(im,24); if(p.z===1) SHOW.saw(p.h.id); if(!p.lead) cue(0); else if(typeof SND!=='undefined'&&SND.enter) SND.enter(true,p.h.name,p.lead); return true; }   /* in the dark: the host's drums, and the place drawing its breath */
const off=()=>{ E=null; clearTimeout(TM); };
/* what is heard, and what the stands do, as it gets there: 0 they come, 1 the paper goes, 2 the visitors come on, 3 the shadows */
function cue(i){ const p=E.p, S=typeof SND!=='undefined'?SND:null, them=p.v==='o'?(typeof ME!=='undefined'&&ME.name):p.h.k==='o'&&typeof CPU!=='undefined'&&CPU.name; if(i===0){ if(typeof CROWD!=='undefined'&&CROWD.react) CROWD.react(0,p.len-p.lead+1); SHOW.sound(p.club.snd); if(S){ if(S.enter) S.enter(true,p.h.name); else { S.cheer(1); S.song(p.h.name,6); } } }
  else if(i===1) SHOW.sound('paper'); else if(i===2&&S){ if(S.enter) S.enter(false,them); else S.groan(.6); } else if(i===3) SHOW.sound('jet',.8); }

/* everybody at this moment, for the engine to draw: whoever is further up the field goes first */
function men(t0){ if(!E) return null; if(!E.f[0].crest) bearers(E.p.h,E.p.c); const p=E.p, t=t0-p.lead, dark=t<0; if(p.lead&&!dark&&!(E.step&1)){ E.step|=1; cue(0); } if(E.tear&&t>E.tear&&!(E.step&2)){ E.step|=2; cue(1); } if(p.away&&p.z===2&&t>p.run&&!(E.step&4)){ E.step|=4; cue(2); } const jt=p.names?p.away?.7:p.lg?5.5:3.5:0; if(p.jet&&t>jt&&!(E.step&8)){ E.step|=8; cue(3); }
  const C=PP(), g=E.g, L=[], {on:at,look,step}=STAGE.kit, now=performance.now()/1000, add=(o,q,u,x,y,face)=>L.push({x,y,state:'',xt:(ctx,X,Y,s)=>C.put(ctx,o,q,u,X,Y,face,s,0,false)});
  if(p.jet&&t>jt&&t<jt+.95) L.push({x:0,y:g+900,state:'',xt:(ctx,X,Y,s)=>{ const cv=ctx.canvas, d=(typeof devicePixelRatio==='number'&&devicePixelRatio)||1; SHOW.jets(ctx,cv.clientWidth||cv.width/d,cv.clientHeight||cv.height/d,s,(t-jt)/.95); }});
  /* the host's men in their helmets */
  if(!dark) E.L.forEach(m=>{ if(t<m.t0) return; const q=at(m.T,t), there=q.v<.7&&t>m.arr, a=there?['celebrate',0]:step(q,false), u=now*1.9+m.i*.05, lift=there?Math.abs(Math.sin(u*Math.PI))*11:0; if(there) a[1]=Math.floor(u*2)%2; const f=there?'down':q.y>g+4?'down':look(q.a); m.at=q.y-g;
    L.push({x:q.x,y:q.y,state:'',xt:m.xt=(ctx,X,Y,s)=>{ m.X=X; m.Y=Y; m.s=s; if(GAME.ground&&GAME.ground.shade) GAME.ground.shade(X,Y,1,lift); drawPlayer(ctx,p.k,m.num,X,Y,f,a[0],a[1],s,lift,m.si); }}); });
  /* the cart with a cheerleader in it, and the two with the flags */
  { const u=Math.max(0,t+(p.lead?0:.06)), q=at(E.M,u), mv=q.v>.8, ld=p.club.lead, mx=E.man&&t<1?-1.7:q.x, ride=(x,y,f)=>L.push({x,y,state:'',xt:(ctx,X,Y,s)=>f(ctx,X,Y-(mv&&Math.floor(now*9)%2?s:0),s)});
    if(ld==='cart') ride(mx,q.y+.02,(x,X,Y,s)=>SHOW.cart(x,X,Y,s,p.c,1)); if(ld==='cart'&&!dark) ride(mx,q.y,(x,X,Y,s)=>C.put(x,E.T.cheer[5],'cheer',now,X,Y-6*s,'down',s,0,false)); if(ld==='cart') ride(mx,q.y-.02,(x,X,Y,s)=>SHOW.cart(x,X,Y,s,p.c));
    E.f.forEach((o,i)=>{ const r=at(E.F[i],u), run=!dark&&r.v>.8; if(ld==='bikes'){ const m=riders(p)[i]; ride(r.x,r.y,(x,X,Y,s)=>{ SHOW.bike(x,X,Y,s,p.c,now+i*.4); C.put(x,m,'sit',now+i*.6,X,Y-17*s,'down',s,0,false); SHOW.bike(x,X,Y,s,p.c); }); return; } add(o,run?'runFlag':'pole',now+i*.27,r.x,r.y,'down'); }); }
  if(E.man) add(E.man,t<-.5?'stand':'arms',t<-.5?now:t+.5,0,g+2.2,'down');   /* he stays where he is: they come past him on both sides */
  E.T.cheer.slice(0,4).forEach((o,i)=>add(o,dark?'ready':'cheer',dark?now:t+.5,(i&1?1:-1)*((p.club.way==='lines'?6.5:8.3)+(i>>1)*.4),g+(i>>1?3.6:7.4),'down'));
  E.B.forEach(([o,x,y,f])=>add(o,dark&&!/sticks|bass/.test(o.w.prop)?'hornRest':o.w.prop,now*E.b,x,g+y,f));
  if(E.tear&&t<E.tear+1.2&&!dark) L.push({x:0,y:g+5.2,state:'',xt:(ctx,X,Y,s)=>{ const w=(GAME._toS(4.1,g+5.2)[0]-X); SHOW.paper(ctx,X-w,X+w,Y,s,t-E.tear,p.club.paper||[p.c[0],p.c[1]===p.c[0]?'#FBFBF7':p.c[1]],E.cr); }});
  /* the visitors on the near side */
  E.G.forEach((m,i)=>{ const j=p.names&&p.away, up=j&&t>m.t0-.42&&t<m.t0; if(m.T&&t>m.t0){ const q=at(m.T,t); add(m.o,q.v>.6?'run':'stand',t+i*.13,q.x,q.y,look(q.a)==='upLeft'?'upLeft':'up'); } else add(m.o,up?'arms':POSE[i],up?t-m.t0+.62:now+i*.7,m.x,m.y,'up'); });
  return L; }

/* ═══ OVER THE FIELD ═══ what flies, the dark and the names */
function name(ctx,W,s,x,y,k){ ctx.save(); ctx.globalAlpha=k; const z=24; ctx.font='400 24px Silkscreen, Inter, sans-serif'; const w=Math.min(ctx.measureText(s).width,W-24); ctx.textAlign='center'; ctx.textBaseline='top'; x=cl(x,w/2+12,W-w/2-12); ctx.fillStyle='rgba(8,9,11,.78)'; ctx.fillRect(Math.round(x-w/2-8),Math.round(y-3),Math.round(w+16),z+6); ctx.fillStyle='#F6F8F3'; ctx.fillText(s,Math.round(x),Math.round(y),W-24); ctx.restore(); }
function over(ctx,W,Hh,toS,t0){ if(!E) return; const p=E.p, t=t0-p.lead, S=GAME.S; { const [ax]=toS(0,0), [bx]=toS(10,0), K=(bx-ax)/10; SHOW.fly(ctx,p.club,p.c,toS,K,K/12.5,E.g,t,W,Hh); }
  /* the dark, over everything but the phones in the stands: gone a fifth of a second after the lead is over */
  if(p.lead){ const k=t<0?1:1-Math.min(1,t/.2); if(k>0){ const [x,y]=toS(0,E.g+2.2), r=ctx.createRadialGradient(x,y-26,18,x,y-26,130); r.addColorStop(0,'rgba(4,6,14,'+(.1*k).toFixed(3)+')'); r.addColorStop(1,'rgba(4,6,14,'+(.8*k).toFixed(3)+')'); ctx.fillStyle=r; ctx.fillRect(0,0,W,Hh);
      if(p.star&&p.star.name){ ctx.save(); ctx.globalAlpha=k*cl((t0-.3)/.2,0,1); let z=32; ctx.font='400 32px Silkscreen, Inter, sans-serif'; if(ctx.measureText(p.star.name).width>W-32){ z=24; ctx.font='400 24px Silkscreen, Inter, sans-serif'; } ctx.textAlign='center'; ctx.textBaseline='top'; ctx.fillStyle='#F6F8F3'; ctx.fillText(p.star.name,Math.round(W/2),Math.round(y+16),W-24); ctx.restore(); } } }
  if(!p.names) return; const M=mine(); if(!p.away){ const i=Math.floor((t-NM0-(p.lg?.45:.6))/p.nd); if(i>=0&&i<5&&M[i]){ const [x,y]=toS(0,E.g+1.7); name(ctx,W,last(M[i]),x,y,1); if(p.lg) E.L.forEach(m=>{ if(m.xt&&m.at<1.8&&m.at>-3.6) m.xt(ctx,m.X,m.Y,m.s); }); } }   /* he runs over his name, never under it */ else E.G.forEach((m,i)=>{ const u=t-(m.t0-.42); if(u<0||u>=p.nd||!M[i]) return; const [x,y]=toS(m.x,m.y); name(ctx,W,last(M[i]),x,y+8,1); }); }
return {plan,prep,film,on,off,men,over,cols,name,last,ready:()=>!!PP(),get out(){ return !!E; },_e:()=>E};
})();
