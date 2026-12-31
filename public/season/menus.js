/* ═══ THE MENUS (12-23) ═══
   The game's own question card, the home's rows, the head-to-head list as games, and the set-up screens made of pictures.
   Nothing in here writes to the league's database: what a game or a tournament is made of, and when it is saved, is still
   v6-pvp.js and v6-tour.js. Its classes start ak- (the question card), mn- (the menus) and gm- (a game in the list). */

/* ═══ THE QUESTION CARD ═══ in place of the browser's grey box, for anything that asks before it does something.
     ask({title, img | card, yes, no, danger}, cb)
   title: a few words. img: markup for the picture (a crest or two, a trophy). card: a player, drawn as his card.
   yes, no: the two buttons; yesX, noX: a picture after either word, on(el) paints it. danger: yes loses something, and is red. cb runs on yes; no, the dark around it and Esc close it.
   The field holds still under it (the engine's loop reads ASK_UP), and it goes if the screen behind it changes. */
let ASK_UP=null;
function askOff(){ const A=ASK_UP; if(!A) return; ASK_UP=null; A.obs.disconnect(); removeEventListener('keydown',A.key,true); A.el.remove(); }
function ask(o,cb){ askOff(); const app=$('#app'); if(!app) return; const on=$('.scr.on'), t0=Date.now(), el=document.createElement('div');
  el.className='ak'+(o.danger?' bad':''); el.setAttribute('role','alertdialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-labelledby','ak-t');
  el.innerHTML=`<div class="ak-bx">${o.card?`<div class="ak-cd">${tcHTML(o.card,{noSta:true,noBye:true})}</div>`:o.img?`<div class="ak-im">${o.img}</div>`:''}<b class="ak-t" id="ak-t">${esc(o.title)}</b>
    <div class="ak-b"><button type="button" class="ak-n">${esc(o.no||'No')}${o.noX||''}</button><button type="button" class="ak-y">${esc(o.yes||'Yes')}${o.yesX||''}</button></div></div>`;
  app.appendChild(el); if(typeof paintTrophies==='function') paintTrophies(); if(o.on) o.on(el);
  const key=e=>{ if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); askOff(); } }, obs=new MutationObserver(()=>{ if($('.scr.on')!==on) askOff(); });
  document.querySelectorAll('.scr').forEach(s=>obs.observe(s,{attributes:true,attributeFilter:['class']})); addEventListener('keydown',key,true);
  ASK_UP={el,key,obs};
  /* the tap that opened it can't also answer it */
  el.onclick=e=>{ if(Date.now()-t0<250) return; if(e.target===el||e.target.closest('.ak-n')) return askOff(); if(e.target.closest('.ak-y')){ askOff(); cb&&cb(); } };
  el.querySelector('.ak-n').focus({preventScroll:true}); }
/* two crests across from each other, for a question about the game that's on */
const askVs=(a,b)=>`<span class="ak-c">${crest(a)}</span><i>vs</i><span class="ak-c">${crest(b)}</span>`;
/* THE SECOND TAP OF A DOUBLE TAP never answers the screen the first one opened: when the button that was tapped has gone and
   something else is under the thumb, that tap is let go. The clock starts when the new screen has been drawn, however long that
   took. A play is left alone: there a quick second tap is meant. (12-24) Run it back, before its first snap: Hike comes up right where Touchback was, and
   that snap is the try; the second tap has a little longer there, for everything but the kick you do want to run back. The cards of a
   game are looked after in every game (Touchback, Go for two, the extra point): the second tap ran a play or a kick nobody picked. Only Return it lets it through.
   (12-30) And whatever comes up under a tap on the game itself: Next after a touchdown brought the extra point's card and kicked it, a tap that ended the walk pressed Rematch. up: what may come up so; a question too (.ak, LAB.askTwo=0: not): X tapped twice brought it up and put it away */
{ let b=null, id='', at=0, x=0, y=0, eat=false, one=null; const up=e=>e.target.closest&&e.target.closest('#ban button,.sty-go button,#scr-final button,.sty-ro,.dy-night'+(typeof window!=='undefined'&&window.LAB&&LAB.askTwo!=null&&!+LAB.askTwo?'':',.ak')), sig=e=>{ const k=e.target.closest&&e.target.closest('button'); return k?k.id+k.className+k.textContent:''; };
  const near=(e,ms)=>e.timeStamp-at<ms&&Math.hypot(e.clientX-x,e.clientY-y)<30, second=e=>b&&near(e,b.closest('#ban')?400:300)&&!b.getClientRects().length&&sig(e)!==id||!!one&&near(e,400)&&!!up(e)&&up(e)!==one;
  if(typeof window!=='undefined'&&window.addEventListener){ window.addEventListener('pointerdown',e=>{ if(eat=!!second(e)) e.stopImmediatePropagation(); },true); window.addEventListener('touchstart',e=>{ const t=e.changedTouches[0]; if(eat||second({target:e.target,timeStamp:e.timeStamp,clientX:t.clientX,clientY:t.clientY})) e.stopImmediatePropagation(); },{capture:true,passive:true});   /* (12-25) the same finger said the other way: the kick's meter listens to both */
    window.addEventListener('click',e=>{ if(!e.isTrusted&&!e.detail) return; if(eat||second(e)){ eat=false; e.stopImmediatePropagation(); e.preventDefault(); return; }
      const k=e.target.closest&&e.target.closest('button,.bt'); b=k&&(!k.closest('#scr-game')||k.closest('.subs')||k.closest('#ban,.sty-go')&&!/^\s*Return/.test(k.textContent))?k:null; one=e.target.closest&&!e.target.closest('#ban,.sty-go,#scr-final,#tms')?up(e)||k||e.target:null; id=sig(e); x=e.clientX; y=e.clientY; at=1/0; requestAnimationFrame(()=>requestAnimationFrame(()=>{ at=performance.now(); })); },true); } }
/* NEW SEASON: nothing goes until the packs are opened. From the menu and the hub it opens the league picker; the question comes
   at Open Season Pack, when there's a season to lose, and only a yes lets the old one go */
function newSeasonAsk(go){ const L=LG, clear=()=>{ if(LG) newSeason(true); DR.i=0; DR.got=[]; go(); };
  if(!L||L.phase==='done') return clear();
  ask({title:'Start a new season?',img:`<span class="ak-c">${crest(L.teams[0])}</span>`,yes:'New season',no:'Keep this one',danger:true},clear); }

/* ═══ THE HOME ═══ */
/* the season's section: your crest and name, the round, your record and place, and its buttons side by side (as it was before 12-23: user 12-24) */
function mnSeason(L,status,tint){
  return `<section class="bt bt-season">${sceneImg('runout',tint)}<div class="bt-in"><div class="hm-hd"><h2 class="hm-h">GFL Season</h2></div>
      <div class="bt-me"><div class="bt-crest">${crest(ME)}</div><div class="bt-nm"><b>${esc(ME.name)}</b>${status?`<small>${status}</small>`:''}</div></div>
      <div class="bt-acts">${L?'<button class="btn w" id="bt-cont">Continue</button><button class="btn" id="bt-new">New season</button>':'<button class="btn w" id="bt-new">New season</button>'}</div></div></section>`; }
/* a whole row taps as its main button */
function mnTaps(){ const b=$('.hm .bento'); if(b) b.onclick=e=>{ if(e.target.closest('button')) return; const t=e.target.closest('.bt'), k=t&&(t.querySelector('.bt-acts .btn.w:not(.bt-wait)')||t.querySelector('.bt-acts .btn:not(.bt-wait)')); if(k) k.click(); }; }
/* THE TOURNAMENT'S ROW IS NEVER BLANK: how it stood when this phone last read it is kept here (its state alone), and drawn until
   the fresh read is in. undefined: this phone has never read it. */
const tourLastKey=()=>'gfl-tour-last-'+PVP_NS;
function tourKeep(T){ try{ localStorage.setItem(tourLastKey(),JSON.stringify(T?{id:T.id,status:T.status}:null)); }catch(e){} return T; }
function tourLast(){ try{ const s=localStorage.getItem(tourLastKey()); return s==null?undefined:JSON.parse(s); }catch(e){ return undefined; } }

/* ═══ THE TOP OF A SECTION ═══ the way back, its name, and the picture its row on the home has, in its own colour (--sc) */
const mnHead=(title,art,at)=>`<div class="mn-hd"><div class="mn-hp"><button class="btn" id="pv-back">Back</button><h2>${title}</h2></div><div class="mn-ha${at?' '+at:''}">${sceneImg(art)}</div></div>`;
const mnFoot=h=>`<div class="mn-ft">${h}</div>`;

/* ═══ HEAD TO HEAD, THE LIST ═══ each game a plate that taps anywhere: your crest and theirs over the stadium it is played in,
   their name in full and the words it always had. No score before it is over (user 12-07): then it stands under the crests. */
const gmArt=x=>x.wx==='snow'?sceneImg('snow'):sceneImg(x.time||'night','',x.wx==='rain');
function gmRow(x){ const me=pvpTid(), yours=x.turn===me&&x.st!=='done', done=x.st==='done', inv=x.st==='invited'&&x.role==='b', o=x.role==='a'?'b':'a', a=x.score?x.score[x.role]||0:0, b=x.score?x.score[o]||0:0, sc=done&&!!x.score&&!x.ff;
  const st=x.st==='invited'?(inv?'Invited you':'Invite sent'):x.st==='declined'?'Declined':done?(x.ff?(x.ff===x.role?'You forfeited':'They forfeited'):'Final'):x.toss?(x.turn===me?'Coin toss · your call':'Coin toss'):x.turn===me?'Your move':'Their move';
  const go=done?'See it':x.st==='active'?(yours?'Play':'Watch'):'', key=go?` data-open="${x.id}"`:inv?` data-acc="${x.id}"`:'', tag=key?'button':'div';
  return `<div class="gm-g${yours?' you':''}${sc?' fin':''}"><${tag} class="gm-t"${key}${tag==='button'?' type="button"':''}><span class="gm-p">${sc?'':gmArt(x)}<span class="gm-c">${crest(ME)}${sc?`<b class="${a>b?'w':''}">${a}</b>`:''}</span>${sc?'':'<i>vs</i>'}<span class="gm-c">${crest(x.opp)}${sc?`<b class="${b>a?'w':''}">${b}</b>`:''}</span></span>
      <span class="gm-n"><b>${esc(x.opp.name)}</b><small>${st}</small></span>${go?`<span class="gm-go${yours?' w':''}">${go}</span>`:''}</${tag}>${inv?`<span class="gm-a"><button type="button" data-dec="${x.id}">Decline</button><button type="button" class="w" data-acc="${x.id}">See terms</button></span>`:done&&typeof pvpReRow==='function'&&pvpReRow(x)?`<span class="gm-a one"><button type="button" data-re="${x.id}">Rematch</button></span>`:''}</div>`; }

/* ═══ SETTING A GAME UP ═══ pictures to tap in place of drop-downs, number boxes and rows of words. What they fill in (R, and
   from it the rules a game is saved with) is what it always was: the same names, the same values. */
const MN_TI=['any','bronze','silver','gold','legend'], MN_TL={any:'Random',bronze:'Bronze',silver:'Silver',gold:'Gold',legend:'Legend'};
/* a pack in its tier's colour; a random one is dark, with a question mark */
const mnPack=t=>t==='any'?'<div class="pk mn-any"><b>?</b><span>Random</span></div>':packHTML(t).replace(`<span>${t}<`,`<span>${MN_TL[t]}<`);
/* a small football, drawn from squares: a manager you already have a game with carries it */
const MN_BALL=(()=>{ const G=['.....11111.....','...111111111...','..11111111111..','.1112222222111.','111112121211111','.1112222222111.','..11111111111..','...111111111...','.....11111.....']; let r=''; G.forEach((row,y)=>[...row].forEach((c,x)=>{ if(c!=='.') r+=`<rect x="${x}" y="${y}" width="1" height="1" fill="${c==='1'?'#A9643A':'#FDFEFC'}"/>`; })); return `<svg class="mn-bl" viewBox="0 0 15 9" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`; })();
/* crests, four across, their names in full */
const mnOpps=(list,on,attr)=>`<div class="mn-op">${list.map(o=>`<button type="button" class="${on(o)?'on':''}" ${attr}="${o.tid}" aria-pressed="${!!on(o)}">${o.busy?MN_BALL:''}<i>${crest(o)}</i><b>${esc(o.name)}</b></button>`).join('')}</div>`;
/* one choice of a row of pictures: R[k]=v */
const mnPic=(R,k,v,l,pic)=>`<button type="button" class="${R[k]===v?'on':''}" data-k="${k}" data-v="${v}" aria-pressed="${R[k]===v}">${pic}<span>${l}</span></button>`;
const mnTime=R=>`<div class="mn-sc">${[['day','Day'],['dusk','Dusk'],['night','Night']].map(([v,l])=>mnPic(R,'time',v,l,sceneImg(v))).join('')}</div>`;
const mnSky=R=>`<div class="mn-sc">${[['clear','Clear',sceneImg(R.time)],['rain','Rain',sceneImg(R.time,'',true)],['snow','Snow',sceneImg('snow')]].map(([v,l,p])=>mnPic(R,'wx',v,l,p)).join('')}</div>`;
/* how the teams are built, and the defense. Five packs to tap through the tiers: one for each spot (Pick per spot), or the five in
   the pack or the bank (PK, always five of them) */
const mnModes={spin:()=>['silver','gold','legend'].map(mnPack).join(''),pos:()=>['bronze','legend','silver'].map(mnPack).join(''),pack:()=>mnPack('gold'),bank:()=>['bronze','silver','gold','legend'].map(mnPack).join(''),gabe:()=>{ const g=POOL.find(isPurp); return g?`<img src="${SHOT(g.id)}" alt="">`:''; }};
function mnTeams(R,PK){ const pk=(t,attr,l)=>`<button type="button" class="t-${t}" ${attr} aria-label="${l?l+': ':''}${MN_TL[t]}">${mnPack(t)}${l?`<em>${l}</em>`:''}</button>`;
  return `<span class="qs-l">Teams</span><div class="mn-md">${[['spin','Spin every spot'],['pos','Pick per spot'],['pack','One pack'],['bank','Bank'],['gabe','Gabe game']].map(([v,l])=>mnPic(R,'mode',v,l,`<i class="m-${v}">${mnModes[v]()}</i>`)).join('')}</div>
      ${R.mode==='pos'?`<div class="mn-pk">${SLOTS.slice(0,5).map((s,i)=>pk(R.pos[i],`data-ps="${i}"`,s)).join('')}</div>`:R.mode==='pack'||R.mode==='bank'?`<div class="mn-pk">${PK.map((t,i)=>pk(t,`data-pi="${i}"`)).join('')}</div>`:''}
      ${R.mode==='gabe'?'':`<span class="qs-l">Defense</span><div class="mn-md df">${MN_TI.map(t=>mnPic(R,'dst',t,MN_TL[t],`<i>${mnPack(t)}</i>`)).join('')}</div>`}`; }
const mnFive=pack=>['legend','gold','silver','bronze'].flatMap(t=>Array(pack[t]||0).fill(t)), mnNext=(t,L)=>L[(L.indexOf(t)+1)%L.length];
/* the taps of both set-up pages; draw() paints the page again */
function mnWire(R,PK,draw){ const root=$('#scr-match .mu.pv');
  root.querySelectorAll('[data-k][data-v]').forEach(b=>b.onclick=()=>{ if(b.dataset.k==='mode'&&R.mode===b.dataset.v) return; R[b.dataset.k]=b.dataset.v; draw(); });
  root.querySelectorAll('[data-ps]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.ps; R.pos[i]=mnNext(R.pos[i],MN_TI); draw(); });
  root.querySelectorAll('[data-pi]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.pi; PK[i]=mnNext(PK[i],['legend','gold','silver','bronze']); ['legend','gold','silver','bronze'].forEach(t=>R.pack[t]=PK.filter(x=>x===t).length); draw(); });
  paintArt(); }
/* what a tournament's winner gets, in steps like a waiver bid's */
const mnPrize=v=>`<div class="mn-pz"><button type="button" data-pz="-50">−50</button><button type="button" data-pz="-5">−5</button><span><b id="tr-prize">${tPrizeTxt({prize:v})}</b><em>GFL Bucks</em></span><button type="button" data-pz="5">+5</button><button type="button" data-pz="50">+50</button></div>`;

/* ═══ AN INVITE ═══ the game itself: the stadium it would be played in, the two crests, and every term the other manager set
   (pvpTermsHTML), with the packs drawn beside their words */
function mnInvite(g){ const R=g.rules||{}, packs=R.mode==='pack'||R.mode==='bank'?mnFive(R.pack||{}):R.mode==='pos'?(R.pos||[]).slice(0,5):R.mode==='gabe'?[]:Array(5).fill('any'), d=R.mode==='gabe'?'legend':R.dst||(R.pos||[])[5]||'any';
  return `<div class="mu pv mn-pg">${mnHead('Invite','faceoff')}
    <div class="mn-iv">${gmArt(g)}<span class="gm-c">${crest(g.a)}</span><i>vs</i><span class="gm-c">${crest(ME)}</span></div>
    <div class="mn-ivn"><b>${esc(g.a.name)}</b><small>Wants a game</small></div>
    <span class="qs-l">Their terms</span>${packs.length?`<div class="mn-ivp">${packs.map((t,i)=>`<span class="t-${t||'any'}">${mnPack(t||'any')}${R.mode==='pack'||R.mode==='bank'?'':`<em>${SLOTS[i]}</em>`}</span>`).join('')}<span class="t-${d}">${mnPack(d)}<em>DEF</em></span></div>`:''}${pvpTermsHTML(g)}
    ${mnFoot('<button class="btn" id="pv-dec">Decline</button><button class="btn w" id="pv-acc">Accept · build my team</button>')}</div>`; }
