/* ── PLAYOFF MATCHUPS ────────────────────────────────────────────────────────
   What the Forecast card shows in the three playoff weeks, and nothing outside
   them: renderForecast (app.js) hands over to pomRender and falls straight back
   to its own panes when pomOn says no. Loaded before app.js; everything in here
   reads app.js's live state when it is called, and asks for nothing of its own:
   no request, no Firestore read, no write.

   One pane a game that counts, yours first, then the race for the title and the
   race for last place until each final is set. The scroller, the dots, the
   height and the trash talk box are the Forecast card's own (#fc-scroll,
   #fc-dots, fcGoTo, fcFitHeight, ttBoxHTML).

   A LIVE POLL PATCHES, IT DOES NOT REPAINT. The card is redrawn every minute on
   a Sunday, and crests that slide in and a scoreboard that counts up would do it
   again every time. Each part of a pane remembers the HTML it was given
   (data-p) and only a part that changed is replaced.

   Classes are pom- throughout, styled in playoffs.css. */
(function(){
'use strict';

/* every round: its name, how much of the trophy (or the toilet) is lit, what the
   bar counts, and whether losing is the thing to watch */
const KD={
  qf:{h:'Quarterfinal',lv:.37,nx:.69,bar:'to win',end:'On to the semifinals'},
  sf:{h:'Semifinal',lv:.69,nx:1,bar:'to win',end:'Playing for the title'},
  ti:{h:'The Championship',lv:1,nx:1,bar:'to win the title',big:1,fin:1,end:'Champions'},
  p3:{h:'Third Place',num:3,bar:'to win',fin:3,end:'Third place'},
  p5:{h:'Fifth Place',num:5,bar:'to win',fin:5,end:'Fifth place'},
  p7:{h:'Seventh Place',num:7,bar:'to win',fin:7,end:'Seventh place'},
  p9:{h:'Ninth Place',num:9,bar:'to win',fin:9,end:'Ninth place'},
  l1:{h:'Losers Round 1',lv:.4,nx:.7,bar:'to lose',lose:1,end:'Two losses from last place'},
  l2:{h:'Losers Round 2',lv:.7,nx:1,bar:'to lose',lose:1,end:'In the Losers Game'},
  lo:{h:'The Losers Game',lv:1,nx:1,bar:'to finish last',lose:1,big:1,end:'Last place'}};
const GOLD='#F0CE26', PINK='#E8557E', WIDE=760;
const HALF={QB:'QB',RB:'RB',WR:'WR',TE:'TE',K:'K','D/ST':'DST',FLEX:'DST'};

/* ── small words ── */
const $=(s,r)=>(r||document).querySelector(s), $$=(s,r)=>[...(r||document).querySelectorAll(s)];
const team=t=>(_teams||[]).find(x=>Number(x.id)===Number(t))||{id:t,name:''};
const nm=t=>takesEsc(team(t).name||''), ab=t=>takesEsc(team(t).abbrev||teamInitials(team(t).name||''));
const pic=(url,px)=>url?`<img class="pom-crest" src="${url}" width="${px}" height="${px}" alt="" decoding="async">`:`<span class="pom-crest" style="width:${px}px;height:${px}px"></span>`;
const crest=(t,px)=>pic(_logoMap[t],px);
const f1=x=>(Number(x)||0).toFixed(1), pc=p=>Math.round(p*100);
const od=n=>n+(['th','st','nd','rd'][n>10&&n<14?0:n%10]||'th');
const et=(k,o)=>new Date(k).toLocaleString('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit',...o}).replace(',','').replace(' at ',' ');
const tm=k=>et(k,{weekday:'short'}), day=k=>et(k,{weekday:'long'});
const sh=n=>{ n=String(n||''); const p=n.replace(/ (Jr\.|Sr\.|II|III|IV)$/,'').split(' ');
  return takesEsc(/D\/ST/.test(n)||p.length<2?n:(/^[A-Z.]{2,4}$/.test(p[0])?p[0]:p[0][0]+'.')+' '+p.slice(1).join(' ')); };
const list=a=>a.length<2?a[0]||'':a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const word=n=>['No','One','Two','Three','Four','Five','Six','Seven','Eight'][n]||n;

/* ── is it one of those weeks ── */
function on(info){
  if(!info||!info.meta||!fcOnLiveSeason()) return false;
  const w=Number(info.week)||0, s=info.season;
  return w>regEndOf(s)&&w<=poFinalWeek(s)&&!!poAlive(s,w);
}
/* which round a game is, from who was still alive in each bracket going in */
function kindOf(info,h,a){
  const s=info.season, w=Number(info.week), re=regEndOf(s), F=poFinalWeek(s), A=poAlive(s,w), S=poAlive(s,re+1), M=poAlive(s,F-1);
  const both=l=>l.includes(h)&&l.includes(a);
  if(both(A.champ)) return w===F?'ti':w===F-1?'sf':'qf';
  if(both(A.loser)) return w===F?'lo':w===F-1?'l2':'l1';
  if(S.champ.includes(h)) return both(M.champ)?'p3':'p5';
  return both(M.loser)?'p9':'p7';
}

/* ── the past ── */
const past=s=>ALL_SEASONS.filter(y=>Number(y)<Number(s)&&_seasonMeta[y]);
/* [year, finish] for every finished season this manager was in */
function fins(s,t){
  const o=(_seasonMeta[s].owners||{})[t];
  return past(s).map(y=>{ const m=_seasonMeta[y], id=Object.keys(m.owners||{}).find(i=>m.owners[i]===o);
    return id&&m.teams[id]&&m.teams[id].rank?[Number(y),Number(m.teams[id].rank),Object.keys(m.teams).length]:null; }).filter(Boolean);
}
function fact(s,t){
  const f=fins(s,t); if(!f.length) return 'First season in the league';
  const l=f[f.length-1], lastYr=l[0]===Number(s)-1, y=fn=>f.filter(fn).map(q=>q[0]).pop();
  if(lastYr&&l[1]===1) return 'Defending champions';
  const won=y(q=>q[1]===1); if(won) return 'Champions in '+won;
  if(lastYr&&l[1]===l[2]) return 'Last place a year ago';
  const ru=y(q=>q[1]===2); if(ru) return 'Runner-up in '+ru;
  const lp=y(q=>q[1]===q[2]); if(lp) return 'Last place in '+lp;
  return f.length===1?'Second season in the league':'Best finish was '+od(Math.min(...f.map(q=>q[1])));
}
/* who won it, or finished last, each year before this one */
function ends(s,ti){
  return past(s).map(y=>{ const T=Object.values(_seasonMeta[y].teams||{}), t=T.find(x=>Number(x.rank)===(ti?1:T.length));
    return t?{y,logo:proxyLogo(t.logo),n:takesEsc(t.name)}:null; }).filter(Boolean).slice(-4);
}
function regular(s,t){
  const re=regEndOf(s), g=[]; let w=0,l=0;
  (_seasonMeta[s].schedule||[]).forEach(m=>{ if(!m.home||!m.away||(m.matchupPeriodId||0)>re) return;
    const me=Number(m.home.teamId)===t?m.home:Number(m.away.teamId)===t?m.away:null; if(!me) return;
    const p=me.totalPoints||0, q=(me===m.home?m.away:m.home).totalPoints||0; if(!p&&!q) return;
    g.push(p); if(p>q) w++; else if(p<q) l++; });
  return {w,l,avg:g.reduce((a,x)=>a+x,0)/Math.max(1,g.length),best:g.length?Math.max(...g):0,worst:g.length?Math.min(...g):0};
}
const meetings=(info,a,b)=>{ const o=info.meta.owners||{};
  /* the same games the All Matchups record counts: a dead consolation game is nobody's win */
  const real=x=>{ const g=(h,v)=>({matchupPeriodId:x.week,home:{teamId:h},away:{teamId:v}}); return postGameCounts(x.season,g(x.myTeamId,x.oppTeamId))||postGameCounts(x.season,g(x.oppTeamId,x.myTeamId)); };
  return h2hGames(o[a],o[b]).filter(x=>!(String(x.season)===String(info.season)&&Number(x.week)>=Number(info.week))&&real(x)); };

/* ── the lineups ── */
const slate=(info,w)=>{ const wk=Number(w||info.week), d=(_nflGames&&Number(_nflGames.week)===wk)?_nflGames:nflWeekGames(wk,info.season);
  return (d&&d.games)||[]; };
/* ESPN holds a game it has not timed at midnight Eastern: a day, not a time */
const timed=(k,w,s)=>nflKickoffIn(k,w,s)&&!/^12:00 AM$/.test(et(k))?Number(k):0;
const clock=g=>g.p>4?'OT':g.p===2&&g.c==='0:00'?'Half':'Q'+(g.p||1)+' '+g.c;
/* the spots this league starts, in lineup order */
function spots(meta){
  const c=meta.slots; if(!c) return FC_LINEUP.map(x=>x[2]);
  return SLOT_ORDER.filter(s=>!BENCH_SLOTS.includes(s)).flatMap(s=>Array(Math.max(0,Number(c[s])||0)).fill(s));
}
const label=s=>s===23?'FLEX':SLOT_NAMES[s]||'';
function player(info,w,e,x,L,G){
  const nfl=NFL_TEAMS[Number(e&&e.proTeam)||0]||'', g=nfl&&G.find(q=>q.ht===nfl||q.at===nfl), q=L&&L[String(x.pid)];
  const st=q?(q.state==='final'?'done':q.state==='live'?'on':'pre'):'pre';
  return {id:x.pid,n:x.n||'',d:x.ppos===16||/D\/ST/.test(x.n||''),slot:x.slot,nfl,k:g?timed(g.k,w,info.season):0,
    pr:Number(q?q.proj:x.proj)||0,s:st,v:q?(st==='pre'?Number(q.proj)||0:Number(q.pts)||0):Number(e&&e.wkAct)||0,nw:q?Number(q.now)||0:0,c:st==='on'&&g?clock(g):''};
}
/* one team's starters this week, spot for spot, an empty spot left empty */
function side(info,t,L,G){
  const s=info.season, w=Number(info.week), ents=(sbRosters(s,w)||{})[t]||[], at={};
  let xs=fcLineupFor(s,w,t)||[];
  if(!xs.length||xs[0].dummy){                    // no roster call: the week's own scoring lineups, if they came along
    const m=info.games.find(q=>Number(q.home.teamId)===t||Number(q.away.teamId)===t), me=m&&(Number(m.home.teamId)===t?m.home:m.away);
    xs=(((me&&me.rosterForCurrentScoringPeriod)||{}).entries||[]).filter(e=>!BENCH_SLOTS.includes(e.lineupSlotId)).map(e=>{
      const pp=e.playerPoolEntry||{}, pl=pp.player||{}; at[e.playerId]={proTeam:pl.proTeamId,wkAct:pp.appliedStatTotal};
      return {pid:e.playerId,n:pl.fullName,slot:e.lineupSlotId,ppos:pl.defaultPositionId,proj:0}; });
    if(!xs.length) return null;
  }
  ents.forEach(e=>{ at[e.pid]=e; });
  const pool=xs.slice(), out=spots(info.meta).map(sl=>{ const i=pool.findIndex(x=>x.slot===sl); return i<0?null:pool.splice(i,1)[0]; });
  return out.concat(pool).map((x,i)=>x?player(info,w,at[x.pid],x,L,G):null);
}
/* a week that has not come: the best lineup that roster could put out today */
function bestSide(info,w,t,G){
  const es=((sbRosters(info.season,w)||{})[t]||[]).filter(e=>Number(e.wkProj)>0).sort((a,b)=>b.wkProj-a.wkProj); if(!es.length) return null;
  const used=new Set(), POS={0:[1],2:[2],4:[3],6:[4],16:[16],17:[5],23:[2,3,4],3:[2,3],5:[3,4],7:[1,2,3,4]}, order=spots(info.meta), out=order.map(()=>null);
  order.map((s,i)=>[s,i]).sort((a,b)=>(POS[a[0]]||[]).length-(POS[b[0]]||[]).length||a[1]-b[1]).forEach(([s,i])=>{
    const e=es.find(q=>!used.has(q.pid)&&(POS[s]||[]).includes(q.pos)); if(!e) return; used.add(e.pid);
    out[i]=player(info,w,e,{pid:e.pid,n:e.n,slot:s,ppos:e.pos,proj:e.wkProj},null,G); });
  return out;
}

/* ── one game, read off the live state ── */
function gameOf(info,m,mine){
  const h=Number(m.home.teamId), v=Number(m.away.teamId), a=mine===v?v:h, b=a===h?v:h, A=a===h?m.home:m.away, B=a===h?m.away:m.home;
  const L=fcLivePlayers(info,a,b), G=slate(info), k=kindOf(info,h,v), pts=fcCurveFor(info,a,b), w=Number(info.week);
  const g={k,a,b,wk:w,A:side(info,a,L,G),B:side(info,b,L,G),sa:Number(A.totalPoints)||0,sb:Number(B.totalPoints)||0,pts,h:meetings(info,a,b)};
  const all=(g.A||[]).concat(g.B||[]).filter(Boolean), over=nflWeekDone(w,info.season)===true||weekOver(weeksOf(info.meta.schedule||[]),w);
  g.st=over&&(g.sa||g.sb)?'post':g.sa||g.sb||all.some(x=>x.s!=='pre')?'live':'pre';
  const win=String(m.winner||'').toUpperCase();
  g.aw=win==='HOME'?a===h:win==='AWAY'?a===v:g.sa>g.sb;
  g.p=g.st==='post'?(g.aw?1:0):pts[pts.length-1].p;
  const n=l=>(l||[]).filter(x=>x&&x.s!=='done').length; g.na=n(g.A); g.nb=n(g.B);
  return g;
}
/* a final that can still happen, for the taps on the race */
function maybe(info,ti,a,b){
  const F=poFinalWeek(info.season), G=slate(info,F), R=sbBuild(), row=t=>R&&R.rows.find(x=>Number(x.tid)===Number(t)), p=poBookP(row(a),row(b),F,info.season,info.meta);
  return {k:ti?'ti':'lo',a,b,wk:F,st:'pre',p,sa:0,sb:0,na:0,nb:0,A:bestSide(info,F,a,G),B:bestSide(info,F,b,G),pts:[{t:0,p,a:0,b:0}],h:meetings(info,a,b),maybe:1};
}

/* ── the pieces ── */
const ticker=xs=>{ const one='<div>'+xs.filter(Boolean).map(x=>`<span>${x}</span><i></i>`).join('')+'</div>'; return `<div class="pom-tk" aria-hidden="true">${one.repeat(4)}</div>`; };
function banners(s,ti,who){
  const P=ends(s,ti), b=(y,img,n,c)=>`<div class="pom-bn ${c||''}"><div class="pom-cl"><div class="pom-yr">${y}</div>${img}<div class="pom-nm">${n}</div></div></div>`;
  return `<div class="pom-rf ${P.length>3?'pom-five':''}">${P.map(x=>b(x.y,pic(x.logo,38),x.n)).join('')}${who?b(s,crest(who,38),nm(who),'pom-drop')
    :`<div class="pom-bn pom-open"><div class="pom-cl"><div class="pom-in"><div class="pom-yr">${s}</div><div class="pom-q">?</div></div></div></div>`}</div>`;
}
function nextFor(info,g){                         // who waits for the winner of a first-round game
  const B=poProjBracket(info.season,'w'), r1=B&&B.rounds[0], r2=B&&B.rounds[1]; if(!r2) return null;
  const me=r1.games.find(x=>x.a.id===g.a||x.b.id===g.a), x=me&&r2.games.find(q=>q.a.id===me.adv.id||q.b.id===me.adv.id); if(!x) return null;
  const o=x.a.id===me.adv.id?x.b.id:x.a.id; return r1.games.some(q=>q.a.id===o||q.b.id===o)?null:o;
}
function stake(info,g){
  const n=Object.keys(info.meta.teams||{}).length||12;
  if(g.k==='qf'){ const o=nextFor(info,g); return (o?`Winner plays <b>${nm(o)}</b> in the semifinals.`:'Winner moves on to the semifinals.')+' Loser plays for 5th.'; }
  return {sf:'Winner plays for the title. Loser plays for 3rd.',ti:`One game for the ${info.season} title.`,p3:'Winner finishes 3rd. Loser finishes 4th.',
    p5:'Winner finishes 5th. Loser finishes 6th.',p7:'Winner finishes 7th. Loser finishes 8th.',p9:'Winner finishes 9th. Loser finishes 10th.',
    l1:'The winner is safe. The loser is two losses from last place.',l2:'The winner is safe. The loser plays in the Losers Game.',lo:`The loser finishes ${od(n)}.`}[g.k];
}
const photo=x=>x.d?`<span class="pom-ph pom-d"><img loading="lazy" decoding="async" src="https://a.espncdn.com/i/teamlogos/nfl/500/${(x.nfl||'nfl').toLowerCase()}.png" alt="" onerror="this.remove()"></span>`
  :`<span class="pom-ph"><img loading="lazy" decoding="async" src="https://a.espncdn.com/combiner/i?img=/i/headshots/nfl/players/full/${Number(x.id)||0}.png&w=160" alt="" onerror="this.remove()"></span>`;
const chip=s=>`<span class="pom-chip pom-${HALF[label(s)]||'DST'}">${s===23?'FLX':label(s)}</span>`;

function board(info,g){
  if(!g.A||!g.B) return '';
  const K=KD[g.k], S=g.st, val=x=>x?(S==='pre'?x.pr:x.v):0, how=x=>S==='pre'?'pre':S==='post'?'done':x.s==='on'?'live':x.s;
  const tot=(l,s)=>S==='pre'?l.reduce((n,x)=>n+(x?x.pr:0),0):s, ta=tot(g.A,g.sa), tb=tot(g.B,g.sb), hot=(p,q)=>p!==q&&((p>q)!==!!K.lose), sl=spots(info.meta);
  const cell=(x,o,r)=>{
    if(!x) return `<div class="pom-xp pom-pre ${r?'pom-r':''}">${r?'':'<span class="pom-ph"></span>'}<div class="pom-tx"><span class="pom-v">0.0</span><span class="pom-n">Nobody</span><small>Left empty</small></div>${r?'<span class="pom-ph"></span>':''}</div>`;
    const s=how(x), win=o&&!(S==='live'&&(s==='pre'||how(o)==='pre'))&&hot(val(x),val(o));
    /* WHO HAS PLAYED (user, 12-20: "the already played players are bold. can we make it a little more clear"). Once the
       week is under way a man who is done has his cell filled in (playoffs.css .pom-xl .pom-done), a man playing is lit,
       and a man still to play is left as he was: no word says which ("why do we need to tell them its final. it shoudl
       be obvious") and nobody is greyed out ("the yet to play shpuldnt be greyed out either i dont like that"). */
    return `<div class="pom-xp pom-${s} ${r?'pom-r ':''}${win?'pom-win':''}">${r?'':photo(x)}<div class="pom-tx"><span class="pom-v">${f1(val(x))}</span><span class="pom-n">${sh(x.d?String(x.n).replace(/ D\/ST$/,''):x.n)}</span><small>${
      s==='live'?x.c:s==='done'?x.nfl:x.k?tm(x.k):g.maybe?'Time TBD':x.nfl}</small></div>${r?photo(x):''}</div>`; };
  const top=(t,c,h,v)=>`<div class="pom-nm ${c}">${nm(t)}</div><div class="pom-bg ${c}">${fact(info.season,t)}</div>${S==='live'?'':`<b class="${c}${h?' pom-hot':''}">${f1(v)}</b>`}`;
  return `<div class="pom-xb${S==='live'?' pom-xl':''}"><div class="pom-xh">${top(g.a,'pom-l',hot(ta,tb),ta)}${top(g.b,'pom-r',hot(tb,ta),tb)}${S==='live'?'':`<em>${S==='pre'?'Projected':'Final'}</em>`}</div>${
    g.A.map((x,i)=>`<div class="pom-xr">${cell(x,g.B[i])}<div class="pom-m">${chip(sl[i]!=null?sl[i]:x?x.slot:23)}</div>${cell(g.B[i],x,1)}</div>`).join('')}${
    g.maybe?'<p class="pom-xn">Each team’s best projected lineup today. The real ones replace these that week.</p>':''}</div>`;   // live: no key, the tags and the grey faces say it (user, 12-20: "it should be purely visual")
}
const sec=(h,body)=>`<div class="pom-sec"><h3 class="pom-sh">${h}</h3>${body}</div>`;
const chart=(g,story,bar)=>sec('Win Chance',`${g.st==='post'?'':bar}${story?`<p class="pom-p">${story}</p>`:''}${wpGraphSVG(g.pts,ab(g.a),ab(g.b),{h:150}).replace('>now</span>',`>${g.st==='post'?'final':'now'}</span>`)}<div class="wp-key"><span class="k-up"><i></i>${ab(g.a)} ahead</span><span class="k-dn"><i></i>${ab(g.b)} ahead</span></div>`);
function tape(info,g){
  const K=KD[g.k], s=info.season, yr=Number(s), a=regular(s,g.a), b=regular(s,g.b), wa=g.h.filter(x=>x.myScore>x.oppScore).length, wb=g.h.filter(x=>x.myScore<x.oppScore).length;
  const lf=t=>(fins(s,t).find(q=>q[0]===yr-1)||[])[1], la=lf(g.a), lb=lf(g.b), ls=g.h.slice(0,4);
  const row=(l,p,q,lo)=>{ const x=parseFloat(p), y=parseFloat(q), w=x===y||isNaN(x)||isNaN(y)?0:((x>y)!==!!lo)!==!!K.lose?1:2;
    return `<div class="pom-tr"><b class="${w===1?'pom-hot':''}">${p}</b><span class="pom-lab">${l}</span><b class="${w===2?'pom-hot':''}">${q}</b></div>`; };
  return sec('Tale of the Tape',`<div class="pom-tape"><div class="pom-tr pom-th"><b>${crest(g.a,34)}${ab(g.a)}</b><span class="pom-lab">${s}</span><b>${crest(g.b,34)}${ab(g.b)}</b></div>${
    row('Record',a.w+'–'+a.l,b.w+'–'+b.l)}${row('Points a week',f1(a.avg),f1(b.avg))}${row('Best week',f1(a.best),f1(b.best))}${row('Worst week',f1(a.worst),f1(b.worst))}${
    row((yr-1)+' finish',la?od(la):'–',lb?od(lb):'–',1)}${row('All time',wa,wb)}</div>${
    ls.length?`<div class="pom-lab pom-mt">${ls.length<g.h.length?'Last '+ls.length+' meetings':ls.length>1?'Every meeting':'Their only meeting'}</div>${ls.map(r=>`<div class="pom-meet"><span class="pom-lab">${r.season} Wk ${r.week}</span><span>${r.myScore===r.oppScore?'Tied':ab(r.myScore>r.oppScore?g.a:g.b)+' won'}</span><span class="pom-sx"><b>${f1(Math.max(r.myScore,r.oppScore))}</b>–${f1(Math.min(r.myScore,r.oppScore))}</span></div>`).join('')}`:''}`);
}
/* this week's winner and loser picks. Everyone else's stay covered until yours
   are in or the games start: the same rule as the picks card (renderLeaguePicks) */
function whos(info,ti,two){
  const rows=(_cpRows||[]).filter(p=>p&&p.id!==TEST_PROFILE&&p.teamId); if(!rows.length) return '';
  const s=String(info.season), wk=Number(info.week), kind=ti?'w':'l', me=Number(_me&&_me.teamId)||0;
  const of=t=>{ if(t===me&&_me) return Number(lpSentPick(kind,s,wk))||0; const r=rows.find(p=>Number(p.teamId)===t); return Number(r&&r[lpKey(kind,s,wk)])||0; };
  const ids=Object.keys(info.meta.teams||{}).map(Number), inn=ids.map(t=>[t,of(t)]).filter(q=>q[1]), seen=pkLocked()||(!!lpSentPick('w',s,wk)&&!!lpSentPick('l',s,wk));
  const head=`This week’s picks to ${ti?'win it all':'finish last'}. ${inn.length} of ${ids.length} are in.`;
  if(!seen) return sec('Who’s on Who',`<p class="pom-p pom-p0">${head} They show here once your own winner and loser picks are in, or when the games start.</p>`);
  const by=t=>inn.filter(q=>q[1]===t).map(q=>q[0]), T=two||[...new Set(inn.map(q=>q[1]))].sort((x,y)=>by(y).length-by(x).length), rest=inn.length-T.reduce((n,t)=>n+by(t).length,0), none=ids.length-inn.length;
  return sec('Who’s on Who',`<p class="pom-p">${head}</p>${T.map(t=>`<div class="pom-wo">${crest(t,40)}<div class="pom-n">${nm(t)}<span class="pom-by">${by(t).length?by(t).map(u=>crest(u,24)).join(''):'Nobody yet'}</span></div><b>${by(t).length}</b></div>`).join('')}${
    rest||none?`<p class="pom-p pom-foot">${rest?rest+' picked someone else. ':''}${none?none+' haven’t picked'+(pkLocked()?'.':' yet.'):''}</p>`:''}`);
}

/* ── a game's parts ── */
function gameParts(info,g){
  const K=KD[g.k], S=g.st, s=info.season, fin=S==='post', a=g.a, b=g.b, ti=!K.lose&&g.k!=='p7'&&g.k!=='p9', W=g.aw?a:b, L=g.aw?b:a, who=K.lose?L:W;
  const sw=who===a?g.sa:g.sb, so=who===a?g.sb:g.sa, A=pc(K.lose?1-g.p:g.p), Ta=regular(s,a), Tb=regular(s,b);
  const wa=g.h.filter(x=>x.myScore>x.oppScore).length, wb=g.h.filter(x=>x.myScore<x.oppScore).length;
  const series=!g.h.length?'First meeting':wa===wb?`Tied ${wa}–${wb} all time`:`${ab(wa>wb?a:b)} leads ${Math.max(wa,wb)}–${Math.min(wa,wb)} all time`;
  const all=(g.A||[]).map(x=>[x,a]).concat((g.B||[]).map(x=>[x,b])).filter(q=>q[0]), ks=all.map(q=>q[0].k).filter(Boolean), k0=ks.length?Math.min(...ks):nflWeekKickoffMs(s,g.wk);
  const ld=g.sa>=g.sb?a:b, tr=ld===a?b:a, left=t=>all.filter(q=>q[1]===t&&q[0].s!=='done').map(q=>q[0]).sort((x,y)=>y.pr-x.pr), gap=f1(Math.abs(g.sa-g.sb));
  const st=stake(info,g); let tk,story;
  if(S==='pre'){
    tk=[K.h,`${nm(a)}, ${Ta.w}–${Ta.l}`,`${nm(b)}, ${Tb.w}–${Tb.l}`,series,st.replace(/<\/?b>/g,'').split('. ')[0].replace(/\.$/,''),k0?'Starts '+day(k0):''];
    story='';   // the bar already says it
  } else if(S==='live'){

    tk=[K.h,g.sa===g.sb?'All square':`${ab(ld)} leads by ${gap}`,...all.filter(q=>q[0].s==='on').sort((x,y)=>y[0].v-x[0].v).slice(0,3).map(q=>`${sh(q[0].n)} ${f1(q[0].v)}, ${q[0].c}`),`${ab(a)} has ${g.na||'nobody'} left`,`${ab(b)} has ${g.nb||'nobody'} left`];
    story='';   // the scoreboard and the lineups say it (user, 12-20: "we also dont need this ... leads by 46.8")
  } else {
    const hot=all.slice().sort((x,y)=>y[0].v-x[0].v).slice(0,3), pl=g.pts.slice(0,-1).map(q=>[q.t,W===a?q.p:1-q.p]), lo=pl.length?pl.reduce((m,q)=>q[1]<m[1]?q:m,pl[0]):null, lw=lo?Math.max(1,pc(lo[1])):0;
    tk=[K.lose?`${nm(L)} lose by ${gap}`:`${nm(W)} win by ${gap}`,...hot.map(q=>`${sh(q[0].n)} ${f1(q[0].v)} for ${ab(q[1])}`)];
    story=!lo?`<b>${nm(W)}</b> won by ${gap}.`:lo[1]<.4?`<b>${nm(L)} had a ${100-lw}% chance</b>${lo[0]>1e6?' '+day(lo[0]*60000).replace(/^(\w+) /,'$1 at '):''} and still lost.`:`<b>${nm(W)}</b> never dropped below ${lw}%.`;
  }
  const bar=`<div class="pom-bar"><div class="pom-ln"><i class="${A>=50?'pom-on':''}" style="width:${A}%"></i><i class="${A<50?'pom-on':''}" style="width:${100-A}%"></i></div><div class="pom-tx"><b class="${A>=50?'pom-hot':''}">${A}%</b><div class="pom-cp">${K.bar}</div><b class="${A<50?'pom-hot':''}">${100-A}%</b></div></div>`;
  let stage;
  if(fin) stage=`<div class="pom-wn ${K.num?'pom-num':''}">${crest(who,104)}</div><h2 class="pom-who">${nm(who)}</h2><div class="pom-fs">${K.end}, ${f1(sw)} <span>to ${f1(so)}</span></div>${road(info,g,who)}`;
  else stage=`<div class="pom-st"><div class="pom-cr pom-l">${crest(a,88)}</div><div class="pom-cr pom-r">${crest(b,88)}</div></div>${S==='pre'
    ?`<h2 class="pom-title">${K.h}</h2><div class="pom-sub">Week ${g.wk}${k0?' · Starts '+day(k0):''}</div><p class="pom-stake">${st}</p>`
    :`<div class="pom-sb"><div class="pom-tp"><span>${K.h}</span><em>Live</em></div><div class="pom-sc">${['a','b'].map(x=>`<div><canvas data-s="${x}"></canvas><small data-l="${x}"></small></div>`).join('')}</div></div>`}`;
  return {cls:ti?'':'pom-last',k:g.k,fin,
    hero:{tk:ticker(tk),rf:banners(s,ti,fin&&K.big?who:0),st:stage},
    sb:S==='live'?{a:[f1(g.sa),(g.sa>g.sb)!==!!K.lose&&g.sa!==g.sb,g.na],b:[f1(g.sb),(g.sb>g.sa)!==!!K.lose&&g.sa!==g.sb,g.nb]}:null,
    back:g.maybe?`<button type="button" class="pom-back" data-back="${ti?1:0}"><i class="fa fa-arrow-left"></i>${ti?'Back to the title race':'Back to the race for last'}</button>`:'',
    lu:board(info,g),ch:chart(g,story,bar),tp:tape(info,g),wh:K.big&&!g.maybe?whos(info,ti,[a,b]):''};
}
/* how they got here, once it is over */
function road(info,g,who){
  const K=KD[g.k], s=info.season, re=regEndOf(s), F=poFinalWeek(s);
  if(K.fin||g.k==='lo') return `<div class="pom-run pom-yrs">${fins(s,who).slice(-4).concat([[s,K.fin||Object.keys(info.meta.teams).length]]).map((r,i,q)=>`<div class="${i===q.length-1?'pom-on':''}"><b>${od(r[1])}</b><small>${r[0]}</small></div>`).join('')}</div>`;
  const B=poProjBracket(s,K.lose?'l':'w'), chip=w=>{ let t='?';
    if(w<=g.wk){ const fill=poFillerOf(s,w), x=w===g.wk?{won:K.lose?who!==(g.aw?g.a:g.b):who===(g.aw?g.a:g.b)}:(info.meta.schedule||[]).filter(m=>m.home&&m.away&&Number(m.matchupPeriodId)===w&&!fill(m)).map(m=>{
        const h=Number(m.home.teamId)===who, v=Number(m.away.teamId)===who; return h||v?{won:String(m.winner).toUpperCase()===(h?'HOME':'AWAY')}:null; }).find(Boolean);
      t=x?(w===g.wk&&K.lose?'Lost':x.won?'Won':'Lost'):'Bye'; }
    else if(w===g.wk+1&&B){ const x=(B.rounds[w-re-1]||{games:[]}).games.find(q=>q.a.id===who||q.b.id===who); if(x) t='vs '+ab(x.a.id===who?x.b.id:x.a.id); }
    return `<div class="${w===g.wk?'pom-on':''}"><b>${t}</b><small>Week ${w}</small></div>`; };
  return `<div class="pom-run">${Array.from({length:F-re},(_,i)=>chip(re+1+i)).join('')}</div>`;
}

/* ── who can still win it, and who can still finish last ── */
function raceParts(info,ti,games,mine){
  const s=info.season, F=poFinalWeek(s), w=Number(info.week), B=poProjBracket(s,ti?'w':'l'), O=poTitleOdds(B).sort((x,y)=>y.p-x.p); if(O.length<3) return null;
  const opp=t=>{ const m=games.find(q=>Number(q.home.teamId)===t||Number(q.away.teamId)===t); return m?Number(m.home.teamId)===t?Number(m.away.teamId):Number(m.home.teamId):0; };
  const off=O.filter(q=>!opp(q.id)).map(q=>ab(q.id)), me=O.find(q=>q.id===mine), mx=O[0].p||1, n=word(O.length), k0=nflWeekKickoffMs(s,F), yr=Number(s)-1;
  const was=fn=>O.filter(q=>fins(s,q.id).some(f=>f[0]===yr&&fn(f)));
  const bye=off.length?list(off)+(off.length>1?' are':' is')+' off this week':'', k=k0?`Week ${F} starts ${new Date(k0).toLocaleString('en-US',{timeZone:'America/New_York',month:'long',day:'numeric'})}`:'';
  const tk=ti?[n+' teams left','One empty banner',bye,...was(f=>f[1]===f[2]).map(q=>ab(q.id)+' was last a year ago'),k]:[n+' teams trying to get out','One empty roll',was(f=>f[1]===1).length?'Last year’s champion is down here':'',bye,k];
  const rows=O.map((q,i)=>`<div class="pom-rc ${i?'':'pom-on'}">${crest(q.id,40)}<div class="pom-n">${nm(q.id)}<small>${opp(q.id)?'Plays '+nm(opp(q.id)):'Bye this week'}</small></div><b>${q.p<.1?(q.p*100).toFixed(1):pc(q.p)}%</b><span class="pom-br"><i style="width:${(q.p/mx*100).toFixed(1)}%;animation-delay:${i*80}ms"></i></span></div>`).join('');
  const R=sbBuild(), row=t=>R&&R.rows.find(x=>Number(x.tid)===Number(t)), fo=poFinalOdds(B);
  const pairs=fo?fo.pairs.slice().sort((x,y)=>y.p-x.p).slice(0,5).map(q=>{ const p=poBookP(row(q.a),row(q.b),F,s,info.meta), up=p>=.5; return `<button type="button" class="pom-pr" data-ti="${ti?1:0}" data-a="${q.a}" data-b="${q.b}"><span class="pom-cs">${crest(q.a,36)}${crest(q.b,36)}</span><span class="pom-n">${ab(q.a)} vs ${ab(q.b)}<small>${
    ti?`${ab(up?q.a:q.b)} favored, ${pc(Math.max(p,1-p))}%`:`${ab(up?q.b:q.a)} ${pc(Math.max(p,1-p))}% to lose`}</small></span><b>${pc(q.p)}%</b><i class="fa fa-chevron-right"></i></button>`; }).join(''):'';
  return {cls:ti?'':'pom-last',k:ti?'ti':'lo',fin:false,now:1,
    hero:{tk:ticker(tk),rf:banners(s,ti),st:`<div class="pom-st pom-solo"></div><h2 class="pom-title">${ti?'The Championship':'The Losers Game'}</h2><div class="pom-sub">${n} teams can still ${ti?'win it':'finish last'}</div>${me&&!opp(mine)?`<p class="pom-stake">You have a bye this week. You’re <b>${pc(me.p)}%</b> to ${ti?'win it all':'finish last'}.</p>`:''}<div class="pom-race">${rows}</div>`},
    sb:null,back:'',lu:'',ch:pairs?sec(ti?'Likeliest Finals':'Likeliest Matchups',`<p class="pom-p">Tap one to see its page.</p>${pairs}`):'',tp:'',wh:whos(info,ti)};
}

/* ── the card ── */
const tapped={1:null,0:null}; let last=null;
/* yours first, then the title side, its games before the card for the race, then the losers side the same way */
function panesFor(info,games,mine){
  const win=m=>['ti','p3','p5','sf','qf'].includes(kindOf(info,Number(m.home.teamId),Number(m.away.teamId))), has=m=>Number(m.home.teamId)===mine||Number(m.away.teamId)===mine;
  const card=m=>({key:'g'+m.home.teamId+'-'+m.away.teamId,mine:has(m),p:gameParts(info,gameOf(info,m,mine))}), out=games.filter(has).map(card);
  [1,0].forEach(ti=>{ out.push(...games.filter(m=>!has(m)&&win(m)===(ti===1)).map(card)); const r=raceParts(info,ti===1,games,mine); if(!r) return; const t=tapped[ti];
    out.push({key:'r'+ti+(t?':'+t.join('-'):''),race:ti,p:t?gameParts(info,maybe(info,ti===1,t[0],t[1])):r}); });
  return out;
}
const PARTS=['lu','ch','tp','wh'];
function paneHTML(x){
  const p=x.p; return `<div class="fc-pane pom-pn ${p.cls}" data-key="${x.key}">
    ${p.back}<div class="pom-hero ${p.now?'pom-now':''}" data-k="${p.k}" data-fin="${p.fin?1:''}"><canvas class="pom-wall"></canvas><div data-p="tk"></div><div data-p="rf"></div><div data-p="st"></div></div>
    <div data-p="lu"></div><div class="pom-grid"><div data-p="ch"></div><div data-p="tp"></div><div data-p="wh"></div></div></div>`;
}
/* put a part in if it is not what is already there. True when it changed. */
function put(box,html){ if(!box||box._h===html) return false; const old=imgsKeep(box); box.innerHTML=html; imgsBack(box,old); box._h=html; return true; }
function fill(pane,x){
  const p=x.p, hero=$('.pom-hero',pane), fin=p.fin?'1':''; let re=false;
  if(hero.dataset.fin!==fin){ hero.dataset.fin=fin; re=true; }
  put($('[data-p=tk]',hero),p.hero.tk); re=put($('[data-p=rf]',hero),p.hero.rf)||re; re=put($('[data-p=st]',hero),p.hero.st)||re;
  PARTS.forEach(k=>{ if(put($(`[data-p=${k}]`,pane),p[k])&&k==='lu') snug(pane); });
  if(p.sb) ['a','b'].forEach(k=>{ const c=$(`canvas[data-s=${k}]`,hero), l=$(`[data-l=${k}]`,hero), [n,hi,left]=p.sb[k]; if(!c) return;
    c.dataset.n=n; c.dataset.hi=hi?'1':''; l.textContent=left?left+' left to play':'All done'; });
  return re;
}
/* long names give a little on a phone instead of being cut off */
function snug(pane){ if(pane.clientWidth>=WIDE) return; $$('.pom-xp .pom-n',pane).forEach(e=>{ e.style.fontSize=''; let z=13; while(e.scrollWidth>e.clientWidth+.5&&z>10){ z-=.5; e.style.fontSize=z+'px'; } }); }

function talk(el,html){                           // the trash talk box, its draft and caret kept through a repaint
  const box=$('#pom-tt',el); if(!box||box._h===html) return;
  const t=$('#tt-text',box), keep=t?{v:t.value,s:t.selectionStart,e:t.selectionEnd,f:document.activeElement===t}:null;
  box.innerHTML=html; box._h=html; const n=$('#tt-text',box); if(!n||!keep) return; n.value=keep.v;
  if(keep.f){ try{ n.focus({preventScroll:true}); n.setSelectionRange(keep.s,keep.e); }catch(e){} }
}
let RO=null;
function render(el,info,o){
  last={el,info,o};
  const mine=Number(_me&&_me.teamId)||0, xs=panesFor(info,o.games,mine), own=xs.some(x=>x.mine), alive=poAlive(info.season,info.week), idle=!own&&!alive.champ.includes(mine)&&!alive.loser.includes(mine);
  const sig=[info.season,info.week,mine,idle].concat(xs.map(x=>x.key)).join('|'), tt=o.g?ttBoxHTML(fcOppKey(o.oppT),o.oppT.name):'';
  let root=$(':scope>.pom',el); const fresh=!root||root.dataset.sig!==sig;
  if(fresh){
    const was=$('#tt-text',el), keep=was?{v:was.value,f:document.activeElement===was}:null, imgs=imgsKeep(el);
    el.innerHTML=`<div class="pom" data-sig="${takesEsc(sig)}">${idle?'<div class="lr-none fc-bye">You have a bye this week.</div>':''}
      ${xs.length>1?`<div class="fc-dots pom-dots" id="fc-dots">${xs.map((x,i)=>`<button class="fc-dot${i===_fcPane?' on':''}" style="--dc2:${x.p.cls?PINK:GOLD}" onclick="fcGoTo(${i})" aria-label="Matchup ${i+1} of ${xs.length}"></button>`).join('')}</div>`:''}
      <div class="fc-scroll pom-sc0" id="fc-scroll">${xs.map(paneHTML).join('')}</div></div><div id="pom-tt"></div>`;
    root=$(':scope>.pom',el); const sc=$('#fc-scroll',el), P=[...sc.children];
    P.forEach((p,i)=>fill(p,xs[i])); imgsBack(el,imgs);
    talk(el,tt); const n=$('#tt-text',el); if(n&&keep){ n.value=keep.v; if(keep.f) try{ n.focus({preventScroll:true}); }catch(e){} }
    fcBindScroll();
    sc.addEventListener('scroll',()=>lit(sc.children[fcNearest(sc)]),{passive:true});
    root.addEventListener('click',tap);
    const i=Math.min(_fcPane,xs.length-1); if(i>0) sc.scrollLeft=P[i].offsetLeft-sc.offsetLeft;
    fcMarkDots(i); fcFitHeight(); ready().then(()=>lit(P[i]));
    if(RO) RO.disconnect(); RO=window.ResizeObserver?new ResizeObserver(sized):null; if(RO) P.forEach(p=>RO.observe(p));
  } else {
    const P=[...$('#fc-scroll',el).children]; P.forEach((p,i)=>{ if(fill(p,xs[i])&&p.classList.contains('pom-lit')) light(p,0); });
    talk(el,tt); fcFitHeight();
  }
}
/* a tap on a final that can still happen opens it in that pane, and Back puts the race back */
function tap(e){
  const b=e.target.closest('.pom-pr,.pom-back'); if(!b||!last) return;
  const ti=b.dataset.back!=null?Number(b.dataset.back):Number(b.dataset.ti); tapped[ti]=b.dataset.back!=null?null:[Number(b.dataset.a),Number(b.dataset.b)];
  render(last.el,last.info,last.o);
  const top=last.el.closest('.sec'), nav=$('#floatnav'); if(top){ const y=top.getBoundingClientRect().top+scrollY-(nav?nav.getBoundingClientRect().bottom:0); if(y<scrollY) scrollTo({top:y,behavior:'instant'}); }
}

/* ── THE DOT WALL ────────────────────────────────────────────────────────────
   The app's own dot grid behind the top of each pane, with every dot a bulb that
   can be lit. A scene says how bright each bulb is. One loop runs every wall, 24
   times a second, and only those on the screen: a pane swiped away, a section
   folded shut or a hidden tab costs nothing. Reduced motion gets one still. */
const STILL=matchMedia('(prefers-reduced-motion: reduce)').matches, walls=new Set(); let going=false;
function loop(now){ if(!walls.size){ going=false; return; } for(const w of walls) w.tick(now); requestAnimationFrame(loop); }
function stencil(C,R,draw){ const k=4, c=document.createElement('canvas'); c.width=C*k; c.height=R*k; const x=c.getContext('2d',{willReadFrequently:true}); draw(x,k);
  const d=x.getImageData(0,0,C*k,R*k).data, o=new Float32Array(C*R);
  for(let r=0;r<R;r++) for(let q=0;q<C;q++){ let a=0; for(let j=0;j<k;j++) for(let i=0;i<k;i++) a+=d[(((r*k+j)*C*k)+(q*k+i))*4+3]; o[r*C+q]=a/(k*k*255); } return o; }
const glyph=(C,R,ch,cx,cy,size,font)=>stencil(C,R,(x,k)=>{ x.font=font(size*k); x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='#000'; x.fillText(ch,cx*k,cy*k); });
/* scoreboard digits, five bulbs wide and seven tall */
const D57={0:'0e11131519110e',1:'040c040404040e',2:'0e11010204081f',3:'1f02040201110e',4:'02060a121f0202',5:'1f101e0101110e',6:'0608101e11110e',7:'1f010204080808',8:'0e11110e11110e',9:'0e11110f01020c','-':'0000000e000000','.':'00000000000c0c'};
function digits(s){ const g=[]; let w=0; for(const ch of String(s)){ const h=D57[ch]; if(!h) continue; const nar=ch==='.'; g.push({h,nar,x:w}); w+=(nar?3:5)+1; } w=Math.max(1,w-1);
  const m=new Float32Array(w*7); g.forEach(q=>{ for(let r=0;r<7;r++){ const b=parseInt(q.h.substr(r*2,2),16); for(let c=0;c<5;c++) if(b>>(4-c)&1){ const x=q.x+c-(q.nar?1:0); if(x>=0&&x<w) m[r*w+x]=1; } } }); return {w,m}; }
const ez=x=>1-Math.pow(1-Math.max(0,Math.min(1,x)),3), noise=(c,r)=>{ const s=Math.sin(c*127.1+r*311.7)*43758.5453; return s-Math.floor(s); };
function dotWall(cv,o){
  const P=o.pitch, dpr=Math.min(2,devicePixelRatio||1), x=cv.getContext('2d'), L=14, bins=Array.from({length:L+1},()=>[]), base=o.base, rip=[];
  let C=0,R=0,st={},bg=null,Fd=null,t0=performance.now()-(o.from||0)*1000,prev=0;
  const size=()=>{ const w=cv.offsetWidth, h=cv.offsetHeight; if(!w||!h) return false; C=Math.ceil(w/P); R=Math.ceil(h/P); cv.width=Math.round(w*dpr); cv.height=Math.round(h*dpr); st=o.setup?o.setup(C,R):{};
    const mid=P/2-.5; Fd=new Float32Array(C*R); bg=document.createElement('canvas'); bg.width=cv.width; bg.height=cv.height; const y=bg.getContext('2d'); y.setTransform(dpr,0,0,dpr,0,0); y.fillStyle=o.color();
    for(let r=0;r<R;r++) for(let c=0;c<C;c++){ const f=o.fade?o.fade(c,r):1; Fd[r*C+c]=f; if(f>.03){ y.globalAlpha=base*f; y.fillRect(c*P+mid,r*P+mid,1,1); } } return true; };
  const paint=t=>{ x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,cv.width,cv.height); x.drawImage(bg,0,0); x.setTransform(dpr,0,0,dpr,0,0); for(const b of bins) b.length=0; const f=o.frame?o.frame(t,C):null;
    for(let r=0;r<R;r++) for(let c=0;c<C;c++){ const fd=Fd[r*C+c]; if(fd<.03) continue; let b=o.scene(c,r,t,C,R,st,f);
      for(const q of rip){ const d=Math.hypot(c-q.x,r-q.y), w=(t-q.t)*34; if(Math.abs(d-w)<3) b+=(1-Math.abs(d-w)/3)*Math.max(0,1-w/34); }
      const n=Math.round(Math.max(0,Math.min(1,b))*fd*L); if(n>0) bins[n].push(c,r); }
    x.fillStyle=o.color(); for(let n=1;n<=L;n++){ const b=n/L, s=1+b*(P*o.fill-1), p=(P-s)/2, a=bins[n]; x.globalAlpha=Math.min(1,base+.1+b*.9); for(let i=0;i<a.length;i+=2) x.fillRect(a[i]*P+p,a[i+1]*P+p,s,s); } x.globalAlpha=1; };
  const api={tick(now){ if(!cv.isConnected){ walls.delete(api); return; } if(now-prev<1000/24-3||cv.closest('.sec.shut')) return;
      const v=cv.getBoundingClientRect(); if(!v.width||v.bottom<0||v.top>innerHeight||v.right<1||v.left>innerWidth-1) return; if(!C&&!size()) return;
      prev=now; const t=(now-t0)/1000; if(o.rest&&o.rest(t)) return; paint(t); },
    still(){ if(size()) paint(40); }, stop(){ walls.delete(api); },
    ping(px,py){ const r=cv.getBoundingClientRect(); rip.push({x:(px-r.left)/P,y:(py-r.top)/P,t:(performance.now()-t0)/1000}); if(rip.length>4) rip.shift(); }};
  if(STILL) requestAnimationFrame(()=>api.still()); else { walls.add(api); if(!going){ going=true; requestAnimationFrame(loop); } }
  return api;
}
let fonts=null;
const ready=()=>fonts||(fonts=document.fonts&&document.fonts.load?Promise.all([document.fonts.load('900 40px "Font Awesome 6 Free"',''),document.fonts.load('700 100px "DM Sans"','3579')]).catch(()=>{}):Promise.resolve());

/* the pane that is on the screen, the first time it is and when its size changes */
function lit(pane){ if(!pane||pane.classList.contains('pom-lit')) return; pane.classList.add('pom-lit'); light(pane,0); }
function sized(es){ requestAnimationFrame(fcFitHeight); es.forEach(e=>{ const p=e.target, h=$('.pom-hero',p); if(!h||!p.classList.contains('pom-lit')) return; const k=h.offsetWidth+'x'+h.offsetHeight; if(p._sz&&p._sz!==k) light(p,6); }); if(innerWidth!==sized.w){ sized.w=innerWidth; es.forEach(e=>snug(e.target)); } }
sized.w=innerWidth;

/* the trophy fills up as the rounds go by, and so does the toilet */
function light(pane,from){
  const hero=$('.pom-hero',pane), K=KD[hero.dataset.k], ti=!pane.classList.contains('pom-last'), fin=hero.dataset.fin==='1', big=pane.clientWidth>=WIDE, P=big?7:5, cv=$('.pom-wall',hero), ref=$(fin?'.pom-wn':'.pom-st',hero); if(!ref) return;
  pane._sz=hero.offsetWidth+'x'+hero.offsetHeight; (pane._w||[]).forEach(w=>w.stop()); const col=ti?GOLD:PINK;
  const hr=hero.getBoundingClientRect(), rr=ref.getBoundingClientRect(), cy=(rr.top-hr.top+rr.height/2)/P, cx=hr.width/2/P, gs=(fin?(big?250:208):(big?210:146))/P, bot=(rr.bottom-hr.top)/P, gx=K.num?cx-(fin?gs*.2:0):cx-(fin&&!ti?gs*.1:0);
  const conf=Array.from({length:(big?130:64)*(K.big?1:.35)|0},(_,i)=>({x:noise(i,3),s:7+noise(i,5)*13,o:noise(i,7)*60,w:noise(i,11)*6}));
  const main=dotWall(cv,{pitch:P,color:()=>col,base:.2,fill:.74,from,
    setup:(C,R)=>{ const A=new Float32Array(C*R), D=new Float32Array(C*R); for(let r=0;r<R;r++) for(let c=0;c<C;c++){ A[r*C+c]=Math.atan2(r-cy,c-cx); D[r*C+c]=Math.hypot(c-cx,r-cy); }
      return {A,D,g:K.num?glyph(C,R,String(K.num),gx,cy+gs*.07,gs*1.28,z=>`700 ${z}px "DM Sans"`):glyph(C,R,ti?'':'',gx,cy+(fin?gs*.02:0),gs,z=>`900 ${z}px "Font Awesome 6 Free"`)}; },
    fade:(c,r)=>r<bot-6?1:Math.max(0,1-(r-bot+6)/(fin?26:16)),
    frame(t,C){ const g=new Map(); if(fin&&t>1.4) conf.forEach(q=>{ const y=((t-1.4)*q.s*(ti?1:1.7)+q.o)%(bot+26)-4, x=q.x*C+(ti?Math.sin(t*1.6+q.w)*2.2:0); g.set(Math.round(y)*1000+Math.round(x),1);
        if(!ti){ g.set(Math.round(y-1)*1000+Math.round(x),.6); g.set(Math.round(y-2)*1000+Math.round(x),.3); } }); return g; },
    scene(c,r,t,C,R,s,g){ const i=r*C+c, up=ez(t*1.5-(fin?.2:.1)-(1-r/bot)*.55); let v=s.g[i], b=0;
      if(K.lv&&v>.1){ const lv=K.lv+(fin?(K.nx-K.lv)*ez((t-1.3)*.7):0), h=(cy+gs*.5-r)/gs; if(lv<1&&h>lv+Math.sin(c*.55+t*2.2)*.018) v*=.5; }
      const beam=(sx,sy,tx,ty,q0,qk,a)=>{ const lx=tx-sx, ly=ty-sy, L=Math.hypot(lx,ly), u=((c-sx)*lx+(r-sy)*ly)/L, w=Math.abs((c-sx)*ly-(r-sy)*lx)/L, q=q0+u*qk; return u>0&&w<q?a*(1-w/q)*(1-u/L*(ti?.5:0)):0; };
      if(ti){
        if(fin) b=Math.max(0,Math.sin(s.A[i]*9+t*.55))*.42*Math.max(0,1-s.D[i]/(gs*1.75))*ez(t-.8);
        else for(const q of [-1,1]) b+=beam(cx+q*cx*1.05,-4,cx+Math.sin(t*.55+q*1.3)*cx*.75,bot+6,3,.13,K.lv<1?.2:.34);
        if(v>.02&&s.g[i]>.1){ const sw=((c+r*.6)-(t*26)%(C*2.6)+C*.5); b=Math.max(b,v*(.8+(Math.abs(sw)<4?.2:0)+(noise(c,r)>.93?.3*Math.max(0,Math.sin(t*2.4+c)):0))); }
      } else {
        const bad=Math.floor(t*9), fl=(noise(bad,2)>.9||((t%5.2)>4.1&&noise(bad,9)>.45))?.35:1;
        if(fin) b=Math.max(0,Math.sin(s.A[i]*3+s.D[i]*.36+t*3.4))*.4*Math.max(0,1-s.D[i]/(gs*1.55))*ez(t-1.8); else b=beam(cx*.2,-4,cx*.95,bot,3,.2,(K.lv<1?.18:.3)*fl);
        if(s.g[i]>.1) b=Math.max(b,noise(c,r)>.982?.04:v*(fin?.82:.78*fl));
      }
      const q=g.get(r*1000+c); if(q) b=Math.max(b,q*(ti?1:.75)); return b*up; }});
  pane._w=[main]; hero.onclick=e=>{ if(!e.target.closest('button,a')) main.ping(e.clientX,e.clientY); };
  $$('.pom-sb canvas',hero).forEach(c=>{ let shown='';                     // it counts up the first time, then just changes
    pane._w.push(dotWall(c,{pitch:c.offsetWidth>160?6.6:c.offsetWidth<140?4.5:5,color:()=>c.dataset.hi?col:'#CFCFCB',base:.16,fill:.82,from,setup:()=>{ shown=''; return {}; },
      rest:t=>{ const k=c.dataset.n+c.dataset.hi; if(t>1.8&&shown===k) return true; if(t>1.7) shown=k; return false; },
      frame(t){ const z=ez(t/1.6), n=c.dataset.n||'0.0'; return digits(z>=1?n:(parseFloat(n)*z).toFixed(1)); },
      scene(c2,r2,t,C,R,s,d){ const x=c2-Math.floor((C-d.w)/2), y=r2-Math.floor((R-7)/2); return x>=0&&x<d.w&&y>=0&&y<7&&d.m[y*d.w+x]?1:0; }})); });
}

window.pomOn=on;
window.pomRender=render;
/* what Who to Root For (rootfor.js) reads a week with */
window.pomKit={side,slate,put,crest,chip,sh,list,nm,ab,f1,pc,od,et,tm,day,photo};
/* the card's own name and icon, for as long as these are in it */
window.pomHead=function(yes){
  const h=$('#fc-sec>.sec-head'), i=h&&$(':scope>i',h); if(!h||!i) return; const t=yes?'Playoff Matchups':'Your Forecast';
  i.className='fa '+(yes?'fa-trophy':'fa-chart-line'); const n=[...h.childNodes].find(q=>q.nodeType===3&&q.data.trim()); if(n&&n.data!==t) n.data=t;
  h.parentNode.dataset.wm=yes?'':''; h.parentNode.classList.toggle('pom-in-sec',!!yes);
};
})();
