/* ═══ A HOME WITH ONE PLACE LARGE ═══ (12-31, one of three: MAP says which) Like choosing a mode in a console football game: the chosen place fills the width under a night sky in its colour, its name, what is on
   there and one button under it; all six stand small in a row at the foot. It opens on what is next (facts().at); a tap at the foot, a swipe on the picture or an arrow key changes it. The choice is there at
   once: the building slides over behind it.
   What is on comes from MAP.facts(), what a tap does from MAP.DO: no read of its own. The pictures (art2/pl-*, pd-*) are one drawing in three sizes, always shown at whole multiples. */
const MODES=(()=>{
const KEYS=['season','dyn','h2h','tour','back','hist'], COL={season:'#FF8E1C',dyn:'#3FCF8E',h2h:'#FF5A67',tour:'#B56BFF',back:'#2BC4C4',hist:'#E9E2D0'}, BLUE='#4C9EFF';
/* the drawings: wide and high in their own pixels. The largest that goes in is taken; each pixel is k css pixels wide */
const ART={'':{season:[176,115],dyn:[176,102],h2h:[176,117],tour:[176,113],back:[128,82],hist:[128,85]},'-s':{season:[148,96],dyn:[148,86],h2h:[148,98],tour:[148,95],back:[108,69],hist:[108,72]},'-l':{season:[200,130],dyn:[200,116],h2h:[200,132],tour:[200,129],back:[146,93],hist:[146,97]}};
const DOCK={season:[60,39],dyn:[60,35],h2h:[60,40],tour:[60,39],back:[46,29],hist:[46,31]};
const SETS=[['-l',3],['',3],['-l',2],['',2],['-s',2],['-l',1],['',1]];
const SHORT={season:'GFL Season',dyn:'Dynasty',h2h:'Head to head',tour:'Tournament',back:'Run it back',hist:'Seasons History'};
const root=()=>document.querySelector('#scr-match>.hd'), $h=s=>{ const r=root(); return r&&r.querySelector(s); }, calm=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
let D0=null, NOW='', CH='season', HIS=false, SET=['',2], DIM=null, MOVED=0, HELD=false, COLS=8, ROWS=1;

/* ── WHAT A PLACE SAYS AND DOES ── one main button; beside it, smaller, the other thing one can do there */
function acts(k,D){ const G=D.h2h&&D.h2h[0], T=D.my;
  if(k==='season') return D.live?[{t:'Continue',do:'cont',id:'bt-cont'},{t:'New season',do:'new',id:'bt-new'}]:[{t:'New season',do:'new',id:'bt-new'},D.has?{t:'Open',do:'cont',id:'bt-cont'}:null];
  if(k==='dyn') return [{t:D.at==='dyn'?D.go.t:D.lit.dyn?'Continue':'Play',do:'dyn',id:'bt-dyn'}];
  if(k==='h2h') return G?[{t:G.inv?'See terms':'Play',do:G.inv?'terms':'game',g:G.id,opp:G.opp},{t:'Open',do:'h2h',id:'qgpvp'}]:[{t:'Play',do:'h2h',id:'qgpvp'}];
  if(k==='tour') return T?T.id?[{t:'Play',do:'game',g:T.id,opp:T.opp},{t:'Open',do:'tv',id:'tour-view'}]:[{t:'Play',do:'tv',id:'tour-view',opp:T.opp}]:[{t:D.join?'Join':'Open',do:'tv',id:'tour-view'},D.quiet.tour?{t:D.quiet.tour,do:'tn',id:'tour-new'}:null];
  if(k==='back') return [{t:'Play',do:'back',id:'hm-back'}];
  return [{t:'Open',do:'hist',id:'st-tro'},D.ach?{t:'Achievements',do:'ach',id:'bt-ach',ic:1}:null]; }
const DO={ h2h:()=>pvpHub(), tv:()=>D0.tour==='open'?tourOpen():(TRO_TAB='tour',openTrophies('setup')), tn:()=>tourNew(), back:()=>BACK.open(), hist:()=>openTrophies('setup'), ach:()=>openAch('setup') };
const GO='<svg viewBox="0 0 6 7" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true"><path d="M0 0h2v1H0zM0 1h4v1H0zM0 2h5v1H0zM0 3h6v1H0zM0 4h5v1H0zM0 5h4v1H0zM0 6h2v1H0z"/></svg>';
const act=b=>(DO[b.dataset.do]||MAP.DO[b.dataset.do])(b,b.dataset.g);
const cr=(t,c)=>`<span class="hd-cr${c?' '+c:''}">${crest(t)}</span>`, line=(...a)=>`<p>${a.filter(Boolean).map(t=>`<span>${esc(t)}</span>`).join('')}</p>`;
const aria=(b,k)=>esc([b.t,MAP.NAME[k],b.opp&&b.opp.name].filter(Boolean).join(', '));
/* what is on there: numbers, crests, cups */
function say(k,D){ const S=D.say[k];
  if(k==='season') return S?cr(D.me)+line(S[0],...S[1].split(' · ')):'';
  if(k==='h2h'){ const L=(D.h2h||[]).slice(1); if(!D.h2h||!D.h2h.length) return ''; if(!L.length) return line(D.h2h[0].opp.name);
    const n=(D.nh||0)-1, max=COLS*ROWS, show=Math.max(n,L.length)>max?max-1:L.length, more=Math.max(n,L.length)-Math.min(show,L.length);
    const all=Math.min(show,L.length)+(more>0?1:0); return `<div class="hd-gs"${all>COLS?` style="max-width:${Math.ceil(all/2)*44}px"`:''}>${L.slice(0,show).map(x=>`<button type="button" class="hd-g" data-do="${x.inv?'terms':'game'}" data-g="${esc(x.id)}" data-f="g${esc(x.id)}" aria-label="${esc((x.inv?'See terms, ':'Play, ')+x.opp.name)}">${cr(x.opp)}</button>`).join('')}${more>0?`<button type="button" class="hd-g hd-n" data-do="h2h" data-f="more" aria-label="${more} more"><b>+${more}</b></button>`:''}</div>`; }
  if(k==='tour'){ if(D.won) return cr(D.op.tour[0])+MAP.CUP(MAP.METAL[0]); return S||''; }
  return S||''; }
function panel(k,D){ const [a,b]=acts(k,D), vs=a.opp?' duel':'';
  return `<section class="hd-p${k==='h2h'?' two':''}" data-k="${k}"${k===CH?'':' hidden'}><h2>${MAP.NAME[k]}</h2><div class="hd-say">${say(k,D)}</div><div class="hd-act"><button type="button" class="hd-go${vs}" data-do="${a.do}"${a.id?` id="${a.id}"`:''}${a.g?` data-g="${esc(a.g)}"`:''} data-f="go-${k}" aria-label="${aria(a,k)}">${a.opp?cr(D.me):GO}<span>${a.t}</span>${a.opp?cr(a.opp):''}</button>${b?`<button type="button" class="hd-q${b.ic?' ic':''}" data-do="${b.do}" id="${b.id}" aria-label="${aria(b,k)}">${b.ic?ACH_ICON:`<span>${b.t}</span>`}</button>`:''}</div></section>`; }
/* what waits at a place, on its picture at the foot: whose crest, or how many */
function badge(k,D){ if(k==='h2h'){ const n=Math.max(D.nh||0,(D.h2h||[]).length); return n>1?`<b class="hd-b">${n}</b>`:n?cr(D.h2h[0].opp,'hd-b'):''; }
  if(k==='tour') return D.my?cr(D.my.opp,'hd-b'):D.join?'<b class="hd-b plus"></b>':'';
  return k==='season'&&D.live||k==='dyn'&&D.lit.dyn?cr(D.me,'hd-b'):''; }
const tab=(k,D)=>`<button type="button" class="hd-t${k==='h2h'?' two':''}" data-k="${k}" id="hd-t-${k}" aria-current="${k===CH}" aria-label="${esc([MAP.NAME[k],D.aria[k]||'',(D.op[k]||[]).length&&!D.won?D.op[k].map(t=>t.name).join(', '):''].filter(Boolean).join(', '))}"><span class="hd-pl"><img src="art2/pd-${k}.webp" width="${DOCK[k][0]}" height="${DOCK[k][1]}" alt="">${badge(k,D)}</span><em>${SHORT[k]}</em></button>`;
const dock=D=>`<div class="hd-r4">${KEYS.slice(0,4).map(k=>tab(k,D)).join('')}</div><div class="hd-r2">${KEYS.slice(4).map(k=>tab(k,D)).join('')}</div>`;
function html(){ D0=MAP.facts(); NOW=JSON.stringify(D0); CH=D0.at; HIS=false; DIM=null; size();
  return `<div class="mu menu hm hd"><div class="hd-in" id="mp-map" data-tour data-k="${CH}"><div class="hd-dots"></div><canvas class="hd-sky" aria-hidden="true"></canvas>
    <div class="hd-st" aria-hidden="true"><div class="hd-tr">${KEYS.map(k=>`<div class="hd-s${k===CH?' on':''}" data-k="${k}"><img alt="" draggable="false"></div>`).join('')}</div></div>
    <div class="hd-top"><div class="hd-wm" >GFL Seasons</div><button type="button" class="hd-tb" id="hm-how"><span>How to play</span></button>${typeof SND!=='undefined'?SND.btn('hd-tb hd-snd'):''}</div>
    <div class="hd-ps">${KEYS.map(k=>panel(k,D0)).join('')}</div><nav class="hd-dk" aria-label="GFL Seasons">${dock(D0)}</nav></div></div>`; }

/* ── THE NIGHT BEHIND IT ── drawn in the building's own pixels, in the place's colour, once for each place and size; nothing in it moves */
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)), mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t)), NIGHT=[23,23,23], BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const dice=n=>()=>{ n=n+0x6D2B79F5|0; let t=Math.imul(n^n>>>15,1|n); t=t+Math.imul(t^t>>>7,61|t)^t; return((t^t>>>14)>>>0)/4294967296; };
function paint(){ const cv=$h('.hd-sky'); if(!cv||!DIM) return; const {W,S,k,gy,app}=DIM, w=Math.ceil(W/k), h=Math.ceil((S+14)/k), g=Math.round(gy/k), key=[CH,w,h,k].join(); if(cv.dataset.at===key) return; cv.dataset.at=key; cv.width=w; cv.height=h; cv.style.width=w*k+'px'; cv.style.height=h*k+'px';
  const x=cv.getContext('2d'); if(!x) return; const I=x.createImageData(w,h), d=I.data, A=ART[SET[0]][CH], hz=g-Math.round(ART[SET[0]].season[1]*.56), a=hex(COL[CH]), b=CH==='h2h'?hex(BLUE):a, cx=w/2, r=dice(CH.length*77+CH.charCodeAt(0));
  const left=(X,Y)=>(X-cx)/w*2+(BAY[(Y&3)*4+(X&3)]-7.5)/90<0, side=(X,Y)=>left(X,Y)?a:b, set=(X,Y,c)=>{ if(X<0||Y<0||X>=w||Y>=h) return; const i=(Y*w+X)*4; d[i]=c[0]; d[i+1]=c[1]; d[i+2]=c[2]; d[i+3]=255; };
  /* the sky: five steps of the colour, each worked into the next as on an old console; what is darkest is the page itself */
  const STEP=[0,.09,.18,.28,.40], ramp=(n,q)=>[a,b].map(c=>STEP.map(t=>mix(n,c,t*q))), sky=ramp(NIGHT,1), low=ramp([26,26,28],.8), high=Math.max(96,hz-Math.round((app+34)/k));
  for(let Y=0;Y<hz;Y++){ const v=Math.pow(Math.max(0,1-(hz-Y)/high),1.7)*4.4; if(v<.03) continue; for(let X=0;X<w;X++){ const l=Math.min(4,Math.floor(v+(BAY[(Y&3)*4+(X&3)]+.5)/16)); if(l) set(X,Y,sky[left(X,Y)?0:1][l]); } }
  const y0=Math.round((app+48)/k), deep=hz-52-y0; for(let n=deep<8?0:Math.round(w*deep/420);n-->0;){ const Y=y0+Math.floor(r()*deep); set(Math.floor(r()*w),Y,mix(NIGHT,[253,254,252],.3+r()*.4)); }
  /* the ground: a pool of its light, gone where the name begins */
  const px=A[0]*.72, py=A[0]*.30, oy=g-A[0]*.23; for(let Y=hz;Y<h;Y++) for(let X=0;X<w;X++){ const e=Math.hypot((X-cx)/px,(Y-oy)/py), v=Math.max(0,1.12-e)*4.6*Math.max(0,Math.min(1,(S/k-Y+2)/12)), l=Math.min(4,Math.floor(v+(BAY[(Y&3)*4+(X&3)]+.5)/16)); if(l) set(X,Y,low[left(X,Y)?0:1][l]); }
  /* what stands on the horizon: a town with some windows lit, or hills with trees */
  const far=c=>mix([20,20,24],c,.15), near=c=>mix([15,15,18],c,.05), town=(H0,H1,c,win)=>{ for(let X=-4;X<w;){ const bw=7+Math.floor(r()*11), bh=H0+Math.floor(r()*(H1-H0)), step=r()<.35?3:0; for(let j=0;j<bw;j++) for(let y=0;y<bh+(step&&j>2&&j<bw-3?step:0);y++) set(X+j,hz-1-y,c(side(X+j,0)));
      if(win) for(let j=2;j<bw-2;j+=3) for(let y=3;y<bh-2;y+=4) if(r()<win){ const q=mix(NIGHT,side(X+j,0),.45+r()*.4); set(X+j,hz-1-y,q); set(X+j,hz-2-y,q); } X+=bw+(r()<.3?2+Math.floor(r()*5):0); } },
    hill=(H,L,p,c)=>{ for(let X=0;X<w;X++){ const t=Math.round(H*(.55+.3*Math.sin(X/L+p)+.15*Math.sin(X/(L*.37)+p*2))); for(let y=0;y<t;y++) set(X,hz-1-y,c(side(X,0))); } },
    pines=(H0,H1,c)=>{ for(let X=2;X<w;X+=4+Math.floor(r()*8)){ const t=H0+Math.floor(r()*(H1-H0)); for(let y=0;y<t;y++){ const q=y<2?0:Math.max(0,Math.round((t-y)/t*t*.34)-((y%4)>1?1:0)); for(let j=-q;j<=q;j++) set(X+j,hz-1-y,c(side(X,0))); } } };
  if(CH==='dyn'){ hill(26,31,1.2,far); pines(9,20,near); } else if(CH==='back'){ hill(20,44,.4,far); pines(5,12,near); } else if(CH==='hist'){ hill(17,58,2.2,far); pines(9,18,near); } else { town(16,42,far,.22); town(7,20,near,.3); }
  x.putImageData(I,0,0); }

/* ── EVERYTHING IN ITS PLACE ── whole pixels; the building as large as there is room for */
const pics=()=>{ const all=root().classList.contains('ok'); document.querySelectorAll('#scr-match .hd-s').forEach(s=>{ const k=s.dataset.k, i=s.firstElementChild, A=ART[SET[0]][k], u='art2/pl-'+k+SET[0]+'.webp'; if((all||k===CH)&&i.getAttribute('src')!==u) i.src=u;   /* the one that shows comes first, the others when it stands */
    i.style.width=A[0]*SET[1]+'px'; i.style.height=A[1]*SET[1]+'px'; }); };
/* how large, from the frame alone (before anything is drawn too). A small phone's texts and gaps are a little tighter */
function size(){ const r=MAP.room(), W=r.W, h=r.h, n=Math.max(D0.nh||0,(D0.h2h||[]).length)-1, sm=h<540, big=h>=700, top=sm?38:46, bot=sm?114:big?134:122, row=n>0?44:sm?30:36, info=(sm?28:32)+(sm?48:54)+(sm?4:big?14:8), cw=Math.min(W,520);
  COLS=Math.floor((cw-24)/44); let R=n>COLS?2:1, s=null; const free=q=>h-top-bot-info-(row+(q-1)*44);
  const fits=q=>SETS.find(([n,k])=>ART[n].h2h[0]*k<=W-6&&ART[n].h2h[1]*k<=free(q)&&!(k===3&&W<700)); s=fits(R); if(R===2){ const o=fits(1); if(!s||s[1]<2||o&&ART[o[0]].h2h[0]*o[1]>ART[s[0]].h2h[0]*s[1]){ R=1; s=o; } } SET=s||['',1]; ROWS=R;
  return {W,h,app:r.top,sm,big,top,row:row+(R-1)*44}; }
function fit(){ const m=root(); if(!m) return false; if(!m.clientHeight) return true; const was=COLS*10+ROWS, z=size(), e=m.firstElementChild, k=SET[1]; if(was!==COLS*10+ROWS) panels();
  const st=e.style; e.classList.toggle('sm',z.sm); e.classList.toggle('big',z.big); e.classList.toggle('nar',z.W<350); st.setProperty('--row',z.row+'px'); st.setProperty('--at',z.app+'px');
  const ps=$h('.hd-ps'), dk=$h('.hd-dk'), low=ps.offsetHeight+dk.offsetHeight, S=Math.max(z.app+z.top+ART[SET[0]].h2h[1]*k,z.app+z.h-low), W=m.clientWidth, spare=S-z.app-z.top-ART[SET[0]].h2h[1]*k, up=Math.round(Math.min(spare*.26,48)/k)*k, gy=S-up-(spare>8?4:0), sw=Math.max(W,0)>=700?ART[SET[0]].h2h[0]*k+72:W;
  st.minHeight=Math.max(z.app+z.h,S+low)+'px'; st.setProperty('--st',S+'px'); DIM={W,S,k,app:z.app,gy:Math.round(gy/k)*k,sw}; pics(); m.querySelectorAll('.hd-s').forEach((s,i)=>{ s.style.left=i*sw+'px'; s.style.bottom=S-DIM.gy+'px'; }); if(!HELD) place(0,true); paint(); return true; }
/* the row of buildings, moved so the chosen one stands in the middle; dx: how far a finger has pulled it */
function place(dx,now){ const t=$h('.hd-tr'); if(!t||!DIM) return; t.classList.toggle('go',!now&&!calm()); t.style.transform=`translate3d(${-KEYS.indexOf(CH)*DIM.sw+(dx||0)}px,0,0)`; }
function pick(k,focus){ if(!KEYS.includes(k)) return; const e=$h('.hd-in'); if(!e) return; CH=k; e.dataset.k=k; e.querySelectorAll('.hd-s').forEach(x=>x.classList.toggle('on',x.dataset.k===k)); e.querySelectorAll('.hd-p').forEach(p=>{ p.hidden=p.dataset.k!==k; }); e.querySelectorAll('.hd-t').forEach(t=>t.setAttribute('aria-current',String(t.dataset.k===k))); place(0); paint(); if(focus){ const t=e.querySelector('#hd-t-'+k); if(t) t.focus({preventScroll:true}); } }
const panels=()=>{ const p=$h('.hd-ps'); if(p) p.innerHTML=KEYS.map(k=>panel(k,D0)).join(''); };

/* one ear for the whole page: what is drawn again needs no wiring */
function wire(){ const e=$h('.hd-in'); if(!e||e.dataset.w) return; e.dataset.w=1; let from=null, slid=false;
  e.addEventListener('click',v=>{ const b=v.target.closest('button'); if(b){ if(b.id==='hm-how') return HOWTO.open(); if(b.classList.contains('hd-t')){ HIS=true; return pick(b.dataset.k); } if(b.dataset.do){ if(performance.now()-MOVED<400) return; return act(b); } return; }
    const s=v.target.closest('.hd-s'); if(!s||slid){ slid=false; return; } HIS=true; if(s.dataset.k!==CH) return pick(s.dataset.k); const g=$h('.hd-p:not([hidden]) .hd-go'); if(g) g.click(); });
  e.addEventListener('keydown',v=>{ const d=v.key==='ArrowRight'?1:v.key==='ArrowLeft'?-1:0; if(!d||v.altKey||v.ctrlKey||v.metaKey) return; const k=KEYS[KEYS.indexOf(CH)+d]; if(k){ v.preventDefault(); HIS=true; pick(k,!!v.target.closest('.hd-t')); } });
  const st=$h('.hd-st'); st.addEventListener('pointerdown',v=>{ if(v.button) return; slid=false; from={x:v.clientX,y:v.clientY,t:performance.now(),id:v.pointerId,on:false}; });
  st.addEventListener('pointermove',v=>{ if(!from||v.pointerId!==from.id) return; const dx=v.clientX-from.x; if(!from.on){ if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(v.clientY-from.y)) return; from.on=HELD=true; HIS=true; try{ st.setPointerCapture(from.id); }catch(q){} } const i=KEYS.indexOf(CH), end=dx>0&&!i||dx<0&&i===KEYS.length-1; place(end?dx*.3:dx,true); });
  const up=v=>{ if(!from||v.pointerId!==from.id) return; const f=from, dx=v.clientX-f.x, fast=Math.abs(dx)/Math.max(1,performance.now()-f.t)>.35; from=null; HELD=false; if(!f.on) return; slid=true; setTimeout(()=>{ slid=false; },60); const k=v.type==='pointerup'&&(Math.abs(dx)>DIM.sw*.22||fast&&Math.abs(dx)>18)?KEYS[KEYS.indexOf(CH)+(dx<0?1:-1)]:null; pick(k||CH); };
  st.addEventListener('pointerup',up); st.addEventListener('pointercancel',up); }
/* news: only what it says is drawn again, and only when that changed. The place stays the one he chose; when he has touched nothing yet it goes to what is next, and a tap already on its way is not taken for the new button's */
function tick(){ const e=$h('.hd-in'); if(!e||e.querySelector('.tkp')) return; const D=MAP.facts(), s=JSON.stringify(D); if(s===NOW) return; D0=D; NOW=s; const f=document.activeElement, id=f&&e.contains(f)&&(f.dataset.f?`[data-f="${f.dataset.f}"]`:f.id?'#'+f.id:'');
  const to=!HIS&&!id&&D.at!==CH?D.at:null; size(); panels(); $h('.hd-dk').innerHTML=dock(D); fit(); if(to){ MOVED=performance.now(); pick(to); } if(id){ let n=null; try{ n=e.querySelector(id); }catch(q){} if(n) n.focus({preventScroll:true}); } }
function show(){ wire(); fit(); const m=root(), ok=()=>{ if(m) m.classList.add('ok'); fit(); window.__hmShown=1; };
  if(window.__hmShown||!document.fonts) return ok(); requestAnimationFrame(()=>document.fonts.ready.then(ok)); setTimeout(ok,1500); }
return {html,show,fit,tick,pick,acts,KEYS,ART,DO,get at(){ return CH; },get up(){ return !!root(); }}; })();
