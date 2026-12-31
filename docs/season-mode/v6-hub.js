/* ═══ THE HUB'S PAGES (12-23) ═══
   What you see between games, drawn: the next game on one screen, waivers as a page of their own, the tray that swaps two
   men (here and in a game), the playoff bracket, the league's tables, the end of a season, and picking a league.
   The season's rules are v6-season.js's and stay there: this file draws them and passes the taps on. Every class it adds
   starts with hx-. */
const HX=(()=>{
  const calm=()=>{ try{ return matchMedia('(prefers-reduced-motion:reduce)').matches; }catch(e){ return false; } };
  const fx=(n,v)=>{ try{ if(typeof SND!=='undefined') SND.fx(n,v); }catch(e){} };
  const sg=v=>v>0?'+'+v:v<0?'-'+Math.abs(v):'0', px=s=>String(s).replace(/[–−]/g,'-'), EASE='cubic-bezier(.2,.8,.3,1)';
  const all=(s,r)=>[...(r||document).querySelectorAll(s)];
  /* a name gets smaller before anything is ever cut: data-fit is the smallest it may be */
  const fit=root=>{ all('.hx-k .nc-nm b,.hx-k .nc-tag b,.hx-sc .nc-nm b,.hx-sc .nc-tag b',root).forEach(b=>b.dataset.fit=b.parentNode.classList.contains('nc-tag')?'9':'10'); fit1(root); };
  const fit1=root=>{ const over=b=>b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+2; let L=all('[data-fit]',root).filter(b=>b.clientWidth&&over(b)).map(b=>({b,lo:+b.dataset.fit,z:parseFloat(getComputedStyle(b).fontSize)}));
    while((L=L.filter(o=>o.z>o.lo&&over(o.b))).length) L.forEach(o=>o.b.style.fontSize=(o.z-=.5)+'px'); };   /* all of them a step at a time: the page is laid out once a step, not once a name */
  /* a team's whole name; a name that is one long word may turn the line where its words meet (#BeatJimmy2025) */
  const nm=t=>String(t.name).split(' ').map(w=>w.length>13?w.replace(/([a-z])([A-Z0-9])/g,'$1\n$2').split('\n').map(esc).join('<wbr>'):esc(w)).join(' ');
  /* a team's colour as a line on the night background: a dark one is turned up until it shows, and stays its own hue; a black or
     a grey one is silver */
  const lit=c=>{ try{ let [h,s,l]=rgbHsl(...hexRgb(c).map(Number)); if(s<.14||l<.07) return l>.62?c:'#C9CED6'; s=clamp(s,.5,.88); l=Math.max(l,.5); const hex=()=>'#'+hslRgb(h,s,l).map(v=>('0'+Math.max(0,Math.min(255,v)).toString(16)).slice(-2)).join(''); let q=hex(); while(lumC(q)<.36&&l<.8){ l+=.02; q=hex(); } return q; }catch(e){ return c; } };
  /* the hub wears one colour, your team's: the tab you are on, a heading's mark, your own rows */
  const wear=()=>{ if(LG) all('#scr-hub>*').forEach(x=>x.style.setProperty('--tm',lit(teamCol(LG.teams[0])))); };
  /* a Share button that says so from the start: its picture is drawn in the half second after the page opens, and the button keeps its size */
  const share=(k,l)=>shareButton(k,l,l);
  /* a heading over a part of a page, and on its right what goes with it */
  const hd=(t,more,id)=>`<div class="hx-hd"${id?` id="${id}"`:''}><b>${t}</b>${more||''}</div>`;
  const seedOf=i=>(LG.seeds||[]).indexOf(i)+1, placeOf=i=>standings().findIndex(x=>x.i===i)+1, needD=()=>!(LG.dstRound===LG.cur&&DR.got[5]);
  ICONS.swap=['............','.......#....','.......##...','.#########..','.......##...','.......#....','....#.......','...##.......','..#########.','...##.......','....#.......','............'];
  ICONS.back=['............','.....##.....','....##......','...##.......','..##........','.###########','.###########','..##........','...##.......','....##......','.....##.....','............'];
  /* a small card: the card's own art, overall and name, without his four */
  const mini=(p,pos,more)=>`<div class="tc nc2 hx-mc t-${TIER(p)}${PURP(p)}"><div class="nc-art"><div class="nc-dots"></div>${p.pos==='D/ST'?`<div class="nc-lg">${nflImg(p.n,'')}</div>`:`<img class="nc-ph" src="${SHOT(p.id)}" alt="" onerror="this.style.visibility='hidden'">`}<div class="nc-ovr"><b class="rt">${p.r}</b><span>${pos||p.pos}</span></div></div><div class="nc-nm"><b data-fit="10">${esc(p.n)}</b></div>${more||''}</div>`;

  /* ── THE TOP ── the crest, whose team it is, and its season in chips; the trophies won are one of the chips */
  function top(){ const R=LG.rounds[LG.cur], me=LG.teams[0], n=titles().length, ach=typeof ACH_ON!=='undefined'&&ACH_ON;
    return `<div class="hb-top g" style="--tcol:${teamCol(me)}"><div class="fade"><div class="dots"></div></div>
      <div class="hb-me hx-me"><div class="hv-c">${crest(me)}</div>
        <div class="hx-id"><span class="tag">${esc(LG.name)} season${LG.phase==='done'?' · Over':HUBTAB==='next'?'':' · '+esc(R.label)}</span><b data-fit="13">${esc(me.name)}</b></div>
        <button class="home-btn" id="hb-menu" aria-label="Main menu">${HOME_ICON}</button>
        <div class="hb-chips"><span class="c-rec">${recTxt(me.st)}</span><span class="c-pl">${ordinal(placeOf(0))} of ${LG.teams.length}</span><span class="c-faab">$${me.faab??100}</span>${n?`<button id="hb-tro" aria-label="Seasons History"><span><canvas class="trophy"></canvas>${n}</span></button>`:''}${ach?`<button id="hb-ach" aria-label="Achievements"><span>${ACH_ICON}</span></button>`:''}</div></div></div>`; }

  /* ── WHAT A WEEK MOVED ── the first time you look after a week, the chips by your crest turn over to the new record and place,
     green or red, and in the standings every team slides from the place it had to the one it has. A small arrow by the place
     keeps which way it went until the next week. The table before that week is worked out from its results: nothing new is saved */
  function lastWeek(){ const R=LG.phase!=='done'&&LG.cur>1&&LG.rounds[LG.cur-1]; if(!R||R.kind!=='reg'||!R.games.every(g=>g.s)) return null; const X=LG.teams.map(t=>Object.assign({},t.st));
    R.games.forEach(({h,a,s})=>[[h,s[0],s[1]],[a,s[1],s[0]]].forEach(([i,m,t])=>{ const x=X[i]; x.g--; x.pf-=m; x.pa-=t; x[m>t?'w':m<t?'l':'t']--; })); return standings(X).map(x=>x.i); }
  let SEEN=null;
  function turn(el,old,good){ const now=el&&el.textContent; if(!el||now===old) return; const c=good==null?'':good?'#4ADE80':'#FF5D7E', on=c?{backgroundColor:c,color:'#0B0D11'}:{}; el.textContent=old;
    el.animate([{transform:'none'},{transform:'scaleY(0)'}],{duration:120,delay:380,easing:'ease-in',fill:'forwards'}).onfinish=e=>{ el.textContent=now; e.target.cancel(); if(!el.isConnected) return; fx('tick',.5); el.animate([Object.assign({transform:'scaleY(0)'},on),Object.assign({transform:'scaleY(1.12)',offset:.14},on),Object.assign({transform:'none',offset:.6},on),{transform:'none'}],{duration:1100,easing:'linear'}); }; }
  function chips(){ const me=LG.teams[0].st, now={id:LG.sid||LG.started,cur:LG.cur+LG.phase,rec:recTxt(me),w:me.w,l:me.l,pl:placeOf(0),n:LG.teams.length}, o=SEEN; SEEN=now; if(!o||o.id!==now.id||o.cur===now.cur||calm()) return;
    turn($('#scr-hub .c-rec'),o.rec,now.w>o.w&&now.l===o.l?true:now.l>o.l&&now.w===o.w?false:null); turn($('#scr-hub .c-pl'),ordinal(o.pl)+' of '+o.n,now.pl===o.pl?null:now.pl<o.pl); }
  const SLID='gfl-hub-table';
  function slide(){ if(HUBTAB!=='league'||calm()) return; const rows=all('#scr-hub .hx-tb1 .hx-tr[data-was]'); if(!rows.length) return; const id=(LG.sid||LG.started)+'|'+LG.cur; try{ if(localStorage.getItem(SLID)===id) return; localStorage.setItem(SLID,id); }catch(e){}
    const y=rows.map(r=>r.offsetTop); let any=0; rows.forEach((r,i)=>{ const k=+r.dataset.was, d=(y[k]??y[i])-y[i]; if(!d) return; any=1; const rk=r.querySelector('.rk'), t=rk.textContent, c=rk.className; rk.textContent=k+1; rk.className='rk'; r.style.zIndex=r.classList.contains('me')?3:d>0?2:1;
      r.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:460+Math.min(240,Math.abs(d)*1.2),delay:300,easing:'cubic-bezier(.45,0,.15,1)',fill:'backwards'}).onfinish=()=>{ r.style.zIndex=''; rk.textContent=t; rk.className=c; }; }); if(any) setTimeout(()=>{ if(rows[0].isConnected) fx('whoosh',.25); },300); }

  /* ── THE NEXT GAME ── on one screen: the stadium with both crests and what each side is worth, the way in, and the pairs as
     bars that meet in the middle (the matchup sheet's drawing), the better side in its colour */
  const colOf=p=>isPurp(p)?PURPC:TCOL[TIER(p)]||TCOL.silver, wd=r=>Math.round(clamp(((r||60)-58)/41,.05,1)*100);
  function pair(l,a,b,ask){ const d=a&&b?a.r-b.r:0, nm=p=>p?`<span class="${p.sub?'sub':''}"><b data-fit="10">${esc(p.pos==='D/ST'?p.n:isBackup(p)?'Backup':lastN(p.n))}</b>${p.season?`<small>${p.season}</small>`:''}</span>`:`<span class="ask"><b>${ask||''}</b></span>`;
    const w=(p,on)=>`<s class="${on?'w':''}" style="width:${p?wd(p.r):0}%"></s>`;
    return `<div class="hx-r"><em class="${a&&d>=0?'w':''}" style="--k:${a?colOf(a):''}">${a?a.r:''}</em><div style="--a:${a?colOf(a):''};--b:${b?colOf(b):''}"><div class="hx-rn">${nm(a)}<i>${l}</i>${nm(b)}</div><div class="hx-rb">${w(a,d>=0)}${w(b,d<=0)}</div></div><em class="${b&&d<=0?'w':''}" style="--k:${b?colOf(b):''}">${b?b.r:''}</em></div>`; }
  const marks=t=>gameLineup(t).map((p,k)=>p===t.roster[k]?p:Object.assign({},p,{sub:1}));
  const pips=L=>`<span class="hx-pips">${L.map(p=>`<i class="t-${TIER(p)}${PURP(p)}"></i>`).join('')}</span>`;
  /* the button that leads on says what comes next, here, after the waivers and after a pick: the same order as go() */
  const wayOn=()=>{ const R=LG.rounds[LG.cur], g=myGame(R); return g&&midOf()?'Back to the game':wireOpen()&&myBids().length?'Run waivers':offerOf()?'Pick a player':!g?'Sim '+esc(R.label.toLowerCase()):needD()?'Spin your defense':'Kick off'; };
  function next(){ const R=LG.rounds[LG.cur], g=myGame(R), me=LG.teams[0], wo=wireOpen(), po=LG.phase==='po';
    const acts=()=>`<div class="hx-go"><button class="btn w" id="hb-go">${wayOn()}</button>${wo?`<button class="btn" id="hx-wv">Waivers${pips(LG.wire)}</button>`:po&&g?'<button class="btn" id="hx-bk">Bracket</button>':''}</div>`;
    if(!g) return `<div class="hx-hero no">${sceneImg(po?'playoff':'day',teamCol(me))}<div class="hx-tags"><span>${esc(R.label)}</span></div><div class="hx-no"><div class="hv-c">${crest(me)}</div><b>${po?(R.bye&&R.bye.includes(0)?'You have a bye':'You’re out'):'No game this week'}</b></div></div>${acts()}${bracketHTML()}`;
    const home=g.h===0, o=home?g.a:g.h, t=LG.teams[o], sc=sceneFor(R,g), nd=needD(), on=midOf(), my=nd?null:DR.got[5], A=marks(me), B=marks(t), [hl]=headlineFor(R,g);
    const side=(T,i,d)=>`<div class="hx-t"><div class="hx-c"><div class="hv-c">${crest(T)}</div><div class="hx-od">${worth('Off',offR(T))}${worth('Def',d&&d.r,1)}</div></div><b data-fit="12">${nm(T)}</b><small>${recTxt(T.st)} · ${ordinal(placeOf(i))}</small></div>`;
    const tags=[po?sc.label:R.label,home?'Home':'Away',po?'':sc.label].filter(Boolean);   /* in the playoffs the round is said once */
    const fin=R.label==='The final';   /* the final has the trophy itself between the two crests */
    return `<div class="hx-hero${fin?' fin':''}">${sceneImg(fin?'trophy':sc.art,sc.home,sc.rain,sc.snow&&sc.art!=='snow')}<div class="hx-tags">${tags.map(x=>`<span>${esc(x)}</span>`).join('')}</div><div class="hx-vs${on?' on':''}">${side(me,0,my)}<i>${on?on.s.score.join('–'):home?'VS':'AT'}</i>${side(t,o,t.dst)}</div></div>
      ${acts()}
      <div class="hx-l">${A.map((p,k)=>pair(OSLOTS[k],p,B[k])).join('')}${pair('D/ST',my,t.dst,'Spin to see')}</div>
      <div class="hx-news"><span>B&amp;C News</span><b data-fit="11">${esc(hl)}</b></div>`; }

  /* the way on, from the Next page and from the waivers page: a pick that waits (12-24), the defense, the kickoff. Claims you have put in are settled before the pick:
     the man you pick could take the last place on the bench, and with a full bench none of your bids counts */
  const spin=()=>{ DR.i=5; DR.got[5]=null; screen('draft'); const k=packKept('D/ST'); if(!k) return stageSpin(); slotsHTML(); stageChoose('D/ST',LG.dpk.tier,k); };   /* (12-24) a pack already spun this week: the same cards */
  function go(){ const g=myGame();
    if(LG.phase==='done') return leaguePicker();   /* the season that's over stays until the next one's pack is opened */
    if(midOf()) return kickoff();
    if(wireOpen()&&myBids().length) return waivers(true);
    if(offerOf()) return stagePick();
    if(g&&needD()) return spin();
    if(wireOpen()) runWaivers();
    if(!g) return (simRound(),hub('next'));
    return kickoff(); }

  /* ── THE BRACKET ── two games side by side and the final on top, climbing to the trophy; it fits the width of a phone.
     A line runs from every game to the one its winner went on to; the round just played draws its lines, once */
  let BK_SEEN='';
  const won=g=>g&&g.s?(g.s[0]>g.s[1]?g.h:g.a):null;
  /* a game: two crests, two whole names, two numbers; the home side on top in the bracket (the better seed), under it in a week */
  function box(g,o={}){ const w=g&&g.s&&g.s[0]===g.s[1]?null:won(g), T=LG.teams, row=(i,sc)=>i==null?'<div class="hx-bt tbd"><span class="hx-cr"><span class="ini">?</span></span></div>':`<div class="hx-bt${w==null?'':w===i?' w':' l'}${i===0?' me':''}"><span class="hx-cr">${crest(T[i])}${o.seed?`<u>${seedOf(i)}</u>`:''}</span><b data-fit="10">${nm(T[i])}</b><em>${sc??(o.seed?'':`<small>${recTxt(T[i].st)}</small>`)}</em></div>`;
    const H=g?row(g.h,g.s&&g.s[0]):row(null), A=g?row(g.a,g.s&&g.s[1]):row(null); return `<div class="hx-bg${o.big?' big':''}">${o.seed?H+A:A+H}${g&&g.ot?'<span class="hx-ot">OT</span>':''}</div>`; }
  function bracketHTML(){ if(!LG.seeds||LG.phase==='reg') return ''; const T=LG.teams, po=LG.rounds.filter(r=>r.kind==='po'), n=LG.po, find=l=>po.find(r=>r.label===l);
    const wc=find('Wild card'), sf=find('Semifinals'), fi=find('The final'), S=LG.seeds;
    /* the semifinals before they're set: with six in it, the two with a bye each wait for somebody */
    const semis=n===2?[]:sf?sf.games:n===6?[{h:S[0],a:null},{h:S[1],a:null}]:[{h:S[0],a:S[3]},{h:S[1],a:S[2]}];
    /* a wild-card game stands under the semifinal its winner plays in, so no two lines cross */
    const wild=n===6?(wc?wc.games.slice():[{h:S[2],a:S[5]},{h:S[3],a:S[4]}]):[];
    if(n===6){ const at=g=>{ const w=won(g); return w==null||!sf?-1:sf.games.findIndex(x=>x.h===w||x.a===w); }, p=at(wild[0]), q=at(wild[1]); if(p===1||q===0||(p<0&&q<0)) wild.reverse(); }
    const game=(g,big)=>box(g,{seed:1,big});
    const X=[24.3,75.7], F=fi&&fi.games[0], key=[LG.sid].concat([...wild,...semis,F].map(won)).join('|'), fresh=BK_SEEN&&BK_SEEN!==key&&BK_SEEN.split('|')[0]===String(LG.sid)&&!calm(); BK_SEEN=key;
    /* every way up in grey, and over it the ones that have been taken: yours in your colour. The round just played draws its own */
    const svg=(c,h)=>`<svg class="${c}" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">${h}</svg>`;
    const lab=(t,L,late)=>`<div class="hx-bl">${svg('',L.map(x=>`<path d="${x.d}"/>`).join(''))}${svg(fresh&&late?'new':'',L.filter(x=>x.w!=null).sort((a,b)=>(a.w===0)-(b.w===0)).map(x=>`<path d="${x.d}" style="stroke:${x.w===0?lit(teamCol(T[0])):'#C9CED6'}"/>`).join(''))}<span>${t}</span></div>`;
    const up=semis.map((g,k)=>({d:`M${X[k]} 24V12H50V0`,w:won(g)})), in4=wild.map((g,k)=>({d:`M${X[k]} 24V0`,w:won(g)}));
    return `<div class="hx-bk" id="hx-bracket"><span class="hx-bn">The final</span><div class="hx-bf${won(F)!=null?' done':''}">${game(F,1)}<canvas class="trophy"></canvas></div>
      ${semis.length?lab('Semifinals',up,won(F)==null)+`<div class="hx-b2">${semis.map(g=>game(g)).join('')}</div>`:''}${wild.length?lab('Wild card',in4,!semis.some(x=>won(x)!=null))+`<div class="hx-b2">${wild.map(g=>game(g)).join('')}</div>`:''}</div>`; }

  /* ── WAIVERS ── a page of its own. On top the money you have left, falling as you bid; each man beside the one he would play
     for and what that is worth; your bid under them. When they run, each row turns over to who got him and for how much */
  const spare=()=>(LG.teams[0].faab??100)-myBids().reduce((a,b)=>a+b,0), cash=v=>(v<0?'-$':'$')+Math.abs(v);
  let CASH=0, CASH_T=0;
  function roll(to,ms){ const el=$('#wv-left'); if(!el) return; clearInterval(CASH_T); const from=CASH, t0=Date.now(), set=v=>{ CASH=v; el.textContent=cash(v); el.classList.toggle('neg',v<0); }; if(calm()||from===to) return set(to);
    CASH_T=setInterval(()=>{ const k=Math.min(1,(Date.now()-t0)/(ms||180)); set(Math.round(from+(to-from)*k)); if(k>=1) clearInterval(CASH_T); },16); }
  const wvBar=(R,me)=>`<div class="hx-bar" style="--tcol:${teamCol(me)}"><button class="hx-x" id="wv-x" aria-label="Back">${pxIcon('back')}</button><div class="hx-bt1"><b>Waivers</b><span>Bench <u>${(me.bench||[]).length} of ${BENCH_CAP}</u></span></div><div class="hx-cash"><b id="wv-left">${cash(spare())}</b><span>FAAB left</span></div></div>`;
  function wvRow(p,full){ const me=LG.teams[0], k=keyOf(p), u=upOver(me,p), b=(LG.bids||{})[k]||0;
    return `<div class="hx-w${b?' on':''}" data-k="${k}"><div class="hx-wi"><div class="hx-k">${kit(p,{extra:''})}</div><div class="hx-wg"><div class="hx-gain ${u.d>0?'up':u.d<0?'dn':''}"><b>${sg(u.d)}</b>${byeTxt(p)}</div>${u.who?mini(u.who):''}</div>
      ${full?'':`<div class="hx-bid${b?' on':''}"><button data-snd="1" data-d="-1" aria-label="Bid less">−</button><input data-k="${k}" inputmode="numeric" value="$${b}" aria-label="Your bid"><button data-snd="1" data-d="1" aria-label="Bid more">+</button></div>`}</div></div>`; }
  function waivers(run){ if(!wireOpen()) return hub('next'); const me=LG.teams[0], R=LG.rounds[LG.cur], full=(me.bench||[]).length>=BENCH_CAP; HUBTAB='next'; screen('hub'); CASH=spare();
    $('#scr-hub').innerHTML=wvBar(R,me)+`<div class="hx-wl">${full?'<div class="hx-full"><b>Bench full</b><button class="btn" id="wv-rel">Release a player</button></div>':''}${LG.wire.map(p=>wvRow(p,full)).join('')}</div><div class="hx-foot"><button class="btn w" id="wv-run">Run waivers</button></div>`;
    wear(); $('#wv-x').onclick=()=>hub('next'); $('#wv-run').onclick=()=>wvRun(); const rl=$('#wv-rel'); if(rl) rl.onclick=()=>bench(()=>waivers());
    all('.hx-bid').forEach(B=>{ const i=B.querySelector('input'), k=i.dataset.k, step=d=>bid(k,((LG.bids||{})[k]||0)+d); all('button',B).forEach(b=>hold(b,()=>step(+b.dataset.d)));
      const typed=()=>+String(i.value).replace(/[^0-9]/g,'');   /* what you type counts as you type it, whatever you tap next */
      i.onfocus=()=>{ i.value=(LG.bids||{})[k]||''; setTimeout(()=>{ try{ i.select(); }catch(e){} },0); }; i.oninput=()=>bid(k,typed(),true); i.onblur=()=>bid(k,typed()); i.onkeydown=e=>{ if(e.key==='Enter') i.blur(); }; });
    fit($('#scr-hub')); if(run) setTimeout(wvRun,calm()?0:260); }
  /* a bid: never less than nothing, never more than you have */
  function bid(k,v,typing){ const f=LG.teams[0].faab??100, was=(LG.bids||{})[k]||0; v=Math.max(0,Math.min(f,Math.round(v)||0)); LG.bids=LG.bids||{}; if(v) LG.bids[k]=v; else delete LG.bids[k];
    if(v!==was){ save(); fx('tick',v/Math.max(1,f)); } const i=document.querySelector('.hx-bid input[data-k="'+k+'"]'); if(i){ if(!typing||(i.value&&+i.value!==v)) i.value=typing?v:'$'+v; i.parentNode.classList.toggle('on',v>0); i.closest('.hx-w').classList.toggle('on',v>0); if(v!==was&&!typing&&!calm()) i.animate([{transform:`translateY(${v>was?6:-6}px)`},{transform:'none'}],{duration:110,easing:EASE}); } roll(spare()); }
  /* a tap is one; hold it and it runs, steadily, then fast. A thumb that lands on it to scroll the page counts for nothing */
  function hold(b,step){ let t=0, n=0; const stop=()=>{ clearTimeout(t); t=0; }, run=()=>{ step(); t=setTimeout(run,++n<5?95:34); };
    b.addEventListener('pointerdown',e=>{ if(e.button) return; stop(); n=0; t=setTimeout(run,300); });
    ['pointerup','pointercancel','pointerleave','blur'].forEach(k=>b.addEventListener(k,stop)); b.addEventListener('contextmenu',e=>e.preventDefault()); b.addEventListener('click',()=>{ if(n) n=0; else step(); }); }
  /* who got him: the winner's crest and name, what he paid, and what you bid if it wasn't enough */
  const face=p=>`<span class="hx-f t-${TIER(p)}${PURP(p)}"><img src="${SHOT(p.id)}" alt="" onerror="this.style.visibility='hidden'"></span>`;
  const bade=x=>`<span>you bid ${x.mine>x.bid&&!x.full?`<s>$${x.mine}</s>`:'$'+x.mine}</span>`;   /* struck out: it was more than you had left by then, so it never counted */
  const wvWho=p=>`${face(p)}<div class="hx-wn"><b data-fit="11">${esc(p.n)}</b><span><i class="t-${TIER(p)}">${p.r}</i> ${p.pos}</span></div>`;
  function wvDone(x){ const t=x.t!=null?LG.teams[x.t]:null;
    return `<div class="hx-won${x.t===0?' me':''}" style="--p:${t?lit(tcol(t)):'#3A414D'}">${wvWho(x.p)}${t?`<div class="hx-wt">${crest(t)}<div><b data-fit="10">${nm(t)}</b>${x.mine&&x.t!==0?bade(x):x.n>1?`<span>next $${x.second}</span>`:''}</div></div><em>$${x.bid}</em>`:`<div class="hx-wt"><div><b>${x.full?'Bench full':'No claims'}</b>${x.mine?bade(x):''}</div></div><em></em>`}</div>`; }
  /* the last picks (12-24), the best man first: the same row, and nobody paid for him */
  const pickRows=()=>LG.pickLog.slice().sort((a,b)=>b.p.r-a.p.r).map(({t,p})=>`<div class="hx-won${t===0?' me':''}" style="--p:${lit(tcol(LG.teams[t]))}">${wvWho(p)}<div class="hx-wt">${crest(LG.teams[t])}<div><b data-fit="10">${nm(LG.teams[t])}</b></div></div></div>`).join('');
  function wvRun(){ if(!wireOpen()) return hub('next'); { const b=$('#wv-run'); if(b) b.onclick=null; } const rows=all('.hx-w'), L=$('.hx-wl'), foot=$('.hx-foot'), full=$('.hx-full'); runWaivers(); const log=new Map((LG.wireLog||[]).map(x=>[x.p.id+'-'+x.p.season,x]));
    if(full) full.remove(); foot.classList.add('off'); L.scrollTop=0; const quick=calm(), end=()=>{ if(!foot.isConnected) return; foot.classList.remove('off'); foot.innerHTML=`<button class="btn w" id="wv-go">${wayOn()}</button>`; $('#wv-go').onclick=()=>go(); const u=$('.hx-bt1 u'); if(u) u.textContent=(LG.teams[0].bench||[]).length+' of '+BENCH_CAP; };
    const show=(el,x)=>{ el.classList.add('done'); el.firstElementChild.innerHTML=wvDone(x); fit(el); };
    if(quick){ rows.forEach(el=>{ const x=log.get(el.dataset.k); if(x) show(el,x); }); roll(LG.teams[0].faab); return end(); }
    let i=0; CASH=(LG.teams[0].faab??100)+(LG.wireLog||[]).filter(x=>x.t===0).reduce((a,x)=>a+x.bid,0); roll(CASH);   /* the money comes back, then each win is paid for */
    const one=()=>{ const el=rows[i++]; if(!el||!el.isConnected) return end(); const x=log.get(el.dataset.k), w=el.firstElementChild, h0=el.offsetHeight; if(!x) return one();
      w.animate([{transform:'perspective(700px) rotateX(0)'},{transform:'perspective(700px) rotateX(90deg)'}],{duration:130,easing:'ease-in',fill:'forwards'}).onfinish=a=>{ show(el,x); const h1=el.offsetHeight; a.target.cancel(); fx(x.t===0?'flip':'slap',TIER(x.p));
        el.animate([{height:h0+'px'},{height:h1+'px'}],{duration:190,easing:EASE}); w.animate([{transform:'perspective(700px) rotateX(-90deg)'},{transform:'perspective(700px) rotateX(0)'}],{duration:190,easing:EASE});
        if(x.t===0){ roll(CASH-x.bid,420); setTimeout(()=>{ fx('coin'); const c=el.querySelector('.hx-wt img,.hx-wt .ini'); if(c&&typeof PFX!=='undefined') PFX.burst(c,TIER(x.p),46,{sp:230,up:110,life:1}); },160); } setTimeout(one,x.t===0||x.mine?430:170); }; };
    setTimeout(one,120); }

  /* ── THE TRAY ── it rises from the bottom like the card between plays; a tap outside it, or its ✕, and it goes */
  function tray(host,ttl,html,o={}){ all(':scope>.hx-tray',host).forEach(x=>x.remove()); const el=document.createElement('div'); el.className='hx-tray'+(o.cls?' '+o.cls:''); el.innerHTML=`<div class="hx-tb"><div class="hx-ty"><b>${ttl}</b><button class="hx-x" aria-label="Close">✕</button></div>${html}</div>`; if(LG) el.style.setProperty('--tm',lit(teamCol(LG.teams[0]))); host.appendChild(el);
    const close=()=>{ if(el.dataset.gone) return; el.dataset.gone=1; if(o.gone) o.gone(); if(calm()) return el.remove(); el.classList.add('out'); setTimeout(()=>el.remove(),170); };
    el.addEventListener('click',e=>{ if(e.target===el) close(); }); el.querySelector('.hx-x').onclick=close; fit(el); return {el,close}; }
  /* ── THE OTHER SCORES (12-30) ── the week you just played, over the season's page: the other games one by one, as the schedule
     has them. A tap anywhere, or the ✕, and it goes, also while they still come in; the thumb that was going for Next again
     does not count. R is the round as it was before the week moved on. Off: LAB.otherScores=0 */
  function scores(R){ const G=R&&(window.LAB&&LAB.otherScores!=null?LAB.otherScores:1)?R.games.filter(g=>g.s&&g.h!==0&&g.a!==0):[]; if(!G.length||!myGame(R)||(R.kind==='po'&&$('#hx-bracket'))) return null;   /* out of the playoffs: the bracket on the page has the same scores */
    const t=tray($('#scr-hub'),esc(R.label),`<div class="hx-os">${G.map((g,i)=>box(g).replace('>',` style="--i:${i}">`)).join('')}</div>`,{cls:'os'+(calm()?' still':'')}), t0=Date.now();
    t.el.addEventListener('click',e=>{ e.stopPropagation(); if(Date.now()-t0>300) t.close(); },true); return t; }   /* before the tray's own ways to close: with one game in it the second tap lands beside it */
  /* a man's line this season, for under his name */
  const line=(p,bare)=>{ const P=LG.pl||{}, k=LG.teams[0].roster.indexOf(p), s=P['0:'+p.id+'-'+p.season]||(k>=0&&P['0:'+k]&&P['0:'+k].id===p.id?P['0:'+k]:null);   /* a season from before his line went by his name kept it by his place */
    if(!s||!s.g) return bare?'':p.season+' · no games yet';
    return p.pos==='QB'?`${s.py} yds · ${s.ptd} TD · ${s.int} INT`:p.pos==='RB'?`${s.ry} yds · ${s.rushtd} TD`:`${s.rec} rec · ${s.recy} yds · ${s.rtd} TD`; };
  const isNew=p=>(LG.newIds||[]).includes(keyOf(p));
  /* a season card three to a row: who he is and his four, then what he has left and whether he can play */
  const left=v=>v>60?'var(--green)':v>30?'var(--yellow)':'var(--red)';
  const byeTxt=p=>onBye(p)?'<span class="hx-by on">On bye</span>':byeWeek(p)!=null&&p.pos!=='D/ST'?`<span class="hx-by">Bye ${wkShort(LG.rounds[byeWeek(p)])}</span>`:'';
  const foot=p=>{ if(p.pos==='D/ST') return '<span class="hx-by">This week</span>'; const v=Math.round(p.sta??100); return `<div class="hx-sta"><i><s style="width:${v}%;background:${left(v)}"></s></i><em>${v}</em></div>${p.inj?`<span class="hx-by out">Out · ${injShort(p.inj)}</span>`:byeTxt(p)}`; };
  const kit=(p,o)=>tcHTML(p,Object.assign({noSta:true,noBye:true,noInj:true,extra:foot(p)},o));
  const starter=k=>kit(LG.teams[0].roster[k],{pos:OSLOTS[k],pick:'s'+k}), reserve=j=>{ const p=LG.teams[0].bench[j]; return kit(p,{isNew:isNew(p),pick:'b'+j}); };
  const spot=pos=>`<div class="hx-none"><b>${pos}</b></div>`;
  /* two cards change places: copies of them fly on a layer over the tray (the row they sit in scrolls, and would cut them off),
     the man coming in over the man going out. gone (12-24): he is let go, so he does not take the other's place: he drops off the screen */
  function trade(a,b,then,gone){ const T=a&&a.closest('.hx-tray'); if(calm()||!T||!b) return then(); const H=T.getBoundingClientRect(), z=H.width/T.offsetWidth||1, at=el=>{ const r=el.getBoundingClientRect(); return {x:(r.left-H.left)/z,y:(r.top-H.top)/z,w:r.width/z,h:r.height/z}; }, A=at(a), B=at(b);
    const fly=(el,p,q,top)=>{ const c=el.cloneNode(true); c.className+=' hx-fly'; c.style.cssText+=`;left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;z-index:${top?3:2}`; T.appendChild(c); el.style.visibility='hidden'; const dx=q.x-p.x, dy=q.y-p.y; return c.animate([{transform:'none'},{transform:`translate(${dx*.5}px,${dy*.5+(top?-16:12)}px) scale(${top?1.07:.93})`,offset:.5},{transform:`translate(${dx}px,${dy}px)`}],{duration:320,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'}); };
    const ar=T.querySelector('.hx-ar'); if(ar) ar.remove(); fx('whoosh',.5); fly(a,A,B,!!gone); fly(b,B,gone?{x:B.x,y:H.height/z}:A,!gone).onfinish=()=>{ fx('slap'); then(); }; }
  /* YOUR TEAM: a man on the left, the men who could take his place beside him; tap one and they change places */
  function swap(id){ const me=LG.teams[0], B=me.bench||[], s=id[0]==='s', n=+id.slice(1), p=s?me.roster[n]:B[n]; if(!p) return; const list=(s?B:me.roster).map((q,k)=>({q,k})).filter(x=>x.q.pos===p.pos);
    const card=(q,on,k)=>`<div class="hx-sc" data-k="${k}">${tcHTML(q,{pos:on?OSLOTS[k]:q.pos,stat:line(q),isNew:!on&&isNew(q)})}${on?'':`<button class="btn hx-rel" data-rel="${k}">Release</button>`}</div>`;
    const t=tray($('#scr-hub'),p.pos,`<div class="hx-sw"><div class="hx-him">${card(p,s,n)}${list.length?`<i class="hx-ar">${pxIcon('swap')}</i>`:''}</div><div class="hx-al">${list.length?list.map(x=>card(x.q,!s,x.k)).join(''):spot(p.pos)}</div></div>`), him=t.el.querySelector('.hx-him .tc'); let busy=false;
    all('.hx-al .hx-sc>.tc',t.el).forEach(c=>c.onclick=()=>{ if(busy) return; busy=true; const k=+c.parentNode.dataset.k, on=s?n:k, off=s?k:n; trade(him,c,()=>{ startPlayer(off,on,true); put('s'+on,starter(on)); put('b'+off,reserve(off)); worthNow(); teamPic(); setTimeout(t.close,calm()?0:140); }); });
    all('[data-rel]',t.el).forEach(b=>b.onclick=()=>release(+b.dataset.rel,()=>{ t.close(); hub('team'); })); }
  const put=(id,html)=>{ const c=document.querySelector('.hx-g3 .tc[data-pick="'+id+'"]'); if(!c) return; const d=document.createElement('div'); d.innerHTML=html; const e=d.firstElementChild; c.replaceWith(e); fit(e); if(!calm()) e.animate([{transform:'scale(.94)'},{transform:'none'}],{duration:240,easing:EASE}); };
  /* the bench alone, to let somebody go before you bid */
  function bench(then){ const B=LG.teams[0].bench||[], t=tray($('#scr-hub'),'Bench',`<div class="hx-al solo">${B.map((q,j)=>`<div class="hx-sc">${tcHTML(q,{stat:line(q)})}<button class="btn hx-rel" data-rel="${j}">Release</button></div>`).join('')}</div>`); all('[data-rel]',t.el).forEach(b=>b.onclick=()=>release(+b.dataset.rel,then)); }
  /* (12-24) A FULL BENCH AND A MAN YOU PICKED: he on the left, your six beside him, the lowest first. Tap one and he leaves for him, or pass; both count at the tap.
     The ✕ and Leave, which stays in reach over the tray, leave it for later, and only for later: he is the one you picked. Nobody can be tapped in the first moment: the tray comes up under a thumb that was still going for one of the three */
  function room(then){ const o=offerOf(), p=o&&o.c[o.t]; if(!p) return; let busy=false, ready=false; setTimeout(()=>ready=true,600);
    const t=tray($('#scr-draft'),'Bench',`<div class="hx-sw"><div class="hx-him"><div class="hx-sc">${tcHTML(p,{stat:line(p,1)})}</div><i class="hx-ar">${pxIcon('swap')}</i></div><div class="hx-al">${LG.teams[0].bench.map((q,k)=>({q,k})).sort((a,b)=>a.q.r-b.q.r).map(({q,k})=>`<div class="hx-sc" data-k="${k}">${tcHTML(q,{stat:line(q,1)})}</div>`).join('')}</div></div><div class="hx-ps"><button class="btn" id="hx-pass">Pass</button></div>`,{cls:'rm',gone:()=>{ if(!busy) leaveDraft(); }});
    const end=j=>{ busy=true; pickEnd(j); };
    all('.hx-al .hx-sc>.tc',t.el).forEach(c=>c.onclick=()=>{ if(busy||!ready) return; const j=+c.parentNode.dataset.k; end(j); trade(t.el.querySelector('.hx-him .tc'),c,()=>{ setTimeout(t.close,calm()?0:180); then(j); },true); });
    $('#hx-pass').onclick=()=>{ if(busy||!ready) return; end(-1); fx('drop'); t.close(); then(-1); }; }
  /* letting a man go asks with his card (the game's own question, v6-menus.js) */
  function release(j,then){ const me=LG.teams[0], p=(me.bench||[])[j]; if(!p) return; ask({title:'Release '+lastN(p.n)+'?',card:p,yes:'Release',no:'Keep him',danger:true},()=>{ const i=me.bench.indexOf(p); if(i<0) return; me.bench.splice(i,1); save(); fx('drop'); then(); }); }
  const teamPic=()=>shareWarm('team','t'+LG.cur+JSON.stringify(LG.teams[0].roster.map(p=>p.id+p.r))+recTxt(LG.teams[0].st)+(DR.got[5]?DR.got[5].id:''),()=>cardTeam(teamShareData()));

  /* ── YOUR TEAM ── on one screen, over your own stadium, where they line up: the receivers wide and the tight end inside, the
     back and the defense either side of the quarterback; the bench under it, a place for every man it can hold. Tap one for
     all there is about him and for who could take his place. Then the defense: this week's ten, and what each week's did */
  function worthNow(){ const el=document.querySelector('.hx-lh .hx-od'); if(!el) return; const was=el.innerText, d=needD()?null:DR.got[5]; el.innerHTML=worth('Off',offR(LG.teams[0]))+worth('Def',d&&d.r,1); if(el.innerText!==was&&!calm()) el.firstElementChild.animate([{transform:'scale(1.25)'},{transform:'none'}],{duration:260,easing:EASE}); }
  const worth=(l,r,d)=>r==null?'':`<span class="t-${TIER(r,d)}"><b>${r}</b><i>${l}</i></span>`;
  function men(d){ if(typeof GAME==='undefined'||!GAME.men||!d) return ''; const U=GAME.men(d), L=GAME.dlab;
    return `<div class="hx-tb1">${['DL','LB','CB','S'].flatMap(k=>U[k]).map(m=>`<div class="hx-tr np t-${TIER(m.r)}" style="--p:var(--tc)"><span class="rk">${m.lab||m.pos}</span><b data-fit="10.5">${esc(m.name||m.lab||m.pos)}</b><div>${m.k.map(k=>`<span><u>${m.s[k]}</u> ${L[k]}</span>`).join('')}</div><em style="color:var(--tc)">${m.r}</em></div>`).join('')}</div>`; }
  function team(){ const me=LG.teams[0], B=me.bench||[], d=DR.got[5]&&LG.dstRound===LG.cur?DR.got[5]:null, D=LG.dst, tot=D.reduce((a,x)=>({sk:a.sk+x.sk,take:a.take+x.take,pa:a.pa+x.pa}),{sk:0,take:0,pa:0});
    return `<div class="hx-ln">${sceneImg('night',teamCol(me))}<div class="hx-lh"><div class="hx-od">${worth('Off',offR(me))}${worth('Def',d&&d.r,1)}</div>${share('team','Share')}</div>
      <div class="hx-g3 hx-k">${[2,4,3,1,0].map(starter).join('')}${d?kit(d,{pos:'D/ST',pick:'d'}):LG.phase!=='done'&&myGame()?'<button class="hx-none" id="hx-spin"><span><b>D/ST</b>Spin</span></button>':spot('D/ST')}</div></div>
      ${hd('Bench',`<span>${B.length} of ${BENCH_CAP}</span>`)}<div class="hx-g3 hx-k">${B.map((p,j)=>reserve(j)).join('')}${'<div class="hx-none"></div>'.repeat(Math.max(0,BENCH_CAP-B.length))}</div>
      ${d||D.length?hd('Defense',d?`<span>${d.season} ${esc(d.n)}</span>`:'','hx-def'):''}${men(d)}
      ${D.length?`<div class="tiles">${[[D.length,'Games'],[tot.sk,'Sacks'],[tot.take,'Takeaways'],[(tot.pa/D.length).toFixed(1),'Pts allowed/g']].map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
      <div class="hx-tb1">${D.slice().reverse().map(x=>`<div class="hx-tr hx-dw" style="--p:transparent"><span class="rk">${esc(String(x.round).replace(/^Week /,'W').replace('Wild card','WC').replace('Semifinals','SF').replace('The final','F'))}</span><span class="hx-tp">${nflImg(x.n,'')||'<span class="ini">D</span>'}</span><b data-fit="10.5">${x.season} ${esc(x.n)}</b><div><span><u>${x.sk}</u> Sacks</span><span><u>${x.take}</u> Take</span><span><u>${x.ya}</u> Yds</span></div><em>${x.pa}<small>pts</small></em></div>`).join('')}</div>`:''}`; }

  /* ── THE SCHEDULE ── the season as a strip of squares, then a row a week: who it was, his whole name, the score; tap one for
     everybody's games that week, drawn like the bracket's */
  function sched(){ const R=LG.rounds, T=LG.teams, over=LG.phase==='done', S=standings(), place=i=>ordinal(S.findIndex(x=>x.i===i)+1);
    const strip=R.map((x,k)=>{ const r=myRes(myGame(x)); return `<i class="${r?r.k:k===LG.cur&&!over?'now':''}"></i>`; }).join('');
    const wk=(x,k)=>{ const g=myGame(x), r=myRes(g), now=k===LG.cur&&!over, o=g?T[g.h===0?g.a:g.h]:null, oi=g?(g.h===0?g.a:g.h):-1, bt=LG.byes&&x.kind==='reg'?Object.keys(LG.byes).filter(t=>LG.byes[t]===k).sort():[], mine=bt.length?[...T[0].roster,...(T[0].bench||[])].filter(p=>onBye(p,k)):[];
      return `<details class="hx-wk${now?' now':''}"><summary><span class="wn">${wkShort(x)}</span>${o?`<span class="hx-cr">${crest(o)}</span><span class="hx-wo"><b data-fit="11">${nm(o)}</b><small>${g.h===0?'vs':'at'} · ${recTxt(o.st)} · ${place(oi)}</small></span>`:`<span class="hx-cr"></span><span class="hx-wo"><b>${x.bye&&x.bye.includes(0)?'Bye':'No game'}</b></span>`}
        ${r?`<em class="${r.k}">${r.m}-${r.t}${g.ot?'<small>OT</small>':''}</em><span class="wl ${r.k}">${r.k}</span>`:now&&g?'<span class="hx-nx">Next</span>':''}</summary>
        ${bt.length?`<div class="wk-bye"><span class="tag">Byes</span><span>${bt.join(' · ')}</span>${mine.length?`<b>Yours: ${mine.map(p=>esc(lastN(p.n))).join(', ')}</b>`:''}</div>`:''}<div class="hx-b2" data-w="${k}"></div></details>`; };
    return `${bracketHTML()}${hd('Your season',share('season','Share'))}<div><div class="ss" style="--n:${R.length}">${strip}</div><div class="ssl"><span>${wkShort(R[0])}</span><span>${recTxt(T[0].st)}</span><span>${wkShort(R[R.length-1])}</span></div></div><div class="hx-wks">${R.map(wk).join('')}</div>`; }

  /* a week's games are drawn when it's opened, yours first */
  function week(el){ const B=el.querySelector('.hx-b2'); if(!B||B.firstChild) return; const G=LG.rounds[+B.dataset.w].games.slice().sort((a,b)=>((b.h===0||b.a===0)-(a.h===0||a.a===0))); B.innerHTML=G.map(q=>box(q)).join(''); requestAnimationFrame(()=>fit1(B)); }

  /* SUBS IN A GAME: the same tray. The five on the field in a row, each with the energy he has left; the one you tap stands
     on the left and the men who could come in for him beside him */
  function subs(sel){ if(!subsAvail()) return; const M=MATCH.M, me=LG.teams[0], st=GAME.stamina(), inL=new Set(M.lineup.map(keyOf)), pool=[...me.roster,...(me.bench||[])], now=M.lineup.map((p,i)=>Object.assign({},p,{sta:Math.round(st[i])}));
    const alts=i=>pool.filter(q=>q.pos===M.lineup[i].pos&&!q.inj&&!(M.out||[]).includes(keyOf(q))&&!inL.has(keyOf(q)));
    if(sel==null){ const can=now.map((p,i)=>i).filter(i=>alts(i).length); sel=can.sort((a,b)=>now[a].sta-now[b].sta)[0]??0; }
    const col=v=>v>60?'var(--green)':v>30?'var(--yellow)':'var(--red)', five=now.map((p,i)=>`<button class="hx-m t-${TIER(p)}${PURP(p)}${i===sel?' on':''}" data-i="${i}"><img src="${SHOT(p.id)}" alt="" onerror="this.style.visibility='hidden'"><b>${OSLOTS[i]}</b><i><s style="width:${p.sta}%;background:${col(p.sta)}"></s></i></button>`).join('');
    const op={noBye:true}, L=alts(sel), host=$('#scr-game'), lock=$('#ctrl'); lock.classList.add('lock');
    const t=tray(host,'Subs',`<div class="hx-five">${five}</div><div class="hx-sw"><div class="hx-him"><div class="hx-sc">${tcHTML(now[sel],Object.assign({pos:OSLOTS[sel]},op))}</div>${L.length?`<i class="hx-ar">${pxIcon('swap')}</i>`:''}</div><div class="hx-al">${L.length?L.map(q=>`<div class="hx-sc" data-k="${keyOf(q)}">${tcHTML(q,op)}</div>`).join(''):spot(OSLOTS[sel])}</div></div>`,{cls:'game',gone:()=>lock.classList.remove('lock')}); let busy=false;
    if(HX_SUB) t.el.classList.add('still'); HX_SUB=true; const c0=t.close; t.el.querySelector('.hx-x').onclick=()=>{ HX_SUB=false; c0(); }; t.el.addEventListener('click',e=>{ if(e.target===t.el) HX_SUB=false; });
    all('.hx-m',t.el).forEach(b=>b.onclick=()=>subs(+b.dataset.i));
    all('.hx-al .hx-sc>.tc',t.el).forEach(c=>c.onclick=()=>{ if(busy) return; const q=pool.find(x=>keyOf(x)===c.parentNode.dataset.k), out=M.lineup[sel]; if(!q) return; if(!between()) return t.close(); busy=true;
      trade(t.el.querySelector('.hx-him .tc'),c,()=>{ if(!between()) return t.close(); if(out&&!isBackup(out)) out.sta=Math.round(GAME.stamina()[sel]); MATCH.subSlot(sel,q); GAME.reset(true); if(!t.el.dataset.gone) subs(sel); }); }); }
  /* a man comes in between two plays and at no other time: the clock waits under an open tray (12-24), and nothing else may start under it */
  const between=()=>['pre','regroup'].includes(GAME.S.phase)&&!$('#ban').classList.contains('show');
  let HX_SUB=false;

  /* ── THE LEAGUE ── a row a team or a man: his place, his crest or face, his whole name, the number it's sorted by large on
     the right and the others small under the name; tap a heading and that number is the large one */
  const PT=[['mvp','MVP'],['pass','Passing'],['rush','Rushing'],['recv','Receiving']];
  /* the table itself, for the season and the tournament: rows are {rk,me,p(colour),pic,name,sub,line(after it)} */
  const table=(cols,by,rows,attr)=>`<div class="hx-th" style="--n:${cols.length}">${cols.map((c,j)=>`<button ${attr}="${j}" class="${j===by?'on':''}">${c[0]}</button>`).join('')}</div><div class="hx-tb1${rows.length<=12?' gr':''}">${rows.map(o=>`<div class="hx-tr${o.me?' me':''}${o.pl?' pl':''}" style="--p:${o.p}"${o.was!=null?` data-was="${o.was}"`:''}${o.tcol?` data-tcol="${o.tcol}"`:''}><span class="rk${o.was==null||o.was===o.rk-1?'':o.was>=o.rk?' hx-up':' hx-dn'}">${o.rk}</span><span class="hx-tp">${o.pic}</span><b data-fit="10.5">${esc(o.name)}${o.pos?` <small>${esc(o.pos)}</small>`:''}</b><div data-fit="10">${cols.map((c,j)=>j===by?'':`<span><u>${(c[2]||c[1])(o.r)}</u> ${c[3]||c[0]}</span>`).join('')}</div><em>${px((cols[by][2]||cols[by][1])(o.r))}</em></div>${o.line||''}`).join('')}</div>`;
  /* the three best on top as cards */
  const podium=(L,val,lab)=>`<div class="hx-pod">${[L[1],L[0],L[2]].map((o,i)=>!o?'<div></div>':`<div class="${i===1?'first':''}${o.me?' me':''}">${o.card}<em>${px(val(o.r))}</em><span>${lab}</span></div>`).join('')}</div>`;
  function league(){ const S=standings(), po=LG.phase==='reg'?LG.po:0, per=(v,g)=>g?v/g:0, f1=v=>v.toFixed(1), sgn=d=>d>0?'+'+d:d<0?'–'+Math.abs(d):'0', hurtL=injured();
    if(LGTAB==='dst') LGTAB='def'; if(LGTAB==='inj'&&!hurtL.length||LGTAB==='wire'&&!(LG.wireLog||[]).length||LGTAB==='picks'&&!(LG.pickLog||[]).length) LGTAB='table';
    const TT=[['table','Standings'],['off','Offense'],['def','Defense']], X=[...(hurtL.length?[['inj','Injuries']]:[]),...((LG.wireLog||[]).length?[['wire','Waivers']]:[]),...((LG.pickLog||[]).length?[['picks','Picks']]:[])], chip=([k,l])=>`<button data-k="${k}" class="${k===LGTAB?'on':''}">${l}</button>`;
    const chips=`<div class="lgc">${TT.map(chip).join('')}<span class="gap"></span>${PT.map(chip).join('')}${X.length?'<span class="gap"></span>'+X.map(chip).join(''):''}</div>`;
    if(LGTAB==='inj') return chips+injuries(hurtL); if(LGTAB==='wire') return chips+`<div class="hx-tb1">${LG.wireLog.map(wvDone).join('')}</div>`; if(LGTAB==='picks') return chips+`<div class="hx-tb1">${pickRows()}</div>`;
    const P=Object.values(LG.pl||{}).filter(p=>!isBackup(p)), team=x=>({ti:x.i,name:x.t.name,s:x.s});
    /* [heading, value to sort by (higher first), what to show] */
    const V={
      table:{rows:S.map(team),cols:[['W–L',x=>pct(x.s)*1e4+(x.s.pf-x.s.pa),x=>recTxt(x.s)],['PF',x=>x.s.pf],['PA',x=>-x.s.pa,x=>x.s.pa],['+/–',x=>x.s.pf-x.s.pa,x=>sgn(x.s.pf-x.s.pa),'Diff'],['FAAB',x=>LG.teams[x.ti].faab??100,x=>'$'+(LG.teams[x.ti].faab??100)]]},
      off:{rows:S.map(team),cols:[['Pts/g',x=>per(x.s.pf,x.s.g),x=>f1(per(x.s.pf,x.s.g))],['Pass/g',x=>per(x.s.py,x.s.g),x=>Math.round(per(x.s.py,x.s.g)),'Pass'],['Rush/g',x=>per(x.s.ry,x.s.g),x=>Math.round(per(x.s.ry,x.s.g)),'Rush'],['Yds/g',x=>per(x.s.py+x.s.ry,x.s.g),x=>Math.round(per(x.s.py+x.s.ry,x.s.g)),'Yds'],['TO',x=>-x.s.give,x=>x.s.give]]},
      def:{rows:S.map(team),cols:[['PA/g',x=>-per(x.s.pa,x.s.g),x=>f1(per(x.s.pa,x.s.g))],['Yds/g',x=>-per(x.s.ya,x.s.g),x=>Math.round(per(x.s.ya,x.s.g))],['Sacks',x=>x.s.sk],['Take',x=>x.s.take]]},
      mvp:{rows:race(),cols:[['Vote',p=>p.vote,p=>Math.round(p.vote*100)+'%'],['Yds',p=>ydsOf(p.m)],['TD',p=>tdOf(p.m)]]},
      pass:{rows:P.filter(p=>p.att>0),cols:[['Yds',p=>p.py],['Cmp%',p=>p.comp/p.att,p=>Math.round(p.comp/p.att*100)],['TD',p=>p.ptd],['Int',p=>-p.int,p=>p.int],['Y/A',p=>p.py/p.att,p=>f1(p.py/p.att)]]},
      rush:{rows:P.filter(p=>p.car>0),cols:[['Yds',p=>p.ry],['Car',p=>p.car],['Avg',p=>p.ry/p.car,p=>f1(p.ry/p.car)],['TD',p=>p.rushtd],['Fum',p=>-(p.fum||0),p=>p.fum||0]]},
      recv:{rows:P.filter(p=>p.rec>0),cols:[['Yds',p=>p.recy],['Rec',p=>p.rec],['Tgt',p=>p.tgt],['Avg',p=>p.recy/p.rec,p=>f1(p.recy/p.rec)],['TD',p=>p.rtd]]}}[LGTAB];
    const by=LGSORT.tab===LGTAB?Math.max(0,LGSORT.k):0, cols=V.cols, isP=PT.some(t=>t[0]===LGTAB), rows=V.rows.slice(), usual=LGTAB==='table'&&by===0; if(!usual) rows.sort((a,b)=>cols[by][1](b)-cols[by][1](a));
    if(!rows.length) return chips+'<div class="lds"><div class="lg-empty">No games played yet</div></div>';
    const T=LG.teams, old=usual&&lastWeek(), out=rows.slice(0,40).map((r,i)=>({r,rk:i+1,was:old?old.indexOf(r.ti):null,me:r.ti===0,p:tcol(T[r.ti]),name:isP?r.n:r.name,pos:isP?r.pos:'',pic:isP?`${face(r)}${crest(T[r.ti])}`:crest(T[r.ti]),pl:usual&&po&&i<po,line:usual&&po&&i===po-1&&i<rows.length-1?'<div class="pline">Playoff line</div>':'',card:isP?mini(r,'',`<div class="hx-pt1">${crest(T[r.ti])}</div>`):''}));
    return chips+(isP?podium(out,cols[by][2]||cols[by][1],cols[by][0]):'')+table(cols,by,out,'data-s'); }
  /* everyone out, yours first */
  const injured=()=>LG.teams.flatMap((t,i)=>[...t.roster,...(t.bench||[])].filter(p=>p.inj).map(p=>({i,p,start:t.roster.includes(p)}))).sort((a,b)=>(a.i?1:0)-(b.i?1:0)||b.p.inj.g-a.p.inj.g);
  const injuries=L=>`<div class="hx-tb1">${L.map(({i,p,start})=>`<div class="hx-tr in1${i===0?' me':''}" style="--p:${tcol(LG.teams[i])}"><span class="rk">${p.pos}</span><span class="hx-tp">${face(p)}${crest(LG.teams[i])}</span><b data-fit="10.5">${esc(p.n)}</b><div><span>${esc(p.inj.n)}${start?'':' · bench'}</span></div><em>${injShort(p.inj)}</em></div>`).join('')}</div>`;

  /* ── THE END OF A SEASON ── win it and it's a title: the trophy under the lights, your crest, CHAMPIONS, confetti in your
     colours once, and the final as two crests and two numbers; then the man of the season, the team that won it, the
     bracket. Lose it, and it's how far you got and who won */
  const PARTY='gfl-season-party';
  function finals(g){ const T=LG.teams, w=won(g), side=(i,sc)=>`<div class="hx-ft${w===i?' w':''}"><div class="hv-c">${crest(T[i])}</div><b data-fit="11">${nm(T[i])}</b><em>${sc}</em></div>`; return `<div class="hx-fin"><span>The final${g.ot?' · OT':''}</span>${side(g.h,g.s[0])}${side(g.a,g.s[1])}</div>`; }
  function starStats(m){ return m.pos==='QB'?[[m.py,'Pass yds'],[m.ptd,'TD'],[m.int,'Int']]:m.pos==='RB'?[[m.ry,'Rush yds'],[m.rushtd,'TD'],[m.rec,'Rec']]:[[m.recy,'Rec yds'],[m.rtd,'TD'],[m.rec,'Rec']]; }
  function title(){ const me=LG.teams[0], w=LG.champ===0, c=LG.teams[LG.champ], fin=LG.rounds[LG.rounds.length-1], fg=fin&&fin.games[0], P=Object.values(LG.pl||{}).filter(p=>p.ti===0&&!isBackup(p)&&p.id).sort((a,b)=>shScore(b)-shScore(a)), m=P[0], end=seasonFinish(), q=m&&(POOL.find(x=>String(x.id)===String(m.id)&&String(x.season)===String(m.season))||me.roster.find(p=>p.id===m.id));
    const lead=[['py','Pass yds'],['ry','Rush yds'],['recy','Rec yds']].map(([k,l])=>{ const b=P.slice().sort((x,y)=>(y[k]||0)-(x[k]||0))[0]; return b&&b[k]?[b[k],l,b.n]:null; }).filter(Boolean), clean={noSta:true,noBye:true,noInj:true}, D=me.dst||DR.got[5];
    return `<div class="hx-ttl${w?' won':''}" id="hx-ttl">${sceneImg(w?'trophy':'night',teamCol(w?me:c))}${w?'<div class="hx-cft" aria-hidden="true"></div>':''}<div class="hx-ti"><h2>${w?'CHAMPIONS':'SEASON OVER'}</h2><div class="hv-c">${crest(me)}</div><b class="hx-tn" data-fit="14">${esc(me.name)}</b><small>${w?recTxt(me.st)+' · '+LG.teams.length+'-team league':esc(end.fin)+(end.place?' · '+ordinal(end.place)+' of '+LG.teams.length:'')}</small>${fg&&fg.s?finals(fg):''}</div></div>
    <div class="tiles ttl-tiles"><div><b>${recTxt(me.st)}</b><span>Record</span></div><div><b>${me.st.pf}</b><span>Points for</span></div><div><b>${me.st.pa}</b><span>Against</span></div><div><b>${ordinal(placeOf(0))}</b><span>Seed</span></div></div>
    ${m?`${hd('Season MVP')}<div class="hx-mvp">${tcHTML(Object.assign({},q||m,q?{}:{a:null}),clean)}<div class="hx-st">${starStats(m).map(([v,l])=>`<div><b>${v||0}</b><span>${l}</span></div>`).join('')}</div></div>`:''}
    ${lead.length?`<div class="hx-ldr">${lead.map(([v,l,n])=>`<div><b>${v}</b><span>${l}</span><u data-fit="10">${esc(n)}</u></div>`).join('')}</div>`:''}
    ${awards()}${hd(w?'The champions':'Your team')}<div class="hx-six">${me.roster.map((p,k)=>mini(p,OSLOTS[k])).join('')}${D?mini(D):''}</div>
    ${bracketHTML()}
    <div class="hx-end">${share('season',w?'Share the title':'Share your season')}<button class="btn" id="hb-tro2">Seasons History</button><button class="btn w" id="hb-go">New season</button></div>`; }
  /* ── THE MEN OF THE YEAR ── (12-24) the four best seasons in the league, anybody's team, face down with their places on the
     back. A tap turns the fourth, the third and the second, the next tap the best of them; then the best man at every spot */
  const AWARD='gfl-season-award', awId=()=>String(LG.sid||LG.started||''), awSeen=()=>{ try{ return localStorage.getItem(AWARD)===awId(); }catch(e){ return true; } };
  const cardFor=m=>POOL.find(x=>String(x.id)===String(m.id)&&String(x.season)===String(m.season))||LG.teams[m.ti].roster.find(p=>String(p.id)===String(m.id))||Object.assign({a:null},m);
  const ydsOf=m=>(m.pos==='QB'?m.py:m.pos==='RB'?(m.ry||0)+(m.recy||0):m.recy)||0, tdOf=m=>(m.ptd||0)+(m.rushtd||0)+(m.rtd||0);
  const lineOf=m=>{ const y=ydsOf(m), td=tdOf(m); return `${y.toLocaleString('en-US')} yds<i> · </i>${td} TD`; };
  const whose=(i,t)=>`<div class="hx-wh">${crest(LG.teams[i])}<span data-fit="9">${t}</span></div>`;
  /* how far he stood out among the men who play his spot, with a little for the spots that win this vote in real life: over 60 seasons a quarterback wins it every second time, a back four in ten, else a receiver */
  const VOTE={QB:.8,RB:.2,WR:0,TE:-.4};
  const over=(m,L)=>{ const S=L.filter(x=>x.pos===m.pos).map(shScore), av=S.reduce((a,b)=>a+b,0)/S.length, sd=Math.sqrt(S.reduce((a,b)=>a+(b-av)*(b-av),0)/S.length); return (sd?(shScore(m)-av)/sd:0)+(VOTE[m.pos]||0); };
  /* the vote as it stands: the ten best so far and each one's share of it. The first of them when the season ends is the MVP */
  const ballot=L=>L.map(m=>[m,over(m,L)]).sort((a,b)=>b[1]-a[1]), playersOf=()=>Object.values(LG.pl||{}).filter(p=>p.id&&!isBackup(p)&&shScore(p)>0);
  function race(){ const L=playersOf(); if(L.length<8) return []; const B=ballot(L).slice(0,10), w=B.map(x=>Math.exp(1.4*(x[1]-B[0][1]))), t=w.reduce((a,b)=>a+b,0); return B.map(([m],i)=>Object.assign({},m,{m,vote:w[i]/t})); }
  function awards(){ const L=playersOf().sort((a,b)=>shScore(b)-shScore(a)); if(L.length<8) return ''; const up=awSeen(), four=ballot(L).slice(0,4).map(x=>x[0]);
    const face=(m,k)=>`<div class="hx-aw${up?' up':''}${k?'':' one'}" data-k="${k}"><div class="in"><div class="awb"><b>${k+1}</b></div><div class="awf">${mini(cardFor(m),m.pos,whose(m.ti,lineOf(m)))}</div></div></div>`;
    return `${hd('League MVP')}<div class="hx-aws${up?'':' shut'}"${up?'':' role="button" tabindex="0" aria-label="Turn the cards"'}>${four.map(face).reverse().join('')}</div><div class="hx-all"${up?'':' hidden'}>${allLeague(L)}</div>`; }
  function allLeague(L){ const by=p=>L.filter(x=>x.pos===p), wr=by('WR'), six=[by('QB')[0],by('RB')[0],wr[0],wr[1],by('TE')[0]].filter(Boolean), dv=o=>(o.sk+2*(o.int+o.fum)-o.pa/7)/Math.max(1,o.g), most=Math.max(0,...Object.values(LG.dl||{}).map(o=>o.g)), D=Object.values(LG.dl||{}).filter(o=>o.g>=most/2).sort((a,b)=>dv(b)-dv(a))[0];
    return `${hd('All-league')}<div class="hx-six">${six.map(m=>mini(cardFor(m),m.pos,whose(m.ti,lineOf(m)))).join('')}${D?mini({pos:'D/ST',n:D.n,season:D.season,r:D.r},'D/ST',whose(D.ti,`${D.sk} sacks`)):''}</div>`; }
  function turnAwards(){ const B=$('#scr-hub .hx-aws.shut'); if(!B) return; const C=all('.hx-aw',B), left=C.filter(c=>!c.classList.contains('up')); if(!left.length) return; const last=left.length===1, go=last?left:left.slice(0,-1);
    go.forEach((c,i)=>setTimeout(()=>{ if(!c.isConnected) return; c.classList.add('up'); fx('tick',.8); fit(c); if(last) try{ SND.cheer(.6); }catch(e){} },calm()?0:i*420));
    if(last){ B.classList.remove('shut'); B.removeAttribute('role'); B.removeAttribute('tabindex'); try{ localStorage.setItem(AWARD,awId()); }catch(e){} setTimeout(()=>{ const A=$('#scr-hub .hx-all'); if(!A) return; A.hidden=false; fit(A); if(!calm()) A.animate([{transform:'translateY(18px)',opacity:0},{transform:'none',opacity:1}],{duration:320,easing:EASE}); },calm()?0:700); } }

  /* the title, the first time you see it: the letters land one by one, the crest after them, and the confetti falls once */
  function party(){ const H=$('#hx-ttl.won'); if(!H) return; let seen=''; try{ seen=localStorage.getItem(PARTY)||''; }catch(e){} const id=String(LG.sid||LG.started||''); if(seen===id) return; try{ localStorage.setItem(PARTY,id); }catch(e){}
    if(calm()) return; const h=H.querySelector('h2'), c=H.querySelector('.hx-ti>.hv-c'), F=H.querySelector('.hx-fin'), col=teamColsOf(0);
    h.innerHTML=[...h.textContent].map(x=>`<i>${x}</i>`).join(''); all('i',h).forEach((x,i)=>x.animate([{transform:'translateY(-46px) scale(1.5)',opacity:0},{transform:'translateY(4px) scale(1)',opacity:1,offset:.75},{transform:'none',opacity:1}],{duration:320,delay:180+i*70,easing:EASE,fill:'backwards'}));
    [c,H.querySelector('.hx-tn'),H.querySelector('.hx-ti>small')].forEach((x,i)=>x&&x.animate([{transform:i?'translateY(14px)':'scale(.3)',opacity:0},{transform:i?'none':'scale(1.1)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:380,delay:900+i*90,easing:EASE,fill:'backwards'})); if(F) F.animate([{transform:'translateY(26px)',opacity:0},{transform:'none',opacity:1}],{duration:320,delay:1220,easing:EASE,fill:'backwards'});
    try{ fx('horn'); SND.cheer(1); }catch(e){} setTimeout(()=>{ if(H.isConnected) confetti(H.querySelector('.hx-cft'),[lit(col[0]),lit(col[1]),'#FDFEFC','#F0CE26']); },420); }
  const teamColsOf=i=>{ const c=(LG.teams[i].col||[]); return [c[0]||'#F0CE26',c[1]||'#FDFEFC']; };
  /* falls once and is gone */
  function confetti(box,C){ if(!box) return; const W=box.clientWidth, H=box.clientHeight; for(let i=0;i<110;i++){ const s=document.createElement('i'), x=Math.random()*W, z=4+Math.floor(Math.random()*3)*2; s.style.cssText=`left:${x.toFixed(0)}px;width:${z}px;height:${z*(Math.random()<.5?1:1.5)}px;background:${C[i%C.length]}`; box.appendChild(s);
      const t=1500+Math.random()*1900, d=(Math.random()-.5)*90, r=(Math.random()-.5)*900; s.animate([{transform:'translate(0,-20px) rotate(0)'},{transform:`translate(${d*.6}px,${H*.5}px) rotate(${r*.5}deg)`,offset:.45},{transform:`translate(${d}px,${H+24}px) rotate(${r}deg)`}],{duration:t,delay:Math.random()*900,easing:'cubic-bezier(.3,.1,.7,1)',fill:'both'}).onfinish=()=>s.remove(); } }

  /* ── PICKING A LEAGUE ── by looking: the ring is how many teams, what's inside it who makes the playoffs, a square a game */
  function pick(on){ const by=leaguePool().filter(t=>t.logo), ring=[ME,...by.slice(0,11)], tint=(ME.col&&ME.col[0])||'';
    /* the bracket in the middle of the ring: [x,y] of each place that makes it, joined up to the trophy */
    const mark=n=>{ const L=n===2?[[14,34],[34,34]]:[[6,34],[18,34],[30,34],[42,34]], a=(x1,x2,y,to)=>`M${x1} ${y}V${to}H${x2}V${y}M${(x1+x2)/2} ${to}`, d=n===2?a(14,34,34,24)+'V16':a(6,18,34,27)+'V20H36V27'+a(30,42,34,27)+'M24 20V14';
      const six=n===6?[[6,46],[18,46],[30,46],[42,46]]:[], dn=n===6?'M6 46V40H18V46M12 40V34M30 46V40H42V46M36 40V34':''; const base=n===6?'M12 34V27H36V34M24 27V14':d, dots=n===6?[[12,34],[36,34],...six]:L; return `<svg viewBox="0 0 48 52" aria-hidden="true"><path d="${base}${dn}"/>${dots.map(([x,y])=>`<rect x="${x-2.5}" y="${y-2.5}" width="5" height="5"/>`).join('')}</svg>`; };
    /* the crests stand the same way apart all round it, on a ring that's taller than it is wide */
    const round=n=>{ const S=240, at=i=>[Math.cos(-Math.PI/2+i/S*Math.PI*2),Math.sin(-Math.PI/2+i/S*Math.PI*2)], L=[0]; for(let i=1;i<=S;i++){ const a=at(i-1), b=at(i); L[i]=L[i-1]+Math.hypot((b[0]-a[0])*60,(b[1]-a[1])*82); } return Array.from({length:n},(_,k)=>{ let i=0; while(L[i]<k/n*L[S]) i++; return at(i); }); };
    const tile=p=>{ const n=p.teams, XY=round(n), L=p.id==='gfl'?[ME,...leagueOf(p)]:ring; return `<button class="hx-lp${p.id===on?' on':''}" data-p="${p.id}"><b>${p.name}</b><span class="hx-ring n${n}">${L.slice(0,n).map((t,i)=>`<i style="left:${(50+38*XY[i][0]).toFixed(1)}%;top:${(50+40*XY[i][1]).toFixed(1)}%">${crest(t)}</i>`).join('')}<span class="hx-mid"><canvas class="trophy"></canvas>${mark(p.po)}</span></span><span class="hx-gm">${'<i></i>'.repeat(n-1)}</span></button>`; };
    return `<div class="hx-pk">${sceneImg('dusk',tint)}<div class="hx-bar"><button class="hx-x" id="lp-back" aria-label="Main menu">${HOME_ICON}</button><div class="hx-bt1"><b>Pick your league</b></div></div><div class="hx-pg">${PRESETS.map(tile).join('')}</div><div class="hx-foot"><button class="btn w" id="go">Open Season Pack</button></div></div>`; }

  /* the page that shows them: tap one and its edge lights; nothing of the old season goes until its pack is opened */
  function leagues(){ let on='standard'; const M=$('#scr-match'); M.innerHTML=pick(on); paintArt(); paintTrophies(); $('#lp-back').onclick=()=>setupScreen();
    all('.hx-lp',M).forEach(b=>b.onclick=()=>{ on=b.dataset.p; all('.hx-lp',M).forEach(x=>x.classList.toggle('on',x===b)); fx('tick',.6); });
    $('#go').onclick=()=>newSeasonAsk(()=>{ SETUP=on; seasonPack(); }); }

  /* the hub has drawn a page: its buttons, its names, its moments */
  function on(){ all('#scr-game>.hx-tray').forEach(x=>{ x.remove(); $('#ctrl').classList.remove('lock'); });   /* Subs was still open when the game ended */
    all('#scr-draft>.hx-tray').forEach(x=>x.remove());
    wear(); const H=$('#scr-hub'), b=(id,f)=>{ const x=$(id); if(x) x.onclick=f; }; b('#hb-go',go); b('#hx-spin',spin); b('#hx-wv',()=>waivers()); b('#hx-bk',()=>{ hub('sched'); const k=$('#hx-bracket'); if(k) k.scrollIntoView({block:'start'}); });
    { const A=$('#scr-hub .hx-aws.shut'); if(A){ A.onclick=turnAwards; A.onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); turnAwards(); } }; } }
    all('.hx-wk',H).forEach(x=>x.firstElementChild.onclick=()=>week(x));
    all('.hx-th [data-s]',H).forEach(x=>x.onclick=()=>{ LGSORT={tab:LGTAB,k:+x.dataset.s}; hub('league'); }); fit(H); chips(); slide(); party(); }

  return { calm, fx, tray, scores, lastWeek, fit, lit, mini, face, box, top, team, sched, next, wayOn, go, room, on, bracketHTML, waivers, wvRun, swap, subs, starter, reserve, release, teamPic, table, podium, league, title, pick, leagues };
})();
