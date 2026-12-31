/* ═══ A HOME WITH YOUR TURNS ON TOP ═══ (12-31, Bryan: "one that has your actions available at the top, like any turns that are yours") The first thing that is yours to do stands large on its place's own plate, the
   next ones in a strip under it that swipes, each one tap away. Below: the four places, equal, two by two, then the two smaller ones. All facts are MAP.facts() (v6-map.js); the pictures are art2/pl-*.webp at the widths in PH. */
const TURNS=(()=>{
const $h=s=>document.querySelector('#scr-match .ht '+s), MAIN=['season','dyn','h2h','tour'], SMALL=['back','hist'];
/* how tall each picture is at each width it was drawn at (art7.py) */
const WS=[56,72,88,104,120,144,176], PH={season:[36,47,57,68,78,94,115],dyn:[32,42,51,60,69,83,102],h2h:[37,48,58,69,79,95,117],tour:[36,46,57,67,77,93,113],back:[36,46,56,66,0,0,0],hist:[37,48,59,69,0,0,0]};
const pic=(k,w,x)=>{ x=x||1; return `<img class="ht-p" src="art2/pl-${k}${w===176?'':'-'+w}.webp" width="${w*x}" height="${PH[k][WS.indexOf(w)]*x}" alt="" decoding="sync">`; };
/* THE SIZES, the largest first: [the first one's picture, how many times, the four, the two at most, 1: everything a little closer]. The first that goes in whole is taken; the last one scrolls */
const SZ=[[176,2,176,104],[144,2,176,104],[144,2,144,104],[120,2,176,88],[120,2,144,88],[104,2,176,88],[104,2,144,88],[104,2,120,72],[176,1,144,72],[176,1,120,72],[176,1,104,56],[144,1,120,56],[144,1,104,56],[144,1,88,56],[176,1,104,56,1],[144,1,104,56,1],[144,1,88,56,1],[120,1,88,56,1]];

/* ── WHAT IS YOURS, IN ITS ORDER ── the head to head games that are your move, invitations (facts() has them in that order), your tournament game, the season you are in, a night of Dynasty that waits; when there is none of them Dynasty, or a new season;
   last a tournament you can join */
function mine(D){ const L=[], S=D.say.season, wait=D.lit.dyn&&(D.at!=='dyn'||D.go.t==='Continue');
  (D.h2h||[]).forEach(x=>L.push({k:'h2h',do:x.inv?'terms':'game',id:x.id,who:x.opp,t:x.inv?'See terms':'Play'}));
  if(D.tm) L.push({k:'tour',do:D.tm.id?'game':'tour',id:D.tm.id||'',who:D.tm.opp,t:'Play'});
  if(D.live) L.push({k:'season',do:'cont',nm:S?S[0]:MAP.NAME.season,t:'Continue'});
  if(wait) L.push({k:'dyn',do:'dyn',nm:MAP.NAME.dyn,t:'Continue'});
  if(!L.length) L.push(D.at==='dyn'?{k:'dyn',do:'dyn',nm:MAP.NAME.dyn,t:'Play'}:{k:'season',do:'new',nm:MAP.NAME.season,t:'New season'});
  if(D.join) L.push({k:'tour',do:'tour',nm:MAP.NAME.tour,t:'Join'});
  return L; }
/* your head to head games so far, from the list this phone has anyway: not one whose end you have not seen yet */
function h2hRec(){ const B=typeof PVP_BOX!=='undefined'&&PVP_BOX&&PVP_BOX.games; if(!B) return ''; let w=0,l=0,t=0;
  B.forEach(x=>{ if(x.st!=='done'||!x.score||x.tour||(typeof plqNew==='function'&&plqNew(x))) return; const a=x.score[x.role]||0, b=x.score[x.role==='a'?'b':'a']||0; if(x.ff?x.ff!==x.role:a>b) w++; else if(x.ff||a<b) l++; else t++; }); return w+l+t?w+'–'+l+(t?'–'+t:''):''; }

/* ── DRAWING IT ── */
const lab=a=>esc((a.t==='New season'?[a.t]:[a.t,a.who?(a.k==='tour'?MAP.NAME.tour+', ':'')+a.who.name:a.do==='cont'?MAP.NAME.season+', '+a.nm:a.nm]).join(', ')), act=a=>`data-do="${a.do}"${a.id?` data-id="${esc(a.id)}"`:''} aria-label="${lab(a)}"`;
const pips=D=>String(D.say.dyn||'').replace(/^<p>.*?<\/p>/,'');
/* the first one: who or what, its place large, and the button */
function first(a,D,z){ const n=a.who?a.who.name:a.nm; return `<section class="ht-now" data-k="${a.k}"><div class="ht-who">${MAP.cr(a.who||D.me)}<h2${a.who?'':' data-b="1"'}>${esc(n)}</h2>${a.k==='dyn'?pips(D):''}</div>${pic(a.k,z[0],z[1])}<button type="button" class="ht-go"${a.do==='new'&&D.has?' id="bt-new"':''} ${act(a)}><span>${a.t}</span></button></section>`; }
function next(L){ if(!L.length) return ''; return `<nav class="ht-next n${Math.min(L.length,3)}">${L.map(a=>`<button type="button" class="ht-n" data-k="${a.k}" ${act(a)}>${a.who?MAP.cr(a.who):`<i>${pic(a.k,56)}</i>`}<span><b${a.who&&a.who.name.length>28?' class="lo"':''}>${esc(a.who?a.who.name:a.nm)}</b><em>${a.t}</em></span></button>`).join('')}</nav>`; }
/* (nf: neither of two that stand side by side has a fact, so their names come down; not beside a button, which needs the height) */
/* one fact a place: what the top has said already is not said again */
function fact(k,D){ const S=D.say.season; if(k==='season') return S?`<p>${esc(D.live||S[0].length>17?S[1]:S[0])}</p>`:''; if(k==='dyn') return D.at==='dyn'?D.say.dyn?`<p>${esc(D.aria.dyn)}</p>`:'':D.say.dyn||''; if(k==='h2h'){ const r=h2hRec(); return r?`<p>${r}</p>`:''; }
  if(k==='tour') return D.won?'':D.say.tour||''; return D.say[k]||''; }
function mark(k,D,L){ if(k==='tour'&&D.won) return `<span class="ht-won">${MAP.cr((D.op.tour||[])[0]||{name:'?'})}${MAP.CUP(MAP.METAL[0])}</span>`; if(k==='tour'&&D.join) return '<b class="ht-c plus"></b>';
  const n=k==='h2h'?Math.max(D.nh||0,L.filter(a=>a.k==='h2h').length):k==='season'?0:L.filter(a=>a.k===k&&a.t!=='Join'&&(k!=='dyn'||a.t==='Continue')).length; return n?`<b class="ht-c">${n}</b>`:''; }
const say=(k,D,L)=>{ const f=k==='season'?(D.say.season||[]).join(' · '):k==='h2h'?h2hRec():D.aria[k]||'', n=k==='h2h'?Math.max(D.nh||0,L.filter(a=>a.k==='h2h').length):0; return esc([MAP.NAME[k],f,n?n+' waiting':''].filter(Boolean).join(', ')); };
function place(k,D,L,w){ const pair={season:'dyn',dyn:'season',h2h:'tour',tour:'h2h',back:'back',hist:'hist'}[k], nf=!fact(k,D)&&!fact(pair,D)&&!((k==='h2h'||k==='tour')&&D.quiet.tour), id=k==='season'?(D.has?'bt-cont':'bt-new'):MAP.ID[k], q=k==='season'&&D.quiet.season?['bt-new',D.quiet.season]:k==='tour'&&D.quiet.tour?['tour-new',D.quiet.tour]:null, a=k==='hist'&&D.ach;
  return `<div class="ht-t${q?' q':''}${a?' a':''}${nf?' nf':''}" data-k="${k}"><button type="button" class="ht-hit" id="${id}" aria-label="${say(k,D,L)}"></button>${pic(k,w)}<div class="ht-l"><h3>${MAP.NAME[k].replace('Seasons ','Seasons<br>')}</h3><div class="ht-s">${fact(k,D)}</div></div>${mark(k,D,L)}${q?`<button type="button" class="ht-q" id="${q[0]}" aria-label="${q[1]}"><span>New</span></button>`:''}${a?`<button type="button" class="ht-q" id="bt-ach" aria-label="Achievements"><span>${ACH_ICON}</span></button>`:''}</div>`; }
let D0=null, NOW='', Z=6;
const key=D=>JSON.stringify([D,h2hRec()]), body=()=>{ const L=mine(D0), z=SZ[Z]; return first(L[0],D0,z)+next(L.slice(1))+`<div class="ht-4">${MAIN.map(k=>place(k,D0,L,z[2])).join('')}</div><div class="ht-2">${SMALL.map(k=>place(k,D0,L,z[3])).join('')}</div>`; };
function html(){ D0=MAP.facts(); NOW=key(D0);
  return `<div class="mu menu hm ht"><div class="ht-in" id="mp-map"><div class="ht-top"><div class="ht-wm" role="img" aria-label="GFL Seasons"><b aria-hidden="true">GFL</b><span aria-hidden="true">Seasons</span></div><button type="button" class="ht-b" id="hm-how"><span>How to play</span></button>${typeof SND!=='undefined'?SND.btn('ht-b ht-snd'):''}</div><div class="ht-all">${body()}</div></div></div>`; }
/* the largest sizes that go in whole. A name too long for its two lines is set a little smaller */
function fit(){ const root=document.querySelector('#scr-match>.ht'); if(!root) return false; if(!root.clientHeight) return true; const box=root.firstElementChild, r=MAP.room(), w=Math.min(root.clientWidth,640), all=box.querySelector('.ht-all');
  box.style.paddingTop=r.top+'px'; box.style.minHeight=''; root.classList.toggle('sm',w<350); root.classList.toggle('lg',w>=420); root.classList.toggle('tall',r.h>690);
  const tile=(w-(w<350?12:16)-8)/2, one=w-(w<350?12:16)-20, sm=Math.max(56,...WS.filter(x=>x<=104&&x<=tile-(D0.ach?124:112))), can=z=>z[0]*z[1]<=one-(w<350?126:144)&&z[2]<=tile-16, set=z=>{ root.classList.toggle('co',!!z[4]); root.classList.toggle('up',z[2]>tile-(w<350&&!D0.won?46:56)); all.querySelectorAll('.ht-p').forEach(i=>{ if(i.closest('.ht-next')) return; const t=i.closest('[data-k]'), k=t.dataset.k, a=t.classList.contains('ht-now')?z[0]:t.parentNode.className==='ht-4'?z[2]:Math.min(z[3],sm), x=t.classList.contains('ht-now')?z[1]:1, s=`art2/pl-${k}${a===176?'':'-'+a}.webp`; if(i.getAttribute('src')!==s) i.src=s; i.width=a*x; i.height=PH[k][WS.indexOf(a)]*x; }); };
  all.querySelectorAll('.ht-n b').forEach(b=>{ b.style.fontSize=''; const s=parseFloat(getComputedStyle(b).fontSize); size(b,[s,12,11,10].filter(x=>x<=s)); }); const nm=all.querySelector('.ht-now h2'), last=SZ.length-1; let at=last; for(let i=0;i<=last;i++){ if(!can(SZ[i])&&i<last) continue; set(SZ[i]); name(nm); if(box.offsetHeight<=r.h+r.top||i===last){ at=i; break; } } Z=at;
  box.style.minHeight=(r.top+r.h)+'px'; return true; }
function name(e){ if(e) size(e,e.dataset.b?innerWidth<350?[24,22,20,18,16,14]:[28,25,22,20,18,16,14]:[22,20,18,16,14],2); }
/* the first of these sizes at which no word is broken and no more than n lines are needed (in the strip: nothing is cut); a word longer than that is broken after all */
function size(e,S,n){ e.style.overflowWrap='normal'; for(const s of S){ e.style.fontSize=s+'px'; if(e.scrollWidth<=e.clientWidth+1&&(n?e.offsetHeight<=s*1.12*n+2:e.scrollHeight<=e.clientHeight+2)) return; } e.style.overflowWrap=''; }
/* what a tap does: what it does on the map */
function wire(){ const box=$h('.ht-in'); if(!box) return; box.querySelectorAll('[data-do]').forEach(b=>b.onclick=()=>MAP.DO[b.dataset.do](b,b.dataset.id));
  box.querySelectorAll('.ht-t').forEach(t=>t.onclick=e=>{ if(!e.target.closest('button')) t.firstElementChild.click(); });
  const o=box.querySelector('.ht-next'); if(o) o.onwheel=e=>{ const x=o.scrollLeft; if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){ o.scrollLeft+=e.deltaY; if(o.scrollLeft!==x) e.preventDefault(); } };   /* a mouse has no swipe */
  const set=(id,fn)=>{ const e=box.querySelector('#'+id); if(e) e.onclick=fn; };
  set('bt-new',MAP.DO.new); set('bt-cont',MAP.DO.cont); set('bt-dyn',MAP.DO.dyn); set('hm-back',()=>BACK.open()); set('qgpvp',()=>pvpHub()); set('st-tro',()=>openTrophies('setup')); set('bt-ach',()=>openAch('setup')); set('hm-how',()=>HOWTO.open()); set('tour-new',()=>tourNew());
  set('tour-view',()=>D0.tour==='open'?tourOpen():(TRO_TAB='tour',openTrophies('setup'))); }   /* none on: the past ones, in Seasons History */
/* news: drawn again only when it says something else; the strip stays where it was swiped to, and the finger's place is kept */
function tick(){ const all=$h('.ht-all'); if(!all||all.querySelector('.tkp')) return; const D=MAP.facts(), s=key(D); if(s===NOW) return; D0=D; NOW=s; const f=document.activeElement, on=f&&all.contains(f)?f.id?'#'+f.id:`[data-do="${f.dataset.do}"]${f.dataset.id?`[data-id="${f.dataset.id}"]`:''}`:'', o=all.querySelector('.ht-next'), x=o?o.scrollLeft:0;
  all.innerHTML=body(); wire(); fit(); const n=all.querySelector('.ht-next'); if(n&&x) n.scrollLeft=x; if(on){ const e=all.querySelector(on); if(e) e.focus({preventScroll:true}); } }
function show(){ wire(); fit(); const root=document.querySelector('#scr-match>.ht'), ok=()=>{ fit(); if(root) root.classList.add('ok'); window.__hmShown=1; };
  if(window.__hmShown||!document.fonts) return ok(); requestAnimationFrame(()=>document.fonts.ready.then(ok)); setTimeout(ok,1500); }
return {html,show,fit,tick,mine,h2hRec,PH,WS,SZ,get up(){ return !!document.querySelector('#scr-match>.ht'); }}; })();
