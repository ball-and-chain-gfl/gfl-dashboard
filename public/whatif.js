/* WHAT IF (12-16). Your season on somebody else's schedule, and the moves that
   decided weeks. The regular season is over, so every number here is settled:
   it all comes out of one small file, asked for the first time the page opens.
   Nothing on this page reads or writes the database. */
(function(){
const FILE='/data/whatif-2026.json', NOW=2026;
let D=null, busy=false, failed=false, me=null, yr=NOW, sel=null, wkOpen=false, tab='bad', kind='all', all=false;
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
/* the page talks to you about your team and about "them" for anyone else's */
const pv=t=>me===mine()?t:t.replace(/\b(to|for|cost|helped|won|puts?|keeps?)( ?)you\b/gi,'$1$2them').replace(/\bYou\b/g,'They').replace(/\byou\b/g,'they').replace(/\bYour\b/g,'Their').replace(/\byour\b/g,'their');
const ids=()=>Object.keys(S().t).map(Number);

function head(){ const ts=ids().sort((a,b)=>N(a).localeCompare(N(b)));
  return `<div class="wi-who"><label>${crest(me,28)}<select id="wi-t" aria-label="Team">${ts.map(t=>`<option value="${t}" ${t===me?'selected':''}>${esc(N(t))}</option>`).join('')}</select><i class="fa fa-chevron-down"></i></label><label><select id="wi-y" aria-label="Season">${Object.keys(D.S).map(Number).sort((a,b)=>b-a).map(y=>`<option ${y===yr?'selected':''}>${y}</option>`).join('')}</select><i class="fa fa-chevron-down"></i></label></div>`; }

function secA(){ const real=swap(me,me), R=rec(real), o=ids().filter(t=>t!==me).map(t=>({t,r:swap(me,t)})).map(x=>({...x,c:rec(x.r)})).sort((a,b)=>b.c[0]-a.c[0]||(A(a.t)<A(b.t)?-1:1));
  if(sel==null||sel===me||!o.some(x=>x.t===sel)) sel=o[0].t;
  const cur=o.find(x=>x.t===sel), d=cur.c[0]-R[0], av=o.reduce((q,x)=>q+x.c[0],0)/o.length, lk=R[0]-av, G=R[0]+R[1]||1;
  const rows=[...o,{t:me,c:R,me:1}].sort((a,b)=>b.c[0]-a.c[0]||(b.me||0)-(a.me||0));
  return `<div class="sec wm" data-wm="&#xf074;" id="wi-a"><div class="sec-head"><i class="fa fa-shuffle"></i>Schedule Swap</div><div class="wi-g"><div><p class="wi-p">Same scores every week, somebody else’s opponents. Tap a team to take their schedule.</p>
   <div class="wi-res"><span class="n">${dash(cur.c)}</span><span class="d"><b class="${d>0?'wi-up':d<0?'wi-dn':'wi-eq'}">${d>0?'+'+d+' win'+s(d):d<0?'−'+(-d)+' win'+s(d):'No change'}</b>with ${esc(N(sel))}’${/s$/i.test(N(sel))?'':'s'} schedule</span></div>
   <p class="wi-cap">${pv(`You really went <b>${dash(R)}</b>. Across everyone’s schedules you’d average ${av.toFixed(1)} wins, so yours ${lk>=.75?`<b class="wi-up">helped you by about ${lk.toFixed(1)}</b>`:lk<=-.75?`<b class="wi-dn">cost you about ${(-lk).toFixed(1)}</b>`:'was about fair'}.`).replace('so yours',me===mine()?'so yours':'so theirs')}</p></div>
   <div class="wi-list">${rows.map(x=>`<button type="button" ${x.me?'class="me" tabindex="-1" aria-disabled="true"':`data-wt="${x.t}" class="${x.t===sel?'on':''}" aria-pressed="${x.t===sel}"`}>${crest(x.t,28)}<span class="ab">${x.me?'Real':esc(A(x.t))}</span><span class="br"><i style="width:${x.c[0]/G*100}%"></i></span><span class="rc">${dash(x.c)}</span></button>`).join('')}</div></div>
   <button type="button" class="wi-tog" data-ww aria-expanded="${wkOpen}">${wkOpen?'Hide the weeks':'Show every week'}</button>${wkOpen?`<div class="wi-wk">${cur.r.map(x=>{ const q=real.find(z=>z.w===x.w), was=q?q.x:0, fl=was!==x.x;
     return `<div class="r ${fl?'fl '+(x.x>0?'w':'l'):''}"><span class="wi-lab">W${x.w}</span><span class="s"><b>${f1(x.pa)}</b>–${f1(x.po)} <span class="o">${esc(A(x.o))}</span></span>${crest(x.o,24)}<span class="t">${fl?(was>0?'W':'L')+' → '+(x.x>0?'W':'L'):x.x>0?'W':'L'}</span></div>`; }).join('')}</div>`:''}</div>`; }

const DS=n=>/D\/ST/.test(n), LL=a=>a.length<2?a[0]||'nobody':a.slice(0,-1).join(', ')+' and '+a[a.length-1], KN={bench:'Lineup',trade:'Trade',pick:'Pickup',drop:'Drop',draft:'Draft'};
/* one side of a trade, each man against a replacement */
const sg=n=>(n<0?'−':'+')+f1(Math.abs(n)), side=(l,ps,c,r,got)=>`<div class="tr"><span>${l}</span>${[...ps.map(p=>`<i>${esc(p.who)}<b>${p.n?sg(p.v):'0'}</b><small>${p.n?p.n+' start'+s(p.n):got?'never started':'wouldn’t have started'}</small></i>`),...(c?[`<i>$${c}<b>${sg(c*r)}</b><small>at our going rate</small></i>`]:[])].join('')||'<i>Nobody</i>'}</div>`;
function mv(x,bad){ const w=x.k==='bench'?(x.flip?1:0):(x.wk||[]).length, dw=w?` ${bad?'Cost you':'Won you'} week${s(w)} ${LL((x.wk&&x.wk.length?x.wk:[x.w]).map(String))}.`:''; let h,t,v,tr='';
  /* the season ended on points: one of these can make the playoffs without turning a week */
  const po=x.po?`<div class="po ${bad?'wi-dn':'wi-up'}">${pv(bad?(w?'A win there puts you in the playoffs.':'Those points win the tiebreaker for the last playoff spot.'):'A loss there keeps you out of the playoffs.')}</div>`:'';
  if(x.k==='bench'){ h=bad?`You sat ${x.who} for ${x.x}`:`You started ${x.who} over ${x.x}`; t=bad?`Week ${x.w}. ${f1(x.a)} on your bench, ${f1(x.b)} in your lineup. You lost to ${x.o} by ${f1(x.m)}.`:`Week ${x.w}. ${f1(x.a)} against ${f1(x.b)}. You beat ${x.o} by ${f1(x.m)}.`; v=(bad?'−':'+')+f1(x.d); }
  if(x.k==='pick'){ h=bad&&!x.st?`You spent $${x.bid} on ${x.who}`:`You picked up ${x.who} for $${x.bid}`; t=x.st?`Week ${x.w}. ${f1(x.pts).replace('-','−')} points in ${x.st} start${s(x.st)}, ${f1(Math.abs(x.vs))} ${x.vs<0?'fewer':'more'} than a replacement.${dw}`:`Week ${x.w}. ${DS(x.who)?'They':'He'} never started for you.`; v=x.st?(x.vs<0?'−':'+')+f1(Math.abs(x.vs)):'$'+x.bid; }
  if(x.k==='trade'){ h=`You traded ${LL([...x.x,...(x.cs?['$'+x.cs]:[])])} to ${x.o} for ${LL([...x.who,...(x.cg?['$'+x.cg]:[])])}`; t=`${x.when}.${dw}`; tr=side(pv('You got'),x.gv,x.cg,x.rate,1)+side(pv('You gave up'),x.sv,x.cs,x.rate,0); v=(x.d<0?'−':'+')+f1(Math.abs(x.d)); }
  if(x.k==='drop'){ h=`You dropped ${x.who}`; t=`Week ${x.w}. ${DS(x.who)?'They':'He'} scored ${f1(x.pts)} in ${x.st} start${s(x.st)} for ${x.n>1?x.n+' other teams':x.o}. Keeping ${DS(x.who)?'them':'him'} was worth ${f1(Math.abs(x.vs))} to you.${dw}`; v=(x.vs<0?'+':'−')+f1(Math.abs(x.vs)); }
  if(x.k==='draft'){ h=`You drafted ${x.who} in round ${x.r}`; t=`${x.pos}${x.fp} with ${f1(x.pts)} points. That’s ${f1(Math.abs(x.sc))} ${x.sc<0?'worse':'better'} than pick ${x.ov} usually brings.`; v=(x.sc<0?'−':'+')+f1(Math.abs(x.sc)); }
  return {w,po:x.po?1:0,n:parseFloat(String(v).replace(/[^0-9.]/g,''))*(v[0]==='$'?.15:1),k:x.k,h:`<div class="mv"><div><span class="wi-lab k">${KN[x.k]}</span><div class="h">${esc(pv(h))}</div><div class="x">${esc(pv(t))}</div>${po}${tr}</div><div class="v ${w?'':'z'}">${w?`<b class="${bad?'wi-dn':'wi-up'}">${bad?'−':'+'}${w}</b><small>win${s(w)}</small>`:`<b>${v}</b><small>${v[0]==='$'?'spent':'points'}</small>`}</div></div>`}; }

/* what the number on the right of a move is */
const WHAT={all:'A win means that move decided a week by itself. Points are what a move was worth when the result stayed the same.',
  bench:'Points are the gap between the two players that week. Only close calls are here: the benched player was projected higher, or no more than 3 points lower.',
  trade:'Points are what you got minus what you gave up, each counted over a replacement that week.',pick:'Points are what the player scored for you over a replacement that week.',
  drop:'Points are what the player would have added to your lineup if you’d kept them.',draft:'Points are the player’s season against what that pick usually brings.'},
  REP='A replacement is the 24th-best running back, the 36th-best receiver, the 18th-best QB or tight end, or the 12th-best kicker or defense.';
function secB(){ const M=D.M[me]; if(yr!==NOW||!M) return '';
  const up=M.best[0]-M.r[0], dn=M.r[0]-M.worst[0];
  return `<div class="sec wm" data-wm="&#xf126;" id="wi-b"><div class="sec-head"><i class="fa fa-code-branch"></i>One Move Away</div><div class="wi-3"><div><span class="wi-lab">Worst</span><b class="wi-dn">${dash(M.worst)}</b></div><div class="m"><span class="wi-lab">Real</span><b>${dash(M.r)}</b></div><div><span class="wi-lab">Best</span><b class="wi-up">${dash(M.best)}</b></div></div>
   <p class="wi-p wi-last">${pv(`<b>${up||'None'}</b> of your losses ${up===1?'was':'were'} one different move from being a win. <b>${dn||'None'}</b> of your wins only happened because of one move you got right.`)}</p></div>`; }
function secC(){ const M=D.M[me]; if(yr!==NOW||!M) return '';
  const l=(tab==='bad'?M.bad:M.good).filter(x=>!((x.k==='trade'||x.k==='bench')&&Math.abs(x.d)<3&&!x.flip&&!x.po)).map(x=>mv(x,tab==='bad')).sort((a,b)=>b.w-a.w||b.po-a.po||(b.k==='bench')-(a.k==='bench')||b.n-a.n), ks=['bench','trade','pick','drop','draft'].filter(k=>l.some(x=>x.k===k));
  if(kind!=='all'&&!ks.includes(kind)) kind='all';
  const f=l.filter(x=>kind==='all'||x.k===kind), sh=all?f:f.slice(0,6), tb=(k,t)=>`<button type="button" data-wtab="${k}" class="${tab===k?'on':''}" aria-pressed="${tab===k}">${pv(t)}</button>`;
  return `<div class="sec wm" data-wm="&#xf24e;" id="wi-c"><div class="sec-head"><i class="fa fa-scale-unbalanced"></i>${pv('Your Moves')}</div><div class="wi-tabs">${tb('bad','Cost you')}${tb('good','Paid off')}</div><div class="wi-sub">${[['all','All'],...ks.map(k=>[k,{bench:'Lineups',trade:'Trades',pick:'Pickups',drop:'Drops',draft:'Draft'}[k]])].map(o=>`<button type="button" data-wk="${o[0]}" class="${kind===o[0]?'on':''}" aria-pressed="${kind===o[0]}">${o[1]}</button>`).join('')}</div><p class="wi-rep">${pv(WHAT[kind])}${kind==='trade'||kind==='pick'?' '+REP:''}</p><div class="wi-mv">${sh.map(x=>x.h).join('')||'<p class="wi-p wi-last">Nothing here.</p>'}</div>${f.length>6?`<button type="button" class="wi-tog" data-wall>${all?'Show fewer':`Show all ${f.length}`}</button>`:''}</div>`; }

function draw(){ const el=$('#whatif-body'); if(!el) return;
  if(!D){ el.innerHTML=failed?'<div class="sec"><p class="wi-p wi-last">This page couldn’t load. Pull to refresh and try again.</p></div>':'<div class="tab-loading" style="padding:22px"><i class="fa fa-circle-notch fa-spin"></i></div>'; return; }
  if(me==null||!S().t[me]){ const m=mine(); me=m!=null&&S().t[m]?m:ids().map(t=>{ const r=swap(t,t); return [t,rec(r)[0],r.reduce((q,x)=>q+x.pa,0)]; }).sort((a,b)=>b[1]-a[1]||b[2]-a[2])[0][0]; }
  el.innerHTML=head()+secA()+secB()+secC(); }
/* only the part that was tapped, so the page never jumps under a thumb */
function part(id,html){ const n=$(id); if(!n) return draw(); const f=document.activeElement, k=f&&n.contains(f)?[...f.attributes].find(a=>/^data-w/.test(a.name)):null; n.outerHTML=html; if(k){ const b=document.querySelector(`${id} [${k.name}${k.value?`="${k.value}"`:''}]`); if(b) b.focus({preventScroll:true}); } }

window.renderWhatIf=function(){ draw(); if(D||busy) return; busy=true; failed=false;
  fetch(FILE).then(r=>{ if(!r.ok) throw 0; return r.json(); }).then(j=>{ D=j; }).catch(()=>{ failed=true; }).finally(()=>{ busy=false; draw(); }); };
document.addEventListener('change',e=>{ if(e.target.id==='wi-t'){ me=+e.target.value; sel=null; wkOpen=false; all=false; draw(); const n=$('#wi-t'); if(n) n.focus({preventScroll:true}); } if(e.target.id==='wi-y'){ yr=+e.target.value; sel=null; wkOpen=false; draw(); const n=$('#wi-y'); if(n) n.focus({preventScroll:true}); } });
document.addEventListener('click',e=>{ if(!D||!e.target.closest||!e.target.closest('#whatif-body')) return; const c=q=>e.target.closest(q); let b;
  if(b=c('[data-wt]')){ sel=+b.dataset.wt; return part('#wi-a',secA()); }
  if(c('[data-ww]')){ wkOpen=!wkOpen; return part('#wi-a',secA()); }
  if(b=c('[data-wtab]')){ tab=b.dataset.wtab; all=false; return part('#wi-c',secC()); }
  if(b=c('[data-wk]')){ kind=b.dataset.wk; all=false; return part('#wi-c',secC()); }
  if(c('[data-wall]')){ all=!all; return part('#wi-c',secC()); } });
})();
