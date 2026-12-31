/* ═══ THE HOME IS A MAP ═══ (12-30, Bryan: "I like the map homescreen but there are things overlapping other things") One town at night seen from above; each place is one of the sections, one road runs past
   all their doors. It takes the place of the tiles (LAB.mapHome=0 brings them back, setupScreen in v6-season.js).
   12-31, Bryan: "the text is far too big and organization of the sections needs to be better": three rows. The four main places stand in the first two, all the same size, the two small ones in the third;
   every name stands centred right under its own building, small, with one short fact and, where something waits, the one marker of what to do next.
   The town is one picture for each shape of screen (art2/map-s.webp and six more, put together by next/r7/m/town7.py): ONE art pixel a css pixel, and never drawn at any other size, so its pixels stay whole.
   The room each sign needs at its fullest (longest name, marker, crests) was kept free when the road and the trees were laid, so nothing can lie on anything; scripts/test-map.mjs checks the sizes.
   What shows is only what this phone has already: no read of its own. What the badges said is said by the crests that stand at a place and by its lights. */
const MAP=(()=>{
/* THE HOMES TO CHOOSE FROM: map, scene (12-31, Bryan: "make one that has a whole scene as well"), turns (v6-turns.js) and modes (v6-modes.js). LAB.home or ?home= says which. The map and the scene are this file with their own drawings and places (LAYS) */
const WHICH=(()=>{ try{ return (window.LAB&&LAB.home)||new URLSearchParams(location.search).get('home')||''; }catch(e){ return ''; } })();
/* (12-31, Bryan: "i also want users to have the ability to switch between the map and the scene") which of the two is kept on the phone; the small button beside How to play changes it (swap). The scene is the one you start with (12-31, Bryan: "make the scene the default view, not the map") */
const LOOK='gfl-home-look', kept=()=>{ try{ return localStorage.getItem(LOOK)!=='map'; }catch(e){ return true; } };
let SC=WHICH?WHICH==='scene':kept(), SKIN=SC?'scene':'map';
const LAYS={map:{
 x:{W:320,H:492,need:476,season:[3,35,147,96],dyn:[170,59,147,85],back:[27,361,100,64],tour:[170,205,147,96],h2h:[3,204,147,97],hist:[193,362,100,67]},
 m:{W:360,H:564,season:[4,38,164,107],dyn:[192,74,164,95],back:[18,402,110,70],tour:[192,245,164,107],h2h:[4,222,164,108],hist:[232,428,110,73]},
 n:{W:360,H:636,season:[4,44,163,106],dyn:[193,114,163,94],back:[16,450,118,75],tour:[193,298,163,106],h2h:[4,238,163,107],hist:[226,494,118,79]},
 s:{W:375,H:591,season:[4,40,172,112],dyn:[199,82,172,100],back:[19,422,114,73],tour:[199,261,172,112],h2h:[4,229,172,113],hist:[242,452,114,76]},
 t:{W:375,H:664,season:[4,45,173,113],dyn:[198,121,173,100],back:[17,470,124,79],tour:[198,313,173,113],h2h:[4,249,173,114],hist:[234,518,124,83]},
 u:{W:375,H:718,season:[4,50,173,113],dyn:[198,142,173,100],back:[16,514,128,82],tour:[198,349,173,113],h2h:[4,271,173,114],hist:[231,570,128,85]},
 w:{W:412,H:782,season:[5,52,194,126],dyn:[213,150,194,112],back:[19,566,140,89],tour:[213,381,194,126],h2h:[5,299,194,128],hist:[253,626,140,93]}},
/* the scene (art2/scene-<n>.webp, made by next/r8/s/scene8.py): as wide as the screen, for each width a low one and a high one. It fills the screen, so it is higher than any: T is where the row of the wordmark stands in it, need the height from there to the end of the last sign, G how far under its place a name stands, R where what stands under a place on the left has to end, before the near lane */
scene:{
 x:{W:320,H:712,T:112,season:[14,146,134,71],dyn:[174,206,134,55],back:[21,433,106,57],tour:[174,334,134,68],h2h:[14,287,134,58],hist:[190,485,102,61],need:492,G:1,R:{season:142,h2h:140}},
 xt:{W:320,H:910,T:150,season:[14,194,134,83],dyn:[174,264,134,64],back:[21,526,106,66],tour:[174,412,134,78],h2h:[14,357,134,67],hist:[190,586,102,70],need:567,G:4,R:{season:142,h2h:142}},
 m:{W:360,H:752,T:112,season:[16,154,150,82],dyn:[195,224,150,62],back:[24,483,120,65],tour:[195,369,150,79],h2h:[16,315,150,67],hist:[213,543,115,69],need:561,G:1,R:{season:160,h2h:155}},
 mt:{W:360,H:1010,T:160,season:[16,210,150,94],dyn:[195,290,150,72],back:[24,587,120,75],tour:[195,457,150,90],h2h:[16,395,150,77],hist:[213,656,115,79],need:639,G:4,R:{season:160,h2h:157}},
 s:{W:375,H:772,T:112,season:[16,157,157,86],dyn:[204,230,157,66],back:[25,503,125,68],tour:[204,383,157,83],h2h:[16,326,157,71],hist:[222,566,119,72],need:587,G:1,R:{season:167,h2h:163}},
 st:{W:375,H:990,T:160,season:[16,213,157,98],dyn:[204,296,157,75],back:[25,607,125,78],tour:[204,471,157,94],h2h:[16,406,157,80],hist:[222,679,119,83],need:666,G:4,R:{season:167,h2h:164}},
 n:{W:393,H:822,T:112,season:[17,151,164,87],dyn:[213,225,164,67],back:[26,501,131,70],tour:[213,380,164,84],h2h:[17,323,164,71],hist:[233,565,125,73],need:587,G:1,R:{season:175,h2h:171}},
 nt:{W:393,H:1080,T:170,season:[17,226,164,103],dyn:[213,314,164,79],back:[26,643,131,83],tour:[213,499,164,99],h2h:[17,430,164,85],hist:[233,719,125,88],need:701,G:4,R:{season:175,h2h:174}},
 v:{W:414,H:842,T:112,season:[18,162,173,94],dyn:[225,242,173,73],back:[28,543,138,76],tour:[225,412,173,90],h2h:[18,349,173,77],hist:[245,613,132,80],need:642,G:1,R:{season:185,h2h:183}},
 vt:{W:414,H:1130,T:170,season:[18,229,173,109],dyn:[225,322,173,83],back:[28,668,138,88],tour:[225,517,173,104],h2h:[18,444,173,90],hist:[245,748,132,93],need:735,G:4,R:{season:185,h2h:184}},
 w:{W:440,H:902,T:112,season:[19,157,184,99],dyn:[239,241,184,76],back:[30,556,146,80],tour:[239,418,184,96],h2h:[19,353,184,81],hist:[261,629,140,84],need:662,G:1,R:{season:197,h2h:195}},
 wt:{W:440,H:1140,T:180,season:[19,243,184,116],dyn:[239,341,184,89],back:[30,710,146,92],tour:[239,548,184,112],h2h:[19,472,184,94],hist:[261,795,140,98],need:777,G:4,R:{season:198,h2h:198}}}};
let LAY=LAYS[SKIN];
const NAME={season:'GFL Season',dyn:'Dynasty',back:'Run it back',tour:'Tournament',h2h:'Head to head',hist:'Seasons History'}, KEYS=['season','dyn','back','tour','h2h','hist'];
const rnd=Math.round, HEAD=-2;   /* the top of the wordmark and the two buttons, under the app's bar: as near to the bar as to the stadium's roof */
const $m=s=>document.querySelector('#scr-match .mp '+s), cut=(s,n)=>String(s==null?'':s).slice(0,n);
const on=()=>!(typeof QUICK_ONLY!=='undefined'&&QUICK_ONLY)&&!(window.LAB&&LAB.mapHome!=null&&!+LAB.mapHome);
/* a place: its left, top, width and height in the drawing. The drawing for a frame of this size: the widest that goes in whole, of two just as wide the taller one, with more room between things; never larger or smaller than it was drawn. Only a frame smaller than the smallest phone has it a little smaller, or scrolls */
/* On a large screen each art pixel is two, three or four pixels of the screen, never a part of one */
const UPS=[1,2,3,4];
function pick(w,h,top=0,H=0){ if(SC) return pickS(w,h,top,H); let b=null; for(const k of UPS) for(const n in LAY){ const q=LAY[n], W=q.W*k, H=q.H*k; if(W<=w&&H<=h&&(!b||W>b.W||W===b.W&&H>b.H)) b={n,k,W,H}; } return b?{n:b.n,k:b.k}:{n:'x',k:Math.min(1,w/LAY.x.W,Math.max(h/LAY.x.H,.985))}; }
/* the scene for a frame of this size: the widest that goes in whole (it may lose 3 px at each side), of two just as wide the higher one; it has to reach the foot of the screen as well; when none is low enough, the lowest. What the picture leaves free beside it is filled with the same wood and hills (art2/scene-<n>-side.webp and -seam.webp, next/r8/s/side8.py), so it always goes from edge to edge (12-31, Bryan: "i dont want the homepage to have any gaps on the edge of any of the screen sizes") */
const needS=(q,k)=>k<1?q.need:rnd(q.need*k-(k-1)*56);   /* the signs stay as large as they are */
function pickS(w,h,top,H){ for(const all of [1,0]){ let b=null; for(const k of UPS) for(const n in LAY){ const q=LAY[n], W=q.W*k, ph=q.H*k; if(W<=w+6&&needS(q,k)<=h&&(!all||top0(q,h,top,ph,k,H)+ph>=H)&&(!b||W>b.W||W===b.W&&q.need*k>b.H)) b={n,k,W,H:q.need*k}; } if(b) return {n:b.n,k:b.k}; } return {n:'x',k:Math.min(1,(w+6)/LAY.x.W)}; }
/* where the drawing's top lies: the map in the middle of the frame; the scene with its wordmark's row under the app's bar, and on a high screen a little lower, with more sky over the town */
const top0=(q,h,top,ph,k=1,H=0)=>{ if(!SC) return top+Math.max(0,Math.round((h-ph)/2)); const T=rnd(q.T*k), n=needS(q,k); return top-T+(h>n?Math.min(Math.max(Math.min(46*k,Math.round((h-n)*.4)),Math.min(h-n,H-ph-top+T)),Math.max(0,T-top)):0); };
const room=()=>{ const e=document.documentElement, H=innerHeight||e.clientHeight, W=innerWidth||e.clientWidth, top=parseFloat(getComputedStyle(e).getPropertyValue('--app-top'))||0; return {W,H,top,h:H-top-(H>=780&&W<500?34:0)}; };   /* a tall phone: its home bar stays free */
/* the pictures: asked for as this file is read, long before the game's own data is in, and kept, so coming home never waits for one or draws it twice */
const PIC={}, pic=n=>{ const f=SKIN+'-'+n; if(!PIC[f]){ const i=PIC[f]=new Image(); i.alt=''; i.className='mp-town'; i.decoding='async'; i.src='art2/'+f+'.webp'; } return PIC[f]; };
if(on()&&!/[?&]home=(turns|modes)/.test(location.search)){ const q=+new URLSearchParams(location.search).get('top'); if(q>0) document.documentElement.style.setProperty('--app-top',q+'px'); const r=room(); pic(pick(r.W,r.h,r.top,r.H).n); }
/* the button's two small pictures: it shows the one you would go to */
const VIEW={ scene:'<svg viewBox="0 0 18 14" width="18" height="14" shape-rendering="crispEdges" aria-hidden="true" fill="currentColor"><path fill-rule="evenodd" d="M0 0h18v14H0zM1 1v12h16V1z"/><path d="M12 3h3v3h-3zM5 5h1v1H5zM4 6h3v1H4zM3 7h5v1H3zM2 8h7v1H2zM2 9h9v1H2zM12 9h2v1h-2zM2 10h14v2H2z"/></svg>',
  map:'<svg viewBox="0 0 18 14" width="18" height="14" shape-rendering="crispEdges" aria-hidden="true" fill="currentColor"><path d="M0 1h1v13H0zM1 1h2v1H1zM3 0h2v1H3zM1 13h2v1H1zM3 12h2v1H3zM5 0h1v13H5zM6 1h3v1H6zM9 2h2v1H9zM6 13h3v1H6zM9 13h2v1H9zM11 1h1v13h-1zM12 0h3v1h-3zM15 1h2v1h-2zM12 12h3v1h-3zM15 12h2v1h-2zM17 1h1v12h-1zM2 8h2v2H2zM7 6h2v1H7zM8 5h1v1H8zM13 4h3v1h-3zM14 3h1v3h-1z"/></svg>' };
const lookBtn=()=>WHICH==='turns'||WHICH==='modes'?'':`<button type="button" class="mp-t mp-look" id="hm-look" aria-label="${SC?'Show the map':'Show the scene'}">${VIEW[SC?'map':'scene']}</button>`;

/* ── WHAT IS ON ── */
const LKEY=()=>'gfl-map-last-'+(typeof PVP_NS!=='undefined'?PVP_NS:'pvp')+'-'+(typeof pvpTid==='function'?pvpTid():'');   /* each manager his own: two can sign in on one phone */
const last=()=>{ try{ return JSON.parse(localStorage.getItem(LKEY())||'{}')||{}; }catch(e){ return {}; } };
const keep=o=>{ try{ const s=JSON.stringify(o); if(localStorage.getItem(LKEY())!==s) localStorage.setItem(LKEY(),s); }catch(e){} };
const who=t=>({name:cut(t&&t.name||'?',60),logo:t&&t.logo&&String(t.logo).length<400?t.logo:null});
/* head to head: the games that wait for you, a kick off before an invitation, the oldest first. Until the list is in: as this phone last saw it. One you have just played is not yours any more, whatever the old list says */
function mineH2H(old){ const B=typeof PVP_BOX!=='undefined'&&PVP_BOX, me=typeof pvpTid==='function'?pvpTid():'', L=B?B.games.filter(x=>!x.tour&&x.turn===me&&x.st!=='done'&&x.st!=='declined').sort((a,b)=>(a.st==='invited')-(b.st==='invited')||(a.at||0)-(b.at||0)).slice(0,12).map(x=>({id:x.id,inv:x.st==='invited',n:x.n||0,opp:who(x.opp)})):old||[];
  return L.filter(x=>x.inv||!(typeof MATCH!=='undefined'&&MATCH&&MATCH.drivesOf&&MATCH.drivesOf(x.id)>=Math.max(1,x.n||0))); }
/* the tournament: how it stands, who is up against you when it is your move, who won it */
function cupT(old){ if(typeof TOUR_OK==='undefined'||!TOUR_OK) return old||{}; const T=tourKeep(TOUR), me=pvpTid(), o={}; if(!tourLive(T)) return o; o.st=T.status;
  if(T.status==='join'){ o.say=T.auto||!T.size?String(T.order.length):T.order.length+' / '+T.size; o.join=!!tourCanJoin(T); }
  else if(T.status==='seeding') o.say=T.size+' teams';
  else if(T.status==='groups'){ const i=(T.groups||[]).findIndex(g=>g.includes(me)); o.say=i<0?'Groups':'Group '+'ABCD'[i]; }
  else if(T.status==='done') o.champ=who((T.teams||{})[T.champ]||{});
  else try{ const R=tTree(T), mine=(T.games||[]).find(g=>!g.res&&g.grp==null&&(g.a===me||g.b===me)); let r=R.findIndex(x=>x.some(m=>!m.bye&&m.w==null)); o.say=tRoundName(R,mine?mine.r:r<0?R.length-1:r); }catch(e){}
  if(T.status==='groups'||T.status==='ko'){ if(typeof PVP_BOX==='undefined'||!PVP_BOX) o.my=old&&old.st===T.status&&old.my||null; else { const B=PVP_BOX.games, gr=T.status==='groups', G=(T.games||[]).map(g=>({g,e:B.find(x=>x.id===g.id)})).find(({g,e})=>!g.res&&(g.a===me||g.b===me)&&(gr?g.grp!=null:g.grp==null)&&(!e||e.turn===me&&e.st!=='done')); if(G) o.my={id:G.e?G.e.id:null,opp:who((T.teams||{})[G.g.a===me?G.g.b:G.g.a])}; } }
  return o; }
const CUP=c=>`<svg viewBox="0 0 11 9" shape-rendering="crispEdges" fill="${c}" aria-hidden="true"><path d="M0 0h11v1H0zM0 1h1v1H0zM2 1h7v1H2zM10 1h1v1h-1zM0 2h1v1H0zM2 2h7v1H2zM10 2h1v1h-1zM1 3h9v1H1zM3 4h5v1H3zM4 5h3v1H4zM5 6h1v1H5zM4 7h3v1H4zM2 8h7v1H2z"/></svg>`, METAL=['#F0CE26','#C9CDD2','#C07A45'];
const cups=L=>{ const n=L.reduce((a,b)=>a+b,0); if(!n) return ''; return `<div class="mp-cups">${n<6?L.map((k,i)=>CUP(METAL[i]).repeat(k)).join(''):L.map((k,i)=>k?`<span>${CUP(METAL[i])}<b>${k}</b></span>`:'').join('')}</div>`; };
const pips=(g,n)=>`<div class="mp-pips">${Array.from({length:n},(_,i)=>`<i class="${g[i]==null?'':/^(w|true|1)$/i.test(String(g[i]))?'w':'l'}"></i>`).join('')}</div>`;
const p=t=>`<p>${esc(t)}</p>`;
/* (12-31, Bryan) not open to this manager yet: grey, "Coming soon", and no way in (also DYN.enter and BACK.open) */
const SHUTS={dyn:1,back:1}, shutNow=()=>window.SHUT?SHUTS:null;
function facts(){ const m=last(), L=typeof LG!=='undefined'&&LG?LG:null, shut=shutNow(), D={say:{},aria:{},op:{},lit:{},quiet:{},me:{name:ME.name,logo:ME.logo}};
  /* the season: the week, the record and the place; at its end how it went */
  if(L){ const R=L.rounds[L.cur], rec=recTxt(L.teams[0].st), pl=ordinal(standings().findIndex(x=>x.i===0)+1); let a;
    if(L.phase==='done'){ const f=(typeof myFinish==='function'&&myFinish()||{f:'Season over'}).f; a=f==='League champions'?'Champions':f.replace(/^Lost in the (.+?)( round)?$/,'Lost · $1'); } else a=R.label;
    D.say.season=[a,rec+' · '+pl]; D.aria.season=a+' · '+rec+' · '+pl; D.live=L.phase!=='done'; }
  /* Dynasty: the record and this season's eight, or that a game waits (its lights) */
  if(shut) D.shut=shut; let dy=null; if(!shut&&typeof DYN!=='undefined'){ const R=DYN.rules(); if(R&&(R.status==='ok'||R.status==='new')){ const ok=R.status==='ok', w=ok&&!!R.waiting(), rec=ok?R.s.rec:[0,0], sn=ok&&R.season?R.season():null; dy={on:ok,w}; if(w) D.lit.dyn=1;
    if(rec[0]+rec[1]>0){ D.say.dyn=p(rec[0]+'–'+rec[1])+(sn?pips(sn.g,sn.n||8):''); D.aria.dyn=rec[0]+'–'+rec[1]; } } }
  if(!shut&&typeof BACK!=='undefined'&&BACK.cups){ const c=BACK.cups(), n=c[0]+c[1]+c[2]; if(n){ D.say.back=cups(c); D.aria.back=n+(n>1?' cups':' cup'); } }
  { const n=typeof titles==='function'?titles().length:0; if(n){ D.say.hist=cups([n,0,0]); D.aria.hist=n+(n>1?' titles':' title'); } }
  D.ach=typeof ACH_ON!=='undefined'&&!!ACH_ON;
  const T=cupT(m.t), H=mineH2H(m.h), adm=typeof tourAdmin==='function'&&tourAdmin(); keep({h:H.slice(0,4).map((x,i)=>i<4?x:0),n:H.length,t:T});
  const nH=Math.max(H.length,typeof PVP_BOX!=='undefined'&&PVP_BOX?0:H.length?m.n||0:0);
  if(T.st&&T.st!=='cancelled'){ if(T.say){ D.say.tour=p(T.say); D.aria.tour=T.say; } if(T.champ){ D.op.tour=[T.champ]; D.won=1; D.aria.tour='Won by '+T.champ.name; } if(T.join){ D.join=1; D.lit.tour=1; D.aria.tour='Join · '+T.say; } }
  D.tour=T.st&&T.st!=='cancelled'?'open':T.st===undefined&&(typeof TOUR_OK==='undefined'||!TOUR_OK)&&typeof tourLast==='function'&&tourLast()===undefined?'open':adm?'new':'hist';
  if(adm&&(D.tour==='new'||T.st==='done')) D.quiet.tour='Start new';
  /* YOU ARE HERE, with the one thing to do next: a head to head game that waits, then a tournament game, then the season you are in, then a night of Dynasty, else a new season */
  if(H.length){ const x=H[0]; D.at='h2h'; D.go={t:x.inv?'See terms':'Play',do:x.inv?'terms':'game',id:x.id,aria:x.opp.name}; D.op.h2h=H.map(y=>y.opp); D.nh=nH; }
  else if(T.my){ D.at='tour'; D.go={t:'Play',do:T.my.id?'game':'tour',id:T.my.id,aria:'Tournament, '+T.my.opp.name}; D.op.tour=[T.my.opp]; D.quiet.tour=''; }
  else if(D.live) { D.at='season'; D.go={t:'Continue',do:'cont',aria:'GFL Season'}; }
  else if(dy&&dy.on){ D.at='dyn'; D.go={t:dy.w?'Continue':'Play',do:'dyn',aria:'Dynasty'}; }
  else { D.at='season'; D.go={t:'New season',do:'new',aria:''}; }
  D.h2h=H; D.tm=T.my||null; if(T.my) D.my=T.my;   /* the games themselves, for the homes that let each be tapped (v6-turns.js, v6-modes.js) */
  D.has=!!L; if(L&&D.go.do!=='new') D.quiet.season='New season'; if(T.my&&D.at!=='tour'){ D.lit.tour=1; D.op.tour=[T.my.opp]; } D.lit[D.at]=1; return D; }

/* ── DRAWING IT ── */
const cr=(t,c)=>`<span class="mp-cr${c?' '+c:''}">${crest(t)}</span>`;
const mark=D=>`<button type="button" class="mp-go" data-do="${D.go.do}"${D.go.id?` data-id="${esc(D.go.id)}"`:''} aria-label="${esc(D.go.t+(D.go.aria?', '+D.go.aria:''))}">${cr(D.me)}<span>${D.go.t}</span></button>`;
const quiet=(id,t,say)=>`<button type="button" class="mp-q" id="${id}"${say?` aria-label="${say}"`:''}><span>${t}</span></button>`, act=h=>h?`<div class="mp-act">${h}</div>`:'', fact=h=>h?`<div class="mp-say">${h}</div>`:'';
/* a sign: the name, one short fact, and what waits: your marker, the crests of who is up against you (as many as there is room for, then a number). On the smallest phone the marker takes the fact's place, but for the season's */
function sign(k,D,n){ const x=n[0]==='x', at=D.at===k, ops=D.op[k]||[], terms=at&&D.go.do==='terms', max=terms||x&&SC?1:x?2:3, many=k==='h2h'?Math.max(D.nh||0,ops.length):ops.length, show=many>max?Math.max(1,max-1):max, plus=many>show, o=`<h2 aria-hidden="true">${NAME[k].replace(/ /g,'&nbsp;')}</h2>`, me=at?mark(D):''; if(D.shut&&D.shut[k]) return o+fact(p('Coming soon'));
  const opp=ops.length?ops.slice(0,show).map(t=>cr(t,'op')).join('')+(plus?`<b class="mp-more">+${many-show}</b>`:''):'';
  if(k==='season'){ let f=''; if(D.say.season){ const [a,b]=D.say.season, r=b.split(' · ')[0]; f=p([a+' · '+b,a+' · '+r,a].find(t=>t.length<=(x?20:22))||a); } return o+fact(f)+act(me+(D.quiet.season?quiet('bt-new',at?'New':D.quiet.season,at?D.quiet.season:''):'')); }
  if(k==='h2h') return o+act(me+opp);
  if(k==='tour'){ const q=D.quiet.tour?quiet('tour-new',D.quiet.tour):'', a=me?me+opp:D.won?opp+(q||CUP(METAL[0])):q||(D.join?'<span class="mp-cr op mp-in"><i></i></span>':opp), t=D.won?'':D.say.tour||''; return o+(x&&(me||q)?act(a):fact(t)+act(a)); }
  if(k==='dyn') return o+(x&&at?'':fact(D.say.dyn))+act(me);
  return o+fact((D.say[k]||'')+(k==='hist'&&D.ach?`<button type="button" class="mp-ach" id="bt-ach" aria-label="Achievements"><span>${ACH_ICON}</span></button>`:'')); }
const ID={dyn:'bt-dyn',back:'hm-back',tour:'tour-view',h2h:'qgpvp',hist:'st-tro'}, say=(k,D)=>esc([NAME[k],D.shut&&D.shut[k]?'Coming soon':D.aria[k]||'',(D.op[k]||[]).length&&!D.won?D.op[k].map(t=>t.name).join(', '):''].filter(Boolean).join(', '));
const places=(D,n)=>KEYS.map(k=>`<div class="mp-pl${D.lit[k]?' lit':''}${D.at===k?' at':''}${D.shut&&D.shut[k]?' shut':''}" data-k="${k}"><i class="mp-lit"></i><button type="button" class="mp-hit" id="${k==='season'?(D.has?'bt-cont':'bt-new'):ID[k]}" aria-label="${say(k,D)}"${D.shut&&D.shut[k]?' disabled':''}></button><div class="mp-sg">${sign(k,D,n)}</div></div>`).join('');
let NOW='', D0=null, N='s';
function html(){ const r=room(); N=pick(r.W,r.h).n; D0=facts(); NOW=JSON.stringify(D0);
  return `<div class="mu menu hm mp"><div class="mp-map${SC?' sc':''}" id="mp-map" data-n="${N}"><div class="mp-dots"></div><i class="mp-pic"></i>${SC?'<i class="mp-side"></i><i class="mp-side r"></i><i class="mp-seam"></i><i class="mp-seam r"></i><i class="mp-foot"></i>':''}
    <div class="mp-top"><div class="mp-wm" role="img" aria-label="GFL Seasons"><b aria-hidden="true">GFL</b><span aria-hidden="true">Seasons</span></div><button type="button" class="mp-t" id="hm-how"><span>How to play</span></button>${lookBtn()}${typeof SND!=='undefined'?SND.btn('mp-t mp-snd'):''}</div>
    <div class="mp-pls">${places(D0,N)}</div></div></div>`; }
/* everything in its place for the frame as it is: whole pixels, no sign over the edge. True when the map is what shows */
function fit(){ const root=document.querySelector('#scr-match>.mp'); if(!root) return false; const map=root.firstElementChild, r=room(); if(!root.clientHeight) return true;
  const z=root.clientWidth<312?root.clientWidth/320:1, w=root.clientWidth/z, h=r.h/z, top=r.top/z, RH=root.clientHeight/z, c=pick(w,h,top,RH), q=LAY[c.n], k=c.k; map.style.zoom=z===1?'':z;   /* narrower than any phone of today (a closed Fold, 280): all of it as on one of 320, only smaller */ if(c.n!==N){ N=c.n; map.dataset.n=N; map.querySelector('.mp-pls').innerHTML=places(D0,N); wire(); }
  const pw=rnd(q.W*k), ph=rnd(q.H*k), x0=rnd((w-pw)/2), y0=top0(q,h,top,ph,k,RH), im=pic(N), sl=map.querySelector('.mp-pic'); if(im.parentNode!==sl) sl.replaceChildren(im);
  map.style.height=Math.max(RH,SC?y0+rnd(q.T*k)+needS(q,k):top+(q.need&&!D0.ach?Math.min(ph,rnd(q.need*k)):ph))+'px';   /* need: under it there is nothing but ground, which may fall off the edge of a low screen (an iPhone SE in Safari is 553 high) */
   const at=(e,x,y,W,H)=>{ const s=e.style; s.left=x+'px'; s.top=y+'px'; if(W!=null){ s.width=W+'px'; s.height=H+'px'; } }; at(im,x0,y0,pw,ph);
  const tp=map.querySelector('.mp-top'); at(tp,Math.max(0,x0),top+HEAD,Math.min(w,pw),44);
  if(SC){ map.style.setProperty('--sky',y0+rnd(q.T*k)+'px'); const gap=x0>0, tw=rnd(q.W*1.5)*k, ew=rnd(q.W*60/864)*k, ph1=rnd(q.W*112/864)*k;   /* what is left and right of the picture: the wood that goes on for ever, and over each edge a strip of trees */
    map.querySelectorAll('.mp-side,.mp-seam').forEach((e,i)=>{ const z=e.style, R=i&1, seam=i>1; z.display=gap?'block':'none'; if(!gap) return; at(e,seam?(R?x0+pw:x0)-ew:R?x0+pw:0,y0,seam?2*ew:R?w-x0-pw:x0,ph); z.backgroundImage=`url(art2/scene-${N}-${seam?'seam':'side'}.webp)`; z.backgroundSize=(seam?4*ew:tw)+'px '+ph+'px'; z.backgroundPosition=(seam?(R?-2*ew:0):R?-ph1:x0-tw)+'px 0'; });
    const ft=map.querySelector('.mp-foot'), low=parseFloat(map.style.height)-y0-ph, up=52*k; ft.style.display=low>0?'block':'none'; if(low>0){ at(ft,0,y0+ph-up,w,low+up); ft.style.setProperty('--k',k); } }   /* a window higher than the picture: the firs at its foot go on */
  const S=KEYS.map(n=>{ const e=map.querySelector('.mp-pl[data-k='+n+']'), g=e.lastElementChild; const a=q.R&&q.R[n]&&g.querySelector('.mp-act'); return {n,e,g,w:g.offsetWidth,a,aw:a?a.offsetWidth:0}; });   /* one look at all six, then all is set */
  S.forEach(({n,e,g,w:gw,a,aw})=>{ const [x,y,bw,bh]=q[n], X=rnd(x*k), Y=rnd(y*k), W=rnd(bw*k), H=rnd(bh*k), hit=e.children[1], lit=e.children[0]; at(hit,x0+X,y0+Y,W,H); at(lit,x0+X,y0+Y,W,H);
    lit.style.backgroundImage=`url(${im.src})`; lit.style.backgroundSize=lit.style.webkitMaskSize=lit.style.maskSize=pw+'px '+ph+'px'; lit.style.backgroundPosition=lit.style.webkitMaskPosition=lit.style.maskPosition=-X+'px '+-Y+'px'; lit.style.webkitMaskImage=lit.style.maskImage=`url(art2/${SKIN}-${N}-${D0.shut&&D0.shut[n]?'shut':'lit'}.webp)`;
    const l=Math.max(0,-x0)+3, gx=rnd(X+(W-gw)/2), sx=Math.max(l,Math.min(gx,Math.min(pw,w-x0)-3-gw)); at(g,x0+sx,y0+Y+H+(q.G||1));
    if(a){ const ax=sx+(gw-aw)/2; a.style.left=Math.max(l-ax,Math.min(0,rnd(q.R[n]*k)-ax-aw))+'px'; } });   /* its name right under it, in its middle */
  if(typeof LIFE!=='undefined') LIFE.show(map,{skin:SKIN,n:N,k,x:x0,y:y0,W:pw,H:ph,top,D:D0}); return true; }   /* the people (v6-life.js), over the picture and under the signs */
/* what a tap does. A place's own button and those the tiles had keep their names (setupScreen and tourWire ask for them) */
const still=()=>typeof openStill==='function'?openStill('#mp-map'):undefined, taken=(el,fn)=>typeof tapTaken==='function'?tapTaken(el,fn):fn();
const DO={ cont:()=>hub('next'), new:()=>leaguePicker(), dyn:()=>DYN.enter(), tour:()=>tourOpen(), game:(el,id)=>taken(el,()=>pvpOpen(id,still())), terms:(el,id)=>taken(el,()=>pvpAccept(id)) };
/* the other look: its pictures first (a second and a half at most), then the page, so nothing is seen half drawn */
let turning=false;
function swap(){ if(turning) return; turning=true; SC=!SC; SKIN=SC?'scene':'map'; LAY=LAYS[SKIN]; const r=room(), n=pick(r.W,r.h,r.top,r.H).n, im=pic(n), more=[window.SHUT?'shut':'lit'].concat(SC&&LAY[n].W<r.W?['side','seam']:[]).map(x=>{ const i=new Image(); i.src='art2/'+SKIN+'-'+n+'-'+x+'.webp'; return i; });
  try{ localStorage.setItem(LOOK,SKIN); }catch(e){}
  const go=()=>{ if(!turning) return; turning=false; const root=document.querySelector('#scr-match>.mp'); if(!root) return; const h=document.createElement('div'); h.innerHTML=html(); root.replaceWith(h.firstElementChild); show(); if(typeof tourWire==='function') tourWire(); if(typeof pvpBadge==='function') pvpBadge(); const b=document.getElementById('hm-look'); if(b) b.focus({preventScroll:true}); };
  Promise.all([im,...more].map(i=>i.decode?i.decode().catch(()=>{}):0)).then(go); setTimeout(go,1500); }
function wire(){ const map=$m('.mp-map'); if(!map) return; const go=map.querySelector('.mp-go'); if(go) go.onclick=()=>DO[go.dataset.do](go,go.dataset.id);
  map.querySelectorAll('.mp-sg').forEach(g=>{ g.onclick=e=>{ if(!e.target.closest('button')) g.previousElementSibling.click(); }; g.querySelectorAll('h2,.mp-say>:not(button),.mp-act>:not(button)').forEach(x=>{ x.onclick=()=>{}; }); });   /* each word answers a finger for itself: a phone gives a tap beside a button to that button, and the name then opened Start new or the achievements */
  const set=(id,fn)=>{ const e=map.querySelector('#'+id); if(e) e.onclick=fn; };
  set('bt-new',DO.new); set('bt-cont',DO.cont); set('bt-dyn',DO.dyn); set('hm-back',()=>BACK.open()); set('qgpvp',()=>pvpHub()); set('st-tro',()=>openTrophies('setup')); set('bt-ach',()=>openAch('setup')); set('hm-how',()=>HOWTO.open()); set('hm-look',swap); set('tour-new',()=>tourNew());
  set('tour-view',()=>D0.tour==='open'?tourOpen():(TRO_TAB='tour',openTrophies('setup'))); }   /* none on: the past ones, in Seasons History; the admin's Start new has its own button */
/* something this phone had asked for anyway has come in: only the signs are drawn again, and only when they say something else */
function tick(){ const map=$m('.mp-map'); if(!map) return; if(map.querySelector('.tkp')) return; D0=facts(); const s=JSON.stringify(D0); if(s===NOW) return; NOW=s; if(typeof LIFE!=='undefined') LIFE.facts(D0); const f=document.activeElement, id=f&&map.contains(f)&&f.id; map.querySelector('.mp-pls').innerHTML=places(D0,N); wire(); fit(); if(id){ const e=document.getElementById(id); if(e) e.focus({preventScroll:true}); } }
function show(){ wire(); fit(); const root=$m('.mp-map'), ok=()=>{ fit(); if(root) root.classList.add('ok'); window.__hmShown=1; };
  if(window.__hmShown||!document.fonts) return ok(); requestAnimationFrame(()=>document.fonts.ready.then(ok)); setTimeout(ok,1500); }   /* the first time the words wait for their letters; the town, the road and the ground do not */
/* the two other homes: each has html, show, fit, tick and up, and reads what is on from facts() */
const other=()=>window.SHUT?null:WHICH==='turns'&&typeof TURNS!=='undefined'?TURNS:WHICH==='modes'&&typeof MODES!=='undefined'?MODES:null, via=(k,f)=>(...a)=>{ const o=other(); return o?o[k](...a):f(...a); };
return {on,html:via('html',html),show:via('show',show),fit:via('fit',fit),tick:via('tick',tick),facts,pick,top0,needS,swap,get LAY(){ return LAY; },LAYS,get SKIN(){ return SKIN; },NAME,KEYS,DO,ID,CUP,METAL,cups,pips,cr,still,taken,room,which:WHICH,get up(){ const o=other(); return o?o.up:!!$m('.mp-map'); }}; })();
