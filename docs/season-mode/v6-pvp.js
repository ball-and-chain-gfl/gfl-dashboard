/* ═══ HEAD TO HEAD ═══
   A quick game against another manager, one drive at a time. You invite them with the time, the weather and how both
   teams are built; they accept or decline. Once both teams are built there's a coin toss (games sent from 12-10 on; the
   older ones keep the inviter's ball first, below), and whoever has the ball first:
   plays his drive, it's sent over, the other watches it in the drive view and plays his own, and so on to the end.

   THE STORE. The only Season Mode feature that touches Firestore, and it keeps that small:
     live/pvp_<id>      one game: the invite, the rules, both teams and every drive so far (one document)
     live/pvpbox_<tid>  one manager's list: one field a game (g_<id>), each with whose move it is and the score, so "your
                        move" and the all-time records cost one read. Each game writes only its own field, so two games
                        (or both managers) updating the same list at once can't wipe each other out, and no read is needed
                        before the write.
   Reads happen when you open the list, open a game, or are waiting on the other side's drive (one document every 15 s,
   slowing to a minute, and stopping after half an hour). Nothing reads on a redraw. A drive costs about three reads and
   three writes. Inside the app the frame's fetch goes through the app's own read meter. */
const PVP_DB={project:'ball-and-chain-dashboard',key:'AIzaSyCOfZYqsD3VZmym7AW0DDX_JQnBYCZhJDA'};
try{ if(window.parent!==window&&typeof parent.fsGovern==='function') parent.fsGovern(window); }catch(e){}
/* who can be invited: the teams Season Mode is open to (by team id) */
/* every team in the league: today's names and logos as the dashboard hands them over, else the game's own list */
const PVP_LEAGUE=(()=>{ try{ const L=JSON.parse(new URLSearchParams(location.search).get('league')||'null'); return Array.isArray(L)&&L.length?L:null; }catch(e){ return null; } })();
const pvpUrl=id=>`https://firestore.googleapis.com/v1/projects/${PVP_DB.project}/databases/(default)/documents/live/${encodeURIComponent(id)}?key=${PVP_DB.key}`;
const PVP_UT={};
async function pvpGet(id){ const r=await fetch(pvpUrl(id),{cache:'no-store'}); if(r.status===404) return null; if(!r.ok) throw new Error('read '+r.status);
  const d=await r.json(); if(d.updateTime) PVP_UT[id]=d.updateTime; try{ return JSON.parse((d.fields&&d.fields.j&&d.fields.j.stringValue)||'null'); }catch(e){ return null; } }
async function pvpPut(id,obj,kind,guard){ const g=guard&&PVP_UT[id]?'&currentDocument.updateTime='+encodeURIComponent(PVP_UT[id]):'';
  const r=await fetch(pvpUrl(id)+g,{method:'PATCH',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({fields:{kind:{stringValue:kind},j:{stringValue:JSON.stringify(obj)},at:{stringValue:String(Date.now())}}})});
  if(!r.ok){ if(g&&(r.status===400||r.status===409||r.status===412)) throw new Error('stale'); throw new Error('write '+r.status); }
  try{ const d=await r.json(); if(d.updateTime) PVP_UT[id]=d.updateTime; }catch(e){} }
/* TESTS NEVER TOUCH REAL GAMES: with ?pvptest=1 every game and list lives under its own names (pvptest_, pvptestbox_), and the
   homepage never reads those */
const PVP_NS=new URLSearchParams(location.search).get('pvptest')?'pvptest':'pvp';
const pvpLoad=id=>pvpGet(PVP_NS+'_'+id).then(g=>{ if(g&&g.tour&&typeof tourHeal==='function') tourHeal(g); return g; });   /* a bracket behind the game catches up (12-03) */
const pvpSave=(g,guard)=>{ g.updated=Date.now(); return pvpPut(PVP_NS+'_'+g.id,g,PVP_NS,guard); };
const pvpTid=()=>String(new URLSearchParams(location.search).get('team')||(ME&&ME.teamId)||'');
const pvpMe=()=>({tid:pvpTid(),name:ME.name,logo:ME.logo||null});
/* a team's ESPN abbreviation, as the dashboard has it (the league list's fourth field) */
const pvpAbbr=tid=>{ const x=(PVP_LEAGUE||[]).find(e=>String(e[0])===String(tid)); return (x&&x[3])||''; };
const pvpRoleOf=g=>g.a.tid===pvpTid()?'a':'b';
/* the seen marker: how many of a game's drives this device has already shown */
const pvpSeenGet=id=>{ try{ return +localStorage.getItem('gfl-pvp-seen-'+id)||0; }catch(e){ return 0; } };
const PVP_SEEN_ALL=9999;   /* watched to the end */
function pvpSeen(id,n){ try{ localStorage.setItem('gfl-pvp-seen-'+id,String(n)); }catch(e){} }
/* a manager's list: one entry a game, with whose move it is.
   NEVER BACKWARDS (user 12-03): an entry carries how far into its game it is (n, the drives played; a finished or declined
   game is past every drive), and a list never takes an entry from earlier in the game than the one it holds. The list is
   read first and the write only lands if nothing touched the list in between (else read again and decide again), so two
   phones, a retry and the checker can all write at once and the newest point in the game is what stays. */
const pvpRank=e=>!e?-1:((e.st==='done'||e.st==='declined')?1e6:0)+(+e.n||0);
async function pvpBoxSet(tid,entry){ const id=PVP_NS+'box_'+tid, f='g_'+entry.id;
  for(let k=0;k<4;k++){
    const r0=await fetch(pvpUrl(id)+'&mask.fieldPaths='+f,{cache:'no-store'}); let cur=null, ut=null;
    if(r0.ok){ const d=await r0.json(); ut=d.updateTime; try{ cur=JSON.parse(d.fields[f].stringValue); }catch(e){} } else if(r0.status!==404) throw new Error('read '+r0.status);
    if(cur&&pvpRank(cur)>pvpRank(entry)) return false;   /* the list already has a later point in this game */
    const e=cur&&cur.seen&&!entry.seen&&pvpRank(cur)===pvpRank(entry)?Object.assign({},entry,{seen:cur.seen}):entry;
    const pre=ut?'&currentDocument.updateTime='+encodeURIComponent(ut):'&currentDocument.exists=false';
    const r=await fetch(pvpUrl(id)+'&updateMask.fieldPaths='+f+pre,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{[f]:{stringValue:JSON.stringify(e)}}})});
    if(r.ok) return true; if(r.status!==400&&r.status!==404&&r.status!==409&&r.status!==412) throw new Error('write '+r.status); }
  throw new Error('busy'); }
/* this phone's own copy of its entry bridges the moment before the stored list catches up, ten minutes at most: a copy
   kept for good outlived the drives played after it and read "Their move" on a game that was yours (user 12-03) */
const PVP_OWN_FOR=10*60*1000;
const pvpOwnKey=id=>'gfl-pvp-own-'+PVP_NS+'-'+id;
function pvpOwnSet(e){ try{ localStorage.setItem(pvpOwnKey(e.id),JSON.stringify(e)); }catch(x){} }
async function pvpBoxGet(tid){ const r=await fetch(pvpUrl(PVP_NS+'box_'+tid),{cache:'no-store'}); if(r.status===404) return {games:[]}; if(!r.ok) throw new Error('read '+r.status);
  const d=await r.json(), games=[]; let tour=null; Object.entries(d.fields||{}).forEach(([k,v])=>{ if(k.startsWith('g_')) try{ games.push(JSON.parse(v.stringValue)); }catch(e){} if(k==='tour') try{ tour=JSON.parse(v.stringValue); }catch(e){} });
  if(String(tid)===pvpTid()) games.forEach((g,i)=>{ try{ const o=JSON.parse(localStorage.getItem(pvpOwnKey(g.id))||'null'); if(!o) return; if((o.at||0)>(g.at||0)&&Date.now()-(o.at||0)<PVP_OWN_FOR) games[i]=o; else localStorage.removeItem(pvpOwnKey(g.id)); }catch(e){} });
  return {games:games.sort((x,y)=>(y.at||0)-(x.at||0)),tour}; }
async function pvpBoxes(g,patch,only){ const ent=side=>{ const o=g[side==='a'?'b':'a']; return Object.assign({id:g.id,opp:{tid:o.tid,name:o.name,logo:o.logo},role:side,st:g.status,n:(g.drives||[]).length,turn:g.status==='invited'?g.b.tid:g.status==='active'?g[g.next].tid:'',score:g.score||null,time:g.time,wx:g.wx,at:Date.now()},g.tour?{tour:1}:{},g.status==='active'&&g.toss&&!g.toss.pick?{toss:1}:{},g.ff?{ff:g.ff}:{},patch||{}); };
  const mine=g.a.tid===pvpTid()?ent('a'):g.b.tid===pvpTid()?ent('b'):null;
  if(only==='me'){ if(mine) await pvpBoxSet(pvpTid(),mine); }
  else if(only==='opp'&&mine){ const other=mine.role==='a'?'b':'a'; await pvpBoxSet(g[other].tid,ent(other)); pvpOwnSet(mine); }
  else await Promise.all([pvpBoxSet(g.a.tid,ent('a')),pvpBoxSet(g.b.tid,ent('b'))]);
  try{ if(mine&&window.parent!==window) parent.postMessage({gfl:'season-pvpentry',tid:pvpTid(),entry:mine},location.origin); }catch(e){} }
/* OWED SAVES (user 12-03): a drive saves the game, then the tournament and both lists. Before it starts the phone notes that
   it owes those, and crosses them off only once every one has landed. Whatever is still owed (the app was closed in between,
   the signal dropped) goes again the next time the app opens, from the game as it stands then; the lists never go backwards,
   so a late one can't undo a newer drive. */
const PVP_OWE='gfl-pvp-owe-'+PVP_NS;
function pvpOwe(id,on){ try{ const o=JSON.parse(localStorage.getItem(PVP_OWE)||'{}'); if(on) o[id]=Date.now(); else delete o[id]; localStorage.setItem(PVP_OWE,JSON.stringify(o)); }catch(e){} }
function pvpFollow(g){ const t=g.status==='done'&&g.tour&&typeof tourReportGame==='function'?tourReportGame(g):g.tour&&typeof tourLiveScore==='function'?tourLiveScore(g):null;
  return {tour:Promise.resolve(t).then(()=>true,()=>false), lists:pvpBoxes(g)}; }
let PVP_OWE_RUN=false;
async function pvpOwedRetry(){ if(PVP_OWE_RUN) return; PVP_OWE_RUN=true; let o={}; try{ o=JSON.parse(localStorage.getItem(PVP_OWE)||'{}'); }catch(e){}
  for(const id of Object.keys(o)){ if(Date.now()-o[id]>14*864e5){ pvpOwe(id,false); continue; }
    try{ const g=await pvpLoad(id); if(!g){ pvpOwe(id,false); continue; } const F=pvpFollow(g); await F.lists; if(await F.tour) pvpOwe(id,false); }catch(e){} } }
/* FORFEIT (user 12-04): from the game's ✕ menu, after a confirm. The game ends there and then, a loss for whoever forfeits
   whatever the score (ff: the side that forfeited). Saved against the game's version, read fresh each try; then the tournament
   and both lists, owed until they land like a drive's. */
async function pvpForfeit(P){ pvpOwe(P.id,true); let g=null;
  for(let k=0;k<4&&!g;k++){ const f=await pvpLoad(P.id); if(!f) throw new Error('no game'); if(f.status==='done') return f;
    f.status='done'; f.ff=P.role; f.ffAt=Date.now(); try{ await pvpSave(f,true); g=f; }catch(e){ if(e.message!=='stale') throw e; } }
  if(!g) throw new Error('busy');
  const F=pvpFollow(g); await F.lists; F.tour.then(ok=>{ if(ok) pvpOwe(g.id,false); }); return g; }
/* a drive goes on the end of the game, read fresh first; a retry never adds the same drive twice */
async function pvpAppend(id,rec,known){ pvpOwe(id,true); let g=known?JSON.parse(JSON.stringify(known)):await pvpLoad(id); if(!g) throw new Error('no game');
  const put=async g=>{ if(!g.drives.some(d=>d.k===rec.k)){ if(g.status==='done') throw new Error('over'); if(g.next!==rec.by) throw new Error('superseded'); g.drives.push(rec); }
    g.next=rec.next; if(rec.done){ g.status='done'; } g.score={a:rec.after.score.a,b:rec.after.score.b}; await pvpSave(g,true); };
  try{ await put(g); }catch(e){ if(e.message!=='stale') throw e; g=await pvpLoad(id); if(!g) throw new Error('no game'); await put(g); }
  /* the tournament and both lists at once, so one that fails can't hold up the other (12-03); crossed off when all have landed */
  const F=pvpFollow(g); await F.lists;   /* both lists, every drive (12-02) */
  F.tour.then(ok=>{ if(ok) pvpOwe(g.id,false); });
  return g; }

/* head to head is its own mode: while a team is being built for it or a game of it is on, the season's labels, bench
   and share card stay out of it */
function pvpActive(){ return !!PVP_BUILD||!!(typeof MATCH!=='undefined'&&MATCH&&MATCH.M&&MATCH.M.pvp); }
function pvpCancelBuild(){ pvbNote(); const bk=PVP_BUILD&&PVP_BUILD.back; PVP_BUILD=null; PVP_FORCE=null; PVP_BANK=null; DR.gen=(DR.gen||0)+1; try{ clearInterval(DR.rain); }catch(e){} if(bk) return bk(); pvpHub(); }
/* ═══ THE LIST ═══ */
let PVP_BUILD=null, PVP_FORCE=null, PVP_BANK=null, PVP_BOX=null;
const pvpTeams=()=>{ const by={}; TEAMS.forEach(t=>{ const k=String(t.teamId); if(!by[k]||(t.first||0)>(by[k].first||0)) by[k]=t; });
  if(PVP_LEAGUE) return PVP_LEAGUE.filter(([k])=>k!==pvpTid()).map(([k,n,l])=>({tid:k,name:n||(by[k]&&by[k].name)||'Team '+k,logo:l||(by[k]&&by[k].logo)||null}));
  return Object.keys(by).filter(k=>k!==pvpTid()).map(k=>({tid:k,name:by[k].name,logo:by[k].logo||null})); };
async function pvpBadge(){ pvpOwedRetry().catch(()=>{}); const el=document.querySelectorAll('[data-pvp]'); if(!el.length&&!document.querySelector('[data-tour],#mp-map')) return; try{ PVP_BOX=await pvpBoxGet(pvpTid()); }catch(e){ return; }
  const n=PVP_BOX.games.filter(x=>!x.tour&&x.turn===pvpTid()&&x.st!=='done'&&x.st!=='declined').length; el.forEach(b=>{ const s=b.querySelector('.pv-n'); if(s) s.remove(); if(n) b.insertAdjacentHTML('beforeend',`<span class="pv-n">${n}</span>`); }); if(typeof tourBadge==='function') tourBadge(); }
/* WATCHING SOMEBODY ELSE'S TOURNAMENT GAME (user 12-03): live, from the drive this phone last saw, the home side on the left.
   The viewer's own team is set aside while they watch and put back the moment they leave. Nothing is written. */
let PVP_SPEC_ME=null;
function pvpSpecEnd(){ if(PVP_SPEC_ME){ ME=PVP_SPEC_ME; PVP_SPEC_ME=null; } }
async function pvpWatch(id,still){ let g; try{ g=await pvpLoad(id); }catch(e){ return !still||still()?toastS('Couldn’t load the game'):null; } if(still&&!still()) return;
  if(!g||!g.tour||!g.a||!g.b||!g.a.team||!g.b.team) return toastS('That game hasn’t started');
  if(String(g.a.tid)===pvpTid()||String(g.b.tid)===pvpTid()) return pvpOpen(id,still);   /* your own game plays as yours */
  const home=g.a, away=g.b;
  { const PA=new Map(POOL.map(p=>[p.id+'-'+p.season,p])); [home,away].forEach(s=>(s.team.five||[]).forEach(p=>{ const q=p&&PA.get(p.id+'-'+p.season); if(q&&q.a&&q.pos===p.pos){ p.a=q.a.slice(); p.r=q.r; if(q.tag) p.tag=q.tag; } })); }   /* and his overall and tag (12-11) */
  pvpSpecEnd(); PVP_SPEC_ME=ME; ME=Object.assign({},PVP_SPEC_ME,{name:home.name,logo:home.logo||null});
  DR.got=[...home.team.five,home.team.dst]; QUICK=false;
  CPU={name:away.name,logo:away.logo,roster:away.team.five,dst:away.team.dst};
  const [hc,ac]=await Promise.all([logoColors(ME),logoColors(CPU)]); if(still&&!still()) return pvpSpecEnd(); const [hk,ak]=dressTeams(hc,ac,home.tid,away.tid); setKits(hk,ak);
  screen('game'); MATCH.start({qlen:(g.rules&&g.rules.qlen)||420,team:CPU,dst:CPU.dst,off:offR(CPU),home:true,label:'Tournament',mustWin:false,lineup:DR.got.slice(0,5),time:g.time,rain:g.wx==='rain',snow:g.wx==='snow',pvp:{id:g.id,role:'a',doc:g,spec:true}}); }
/* leaving a game goes back where it came from: a tournament game to the tournament (user 12-01: the two are completely
   separate), anything else to the head-to-head list */
function pvpQuit(){ pvpSpecEnd(); try{ const P=MATCH.M.pvp; if(P){ P.left=true; clearTimeout(P.pollT); MATCH.M.pvp=null; } }catch(e){} PVP_BUILD=null; PVP_FORCE=null; PVP_BANK=null; }
function pvpLeave(doc){ pvpSpecEnd(); if(!(doc&&doc.tour&&typeof tourOpen==='function')) return pvpHub();
  pvpQuit(); return tourOpen(); }
/* (12-30, LAB.openStill=0: as it was) a game tapped here is only gone into while the page it was tapped on is still up: on a slow line he had left the page, and was pulled into the game when it came. The page, not the row: the list draws itself anew.
   Left once is left: back on the list a moment later he was still pulled in, and after a tap on another game there he got the first one. So the page is watched until it goes, and only the last game tapped opens.
   The same for Play and Watch on the tournament's page (#tr-root), and for an invite he said Accept to */
let OPN=0;
const openStill=id=>{ if(typeof window!=='undefined'&&window.LAB&&LAB.openStill!=null&&!+LAB.openStill) return undefined; const n=++OPN, sc=id==='#tr-root'?'#scr-hub':'#scr-match', s=$(sc), up=()=>!!$(sc+'.on '+id); let left=false;
  if(s&&typeof MutationObserver!=='undefined'){ const o=new MutationObserver(()=>{ if(!up()){ left=true; o.disconnect(); } }); o.observe(s,{attributes:true,attributeFilter:['class'],childList:true}); } return ()=>!left&&n===OPN&&up(); };
async function pvpHub(){ pvpQuit(); const skip=PVB_SKIP; PVB_SKIP='';
  screen('match'); const back=()=>{ DR.i=0; DR.got=[]; setupScreen(); };
  $('#scr-match').innerHTML=`<div class="mu pv mn-pg">${mnHead('Head to head','faceoff')}<div class="pv-list" id="pv-list">${pvbRows(null,true)}<div class="lg-empty">Loading</div></div>${mnFoot('<button class="btn w" id="pv-new">New game</button>')}</div>`;
  paintArt(); pvbWire(); $('#pv-back').onclick=back; $('#pv-new').onclick=()=>PVP_BOX?pvpNew():tapTaken($('#pv-new'),()=>pvpNew());
  let box=null; try{ box=await pvpBoxGet(pvpTid()); }catch(e){ if($('#pv-list')){ pvpFail($('#pv-list'),'Couldn’t load your games',()=>pvpHub(),pvbRows(null,true)); paintArt(); pvbWire(); } return; }
  PVP_BOX=box; const me=pvpTid();
  try{ if(window.parent!==window) parent.postMessage({gfl:'season-pvpbox',tid:me,games:box.games,tour:box.tour},location.origin); }catch(e){} if(!$('#pv-list')) return;   /* the list was left before it loaded */
  pvbOld(box); const hh=box.games.filter(x=>!x.tour);   /* tournament games live only in the tournament (user 12-01) */
  if(hh.every(pvpGone)){ const F=pvpTeams(); $('#pv-list').innerHTML=pvbRows(box,true)+(F.length?'<span class="qs-l">Opponent</span>'+mnOpps(F,()=>false,'data-new'):'<div class="lg-empty">No games going</div>'); paintArt(); pvbWire(); pvbAuto(box,skip);   /* (12-24) nothing going yet: the managers themselves, a tap picks him for a new game */
    document.querySelectorAll('[data-new]').forEach(b=>b.onclick=()=>pvpNew(b.dataset.new)); return; }
  const live=hh.filter(x=>x.st!=='done'&&x.st!=='declined'&&!pvbHas(x)), old=hh.filter(x=>(x.st==='done'||x.st==='declined')&&!pvpGone(x)), kept=pvbRows(box);
  const row=gmRow;   /* (12-23) each game its own plate: v6-menus.js */
  $('#pv-list').innerHTML=(live.length||kept?`<span class="qs-l">Games</span>${kept+live.map(row).join('')}`:'')+(old.length?`<span class="qs-l">Finished</span>${old.map(row).join('')}`:'');
  paintArt(); pvbWire(); pvbAuto(box,skip); old.filter(x=>x.st==='declined').forEach(pvpMarkDeclined);
  document.querySelectorAll('[data-acc]').forEach(b=>b.onclick=()=>tapTaken(b,()=>pvpAccept(b.dataset.acc)));
  document.querySelectorAll('[data-dec]').forEach(b=>b.onclick=()=>tapTaken(b,()=>pvpDecline(b.dataset.dec)));
  document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>tapTaken(b,()=>pvpOpen(b.dataset.open,openStill('#pv-list'))));
  document.querySelectorAll('[data-re]').forEach(b=>b.onclick=()=>tapTaken(b,()=>pvpRematch(b,null,b.dataset.re))); }

/* the homepage's invite card opens the list: on a fresh frame by ?pvp=1, on one already open by a message (not in
   the middle of a game, which stays where it is) */
addEventListener('message',e=>{ if(e.origin!==location.origin||!e.data||e.data.gfl!=='season-open-pvp') return;
  if(document.querySelector('#scr-game.on')) return pvpBadge(); pvpHub(); });
if(new URLSearchParams(location.search).get('pvp')){ const t0=Date.now(), t=setInterval(()=>{
  if(Date.now()-t0>20000) return clearInterval(t);
  if(typeof MATCH!=='undefined'&&MATCH&&document.querySelector('[id^=scr-].on')){ clearInterval(t); pvpHub(); } },150); }

/* HEAD-TO-HEAD RECORDS, for the trophy case: one read of your list, the record against each manager */
async function pvpRecordsHTML(){ const box=await pvpBoxGet(pvpTid()), rec={}, PQ=plqOn(); PLQ.clear();
  box.games.forEach(x=>{ if(x.st!=='done'||!x.score||x.tour||PQ&&plqNew(x)) return; const k=x.opp.tid, o=rec[k]||(rec[k]={opp:x.opp,w:0,l:0,t:0,pf:0,pa:0}), a=x.score[x.role]||0, b=x.score[x.role==='a'?'b':'a']||0; o[x.ff?(x.ff===x.role?'l':'w'):a>b?'w':a<b?'l':'t']++; if(!x.ff){ o.pf+=a; o.pa+=b; } if(PQ) PLQ.set(String(k),(PLQ.get(String(k))||[]).concat({r:x.ff?(x.ff===x.role?'l':'w'):a>b?'w':a<b?'l':'t',a,b,ff:!!x.ff,at:x.at||0,born:plqBorn(x)})); });
  /* Seasons History (12-10): your overall record on a brass plate, then a wooden plaque for each manager, most games first */
  const R=Object.values(rec).sort((a,b)=>(b.w+b.l+b.t)-(a.w+a.l+a.t)||b.w-a.w), sum=k=>R.reduce((a,o)=>a+o[k],0), wl=o=>o.w+'–'+o.l+(o.t?'–'+o.t:''), n=o=>o.w+o.l+o.t;
  return `<div class="hs-wall"><div class="hs-top"><span class="hs-name">Head-to-head records</span></div>${R.length?`<div class="hs-sum"><span class="tag">Every game</span><b>${wl({w:sum('w'),l:sum('l'),t:sum('t')})}</b><small>${sum('pf')}–${sum('pa')} pts</small></div>
    ${R.map(o=>{ const h=`<span class="pv-c">${crest(o.opp)}</span><span class="hs-t"><b>${esc(o.opp.name)}</b><small>${n(o)} game${n(o)===1?'':'s'} · ${o.pf}–${o.pa} pts</small></span><b class="hs-r">${wl(o)}</b>`; return PQ?`<div class="hs-hang"><button type="button" class="hs-pl" data-plq="${esc(o.opp.tid)}" aria-expanded="false">${h}${PLQ_V}</button></div>`:`<div class="hs-pl">${h}</div>`; }).join('')}`:'<div class="hs-none">No head-to-head games yet</div>'}</div>`; }
/* A PLAQUE OPENS (12-30, a new idea nobody has asked for: PLAQUE=0 takes it out and the page is what it was). A tap on a manager's plaque
   hangs a board under it: a square for every game, oldest first, won, lost or level; the score and the day of the one that is ringed, the
   last one until another is tapped; the streak and the three games worth knowing. A second tap takes it down. It is made of the list the
   page has read anyway: no read of its own.
   A finished game whose end you have not watched counts nowhere on the page, or the plaque would tell you how it ended. After two weeks it
   counts all the same: some were never opened again, and a record must not lose them for good.
   The list says when a game was last saved, and watching its end saves it too. Two managers have one game going at a time, so a game was
   over before the next one between them began: that puts them in order, and keeps the day from being later than that. */
const PLAQUE=1, PLQ_WAIT=14*864e5, PLQ=new Map(), PLQ_V='<svg class="hs-v" viewBox="0 0 7 4" shape-rendering="crispEdges" aria-hidden="true"><path d="M0 0h2v1h1v1h1v-1h1v-1h2v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1z" fill="currentColor"/></svg>';
const plqOn=()=>typeof window!=='undefined'&&window.LAB&&LAB.plaque!=null?!!+LAB.plaque:!!PLAQUE;
const plqNew=x=>!pvpFinSeen(x)&&Date.now()-(x.at||0)<PLQ_WAIT;
/* a game's name starts with the moment it was made */
const plqBorn=x=>{ const t=parseInt(String(x.id).slice(0,8),36); return t>1.76e12&&t<=(x.at||0)?t:0; };
/* L: the games with one manager. In order, each with its day; then [name, number, colour] */
function plqGames(L){ const G=L.slice().sort((p,q)=>(p.born||p.at)-(q.born||q.at)); return G.map((g,i)=>({...g,day:Math.min(g.at,G[i+1]&&G[i+1].born||g.at)})); }
function plqFacts(G){ if(G.length<2) return []; const r=G[G.length-1].r, P=G.filter(g=>!g.ff), sc=g=>g.a+'–'+g.b; let n=0, run=0, best=0, big=null, near=null;
  for(let i=G.length-1;i>=0&&G[i].r===r;i--) n++; for(const g of G){ run=g.r==='w'?run+1:0; best=Math.max(best,run); }
  for(const g of P){ const d=Math.abs(g.a-g.b); if(g.r==='w'&&(!big||d>big.a-big.b)) big=g; if(!near||d<Math.abs(near.a-near.b)) near=g; }
  return [['Streak',r.toUpperCase()+n,r],best&&['Longest run','W'+best,'w'],big&&['Biggest win',sc(big)],near&&['Closest',sc(near)]].filter(Boolean); }
const plqOne=g=>`<b>${g.ff?'Forfeit':g.a+'–'+g.b}</b><span>${troDay(g.day)}</span>`;
const plqBoard=G=>`<div class="hs-bo"><div class="hs-one">${plqOne(G[G.length-1])}</div><div class="hs-sq">${G.map((g,i)=>`<i class="${g.r}${i===G.length-1?' on':''}"></i>`).join('')}</div>${plqFacts(G).map(([l,v,c])=>`<div class="hs-fx"><span>${l}</span><b${c?` class="${c}"`:''}>${v}</b></div>`).join('')}</div>`;
function plqWire(P){ if(!plqOn()) return; P.querySelectorAll('[data-plq]').forEach(b=>b.onclick=()=>{ const H=b.parentNode, was=H.querySelector('.hs-fo:not(.up)'), G=plqGames(PLQ.get(b.dataset.plq)||[]); if(!was&&!G.length) return; b.setAttribute('aria-expanded',String(!was)); if(was) return plqFold(was,H,0); H.querySelectorAll('.hs-fo').forEach(n=>n.remove());
    H.insertAdjacentHTML('beforeend','<div class="hs-fo">'+plqBoard(G)+'</div>'); const B=H.querySelector('.hs-fo'), sq=B.querySelector('.hs-sq'), one=B.querySelector('.hs-one'), I=[...sq.children]; let at=I.length-1;
    /* the squares are small and the finger is not: the whole strip takes it, and the nearest square is the one that is meant; a finger that slides along goes through them */
    const pick=e=>{ let k=at, d=1e9; I.forEach((n,i)=>{ const r=n.getBoundingClientRect(), q=Math.hypot(r.left+r.width/2-e.clientX,r.top+r.height/2-e.clientY); if(q<d){ d=q; k=i; } }); if(k===at) return; I[at].classList.remove('on'); I[at=k].classList.add('on'); one.innerHTML=plqOne(G[k]); };
    sq.addEventListener('click',pick); sq.addEventListener('pointermove',e=>{ if(e.pointerType!=='mouse'||e.buttons) pick(e); }); plqFold(B,H,1); }); }
/* F: the board of the plaque H, let down (1) or drawn up (0). One near the foot of the page would open out of sight: the page goes along with it, never so far that its plaque leaves the top */
function plqFold(F,H,down){ const W=H.closest('.hb-body,.tro-wrap'), h=F.offsetHeight, still=!F.animate||matchMedia('(prefers-reduced-motion:reduce)').matches, along=()=>{ if(!W||!F.isConnected) return; const w=W.getBoundingClientRect(), d=Math.min(F.getBoundingClientRect().bottom+12-w.bottom,H.getBoundingClientRect().top-w.top-12); if(d>0) W.scrollTop+=d; };
  if(!down) F.classList.add('up'); if(still) return down?along():F.remove(); let on=1; F.animate(down?[{height:'0px'},{height:h+'px'}]:[{height:h+'px'},{height:'0px'}],{duration:down?240:180,easing:'cubic-bezier(.25,.7,.3,1)',fill:down?'none':'forwards'}).onfinish=()=>{ on=0; down?along():F.remove(); };
  if(down){ const go=()=>{ if(!on) return; along(); requestAnimationFrame(go); }; go(); } }
/* ═══ THE INVITE ═══ the opponent, the time, the weather, and how both teams are built */
/* ONE GAME AT A TIME with each manager: an open one (invited or under way) with them blocks another */
const pvpOpenWith=(box,tid,except)=>((box&&box.games)||[]).find(x=>x&&!x.tour&&x.opp&&String(x.opp.tid)===String(tid)&&(x.st==='invited'||x.st==='active')&&x.id!==except);
async function pvpNew(opp){ const pg=$('#pv-list'); if(!PVP_BOX||!tapOn()) try{ PVP_BOX=await pvpBoxGet(pvpTid()); }catch(e){}   /* (12-30) with the list in hand it opens at once: Build my team asks again anyway */
  if(pg&&(!pg.isConnected||!$('#scr-match').classList.contains('on'))) return;   /* (12-24) he went elsewhere while it was asked for: that page stays */
  const opps=pvpTeams().map(o=>Object.assign(o,{busy:!!pvpOpenWith(PVP_BOX,o.tid)})), free=opps.filter(o=>!o.busy);
  if(!opps.length) return toastS('Nobody else can play yet'); if(!free.length) return toastS(opps.length>1?'You already have a game going with everyone':'You already have a game going with '+opps[0].name);
  const R={opp:(free.find(o=>String(o.tid)===String(opp))||free[0]).tid,time:'night',wx:'clear',qlen:'420',mode:'spin',pos:['any','any','any','any','any','any'],pack:{legend:1,gold:1,silver:1,bronze:2},dst:'any'}, PK=mnFive(R.pack);
  const seg=(k,opts)=>`<div class="qs-seg" data-k="${k}">${opts.map(([v,l])=>`<button type="button" class="${R[k]===v?'on':''}" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
  let drawn=false; const born=Date.now(), draw=()=>{ const sc0=drawn&&$('#scr-match .mu.pv'), y0=sc0?sc0.scrollTop:0, wy0=window.scrollY; drawn=true;   /* it opens at its top, wherever the list stood */
    $('#scr-match').innerHTML=`<div class="mu pv mn-pg">${mnHead('New game','faceoff')}
      <span class="qs-l">Opponent</span>${mnOpps(opps,o=>R.opp===o.tid,'data-o')}
      <span class="qs-l">Time</span>${mnTime(R)}
      <span class="qs-l">Weather</span>${mnSky(R)}
      <span class="qs-l">Quarter length</span>${seg('qlen',[['240','4 min'],['300','5 min'],['420','7 min'],['600','10 min'],['720','12 min'],['900','15 min']])}
      ${mnTeams(R,PK)}
      ${mnFoot(`<button class="btn w" id="pv-go">${R.mode==='gabe'?'Send invite':'Build my team'}</button>`)}</div>`;
    { const sc=$('#scr-match .mu.pv'); if(sc) sc.scrollTop=y0; if(window.scrollY!==wy0) window.scrollTo(0,wy0); }
    $('#pv-back').onclick=()=>pvpHub(); mnWire(R,PK,draw);
    /* (12-23) a manager you have a game with: it opens. Your own invite to him, still waiting, is on the list */
    document.querySelectorAll('.mn-op [data-o]').forEach(b=>b.onclick=()=>{ const x=pvpOpenWith(PVP_BOX,b.dataset.o); if(x) return x.st==='active'?tapTaken(b,()=>pvpOpen(x.id,openStill('#pv-go'))):x.role==='b'?tapTaken(b,()=>pvpAccept(x.id)):pvpHub(); R.opp=b.dataset.o; draw(); });
    $('#pv-go').onclick=()=>tapOn()&&Date.now()-born<500?0:tapTaken($('#pv-go'),async()=>{   /* it opens under the finger that tapped New game: the second half of a double tap is not Build my team */
      const n=pvpNew.n=(pvpNew.n||0)+1; try{ const bx=await pvpBoxGet(pvpTid()); if(tapOn()){ if(n!==pvpNew.n||!$('#scr-match.on #pv-go')) return; PVP_BOX=bx; } if(pvpOpenWith(bx,R.opp)) return toastS('You already have a game going with '+(opps.find(x=>x.tid===R.opp)||{}).name); }catch(e){}
      const rules={qlen:+R.qlen||420,mode:R.mode,pos:R.pos.slice(0,5).concat(R.dst),pack:{...R.pack},dst:R.mode==='gabe'?'legend':R.dst}, o=opps.find(x=>x.tid===R.opp);
      return pvpInvite(o,rules,R); }); };
  draw(); }
/* the invite goes out: your team is built under the rules, the game is saved with you at home, and both lists hear of it. A new game and a rematch both end here */
function pvpInvite(o,rules,R){ const b=pvbFor({kind:'g',o:{tid:o.tid,name:o.name,logo:o.logo},rules,time:R.time,wx:R.wx}); return pvpBuild(b.rules,team=>pvbDone(b,team),null,b); }   /* sent by pvbInvite, at the end of this file */
function pvpGame(o,rules,R,team){ const g={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),v:1,created:Date.now(),status:'invited',time:R.time,wx:R.wx,rules,
    a:Object.assign(pvpMe(),{team}),b:{tid:o.tid,name:o.name,logo:o.logo,team:null},next:'a',drives:[],score:{a:0,b:0},toss:{}}; return g; }
/* REMATCH (12-29): the same manager on the same terms, from the final screen (doc: the game just played) or from a finished game in the list (id: its terms are read then, the list doesn't carry them). A game or an invite
   already open between you is opened instead. b, the button, is dead from the first tap, so one invite goes out; if the list can't be read it lives again */
const pvpReOn=()=>!(typeof window!=='undefined'&&window.LAB&&LAB.pvpRematch!=null&&!+LAB.pvpRematch);
const pvpReRow=x=>!x.tour&&pvpReOn()&&!pvpOpenWith(PVP_BOX,x.opp.tid);   /* a finished game in the list has the button too, unless one with him is open already */
async function pvpRematch(b,doc,id){ if(b.disabled) return; b.disabled=true; const no=s=>{ b.disabled=false; toastS(s); }, left=()=>{ const s=b.closest('[id^=scr-]'); return !b.isConnected||!!s&&!s.classList.contains('on'); };
  let bx; try{ bx=PVP_BOX=await pvpBoxGet(pvpTid()); }catch(e){ return no('Couldn’t send the invite'); }
  const e=doc?null:bx.games.find(x=>x.id===id), mine=g=>String(g.a.tid)===pvpTid(), T=doc?(mine(doc)?doc.b:doc.a).tid:e&&e.opp&&e.opp.tid; if(left()) return; if(T==null) return pvpHub();
  const x=pvpOpenWith(bx,T); if(x){ pvpQuit(); return x.st==='active'?pvpOpen(x.id):x.role==='b'?pvpAccept(x.id):pvpHub(); }
  let g=doc; if(!g){ try{ g=await pvpLoad(id); }catch(e){} if(left()) return; if(!g) return no('Couldn’t load the game'); }
  const s=mine(g)?g.b:g.a, o=pvpTeams().find(t=>String(t.tid)===String(T))||s, R=g.rules||{};
  pvpQuit(); pvpInvite({tid:s.tid,name:o.name,logo:o.logo||null},Object.assign({qlen:420,mode:'spin',pos:['any','any','any','any','any','any'],pack:{},dst:'any'},R),{time:g.time||'night',wx:g.wx||'clear'}); }
function toastS(s){ let t=document.getElementById('pv-toast'); if(!t){ t=document.createElement('div'); t.id='pv-toast'; t.className='pv-toast'; document.body.appendChild(t); } t.textContent=s; t.classList.add('show'); clearTimeout(toastS.t); toastS.t=setTimeout(()=>t.classList.remove('show'),2400); }

/* ═══ BUILDING A TEAM UNDER THE INVITE'S RULES ═══
   spin: a spin at every spot; pos: each spot random or a set tier; pack: one pack of five with the tiers chosen, dealt to
   random spots like the season pack, then the defense: a spin, at the tier the invite sets or any tier.
   bank (user 12-18): the same five tiers as one pack, but each manager spends them: "for each position, the player gets
   to pick what tier they want that to be based on the bank given to them". At the QB, RB, WR, WR and TE in turn he picks
   one of the packs still in his bank, opens it and picks from it as at any spot; that pack is gone from the bank. The
   defense is spun as in every mode. Both managers (every entrant in a tournament) get the same bank. */
/* ═══ THE GABE GAME (user 12-01) ═══
   Every offensive spot is Gabe Davis. The two WR spots are his real cards (2022 and 2023); the QB, RB and TE Gabes are made
   here and live only in a Gabe game: never in the pool, packs, seasons or quick games. Every Gabe is 99 in all four but
   speed, which is 96 like everyone's top speed (user 12-18), and purple (isPurp is his id). Each defense is a real Legend defense raised to 99 in all four, so all ten of its men are 99s,
   every one of them blue. Time and weather are picked as in any invite. */
/* (user 12-11) Gabe's tag at every spot is his own: the star */
const GABE_TAG='Gabe';
function gabeFive(){ const W=POOL.filter(isPurp).sort((a,b)=>a.season-b.season), w1=W[0], w2=W[1]||W[0];
  const mk=(pos,season)=>({id:w1.id,n:'Gabe Davis',pos,season,r:99,a:[99,99,99,99].map((v,i)=>i===SPI[pos]?96:v),sk:w1.sk,tm:w1.tm,tag:GABE_TAG});   /* (user 12-18) speed 96, the cap on everyone's; a QB's Legs has no cap, so the QB Gabe's stays 99 */
  return [mk('QB',2023),mk('RB',2023),w1,w2,mk('TE',2022)]; }
function gabeD(){ const L=DEFS.filter(d=>TIER(d.r,1)==='legend'), d=L[Math.floor(Math.random()*L.length)]||DEFS[0]; return Object.assign({},d,{r:99,a:[99,99,99,99]}); }
function pvpBuild(rules,done,back,kp){ QUICK=false; SETUP=null; const K=kp&&keepOn()?kp:null, on=!!(K&&K.again&&(K.five||K.deal||K.got.length));   /* kp: the build as this phone keeps it (the end of this file); on: it goes on where he left it */
  if(K&&K.team){ PVP_BUILD=PVP_FORCE=PVP_BANK=null; return done(K.team); }
  if(rules.mode==='gabe'){ PVP_BUILD=null; PVP_FORCE=null; PVP_BANK=null; const five=gabeFive(), d=gabeD(); DR.i=6; DR.got=[...five,d];
    return done({five:five.map(slim),dst:{id:d.id,n:d.n,pos:'D/ST',season:d.season,r:d.r,a:d.a}}); } PVP_BUILD={rules,done,back,keep:K}; DR.i=0; DR.got=[];
  if(rules.mode==='pack'){ const tz=[]; Object.entries(rules.pack).forEach(([t,n])=>{ for(let i=0;i<n;i++) tz.push(t); }); PVP_FORCE=[null,null,null,null,null,rules.dst&&rules.dst!=='any'?rules.dst:null]; if(on) return pvbGoOn(K); return seasonPack(tz.sort(()=>Math.random()-.5)); }
  if(rules.mode==='bank'){ const tz=[]; ['legend','gold','silver','bronze'].forEach(t=>{ for(let i=0;i<((rules.pack||{})[t]||0);i++) tz.push({t,at:-1}); });
    PVP_BANK={packs:tz}; PVP_FORCE=[null,null,null,null,null,rules.dst&&rules.dst!=='any'?rules.dst:null]; if(on){ PVP_BANK.packs=K.bank||tz; return pvbGoOn(K); } screen('draft'); return stageSpin(); }
  const dz=rules.dst||rules.pos[5]||'any'; PVP_FORCE=(rules.mode==='pos'?rules.pos.slice(0,5):[0,0,0,0,0].map(()=>'any')).concat(dz).map(t=>t==='any'?null:t); if(on) return pvbGoOn(K); screen('draft'); stageSpin(); }
function pvpBuilt(){ const b=PVP_BUILD, k=$('#kick'); if(b.sent) return; if(b.keep) b.sent=1; else { PVP_BUILD=null; PVP_FORCE=null; PVP_BANK=null; } const got=DR.got.slice(0,6);   /* kept, it stays the build until it is sent: Leave goes back to the list */
  const go=()=>b.done({five:got.slice(0,5).map(slim),dst:got[5]&&{id:got[5].id,n:got[5].n,pos:'D/ST',season:got[5].season,r:got[5].r,a:got[5].a}}); return b.keep&&k?tapTaken(k,go):go(); }

const pvpFinKey=id=>'gfl-pvp-fin-'+PVP_NS+'-'+id;
const pvpFinSeen=x=>{ if(x.seen) return true; try{ return localStorage.getItem(pvpFinKey(x.id))==='1'; }catch(e){ return false; } };
/* WHAT HAS LEFT THE LIST: a final once its end has been seen, and a declined invite (user 12-15: one was "still there"):
   at once for whoever declined it, and for whoever sent it after the list has shown it to him once */
const pvpGone=x=>(x.st==='done'&&pvpFinSeen(x))||(x.st==='declined'&&(x.role==='b'||pvpFinSeen(x)));
function pvpMarkDeclined(x){ try{ localStorage.setItem(pvpFinKey(x.id),'1'); }catch(e){} pvpBoxSet(pvpTid(),Object.assign({},x,{seen:1})).catch(()=>{}); }
function pvpMarkSeen(g){ if(!g||g.status!=='done') return; try{ localStorage.setItem(pvpFinKey(g.id),'1'); }catch(e){} pvpBoxes(g,{seen:1},'me').catch(()=>{}); }

/* ═══ ACCEPT, DECLINE, PLAY ═══ */
/* THE TERMS: an invite shows everything the other manager set before you take it */
function pvpTermsHTML(g){ const R=g.rules||{}, TL={any:'Random',bronze:'Bronze',silver:'Silver',gold:'Gold',legend:'Legend'};
  const team=R.mode==='gabe'?'Gabe game: five Gabe Davises':R.mode==='pack'||R.mode==='bank'?(R.mode==='bank'?'Bank: ':'One pack: ')+['legend','gold','silver','bronze'].filter(t=>(R.pack||{})[t]).map(t=>R.pack[t]+' '+TL[t]).join(', ')
    :R.mode==='pos'?'Pick per spot':'Spin every spot';
  const spots=R.mode==='pos'?`<div class="pv-terms">${SLOTS.slice(0,5).map((s,i)=>`<div><span>${s}</span><b>${TL[(R.pos||[])[i]||'any']}</b></div>`).join('')}</div>`:'';
  const row=(l,v)=>`<div><span>${l}</span><b>${v}</b></div>`;
  return `<div class="pv-terms">${row('Quarters',Math.round((R.qlen||420)/60)+' minutes')}${row('Time',{day:'Day',dusk:'Dusk',night:'Night'}[g.time]||'Night')}${row('Weather',{clear:'Clear',rain:'Rain',snow:'Snow'}[g.wx]||'Clear')}
    ${row('Teams',team)}${row('Defense',R.mode==='gabe'?'Legend, all ten men 99':TL[R.dst||(R.pos||[])[5]||'any'])}${row('Overtime','Until somebody wins')}</div>${spots}`; }
async function pvpAccept(id){ const at=()=>$('#scr-match.on #pv-list,#scr-match.on #pv-go,#scr-match.on #mp-map'), pg=at(), still=pg&&openStill('#'+pg.id), left=()=>{ const n=at(); return still?!still():tapOn()&&!!pg&&(!n||n.id!==pg.id); }; let g; try{ g=await pvpLoad(id); }catch(e){ return still&&!still()?null:toastS('Couldn’t load the game'); } if(left()) return; if(!g||g.status!=='invited') return pvpHub();
  let crossed=null; try{ const bx=await pvpBoxGet(pvpTid()), o=pvpOpenWith(bx,g.a.tid,id); if(o&&o.st==='active') return toastS('Finish your game with '+g.a.name+' first'); if(o) crossed=o.id; }catch(e){} if(left()) return;   /* he went elsewhere while it was asked for: that page stays */
  screen('match'); $('#scr-match').innerHTML=mnInvite(g); paintArt();   /* (12-23) the invite as its game: v6-menus.js */
  $('#pv-back').onclick=()=>pvpHub(); $('#pv-dec').onclick=()=>tapTaken($('#pv-dec'),()=>pvpDecline(id));
  $('#pv-acc').onclick=()=>tapTaken($('#pv-acc'),()=>{ const b=pvbFor({kind:'a',of:id,o:{tid:g.a.tid,name:g.a.name,logo:g.a.logo},rules:g.rules,time:g.time,wx:g.wx,crossed}); return pvpBuild(b.rules,team=>pvbDone(b,team),null,b); }); }   /* pvbAccept, at the end of this file */
async function pvpDecline(id){ try{ const g=await pvpLoad(id); if(g&&g.status==='invited'){ g.status='declined'; await pvpSave(g); await pvpBoxes(g,{turn:''}); } }catch(e){ toastS('Couldn’t decline'); } pvpHub(); }
/* ═══ THE COIN TOSS (user 12-10) ═══
   New games only: an invite sent from v1053 on carries toss:{}, and a game without it keeps the inviter's ball first. A
   tournament game made from v1054 on has one too, toss:{by:'seed'|'home'}: side a calls it there, the higher seed in the
   knockout rounds, the home team (picked at random) in a group. The manager who sent the invite calls heads or tails and the coin is flipped, 50/50. Whoever wins it chooses: receive,
   and have the ball first, or defer, and have it to start the second half (the match reads toss.first at halftime). If the
   other manager wins, the choice waits for him, and it's his move until he makes it. Each side sees the flip once on a
   phone (remembered here), then the game opens as always.
     toss {}                          nobody has called it: the inviter's move
     toss {call,res,win}              called and flipped; win is the side ('a' or 'b') that chooses, and it's his move
     toss {call,res,win,pick,first}   pick 'recv' or 'defer'; first is the side with the opening ball (g.next) */
const pvpTossKey=id=>'gfl-pvp-toss-'+PVP_NS+'-'+id;
/* this phone: 1 = has seen the coin land, 2 = has seen how it all came out */
const pvpTossV=id=>{ try{ return +(localStorage.getItem(pvpTossKey(id))||0); }catch(e){ return 0; } };
const pvpTossSeen=id=>pvpTossV(id)>=2;
const pvpTossSaw=(id,v)=>{ if(pvpTossV(id)<(v||2)) try{ localStorage.setItem(pvpTossKey(id),String(v||2)); }catch(e){} };
const PVP_HT={heads:'Heads',tails:'Tails'};
function pvpToss(g,role){ const op=g[role==='a'?'b':'a'], T=g.toss||{}, oN=esc(op.name);
  screen('match');
  const draw=(head,body,acts,face)=>{ $('#scr-match').innerHTML=`<div class="mu pv cnt">${PKS.groundHTML(g)}<div class="pv-top"><button class="btn" id="pv-back">Back</button><b>Coin toss</b><span></span></div>
    <div class="pv-toss"><div class="pv-tz-cr"><span class="pv-c">${crest(g.a)}</span><small>vs</small><span class="pv-c">${crest(g.b)}</span></div>
      <div class="pv-tz-air">${PKS.coinHTML(face)}</div><span class="pv-tz-sh"></span>
      <b class="pv-tz-h">${head}</b><p class="pv-tz-p">${body}</p><div class="pv-tz-a">${acts||''}</div></div></div>`;
    paintArt(); $('#pv-back').onclick=()=>pvpHub(); };
  /* the flip: up and over, eight and a half turns or eight, landing on res */
  const flip=res=>new Promise(done=>{ const air=$('.pv-tz-air'), c=$('.pv-coin'), sh=$('.pv-tz-sh'); if(!c) return done();
    c.style.transform='rotateX(0deg)'; void c.offsetWidth; air.classList.add('go'); sh.classList.add('go');
    c.style.transition='transform 2.2s cubic-bezier(.15,.55,.35,1)'; c.style.transform=`rotateX(${8*360+(res==='tails'?180:0)}deg)`;
    setTimeout(done,2350); });
  const choose=async pick=>{ let f; try{ f=await pvpLoad(g.id); }catch(e){ return toastS('Couldn’t load the game'); }
    if(!f||!f.toss||!f.toss.win||f.toss.win!==role||f.toss.pick){ return pvpOpen(g.id); }   /* already chosen (another phone) */
    f.toss.pick=pick; f.toss.first=pick==='recv'?role:(role==='a'?'b':'a'); f.next=f.toss.first;
    try{ await pvpSave(f,true); await pvpBoxes(f); }catch(e){ toastS('Couldn’t save that · try again'); return pvpOpen(g.id); }
    pvpTossSaw(g.id); pvpOpen(g.id); };
  const pickActs=`<button class="btn w" data-pk="recv">Receive</button><button class="btn w" data-pk="defer">Defer</button>`;
  const pickWire=()=>document.querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>{ document.querySelectorAll('[data-pk]').forEach(x=>x.disabled=true); choose(b.dataset.pk); });
  const pickBody='Receive and you have the ball first. Defer and you get it to start the second half.';
  const callBy=role==='a'?'You':'They';
  const resLine=t=>(t.win===role?'You':'They')+' won the toss';
  /* nobody has called it */
  if(!T.call){
    const why=T.by==='seed'?'the higher seed':T.by==='home'?'the home team':null;
    if(role!=='a') return draw('Waiting on the toss',why?`They’re ${why}, so they call it.`:`${oN} sent the invite, so they call it.`,'<button class="btn w" id="pv-tz-bk">Back to games</button>'),$('#pv-tz-bk').onclick=()=>pvpHub();
    draw('Call it',why?`You’re ${why}, so you call heads or tails.`:'You sent the invite, so you call heads or tails.','<button class="btn w" data-call="heads">Heads</button><button class="btn w" data-call="tails">Tails</button>');
    document.querySelectorAll('[data-call]').forEach(b=>b.onclick=async()=>{ document.querySelectorAll('[data-call]').forEach(x=>x.disabled=true);
      let f; try{ f=await pvpLoad(g.id); }catch(e){ toastS('Couldn’t load the game'); return pvpOpen(g.id); }
      if(!f||!f.toss||f.toss.call) return pvpOpen(g.id);   /* called on another phone */
      const call=b.dataset.call, res=Math.random()<.5?'heads':'tails', win=call===res?'a':'b';
      f.toss=Object.assign({},f.toss,{call,res,win}); if(win==='b') f.next='b';
      /* saved before the coin lands, so closing the app mid-flip can't flip it again */
      let ok=true; try{ await pvpSave(f,true); await pvpBoxes(f); }catch(e){ ok=false; }
      if(!ok){ toastS('Couldn’t save the toss · try again'); return pvpOpen(g.id); }
      $('.pv-tz-h').textContent='You called '+PVP_HT[call].toLowerCase(); $('.pv-tz-p').textContent=' '; $('.pv-tz-a').innerHTML='';
      await flip(res); g.toss=f.toss; g.next=f.next;
      if(win==='a'){ draw('You won the toss','It’s '+PVP_HT[res].toLowerCase()+'. '+pickBody,pickActs,res); pickWire(); }
      else { pvpTossSaw(g.id,1); draw('They won the toss','It’s '+PVP_HT[res].toLowerCase()+'. '+oN+' will choose to receive or defer.','<button class="btn w" id="pv-tz-bk">Back to games</button>',res); $('#pv-tz-bk').onclick=()=>pvpHub(); } });
    return; }
  /* called, not yet chosen */
  if(!T.pick){
    const wait=()=>{ draw('They won the toss','It’s '+PVP_HT[T.res].toLowerCase()+'. '+oN+' will choose to receive or defer.','<button class="btn w" id="pv-tz-bk">Back to games</button>',T.res); $('#pv-tz-bk').onclick=()=>pvpHub(); };
    if(T.win!==role){ if(pvpTossV(g.id)>=1) return wait(); draw(callBy+' called '+PVP_HT[T.call].toLowerCase(),' ','',null); pvpTossSaw(g.id,1); return void flip(T.res).then(wait); }
    const show=()=>{ draw('You won the toss',(role==='b'?oN+' called '+PVP_HT[T.call].toLowerCase()+'. ':'')+'It’s '+PVP_HT[T.res].toLowerCase()+'. '+pickBody,pickActs,T.res); pickWire(); };
    if(pvpTossV(g.id)>=1||role==='a') return show();
    draw(callBy+' called '+PVP_HT[T.call].toLowerCase(),' ','',null); pvpTossSaw(g.id,1); flip(T.res).then(show); return; }
  /* chosen: the flip once on this phone, then the game */
  const fst=T.first===role, how='It’s '+PVP_HT[T.res].toLowerCase()+'. '+(T.win===role?'You':oN)+' chose to '+(T.pick==='recv'?'receive':'defer')+'.';
  const recap=()=>{ draw(resLine(T),how+' '+(fst?'Your ball first.':'Their ball first.'),'<button class="btn w" id="pv-tz-go">'+(fst?'Play':'Start')+'</button>',T.res);
    $('#pv-tz-go').onclick=()=>{ pvpTossSaw(g.id); pvpOpen(g.id); }; };
  if(pvpTossV(g.id)>=1) return recap();
  draw(callBy+' called '+PVP_HT[T.call].toLowerCase(),' ','',null); pvpTossSaw(g.id,1); flip(T.res).then(recap); }
/* still (from the waiting page): asked when the game is here, and again before it goes up; false, and he has gone somewhere else meanwhile */
async function pvpOpen(id,still){ let g; try{ g=await pvpLoad(id); }catch(e){ return !still||still()?toastS('Couldn’t load the game'):null; } if(still&&!still()) return; if(!g||!g.a.team||!g.b.team) return pvpLeave(g);
  const role=pvpRoleOf(g), me=g[role], op=g[role==='a'?'b':'a'];
  if(g.status==='active'){ const e=PVP_BOX&&PVP_BOX.games.find(x=>x.id===g.id); if(!e||String(e.turn)!==String(g[g.next].tid)) pvpBoxes(g,null,'me').catch(()=>{}); }   /* a stale entry heals on opening */
  /* and while it is their move, theirs too: a drive whose saves were cut off (the app closed straight after) left the other
     manager's list saying it was still ours, so both sides waited on each other. Once a drive, from this phone (user 12-03) */
  if(g.status==='active'&&g.next!==role){ const k='gfl-pvp-oppfix-'+PVP_NS+'-'+g.id, n=(g.drives||[]).length; let had=-1; try{ had=+(localStorage.getItem(k)||-1); }catch(e){}
    if(had!==n) pvpBoxes(g,null,'opp').then(()=>{ try{ localStorage.setItem(k,String(n)); }catch(e){} }).catch(()=>{}); }
  if(g.status==='active'&&g.toss&&!(g.toss.pick&&pvpTossSeen(g.id))) return pvpToss(g,role);
  { const PA=new Map(POOL.map(p=>[p.id+'-'+p.season,p])); [me,op].forEach(s=>(s.team.five||[]).forEach(p=>{ const q=p&&PA.get(p.id+'-'+p.season); if(q&&q.a&&q.pos===p.pos){ p.a=q.a.slice(); p.r=q.r; if(q.tag) p.tag=q.tag; } })); }   /* and his overall and tag (12-11) */
  DR.got=[...me.team.five,me.team.dst]; QUICK=false;
  CPU={name:op.name,logo:op.logo,roster:op.team.five,dst:op.team.dst};
  const meT=Object.assign({},ME,{name:me.name,logo:me.logo||ME.logo});
  const [mine,theirs]=await Promise.all([logoColors(meT),logoColors(CPU)]), home=role==='a'; if(still&&!still(1)) return;
  const [hk,ak]=dressTeams(home?mine:theirs,home?theirs:mine,home?me.tid:op.tid,home?op.tid:me.tid); setKits(home?hk:ak,home?ak:hk);
  screen('game'); MATCH.start({qlen:(g.rules&&g.rules.qlen)||420,team:CPU,dst:CPU.dst,off:offR(CPU),home,label:g.tour?'Tournament':'Head to head',mustWin:false,lineup:DR.got.slice(0,5),time:g.time,rain:g.wx==='rain',snow:g.wx==='snow',pvp:{id:g.id,role,doc:g}}); }

/* ═══ NOTHING YOU BUILT IS LOST ═══ (12-30, an idea of ours: LAB.keepBuild=0 takes it out)
   A team that is being built is on the phone from the first pack on: who it is for, the terms, the men you have, and the men on the table, so leaving
   can't deal new ones. It is the first plate of the list with Continue, and opens at the same pick. A finished one that could not be sent stays with the
   button that sends it (Send invite, Accept), and the list tries once by itself each time it is opened. A tournament's is never in this list (user 12-02:
   the two are completely separate): Join on its page goes on with it.
     k     its name; id: the game it became, made once, right before the first try, so a second try can never make a second game
     q     what it is: the same manager and the same way of building the teams (or the same invite, the same tournament) finds it again
     kind  g a new game or a rematch, a accepting (of: the invite), t joining (of: the tournament)
     got, i, deal  the men he has, the spot he is at, the pack open at that spot; five: One pack's five; bank: which packs are spent; picked: he has taken somebody
     team  finished; tried: a send has begun, and may have arrived without us hearing of it. The next try READS THE GAME FIRST: when it is there only the lists are
           written, because he may have accepted by now and a second save would put the game back to an invite */
const keepOn=()=>!(typeof window!=='undefined'&&window.LAB&&LAB.keepBuild!=null&&!+LAB.keepBuild);
const pvbKey=()=>'gfl-pvp-build-'+PVP_NS+'-'+pvpTid(), PVB_GO=new Map(); let PVB_SKIP='';   /* being sent right now (quiet: the list does it by itself, and says nothing when it fails); the one that has just failed, so the list it falls back to doesn't try at once */
function pvbAll(){ if(!keepOn()) return []; try{ const L=JSON.parse(localStorage.getItem(pvbKey())||'[]'); return (Array.isArray(L)?L:[]).filter(b=>b&&b.k&&b.o&&b.rules&&Array.isArray(b.got)); }catch(e){ return []; } }
function pvbPut(L){ try{ if(L.length) localStorage.setItem(pvbKey(),JSON.stringify(L)); else localStorage.removeItem(pvbKey()); }catch(e){} }
/* one at a time: another game's first pick lets an unfinished one go, and nothing else does: not a pack only looked at, not a Gabe invite, not an older team that is being sent. A finished one waits for its send, whatever is built after it */
function pvbSave(b){ if(!keepOn()||b.gone) return; b.at=Date.now(); const t=b.kind==='t'; pvbPut([b].concat(pvbAll().filter(x=>x.k!==b.k&&(t||x.kind==='t'?t!==(x.kind==='t'):x.team||b.team||!b.picked)))); }
function pvbDrop(b){ b.gone=1; if(keepOn()) pvbPut(pvbAll().filter(x=>x.k!==b.k)); }
const pvbHow=r=>JSON.stringify([r.mode,r.mode==='pos'?(r.pos||[]).slice(0,5):0,/^(pack|bank)$/.test(r.mode)?['legend','gold','silver','bronze'].map(t=>(r.pack||{})[t]||0):0,r.dst||(r.pos||[])[5]||'any']);
/* the build for this game: the one he left, or a new one. The time, the weather and the quarters are what he set last, until it has been sent once */
function pvbFor(o){ const q=o.kind+'|'+(o.of||o.o.tid)+'|'+pvbHow(o.rules), same=b=>b.time===o.time&&b.wx===o.wx&&b.rules.qlen===o.rules.qlen, was=pvbAll().find(b=>b.q===q&&(!b.tried||same(b)));
  return was?Object.assign(was,o,{again:1}):Object.assign({k:Date.now().toString(36)+Math.random().toString(36).slice(2,7),q,got:[],i:0},o); }
/* the pack screens tell of every pack and every pick (packKept, packDealt, packTaken and seasonPack in v6-season.js) */
const pvbOn=()=>typeof PVP_BUILD!=='undefined'&&PVP_BUILD&&PVP_BUILD.keep||null, pvbMan=p=>p&&p.pos!=='D/ST'&&POOL.find(q=>q.id===p.id&&q.season===p.season&&q.pos===p.pos)||p, pvbMen=L=>L.map(p=>p?slim(p):null);
function pvpDealt(pos,tier){ const b=pvbOn(); if(!b||b.deal&&b.deal.i===DR.i) return; b.got=pvbMen(DR.got); b.i=DR.i; b.deal={i:DR.i,t:tier,opts:pvbMen(four(pos,tier))}; if(PVP_BANK) b.bank=PVP_BANK.packs; pvbSave(b); }
function pvpKept(pos){ const b=pvbOn(); if(!b) return null; if(!(b.deal&&b.deal.i===DR.i)){ const p=PVP_BANK&&DR.i<5&&PVP_BANK.packs.find(x=>x.at===DR.i); if(!p) return null; pvpDealt(pos,p.t); } return b.deal.opts.map(pvbMan); }   /* a pack out of the bank is dealt here: nothing was spun for it */
function pvpTook(){ const b=pvbOn(); if(!b) return; b.got=pvbMen(DR.got); b.i=DR.i+1; b.deal=null; b.picked=1; pvbSave(b); }
function pvpFive(L){ const b=pvbOn(); if(!b) return; b.five=pvbMen(L); pvbSave(b); }
/* One pack: the five are his once all are turned over; that is noted when he leaves or the page goes away */
function pvbNote(){ const b=pvbOn(); if(!b||b.team||!b.five||b.got.length>=5||DR.got.slice(0,5).filter(Boolean).length<5) return; b.got=pvbMen(DR.got.slice(0,5)); b.i=5; b.picked=1; pvbSave(b); }
addEventListener('visibilitychange',()=>{ if(document.visibilityState==='hidden') pvbNote(); });
/* on where he left it: a pack that was open goes straight to its cards */
function pvbGoOn(b){ DR.gen=(DR.gen||0)+1; try{ clearInterval(DR.rain); }catch(e){} screen('draft');
  if(b.five&&b.got.length<5){ DR.i=-1; DR.got=[]; DR.deal=b.five.map(pvbMan); slotsHTML(); return seasonDeal(DR.gen); }
  DR.got=b.got.map(pvbMan); DR.i=b.i; if(b.deal&&b.deal.i===b.i){ slotsHTML(); stageChoose(SLOTS[b.i],b.deal.t,b.deal.opts.map(pvbMan)); const F=$('#stage .four'); if(F){ F.style.pointerEvents='none'; setTimeout(()=>{ F.style.pointerEvents=''; },620); } return; }   /* a tap counts once the cards have landed: the one on Continue may be a double, and a pick can't be taken back */
  if(b.five&&b.i===5){ slotsHTML(); return stageRoster(); } stageSpin(); }
/* ── SENDING ── gives back 1 when it is done with (sent, or it can't be any more), null when it failed and stays, 0 when it is on its way already */
async function pvbSend(b,box,quiet){ const on=PVB_GO.get(b.k), me={quiet}; if(on){ if(!quiet) on.quiet=false; return 0; } PVB_GO.set(b.k,me); pvbLine(b.k,true);   /* whoever sends it, its plate has the line until the answer is there */
  try{ await (b.kind==='a'?pvbAccept:pvbInvite)(b,box); pvbDrop(b); return 1; }catch(e){ if(!me.quiet) toastS(b.kind==='a'?'Couldn’t accept':'Couldn’t send the invite'); return null; }finally{ PVB_GO.delete(b.k); pvbLine(b.k,false); } }
function pvbLine(k,on){ const P=tapOn()&&document.querySelector('[data-pvb="'+k+'"]'); if(P) P.classList.toggle('tkn',on); }
async function pvbDone(b,team){ b.team=team; b.got=(team.five||[]).concat(team.dst); b.i=6; b.deal=null; pvbSave(b); const at=()=>{ const s=document.querySelector('.scr.on'); return s&&s.id==='scr-match'?s.querySelector('#pv-list,#pv-go,#pv-acc'):s; }, s0=at(), own=PVP_BUILD, r=await pvbSend(b); if(r===0) return;
  if(!keepOn()||at()===s0&&PVP_BUILD===own||$('.scr.on #pv-list')){ PVB_SKIP=r?'':b.k; pvpHub(); } }   /* he may have gone elsewhere while it was on its way: that page stays */
/* a new game. What was asked before he built is asked again when he has been away since: one game at a time with each manager */
async function pvbInvite(b,box){ const keep=keepOn(), was=keep&&b.tried; if(was||keep&&b.again){ if(!box) box=await pvpBoxGet(pvpTid()); if(pvpOpenWith(box,b.o.tid,b.id)) return toastS('You already have a game going with '+b.o.name); }
  let g=was?await pvpLoad(b.id):null;
  if(!g){ g=pvpGame(b.o,b.rules,b,b.team); if(was) g.id=b.id; else b.id=g.id;
    b.tried=1; pvbSave(b); if(!was) await pvpSave(g); else if(!await pvbMake(g)){ g=await pvpLoad(b.id); if(!g) throw new Error('write'); } }
  await pvpBoxes(g); if(g.status==='invited') toastS('Invite sent to '+b.o.name); }
/* a second try only ever makes the game: when it is there after all (another tab, a save that was late) the store says no, and nothing is written over */
async function pvbMake(g){ g.updated=Date.now(); const r=await fetch(pvpUrl(PVP_NS+'_'+g.id)+'&currentDocument.exists=false',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{kind:{stringValue:PVP_NS},j:{stringValue:JSON.stringify(g)},at:{stringValue:String(Date.now())}}})});
  if(r.ok) return true; if([400,409,412].includes(r.status)) return false; throw new Error('write '+r.status); }
/* accepting: saved only on an invite that still stands, against the version just read; a game that is on already is his first try that did arrive */
async function pvbAccept(b,box){ const keep=keepOn(); if(keep&&(b.tried||b.again)){ if(!box) box=await pvpBoxGet(pvpTid()); const x=pvpOpenWith(box,b.o.tid,b.of); if(x&&x.st==='active') return toastS('Finish your game with '+b.o.name+' first'); b.crossed=x?x.id:null; }
  const f=await pvpLoad(b.of); if(keep&&(!f||f.status==='declined')) return toastS('Couldn’t accept');
  if(!keep||f.status==='invited'){ b.tried=1; pvbSave(b); f.b=Object.assign(f.b,{team:b.team,name:ME.name,logo:ME.logo||f.b.logo}); f.status='active'; f.next='a'; await pvpSave(f,keep); }
  await pvpBoxes(f); if(f.status==='active'&&!f.drives.length&&!(f.toss&&f.toss.call)) toastS(f.toss?'Game on: they call the toss':'Game on: their ball first');
  if(b.crossed){ try{ const c=await pvpLoad(b.crossed); if(c&&c.status==='invited'){ c.status='declined'; await pvpSave(c); await pvpBoxes(c,{turn:''}); } }catch(e){} } }
/* ── ON THE LIST ── its plate: the crests over the stadium, his name, and the overalls of the men you have, each in his own colour, as the bar over the packs has them */
const pvbHas=x=>pvbAll().some(b=>b.kind==='a'&&b.of===x.id);   /* an invite he is building for is that plate */
function pvbRows(box,head){ const B=pvbAll().filter(b=>b.kind!=='t'&&!(box&&box.games.some(x=>x.id===b.id)));   /* one that did arrive is in the list as itself */
  const h=B.map(b=>{ const go=b.team?(b.kind==='a'?'Accept':'Send invite'):'Continue'; return `<div class="gm-g you${tapOn()&&PVB_GO.has(b.k)?' tkn':''}" data-pvb="${b.k}"><button type="button" class="gm-t"><span class="gm-p">${gmArt(b)}<span class="gm-c">${crest(ME)}</span><i>vs</i><span class="gm-c">${crest(b.o)}</span></span>
      <span class="gm-n"><b>${esc(b.o.name)}</b><span class="pvb-p">${b.got.map(p=>p?`<i class="t-${TIER(p)}${PURP(p)}">${p.r}</i>`:'').join('')}</span></span></button><span class="gm-a${b.kind==='a'?'':' one'}">${b.kind==='a'?'<button type="button" data-no>Decline</button>':''}<button type="button" class="w" data-go>${go}</button></span></div>`; }).join('');
  return h&&head?'<span class="qs-l">Games</span>'+h:h; }
function pvbWire(){ document.querySelectorAll('[data-pvb]').forEach(el=>{ const b=pvbAll().find(x=>x.k===el.dataset.pvb), no=el.querySelector('[data-no]'); if(!b) return; el.querySelectorAll('.gm-t,[data-go]').forEach(t=>t.onclick=()=>tapTaken(t,()=>pvbTap(b,el))); if(no) no.onclick=()=>tapTaken(no,()=>{ pvbDrop(b); return pvpDecline(b.of); }); }); }
async function pvbTap(b,el){ b.again=1; if(b.team){ if(await pvbSend(b)&&$('.scr.on #pv-list')) pvpHub(); return; }
  const x=b.kind==='a'&&pvpOpenWith(PVP_BOX,b.o.tid,b.of); if(x&&x.st==='active') return toastS('Finish your game with '+b.o.name+' first'); return pvpBuild(b.rules,team=>pvbDone(b,team),null,b); }
/* the list is in: an unfinished one whose game can't be any more goes, with the words that has always had */
function pvbOld(box){ pvbAll().forEach(b=>{ if(b.team||b.kind==='t') return; if(b.kind==='g'){ if(pvpOpenWith(box,b.o.tid,b.id)){ pvbDrop(b); toastS('You already have a game going with '+b.o.name); } return; }
  const e=box.games.find(x=>x.id===b.of); if(!e||e.st!=='invited'){ pvbDrop(b); toastS('Couldn’t accept'); } }); }
/* and every finished one is tried once more */
async function pvbAuto(box,skip){ const L=pvbAll().filter(b=>b.kind!=='t'&&b.team&&b.k!==skip); let n=0;
  for(const b of L){ b.again=1; if(!await pvbSend(b,box,true)) continue; n++; if(b.kind==='g') box.games.push({id:b.id,st:'invited',role:'a',opp:b.o}); } if(n&&$('.scr.on #pv-list')) pvpHub(); }

/* ═══ A TAP IS ANSWERED ═══ (12-30, an idea of ours: LAB.tapTaken=0 takes it out)
   What asks the store shows at once that it has been tapped: it stays pressed, and when the answer takes longer than .3 s a line in the section's colour runs along its foot (a plate's button: along the
   plate's) until it is there. Until then further taps do nothing, unless the page they were on is gone. */
const tapOn=()=>!(typeof window!=='undefined'&&window.LAB&&LAB.tapTaken!=null&&!+LAB.tapTaken);
let TKN=null, TRY=null;
async function tapTaken(el,fn){ if(!tapOn()) return fn(); if(TKN&&TKN.isConnected&&(!TKN.getClientRects||TKN.getClientRects().length)) return; const h=TKN=el.closest('.gm-g')||el; h.classList.add('tkn'); el.classList.add('tkp');
  try{ return await fn(); }finally{ if(!(h.dataset&&PVB_GO.has(h.dataset.pvb))) h.classList.remove('tkn'); el.classList.remove('tkp'); if(TKN===h) TKN=null; } }
/* IT COULD NOT BE LOADED: the line there has always been, and under it a button that asks again. While the phone knows it has no signal there is no button: the line stays, and when the signal is back it asks
   once by itself. One try for a tap or for the signal, never one for a clock. el: where the line goes (top: what stands above it); none: it is said over the page, and stays until something else is tapped */
function pvpFail(el,text,go,top){ if(el) el.innerHTML=(top||'')+'<div class="lg-empty">'+text+'</div>'; else toastS(text); if(!tapOn()) return;
  const t=el?null:document.getElementById('pv-toast'), ln=el?el.querySelector('.lg-empty:last-child'):t, shut=()=>{ if(!t) return; document.removeEventListener('pointerdown',away,true); t.classList.remove('ask'); if(f.on()) t.classList.remove('show'); }, away=e=>{ if(t.contains(e.target)&&f.on()) return; shut(); if(TRY===f) TRY=null; };   /* another message may have taken its place: that one goes by its own clock */
  const f=TRY={ on:()=>t?t.classList.contains('show')&&t.textContent.startsWith(text):ln.isConnected&&!!ln.closest('.scr.on'), go(){ if(TRY!==f) return; TRY=null; shut(); go(); },
    draw(){ const w=t||ln.parentNode, b=w.querySelector('.pvf-b'), no=navigator.onLine===false; if(no&&b) b.remove(); if(no||b) return; const n=document.createElement('button'); n.type='button'; n.className='btn pvf-b'; n.textContent='Try again'; n.onclick=()=>f.go(); if(t) t.appendChild(n); else ln.after(n); } };
  if(t){ clearTimeout(toastS.t); t.classList.add('ask'); document.addEventListener('pointerdown',away,true); } f.draw(); }
addEventListener('online',()=>{ if(TRY&&TRY.on()) TRY.go(); }); addEventListener('offline',()=>{ if(TRY&&TRY.on()) TRY.draw(); });
