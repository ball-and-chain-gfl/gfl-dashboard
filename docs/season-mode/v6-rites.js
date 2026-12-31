/* ═══ GFL SEASONS: WHAT THE STADIUM DOES ═══ (12-24, user: "there is a lot of pregame pagentry to set the scene. I really enjoy it being immersive")
   The rituals of a home crowd, all through the game, and the one list that keeps count of them:
     every kickoff   the rows behind the returner stand up one after another, arms up as the ball hangs
     third down      the home side on defense does its club's own thing with its arms, until the snap
     a touchdown     one of: flags across the end zone, push-ups by one of the cheerleaders, balloons (the first one only), one big cloth down over the rows
     a takeaway      one more small thing on the pole beside the far posts
     4th quarter     four fingers up
     a stop          the chains come out when it is that close
     the end         a second of nothing when the home side gives it away; every towel in the place before a late stand
   LOOKS ONLY. Nothing here rolls the game's dice, touches the clock or a spot, or makes anybody wait: it goes on behind a card
   or at the edge of the field, and the tap that closes the card ends it. What is chosen comes from the game's id and the score or
   the down, so both phones and every film choose the same.
   ANOTHER SHOW ASKS FIRST:  if(typeof RITES==='undefined'||RITES.may('mine')){ RITES.did('mine'); ... }   never two in a row: after one,
   the next two plays belong to the benches and the stands. The lab can ask for one by name: LAB.rite='balloons' (or 'none'). */
const RITES=(()=>{
'use strict';
const cl=(v,a,b)=>v<a?a:v>b?b:v, ez=k=>{ k=cl(k,0,1); return k*k*(3-2*k); }, mix=(a,b,k)=>a+(b-a)*k;
const mq=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion:reduce)'):null, still=()=>!!(mq&&mq.matches), clock=()=>performance.now()/1000;
const hash=s=>{ let h=2166136261; for(const c of String(s)){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } h^=h>>>15; h=Math.imul(h,2246822507); h^=h>>>13; return (h>>>0)/4294967296; };
const mt=()=>typeof MATCH!=='undefined'&&MATCH&&MATCH.M?MATCH.M:null, PPL=()=>typeof CAST!=='undefined'&&CAST.who?CAST:null, snd=(k,...a)=>{ try{ if(typeof SND!=='undefined'&&SND&&typeof SND[k]==='function') SND[k](...a); }catch(e){} };
let G=null, A=null, O=null, X=null;   /* this game, the show that is on, what the engine said this frame, what the home stand is doing for us */

/* ── THE LIST ── how often each may come (of the times it could), and at most how many times a game */
const SHARE={flags:.5,pushups:.25,cloth:.12,balloons:.5,towels:.75,silence:1,chains:1}, MOST={balloons:1,cloth:1,towels:1,silence:1,chains:2}, CROWDS={rise:1,gesture:1,four:1}, TDS=['flags','pushups','balloons','cloth'];
const forced=()=>typeof window!=='undefined'&&window.LAB&&window.LAB.rite||'';
const seed=()=>{ const M=mt(), h=G&&G.home||{}; return M&&M.pvp&&M.pvp.id?'p'+M.pvp.id:[h.name,h.time,h.wind?h.wind.a:'',G?G.r:0].join('|'); };
const dice=t=>hash(seed()+'|'+t);
const free=k=>!!G&&(G.did[k]||0)<(MOST[k]||99)&&!(G.show!=null&&G.n-G.show<=2);
function may(k,tag){ const f=forced(); if(CROWDS[k]||!G) return true; if(f) return f===k; return free(k)&&dice(k+(tag!=null?tag:G.n))<(SHARE[k]!=null?SHARE[k]:1); }
function did(k){ if(!G||CROWDS[k]) return; G.did[k]=(G.did[k]||0)+1; G.show=G.n; G.last=k; }

/* ── whose stadium it is ── the club by its number, so a new name keeps its ways */
const mine=()=>((G&&G.home&&G.home.k)||'o')==='o';
function club(){ const t=mine()?(typeof ME!=='undefined'?ME:null):(typeof CPU!=='undefined'?CPU:null), nm=(G&&G.home&&G.home.name)||(t&&t.name)||''; const M=mt(), d=M&&M.pvp&&M.pvp.doc; const bk=typeof BACK!=='undefined'?BACK.club(mine()):undefined; let id=bk!==undefined?bk:d&&d.a?+d.a.tid:t&&+t.teamId; if(bk===undefined&&!(id>=1&&id<=12)&&typeof TEAMS!=='undefined'&&TEAMS){ const q=TEAMS.find(z=>z.name===nm); id=q&&+q.teamId; } return id>=1&&id<=12?id:1+Math.floor(hash(nm)*12); }
const score=()=>{ const M=mt(), s=M&&M.score||[0,0]; return mine()?[s[0],s[1]]:[s[1],s[0]]; };   /* the home side's first */

/* ── ONCE A FRAME ── o = {S,cut,hb: the home side has the ball,film,dd,col: the home crowd's two colours,img} */
function tick(o){ O=o; const S=o.S, M=mt(), h=S&&S.home; if(!h) return;
  if(!G||G.home!==h){ const s=G=null; G={home:h,n:0,show:null,did:{},last:'',q:M?M.q:1,r:Math.floor(performance.now()),four:0,takes:-1,ask:0}; off(); const [a,b]=score(); G.hs=G.pre=a; G.as=b; G.cr=S.cr; G.kd=S.kick; G.rd=S.ret; G.ph=S.phase; G.id=club(); }
  const [hs,as]=score(); if(hs!==G.hs){ G.pre=G.hs; G.preA=G.as; G.hs=hs; } G.as=as;
  const ph=S.phase; if(o.cut||o.again){ G.ph=ph; G.cr=S.cr; G.kd=S.kick; G.rd=S.ret; }   /* (12-25) again: a play he has asked to see a second time. The stadium has had its say about it: no whistle, and nothing counted twice */
  if(ph==='done'&&G.ph!=='done') whistle(S,'play'); else if(S.kick&&S.kick.said&&performance.now()>=S.kick.said&&G.kd!==S.kick){ G.kd=S.kick; whistle(S,'kick'); } else if(S.ret&&S.ret.st==='over'&&G.rd!==S.ret){ G.rd=S.ret; whistle(S,'ret'); }
  G.ph=ph;
  const choose=ph==='pre'||ph==='regroup'||ph==='motion';
  if(choose&&!O.film&&(S.down>=3)) want('chains');
  if(M&&M.q!==G.q){ if(M.q===4&&G.q===3) G.four=-1; else G.four=0; G.q=M.q; }
  if(G.four===-1&&(choose||banUp())&&!A){ G.four=clock(); if(choose&&!O.film&&!banUp()&&!still()&&!FING.down&&clock()-FING.t>.6) A={k:'four',t0:clock(),dur:2.8,free:1,eye:glance}; }   /* (12-25) never on a film: in the other manager's drive the view went up to the stand while his play was being run */
  if(G.four>0&&(ph==='live'||clock()-G.four>3.4)) G.four=0; if(A&&A.free&&!choose) off();
  if(A){ if(A.card?!banUp():(clock()-A.t0>A.dur||A.phase&&A.phase!==ph)) off(); }
  paint(M); }
/* the look up at the stand as the fourth quarter starts, while the play is being picked: the first touch anywhere brings the field back, and it never starts under a finger */
const FING={down:0,t:-9}, touch=d=>()=>{ FING.down=d; FING.t=clock(); if(d&&A&&A.free&&!A.end) A.end=FING.t; };
if(typeof document!=='undefined'&&document.addEventListener){ document.addEventListener('pointerdown',touch(1),true); ['pointerup','pointercancel'].forEach(n=>document.addEventListener(n,touch(0),true)); }
const glance=(c,t)=>{ const k=c.W/30, u=ez(t/.5)*ez((2.8-t)/.5), v=A.end?1-cl((clock()-A.end)/.16,0,1):1; if(v<=0){ off(); return null; } return {x:c.FC-3,y:c.goal+14.6+8.5-c.HV*.71/k,v:30,u:u*v}; };
const banUp=()=>{ const b=typeof document!=='undefined'&&document.getElementById('ban'); return !!(b&&b.classList.contains('show')); };
const late=()=>{ const M=mt(), [a,b]=score(); return !!M&&(M.otS||M.q===4&&M.clock<=120)&&Math.abs(a-b)<=8; };
/* a play is over */
function whistle(S,what){ G.n++; const cr=S.cr, fresh=cr&&cr!==G.cr; G.cr=cr;
  const lost=O.hb&&(what==='kick'?!S.kick.good:what==='play'&&fresh&&!cr.o&&cr.s>=5.5); if(lost&&late()&&may('silence')){ begin('silence',{dur:2.6}); snd('hush',.06); return; }
  if(what!=='kick'&&O.hb&&(what==='ret'?S.ret.res&&S.ret.res.td:cr&&fresh&&cr.o&&cr.s>=7)) want('td'); if(O.film&&O.hb&&fresh&&cr.o&&cr.s>=7&&watching()){ const [h,a]=score(); touchdown(6,h+6,h+':'+a,0,1); return; } if(what==='play') chains(S); }
const watching=()=>{ const M=mt(); return !!(M&&M.pvp&&document.getElementById('rpbar')); };
const begin=(k,x)=>{ did(k); A=Object.assign({k,t0:clock()},x); };
function off(){ A=null; HELD=null; }
/* (12-25, Bryan: "the new drive summary with the replays doesnt show the play, it only shows the endzone") A FILM HAS THE FIELD TO ITSELF. After a touchdown the card's show holds the view on the end zone and
   its stand; a play tapped on the drive's field ran under that same view, out of the picture. The engine says when a film starts (1) and when it is over (0): what is on behind the card waits, view and people,
   and goes on from where it was */
let HELD=null; function aside(on){ if(on){ if(A&&A.card){ HELD=[A,clock()-A.t0]; A=null; } } else if(HELD){ A=HELD[0]; A.t0=clock()-HELD[1]; HELD=null; } }
/* everybody a ritual needs, painted ahead of it: the stand's own extra poses, then the people, when the painters have nothing else to do and no play is on */
const POSES={1:['CLAP'],2:['CLAP'],3:[],4:['ONE','CLAP'],5:['CLAP'],6:['ONE'],7:[],8:[],9:['ONE','CLAP'],10:['CLAP'],11:['CLAP'],12:[]};
function paint(M){ const P=CROWD.POSE, C=PPL(), S=O.S, [a,b]=score(), L=['BST',...POSES[G.id]], close=Math.abs(a-b)<=8, f=forced(), add=k=>{ if(!L.includes(k)) L.push(k); };
  if(M&&(M.q===3||G.four)) add('FOUR'); if(M&&(M.q>=4&&close||f==='silence')) add('HEAD'); if(M&&(M.q>=3&&close&&!G.did.towels||A&&A.k==='towels'||f==='towels')&&!G.home.rain){ add('TWA'); add('TWB'); } if(f==='pushups'||C) add('CLAP'); CROWD.extra(L.map(k=>P[k]));
  if(!C||S.phase==='live'||C.left()>0) return; G.ask++; if(G.ask===1) want('td'); else if(G.ask===2) want('chains'); else if(G.ask===3) runners().forEach(o=>C.cloth(dummy(),o,0,0,0,1,-1)); }
/* ahead of everybody else in the queue, when it is about to happen: at the whistle of a touchdown, and while the play for a third down is being picked */
function want(k){ const C=PPL(), T=C&&typeof SIDEL!=='undefined'&&SIDEL.people(0); if(!T||!T.yell||!C.first||G['p'+k]) return; G['p'+k]=1; C.first(()=>{
  if(k==='td'){ C.need(T.yell,'pushup',['right']); runners().slice(0,2).forEach(o=>C.need(o,'runFlag',['right'])); C.need(T.yell,'run',['right']); }
  else { const [p,q,r]=crew(); [p,q].forEach(o=>{ C.need(o,'runFlag',['left']); C.need(o,'post',['left']); }); C.need(r,'knees',['downRight']); C.need(r,'first',['upRight'],8); C.need(r,'short',['down'],4); } }); }
let DUM=null; const dummy=()=>DUM||(DUM=document.createElement('canvas').getContext('2d'));

/* ── THE CARD ── comes up: o is the card, vis how many pixels of the field are left above it. True when a show takes the field over: then the view is ours until the card is gone */
function card(o,vis,snap){ if(A&&A.k==='silence'&&clock()-A.t0<A.dur) return false; off(); const M=mt(); if(!G||!O||!M||M.simAll||!snap||typeof CROWD==='undefined'||typeof STAGE!=='undefined'&&STAGE.on) return false;
  try{ if(M.q===4&&G.q===3){ G.four=-1; G.q=4; } const [hs,as]=score(), before=hs!==G.hs?G.hs:G.pre, A0=hs!==G.hs?G.as:G.preA!=null?G.preA:as, kick=O.S.phase==='kick';
    if(o.art===(mine()?'td':'td_them')&&hs-before>=6&&!kick&&!/try/.test(o.title||'')) return touchdown(hs-before,hs,before+':'+A0,vis);
    /* the visitors have it next, late and close */
    const next=/^(Their ball|Kick off|Second half)$/.test(o.btn)?'cpu':/^(Your ball|Take the field)$/.test(o.btn)?'me':'';
    if(next===(mine()?'cpu':'me')&&(M.q===3||M.q===4)&&!M.otS&&Math.abs(hs-as)<=8&&!G.home.rain&&!still()&&may('towels')){ begin('towels',{card:1,vis,eye:kick?null:rowsEye(-7)}); CROWD.quiet(0,TOW); snd('hush',.3); return !kick; }
    if(G.four&&!kick&&G.ph!=='kick'){ G.four=clock()+.3; A={k:'four',t0:clock(),card:1,vis,eye:rowsEye(-5)}; return true; } }catch(e){ console.error(e); off(); }
  return false; }
/* one of four, chosen by the dice; the balloons are for the first one of the day. film: the other manager is watching it, so it goes on in the film itself, at the edge of the picture, and nobody moves the view.
   (12-30; LAB.flagsOnce=0: as it was) the flags are run once: did the two run through the end zone at the whistle (S.sig.f, which the film has too), the ones of the stand stay down, and their share goes to the push-ups and the big cloth */
function touchdown(pts,total,tag,vis,film){ const f=forced(), ran=!!(O.S&&O.S.sig&&O.S.sig.f)&&!(typeof window!=='undefined'&&window.LAB&&window.LAB.flagsOnce===0); let k='';
  if(f) k=TDS.includes(f)?f:''; else { if(!free('td')) return false; const first=parseInt(tag)<6&&!still(), u=dice('td'+tag); let T=first?[['balloons',.5],['flags',.3],['pushups',.1],['cloth',.1]]:[['flags',.5],['pushups',.25],['cloth',.12]]; if(ran) T=first?[['balloons',.5],['pushups',.25],['cloth',.25]]:[['pushups',.588],['cloth',.282]]; let a=0; for(const [n,w] of T){ a+=w; if(u<a){ k=n; break; } }
    if(k&&(!free(k)||k===G.last)) k=ran?['pushups','cloth'].find(n=>n!==G.last&&free(n))||'':G.last==='flags'?'pushups':'flags'; }
  if(!k||!PPL()&&(k==='flags'||k==='pushups')) return false; const n=total>=28?total:pts;
  if(film) begin(k,{phase:'done',n,slow:total>=28,dur:k==='pushups'?reps(n,total>=28).end+1.6:5}); else begin(k,{card:1,vis,n,slow:total>=28,eye:k==='pushups'?rowsEye(-6.2,.4):k==='cloth'?rowsEye(-8.6,.72):rowsEye(-4,.5)}); CROWD.react(0,k==='pushups'?reps(n,total>=28).end+3:6); return true; }

/* ── THE VIEW behind the card ── x: yards from the middle of the field; up: how much of the picture above the end line's grass goes to the stand. Everything has to fit into what the card leaves free */
const rowsEye=(x,up)=>c=>{ let v=30; const vis=Math.max(40,A.vis); let h=vis/(c.W/v);   /* (12-24) a phone on its side: the card may leave nothing above it, and the view must still be one */ if(h<17){ v=Math.min(40,v*17/h); h=vis/(c.W/v); } const R=cl((h-10)*(up||.5),4,10.5), top=c.goal+14.6+R, k=c.W/v; return {x:c.FC+cl(x,-26.65+v/2-5,26.65-v/2+5),y:top-c.HV*.71/k,v}; };
function eye(c){ if(!A||!A.eye) return null; const t=clock()-A.t0, e=A.eye(c,t); if(!e) return null; const u=still()?1:e.u!=null?e.u:ez(t/.65); return {x:mix(c.x,e.x,u),y:mix(c.y,e.y,u),v:mix(c.v,e.v,u)}; }
/* a kickoff starts with the picture lower, so the stand behind him is in it, and comes up the field with the ball */
let LOW=0; const low=(t,at,tall)=>{ if(at!=null) LOW=still()||typeof CROWD==='undefined'?0:cl(at+27.8-.29*tall,8,21); return t<.6?LOW:0; };   /* the same seven rows of it, however deep he waits and however short the phone is (tall: the picture's height in yards) */

/* ── THE HOME STAND ── asked once a frame whether it is ours, and then for every group of every row: [pose, off the ground, to the side] */
function busy(t){ X=null; if(!G||!O||!O.S) return false; const S=O.S;
  if(A){ const a=t-A.t0; if(A.k==='towels'?a<TOW+4.2:A.k==='silence'?a<2.4:A.k==='pushups'?a<reps(A.n,A.slow).end+.2:false){ X={k:A.k,t:a}; return true; } }
  if(S.phase==='ret'&&S.ret&&S.ret.kind==='ko'&&(S.ret.ready?!banUp():S.t<1.75)){ X={k:'rise',t:S.ret.ready?0:S.t}; return true; }
  if(G.four>0&&t>=G.four){ X={k:'four',t:t-G.four}; return true; }
  const dn=O.dd?O.dd.d:S.down, K=S.kick, wait=S.phase==='pre'||S.phase==='regroup'||S.phase==='motion'||S.phase==='kick'&&K&&K.st==='meter'&&!K.pat;
  if(wait&&!O.hb&&(dn>=3||S.phase==='kick')&&CROWD.mood()[0]!=='roar'){ X={k:'gesture',t}; return true; } return false; }
const PO=[0,0,0], give=(p,l,d)=>{ PO[0]=p; PO[1]=l||0; PO[2]=d||0; return PO; };
function crowd(n,r,g,now,h,br){ const P=CROWD.POSE, t=X.t; if(n) return X.k==='silence'&&t<.85?give(P.SIT):null;
  switch(X.k){
    case 'rise': { const st=br!=null?P.BST:P.STAND, a=t-.03-(br!=null?br*.065:.45+r*.03)-h*.05; if(still()) return give(st); if(a<0) return give(P.SIT); if(a<.07) return give(st,1); if(t<1.5+h*.3) return give(P.UPA,a<.3?Math.round(Math.sin((a-.07)/.23*Math.PI)*3):0); return give(st); }   /* up out of the seat with both arms, one row after the other, a second of it */
    case 'four': return t<h*.3||t>3.1+h*.2?give(P.STAND):give(P.FOUR,still()?0:Math.sin(now*3.4+r*.5)>.2?1:0);
    case 'towels': { const a=t-TOW-h*.12; if(a<0) return give(P.SIT); return give(Math.floor(a*3.4+h*2)%2?P.TWB:P.TWA,Math.round(Math.abs(Math.sin((a*3.4+h)*Math.PI))*3)); }
    case 'silence': return give(t<h*.08?P.SIT:P.HEAD);
    case 'pushups': { if(r>4) return null; const q=reps(A.n,A.slow).at(t-ARRIVE); return q==null?give(P.STAND):give(q.k>.3&&q.k<.72?P.STAND:P.CLAP,q.k>.3&&q.k<.72?0:1); }
    case 'gesture': return gesture(P,r,g,h,t); }
  return null; }
/* on third down: twelve ways, by the club's number. In time with each other, two beats a second */
function gesture(P,r,g,h,t){ if(still()) return give(G.id===6||G.id===4||G.id===9?P.ONE:G.id===3||G.id===12?P.STAND:P.UPA); const S=P.STAND, C=P.CLAP, b=t*2, i=Math.floor(b), f=b-i;
  switch(G.id){
    case 1: { const u=(t%5)/5, w=t%5*(1.3+u*2.6), q=w-Math.floor(w); return give(q<.45?C:S,q<.45?1:0); }                    /* clapping that gets faster */
    case 2: { const k=i%4; return k===3?give(S):give(f<.5?C:S,f<.5?1:0); }                                                 /* clap, clap, clap, and a rest */
    case 3: return give(P.UPB,0,Math.sin(t*2.4)*4.5);                                                                    /* every row sways the same way */
    case 4: return f<.62?give(P.ONE,f<.3?1:0):give(C);                                                                   /* the hammer */
    case 5: return give(f<.55?P.UPB:C,0);                                                                                /* the jaws, open and shut */
    case 6: { const a=t*5; return give(P.ONE,Math.round(1+Math.sin(a)*1.4),Math.cos(a)*2.4); }                              /* round and round overhead */
    case 7: return give(f<.5?P.UPB:P.UPA,f<.5?0:2);                                                                       /* hands together high overhead */
    case 8: return give(P.UPB,Math.floor(t*9+h*9)%2,(Math.floor(t*7+h*13)%3-1)*1.1);                                       /* hands up, fingers going */
    case 9: { const q=(t*1.05-r*.09)%1, u=q<0?q+1:q; return u<.6?give(P.ONE,u>.45?2:0):give(C,-1); }                       /* the pick, one row after the other */
    case 10: return give(i%2&&f<.5?C:S,i%2&&f<.5?1:0);                                                                  /* on two and four */
    case 11: { const q=t%1.9; return q<1.3?give(S):q<1.62?give(P.UPB,1):give(C,2); }                                      /* one hard clap, all together */
    default: return give(P.STAND,0,Math.sin(t*2.6)*(r&1?5:-5)); } }                                                     /* the rows lean, each against the next */
const phones=()=>!!X&&X.k==='four';

/* ── FLAGS ACROSS THE END ZONE ── the club's letters if it has three or more, the crest on every one if not. Left to right, so the one in front carries the last letter */
let FL=null; const letters=n=>{ const w=String(n||'').replace(/^the\s+/i,'').split(/[\s-]+/).filter(x=>x&&!/^(a|an|and|of|in|to|be)$/i.test(x)).map(x=>(x.match(/[a-z0-9]/i)||[''])[0].toUpperCase()).join(''); return w.length>=3&&w.length<=6?w:''; };
function glyph(ch){ const cv=document.createElement('canvas'); cv.width=26; cv.height=22; const x=cv.getContext('2d',{willReadFrequently:true}); x.font='400 24px Silkscreen, Inter, sans-serif'; x.textAlign='center'; x.textBaseline='alphabetic'; x.fillStyle='#fff'; x.fillText(ch,13,19); const d=x.getImageData(0,0,26,22), D=d.data, on=new Uint8Array(26*22); for(let i=0;i<on.length;i++) on[i]=D[i*4+3]>110?1:0;
  const at=(i,j)=>i>=0&&j>=0&&i<26&&j<22&&on[j*26+i]; for(let j=0;j<22;j++) for(let i=0;i<26;i++){ const o=(j*26+i)*4, w=at(i,j), e=!w&&(at(i-1,j)||at(i+1,j)||at(i,j-1)||at(i,j+1)); D[o]=w?253:20; D[o+1]=w?254:14; D[o+2]=w?252:18; D[o+3]=w||e?255:0; } x.putImageData(d,0,0); return {cv,w:26,h:22}; }
function runners(){ const C=PPL(), c=O.col, im=O.img, ok=im&&im.complete&&im.naturalWidth, nm=(G.home&&G.home.name)||'', key=c.join()+nm+(ok?im.src:''); if(FL&&FL.key===key) return FL.L; const w=letters(nm), P=[3,8].map(s=>C.who('flag',{p:c[0],q:c[1]},s)), cr=ok?C.crest(im,26):null, N=w?w.length:4;
  FL={key,L:Array.from({length:N},(_,i)=>Object.assign({},P[i%2],{id:i*2,crest:w?glyph(w[i]):cr}))}; return FL.L; }
const GAP=4.3, RUN=10.2;
function flags(L,t,now){ const C=PPL(), F=runners(), n=F.length, S=O.S, x0=O.FC-4-15-3, y=S.goal+8.5, add=(o,p,q,x,yy,face)=>L.push({x,y:yy,state:'',xt:(ctx,X_,Y,s)=>C.put(ctx,o,p,q,X_,Y,face,s,0,!o.last)});
  F.forEach((o,i)=>{ if(still()) return add(o,'pole',i*.3,O.FC-4+(i-(n-1)/2)*GAP,y,'down'); const x=x0+(t-.35)*RUN-(n-1-i)*GAP; if(x>x0-1&&x<O.FC+14) add(o,'runFlag',now+i*.21,x,y-(i&1)*.45,'right'); }); }

/* ── THE PUSH-UPS ── one for each point of this score, .48 s apiece; from 28 on he does the whole total, slower and slower */
const ARRIVE=.95, RP=new Map(); function reps(n,slow){ const k=n+(slow?'s':''); if(RP.has(k)) return RP.get(k); const T=[0]; for(let i=0;i<n;i++) T.push(T[i]+(slow?.36+.5*Math.pow(i/n,2):.48)); const o={end:ARRIVE+T[n],at(t){ if(t<0||t>=T[n]) return null; let i=0; while(T[i+1]<=t) i++; return {i,k:(t-T[i])/(T[i+1]-T[i])}; }}; RP.set(k,o); return o; }
/* where the man who does them is, for v6-sideline.js: null when he is one of the row */
function lead(now){ if(!A||A.k!=='pushups') return null; const t=now-A.t0, x1=-2.9; if(still()) return {x:x1,d:.6,p:'pushup',t:0,face:'right'}; if(t<ARRIVE){ const k=cl((t-.1)/(ARRIVE-.2),0,1); return {x:mix(-11.65,x1,k),d:mix(1.75,.6,k),p:k<1?'run':'hips',t:now,face:k<1?'right':'down'}; }
  const q=reps(A.n,A.slow), a=q.at(t-ARRIVE); if(a) return {x:x1,d:.6,p:'pushup',t:a.k*.479,face:'right'}; const e=t-q.end; return A.slow&&e<1.1?{x:x1,d:.6,p:'pushup',t:.24,face:'right'}:{x:x1,d:.6,p:'arms',t:e,face:'down'}; }

/* ── THE CLOTH ── one picture, painted once: the club's colour, its second colour round the edge, the crest in the middle, folds in it */
let CLO=null; const CW=128, CH=82; const hex=(c,k)=>{ const v=parseInt(String(c).slice(1),16), t=k<0?0:255, a=Math.abs(k), f=s=>Math.round(mix(v>>s&255,t,a)); return 'rgb('+f(16)+','+f(8)+','+f(0)+')'; };
const bounds=q=>{ const d=q.cv.getContext('2d',{willReadFrequently:true}).getImageData(0,0,q.w,q.h).data; let x0=q.w,x1=0,y0=q.h,y1=0; for(let j=0;j<q.h;j++) for(let i=0;i<q.w;i++) if(d[(j*q.w+i)*4+3]>120){ x0=Math.min(x0,i); x1=Math.max(x1,i); y0=Math.min(y0,j); y1=Math.max(y1,j); } return x1<x0?{x:0,y:0,w:q.w,h:q.h}:{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1}; };
function bigCloth(){ const c=O.col, im=O.img, ok=im&&im.complete&&im.naturalWidth, key=c.join()+(ok?im.src:''); if(CLO&&CLO.key===key) return CLO.cv; const cv=document.createElement('canvas'); cv.width=CW; cv.height=CH; const x=cv.getContext('2d'); x.imageSmoothingEnabled=false; x.fillStyle='#140e12'; x.fillRect(0,0,CW,CH); x.fillStyle=c[1]; x.fillRect(1,1,CW-2,CH-2); x.fillStyle=c[0]; x.fillRect(6,6,CW-12,CH-12);
  let q=ok&&PPL()?PPL().crest(im,64):null, b=q&&bounds(q); if(q){ const k=Math.min((CH-14)/b.h,(CW-24)/b.w); if(k>1.08){ q=PPL().crest(im,Math.round(64*k)); b=q&&bounds(q); } } if(q) x.drawImage(q.cv,Math.round(CW/2-b.x-b.w/2),Math.round(CH/2-b.y-b.h/2)); else { x.fillStyle=c[1]; for(let i=0;i<5;i++) x.fillRect(CW/2-26+i*11,CH/2-18+(i%2)*3,6,34); }
  for(let i=9;i<CW-6;i+=17){ x.fillStyle='rgba(0,0,0,.13)'; x.fillRect(i,1,3,CH-2); x.fillStyle='rgba(255,255,255,.10)'; x.fillRect(i+4,1,2,CH-2); } CLO={key,cv}; return cv; }
function cloth(ctx,toS,s,end){ if(!A||A.k!=='cloth'||!O) return; const t=clock()-A.t0-.5; if(t<0&&!still()) return; const cv=bigCloth(), k=still()?1:ez(t/.55), h=Math.max(3,Math.round(CH*k)), x=Math.round(toS(O.FC-8.6,0)[0]-CW/2*s), y=Math.round(toS(0,end+4.6)[1]-(CH+5)*s); ctx.save(); ctx.imageSmoothingEnabled=false;
  for(let i=0;i<CW;i+=8){ const d=still()||k<1?0:Math.round(Math.sin(t*2.3+i*.085)*1.4)*s; ctx.drawImage(cv,i,0,8,h,x+i*s,y+d,8*s+.5,h*s); }
  if(k<1){ ctx.fillStyle='#140e12'; ctx.fillRect(x-s,y+(h-1)*s,(CW+2)*s,7*s); ctx.fillStyle=hex(O.col[1],-.18); ctx.fillRect(x,y+h*s,CW*s,5*s); ctx.fillStyle=hex(O.col[1],.2); ctx.fillRect(x,y+(h+1)*s,CW*s,s); } ctx.restore(); }

/* ── BALLOONS ── two dozen, out of the home rows and up past us: we look down from above, so what goes up comes nearer. One balloon, four sizes, painted once a colour */
const light=c=>{ const v=parseInt(String(c).slice(1),16); return ((v>>16)*.3+(v>>8&255)*.59+(v&255)*.11)>150; }; let BAL=null; const BZ=[4,8,12,17]; function balloons(){ const key=O.col.join(); if(BAL&&BAL.key===key) return BAL.P; const one=(d,c)=>{ const w=d+2, h=Math.round(d*1.2)+4, cv=document.createElement('canvas'); cv.width=w; cv.height=h; const x=cv.getContext('2d'), P=(i,j,k)=>{ x.fillStyle=k; x.fillRect(i,j,1,1); }, r=d/2, on=(i,j)=>{ const u=(i-w/2+.5)/r, v=(j-1-r*1.15)/(r*1.15); return u*u+v*v<=1.02; };
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){ if(on(i,j)){ const u=(i-w/2+.5)/r, v=(j-1-r*1.15)/(r*1.15); P(i,j,u*.7+v*.7>.55?hex(c,-.3):u*.7+v*.7<-.45?hex(c,.28):c); } else if(on(i-1,j)||on(i+1,j)||on(i,j-1)||on(i,j+1)) P(i,j,'#140e12'); }
    if(d>5){ P(Math.round(w/2-r*.42),Math.round(r*.7)+1,'#ffffff'); if(d>8) P(Math.round(w/2-r*.42)-1,Math.round(r*.7)+2,'#ffffff'); } P(w>>1,h-2,hex(c,-.3)); P((w>>1)-1,h-2,'#140e12'); P((w>>1)+1,h-2,'#140e12'); return cv; };
  BAL={key,P:[O.col[0],light(O.col[1])||light(O.col[0])?O.col[1]:'#F4F3EE'].map(c=>BZ.map(d=>one(d,c)))}; return BAL.P; }
function over(ctx,W,H,toS,K,s){ if(!A||A.k!=='balloons'||still()) return; const t=clock()-A.t0-.45, P=balloons(), S=O.S, w=G.home.wind, cw=typeof CROWD!=='undefined'?CROWD.wind:null, wx=cw!=null?cl(cw/14,-1,1):w&&w.mph?Math.cos(w.a||0)*Math.min(1,w.mph/14):.25;   /* (12-30) the same wind as the ribbons, the rain and the flags (draw in v6-engine.js): it turns with the quarter */ if(t<0||t>4.6) return; const cx=W/2, vis=A.vis||H*.6; ctx.save(); ctx.imageSmoothingEnabled=false;
  const L=[]; for(let i=0;i<24;i++){ const a=hash('b'+i), b=hash('c'+i), d=(i%8)*.13+a*.5, u=(t-d)/2.5; if(u<=0||u>=1) continue; const [bx,by]=toS(O.FC-18+((i*7)%24)*1.2+b,S.goal+9.6+a*6), z=u*u*.8+u*.2, x=bx+(bx-cx)*z*.9+wx*K*4*z+Math.sin(u*7+a*9)*3, y=by-z*vis*.62; L.push([z,x,y,i]); }
  L.sort((p,q)=>p[0]-q[0]).forEach(([z,x,y,i])=>{ const n=z<.1?0:z<.3?1:z<.58?2:3, c=P[i&1][n], cw=c.width*s, ch=c.height*s, X_=Math.round(x-cw/2), Y=Math.round(y-ch/2), l=(6+n*5)*s, sw=Math.sin(t*4+i)*2*s; ctx.strokeStyle='rgba(235,238,244,.65)'; ctx.lineWidth=Math.max(1,s*.8); ctx.beginPath(); ctx.moveTo(X_+cw/2,Y+ch-s); ctx.quadraticCurveTo(X_+cw/2+sw,Y+ch+l*.5,X_+cw/2-sw*.5-wx*l*.4,Y+ch+l); ctx.stroke(); ctx.drawImage(c,X_,Y,Math.round(cw),Math.round(ch)); }); ctx.restore(); }

/* ── IN AMONG THE MEN ── [x, y, how to draw him] for the engine to sort in with the players: whoever is further up the field goes first */
function men(){ if(!A||!O||!PPL()) return null; const t=clock()-A.t0, L=[]; if(A.k==='flags') flags(L,t,clock()); else if(A.k==='chains') measure(L,t); return L.length?L:null; }

/* ── THE MEASUREMENT ── a third or fourth down that ended within half a yard of the marker, at most twice a game. The yards of a play are rounded, so the marker that counts is half a yard short of the
   line on the board: what the ball is past it, or short of it, is exactly what decided the down. The spot, the clock and the down are the game's: this only shows them */
const crew=()=>{ const C=PPL(); return [C.who('chain',null,21),C.who('chain',null,24),C.who('ref',null,5)]; };
function chains(S){ const R=S.result, c=S.carrier; if(O.film||!R||!c||c.side!=='o'||!(R.kind==='gain'||R.kind==='loss')||still()||!PPL()) return; const M=mt(); if(!M||M.conv||M.simAll||M.drill||!(S.down>=3||forced()==='chains')||S.goal<=S.togo) return;
  const m=c.y-(S.togo-.5); if(Math.abs(m)>.5||(R.yards>=S.togo)!==(m>=0)||!may('chains','c'+S.yd+':'+S.down)) return; begin('chains',{dur:2.75,phase:'done',x:c.x+(c.x>O.FC+18?-2.4:2.4),line:S.togo,m,made:m>=0,eye:(q,t)=>({x:cl(A.x+.6,q.FC-24,q.FC+24),y:A.line-q.HV*(.71-.6)/(q.W/13.5),v:13.5,u:ez((t-.1)/.55)*(1-ez((t-2.3)/.45))})}); }
function measure(L,t){ const C=PPL(), [p,q,r]=crew(), k=ez((t-.05)/.75), x=A.x+mix(9,1.1,k), pull=ez((t-.85)/.3), y1=mix(A.line-.9,A.line,pull), run=k<1, now=clock(); [p,q].forEach(o=>{ o.post='stick'; });
  L.push({x,y:y1,state:'',xt:(ctx,X_,Y,s)=>{ const w=Math.max(1,s*.8), sag=(1-pull)*5*s, H=ctx.canvas.height; ctx.save(); ctx.strokeStyle='rgba(214,219,226,.9)'; ctx.lineWidth=w; ctx.setLineDash([2.4*s,1.6*s]); ctx.beginPath(); ctx.moveTo(X_,Y); ctx.quadraticCurveTo(X_+sag,Y+H*.25,X_,Y+H*.5); ctx.stroke(); ctx.restore(); C.put(ctx,p,run?'runFlag':'post',now,X_,Y,'left',s,0,!p.last); }});
  L.push({x,y:y1-10,state:'',xt:(ctx,X_,Y,s)=>C.put(ctx,q,run?'runFlag':'post',now+.3,X_,Y,'left',s,0,!q.last)});
  L.push({x:A.x-1.3,y:A.line+A.m,state:'',xt:(ctx,X_,Y,s)=>ball(ctx,X_+1.3*s*10.4,Y,s)});
  const say=t>1.45; L.push({x:A.x-1.5,y:A.line+1.9,state:'',xt:(ctx,X_,Y,s)=>C.put(ctx,r,say?(A.made?'first':'short'):'knees',say?t-1.45:now,X_,Y,say?(A.made?'upRight':'down'):'downRight',s,0,!r.last)}); }   /* he bends over it from beyond, so nobody hides the ball, or him */
let BL=null; function ball(ctx,x,y,s){ if(!BL){ const R=['..o..','.oho.','ohooo','ohwoO','ohwoO','ohwoO','ooooO','.ooO.','..O..'], C={o:'#8a4b2a',h:'#b06a41',O:'#5f301a',w:'#f6f7f4'}; BL=sprite(R,C); } ctx.save(); ctx.imageSmoothingEnabled=false; ctx.fillStyle='rgba(0,0,0,.35)'; ctx.fillRect(Math.round(x-2*s),Math.round(y+2*s),Math.round(6*s),Math.round(8*s)); ctx.drawImage(BL.cv,Math.round(x-BL.w*s/2),Math.round(y-s),Math.round(BL.w*s),Math.round(BL.h*s)); ctx.restore(); }
/* a small picture from rows of letters, with the players' dark edge round it */
function sprite(R,C){ const w=Math.max(...R.map(r=>r.length))+2, h=R.length+2, cv=document.createElement('canvas'); cv.width=w; cv.height=h; const x=cv.getContext('2d'), at=(i,j)=>{ const r=R[j-1], k=r&&r[i-1]; return k&&k!=='.'?k:''; }; for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const k=at(i,j); if(k){ x.fillStyle=C[k]||'#ffffff'; x.fillRect(i,j,1,1); } else if(at(i-1,j)||at(i+1,j)||at(i,j-1)||at(i,j+1)){ x.fillStyle='#140e12'; x.fillRect(i,j,1,1); } } return {cv,w,h}; }

/* ── THE POLE ── beside the far posts: one more small thing on it for every ball the home defense takes away. What it is goes by the club's number */
const THING={1:[['......RR.','.....RWWR','RR.RRRRRR','RWRRWRRRR','RRRRRRRRR','WWWWWWWWW'],{R:'#c9333f',W:'#f6f3e8'}],
  2:[['..www..','.wwwws.','wwdwwds','wwwwwws','wdwwdss','.wwwss.','..sss..'],{w:'#ffffff',s:'#c3cad3',d:'#aab2bd'}],
  3:[['....y....','...hyY...','..hyyYY..','..hyyYY..','..hyyYY..','.hyyyYYY.','hyyyyyYYY','....Y....'],{h:'#ffe48a',y:'#e6b53a',Y:'#a97a1a'}],
  4:[['..aaaaa..','..abbba..','aaabcbaaa','abbacabba','abcbabcba','abbbabbba','aaaaaaaaa'],{a:'#e2b7dd',b:'#a873b4',c:'#6d3f86'}],
  5:[['....gg..','...g....','..ooooo.','.ohhoooO','.ohooooO','.oooooOO','.ooooOOO','..oOOOO.'],{o:'#ff9a2e',h:'#ffd08a',O:'#d06c12',g:'#3f9a52'}],
  6:[['..bbbbb..','..bhbbb..','..bhbbb..','..bhbbb..','..ppppp..','bbbbbbbbb','.bbbbbbb.'],{b:'#7a4a2c',h:'#a56a42',p:'#8a4bb0'}],
  7:[['..ooooo..','.oohkooO.','ookoookoO','okkkkkkkO','ookoookoO','.oookooO.','..ooOOO..'],{o:'#e8833a',h:'#ffb27a',O:'#b85a1c',k:'#3a2014'}],
  8:[['...ggggg...','..gGgGgGg..','.gGGgGgGGg.','.ggGgGgGgg.','gggggggggggg','.yyyyyyyyyy.'],{g:'#6fae4e',G:'#3f7a34',y:'#e6d08a'}],
  9:[['...ssss...','.sssbbsss.','ss..bb..ss','s...bb...s','....bb....','....bb....','....bb....','....bb....'],{s:'#c6ced8',b:'#8a5a34'}],
  10:[['..mmmmm..','.mhmmmmM.','.hmmmmmM.','mmmmmmmMM','mmmmm....','mmmmkkkkk','mmmM.k..k','.mMkkkkk.'],{m:'#b3202c',h:'#e8606a',M:'#7c121c',k:'#d5dae0'}],
  11:[['....w....','....w....','...www...','wwwwwwwww','.wwwwwww.','..wwwww..','..ww.ww..','.ww...ww.'],{w:'#fdfefc'}],
  12:[['....p....','..ppPpp..','.pPpPpPp.','pPpPpPpPp','pPpPpPpPp','.pPpPpPp.','..pPpPp..','..ppppp..'],{p:'#ffd9c2',P:'#e39a7c'}]};
let TH=null; const thing=()=>{ if(TH&&TH.id===G.id) return TH; const [R,C]=THING[G.id], q=sprite(R,C); q.id=G.id; return TH=q; };
/* how many the home defense has taken today: yours by its own numbers, theirs by what you gave away */
function takes(){ const M=mt(); if(!M) return 0; const n=mine()?((M.dst&&M.dst.int||0)+(M.dst&&M.dst.fum||0)):((M.st&&M.st.int||0)+(M.ps||[]).reduce((a,p)=>a+(p.fum||0),0)); if(n!==G.takes){ if(G.takes>=0&&n>G.takes) G.drop=0; else G.drop=1; G.takes=n; } return n; }
/* x, y: the foot of it on the screen; h how tall; s the size of an art pixel */
function pole(ctx,x,y,h,s){ if(!G||!O) return; const n=Math.min(9,takes()), q=thing(), B=(a,b,w,k,c)=>{ ctx.fillStyle=c; ctx.fillRect(Math.round(a),Math.round(b),Math.max(1,Math.round(w)),Math.max(1,Math.round(k))); }; ctx.save(); ctx.imageSmoothingEnabled=false;
  B(x-5*s,y-s,10*s,2*s,'rgba(0,0,0,.35)'); B(x-3.5*s,y-3*s,7*s,3*s,'#140e12'); B(x-2.5*s,y-2.6*s,5*s,1.6*s,'#8d96a2'); B(x-1.5*s,y-h,3*s,h-2*s,'#140e12'); B(x-.5*s,y-h+s,1.2*s,h-4*s,'#c3cad3'); B(x-2.5*s,y-h-3*s,5*s,4*s,'#140e12'); B(x-1.5*s,y-h-2*s,3*s,2*s,O.col[1]);
  if(G.drop===0) G.drop=clock(); const step=Math.min(q.h+.5,(h/s-10)/Math.max(1,n)); for(let i=0;i<n;i++){ const nw=i===n-1&&G.drop>1?clock()-G.drop:9, u=still()?1:cl(nw/.45,0,1), hop=(1-u*u)*(h-(i+1)*step*s), bump=u>=1&&nw<.7&&!still()?Math.abs(Math.sin((nw-.45)*12.5))*2*s:0; ctx.drawImage(q.cv,Math.round(x-q.w*s/2),Math.round(y-4*s-(i*step+q.h)*s-hop-bump),Math.round(q.w*s),Math.round(q.h*s)); } ctx.restore(); }

const TOW=1.8;   /* how long the stand is quiet before the towels */
/* how high four fingers stand on a raised hand, for the men on the bench (v6-sideline.js) */
const four=()=>!!(G&&G.four>0&&clock()>=G.four+.1&&clock()-G.four<3.1);
function fingers(ctx,q,s,col){ if(!q) return; ctx.fillStyle=col||'#f0c9a0'; for(let i=0;i<4;i++) ctx.fillRect(Math.round(q.x+(i*2-3.5)*s),Math.round(q.y-5*s),Math.max(1,Math.round(s)),Math.round(4*s)); }
const safe=(f,d)=>(...a)=>{ try{ return f(...a); }catch(e){ if(!safe.e){ safe.e=1; console.error(e); } A=null; X=null; return d; } };
return {may,did,tick:safe(tick),card,off,aside,eye:safe(eye,null),low,busy:safe(busy,false),crowd:safe(crowd,null),phones,men:safe(men,null),lead:safe(lead,null),cloth:safe(cloth),over:safe(over),pole:safe(pole),four,fingers,_s:()=>({G,A,X}),_letters:letters,_club:club};
})();
