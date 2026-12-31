/* ═══ FROM THE HOME TO THE FIELD (12-23) ═══
   The look and the moves of every screen before kickoff: the packs, the cards turning over, the wheel, the line-up, the
   matchup, the coin and the quick game's setup. The rules stay where they were (v6-match.js, v6-season.js, v6-pvp.js):
   which pack you get, who is in it and what happens next is decided there; this file only shows it. Everything here is
   PKS, its classes start dk- fpk fcd tks rl- lup fof cnt- qst, and nothing in it runs while a play does. */
const PKS=(()=>{
  const rm=()=>{ try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } };
  const snd=(k,...a)=>{ if(typeof SND!=='undefined') SND.fx(k,...a); };
  const E={out:'cubic-bezier(.16,.84,.3,1)',in:'cubic-bezier(.55,.05,.85,.35)',back:'cubic-bezier(.2,1.3,.4,1)',io:'cubic-bezier(.45,.05,.3,1)'};
  const dims=()=>{ const s=$('#stage'); return [s.clientWidth,s.clientHeight]; };
  const mid=r=>[r.left+r.width/2,r.top+r.height/2];
  const RANK={bronze:0,silver:1,gold:2,legend:3}, best=L=>L.filter(Boolean).map(p=>TIER(p)).sort((a,b)=>RANK[b]-RANK[a])[0]||'silver';

  /* ── THE PLACE ── one still picture under every draft screen, the stadium at night in your colour: it only slides
     (down to the grass for the line-up), it is never drawn again. Over it a veil that darkens toward the top, and one pool
     of light behind whatever is on show, in that thing's own colour. */
  let tintOf=null, tint='';
  function tinted(){ const k=typeof kitCols==='function'&&typeof pvpTid==='function'?kitCols(pvpTid()):null, id=(ME&&ME.name||'')+(k?k[0]:''); if(tintOf===id&&$('#dk canvas')) return; tintOf=id;
    /* a new canvas for a new colour: two paintings of the same one could finish in either order */
    const put=c=>{ tint=c||''; const h=$('#dk .dk-p'), cv=h&&h.firstChild; if(h&&tintOf===id&&!(cv&&cv.dataset.tint===tint)){ h.innerHTML=sceneImg('night',tint); paintArt(); } }; if(k) return put(k[0]); logoColors(ME).then(c=>put(c&&c[0])).catch(()=>put('')); }
  function place(mode,tier){ const h=$('#scr-draft'); let d=$('#dk'); if(!d){ d=document.createElement('div'); d.id='dk'; d.innerHTML='<div class="dk-p"></div><i class="dk-v"></i><i class="dk-l"></i>'; h.insertBefore(d,h.firstChild); }
    d.className='dk at-'+mode; $('#stage').className='stage pks in-'+mode; h.classList.toggle('bare',mode==='team'); light(tier); tinted(); }
  function light(tier,on){ const d=$('#dk'); if(!d) return; d.classList.remove('t-bronze','t-silver','t-gold','t-legend','hot'); if(tier) d.classList.add('t-'+tier); if(on) d.classList.add('hot'); }
  /* (a Legend keeps its burst, its longer glint, its light and the cheer; the screen itself never flashes: 12-10) */

  /* ── THE PACK ── 75 by 105 pixels, painted once for each tier: a dark panel of dots framed in the tier's colour, with a bar across
     it where it tears (12-24, Bryan of the crimped foil it had for a day: "a little too realistic", he liked it "more video game-ish").
     The season's pack is framed in grey: it says nothing about what is inside until it opens. RAMP: the light that comes out of one. */
  const INK={neutral:'#8B95A5',dyn:'#5BD6A6',legend:'#2F86EB',gold:'#F0CE26',silver:'#C9CED6',bronze:'#C08552'};
  const RAMP={neutral:['#0C0F14','#1A1F28','#2A313D','#3F4857','#5B6678','#828EA2','#B4BECD','#F1F5FA'],legend:['#050F20','#0A1D3E','#103063','#184A90','#2266C2','#3E8CF0','#86BDFF','#E6F2FF'],
    gold:['#1C1303','#392706','#61440A','#92690E','#C69616','#EEC825','#FBE67C','#FFFADF'],silver:['#12151A','#242931','#3B424D','#586170','#7C8697','#A5AFBE','#CFD7E1','#FCFDFF'],bronze:['#170C05','#301909','#512B14','#764320','#9E6134','#C48656','#E3B48B','#FBEBDB']};
  const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5], FW=75, FH=105, CUT=19, FO={}, FU={};
  function foil(t){ if(FO[t]) return FO[t]; const c=document.createElement('canvas'); c.width=FW; c.height=FH; const x=c.getContext('2d'), P=(X,Y,w,h,k)=>{ x.fillStyle=k; x.fillRect(X,Y,w,h); }, C=INK[t]||INK.neutral;
    P(0,0,FW,FH,'#15181D'); x.globalAlpha=.09; P(0,0,FW,FH,C); x.globalAlpha=t==='bronze'||t==='neutral'?.42:.5; for(let Y=5;Y<FH-3;Y+=4) for(let X=5;X<FW-3;X+=4) P(X,Y,1,1,C);
    x.globalAlpha=1; P(2,CUT-1,FW-4,2,C); P(0,0,FW,2,C); P(0,FH-2,FW,2,C); P(0,0,2,FH,C); P(FW-2,0,2,FH,C);
    [[0,0,1,1],[FW-1,0,-1,1],[0,FH-1,1,-1],[FW-1,FH-1,-1,-1]].forEach(([X,Y,dx,dy])=>{ for(let i=0;i<4;i++) for(let k=0;k<4;k++){ const q=i<2&&k<2; if(q) x.clearRect(X+i*dx,Y+k*dy,1,1); else if(i<4&&k<4&&(i<2||k<2)||i<4&&k<4) P(X+i*dx,Y+k*dy,1,1,C); } });
    return FO[t]=c; }
  const foilURL=t=>FU[t]||(FU[t]=foil(t).toDataURL());
  /* the light that comes out of a torn pack: beams fanning up from its mouth, white at the root, the tier's own colour above */
  function raysURL(t){ const K='rays:'+t; if(FU[K]) return FU[K]; const W=104, H=104, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'), im=x.createImageData(W,H), R=(RAMP[t]||RAMP.silver).map(hexRgb), r=seedRng(K), hot=t==='legend'?1:t==='gold'?.92:.74, B=[];
    for(let i=0;i<15;i++) B.push([(i-7)*.115+(r()-.5)*.09,.028+r()*.05,.4+r()*.6]);
    for(let Y=0;Y<H;Y++) for(let X=0;X<W;X++){ const dx=(X-51.5)/52, dy=(H-Y)/H, a=Math.atan2(dx,dy+.62), d=Math.hypot(dx,dy+.62)-.62; let v=.62*Math.max(0,1-d/.72); for(const [m,w,s] of B){ const q=Math.abs(a-m)/w; if(q<1) v+=s*Math.sqrt(1-q)*Math.max(0,1-d/(.62+.46*s))*.7; }
      v=Math.min(1,v*hot*Math.min(1,(1-Math.abs(dx))*3.2)); const q=Math.max(0,Math.min(5,Math.floor(v*5+BAY[(Y%4)*4+X%4]/16))), C=R[q>4?7:q>3?6:5], i=(Y*W+X)*4; im.data[i]=C[0]; im.data[i+1]=C[1]; im.data[i+2]=C[2]; im.data[i+3]=[0,46,96,150,206,255][q]; }
    x.putImageData(im,0,0); return FU[K]=c.toDataURL(); }
  /* the back of a card: a night panel with a lattice, framed in silver */
  function backURL(){ if(FU.back) return FU.back; const W=74, H=122, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'), P=(X,Y,w,h,k)=>{ x.fillStyle=k; x.fillRect(X,Y,w,h); };
    for(let Y=0;Y<H;Y++) for(let X=0;X<W;X++){ const a=(X+Y)%12, b=(X-Y+240)%12, s=(X*.8+Y*.55)%74; P(X,Y,1,1,a===0&&b===0?'#7886A0':a===6&&b===6?'#39445A':a===0||b===0?'#2C3547':s<9?'#1D2431':'#161B25'); }
    P(0,0,W,2,'#C3CCDA'); P(0,H-2,W,2,'#8390A6'); P(0,0,2,H,'#C3CCDA'); P(W-2,0,2,H,'#8390A6'); P(2,2,W-4,1,'#0B0D11'); P(2,H-3,W-4,1,'#0B0D11'); P(2,2,1,H-4,'#0B0D11'); P(W-3,2,1,H-4,'#0B0D11');
    P(5,5,W-10,1,'#5B6678'); P(5,H-6,W-10,1,'#5B6678'); P(5,5,1,H-10,'#5B6678'); P(W-6,5,1,H-10,'#5B6678'); [[5,5],[W-8,5],[5,H-8],[W-8,H-8]].forEach(([X,Y])=>P(X,Y,3,3,'#B4BECD'));
    return FU.back=c.toDataURL(); }
  /* (12-24) the first pack of a season tears open without a hitch: its foil, its light and the backs are drawn one at a time while the leagues are looked at */
  const warm=()=>[()=>foilURL('neutral'),()=>raysURL('legend'),backURL].forEach((f,i)=>setTimeout(()=>{ try{ f(); }catch(e){} },300+i*140));
  /* the small pack on the wheel and in the bank */
  const small=t=>`<div class="pk t-${t}" style="background-image:url(${foilURL(t)})"><b>GFL</b><span>${t}</span></div>`;

  /* ── A CARD THAT TURNS ── its back (your crest, the spot he plays), his card on the other side, and edges between the two so
     it has a thickness as it goes round. Face down until it gets the class "up". */
  const backHTML=lab=>`<div class="fcd-b" style="background-image:url(${backURL()})"><b>GFL</b><i class="fpk-c">${crest(ME)}</i><span>${lab||''}</span></div>`;
  /* a long name gets smaller letters instead of three dots */
  const names=el=>el.querySelectorAll('.cd .nc-nm b').forEach(b=>{ let z=13; while(z>8.5&&b.scrollWidth>b.clientWidth) b.style.fontSize=(z-=.5)+'px'; if(z<13) b.style.fontSize=(z-.3)+'px'; });
  const flipHTML=(p,lab,up)=>`<div class="fcd t-${TIER(p)}${PURP(p)}${up?' up':''}"><div class="fcd-in">${backHTML(lab)}<i class="fcd-e"></i><i class="fcd-e r"></i><div class="fcd-f">${cardHTML(p)}</div></div></div>`;
  /* his numbers: at once, or the overall rolling over and the bars filling */
  function numbers(c,now){ const r=c.querySelector('.rt'), go=()=>{ r.textContent=r.dataset.r; }; c.classList.toggle('still',!!now); r.classList.add('flip'); if(now) go(); else setTimeout(go,200);
    c.querySelectorAll('.at .hi-w').forEach(x=>x.className='hi'); c.querySelectorAll('.at em').forEach(e=>e.textContent=e.dataset.v); c.querySelectorAll('.at b').forEach(b=>b.style.width=((+b.dataset.v-50)/49*100)+'%'); }
  const N={bronze:22,silver:30,gold:54,legend:90};
  function turnUp(f,p,done){ const inn=f.querySelector('.fcd-in'), c=f.querySelector('.cd'), t=TIER(p), D=rm()?1:t==='legend'?760:t==='gold'?620:500, gen=DR.gen; f.classList.add('up');
    if(!rm()) inn.animate([{transform:'rotateY(180deg) scale(1)'},{transform:'rotateY(92deg) scale(1.1)',offset:.48},{transform:'rotateY(0deg) scale(1)'}],{duration:D,easing:'cubic-bezier(.4,.05,.2,1)'});
    setTimeout(()=>{ if(gen===DR.gen) snd('flip',t); },D*.3);
    setTimeout(()=>{ if(gen!==DR.gen||!f.isConnected) return; light(t,true); PFX.burst(f,t,N[t],{sp:t==='legend'?380:t==='gold'?300:210,up:90,life:t==='legend'?1.5:1,tw:0});
      if(t==='gold'){ c.classList.add('glint'); } if(t==='legend'){ c.classList.add('glint','two'); if(typeof SND!=='undefined'&&SND.cheer) SND.cheer(.7); }
      setTimeout(()=>{ if(f.isConnected) numbers(c); },t==='legend'?260:120); if(done) done(t); },D*.62); }
  /* ── A LEGEND SHOWS HIMSELF FIRST (12-30, BEATS) ── face down his year lands on the back, .4 s later his club's crest under it, .4 s later he turns. beats(f: his card, p: he, turn: what turns him)
     gives back what turns him at once, for a tap; null when he turns straight away, as before: any other card, less motion, the switch off */
  const BEATS=true, beatsOn=()=>window.LAB&&LAB.BEATS!=null?!!LAB.BEATS:BEATS, clubURL=p=>p.tm?`https://a.espncdn.com/i/teamlogos/nfl/500/${p.tm.toLowerCase()}.png`:'', club=p=>p.pos==='D/ST'?nflImg(p.n,''):p.tm?`<img src="${clubURL(p)}" alt="">`:'';
  const hasBeats=p=>beatsOn()&&!rm()&&TIER(p)==='legend'&&!!p.season, clubs=L=>L.forEach(p=>{ if(hasBeats(p)&&clubURL(p)) new Image().src=clubURL(p); });
  function beats(f,p,turn){ if(!hasBeats(p)) return null; const gen=DR.gen, b=f.querySelector('.fcd-b'), W=[]; let off=false; const live=()=>!off&&gen===DR.gen&&f.isConnected, end=q=>{ if(off) return; const ok=live(); off=true; W.forEach(clearTimeout); if(ok) turn(q); };
    const land=(c,h)=>{ b.insertAdjacentHTML('beforeend',`<i class="${c}">${h}</i>`); b.lastChild.animate([{transform:'scale(1.3)'},{transform:'none'}],{duration:140,easing:'ease-in'}); snd('tick',.5); };
    f.classList.add('bts'); land('bt-y',p.season); W.push(setTimeout(()=>{ if(live()&&club(p)) land('bt-c',club(p)); },400),setTimeout(()=>end(),800)); return end; }
  /* a card goes to its spot in the bar over the stage */
  function toSlot(f,i,cb){ const cell=$('#slots').children[i], land=()=>{ f.remove(); slotsHTML(); const e=$('#slots').children[i]; if(e){ e.classList.add('hit'); } snd('tick',1); if(cb) cb(); }; if(!cell||rm()) return land();
    const [ax,ay]=mid(f.getBoundingClientRect()), b=cell.getBoundingClientRect(), [bx,by]=mid(b), w=f.getBoundingClientRect().width, dx=bx-ax, dy=by-ay, gen=DR.gen; f.style.zIndex=40; f.style.transition='none'; snd('whoosh',.1);
    f.animate([{transform:'none',opacity:1},{transform:`translate(${dx*.45}px,${dy*.62}px) scale(.55)`,opacity:1,offset:.6},{transform:`translate(${dx}px,${dy}px) scale(${(b.width/w*.7).toFixed(3)})`,opacity:.25}],{duration:330,easing:E.io,fill:'forwards'}).onfinish=()=>{ if(gen===DR.gen) land(); }; }

  /* ── OPENING A PACK ── o: {t: its foil, lab: the word on it, glow: the best card inside, backs: the spots on the cards,
     title, z: how big the cards end up, from: where it flies in from, then}. It leans to the finger, tears along the top the
     way you swipe (a tap tears it by itself), the light comes out in the colour of the best card, the cards rise one behind
     the other and the wrapper drops away: about a second and a half, and a tap while it runs goes to the end. */
  let from=null;
  function open(o){ const gen=DR.gen, [W,H]=dims(), dp=window.devicePixelRatio||1, u=Math.max(2,Math.floor(Math.min(W*.61/FW,(H-104)/FH)*dp)/dp), w=FW*u, h=FH*u, n=o.backs.length;
    place('pack',o.t==='neutral'?null:o.t);
    $('#stage').innerHTML=`<span class="q">${o.title}</span><div class="fpk-w"><div class="fpk t-${o.glow}" id="fpk" role="button" tabindex="0" aria-label="Open the pack" style="--u:${u}px;--ink:${INK[o.t]||INK.neutral}"><i class="fpk-l" style="background-image:url(${raysURL(o.glow)})"></i><div class="fpk-n">${o.backs.map((b,i)=>`<div class="fcd" style="--z:${(w*.8/148).toFixed(3)};z-index:${n-i}"><div class="fcd-in">${backHTML(b)}</div></div>`).join('')}</div>
      <div class="fpk-b"><canvas class="fpk-bc"></canvas><canvas class="fpk-ec"></canvas><b>GFL</b><span>${o.lab}</span></div><canvas class="fpk-s"></canvas><canvas class="fpk-s"></canvas></div></div><span class="tag">Tap to open</span>`;
    const P=$('#fpk'), wrap=P.parentNode, [A,B]=P.querySelectorAll('.fpk-s'), bc=P.querySelector('.fpk-bc'), ec=P.querySelector('.fpk-ec'), body=P.querySelector('.fpk-b'), glow=P.querySelector('.fpk-l'), C=[...P.querySelectorAll('.fpk-n .fcd')], tag=$('#stage .tag');
    /* the tear is a little different every time */
    const jag=[]; let j=1; for(let X=0;X<FW;X++){ if(Math.random()<.42) j=Math.max(-1,Math.min(3,j+(Math.random()<.5?-1:1))); jag.push(CUT+j); }
    const F=foil(o.t), paper=(RAMP[o.t]||RAMP.neutral)[7]; [A,B,bc,ec].forEach(c=>{ c.width=FW; c.height=FH; }); [A,B].forEach(c=>{ const x=c.getContext('2d'); jag.forEach((y,X)=>x.drawImage(F,X,0,1,y,X,0,1,y)); });
    { const x=bc.getContext('2d'), e=ec.getContext('2d'); jag.forEach((y,X)=>{ x.drawImage(F,X,y,1,FH-y,X,y,1,FH-y); e.fillStyle=paper; e.fillRect(X,y,1,1); if(X&&jag[X-1]>y) e.fillRect(X,y,1,jag[X-1]-y); }); }
    let st=0, t=0, dir=1, x0=0, raf=0; const Q=[], live=()=>gen===DR.gen&&P.isConnected;
    const tear=k=>{ t=k; const tip=k*w, off=w-tip, a=dir>0?`inset(-40px ${off}px 0 0)`:`inset(-40px 0 0 ${off}px)`, b=dir>0?`inset(0 0 0 ${tip}px)`:`inset(0 ${tip}px 0 0)`, ox=dir>0?tip:off; A.style.clipPath=ec.style.clipPath=a; B.style.clipPath=b;
      A.style.transformOrigin=`${ox}px ${CUT*u}px`; A.style.transform=`rotate(${dir*(5+24*k)*Math.min(1,k*6)}deg)`; glow.style.transformOrigin=dir>0?'0 100%':'100% 100%'; glow.style.transform=`scale(${k},${.35+.4*k})`; glow.style.opacity=Math.min(1,k*3); };
    const lean=e=>{ if(rm()||st>1) return; const r=wrap.getBoundingClientRect(), kx=(e.clientX-r.left)/r.width-.5, ky=(e.clientY-r.top)/r.height-.5; P.style.transform=`perspective(900px) rotateY(${(kx*20).toFixed(1)}deg) rotateX(${(-ky*16).toFixed(1)}deg)`; };
    const end=()=>{ if(st===3||!live()) return; st=3; cancelAnimationFrame(raf); Q.forEach(a=>{ try{ a.cancel(); }catch(e){} }); o.then(); };
    const run=()=>{ if(st>1||!live()) return; st=2; P.classList.add('go'); P.style.transform=''; if(tag) tag.style.visibility='hidden'; $('#stage .q').style.visibility='hidden'; snd('rip',o.glow); if(rm()) return end();
      const t0=performance.now(), k0=t, D=Math.max(90,300*(1-k0)); const step=now=>{ if(!live()||st!==2) return; const q=Math.min(1,(now-t0)/D); tear(k0+(1-k0)*(q*q*(3-2*q))); if(q<1) raf=requestAnimationFrame(step); else burst(); }; raf=requestAnimationFrame(step); };
    const an=(el,k,opt)=>{ const a=el.animate(k,Object.assign({fill:'both'},opt)); Q.push(a); return a; };
    const burst=()=>{ B.style.visibility='hidden'; light(o.glow,true); const big=o.glow==='legend'||o.glow==='gold';
      an(A,[{transform:A.style.transform,opacity:1},{transform:`translate(${dir*w*.42}px,${-h*.34}px) rotate(${dir*74}deg)`,opacity:0}],{duration:460,easing:E.out});
      an(glow,[{transform:'scale(1,.75)',opacity:1},{transform:`scale(1.12,${big?1.7:1.15})`,opacity:1,offset:.35},{transform:'scale(1.3,1.1)',opacity:0}],{duration:big?1050:760,easing:'ease-out'});
      PFX.burst(A,o.glow,N[o.glow]+10,{sp:big?360:240,up:200,life:1.1,h:4,tw:0}); snd('whoosh',.2);
      /* up out of the top, one behind the other */
      const [,sy]=mid(wrap.getBoundingClientRect()), sr=$('#stage').getBoundingClientRect(), cy=sr.top+sr.height/2-sy, k=o.z/(w*.8/148);
      C.forEach((c,i)=>an(c,[{transform:'translateY(0)'},{transform:`translateY(${-h*(.44+.05*i)}px) rotate(${(i-(n-1)/2)*1.6}deg)`}],{duration:400,delay:40+(n-1-i)*55,easing:E.out}));
      an(body,[{transform:'none',opacity:1},{transform:`translateY(${h*.5}px) scale(.94)`,opacity:0}],{duration:360,delay:560,easing:E.in});
      setTimeout(()=>{ if(!live()||st!==2) return; C.forEach((c,i)=>an(c,[{transform:`translateY(${-h*(.44+.05*i)}px) rotate(${(i-(n-1)/2)*1.6}deg)`},{transform:`translateY(${cy+DY+sit(i,244*o.z)[0]}px) scale(${(k*sit(i,1)[1]).toFixed(4)})`}],{duration:420,easing:E.io}));
        setTimeout(end,430); },640); };
    /* where it comes from: the pack you landed on, grown to full size */
    if(from&&!rm()){ const r=wrap.getBoundingClientRect(), [fx,fy]=mid(from), [cx,cy]=mid(r); wrap.animate([{transform:`translate(${fx-cx}px,${fy-cy}px) scale(${from.width/r.width})`},{transform:'none'}],{duration:460,easing:E.back}); } from=null;
    P.addEventListener('pointerdown',e=>{ if(st) return; st=1; x0=e.clientX; try{ P.setPointerCapture(e.pointerId); }catch(x){} P.classList.add('held'); lean(e); });
    P.addEventListener('pointermove',e=>{ lean(e); if(st!==1) return; const dx=e.clientX-x0; if(!t&&Math.abs(dx)<9) return; const r=wrap.getBoundingClientRect(); if(!t){ dir=dx>0?1:-1; snd('shake'); } const k=dir>0?(e.clientX-r.left)/r.width:(r.right-e.clientX)/r.width; tear(Math.max(t,Math.min(1,Math.max(.02,k)))); if(t>.9) run(); });
    const up=()=>{ if(st===1) run(); }; ['pointerup','pointercancel','lostpointercapture','touchend','touchcancel'].forEach(k=>P.addEventListener(k,up)); P.addEventListener('click',()=>{ if(st<2) run(); });   /* (12-24) however the phone says the finger is gone, it opens */
    let once=0; $('#stage').onpointerdown=e=>{ if(st===2&&++once) end(); }; tear(0); glow.style.opacity=0; }
  /* how the cards behind the top one sit: each a little higher and a little smaller */
  const DY=12, sit=(d,h)=>[-(7*d+.018*d*h),1-.036*d], rest=(d,h)=>{ const [y,s]=sit(d,h); return `translateY(${y.toFixed(1)}px) scale(${s})`; };

  /* ── TURNING THE SEASON'S FIVE ── one at a time off the top of the deck, the best one last. A tap turns a card; the next tap
     sends it to its spot and turns the one after. When the last has been seen, they take the field by themselves. */
  const deckZ=()=>{ const [W,H]=dims(); return Math.min(1.8,W*.72/148,(H-120)/244); };
  const order=L=>L.map((_,i)=>i).sort((a,b)=>RANK[TIER(L[a])]-RANK[TIER(L[b])]||L[a].r-L[b].r||a-b);
  /* at: the spot in the bar each card belongs to (a season's five are in their order) */
  function turn(o){ const L=o.cards, gen=DR.gen, n=L.length, ord=order(L), at=i=>o.at?o.at[i]:i;
    place('deck',null); const z=deckZ(), h=244*z; $('#stage').innerHTML=`<span class="q">Tap each card</span><div class="tks" style="--z:${z.toFixed(3)}">${ord.map(i=>flipHTML(L[i],SLOTS[at(i)])).join('')}</div>`;
    names($('#stage')); const C=[...$('#stage').querySelectorAll('.fcd')]; C.forEach((c,k)=>{ c.style.zIndex=n-k; c.style.transform=rest(k,h); }); clubs(L);
    let k=-1, lock=0, tm=0, over=false, wait=null; const ok=()=>gen===DR.gen;
    const flip=()=>{ k++; const f=C[k], i=ord[k], p=L[i], t=TIER(p), up=()=>{ wait=null; lock=performance.now()+(rm()?60:t==='legend'?900:430); DR.got[at(i)]=p; turnUp(f,p); if(k===n-1&&!(window.LAB&&+LAB.lastcard)) tm=setTimeout(end,t==='legend'?2900:2100); };   /* LAB.lastcard=1 (12-30, Bryan's call): the last one stays up until he taps it */
      o.each&&o.each(i,p); C.forEach((x,q)=>{ if(q>=k) x.style.transform=q===k?'none':rest(q-k,h); }); wait=beats(f,p,up); if(!wait) up(); };
    const end=()=>{ if(over||!ok()) return; over=true; clearTimeout(tm); toSlot(C[k],at(ord[k]),()=>{ setTimeout(()=>{ if(ok()) o.done(); },160); }); };
    const tap=()=>{ if(ok()&&wait) return wait(); if(!ok()||over||performance.now()<lock) return; if(k===n-1) return end(); if(k>=0) toSlot(C[k],at(ord[k])); light(null); flip(); };
    $('#stage').onpointerdown=null; $('#stage .tks').addEventListener('click',tap); }

  /* ── THE WHEEL ── the belt on the wheel's old curve and its five seconds, with a clapper over it that every pack knocks, then
     the last pull: the pack you landed on slides to the middle and locks with a bump, the rest go dark and the room takes its
     colour. o: {belt, at: the pack it stops on, n: how many go by, w: one pack and its gap, x0, off, secs, curve, tier, done} */
  function reel(o){ const gen=DR.gen, belt=o.belt, clap=$('.rl-p'), car=belt.parentNode, pk=belt.children[o.at], [x1,y1,x2,y2]=o.curve, bz=(q,a,b)=>3*(1-q)*(1-q)*q*a+3*(1-q)*q*q*b+q*q*q;
    const at=k=>{ let lo=0, hi=1; for(let i=0;i<22;i++){ const m=(lo+hi)/2; if(bz(m,x1,x2)<k) lo=m; else hi=m; } return bz((lo+hi)/2,y1,y2); }, go=x=>{ belt.style.transform=`translate3d(${x.toFixed(1)}px,0,0)`; }, far=o.n*o.w;
    const land=()=>{ if(gen!==DR.gen) return; go(o.x0-far); snd('land',o.tier); light(o.tier,true); car.classList.add('won','t-'+o.tier); pk.classList.add('win'); if(!rm()) pk.animate([{transform:'scale(1)'},{transform:'scale(1.2)',offset:.4},{transform:'scale(1.12)'}],{duration:320,easing:'ease-out',fill:'forwards'}); PFX.burst(pk,o.tier,N[o.tier],{sp:230,up:110,life:.9,tw:0});
      setTimeout(()=>{ if(gen!==DR.gen) return; from=pk.getBoundingClientRect(); o.done(); },rm()?250:620); };
    if(rm()) return land(); const t0=performance.now(); let last=0, kick=0;
    const step=now=>{ if(gen!==DR.gen||!belt.isConnected) return; const k=Math.min(1,(now-t0)/(o.secs*1000)), x=at(k)*(far+o.off), i=Math.floor((x+o.w/2)/o.w); go(o.x0-x); if(i!==last){ last=i; kick=1; } else kick*=.86; if(clap) clap.style.transform=`rotate(${(-32*kick).toFixed(1)}deg)`;
      if(k<1) return requestAnimationFrame(step); belt.animate([{transform:`translate3d(${o.x0-far-o.off}px,0,0)`},{transform:`translate3d(${o.x0-far+Math.sign(o.off)*3}px,0,0)`,offset:.72},{transform:`translate3d(${o.x0-far}px,0,0)`}],{duration:240,easing:'cubic-bezier(.4,0,.3,1)'}).onfinish=land; if(clap) clap.style.transform=''; };
    requestAnimationFrame(step); }

  /* ── ONE OF FOUR ── as big as the phone allows, dealt from the deck the pack left and turned over on the way */
  const fourZ=k=>{ const [W,H]=dims(); return Math.min(1.36,(W-34)/2/148,(H-(k||104))/2/244); };
  /* o (12-30, only Dynasty asks): the card at o.last is o.p, a Legend: the others turn first, then he shows himself (beats) and turns with a Legend's light and cheer; o.quiet: just turns, and o.then does the rest.
     Gives back {on(): he is still to turn, turn(quiet): now}, or null when all of them turn as they always did */
  function dealt(o){ names($('#stage')); let bt=null; if(o&&hasBeats(o.p)){ const f=$('#stage').querySelectorAll('.four .fcd')[o.last], gen=DR.gen; let go=null, up=false; clubs([o.p]);
      const turn=q=>{ if(up||gen!==DR.gen||!f.isConnected) return; up=true; clearTimeout(tm); f.style.zIndex=''; if(q||o.quiet){ f.classList.add('up'); f.querySelector('.fcd-in').animate([{transform:'rotateY(180deg)'},{transform:'none'}],{duration:o.quiet?560:360,easing:E.io}); } else turnUp(f,o.p); if(o.then) o.then(); };
      const tm=setTimeout(()=>{ if(!up&&gen===DR.gen&&f.isConnected) go=beats(f,o.p,turn); },$('#stage').querySelectorAll('.four .fcd').length<2?460:820); f.parentNode.addEventListener('click',e=>{ if(o.quiet&&!up) bt.turn(); }); bt={i:o.last,on:()=>!up,turn:q=>go?go(q):turn(q)}; }
     const F=[...$('#stage').querySelectorAll('.four .fcd')], s=$('#stage').getBoundingClientRect(), c=[s.left+s.width/2,s.top+s.height/2], gen=DR.gen; F.forEach((f,i)=>{ if(rm()) return f.classList.add('up'); const r=f.getBoundingClientRect(), [x,y]=mid(r), inn=f.querySelector('.fcd-in'), [oy,os]=sit(i,r.height);
      f.style.zIndex=9-i; f.animate([{transform:`translate(${c[0]-x}px,${c[1]-y+DY+oy}px) scale(${os})`},{transform:'none'}],{duration:380,delay:60+i*85,easing:E.out,fill:'backwards'}); if(bt&&bt.i===i) return; setTimeout(()=>{ if(gen!==DR.gen) return; f.classList.add('up'); snd('tick',.5); inn.animate([{transform:'rotateY(180deg)'},{transform:'none'}],{duration:360,easing:E.io}); f.style.zIndex=''; },170+i*85); }); return bt; }
  /* the one you took comes forward, the other three step back; all four still read */
  function took(i){ const F=[...$('#stage').querySelectorAll('.four .fcd')], c=F[i].querySelector('.cd'), t=[...F[i].classList].find(x=>/^t-/.test(x)).slice(2); F.forEach((f,k)=>f.classList.add(k===i?'mine':'rest')); light(t,true); c.classList.add('glint'); if(t==='legend'){ c.classList.add('two'); if(typeof SND!=='undefined'&&SND.cheer) SND.cheer(.6); } PFX.burst(F[i],t,N[t],{sp:280,up:100,life:1,tw:0}); }

  /* ── YOUR LINE-UP ── the cards themselves on the grass, where they line up: receivers wide, the tight end inside, the quarterback
     behind them with the back beside him, the defense at the other hand. Your two numbers over it. Tap a card for the full
     size (the team wheel). */
  /* where each stands (across, from the middle, in card widths) and how near he is: the line at the back, the quarterback in front */
  function lineup(got,btn){ const L=got.slice(0,6), five=L.slice(0,5).filter(Boolean), off=five.length?Math.round(five.reduce((a,p)=>a+p.r,0)/five.length):0, d=L[5];
    const cells=[...$('#slots').children].map(c=>c.getBoundingClientRect()); place('team',null); const [W,H]=dims(), LW=Math.min(W,470), A=H-150, z1=Math.min(.94,(LW-28)/3/148), zq=Math.max(.6,Math.min(d?(LW-28)/148/3.16*1.16:1.12,(A-244*z1-16)/244)), zs=d?zq/1.16:Math.min(zq*.9,1), h1=244*z1, hq=244*zq, free=Math.max(0,A-h1-hq), gap=Math.min(44,10+free*.4), y1=72+(free-gap)*.45, y2=y1+h1+gap, m=W/2, e=LW/2-8-74*zs, pw=148*(zq+zs)+10;
    /* across from the middle, down, how near he is: the line at the back, the quarterback in front of it */
    const AT=[d?[0,y2,zq]:[pw/2-74*zq,y2,zq],d?[-e,y2+hq-244*zs-12,zs]:[-pw/2+74*zs,y2+hq-244*zs-8,zs],[-LW/2+8+74*z1,y1+8,z1],[LW/2-8-74*z1,y1+8,z1],[0,y1-6,z1],[e,y2+hq-244*zs-12,zs]];
    $('#stage').innerHTML=`<div class="lup-h"><div class="hv-c">${crest(ME)}</div><b>${esc(ME.name)}</b><div class="lup-n t-${TIER(off)}"><em>${off}</em><span>Offense</span></div>${d?`<div class="lup-n t-${TIER(d)}"><em>${d.r}</em><span>Defense</span></div>`:''}</div>
      ${L.map((p,i)=>{ if(!p) return ''; const [x,y,z]=AT[i]; return `<div class="lup-c${i?'':' qb'}" role="button" data-k="${i}" style="--z:${z.toFixed(3)};left:${(m+x-74*z).toFixed(1)}px;top:${y.toFixed(1)}px">${cardHTML(p)}</div>`; }).join('')}<button class="btn w" id="kick">${btn}</button>`;
    names($('#stage')); const C=[...$('#stage').querySelectorAll('.lup-c')]; C.forEach((c,q)=>{ numbers(c.querySelector('.cd'),true); const i=+c.dataset.k; c.onclick=()=>look(got,i); const b=cells[i]; if(rm()||!b||!b.width) return; const r=c.getBoundingClientRect(), [ax,ay]=mid(r), [bx,by]=mid(b);
      c.animate([{transform:`translate(${bx-ax}px,${by-ay}px) scale(${b.width/r.width*.8})`,opacity:0},{opacity:1,offset:.25},{transform:'none',opacity:1}],{duration:520,delay:60+q*75,easing:E.back,fill:'backwards'}); setTimeout(()=>snd('tick',.6),380+q*75); }); }
  function look(got,k){ let el=$('#lup-w'); if(!el){ el=document.createElement('div'); el.id='lup-w'; $('#scr-draft').appendChild(el); } const L=got.slice(0,6).filter(Boolean), at=L.indexOf(got[k]);
    el.className='subs show tms tmw'; el.innerHTML=`<div class="sb-bx"><div class="sb-h"><div class="tw-h">${crest(ME)}<div><b>${esc(ME.name)}</b></div></div><button class="lv" id="lup-x" aria-label="Close">✕</button></div>${wheelHTML(got.slice(0,5),got[5],false)}</div>`;
    const close=()=>{ el.className='subs tms tmw'; el.innerHTML=''; }; $('#lup-x').onclick=close; el.onclick=e=>{ if(e.target===el) close(); }; const T=el.querySelector('.whl-t'), c=T&&T.children[at]; if(c){ T.style.scrollBehavior='auto'; T.scrollLeft=c.offsetLeft+c.offsetWidth/2-T.clientWidth/2; } names(el); wheelOn(el); }

  /* ── THE MATCHUP ── both crests over the stadium you are about to play in, in its light and its weather; under it the six
     pairs as bars growing out from the middle, the better man of each pair in his tier's colour and the widest gap of the six
     drawn biggest. */
  const artOf=H=>H.event?'playoff':H.snow?'snow':H.time||'day';
  function faceHTML(o){ const H=o.home||{}, tc=p=>isPurp(p)?PURPC:TIERC[TIER(p)]||TIERC.silver, wd=r=>Math.round(clamp(((r||60)-58)/41,.05,1)*100), hk=H.k==='d'?'d':'o', K=typeof KIT!=='undefined'&&KIT[hk], hue=(K&&K.jersey&&K.jersey[1])||'';
    const R=o.labs.map((l,i)=>({l,a:o.A[i],b:o.B[i],d:o.A[i]&&o.B[i]?(o.A[i].r||0)-(o.B[i].r||0):0})), top=Math.max(...R.map(r=>Math.abs(r.d))), big=top>0?R.findIndex(r=>Math.abs(r.d)===top):-1;
    const nm=p=>p?`<b>${esc(p.pos==='D/ST'||isBackup(p)?p.n:lastN(p.n))}</b>${p.season&&!isBackup(p)?`<small>${p.season}</small>`:''}`:'', side=(t,L,i)=>`<button class="fof-t" data-i="${i}" aria-label="See ${esc(t&&t.name||'the team')}"><div class="hv-c">${crest(t)}</div><b>${esc(t&&t.name||'')}</b><span><em class="t-${TIER(o.avg(L))}">OFF ${o.avg(L)}</em>${L[5]?`<em class="t-${TIER(L[5].r,1)}">DEF ${L[5].r}</em>`:''}</span></button>`;
    return `<div class="fof"><div class="fof-p">${sceneImg(artOf(H),hue,H.rain,H.snow&&artOf(H)!=='snow')}<i></i></div><button class="lv fof-x" id="tms-x" aria-label="Close">✕</button>
      <div class="fof-h">${side(o.me,o.A,0)}<i>${H.k==='d'&&!o.neutral?'AT':'VS'}</i>${side(o.them,o.B,1)}</div>
      <div class="fof-l">${R.map((r,i)=>`<div class="fof-r${i===big?' big':''}"><em class="${r.d>=0?'w':''}" style="--k:${tc(r.a)}">${r.a?r.a.r||'':''}</em><div><div class="fof-n"><span>${nm(r.a)}</span><i>${r.l}</i><span>${nm(r.b)}</span></div><div class="fof-b"><s class="${r.d>=0?'w':''}" style="--k:${tc(r.a)};width:${r.a?wd(r.a.r):0}%"></s><s class="${r.d<=0?'w':''}" style="--k:${tc(r.b)};width:${r.b?wd(r.b.r):0}%"></s></div></div><em class="${r.d<=0?'w':''}" style="--k:${tc(r.b)}">${r.b?r.b.r||'':''}</em></div>`).join('')}</div>${o.out||''}${o.go?`<button class="btn w" id="tms-go">Kick off</button>`:''}</div>`; }
  function faceOn(el){ paintArt(); el.querySelectorAll('.fof-n span').forEach(s=>{ const b=s.querySelector('b'), y=s.querySelector('small'), over=()=>b.scrollWidth>b.clientWidth; if(!b) return; let z=parseFloat(getComputedStyle(b).fontSize); while(z>14&&over()) b.style.fontSize=--z+'px'; if(y&&over()) y.remove(); while(z>10.5&&over()) b.style.fontSize=(z-=.5)+'px'; }); if(rm()) return; el.querySelectorAll('.fof-r').forEach((r,i)=>r.querySelectorAll('s').forEach(s=>s.animate([{transform:'scaleX(0)'},{transform:'none'}],{duration:520,delay:120+i*55,easing:E.out,fill:'backwards'}))); const T=el.querySelectorAll('.fof-t'); T.forEach((t,i)=>t.animate([{transform:`translateX(${i?44:-44}px)`,opacity:0},{transform:'none',opacity:1}],{duration:420,easing:E.out})); }

  /* ── THE COIN ── forty pixels across, struck once per face, thick enough to see its edge as it turns; it lies on the grass of the
     stadium the game is played in */
  const CF={};
  function coinURL(k){ if(CF[k]) return CF[k]; const Z=44, c=document.createElement('canvas'); c.width=c.height=Z; const x=c.getContext('2d'), P=['#5E3D05','#8A5E0C','#B98316','#DDAA22','#F3CD3A','#FCE57C','#FFF7CF'], m=(Z-1)/2, D={H:['1100011','1100011','1100011','1111111','1111111','1100011','1100011','1100011','1100011'],T:['1111111','1111111','0011100','0011100','0011100','0011100','0011100','0011100','0011100']}[k];
    for(let Y=0;Y<Z;Y++) for(let X=0;X<Z;X++){ const dx=X-m, dy=Y-m, r=Math.hypot(dx,dy); if(r>21.8) continue; const lit=(-dx-dy)/31; let v; if(r>18.6){ const a=Math.atan2(dy,dx)*22/Math.PI; v=3+lit*2.4+((Math.floor(a)&1)?.7:-.7); } else if(r>17.2) v=.6-lit*1.2; else v=3.35+lit*1.5+((BAY[(Y%4)*4+X%4]/16)-.5)*.8+(Math.abs(dx+dy+7)<3?.9:0); x.fillStyle=P[Math.max(0,Math.min(6,Math.round(v)))]; x.fillRect(X,Y,1,1); }
    const px=m-10+.5, py=m-13+.5, s=3; [[1,1,'#FFF3BC'],[0,0,'#6B4607']].forEach(([ox,oy,col])=>{ x.fillStyle=col; D.forEach((row,j)=>[...row].forEach((q,i)=>{ if(q==='1') x.fillRect(Math.round(px+i*s)+ox,Math.round(py+j*s)+oy,s,s); })); }); return CF[k]=c.toDataURL(); }
  const coinHTML=face=>`<div class="pv-coin cnt-c" style="transform:rotateX(${face==='tails'?180:0}deg)">${[-3,-2,-1,0,1,2,3].map(z=>`<u style="transform:translateZ(${z}px)"></u>`).join('')}<i class="h" style="background-image:url(${coinURL('H')})"></i><i class="t" style="background-image:url(${coinURL('T')})"></i></div>`;
  const groundHTML=g=>`<div class="cnt-p">${sceneImg(g.wx==='snow'?'snow':g.time||'day','',g.wx==='rain',false)}<i></i></div>`;

  /* ── THE QUICK GAME'S SETUP ── the stadium as you will find it, and each choice as a small picture of itself */
  function setup(tm,wq,pick){ place('setup',null); const T=[['day','Day'],['dusk','Dusk'],['night','Night']], X=[['clear','Clear'],['rain','Rain'],['snow','Snow']], art=(t,w)=>sceneImg(w==='snow'?'snow':t,tint,w==='rain',false);
    const tile=(id,k,l,on,t,w)=>`<button type="button" class="${on?'on':''}" data-k="${k}">${art(t,w)}<span>${l}</span></button>`;
    const draw=()=>{ $('#stage').innerHTML=`<div class="qst"><div class="qst-p">${art(tm,wq)}<i></i><div class="hv-c">${crest(ME)}</div></div><span class="qs-l">Time</span><div class="qst-r" id="qs-time">${T.map(([k,l])=>tile('t',k,l,k===tm,k,'clear')).join('')}</div><span class="qs-l">Weather</span><div class="qst-r" id="qs-wx">${X.map(([k,l])=>tile('w',k,l,k===wq,tm,k)).join('')}</div></div><button class="btn w" id="kick">Kick off</button>`; paintArt();
      $('#qs-time').querySelectorAll('button').forEach(b=>b.onclick=()=>{ tm=b.dataset.k; draw(); }); $('#qs-wx').querySelectorAll('button').forEach(b=>b.onclick=()=>{ wq=b.dataset.k; draw(); }); $('#kick').onclick=()=>pick(tm,wq); }; draw(); }

  return { place, light, small, warm, open, order, turn, reel, flipHTML, names, numbers, toSlot, fourZ, deckZ, dealt, took, lineup, look, faceHTML, faceOn, coinHTML, groundHTML, setup, best, foilURL, rm, from:r=>{ from=r; } };
})();
