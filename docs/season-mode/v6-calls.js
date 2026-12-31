/* ═══ CALLING THE PLAY (12-23) ═══
   What a thumb does between two plays, all in one place: the two tabs and the four cards under the field, the buttons
   that sink, a man's card while he is held, and a route given with a flick. The engine
   keeps the rules (what is dealt, what a tap may do, when the clock runs) and lends this file what it needs (join). */
const CALLS=(()=>{
  const $=s=>document.querySelector(s), calm=()=>{ try{ return matchMedia('(prefers-reduced-motion:reduce)').matches; }catch(e){ return false; } };
  let X=null;

  /* ── THE FIRST READ ── the man each pass is drawn up for: his route is the bright one on its card. A flipped play swaps the
     two receivers. A play that isn't listed (a new one) can say it itself (`first:'WB'`); failing that it is the screen's man,
     the man in motion, or the first receiver with a route. */
  const FIRST={slants:'WA',verts:'TE',mesh:'WA',smash:'TE',curls:'WA',outs:'WA',posts:'WA',dig:'WA',flood:'TE',drive:'WA',ycross:'TE',screen:'RB',fade:'WA',sluggo:'WA',stick:'WB',comeback:'WA',mout:'WA',mdig:'WB',
    stackA:'WA',stackB:'WB',tstick:'TE',jetpa:'WA',orbit:'WB',bubble:'WB',mscreen:'RB',tscreen:'TE',mcorner:'WA',mslant:'WB',pa:'WB',flea:'WB',hitches:'WA',spacing:'TE',levels:'WB',corners:'WA',wheel:'RB',dagger:'WA',mills:'WA',
    sail:'TE',scissors:'TE',bench:'WA',snag:'TE',outup:'WA',yankee:'WA',texas:'RB',tunnel:'WB',everts:'RB',seam:'TE',teSeam:'TE',ystick:'TE',tdelay:'TE',tcorner:'TE',pateseam:'TE',tfade:'TE',swing:'RB',rbOption:'RB',checkRel:'RB',rbWide:'RB'};
  function firstRead(k){ const P=PLAYS[k]; if(!P||P.kind!=='pass') return null; const o=twinOf(k), w0=(PLAYS[o]&&PLAYS[o].first)||FIRST[o], w=o!==k&&w0==='WA'?'WB':o!==k&&w0==='WB'?'WA':w0, goes=q=>q&&P.routes[q]&&!(P.block&&P.block[q]);
    return goes(w)?w:P.scr&&goes(P.scr.who)?P.scr.who:P.motion&&goes(P.motion.p)?P.motion.p:['WA','WB','TE','RB'].find(goes)||null; }

  /* ── THE ROW UNDER THE FIELD ── one set of buttons for the whole game: only what changed is touched, so a thumb already down
     on a card is never left holding one that has been replaced.
     o = {kind, hand, call, pick (the tabs and cards can be tapped), choose (before the snap), live, fresh (just dealt), subs} */
  let R=null;
  function build(el,subs){ el.innerHTML=`<div class="kind${subs?' k3':''}"><button type="button" data-kind="run" class="k-run"><span>Run</span></button><button type="button" data-kind="pass" class="k-pass"><span>Pass</span></button>${subs?'<button type="button" class="k-subs" id="k-subs">Subs</button>':''}</div><div class="four4"></div>`;
    const q=s=>el.querySelector(s); if(!el._cl){ el._cl=true; el.addEventListener('click',tap); }
    return R={el,subs,run:q('.k-run'),pass:q('.k-pass'),sub:q('.k-subs'),four:q('.four4'),c:[],key:''}; }
  function tap(e){ const b=e.target&&e.target.closest&&e.target.closest('button'); if(!b||b.disabled||!X) return;
    if(b.id==='k-subs'){ if(typeof openSubs==='function') openSubs(); } else if(b.dataset.kind) X.kind(b.dataset.kind); else if(b.dataset.k) X.card(b.dataset.k); }
  const card=k=>`<button type="button" data-k="${k}"${PLAYS[k].name.length>15?' class="lnm"':PLAYS[k].name.length>12?' class="mnm"':''}>${playSVG(k)}<b>${PLAYS[k].name}</b></button>`;
  function row(o){ const el=$('#calls'); if(!el) return; if(!R||R.el!==el||R.subs!==!!o.subs||!R.four.parentNode||!el.firstElementChild) build(el,!!o.subs);
    [R.run,R.pass].forEach(b=>{ b.classList.toggle('on',b.dataset.kind===o.kind); b.disabled=!o.pick; }); if(R.sub) R.sub.disabled=!o.choose;
    const key=o.hand.join(); if(R.key!==key){ R.key=key; R.four.innerHTML=o.hand.map(card).join(''); R.c=[...R.four.children]; if(o.fresh) dealt(R.c); }
    R.four.className='four4 f-'+o.kind+(o.live?' live':''); R.c.forEach(b=>{ b.classList.toggle('on',b.dataset.k===o.call); b.disabled=!o.pick; }); }
  /* a fresh four comes up from under the row, one after the other: the last is up as the taps start to count (TAP_WAIT) */
  function dealt(c){ if(calm()) return; c.forEach((b,i)=>{ if(b.animate) b.animate([{transform:'translateY(26px)',opacity:0},{transform:'none',opacity:1}],{duration:190,delay:i*45,easing:'cubic-bezier(.2,.9,.3,1)',fill:'backwards'}); }); }

  /* ── BUTTONS THAT ANSWER THE THUMB ── the one under it sinks, for as long as it is held and never for less than a blink */
  function sink(){ let b=null, t0=0; const up=()=>{ const q=b; b=null; if(q) setTimeout(()=>q.classList.remove('dn'),Math.max(0,90-(performance.now()-t0))); };
    ['#ctrl','#lvb'].forEach(id=>{ const c=$(id); if(c) c.addEventListener('pointerdown',e=>{ const q=e.target&&e.target.closest&&e.target.closest('button'); if(!q||q.disabled) return; b=q; t0=performance.now(); q.classList.add('dn'); }); }); addEventListener('pointerup',up); addEventListener('pointercancel',up); }

  /* ── HOLD A MAN AND SEE HIS CARD ── before the snap a finger that rests on a man for a third of a second, his or theirs,
     brings his real card up over it; lift and it is gone, slide to another man and it is his. The engine has already taken
     the press for a route by then (S.drawR): it is put aside while the card is up, and given back if the finger sets off, so
     a slow start still draws. The five linemen have no cards. */
  const HOLD=330, STILL=8, OFF=14; let H=null, box=null, ring=null;
  const early=()=>{ const S=X.S; return !!(S.on&&!X.film()&&(S.phase==='pre'||S.phase==='regroup')&&S.P&&S.P.length); };
  function manAt(px,py){ const h=X.field().K*2.7; let best=null, bd=24; for(const p of X.S.P){ if(p.pos==='OL') continue; const [a,b]=X.toS(p.x,p.y), d=Math.hypot(a-px,(b-h*.45-py)*.62); if(d<bd){ bd=d; best=p; } } return best; }
  /* yours is the card he has everywhere else; theirs is made the same way: his team's logo, his own overall and the four his unit is rated on */
  function cardOf(p){ if(p.side==='o') return p.ri!=null&&typeof tcHTML==='function'?tcHTML(cardNow(X.who(p.ri)),{pos:OSLOTS[p.ri],noSta:true,noBye:true}):'';
    const D=X.def()||{}, U=X.men()[p.pos]||[], m=(p.name&&U.find(q=>q.name===p.name))||U[X.S.P.filter(q=>q.side==='d'&&q.pos===p.pos).indexOf(p)]; if(!m) return '';
    const own=m.k.filter(k=>k!=='spd'), top=Math.max(...own.map(k=>m.s[k])), hi=m.k.indexOf(own.find(k=>m.s[k]===top)), L=GAME.dlab;   /* his best lit, never his speed, as on the cards */
    return `<div class="tc nc2 t-${TIER(m.r)}"><div class="nc-art"><div class="nc-dots"></div><div class="nc-lg">${nflImg(D.n,'')}</div><div class="nc-ovr"><b class="rt">${m.r}</b><span>${m.lab||m.pos}</span></div><div class="nc-tier">${D.season||''}</div></div><div class="nc-nm"><b>${esc(m.name||D.n||'')}</b></div><div class="tc-b"><div class="at nc-g">${m.k.map((k,i)=>`<div${i===hi?' class="hi"':''}><span>${String(L[k]).toUpperCase()}</span><em>${m.s[k]}</em><i><b style="width:${Math.max(4,(m.s[k]-50)/49*100)}%"></b></i></div>`).join('')}</div></div></div>`; }
  function raise(p){ const html=cardOf(p); if(!html) return false; if(!box){ box=document.createElement('div'); box.className='mancard'; ring=document.createElement('i'); ring.className='manring'; X.fw.append(ring,box); }
    box.innerHTML=html; box.style.display=ring.style.display='block'; H.p=p; H.ux=H.x; H.uy=H.y;
    const F=X.field(), w=box.offsetWidth, h=box.offsetHeight, my=X.toS(p.x,p.y)[1]; let x=H.x-w/2, y=Math.min(H.y-30,my-F.K*2.7-8)-h;
    if(y<4){ x=H.x<F.W/2?H.x+44:H.x-44-w; y=H.y-h*.6; } box.style.left=Math.round(clamp(x,4,F.W-w-4))+'px'; box.style.top=Math.round(clamp(y,4,Math.max(4,F.H-h-4)))+'px';
    const c=box.firstElementChild; if(c&&c.animate&&!calm()) c.animate([{transform:'translateY(18px) scale(.9)',opacity:0},{transform:'none',opacity:1}],{duration:150,easing:'cubic-bezier(.2,.9,.3,1.2)'});
    if(typeof SND!=='undefined'&&SND.fx) SND.fx('tap'); return true; }
  function lower(){ if(box) box.style.display=ring.style.display='none'; }
  /* the mark round him goes where he goes: he may be walking back to the line */
  function follow(){ if(!H||!H.up) return; if(!early()){ lower(); H=null; return; } if(!X.S.P.includes(H.p)){ const q=X.S.P.find(q=>q.side===H.p.side&&q.pos===H.p.pos&&q.name===H.p.name); if(!q){ lower(); H=null; return; } H.p=q; }
    const [a,b]=X.toS(H.p.x,H.p.y), k=X.field().K, w=Math.round(k*3), h=Math.round(k*3.7); ring.style.width=w+'px'; ring.style.height=h+'px'; ring.style.transform=`translate(${Math.round(a-w/2)}px,${Math.round(b-h+k*.55)}px)`; requestAnimationFrame(follow); }
  function rest(){ if(!H||H.up||!early()) return; const p=manAt(H.x,H.y); if(!p) return; H.p=p; const S=X.S, was=S.drawR; if(!raise(p)) return; H.up=true; H.was=was; S.drawR=null; follow(); }
  const spot=e=>{ const r=X.cv.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; };
  function down(e){ if(H||e.isPrimary===false||!early()) return; const [x,y]=spot(e), D=X.S.drawR; H={id:e.pointerId,x,y,x0:x,y0:y,t0:performance.now(),q:D&&!D.moved?D.p:null,up:false}; H.tm=setTimeout(rest,HOLD); try{ X.fw.setPointerCapture(e.pointerId); }catch(_){} }
  function move(e){ if(!H||e.pointerId!==H.id) return; [H.x,H.y]=spot(e); if(!H.up){ if(H.tm&&Math.hypot(H.x-H.x0,H.y-H.y0)>STILL){ clearTimeout(H.tm); H.tm=0; } return; }
    if(Math.hypot(H.x-H.ux,H.y-H.uy)<=OFF) return; if(H.was&&X.draws()){ lower(); X.S.drawR=H.was; H.up=false; H.q=null; return; } const p=manAt(H.x,H.y); if(p&&p!==H.p) raise(p); }
  function up(e){ if(!H||e.pointerId!==H.id) return; const h=H; H=null; clearTimeout(h.tm); if(h.up){ lower(); return; } if(e.type==='pointerup'&&h.q){ const [x,y]=spot(e); flick(h.q,x-h.x0,y-h.y0,performance.now()-h.t0); } }

  /* ── A FLICK IS A ROUTE ── off a receiver in under a quarter of a second: the way it goes picks a clean one, cut as the book
     cuts it. up: go · up and in: post · up and out: corner · in: slant · out: out · down: comeback · down and out: whip · down
     and in: drag. From there it is a drawn route like any other (the same fields the engine's own drawing sets, inside the
     same lines), and anything slower is still drawn by hand. x is toward the ball. */
  const FLICK=250, CUT={go:[[0,30]],post:[[0,10],[7,26]],corner:[[0,10],[-6,18]],slant:[[0,5],[5,11],[9,15]],out:[[0,8],[-7,8]],comeback:[[0,15],[-2,12]],whip:[[0,4.5],[2.6,5.6],[-5,6]],drag:[[0,1.5],[7,4.5],[18,5.5]]};
  const wayOf=(up,inn)=>['slant','post','go','corner','out','whip','comeback','drag'][(Math.round(Math.atan2(up,inn)/(Math.PI/4))+8)%8];
  function flick(p,dx,dy,ms){ if(ms>=FLICK||Math.hypot(dx,dy)<24||!X.draws()||!X.S.rec.includes(p)) return null; const S=X.S, side=Math.abs(p.x)<1?(dx<0?-1:1):Math.sign(p.x), way=wayOf(-dy,-dx*side), back=p.pos==='RB'&&p.y<-2.5;
    /* a back gets out of the pocket on his own side first, then cuts */
    const c=back?[[-3.5,.5-p.y],...CUT[way].map(([x,y])=>[x-3.5,.5-p.y+Math.max(0,y-3)])]:CUT[way], top=Math.max(...c.map(q=>q[1])), f=Math.min(1,(S.goal+8.5-p.y)/top);
    p.route=c.map(([x,y])=>{ const [a,b]=X.inb(p.x-x*side,p.y+y*f); return [+(a-p.x).toFixed(2),+(b-p.y).toFixed(2)]; }); p.custom=true; p.role=null; p.leg=0; p.seg=undefined; p.rdelay=0; if(S.mot&&S.mot.p===p) S.mot=null; S.selR=null;
    if(typeof SND!=='undefined'&&SND.fx) SND.fx('tap'); return way; }

  function join(x){ X=x; sink(); const f=X.fw; f.addEventListener('pointerdown',down); f.addEventListener('pointermove',move); f.addEventListener('pointerup',up); f.addEventListener('pointercancel',up); f.addEventListener('lostpointercapture',up); return api; }
  const api={join,row,firstRead,wayOf,flick};
  return api;
})();
