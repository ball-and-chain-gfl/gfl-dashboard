/* RUN IT BACK (12-24): the league's own playoff and last place games, 2022 to 2025, played again from the third quarter.
 *
 * You take the team that LOST that day and try to change it: the second half, five minutes a quarter, 0-0, you receive; overtime as everywhere. The 24 games come
 * from back.json (build-back.mjs), which holds ids only: the cards are the game's own, at what they are worth today.
 *
 * THE CUP. The first win in a game brings one: gold on the first try, silver on the second or third, bronze after that. It never changes again. A try counts from the
 * first snap, or from the kick you run back before it: closing the app after that is a try used. A game you have won can also be played from the other side, for nothing.
 *
 * WHERE THINGS ARE. core() is the rules and the save, with no page in it (scripts/test-back.mjs runs it). Below that, one game from start to end: start() makes you the
 * old team, off() makes you yourself again. The screens are at the foot: the page of games, the face-off before one, the cup on the final.
 *
 * NOTHING OF YOURS IS TOUCHED. All of it is laid over the page (ME, CPU, the line-up, the kits), none of it is written down anywhere but in gfl-back-v1. off() may be
 * called at any time and as often as you like; screen() (concept-v6.html) calls it whenever any page but the field or the final whistle comes up, so there is no way out of
 * a game that leaves you as somebody else. */
const BACK=(()=>{
const KEY='gfl-back-v1', V=1, CUPS=[null,'gold','silver','bronze'];
const cupOf=n=>n<=1?1:n<=3?2:3;

/* ═══ THE RULES AND THE SAVE ═══ {v:1, g:{'2024-10':[tries, cup (0 none, 1 gold, 2 silver, 3 bronze), your points and theirs in that win]}}
   A game's number is the year and the id that year of the team you take, so a new game added later moves nothing.
   store: {get(key), set(key,text)}; either may throw. Before every write the phone's copy is read again and the two are put together, so a second tab never takes a cup or a
   try away. A copy that cannot be read is kept beside it (gfl-back-v1-bad), one from a newer version of the game is read and never written. */
function core(store){ let s={v:V,g:{}}, status='ok', kept=true, was;
  const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x), int=v=>Number.isInteger(v)&&v>=0?Math.min(v,9999):0;
  const row=r=>{ if(!Array.isArray(r)) return null; const c=[1,2,3].includes(r[1])?r[1]:0, n=int(r[0]); return n||c?[Math.max(n,c?1:0),c,c?int(r[2]):0,c?int(r[3]):0]:null; };
  /* what a text holds: st none, ok, hurt (some of it was no good) or newer */
  function parse(t){ if(t==null||t==='') return {st:'none',d:null,g:{}}; let d=null; try{ d=JSON.parse(t); }catch(e){} if(!plain(d)) return {st:'hurt',d:null,g:{}};
    let hurt=!plain(d.g); const g={}; if(!hurt) for(const k of Object.keys(d.g)){ const r=/^[\w-]{1,24}$/.test(k)&&k!=='__proto__'?row(d.g[k]):null; if(r) g[k]=r; else hurt=true; }
    return typeof d.v==='number'&&d.v>V?{st:'newer',d,g}:{st:hurt?'hurt':'ok',d,g}; }
  /* a cup on the phone stays the cup; then one that could not be written yet; else whoever has tried more often */
  function join(a,b){ const g=Object.assign({},b); for(const k of Object.keys(a)){ const x=a[k], y=g[k]; g[k]=!y||x[1]||(!y[1]&&x[0]>=y[0])?x:y; } return g; }
  function sync(){ let t; try{ t=store.get(KEY); }catch(e){ return; } if(t===undefined) t=null; if(t===was) return; was=t; const p=parse(t);
    if(p.st==='hurt') try{ store.set(KEY+'-bad',t); }catch(e){}
    s=Object.assign({},p.d,{v:p.st==='newer'?p.d.v:V,g:join(p.g,s.g)}); status=p.st==='newer'?'newer':'ok'; }
  function save(){ if(status==='newer') return false; const t=JSON.stringify(s); try{ store.set(KEY,t); was=t; kept=true; }catch(e){ kept=false; } return kept; }
  const look=k=>{ const r=s.g[k]; return {tries:r?r[0]:0,cup:r?CUPS[r[1]]:null,score:r&&r[1]?[r[2],r[3]]:null}; };
  sync();
  return { key:KEY, sync, look,
    /* ok, or newer (then nothing is written); kept: the last write went through */
    get status(){ return status; }, get kept(){ return kept&&status!=='newer'; }, get s(){ return s; },
    /* A TRY COUNTS NOW: which one it is, or 0 for a game that already has its cup */
    begin(k){ sync(); const r=s.g[k]; if(r&&r[1]) return 0; const n=(r?r[0]:0)+1; s.g[k]=[n,0,0,0]; save(); return n; },
    /* WON, on try n (what begin gave back): the cup, and whether it is a new one */
    win(k,n,us,them){ sync(); const r=s.g[k]; if(r&&r[1]) return {cup:CUPS[r[1]],fresh:false}; if(!(n>0)) return {cup:null,fresh:false};
      const c=cupOf(n); s.g[k]=[Math.max(n,r?r[0]:0),c,int(us),int(them)]; save(); return {cup:CUPS[c],fresh:true}; } }; }

/* ═══ THE GAMES ═══ */
/* a round: what it is called, the light (the last game of the year is at night, under the title game's own picture), and what the stadium knows about it */
const ROUND={ final:{n:'Final',time:'night',event:{label:'CHAMPIONSHIP',big:true}}, semi:{n:'Semifinal',time:'dusk'}, first:{n:'First round',time:'day'}, last:{n:'Last place',time:'day'} };
let D=null, WAIT=null; const TEAM={}, PIC={};
/* back.json, asked for once, when it is first wanted */
const load=()=>D?Promise.resolve(D):WAIT||(WAIT=fetch('back.json').then(r=>{ if(r.ok===false) throw new Error('back.json'); return r.json(); }).then(d=>{ if(!d||d.v!==1||!Array.isArray(d.g)||!d.g.length) throw new Error('back.json'); return D=d; }).catch(e=>{ WAIT=null; throw e; }));
/* a name for the pixel font: without its emoji */
const plainName=(n,a)=>String(n).replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200d\ufe0e\ufe0f\u20e3]/gu,'').replace(/\s+/g,' ').trim()||a||'Team';
/* a team as it was: its cards are the game's own, copied the way a quick game's are. tid: the team its OWNER has today (their colours, their way of coming out), null when they have left the league */
function team(k){ if(TEAM[k]) return TEAM[k]; const x=D.t[k], year=+k.split('-')[0], card=(id,i)=>POOL.find(p=>p.id===id&&p.season===year&&p.pos===OSLOTS[i]), five=x.c.map(card), d=DEFS.find(d=>d.id===-16000-x.d&&d.season===year);
  return TEAM[k]={k,year,owner:x.o,tid:D.now[x.o]||null,name:plainName(x.n,x.a),full:x.n,abbrev:x.a,own:x.y||null,logo:x.l||null,rec:x.r,seed:x.sd,place:x.f,whole:five.every(Boolean)&&!!d,
    roster:five.map(p=>p&&slim(p)),dst:d?{id:'d'+d.id+'-'+d.season,n:d.n,pos:'D/ST',season:d.season,r:d.r,a:d.a}:null}; }
/* its crest: the one it had that year when the league's site has it, else the game's picture for that name; null is none (its letters, then). warm() asks for it, with its two colours, while the page it is
   on is being looked at; dress() is a game that is starting: it waits .9 s for that one, then goes with the game's own picture (the next game has the right one), and after a second and a half with two
   colours from the name, whatever the line does */
const warm=k=>PIC[k]||(PIC[k]=new Promise(res=>{ const t=team(k); if(!t.own) return res(t.logo); const im=new Image(), u='/data/logos/'+t.own; im.onload=()=>res(u); im.onerror=()=>res(t.logo); im.src=u; }).then(u=>inks(k,u)));
const inks=(k,u)=>logoColors({name:team(k).full,logo:u}).then(col=>({logo:u,col})), pic=k=>warm(k).then(x=>x.logo);
const dress=k=>new Promise((res,no)=>{ const t=team(k), T=[setTimeout(()=>inks(k,t.logo).then(go,no),900),setTimeout(()=>go({logo:t.logo,col:nameColors(t.full)}),1500)], go=x=>{ T.forEach(clearTimeout); res(x); }; warm(k).then(go,no); });

let K=null; const rules=()=>K||(K=core({get:k=>localStorage.getItem(k),set:(k,v)=>localStorage.setItem(k,v)}));
/* what you have in a game, with whatever another tab has written since */
const seen=k=>{ rules().sync(); return rules().look(k); };
/* ONE GAME, LAID OUT: n is 1 to 24 (the final of 2022 first, last place of 2025 last) or its number ('2024-10'); o.other: from the side that won. Changes nothing. Null when there is no such game.
   home: whoever had the better seed, from both sides, so it is the same day in the same stadium */
function plan(n,o){ if(!D) return null; if(n&&n.me) return pairOf(n); const i=typeof n==='number'?n-1:D.g.findIndex(g=>g.k===n), g=D.g[i]; if(!g) return null; const other=!!(o&&o.other), lost=team(g.k), won=team(g.w), me=other?won:lost, them=other?lost:won, R=ROUND[g.r];
  if(!lost.whole||!won.whole) return null;
  return {n:i+1,k:g.k,year:lost.year,round:g.r,name:R.n,label:lost.year+' '+R.n,week:g.wk,other,me,them,home:me.seed<them.seed,time:R.time,event:R.event||null,was:other?[g.ws,g.ls]:[g.ls,g.ws]}; }
/* any two of the 48, {me:'2024-10',them:'2022-3'}: the same half, at your place, for nothing */
function pairOf(q){ if(q.me===q.them||!D.t[q.me]||!D.t[q.them]) return null; const me=team(q.me), them=team(q.them); return me.whole&&them.whole?{n:0,k:'',year:me.year,round:'any',name:'',label:me.year===them.year?String(me.year):me.year+' v '+them.year,other:false,me,them,home:true,time:'night',event:null,was:null}:null; }
/* all 24 with what you have done in them: {…plan, tries, cup ('gold', 'silver', 'bronze' or null), score of that win}; read from the phone again each time */
function list(){ if(!D) return []; rules().sync(); return D.g.map((g,i)=>plan(i+1)).filter(Boolean).map(p=>Object.assign(p,rules().look(p.k))); }

/* ═══ A GAME FROM START TO END ═══ */
let G=null, TURN=0;
/* PLAY ONE. n and o.other as in plan(), n may also be any two teams, {me,them}; the other side only when the game has its cup (o.any: without asking, for the test bot). What comes back is true once the game is on.
   o.end(res): the final whistle, in place of the plain buttons; what it draws has to go on with BACK.start(...) or BACK.open(), or any other page of the game.
   o.left(res): they left it. res: {n, k, other, won, score, ot, tries (which try this was; 0: it did not count), cup, fresh (it came with this win), kept (it is on the phone)} */
async function start(n,o){ o=o||{}; const t=++TURN; try{ await load(); }catch(e){ if(typeof pvpFail==='function') pvpFail(null,'Couldn’t load the games',()=>start(n,o)); else toastS('Couldn’t load the games'); return false; }
  if(t!==TURN) return false; const p=plan(n,o); if(!p||p.other&&!o.any&&!seen(p.k).cup) return false;
  const [{logo:ml,col:mine},{logo:tl,col:theirs}]=await Promise.all([dress(p.me.k),dress(p.them.k)]);
  if(t!==TURN) return false;   /* they went somewhere else while it was being made ready */
  off(); if(typeof pvpSpecEnd==='function') pvpSpecEnd();
  const me=G={p,end:o.end,left:o.left,go:false,n:0,res:null,was:{ME,SETUP,kit:[KIT.o,KIT.d]}}, H=p.home;
  /* you stay the manager you are (teamId): only the name, the crest and the colours are theirs */
  const yr=t=>p.me.year===p.them.year?null:t.year;   /* two teams of different years, maybe the same one twice: the year stands with the name and the crest (teamN, concept-v6.html) */
  ME=Object.assign({},ME,{name:p.me.name,abbrev:p.me.abbrev,logo:ml,col:mine,yr:yr(p.me)}); CPU={name:p.them.name,yr:yr(p.them),abbrev:p.them.abbrev,teamId:p.them.tid,logo:tl,col:theirs,roster:p.them.roster,dst:p.them.dst};
  const [hk,ak]=dressTeams(H?mine:theirs,H?theirs:mine,H?p.me.tid:p.them.tid,H?p.them.tid:p.me.tid); setKits(H?hk:ak,H?ak:hk);
  SETUP=null; QUICK=true; DR.gen=(DR.gen||0)+1; DR.i=SLOTS.length; DR.got=[...p.me.roster,p.me.dst];
  const dyn=me.dyn={ label:p.label, on:()=>me.go, face:faceOf(me,o), get metal(){ return METAL[seen(p.k).cup]||null; },   /* the cup they hold up on the field after a final, v6-show.js */
    act(){ if(me.go) return; me.go=true; if(!p.other&&p.k) me.n=rules().begin(p.k); full(); },
    play(){},
    end(M){ dyn.act(); if(!me.res){ const [a,b]=M.score, won=a>b, c=won&&!p.other&&p.k?rules().win(p.k,me.n,a,b):{cup:seen(p.k).cup,fresh:false}; me.res=out(me,Object.assign({won,score:[a,b],ot:!!M.ot},c)); full(); }
      whistle(me); if(me.end) me.end(me.res); },   /* its own buttons are always there first: whoever takes the end over may change them */
    /* what it costs: the cup this try would bring on the one button, the next one's on the other */
    ask:()=>Object.assign({title:'Leave this game?',yes:'Leave'},me.n&&!seen(p.k).cup?{noX:cupCv(CUPS[cupOf(me.n)]),yesX:cupCv(CUPS[cupOf(me.n+1)]),on:cups}:null),
    leave(){ const r=out(me,{won:false,score:MATCH.M.score.slice(),ot:false,cup:seen(p.k).cup,fresh:false}); off(); if(me.left) me.left(r); else back(p); } };
  screen('game');
  MATCH.start({team:CPU,dst:CPU.dst,off:offR(CPU),home:H,label:p.label,mustWin:false,lineup:p.me.roster,time:p.time,event:p.event,half:true,qlen:300,dyn});
  return true; }
const out=(me,x)=>Object.assign({n:me.p.n,k:me.p.k,other:me.p.other,tries:me.n},x,{kept:rules().kept});
let told=false; function full(){ if(rules().kept){ told=false; return; } if(!told){ told=true; toastS(rules().status==='newer'?'Reload the game to save':'No room left on this phone to save'); } }   /* newer: this page is older than what has been saved here, and never writes over it */

/* YOURSELF AGAIN, whatever was going on: your team, your line-up and your season come back the way they were. Nothing happens when no such game is on */
function off(){ TURN++; const me=G; if(!me) return false; G=null; if(MATCH.M&&MATCH.M.dyn===me.dyn) MATCH.M.dyn=null; ME=me.was.ME; SETUP=me.was.SETUP; setKits(...me.was.kit);
  offField(); QUICK=false; DR.i=0; DR.got=[]; resume(); return true; }
/* the same when a team is being dealt or another game kicks off (screen('draft'), MATCH.start with its o): that one has set up everything but who you are, so only that comes back */
function mine(o){ const me=G; if(!me||o&&o.dyn&&o.dyn===me.dyn) return; G=null; TURN++; ME=me.was.ME; if(MATCH.M&&MATCH.M.dyn===me.dyn) MATCH.M.dyn=null; if(!o) setKits(...me.was.kit); }
/* whose club a side is while one of these is on: the team its owner has today, 0 for somebody who has left the league. undefined: no such game, look for yourself */
const club=me=>G?(me?G.p.me:G.p.them).tid||0:undefined;

/* ═══ THE SCREENS ═══ all of them under rb- (the plain bk- names belonged to the old season bracket). Teal is this mode's colour and, inside it, the bar under YOUR crest */
const SITE='/data/logos/', ART={final:'playoff',semi:'dusk',first:'day',last:'day',any:'night'}, UP={last:0,first:1,semi:2,final:3};
/* the order they are played in when nobody chooses: the newest year first, and in a year from last place up to the final. Of two games in a round the easier one comes first: the test bot played every game
   45 to 184 times (12-24), and in these three it won clearly more often than in the other game of their round (2023 65 to 38 in a hundred, 2024 85 to 58 and 89 to 69). An order is all it is: nothing in a game knows it */
const EASY=['2023-6','2024-9','2024-10'], climb=L=>L.slice().sort((a,b)=>b.year-a.year||UP[a.round]-UP[b.round]||EASY.includes(b.k)-EASY.includes(a.k)||a.n-b.n);
/* the next one without a cup, from this one on, as long as its year has one; null when all have theirs */
const next=n=>{ const L=climb(list()), i=L.findIndex(x=>x.n===n), A=[...L.slice(i+1),...L.slice(0,i+1)].filter(x=>!x.cup&&x.n!==n); return A.find(x=>L[i]&&x.year===L[i].year)||A[0]||null; };

/* THE CUP: the game's own pixel trophy in its metal */
const METAL={ silver:{'#fff4c2':'#ffffff','#f0ce26':'#ccd5df','#e0b43a':'#aeb9c6','#c99a1e':'#8492a3','#d9a514':'#97a4b4','#3a2a12':'#22272f','#4a3618':'#363d48'},
  bronze:{'#fff4c2':'#ffdcb8','#f0ce26':'#cf8a50','#e0b43a':'#b97440','#c99a1e':'#8f5427','#d9a514':'#a3632f','#3a2a12':'#2b1a10','#4a3618':'#3d2617'} };
const cupCv=(m,c)=>`<canvas class="rb-cup${c?' '+c:''}" data-m="${m}" width="24" height="30"></canvas>`, INK={gold:'#F0CE26',silver:'#ccd5df',bronze:'#cf8a50'};
/* one still to be won (rb-o0) is its outline in that metal: filled is yours, empty is not yet */
function cups(root){ root.querySelectorAll('canvas.rb-cup').forEach(cv=>{ if(cv.dataset.on===cv.dataset.m) return; cv.dataset.on=cv.dataset.m; pxTrophy(cv); const P=METAL[cv.dataset.m], hol=cv.classList.contains('rb-o0'); if(!P&&!hol) return; const x=cv.getContext('2d'), I=x.getImageData(0,0,24,30), d=I.data;
  if(hol){ const A=new Uint8Array(720); for(let i=0;i<720;i++) A[i]=d[i*4+3]?1:0; const at=(X,Y)=>X>=0&&Y>=0&&X<24&&Y<30&&A[Y*24+X], c=[1,3,5].map(k=>parseInt(INK[cv.dataset.m].slice(k,k+2),16));
    for(let i=0;i<720;i++) if(A[i]){ const X=i%24, Y=(i-X)/24, rim=!(at(X-1,Y)&&at(X+1,Y)&&at(X,Y-1)&&at(X,Y+1)); d.set(rim?[...c,255]:[11,13,17,150],i*4); } return x.putImageData(I,0,0); }
  for(let i=0;i<d.length;i+=4){ if(!d[i+3]) continue; const c=P['#'+[0,1,2].map(j=>d[i+j].toString(16).padStart(2,'0')).join('')]; if(c) [1,3,5].forEach((k,j)=>{ d[i+j]=parseInt(c.slice(k,k+2),16); }); } x.putImageData(I,0,0); }); }

/* A CREST on its tile. Many of these are photos or sit on a plain colour of their own: the tile takes that colour and the picture grows until what is on it fills the tile, or the picture itself fills it, so
   none looks like a stamp stuck on black */
const crestOf=t=>`<div class="hv-c rb-c">${t.own?`<img src="${SITE}${esc(t.own)}" data-l="${esc(t.logo||'')}" data-n="${esc(t.full)}" alt="">`:crest({name:t.full,logo:t.logo})}</div>`;
const TONE={};
function toneOf(im){ const u=im.currentSrc||im.src; if(u in TONE) return TONE[u]; let t='', z=1; try{ const N=24, c=document.createElement('canvas'); c.width=c.height=N; const x=c.getContext('2d'); x.drawImage(im,0,0,N,N); const d=x.getImageData(0,0,N,N).data, E=[]; for(let i=1;i<N-1;i++) [[i,1],[i,N-2],[1,i],[N-2,i]].forEach(([a,b])=>{ const k=(b*N+a)*4; E.push([d[k],d[k+1],d[k+2],d[k+3]]); });
    const S=E.filter(p=>p[3]>235); if(S.length>=E.length*.94){ const m=[0,1,2].map(j=>Math.round(S.map(p=>p[j]).sort((a,b)=>a-b)[S.length>>1])), near=S.filter(p=>Math.abs(p[0]-m[0])+Math.abs(p[1]-m[1])+Math.abs(p[2]-m[2])<48).length; t=near>=S.length*.82?`rgb(${m.join()})`:'full';
      if(t!=='full'){ let r=0; for(let i=0;i<N*N;i++){ const k=i*4; if(d[k+3]>60&&Math.abs(d[k]-m[0])+Math.abs(d[k+1]-m[1])+Math.abs(d[k+2]-m[2])>70) r=Math.max(r,Math.abs(i%N+.5-N/2)+.5,Math.abs((i/N|0)+.5-N/2)+.5); } if(r) z=Math.max(1,Math.min(1.7,N/2/r)); } } }catch(e){} return TONE[u]={t,z}; }
function crestsOn(root){ root.querySelectorAll('.rb-c img').forEach(i=>{ const tile=i.closest('.rb-c'), done=()=>{ if(!i.naturalWidth) return; const {t,z}=toneOf(i); if(t){ tile.classList.add(t==='full'?'full':'flat'); if(t!=='full'){ tile.style.background=t; if(z>1) i.style.transform='scale('+z.toFixed(2)+')'; } } };
  if(i.dataset.n) i.onerror=()=>{ i.onerror=null; if(i.dataset.l) i.src=i.dataset.l; else i.outerHTML=crest({name:i.dataset.n}); }; i.addEventListener('load',done); if(i.complete&&i.naturalWidth) done(); }); }
const fitted=root=>{ if(typeof HX!=='undefined'&&HX.fit) HX.fit(root); }, calm=()=>typeof PKS!=='undefined'&&PKS.rm?PKS.rm():false, fx=(...a)=>{ if(typeof SND!=='undefined'&&SND.fx) SND.fx(...a); };
const pts=v=>v.toFixed(1);   /* a real score, as the league counts it */

/* ── THE 24 GAMES ── one year at a time, laid out the way it was played: the final on top, the two semifinals under it, then the first round, last place at the foot. Your side of a game is the left one */
let YEAR=0, FRESH='';
/* its tile on the home, beside Dynasty's (12-24, was a button at the top left): the runner, in its teal; the whole tile is the button */
const tile=()=>`<section class="bt bt-back">${sceneImg('quick')}<div class="bt-in"><h2 class="hm-h">Run&nbsp;it back</h2></div><button type="button" class="bt-all" id="hm-back" aria-label="Run it back"></button></section>`;
/* a plate: both teams, and between them the cup: yours, or the outline of the one the next try would bring. The final has the day's real score, and yours under the cup it won */
function plate(x,cls,up){ const big=x.round==='final', new_=x.k===FRESH;
  return `<button type="button" class="rb-g ${cls||''}${x.cup?' won':''}${up&&x.n===up.n?' up':''}" data-n="${x.n}" aria-label="${esc(x.label+': '+x.me.full+' against '+x.them.full)}"><div class="rb-p">${sceneImg(ART[x.round])}</div>
    <div class="rb-v">${crestOf(x.me)}<span>${cls?`<i>${x.name}</i>`:''}${x.cup?cupCv(x.cup,new_?'new':''):cupCv(CUPS[cupOf(x.tries+1)],'rb-o0')}</span>${crestOf(x.them)}</div>
    <div class="rb-n"><div><b data-fit="10">${esc(x.me.name)}</b>${big?`<em>${pts(x.was[0])}</em>`:''}</div>${big&&x.score?`<i class="rb-u" style="color:${INK[x.cup]}">${x.score.join('–')}</i>`:''}<div><b data-fit="10">${esc(x.them.name)}</b>${big?`<em>${pts(x.was[1])}</em>`:''}</div></div></button>`; }
function draw(y){ const s=$('#scr-match'), L=list(), years=[...new Set(L.map(x=>x.year))].sort((a,b)=>b-a); YEAR=years.includes(y)?y:years.includes(YEAR)?YEAR:years[0];
  const of=r=>L.filter(x=>x.year===YEAR&&x.round===r), up=climb(L.filter(x=>x.year===YEAR&&!x.cup))[0]||climb(L.filter(x=>!x.cup))[0];
  s.innerHTML=`<div class="mu pv mn-pg rb">${mnHead('Run it back','trophy')}<nav class="rb-y">${years.map(v=>`<button type="button" data-y="${v}" class="${v===YEAR?'on':''}" aria-pressed="${v===YEAR}"><b>${v}</b><span>${climb(L.filter(x=>x.year===v&&x.cup)).map(x=>cupCv(x.cup)).join('')}</span></button>`).join('')}</nav>
    <div class="rb-b">${of('final').map(x=>plate(x,'rb-f',up)).join('')}<u>Semifinals</u><div>${of('semi').map(x=>plate(x,'',up)).join('')}</div><u>First round</u><div>${of('first').map(x=>plate(x,'',up)).join('')}</div>${of('last').map(x=>plate(x,'rb-z',up)).join('')}</div>
    ${mnFoot(`${up?`<button type="button" class="btn w" id="rb-go"><span>Play</span>${crestOf(up.me)}</button>`:''}<button type="button" class="btn${up?'':' w'}" id="rb-any">Any two teams</button>`)}</div>`;
  paintArt(); cups(s); crestsOn(s); fitted(s); $('#pv-back').onclick=()=>setupScreen();
  s.querySelectorAll('.rb-y button').forEach(b=>b.onclick=()=>{ if(+b.dataset.y!==YEAR){ FRESH=''; draw(+b.dataset.y); } }); s.querySelectorAll('.rb-g').forEach(b=>b.onclick=()=>pick(+b.dataset.n,b)); const g=$('#rb-go'); if(g) g.onclick=()=>pick(up.n,g); $('#rb-any').onclick=()=>teams();
  L.filter(x=>x.year===YEAR||up&&x.n===up.n).forEach(x=>{ warm(x.me.k); warm(x.them.k); });   /* their crests are asked for now, not at the tap */
  const c=s.querySelector('.rb-cup.new'); if(c) setTimeout(()=>{ if(c.isConnected) fx('coin'); },calm()?0:420); FRESH=''; }
async function pick(n,b,o){ b.classList.add('go'); if(!await start(n,o)&&b.isConnected) b.classList.remove('go'); }
/* the page. y: a year; without it the one you were in last, and the newest to begin with */
async function open(y){ if(typeof window!=='undefined'&&window.SHUT) return; const t=++TURN; try{ await load(); }catch(e){ return toastS('Couldn’t load the games'); } if(t!==TURN) return; off(); screen('match'); draw(typeof y==='number'?y:0); }

/* where a game leads back to: its year, or the page of the two teams */
const back=p=>p.k?open(p.year):teams();

/* ── ANY TWO TEAMS ── two places, yours always the left one with the teal bar, and a year's twelve in the order they finished. A tap puts a team in the place that has the light frame, as it does in the list
   under it; the team of the other place changes places with it */
let PAIR=null, SIDE=0, YP=0;
async function teams(){ const t=++TURN; try{ await load(); }catch(e){ return toastS('Couldn’t load the games'); } if(t!==TURN) return; off(); screen('match');
  if(!PAIR){ const y=Math.max(...Object.keys(D.t).map(k=>parseInt(k,10))), of=f=>Object.keys(D.t).find(k=>k.startsWith(y+'-')&&f(D.t[k])), mine=of(x=>String(D.now[x.o])===String(ME.teamId)); PAIR=[mine||of(x=>x.f===2),of(x=>x.f===1)]; if(PAIR[0]===PAIR[1]) PAIR[1]=of(x=>x.f===2); YP=y; } two(); }
function two(){ const s=$('#scr-match'), K=Object.keys(D.t), years=[...new Set(K.map(k=>parseInt(k,10)))].sort((a,b)=>b-a), L=K.filter(k=>parseInt(k,10)===YP).sort((a,b)=>D.t[a].f-D.t[b].f), slot=i=>{ const t=team(PAIR[i]); return `<button type="button" class="rb-sl${i===SIDE?' on':''}" data-s="${i}" aria-pressed="${i===SIDE}">${crestOf(t)}<em>${t.year}</em><b data-fit="10.5">${esc(t.name)}</b></button>`; };
  s.innerHTML=`<div class="mu pv mn-pg rb">${mnHead('Any two','faceoff')}<div class="rb-2t"><div class="rb-p">${sceneImg('night')}</div>${slot(0)}<button type="button" id="rb-tw" aria-label="Change sides">${pxIcon('swap')}</button>${slot(1)}</div>
    <nav class="rb-y">${years.map(v=>`<button type="button" data-y="${v}" class="${v===YP?'on':''}" aria-pressed="${v===YP}"><b>${v}</b></button>`).join('')}</nav><div class="rb-12">${L.map(k=>`<button type="button" data-k="${k}" class="${k===PAIR[SIDE]?'on':''}${k===PAIR[0]?' me':''}">${crestOf(team(k))}<b data-fit="10">${esc(team(k).name).replace(/\S{14,}/g,w=>w.replace(/([a-z])([A-Z])/,'$1<wbr>$2'))}</b></button>`).join('')}</div>${mnFoot('<button type="button" class="btn w" id="rb-go">Play</button>')}</div>`;
  paintArt(); crestsOn(s); fitted(s); $('#pv-back').onclick=()=>open(); s.querySelectorAll('.rb-sl').forEach(b=>b.onclick=()=>{ SIDE=+b.dataset.s; YP=parseInt(PAIR[SIDE],10); fx('tick'); two(); }); $('#rb-tw').onclick=()=>{ PAIR.reverse(); fx('flip'); two(); };
  s.querySelectorAll('.rb-y button').forEach(b=>b.onclick=()=>{ YP=+b.dataset.y; two(); }); s.querySelectorAll('.rb-12 button').forEach(b=>b.onclick=()=>choose(b.dataset.k)); const g=$('#rb-go'); g.onclick=()=>pick({me:PAIR[0],them:PAIR[1]},g); PAIR.forEach(warm); }
function choose(k){ if(k===PAIR[1-SIDE]) PAIR.reverse(); else PAIR[SIDE]=k; fx('tick'); two(); }

/* ── THE FACE-OFF ── in place of a quick game's sheet: the day it was and what the score was, both crests, the cup this try would bring between them, and the two teams as their real cards,
   man against man. A game that has its cup shows that one, and the arrows under it change sides. match.js draws it (teamsSheet), so its button and its crests go on as they always did */
function faceOf(me,o){ const p=me.p; let from=0;
  return { html(q){ const any=!p.k, r=any?{tries:0,cup:null}:seen(p.k), at=!r.cup&&!p.other?CUPS[cupOf(me.n||r.tries+1)]:r.cup, side=(t,s,i)=>`<button type="button" class="fof-t" data-i="${i}" aria-label="See ${esc(t.full)}">${crestOf(t)}<em>${any?t.year:pts(s)}</em><b data-fit="12">${esc(t.name)}</b></button>`;
      const cell=(l,i)=>{ const a=q.A[i], b=q.B[i], d=a.r-b.r, n=(c,w)=>`<em${w?` class="t-${TIER(c)}${PURP(c)}"`:''}>${c.r}</em>`; return `<button type="button" data-j="${i}" class="${i?'':'on'}" aria-label="${l}"><span>${l}</span><i>${n(a,d>=0)}${n(b,d<=0)}</i></button>`; }, card=(c,l)=>tcHTML(cardNow(c),{pos:l,noSta:true,noBye:true,noInj:true});
      return `<div class="fof rb-o"><div class="fof-p">${sceneImg(ART[p.round])}<i></i></div><button class="lv fof-x" id="tms-x" aria-label="Close">✕</button>${any?'':`<div class="rb-t"><b>${p.year}</b><span>${p.name}</span></div>`}
        <div class="fof-h">${side(p.me,any?0:p.was[0],0)}<div class="rb-m">${p.other||any?'<i>VS</i>':cupCv(at)}${q.go&&(r.cup||any)?`<button type="button" id="rb-sw" aria-label="Change sides">${pxIcon('swap')}</button>`:''}</div>${side(p.them,any?0:p.was[1],1)}</div>
        <nav class="rb-6">${q.labs.map(cell).join('')}</nav><div class="rb-w">${q.labs.map((l,i)=>`<div>${card(q.A[i],l)}${card(q.B[i],l)}</div>`).join('')}</div>${q.go?'<button class="btn w" id="tms-go">Kick off</button>':''}</div>`; },
    on(el){ paintArt(); cups(el); crestsOn(el); fitted(el); const W=el.querySelector('.rb-w'), B=[...el.querySelectorAll('.rb-6 button')], at=()=>Math.round(W.scrollLeft/(W.clientWidth||1)), mark=()=>B.forEach((b,i)=>b.classList.toggle('on',i===at())); W.addEventListener('scroll',mark,{passive:true});
      B.forEach((b,i)=>b.onclick=()=>{ fx('tick'); W.scrollTo({left:i*W.clientWidth,behavior:calm()?'auto':'smooth'}); }); const s=el.querySelector('#rb-sw'); if(s) s.onclick=()=>{ s.disabled=true; fx('flip'); if(!p.k) PAIR=[p.them.k,p.me.k]; start(p.k?p.n:{me:p.them.k,them:p.me.k},Object.assign({},o,{other:!!p.k&&!p.other,turned:true})).then(ok=>{ if(!ok) s.disabled=false; }); };
      if(calm()) return; const T=[...el.querySelectorAll('.fof-t')], far=T[1]?T[1].offsetLeft-T[0].offsetLeft:0; T.forEach((t,i)=>t.animate(o.turned&&!from?[{transform:`translateX(${i?-far:far}px)`},{transform:'none'}]:[{transform:`translateX(${i?44:-44}px)`,opacity:0},{transform:'none',opacity:1}],{duration:420,easing:'cubic-bezier(.2,.8,.3,1)'})); from=1; },
    /* its cross before the kickoff: back to the games, nothing has been played */
    out(){ me.dyn.leave(); } }; }

/* ── THE WHISTLE ── a win on to the next team, a loss straight into the next try with the cup that one would bring; the cup itself lands over the result */
function whistle(me){ const r=me.res, box=document.querySelector('#scr-final .fin-go'), any=!me.p.k, nx=r.won&&!any?next(r.n):null, b=$('#rematch'); if(b) b.remove(); const all=$('#again'); if(!box||!all) return; if(r.fresh){ FRESH=r.k; land(r.cup); } if(!any) day(me);
  all.textContent=any?'Any two teams':'All games'; all.onclick=()=>back(me.p); if(r.won&&!nx&&!any) return; const go=document.createElement('button'), tail=any?'':r.won?crestOf(nx.me):!r.cup&&!r.other?cupCv(CUPS[cupOf(r.tries+1)]):''; go.type='button'; go.className='btn w'; go.id='bk-go'; go.textContent=nx?'Next':'Play again'; if(tail) go.insertAdjacentHTML('beforeend',tail); all.classList.remove('w'); box.insertBefore(go,all); cups(go); crestsOn(go);
  go.onclick=()=>{ go.disabled=true; (nx?start(nx.n):any?start({me:me.p.me.k,them:me.p.them.k}):start(r.n,{other:r.other})).then(ok=>{ if(!ok) go.disabled=false; }); }; }
/* the real score of that day, small, under the two big ones: whoever won this time is on the left there */
function day(me){ const s=document.querySelector('#scr-final .sty-hr .sc'); if(!s) return; const p=me.p, w=p.was.map(pts), [a,b]=me.res.won?w:[w[1],w[0]]; s.insertAdjacentHTML('afterend',`<div class="rb-wa"><b>${a}</b><span>${p.label}</span><b>${b}</b></div>`); }
/* its page may come up later (the walk after the whistle is in front of it): the drop is a style of the page, so it begins when the page is there, and the sound with it */
function land(c){ const H=document.querySelector('#scr-final .sty-hr'), h=H&&H.querySelector('h3'); if(!h) return; H.classList.add('rb-hr'); const K1=[...new Set([ME.col&&ME.col[0],ME.col&&ME.col[1],INK[c],'#FDFEFC'].filter(x=>/^#[0-9a-f]{6}$/i.test(x||'')))];
  h.insertAdjacentHTML('beforebegin',`<div class="rb-cf" aria-hidden="true">${calm()?'':Array.from({length:70},(_,i)=>{ const z=4+(i%3)*2; return `<i style="left:${(i*61.8)%100}%;width:${z}px;height:${i%2?z:z*1.5}px;background:${K1[i%K1.length]};animation-delay:${(.45+(i*37%100)/110).toFixed(2)}s;animation-duration:${(1.5+(i*53%100)/80).toFixed(2)}s"></i>`; }).join('')}</div><div class="rb-ld">${cupCv(c)}</div>`); cups(H);
  const cv=H.querySelector('.rb-ld .rb-cup'); cv.addEventListener('animationstart',()=>setTimeout(()=>fx('land',c),400),{once:true}); }

/* the cups you have, by metal: gold, silver, bronze (the map on the home) */
const cupsWon=()=>{ rules().sync(); const n=[0,0,0]; Object.values(rules().s.g).forEach(r=>{ if(r&&r[1]>0&&r[1]<4) n[r[1]-1]++; }); return n; };
return {cups:cupsWon,tile,open,teams,start,off,mine,club,load,plan,list,next,pic,core,plainName,rules,cupOf,ROUND,get on(){ return !!G; },get fresh(){ return !!G&&!G.go; },get now(){ return G?G.p:null; }}; })();
