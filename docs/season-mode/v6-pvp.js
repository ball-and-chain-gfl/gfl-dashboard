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
function pvpCancelBuild(){ const bk=PVP_BUILD&&PVP_BUILD.back; PVP_BUILD=null; PVP_FORCE=null; PVP_BANK=null; DR.gen=(DR.gen||0)+1; try{ clearInterval(DR.rain); }catch(e){} if(bk) return bk(); pvpHub(); }
/* ═══ THE LIST ═══ */
let PVP_BUILD=null, PVP_FORCE=null, PVP_BANK=null, PVP_BOX=null;
const pvpTeams=()=>{ const by={}; TEAMS.forEach(t=>{ const k=String(t.teamId); if(!by[k]||(t.first||0)>(by[k].first||0)) by[k]=t; });
  if(PVP_LEAGUE) return PVP_LEAGUE.filter(([k])=>k!==pvpTid()).map(([k,n,l])=>({tid:k,name:n||(by[k]&&by[k].name)||'Team '+k,logo:l||(by[k]&&by[k].logo)||null}));
  return Object.keys(by).filter(k=>k!==pvpTid()).map(k=>({tid:k,name:by[k].name,logo:by[k].logo||null})); };
async function pvpBadge(){ pvpOwedRetry().catch(()=>{}); const el=document.querySelectorAll('[data-pvp]'); if(!el.length&&!document.querySelector('[data-tour]')) return; try{ PVP_BOX=await pvpBoxGet(pvpTid()); }catch(e){ return; }
  const n=PVP_BOX.games.filter(x=>!x.tour&&x.turn===pvpTid()&&x.st!=='done'&&x.st!=='declined').length; el.forEach(b=>{ const s=b.querySelector('.pv-n'); if(s) s.remove(); if(n) b.insertAdjacentHTML('beforeend',`<span class="pv-n">${n}</span>`); }); if(typeof tourBadge==='function') tourBadge(); }
/* WATCHING SOMEBODY ELSE'S TOURNAMENT GAME (user 12-03): live, from the drive this phone last saw, the home side on the left.
   The viewer's own team is set aside while they watch and put back the moment they leave. Nothing is written. */
let PVP_SPEC_ME=null;
function pvpSpecEnd(){ if(PVP_SPEC_ME){ ME=PVP_SPEC_ME; PVP_SPEC_ME=null; } }
async function pvpWatch(id){ let g; try{ g=await pvpLoad(id); }catch(e){ return toastS('Couldn’t load the game'); }
  if(!g||!g.tour||!g.a||!g.b||!g.a.team||!g.b.team) return toastS('That game hasn’t started');
  if(String(g.a.tid)===pvpTid()||String(g.b.tid)===pvpTid()) return pvpOpen(id);   /* your own game plays as yours */
  const home=g.a, away=g.b;
  { const PA=new Map(POOL.map(p=>[p.id+'-'+p.season,p])); [home,away].forEach(s=>(s.team.five||[]).forEach(p=>{ const q=p&&PA.get(p.id+'-'+p.season); if(q&&q.a&&q.pos===p.pos){ p.a=q.a.slice(); p.r=q.r; if(q.tag) p.tag=q.tag; } })); }   /* and his overall and tag (12-11) */
  pvpSpecEnd(); PVP_SPEC_ME=ME; ME=Object.assign({},PVP_SPEC_ME,{name:home.name,logo:home.logo||null});
  DR.got=[...home.team.five,home.team.dst]; QUICK=false;
  CPU={name:away.name,logo:away.logo,roster:away.team.five,dst:away.team.dst};
  const [hc,ac]=await Promise.all([logoColors(ME),logoColors(CPU)]); const [hk,ak]=dressTeams(hc,ac,home.tid,away.tid); setKits(hk,ak);
  screen('game'); MATCH.start({qlen:(g.rules&&g.rules.qlen)||420,team:CPU,dst:CPU.dst,off:offR(CPU),home:true,label:'Tournament',mustWin:false,lineup:DR.got.slice(0,5),time:g.time,rain:g.wx==='rain',snow:g.wx==='snow',pvp:{id:g.id,role:'a',doc:g,spec:true}}); }
/* leaving a game goes back where it came from: a tournament game to the tournament (user 12-01: the two are completely
   separate), anything else to the head-to-head list */
function pvpLeave(doc){ pvpSpecEnd(); if(!(doc&&doc.tour&&typeof tourOpen==='function')) return pvpHub();
  try{ const P=MATCH.M.pvp; if(P){ P.left=true; clearTimeout(P.pollT); MATCH.M.pvp=null; } }catch(e){} PVP_BUILD=null; PVP_FORCE=null; PVP_BANK=null; return tourOpen(); }
async function pvpHub(){ pvpSpecEnd(); try{ const P=MATCH.M.pvp; if(P){ P.left=true; clearTimeout(P.pollT); MATCH.M.pvp=null; } }catch(e){} PVP_BUILD=null; PVP_FORCE=null; PVP_BANK=null;
  screen('match'); const back=()=>{ DR.i=0; DR.got=[]; setupScreen(); };
  $('#scr-match').innerHTML=`<div class="mu pv"><div class="pv-top"><button class="btn" id="pv-back">Back</button><b>Head to head</b><button class="btn w" id="pv-new">New game</button></div><div class="pv-list" id="pv-list"><div class="lg-empty">Loading</div></div></div>`;
  $('#pv-back').onclick=back; $('#pv-new').onclick=()=>pvpNew();
  let box=null; try{ box=await pvpBoxGet(pvpTid()); }catch(e){ if($('#pv-list')) $('#pv-list').innerHTML='<div class="lg-empty">Couldn’t load your games</div>'; return; }
  PVP_BOX=box; const me=pvpTid();
  try{ if(window.parent!==window) parent.postMessage({gfl:'season-pvpbox',tid:me,games:box.games,tour:box.tour},location.origin); }catch(e){} if(!$('#pv-list')) return;   /* the list was left before it loaded */
  const hh=box.games.filter(x=>!x.tour);   /* tournament games live only in the tournament (user 12-01) */
  if(hh.every(pvpGone)){ $('#pv-list').innerHTML='<div class="lg-empty">No games going</div>'; return; }
  const live=hh.filter(x=>x.st!=='done'&&x.st!=='declined'), old=hh.filter(x=>(x.st==='done'||x.st==='declined')&&!pvpGone(x));
  const rec={}; box.games.forEach(x=>{ if(x.st!=='done'||!x.score||x.tour) return; const k=x.opp.tid, o=rec[k]||(rec[k]={opp:x.opp,w:0,l:0,t:0,pf:0,pa:0}), a=x.score[x.role]||0, b=x.score[x.role==='a'?'b':'a']||0;
    o[x.ff?(x.ff===x.role?'l':'w'):a>b?'w':a<b?'l':'t']++; if(!x.ff){ o.pf+=a; o.pa+=b; } });   /* a forfeit counts as a loss for whoever forfeited, whatever the score */
  const recs=Object.values(rec), row=x=>{ const yours=x.turn===me, sc=x.score?`${x.score[x.role]}–${x.score[x.role==='a'?'b':'a']}`:'';
    const st=(x.st==='invited'?(x.role==='b'?'Invited you':'Invite sent'):x.st==='declined'?'Declined':x.st==='done'?(x.ff?(x.ff===x.role?'You forfeited':'They forfeited'):'Final '+sc):x.toss?(yours?'Coin toss · your call':'Coin toss'):yours?'Your move':'Their move');   /* no score till it's final (user 12-07) */
    const act=x.st==='invited'&&x.role==='b'?`<button class="btn w" data-acc="${x.id}">See terms</button><button class="btn" data-dec="${x.id}">Decline</button>`:x.st==='active'||x.st==='done'?`<button class="btn${yours?' w':''}" data-open="${x.id}">${x.st==='done'?'See it':yours?'Play':'Watch'}</button>`:'';
    return `<div class="pv-g${yours&&x.st!=='done'?' you':''}"><span class="pv-c">${crest(x.opp)}</span><span class="pv-t"><b>${esc(x.opp.name)}</b><small>${st}</small></span><span class="pv-a">${act}</span></div>`; };
  $('#pv-list').innerHTML=(live.length?`<span class="qs-l">Games</span>${live.map(row).join('')}`:'')+(old.length?`<span class="qs-l">Finished</span>${old.map(row).join('')}`:'');
  old.filter(x=>x.st==='declined').forEach(pvpMarkDeclined);
  document.querySelectorAll('[data-acc]').forEach(b=>b.onclick=()=>pvpAccept(b.dataset.acc));
  document.querySelectorAll('[data-dec]').forEach(b=>b.onclick=()=>pvpDecline(b.dataset.dec));
  document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>pvpOpen(b.dataset.open)); }

/* the homepage's invite card opens the list: on a fresh frame by ?pvp=1, on one already open by a message (not in
   the middle of a game, which stays where it is) */
addEventListener('message',e=>{ if(e.origin!==location.origin||!e.data||e.data.gfl!=='season-open-pvp') return;
  if(document.querySelector('#scr-game.on')) return pvpBadge(); pvpHub(); });
if(new URLSearchParams(location.search).get('pvp')){ const t0=Date.now(), t=setInterval(()=>{
  if(Date.now()-t0>20000) return clearInterval(t);
  if(typeof MATCH!=='undefined'&&MATCH&&document.querySelector('[id^=scr-].on')){ clearInterval(t); pvpHub(); } },150); }

/* HEAD-TO-HEAD RECORDS, for the trophy case: one read of your list, the record against each manager */
async function pvpRecordsHTML(){ const box=await pvpBoxGet(pvpTid()), rec={};
  box.games.forEach(x=>{ if(x.st!=='done'||!x.score||x.tour) return; const k=x.opp.tid, o=rec[k]||(rec[k]={opp:x.opp,w:0,l:0,t:0,pf:0,pa:0}), a=x.score[x.role]||0, b=x.score[x.role==='a'?'b':'a']||0; o[x.ff?(x.ff===x.role?'l':'w'):a>b?'w':a<b?'l':'t']++; if(!x.ff){ o.pf+=a; o.pa+=b; } });
  /* Seasons History (12-10): your overall record on a brass plate, then a wooden plaque for each manager, most games first */
  const R=Object.values(rec).sort((a,b)=>(b.w+b.l+b.t)-(a.w+a.l+a.t)||b.w-a.w), sum=k=>R.reduce((a,o)=>a+o[k],0), wl=o=>o.w+'–'+o.l+(o.t?'–'+o.t:''), n=o=>o.w+o.l+o.t;
  return `<div class="hs-wall"><div class="hs-top"><span class="hs-name">Head-to-head records</span></div>${R.length?`<div class="hs-sum"><span class="tag">Every game</span><b>${wl({w:sum('w'),l:sum('l'),t:sum('t')})}</b><small>${sum('pf')}–${sum('pa')} pts</small></div>
    ${R.map(o=>`<div class="hs-pl"><span class="pv-c">${crest(o.opp)}</span><span class="hs-t"><b>${esc(o.opp.name)}</b><small>${n(o)} game${n(o)===1?'':'s'} · ${o.pf}–${o.pa} pts</small></span><b class="hs-r">${wl(o)}</b></div>`).join('')}`:'<div class="hs-none">No head-to-head games yet</div>'}</div>`; }
/* ═══ THE INVITE ═══ the opponent, the time, the weather, and how both teams are built */
/* ONE GAME AT A TIME with each manager: an open one (invited or under way) with them blocks another */
const pvpOpenWith=(box,tid,except)=>((box&&box.games)||[]).find(x=>x&&!x.tour&&x.opp&&String(x.opp.tid)===String(tid)&&(x.st==='invited'||x.st==='active')&&x.id!==except);
async function pvpNew(){ try{ PVP_BOX=await pvpBoxGet(pvpTid()); }catch(e){}
  const opps=pvpTeams().map(o=>Object.assign(o,{busy:!!pvpOpenWith(PVP_BOX,o.tid)})), free=opps.filter(o=>!o.busy);
  if(!opps.length) return toastS('Nobody else can play yet'); if(!free.length) return toastS(opps.length>1?'You already have a game going with everyone':'You already have a game going with '+opps[0].name);
  const R={opp:free[0].tid,time:'night',wx:'clear',qlen:'420',mode:'spin',pos:['any','any','any','any','any','any'],pack:{legend:1,gold:1,silver:1,bronze:2},dst:'any'};
  const TI=['any','bronze','silver','gold','legend'], TL={any:'Random',bronze:'Bronze',silver:'Silver',gold:'Gold',legend:'Legend'};
  const seg=(k,opts)=>`<div class="qs-seg" data-k="${k}">${opts.map(([v,l])=>`<button type="button" class="${R[k]===v?'on':''}" data-v="${v}">${l}</button>`).join('')}</div>`;
  const draw=()=>{ const tot=Object.values(R.pack).reduce((a,b)=>a+b,0), sc0=$('#scr-match .mu.pv'), y0=sc0?sc0.scrollTop:0, wy0=window.scrollY;
    $('#scr-match').innerHTML=`<div class="mu pv"><div class="pv-top"><button class="btn" id="pv-back">Back</button><b>New game</b><span></span></div>
      <span class="qs-l">Opponent</span><div class="pv-opps">${opps.map(o=>`<button type="button" class="pv-o${R.opp===o.tid?' on':''}${o.busy?' busy':''}" data-o="${o.tid}">${crest(o)}<b>${esc(o.name)}</b></button>`).join('')}</div>
      <span class="qs-l">Time</span>${seg('time',[['day','Day'],['dusk','Dusk'],['night','Night']])}
      <span class="qs-l">Quarter length</span>${seg('qlen',[['240','4 min'],['300','5 min'],['420','7 min'],['600','10 min'],['720','12 min'],['900','15 min']])}
      <span class="qs-l">Weather</span>${seg('wx',[['clear','Clear'],['rain','Rain'],['snow','Snow']])}
      <span class="qs-l">Teams</span>${seg('mode',[['spin','Spin every spot'],['pos','Pick per spot'],['pack','One pack'],['bank','Bank'],['gabe','Gabe game']])}
      ${R.mode==='pos'?`<div class="pv-pos">${SLOTS.slice(0,5).map((s,i)=>`<label><span>${s}</span><select data-i="${i}">${TI.map(t=>`<option value="${t}"${R.pos[i]===t?' selected':''}>${TL[t]}</option>`).join('')}</select></label>`).join('')}</div>`:''}
      ${R.mode==='pack'||R.mode==='bank'?`<div class="pv-pack">${['legend','gold','silver','bronze'].map(t=>`<div class="t-${t}"><span>${TL[t]}</span><button type="button" data-m="${t}">−</button><b>${R.pack[t]}</b><button type="button" data-p="${t}">+</button></div>`).join('')}<small class="${tot===5?'':'bad'}">${tot} of 5</small></div>`:''}
      ${R.mode==='gabe'?'':`<span class="qs-l">Defense</span>${seg('dst',TI.map(t=>[t,TL[t]]))}`}
      <button class="btn w" id="pv-go"${(R.mode==='pack'||R.mode==='bank')&&tot!==5?' disabled':''}>${R.mode==='gabe'?'Send invite':'Build my team'}</button></div>`;
    { const sc=$('#scr-match .mu.pv'); if(sc) sc.scrollTop=y0; if(window.scrollY!==wy0) window.scrollTo(0,wy0); }
    $('#pv-back').onclick=()=>pvpHub();
    document.querySelectorAll('.pv-o').forEach(b=>b.onclick=()=>{ const o=opps.find(x=>x.tid===b.dataset.o); if(o&&o.busy) return toastS('You already have a game going with '+o.name); R.opp=b.dataset.o; draw(); });
    document.querySelectorAll('.qs-seg').forEach(g=>g.querySelectorAll('button').forEach(b=>b.onclick=()=>{ R[g.dataset.k]=b.dataset.v; draw(); }));
    document.querySelectorAll('.pv-pos select').forEach(s=>s.onchange=()=>{ R.pos[+s.dataset.i]=s.value; });
    document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{ if(Object.values(R.pack).reduce((a,c)=>a+c,0)<5){ R.pack[b.dataset.p]++; draw(); } });
    document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{ if(R.pack[b.dataset.m]>0){ R.pack[b.dataset.m]--; draw(); } });
    $('#pv-go').onclick=async()=>{ try{ const bx=await pvpBoxGet(pvpTid()); if(pvpOpenWith(bx,R.opp)) return toastS('You already have a game going with '+(opps.find(x=>x.tid===R.opp)||{}).name); }catch(e){}
      const rules={qlen:+R.qlen||420,mode:R.mode,pos:R.pos.slice(0,5).concat(R.dst),pack:{...R.pack},dst:R.mode==='gabe'?'legend':R.dst}, o=opps.find(x=>x.tid===R.opp);
      pvpBuild(rules,async team=>{ const g={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),v:1,created:Date.now(),status:'invited',time:R.time,wx:R.wx,rules,
          a:Object.assign(pvpMe(),{team}),b:{tid:o.tid,name:o.name,logo:o.logo,team:null},next:'a',drives:[],score:{a:0,b:0},toss:{}};
        try{ await pvpSave(g); await pvpBoxes(g); toastS('Invite sent to '+o.name); }catch(e){ toastS('Couldn’t send the invite'); } pvpHub(); }); }; };
  draw(); }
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
function pvpBuild(rules,done,back){ QUICK=false; SETUP=null;
  if(rules.mode==='gabe'){ PVP_BUILD=null; PVP_FORCE=null; PVP_BANK=null; const five=gabeFive(), d=gabeD(); DR.i=6; DR.got=[...five,d];
    return done({five:five.map(slim),dst:{id:d.id,n:d.n,pos:'D/ST',season:d.season,r:d.r,a:d.a}}); } PVP_BUILD={rules,done,back}; DR.i=0; DR.got=[];
  if(rules.mode==='pack'){ const tz=[]; Object.entries(rules.pack).forEach(([t,n])=>{ for(let i=0;i<n;i++) tz.push(t); }); PVP_FORCE=[null,null,null,null,null,rules.dst&&rules.dst!=='any'?rules.dst:null]; return seasonPack(tz.sort(()=>Math.random()-.5)); }
  if(rules.mode==='bank'){ const tz=[]; ['legend','gold','silver','bronze'].forEach(t=>{ for(let i=0;i<((rules.pack||{})[t]||0);i++) tz.push({t,at:-1}); });
    PVP_BANK={packs:tz}; PVP_FORCE=[null,null,null,null,null,rules.dst&&rules.dst!=='any'?rules.dst:null]; screen('draft'); return stageSpin(); }
  const dz=rules.dst||rules.pos[5]||'any'; PVP_FORCE=(rules.mode==='pos'?rules.pos.slice(0,5):[0,0,0,0,0].map(()=>'any')).concat(dz).map(t=>t==='any'?null:t); screen('draft'); stageSpin(); }
function pvpBuilt(){ const b=PVP_BUILD; PVP_BUILD=null; PVP_FORCE=null; PVP_BANK=null; const got=DR.got.slice(0,6);
  b.done({five:got.slice(0,5).map(slim),dst:got[5]&&{id:got[5].id,n:got[5].n,pos:'D/ST',season:got[5].season,r:got[5].r,a:got[5].a}}); }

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
async function pvpAccept(id){ let g; try{ g=await pvpLoad(id); }catch(e){ return toastS('Couldn’t load the game'); } if(!g||g.status!=='invited') return pvpHub();
  let crossed=null; try{ const bx=await pvpBoxGet(pvpTid()), o=pvpOpenWith(bx,g.a.tid,id); if(o&&o.st==='active') return toastS('Finish your game with '+g.a.name+' first'); if(o) crossed=o.id; }catch(e){}
  screen('match'); $('#scr-match').innerHTML=`<div class="mu pv"><div class="pv-top"><button class="btn" id="pv-back">Back</button><b>Invite</b><span></span></div>
    <div class="pv-g"><span class="pv-c">${crest(g.a)}</span><span class="pv-t"><b>${esc(g.a.name)}</b><small>Wants a game</small></span><span></span></div>
    <span class="qs-l">Their terms</span>${pvpTermsHTML(g)}
    <div class="pv-acts"><button class="btn" id="pv-dec">Decline</button><button class="btn w" id="pv-acc">Accept · build my team</button></div></div>`;
  $('#pv-back').onclick=()=>pvpHub(); $('#pv-dec').onclick=()=>pvpDecline(id);
  $('#pv-acc').onclick=()=>pvpBuild(g.rules,async team=>{ try{ const f=await pvpLoad(id); f.b=Object.assign(f.b,{team,name:ME.name,logo:ME.logo||f.b.logo}); f.status='active'; f.next='a'; await pvpSave(f); await pvpBoxes(f); toastS(f.toss?'Game on: they call the toss':'Game on: their ball first');
      if(crossed){ try{ const c=await pvpLoad(crossed); if(c&&c.status==='invited'){ c.status='declined'; await pvpSave(c); await pvpBoxes(c,{turn:''}); } }catch(e){} } }catch(e){ toastS('Couldn’t accept'); } pvpHub(); }); }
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
  const draw=(head,body,acts,face)=>{ $('#scr-match').innerHTML=`<div class="mu pv"><div class="pv-top"><button class="btn" id="pv-back">Back</button><b>Coin toss</b><span></span></div>
    <div class="pv-toss"><div class="pv-tz-cr"><span class="pv-c">${crest(g.a)}</span><small>vs</small><span class="pv-c">${crest(g.b)}</span></div>
      <div class="pv-tz-air"><div class="pv-coin" style="transform:rotateX(${face==='tails'?180:0}deg)"><i class="h">H</i><i class="t">T</i></div></div><span class="pv-tz-sh"></span>
      <b class="pv-tz-h">${head}</b><p class="pv-tz-p">${body}</p><div class="pv-tz-a">${acts||''}</div></div></div>`;
    $('#pv-back').onclick=()=>pvpHub(); };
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
  const pickActs=`<button class="btn w" data-pk="recv">Receive</button><button class="btn" data-pk="defer">Defer</button>`;
  const pickWire=()=>document.querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>{ document.querySelectorAll('[data-pk]').forEach(x=>x.disabled=true); choose(b.dataset.pk); });
  const pickBody='Receive and you have the ball first. Defer and you get it to start the second half.';
  const callBy=role==='a'?'You':'They';
  const resLine=t=>(t.win===role?'You':'They')+' won the toss';
  /* nobody has called it */
  if(!T.call){
    const why=T.by==='seed'?'the higher seed':T.by==='home'?'the home team':null;
    if(role!=='a') return draw('Waiting on the toss',why?`They’re ${why}, so they call it.`:`${oN} sent the invite, so they call it.`,'<button class="btn" id="pv-tz-bk">Back to games</button>'),$('#pv-tz-bk').onclick=()=>pvpHub();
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
      else { pvpTossSaw(g.id,1); draw('They won the toss','It’s '+PVP_HT[res].toLowerCase()+'. '+oN+' will choose to receive or defer.','<button class="btn" id="pv-tz-bk">Back to games</button>',res); $('#pv-tz-bk').onclick=()=>pvpHub(); } });
    return; }
  /* called, not yet chosen */
  if(!T.pick){
    const wait=()=>{ draw('They won the toss','It’s '+PVP_HT[T.res].toLowerCase()+'. '+oN+' will choose to receive or defer.','<button class="btn" id="pv-tz-bk">Back to games</button>',T.res); $('#pv-tz-bk').onclick=()=>pvpHub(); };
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
async function pvpOpen(id){ let g; try{ g=await pvpLoad(id); }catch(e){ return toastS('Couldn’t load the game'); } if(!g||!g.a.team||!g.b.team) return pvpLeave(g);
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
  const [mine,theirs]=await Promise.all([logoColors(meT),logoColors(CPU)]), home=role==='a';
  const [hk,ak]=dressTeams(home?mine:theirs,home?theirs:mine,home?me.tid:op.tid,home?op.tid:me.tid); setKits(home?hk:ak,home?ak:hk);
  screen('game'); MATCH.start({qlen:(g.rules&&g.rules.qlen)||420,team:CPU,dst:CPU.dst,off:offR(CPU),home,label:g.tour?'Tournament':'Head to head',mustWin:false,lineup:DR.got.slice(0,5),time:g.time,rain:g.wx==='rain',snow:g.wx==='snow',pvp:{id:g.id,role,doc:g}}); }
