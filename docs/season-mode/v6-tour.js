/* ═══ TOURNAMENTS (user 12-01) ═══
   One tournament at a time for the whole league, in its place on the menu where the quick game was.

   WHO DOES WHAT. Only the BFT can start one (and, while teams are joining or the bracket is being set, cancel it). The
   BFT picks the size (4, 5, 6, 7, 8, 10 or 12), open or invite-only joining (the BFT picks the teams), the seeding (a group
   stage at every size, random, or the BFT's own order) and how every team is built, as in head to head. Nobody else
   sees any of that: they see "No tournament in progress", or "View tournament".

   EVERY GAME is head to head under the hood (live/pvp_<id>): 15-minute quarters, Legend defenses only, the time of day
   and the weather rolled for each game. So "your move", the homepage cards, film and resume all work as they do there.
   A game not finished two days after it's made is a forfeit for the side whose move it is, unless the tournament has no
   time limit (T.nolimit, 12-25).

   A TEAM is built once, on joining, by the tournament's rules, and plays every game of it. It has nothing to do with
   the manager's season.

   THE STORE: one document, live/<ns>tour_cur: the settings, the teams, every game (who, when, the result and both box
   scores), and a short history of past tournaments (their champions, for the trophy case). It's read once when the menu
   opens and again when the tournament is opened; every change is a fresh read and a guarded write, so two phones
   finishing games at once can't wipe each other out.

   SEEDING. Random and manual set seeds 1 to N. A group stage deals the teams at random into groups (one of four for 4,
   one of five for 5, two of three for 6, one of seven for 7, two of four for 8, two of five for 10, four of three for 12) where everyone plays everyone; the group finish sets the seeds: group
   winners first, then runners-up, and so on (within a place: record, point differential, points scored, coin flip).
   The top places get the byes. BYES (user 12-07): 5 gives seeds 1, 2 and 3 a bye and 4 plays 5 first; 7 gives only
   the 1 seed a bye. 5 and 7 are ONE pool (user 12-07): everyone plays everyone, and the pool's finish is the seeds. Ties inside a group: head to head, point differential, points scored, coin flip. A
   forfeit counts as a win and a loss, never as points. Groupmates are kept apart in the first game each team plays.

   AUTO (user 12-06): the BFT can pick Auto instead of a size. It's open to everyone, up to 12, and doesn't start itself:
   the BFT starts it, and only with a number a bracket is made for (4 to 8, 10 or 12). Starting sets the size to the teams
   in, and it goes on as one of that size. */
const TOUR_QLEN=900, TOUR_DUE=2*864e5;
/* (12-25, user: "we need to remove the 10h expiry that is on the games") a tournament with nolimit set has no time limit: no game of it is ever forfeited for being late, and no time left is shown. Its games
   carry a date a year off, so a phone still on an older version leaves them alone too */
const tFree=T=>!!(T&&T.nolimit), tDueAt=(T,now)=>now+(tFree(T)?365*864e5:TOUR_DUE);
/* the champion's GFL Bucks (user 12-03): set by the BFT at setup, whole bucks, 0 to 10,000 */
const tPrize=v=>Math.max(0,Math.min(10000,Math.round(Number(v)||0)));
const tPrizeTxt=T=>'$'+tPrize(T&&T.prize).toLocaleString();
const T_POS={4:[1,4,2,3],8:[1,8,4,5,3,6,2,7],16:[1,16,8,9,4,13,5,12,2,15,7,10,3,14,6,11]};
const tGroupsFor=n=>({4:1,5:1,6:2,7:1,8:2,10:2,12:4})[n]||0;   /* 4: one group of four; 8: two of four (user 12-01: group play at every size) */
const tByesFor=n=>({5:3,6:1,7:1,10:3,12:1})[n]||0;   /* byes per group */
const tBracketP=n=>n<=4?4:n<=8?8:16;
/* ELIMINATED (user 12-22: "a setting for number of elimnated teams", chosen at setup, Auto included): T.cut teams go
   out when the group stage ends, the bottom of the seeds it makes, and the rest make the bracket. Group seeding only,
   and at least four always make it, so an Auto one that starts small cuts fewer. 0 or missing is the old way. */
const T_CUT_MAX=4, tCutN=(T,n)=>T&&T.seed==='group'&&tGroupsFor(n)?Math.max(0,Math.min(Math.round(Number(T.cut)||0),T_CUT_MAX,n-4)):0;
function tKoSeeds(T){ const n=T.groups.reduce((a,g)=>a+g.length,0), B=n-tCutN(T,n), all=tGroupSeeds(T,B); return {seeds:all.slice(0,B),out:all.slice(B)}; }
const T_SIZES=[4,5,6,7,8,10,12], tSizeOk=n=>T_SIZES.includes(n), T_AUTO_MAX=12, T_SIZES_TXT='4 to 8, 10 or 12';
const tAutoJoin=T=>!!(T&&T.auto&&T.status==='join');   /* an Auto one still taking teams: no size yet */
const tSizeTxt=T=>tAutoJoin(T)?'Auto':T.size+' teams';
function tHash(s){ let h=2166136261; for(const c of String(s)){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return (h>>>0)/4294967296; }
const tCoin=(T,tid)=>tHash(T.id+':'+tid);
function tShuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function tPerms(a){ if(a.length<2) return [a.slice()]; const out=[]; a.forEach((x,i)=>tPerms(a.slice(0,i).concat(a.slice(i+1))).forEach(p=>out.push([x,...p]))); return out; }
const tPct=r=>r.w+r.l?r.w/(r.w+r.l):0;

/* ═══ A GROUP'S TABLE ═══ */
function tGroupRows(T,gi){ const R={}; T.groups[gi].forEach(t=>R[t]={tid:t,w:0,l:0,pf:0,pa:0,g:0});
  const G=T.games.filter(x=>x.grp===gi&&x.res);
  G.forEach(x=>{ const r=x.res, lo=r.w===x.a?x.b:x.a; R[x.a].g++; R[x.b].g++; R[r.w].w++; R[lo].l++;
    if(!r.ff){ R[x.a].pf+=r.a; R[x.a].pa+=r.b; R[x.b].pf+=r.b; R[x.b].pa+=r.a; } });
  const rows=Object.values(R), key=r=>[tPct(r),r.w,-r.l], same=(a,b)=>{ const x=key(a), y=key(b); return x.every((v,i)=>v===y[i]); };
  rows.sort((a,b)=>tPct(b)-tPct(a)||b.w-a.w||a.l-b.l);
  const out=[]; for(let i=0;i<rows.length;){ let j=i+1; while(j<rows.length&&same(rows[i],rows[j])) j++; const run=rows.slice(i,j);
    if(run.length>1){ const S=new Set(run.map(r=>r.tid)), hw={}; G.forEach(x=>{ if(S.has(x.a)&&S.has(x.b)) hw[x.res.w]=(hw[x.res.w]||0)+1; });
      run.sort((a,b)=>(hw[b.tid]||0)-(hw[a.tid]||0)||(b.pf-b.pa)-(a.pf-a.pa)||b.pf-a.pf||tCoin(T,b.tid)-tCoin(T,a.tid)); }
    out.push(...run); i=j; }
  return out; }
/* the matchups the bracket knows from the seeds alone: first-round games, and two bye teams that meet next */
function tKnownPairs(N){ const P=tBracketP(N), pos=T_POS[P], m=[], out=[]; for(let i=0;i<P;i+=2) m.push([pos[i],pos[i+1]]);
  m.forEach(([a,b])=>{ if(a<=N&&b<=N) out.push([a,b]); });
  for(let i=0;i<m.length;i+=2){ const x=m[i], y=m[i+1]; if((x[0]>N||x[1]>N)&&(y[0]>N||y[1]>N)) out.push([Math.min(...x.filter(s=>s<=N)),Math.min(...y.filter(s=>s<=N))]); }
  return out; }
/* the seeds a finished group stage makes */
function tGroupSeeds(T,B){ const tabs=T.groups.map((_,gi)=>tGroupRows(T,gi)), per=Math.max(...T.groups.map(g=>g.length)), tiers=[], grp={};
  T.groups.forEach((g,gi)=>g.forEach(t=>grp[t]=gi));
  for(let p=0;p<per;p++) tiers.push(tabs.map(t=>t[p]).filter(Boolean).sort((a,b)=>tPct(b)-tPct(a)||(b.pf-b.pa)-(a.pf-a.pa)||b.pf-a.pf||tCoin(T,b.tid)-tCoin(T,a.tid)));
  let seeds=tiers.flat().map(r=>r.tid); B=B||seeds.length; const pairs=tKnownPairs(B), lines=[tBracketP(B)-B,B];
  /* keeping groupmates apart never moves a team across the bye line or the cut: those go by the standings alone */
  const fair=(perm,idx)=>perm.every((from,i)=>lines.every(l=>(from<l)===(idx[i]<l)));
  let start=0; tiers.forEach((tier,ti)=>{ const n=tier.length, idx=Array.from({length:n},(_,i)=>start+i), top=start+n;
    if(ti>0){ let best=null; tPerms(idx).forEach(perm=>{ if(!fair(perm,idx)) return; const s=seeds.slice(); perm.forEach((from,i)=>s[idx[i]]=seeds[from]);
        const bad=pairs.filter(([x,y])=>x<=top&&y<=top&&grp[s[x-1]]===grp[s[y-1]]).length, mv=perm.filter((f,i)=>f!==idx[i]).length;
        if(!best||bad<best.bad||(bad===best.bad&&mv<best.mv)) best={bad,mv,s}; }); seeds=best.s; }
    start=top; });
  return seeds; }

/* ═══ THE BRACKET ═══ worked out from the seeds and the results, never stored */
function tTree(T){ const N=T.seeds.length, P=tBracketP(N), pos=T_POS[P], sd=s=>s<=N?T.seeds[s-1]:null, GK={}; T.games.forEach(g=>GK[g.k]=g);
  const R=[]; let cur=[]; for(let i=0;i<P;i+=2) cur.push({a:sd(pos[i]),b:sd(pos[i+1])});
  for(let r=0;;r++){ cur.forEach((m,i)=>{ m.k='k'+r+'-'+i; m.r=r; m.bye=r===0&&(m.a==null||m.b==null); m.game=GK[m.k]||null;
      m.w=m.bye?(m.a!=null?m.a:m.b):(m.game&&m.game.res?m.game.res.w:null); });
    R.push(cur); if(cur.length===1) break; const nx=[]; for(let i=0;i<cur.length;i+=2) nx.push({a:cur[i].w,b:cur[i+1].w}); cur=nx; }
  return R; }
function tRoundName(R,r){ const n=R[r].length*2; if(r===0&&R[0].some(m=>m.bye)) return 'First round'; return n===2?'Final':n===4?'Semifinals':n===8?'Quarterfinals':'Round of '+n; }
function tGameLabel(T,G){ if(G.grp!=null) return 'Group '+'ABCD'[G.grp]; try{ return tRoundName(tTree(T),G.r); }catch(e){ return 'Tournament'; } }
/* a game: the higher seed is the home team (side a) and calls the coin toss (12-10; before, it had the ball first). A group game
   has no seeds yet, so its home team is picked at random; the time and the weather are rolled for every game */
function tMkG(T,k,a,b,x,now){ const tm=['day','dusk','night'][Math.floor(Math.random()*3)], q=Math.random(), wx=q<.6?'clear':q<.85?'rain':'snow';
  return Object.assign({k,id:'tr'+T.id+k.replace('-','x'),a,b,time:tm,wx,at:now,due:tDueAt(T,now)},x||{}); }
/* the bracket fills: start it once the last team is in */
function tBegin(T,now){ const ids=T.order.slice(0,T.size), made=[];
  if(T.seed==='group'&&tGroupsFor(T.size)){ const ng=tGroupsFor(T.size), sh=tShuffle(ids); T.groups=Array.from({length:ng},()=>[]); sh.forEach((t,i)=>T.groups[i%ng].push(t)); T.status='groups';
    T.groups.forEach((g,gi)=>{ let n=0; for(let i=0;i<g.length;i++) for(let j=i+1;j<g.length;j++){ const fl=Math.random()<.5, G=tMkG(T,'g'+gi+'-'+(n++),fl?g[i]:g[j],fl?g[j]:g[i],{grp:gi},now); T.games.push(G); made.push(G); } });
    return made; }
  if(T.seed==='manual'){ T.status='seeding'; T.seeds=ids.slice(); return made; }
  T.seeds=tShuffle(ids); T.status='ko'; return tAdvance(T,now); }
/* after a result: the group stage ends when its last game does; any match with both teams known gets its game; the
   final's winner is the champion */
function tAdvance(T,now){ const made=[];
  if(T.status==='groups'){ if(!T.games.filter(g=>g.grp!=null).every(g=>g.res)) return made; const K=tKoSeeds(T); T.seeds=K.seeds; if(K.out.length) T.out=K.out; T.status='ko'; }
  if(T.status!=='ko') return made;
  const sn=t=>T.seeds.indexOf(t);
  tTree(T).forEach(rd=>rd.forEach(m=>{ if(!m.bye&&m.a!=null&&m.b!=null&&!m.game){ const hi=sn(m.a)<sn(m.b), G=tMkG(T,m.k,hi?m.a:m.b,hi?m.b:m.a,{r:m.r},now); T.games.push(G); made.push(G); } }));
  const R=tTree(T), f=R[R.length-1][0]; if(f.w!=null){ T.status='done'; T.champ=f.w; T.done=now; }
  return made; }
/* one result into the tournament; false if it was already in */
function tApply(T,k,res){ const G=(T.games||[]).find(x=>x.k===k); if(!G||G.res) return false; const r=Object.assign({},res);
  r.w=r.ff?(r.ff==='a'?G.b:G.a):r.b>r.a?G.b:G.a; G.res=r; return true; }
/* a finished head-to-head game as a result: the score and both box scores (each side's lines from its last drive) */
const T_PK=['att','comp','py','ptd','int','sk','car','ry','rushtd','tgt','rec','recy','rtd','long','fum'];
function tResOf(g,ff){ if(!g) return {a:0,b:0,ff:ff||'a',box:{a:null,b:null},at:Date.now()};
  const D=g.drives||[], L=D[D.length-1], sc=(L&&L.after&&L.after.score)||g.score||{a:0,b:0};
  /* each slot is the starter's own line (user 12-07). A drive that carries sub (the lines of men who left the game) is read
     by man: a starter who went out gets his stints from it, not the backup's line in his slot. An older drive has no sub,
     and its slot is read as it was. */
  const box=role=>{ for(let i=D.length-1;i>=0;i--){ const d=D[i]; if(d.by!==role||!d.ps) continue;
      const five=(g[role]&&g[role].team&&g[role].team.five)||[], out=(d.after&&d.after.out&&d.after.out[role])||[];
      return d.ps.map((s,j)=>{ const p=five[j], gone=!!(p&&d.sub&&out.includes(p.id+'-'+p.season)), mine=p&&d.sub?d.sub.filter(x=>x.id===p.id&&x.season===p.season).map(x=>x.s):[];
        const L=(gone?[]:[s]).concat(mine); return T_PK.map(k=>k==='long'?Math.max(0,...L.map(l=>(l&&l[k])||0)):L.reduce((a,l)=>a+((l&&l[k])||0),0)); }); }
    return null; };
  const take=role=>{ for(let i=D.length-1;i>=0;i--){ const d=D[i]; if(d.by!==role||!d.ps) continue; if(!d.sub) return null;
      const L=d.ps.concat(d.sub.map(x=>x.s)), n=k=>L.reduce((a,l)=>a+((l&&l[k])||0),0); return {sk:n('sk'),int:n('int'),fum:n('fum')}; } return null; };
  const ta=take('a'), tb=take('b');
  return Object.assign({a:sc.a||0,b:sc.b||0,ot:!!(L&&L.after&&L.after.ot),ff:ff||null,box:{a:box('a'),b:box('b')},at:Date.now()},ta||tb?{take:{a:ta,b:tb}}:{}); }
function tRecord(T,tid){ let w=0,l=0; (T.games||[]).forEach(g=>{ if(!g.res||(g.a!==tid&&g.b!==tid)) return; if(g.res.w===tid) w++; else l++; }); return w+'–'+l; }
/* a finished tournament, short: what the history and the trophy case keep */
function tSummary(T){ if(!T||T.status!=='done') return null; const R=tTree(T), f=R[R.length-1][0], G=f.game, w=T.champ, lo=f.a===w?f.b:f.a, tm=T.teams[w]||{}, ot=T.teams[lo]||{};
  const ws=G&&G.res?(G.a===w?[G.res.a,G.res.b]:[G.res.b,G.res.a]):null;
  return {id:T.id,size:T.size,done:T.done,champ:{tid:w,name:tm.name,logo:tm.logo||null},opp:{tid:lo,name:ot.name,logo:ot.logo||null},
    final:ws?{m:ws[0],t:ws[1],ff:!!G.res.ff}:null,rec:tRecord(T,w),five:((tm.team&&tm.team.five)||[]).map(p=>({id:p.id,n:p.n,pos:p.pos,season:p.season,r:p.r})),pl:tPlaces(T,R),prize:tPrize(T.prize),mvp:tMvpRec(T)}; }
/* how far each team got: Champion, Runner-up, or the round it went out in; with its record and name then */
function tPlaces(T,R){ R=R||tTree(T); const out={}, set=(t,p)=>{ if(t==null) return; const x=T.teams[t]||{}; out[t]={p,rec:tRecord(T,t),name:x.name||'',logo:x.logo||null}; };
  R.forEach((rd,r)=>rd.forEach(m=>{ if(m.bye||m.w==null) return; const lo=m.w===m.a?m.b:m.a; set(lo,r===R.length-1?'Runner-up':tRoundName(R,r)); }));
  (T.out||[]).forEach(t=>set(t,'Group stage'));
  if(T.champ!=null) set(T.champ,'Champion'); return out; }
/* the stats: every player's lines added up, and every team's defense from what the other side's offense did */
function tLeaders(T){ const P={}, D={};
  (T.games||[]).forEach(g=>{ const r=g.res; if(!r||!r.box) return;
    ['a','b'].forEach(side=>{ const tid=g[side], B=r.box[side], O=r.box[side==='a'?'b':'a'], tm=T.teams[tid]; if(!tm) return;
      const d=D[tid]||(D[tid]={tid,name:tm.name,logo:tm.logo||null,dst:tm.team&&tm.team.dst,g:0,sk:0,int:0,fum:0,pa:0,pg:0});
      /* what the defense took: the other side's every man, backups included (r.take), or on an older result its box plus
         any starter's line rebuilt for it */
      const tk=r.take&&r.take[side==='a'?'b':'a'], OH=Object.values((g.hurt&&g.hurt[side==='a'?'b':'a'])||{});
      d.g++; if(tk){ d.sk+=tk.sk||0; d.int+=tk.int||0; d.fum+=tk.fum||0; } else (O||[]).concat(OH).forEach(a=>{ d.sk+=a[5]||0; d.int+=a[4]||0; d.fum+=a[14]||0; }); if(!r.ff){ d.pa+=side==='a'?r.b:r.a; d.pg++; }
      const H=(g.hurt&&g.hurt[side])||{};   /* a starter's line rebuilt from the films where the game lost it (12-07: games before the fix) */
      (B||[]).forEach((a,i)=>{ const p=tm.team&&tm.team.five&&tm.team.five[i]; if(!p) return; const key=tid+':'+i; if(H[i]) a=H[i];
        const s=P[key]||(P[key]=Object.assign({key,tid,id:p.id,n:p.n,pos:p.pos,season:p.season,r:p.r,g:0},Object.fromEntries(T_PK.map(k=>[k,0]))));
        s.g++; T_PK.forEach((k,j)=>{ if(k==='long') s.long=Math.max(s.long,a[j]||0); else s[k]+=a[j]||0; }); }); }); });
  return {P:Object.values(P),D:Object.values(D)}; }
/* THE TOURNAMENT MVP (user 12-10): the Season MVP's fantasy points (shScore) over every tournament game, any team's five.
   While it's on, the Leaders tab leads with the race; when it's done, the champion's page names him. */
const tPts=s=>typeof shScore==='function'?shScore(s):(s.py||0)/25+(s.ptd||0)*4-(s.int||0)*2+(s.ry||0)/10+(s.rushtd||0)*6+(s.recy||0)/10+(s.rtd||0)*6+(s.rec||0)*.5-(s.fum||0)*2;
function tMvp(T){ return tLeaders(T).P.filter(p=>p.g>0).map(p=>Object.assign({pts:tPts(p)},p)).filter(p=>p.pts>0).sort((a,b)=>b.pts-a.pts); }
/* what the history keeps of him (12-10): enough for Seasons History with no read of the games */
function tMvpRec(T){ const m=tMvp(T)[0]; if(!m) return null; const tm=T.teams[m.tid]||{};
  return {id:m.id,n:m.n,pos:m.pos,season:m.season,r:m.r,tid:m.tid,team:tm.name||'',logo:tm.logo||null,pts:Math.round(m.pts*10)/10,g:m.g,line:typeof shLines==='function'?shLines(m,m)[0]:''}; }
/* (12-10 restyle) the photo with his team's badge on the corner, his name and position, then the numbers in a row of cells;
   while it's on, 2nd and 3rd as two short rows under it */
function tMvpHTML(T){ const L=tMvp(T), m=L[0]; if(!m) return ''; const done=T.status==='done', tm=T.teams[m.tid]||{name:'?'}, f1=v=>v.toFixed(1), n0=v=>(v||0).toLocaleString(), me=pvpTid();
  const S=m.pos==='QB'?[[m.py,'Pass yds'],[m.ptd,'Pass TD']]:m.pos==='RB'?[[m.ry,'Rush yds'],[m.rushtd,'Rush TD']]:[[m.recy,'Rec yds'],[m.rtd,'Rec TD']];
  const cells=[[f1(m.pts),'Points'],...S.map(([v,l])=>[n0(v),l]),[m.g,m.g===1?'Game':'Games']];
  return `<div class="tmv${done?' gold':''}${m.tid===me?' me':''}" style="--p:${done?'#F0CE26':tColOf(m.tid)||'#5b6270'}">
    <div class="tmv-h"><span class="tmv-ph"><img src="${SHOT(m.id)}" alt=""><span class="tmv-bd">${crest(tm)}</span></span>
      <div class="tmv-tx"><span class="tag">${done?'Tournament MVP':'MVP race · leader'}</span><b>${esc(m.n)}</b><small>${esc(m.pos+' · '+tm.name)}</small></div></div>
    <div class="tmv-st">${cells.map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
    ${!done&&L.length>1?`<div class="tmv-nx">${L.slice(1,3).map((r,k)=>`<div${r.tid===me?' class="me"':''}><span class="rk">${k+2}</span><img src="${SHOT(r.id)}" alt=""><span class="tmv-nn"><b>${esc(r.n)}</b><small>${esc(r.pos+' · '+tAbOf(T,r.tid))}</small></span><em>${f1(r.pts)}</em></div>`).join('')}</div>`:''}</div>`; }

/* ═══ THE STORE ═══ */
let TOUR_BTX=null, TOUR=null, TOUR_OK=false, TOUR_AT=0, TOUR_BUSY=false, TOUR_TAB=null, TOUR_SORT={tab:'pass',k:-1}, TOUR_SEL=null, TOUR_ORDER=null;
const tourDoc=()=>PVP_NS+'tour_cur';
const tourAdmin=()=>window.ACCT==='bft';
const tourLive=T=>!!T&&T.status!=='cancelled';
const tourOn=T=>tourLive(T)&&T.status!=='done';
const tourCanJoin=T=>!!T&&T.status==='join'&&!T.teams[pvpTid()]&&T.order.length<T.size&&(T.invite==='open'||(T.invited||[]).includes(pvpTid()));
async function tourGet(){ const T=await pvpGet(tourDoc()); TOUR=T; TOUR_OK=true; TOUR_AT=Date.now(); return T; }
/* read fresh, change, write guarded; again if somebody wrote in between. fn returns the new tournament, or null for
   "nothing to do" */
async function tourWrite(fn){ for(let k=0;k<5;k++){ const T=await pvpGet(tourDoc()), N=fn(T?JSON.parse(JSON.stringify(T)):null);
    if(!N){ TOUR=T; TOUR_OK=true; return null; }
    try{ await pvpPut(tourDoc(),N,PVP_NS+'tour',!!T); TOUR=N; TOUR_OK=true; return N; }catch(e){ if(e.message!=='stale') throw e; } }
  throw new Error('busy'); }
/* a game's head-to-head document, made only if it isn't there yet; both managers' lists get it */
function tPvpDoc(T,G){ const side=t=>{ const x=T.teams[t]; return {tid:x.tid,name:x.name,logo:x.logo||null,team:x.team}; };
  return {id:G.id,v:1,created:Date.now(),status:'active',time:G.time,wx:G.wx,rules:T.rules,a:side(G.a),b:side(G.b),next:'a',drives:[],score:{a:0,b:0},tour:{id:T.id,k:G.k,lab:tGameLabel(T,G)},toss:{by:G.grp!=null?'home':'seed'}}; }
async function tMake(T,G){ const g=tPvpDoc(T,G);
  const r=await fetch(pvpUrl(PVP_NS+'_'+g.id)+'&currentDocument.exists=false',{method:'PATCH',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({fields:{kind:{stringValue:PVP_NS},j:{stringValue:JSON.stringify(g)},at:{stringValue:String(Date.now())}}})});
  if(r.ok){ try{ await pvpBoxes(g); }catch(e){} return true; } if(r.status===400||r.status===409||r.status===412) return false; throw new Error('write '+r.status); }
async function tMakeAll(T,list){ for(const G of list){ try{ await tMake(T,G); }catch(e){} } }
/* a game just ended (on either phone): its result goes in, and whatever it unlocks is made */
async function tourReportGame(g){ if(!g||!g.tour) return; const res=tResOf(g,g.ff||null);   /* a forfeit (12-04) */ let made=[];
  const N=await tourWrite(T=>{ made=[]; if(!T||T.id!==g.tour.id||!tApply(T,g.tour.k,res)) return null; made=tAdvance(T,Date.now()); return T; });
  if(N&&made.length) await tMakeAll(N,made); if(N&&N.status==='done') await tourNotify(N); }
/* past the deadline: a game that ended but never reported goes in as it ended; one still going is a forfeit for the
   side whose move it is (and its head-to-head game is closed). Any phone that loads the tournament does this. */
async function tourSweep(){ const T=TOUR; if(!tourOn(T)||!T.games) return;
  /* no time limit: only a game of mine that is over but never got into the bracket goes in, as it ended */
  if(tFree(T)){ for(const G of T.games){ if(G.res||!(PVP_BOX&&(PVP_BOX.games||[]).some(x=>x.id===G.id&&x.st==='done'))) continue; try{ const g=await pvpLoad(G.id); if(g&&g.status==='done') await tourReportGame(g); }catch(e){} }
    /* a round made by a phone still on an older version came with two days on it: put right, so no such phone calls it late */
    const now=Date.now(), short=g=>!g.res&&g.due<now+90*864e5; if((TOUR.games||[]).some(short)) await tourWrite(F=>{ if(!F||F.id!==T.id||!tFree(F)||!(F.games||[]).some(short)) return null; F.games.forEach(g=>{ if(short(g)) g.due=tDueAt(F,now); }); return F; });
    return; }
  const now=Date.now(), late=T.games.filter(g=>!g.res&&g.due<now); if(!late.length) return;
  const res={};
  for(const G of late){ let g; try{ g=await pvpLoad(G.id); }catch(e){ continue; }
    if(g&&g.status==='done'){ res[G.k]=tResOf(g,null); continue; }
    const lose=g&&g.status==='active'?g.next:'a';
    if(g){ g.status='done'; g.ff=lose; try{ await pvpSave(g,true); }catch(e){ continue; } pvpBoxes(g,{turn:''}).catch(()=>{}); }
    res[G.k]=tResOf(g,lose); }
  if(!Object.keys(res).length) return; let made=[];
  const N=await tourWrite(F=>{ made=[]; if(!F||F.id!==T.id) return null; let ch=0; Object.entries(res).forEach(([k,r])=>{ if(tApply(F,k,r)) ch++; }); if(!ch) return null; made=tAdvance(F,Date.now()); return F; });
  if(N&&made.length) await tMakeAll(N,made); if(N&&N.status==='done') await tourNotify(N); }

/* ═══ ENDING A GAME (user 12-08) ═══ the BFT can end any game still going, after a confirm screen. It goes final at the score
   it has: the drives already in are the whole game, so every stat stops there (a drive still being played never counts),
   and the tournament moves on as if it had been played out. Level, or not kicked off, it goes to the first team on the
   card: the higher seed in the knockout rounds. The confirm reads the game fresh and the end is saved against that read, so
   a drive that lands in between brings the confirm back with the new score. */
async function tourEndAsk(k){ if(!tourAdmin()) return; const T=TOUR, G=T&&(T.games||[]).find(x=>x.k===k); if(!G||G.res) return tourView();
  let g=null; try{ g=await pvpLoad(G.id); }catch(e){ return toastS('Couldn’t load that game'); }
  if(!g) return toastS('That game hasn’t been made yet');
  if(g.status==='done'){ try{ await tourReportGame(g); }catch(e){} return tourView(); }
  const R=$('#tr-root'); if(!R) return;
  const res=tResOf(g,null), D=g.drives||[], A=D.length&&D[D.length-1].after, nm=t=>T.teams[t]||{name:'?'}, w=res.b>res.a?G.b:G.a, ko=G.grp==null, fin=ko&&tGameLabel(T,G)==='Final';
  const row=t=>`<div class="br-t${t===w?' w':' l'}"><i></i>${crest(nm(t))}<b>${esc(nm(t).name)}</b><em>${G.a===t?res.a:res.b}</em></div>`;
  const when=A?(A.q>4?'Overtime':'Q'+A.q+' '+tClock(A.clock)):'Not kicked off', then=fin?' and the title':ko?' and go through':'';
  R.innerHTML=`<div class="tr-end"><div class="sh">End <b>this game?</b></div>
    <div class="br-m tg-g"><div class="br-h"><span>${esc(tGameLabel(T,G))}</span><span class="br-st live">${esc(when)}</span></div>${row(G.a)}${row(G.b)}</div>
    <p class="gm-p">It goes final at ${res.a}–${res.b} right now. Nobody plays on, and every stat stops where it is.</p>
    <p class="gm-p">${res.a===res.b?`It’s level, so <b>${esc(nm(w).name)}</b> get the win${ko?' as the higher seed':''}${then}.`:`<b>${esc(nm(w).name)}</b> get the win${then}.`}</p>
    <button class="btn gm-ff tr-act" id="te-yes">End game</button><button class="btn tr-act" id="te-no">Keep it going</button></div>`;
  R.scrollTop=0; $('#te-no').onclick=()=>tourView();
  $('#te-yes').onclick=()=>{ const b=$('#te-yes'); b.disabled=true; b.textContent='Ending'; tourEndGo(k,g); }; }
async function tourEndGo(k,g0){ const g=JSON.parse(JSON.stringify(g0)); g.status='done'; g.end={at:Date.now()};
  try{ await pvpSave(g,true); }catch(e){ if(e.message==='stale'){ toastS('A drive just came in · here’s the new score'); return tourEndAsk(k); } toastS('Couldn’t end it'); return tourView(); }
  const F=pvpFollow(g); try{ await F.lists; }catch(e){} if(!(await F.tour)) try{ await tourGet(); }catch(e){}
  if($('#tr-root')) tourView(); }

/* ═══ THE LEAGUE HEARS ABOUT IT (user 12-01) ═══ when a tournament opens, ends or is called off, a short note goes into
   every manager's head-to-head list (live/<ns>box_<tid>, its own field "tour"). The homepage already reads that list on
   arriving, so the "Tournament started" and "Tournament champion" cards cost no read of their own. One write a manager. */
function tourNote(T){ const s=tSummary(T);
  return {id:T.id,st:T.status==='done'?'done':T.status==='cancelled'?'cancelled':'open',size:tAutoJoin(T)?null:T.size,auto:tAutoJoin(T)||undefined,invite:T.invite,at:Date.now(),
    champ:s?s.champ:null,opp:s?s.opp:null,final:s?s.final:null,prize:tPrize(T.prize)}; }
async function tourNotify(T){ if(!T) return; const note=tourNote(T), ids=new Set([pvpTid(),...pvpTeams().map(o=>String(o.tid)),...Object.keys(T.teams||{})]);
  await Promise.all([...ids].filter(Boolean).map(tid=>fetch(pvpUrl(PVP_NS+'box_'+tid)+'&updateMask.fieldPaths=tour',{method:'PATCH',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({fields:{tour:{stringValue:JSON.stringify(note)}}})}).catch(()=>{})));
  try{ if(window.parent!==window) parent.postMessage({gfl:'season-tournote',tid:pvpTid(),tour:note},location.origin); }catch(e){} }

/* the film a finished tournament kept: every live/<ns>film_tr<id>... document, found by name and deleted (12-03) */
async function tFilmSweep(id){ const pre=PVP_NS+'film_tr'+id, base='projects/'+PVP_DB.project+'/databases/(default)/documents/live/';
  const r=await fetch('https://firestore.googleapis.com/v1/projects/'+PVP_DB.project+'/databases/(default)/documents:runQuery?key='+PVP_DB.key,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({structuredQuery:{from:[{collectionId:'live'}],select:{fields:[{fieldPath:'kind'}]},where:{compositeFilter:{op:'AND',filters:[
      {fieldFilter:{field:{fieldPath:'__name__'},op:'GREATER_THAN_OR_EQUAL',value:{referenceValue:base+pre}}},
      {fieldFilter:{field:{fieldPath:'__name__'},op:'LESS_THAN',value:{referenceValue:base+pre+'~'}}}]}},limit:2000}})});
  if(!r.ok) return 0; const rows=await r.json(), ids=(rows||[]).map(x=>x.document&&x.document.name.split('/').pop()).filter(x=>x&&x.startsWith(pre));
  for(const d of ids){ try{ await fetch(pvpUrl(d),{method:'DELETE'}); }catch(e){} } return ids.length; }

/* ═══ LIVE SCORES (user 12-03) ═══ after every drive of a tournament game, its score, quarter and clock go on the game's entry
   in the tournament (G.live). Everybody already reads that record, so the groups and the bracket show every game as it goes
   at no read of their own; the hub looks again once a minute while a game is live and it is open. */
async function tourLiveScore(g){ if(!g||!g.tour||g.status==='done') return; const L=(g.drives||[])[g.drives.length-1]; if(!L||!L.after) return;
  const live={a:(g.score&&g.score.a)||0,b:(g.score&&g.score.b)||0,q:L.after.q||1,clock:L.after.clock||0,n:g.drives.length,at:Date.now()};
  await tourWrite(T=>{ if(!T||T.id!==g.tour.id) return null; const G=(T.games||[]).find(x=>x.k===g.tour.k); if(!G||G.res||(G.live&&G.live.n>=live.n)) return null; G.live=live; return T; }); }
/* a phone that loads a tournament game and finds the bracket behind it (a drive whose score never got there) puts it right:
   once per drive, and only when its own copy of the bracket is behind (user 12-03) */
const TOUR_HEALED=new Set();
function tourHeal(g){ if(!g||!g.tour||!TOUR||TOUR.id!==g.tour.id) return; const G=(TOUR.games||[]).find(x=>x.k===g.tour.k), n=(g.drives||[]).length; if(!G||G.res||!n) return;
  const done=g.status==='done'; if(!done&&G.live&&G.live.n>=n) return; const key=g.id+':'+n+(done?':done':''); if(TOUR_HEALED.has(key)) return; TOUR_HEALED.add(key);
  (done?tourReportGame(g):tourLiveScore(g)).catch(()=>{}); }
const tClock=s=>{ s=Math.max(0,Math.round(Number(s)||0)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
const tLiveTxt=L=>L?(L.q>4?'OT':'Q'+L.q)+' '+tClock(L.clock):'';
/* how much of the game is left (user 12-03): the rest of this quarter and every quarter after it; overtime has no end time */
const tGameLeft=(L,qlen)=>!L?'':L.q>4?'Overtime':tClock((4-(L.q||1))*(Number(qlen)||TOUR_QLEN)+(Number(L.clock)||0))+' left';
const tLeftTxt=G=>{ const h=Math.max(0,Math.ceil(((G&&G.due)||0)-Date.now())/36e5|0); return h>=24?Math.floor(h/24)+'d '+(h%24)+'h left':h+'h left'; };
let TOUR_POLL=null, TOUR_POLLN=0;
function tourLivePoll(T){ clearTimeout(TOUR_POLL); if(!(T&&(T.games||[]).some(g=>!g.res&&g.live))||TOUR_POLLN>=20) return;
  TOUR_POLL=setTimeout(async()=>{ TOUR_POLLN++; if(!$('#scr-hub.on')||!$('#tr-root')) return; try{ await tourGet(); }catch(e){ return; } if($('#scr-hub.on')&&$('#tr-root')&&!$('.tr-end')&&tourLive(TOUR)) tourView(); },60000); }

/* ═══ THE TROPHY CASE ═══ a tournament you won goes in with your season titles */
function tourTrophySync(){ const T=TOUR, me=pvpTid(), all=[...((T&&T.hist)||[])]; if(T&&T.status==='done'){ const s=tSummary(T); if(s) all.push(s); }
  const add=all.filter(s=>s&&s.champ&&String(s.champ.tid)===me); if(!add.length) return;
  const L=trophies(), have=new Set(L.filter(t=>t.kind==='tour').map(t=>t.tour)); let ch=0;
  add.forEach(s=>{ if(have.has(s.id)) return; ch++; L.push({kind:'tour',tour:s.id,at:s.done||Date.now(),teams:s.size,name:s.champ.name,logo:s.champ.logo,col:'#F0CE26',rec:s.rec,
    final:s.final?{m:s.final.m,t:s.final.t,ff:s.final.ff,opp:s.opp.name}:null,roster:s.five}); });
  if(ch){ L.sort((a,b)=>(b.at||b.d||0)-(a.at||a.d||0)); try{ localStorage.setItem(TROPHY_KEY,JSON.stringify(L.slice(0,60))); }catch(e){} } }
/* SEASONS HISTORY · TOURNAMENTS (user 12-10): every finished tournament, for everyone, newest first, in the wooden case:
   the champion, the final, the MVP, and your finish if you played. One read of the tournament document, none if it's here. */
async function tourHistHTML(){ if(!TOUR_OK) await tourGet();
  const T=TOUR, me=pvpTid(), all=[...((T&&T.hist)||[])]; if(T&&T.status==='done'){ const s=tSummary(T); if(s&&!all.some(h=>h.id===s.id)) all.push(s); }
  all.sort((a,b)=>(b.done||0)-(a.done||0));
  const row=s=>{ const m=s.mvp, x=s.pl&&s.pl[me], c=s.champ||{};
    return `<div class="hs-row"><div class="hs-on"><span class="hs-cr">${crest(c)}</span><canvas class="trophy"></canvas>${m?`<span class="hs-ph"><img src="${SHOT(m.id)}" alt=""><i>MVP</i><span class="hs-bd">${crest({name:m.team,logo:m.logo})}</span></span>`:'<span></span>'}</div>
      <div class="hs-plank"></div><div class="hs-plate"><span class="tag">Tournament · ${s.size} teams · ${troDay(s.done)}</span><b>${esc(c.name||'Champion')}</b>
      ${s.final?`<em>${s.final.ff?'Won the final by forfeit':'Won the final '+s.final.m+'–'+s.final.t} over ${esc((s.opp&&s.opp.name)||'')}</em>`:''}
      ${m?`<span class="hs-m">MVP · <b>${esc(m.n)}</b> · ${m.pos} · ${esc(m.team)}<br>${m.pts} pts${m.line?' · '+esc(m.line):''}</span>`:''}</div>
      ${x?`<div class="hs-you">You · ${esc(x.p)} · ${x.rec}</div>`:''}</div>`; };
  return `<div class="hs-case"><div class="hs-top"><span class="hs-name">Tournament champions</span></div><div class="hs-in">${all.length?all.map(row).join(''):'<div class="hs-none">No tournaments finished yet</div>'}</div><div class="hs-foot"></div></div>`; }

/* ═══ THE MENU TILE ═══ */
/* (12-11) until it's read, the row keeps a button's room (unseen), so the tile doesn't grow and push the home about when it arrives */
function tourTile(){ const T=TOUR_OK?tourKeep(TOUR):tourLast(); if(T===undefined) return '<button class="btn w bt-wait" tabindex="-1" aria-hidden="true">View</button>'; const live=tourLive(T), adm=tourAdmin();   /* (12-23) as this phone last saw it until the read is in: v6-menus.js */
  const canNew=adm&&(!live||T.status==='done'), both=live&&canNew;
  /* both buttons share the tile's dark side, so they take short names (user 12-10) */
  const view=live?`<button class="btn w" id="tour-view" data-tour>${both?'View':'View tournament'}</button>`:'';
  const start=canNew?`<button class="btn${live?'':' w'}" id="tour-new">${both?'Start new':'Start new tournament'}</button>`:'';
  return view||start?view+start:'<span class="bt-none">No tournament in progress</span>'; }
function tourWire(){ const box=$('#tour-acts'), map=typeof MAP!=='undefined'&&MAP.up; if(!box&&!map) return; if(map) MAP.tick(); else box.innerHTML=tourTile();
  if(!map){ const v=$('#tour-view'); if(v) v.onclick=()=>tourOpen(); const n=$('#tour-new'); if(n) n.onclick=()=>tourNew(); tourBadge(); }
  /* read on coming to the menu, at most once a minute (a tap, never a timer) */
  if(!TOUR_BUSY&&Date.now()-TOUR_AT>60e3){ TOUR_BUSY=true; tourGet().then(()=>{ tourTrophySync(); tourWire(); return tourSweep(); }).then(()=>tourWire()).catch(()=>{}).finally(()=>{ TOUR_BUSY=false; }); } }
addEventListener('message',e=>{ if(e.origin!==location.origin||!e.data||e.data.gfl!=='season-open-tour') return; if(document.querySelector('#scr-game.on')) return; PVP_BUILD=null; PVP_FORCE=null; PVP_BANK=null;   /* (12-24) a head to head team half built is let go, as pvpHub does: left open, the season's next pick was sent off as that team and its defense could be spun again */ tourOpen(); });
if(new URLSearchParams(location.search).get('tour')){ const t0=Date.now(), t=setInterval(()=>{ if(Date.now()-t0>20000) return clearInterval(t);
  if(typeof MATCH!=='undefined'&&MATCH&&document.querySelector('[id^=scr-].on')){ clearInterval(t); tourOpen(); } },150); }
/* what's waiting on you: your move in a tournament game, or a tournament you can join */
function tourBadge(){ if(typeof MAP!=='undefined'&&MAP.up) return MAP.tick(); const me=pvpTid(); let n=tourCanJoin(TOUR)?1:0; if(PVP_BOX) n+=PVP_BOX.games.filter(x=>x.tour&&x.st==='active'&&x.turn===me).length;
  document.querySelectorAll('[data-tour]').forEach(b=>{ const s=b.querySelector('.pv-n'); if(s) s.remove(); if(n) b.insertAdjacentHTML('beforeend',`<span class="pv-n">${n}</span>`); }); }

/* ═══ STARTING ONE (the BFT) ═══ */
function tourNew(){ if(!tourAdmin()) return setupScreen(); screen('match');
  const R={size:'8',invite:'open',invited:[],seed:'random',qlen:String(TOUR_QLEN),mode:'spin',pos:['any','any','any','any','any'],pack:{legend:1,gold:1,silver:1,bronze:2},dst:'legend',prize:'100',cut:'0'};
  const all=[pvpMe(),...pvpTeams()], PK=mnFive(R.pack);
  const seg=(k,opts)=>`<div class="qs-seg" data-k="${k}">${opts.map(([v,l])=>`<button type="button" class="${R[k]===v?'on':''}" data-v="${v}">${l}</button>`).join('')}</div>`;
  const draw=()=>{ const auto=R.size==='auto', n=auto?T_AUTO_MAX:+R.size; R.invited=R.invited.filter(t=>all.some(o=>o.tid===t));
    const cmax=R.seed!=='group'?0:auto?T_CUT_MAX:Math.max(0,Math.min(T_CUT_MAX,n-4)); if(+R.cut>cmax) R.cut=String(cmax);
    const inv=auto||R.invite==='open'||R.invited.length===n;
    const sc0=$('#scr-match .mu.pv'), y0=sc0?sc0.scrollTop:0;
    $('#scr-match').innerHTML=`<div class="mu pv tr-new mn-pg">${mnHead('Tournament','bracket')}
      <span class="qs-l">Participants</span>${seg('size',[['4','4'],['5','5'],['6','6'],['7','7'],['8','8'],['10','10'],['12','12'],['auto','Auto']])}
      ${auto?'':`<span class="qs-l">Invites</span>${seg('invite',[['open','Open'],['direct','Invite only']])}`}
      ${!auto&&R.invite==='direct'?`<small class="tr-cnt${inv?'':' bad'}">${R.invited.length} of ${n}</small>${mnOpps(all,o=>R.invited.includes(o.tid),'data-i')}`:''}
      <span class="qs-l">Seeding</span>${seg('seed',[['group','Group stage'],['random','Random'],['manual','Manual']])}
      ${cmax?`<span class="qs-l">Eliminated</span>${seg('cut',Array.from({length:cmax+1},(_,i)=>[String(i),String(i)]))}`:''}
      <span class="qs-l">Winnings</span>${mnPrize(R.prize)}
      <span class="qs-l">Quarter length</span>${seg('qlen',[['240','4 min'],['300','5 min'],['420','7 min'],['600','10 min'],['720','12 min'],['900','15 min']])}
      ${mnTeams(R,PK)}
      ${mnFoot('<button class="btn w" id="tr-go">Start tournament</button>')}</div>`;
    { const sc=$('#scr-match .mu.pv'); if(sc) sc.scrollTop=y0; }
    $('#pv-back').onclick=()=>setupScreen(); mnWire(R,PK,draw);
    document.querySelectorAll('.qs-seg').forEach(g=>g.querySelectorAll('button').forEach(b=>b.onclick=()=>{ R[g.dataset.k]=b.dataset.v; draw(); }));
    document.querySelectorAll('.mn-op [data-i]').forEach(b=>b.onclick=()=>{ const t=b.dataset.i, i=R.invited.indexOf(t); if(i>=0) R.invited.splice(i,1); else if(R.invited.length<+R.size) R.invited.push(t); draw(); });
    document.querySelectorAll('[data-pz]').forEach(b=>b.onclick=()=>{ R.prize=String(tPrize(+R.prize+ +b.dataset.pz)); $('#tr-prize').textContent=tPrizeTxt(R); });
    $('#tr-go').onclick=async()=>{ if(!inv){ const c=$('.tr-cnt'); c.scrollIntoView({block:'center'}); c.classList.remove('nudge'); void c.offsetWidth; c.classList.add('nudge'); return; } $('#tr-go').disabled=true; const now=Date.now(), id=now.toString(36)+Math.random().toString(36).slice(2,5);
      const dz=R.mode==='gabe'?'legend':R.dst, rules={qlen:+R.qlen||TOUR_QLEN,mode:R.mode,pos:R.pos.slice(0,5).concat(dz),pack:{...R.pack},dst:dz}; let old=null;
      try{ await tourWrite(F=>{ if(tourOn(F)) throw new Error('running'); old=F; const hist=((F&&F.hist)||[]).slice(), s=tSummary(F); if(s&&!hist.some(h=>h.id===s.id)) hist.push(s);
          return Object.assign({id,v:1,created:now,by:pvpTid(),size:n,invite:auto?'open':R.invite,invited:!auto&&R.invite==='direct'?R.invited.slice():[],seed:R.seed,rules,prize:tPrize(R.prize),status:'join',teams:{},order:[],games:[],hist:hist.slice(-30)},auto?{auto:true}:{},R.seed==='group'&&+R.cut?{cut:+R.cut}:{}); });
        if(old&&old.status==='done') pvpPut(PVP_NS+'tour_'+old.id,old,PVP_NS+'tour').catch(()=>{});
        if(old&&old.id) tFilmSweep(old.id).catch(()=>{});
        tourNotify(TOUR).catch(()=>{}); TOUR_TAB=null; return tourView(); }
      catch(e){ toastS(e.message==='running'?'A tournament is already going':'Couldn’t start it'); draw(); } }; };
  draw(); }
function tourCancel(){ ask({title:'Cancel this tournament?',img:'<canvas class="trophy"></canvas>',yes:'Cancel it',no:'Keep it',danger:true},tourCancelNow); }
async function tourCancelNow(){
  try{ const N=await tourWrite(F=>{ if(!F||!['join','seeding'].includes(F.status)) return null; F.status='cancelled'; F.cancelled=Date.now(); return F; }); if(N) await tourNotify(N); }catch(e){ toastS('Couldn’t cancel it'); } setupScreen(); }

/* ═══ JOINING ═══ a team built under the tournament's rules; the last team in starts it */
function tourJoin(){ const T=TOUR; if(!tourCanJoin(T)) return; const kb=pvbFor({kind:'t',of:T.id,o:{},rules:Object.assign({},T.rules,{tour:true})}); let kept=false;   /* (12-30) a team begun for it goes on, one that could not be sent goes out: v6-pvp.js, the end */
  const j=$('#tr-join'), go=()=>pvpBuild(Object.assign({},T.rules,{tour:true}),async team=>{ let made=[]; if(PVB_GO.has(kb.k)) return; PVB_GO.set(kb.k,{}); kb.team=team; pvbSave(kb); const own=PVP_BUILD;   /* tour: no Gabe Davis in its packs (match.js four) */
    try{ const N=await tourWrite(F=>{ made=[]; const me=pvpTid(); if(!F||F.id!==T.id||F.status!=='join') throw new Error('closed'); if(F.teams[me]) return null;
        if(F.invite==='direct'&&!(F.invited||[]).includes(me)) throw new Error('closed'); if(F.order.length>=F.size) throw new Error('full');
        F.teams[me]={tid:me,name:ME.name,logo:ME.logo||null,abbrev:pvpAbbr(me)||null,team,at:Date.now()}; F.order.push(me); if(F.order.length>=F.size&&!F.auto) made=tBegin(F,Date.now()); return F; });   /* an Auto one waits for the BFT */
      if(N&&made.length) await tMakeAll(N,made); toastS('You’re in'); }
    catch(e){ kept=e.message!=='full'&&e.message!=='closed'; toastS(e.message==='full'?'The tournament is full':e.message==='closed'?'Joining has closed':'Couldn’t join'); }
    PVB_GO.delete(kb.k); if(!kept) pvbDrop(kb); if(keepOn()&&PVP_BUILD!==own) return; PVP_BUILD=null; PVP_FORCE=null; PVP_BANK=null; if(!keepOn()||$('#scr-draft.on,#scr-hub.on #tr-root')) tourOpen(); },()=>tourOpen(),kb); return kb.team&&j?tapTaken(j,go):go(); }
/* AUTO: the BFT starts it with the teams in, if a bracket is made for that many; read fresh, so a late joiner counts */
function tourStart(){ const T=TOUR, n0=(T&&T.order||[]).length; ask({title:'Start with '+n0+' teams?',img:(T&&T.order||[]).map(k=>`<span class="ak-c sm">${crest(T.teams[k])}</span>`).join(''),yes:'Start',no:'Not yet'},()=>tourStartNow(n0)); }
async function tourStartNow(n0){ let made=[];
  try{ const N=await tourWrite(F=>{ made=[]; if(!F||!F.auto||F.status!=='join') throw new Error('closed'); const n=F.order.length;
      if(!tSizeOk(n)) throw new Error('size'); if(n!==n0) throw new Error('moved'); F.size=n; made=tBegin(F,Date.now()); return F; });
    if(N&&made.length) await tMakeAll(N,made); }
  catch(e){ toastS(e.message==='size'?'It needs '+T_SIZES_TXT+' teams':e.message==='moved'?'Someone just joined · check the count':e.message==='closed'?'It has already started':'Couldn’t start it'); }
  tourOpen(); }
async function tourLock(){ const order=(TOUR_ORDER||[]).slice(); let made=[];
  try{ const N=await tourWrite(F=>{ made=[]; if(!F||F.status!=='seeding') return null; const s=order.filter(t=>F.teams[t]); if(s.length!==F.size) return null; F.seeds=s; F.status='ko'; made=tAdvance(F,Date.now()); return F; });
    if(N&&made.length) await tMakeAll(N,made); }catch(e){ toastS('Couldn’t set the bracket'); }
  TOUR_ORDER=null; TOUR_SEL=null; tourView(); }
async function tourPlay(k){ const T=TOUR, G=T&&(T.games||[]).find(x=>x.k===k); if(!G) return; let g=null; const still=openStill('#tr-root');   /* (12-30) a slow line: only while this page is up, and only the last tap */
  try{ g=await pvpLoad(G.id); if(!g){ await tMake(T,G); } }catch(e){ return !still||still()?toastS('Couldn’t load the game'):null; } if(still&&!still()) return; pvpOpen(G.id,still); }

/* ═══ THE HUB ═══ the bracket (and the groups), your games, the leaders. Nothing else. */
const T_ICONS={groups:['............','.####..####.','.#..#..#..#.','.#..#..#..#.','.####..####.','............','............','.####..####.','.#..#..#..#.','.#..#..#..#.','.####..####.','............'],
  bracket:['............','####........','...#........','...####.....','...#..#.....','####..#.....','......######','####..#.....','...#..#.....','...####.....','...#........','####........'],
  teams:['............','..##....##..','.####..####.','.####..####.','..##....##..','............','.####..####.','######.#####','######.#####','######.#####','............','............'],
  leaders:['............','.......##...','.......##...','...##..##...','...##..##...','...##..##.##','##.##..##.##','##.##..##.##','##.##..##.##','##.##..##.##','############','............']};
const tIcon=k=>{ let r=''; T_ICONS[k].forEach((row,y)=>[...row].forEach((c,x)=>{ if(c==='#') r+=`<rect x="${x}" y="${y}" width="1" height="1"/>`; })); return `<svg viewBox="0 0 12 12" shape-rendering="crispEdges" fill="currentColor">${r}</svg>`; };
async function tourOpen(tab){ if(typeof pvpSpecEnd==='function') pvpSpecEnd(); TOUR_POLLN=0; TOUR_BTX=null; TOUR_RND=null; screen('hub'); if(!$('#tr-root')) $('#scr-hub').innerHTML='<div class="hb-body" id="tr-root"><div class="lg-empty">Loading</div></div>';
  let fresh=false; try{ await tourGet(); fresh=true; }catch(e){ if(!TOUR){ setupScreen(); return pvpFail(null,'Couldn’t load the tournament',()=>tourOpen(tab)); } }
  try{ PVP_BOX=await pvpBoxGet(pvpTid()); }catch(e){}
  tourTrophySync(); if(!tourLive(TOUR)) return setupScreen(); if(!tab) TOUR_TAB=null; tourView(tab);
  if(fresh) tourSweep().then(()=>{ if($('#tr-root')&&$('#scr-hub.on')) tourView(); }).catch(()=>{}); }   /* (12-25) never on the copy from before, when the read failed */
function tStatus(T){ if(T.status==='join') return 'Joining · '+T.order.length+(T.auto?'':' of '+T.size); if(T.status==='seeding') return 'Bracket soon'; if(T.status==='groups') return 'Group stage';
  if(T.status==='done') return (T.teams[T.champ]||{}).name||'Champion';
  const R=tTree(T); for(let r=0;r<R.length;r++) if(R[r].some(m=>!m.bye&&m.w==null)) return tRoundName(R,r); return 'Tournament'; }
function tourView(tab){ const T=TOUR; if(!tourLive(T)) return setupScreen(); screen('hub');
  const tabs=(T.groups?[['gr','Groups','groups']]:[]).concat([['br','Bracket','bracket'],['ld','Leaders','leaders'],['tm','Teams','teams']]);   /* Teams (user 12-11): every team's players on its wheel */
  if(tab) TOUR_TAB=tab; if(!TOUR_TAB||!tabs.some(t=>t[0]===TOUR_TAB)) TOUR_TAB=T.status==='groups'?'gr':'br';
  const me=pvpTid(), inIt=!!T.teams[me]&&['groups','ko','done'].includes(T.status), B0=$('#tr-root'), y0=B0?B0.scrollTop:0;
  const body=TOUR_TAB==='gr'?tGroupsHero(T)+tYoursHTML(T,true)+tGroupsHTML(T):TOUR_TAB==='ld'?tLeadersHTML(T):TOUR_TAB==='tm'?tTeamsHTML(T):(h=>{ const i=h.indexOf('<!--/hero-->'), y=tYoursHTML(T,false); return i<0?y+h:h.slice(0,i)+y+h.slice(i); })(tBracketTab(T));
  $('#scr-hub').innerHTML=`<div class="hb-top g tr-top" style="--tcol:#F0CE26"><div class="fade"><div class="dots"></div></div>
      <div class="hb-me"><div class="hv-c"><canvas class="trophy"></canvas></div><div><span class="tag">Tournament · ${tSizeTxt(T)}</span><b>${esc(tStatus(T))}</b>
        ${inIt?`<div class="hb-chips"><span class="c-rec">${tRecord(T,me)}</span></div>`:''}</div>
        <div class="hb-tl"><button class="home-btn" id="tr-menu" aria-label="Main menu">${HOME_ICON}</button></div></div></div>
    <div class="hb-body" id="tr-root">${body}</div>
    <div class="hb-tabs gnav" style="grid-template-columns:repeat(${tabs.length},1fr)">${tabs.map(([k,l,ic])=>`<button data-tt="${k}" class="${k===TOUR_TAB?'on':''}">${tIcon(ic)}<span>${l}</span></button>`).join('')}</div>`;
  paintTrophies(); if(typeof paintArt==='function') paintArt(); tColorize(T); if(TOUR_TAB==='ld') HX.fit($('#tr-root')); if(TOUR_TAB==='tm'){ wheelOn($('#tr-root')); const R=$('.tw-cr'), on=R&&R.querySelector('.on'); if(on) R.scrollLeft=on.offsetLeft-(R.clientWidth-on.offsetWidth)/2; document.querySelectorAll('[data-tw]').forEach(b=>b.onclick=()=>{ TOUR_TEAM=b.dataset.tw; tourView(); }); HX.fit($('#tr-root')); } const B1=$('#tr-root'); if(B1&&y0&&!tab) B1.scrollTop=y0;
  $('#tr-menu').onclick=()=>setupScreen();
  document.querySelectorAll('[data-tt]').forEach(b=>b.onclick=()=>{ TOUR_TAB=b.dataset.tt; tourView(TOUR_TAB); });
  document.querySelectorAll('[data-tk]').forEach(b=>b.onclick=()=>{ TOUR_SORT={tab:b.dataset.tk,k:-1}; tourView(); });
  document.querySelectorAll('[data-ts]').forEach(b=>b.onclick=()=>{ TOUR_SORT={tab:TOUR_SORT.tab,k:+b.dataset.ts}; tourView(); });
  document.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>tourPlay(b.dataset.play));
  document.querySelectorAll('[data-watch]').forEach(b=>b.onclick=()=>pvpWatch(b.dataset.watch,openStill('#tr-root')));
  document.querySelectorAll('[data-end]').forEach(b=>b.onclick=()=>tourEndAsk(b.dataset.end));
  document.querySelectorAll('[data-grp]').forEach(b=>b.onclick=()=>{ TOUR_GRP=+b.dataset.grp; tourView(); });
  { const W=$('.kt-wrap'); if(W){ if(TOUR_BTX!=null) W.scrollLeft=TOUR_BTX; else if(W.scrollWidth>W.clientWidth){ const c=W.querySelectorAll('.kt-col')[TOUR_RND||0]; if(c) W.scrollLeft=Math.max(0,c.offsetLeft-W.offsetLeft-(W.clientWidth-c.offsetWidth)/2); } W.onscroll=()=>{ TOUR_BTX=W.scrollLeft; }; } }
  document.querySelectorAll('[data-rnd]').forEach(b=>b.onclick=()=>{ TOUR_RND=+b.dataset.rnd; const mi=b.dataset.mi, fromTree=!!b.closest('.kt'); tourView();
    const el=mi!=null?$('#brm-'+TOUR_RND+'-'+mi):$('.br-rd'); if(el&&fromTree) el.scrollIntoView({block:'center',behavior:'smooth'}); if(el&&mi!=null){ el.classList.add('flash'); setTimeout(()=>el.classList.remove('flash'),900); } });
  tourLivePoll(T);
  const j=$('#tr-join'); if(j) j.onclick=()=>tourJoin();
  const c=$('#tr-cancel'); if(c) c.onclick=()=>tourCancel();
  const nw=$('#tr-new'); if(nw) nw.onclick=()=>tourNew();
  const st=$('#tr-start'); if(st) st.onclick=()=>tourStart();
  const lk=$('#tr-lock'); if(lk) lk.onclick=()=>{ lk.disabled=true; tourLock(); };
  document.querySelectorAll('[data-sd]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.sd; if(TOUR_SEL==null) TOUR_SEL=i; else { const o=TOUR_ORDER; [o[TOUR_SEL],o[i]]=[o[i],o[TOUR_SEL]]; TOUR_SEL=null; } tourView(); }); }
/* TEAMS (user 12-11): pick a team from the list at the top (every team in the tournament, yours first; since 12-24 a row of
   their crests) and see its five and its defense on the wheel, one team at a time */
let TOUR_TEAM=null;
function tTeamsHTML(T){ const me=pvpTid(), ids=(T.order||Object.keys(T.teams||{})).filter(id=>T.teams[id]), L=[...ids.filter(id=>id===me),...ids.filter(id=>id!==me)];
  if(!L.length) return '<div class="lg-empty">No teams yet</div>';
  if(TOUR_TEAM==null||!L.includes(TOUR_TEAM)) TOUR_TEAM=L[0];
  const id=TOUR_TEAM, x=T.teams[id], tm=x.team||{}, five=tm.five||[], v=five.filter(Boolean).map(p=>(cardNow(p)||{}).r||0), off=v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):'-', dr=tm.dst&&(typeof tm.dst==='number'?tm.dst:tm.dst.r);
  return `<div class="tw-one"><div class="tw-cr">${L.map(t=>`<button data-tw="${esc(t)}" class="${t===id?'on':''}" aria-label="${esc((T.teams[t]||{}).name||'')}">${crest(T.teams[t])}</button>`).join('')}</div><b class="tw-nm" data-fit="14">${esc(x.name||'')}</b>
    <span class="tw-st">${['groups','ko','done'].includes(T.status)?esc(tRecord(T,id))+' · ':''}OFF ${off} · DEF ${dr||'-'}</span>${wheelHTML(five,tm.dst)}</div>`; }
/* your games still to play: whose move, and how long before it's a forfeit */
function tYoursHTML(T,groups){ const me=pvpTid(), now=Date.now(), mine=(T.games||[]).filter(g=>!g.res&&(g.a===me||g.b===me)&&(groups?g.grp!=null:g.grp==null)); if(!mine.length) return '';
  const left=G=>{ const h=Math.max(0,Math.ceil((G.due-now)/36e5)); return h>=24?Math.floor(h/24)+'d '+(h%24)+'h left':h+'h left'; };
  return `<div class="tr-yours"><div class="sh">Your <b>games</b></div><div class="pv-list">${mine.map(G=>{ const op=T.teams[G.a===me?G.b:G.a]||{}, e=PVP_BOX&&PVP_BOX.games.find(x=>x.id===G.id), yours=!e||e.turn===me;
    return `<div class="pv-g${yours?' you':''}"><span class="pv-c">${crest(op)}</span><span class="pv-t"><b>${esc(op.name||'')}</b><small>${tGameLabel(T,G)} · ${e&&e.toss?(yours?'Coin toss · your call':'Coin toss'):yours?'Your move':'Their move'}${tFree(T)?'':' · '+left(G)}</small></span><span class="pv-a"><button class="btn${yours?' w':''}" data-play="${G.k}">${yours?'Play':'Watch'}</button></span></div>`; }).join('')}</div></div>`; }
function tTeamsList(T,seeding){ const ids=seeding?TOUR_ORDER:T.invite==='direct'?(T.invited||[]):T.order, me=pvpTid();
  const nm=t=>T.teams[t]||(seeding?null:[pvpMe(),...pvpTeams()].find(o=>o.tid===t))||{name:'Team '+t};
  return `<div class="pv-list${seeding?' tr-seed':''}">${ids.map((t,i)=>{ const x=nm(t), inn=!!T.teams[t];
    return `<${seeding?'button type="button" data-sd="'+i+'"':'div'} class="pv-g${t===me?' you':''}${seeding&&TOUR_SEL===i?' sel':''}"><span class="pv-c">${crest(x)}</span><span class="pv-t"><b>${esc(x.name)}</b>${seeding||T.invite!=='direct'?'':`<small>${inn?'In':'Invited'}</small>`}</span><span class="pv-a">${seeding?`<b class="tr-sn">${i+1}</b>`:''}</span></${seeding?'button':'div'}>`; }).join('')}</div>`; }
function tPrizeHTML(T){ return tPrize(T.prize)?`<div class="tr-prize"><span class="tag">${T.status==='done'?'Won':'Winner gets'}</span><b>${tPrizeTxt(T)}</b><em>GFL Bucks</em></div>`:''; }
function tBracketTab(T){ const adm=tourAdmin();
  if(T.status==='join'){ const n=T.order.length, fit=tSizeOk(n);
    return `${tPrizeHTML(T)}<div class="sh">Teams <b>· ${n}${T.auto?'':' of '+T.size}</b></div>${n||T.invite==='direct'?tTeamsList(T,false):'<div class="lg-empty">Nobody yet</div>'}
    ${tourCanJoin(T)?'<button class="btn w tr-act" id="tr-join">Join · build my team</button>':''}${adm&&T.auto?`<button class="btn${fit?' w':''} tr-act" id="tr-start"${fit?'':' disabled'}>${fit?'Start · '+n+' teams':'Start · needs '+T_SIZES_TXT}</button>`:''}${adm?'<button class="btn tr-act" id="tr-cancel">Cancel tournament</button>':''}`; }
  if(T.status==='seeding'){ if(!adm) return `<div class="sh">Teams <b>· ${T.size}</b></div>${tTeamsList(Object.assign({},T,{invite:'open'}),false)}`;
    if(!TOUR_ORDER||TOUR_ORDER.length!==T.size) TOUR_ORDER=(T.seeds||T.order).slice(0,T.size);
    return `<div class="sh">Seeds</div>${tTeamsList(T,true)}<button class="btn w tr-act" id="tr-lock">Lock the bracket</button><button class="btn tr-act" id="tr-cancel">Cancel tournament</button>`; }
  if(T.status==='groups'){ const P=Object.assign({},T,{seeds:tKoSeeds(T).seeds}), v=tBracketView(P,true); return tBracketHero(P,true)+'<!--/hero-->'+v.pills+v.list+'<div class="sh">Full <b>bracket</b></div>'+v.tree; }
  const champ=T.status==='done'?T.teams[T.champ]:null, s=champ?tSummary(T):null;
  return (champ?`<div class="tr-champ">${sceneImg('champ')}<canvas class="trophy big"></canvas><span class="tag">Champions</span><div class="tr-cw">${crest(champ)}<b>${esc(champ.name)}</b></div>${s&&s.final?`<em>${s.final.ff?'Won the final by forfeit':'Won the final '+s.final.m+'–'+s.final.t} over ${esc(s.opp.name)}</em>`:''}${tPrize(T.prize)?`<span class="tr-won">+${tPrizeTxt(T)} GFL Bucks</span>`:''}</div>`+tMvpHTML(T):'')
    +(champ?'':tBracketHero(T,false))+'<!--/hero-->'+(v=>`${champ?'<div class="sh">Playoff <b>bracket</b></div>':''}${v.pills}${v.list}<div class="sh">Full <b>bracket</b></div>${v.tree}`)(tBracketView(T,false))+(adm&&T.status==='done'?'<button class="btn w tr-act" id="tr-new">Start new tournament</button>':''); }
/* ═══ THE BRACKET (user 12-03: "make it look good and usable") ═══
   On a phone a bracket is two things: the games of one round, big enough to read and act on, and the shape of the whole
   thing. So: round tabs, opening on the round being played; that round's games as full-width cards (whole names, the score,
   live, final or how long is left, who the winner meets, Watch or Play); then the whole bracket drawn small underneath, with
   its lines, where tapping a game opens its round. */
let TOUR_RND=null, TOUR_RND_ID=null;
/* three letters a team in the small bracket, never two the same: the first word's first three ("The" doesn't count), else its
   first two and the next word's first, else a number on the end */
function tAbbr(T){ const W=n=>String(n||'').replace(/[^A-Za-z0-9 ]/g,'').split(' ').filter(Boolean).filter((w,i,a)=>!(i===0&&/^the$/i.test(w)&&a.length>1));
  const ids=Object.keys(T.teams||{}), out={}, used=new Set(), tries=t=>{ const w=W(T.teams[t].name), a=(w[0]||'?'); return [a.slice(0,3),a.slice(0,2)+((w[1]||a)[0]||''),a[0]+((w[1]||'')[0]||'')+((w[2]||w[1]||a)[0]||'')].map(x=>x.toUpperCase()); };
  const first={}; ids.forEach(t=>{ const c=tries(t)[0]; first[c]=(first[c]||0)+1; });
  ids.forEach(t=>{ const c=tries(t); let x=first[c[0]]>1?(c.find((y,i)=>i>0&&!used.has(y))||c[0]):c[0]; let n=2; while(used.has(x)) x=c[0].slice(0,2)+(n++); used.add(x); out[t]=x; });
  return out; }
const tShortRd=n=>({'First round':'Round 1','Quarterfinals':'Quarters','Semifinals':'Semis','Final':'Final'}[n]||n);
const tOneGame=n=>({'Quarterfinals':'Quarterfinal','Semifinals':'Semifinal','First round':'First round','Final':'Championship'}[n]||n);
function tBracketHero(T,proj){ const R=tTree(T), nR=R.length; let cur=nR-1; for(let r=0;r<nR;r++) if(R[r].some(m=>!m.bye&&m.w==null)){ cur=r; break; }
  const live=proj?(T.games||[]).filter(g=>g.grp!=null&&!g.res&&g.live).length:R[cur].filter(m=>m.game&&!m.game.res&&m.game.live).length;
  const sub=proj?'If the groups ended now':T.status==='done'?'Final':tRoundName(R,cur), lv=live?`<span class="br-live">${live} live</span>`:'';
  return `<div class="br-hero">${sceneImg('playoff')}<div class="br-hi"><b class="br-ht">${proj?'Projected':'Bracket'}</b><span class="br-hs">${esc(sub)}${lv}</span></div>${tPrize(T.prize)?`<div class="br-hp"><canvas class="trophy"></canvas><b>${tPrizeTxt(T)}</b><small>to the winner</small></div>`:''}</div>`; }
function tBracketView(T,proj){ const AB=tAbbr(T), ab=t=>((T.teams[t]||{}).abbrev)||(typeof pvpAbbr==='function'&&pvpAbbr(t))||AB[t]||ini(((T.teams[t]||{}).name)||''),   /* ESPN's abbreviation first (user 12-03) */ R=tTree(T), me=pvpTid(), nm=t=>T.teams[t]||{name:'?'}, sn=t=>T.seeds.indexOf(t)+1, nR=R.length, names=R.map((_,r)=>tRoundName(R,r));
  const num=R.map(rd=>{ let n=0; return rd.map(m=>m.bye?0:++n); }), real=r=>R[r].filter(m=>!m.bye).length;
  const label=(r,i)=>real(r)>1?tOneGame(names[r])+' '+num[r][i]:tOneGame(names[r]);
  const cur=(()=>{ for(let r=0;r<nR;r++) if(R[r].some(m=>!m.bye&&m.w==null)) return r; return nR-1; })();
  if(TOUR_RND_ID!==T.id+(proj?'p':'')){ TOUR_RND_ID=T.id+(proj?'p':''); TOUR_RND=null; } if(TOUR_RND==null||TOUR_RND<0||TOUR_RND>=nR) TOUR_RND=cur;
  const isLive=m=>!proj&&m.game&&!m.game.res&&m.game.live, liveR=r=>R[r].some(isLive), doneR=r=>R[r].every(m=>m.bye||m.w!=null);
  const st=m=>{ const G=m.game; if(proj) return {t:'Projected',c:'proj'}; if(G&&G.res) return {t:G.res.ff?'Forfeit':'Final'+(G.res.ot?' · OT':''),c:'fin'};
    if(isLive(m)) return {t:'Live · '+tLiveTxt(G.live),c:'live'}; if(G) return {t:'Not started'+(tFree(T)?'':' · '+tLeftTxt(G)),c:'up'}; return {t:'Waiting',c:'wait'}; };
  const score=(m,t)=>{ const G=m.game; if(!G||proj) return ''; if(G.res) return G.res.ff?(G.res.w===t?'W':'FF'):(G.a===t?G.res.a:G.res.b); if(G.live) return G.a===t?G.live.a:G.live.b; return ''; };
  const open=(r,i,side)=>{ const j=i*2+(side==='a'?0:1), f=r>0&&R[r-1][j]; return f&&!f.bye?'Winner of '+label(r-1,j):'To be decided'; };
  const row=(m,r,i,side)=>{ const t=m[side]; if(t==null) return `<div class="br-t tbd"><i></i><span class="ini">?</span><b>${esc(open(r,i,side))}</b><em></em></div>`;
    const res=!proj&&m.game&&m.game.res, w=res&&m.w===t, l=res&&m.w!==t;
    return `<div class="br-t${w?' w':''}${l?' l':''}${t===me?' me':''}"><i>${sn(t)}</i>${crest(nm(t))}<b>${esc(nm(t).name)}</b><em>${score(m,t)}</em></div>`; };
  const next=(r,i)=>{ if(r===nR-1) return tPrize(T.prize)?`Winner takes the title and <b>${tPrizeTxt(T)}</b>`:'Winner takes the title';
    const sib=R[r][i^1]; if(sib&&sib.w!=null) return `Winner faces <b>${esc(nm(sib.w).name)}</b>`; return sib&&!sib.bye?`Winner faces the winner of ${label(r,i^1)}`:'Winner goes through'; };
  const card=(m,r,i)=>{ const s=st(m), G=m.game, mine=m.a===me||m.b===me, done=m.w!=null&&!proj;
    /* your own game is played from Your games, not from under the scoreboard (user 12-03: a Play there on their move confused) */
    const btn=!proj&&G&&!mine&&!(G.res&&G.res.ff)?`<button type="button" class="${tWatchCls(G)}" data-watch="${G.id}">${G.res?'Watch it':'Watch'}</button>`:'';
    const end=!proj&&G&&!G.res&&tourAdmin()?tEndBtn(G):'';
    return `<div class="br-m${mine?' mine':''}${s.c==='live'?' live':''}" id="brm-${r}-${i}"><div class="br-h"><span>${label(r,i)}</span><span class="br-st ${s.c}">${s.c==='live'?'<span class="br-live">Live</span>'+esc(tLiveTxt(G.live))+'<span class="br-left">'+esc(tGameLeft(G.live,T.rules&&T.rules.qlen))+'</span>':s.t}</span></div>${row(m,r,i,'a')}${row(m,r,i,'b')}<div class="br-f"><span>${done&&r<nR-1?esc(nm(m.w).name)+' go through':next(r,i)}</span>${tBtns(btn,end)}</div></div>`; };
  const pills=`<div class="br-rd${R.length<=4?' eq':''}">${R.map((_,r)=>`<button type="button" data-rnd="${r}" class="${r===TOUR_RND?'on':''}${doneR(r)&&!proj?' done':''}">${liveR(r)?'<i class="br-dot"></i>':''}${tShortRd(names[r])}</button>`).join('')}</div>`;
  const rd=R[TOUR_RND], byes=rd.filter(m=>m.bye);
  const list=`<div class="br-list">${byes.length?`<div class="br-byes"><span class="tag">Byes</span><div>${byes.map(m=>`<span class="br-bye${m.w===me?' me':''}"><i>${sn(m.w)}</i>${crest(nm(m.w))}<b>${esc(nm(m.w).name)}</b></span>`).join('')}</div></div>`:''}${rd.map((m,i)=>m.bye?'':card(m,TOUR_RND,i)).join('')}</div>`;
  /* the whole bracket, small: equal-height slots, so every game sits level with the two that feed it, and the lines join them */
  const mini=(m,r,i)=>{ const res=!proj&&m.game&&m.game.res;
    if(m.bye) return `<button type="button" class="kt-m bye" data-rnd="${r}"><span class="kt-r${m.w===me?' me':''}"><i>${sn(m.w)}</i>${crest(nm(m.w))}<b>${esc(ab(m.w))}</b><em>Bye</em></span></button>`;
    const rr=s=>{ const t=m[s]; return t==null?'<span class="kt-r tbd"><i></i><span class="ini">?</span><b>–</b><em></em></span>':`<span class="kt-r${res&&m.w===t?' w':''}${res&&m.w!==t?' l':''}${t===me?' me':''}"><i>${sn(t)}</i>${crest(nm(t))}<b>${esc(ab(t))}</b><em>${score(m,t)}</em></span>`; };
    return `<button type="button" class="kt-m${isLive(m)?' live':''}${r===TOUR_RND?' sel':''}${m.a===me||m.b===me?' mine':''}" data-rnd="${r}" data-mi="${i}">${rr('a')}${rr('b')}</button>`; };
  const cols=R.map((rd,r)=>{ const last=r===nR-1, pairs=[]; for(let i=0;i<rd.length;i+=2) pairs.push([[rd[i],i],[rd[i+1],i+1]].filter(x=>x[0]));
    return `<div class="kt-col${r?' in':''}${last?' fin':''}"><span class="kt-l${r===TOUR_RND?' on':''}">${tShortRd(names[r])}</span><div class="kt-s">${pairs.map(p=>`<div class="kt-pair${p.length<2?' one':''}">${p.map(([m,i])=>`<div class="kt-slot">${mini(m,r,i)}</div>`).join('')}</div>`).join('')}</div></div>`; });
  const ch=T.champ!=null&&!proj?nm(T.champ):null;
  cols.push(`<div class="kt-col in ch"><span class="kt-l">Champion</span><div class="kt-s"><div class="kt-pair one"><div class="kt-slot"><div class="kt-c${ch&&T.champ===me?' me':''}"><canvas class="trophy"></canvas>${ch?crest(ch):''}<b>${ch?esc(ab(T.champ)):'?'}</b>${tPrize(T.prize)?`<em>${tPrizeTxt(T)}</em>`:''}</div></div></div></div></div>`);
  return {pills,list,tree:`<div class="kt-wrap"><div class="kt">${cols.join('')}</div></div>`}; }
/* ═══ GROUPS AND LEADERS, REDRAWN (user 12-03: "structure the info better, and more fun like the bracket") ═══
   Same pieces as the bracket: a pixel hero, tabs, and cards. Groups: one group at a time (yours first), its table with the
   bye line, then its games as the bracket's cards. Leaders: one category at a time, a podium for the top three, then the
   whole sortable list with faces. */
let TOUR_GRP=null, TOUR_GRP_ID=null;
const TCOLS={};
const tColOf=t=>(typeof kitCols==='function'&&kitCols(t)&&kitCols(t)[0])||TCOLS[t]||'';
function tColorize(T){ document.querySelectorAll('[data-tcol]').forEach(el=>{ const t=el.dataset.tcol, c=tColOf(t); if(c){ el.style.setProperty('--p',c); return; }
  const tm=T.teams[t]; if(!tm) return; logoColors(tm).then(cs=>{ TCOLS[t]=cs[0]; document.querySelectorAll('[data-tcol="'+t+'"]').forEach(x=>x.style.setProperty('--p',cs[0])); }).catch(()=>{}); }); }
const tFilmNew=G=>{ const s=typeof pvpSeenGet==='function'?pvpSeenGet(G.id):0; return G.res?s<PVP_SEEN_ALL:((G.live&&G.live.n)||0)>s; };
const tWatchCls=G=>'br-b br-wt'+(tFilmNew(G)?' new':' seen');
/* the BFT's End on a game still going (user 12-08), beside Watch */
const tEndBtn=G=>`<button type="button" class="br-b br-end" data-end="${G.k}">End</button>`;
const tBtns=(a,b)=>b?'<span class="br-bs">'+a+b+'</span>':a;
const T_GL='ABCD';
const tAbOf=(T,t)=>((T.teams[t]||{}).abbrev)||(typeof pvpAbbr==='function'&&pvpAbbr(t))||tAbbr(T)[t]||'';
function tGroupsHero(T){ const G=(T.games||[]).filter(g=>g.grp!=null), done=G.filter(g=>g.res).length, live=G.filter(g=>!g.res&&g.live).length;
  return `<div class="br-hero">${sceneImg('day')}<div class="br-hi"><b class="br-ht">Groups</b><span class="br-hs">${done} of ${G.length} games played${live?`<span class="br-live">${live} live</span>`:''}</span></div>${tPrize(T.prize)?`<div class="br-hp"><canvas class="trophy"></canvas><b>${tPrizeTxt(T)}</b><small>to the winner</small></div>`:''}</div>`; }
function tGameCard(T,x,lab){ const me=pvpTid(), nm=t=>T.teams[t]||{name:'?'}, r=x.res, L=!r&&x.live, mine=x.a===me||x.b===me;
  const sc=t=>r?(r.ff?(r.w===t?'W':'FF'):(x.a===t?r.a:r.b)):L?(x.a===t?L.a:L.b):'';
  const row=t=>{ const w=r&&r.w===t, l=r&&r.w!==t; return `<div class="br-t${w?' w':''}${l?' l':''}${t===me?' me':''}"><i></i>${crest(nm(t))}<b>${esc(nm(t).name)}</b><em>${sc(t)}</em></div>`; };
  const st=r?`<span class="br-st fin">${r.ff?'Forfeit':'Final'+(r.ot?' · OT':'')}</span>`
    :L?`<span class="br-st live"><span class="br-live">Live</span>${esc(tLiveTxt(L))}<span class="br-left">${esc(tGameLeft(L,T.rules&&T.rules.qlen))}</span></span>`
    :`<span class="br-st up">Not started${tFree(T)?'':' · '+tLeftTxt(x)}</span>`;
  const say=()=>{ if(r&&r.ff) return `<b>${esc(nm(r.w).name)}</b> win by forfeit`; const a=r?r.a:L?L.a:0, b=r?r.b:L?L.b:0, d=Math.abs(a-b), w=a>b?x.a:x.b;
    if(r) return `<b>${esc(nm(r.w).name)}</b> win by ${d}`; if(L) return d?`<b>${esc(nm(w).name)}</b> lead by ${d}`:'All square'; return 'Yet to kick off'; };
  const btn=!mine&&(L||(r&&!r.ff))?`<button type="button" class="${tWatchCls(x)}" data-watch="${x.id}">${L?'Watch':'Watch it'}</button>`:'';
  return `<div class="br-m tg-g${mine?' mine':''}${L?' live':''}"><div class="br-h"><span>${lab}</span>${st}</div>${row(x.a)}${row(x.b)}<div class="br-f"><span>${say()}</span>${tBtns(btn,!r&&tourAdmin()?tEndBtn(x):'')}</div></div>`; }
function tGroupsHTML(T){ const me=pvpTid(), cut=tCutN(T,T.size), k=cut?0:tByesFor(T.size)||0, nm=t=>T.teams[t]||{name:'?'}, sgn=d=>d>0?'+'+d:d<0?'–'+Math.abs(d):'0';
  if(TOUR_GRP_ID!==T.id){ TOUR_GRP_ID=T.id; TOUR_GRP=null; }
  if(TOUR_GRP==null||TOUR_GRP>=T.groups.length){ const m=T.groups.findIndex(g=>g.includes(me)); TOUR_GRP=m>=0?m:0; }
  const liveIn=i=>T.games.some(x=>x.grp===i&&!x.res&&x.live), gi=TOUR_GRP, rows=tGroupRows(T,gi), L=T_GL[gi];
  /* a cut (user 12-22): where each row sits in the seeds the tables make now. Yellow number above the bye line, red below
     the cut line; no sentence under the group's name */
  const K=cut?tKoSeeds(T):null, at=K?K.seeds.concat(K.out):[], nB=K?K.seeds.length:0, nBye=K?tBracketP(nB)-nB:0, st=t=>{ const i=at.indexOf(t); return i<nBye?'bye':i>=nB?'out':''; };
  const pills=T.groups.length>1?`<div class="br-rd eq">${T.groups.map((g,i)=>`<button type="button" data-grp="${i}" class="${i===gi?'on':''}">${liveIn(i)?'<i class="br-dot"></i>':''}Group ${T_GL[i]}</button>`).join('')}</div>`:'';
  const table=`<div class="tg-card"><div class="tg-hd"><span class="tg-ltr">${L}</span><div><b>Group ${L}</b>${cut?'':`<small>${k?(k===1?'The winner gets a bye':'The top '+k+' get byes'):'Everyone goes through to the bracket'}</small>`}</div></div>
    <div class="tg-th"><span></span><span>Team</span><span>W–L</span><span>PF</span><span>PA</span><span>+/–</span></div>
    ${rows.map((r,i)=>{ const d=r.pf-r.pa, c=cut?st(r.tid):i<k?'bye':'', nx=cut&&rows[i+1]?st(rows[i+1].tid):''; return `<div class="tg-row${r.tid===me?' me':''}${c?' '+c:''}"><span class="tg-pos">${i+1}</span><span class="tg-nm">${crest(nm(r.tid))}<b>${esc(nm(r.tid).name)}</b></span><span class="tg-wl">${r.w}–${r.l}</span><span>${r.pf}</span><span>${r.pa}</span><span class="tg-pm${d>0?' pos':d<0?' neg':''}">${sgn(d)}</span></div>`
      +((cut?c==='bye'&&nx!=='bye'&&i<rows.length-1:k&&i===k-1&&i<rows.length-1)?'<div class="tg-line"><span>Bye line</span></div>':'')
      +(cut&&c!=='out'&&nx==='out'?'<div class="tg-line tg-cut"></div>':''); }).join('')}</div>`;
  const all=T.games.filter(x=>x.grp===gi), num=new Map(all.map((x,i)=>[x.k,i+1])), ord=x=>x.res?2:x.live?0:1, games=all.slice().sort((a,b)=>ord(a)-ord(b)||num.get(a.k)-num.get(b.k));
  return pills+table+(games.length?`<div class="sh">Group ${L} <b>games</b></div><div class="br-list">${games.map(x=>tGameCard(T,x,'Game '+num.get(x.k))).join('')}</div>`:''); }
function tLeadersHero(T){ const n=(T.games||[]).filter(g=>g.res&&!g.res.ff).length;
  return `<div class="br-hero">${sceneImg('night')}<div class="br-hi"><b class="br-ht">Leaders</b><span class="br-hs">After ${n} game${n===1?'':'s'}</span></div></div>`; }
function tLeadersHTML(T){ const {P,D}=tLeaders(T), f1=v=>v.toFixed(1), me=pvpTid(), tab=TOUR_SORT.tab, nm=t=>T.teams[t]||{name:'?'};
  const TT=[['pass','Passing'],['rush','Rushing'],['recv','Receiving'],['def','Defense']];
  const pills=`<div class="br-rd eq">${TT.map(([k,l])=>`<button type="button" data-tk="${k}" class="${k===tab?'on':''}">${l}</button>`).join('')}</div>`;
  const V={pass:{rows:P.filter(p=>p.att>0),cols:[['Yds',p=>p.py],['Cmp%',p=>p.comp/p.att,p=>Math.round(p.comp/p.att*100)],['TD',p=>p.ptd],['Int',p=>-p.int,p=>p.int],['Y/A',p=>p.py/p.att,p=>f1(p.py/p.att)]]},
    rush:{rows:P.filter(p=>p.car>0),cols:[['Yds',p=>p.ry],['Car',p=>p.car],['Avg',p=>p.ry/p.car,p=>f1(p.ry/p.car)],['TD',p=>p.rushtd],['Fum',p=>-(p.fum||0),p=>p.fum||0]]},
    recv:{rows:P.filter(p=>p.rec>0),cols:[['Yds',p=>p.recy],['Rec',p=>p.rec],['Tgt',p=>p.tgt],['Avg',p=>p.recy/p.rec,p=>f1(p.recy/p.rec)],['TD',p=>p.rtd]]},
    def:{rows:D.filter(d=>d.g>0),cols:[['Sacks',d=>d.sk],['Int',d=>d.int],['Fum',d=>d.fum],['PA/g',d=>-(d.pg?d.pa/d.pg:0),d=>f1(d.pg?d.pa/d.pg:0)]]}}[tab];
  const by=TOUR_SORT.k<0?0:TOUR_SORT.k, cols=V.cols, rows=V.rows.slice().sort((a,b)=>cols[by][1](b)-cols[by][1](a)), isP=tab!=='def';
  if(!rows.length) return tLeadersHero(T)+tMvpHTML(T)+pills+'<div class="lg-empty">No games played yet</div>';
  /* the season's table and its three cards (v6-hub.js): whole names, the number it's sorted by large (12-23) */
  const c=cols[by], val=r=>(c[2]||c[1])(r), bd=r=>`<div class="hx-pt1">${crest(nm(r.tid))}</div>`;
  const L=rows.slice(0,40).map((r,i)=>({r,rk:i+1,me:r.tid===me,p:tColOf(r.tid)||'#5b6270',tcol:r.tid,name:isP?r.n:nm(r.tid).name,pos:isP?r.pos:r.dst?r.dst.season+' '+r.dst.n:'',pic:(isP?HX.face(r):'')+crest(nm(r.tid)),
    card:i>2?'':isP?HX.mini(r,'',bd(r)):r.dst?HX.mini(Object.assign({},r.dst,{pos:'D/ST'}),'',bd(r)):crest(nm(r.tid))}));
  return tLeadersHero(T)+tMvpHTML(T)+pills+HX.podium(L,val,c[0])+HX.table(cols,by,L,'data-ts'); }
