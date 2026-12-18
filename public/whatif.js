/* WHAT IF (12-16). Your season on somebody else's schedule, and the moves that
   decided weeks. The regular season is over, so every number here is settled:
   it all comes out of one small file, asked for the first time the page opens.
   Nothing on this page reads or writes the database. */
(function(){
const FILE='/data/whatif-2026.json', NOW=2026;
let D=null, busy=false, failed=false, me=null, yr=NOW, sel=null, wkOpen=false, side='best', tab='bad', kind='all', all=false;
const $=q=>document.querySelector(q), esc=s=>takesEsc(String(s==null?'':s)), f1=x=>(Math.round(x*10)/10).toFixed(1), s=n=>Math.abs(n)===1?'':'s';
const S=()=>D.S[yr], cur26=()=>yr===NOW&&Number(ALL_SEASONS[ALL_SEASONS.length-1])===NOW,   // the names and crests of today are 2026's only until the league moves on
  live=t=>cur26()&&typeof _teams!=='undefined'&&_teams.find(x=>Number(x.id)===Number(t));
const N=t=>(live(t)||{}).name||(S().t[t]||[])[0]||'', A=t=>(live(t)||{}).abbrev||(S().t[t]||[])[1]||'';
/* this year's crest is the live one; an old season wears the crest it had */
function crest(t,n){ const o=S().t[t]||[], cur=_logoMap[t]; let u=cur26()?cur:o[2]?'/data/logos/'+o[2]:null;
  if(!u&&!cur26()){ const c=_teams.find(x=>Number(x.id)===Number(t)); if(c&&c.abbrev===o[1]) u=cur; }
  return avatarCore(N(t),Number(t),u||null,n,4); }
/* team a's scores against team b's opponents; the week b played a, a plays b */
function swap(a,b){ const g=S().g, r=[]; for(const w in g){ if(!g[w][a]||!g[w][b]) continue; const pa=g[w][a][0]; let o=a===b?g[w][a][1]:g[w][b][1]; if(o===a) o=b; const q=g[w][o]; if(!q) continue; r.push({w:+w,pa,o,po:q[0],x:pa>q[0]?1:pa<q[0]?-1:0}); } return r; }
const rec=r=>[r.filter(x=>x.x>0).length,r.filter(x=>x.x<0).length], dash=x=>x[0]+'–'+x[1];
const mine=()=>{ const t=(typeof _me!=='undefined'&&_me&&_me.teamId)||null; return t==null?null:Number(t); };
const ids=()=>Object.keys(S().t).map(Number);

/* a player's picture comes straight from ESPN. A defense is its team's badge; a replacement is nobody in particular */
const NFL={1:'atl',2:'buf',3:'chi',4:'cin',5:'cle',6:'dal',7:'den',8:'det',9:'gb',10:'ten',11:'ind',12:'kc',13:'lv',14:'lar',15:'mia',16:'min',17:'ne',18:'no',19:'nyg',20:'nyj',21:'phi',22:'ari',23:'pit',24:'lac',25:'sf',26:'sea',27:'tb',28:'wsh',29:'car',30:'jax',33:'bal',34:'hou'};
const face=(p,dim)=>{ const u=!p?'':p<0?'https://a.espncdn.com/combiner/i?img=/i/teamlogos/nfl/500/'+NFL[-p-16000]+'.png&w=96':headshotURL(p,40); return `<span class="wi-pf${p<0?' d':''}${dim?' dim':''}"><i class="fa fa-user"></i>${u?`<img src="${u}" alt="" loading="lazy" decoding="async" onerror="this.remove()">`:''}</span>`; };
const pn=x=>(x[0]?D.P[x[0]]:'Replacement').replace(' D/ST','\u00a0D/ST'), pts=x=>f1(x).replace('-','−'), sg=n=>(n<0?'−':'+')+f1(Math.abs(n)), LL=a=>a.length<2?a[0]||'nobody':a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const REPL={QB:'QB18',RB:'RB24',WR:'WR36',TE:'TE18',K:'K12','D/ST':'D/ST12'}, KN={bench:'Lineups',trade:'Trades',pick:'Pickups',drop:'Drops',draft:'Draft'};
const RATE=()=>D.R, tag=(c,i,t)=>`<span class="wi-tag ${c}"><i class="fa ${i}"></i>${t}</span>`;

function head(){ const ts=ids().sort((a,b)=>N(a).localeCompare(N(b)));
  return `<div class="wi-who"><label>${crest(me,28)}<select id="wi-t" aria-label="Team">${ts.map(t=>`<option value="${t}" ${t===me?'selected':''}>${esc(N(t))}</option>`).join('')}</select><i class="fa fa-chevron-down"></i></label><label><select id="wi-y" aria-label="Season">${Object.keys(D.S).map(Number).sort((a,b)=>b-a).map(y=>`<option ${y===yr?'selected':''}>${y}</option>`).join('')}</select><i class="fa fa-chevron-down"></i></label></div>`; }

function secA(){ const real=swap(me,me), R=rec(real), o=ids().filter(t=>t!==me).map(t=>({t,r:swap(me,t)})).map(x=>({...x,c:rec(x.r)})).sort((a,b)=>b.c[0]-a.c[0]||(A(a.t)<A(b.t)?-1:1));
  if(sel==null||sel===me||!o.some(x=>x.t===sel)) sel=o[0].t;
  const cur=o.find(x=>x.t===sel), d=cur.c[0]-R[0], av=o.reduce((q,x)=>q+x.c[0],0)/o.length, lk=R[0]-av, G=R[0]+R[1]||1, was=w=>(real.find(z=>z.w===w)||{x:0}).x;
  const rows=[...o,{t:me,c:R,me:1}].sort((a,b)=>b.c[0]-a.c[0]||(b.me||0)-(a.me||0)), L=x=>x>0?'W':x<0?'L':'T';
  const cells=(l,ch)=>l.map(q=>`<i class="${q.x>0?'w':'l'}${ch&&was(q.w)!==q.x?' ch':''}">${L(q.x)}</i>`).join('');
  return `<div class="sec wm" data-wm="&#xf074;" id="wi-a"><div class="sec-head"><i class="fa fa-shuffle"></i>Schedule Swap</div><div class="wi-g"><div>
   <div class="wi-res"><span class="n">${dash(cur.c)}</span><span class="d"><b class="${d>0?'wi-up':d<0?'wi-dn':'wi-eq'}">${d>0?'+'+d+' win'+s(d):d<0?'−'+(-d)+' win'+s(d):'No change'}</b><span class="on">${crest(sel,22)}${esc(A(sel))} schedule</span></span></div>
   <div class="wi-st" style="--n:${cur.r.length}" role="img" aria-label="${`Real ${dash(R)}, with ${esc(A(sel))}’s schedule ${dash(cur.c)}`}"><span>Real</span>${cells(real)}<span>Swap</span>${cells(cur.r,1)}<span>Week</span>${cur.r.map(q=>`<em>${q.w}</em>`).join('')}</div>
   <div class="wi-3 sm"><div><span class="wi-lab">Real wins</span><b>${R[0]}</b></div><div><span class="wi-lab">Average</span><b>${av.toFixed(1)}</b></div><div><span class="wi-lab">Luck</span><b class="${lk>=.75?'wi-up':lk<=-.75?'wi-dn':''}">${sg(lk)}</b></div></div></div>
   <div class="wi-list">${rows.map(x=>`<button type="button" ${x.me?'class="me" tabindex="-1" aria-disabled="true"':`data-wt="${x.t}" class="${x.t===sel?'on':''}" aria-pressed="${x.t===sel}"`}>${crest(x.t,28)}<span class="ab">${x.me?'Real':esc(A(x.t))}</span><span class="br"><i style="width:${x.c[0]/G*100}%"></i></span><span class="rc">${dash(x.c)}</span></button>`).join('')}</div></div>
   <button type="button" class="wi-tog" data-ww aria-expanded="${wkOpen}">${wkOpen?'Hide scores':'Show scores'}</button>${wkOpen?`<div class="wi-wk">${cur.r.map(x=>{ const q=was(x.w), fl=q!==x.x;
     return `<div class="r ${fl?'fl '+(x.x>0?'w':'l'):''}"><span class="wi-lab">W${x.w}</span><span class="s"><b>${f1(x.pa)}</b>–${f1(x.po)} <span class="o">${esc(A(x.o))}</span></span>${crest(x.o,24)}<span class="t">${fl?L(q)+' → '+L(x.x):L(x.x)}</span></div>`; }).join('')}</div>`:''}</div>`; }

/* ONE MOVE AWAY: the weeks one move turns, and the move. Each bar has to pass the mark, which is what the week was lost or won by. */
function turned(x,z,up,max){ const on=l=>LL(l.map(q=>esc(pn(q))+'\u00a0'+pts(q[1]))), by=Math.abs(z.d);
  const h=x.k==='bench'?`Start ${up?x.who:x.x} over ${up?x.x:x.who}`:x.k==='drop'?'Keep '+x.who:x.k==='pick'?`Skip the ${x.who} pickup`:(()=>{ const l=(x.nx||[]).filter(q=>q.a<=z.w); return `Skip the ${LL([...(x.who.length?x.who:x.x),...l.flatMap(q=>q.gv.map(p=>p.who))])} trade${l.length?'s':''}`; })();
  return `<div class="mv on"><span class="pp">${face(z.i[0]&&z.i[0][0])}${face(z.u[0]&&z.u[0][0],1)}</span><div><div class="h">${esc(h)}</div><div class="x">${x.k==='bench'?`${pts(z.i[0][1])} over ${pts(z.u[0][1])}`:`${on(z.i)} over ${on(z.u)}`}</div>${x.po||x.lg?`<div class="tg">${x.po?tag(up?'up':'dn','fa-trophy',up?'Makes the playoffs':'Misses the playoffs'):''}${x.lg?tag('','fa-dice','Long shot'):''}</div>`:''}<div class="wb ${up?'up':'dn'}"><i style="width:${by/max*100}%"></i><u style="left:${z.m/max*100}%"></u></div></div><div class="v"><b class="${up?'wi-up':'wi-dn'}">${sg(z.d)}</b><small>points</small></div></div>`; }
function secB(){ const M=D.M[me]; if(yr!==NOW||!M) return '';
  const n={best:M.best[0]-M.r[0],worst:M.r[0]-M.worst[0]}; if(!n[side]) side=side==='best'?'worst':'best';
  const up=side==='best', by={}; (up?M.bad:M.good).forEach(x=>(x.z||[]).forEach(z=>(by[z.w]=by[z.w]||[]).push([x,z])));
  const tile=(k,t,c)=>`<button type="button" data-wside="${k}" class="${side===k?'on':''}" aria-pressed="${side===k}" ${n[k]?'':'disabled'}><span class="wi-lab">${t}</span><b class="${c}">${dash(M[k])}</b></button>`;
  return `<div class="sec wm" data-wm="&#xf126;" id="wi-b"><div class="sec-head"><i class="fa fa-code-branch"></i>One Move Away</div><div class="wi-3">${tile('worst','Worst','wi-dn')}<div class="m"><span class="wi-lab">Real</span><b>${dash(M.r)}</b></div>${tile('best','Best','wi-up')}</div>
   ${n[side]?`<div class="wi-ws">${Object.keys(by).map(Number).sort((a,b)=>a-b).map(w=>{ const l=by[w].sort((a,b)=>(a[0].lg?1:0)-(b[0].lg?1:0)||(b[0].po?1:0)-(a[0].po?1:0)||(b[0].k==='bench')-(a[0].k==='bench')||Math.abs(b[1].d)-Math.abs(a[1].d)), z=l[0][1], max=Math.max(...l.map(q=>Math.abs(q[1].d)),z.m)*1.02;
     return `<div class="wi-w"><div class="hd"><b>Week ${w}</b>${crest(z.o,24)}<span><u></u>${up?'Lost':'Won'} by ${f1(z.m)}</span><em class="${up?'up':'dn'}">${up?'L → W':'W → L'}</em></div>${l.map(q=>turned(q[0],q[1],up,max)).join('')}</div>`; }).join('')}</div>`:'<p class="wi-p wi-last">No week came down to one move.</p>'}</div>`; }

/* ALL MOVES, scored the way the app scores them, in lineup points:
     lineups  every close call, right or wrong (Lineup IQ)
     trades   Trade ROI's own numbers: each man against that team's next man up, and money at the league rate. Trades linked by a player
              who came in one and left in the next are one trade: everything given up, everything that came back. The man in
              the middle can help it, never hurt it
     pickups  Waiver ROI: starts against a replacement, less the overbid, and the same for what he was traded for
     drops    the weeks he'd have started for you, against a replacement
     draft    the Draft Report's score */
const worth=x=>x.k==='drop'?-x.vs:x.k==='draft'?x.sc:x.d;
function mv(x,bad,max){ const n=x.k==='bench'&&bad?-x.d:worth(x), idle=x.k==='pick'&&!x.st&&!x.nx, F=x.full||x, gets=q=>LL([...q.gv.map(p=>p.who),...(q.cg?['$'+q.cg]:[])]), trade=x.k==='trade';
  const h=x.k==='bench'?(bad?`Sat ${x.who} for ${x.x}`:`Started ${x.who} over ${x.x}`):x.k==='pick'?'Added '+x.who:x.k==='drop'?'Dropped '+x.who:x.k==='draft'?'Drafted '+x.who:`Traded ${LL([...F.sv.map(p=>p.who),...(F.cs?['$'+F.cs]:[])])} for ${gets(F)}`;
  const t=x.k==='bench'?`Week ${x.w}, ${pts(x.b)} over ${pts(x.a)}`:x.k==='pick'?`Week ${x.w}, $${x.bid}, ${x.st?x.st+' start'+s(x.st):'never started'}`:x.k==='drop'?`Week ${x.w}, ${x.hw} start${s(x.hw)} if kept`:x.k==='draft'?`Pick ${x.ov}, finished ${x.pos}${x.fp}`:x.full?`Week${s(F.ws.length)} ${LL(F.ws)}, via ${LL(F.via.map(p=>p.who))}`:`${x.when}, with ${x.o}`;
  const lab=x.k==='bench'?'points':x.k==='drop'?'vs '+REPL[x.pos]:x.k==='draft'?'vs pick':idle?'overbid':'net', wk=x.k==='bench'?[x.w]:x.wk||[];
  const one=(l,ps,c,r,gave)=>ps.length||c?`<span>${l}</span>${ps.map(p=>{ const v=gave?-p.v:p.v; return `<i>${face(p.p)}<em>${esc(p.who)}<small>${p.n} start${s(p.n)}${gave?' if kept':p.ln?' vs '+REPL[p.s]:''}</small></em><b class="${v>0?'wi-up':v<0?'wi-dn':''}">${v?sg(v):'0'}</b></i>`; }).join('')}${c?`<i><span class="wi-pf"><i class="fa fa-dollar-sign"></i></span><em>$${c}</em><b class="${gave?'wi-dn':'wi-up'}">${sg(gave?-c*r:c*r)}</b></i>`:''}`:'';
  const then=(x.nx||[]).map(q=>one(`Week ${q.w}, ${esc(q.f)} for`,q.gv,q.cg,RATE())+one('With',q.sv,q.cs,RATE(),1)).join('');
  const via=(F.via||[]).map(p=>`<i>${face(p.p)}<em>${esc(p.who)}<small>${p.n} start${s(p.n)}${p.v>0?'':p.n?', not counted':''}</small></em><b class="${p.v>0?'wi-up':''}">${p.v>0?sg(p.v):p.n?'–':'0'}</b></i>`).join('');
  const how=trade?one('Got vs next man up',F.gv,F.cg,x.rate)+one('Gave',F.sv,F.cs,x.rate,1)+(via?'<span>Via</span>'+via:''):x.k==='pick'&&!idle?(x.st?one('Started',[{who:x.who,p:x.pid,s:x.pos,n:x.st,v:x.vs,ln:1}]):'')+`<span>Overbid</span><i><span class="wi-pf"><i class="fa fa-dollar-sign"></i></span><em>$${x.om}<small>over the next bid</small></em><b class="wi-dn">${sg(-x.oc)}</b></i>`+then:'';
  const tags=(trade?[]:x.nx||[]).map(q=>tag('','fa-right-left','Then '+esc(gets(q)))).join('')+(x.flip?tag(bad?'dn':'up',bad?'fa-xmark':'fa-check',`${bad?'Lost':'Won'} week${s(wk.length)} ${LL(wk)}`):'')+(x.po?tag(bad?'dn':'up','fa-trophy',bad?'Missed the playoffs':'Made the playoffs'):'');
  return {po:0,size:Math.abs(n),h:`<div class="mv${how?' td':''}">${trade?`<span class="pp">${face((F.gv[0]||{}).p)}${face((F.sv[0]||{}).p,1)}</span>`:x.k==='bench'?`<span class="pp">${face(x.pid)}${face(x.xid,1)}</span>`:`<span class="pp one">${face(x.pid)}</span>`}<div><div class="h">${esc(h)}</div><div class="x">${esc(t)}</div>${tags?`<div class="tg">${tags}</div>`:''}<div class="wb ${bad?'dn':'up'}"><i style="width:${Math.min(100,Math.abs(n)/max*100)}%"></i></div>${how?`<details><summary>${trade?'Both sides':'Breakdown'}<i class="fa fa-chevron-down"></i></summary><div class="tr">${how}</div></details>`:''}</div><div class="v"><b>${sg(n)}</b><small>${lab}</small></div></div>`}; }
function secC(){ const M=D.M[me]; if(yr!==NOW||!M) return ''; const bad=tab==='bad', you=me===mine();
  const l0=(bad?M.bad:M.good).filter(x=>!x.lg&&!x.in&&(x.flip||Math.abs(worth(x))>=3)), f0=l0.filter(x=>kind==='all'||x.k===kind), max=Math.max(1,...f0.map(x=>Math.abs(worth(x)))), f=f0.map(x=>mv(x,bad,max)).sort((a,b)=>b.size-a.size), sh=all?f:f.slice(0,6), tb=(k,t)=>`<button type="button" data-wtab="${k}" class="${tab===k?'on':''}" aria-pressed="${tab===k}">${t}</button>`;
  return `<div class="sec wm" data-wm="&#xf24e;" id="wi-c"><div class="sec-head"><i class="fa fa-scale-unbalanced"></i>All Moves</div><div class="wi-tabs">${tb('bad',you?'Cost you':'Cost them')}${tb('good','Paid off')}</div><div class="wi-sub">${['all',...Object.keys(KN)].map(k=>`<button type="button" data-wk="${k}" class="${kind===k?'on':''}" aria-pressed="${kind===k}">${k==='all'?'All':KN[k]}</button>`).join('')}</div><div class="wi-mv">${sh.map(x=>x.h).join('')||`<p class="wi-p wi-last">${kind==='all'?'No moves':'No '+(kind==='draft'?'draft picks':KN[kind].toLowerCase())} ${bad?(you?'cost you':'cost them'):'paid off'}.</p>`}</div>${f.length>6?`<button type="button" class="wi-tog" data-wall>${all?'Show fewer':`Show all ${f.length}`}</button>`:''}</div>`; }

function draw(){ const el=$('#whatif-body'); if(!el) return;
  if(!D){ el.innerHTML=failed?'<div class="sec"><p class="wi-p wi-last">This page couldn’t load. Pull to refresh and try again.</p></div>':'<div class="tab-loading" style="padding:22px"><i class="fa fa-circle-notch fa-spin"></i></div>'; return; }
  if(me==null||!S().t[me]){ const m=mine(); me=m!=null&&S().t[m]?m:ids().map(t=>{ const r=swap(t,t); return [t,rec(r)[0],r.reduce((q,x)=>q+x.pa,0)]; }).sort((a,b)=>b[1]-a[1]||b[2]-a[2])[0][0]; }
  el.innerHTML=head()+secA()+secB()+secC(); }
/* only the part that was tapped, so the page never jumps under a thumb */
function part(id,html){ const n=$(id); if(!n) return draw(); const f=document.activeElement, k=f&&n.contains(f)?[...f.attributes].find(a=>/^data-w/.test(a.name)):null; n.outerHTML=html; if(k){ const b=document.querySelector(`${id} [${k.name}${k.value?`="${k.value}"`:''}]`); if(b) b.focus({preventScroll:true}); } }

/* open on a given team, this season (the awards ballot's source links); the tab's own render follows */
window.whatIfShow=function(t){ me=Number(t); yr=NOW; sel=null; wkOpen=false; all=false; side='best'; tab='bad'; };
window.renderWhatIf=function(){ draw(); if(D||busy) return; busy=true; failed=false;
  fetch(FILE).then(r=>{ if(!r.ok) throw 0; return r.json(); }).then(j=>{ D=j; }).catch(()=>{ failed=true; }).finally(()=>{ busy=false; draw(); }); };
document.addEventListener('change',e=>{ if(e.target.id==='wi-t'){ me=+e.target.value; sel=null; wkOpen=false; all=false; side='best'; draw(); const n=$('#wi-t'); if(n) n.focus({preventScroll:true}); } if(e.target.id==='wi-y'){ yr=+e.target.value; sel=null; wkOpen=false; draw(); const n=$('#wi-y'); if(n) n.focus({preventScroll:true}); } });
document.addEventListener('click',e=>{ if(!D||!e.target.closest||!e.target.closest('#whatif-body')) return; const c=q=>e.target.closest(q); let b;
  if(b=c('[data-wt]')){ sel=+b.dataset.wt; return part('#wi-a',secA()); }
  if(c('[data-ww]')){ wkOpen=!wkOpen; return part('#wi-a',secA()); }
  if(b=c('[data-wside]')){ side=b.dataset.wside; return part('#wi-b',secB()); }
  if(b=c('[data-wtab]')){ tab=b.dataset.wtab; all=false; return part('#wi-c',secC()); }
  if(b=c('[data-wk]')){ kind=b.dataset.wk; all=false; return part('#wi-c',secC()); }
  if(c('[data-wall]')){ all=!all; return part('#wi-c',secC()); } });
})();
