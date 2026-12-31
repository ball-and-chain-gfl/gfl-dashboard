/* ═══ THE DRAFT ═══
   Six slots. Spin a carousel of packs, open the one it lands on, take one of four players of that tier. The overalls
   stay hidden until you take one; then all four turn over, so you see what you passed on. */
const SLOTS=['QB','RB','WR','WR','TE','D/ST'], ODDS=[['legend',25],['gold',25],['silver',25],['bronze',25]];
const roll=(pos,rnd)=>{ let r=(rnd||Math.random)()*100; for(const [t,p] of ODDS){ if((r-=p)<0) return t; } return 'bronze'; };
const DR={i:0,got:[]};
const packHTML=t=>PKS.small(t);   /* (12-23) the foil pack, v6-screens.js */
function four(pos,tier){
  const pvp=typeof pvpActive==='function'&&pvpActive();
  const used=new Set([...DR.got,...((!pvp&&typeof LG!=='undefined'&&LG&&LG.teams[0].bench)||[])].map(g=>g&&g.id));
  if(pos==='D/ST'){ const R=(typeof packRnd==='function'&&packRnd(pos,'four'))||Math.random; return DEFS.filter(d=>TIER(d.r,1)===tier).map(d=>[R(),d]).sort((a,b)=>a[0]-b[0]).slice(0,4).map(([,d])=>({id:'d'+d.id+'-'+d.season,n:d.n,pos:'D/ST',season:d.season,r:d.r,a:d.a})); }
  /* NO GABE DAVIS IN A TOURNAMENT (user 12-22: "gabe davis shouldnt be an option to get in tournament mode"): a team
     built to join one never sees him in a pack. The Gabe game still deals him, it doesn't come through here. */
  const noGabe=typeof PVP_BUILD!=='undefined'&&!!PVP_BUILD&&!!PVP_BUILD.rules&&!!PVP_BUILD.rules.tour;
  return POOL.filter(p=>p.pos===pos&&TIER(p)===tier&&!used.has(p.id)&&!(noGabe&&isPurp(p))).sort(()=>Math.random()-.5).slice(0,4);
}
/* ═══ THE SPARKS ═══ A layer over the draft for particles: square pixels and twinkling crosses in the tier's colours,
   thrown out from a pack or a card, falling under gravity and fading. It only runs while something is in the air. */
const FXC={bronze:['#C08552','#e2b48a','#8a5a33'],silver:['#C9CED6','#ffffff','#8a9099'],gold:['#F0CE26','#fff4c2','#d9a514','#ffffff'],legend:['#2F86EB','#8cc2ff','#ffffff','#F0CE26','#4C9EFF']};
const PFX=(()=>{ let cv=null, x=null, P=[], raf=0, last=0, W=0, H=0;
  function host(){ const h=document.getElementById('scr-draft'); if(!cv||!h.contains(cv)){ cv=document.createElement('canvas'); cv.className='pfx'; h.appendChild(cv); x=cv.getContext('2d'); }
    const r=h.getBoundingClientRect(), d=Math.min(2,devicePixelRatio||1); if(W!==r.width||H!==r.height){ W=r.width; H=r.height; cv.width=Math.round(W*d); cv.height=Math.round(H*d); x.setTransform(d,0,0,d,0,0); } return r; }
  function at(el){ const h=host(), b=el.getBoundingClientRect(); return [b.left-h.left+b.width/2,b.top-h.top+b.height/2,b.width,b.height]; }
  function add(cx,cy,n,tier,o){ const cols=FXC[tier]||FXC.silver; for(let i=0;i<n;i++){ const a=o.dir!=null?o.dir+(Math.random()-.5)*(o.spread||1):Math.random()*Math.PI*2, sp=(o.sp||240)*(.25+Math.random()*.9);
      P.push({x:cx+(Math.random()-.5)*(o.w||0),y:cy+(Math.random()-.5)*(o.h||0),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-(o.up||80),g:o.g??460,life:(o.life||1.1)*(.55+Math.random()*.9),age:0,
        s:Math.random()<.25?3:2,col:cols[Math.floor(Math.random()*cols.length)],tw:Math.random()<(o.tw??.3)}); }
    if(!raf){ last=performance.now(); raf=requestAnimationFrame(step); } }
  function step(now){ const dt=Math.min(.04,(now-last)/1000); last=now; x.clearRect(0,0,W,H);
    for(const p of P){ p.age+=dt; p.vy+=p.g*dt; p.vx*=1-dt*.9; p.x+=p.vx*dt; p.y+=p.vy*dt; const a=Math.max(0,1-p.age/p.life); if(!a) continue;
      x.globalAlpha=a; x.fillStyle=p.col; const px=Math.round(p.x), py=Math.round(p.y), s=p.s;
      if(p.tw){ const k=(Math.sin(p.age*24)>0)?s:s-1; x.fillRect(px-k*2,py,k*4+1,1+(k>2?1:0)); x.fillRect(px,py-k*2,1+(k>2?1:0),k*4+1); } else x.fillRect(px,py,s*2,s*2); }
    x.globalAlpha=1; P=P.filter(p=>p.age<p.life);
    if(P.length) raf=requestAnimationFrame(step); else { raf=0; x.clearRect(0,0,W,H); } }
  return { burst(el,tier,n,o){ const [cx,cy,w,h]=at(el); add(cx,cy,n,tier,Object.assign({w:w*.6,h:h*.4},o||{})); },
    rain(el,tier,n){ const [cx,cy,w,h]=at(el); add(cx,cy,n,tier,{w:w*1.1,h:h*1.1,sp:40,up:40,g:-30,life:1.3,tw:.8}); } }; })();
function slotsHTML(){ const db=$('#dbar'); if(db){ db.innerHTML=`<span>${typeof draftWhere==='function'?draftWhere():'Packs'}</span><button class="lv" id="dleave">Leave</button>`; $('#dleave').onclick=()=>{ if(typeof leaveDraft==='function') leaveDraft(); }; }
  $('#slots').innerHTML=SLOTS.map((s,i)=>{ const g=DR.got[i]; return `<div class="${i===DR.i&&!g?'now':''}${g?' done t-'+TIER(g)+PURP(g):''}">${s}<b>${g?g.r:'–'}</b></div>`; }).join(''); }
const SPD_I=p=>p&&SPI[p.pos]!=null?SPI[p.pos]:p&&p.pos==='QB'?2:null, SPD_L=p=>p&&p.pos==='QB'?'Legs':'Spd';
const SKILLS=p=>ATTR[p.pos].map((l,i)=>[l,i]).filter(([,i])=>i!==SPD_I(p));
/* (12-10) THE NEW CARD, in the game's own pieces (the look the ratings page settled): notched corners in his tier colour,
   the pack cards' pixel dots, the overall in the pixel font over his position, his season top right, his kind of player
   bottom left, then his name and his four in a two-by-two with segmented bars, his best one lit (Speed, and a tight end's
   Blocking, stand apart and are never lit). The reveal is the old one: the overall flips from ?? and the four fill in. */
const CARD_SH={Arm:'ARM',Accuracy:'ACC',Legs:'LEGS',Escape:'ESC',Speed:'SPD',Elusiveness:'ELU',Power:'POW',Receiving:'REC',Hands:'HND','Route running':'RTE',Contested:'CON','After catch':'YAC',Blocking:'BLK','Pass rush':'RUSH',Coverage:'COV','Run stop':'STOP','Ball hawk':'HAWK'};
const CARD_FIX={QB:[],RB:[0],WR:[0],TE:[0,2],'D/ST':[]};
/* (user 12-11: a Burner had his Hands lit) each tag is one of his four (build-ratings: TAGS in ATTR order), so the lit rating
   is the one his tag names; a card without a tag lights his best as before */
const TAG_AT={Cannon:0,Surgeon:1,'Dual Threat':2,'Escape Artist':3,'Home-Run Hitter':0,'Ankle Breaker':1,'Wrecking Ball':2,'Swiss Army Knife':3,Burner:0,'Route Artist':1,Velcro:2,'Jump Ball King':3,'Sixth Lineman':0,'Safety Blanket':1,'Seam Ripper':2,'Vertical Threat':3,'Tow Truck':3};
const litOf=(p,a,fx)=>{ if(p&&p.tag&&TAG_AT[p.tag]!=null) return TAG_AT[p.tag]; const free=[0,1,2,3].filter(k=>!fx.includes(k)&&a[k]!=null); if(!free.length) return -1; const best=Math.max(...free.map(k=>a[k])); return free.find(k=>a[k]===best); };
const cardTag=t=>window.TAG_ICONS&&TAG_ICONS[t]?`<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TAG_ICONS[t]}</svg>`:'';
function cardHTML(p){ const t=TIER(p), d=p.pos==='D/ST', L=ATTR[p.pos]||[], a=p.a||[], fx=CARD_FIX[p.pos]||[], lit=litOf(p,a,fx);
  return `<div class="cd nc2 t-${t}${PURP(p)}"><div class="nc-art"><div class="nc-dots"></div>${d?`<div class="nc-lg">${nflImg(p.n,'')}</div>`:`<img class="nc-ph" src="${SHOT(p.id)}" alt="">`}
    <div class="nc-ovr"><b class="rt" data-r="${p.r}">??</b><span>${p.pos}</span></div><div class="nc-tier">${p.season}</div>${p.tag?`<div class="nc-tag">${cardTag(p.tag)}<b>${esc(p.tag)}</b></div>`:''}</div>
    <div class="nc-nm"><b>${esc(p.n)}</b></div>
    <div class="at nc-g">${L.map((l,k)=>{ const v=a[k]!=null?a[k]:70; return `<div${k===lit?' class="hi-w"':''}><span>${CARD_SH[l]||String(l).slice(0,4).toUpperCase()}</span><em data-v="${v}">–</em><i><b data-v="${v}"></b></i></div>`; }).join('')}</div></div>`; }
function stageSpin(){
  slotsHTML(); if(DR.i>=SLOTS.length) return stageRoster();
  if(typeof PVP_BANK!=='undefined'&&PVP_BANK&&DR.i<5&&!(typeof RESPIN!=='undefined'&&RESPIN)&&PVP_BANK.packs.some(p=>p.at<0)) return stageBank();
  const pos=SLOTS[DR.i], draw=rnd=>typeof weekRoll==='function'?weekRoll(pos,rnd):roll(pos,rnd), land=(typeof PVP_FORCE!=='undefined'&&PVP_FORCE&&PVP_FORCE[DR.i])||draw(typeof packRnd==='function'?packRnd(pos,'tier'):null), N=64, AT=58, GO=56, W=133, tiers=[];
  for(let i=0;i<N;i++) tiers.push(i===AT?land:draw());
  const rsp=typeof RESPIN!=='undefined'&&RESPIN; PKS.place('reel',null);
  $('#stage').innerHTML=`<span class="q">${rsp?'Add a player':typeof LG!=='undefined'&&LG&&!QUICK&&!SETUP&&!(typeof PVP_BUILD!=='undefined'&&PVP_BUILD)?'':(DR.i+1)+' of 6'}</span><span class="big">${pos==='D/ST'?(typeof dLabel==='function'?dLabel():'Defense'):pos}</span>${pos==='D/ST'&&typeof dNote==='function'&&dNote()?`<span class="dnote">${dNote()}</span>`:''}
    <div class="carousel"><div class="belt" id="belt">${tiers.map(t=>packHTML(t)).join('')}</div><div class="fl"></div><div class="fr"></div><i class="rl-p"></i></div>
    <button class="btn w" id="spin" style="width:220px">Spin</button>`;
  const belt=$('#belt'), mid=$('#stage .carousel').clientWidth/2, snd=(k,...a)=>typeof SND!=='undefined'&&SND[k](...a), x0=mid-60.5-(AT-GO)*W; belt.style.transform=`translate3d(${x0}px,0,0)`;
  $('#spin').addEventListener('click',()=>{ const b=$('#spin'); if(b.disabled) return; b.disabled=true; b.style.visibility='hidden'; if(typeof packDealt==='function') packDealt(pos,land); snd('spin',GO,5.2,[.06,.72,.1,1]);
    PKS.reel({belt,at:AT,n:GO,w:W,x0,off:(Math.random()<.5?-1:1)*(18+Math.random()*26),secs:5.2,curve:[.06,.72,.1,1],tier:land,done:()=>stageOpen(pos,land)}); });
}
/* THE BANK (head to head and tournaments, user 12-18): no spin at the five offensive spots. The whole bank is laid out,
   the packs already spent dimmed under the spot they went to, and he taps one still in it; it opens as any pack does */
function stageBank(){ const pos=SLOTS[DR.i], B=PVP_BANK, gen=DR.gen; let busy=false; PKS.place('bank',null);
  $('#stage').innerHTML=`<span class="q">${DR.i+1} of 6</span><span class="big">${pos}</span><span class="tag">Pick a pack from your bank</span>
    <div class="pvb">${B.packs.map((p,k)=>`<button type="button" data-k="${k}"${p.at>=0?' disabled':''}>${packHTML(p.t)}<em>${p.at>=0?SLOTS[p.at]:''}</em></button>`).join('')}</div>`;
  document.querySelectorAll('#stage .pvb button:not([disabled])').forEach(b=>b.addEventListener('click',()=>{ if(busy) return; busy=true; const p=B.packs[+b.dataset.k]; p.at=DR.i;
    if(typeof SND!=='undefined') SND.fx('land',p.t); b.classList.add('on'); PFX.burst(b,p.t,p.t==='legend'?40:p.t==='gold'?30:18,{sp:160,up:80,life:.8,tw:0}); PKS.light(p.t,true); setTimeout(()=>{ if(gen!==DR.gen) return; PKS.from(b.querySelector('.pk').getBoundingClientRect()); stageOpen(pos,p.t); },380); })); }
function stageOpen(pos,tier){ const opts=(typeof packKept==='function'&&packKept(pos))||four(pos,tier), lab=pos==='D/ST'?(typeof dLabel==='function'?dLabel():'Defense'):pos;   /* the four are dealt now, shown face up when the pack is empty */
  PKS.open({t:tier,lab:tier,glow:tier,title:lab+' · '+tier+' pack',backs:opts.map(()=>pos),z:PKS.fourZ(),then:()=>stageChoose(pos,tier,opts)}); }
function stageChoose(pos,tier,opts){ PKS.place('four',tier);
  const rsp=typeof RESPIN!=='undefined'&&RESPIN;
  $('#stage').innerHTML=`<span class="q">Pick one</span><div class="four" style="--z:${PKS.fourZ().toFixed(3)}">${opts.map(p=>PKS.flipHTML(p,pos)).join('')}</div><div class="fcd-a"><button class="btn w" id="next" style="width:220px;visibility:hidden"></button>${rsp?`<button class="btn" id="keep" style="width:220px">Take none</button>`:''}</div>`; PKS.dealt();
  if(rsp) $('#keep').addEventListener('click',()=>respinDone(true));
  const cs=[...document.querySelectorAll('#stage .cd')];
  cs.forEach((c,i)=>c.closest('.fcd').addEventListener('click',()=>{ if(DR.got[DR.i]) return; DR.got[DR.i]=opts[i]; if(typeof packTaken==='function') packTaken(pos,opts[i]); if(typeof SND!=='undefined') SND.fx('flip',TIER(opts[i])); PKS.took(i);
    /* (user 12-11) his best is lit only when his numbers show: before the pick it would give the card away */
    cs.forEach((o,j)=>{ o.classList.add(j===i?'picked':'dim'); const r=o.querySelector('.rt'); setTimeout(()=>{ r.classList.add('flip'); setTimeout(()=>r.textContent=r.dataset.r,200); o.querySelectorAll('.at .hi-w').forEach(x=>x.className='hi');
      o.querySelectorAll('.at em, .spd em').forEach(e=>e.textContent=e.dataset.v); o.querySelectorAll('.at b').forEach(b=>b.style.width=((+b.dataset.v-50)/49*100)+'%'); },j===i?0:260); });
    slotsHTML(); if(rsp){ $('#keep').style.display='none'; $('#next').textContent='Add to your team'; $('#next').style.visibility='visible'; return; } $('#next').textContent=DR.i<5?'Next: '+(SLOTS[DR.i+1]==='D/ST'?(typeof dLabel==='function'?dLabel():'Defense'):SLOTS[DR.i+1]):'Your roster'; $('#next').style.visibility='visible'; }));
  $('#next').addEventListener('click',()=>{ if(rsp) return respinDone(false); DR.i++; stageSpin(); });
}
/* (12-24) A PLAYER PICK, in a season: three men face up, his numbers on every one, two over one. The tap is the pick (v6-season.js,
   pickTap): saved there and then. With a full bench the six come up beside him (v6-hub.js, room). Come back to it and it is the
   same three, the one you tapped still tapped. A tap counts once they have landed: the one that opened the page may be a double */
function stagePick(){ const o=offerOf(); if(!o) return hub('next'); DR.i=7; const gen=DR.gen=(DR.gen||0)+1, was=o.t; let ready=false; if(LG.dstRound!==LG.cur) DR.got[5]=null; screen('draft'); PKS.place('four',null); slotsHTML();
  $('#stage').innerHTML=`<span class="q">Pick one</span><div class="four three" style="--z:${PKS.fourZ().toFixed(3)}">${o.c.map(p=>PKS.flipHTML(p,p.pos)).join('')}</div><div class="fcd-a"><button class="btn w" id="next" style="width:220px;visibility:hidden"></button></div>`;
  const F=[...document.querySelectorAll('#stage .fcd')], on=()=>{ if(gen!==DR.gen) return; const b=$('#next'); b.textContent=HX.wayOn(); b.style.visibility='visible'; }, room=()=>{ if(gen===DR.gen) HX.room(j=>{ if(j===-1){ PKS.light(null); F.forEach(f=>{ f.classList.remove('mine'); f.classList.add('rest'); }); } on(); }); };
  const dim=k=>F.forEach((f,j)=>f.querySelector('.cd').classList.add(j===k?'picked':'dim'));
  F.forEach(f=>PKS.numbers(f.querySelector('.cd'),true)); $('#next').addEventListener('click',()=>{ DR.i=6; HX.go(); });
  if(was!=null){ PKS.names($('#stage')); F.forEach((f,k)=>f.classList.add('up',k===was?'mine':'rest')); dim(was); PKS.light(TIER(o.c[was]),true); pickEnd(); return offerOf()===o?room():on(); }   /* somebody was let go since: his place is there */
  PKS.dealt(); setTimeout(()=>ready=true,620);
  F.forEach((f,k)=>f.addEventListener('click',()=>{ if(!ready||gen!==DR.gen||o.t!=null) return; if(offerOf()!==o) return hub('next'); pickTap(k); if(typeof SND!=='undefined') SND.fx('flip',TIER(o.c[k])); PKS.took(k); dim(k); if(offerOf()===o) setTimeout(room,PKS.rm()?300:900); else on(); })); }
/* (12-23) the roster is the line-up: the cards themselves on the grass. A head-to-head pack comes here with its defense still to
   spin, so the button goes there first */
function stageRoster(){ const more=typeof PVP_BUILD!=='undefined'&&PVP_BUILD&&!DR.got[5];
  PKS.lineup(DR.got,more?'Next: Defense':typeof draftLabel==='function'?draftLabel():'Kick off');
  GAME.roster(DR.got);
  $('#kick').addEventListener('click',()=>{ if(more){ DR.i=5; return stageSpin(); } if(typeof afterDraft==='function') return afterDraft(); screen('game'); MATCH.start(); });
}

/* ═══ THE GRASS UNDER A DRIVE WITHOUT PLAYERS ═══ (12-29) Skip ahead, a simmed drive and a drive no film fits ran over flat green with tags on it. This is the game's own field for them: its greens as they
   are now (time of day, weather, quarter: GAME.grass), a line every five yards, a short mark for every yard down both hashes, the field's own numbers turned to the sidelines, the crest at midfield, an end zone in each
   team's colour with its crest, and what is behind it. Painted once at half the screen's pixels and kept until the quarter, the weather or the size changes; a picture of the drive only lays it down.
   Never painted in the frame of a tap: while you stand at the line it is made through the gate (ahead, v6-pace.js), and what is still missing when their drive starts is made in the frames after that, a piece at a time;
   until then the two greens and their lines are there. Looks only: where a play starts and ends, its pace and its dice stay makeSim's. */
const SIMGRASS=true;
function simTurf(E){ const R=Math.round, TOP=125, BOT=-14, HASH=6.67, IM=new Map(), want={T:'',Z:['','']}, have={T:null,Z:[null,null]}; let soonOn=false, ask=0, G=null;
  const u=()=>E.K/2, canvas=(w,h)=>{ const c=document.createElement('canvas'); c.width=Math.max(1,w); c.height=Math.max(1,h); return c; }, team=i=>i?CPU:ME;
  /* a team's crest, once it has come: small, in pixels, with a dark edge, as on the flags */
  const pic=s=>{ if(!s) return null; let im=IM.get(s); if(!im){ IM.set(s,im=new Image()); im.crossOrigin='anonymous'; im.onload=()=>{ mark(); soon(); }; im.src=s; } return im.complete&&im.naturalWidth?im:null; }, logo=i=>pic((team(i)||{}).logo),   /* (a club's logo, in Dynasty, comes from another address: asked for in the way that lets it be read into pixels) */
    small=(im,n)=>im&&typeof CAST!=='undefined'&&CAST.crest?CAST.crest(im,n):null;
  /* a team's colour on the grass is the one the field has for its house: the jersey, or in white the colour the rest of the uniform wears */
  const paint=i=>{ const k=((MATCH.M&&MATCH.M.kit)||[KIT.o,KIT.d])[i]; if(!k) return '#3f8fea'; const ok=c=>/^#[0-9a-f]{6}$/i.test(String(c||''))&&lumC(c)<=.62, at=p=>k[p]&&k[p][1]; return [at('jersey'),at('helmet'),at('pants'),at('sock'),k.num].find(ok)||at('jersey')||'#3f8fea'; };
  /* what it has to be now, and which pieces of it are not that yet */
  function mark(){ if(!E.W) return; const h=(GAME.S&&GAME.S.home)||{}, g=GAME.ground&&GAME.ground._s(), b=[R(E.W),R(E.H),g?g.LB:h.time,h.rain?1:0,h.snow?1:0,g?g.cov>=.5:1].join(); want.T=b+(pic(h.logo)?h.logo:''); want.Z=[0,1].map(i=>[b,paint(i),team(i)&&(team(i).logo||team(i).name),logo(i)?1:0].join()); }
  const missing=()=>['T',0,1].filter(p=>p==='T'?!have.T||have.T.k!==want.T:!have.Z[p]||have.Z[p].k!==want.Z[p]);
  const make=p=>{ if(p==='T'||!G) G=GAME.grass(); if(p==='T') have.T=turf(have.T&&have.T.c); else have.Z[p]=zone(p); };
  function soon(){ if(soonOn||!E.W||!missing().length) return; soonOn=true; requestAnimationFrame(()=>setTimeout(()=>{ soonOn=false; const m=missing(); if(!m.length) return; make(m[0]); E.again(); soon(); },0)); }
  function ahead(){ if(typeof PACE==='undefined'||!PACE.on||!E.W) return; mark(); if(ask) return; let n=0; const go=()=>{ ask=0; const m=missing(); if(!m.length||++n>3600) return; if(PACE.grab()) make(m[0]); ask=requestAnimationFrame(go); }; ask=requestAnimationFrame(go); }

  /* ── the pieces ── one of these pixels is two of the screen's */
  const ink=(a,P)=>'rgba(245,248,241,'+clamp(a+(P.w==='snow'?.16:P.w==='rain'?-.08:0),.08,1).toFixed(2)+')';
  /* the light of the quarter, laid over everything */
  const LIGHT={late:'rgba(255,180,84,.10)',dusk:'rgba(226,104,74,.13)',night:'rgba(6,10,34,.24)'}, light=(x,w,h)=>{ const c=LIGHT[G.ph]; if(c){ x.fillStyle=c; x.fillRect(0,0,w,h); } if(G.w==='rain'){ x.fillStyle='rgba(28,42,62,.16)'; x.fillRect(0,0,w,h); } };
  function turf(c0){ const k=u(), w=Math.ceil(E.W/2), y=yd=>R((TOP-yd)*k), h=y(BOT), c=c0&&c0.width===w&&c0.height===h?c0:canvas(w,h), x=c.getContext('2d'), P=G, cx=R(w/2), hu=(a,b)=>{ const v=Math.sin(a*12.9898+b*78.233)*43758.5453; return v-Math.floor(v); }, B=(a,b,l,t,s)=>{ x.fillStyle=s; x.fillRect(a,b,l,t); };
    /* the stand behind the far end line, its wall in the house colour, the grass in front of it, the white border */
    B(0,0,w,h,'#202327'); const hc=G.hc, wall=y(115.3), top=y(114), Q=[mixC(hc,'#000000',.1),mixC(hc,'#ffffff',.18),mixC(hc,'#000000',.4),'#8d939c','#4b525c'], SK=['#e6b48c','#8a5a3c','#c98d62'];
    for(let j=0,b=wall-2;b>-6;b-=6,j++) for(let i=0,a=(j%2)*-3;a<w;a+=6,i++){ const v=hu(i*3+1,j*7+2); if(v<.12) continue; B(a+1,b-4,4,4,Q[Math.floor(hu(i,j)*Q.length)]); B(a+2,b-6,2,2,SK[Math.floor(hu(j,i+9)*3)]); } B(0,0,w,wall,'rgba(14,16,19,.34)');
    B(0,wall,w,top-wall,mixC(hc,'#000000',.25)); B(0,wall,w,1,mixC(hc,'#ffffff',.18));
    for(let yd=-15;yd<115;yd+=5){ const a=y(Math.min(yd+5,114)), b=y(yd), e=yd<-10||yd>=110, even=!(((yd/5)%2+2)%2); if(b>a) B(0,a,w,b-a,e?(even?P.s1:P.s2):even?P.f2:P.f1); }
    B(0,top,w,Math.max(1,R(k*.5)),'rgba(0,0,0,.2)'); [y(110.6),y(-10)].forEach(a=>B(0,a,w,Math.max(2,R(k*.6)),'#E9ECE8'));
    /* wet or white patches, where weather is on it */
    { const wv=P.w; if(wv) for(let i=0;i<40;i++){ const a=hu(i,5)*120-10, l=R((1.8+hu(i,11)*3)*k), t=Math.max(3,R((.6+hu(i,17)*.8)*k)), px=R(hu(i,9)*w-l/2), py=y(a); x.fillStyle=wv==='rain'?mixC(P.f2,'#7896af',.17):mixC(P.f2,'#f0f4f6',.4); x.fillRect(px+2,py,l-5,1); x.fillRect(px,py+1,l-1,t-2); x.fillRect(px+3,py+t-1,l-4,1); } }
    { const m=small(pic(((GAME.S&&GAME.S.home)||{}).logo),Math.min(96,R(12.5*k))); if(m){ x.globalAlpha=P.w==='snow'?.34:.5; x.drawImage(m.cv,cx-R(m.w/2),y(50)-R(m.h/2)); x.globalAlpha=1; } }
    /* the lines, a mark for every yard down both hashes, the numbers with an arrow to the nearer goal line */
    const hx=R(HASH*k), tk=Math.max(3,R(k*.68)), nx=Math.min(R(13.65*k),cx-13), num=(sd,abs)=>{ const s=String(50-Math.abs(50-abs)), up=abs>50?1:abs<50?-1:0; x.save(); x.translate(cx+sd*nx,y(abs)); x.rotate(-sd*Math.PI/2); x.fillStyle=ink(.62,P); [-13,2].forEach((o,i)=>P.dg[+s[i]].split('/').forEach((r,j)=>{ for(let a=0;a<6;a++) if(r[a]==='#') x.fillRect(o+a*2,j*2-8,2,2); }));
      if(up){ const q=sd*up; for(let i=0;i<4;i++) x.fillRect(q>0?16+i:-16-i,i-4,1,8-2*i); } x.restore(); };
    for(let yd=0;yd<=100;yd++){ const a=y(yd); if(yd%100===0){ B(0,a-1,w,2,ink(.92,P)); continue; } if(yd%5===0){ B(0,a,w,1,ink(yd%10?.34:.55,P)); [-hx,hx].forEach(o=>B(cx+o,a-(tk>>1),1,tk,ink(.5,P))); } else [-hx,hx].forEach(o=>B(cx+o-(tk>>1),a,tk,1,ink(.42,P))); if(yd%10===0) [-1,1].forEach(sd=>num(sd,yd)); }
    /* the goalpost on the end line */
    { const by=y(111.4), bar=y(114.6), hw=R(3.08*k), up=y(121.4), Y='#F0CE26', D='#B8960F'; B(cx-2,y(112.6),5,by-y(112.6),mixC(hc,'#000000',.18)); B(cx-1,bar,2,by-bar-2,Y); B(cx+1,bar,1,by-bar-2,D); B(cx-hw-1,bar-1,hw*2+3,2,Y); B(cx-hw-1,bar+1,hw*2+3,1,D); [-1,1].forEach(sd=>{ B(cx+sd*hw-1,up,2,bar-up,Y); B(cx+sd*hw+1,up,1,bar-up,D); }); }
    light(x,w,h); return {c,k:want.T,K:E.K,W:E.W,H:E.H}; }
  /* an end zone: the team's colour, its crest 64 pixels high in the middle; a team without one has its letters there */
  function zone(i){ const k=u(), w=Math.ceil(E.W/2), h=R(10*k)-1, c=canvas(w,h), x=c.getContext('2d'), hc=paint(i), m=small(logo(i),30), cx=R(w/2), cy=R(h/2); x.fillStyle=mixC(hc,'#000000',.22); x.fillRect(0,0,w,h);
    x.fillStyle='rgba(255,255,255,.055)'; const s=R(k*2.6); for(let a=-h;a<w;a+=s*2) for(let j=0;j<h;j+=2) x.fillRect(a+h-j,j,s,2);
    if(m) x.drawImage(m.cv,cx-R(m.w/2),cy-R(m.h/2)); else { x.font='700 24px Silkscreen, Inter, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round'; x.lineWidth=3; x.strokeStyle=mixC(hc,'#000000',.55); x.fillStyle='#F6F8F3'; const t=ini((team(i)||{}).name||'?'); x.strokeText(t,cx,cy); x.fillText(t,cx,cy); }
    light(x,w,h); return {c,k:want.Z[i],K:E.K,W:E.W}; }

  /* ── laid down ── */
  const fits=q=>q&&q.K===E.K&&q.W===E.W, at=v=>R(v*E.DPR)/E.DPR;
  function field(x){ const W=E.W, H=E.H, K=E.K, T=have.T, Y=E.Y; if(!want.T||T&&!fits(T)) mark(); if(missing().length) soon();
    if(fits(T)){ const y0=at(Y(TOP)), s=Math.max(0,Math.floor(-y0/2)), n=Math.min(T.c.height-s,Math.ceil(H/2)+2); x.imageSmoothingEnabled=false; if(y0>0||y0+T.c.height*2<H){ x.fillStyle='#202327'; x.fillRect(0,0,W,H); } if(n>0) x.drawImage(T.c,0,s,T.c.width,n,0,y0+s*2,T.c.width*2,n*2); }
    else { const P=GAME.grass(); x.fillStyle=P.f1; x.fillRect(0,0,W,H); for(let yd=-10;yd<110;yd+=5){ const a=Y(yd+5), b=Y(yd); if(b<0||a>H) continue; if(!(((yd/5)%2+2)%2)){ x.fillStyle=P.f2; x.fillRect(0,a,W,b-a); } x.fillStyle='rgba(245,248,241,.4)'; x.fillRect(0,R(b)-1,W,2); } }
    /* the end they are going for belongs to the side that defends it, the one behind them is their own */
    [[100,E.mine()?1:0],[-10,E.mine()?0:1]].forEach(([a,i])=>{ const y1=Y(a+10), y0=Y(a); if(y0<0||y1>H) return; const Z=have.Z[i]; if(fits(Z)) x.drawImage(Z.c,0,0,Z.c.width,Z.c.height,0,at(y1)+(a>0?0:2),Z.c.width*2,Z.c.height*2); else { x.fillStyle=mixC(paint(i),'#000000',.22); x.fillRect(0,y1,W,y0-y1); } });
    x.imageSmoothingEnabled=true; }

  /* ── a play on it ── a solid block with notched corners from where it started to where it is, with its yards; the ball on its end. A touchdown keeps the colour of what it was, with a green edge once he is in */
  function slab(x,l,t,w,h,c,g){ const q=h<14?0:4; if(g){ l-=g; t-=g; w+=2*g; h+=2*g; } x.fillStyle=c; x.beginPath(); [[q,0],[w-q,0],[w-q,q],[w,q],[w,h-q],[w-q,h-q],[w-q,h],[q,h],[q,h-q],[0,h-q],[0,q],[q,q]].forEach(([a,b],i)=>i?x.lineTo(l+a,t+b):x.moveTo(l+a,t+b)); x.closePath(); x.fill(); }
  function block(x,p,grow,px,a,b,col){ const w=34, t=Math.min(a,b), h=Math.max(3,Math.abs(b-a)), td=p.kind==='td', up=b<=a, n=!E.over()&&/^(run|pass|loss|td|punt|safety)$/.test(p.kind)?R(Math.abs(p.to-p.from)*grow):0; if(p.kind==='safety') col=E.COL.loss; if(td) col=p.via==='pass'||p.call==='Touchdown pass'?E.COL.pass:E.COL.run;
    if(td&&grow>=1) slab(x,px-w/2,t,w,h,E.COL.td,3); else slab(x,px-w/2,t,w,h,'rgba(14,16,19,.55)',2); slab(x,px-w/2,t,w,h,col);
    if(n){ const lo=Math.max(6,up?b+20:a), hi=Math.min(E.H-6,up?a:b-20), s=(p.to<p.from?'\u2212':'')+n, big=hi-lo>=20; x.font='800 16px Inter, sans-serif'; x.textBaseline='middle'; if(big){ x.textAlign='center'; x.fillStyle='#0E1013'; x.fillText(s,px,(lo+hi)/2+1); } else { x.textAlign='left'; x.lineJoin='round'; x.lineWidth=3; x.strokeStyle='rgba(8,9,11,.75)'; x.fillStyle='#FDFEFC'; const ty=(a+b)/2+1; x.strokeText(s,px+w/2+8,ty); x.fillText(s,px+w/2+8,ty); } x.textAlign='left'; x.textBaseline='alphabetic'; } }
  return {mark,soon,ahead,field,block,_s:()=>({want,have,missing:missing()}),_make:make}; }

/* ═══ THEIR DRIVES ═══
   Simulated from their offense against your D/ST, drawn like one of the site's charts: a dotted bar per play in the
   lane between the hashes, a call-out, then the field slides on. */
function makeSim(){
  const cv=$('#sim'), ctx=cv.getContext('2d'); let W=0,H=0,K=0; const DPR=Math.min(2,devicePixelRatio||1);
  const VIEW=34; let st=null, cam=25, timer=null, done=null, fast=false, opt0={}, reel=false, back=false, dch=[];   /* (12-23) reel: this drive is shown with real players (v6-reel.js); dch: its plays so far, for the strip under the field */
  const myD=()=>(DR.got[5]&&DR.got[5].r)||82;
  function size(){ const r=cv.getBoundingClientRect(); if(!r.width) return; W=r.width; H=r.height; K=H/VIEW; cv.width=Math.round(W*DPR); cv.height=Math.round(H*DPR); ctx.setTransform(DPR,0,0,DPR,0,0); }
  const Y=yd=>H*.62-(yd-cam)*K;
  const COL={run:'#FF8E1C',pass:'#4C9EFF',loss:'#D9325E',to:'#D9325E',td:'#4ade80',fg:'#F0CE26',punt:'rgba(253,254,252,.55)',inc:'rgba(253,254,252,.55)'};
  /* (12-29) on the game's own grass (simTurf, above): shown is the picture that is up, for when a piece of it comes in */
  let shown=[null,0]; const GR=SIMGRASS&&typeof document.createElement==='function'?simTurf({get W(){ return W; },get H(){ return H; },get K(){ return K; },DPR,COL,Y,mine:()=>!!(st&&st.mine),over:()=>!!(st&&st.over),again:()=>{ if(!reel) frame(...shown); }}):null;
  function field(){ if(GR) return GR.field(ctx);
    ctx.fillStyle='#1F5A2E'; ctx.fillRect(0,0,W,H);
    for(let yd=-10;yd<110;yd+=5){ if(((yd/5)%2+2)%2) continue; const a=Y(yd+5), b=Y(yd); if(b<0||a>H) continue; ctx.fillStyle='#246335'; ctx.fillRect(0,Math.max(0,a),W,Math.min(H,b)-Math.max(0,a)); }
    ctx.font='500 10px JetBrains Mono'; ctx.textAlign='center';
    (st&&st.mine?[[100,'rgba(217,50,94,.6)','THEIR END ZONE'],[-10,'rgba(76,158,255,.45)','YOUR END ZONE']]:[[100,'rgba(217,50,94,.6)','YOUR END ZONE'],[-10,'rgba(253,254,252,.22)','THEIR END ZONE']]).forEach(([a,col,l])=>{ const y0=Y(a), y1=Y(a+10); if(y0<0||y1>H) return;
      ctx.fillStyle=dotFill(ctx,col,5,0,Y(0)); ctx.fillRect(0,y1,W,y0-y1); const tw=ctx.measureText(l).width, my=(y0+y1)/2;
      ctx.fillStyle='#171717'; ctx.fillRect(W/2-tw/2-9,my-10,tw+18,20); ctx.fillStyle='rgba(253,254,252,.75)'; ctx.fillText(l,W/2,my+3.5); });
    ctx.textAlign='left'; ctx.font='500 9.5px JetBrains Mono';
    for(let yd=0;yd<=100;yd+=5){ const y=Math.round(Y(yd)); if(y<-4||y>H+4) continue;
      ctx.fillStyle=yd%10?'rgba(253,254,252,.2)':'rgba(253,254,252,.55)'; ctx.fillRect(0,y-(yd%10?.5:1),W,yd%10?1:2);
      if(yd%10===0&&yd>0&&yd<100){ const lab=yd===50?'50':yd<50?'OWN '+yd:'OPP '+(100-yd), tw=ctx.measureText(lab).width;
        ctx.fillStyle='#171717'; ctx.fillRect(7,y-7,tw+10,14); ctx.fillStyle='rgba(253,254,252,.55)'; ctx.fillText(lab,12,y+3.5); } }
  }
  function bar(x,a,b,col,p,grow){ if(GR) return GR.block(ctx,p,grow,x,a,b,col); const w=30, top=Math.min(a,b), h=Math.max(3,Math.abs(b-a));
    ctx.fillStyle=dotFill(ctx,col,3,x-w/2,Y(0)); ctx.fillRect(x-w/2,top,w,h); ctx.fillStyle=col; ctx.fillRect(x-w/2,Math.round(b)-1,w,2.5); ctx.fillRect(x-w/2,Math.round(a),w,1); }
  function frame(p,grow){
    shown=[p,grow]; if(!W) return;
    /* (12-29) a touchdown takes the picture along to the end zone, and stays there: over the card it has its crest whole and the goal line, on the smallest phone too */
    if(GR&&st){ if(p&&p.kind==='td'){ st.td=p; cam=st.yd+(103-st.yd)*grow*(2-grow); } else if(!p&&st.over&&st.td){ p=st.td; grow=1; cam=103; } }
    field(); if(!st) return;
    const los=Y(st.yd); ctx.fillStyle='#4C9EFF'; ctx.fillRect(0,Math.round(los)-1,W,2);
    if(st.yd+st.togo<100){ ctx.fillStyle='#F0CE26'; ctx.fillRect(0,Math.round(Y(st.yd+st.togo))-1,W,2); }
    if(!p){ drawBall(ctx,W/2,los,0,3,-Math.PI/2,true); return; }
    const x=Math.round(p.x*W), a=Y(p.from), b=Y(p.from+(p.to-p.from)*grow);
    if(p.kind==='inc'){ bar(x,a,a-12*grow,COL.inc,p,grow); drawBall(ctx,x+22*grow,a-12-10*Math.sin(grow*Math.PI),0,3,-Math.PI/2+grow*3.2,true); return; }
    bar(x,a,b,COL[p.kind],p,grow); drawBall(ctx,x,b,0,3,-Math.PI/2,true);
  }
  /* (12-30, Bryan: "Allow 60 yard field goals") A KICK OF 56 TO 60 YARDS, by the odds of their others (fgOdds), and only when there is nothing better left to do: the last play of the half, or of a game that three points tie or win (a play of theirs takes 15 to 25 seconds);
     a fourth down late in such a game: behind (with time left they still go for it on fourth and three or less), or level with the clock nearly out; and in overtime. From 55 in they kick on a fourth down, as ever */
  function farKick(){ if(st.yd<57||st.yd>61) return false; const M=MATCH.M, c=M.clock, d4=st.down===4, by=(M.score[0]-M.score[1])*(st.mine?-1:1), three=by>=0&&by<=3;   /* by: how far they are behind */
    if(M.otS) return d4&&three; if(M.q===2) return c<=15;
    return M.q===4&&three&&(c<=15||d4&&(by?c<=150&&(st.togo>3||c<=40):c<=40)); }
  function play(){
    if(st.script){ const q=st.script.shift(); return q?Object.assign({x:.44+Math.random()*.12},q):{kind:'end'}; }
    /* HOW THEIR OFFENSE FARES AGAINST YOUR DEFENSE. The gap between the two counts, but only so much: a good defense wins most
       drives, not all of them, and a bad one still gets a stop. Each drive also has its own form (st.form), so some drives
       just click and some never get going, whoever is on the field. */
    if(st.form==null) st.form=gauss()*.45;
    const dd=st.mine?st.def:DR.got[5], adv=clamp((st.off-((dd&&dd.r)||82))/20,-1.5,1.5)*.5+st.form+(st.mine?0:.45),   /* the other side's offense is sharper: about 2.3 points a drive against an even defense (1.45 at 0, 1.9 at .25, 2.05 at .35; the user has asked three times for a little more) */ yd=st.yd, x=.44+Math.random()*.12, kick=()=>{ const dist=100-yd+17, good=Math.random()<fgOdds(dist); return {x,from:yd,to:yd,kind:'fg',good,call:good?'Field goal good':'No good',sub:dist+' yards'}; }, DA=i=>(dd&&dd.a)?.5+(clamp((dd.a[i]-55)/44,0,1)-.5)*.5:.5, theirs=st.mine?'Their ball':'Your ball';
    if(farKick()) return kick();
    if(st.down===4){ const MM=MATCH.M, QLEN=MM.qlen||420, trail=st.mine?0:Math.max(0,(MM.score[0]||0)-(MM.score[1]||0)), left=MM.q>4?0:(4-MM.q)*QLEN+Math.max(0,MM.clock), late=clamp(1-left/(4*QLEN),0,1);
      /* urgency: how many scores behind, weighted by how late it is (both have to be true for it to matter much) */
      const urg=clamp(trail/8,0,3)*late**1.5, desperate=trail>0&&left<150, fgUseless=trail>3&&left<240;
      if(yd>=62&&!fgUseless) return kick();
      const go=desperate||(st.togo<=2&&yd>=45&&Math.random()<.5)||Math.random()<clamp(urg*(st.togo<=3?1:st.togo<=7?.7:.4)*(yd>=40?1:.6),0,.95);
      if(go){ /* they go for it */ }
      else { const l=Math.round(40+gauss()*6); return {x,from:yd,to:Math.min(99,yd+l),kind:'punt',call:'Punt',sub:l+' yards'}; } }
    if(Math.random()<.56){
      if(Math.random()<(.065-adv*.02)*(.55+DA(0)*.9)){ const l=5+Math.floor(Math.random()*5); return {x,from:yd,to:yd-l,kind:'loss',call:'Sacked',sub:'Loss of '+l}; }
      if(Math.random()<(.028-adv*.01)*(.5+DA(3)*1.1)) return {x,from:yd,to:yd+Math.round(8+Math.random()*10),kind:'to',call:'Intercepted',sub:theirs};
      if(Math.random()<.33-adv*.05+(DA(1)-.5)*.1) return {x,from:yd,to:yd,kind:'inc',call:'Incomplete',sub:''};
      const y=Math.max(1,Math.round(8.3+adv*2.5-(DA(1)-.5)*3+gauss()*6+(Math.random()<.08?22:0))); return {x,from:yd,to:Math.min(100,yd+y),kind:'pass',call:'Pass, '+y,sub:''};
    }
    if(Math.random()<.012*(.5+DA(3))) return {x,from:yd,to:yd+Math.round(Math.random()*3),kind:'to',call:'Fumble',sub:theirs};
    const y=Math.round(4.4+adv*1.5-(DA(2)-.5)*2.5+gauss()*3.4+(Math.random()<.05?15:0)); return {x,from:yd,to:Math.min(100,yd+y),kind:y<0?'loss':'run',call:y<0?'Stuffed, '+y:'Run, '+y,sub:''};
  }
  function info(){ MATCH.ddThem(st); }
  const canReel=()=>!st.mine&&!st.script&&!fast&&!MATCH.M.simAll&&typeof REEL!=='undefined'&&REEL.ready();
  /* (12-23) "Sim the rest?" is answered before the next snap, and before the drive's own card can take its place under your thumb */
  const asked=f=>{ if(MATCH.M.pvp||!$('#ban').classList.contains('show')) return false; clearTimeout(timer); timer=setTimeout(f,120); return true; };
  function step(){ if(st.over||asked(step)) return; if(!st.script&&MATCH.stopped()) return finish({kind:'clock'}); if(back&&canReel()){ back=false; reel=true; REEL.open(); REEL.chart(dch); }
    /* (12-23) a hook for the big downs: SIM.ask(st,go), when there is one, may keep the snap waiting and return true; go(call) snaps it */
    if(reel&&!st.first&&api.ask&&api.ask(st,snap)) return; snap(); }
  function snap(call){ if(st.over) return; const p=st.first||play(call); st.first=null; if(p.kind==='end') return finish({kind:'clock'}); if(p.to>=100&&p.kind!=='to'&&p.kind!=='punt'&&p.kind!=='td'){ p.to=100; p.via=p.kind; p.kind='td'; p.call='Touchdown'; }
    if(p.s==null) p.s=p.kind==='inc'?5:Math.round(15+Math.random()*10); if(!st.script&&MATCH.simmed) MATCH.simmed(st,p);   /* and the seconds it takes are in the save with it */   /* (12-24) a season game: the play is decided, so it is in the save before anybody sees it */
    st.n++; p.dn=st.down; p.tg=st.togo; if(reel) return film(p,call); tick(p); if(GAME.ground) GAME.ground.told(st.mine,p);   /* (12-23) the grass is run over on their drives too */
    $('#call').innerHTML=`<div style="--cc:${COL[p.kind]}"><b>${p.call}</b>${p.sub?`<small>${p.sub}</small>`:''}</div>`;
    const t0=performance.now(), dur=fast?90:300; const grow=now=>{ if(st.over) return; const f=Math.min(1,(now-t0)/dur); frame(p,f); if(f<1) requestAnimationFrame(grow); else after(p); }; requestAnimationFrame(grow); }
  const tick=p=>MATCH[st.mine?'meTick':'cpuTick'](p.s!=null?p.s:p.kind==='inc'?5:Math.round(15+Math.random()*10),p);
  /* (12-23) the play just decided, shown with real players: the clock, the score and the down move as he goes down, then straight on */
  function film(p,call){ const s=st, whistle=()=>{ if(s.over) return; tick(p); dch.push(p); REEL.chart(dch); p.end=settle(p); if(!p.end) info(); }, next=()=>{ if(s.over) return; cam=st.yd; if(p.end) return finish(p.end); step(); };
    if(p.kind==='punt'||!REEL.show(p,st,whistle,next,call)){ whistle(); if(GAME.ground) GAME.ground.told(false,p); if(reel) timer=setTimeout(next,p.kind==='punt'?200:900); } }   /* a punt: straight to its card, you see it when you catch it */
  /* what a play leaves behind: the next down, or how the drive ends */
  function settle(p){
    let end=null; const g=p.to-p.from;
    if(p.kind==='td') end={kind:'td'}; else if(p.kind==='to') end={kind:'to',spot:p.to,call:p.call}; else if(p.kind==='punt') end={kind:'punt',spot:p.to,len:p.to-p.from};
    else if(p.kind==='fg') end={kind:p.good?'fg':'miss',spot:p.from,len:100-p.from+17};
    else if(p.kind==='safety') end={kind:'safety'};
    else { st.yd=p.to; if(g>=st.togo){ st.down=1; st.togo=Math.min(10,100-st.yd); } else { st.down++; st.togo-=g; if(st.down>4) end={kind:'downs',spot:st.yd}; } }
    return end; }
  function after(p){ const end=settle(p);
    timer=setTimeout(()=>{ if(st.over) return; $('#call').innerHTML='';
      if(end) return finish(end);
      const from=cam,to=st.yd,t0=performance.now(); const slide=now=>{ if(st.over) return; const f=Math.min(1,(now-t0)/(fast?80:240)); cam=from+(to-from)*(f*(2-f)); frame(null,0); if(f<1) requestAnimationFrame(slide); else { info(); timer=setTimeout(step,fast?60:180); } }; requestAnimationFrame(slide); },fast?160:620); }
  function finish(r){ if(asked(()=>finish(r))) return; st.over=true; clearTimeout(timer); r.n=st.n; r.yd=st.yd; frame(null,0); done(r); }
  function start(yd,off,cb,o){ clearTimeout(timer); opt0=o||{}; fast=!!opt0.fast; size(); st={off,yd,down:1,togo:Math.min(10,100-yd),n:0,over:false,mine:!!opt0.mine,def:opt0.def,script:opt0.script||null}; if(opt0.at) Object.assign(st,opt0.at,{first:opt0.first||null}); cam=st.yd; if(GR){ GR.mark(); GR.soon(); } done=cb; dch=[]; back=false; reel=canReel(); info(); if(reel){ REEL.open(); REEL.chart(dch); return step(); } frame(null,0); timer=setTimeout(step,450); }
  addEventListener('resize',()=>{ size(); frame(null,0); });
  if(window.ResizeObserver) new ResizeObserver(()=>{ size(); frame(null,0); }).observe(cv);
  const api={start,size,myD,skip(){ fast=true; if(reel){ reel=false; cam=st.yd; REEL.cut(); size(); frame(null,0); } },unskip(){ fast=false; back=true; },state(){ return st&&{yd:st.yd,down:st.down,togo:st.togo}; },
    /* (12-30) nobody on it, your ball where the drive will start: what is behind the question of a game that sims itself (simStop) */
    spot(yd){ clearTimeout(timer); st={off:0,yd,down:1,togo:Math.min(10,100-yd),n:0,over:true,mine:true}; cam=yd; reel=false; size(); if(GR) GR.mark(); frame(null,0); },
    redraw(){ if(GR) GR.mark(); frame(null,0); },ahead(){ if(GR) GR.ahead(); },_grass:GR,stop(){ if(st) st.over=true; clearTimeout(timer); if(typeof REEL!=='undefined') REEL.off(); },ask:null};
  return api;
}

/* ═══ THE GAME ═══
   Four five-minute quarters. You take the opening kick; they take the second half. Your drives you play snap by snap;
   theirs run on their own. The clock comes off each play; a touchdown is seven with the extra point. */
function makeMatch(){
  const M={};
  const ord=d=>['1st','2nd','3rd','4th'][d-1];
  const mine=yd=>yd===50?'the 50':yd<50?'your '+yd:'their '+(100-yd);
  const theirs=yd=>yd===50?'the 50':yd<50?'their '+yd:'your '+(100-yd);
  /* seven-minute quarters; a forty-second play clock between plays while the game clock runs */
  /* ?wx=rain or ?wx=snow: every game on this page in that weather, to look at it (never head to head: both phones share one) */
  const TRY_WX=typeof location!=='undefined'?((location.search.match(/[?&]wx=(rain|snow)\b/)||[])[1]||null):null;
  /* (12-23) ?wx=rain2, rain3, snow2 or snow3: the same, coming in with that quarter */
  const TRY_IN=typeof location!=='undefined'?(m=>m?{w:m[1],q:+m[2]}:null)(location.search.match(/[?&]wx=(rain|snow)([23])\b/)):null;
  let QLEN=420; const PLAYCLOCK=40, RUNOFF=6, REGROUP=2;   /* clock speed between plays: 2x walking back to the line, 6x at the line (user 12-04) */
  /* WIN PROBABILITY, yours: the score, the time left, where the ball is and whose it is, and early on how the two teams
     compare. Level at the kick it's about even; a lead counts for more the less time there is to answer it. */
  const gsec=()=>Math.min(4,M.q-1)*QLEN+(QLEN-Math.max(0,M.clock));
  /* o (the story, v6-story.js): the same number for another spot: {poss, yd, left: seconds, diff: the score, add: points on top} */
  function wp(o){ o=o||{}; if(M.otS&&M.otS.college&&M.q<=4&&o.left==null&&typeof STORY!=='undefined'&&STORY.ot) return STORY.ot(o);   /* (12-23) college overtime has no clock: a lead is not a win while the other side's turn is still to come */
    const left=o.left!=null?o.left:M.q>4?0:Math.max(0,(4-M.q)*QLEN+M.clock), tl=left/(4*QLEN), diff=(o.diff!=null?o.diff:M.score[0]-M.score[1])+(o.add||0), poss=o.poss||M.poss;
    if(left<=0) return diff>0?1:diff<0?0:.5;
    const fp=poss==='me'?((o.yd!=null?o.yd:M.yd)-50)/50*2.5+1.2:poss==='cpu'?-(((o.yd!=null?o.yd:M.cyd||25)-50)/50*2.5+1.2):0, mine=((DR.got.length?DR.got.slice(0,5).reduce((a,p)=>a+((p&&p.r)||80),0)/Math.min(5,DR.got.length):80)+((DR.got[5]&&DR.got[5].r)||80))/2, theirs=((M.oppO||80)+((M.oppD&&M.oppD.r)||80))/2;
    const z=(diff+fp+(mine-theirs)/10*tl)/(1.2+11*Math.sqrt(tl)); return clamp(1/(1+Math.exp(-z*1.7)),.01,.99); }
  /* each drive as it goes: where it started, when, each play's yards, and the win probability when it began */
  function defStop(trail,yd,down){ if(M.otS||M.stop||M.q>4) return false;
    if(M.q===4) return trail>=1&&trail<=24&&M.clock>0&&M.clock<=180+(trail>8?60:0);
    if(M.q===2) return M.clock>0&&M.clock<=100&&yd<=40&&down<=3;
    return false; }
  function theirTimeout(){ M.otos--; M.run=false; M.toast=(CPU&&CPU.name?CPU.name:'They')+' call timeout · '+M.otos+' left'; }
  function newDrive(me,yd){ M.dStop=false; if(!M.pvp) M.pk={t:'drive'}; M.drv=null; M.drv={me,start:yd,t0:gsec(),plays:[],wp0:wp({poss:me?'me':'cpu',yd})}; if(me&&typeof SIM!=='undefined'&&SIM.ahead) SIM.ahead(); soonEnd(); }
  /* (12-24) a run or a pass: the drive's picture has them in the two colours, whatever came of them (a sack is a pass that never left) */
  /* a safety read back from a record, where it stands from and to the same yard: in the drive it is the way back to the goal line, as it was for the side that played it */
  const SAF=p=>({y:-p.from,k:'loss',v:aired(p),sf:1});
  const aired=p=>/^(pass|inc)$/.test(p.kind)||p.call==='Sacked'||p.kind==='td'&&(p.via==='pass'||p.call==='Touchdown pass')||p.kind==='to'&&p.call!=='Fumble'?'pass':'run';
  const mmss=s=>Math.floor(s/60)+':'+String(Math.round(s%60)).padStart(2,'0');
  function dsum(){ const d=M.drv; if(!d||!d.plays.length) return ''; const n=d.plays.length, fld=typeof STORY!=='undefined'?STORY.field(d):'', yds=d.plays.reduce((a,p)=>a+p.y,0), dt=(M.q>4&&!M.otS?4*QLEN:gsec())-d.t0,   /* (12-29) a drive that ran out the game: gsec() is a quarter further on by then */ pk=M.pk||{},
      /* (12-23) the win chance as the drive leaves it: with the ball where the other side gets it */ e=d.me?(pk.t==='end'?{end:1,poss:'cpu',yd:pk.yd}:pk.t==='td'?{end:1,poss:'cpu',yd:25,add:1}:null):d.nx!=null?{end:1,poss:'me',yd:d.nx}:null, dw=Math.round((wp(e)-d.wp0)*100), mx=Math.max(8,...d.plays.map(p=>Math.abs(p.y)));
    const C={run:'var(--orange)',pass:'var(--sky)',inc:'var(--text3)',loss:'var(--red)',to:'var(--red)',td:'var(--green)'};
    /* (12-23) the drive as it went down the field, each play a block you can tap (v6-story.js), and what it did to your win chance as the fifth number */
    if(fld) return `<div class="ds"><div class="dg"><div><span class="lb">Plays</span><b>${n}</b></div><div><span class="lb">Yards</span><b>${yds}</b></div><div><span class="lb">Time</span><b>${mmss(dt)}</b></div><div><span class="lb">Avg</span><b>${(yds/n).toFixed(1)}</b></div><div class="wn"><span class="lb">Win</span><b style="color:${dw>0?'var(--green)':dw<0?'var(--red)':'var(--text2)'}">${dw>0?'+':''}${dw}%</b></div></div>${fld}</div>`;
    return `<div class="ds"><div class="dg"><div><span class="lb">Plays</span><b>${n}</b></div><div><span class="lb">Yards</span><b>${yds}</b></div><div><span class="lb">Time</span><b>${mmss(dt)}</b></div><div><span class="lb">Per play</span><b>${(yds/n).toFixed(1)}</b></div></div>
      <div class="dch">${d.plays.map(p=>`<i style="height:${Math.max(6,Math.round(Math.abs(p.y)/mx*100))}%;background:${C[p.k]||'var(--text3)'}"></i>`).join('')}</div>
      <div class="dwp">Win probability <b style="color:${dw>0?'var(--green)':dw<0?'var(--red)':'var(--text2)'}">${dw>0?'+':''}${dw}%</b> on the drive</div></div>`; }
  const clk=()=>{ const s=Math.max(0,Math.ceil(M.clock)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
  function near(r){ const c=DEFS.slice().sort((a,b)=>Math.abs(a.r-r)-Math.abs(b.r-r)).slice(0,6); return c[Math.floor(Math.random()*c.length)]; }
  /* inside the app the game fills the screen, so the scoreboard carries the way back to the app's menu */
  const MENU=window.parent!==window?`<button class="menu" aria-label="Menu" onclick="parent.postMessage({gfl:'season-menu'},location.origin)"><i></i><i></i><i></i></button>`:'';
  /* set a box's markup only when it changed: rebuilding the scoreboard every second re-drew the crests, which flickered */
  const LEAVE=`<button class="lv" aria-label="Leave game" onclick="leaveGame()">✕</button>`;
  /* one team on the wheel (user 12-11): yours as it lines up now (subs in), theirs as they came; Both teams for the matchup */
  function teamWheel(i){ const me=i===0, t=me?ME:CPU, five=me?(M.lineup&&M.lineup.length?M.lineup:(DR.got||[]).slice(0,5)):(CPU.roster||[]).slice(0,5), dst=me?(DR.got&&DR.got[5]):(CPU.dst&&typeof CPU.dst==='object'?CPU.dst:M.oppD||CPU.dst);
    let el=$('#tmw'); if(!el){ el=document.createElement('div'); el.id='tmw'; $('#fw').appendChild(el); }
    const v=five.filter(Boolean).map(p=>(cardNow(p)||{}).r||0), off=v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):'-', dr=typeof dst==='number'?dst:dst&&dst.r;
    el.className='subs show tms tmw'; $('#ctrl').classList.add('lock');
    el.innerHTML=`<div class="sb-bx"><div class="sb-h"><div class="tw-h">${crest(t)}<div><b>${esc(t&&t.name||'')}</b><span>${t&&t.yr?t.yr+' · ':''}OFF ${off} · DEF ${dr||'-'}</span></div></div><button class="lv" id="tmw-x" aria-label="Close">✕</button></div>${wheelHTML(five,dst,M.lgGame)}<button class="btn w" id="tmw-both">Both teams</button></div>`;
    const close=()=>{ el.className='subs tms tmw'; if(!($('#tms')&&$('#tms').classList.contains('show'))) $('#ctrl').classList.remove('lock'); };
    $('#tmw-x').onclick=close; el.onclick=e=>{ if(e.target===el) close(); }; $('#tmw-both').onclick=()=>{ close(); if(!$('#tms')||!$('#tms').classList.contains('show')) teamsSheet(); }; wheelOn(el); }
  /* (12-23) THE GAME WAITS UNTIL IT IS KICKED OFF: the sheet's cross only puts the sheet away. Kick off stands under the field then (the engine's buttons()),
     and on the sheet again when it is opened again; whichever is tapped starts the game, once */
  let GO=null; const goOn=()=>{ const f=GO; if(!f) return; GO=null; const el=$('#tms'); if(el&&!(typeof SHOW!=='undefined'&&SHOW.knock(el))) el.className='subs tms'; $('#ctrl').classList.remove('lock'); f(); };
  function teamsSheet(then){ if(then&&M.dyn&&!M.dyn.face) return then();   /* (12-24) Dynasty's own page has just shown both teams; an old game's face-off is this sheet */ if(then){ GO=then; if(GAME.bare) GAME.bare(); } let el=$('#tms'); if(!el){ el=document.createElement('div'); el.id='tms'; $('#fw').appendChild(el); }
    /* THE MATCHUP (user 11-25: both lineups, spot against spot, full screen, all of it without scrolling). (12-23) a face-off
       now: both crests over the stadium as it is today, the pairs as bars from the middle. Tap a crest for that team's cards. */
    const dOf=d=>typeof d==='number'?{r:d,pos:'D/ST',n:'Defense'}:d;
    const A=[...(M.lineup||[]).slice(0,5),dOf(DR.got&&DR.got[5])], B=[...(CPU.roster||[]).slice(0,5),dOf(CPU.dst||M.oppD)], labs=[...OSLOTS.slice(0,5),'D/ST'];
    const avg=L=>{ const v=L.slice(0,5).filter(Boolean).map(p=>p.r||0); return v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):0; };
    const outL=M.hurt&&M.hurt.length?`<div class="tmo">Out: ${M.hurt.map(h=>esc(h.n)+' ('+esc(String(h.inj).toLowerCase())+')').join(', ')}</div>`:'';
    el.className='subs show tms'; $('#ctrl').classList.add('lock');
    const own=M.dyn&&M.dyn.face, fo={me:ME,them:CPU,A,B,labs,avg,home:GAME.S&&GAME.S.home,neutral:!!M.pvp,out:outL,go:!!GO};   /* (12-24) an old game has a face-off of its own (v6-back.js), and its cross leads back to where it was chosen */
    el.classList.add('fof-on'); el.innerHTML=own?own.html(fo):PKS.faceHTML(fo); own?own.on(el):PKS.faceOn(el); el.querySelectorAll('.fof-t').forEach(b=>b.onclick=()=>teamWheel(+b.dataset.i));
    $('#tms-x').onclick=()=>{ el.className='subs tms'; $('#ctrl').classList.remove('lock'); if(GO&&own) return GO=null, own.out(); if(GO) GAME.refresh(); }; const go=$('#tms-go'); if(go) go.onclick=goOn; }
  const setHTML=(el,h)=>{ if(el&&(el._h!==h||el._c!==el.firstChild)){ el._h=h; el.innerHTML=h; el._c=el.firstChild; } };   /* (12-30) somebody else may have written there since: their drive writes the down line itself, and your 1st & 10 on your 25 was taken for the one already up, so their last down stayed (a touchback, a turnover, their touchdown, a touchback) */
  /* the try-outs of 12-29, each its own switch */
  const SW=(k,d)=>typeof window!=='undefined'&&window.LAB&&LAB[k]!=null?LAB[k]:d;
  const myDown=()=>M.poss==='me'&&M.q===4&&!M.otS&&!M.conv&&!M.pat&&!M.stop&&M.clock>0&&M.clock<=120&&!(M.pvp&&!M.pvp.mine);
  /* TAKE A KNEE: ahead with two minutes or less to play, and far enough from your own goal line. A challenge is a drive to score on */
  const mayKneel=()=>!!SW('knee',1)&&myDown()&&!M.drill&&M.score[0]>M.score[1]&&M.yd>2;
  /* THE KICK LINE: level or behind by a field goal, the longest kick that is still Fair, until the ball is there. 0: none */
  function kickTo(){ const up=M.score[1]-M.score[0]; if(!SW('kickLine',1)||!myDown()||M.down>4||up<0||up>3||!GAME.fairTo||(M.drv&&M.drv.plays.length&&!(M.pk&&M.pk.t==='drive'))) return 0; const d=GAME.fairTo(); return d&&117-M.yd>d?d:0; }
  const lateH=()=>!M.otS&&(M.q===2||M.q===4)&&M.clock<=120&&M.clock>0;
  /* THE LAST TEN SECONDS of a half: the number stands larger and beats once for every second that goes (sec: which one; a scoreboard drawn again has nothing to beat for) */
  const tenH=()=>!!SW('lastTen',1)&&lateH()&&M.clock<=10;
  function clockOnly(sec){ const b=document.querySelector('#bug .clk b'); if(!b) return bug(); b.textContent=M.q>4?'0:00':M.otS&&M.otS.college?'OT'+M.otS.n:clk(); b.className=M.run&&M.poss==='me'&&!M.stop?'run':''; b.parentNode.classList.toggle('late',lateH());
    const ten=tenH(), was=b.parentNode.classList.contains('ten'), now=Math.ceil(M.clock); if(sec!=null&&was) b._bt=sec; b.parentNode.classList.toggle('ten',ten); if(ten&&b._bt===now) b.classList.add(now%2?'ta':'tb'); }
  /* (user 12-11) each side of the scoreboard, logo, timeouts and score, is one button: tap it for that team on the wheel */
  /* (12-24, Bryan) the points and the win bar are simply there: counting them up drew the whole scoreboard again for every point and every block, and the game stuttered on Skip and 2x */
  function bug(){ if(typeof GAME!=='undefined'&&GAME&&GAME.qtr) GAME.qtr(Math.min(4,M.q));   /* (12-23) the light, and weather coming in, follow the quarter */ const tc=(t,n)=>`<span class="tmc">${crest(t)}${t&&t.yr?`<em>${t.yr}</em>`:''}<span class="tos" aria-label="${n} timeouts left">${Array.from({length:Math.max(3,n)},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')}</span></span>`, b=(t,s,me)=>{ const pos=M.poss===(me?'me':'cpu')?'<i class="pos"></i>':''; return `<div class="tm${me?'':' r'}">${me?MENU:''}<button class="tmb" aria-label="See ${esc(t&&t.name||'the team')}" onclick="MATCH.team(${me?0:1})">${me?tc(t,M.tos||0)+`<span class="sc${s>99?' c3':''}">${s}</span>`+pos:`<span class="sc${s>99?' c3':''}">${s}</span>`+pos+tc(t,M.otos||0)}</button>${me?'':LEAVE}</div>`; };
    const w=wp(), wc=Math.round(w*20), [ca,cb]=barCols();
    setHTML($('#bug'),`<div class="wp"><span class="lb">Win probability</span><span class="lb wv">${ME.yr||esc(ini(ME.name))} ${Math.round(w*100)}%</span><div class="wpb">${Array.from({length:20},(_,i)=>`<i style="background:${i<wc?ca:cb}"></i>`).join('')}</div>${typeof SND!=='undefined'?SND.btn():''}</div>`+b(ME,M.score[0],1)+`<div class="clk${lateH()?' late':''}${tenH()?' ten':''}"><span class="tag">${M.q>4?'Final':M.otS?(M.otS.college?'Overtime':'OT'+(M.otS.n>1?M.otS.n:'')):'Q'+M.q}</span><b class="${M.run&&M.poss==='me'&&!M.stop?'run':''}">${M.q>4?'0:00':M.otS&&M.otS.college?'OT'+M.otS.n:clk()}</b></div>`+b(CPU,M.score[1],0)); if(MENU) $('#bug').classList.add('fr'); $('#scr-game').classList.toggle('dyb',!!M.dyn); clockOnly(); }
  /* (12-23) THE TWO COLOURS of the win bar and the field strip: each side's own real colour (helmet, jersey, pants, socks, trim), a dark one turned up until it
     shows on the dark background; black, white and grey only when a kit has nothing else. Theirs is the first of theirs that can't be taken for yours */
  const relL=c=>{ const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)); return .2126*v[0]+.7152*v[1]+.0722*v[2]; }, hueS=c=>{ const [r,g,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255), hi=Math.max(r,g,b), lo=Math.min(r,g,b), d=hi-lo; return {s:hi?d/hi:0,h:d?((hi===r?(g-b)/d+6:hi===g?(b-r)/d+2:(r-g)/d+4)*60)%360:0}; };
  const BC={k:'',c:['#3f8fea','#c8233e']};
  function barCols(){ const [ko,kd]=M.kit||[KIT.o,KIT.d], O=ko||{}, X=kd||{},   /* (12-24) as the game started: their film swaps the kits, and the win bar turned the other team's colour with it */ hex=c=>/^#[0-9a-f]{6}$/i.test(String(c||'')), L=k=>['helmet','jersey','pants','sock','trim'].map(p=>k[p]&&k[p][1]).filter(hex), a=L(O), b=L(X), key=a.join()+'|'+b.join(); if(key===BC.k) return BC.c;
    const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)), hx=v=>'#'+v.map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,'0')).join(''), shows=c=>(relL(c)+.05)/.0553>=3, real=c=>hueS(c).s>.28&&Math.max(...rgb(c))>20;
    const up=c=>{ const v=rgb(c), hi=Math.max(...v); for(let m=1;m*hi<=255&&!shows(c);m+=.06) c=hx(v.map(x=>x*m)); for(let i=0;i<12&&!shows(c);i++) c=hx(rgb(c).map(x=>x+(255-x)*.12)); return c; }, cand=l=>[...l.filter(real).map(up),...l.filter(c=>!real(c)&&shows(c)),'#C9D1DB'];
    const ca=a.length?cand(a)[0]:'#3f8fea', far=c=>{ const x=relL(c)+.05, y=relL(ca)+.05, p=hueS(c), q=hueS(ca), dh=Math.abs(p.h-q.h); return Math.max(x,y)/Math.min(x,y)>=1.8||(p.s>.35&&q.s>.35&&Math.min(dh,360-dh)>=60); };
    BC.k=key; return BC.c=[ca,cand(b).find(far)||(far('#FDFEFC')?'#FDFEFC':'#C8233E')]; }
  const strip=(los,fd)=>{ const [ca,cb]=barCols(), P=y=>((10+y)/120*100).toFixed(1)+'%';
    return `<div class="fs2"><i class="ez" style="left:0;background:${ca}"></i><i class="ez" style="right:0;background:${cb}"></i>${[1,2,3,4,5,6,7,8,9].map(k=>`<i class="yl" style="left:${P(k*10)}"></i>`).join('')}${los!=null?`<i class="los" style="left:${P(los)}"></i>`:''}${fd!=null&&fd<100?`<i class="fdm" style="left:${P(fd)}"></i>`:''}</div>`; };
  /* (12-23) WHILE A KICK IS ON there is no down: only where the ball is, counted along as he runs it back */
  let retIv=0; const ddSpot=y=>setHTML($('#dd'),`<span><b class="dn">${mine(y).replace(/^./,c=>c.toUpperCase())}</b></span><span class="dv"></span>`+strip(y,null));
  function ddRet(){ clearInterval(retIv); retIv=0; const go=()=>{ const T=GAME.S.ret, R=T&&T.R; if(GAME.S.phase!=='ret'||!R){ clearInterval(retIv); retIv=0; return false; } ddSpot(T.st==='over'&&T.res&&T.res.yd?T.res.yd:clamp(Math.round(R.y),1,99)); return true; };   /* (12-24) once he's down it's the spot, not the man sliding past it: the card said the 21 and the board the 22 */ if(go()) retIv=setInterval(go,90); }
  let ddAuto=false;   /* the down line shows your drive playing on its own: the clock leaves it alone */
  function ddMe(){ ddAuto=false; if(GAME.kline) GAME.kline(kickTo()); setHTML($('#dd'),`<span><b class="dn">${M.pat?'Extra point':M.conv?'Two-point try':M.down>4?'Turnover on downs':ord(M.down)+' <i class="amp">&amp;</i> '+(M.togo>=100-M.yd?'Goal':M.togo)}</b> ${mine(M.pat?85:M.yd).replace(/^./,c=>c.toUpperCase())}</span>${M.run&&!M.stop?`<span class="dv pck">Play clock :${String(Math.max(0,Math.ceil(M.pc))).padStart(2,'0')}</span>`:`<span class="dv tmlink" role="button" onclick="MATCH.teams()">${nflImg(M.oppD.n)}${M.oppD.season} ${esc(M.oppD.n)} · ${M.oppD.r} ›</span>`}`+strip(M.pat?85:M.yd,M.pat?100:M.yd+M.togo)); }
  /* (12-23) the ball's spot runs along with your punt */
  function ddPunt(from){ clearInterval(retIv); retIv=setInterval(()=>{ const y=GAME.puntAt?GAME.puntAt():null; if(y==null){ clearInterval(retIv); retIv=0; return; } ddSpot(clamp(Math.round(from+Math.max(0,y)),1,99)); },90); }
  function ddThem(st){ if(GAME.kline) GAME.kline(0); const own=st.mine, f=own?mine:theirs, y=own?st.yd:100-st.yd;   /* (12-23) your own drive on its own (simmed, or watched) is yours: it said "Their 28" on your 28 */ if(!own) M.cyd=st.yd; else if(!M.pvp) M.yd=st.yd; ddAuto=!!own;
    $('#dd').innerHTML=`<span><b class="dn">${ord(st.down)} <i class="amp">&amp;</i> ${st.yd+st.togo>=100?'Goal':st.togo}</b> ${f(st.yd).replace(/^./,c=>c.toUpperCase())}</span><span class="dv">${own?`Your O ${st.off} v D ${M.oppD.r}`:`Their O ${M.oppO} v D ${SIM.myD()}`}</span>`+strip(y,own?y+st.togo:y-st.togo); bug(); }
  function view(v){ const snap=v==='snap'; if(typeof REEL!=='undefined') REEL.off(); $('#fld').style.display=snap?'':'none'; $('#sim').style.display=snap?'none':''; $('#ctrl').style.display=snap?'':'none'; $('#drive').style.display=snap?'none':'';
    $('#res').className='result'; $('#call').innerHTML=''; $('#hint').style.display='none'; GAME.show(snap); if(!snap) SIM.size(); }
  function banner(o,cb,cb2){ if(M.drill&&!M.drill.over){ M.drill.last=o.tag; if(/^(Their ball|Kick off)$/.test(o.btn)){ o.btn='See how you did'; o.btn2=null; } }
    else if(M.stop&&!M.otS&&/^(Their ball|Your ball|Kick off)$/.test(o.btn)){ o.btn=M.q>=4&&M.score[0]!==M.score[1]?'Final':'Continue'; o.btn2=null; o.sub=(o.sub||'').replace(/ ?(Their|Your) ball on [^.]*\./,''); }   /* (12-30) 0:00 of the half or of the game: nobody kicks off any more, the next page is halftime or the final; (round 6) after a kick or a touchdown of theirs too, and the card no longer says whose ball it would be */
    if(M.simAll&&!o.keep){ if(GAME.kickOff) GAME.kickOff(); const g=M.gid; setTimeout(()=>{ if(!M.away&&M.gid===g) cb(); },250); return; }   /* (12-24) not once he has left */
    /* (12-23) in college overtime the next ball is always on a 25 and nobody kicks off: the cards of a drive don't say otherwise */
    if(M.otS&&M.otS.college&&!/^Overtime/.test(o.tag)){ o.sub=(o.sub||'').replace(/ ?(Their|Your) ball on [^.]*\./,''); if(/^(Their ball|Your ball|Kick off)$/.test(o.btn)) o.btn='Next'; }
    /* (12-23) the return already set up behind the card, so there is a field to look at before a kick to you */
    if(o.set&&GAME.ret&&stOK()){ view('snap'); GAME.ret(Object.assign({wait:true},o.set)); ddRet(); } if(typeof SND!=='undefined') SND.news(o,GAME.S&&GAME.S.home&&GAME.S.home.k==='d',CPU&&CPU.name); const b=$('#ban'); b.innerHTML=`<div class="bx" style="--cc:${o.col||'var(--text)'}">${o.tag&&!lowSame(o)?`<small>${o.tag}</small>`:''}<b>${o.title}</b>${o.sub?`<span>${o.sub}</span>`:''}${o.drive?dsum():''}${o.drive&&M.dyn&&M.dyn.card?M.dyn.card(M):''}${lowBtns(o)}</div>`;
    b.className='banner show'+(LOWCARD?' lc':''); const G=$('#scr-game'), fwE=$('#fw'), ctl=$('#ctrl').offsetHeight||$('#drive').offsetHeight||0; b.style.minHeight=ctl+'px'; G.classList.add('ban'); $('#ctrl').classList.add('lock'); $('#drive').classList.add('lock');
    /* (12-23) it rises from the bottom over the play buttons; when it is taller than they are the field moves up under it, just enough to keep the man worth watching in sight */
    { const F=fwE.getBoundingClientRect(), top=b.getBoundingClientRect().bottom-b.offsetHeight, over=F.bottom-top, vis=top-F.top, sim=$('#fld').style.display==='none'; if(o.set&&o.set.warm&&typeof STAGE!=='undefined') STAGE.begin(vis); const show=typeof RITES!=='undefined'&&RITES.card(o,vis,!sim), fy=sim?F.height*.62:show||/^(no)?fg$/.test(o.art)?0:(GAME.focusY?GAME.focusY():null);   /* after a field goal the posts stay in view */ fwE.style.setProperty('--lift',over>0&&fy!=null?-Math.round(clamp(fy-vis*(sim?.5:.6),0,over))+'px':'0px'); if(o.tag==='Extra point'&&!show&&typeof SIDEL!=='undefined') SIDEL.cut({vis,lift:-parseFloat(fwE.style.getPropertyValue('--lift'))||0}); }
    const close=()=>{ if(typeof RITES!=='undefined') RITES.off(); if(typeof STAGE!=='undefined') STAGE.off(); if(typeof SIDEL!=='undefined') SIDEL.cut(null); b.className='banner'; b.style.minHeight=''; G.classList.remove('ban'); fwE.style.removeProperty('--lift'); $('#ctrl').classList.remove('lock'); $('#drive').classList.remove('lock'); if(GAME.kickOff) GAME.kickOff(); };
    b.querySelector('button').onclick=()=>{ close(); cb(); }; const b2=b.querySelector('.b2'); if(b2) b2.onclick=()=>{ close(); cb2(); }; }
  /* (12-30) the people of the last scene are painted ahead, once for every way it can still go: when the last 100 seconds begin, in a game within one score the last three minutes, again when somebody else is ahead, and in every overtime (v6-stage.js) */
  function soonEnd(){ if(typeof STAGE==='undefined'||M.simAll||M.drill) return; const d=M.score[0]-M.score[1], c=Math.abs(d)<=8, k=M.q>=4&&(M.otS||M.clock<=(c?180:100))?(M.otS?M.otS.n:0)+(c?'close':'')+Math.sign(d)+CPU.name:''; if(!k) M.asked=null; if(!k||M.asked===k) return; if(STAGE.soon(Math.sign(d)||1,c)) M.asked=k; }   /* nobody at the benches yet (a game opened again right at its end): asked again at the next chance */
  function tick(s){ if(M.stop||(M.otS&&M.otS.college)) return; const before=M.clock; M.clock-=s; if(M.q>=4&&M.clock<=180) soonEnd();
    /* the two-minute warning, in the second and fourth quarters */
    if((M.q===2||M.q===4)&&before>120&&M.clock<=120&&!M.warn[M.q]){ M.warn[M.q]=1; M.twoMin=true; }
    if(M.clock<=0){ if(M.q===2||M.q>=4){ M.clock=0; M.stop=true; } else { M.q++; M.clock=QLEN; M.run=false; M.toast='End of the '+(M.q===2?'1st':'3rd')+' quarter'; } }
    const sec=Math.ceil(M.clock); if(sec!==M.shown){ M.shown=sec; clockOnly(sec); if(M.poss==='me'&&!ddAuto) ddMe(); } }
  /* run what comes next, unless the half or the game has run out */
  const otKey=side=>M.pvp?(side==='me'?M.pvp.role:oppR(M.pvp.role)):side;
  function otDecided(){ const O=M.otS; if(!O) return false; O.had[otKey(M.poss)]=1; const [a,b]=M.score; if(a===b) return false;
    return !!O.had[otKey(a>b?'cpu':'me')];   /* ahead, and the side behind has had its chance (or never needed it: the defense scored) */ }
  /* mid: between plays of a drive that goes on (no possession has ended, so nothing in overtime is decided) */
  function after(fn,mid){ if(M.otS&&M.otS.college&&!mid) return otNext();
    if(M.otS&&!mid&&otDecided()){ M.q=5; M.stop=true; bug(); if(M.pvp&&M.pvp.mine) pvpSend(oppR(M.pvp.role),25,{done:true}); return final(); }
    /* a playoff overtime period that runs out as a drive ends: the next period starts with the next drive */
    if(M.stop&&M.otS&&M.otS.playoff&&!mid){ M.otS.n++; M.q=4; M.clock=QLEN; M.stop=false; M.run=false; M.tos=2; M.otos=2; bug(); M.toast='Still going: another overtime period'; }
    if(M.stop) return endPeriod(); fn(); if(M.toast){ toast(M.toast); M.toast=null; } }
  /* COLLEGE OVERTIME (user 11-25; NCAA rules since 2021): no clock. Each period both teams get one possession from the
     other's 25; the toss winner defends first. From the 2nd period a touchdown has to go for two; from the 3rd there are no
     drives, just one two-point try each from the 3, alternating. Level after a period, another one. Always a winner.
     Head to head keeps its own overtime (its drives go back and forth between two phones). */
  function otGo(side){ const O=M.otS; M.poss=side; M.pk={t:'otgo',side}; soloCk(); M.tos=Math.min(M.tos,1); M.otos=Math.min(M.otos,1);
    if(O.n>=3){ if(side==='me'&&!M.simAll){ newDrive(true,97); M.run=false; M.conv=true; M.yd=97; M.down=1; M.togo=3; bug(); view('snap'); GAME.sit(97,1,3,0); ddMe(); return; }
      const mine=side==='me', D5=DR.got&&DR.got[5], off=mine?Math.round((M.lineup||DR.got).slice(0,5).reduce((a,p)=>a+((p&&p.r)||75),0)/5):M.oppO, def=mine?(M.oppD||80):((D5&&D5.r)||80);
      const good=Math.random()<clamp(.45+(off-def)/90,.3,.62); M.drv={me:mine,nx:25,plays:[]}; if(good) M.score[mine?0:1]+=2; bug(); M.pk={t:'otnext'}; soloCk(); $('#dd').innerHTML=`<span><b class="dn">Two-point try</b> ${mine?'Their':'Your'} 3</span><span class="dv"></span>`+strip(mine?97:3,mine?100:0);
      return banner({art:mine?'td':'td_them',tag:'Overtime '+O.n,title:(mine?'Your':'Their')+' two-point try',sub:good?'Good.':'No good.',col:good===mine?'var(--green)':'var(--red)',btn:'Next'},()=>after(()=>{})); }
    return side==='me'?myDrive(75):cpuDrive(75); }
  /* HEAD TO HEAD, COLLEGE OVERTIME (user 11-25): the same rules, played out one possession at a time on each phone. A
     possession ends here, on the phone that played it; it's sent with the overtime's state (period, who has had the ball,
     who goes first) and says whose ball is next, from the 25 or, from the 3rd period, a two-point try from the 3. */
  function pvpOtNext(){ const O=M.otS, P=M.pvp, me=P.role, op=oppR(me), wasTry=O.n>=3; O.had[me]=1; const [a,b]=M.score;
    if(!O.had[op]){ M.poss='cpu'; bug(); return pvpGone(pvpSend(op,O.n>=3?97:75,{tr:wasTry})); }
    if(a!==b){ M.q=5; M.stop=true; bug(); pvpSend(op,75,{done:true,tr:wasTry}); return final(); }
    O.n++; O.had={a:0,b:0}; O.first=oppR(O.first); bug(); const mine=O.first===me, tr=O.n>=3;
    pvpSend(O.first,tr?97:75,{tr:wasTry});
    return banner({art:'kick',tag:'Overtime '+O.n,title:a+' – '+b,sub:tr?'Still level. Now one two-point try each, from the 3, until somebody misses.':'Still level. Again from the 25, and a touchdown has to go for two.',btn:mine?(tr?'Your try':'Your ball'):(tr?'Their try':'Their ball')},()=>mine?(tr?pvpTry():myDrive(75)):pvpWait()); }
  function pvpTry(){ myDrive(97,false,true); }
  function otNext(){ if(M.pvp) return pvpOtNext(); const O=M.otS; O.had[M.poss==='me'?'me':'cpu']=1; const [a,b]=M.score;
    if(!(O.had.me&&O.had.cpu)){ const nx=O.had.me?'cpu':'me'; toast(O.n>=3?(nx==='me'?'Your try':'Their try'):(nx==='me'?'Your ball on their 25':'Their ball on your 25')); return otGo(nx); }
    if(a!==b){ M.q=5; M.stop=true; bug(); return final(); }
    O.n++; O.had={me:0,cpu:0}; O.first=O.first==='me'?'cpu':'me'; bug(); M.pk={t:'otgo',side:O.first}; soloCk();   /* (12-24) the new period is in the save before its card is */
    return banner({art:'kick',tag:'Overtime '+O.n,title:a+' – '+b,sub:O.n>=3?'Still level. Now one two-point try each, from the 3, until somebody misses.':'Still level. Again from the 25, and a touchdown has to go for two.',btn:O.first==='me'?(O.n>=3?'Your try':'Your ball'):(O.n>=3?'Their try':'Their ball')},()=>otGo(O.first)); }
  function startOT(){ if(!M.pvp){ const won=Math.random()<.5, first=won?'cpu':'me'; M.otS={n:1,college:true,first,had:{me:0,cpu:0}}; M.ot=true; M.q=4; M.clock=0; M.stop=false; M.run=false; M.tos=1; M.otos=1; M.poss=first; M.yd=M.cyd=75; M.drv=null; bug(); soonEnd(); M.pk={t:'otgo',side:first}; soloCk();   /* (12-30, round 6) the drive that ended the fourth quarter is over: it counted as the first of overtime until somebody had the ball (91% to win after their miss, on a level score) */
      return banner({art:'kick',tag:'Overtime',title:M.score[0]+' – '+M.score[1],sub:(won?'You win the toss and defend first. ':'They win the toss and defend first: your ball. ')+'College rules: each team gets the ball on the other\'s 25. Outscore them and it\'s over.',btn:first==='me'?'Your ball':'Their ball'},()=>otGo(first)); }
    const pl=!!M.mustWin, rcv=Math.random()<.5?'me':'cpu'; M.otS={n:1,playoff:pl,had:{me:0,cpu:0}}; M.ot=true; M.q=4; M.clock=pl?QLEN:Math.round(QLEN*10/15); M.stop=false; M.run=false; M.tos=2; M.otos=2; bug();
    return banner({art:'kick',tag:'Overtime',title:`${M.score[0]} – ${M.score[1]}`,sub:(rcv==='me'?'You win the toss: your ball. ':'They win the toss and take the ball. ')+(pl?'Both teams get a possession, then the next score wins. It goes until somebody does.':'Both teams get a possession, then the next score wins. Ten minutes, and it can end tied.'),btn:rcv==='me'?'Your ball':'Their ball'},()=>rcv==='me'?myDrive(25):cpuDrive(25)); }
  function hurtNotice(p,inj,sub){ const g=M.gid; setTimeout(()=>{ if(M.gid!==g||M.away) return; let el=$('#hurtn'); if(!el){ el=document.createElement('div'); el.id='hurtn'; $('#scr-game').appendChild(el); }
    el.className='hurtn show'; el.innerHTML=`<div class="hn-bx"><span class="tag">Injury</span>${isBackup(p)?'':`<img src="${SHOT(p.id)}" alt="">`}<b>${esc(p.n)} is hurt</b><em>${esc(inj.n)}</em><span class="hn-sub">${esc(sub.n)} comes in</span><button class="btn w" id="hn-ok">Continue</button></div>`;
    const b=$('#hn-ok'), t0=performance.now();   /* (12-23) no countdown: only a tap that was already on its way when the card came up is let go */
    b.onclick=()=>{ if(performance.now()-t0>350) el.className='hurtn'; }; },450); }
  function toast(s){ const t=$('#toast'); t.textContent=s; t.className='toast show'; clearTimeout(toast.t); toast.t=setTimeout(()=>t.className='toast',2200); }
  /* (12-23) HALFTIME IS A SCREEN OF ITS OWN (v6-story.js): the quarters, the line of the game so far and its three biggest plays. The card is what is left if it can't be drawn */
  /* (12-24) a big game opens with the host's entrance (v6-story.js, v6-entry.js; which games: SHOW.size); any other goes straight on. Its people are painted while the matchup is still up; a game without one gets the warm-ups painted instead */
  function entryPrep(o){ if(typeof ENTRY!=='undefined'&&ENTRY.prep(o)) return; if(typeof STAGE!=='undefined') STAGE.ahead(); }
  function bigGame(o,go){ if(typeof STORY==='undefined'||!STORY.runout(o,go)) go(); }
  function halftime(o,cb,cb2){ if(typeof STORY!=='undefined'&&STORY.half(o,cb,cb2)) return; banner(o,cb,cb2); }
  const halfCard=()=>halftime({art:'kick',tag:'Halftime',title:`${M.score[0]} – ${M.score[1]}`,sub:`They get the ball to start the second half.`,btn:'Second half',btn2:stOK()?'Onside kick':null},()=>cpuDrive(25),()=>onside());
  function endPeriod(){
    M.pend=null; M.run=false; if(M.drill) return drillEnd(); if(M.pvp) return pvpEndPeriod();
    /* the end of the 4th, or of an overtime period */
    if(M.q===4&&!M.otS&&M.score[0]===M.score[1]) return startOT();
    if(M.q===4&&M.otS&&M.otS.playoff){ const O=M.otS; O.n++; M.clock=QLEN; M.stop=false; M.run=false; M.tos=2; M.otos=2; bug();
      /* the playoffs go on: the side with the ball keeps it into the next period */
      return banner({art:'kick',tag:'End of overtime',title:`${M.score[0]} – ${M.score[1]}`,sub:M.score[0]===M.score[1]?'Still tied. Another period.':'Not decided yet. Another period.',btn:'Play on'},()=>{ if(M.poss==='me'){ view('snap'); GAME.sit(M.yd,M.down,M.togo,0); ddMe(); } else cpuDrive(M.cyd||25); }); }
    if(M.q===2){ M.q=3; M.clock=QLEN; M.stop=false; M.tos=3; M.otos=3; M.poss='cpu'; M.cyd=25; bug();   /* the ball is theirs next, and the scoreboard's win chance says so already */
      M.pk={t:'half'}; soloCk(); return halfCard(); }
    M.q=5; bug(); final(); }
  function driveBar(mine){ $('#drive').innerHTML=`<span class="tb">${crest(mine?ME:CPU)}<span>${M.pvp&&M.pvp.spec?esc((mine?ME:CPU).name)+' ball':mine?'Your ball':'Their ball'}${M.simAll?' · simming':''}</span></span>${M.pvp||M.dyn?'<button class="btn" id="skip">Skip ahead</button>':M.simAll?'<button class="btn simall" id="simstop">Stop sim</button>':'<button class="btn" id="skip">Skip ahead</button><button class="btn simall" id="simall">Sim the rest</button>'}`;
    const sk=$('#skip'); if(sk) sk.onclick=()=>{ SIM.skip(); sk.disabled=true; };
    const sa=$('#simall'); if(sa) sa.onclick=()=>banner({tag:'Sim the rest',title:'Sim the rest of the game?',sub:'Every drive plays out on its own, yours too. You can stop it any time.',col:'var(--red)',btn:'Sim it',btn2:'Keep playing'},()=>{ M.simAll=true; SIM.skip(); driveBar(M.poss==='me'); },()=>{});
    const st=$('#simstop'); if(st) st.onclick=stopSim; }
  function stopSim(){ if(!M.simAll) return; M.simAll=false; const q=SIM.state(), p=M.pk&&M.pk.t==='sim'&&M.pk.first;
    /* (12-24) a play of yours that ends the drive, on the screen already, stands */
    if(M.poss==='me'&&!(q&&q.down>4)&&!(p&&/^(td|to|punt|fg|safety)$/.test(p.kind))){ SIM.stop(); if(q){ M.yd=q.yd; M.down=q.down; M.togo=q.togo; } M.run=false; bug(); M.pk={t:'drive'}; view('snap'); GAME.sit(M.yd,M.down,M.togo,0); ddMe(); soloCk(); toast('Your ball: you\'re back in'); }
    else { SIM.unskip(); driveBar(M.poss==='me'); toast('Sim stopped: your next drive is yours'); } }
  /* your drive, simulated: your five against their defense, the same way theirs are */
  function mySimDrive(yd,back){ if(!back) newDrive(true,yd); M.poss='me'; M.run=false; M.yd=yd; bug(); view('sim'); driveBar(true);
    const L=M.lineup&&M.lineup.length?M.lineup:DR.got.slice(0,5), off=Math.round(L.reduce((a,p)=>a+((p&&p.r)||75),0)/L.length);
    SIM.start(yd,off,r=>{ const go=(o,next)=>banner(o,()=>after(next)), on=y=>{ M.pk={t:'end',yd:y}; soloCk(); return ()=>cpuDrive(y); };
      if(r.kind==='td'){ const ok=Math.random()<.96; M.score[0]+=6+(ok?1:0); bug(); go({tag:'Touchdown',title:'Touchdown',sub:r.n+' plays.',col:'var(--green)',btn:'Kick off'},on(25)); }
      else if(r.kind==='fg'){ M.score[0]+=3; bug(); go({tag:'Field goal',title:'It\'s good',sub:r.len+' yards.',col:'var(--green)',btn:'Kick off'},on(25)); }
      else if(r.kind==='miss'){ go({tag:'Field goal',title:'No good',sub:'From '+r.len+'.',col:'var(--red)',btn:'Their ball'},on(Math.max(20,100-r.spot))); }
      else if(r.kind==='punt'){ go({tag:'Punt',title:'You punt',sub:r.len+' yards.',btn:'Their ball'},on(r.spot>=100?20:Math.max(1,100-r.spot))); }
      else if(r.kind==='to'||r.kind==='downs'){ go({tag:'Turnover',title:r.kind==='downs'?'Turnover on downs':r.call||'Turnover',sub:'Their ball.',col:'var(--red)',btn:'Their ball'},on(clamp(100-r.spot,1,99))); }
      else endPeriod(); },Object.assign({mine:true,def:M.oppD,fast:true},back?{at:back.at,first:back.first}:null)); }
  /* ── TWO OF THE SCREENS OF 12-29, each with its own switch ──
     SIM THE REST STOPS AT THE DRIVE THAT DECIDES IT. A season game that plays itself, two minutes or less to go or overtime, your ball, level or behind by
     one score: the card asks, once a game. The save already says "your ball" (t 'mine', or 'otgo' in overtime), so a closed app comes back to the question;
     the answer is what goes in the save (warn.sim). Keep simming rolls the very dice it would have rolled without the card. A try in overtime (from the 3)
     never comes through here: it runs on. */
  const SIMSTOP=true, LOWCARD=true;
  function simStop(yd){ const O=M.otS, d=M.score[1]-M.score[0]; if(!SIMSTOP||M.warn.sim||!M.lgGame||!solo()||d<0||d>8||!(O?O.college:M.q===4&&M.clock<=120)) return false;
    const said=()=>{ M.warn.sim=1; }; M.poss='me'; M.yd=yd; M.drv=null; bug(); ddSpot(yd); if($('#fld').style.display!=='none'){ view('sim'); driveBar(true); } SIM.spot(yd);   /* their drive is over, so the win bar counts yours; the line under the scoreboard is your ball, not their last down; and behind the card is your ball where the drive starts, opened again as well, not the end of theirs or the men of some other play */
    banner({keep:1,tag:O?'Overtime':'Q4 '+clk(),title:'Your ball '+('on '+mine(yd)).replace(/ /g,'\u00a0'),btn:'Take over',btn2:'Keep simming'},
      ()=>{ said(); M.simAll=false; if(!O&&M.clock<=100&&typeof STAGE!=='undefined') STAGE.soon(Math.sign(-d)||1); myDrive(yd); },
      ()=>{ said(); soloCk(); mySimDrive(yd); }); return true; }
  /* THE CARD TAKES LESS OF THE FIELD: two buttons side by side, the white one on the right where the thumb is; and a word over the title only when it says something else */
  const lowSame=o=>LOWCARD&&String(o.tag).toLowerCase()===String(o.title).toLowerCase();
  const lowBtns=o=>{ const w=`<button class="btn w">${o.btn}</button>`, b2=o.btn2?`<button class="btn b2">${o.btn2}</button>`:''; return LOWCARD&&b2?`<div class="lcb">${w}${b2}</div>`:w+b2; };
  /* A HURT STARTER KEEPS HIS LINE (user 12-07: in a head-to-head game a man who got hurt had no stats for the game).
     subSlot moves his line into M.subLog and the slot starts again for the backup. That log now goes with the drive and
     the checkpoint (sub), and comes back with them, so the tournament box credits each starter with his own plays. And
     putting the backup back in on a new drive, or on opening the game again, is only a change of man: the slot's line
     is already the backup's, so nothing is logged or cleared (it used to wipe the slot each time the game was opened). */
  function benchHurt(){ (M.out||[]).forEach(k=>{ const i=(M.lineup||[]).findIndex(p=>p&&!isBackup(p)&&keyOf(p)===k); if(i>=0){ const p=subFor(M.lineup[i].pos,M.lineup,null); M.lineup[i]=p; GAME.sub(i,p); } }); }
  const subRec=()=>(M.subLog||[]).map(x=>({i:x.i,id:x.p.id,season:x.p.season,n:x.p.n,pos:x.p.pos,s:Object.assign({},x.s)}));
  function linesFrom(d){ if(d.ps) M.ps=JSON.parse(JSON.stringify(d.ps)); if(d.sub) M.subLog=d.sub.map(x=>({i:x.i,p:{id:x.id,season:x.season,n:x.n,pos:x.pos},s:Object.assign({},x.s)})); }
  /* (12-16) WHAT YOU HAVE CALLED THIS GAME, for the defense to learn from (the engine's leanOf): one letter a play. Head to
     head it is read back from your own drives in the game, so it lasts from one turn to the next and leaving does not wipe
     it. Plays from before this have no letter of their own: it comes from what the play by play says. */
  function callOf(){ const S=GAME.S, T=M.togo, g=100-M.yd, late=(M.q===2||M.q===4)&&!M.otS&&M.clock<=120&&M.score[0]<M.score[1];
    const c=S.read&&S.read.kept?'Q':S.runCall?(S.rpoPull?'P':typeof PLAYS!=='undefined'&&PLAYS[S.call]&&PLAYS[S.call].qb?'Q':'R'):(!S.thrown&&S.carrier&&S.carrier===S.QB)?'Q':'P';
    return c!=='P'?(T<=2||g<=3?c.toLowerCase():c):(M.down>=3&&T>=7)||late?'p':'P'; }
  const codeOf=p=>p.rp||(p.ret||/^(punt|fg|pat|two|onside|ret)$/.test(p.kind)?'':/^(Run|Touchdown run)/.test(p.call||'')?'R':/^(Pass|Touchdown pass|Incomplete|Intercepted|Sacked|Strip sack)/.test(p.call||'')?'P':'');
  const pvpCalls=()=>{ const P=M.pvp, D=(P&&P.doc&&P.doc.drives)||[]; return D.filter(d=>d.by===P.role).flatMap(d=>d.plays||[]).concat((P&&P.plays)||[]).map(codeOf).join(''); };
  function pvpInit(yd){ benchHurt(); M.pvp.mine=true; M.pvp.plays=[]; M.pvp.start=yd; M.pvp.lastG=gsec(); const P=M.pvp; P.fk=Date.now().toString(36)+Math.random().toString(36).slice(2,6); P.n0=((P.doc&&P.doc.drives)||[]).length; P.fz=[]; P.fzFin=[]; P.fzBase=0; GAME.filmReset(); GAME.filmOn(true); M.pk={t:'drive'}; M.calls=pvpCalls(); }
  /* kept: head to head, the drive was already started by the return that set it up (its film is the drive's first) */
  function myDrive(yd,kept,two){ if(M.pvp){ if(kept) M.pvp.start=yd; else pvpInit(yd); } else if(M.simAll) return simStop(yd)||mySimDrive(yd); if(!M.pvp&&GAME.filmReset) GAME.filmReset(); newDrive(true,yd); M.poss='me'; M.run=false; M.yd=yd; M.down=1; M.togo=Math.min(10,100-yd); bug(); view('snap'); GAME.sit(M.yd,M.down,M.togo,0); { if(two) M.conv=true; ddMe(); soloCk(); } if(!two&&GAME.comeOn) GAME.comeOn(); }   /* the first line of a drive is in the save as well: its eight plays and the defense are not dealt again */
  const oppR=r=>r==='a'?'b':'a';
  /* a repeatable random roll from a string (FNV-1a into a small mixer) */
  const seedR=s=>{ let h=2166136261; for(const c of String(s)){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return ()=>{ h=Math.imul(h^(h>>>15),2246822507); h=Math.imul(h^(h>>>13),3266489909); h^=h>>>16; h=Math.imul(h,1597334677)+1013904223|0; return (h>>>0)/4294967296; }; };
  /* ── FILM AND CHECKPOINT (user 11-25) ─────────────────────────────────────────────────────────────────────
     Each manager has ONE film document per game (live/<ns>film_<game>_<role>), written only by him: the films of his last
     three drives (a side can have two in a row at the half or in overtime) and, while he has the ball, a checkpoint of the
     drive so far. It's rewritten after every play, so closing the app mid-drive, even before Next, can't take a play back:
     opening the game again, on any phone, picks the drive up where the last play left it. The other phone reads it once
     per drive to watch it. When the game ends each phone deletes the other side's (it has watched it all). */
  const filmId=(id,role)=>PVP_NS+'film_'+id+'_'+role, actId=(id,role)=>PVP_NS+'act_'+id+'_'+role, ckKey=id=>'gfl-pvp-ck-'+PVP_NS+'-'+id;
  async function zipJ(o){ const s=JSON.stringify(o); if(typeof CompressionStream==='undefined') return 'j:'+s;
    const buf=new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); let b=''; for(let i=0;i<buf.length;i+=0x8000) b+=String.fromCharCode.apply(null,buf.subarray(i,i+0x8000)); return 'z:'+btoa(b); }
  async function unzipJ(z){ if(!z) return null; if(z.startsWith('j:')) return JSON.parse(z.slice(2)); const bin=atob(z.slice(2)), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
    return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()); }
  async function pvpFilmSave(ck){ const P=M.pvp; if(!P||!P.fk) return; const fl=GAME.films?GAME.films():[], fk=P.fk, FZ=P.fz, FIN=P.fzFin, B=P.fzBase||0;
    for(let i=0;i<fl.length;i++){ const j=B+i; if(!FIN[j]){ try{ FZ[j]=await zipJ(fl[i]); FIN[j]=!fl[i].part; }catch(e){} } }
    const ring=(P.ring||[]).filter(x=>x.fk!==fk).slice(-2).concat([{fk,z:FZ.slice()}]); if(!ck) P.ring=ring;
    const obj={ck:ck||null,drives:ring,at:Date.now()};
    if(!ck&&P.doc&&P.doc.tour&&FZ.length) pvpPut(filmId(P.id,P.role)+'_'+fk,{fk,z:FZ.slice(),at:Date.now()},PVP_NS+'filmd').catch(()=>{});
    if(P.fput){ P.fagain=obj; return P.fput; }
    const put=async o=>{ try{ await pvpPut(filmId(P.id,P.role),o,PVP_NS+'film'); }catch(e){} if(P.fagain){ const n=P.fagain; P.fagain=null; return put(n); } };
    P.fput=put(obj).finally(()=>{ P.fput=null; }); return P.fput; }
  function pvpCk(){ const P=M.pvp; if(!P||!P.mine||!P.fk) return; const c=ckOf(P);
    try{ localStorage.setItem(ckKey(P.id),JSON.stringify(c)); }catch(e){}
    pvpFilmSave(c); }
  function ckOf(P){ return JSON.parse(JSON.stringify({fk:P.fk,n0:P.n0,start:P.start,plays:P.plays,lastG:P.lastG,pk:M.pk||{t:'drive'},at:Date.now(),
      s:{score:M.score,q:M.q,clock:M.clock,yd:M.yd,down:M.down,togo:M.togo,tos:M.tos,otos:M.otos,otS:M.otS,conv:M.conv,stop:M.stop,st:M.st,ps:M.ps,sub:subRec(),out:M.out,oout:M.oout,hurt:M.hurt,drv:M.drv,warn:M.warn,ot:M.ot}})); }
  /* LEAVING IN THE MIDDLE OF A PLAY (user 12-13: "we cant have that then people can have infinite tries"). The drive is saved
     after every play, so leaving between plays picks up where you left off; but a play, kick or return left half-way rolled
     back to the save before it, a free do-over. Now, the moment one starts, the save is rewritten as if it went badly, and
     the real result overwrites it when it comes in: a play is a lost down (6 seconds off, 4th down is over on downs), a
     two-point try, extra point or field goal is no good, a return is the touchback or fair catch, an onside kick is theirs. */
  function pvpAct(kind,o){ if(M.dyn) M.dyn.act(kind);   /* (12-23) Dynasty: the first snap makes the game count, or the kick you run back before it */ const P=M.pvp; if(!P||!P.mine||!P.fk||P.spec||P.over) return; o=o||{};
    const c=ckOf(P), s=c.s, LEFT='Left in the middle of it', rec=p=>c.plays.push(Object.assign({s:4},p));
    const clk=sec=>{ if(s.stop||(s.otS&&s.otS.college)) return; s.clock-=sec; if(s.clock<=0){ if(s.q===2||s.q>=4){ s.clock=0; s.stop=true; } else { s.q++; s.clock=QLEN; } } };
    if(kind==='snap'){ if(s.conv){ s.conv=false; rec(s.otS&&s.otS.college&&s.otS.n>=3?{from:s.yd,to:s.yd,kind:'inc',call:'Two-point try no good',sub:LEFT}:{from:s.yd,to:s.yd,kind:'two',good:false,call:'Two-point try no good',sub:LEFT}); c.pk={t:'end',yd:25,kick:KO}; }
      else { rec({from:s.yd,to:s.yd,kind:'inc',call:'Left mid-play',sub:'Counts as a lost down'}); clk(6); s.down++; c.pk=s.down>4?{t:'end',yd:100-s.yd}:{t:'drive'}; } }
    else if(kind==='fg'){ rec({from:s.yd,to:s.yd,kind:'fg',good:false,call:'No good',sub:LEFT,d:o.d}); clk(6); c.pk={t:'end',yd:Math.max(20,100-s.yd)}; }
    else if(kind==='pat'){ rec({from:85,to:85,kind:'pat',good:false,call:'Extra point no good',sub:LEFT}); c.pk={t:'end',yd:25,kick:KO}; }
    else if(kind==='onside'){ rec({from:35,to:45,kind:'onside',rec:false,call:'Onside kick',sub:'The receiving team has it'}); c.pk={t:'end',yd:55}; }
    else if(kind==='ret'){ const y=o.y; c.start=y; s.yd=y; s.down=1; s.togo=Math.min(10,100-y); rec({from:y,to:y,kind:'ret',ret:o.kind,call:o.kind==='ko'?'Touchback':'Fair catch',sub:LEFT}); c.pk={t:'drive'}; }
    else return;
    try{ localStorage.setItem(ckKey(P.id),JSON.stringify(c)); }catch(e){}
    pvpPut(actId(P.id,P.role),{ck:c,at:c.at},PVP_NS+'act').catch(()=>{}); }   /* its own small doc: no film upload at the snap */
  /* ── A SEASON GAME STAYS WHERE IT IS (12-24, the user: "you can leave a season game you're losing and play it again. - fix that") ──
     After every play, theirs as well, the whole game goes into the season's own save (LG.mid), and leaving or closing the app comes back to
     that very spot. As in head to head, the save is written as if it went badly the moment a snap, a kick or a return starts, and the real
     result goes over it; a play of theirs is saved as it is decided, before it is shown. Nothing here runs in a quick game or head to head.
     A Dynasty game is kept the same way, in Dynasty's own save: M.dyn.keep takes the pack (none in a challenge, which is one try). */
  const dynOn=()=>!!(M.dyn&&M.dyn.keep)&&!M.away&&M.q<=4;
  const solo=()=>dynOn()||!!M.lgGame&&!M.pvp&&!M.away&&M.q<=4&&typeof LG!=='undefined'&&!!LG&&!(typeof QUICK!=='undefined'&&QUICK);
  const soloPack=()=>JSON.parse(JSON.stringify({key:dynOn()?'dyn':midKey(),poss:M.poss,pk:M.pk||{t:'drive'},sta:GAME.stamina().map(v=>Math.round(v*10)/10),wind:(GAME.S&&GAME.S.home&&GAME.S.home.wind)||null,line:M.poss==='me'&&(!M.pk||M.pk.t==='drive')&&GAME.line?GAME.line():null,story:typeof STORY!=='undefined'&&STORY.keep?STORY.keep():null,
      s:{score:M.score,q:M.q,clock:M.clock,run:!!M.run,pc:M.pc,dStop:!!M.dStop,yd:M.yd,cyd:M.cyd,down:M.down,togo:M.togo,tos:M.tos,otos:M.otos,otS:M.otS,conv:M.conv,stop:M.stop,st:M.st,opp:M.opp,dst:M.dst,ps:M.ps,sub:subRec(),lineup:M.lineup,out:M.out,hurt:M.hurt,drv:M.drv,warn:M.warn,ot:M.ot,calls:M.calls,simAll:M.simAll}}));
  const soloPut=c=>{ if(dynOn()) return M.dyn.keep(c); LG.mid=c; save(); };
  function soloCk(){ if(!solo()) return; M.busy=false; soloPut(soloPack()); }
  function soloAct(kind,o){ if(!solo()||M.simAll) return; o=o||{}; const c=soloPack(), s=c.s; c.poss='me'; s.run=false;
    const clk=sec=>{ if(s.stop||(s.otS&&s.otS.college)) return; s.clock-=sec; if(s.clock<=0){ if(s.q===2||s.q>=4){ s.clock=0; s.stop=true; } else { s.q++; s.clock=QLEN; } } };
    if(kind==='snap'){ if(s.conv){ s.conv=false; c.pk={t:'end',yd:25,kick:KO}; } else { clk(6); s.down++; if(s.drv) s.drv.plays.push({y:0,k:'inc'}); c.pk=s.down>4?{t:'end',yd:100-s.yd}:{t:'drive'}; } }
    else if(kind==='fg'){ clk(6); c.pk={t:'end',yd:Math.max(20,100-s.yd)}; }
    else if(kind==='pat') c.pk={t:'end',yd:25,kick:KO};
    else if(kind==='onside') c.pk={t:'end',yd:55};
    else if(kind==='ret'){ s.yd=o.y; s.down=1; s.togo=Math.min(10,100-o.y); s.conv=false; s.drv={me:true,start:o.y,t0:gsec(),plays:[],wp0:wp({poss:'me',yd:o.y})}; c.pk={t:'drive'}; }
    else return;
    M.busy=true; soloPut(c); }
  /* one of their plays (or of yours, simmed), decided and not shown yet: the save starts again with this very play */
  function soloSim(st,p){ if(!solo()) return; M.pk={t:'sim',mine:!!st.mine,at:{yd:st.yd,down:st.down,togo:st.togo,n:st.n,form:st.form},first:p}; soloCk(); }
  /* leaving, or the phone put away, at the line: the clock and the timeouts as they are now */
  function soloKeep(away){ if(solo()&&!M.busy&&(dynOn()||LG.mid&&LG.mid.key===midKey())&&M.poss==='me'&&!M.simAll&&M.pk&&M.pk.t==='drive') soloCk(); if(away) M.away=true; }
  function soloBack(c,label){ c=JSON.parse(JSON.stringify(c));   /* a copy: the game must not write into the save behind it (a possession in overtime was counted twice) */ const s=c.s, me=M.dyn?{roster:M.lineup}:LG.teams[0], all=[...me.roster,...(me.bench||[])], who=p=>p&&(all.find(x=>keyOf(x)===keyOf(p))||p);
    Object.assign(M,{score:s.score,q:s.q,clock:s.clock,yd:s.yd,cyd:s.cyd,down:s.down,togo:s.togo,tos:s.tos,otos:s.otos,otS:s.otS||null,conv:!!s.conv,stop:!!s.stop,st:s.st,opp:s.opp,dst:s.dst,ps:s.ps,lineup:s.lineup.map(who),out:s.out||[],hurt:s.hurt||[],drv:s.drv||null,warn:s.warn||{},ot:!!s.ot,calls:s.calls||'',simAll:!!s.simAll,run:!!s.run&&c.poss==='me'&&(c.pk||{}).t==='drive',pc:s.pc!=null?s.pc:PLAYCLOCK,dStop:!!s.dStop,pend:null,busy:false,pk:c.pk,poss:c.poss,shown:null});
    linesFrom({sub:s.sub||[]}); M.subLog.forEach(x=>{ x.p=who(x.p); }); GAME.roster(M.lineup); GAME.staSet(c.sta); if(typeof STORY!=='undefined'&&STORY.back) STORY.back(c.story); M.saw=1; bug();
    const k=c.pk||{t:'drive'}, up=o=>Object.assign({tag:label||'',title:M.score[0]+' – '+M.score[1],sub:''},o), over=M.stop||(M.otS&&M.otS.college);
    /* (12-24) in Dynasty the field is there behind the card, and a kick you have already run back goes straight on to first and ten */
    if(M.dyn&&(k.t==='td'||k.t==='end'||k.t==='mine')){ view('snap'); if(k.t==='mine'&&!over&&!(k.kick&&stOK())) return after(()=>myDrive(k.yd)); GAME.bare(); }
    if(k.t==='td') return tdPend(k.body||'',k.line);
    if(k.t==='half') return halfCard();
    if(k.t==='otgo') return otGo(k.side);
    if(k.t==='otnext') return after(()=>{});
    if(k.t==='sim') return k.mine?mySimDrive(k.at.yd,k):cpuDrive(k.at.yd,null,k);
    if(k.t==='end'){ view('snap'); return banner(up({art:'kick',btn:over?'Continue':k.kick?'Kick off':'Their ball',btn2:!over&&k.kick&&stOK()?'Onside kick':null}),()=>after(()=>cpuDrive(k.yd,k.kick)),()=>after(()=>onside())); }
    if(k.t==='mine'){ const run=!over&&k.kick&&stOK(); view('snap'); return banner(up({art:k.kick==='punt'?'punt':'kick',btn:over?'Continue':run?'Return it':'Take the field',btn2:run?(k.kick==='punt'?'Fair catch':'Touchback'):null,...(run?{set:k.kick==='punt'?{kind:'punt',at:k.yd}:{kind:'ko'}}:{})}),()=>after(()=>run?recv(k.kick,k.kick==='punt'?k.yd:undefined):myDrive(k.yd)),()=>after(()=>myDrive(k.yd))); }
    if(M.stop) return after(()=>{});
    /* the same plays, the same look and the clock still running if it was; the walk back to the line he did not wait for is taken off it */
    const L=c.line; view('snap'); GAME.sit(M.yd,M.down,M.togo,L&&L.bf!=null?L.bf:0,L); ddMe(); if(M.run&&L&&L.walk) MATCH.preTick(1); }
  function pvpFilmDel(P){ try{ fetch(pvpUrl(filmId(P.id,oppR(P.role))),{method:'DELETE'}).catch(()=>{}); }catch(e){} try{ localStorage.removeItem(ckKey(P.id)); }catch(e){} }
  const pvpTag=()=>{ const T=M.pvp&&M.pvp.doc&&M.pvp.doc.tour; return esc(T&&T.lab||'Head to head'); };   /* a tournament game goes by its round */
  async function pvpMyTurn(yd,tr,kick){ const P=M.pvp; let doc=null, act=null, loc=null; try{ [doc,act]=await Promise.all([pvpGet(filmId(P.id,P.role)),pvpGet(actId(P.id,P.role)).catch(()=>null)]); }catch(e){} if(M.pvp!==P) return;
    try{ loc=JSON.parse(localStorage.getItem(ckKey(P.id))||'null'); }catch(e){}
    const D=(P.doc&&P.doc.drives)||[], ok=c=>c&&c.fk&&c.n0===D.length&&!D.some(d=>d.fk===c.fk);
    const ck=[doc&&doc.ck,act&&act.ck,loc].filter(ok).sort((a,b)=>(b.at||0)-(a.at||0))[0]||null;
    P.ring=((doc&&doc.drives)||[]).filter(x=>!ck||x.fk!==ck.fk);
    if(ck) return pvpResume(ck,((doc&&doc.drives)||[]).find(x=>x.fk===ck.fk));
    /* (12-11) a kick to you: run it back, or take the touchback or the fair catch */
    if(!tr&&kick&&stOK()){ if(kick.k==='ko') return banner({art:'kick',tag:pvpTag(),title:'Your ball',sub:'They kick off to you.'+backT(),btn:'Return it',btn2:'Touchback',set:{kind:'ko',warm:!D.length&&!(typeof STORY!=='undefined'&&STORY.big({pvp:P}))}},()=>recv('ko'),()=>myDrive(25));
      if(kick.k==='punt'&&yd>=5) return banner({art:'punt',tag:pvpTag(),title:'They punt',sub:(kick.len?kick.len+' yards, to ':'To ')+mine(yd)+'.'+backT(),btn:'Return it',btn2:'Fair catch',set:{kind:'punt',at:yd}},()=>recv('punt',yd),()=>myDrive(yd)); }
    if(!tr){ view('snap'); GAME.sit(yd,1,Math.min(10,100-yd),0); ddSpot(yd); }   /* the field behind the card, as every other game has it: opened from the list it was black */
    return banner({art:'kick',tag:tr?'Overtime '+M.otS.n:pvpTag(),title:tr?'Your try':'Your ball',sub:tr?'Two points from the 3.':`On ${mine(yd)}.`,btn:'Take the field'},()=>tr?pvpTry():myDrive(yd)); }
  function pvpResume(c,dr){ const P=M.pvp, s=c.s;
    if(s.sub) linesFrom({sub:s.sub});
    Object.assign(M,{score:s.score,q:s.q,clock:s.clock,yd:s.yd,down:s.down,togo:s.togo,tos:s.tos,otos:s.otos,otS:s.otS||null,conv:!!s.conv,stop:!!s.stop,st:s.st||M.st,ps:s.ps||M.ps,out:s.out||[],oout:s.oout||[],hurt:s.hurt||[],drv:s.drv||M.drv,warn:s.warn||{},ot:!!s.ot,run:false,pend:null,pk:c.pk,poss:'me',shown:null});
    P.mine=true; P.plays=c.plays||[]; P.start=c.start; P.lastG=c.lastG; P.fk=c.fk; P.n0=c.n0; P.fz=((dr&&dr.z)||[]).slice(); P.fzFin=P.fz.map(()=>true);
    P.fzBase=Math.max(P.fz.length,1+Math.max(-1,...P.plays.map(p=>p.f!=null?p.f:-1))); M.calls=pvpCalls(); GAME.filmReset(); GAME.filmOn(true); benchHurt(); bug();
    const k=c.pk||{t:'drive'};
    if(k.t==='td') return tdPend(k.body||'',k.line);
    if(k.t==='end') return banner({art:'kick',tag:pvpTag(),title:'Picking up where you left off',sub:'That drive is over.',btn:'Continue'},()=>after(()=>k.keep?pvpKeep(k.yd):cpuDrive(k.yd,k.kick)));
    if(M.stop) return after(()=>{});   /* (12-13) the clock ran out on the last play: the half or the game ends, no extra snap */
    view('snap'); GAME.sit(M.yd,M.down,M.togo,0); ddMe(); toast('Picking up where you left off'); }
  /* the touchdown banner, and going for two */
  /* (12-08) RETURNS AND THE ONSIDE KICK: you run back their kickoffs and punts, and after you score you can kick it onside.
     Not while simming, not in college overtime. (12-11, user: "all games ... should have all the special teams needed")
     head to head and tournaments too: the manager who receives runs it back at the start of his turn, the one who scored
     can kick onside at the end of his, and each is filmed so the other phone watches it. */
  const stOK=()=>!M.simAll&&!(M.otS&&M.otS.college)&&!!GAME.ret&&!(M.pvp&&M.pvp.spec), KO={k:'ko'};
  /* (12-10) who's back there: your fastest back or receiver, the only man on a return from your team */
  const backT=()=>{ const n=GAME.returner&&GAME.returner(); return n?' '+esc(n)+' is back to return it.':''; };
  function recv(kind,yd){ if(!stOK()) return myDrive(kind==='ko'?25:yd); M.poss='me'; bug(); view('snap'); const P=M.pvp; if(P) pvpInit(kind==='ko'?25:yd);
    if(P) pvpAct('ret',{kind,y:kind==='ko'?25:yd}); else { if(M.dyn) M.dyn.act('ret'); soloAct('ret',{y:kind==='ko'?25:yd}); }
    GAME.ret({kind,at:yd},r=>{ const nm=kind==='ko'?'Kick return':'Punt return', fI=P&&GAME.filmCount&&GAME.filmCount()?{f:(P.fzBase||0)+GAME.filmCount()-1}:{};
      if(r.td){ const line=(typeof lastN==='function'&&!/^Backup /.test(r.who)?lastN(r.who):r.who)+', '+r.len+' yards', body=r.who+' takes the '+(kind==='ko'?'kickoff':'punt')+' back '+r.len+' yards.'; M.score[0]+=6; newDrive(true,0); bug();
        if(P){ P.start=100-r.len; pvpRec({from:100-r.len,to:100,kind:'td',ret:kind,call:nm+' touchdown',sub:body.slice(0,90),...fI}); M.pk={t:'td',body,line}; pvpCk(); } else { M.pk={t:'td',body,line}; soloCk(); } return tdPend(body,line); }
      const y=r.yd;
      if(P){ P.start=y; M.yd=y; M.down=1; M.togo=Math.min(10,100-y); pvpRec({from:y-(r.n||0),to:y,kind:'ret',ret:kind,call:r.tb?'Touchback':nm,sub:r.tb?'Down in the end zone':r.n>=0?r.n+' yards':'Loss of '+(-r.n),...fI}); pvpCk(); } else { M.pk={t:'mine',yd:y}; soloCk(); }
      ddSpot(y); banner({art:kind==='ko'?'kick':'punt',tag:kind==='ko'?'Kick return':'Punt return',title:r.tb?'Touchback':r.n>=0?r.n+'-yard return':'Loss of '+(-r.n),sub:(r.tb?'Down in the end zone. ':'')+'Your ball on '+mine(y)+'.',col:r.n>=25?'var(--green)':'',btn:'Take the field'},()=>myDrive(y,!!P)); goesBy(); }); ddRet(); }
  /* (12-24) in Dynasty a card with nothing to decide goes by itself: the kick you ran back, and it is first and ten */
  function goesBy(){ if(!M.dyn||M.dyn.face) return; const b=$('#ban .btn.w'), g=M.gid, go=()=>{ if(!b||!b.isConnected||M.gid!==g||M.away||!$('#ban').classList.contains('show')) return; if(typeof ASK_UP!=='undefined'&&ASK_UP) return setTimeout(go,500); b.click(); }; setTimeout(go,1500); }
  /* their kickoff to you: run it back, or take the touchback on your 25 */
  function koBanner(o){ if(!stOK()||M.stop&&!M.otS) return banner(o,()=>after(()=>myDrive(25)));
    banner(Object.assign({},o,{sub:o.sub.replace(' Your ball on your 25.',' They kick off to you.'+backT()),btn:'Return it',btn2:'Touchback'}),()=>after(()=>recv('ko')),()=>after(()=>myDrive(25))); }
  function onside(){ if(M.drill) return drillEnd(); if(!stOK()||!GAME.onside) return cpuDrive(25,KO); view('snap'); ddSpot(35); const P=M.pvp&&M.pvp.mine?M.pvp:null; if(P) pvpAct('onside'); else soloAct('onside');
    GAME.onside(r=>{ const y=r.yd; M.poss=r.rec?'me':'cpu'; bug(); ddSpot(y);
      if(P){ pvpRec({from:35,to:y,kind:'onside',rec:!!r.rec,call:r.rec?'Onside kick, recovered':'Onside kick',sub:r.rec?'The kicking team keeps it':'The receiving team has it',...(GAME.filmCount&&GAME.filmCount()?{f:(P.fzBase||0)+GAME.filmCount()-1}:{})});
        M.pk=r.rec?{t:'end',yd:y,keep:true}:{t:'end',yd:100-y}; pvpCk(); } else { M.pk=r.rec?{t:'mine',yd:y}:{t:'end',yd:100-y}; soloCk(); }
      banner({art:'kick',tag:'Onside kick',title:r.rec?'You get it back':'They recover',sub:(r.rec?'Your':'Their')+' ball on '+mine(y)+'.',col:r.rec?'var(--green)':'var(--red)',btn:r.rec?'Take the field':'Their ball'},()=>r.rec?(P?pvpKeep(y):myDrive(y)):cpuDrive(100-y)); }); }
  /* head to head: you got your onside kick back, so the drive that scored goes to the other phone with the ball still yours,
     and a new drive of yours starts once it's in (two of yours in a row, like at the half) */
  function pvpKeep(y){ const P=M.pvp; pvpSend(P.role,y).then(()=>{ if(M.pvp===P&&!P.over&&P.doc&&P.doc.next===P.role&&!P.mine) myDrive(y); }); }
  function goTwo(yd,tg){ M.conv=true; M.run=false; M.yd=yd; M.down=1; M.togo=tg; M.pk={t:'drive'}; bug(); if(M.pvp&&M.pvp.mine) pvpCk(); view('snap'); GAME.sit(yd,1,tg,0); ddMe(); soloCk(); }
  function tdPend(body,line){ const T=line?{tag:'',title:esc(line)}:{tag:'Touchdown',title:'Touchdown'}; if(M.drill) return banner({art:'td',drive:1,tag:'Touchdown',title:'Touchdown',sub:body+(M.score[0]>M.score[1]?' That wins it.':''),col:'var(--green)',btn:M.drill.two?'Go for two':'See how you did'},()=>M.drill.two?goTwo(98,2):drillEnd());
    const C=M.otS&&M.otS.college, win=C&&M.otS.had[otKey('cpu')]&&M.score[0]>M.score[1];
    if(C&&(win||M.otS.n>=2)) return banner({art:'td',drive:1,...T,sub:body+(win?' That wins it.':' From the 2nd overtime on, it has to be two.'),col:'var(--green)',btn:win?'Final':'Go for two'},win?()=>{ M.pk={t:'end',yd:25}; if(M.pvp&&M.pvp.mine) pvpCk(); soloCk(); after(()=>{}); }:()=>goTwo(97,3));
    return banner({art:'td',drive:1,...T,sub:body,col:'var(--green)',btn:'Kick the extra point',btn2:'Go for two'},
      ()=>patKick((good,K)=>{ if(good) M.score[0]+=1; bug(); M.pk={t:'end',yd:25,kick:KO}; if(M.pvp&&M.pvp.mine){ pvpRec({from:85,to:85,kind:'pat',good,call:good?'Extra point good':'Extra point no good',sub:((K&&K.d)||32)+' yards',...kkOf(K)}); pvpCk(); } soloCk(); banner({tag:'Extra point',title:good?'It\'s good':'No good',sub:good?'Seven points on the drive.':'Wide. Six it is.',col:good?'var(--green)':'var(--red)',btn:M.otS&&M.otS.college?'Next':'Kick off',btn2:stOK()?'Onside kick':null},()=>after(()=>cpuDrive(25,KO)),()=>after(()=>onside())); }),
      ()=>goTwo(98,2)); }
  /* (12-10) you kick your own extra points on the kick meter, wind and all (user: "i want people kicking them themselves").
     Simming to the end still takes the old 96%. */
  function patKick(cb){ if(M.simAll||!GAME.pat) return cb(Math.random()<.96); if(M.pvp&&M.pvp.mine) pvpAct('pat'); else soloAct('pat'); M.pat=true; view('snap'); ddMe(); GAME.pat((good,K)=>{ M.pat=false; cb(good,K); }); }
  /* (user 12-11) how a kick went, so the other side sees it kicked: where the needle stopped, the window and the wind */
  const kkOf=K=>K&&K.pos!=null?{kk:{pos:+(+K.pos).toFixed(3),c:+(+K.c).toFixed(3),w:+(+K.w).toFixed(3),good:!!K.good,wind:K.wind?{x:+(+K.wind.x||0).toFixed(2),y:+(+K.wind.y||0).toFixed(2)}:null}}:{};
  /* THE DAILY DRILL (user 12-08): one drive, late in the 4th, from the same spot for the whole league. It starts at the snap
     with the clock, the score and the timeouts already set; whatever ends the drive (a score, a turnover, the clock) ends it. */
  function drillStart(D){ M.drill={day:D.day,yd0:D.yd,reach:D.yd,s0:D.s0,need:D.def,last:null,over:false,two:!!D.two,done:D.done,...(D.seal?{seal:D.seal,hold:D.hold}:{})}; M.q=D.q||4; M.clock=D.clock; M.score=[D.s0,D.s0+D.def];
    M.tos=D.tos; M.otos=D.otos||0; M.warn={2:1,4:1}; M.twoMin=false; if(GAME.hurtOn) GAME.hurtOn(false); bug();
    /* (12-23) a challenge brings its own card, and may start on any down (card, down, togo; q, otos, two and done go with it) */
    const off=()=>{ myDrive(D.yd); if(D.down){ M.down=D.down; M.togo=Math.min(D.togo||10,100-D.yd); bug(); GAME.sit(M.yd,M.down,M.togo,0); ddMe(); } }; if(D.card===false) return off();   /* its card was shown before the game came up (Dynasty's challenges) */
    teamsSheet(()=>banner(D.card||{art:'kick',tag:'Daily drill',title:`Down ${D.def}, ${mmss(D.clock)} left`,sub:`Your ball on your ${D.yd}, ${D.tos?D.tos+' timeout'+(D.tos===1?'':'s'):'no timeouts'}, against the ${M.oppD.season} ${esc(M.oppD.n)}, a ${TIER(M.oppD.r,1)==='legend'?'Legend':'top'} defense. ${D.def<=2?'A field goal wins it.':'You need a touchdown.'} One try.`,btn:'Take the field'},off)); }
  const DRILL_END={'Touchdown':'td','Field goal':'fg','Turnover':'to','Turnover on downs':'downs','Punt':'punt','Safety':'safety','Two-point try':'td'};
  /* what the drive came to. tag: the card it ends on, or null when the clock ran out */
  function drillRes(tag){ const D=M.drill, won=M.score[0]>M.score[1], k=DRILL_END[tag], how=k==='td'?'td':k==='fg'?(won?'fg':M.score[0]>D.s0?'fg3':'nofg'):k||'clock';
    const res={day:D.day,how,won,left:won?Math.max(0,Math.ceil(M.clock)):0,reach:how==='td'?100:D.reach,yd0:D.yd0,plays:M.drv?M.drv.plays.length:0,score:M.score.slice(),need:D.need,
      st:{comp:M.st.comp,att:M.st.att,py:M.st.py,ra:M.st.ra,ry:M.st.ry,int:M.st.int,sk:M.st.sk}};
    /* a challenge wants the drive in full: a touchdown, the two points, a good kick's yards, and the clock and timeouts it ended with */
    return D.done?Object.assign(res,{td:M.score[0]-D.s0>=6,two:M.score[0]-D.s0===8,kick:how==='fg'||how==='fg3'?117-M.yd:null,clock:Math.max(0,Math.ceil(M.clock)),tos:M.tos,ps:M.ps}):res; }
  /* (12-24) a challenge's result is told as the drive is over, before the card about it: closing the app on that card costs no star */
  const drillSeal=tag=>{ const D=M.drill; if(D&&D.seal&&!D.over&&!D.res) D.seal(D.res=drillRes(tag)); };
  function drillEnd(){ const D=M.drill; if(!D||D.over) return; const res=D.res||drillRes(D.last); D.over=true; M.run=false; M.stop=true; M.pend=null;
    if(D.done) return D.done(res);
    if(typeof drillDone==='function') drillDone(res); }
  /* (12-30) THE SCREEN STAYS ON while a drive is watched: it runs longer than a phone waits before it goes dark, and asks for no touch. here(): is that game still on.
     It is let go when the drive is over (what this hands back), when he has left (looked at a moment after every tap: Leave is one, and the film never ends once he is gone), and after two minutes without a touch. The phone takes it away itself while the page is hidden,
     so it is asked for again when he is back. A phone that says no (an old one, a low battery) is as it was.
     AN IPHONE says yes only right after a finger has come up again (going down doesn't count), and from then on remembers it. A drive that starts by itself on the waiting page has no such tap:
     so a head to head game asks at one of his taps before it and gives it straight back (litTap), and in a film the end of a tap asks as well as its start. */
  const LIT_FOR=120000, litOf=()=>{ const w=(window.LAB&&LAB.wakeOn!=null?LAB.wakeOn:1)&&navigator.wakeLock; return w&&w.request?w:null; }, litFree=l=>{ try{ const r=l.release(); if(r&&r.catch) r.catch(()=>{}); }catch(e){} }; let litLeft=6; const LITEV=['pointerdown','touchend','click'];
  async function litTap(){ const wl=litLeft>0&&M.pvp?litOf():null; if(!wl) return; litLeft--; try{ litFree(await wl.request('screen')); litLeft=0; }catch(e){} }   /* six times at the most */
  if(typeof addEventListener==='function') ['touchend','click'].forEach(e=>addEventListener(e,litTap,{capture:true,passive:true}));
  function stayLit(here){ const wl=litOf(); if(!wl) return ()=>{};
    let lock=null, asked=false, more=false, over=false, rest=null; const free=litFree, drop=()=>{ const l=lock; lock=null; if(l) free(l); };
    const ask=async()=>{ if(lock||document.hidden) return; if(asked){ more=true; return; } asked=true; more=false; let l=null; try{ l=await wl.request('screen'); }catch(e){} asked=false; if(!l){ if(more&&!over) ask(); return; } if(over||!rest||document.hidden) return free(l); lock=l; try{ l.addEventListener('release',()=>{ if(lock===l) lock=null; }); }catch(e){} };
    const on=()=>{ if(over) return; if(!here()) return end(); clearTimeout(rest); rest=setTimeout(()=>{ rest=null; drop(); },LIT_FOR); ask(); setTimeout(()=>{ if(!over&&!here()) end(); },60); }, back=()=>{ if(document.hidden) drop(); else on(); };
    const end=()=>{ if(over) return; over=true; clearTimeout(rest); rest=null; drop(); LITEV.forEach(e=>removeEventListener(e,on,true)); document.removeEventListener('visibilitychange',back); };
    LITEV.forEach(e=>addEventListener(e,on,true)); document.addEventListener('visibilitychange',back); on(); return end; }
  /* watching their drive on the field, play by play, from their film */
  /* SPECTATING (user 12-03): P.spec watches a tournament game it isn't in, as the home side (a), every drive of both teams from
     where this phone last left it, with the same 2x and Skip; it writes nothing at all. own = the home side's drive. */
  async function pvpReplay(d){ M.saw=1; const P=M.pvp, own=!!(P.spec&&d.by===P.role), hasF=!!(d.fk&&(d.plays||[]).some(p=>p.f!=null)), nm=((P.doc&&P.doc[d.by])||{}).name||''; if(!hasF) return pvpReplaySim(d,own);
    let fd=null, dr=null; if(hasF&&P.spec&&P.doc&&P.doc.tour){ try{ const k=await pvpGet(filmId(P.id,d.by)+'_'+d.fk); if(k&&k.fk===d.fk) dr=k; }catch(e){} if(M.pvp!==P) return; }
    if(hasF&&!dr){ try{ fd=await pvpGet(filmId(P.id,d.by)); }catch(e){} if(M.pvp!==P) return; dr=fd&&(fd.drives||[]).find(x=>x.fk===d.fk); } if(!dr) return pvpReplaySim(d,own);
    const dark=stayLit(()=>M.pvp===P); try{
    const b0=[...M.score], tos0=M.tos, q0=M.q; M.poss=own?'me':'cpu'; M.cyd=d.start; newDrive(own,d.start); bug(); view('snap'); $('#ctrl').style.display='none';
    $('#drive').innerHTML=`<span class="tb">${crest(own?ME:CPU)}<span>${P.spec?esc(nm)+' ball':own?'Your ball':'Their ball'}</span></span>`;
    let sp=1, skip=false, wake=null; const old=$('#rpbar'); if(old) old.remove();
    const bar=document.createElement('div'); bar.id='rpbar'; bar.innerHTML='<span class="rp-l"></span><button class="btn" id="rp-sp">2×</button><button class="btn" id="rp-sk">Skip</button>'; $('#fw').appendChild(bar);
    bar.querySelector('#rp-sp').onclick=()=>{ sp=sp===1?2:1; bar.querySelector('#rp-sp').textContent=sp===1?'2×':'1×'; GAME.filmSpeed(sp); };
    /* (user 12-10) THE TOUCHDOWN LOCK: the side that gave it up can't skip the scoring play. Skip still skips the rest of the
       drive, but the touchdown always plays, and Skip stays off until the celebration is done. A spectator can skip it all. */
    const lockTD=!P.spec, sk=bar.querySelector('#rp-sk'); let locked=false; const lock=on=>{ locked=on; sk.disabled=on; };
    sk.onclick=()=>{ if(locked) return; skip=true; if(GAME.filmPlaying()) GAME.filmAbort(); if(GAME.kickAbort) GAME.kickAbort(); if(GAME.puntAbort) GAME.puntAbort(); if(wake) wake(); };
    const nap=ms=>new Promise(res=>{ wake=res; setTimeout(res,ms); }), N=d.plays.length, NP=d.plays.filter(p=>!stPlay(p)).length; let pi=0;
    for(let i=0;i<N;i++){ if(M.pvp!==P){ bar.remove(); return; } const p=d.plays[i], tdL=lockTD&&p.kind==='td', lab=stLab(p); if(!lab) pi++;
      if(!skip||tdL){ bar.querySelector('.rp-l').textContent=(P.spec?ini(nm)+' drive':'Their drive')+(lab?' · '+lab.toLowerCase():' · play '+pi+' of '+NP); $('#dd').innerHTML='<span><b class="dn">'+(lab?lab:P.spec?esc(ini(nm))+' ball':'Their ball')+'</b></span>';   /* not the result: that's for the recap when the play ends (user 12-07) */
        /* (user 12-11: 'it played a top-down view of the miss, then the actual view') their kick plays on the kick view and
           its result stays there, the ball where it came down and the meter saying good or no good; the field doesn't cut
           back to your own set-up with its play buttons to say it again */
        if((p.kind==='pat'||p.kind==='fg')&&p.kk&&GAME.kickShow){ if(GAME.filmPlaying()) GAME.filmAbort(); view('snap'); $('#ctrl').style.display='none'; await new Promise(res=>{ wake=res; GAME.kickShow(Object.assign({},p.kk,{pat:p.kind==='pat',yd:p.from,d:p.d||(100-p.from+17),swap:!own,five:own?(M.lineup&&M.lineup.length?M.lineup:DR.got.slice(0,5)):CPU.roster}),res); });
          if(!skip) await nap(1300/sp); if(GAME.kickAbort) GAME.kickAbort();
          if(!own&&!stPlay(p)) MATCH.cpuTick(p.s||5,p); continue; }
        /* (12-23) their punt, the same one they saw: up over the field, the gunners after it, then how far it went */
        if(p.kind==='punt'&&p.pt&&GAME.puntWatch&&!skip){ if(GAME.filmPlaying()) GAME.filmAbort(); view('snap'); $('#ctrl').style.display='none'; await new Promise(res=>{ wake=res; GAME.puntWatch({yd:p.from,net:p.pt.n,run:!!p.pt.r,sd:p.pt.s,sp,swap:!own},res); });
          if(!skip&&M.pvp===P){ const el=$('#res'); el.innerHTML='<b>'+esc(p.call||'')+'</b>'+(p.sub?'<span>'+esc(p.sub)+'</span>':''); el.className='result show'; await nap(1500/sp); el.className='result'; } GAME.puntAbort();
          if(!own&&M.pvp===P) MATCH.cpuTick(p.s||5,p); continue; }
        let film=null; if(p.f!=null&&dr&&dr.z&&dr.z[p.f]){ try{ film=await unzipJ(dr.z[p.f]); }catch(e){} }
        if((!film||(skip&&!tdL))&&GAME.ground) GAME.ground.told(own,p);
        if(film&&typeof STORY!=='undefined') STORY.film(d.fk,p.f,film,!own);
        if(film&&(!skip||tdL)){ if(tdL){ lock(true); if(GAME.filmPlaying()) GAME.filmAbort(); } await new Promise(res=>{ wake=res; GAME.playFilm(film,{swap:!own,sp,keep:true,onEnd:res,five:own?(M.lineup&&M.lineup.length?M.lineup:DR.got.slice(0,5)):CPU.roster}); }); if(tdL) lock(false);
          /* a return or an onside kick has no result line of its own on the film: say how it went */
          if(!skip&&(p.kind==='ret'||p.kind==='onside')){ const el=$('#res'); el.innerHTML='<b>'+esc(p.call||'')+'</b>'+(p.sub?'<span>'+esc(p.sub)+'</span>':''); el.className='result show'; await nap(1400/sp); el.className='result'; } }
        else if(!skip||tdL){ const el=$('#res'); el.innerHTML='<b>'+esc(p.call||'')+'</b>'+(p.sub?'<span>'+esc(p.sub)+'</span>':''); el.className='result show'; await nap(1500/sp); el.className='result'; } }
      if(!own&&!stPlay(p)) MATCH.cpuTick(p.s||5,p); }
    if(GAME.filmPlaying()) GAME.filmAbort(); bar.remove(); $('#res').className='result'; view('sim'); driveBar(false);
    replayEnd(d,rOf(d,q0),P,b0,tos0,q0); }finally{ dark(); } }
  /* (12-11) the plays of a drive that aren't snaps: a two-point try, a return (a return touchdown too) and an onside kick */
  const stPlay=p=>p.kind==='two'||p.kind==='pat'||p.kind==='ret'||p.kind==='onside'||!!p.ret;
  const stLab=p=>p.kind==='two'?'Two-point try':p.kind==='pat'?'Extra point':p.kind==='onside'?'Onside kick':p.ret?(p.ret==='ko'?'Kick return':'Punt return'):null;
  function rOf(d,q0){ const PL=d.plays.filter(p=>p.kind!=='two'&&p.kind!=='pat'&&p.kind!=='ret'&&p.kind!=='onside'), L=PL[PL.length-1]||{}; if(L.kind==='td') return {kind:'td'}; if(L.kind==='fg') return {kind:L.good?'fg':'miss'}; if(L.kind==='punt') return {kind:'punt'};
    if(L.kind==='to') return {kind:'to',call:/Fumble|Strip/.test(L.call||'')?'Fumble':'Intercepted'};
    return {kind:(d.done||d.otStart||!d.after||d.after.q!==q0||d.after.clock===QLEN)?'end':'downs'}; }
  /* ── CLIPS (user 11-30): the last 1, 3 or 5 plays as a short video for the group text ────────────────────
     The Clip button on the result bar opens the three choices. The plays come off the engine's shelf (the last five
     recorded, yours and, in head to head, theirs as you watched them) and are played back on the field while a 360-wide
     canvas copies it, with the score on top, a down-and-distance card before each play and the result under it, into
     MediaRecorder. The group chat is MMS (an Android in it), which squeezes anything over about 1 MB, so the bitrate is
     set from the clip's length to land near 900 KB, and five plays run at 1.5x to keep it sharp. Nothing is stored:
     the file goes from the phone into the share sheet (or downloads on a computer). */
  const CLIP_W=360, CLIP_HD=46, CLIP_CARD=.65, CLIP_KB=900;
  const clipDD=c=>{ const st=c.F.m&&c.F.m.st; if(st) return {t:st==='ko'?'Kick return':st==='punt'?'Punt return':'Onside kick',s:''}; const d=c.F.m&&c.F.m.dd; if(!d) return {t:'',s:''}; const ord=['1st','2nd','3rd','4th'][d.d-1]||'', side=c.swap?['Their','Your']:['Your','Their'], y=d.yd;
    return {t:d.conv?'Two-point try':ord+' & '+(d.tg>=d.g?'Goal':d.tg), s:y===50?'Midfield':y<50?side[0]+' '+y:side[1]+' '+(100-y)}; };
  const clipRes=c=>{ const t=document.createElement('div'); t.innerHTML=c.F.res||''; const b=t.querySelector('b'), s=t.querySelector('span'); return {h:b?b.textContent:'',b:s?s.textContent:'',col:b&&b.style.color||'#FDFEFC'}; };
  function clipBtn(){ return '<span class="clipw">'+(typeof STORY!=='undefined'?STORY.btn():'')+'<button class="clipb" onclick="event.stopPropagation();CLIP.menu(this)">Clip</button></span>'; }
  function clipMenu(b){ const w=b.parentNode, open=w.querySelector('.clipm'); if(open){ open.remove(); return; } const n=GAME.clips().length;
    const m=document.createElement('div'); m.className='clipm'; m.innerHTML=[[1,'Last play'],[3,'Last 3 plays'],[5,'Last 5 plays']].filter(([k])=>n>=k).map(([k,l])=>'<button data-n="'+k+'">'+l+'</button>').join('');
    m.querySelectorAll('button').forEach(x=>x.onclick=e=>{ e.stopPropagation(); m.remove(); clipMake(+x.dataset.n); }); w.appendChild(m); }
  async function clipMake(n){ if(GAME.filmPlaying()) return; const list=GAME.clips().slice(-n); if(!list.length) return;
    const fc=$('#fld'), mime=['video/mp4;codecs=avc1.42E01E','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t));
    if(!mime||!fc||!fc.captureStream) return toast('Clips need a newer browser on this phone');
    const sp=n>=5?1.5:1, H0=Math.round(CLIP_W*fc.height/fc.width/2)*2, CH=CLIP_HD+H0, total=list.reduce((s,c)=>s+CLIP_CARD+(c.F.fr[c.F.fr.length-1].r/1000+.8)/sp,0)+.3;
    const bps=Math.round(Math.max(220e3,Math.min(1.5e6,CLIP_KB*1024*8*.88/total)));
    const cv=document.createElement('canvas'); cv.width=CLIP_W; cv.height=CH; cv.style.cssText='position:fixed;left:-9999px;top:0;width:1px;height:1px;'; document.body.appendChild(cv); window.__clipcv=cv;
    const x=cv.getContext('2d'), ov=document.createElement('div'); ov.className='clipov'; ov.innerHTML='<b>Making your clip</b><span class="cl-n"></span><i><em></em></i>'; $('#fw').appendChild(ov);
    $('#ctrl').classList.add('lock'); const snap=GAME.snap();
    const sc=M.score||[0,0], ab=t=>ini((t&&t.name)||''), st={card:null,res:null,i:0};
    const draw=()=>{ x.fillStyle='#0E1013'; x.fillRect(0,0,CLIP_W,CH);
      x.fillStyle='#FDFEFC'; x.font='800 17px Inter,sans-serif'; x.textBaseline='middle'; x.textAlign='left'; x.fillText(ab(ME)+'  '+sc[0],14,CLIP_HD/2); x.textAlign='right'; x.fillText(sc[1]+'  '+ab(CPU),CLIP_W-14,CLIP_HD/2);
      x.textAlign='center'; x.font='700 10px Inter,sans-serif'; x.fillStyle='rgba(255,255,255,.55)'; x.fillText('GFL SEASONS',CLIP_W/2,CLIP_HD/2);
      if(st.card){ x.fillStyle='#15181D'; x.fillRect(0,CLIP_HD,CLIP_W,H0); x.fillStyle='#FDFEFC'; x.font='800 28px Inter,sans-serif'; x.fillText(st.card.t,CLIP_W/2,CLIP_HD+H0/2-14);
        x.font='600 15px Inter,sans-serif'; x.fillStyle='rgba(255,255,255,.7)'; x.fillText(st.card.s,CLIP_W/2,CLIP_HD+H0/2+16); if(n>1){ x.font='600 11px Inter,sans-serif'; x.fillStyle='rgba(255,255,255,.45)'; x.fillText('PLAY '+st.i+' OF '+list.length,CLIP_W/2,CLIP_HD+H0/2+44); } }
      else { x.drawImage(fc,0,0,fc.width,fc.height,0,CLIP_HD,CLIP_W,H0);
        if(st.res&&GAME.filmDone()){ x.fillStyle='rgba(14,16,19,.9)'; x.fillRect(0,CLIP_HD+H0-54,CLIP_W,54); x.textAlign='left'; x.fillStyle=st.res.col; x.font='800 16px Inter,sans-serif'; x.fillText(st.res.h,14,CLIP_HD+H0-36);
          x.fillStyle='rgba(255,255,255,.75)'; x.font='500 12px Inter,sans-serif'; x.fillText(st.res.b.slice(0,52),14,CLIP_HD+H0-15); } }
      st.raf=requestAnimationFrame(draw); };
    const chunks=[]; let recd; try{ recd=new MediaRecorder(cv.captureStream(24),{mimeType:mime,videoBitsPerSecond:bps}); }catch(e){ cv.remove(); ov.remove(); $('#ctrl').classList.remove('lock'); return toast('Clips need a newer browser on this phone'); }
    recd.ondataavailable=e=>{ if(e.data&&e.data.size) chunks.push(e.data); }; const stopped=new Promise(res=>recd.onstop=res);
    draw(); recd.start(250); const nap=ms=>new Promise(res=>setTimeout(res,ms)), bar=ov.querySelector('em'), lab=ov.querySelector('.cl-n'), t0=performance.now();
    const prog=setInterval(()=>{ bar.style.width=Math.min(100,(performance.now()-t0)/10/total)+'%'; },200);
    for(let i=0;i<list.length;i++){ const c=list[i]; st.i=i+1; lab.textContent=list.length>1?'Play '+(i+1)+' of '+list.length:''; st.card=clipDD(c); st.res=null; await nap(CLIP_CARD*1000);
      st.card=null; st.res=clipRes(c); await new Promise(res=>GAME.playFilm(c.F,{swap:c.swap,sp,hold:.8,onEnd:res})); }
    await nap(300); recd.stop(); await stopped; clearInterval(prog); cancelAnimationFrame(st.raf); cv.remove(); GAME.restore(snap); $('#ctrl').classList.remove('lock');
    const type=mime.split(';')[0], blob=new Blob(chunks,{type}), file=new File([blob],'gfl-clip.'+(type==='video/mp4'?'mp4':'webm'),{type}); window.__clip={size:blob.size,type,sec:total,bps,blob};
    const kb=Math.round(blob.size/1024), can=navigator.canShare&&navigator.canShare({files:[file]});
    ov.innerHTML='<b>Clip ready</b><span class="cl-n">'+(kb>=1024?(kb/1024).toFixed(1)+' MB':kb+' KB')+'</span><div class="cl-b"><button class="btn w" id="cl-go">'+(can?'Share':'Save video')+'</button><button class="btn" id="cl-x">Done</button></div>';
    ov.querySelector('#cl-x').onclick=()=>ov.remove();
    ov.querySelector('#cl-go').onclick=async()=>{ if(can){ try{ await navigator.share({files:[file],title:'GFL Seasons'}); ov.remove(); }catch(e){ if(e&&e.name!=='AbortError') toast('Couldn\u2019t share it'); } return; }
      const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=file.name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },4000); ov.remove(); }; }
  window.CLIP={btn:clipBtn,menu:clipMenu,make:clipMake};
  function pvpRec(p){ const g=gsec(); p.s=Math.max(p.call==='Knee'?2:4,Math.round(g-M.pvp.lastG)); M.pvp.lastG=g; M.pvp.plays.push(p); }
  function pvpState(a){ const P=M.pvp; if(!a){ M.score=[0,0]; M.q=1; M.clock=QLEN; } else { M.score=[a.score[P.role]||0,a.score[oppR(P.role)]||0]; M.q=a.q; M.clock=a.clock; M.otS=a.ot?{n:a.ot.n,playoff:true,had:Object.assign({a:0,b:0},a.ot.had),...(a.ot.c?{college:true,first:a.ot.f}:{})}:null; M.ot=!!a.ot;
      if(a.tos){ if(a.tos[P.role]!=null) M.tos=a.tos[P.role]; if(a.tos[oppR(P.role)]!=null) M.otos=a.tos[oppR(P.role)]; }
      if(a.out){ if(a.out[P.role]) M.out=a.out[P.role].slice(); if(a.out[oppR(P.role)]) M.oout=a.out[oppR(P.role)].slice(); } } M.stop=false; M.shown=null; bug(); }
  function pvpSend(next,nextYd,flags){ const P=M.pvp; if(!P||!P.mine) return Promise.resolve(); P.mine=false; GAME.filmStop(); pvpFilmSave(null); try{ localStorage.removeItem(ckKey(P.id)); }catch(e){}
    const rec={k:Date.now().toString(36)+Math.random().toString(36).slice(2,6),by:P.role,fk:P.fk||null,start:P.start,plays:P.plays,next,nextYd,after:{score:{[P.role]:M.score[0],[oppR(P.role)]:M.score[1]},q:M.q,clock:M.clock,ot:M.otS?{n:M.otS.n,had:Object.assign({},M.otS.had),...(M.otS.college?{c:1,f:M.otS.first}:{})}:null,tos:{[P.role]:M.tos,[oppR(P.role)]:M.otos},out:{[P.role]:(M.out||[]).slice(),[oppR(P.role)]:(M.oout||[]).slice()}},st:M.st,ps:JSON.parse(JSON.stringify(M.ps)),sub:subRec(),done:!!(flags&&flags.done),otStart:!!(flags&&flags.ot),tr:!!(flags&&flags.tr),kick:(flags&&flags.kick)||null,plen:(flags&&flags.plen)||null};
    const go=()=>pvpAppend(P.id,rec,P.doc).then(doc=>{ P.doc=doc; P.idx=doc.drives.length; pvpSeen(P.id,P.idx); }).catch(e=>{ if(e&&(e.message==='superseded'||e.message==='over')){ if(e.message==='superseded') toast('That drive was already played on another device'); return pvpLoad(P.id).then(d=>{ if(d){ P.doc=d; if(d.status==='done') P.over=true; pvpPump(); } }); }
      toast('Couldn\u2019t send your drive · trying again'); return new Promise(res=>setTimeout(res,5000)).then(go); });
    return P.sending=go(); }
  function pvpTheirs(yd,kick){ M.poss='cpu'; bug(); const P=M.pvp; if(P.mine) pvpGone(pvpSend(oppR(P.role),yd,kick&&stOK()?{kick:kick.k,plen:kick.len||null}:null)); else pvpWait(); }
  /* (12-24, Bryan: after a kick "it cuts to the offense on the field with the option to run a play") your drive is on its way to the other phone: the ball is theirs from the tap, not from when it has landed.
     The way out comes with the landing: the list would still say it is your move */
  function pvpGone(sent){ const P=M.pvp, go=()=>{ if(M.pvp===P) pvpWait(); }; pvpWait(true); const b=$('#pv-leave'); if(b) b.style.visibility='hidden'; return sent.then(go,go); }
  /* THE NEXT GAME BESIDE LEAVE (12-30, LAB.waitNext=0 takes it out): one of your other games is your move, so the way there is one tap and no list.
     It comes from the list this phone read last: head to head only, never from a tournament game or into one, and the one that has waited longest goes first.
     PLAYED: how many drives a game had when it came to its waiting page. That list was read before you played them, so until it has read about a later one the game is not yours */
  const PLAYED=new Map(), waitNext=P=>{ if(window.LAB&&LAB.waitNext!=null&&!LAB.waitNext||P.spec||!P.doc) return null; PLAYED.set(P.id,(P.doc.drives||[]).length);
    return P.doc.tour||typeof PVP_BOX==='undefined'||!PVP_BOX?null:PVP_BOX.games.filter(x=>x.st==='active'&&!x.tour&&x.turn===pvpTid()&&x.id!==P.id&&!(PLAYED.get(x.id)>=(x.n||0))).sort((a,b)=>(a.at||0)-(b.at||0))[0]||null; };
  function pvpWait(going){ const P=M.pvp; if(!P||P.over) return; clearTimeout(P.pollT); P.waitT0=Date.now(); M.poss='cpu';
    const S=typeof STORY!=='undefined'&&STORY.wait&&!(window.LAB&&LAB.waitGame!=null&&!LAB.waitGame)?STORY:null, L=S&&!going&&P.doc&&(P.doc.drives||[])[P.idx-1]; if(L&&L.nextYd!=null){ if(L.next===P.role) M.yd=L.nextYd; else M.cyd=L.nextYd; }   /* (12-30) the board's win chance counts from where they start, as the line under it does */
    bug(); view('sim'); SIM.redraw();
    const onB=P.spec&&P.doc&&P.doc[P.doc.next]; if(onB){ M.poss=P.doc.next===P.role?'me':'cpu'; bug(); }
    $('#drive').innerHTML=`<span class="tb">${crest(onB||CPU)}<span>${P.spec?'Live':'Their move'}</span></span><button class="btn" id="pv-leave">Leave</button>`;
    const shut=()=>{ const g=$('#gmenu'); if(g) g.className='subs gm'; $('#ctrl').classList.remove('lock'); };   /* the cross's menu may be up over it: it doesn't come along */
    $('#pv-leave').onclick=()=>{ shut(); P.left=true; clearTimeout(P.pollT); pvpLeave(P.doc); };
    $('#dd').innerHTML='<span><b class="dn">'+(onB?esc(onB.name)+' ball':'Their ball')+'</b></span>'; $('#call').innerHTML=`<div style="--cc:var(--text3)"><b>Waiting for ${esc((onB||CPU).name)}</b></div>`;
    if(S) S.wait(!going);   /* THE GAME SO FAR (12-30, LAB.waitGame=0 takes it out), once the drive has landed */
    const nx=going?null:waitNext(P); if(nx){ $('#pv-leave').insertAdjacentHTML('beforebegin',`<button class="btn w" id="pv-next" aria-label="Play ${esc(nx.opp.name)}">${crest(nx.opp)}<span>Play</span></button>`);
      /* what Leave does, without the list. Until the next game stands there you are still in this one: Leave and the cross work while it loads, with the menu up it doesn't come, and when it can't be
         loaded you are where you were. Hike comes up right under this button, so a second tap of the same thumb is not for it */
      $('#pv-next').onclick=()=>{ shut(); $('#pv-next').disabled=true; P.left=true; clearTimeout(P.pollT); const still=late=>M.pvp===P&&P.left&&!P.ffing&&(late||!$('#gmenu.show'));
        const here=()=>{ if(M.pvp!==P){ if(M.pvp&&M.pvp.id===nx.id){ shut(); const g=$('#scr-game'); g.style.pointerEvents='none'; setTimeout(()=>{ g.style.pointerEvents=''; },450); } return; }
          if(P.ffing||M.q>4) return; if(!$('#scr-game.on')) return pvpQuit(); P.left=false; pvpWait(); }; pvpOpen(nx.id,still).then(here,here); }; }
    if(going) return; const poll=async()=>{ if(M.pvp!==P||P.left) return; let doc=null; try{ doc=await pvpLoad(P.id); }catch(e){} if(M.pvp!==P||P.left) return;   /* you left while it was asked: its answer would start the turn of the game you are in now all over */
      if(doc&&(doc.drives.length>P.idx||doc.status==='done')){   /* over: a forfeit ends it with no drive of its own (12-04) */ P.doc=doc; $('#call').innerHTML=''; if(S) S.wait(false); return pvpPump(); }
      const age=(Date.now()-P.waitT0)/1000; if(age>900){ $('#call').innerHTML=`<div style="--cc:var(--text3)"><b>Still their move</b></div>`; $('#drive').insertAdjacentHTML('beforeend','<button class="btn w" id="pv-again">Check again</button>'); $('#pv-again').onclick=()=>pvpWait(); return; }
      P.pollT=setTimeout(poll,age<90?20000:age<300?30000:60000); };
    P.pollT=setTimeout(poll,20000); }
  /* THEIR SIDE OF THE BOX SCORE (user 12-03): yards allowed, sacks and takeaways counted only the drives that replayed on
     this screen since it was opened. Their own drive records carry their offense's running totals, so read them from the
     latest one seen: the whole game, whichever device each drive was watched on. */
  function pvpOppSync(){ const P=M.pvp; if(!P||!P.doc) return; const D=P.doc.drives||[], o=oppR(P.role); let last=null, n=0;
    for(let i=0;i<Math.min(P.idx,D.length);i++){ if(D[i].by!==o) continue; n++; if(D[i].st) last=D[i]; }
    if(!last) return; const s=last.st, ps=last.ps||[];
    M.opp={plays:(s.att||0)+(s.ra||0)+(s.sk||0),yds:(s.py||0)+(s.ry||0),py:s.py||0,ry:s.ry||0,tdP:s.ptd||0,tdR:s.rtd||0,drives:n};
    M.dst={sk:s.sk||0,int:s.int||0,fum:ps.reduce((a,p)=>a+((p&&p.fum)||0),0)}; }
  function pvpPump(){ const P=M.pvp; if(!P||!P.doc) return; const D=P.doc.drives;
    if(P.spec){ if(P.idx<D.length) return pvpReplay(D[P.idx]); const L=D[D.length-1]; if(P.doc.status==='done'||(L&&L.done)){ pvpSeen(P.id,PVP_SEEN_ALL); M.q=5; bug(); return final(); } return pvpWait(); }
    while(P.idx<D.length&&D[P.idx].by===P.role){ const d=D[P.idx]; pvpState(d.after); if(d.st) M.st=d.st; linesFrom(d); P.idx++; pvpSeen(P.id,P.idx); }
    if(P.idx<D.length) return pvpReplay(D[P.idx]);
    const last=D[D.length-1];
    if(P.doc.status==='done'||(last&&last.done)){ M.q=5; bug(); return final(); }
    if(P.doc.next===P.role){ const yd=last?last.nextYd:25, tr=M.otS&&M.otS.college&&M.otS.n>=3; return pvpMyTurn(yd,tr,last?(last.kick?{k:last.kick,len:last.plen}:null):KO); }   /* no drive yet: the opening kickoff */
    pvpWait(); }
  function pvpReplaySim(d,own){ const P=M.pvp, b0=[...M.score], tos0=M.tos, q0=M.q; own=!!own; M.poss=own?'me':'cpu'; M.cyd=d.start; newDrive(own,d.start); bug(); view('sim'); driveBar(own);
    SIM.start(d.start,own?offR({roster:(M.lineup&&M.lineup.length?M.lineup:DR.got.slice(0,5))}):M.oppO,r=>replayEnd(d,r,P,b0,tos0,q0),{script:d.plays.filter(p=>p.kind!=='two'&&p.kind!=='pat'&&p.kind!=='ret'&&p.kind!=='onside').map(p=>Object.assign({},p)),mine:own,def:M.oppD}); }
  /* (user 12-11: their two-point try was stopped and it said "No extra point") the try after a touchdown, as the drive logged it */
  function tryLine(d,pts){ const L=d.plays||[], two=L.find(p=>p.kind==='two'), pat=L.find(p=>p.kind==='pat');
    if(two||pts===8) return two&&!two.good?'Two-point try no good.':'Two-point try good.'; if(pts===7) return 'Extra point good.'; return pat?'Extra point no good.':'No extra point.'; }
  function replayEnd(d,r,P,b0,tos0,q0){ if(M.pvp!==P) return;
    if(P.spec){ const own=d.by===P.role, nm=((P.doc&&P.doc[d.by])||{}).name||''; P.idx++; pvpSeen(P.id,P.idx); pvpState(d.after); if(own){ if(d.st) M.st=d.st; linesFrom(d); } pvpOppSync();
      const pts=own?M.score[0]-b0[0]:M.score[1]-b0[1], saf=own?M.score[1]-b0[1]:M.score[0]-b0[0], TD=own?'td':'td_them';
      const t=d.tr?{art:pts===2?TD:'kick',title:'Two-point try',sub:pts===2?'Good.':'No good.'}:pts>=6?{art:TD,title:'Touchdown',sub:tryLine(d,pts)}
        :pts===3?{art:'fg',title:'Field goal',sub:'Good.'}:saf===2?{art:'safety',title:'Safety',sub:''}:r.kind==='punt'?{art:'punt',title:'Punt',sub:''}:r.kind==='to'?{art:own?'downs':'downs_us',title:r.call==='Fumble'?'Fumble':'Intercepted',sub:''}
        :r.kind==='downs'?{art:own?'downs':'downs_us',title:'Turnover on downs',sub:''}:r.kind==='miss'?{art:'nofg',title:'Missed field goal',sub:''}:{art:'kick',title:d.done?'That\u2019s the game':'End of the half',sub:''};
      if(d.otStart){ t.title='Overtime'; t.sub='Tied after four.'; }
      stNote(d,t,nm);
      return banner(Object.assign({drive:1,tag:nm,btn:'Continue'},t),()=>halfPump(d,q0)); }
    M.opp.drives++; P.idx++; pvpSeen(P.id,P.idx); pvpState(d.after); pvpOppSync(); const them=M.score[1]-b0[1], us=M.score[0]-b0[0];
      const t=them>=6?{art:'td_them',title:'Touchdown',sub:tryLine(d,them),col:'var(--red)'}:them===3?{art:'fg',title:'Field goal',sub:'Good.',col:'var(--yellow)'}
        :us===2?{art:'safety',title:'Safety',sub:'Two points to you.',col:'var(--green)'}:r.kind==='punt'?{art:'punt',title:'They punt',sub:''}:r.kind==='to'?{art:r.call==='Fumble'?'fumble_us':'int_us',title:r.call==='Fumble'?'Fumble':'Intercepted',sub:'',col:'var(--green)'}
        :r.kind==='downs'?{art:'downs_us',title:'Turnover on downs',sub:'',col:'var(--green)'}:r.kind==='miss'?{art:'nofg',title:'Missed field goal',sub:'',col:'var(--green)'}:{art:'kick',title:d.done?'That\u2019s the game':'End of the half',sub:''};
      if(d.tr) Object.assign(t,{art:them===2?'td_them':'kick',title:'Their two-point try',sub:them===2?'Good.':'No good.',col:them===2?'var(--red)':'var(--green)'});
      if(M.q===3&&M.clock===QLEN&&!d.done) t.sub=(t.sub?t.sub+' ':'')+'Halftime.';   /* their drive ran out the half */
      if(M.tos<tos0&&M.q===q0&&!d.otStart) t.sub=(t.sub?t.sub+' ':'')+'Your defense called '+(tos0-M.tos===1?'a timeout':(tos0-M.tos)+' timeouts')+' to stop the clock ('+M.tos+' left).';
      if(d.otStart){ if(t.title==='End of the half') t.title='Overtime'; t.sub=(t.sub?t.sub+' ':'')+'Tied after four: overtime. '+(d.next===P.role?'You get the ball first.':'They get the ball first.')+(M.otS&&M.otS.college?' College rules: each team gets the ball on the other\'s 25. Outscore them and it\'s over.':' Both teams get a possession, then the next score wins.'); }
      else if(d.done&&M.ot&&t.title!=='That’s the game') t.sub=(t.sub?t.sub+' ':'')+'That ends it in overtime.';
      stNote(d,t,null); if(M.drv&&!M.otS&&!d.done&&d.next===P.role) M.drv.nx=d.nextYd;
      banner(Object.assign({drive:1,tag:'Their drive',btn:'Continue'},t),()=>halfPump(d,q0)); }
  const halfPump=(d,q0)=>q0<3&&M.q===3&&M.clock===QLEN&&!d.done?halftime({tag:'Halftime',title:`${M.score[0]} – ${M.score[1]}`,sub:'',btn:'Second half',gets:d.next===M.pvp.role?'me':'cpu'},()=>pvpPump()):pvpPump();
  function stNote(d,t,nm){ const R=(d.plays||[]).find(p=>p.ret&&p.kind==='td'), O=(d.plays||[]).find(p=>p.kind==='onside');
    if(R) t.sub=(R.ret==='ko'?'Kickoff':'Punt')+' returned for a touchdown. '+(t.sub||'');
    if(O) t.sub=(t.sub?t.sub+' ':'')+(O.rec?(nm?esc(nm)+' recover':'They recover')+' the onside kick.':(nm?'The onside kick is recovered by the other side.':'You recover their onside kick.')); }
  function pvpEndPeriod(){ const P=M.pvp;
    if(M.q===4&&M.otS){ const O=M.otS; O.n++; M.clock=QLEN; M.stop=false; M.run=false; M.tos=2; M.otos=2; bug();
      return banner({art:'kick',tag:'End of overtime',title:`${M.score[0]} – ${M.score[1]}`,sub:M.score[0]===M.score[1]?'Still tied. Another period.':'Not decided yet. Another period.',btn:'Play on'},()=>{ view('snap'); GAME.sit(M.yd,M.down,M.togo,0); ddMe(); }); }
    /* a tie after four: college overtime (a game already in the old overtime, from before v973, carries on in it above) */
    if(M.q===4&&M.score[0]===M.score[1]){ const first=Math.random()<.5?'a':'b'; M.otS={n:1,playoff:true,college:true,first,had:{a:0,b:0}}; M.ot=true; M.clock=0; M.stop=false; M.run=false; M.tos=1; M.otos=1; bug();
      if(P.mine) pvpSend(first,75,{ot:true});
      return banner({art:'kick',tag:'Overtime',title:M.score[0]+' – '+M.score[1],sub:(first===P.role?'They win the toss and defend first: your ball. ':'You win the toss and defend first. ')+'College rules: each team gets the ball on the other\'s 25. Outscore them and it\'s over.',btn:first===P.role?'Your ball':'Their ball'},()=>{ if(first===P.role) myDrive(75); else pvpWait(); }); }
    if(M.q===2){ M.q=3; M.clock=QLEN; M.stop=false; M.tos=3; M.otos=3; bug(); const T0=P.doc&&P.doc.toss, rcv=T0&&T0.first?oppR(T0.first):'b';   /* the side that didn't have the ball first (the coin toss's, from 12-10) */
      if(P.mine) pvpSend(rcv,25,stOK()?{kick:'ko'}:null); const ret=rcv===P.role&&stOK();
      return halftime({art:'kick',turn:rcv===P.role,gets:rcv===P.role?'me':'cpu',tag:'Halftime',title:`${M.score[0]} – ${M.score[1]}`,sub:rcv===P.role?'You get the ball to start the second half.'+(ret?' They kick off to you.'+backT():''):'They get the ball to start the second half.',btn:ret?'Return it':'Second half',btn2:ret?'Touchback':null,set:ret?{kind:'ko'}:null},()=>{ if(rcv===P.role){ if(ret) recv('ko'); else myDrive(25); } else pvpWait(); },()=>myDrive(25)); }
    M.q=5; bug(); if(P.mine) pvpSend(oppR(P.role),25,{done:true}); final(); }
  function cpuDrive(yd,kick,back){ if(M.drill) return drillEnd(); if(M.pvp) return pvpTheirs(yd,kick); if(M.simAll) setTimeout(()=>SIM.skip(),0); M.cyd=yd; M.poss='cpu'; if(!back) newDrive(false,yd); bug(); view('sim'); driveBar(false); const on=(y,k)=>{ M.pk={t:'mine',yd:y,kick:k||null}; soloCk(); };
    SIM.start(yd,M.oppO,r=>{ M.opp.drives++; if(M.drv&&r.kind!=='clock') M.drv.nx=r.kind==='td'||r.kind==='fg'?25:r.kind==='miss'?Math.max(20,100-r.spot):r.kind==='punt'&&r.spot>=100?20:clamp(100-r.spot,1,99);
      const go=(o,next)=>banner(o,()=>after(next));
      if(r.kind==='td'){ const OC=M.otS&&M.otS.college, d=M.score[1]+6-M.score[0], walk=OC&&M.otS.had.me&&d>0, two=OC?M.otS.n>=2:[-2,-5,1,5,-9].includes(d)&&M.q>=3||Math.random()<.06, ok=walk?false:two?Math.random()<.48:Math.random()<.96; M.score[1]+=6+(ok?(two?2:1):0); bug(); on(25,'ko');
        if(OC) return go({art:'td_them',drive:1,tag:'They score',title:'Touchdown',sub:r.n+' plays. '+(walk?'That wins it.':two?(ok?'Two-point try good.':'Two-point try stopped.'):(ok?'Extra point good.':'Extra point missed.')),col:'var(--red)',btn:walk?'Final':'Next'},()=>{});
        koBanner({art:'td_them',drive:1,tag:'They score',title:'Touchdown',sub:`${r.n} plays. ${two?(ok?'Two-point try good.':'Two-point try stopped.'):(ok?'Extra point good.':'Extra point missed.')} Your ball on your 25.`,col:'var(--red)',btn:'Your ball'}); }
      else if(r.kind==='fg'){ M.score[1]+=3; bug(); on(25,'ko'); koBanner({art:'fg',drive:1,tag:'They score',title:'Field goal',sub:`${r.len} yards, good.${M.otS&&M.otS.college?'':' Your ball on your 25.'}`,col:'var(--yellow)',btn:'Your ball'}); }
      else if(r.kind==='miss'){ const yd=Math.max(20,100-r.spot); on(yd); go({art:'nofg',drive:1,tag:'No good',title:'Missed field goal',sub:`From ${r.len}. Your ball on ${mine(yd)}.`,col:'var(--green)',btn:'Your ball'},()=>myDrive(yd)); }
      else if(r.kind==='punt'){ const yd=r.spot>=100?20:Math.max(1,100-r.spot); on(yd,r.spot<100&&yd>=5?'punt':null); if(r.spot<100&&yd>=5&&stOK()) return banner({art:'punt',drive:1,tag:'Punt',title:'They punt',sub:`${r.len} yards, to ${mine(yd)}.`+backT(),btn:'Return it',btn2:'Fair catch'},()=>after(()=>recv('punt',yd)),()=>after(()=>myDrive(yd))); go({art:'punt',drive:1,tag:'Punt',title:'They punt',sub:`${r.spot>=100?'Into the end zone, touchback':r.len+' yards'}. Your ball on ${mine(yd)}.`,btn:'Your ball'},()=>myDrive(yd)); }
      else if(r.kind==='to'){ const yd=clamp(100-r.spot,1,99); on(yd); go({art:r.call==='Fumble'?'fumble_us':'int_us',drive:1,tag:'Turnover',title:r.call==='Fumble'?'Fumble':'Intercepted',sub:`Your D/ST takes it away. Your ball on ${mine(yd)}.`,col:'var(--green)',btn:'Your ball'},()=>myDrive(yd)); }
      else if(r.kind==='downs'){ const yd=clamp(100-r.spot,1,99); on(yd); go({art:'downs_us',drive:1,tag:'Stopped',title:'Turnover on downs',sub:`Your ball on ${mine(yd)}.`,col:'var(--green)',btn:'Your ball'},()=>myDrive(yd)); }
      else endPeriod(); },back?{at:back.at,first:back.first}:undefined); }
  /* (12-23) what the stands need to know of the game: the last two minutes of a close half (or overtime), and how much of the home side has gone home:
     fourth quarter, more than two scores down, more of them each minute. mine: it is your stadium */
  function crowdView(mine){ if(!M.score) return null; const d=(M.score[1]-M.score[0])*(mine?1:-1), Q=M.qlen||420, near=Math.abs(d)<=8; let left=0;
    if(M.q===4&&!M.otS&&d>16){ const from=Q*(d>24?.85:.6); left=clamp((from-M.clock)/from,0,1)*(d>24?.72:.6); }
    return {late:!!M.otS||(lateH()&&near),left,lead:-d,end:M.otS||M.q>4?0:M.q===4?Math.max(0,M.clock):1e4}; }   /* (12-30) lead: the home side's; end: seconds left in the fourth quarter, 0 in overtime and after it, 1e4 before it */
  return {
    drivesOf:id=>PLAYED.get(id)||0,   /* how many drives a game had when you came to its waiting page: the map does not call it yours again from an old list */
    crowd:m=>crowdView(m),
    /* o: the opponent this week (the team, its defense, its offense rating, whether you're at home, the round, and whether it has to have a winner) */
    waits(){ return !!GO; }, kickOff(){ goOn(); },
    start(o){ GO=null; M.pvp=null; GAME.fresh(); M.kit=[KIT.o,KIT.d]; { const b=$('#rpbar'); if(b) b.remove(); }   /* and the bar of the drive he was watching goes with its film */
      if(typeof BACK!=='undefined') BACK.mine(o);   /* (12-24) an old team's game was still on: this one is yours */
      if(!(o&&o.pvp)&&typeof REEL!=='undefined') REEL.newGame();   /* (12-23) their plays, asked for quietly, for solo games only */ if(typeof CAST!=='undefined'&&CAST.newGame) CAST.newGame(); M.calls=''; if(GAME.staOn) GAME.staOn(!(o&&o.pvp));   /* NO STAMINA IN ANY HEAD-TO-HEAD GAME (user 12-09; tournaments since 12-01): no wear, no bars */ if(GAME.hurtOn) GAME.hurtOn(!(o&&o.pvp));   /* NO INJURIES IN ANY HEAD-TO-HEAD GAME (tournaments since 12-07; every h2h game since 12-18, user: "I thought we removed injuries from head-to-head games and tournament games" ... "Yes, turn them off"): nobody new gets hurt; a man already out of a game in progress stays out */ if(GAME.filmOn){ GAME.filmOn(true); GAME.filmReset(); }   /* every mode records, for clips (user 11-30) */ QLEN=(o&&o.qlen)||420; M.qlen=QLEN; M.out=[]; M.oout=[]; Object.assign(M,{simAll:false,q:1,clock:QLEN,score:[0,0],poss:null,yd:25,down:1,togo:10,stop:false,pend:null,toast:null,run:false,pc:PLAYCLOCK,tos:3,otos:3,dStop:false,warn:{},twoMin:false,shown:null,conv:false,pat:false,pk:null,drv:null,gid:(M.gid||0)+1,   /* (12-24) nothing of the last game: a two-point try you left stayed on for the next one */
        st:{att:0,comp:0,py:0,ptd:0,int:0,ra:0,ry:0,rtd:0,sk:0},opp:{plays:0,yds:0,py:0,ry:0,tdP:0,tdR:0,drives:0},
        ps:[0,1,2,3,4].map(()=>({att:0,comp:0,py:0,ptd:0,int:0,sk:0,car:0,ry:0,rushtd:0,tgt:0,rec:0,recy:0,rtd:0,long:0,fum:0})),dst:{sk:0,int:0,fum:0}});
      M.mustWin=!!(o&&o.mustWin); M.lgGame=!!(o&&o.lg); M.away=false; M.busy=false; M.ot=false; M.otS=null; M.drill=null;
      /* (12-23) DYNASTY (v6-dyn.js): o.dyn hears of the first snap, every play and the end; half: the game is its second half only; deal: the only plays dealt, by side. No stamina and no injuries in it */
      M.dyn=(o&&o.dyn)||null; M.deal=(o&&o.deal)||null; M.half=!!(o&&o.half); if(M.half) M.q=3; if(M.dyn){ if(GAME.staOn) GAME.staOn(false); if(GAME.hurtOn) GAME.hurtOn(false); }
      /* the five on the field are always the five you have now (the hub, a re-spin, a reload or a quick game in between can't leave an old lineup in the engine) */
      M.lineup=((o&&o.lineup)||DR.got||[]).slice(0,5); M.hurt=[]; M.subLog=[]; M.saw=0; if(M.lineup.length===5&&M.lineup.every(Boolean)) GAME.roster(M.lineup);
      if(o){ M.oppO=o.off; M.oppD=o.dst; } else { M.oppO=76+Math.floor(Math.random()*14); M.oppD=near(76+Math.random()*14); }
      GAME.setD(M.oppD); { const H={gone:(o&&o.gone)||0,event:(o&&o.event)||null,time:(o&&o.time)||['day','dusk','night'][Math.floor(Math.random()*3)],snow:!!(o&&o.snow)||(TRY_WX==='snow'&&!(o&&o.pvp)),rain:!!(o&&o.rain)||(TRY_WX==='rain'&&!(o&&o.pvp)),yr:o&&o.yr!=null?o.yr:null,cold:!!(o&&o.cold)&&!(window.LAB&&LAB.coldDay!=null&&!LAB.coldDay),arrive:(!(o&&o.pvp)&&(TRY_IN||(o&&o.arrive)))||null};   /* (12-23) arrive: weather coming in with a quarter; never head to head, where the weather is what the two managers chose */
        /* (12-11) head to head: the wind is rolled from the game's id, so both phones (and anyone watching) kick into the same one */
        if(o&&o.pvp&&o.pvp.id&&GAME.windGen) H.wind=GAME.windGen(H,seedR('wind:'+o.pvp.id)); if(o&&o.mid&&o.mid.wind) H.wind=o.mid.wind;
        GAME.setHome(Object.assign(o&&!o.home?{name:CPU.name,k:'d',logo:CPU.logo}:{name:ME.name,k:'o',logo:ME.logo},H)); if(typeof STAD!=='undefined') STAD.home(o,GAME.S.home);   /* (12-30) the home team's own kind of stadium */ } bug(); view('snap');
      if(o&&o.pvp){ const D=o.pvp.doc.drives, seen=Math.min(pvpSeenGet(o.pvp.id),D.length); M.pvp=Object.assign({idx:seen,mine:false,plays:[],lastG:0},o.pvp);
        pvpState(seen?D[seen-1].after:null); if(GAME.ground) for(let i=0;i<seen;i++) (D[i].plays||[]).forEach(p=>GAME.ground.told(D[i].by===o.pvp.role,p)); for(let i=seen-1;i>=0;i--){ if(D[i].by===o.pvp.role){ if(D[i].st) M.st=D[i].st; linesFrom(D[i]); break; } } pvpOppSync(); return seen?pvpPump():(entryPrep(o),teamsSheet(()=>bigGame(o,()=>pvpPump()))); }
      if(o&&o.drill) return drillStart(o.drill);
      if(o&&typeof o.lab==='function') return o.lab();   /* the play lab (local test page only) sets up its own snap */
      if(o&&o.mid) return soloBack(o.mid,o.label);
      entryPrep(o); teamsSheet(()=>bigGame(o,()=>banner({art:'kick',tag:o?o.label+' · Kickoff':'Kickoff',title:`${esc(ME.name)} receive`,sub:M.dyn?'':`${o?(o.home?'At home against ':'Away at '):'Against '}${esc(CPU.name)} and the ${M.oppD.season} ${esc(M.oppD.n)} defense. ${stOK()?'They kick off to you.'+backT():'Touchback: your ball on your 25.'}`,btn:stOK()?'Return it':'Take the field',btn2:stOK()?'Touchback':null,set:{kind:'ko',warm:!(typeof ENTRY!=='undefined'&&ENTRY.plan(o))}},()=>stOK()?recv('ko'):myDrive(25),()=>myDrive(25)))); },
    played(r){ M.saw=1; const S=GAME.S, kn=!!(S&&S.knee); if(kn) tick(Math.max(0,2-S.t));   /* a knee is two seconds */ const y0=r.yards||0, y=(!M.conv&&r.kind!=='td'&&r.kind!=='safety'&&r.kind!=='to'&&M.yd+y0>=100)?99-M.yd:y0, ps=M.ps, Q=ps[0], rp=S&&!M.conv&&!kn?callOf():''; M.calls=(M.calls||'')+rp;
      if(M.pvp&&M.pvp.mine&&!M.conv){ const k=r.kind==='td'?'td':r.kind==='to'?'to':r.kind==='safety'?'safety':r.kind==='inc'?'inc':y<0?'loss':(S&&S.thrown?'pass':'run');
        const thrown=!!(S&&S.thrown), runC=!!(S&&S.runCall), body=String(r.body||'').replace(/\s+/g,' ').trim().slice(0,90);
        const call=kn?'Knee':k==='td'?(thrown?'Touchdown pass':'Touchdown run'):k==='inc'?'Incomplete pass':k==='to'?(r.head||(thrown?'Intercepted':'Fumble')):k==='safety'?'Safety'
          :k==='loss'?(thrown?'Pass, '+y:runC||(S&&S.carrier&&S.carrier!==S.QB)?'Run, '+y:'Sacked, '+y):(k==='pass'?'Pass, ':'Run, ')+(y===0?'no gain':y);
        pvpRec({from:M.yd,to:r.kind==='to'?clamp(M.yd+Math.round(r.at?r.at.y:0),0,100):k==='td'?100:clamp(M.yd+(k==='inc'?0:y),0,100),kind:k,call,sub:body,rp,...(GAME.filmCount&&GAME.filmCount()?{f:(M.pvp.fzBase||0)+GAME.filmCount()-1}:{})}); }
      if(M.conv){ M.conv=false; const good=r.kind==='td'; if(good) M.score[0]+=2; bug(); if(M.pvp&&M.pvp.mine&&M.otS&&M.otS.college&&M.otS.n>=3) pvpRec({from:M.yd,to:good?100:M.yd,kind:good?'td':'inc',call:good?'Two-point try good':'Two-point try no good',sub:'',...(GAME.filmCount&&GAME.filmCount()?{f:(M.pvp.fzBase||0)+GAME.filmCount()-1}:{})});
        else if(M.pvp&&M.pvp.mine) pvpRec({from:M.yd,to:good?100:M.yd,kind:'two',good,call:good?'Two-point try good':'Two-point try no good',sub:'',...(GAME.filmCount&&GAME.filmCount()?{f:(M.pvp.fzBase||0)+GAME.filmCount()-1}:{})});   /* TWO-POINT TRIES IN THE REPLAY AND WATCH (user 12-10): saved as their own play, film and all */
        M.pk={t:'end',yd:25,kick:KO}; drillSeal('Two-point try'); M.pend=()=>banner({tag:'Two-point try',title:good?'Good':'No good',sub:M.otS&&M.otS.college?(good?'Two points.':'Stopped.'):good?'Eight points on the drive.':'Stopped short. Six it is.',col:good?'var(--green)':'var(--red)',btn:M.otS&&M.otS.college?'Next':'Kick off',btn2:stOK()?'Onside kick':null},()=>after(()=>cpuDrive(25)),()=>after(()=>onside())); if(M.pvp&&M.pvp.mine) pvpCk(); soloCk(); return; }
      if(r.injury&&typeof rollInjury==='function'){ const i=r.injury.ri, p=M.lineup&&M.lineup[i];
        if(p){ const inj=rollInjury(r.injury.big), out=injOut(inj.w), season=!M.pvp&&typeof LG!=='undefined'&&LG&&!(typeof QUICK!=='undefined'&&QUICK);
          if(season&&!isBackup(p)){ hurt(p,inj); p.sta=Math.round(GAME.stamina()[i]); }
          const sub=subFor(p.pos,M.lineup,season?LG.teams[0]:null); MATCH.subSlot(i,sub); M.hurt.push({n:p.n,inj:inj.n,out}); if(!isBackup(p)) (M.out=M.out||[]).push(keyOf(p));
          r.body+=' '+lastN(p.n)+' is hurt ('+inj.n.toLowerCase()+'). '+sub.n+' comes in.'; hurtNotice(p,inj,sub); } }
      /* each player's line */
      if(kn){} /* nobody's carry and nobody's yard */ else if(S.thrown||r.head==='Thrown away'){ Q.att++; if(S.tgt&&S.tgt.slot!=null) ps[S.tgt.slot].tgt++;
        if(S.caught&&S.catcher){ const R=ps[S.catcher.slot]; Q.comp++; Q.py+=y; R.rec++; R.recy+=y; R.long=Math.max(R.long,y); if(r.kind==='td'){ Q.ptd++; R.rtd++; } if(r.kind==='to') R.fum++; }
        if(r.head==='Intercepted') Q.int++; }
      else if(!S.carrier){ if(r.head==='Sacked'||r.head==='Strip sack'||r.kind==='safety'){ Q.sk++; if(r.kind==='to') Q.fum++; } }
      else { const C=ps[S.carrier.slot]; C.car++; C.ry+=r.kind==='safety'?-M.yd:y; if(r.kind==='td') C.rushtd++; if(r.kind==='to') C.fum++; }
      /* (12-23) A BIG NUMBER, once a man a game: his hundredth yard on the ground or in the air, his hundred and fiftieth, his two hundredth; the quarterback's three and four hundredth. A callout over him like any other, and his side of the stand gets up */
      /* (12-30) and in Dynasty first the one over all he has done for you, his tenth touchdown, his thousandth yard (dyn.mark in v6-dyn.js): one callout a play then */
      const ball=S.thrown?S.caught&&S.catcher:S.carrier, big=M.dyn&&M.dyn.mark&&GAME.mile&&ball&&!kn&&(y>0&&r.kind!=='safety'||r.kind==='td')?M.dyn.mark(M,S.thrown?[ball,S.QB]:[ball],r.kind==='to'):null;
      if(big) GAME.mile(big.text,big.p);
      else if(y>0&&GAME.mile&&r.kind!=='safety'){ const over=(s,k,at,p)=>{ const n=at.find(n=>s[k]>=n&&s[k]-y<n); if(n&&p) GAME.mile(n+' yards',p); }; if(S.thrown){ if(S.caught&&S.catcher){ over(ps[S.catcher.slot],'recy',[200,150,100],S.catcher); over(Q,'py',[400,300],S.QB); } } else if(S.carrier) over(ps[S.carrier.slot],'ry',[200,150,100],S.carrier); }
      if(kn){} else if(S.thrown||r.head==='Thrown away'){ M.st.att++; if(S.caught){ M.st.comp++; M.st.py+=y; if(r.kind==='td') M.st.ptd++; } if(r.kind==='to') M.st.int++; }
      else if(!S.carrier) M.st.sk++;
      else { M.st.ra++; M.st.ry+=r.kind==='safety'?-M.yd:y; if(r.kind==='td') M.st.rtd++; }
      if(M.drv) M.drv.plays.push({y:r.kind==='inc'||r.kind==='to'?0:r.kind==='safety'?-M.yd:y,k:r.kind==='safety'?'loss':r.kind==='td'?'td':r.kind==='to'?'to':(S.thrown||r.head==='Thrown away')?(S.caught?'pass':'inc'):S.carrier?(y<0?'loss':'run'):'loss',v:S.thrown||r.head==='Thrown away'||!S.carrier?'pass':'run',...(kn?{v:'run'}:{}),...(r.kind==='safety'?{sf:1}:{})});
      M.run=(r.kind==='gain'||r.kind==='loss')&&r.head!=='Out of bounds'&&r.head!=='Thrown away'&&!(M.otS&&M.otS.college); M.pc=PLAYCLOCK;
      if(M.twoMin){ M.twoMin=false; if(!kn){ M.run=false; M.toast='Two-minute warning'; } }
      if(r.kind==='td'){ M.score[0]+=6; bug(); M.pk={t:'td',body:r.body,...(r.line?{line:r.line}:{})}; M.pend=()=>tdPend(r.body,r.line); }
      else if(r.kind==='to'){ const abs=M.yd+Math.round(r.at?r.at.y:0), yd=abs>=100?20:clamp(100-abs,1,99); M.pk={t:'end',yd}; M.pend=()=>banner({art:r.head==='Intercepted'?'int':r.head==='Strip sack'?'strip':'fumble',drive:1,tag:'Turnover',title:r.head==='Intercepted'?'Intercepted':r.head==='Strip sack'?'Strip sack':'Fumble',sub:`Their ball on ${theirs(yd)}.`,col:'var(--red)',btn:'Their ball'},()=>after(()=>cpuDrive(yd))); }
      else if(r.kind==='safety'){ M.score[1]+=2; bug(); M.pk={t:'end',yd:35}; M.pend=()=>banner({art:'safety',drive:1,tag:'Safety',title:'Safety',sub:'Two points to them, and you kick it to them.',col:'var(--red)',btn:'Their ball'},()=>after(()=>cpuDrive(35))); }
      else { const g=r.kind==='inc'?0:y; M.yd=clamp(M.yd+g,1,99); if(M.drill) M.drill.reach=Math.max(M.drill.reach,M.yd);
        if(g>=M.togo){ M.down=1; M.togo=Math.min(10,100-M.yd); } else { M.down++; M.togo-=g; }
        /* against a knee they stop the clock while they can, in every kind of game; once they can't, the forty seconds are gone at once */
        if(kn){ M.run=false; if(M.down<=4&&!M.stop){ if(M.otos>0) theirTimeout(); else { const c=M.clock; tick(40); if(M.pvp&&M.pvp.mine){ const p=M.pvp.plays[M.pvp.plays.length-1]; p.s+=Math.round(c-M.clock); M.pvp.lastG=gsec(); } } } }
        else if((M.pvp||M.drill)&&M.run&&!M.stop&&M.otos>0&&M.down<=4&&defStop(M.score[0]-M.score[1],M.yd,M.down)) theirTimeout();
        if(M.down>4){ const yd=100-M.yd; M.pk={t:'end',yd}; M.pend=()=>banner({art:'downs',drive:1,tag:'Turnover on downs',title:kn?'Knee':'Short',sub:`Their ball on ${theirs(yd)}.`,col:'var(--red)',btn:'Their ball'},()=>after(()=>cpuDrive(yd))); }
        else { M.pk={t:'drive'}; M.pend=()=>after(()=>{ GAME.regroup(M.yd,M.down,M.togo); ddMe(); },true); } }
      if(M.dyn) M.dyn.play(M,r,kn?0:y); if(M.drill&&M.drill.seal){ const D=M.drill; if(r.kind==='td') D.two?D.hold(drillRes('Touchdown')):drillSeal('Touchdown'); else if(M.pk.t==='end') drillSeal(r.kind==='to'?'Turnover':r.kind==='safety'?'Safety':'Turnover on downs'); else if(M.stop) drillSeal(null); }
      ddMe(); bug(); if(GAME.refresh) GAME.refresh(); if(M.pvp&&M.pvp.mine) pvpCk(); soloCk(); },
    next(){ if(M.pend){ const p=M.pend; M.pend=null; p(); } }, goesOn(){ return !!M.pend&&!!M.pk&&M.pk.t==='drive'&&M.poss==='me'&&!M.stop; },   /* (12-23) the play is over and the drive isn't: another snap comes next */ act(kind,o){ pvpAct(kind,o); soloAct(kind,o); }, simmed(st,p){ soloSim(st,p); }, keep(away){ soloKeep(away); }, busy(){ return solo()&&!!M.busy; },
    _recv(k,yd){ recv(k,yd); }, _onside(){ onside(); }, _M(){ return M; }, _last(w){ return lastWord(w); }, _dd(){ ddMe(); bug(); },
    punt(){ const H=!!(M.pvp&&M.pvp.mine&&stOK()), net=H?Math.round(40+gauss()*6):Math.round(42+gauss()*5), land=M.yd+net, yd=land>=100?20:100-land, kick=H&&land<100&&yd>=5?{k:'punt',len:net}:null, sd=Math.floor(Math.random()*1e6); M.run=false; tick(10); M.pk={t:'end',yd,kick};
      if(M.pvp&&M.pvp.mine) pvpRec({from:M.yd,to:Math.min(100,land),kind:'punt',call:'Punt',sub:net+' yards',pt:{n:net,r:kick?1:0,s:sd}}); if(M.pvp&&M.pvp.mine) pvpCk(); soloCk(); drillSeal('Punt');
      const card=()=>banner({art:'punt',drive:1,tag:'Punt',title:`${net}-yard punt`,sub:land>=100?'Into the end zone: touchback. Their ball on their 20.':kick?`To ${theirs(yd)}. They can run it back.`:`Their ball on ${theirs(yd)}.`,btn:'Their ball'},()=>after(()=>cpuDrive(yd,kick)));
      if(GAME.puntShow&&!M.simAll){ const from=M.yd; GAME.puntShow({yd:from,net,run:!!kick,sd},()=>{ clearInterval(retIv); retIv=0; ddSpot(clamp(100-yd,1,99)); card(); }); ddPunt(from); } else card(); },
    kick(dist,g,K){ const good=g!=null?!!g:Math.random()<fgOdds(dist);   /* (12-08) the kick meter's result when there is one */ M.run=false; tick(6);
      if(M.pvp&&M.pvp.mine) pvpRec({from:M.yd,to:M.yd,kind:'fg',good,call:good?'Field goal good':'No good',sub:dist+' yards',d:dist,...kkOf(K)}); if(good) M.score[0]+=3; M.pk={t:'end',yd:good?25:Math.max(20,100-M.yd),...(good?{kick:KO}:{})}; if(M.pvp&&M.pvp.mine) pvpCk(); soloCk(); drillSeal('Field goal');
      if(good){ bug(); banner({art:'fg',drive:1,tag:'Field goal',title:'It\'s good',sub:`${dist} yards. Three points.`,col:'var(--green)',btn:'Kick off',btn2:stOK()?'Onside kick':null},()=>after(()=>cpuDrive(25,KO)),()=>after(()=>onside())); }
      else { const yd=Math.max(20,100-M.yd); banner({art:'nofg',drive:1,tag:'Field goal',title:'No good',sub:`${dist} yards, wide. Their ball on ${theirs(yd)}.`,col:'var(--red)',btn:'Their ball'},()=>after(()=>cpuDrive(yd))); } },
    meTick(s,p){ const ps=M.ps, Q=ps[0], y=p.to-p.from, pick=()=>{ const w=[0,.18,.3,.3,.22], R=Math.random()*1; let a=0; for(let i=1;i<5;i++){ a+=w[i]; if(R<a) return i; } return 2; };
      if(M.drv&&p.kind!=='punt'&&p.kind!=='fg') M.drv.plays.push(p.kind==='safety'?SAF(p):{y:p.kind==='to'||p.kind==='inc'?0:y,k:p.kind==='td'?'td':p.kind==='loss'?'loss':p.kind,v:aired(p)});
      if(p.call==='Knee'){} /* nobody's carry, whoever watches */
      else if(p.kind==='pass'||(p.kind==='td'&&p.via==='pass')){ const i=pick(); Q.att++; Q.comp++; Q.py+=y; ps[i].tgt++; ps[i].rec++; ps[i].recy+=y; ps[i].long=Math.max(ps[i].long,y); M.st.att++; M.st.comp++; M.st.py+=y; if(p.kind==='td'){ Q.ptd++; ps[i].rtd++; M.st.ptd++; } }
      else if(p.kind==='inc'){ const i=pick(); Q.att++; ps[i].tgt++; M.st.att++; }
      else if(p.kind==='loss'&&p.call==='Sacked'){ Q.sk++; M.st.sk++; }
      else if(p.kind==='to'){ if(p.call==='Fumble'){ ps[1].fum++; } else { Q.att++; Q.int++; M.st.att++; M.st.int++; } }
      else if(p.kind==='run'||p.kind==='loss'||(p.kind==='td'&&p.via!=='pass')){ const i=Math.random()<.82?1:0; ps[i].car++; ps[i].ry+=y; M.st.ra++; M.st.ry+=y; if(p.kind==='td'){ ps[i].rushtd++; M.st.rtd++; } }
      tick(s); },
    cpuTick(s,p){ M.opp.plays++; if(M.drv&&p.kind!=='punt'&&p.kind!=='fg') M.drv.plays.push(p.kind==='safety'?SAF(p):{y:p.kind==='to'||p.kind==='inc'?0:p.to-p.from,k:p.kind==='pass'||p.kind==='inc'||p.kind==='run'||p.kind==='loss'||p.kind==='td'||p.kind==='to'?p.kind:'run',v:aired(p)}); if(p.call==='Sacked') M.dst.sk++; if(p.kind==='to') M.dst[p.call==='Fumble'?'fum':'int']++; if(p.kind!=='punt'&&p.kind!=='fg'&&p.kind!=='to'&&p.call!=='Knee'){ const g=p.to-p.from, pass=p.kind==='pass'||p.kind==='inc'||p.call==='Sacked'||(p.kind==='td'&&p.via==='pass'); M.opp.yds+=g; if(pass) M.opp.py+=g; else M.opp.ry+=g; }
      if(p.kind==='td') M.opp[p.via==='pass'?'tdP':'tdR']++;
      const kn=p.call==='Knee';   /* their knee: the seconds and the timeout are the ones it really took on their phone */
      if(kn||M.pvp) M.dStop=false; else if(M.dStop){ s=Math.min(s,5+Math.round(Math.random()*3)); M.dStop=false; }   /* (12-30, round 6) and so are all of the other manager's: a side ahead late used to be given 32 seconds a play here, so his clock ran out faster on your phone than it had on his, and jumped back on the card */
      else if(M.q===4&&!M.otS&&M.score[1]>M.score[0]&&M.clock<=300&&p.kind!=='inc') s=Math.max(s,32+Math.round(Math.random()*6));
      const before=M.clock; tick(s);
      const live=(p.kind==='run'||p.kind==='pass'||p.kind==='loss')&&!M.stop, warned=(M.q===2||M.q===4)&&before>120&&M.clock<=120;
      /* an incompletion stops the clock until the next snap: late in a half that's no runoff at all */
      if(p.kind==='inc'&&(M.q===2||M.q===4)&&M.clock<=300&&!M.stop) M.dStop=true;
      if(kn){ M.twoMin=false; if(s<30&&!M.stop&&M.tos>0&&p.dn<4){ M.tos--; toast('Your defense calls timeout · '+M.tos+' left'); bug(); } }
      else if(warned){ M.twoMin=false; toast('Two-minute warning'); if(live) M.dStop=true; }
      else if(live&&M.tos>0&&p.dn!=null){ const g=p.to-p.from, nd=g>=p.tg?1:p.dn+1;
        if(nd<=4&&defStop(M.score[1]-M.score[0],p.to,nd)){ M.tos--; M.dStop=true; toast('Your defense calls timeout · '+M.tos+' left'); bug(); } } },
    stopped(){ return M.stop; },
    /* for the story (v6-story.js) */
    wpAt(o){ return wp(o); }, cols(){ return barCols(); }, gsec(){ return gsec(); }, unzip(z){ return unzipJ(z); }, zip(o){ return zipJ(o); }, rows(){ return boxRows(); },
    /* the clock runs during a play, in game time */
    liveTick(dt){ if(M.poss==='me'&&!M.conv) tick(dt); }   /* a two-point try takes no time off (user 12-01) */,
    /* and between plays while it's running: six game seconds for every real one, until the play clock is used up, except while
       the players walk back to the line, which runs in real time (user 12-03). Not while
       the result of the play is up: the play clock starts when you tap Next (user 11-25) */
    preTick(dt){ if(M.poss!=='me'||!M.run||M.stop||M.pend||(typeof subsUp==='function'&&subsUp())||   /* (12-24, Bryan) nor while Subs is open */
        $('#ban').classList.contains('show')) return;
      const g=Math.min(dt*(GAME.S.phase==='regroup'?REGROUP:RUNOFF),M.pc), q=M.q; M.pc-=g; tick(g);
      if(M.twoMin){ M.twoMin=false; M.run=false; toast('Two-minute warning'); }
      if(M.q!==q){ M.run=false; if(M.toast){ toast(M.toast); M.toast=null; } }
      if(M.stop){ M.run=false; return endPeriod(); }
      if(M.pc<=0) M.run=false;
      if(!M.run){ ddMe(); bug(); GAME.refresh(); } },
    clockUI(){ return {run:M.run&&M.poss==='me'&&!M.stop, tos:M.tos, canSpike:M.run&&M.down<4&&!M.stop, knee:mayKneel()}; },
    teams(){ teamsSheet(); }, team(i){ teamWheel(i); },
    /* forfeit, from the ✕ menu once confirmed (12-04): saved, then the final screen as it stood */
    forfeit(){ const P=M.pvp; if(!P||P.spec||P.ffing) return Promise.resolve(); P.ffing=true; P.left=true; clearTimeout(P.pollT);
      return pvpForfeit(P).then(doc=>{ P.ffing=false; P.left=false; P.mine=false; P.doc=doc; P.idx=doc.drives.length; const sc=doc.score||{}; M.score=[sc[P.role]||0,sc[oppR(P.role)]||0];
        try{ SIM.stop(); }catch(e){} GAME.show(false); const bn=$('#ban'); if(bn) bn.className='banner'; $('#scr-game').classList.remove('ban'); $('#fw').style.removeProperty('--lift'); M.q=5; bug(); final(); })
        .catch(()=>{ P.ffing=false; P.left=false; toast('Couldn\u2019t forfeit · try again'); }); },
    timeout(){ if(!(M.poss==='me'&&M.run&&M.tos>0&&!M.stop)) return; M.tos--; M.run=false; toast('Timeout · '+M.tos+' left'); ddMe(); bug(); GAME.refresh(); },
    spike(){ if(!(M.poss==='me'&&M.run&&M.down<4&&!M.stop)) return; tick(1); M.run=false; M.down++; M.ps[0].att++; M.st.att++; toast('Spiked: the clock stops');
      if(M.stop) return endPeriod(); GAME.sit(M.yd,M.down,M.togo); ddMe(); bug(); },
    ddThem, M,
    subSlot(i,p){ const out=M.lineup[i], s=M.ps[i]; if(out&&Object.values(s).some(v=>v)) (M.subLog=M.subLog||[]).push({p:out,s:{...s},i});
      M.ps[i]={att:0,comp:0,py:0,ptd:0,int:0,sk:0,car:0,ry:0,rushtd:0,tgt:0,rec:0,recy:0,rtd:0,long:0,fum:0}; M.lineup[i]=p; GAME.sub(i,p); } };
  /* the box score: the five on the field at the end, then each starter who left the game with his own line (user 12-07:
     a man who got hurt used to vanish from it), then the D/ST */
  function boxRows(){ const L=M.lineup&&M.lineup.length===5?M.lineup:DR.got.slice(0,5), rows=L.map((p,i)=>[p,M.ps[i]]).filter(r=>r[0]&&r[1]), on=new Set(L.filter(Boolean).map(keyOf));
    const D0=M.pvp&&M.pvp.doc&&M.pvp.doc[M.pvp.role], pool=[...DR.got.slice(0,5),...((D0&&D0.team&&D0.team.five)||[])].filter(Boolean), gone={};
    (M.subLog||[]).forEach(x=>{ const p=x.p; if(!p||isBackup(p)||on.has(keyOf(p))) return; const k=keyOf(p), g=gone[k]||(gone[k]={p:pool.find(q=>keyOf(q)===k)||p,s:{att:0,comp:0,py:0,ptd:0,int:0,sk:0,car:0,ry:0,rushtd:0,tgt:0,rec:0,recy:0,rtd:0,long:0,fum:0}});
      Object.keys(g.s).forEach(f=>{ const v=(x.s&&x.s[f])||0; g.s[f]=f==='long'?Math.max(g.s[f],v):g.s[f]+v; }); });
    Object.values(gone).forEach(g=>rows.push([g.p,g.s,(M.out||[]).includes(keyOf(g.p))?'hurt':'subbed out']));
    if(DR.got[5]) rows.push([DR.got[5],null]); return rows; }
  /* (12-30) HOW IT ENDED, for the scene after the whistle: did the last play of this game take the lead, or keep it, or was it overtime? Then who did it: {n: 'o' yours or 'd' theirs, num, si: his skin, k}.
     null: it was over before that. Read off the story's list of plays (v6-story.js), which every kind of game has, one on two phones too, and from the score.
     Took it: that side's last points are at least what it won by. Kept it: the other side had the ball within a score and within 50 yards (a field goal that missed: within three; a two that failed: within two), and it did not get there */
  function lastWord(w){ const P=((typeof STORY!=='undefined'&&STORY.game)||{}).plays||[], p=P[P.length-1], q=P[P.length-2]||{}, W=w>0?0:1, D=Math.abs(M.score[0]-M.score[1]), OT=!!(M.otS||M.ot); if(!w||!p) return null;
    const td=x=>/ TD$|^TD /.test(x.what||''), worth=x=>td(x)?7:x.what==='Field goal'?3:x.what==='Two points'||x.what==='Safety'?2:0, two=/^Two-point/.test(p.what)||p.what==='Two points', by=p.by===W;
    let man=null, k=''; if(by&&worth(p)&&D<=worth(p)+(two&&q.by===W&&td(q)?6:0)){ k='took'; man=p; } else if(two&&!by&&q.by===W&&td(q)&&D<=6){ k='took'; man=q; }
    else if(p.what!=='Knee'){ const d=M.drv, at=d?d.start+d.plays.slice(0,-1).reduce((a,x)=>a+(x.y||0),0):0;
      if(by?/^Two-point/.test(p.what)?D<=2:/^(4th down stop|Interception|Forced fumble|Strip sack|Sack|Incomplete)$/.test(p.what)&&D<=8&&at>=50:td(p)?D<=2:p.what==='Missed field goal'?D<=3:/^(Run|Catch|Pass)$/.test(p.what)&&D<=8&&at>=50){ k='kept'; man=by?p:null; } }
    if(!k){ if(!OT) return null; k='ot'; man=by?p:null; } if(OT) k='ot';
    const five=(W?(CPU&&CPU.roster)||[]:M.lineup||[]).slice(0,5), sh=n=>typeof STORY!=='undefined'&&STORY._t&&STORY._t.short?STORY._t.short(n):n, fg=man&&man.what==='Field goal', i=fg?1:man&&worth(man)&&man.what!=='Safety'?five.findIndex(x=>x&&sh(x.n)===man.who):-1, c=five[i], sk=c&&(c.sk!=null?c.sk:((typeof POOL!=='undefined'&&POOL.find(x=>x.id===c.id))||{}).sk);
    return {n:W?'d':'o',num:fg?3:i<0?50:[15,28,13,16,81][i],si:sk!=null?sk:((man&&String(man.who||'').length||0)+D)%7,k}; }
  function final(){
    if(M.pvp&&!M.pvp.spec){ const P=M.pvp; pvpFilmDel(P); Promise.resolve(P.sending).then(()=>{ if(P.doc&&(P.doc.status==='done'||P.doc.drives.some(d=>d.done))){ pvpMarkSeen(Object.assign({},P.doc,{status:'done'}));
      if(P.doc.tour&&typeof tourReportGame==='function') tourReportGame(P.doc).catch(()=>{}); } }).catch(()=>{}); }
    /* a playoff game can't end level: overtime, and a field goal wins it */
    if(M.mustWin&&M.score[0]===M.score[1]&&!M.otS){ const w=Math.random()<.5+((DR.got.slice(0,5).reduce((s,p)=>s+p.r,0)/5)-M.oppO)/60?0:1; M.score[w]+=3; M.ot=true; bug(); }
    /* the BFT ended it (12-08): final at the score saved, every stat as of the last drive in; a drive this phone was still
       playing never counted. Level, it goes to side a (the higher seed). */
    const EN=!!(M.pvp&&M.pvp.doc&&M.pvp.doc.status==='done'&&M.pvp.doc.end);
    if(EN){ const P=M.pvp, D=P.doc.drives||[], L=D[D.length-1]; if(L&&L.after) pvpState(L.after); else M.score=[0,0];
      if(!P.spec) for(let i=D.length-1;i>=0;i--) if(D[i].by===P.role){ if(D[i].st) M.st=D[i].st; linesFrom(D[i]); break; } }
    const SP=!!(M.pvp&&M.pvp.spec), [a,b]=M.score, FD=M.pvp&&M.pvp.doc, FF=FD&&FD.status==='done'&&FD.ff, ffMe=FF&&FF===M.pvp.role;
    const up=a>b||(EN&&a===b&&M.pvp.role==='a'), dn=a<b||(EN&&a===b&&M.pvp.role!=='a');
    /* a forfeit (12-04): a loss for whoever forfeited, whatever the score */
    const res=FF?(SP?esc((FD[FF]&&FD[FF].name)||'They')+' forfeited':ffMe?'You forfeited':esc(CPU.name)+' forfeited'):(SP?(up?ME.name+' win':dn?CPU.name+' win':'A tie'):(up?'You win':dn?'You lose':'A tie'))+(M.ot?' in overtime':''),
      col=FF?(SP?'var(--text2)':ffMe?'var(--red)':'var(--gold)'):up?'var(--gold)':dn?'var(--red)':'var(--text2)', s=M.st;
    const show=()=>{ screen('final'); if(typeof SND!=='undefined'&&!SP) SND.over(up,!!(GAME.S&&GAME.S.home&&GAME.S.home.k==='d'),ME.name,CPU.name);
    $('#scr-final').innerHTML=`<div class="champ" style="--fc:${col}"><div class="fade"><div class="dots"></div></div>
      <span class="tag" style="position:relative;color:${col}">${FF?'Forfeit':EN?'Final · ended early':'Final'}</span><h3>${res}</h3>
      <div class="fs"><div>${crest(ME)}<b>${a}</b><span>${esc(ME.name)}</span></div><div>${crest(CPU)}<b>${b}</b><span>${esc(CPU.name)}</span></div></div>
      <div class="box">
        <div><span class="tag">Passing</span><b>${s.comp}/${s.att}, ${s.py} yds</b><span>${s.ptd} TD · ${s.int} INT · ${s.sk} sacked</span></div>
        <div><span class="tag">Rushing</span><b>${s.ra} for ${s.ry} yds</b><span>${s.rtd} TD</span></div>
        <div><span class="tag">Their offense</span><b>${M.opp.plays} plays, ${M.opp.yds} yds</b><span>${M.opp.drives} drive${M.opp.drives===1?'':'s'} against ${SP?esc(ME.name)+'’s':'your'} ${DR.got[5]?esc(DR.got[5].n):''} D</span></div>
      </div>
      <div class="tag" style="position:relative;align-self:flex-start;margin-top:4px">Box score</div>
      <div class="pbox">${boxRows().map(([p,s,tag])=>{ const d=M.dst; let a='',b='';
        if(p.pos==='QB'){ a=`${s.comp}/${s.att} · ${s.py} yds · ${s.ptd} TD · ${s.int} INT`; b=`${s.sk} sacked · ${s.car} rushes, ${s.ry} yds${s.rushtd?' · '+s.rushtd+' TD':''}${s.fum?' · '+s.fum+' fumble':''}`; }
        else if(p.pos==='RB'){ a=`${s.car} carries · ${s.ry} yds · ${s.rushtd} TD`; b=`${s.rec} catches · ${s.recy} yds${s.fum?' · '+s.fum+' fumble':''}`; }
        else if(p.pos==='D/ST'){ a=`${d.sk} sacks · ${d.int} INT · ${d.fum} fumbles`; b=`${M.score[1]} points · ${M.opp.yds} yds allowed`; }
        else { a=`${s.rec} of ${s.tgt} · ${s.recy} yds · ${s.rtd} TD`; b=s.rec?`long ${s.long}${s.fum?' · '+s.fum+' fumble':''}`:'no catches'; }
        return `<div class="t-${TIER(p)}${PURP(p)}">${p.pos==='D/ST'?nflImg(p.n):String(p.id).startsWith('bk-')?'<span class="ini">B</span>':`<img src="${SHOT(p.id)}" alt="">`}<span><b>${esc(p.n)}</b><em>${p.pos}${p.season?' · '+p.season:''}${p.r!=null?' · '+p.r:''}${tag?' · '+tag:''}</em><i>${a}</i><i>${b}</i></span></div>`; }).join('')}</div>
      ${typeof shareButton==='function'&&!SP?shareButton('game','Share this result'):''}<div class="fin-go">${typeof QUICK!=='undefined'&&QUICK&&typeof DRILL!=='undefined'&&!DRILL&&QLAST&&!M.pvp||M.pvp&&!SP&&!(FD&&FD.tour)&&typeof pvpReOn==='function'&&pvpReOn()?'<button class="btn w" id="rematch">Rematch</button>':''}<button class="btn w" id="again">${typeof QUICK!=='undefined'&&QUICK?(localStorage.getItem('gfl-season-v1')?'Back to the season':'Play again'):typeof LG!=='undefined'&&LG?'Back to the season':'Play again'}</button></div></div>`;
    if(typeof STORY!=='undefined') STORY.final({res,col,up,dn,FF,EN,SP});   /* (12-23) the winner first, the quarters, the line of the game and its player */
    if(typeof shareWarm==='function'&&!SP){ let d=null, w=0; const go=()=>{ d=d||gameShareData(M); if(typeof STAGE!=='undefined'&&STAGE.on){ w=1; return setTimeout(go,900); } if(!w||$('#scr-final').classList.contains('on')) shareWarm('game','g'+Date.now(),()=>cardGame(d)); }; setTimeout(go,0); }   /* (12-30) not while the last scene runs: on a slow phone drawing it held the field still for three seconds, and the men who run in were never seen running */
    /* a quick game goes in no book; a season game does */
    if(M.pvp){ const tr=!!(M.pvp.doc&&M.pvp.doc.tour)&&typeof tourOpen==='function'; $('#again').textContent=tr?'Back to the tournament':'Back to your games'; $('#again').onclick=(d=>()=>pvpLeave(d))(M.pvp.doc); const re=$('#rematch'); if(re){ $('#again').classList.remove('w'); re.onclick=(d=>()=>pvpRematch(re,d))(M.pvp.doc); } return; }
    if(M.dyn) return M.dyn.end(M);   /* (12-23) Dynasty takes it from here: the yards, the stickers, the star */
    if($('#rematch')){ $('#rematch').onclick=e=>{ e.currentTarget.disabled=true; quickRematch(); }; $('#again').classList.remove('w'); }
    if(typeof QUICK!=='undefined'&&QUICK) $('#again').onclick=()=>quickDone();
    else if(typeof LG!=='undefined'&&LG){ seasonFinal(M); $('#again').onclick=()=>seasonContinue(); }
    else $('#again').onclick=()=>{ DR.i=0; DR.got=[]; screen('match'); }; };
    show();
    /* (12-23) everything is written down by now; before you see it, three seconds of the two teams on the field (v6-stage.js): not when somebody gave up, nor for a game that is only being looked at again */
    if(typeof STAGE!=='undefined'&&!SP&&!FF&&!EN&&!M.simAll&&!(M.drill&&!M.drill.over)&&(!M.pvp||M.pvp.mine||M.saw)){ const t=$('#toast'); if(t) t.className='toast'; const w=up?1:dn?-1:0; let by=null; try{ by=M.drill?null:lastWord(w); }catch(e){ console.error(e); } STAGE.after(w,by); }   /* whose ball it was is over with the game */
  }
}
