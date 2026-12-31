/* v6-story.js: THE GAME'S STORY (12-23). It watches the match from outside: after every play it notes the win chance, who made
   the play and how far it went, and keeps the films of the plays that moved the win chance most. From that come the instant
   replay, halftime, the drive as it went down the field, and the game line and the player of the game on the final screen.
   Nothing here plays, scores or times anything: a film always runs on a frozen game (GAME.snap, then GAME.restore) and only
   when the player asks for it. Films stay in memory; a head-to-head game's go on the phone too, if there is room to spare.
   None of it ever goes to the database. */
const STORY=(()=>{
  const FACEROW=true;   /* (12-29) faces on the big plays at halftime and at the end */
  const PER=6, CAP_KB=2600, PHONE_KB=170, PHONE_ALL=1.6e6, KEY='gfl-story-';
  const $s=s=>document.querySelector(s), calm=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
  const sm=x=>{ x=clamp(x,0,1); return x*x*(3-2*x); }, op=r=>r==='a'?'b':'a';
  /* pts: [game seconds, your win chance]; plays: one entry a play; films by name; qs: the line score; credit: win chance added by each man */
  const fresh=()=>({pts:[],plays:[],films:{},pend:[],qs:[],credit:{},n:0,ot:0,drv:null,di:0,fk:null,turn:null,o:{}});
  let G=fresh();
  const safe=f=>{ try{ return f(); }catch(e){ console.error(e); } };
  const M=()=>MATCH.M, QL=()=>(M()&&M().qlen)||420;

  /* THE TWO COLOURS are the scoreboard's own (barCols in v6-match.js): each side's, bright enough for the dark, never two alike.
     lit: a little lighter still, for a number written in one */
  const two=()=>MATCH.cols?MATCH.cols():['#3f8fea','#c8233e'], lit=c=>{ let k=0; while(lumC(c)<.42&&k++<5) c=mixC(c,'#ffffff',.12); return c; };

  /* ── WHO MADE IT ── */
  const short=n=>{ const w=String(n||'').trim().split(/\s+/); return w.length>1?w[0][0]+'. '+lastN(n):String(n||''); };
  const dName=d=>d&&typeof d==='object'?(d.season?d.season+' ':'')+d.n:'Defense';
  const five=()=>{ const m=M(); return m.lineup&&m.lineup.length?m.lineup:(DR.got||[]).slice(0,5); }, myD=()=>DR.got&&DR.got[5], theirD=()=>CPU.dst&&typeof CPU.dst==='object'?CPU.dst:M().oppD;
  /* the defender a line of the play-by-play starts with ("Sauce Gardner won it in the air."); a bare number is nobody to name */
  const manIn=t=>{ const k=String(t||'').match(/^(.+?) (?:knocks|punches|won it|was the only|gets (?:him|a hand)|got a hand|hits him)/); return k&&!/^#/.test(k[1])?short(k[1]):''; };
  /* the one of the five a line names, for a drive read back from its record */
  const inFive=(t,L,noQb)=>{ const s=String(t||''); return (L||[]).find((p,i)=>p&&!(noQb&&i===0)&&(s.includes(p.n)||new RegExp('(^|[^\\w])'+lastN(p.n).replace(/[^\w]/g,'.')+'([^\\w]|$)').test(s)))||null; };

  /* ── THE WIN CHANCE AFTER A PLAY ── MATCH.wpAt is the scoreboard's own number for any spot on the field. College overtime has no
     clock, so there it comes from the score and from who still has the ball to come. */
  function otW(O,diff,side,yd,end,K){ const E=O.n>=3?.96:4.4, had=s=>!!(O.had&&O.had[K(s)]);
    const left=s=>had(s)||(s===side&&end)?null:s===side&&yd!=null?E+(clamp(yd,50,99)-75)/25*((O.n>=3?2:6.9)-E):E, a=left('me'), b=left('cpu'), n=(a!=null)+(b!=null);
    if(!n) return diff>0?1:diff<0?0:.5; const z=(diff+(a||0)-(b||0))/(3.3*Math.sqrt(n)); return clamp(1/(1+Math.exp(-1.7*z)),.01,.99); }
  /* the scoreboard's number in college overtime. o.end: the possession is over, though its card is still up */
  function ot(o){ const m=M(), O=m.otS, D=m.drv, end=!!(o.end||D&&(D.nx!=null||D.me&&m.poss==='me'&&m.pk&&m.pk.t==='end'));
    return otW(O,m.score[0]-m.score[1]+(o.add||0),m.poss,O.n>=3||end?null:o.yd!=null?o.yd:m.poss==='me'?m.yd:m.cyd,end,s=>m.pvp?(s==='me'?m.pvp.role:op(m.pvp.role)):s); }
  /* a: {side who had the ball, yd where it is now, end: that possession is over, next:{poss,yd}, add: points not on the board yet,
     pat: 1 or -1, the try after a touchdown still to come, for you or for them}; c, for a play read back later: {diff, left, O} */
  function after(a,c){ const m=M(); c=c||{diff:m.score[0]-m.score[1],O:m.otS}; const O=c.O, C=!!(O&&O.college);
    if(a.pat){ const go2=C&&O.n>1, p=go2?.48:.96, at=k=>after(Object.assign({},a,{pat:0,add:(a.add||0)+k}),c); return p*at(a.pat*(go2?2:1))+(1-p)*at(0); }
    if(C) return otW(O,c.diff+(a.add||0),a.side,a.yd,!!a.end,s=>m.pvp?(s==='me'?m.pvp.role:op(m.pvp.role)):s);
    return MATCH.wpAt(Object.assign(a.end?{poss:a.next.poss,yd:a.next.yd}:{poss:a.side,yd:a.yd},{add:a.add,diff:c.diff,left:c.left})); }

  /* ── THE LOG ── */
  const lastPt=()=>G.pts[G.pts.length-1];
  const clockT=()=>{ const m=M(), L=lastPt(); if(m.otS){ G.ot=(G.ot||4*QL())+26; return G.ot; } return Math.max(L?L[0]:0,MATCH.gsec()); };
  /* the line score: points on the board and not yet in a quarter go in this one (k names it when the clock has already moved on) */
  function tally(k){ const m=M(); if(!m||m.pvp) return; const i=k!=null?k:m.otS?4:clamp(m.q,1,4)-1; while(G.qs.length<=i) G.qs.push([0,0]); for(const s of [0,1]) G.qs[i][s]+=m.score[s]-G.qs.reduce((a,q)=>a+q[s],0); }
  const credit=(side,p,v)=>{ if(!p||!v) return; const k=side+':'+(p.id!=null?p.id:p.n)+':'+(p.season||''), c=G.credit[k]||(G.credit[k]={side,p,v:0}); c.v+=v; };
  /* p: {by: 0 your side made it, 1 theirs; who, what, yds, kind}; b and a: your win chance before and after it; at: where a play read back later belongs */
  function note(p,b,a,at){ const m=M(), t=at?at.t:clockT(); if(!G.pts.length) G.pts.push([0,b]); const L=lastPt(); if(Math.abs(L[1]-b)>.004) G.pts.push([Math.max(L[0],at?at.t0:t-6),b]);
    G.pts.push([t,a]); Object.assign(p,{t,w:a,dw:a-b,n:G.n++,q:at?at.q:m.otS?4:clamp(m.q,1,4)-1}); if(at){ p.di=at.di; p.pi=at.pi; G.plays.push(p); return p; }
    /* its place in the drive, so the drive's own bars can find it */
    stashSoon(); if(m.drv&&!p.off){ if(G.drv!==m.drv){ G.drv=m.drv; G.di++; } p.di=G.di; p.pi=m.drv.plays.length-1; } G.plays.push(p); return p; }
  /* the film being recorded as a play ends: named now, collected once it is whole */
  function filmFor(p,swap){ const m=M(), L=GAME.films?GAME.films():[], i=L.length-1; if(i<0||!L[i].part&&!p.off) return; p.fid=m.pvp&&m.pvp.fk?m.pvp.fk+':'+((m.pvp.fzBase||0)+i):'s'+p.n; G.pend.push({fid:p.fid,i,swap:!!swap}); }

  /* your play, just booked: r its result, S the field, L the five who ran it, b the win chance before it, was: the spot and whether it was a two-point try */
  /* FACES (12-29): a play keeps its man (id, se: his season), or the defense that made it (df), for the picture on its row. One that has
     neither, a kick, or a play of a game saved before this, keeps the team's crest */
  function whose(p,man,D){ if(!FACEROW) return; if(D) p.df=D.n; else if(man&&man.id!=null&&!String(man.id).startsWith('bk-')&&p.who===short(man.n)){ p.id=man.id; p.se=man.season; } }
  function mine(r,S,L,b,was){ const m=M(), td=r.kind==='td', th=!!S.thrown||r.head==='Thrown away', qb=L[0]||{}, car=S.carrier&&S.carrier.slot!=null?L[S.carrier.slot]:null, rec=S.catcher&&S.catcher.slot!=null?L[S.catcher.slot]:null;
    const man=(th?rec:car)||qb, end=!!(m.pk&&m.pk.t==='end'), D=manIn(r.body)||dName(theirD()), y=td?100-was.yd:r.yards||0, over=yd=>({side:'me',end:true,next:{poss:'cpu',yd}});
    const a=was.conv?after(over(25)):td?after(Object.assign(over(25),{pat:1})):end?after(over(m.pk.yd)):after({side:'me',yd:m.yd}), p={by:0,kind:r.kind,yds:null,off:was.conv};
    if(was.conv) Object.assign(p,td?{who:short(man.n),what:'Two points'}:{by:1,who:D,what:'Two-point stop'});
    else if(td) Object.assign(p,{who:short(man.n),what:th?'TD catch':'TD run',yds:y});
    else if(r.kind==='to') Object.assign(p,{by:1,who:D,what:r.head==='Intercepted'?'Interception':r.head==='Strip sack'?'Strip sack':'Forced fumble'});
    else if(r.kind==='safety') Object.assign(p,{by:1,who:D,what:'Safety'});
    else if(S.knee) Object.assign(p,{who:short(qb.n),what:'Knee',yds:y,quiet:1});
    else if(end) Object.assign(p,{by:1,who:dName(theirD()),what:'4th down stop'});
    else if(!th&&!car) Object.assign(p,{by:1,who:D,what:'Sack',yds:y});
    else if(r.kind==='inc') Object.assign(p,{by:1,who:D,what:'Incomplete'});
    else Object.assign(p,{who:short(man.n),what:th?'Catch':'Run',yds:y});
    whose(p,S.knee?qb:man,p.by?theirD():null); note(p,b,a); filmFor(p,false); if(S.knee) return p;   /* nobody's doing */
    /* a catch is the passer's and the receiver's between them; everything else is one man's */
    if(th&&rec&&S.caught){ credit(0,qb,p.dw*.45); credit(0,rec,p.dw*.55); } else credit(0,th?qb:car||qb,p.dw); credit(1,theirD(),-p.dw); return p; }
  /* a play from a drive that runs on its own, theirs (side 1) or yours when it is simmed (side 0), or one read back from a
     head-to-head drive's record (c, at). It may bring its own man (p.who, a card) and its own film (p.film: {F, swap}).
     ran: for your side, the man whose line just grew */
  function auto(p,b,side,ran,c,at){ const k=p.kind, g=p.to-p.from, us=side===0, me=us?'me':'cpu', ot=us?'cpu':'me', sg=us?1:-1, R=us?five():CPU.roster||[], team=us?ME:CPU, DT=us?theirD():myD(), D=manIn(p.sub)||dName(DT), aft=x=>after(x,c);
    const down4=p.dn!=null&&p.dn>=4&&/^(run|pass|loss|inc)$/.test(k)&&g<p.tg, sack=/^Sacked/.test(p.call||''), pass=k==='pass'||k==='inc'||sack||(k==='td'&&(p.via==='pass'||p.call==='Touchdown pass')), over=yd=>({side:me,end:true,next:{poss:ot,yd:clamp(yd,1,99)}});
    const a=k==='td'?aft(Object.assign(over(25),{add:6*sg,pat:sg})):k==='two'?aft(Object.assign(over(25),{add:p.good?2*sg:0})):k==='safety'?aft(Object.assign(over(35),{add:-2*sg})):k==='onside'?aft(p.rec?{side:me,yd:p.to}:over(100-p.to)):k==='fg'?aft(p.good?Object.assign(over(25),{add:3*sg}):over(Math.max(20,100-p.from))):k==='punt'||k==='to'||down4||p.last?aft(over(p.to>=100?20:100-p.to)):aft({side:me,yd:clamp(p.to,1,99)});
    const named=!ran&&!p.who&&(p.sub||p.ret)?inFive(p.ret?p.call:p.sub,R,pass):null, man=ran||p.who||named||(pass?R[0]:R[1]), nm=short((man||{}).n)||team.name, caught=pass&&man&&man!==R[0], o={by:side,kind:k,yds:null,off:/^(fg|punt|two|ret|onside)$/.test(k)||!!p.ret};
    if(p.ret) Object.assign(o,{who:named?short(named.n):team.name,what:(p.ret==='ko'?'Kick return':'Punt return')+(k==='td'?' TD':''),yds:p.call==='Touchback'?0:g,quiet:k!=='td'&&g<30?1:0});
    else if(k==='td') Object.assign(o,{who:nm,what:caught?'TD catch':pass?'TD pass':'TD run',yds:g});
    else if(k==='to') Object.assign(o,{by:1-side,who:D,what:/Strip/.test(p.call||'')?'Strip sack':/Fumble/.test(p.call||'')?'Forced fumble':'Interception'});
    else if(k==='safety') Object.assign(o,{by:1-side,who:D,what:'Safety'});
    else if(k==='two') Object.assign(o,p.good?{who:team.name,what:'Two points'}:{by:1-side,who:dName(DT),what:'Two-point stop'});
    else if(k==='onside') Object.assign(o,{by:p.rec?side:1-side,who:(p.rec?team:us?CPU:ME).name,what:'Onside kick',quiet:p.rec?0:1});
    else if(k==='fg') Object.assign(o,{who:team.name,what:p.good?'Field goal':'Missed field goal',yds:100-p.from+17});
    else if(k==='punt') Object.assign(o,{who:team.name,what:'Punt',yds:g,quiet:1});
    else if(p.call==='Knee') Object.assign(o,{who:short((R[0]||{}).n)||team.name,what:'Knee',yds:g,quiet:1});
    else if(down4) Object.assign(o,{by:1-side,who:dName(DT),what:'4th down stop'});
    else if(sack) Object.assign(o,{by:1-side,who:D,what:'Sack',yds:g});
    else if(k==='inc') Object.assign(o,{by:1-side,who:D,what:'Incomplete'});
    else Object.assign(o,{who:nm,what:caught?'Catch':pass?'Pass':'Run',yds:g});
    whose(o,p.call==='Knee'?R[0]:man,o.by!==side&&k!=='onside'?DT:null); note(o,b,a,at); const m=M(); if(p.film){ o.fid='s'+o.n; keep(o.fid,p.film.F||p.film,p.film.swap!==false); trim(); } else if(m.pvp&&p.f!=null&&(at?at.fk:G.fk)) o.fid=(at?at.fk:G.fk)+':'+p.f;
    if((!o.off||k==='td')&&p.call!=='Knee'){ const v=o.dw*sg; if(p.ret) credit(side,named,v); else { if(caught&&(k==='pass'||k==='td')){ credit(side,R[0],v*.45); credit(side,man,v*.55); } else credit(side,pass?R[0]:man,v*(pass&&v>0&&!p.sub?.6:1)); credit(1-side,DT,-v); } } return o; }
  /* HEAD TO HEAD is played over hours, on two phones: its story is read back from the drives themselves, only the ones this
     phone has already shown, and your own if it has just ended and is still on its way */
  function reread(){ const m=M(), P=m&&m.pvp; if(!P||!P.doc) return; const R=P.role, H=op(R), Q=QL(), sec=a=>a?Math.min(4*Q,(Math.min(4,a.q)-1)*Q+Q-Math.max(0,a.clock||0)):0, D=(P.doc.drives||[]).slice(0,P.idx).filter(d=>d&&d.plays&&d.after);
    if(!P.spec&&P.fk&&(P.plays||[]).length&&!D.some(d=>d.fk===P.fk)) D.push({by:R,fk:P.fk,plays:P.plays,after:{score:{[R]:m.score[0],[H]:m.score[1]},q:m.q,clock:m.clock}});
    Object.assign(G,{pts:[],plays:[],qs:[],credit:{},n:0,ot:0,drv:null,di:0}); const s=[0,0]; let pr=null;
    D.forEach(d=>{ const own=d.by===R, side=own?'me':'cpu', t0=sec(pr), t1=Math.max(t0,sec(d.after)), tot=d.plays.reduce((a,p)=>a+(p.s||5),0)||1, O=pr&&pr.ot&&pr.ot.c?{college:true,n:pr.ot.n,had:pr.ot.had||{}}:null, dn={n:1,g:10}; let u=0; G.di++;
      if(!G.pts.length) G.pts.push([0,MATCH.wpAt({poss:'-',left:4*Q,diff:0})]);
      d.plays.forEach((p,j)=>{ const tb=O?G.ot||4*Q:t0+(t1-t0)*u/tot; u+=p.s||5; const ta=O?(G.ot=tb+26):t0+(t1-t0)*u/tot, q=O?4:clamp(Math.ceil(ta/Q-1e-6)-1,0,3), diff=s[0]-s[1], add=(i,v)=>{ s[i]+=v; while(G.qs.length<=q) G.qs.push([0,0]); G.qs[q][i]+=v; }, me=own?0:1;
        while(G.qs.length<=q) G.qs.push([0,0]);
        if(p.kind!=='pat'){ const live=/^(run|pass|loss|inc)$/.test(p.kind), end=live&&j===d.plays.length-1&&d.next!==d.by&&!d.done&&!d.otStart&&t1<4*Q&&d.after.clock!==Q; auto(end?Object.assign({},p,{last:1,dn:4,tg:99}):p,after({side,yd:p.ret==='ko'?25:p.from},{diff,left:4*Q-tb,O}),me,null,{diff,left:4*Q-ta,O},{t:ta,t0:tb,q,di:G.di,pi:j,fk:d.fk}); }
        if(p.kind==='td') add(me,6); else if(p.kind==='fg'&&p.good) add(me,3); else if(p.kind==='pat'&&p.good) add(me,1); else if(p.kind==='two'&&p.good) add(me,2); else if(p.kind==='safety') add(1-me,2); }); pr=d.after; });
    trim(); }
  /* your return, before it is booked: worth what it gained on a touchback or a fair catch */
  function returned(r,o){ const ko=o.kind==='ko', b=after({side:'me',yd:ko?25:o.at}), a=r.td?after({side:'me',end:true,next:{poss:'cpu',yd:25},add:6,pat:1}):after({side:'me',yd:clamp(r.yd||25,1,99)}), man=inFive(r.who,five());
    const p=note({by:0,kind:r.td?'td':'ret',who:r.who?short(man?man.n:r.who):ME.name,what:(ko?'Kick return':'Punt return')+(r.td?' TD':''),yds:r.td?r.len:r.n||0,off:true,quiet:r.tb||(!r.td&&(r.n||0)<30)?1:0},b,a); whose(p,man); filmFor(p,false); credit(0,man,p.dw); }
  function kicked(b,s0,dist){ const m=M(), good=m.score[0]>s0; note({by:0,kind:'fg',who:ME.name,what:good?'Field goal':'Missed field goal',yds:dist,off:true},b,after({side:'me',end:true,next:{poss:'cpu',yd:m.pk?m.pk.yd:25}})); }

  /* ── THE FILMS ── a play knows its film by name (fid). Kept: six for each side, the plays that moved the win chance most; every
     touchdown and takeaway while there is room; and the drive you are on, so its card can play them */
  const kbOf=F=>{ try{ return JSON.stringify(F).length/1024; }catch(e){ return 1e6; } }, isBig=p=>p.kind==='td'||p.kind==='to'||p.kind==='safety';
  function keep(fid,F,swap){ if(F&&F.fr&&F.fr.length) G.films[fid]={F,swap:!!swap,kb:kbOf(F)}; }
  function pull(){ if(!G.pend.length||!GAME.films) return; const L=GAME.films(); G.pend=G.pend.filter(x=>{ const F=L[x.i]; if(!F||F.part) return !!F; keep(x.fid,F,x.swap); return false; }); trim(); }
  /* a new drive is about to wipe the engine's list: whatever is still recording is kept as far as it got */
  function flush(){ if(G.pend.length&&GAME.films){ const L=GAME.films(); G.pend.forEach(x=>{ const F=L[x.i]; if(F) keep(x.fid,{m:F.m,fr:F.fr,ev:F.ev,res:F.res},x.swap); }); } G.pend=[]; trim(); }
  function trim(){ const names=Object.keys(G.films); if(names.length<=PER) return; const has=G.plays.filter(p=>p.fid&&G.films[p.fid]), size=(a,b)=>Math.abs(b.dw)-Math.abs(a.dw), top=s=>has.filter(p=>p.by===s).sort(size).slice(0,PER), last=has.length?has[has.length-1].di:null, now=p=>last!=null&&p.di===last;
    const want=new Set([...top(0),...top(1),...has.filter(p=>isBig(p)||now(p))].map(p=>p.fid)), known=new Set(G.plays.map(p=>p.fid)); names.forEach(n=>{ if(known.has(n)&&!want.has(n)) delete G.films[n]; });   /* a film no play has claimed yet waits for its play */
    let kb=Object.values(G.films).reduce((a,f)=>a+(f.kb||0),0); const small=has.filter(p=>G.films[p.fid]&&!now(p)).sort((a,b)=>-size(a,b)); while(kb>CAP_KB&&small.length){ const f=small.shift().fid; kb-=G.films[f].kb||0; delete G.films[f]; } }
  /* A HEAD-TO-HEAD GAME IS PLAYED OVER HOURS, and the app is closed between moves: its kept films wait on this phone, packed. No
     more than 170 KB, one other game's beside it, only while everything the site keeps on the phone is under 1.6 million letters
     (it may hold about 5), gone once the final screen has them, and the first thing to go if a save is ever refused. */
  let stT=0; const keys=()=>Array.from({length:localStorage.length},(_,i)=>localStorage.key(i));
  function stashSoon(k){ const m=M(); if(!m||!m.pvp||m.pvp.spec||!MATCH.zip||typeof setTimeout!=='function') return; clearTimeout(stT); stT=setTimeout(()=>stash(k||0),k?4000:2200); }
  async function stash(k){ const m=M(), P=m&&m.pvp, key=P&&KEY+P.id; if(!P||P.spec||m.q>4) return; safe(pull); if(G.pend.length&&k<3) stashSoon(k+1); const g=G;
    try{ for(const n of Object.keys(g.films)){ const f=g.films[n]; if(f&&!f.z&&f.F) f.z=await MATCH.zip(f.F); } if(G!==g||M().pvp!==P||M().q>4) return;
      const out={}, L=G.plays.filter(p=>p.fid&&G.films[p.fid]&&G.films[p.fid].z).sort(bigger); let n=0; for(const p of L){ const f=G.films[p.fid]; if(n+f.z.length>PHONE_KB*1024) continue; n+=f.z.length; out[p.fid]={z:f.z,s:f.swap?1:0}; }
      const old=[]; let all=0; keys().forEach(q=>{ const len=q.length+(localStorage.getItem(q)||'').length; if(q!==key) all+=len; if(q.startsWith(KEY)&&q!==key&&q!==KEY+'in') old.push([q,len]); });
      while(old.length>1||(old.length&&all+n>PHONE_ALL)){ const [q,len]=old.shift(); all-=len; localStorage.removeItem(q); }
      if(!n||all+n>PHONE_ALL) localStorage.removeItem(key); else localStorage.setItem(key,JSON.stringify(out));
    }catch(e){ try{ localStorage.removeItem(key); }catch(x){} } }
  function drop(k){ let n=0; keys().forEach(q=>{ if(q.startsWith(KEY)&&q!==KEY+'in'&&q!==k){ localStorage.removeItem(q); n++; } }); return n; }
  function roomy(){ if(typeof Storage==='undefined') return; const set=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){ try{ return set.call(this,k,v); }catch(e){ if(this!==localStorage||String(k).startsWith(KEY)||!drop(k)) throw e; return set.call(this,k,v); } }; }
  function unstash(id){ try{ const o=JSON.parse(localStorage.getItem(KEY+id)||'null'); for(const n in o||{}) if(o[n]&&o[n].z&&!G.films[n]) G.films[n]={z:o[n].z,swap:!!o[n].s,kb:o[n].z.length/1024}; }catch(e){} }

  /* a play's film, ready to run: from the engine while it is still recording, from memory, or unpacked from the phone */
  async function filmOf(p){ if(!p||!p.fid) return null; const x=G.pend.find(q=>q.fid===p.fid); if(x&&GAME.films){ const F=GAME.films()[x.i]; if(F) return {F,swap:x.swap}; }
    const f=G.films[p.fid]; if(!f) return null; if(!f.F&&f.z){ try{ f.F=await MATCH.unzip(f.z); }catch(e){} } return f.F?f:null; }
  const hasFilm=p=>!!(p&&p.fid&&(G.films[p.fid]||G.pend.some(x=>x.fid===p.fid)));
  /* HEAD TO HEAD: nothing plays while the other manager has the move (G.turn, when a screen knows it before the game's record does);
     somebody watching a tournament game always may */
  const free=()=>{ const m=M(), P=m&&m.pvp; if(!P||P.spec||m.q>4) return true; if(G.turn!=null) return G.turn; return !!P.mine||!!P.over||!!(P.doc&&(P.doc.status==='done'||P.doc.next===P.role)); };
  const canPlay=p=>hasFilm(p)&&free();

  /* ── WATCHING ── the match's own functions run exactly as they were; a note is taken once each is done, and a note that fails never stops the game */
  function hook(){ const wrap=(o,k,f)=>{ const g=o&&o[k]; if(typeof g==='function') o[k]=function(...a){ return f((...x)=>g.apply(this,x.length?x:a),a); }; };
    const st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st); safe(roomy);
    /* Next during a replay: the field comes back first, then the tap does what it always did */
    document.addEventListener('click',e=>{ if(W0&&e.target&&e.target.closest&&e.target.closest('#acts')) rest(); },true);
    wrap(MATCH,'start',(go,[o])=>{ safe(()=>rest()); document.querySelectorAll('.sty-sh').forEach(n=>n.remove()); G=fresh(); G.o=o||{}; if(o&&o.pvp&&!o.pvp.spec) unstash(o.pvp.id); return go(); });
    /* points go in the quarter they were scored in: counted as they are scored, and once more before the next play */
    wrap(GAME,'sit',go=>{ safe(tally); return go(); }); wrap(typeof SIM!=='undefined'?SIM:null,'start',(go,[yd,off,cb,o])=>{ safe(tally); return go(yd,off,typeof cb==='function'?(...r)=>{ cb(...r); safe(tally); }:cb,o); });
    wrap(GAME,'pat',(go,[cb])=>go((...r)=>{ cb(...r); safe(tally); }));
    /* the season's own box score for the other team, as it is booked: the final screen shows the same numbers */
    if(typeof window.linesFrom==='function'){ const lf=window.linesFrom; window.linesFrom=function(L){ const r=lf.apply(this,arguments); if(G.grab) G.lt={L,r}; return r; }; }
    wrap(MATCH,'played',(go,[r])=>{ const m=M(), L=five().slice(), was={yd:m.yd,conv:!!m.conv}; safe(pull); const b=safe(()=>after({side:'me',yd:was.yd})), out=go(); if(b!=null) safe(()=>mine(r,GAME.S,L,b,was)); safe(tally); return out; });
    wrap(MATCH,'cpuTick',(go,[,p])=>{ const b=safe(()=>after({side:'cpu',yd:p.from})), out=go(); if(b!=null) safe(()=>auto(p,b,1)); return out; });
    wrap(MATCH,'meTick',(go,[,p])=>{ const m=M(), b=safe(()=>after({side:'me',yd:p.from})), pre=m.ps.map(s=>[s.rec,s.car]), out=go(); if(b!=null) safe(()=>{ const i=m.ps.findIndex((s,j)=>s.rec>pre[j][0]||s.car>pre[j][1]); auto(p,b,0,i>=0?five()[i]:null); }); return out; });
    wrap(MATCH,'kick',(go,[d])=>{ const m=M(), s0=m.score[0], b=safe(()=>after({side:'me',yd:m.yd})), out=go(); if(b!=null) safe(()=>kicked(b,s0,d)); safe(tally); return out; });
    wrap(MATCH,'punt',go=>{ const m=M(), b=safe(()=>after({side:'me',yd:m.yd})), out=go(); if(b!=null) safe(()=>note({by:0,kind:'punt',who:ME.name,what:'Punt',yds:null,off:true,quiet:1},b,after({side:'me',end:true,next:{poss:'cpu',yd:m.pk.yd}}))); return out; });
    wrap(GAME,'ret',(go,[o,cb])=>cb?go(o,r=>{ safe(()=>returned(r,o||{})); cb(r); }):go());
    wrap(GAME,'onside',(go,[cb])=>go(r=>{ safe(()=>{ const b=after({side:'me',end:true,next:{poss:'cpu',yd:25}}); filmFor(note({by:r.rec?0:1,kind:'onside',who:r.rec?ME.name:CPU.name,what:'Onside kick',yds:null,off:true,quiet:r.rec?0:1},b,r.rec?after({side:'me',yd:r.yd}):after({side:'me',end:true,next:{poss:'cpu',yd:100-r.yd}})),false); }); if(cb) cb(r); }));
    wrap(GAME,'filmReset',go=>{ safe(flush); return go(); }); }
  /* a head-to-head film as it is unpacked for watching: kept under its drive's name, shown nowhere until that drive's recap */
  function film(fk,f,F,swap){ G.fk=fk; if(fk&&f!=null&&F) keep(fk+':'+f,F,swap); stashSoon(); }

  /* ═══ PLAYING A FILM AGAIN ═══ from the play that was, on the field, at half speed around the moment that made it, with the camera
     closer on the ball there. The game underneath stands still: it is put away first and put back after, whatever happens in between. */
  const MOVE=/^(Trucked|Stiff arm|Steamrolled|Broke his ankles|Escaped|Mossed|Ripped away|Over the top|Through two|Snatched it|One hand|Full extension|Toe tap|Toe drag|Reaches across|Stripped|Strip sack|Picked off|Diving pick|Undercut|One-hand pick|Tipped & picked)$/;
  /* where that moment is on a film: the ball lost, a move that worked, the catch, or a runner's closest shave */
  function moment(F){ const fr=F.fr, men=[], S={}, shaves=[]; let X=null, live=null, done=null, lost=null, move=null, got=null;
    fr.forEach((f,i)=>{ X=X?X.map((v,j)=>v+f.q[j]):f.q.slice(); if(f.p) for(let j=0;j<f.p.length;j+=2) men[f.p[j]]=Object.assign(men[f.p[j]]||{},f.p[j+1]); if(f.s) Object.assign(S,f.s);
      if(live==null&&/^(live|ret)$/.test(S.phase)) live=i; if(done==null&&S.phase==='done') done=i; if(done!=null) return;
      if(lost==null&&(S.picker||S.loose)) lost=i; if(got==null&&S.caught) got=i; if(f.s&&f.s.pops){ const q=f.s.pops[f.s.pops.length-1]; if(q&&MOVE.test(q.text)) move=i; }
      const c=S.carrier||S.ret&&S.ret.R, k=c&&c.$!=null?c.$:null; if(k!=null&&X[k*3+1]>10){ let d=99; men.forEach((m,j)=>{ if(m&&j!==k&&m.side!==(men[k]||{}).side&&!m.down) d=Math.min(d,Math.hypot(X[j*3]-X[k*3],X[j*3+1]-X[k*3+1])/10); }); shaves.push([d,i]); } });
    const end=done!=null?done:fr.length-1, near=shaves.filter(s=>fr[s[1]].r<fr[end].r-700).sort((a,b)=>a[0]-b[0])[0], at=lost!=null?lost:move!=null?move:got!=null?got:near?near[1]:end; return {at,live:live||0,done:end}; }
  /* the film as a replay shows it: no more than five seconds before the moment, and off soon after the whistle */
  function reel(F){ const m=moment(F), fr=F.fr, all=!(window.LAB&&LAB.scenes===0), td=/>Touchdown</.test(F.res||'')||all&&fr.some(f=>f.s&&f.s.flashT!=null), stop=fr[m.done].r+(td?(all?9000:1700):1000);   /* (12-30) a touchdown to the end of what he does about it: the film stops there by itself */ let k=fr.length-1; while(k>m.done&&fr[k].r>stop) k--;
    const T=[0]; for(let i=1;i<fr.length;i++){ const dr=fr[i].r-fr[i-1].r, dt=fr[i].t-fr[i-1].t; T.push(T[i-1]+(dt>0?Math.min(dt,dr):dr)/1000); }   /* the game's own seconds: a play that was slowed as it was lived is not slowed twice */
    let a=m.live; while(a<m.at&&T[m.at]-T[a]>5) a++; return {F:Object.assign({},F,{fr:fr.slice(0,k+1)}),T,at:m.at,from:a>m.live?a:Math.max(0,m.live-3)}; }
  function eyeFor(q){ const fr=q.F.fr, T=q.T, M0=T[q.at], still=calm(); let i=0, x=null, y=0, v=0, sp=1;
    return e=>{ const r=e.r*1000; while(i+1<fr.length&&fr[i+1].r<=r) i++; const j=Math.min(fr.length-1,i+1), dr=Math.max(1,fr[j].r-fr[i].r), u=clamp((r-fr[i].r)/dr,0,1), t=T[i]+(T[j]-T[i])*u, near=sm((t-M0+.8)/.4)*(1-sm((t-M0-.55)/.5));
      const S=e.S, b=S.ball||{}, a=b.air, w=a?clamp((S.t-a.t0)/a.dur,0,1):0, f=a?{x:a.from.x+(a.to.x-a.from.x)*w,y:a.from.y+(a.to.y-a.from.y)*w}:S.carrier||b.holder||S.ret&&S.ret.R, z=still?0:near;
      const V=e.view*.9+(21-e.view*.9)*z, K=e.W/V, tx=f?S.cam.x+(f.x-S.cam.x)*z:S.cam.x, ty=f?S.cam.y+(f.y-.13*e.H/K-S.cam.y)*z:S.cam.y, k=1-Math.exp(-e.dt*7);
      if(x==null){ x=tx; y=ty; v=V; } else { x+=(tx-x)*k; y+=(ty-y)*k; v+=(V-v)*k; }
      sp+=(clamp((1-.5*near)/clamp((T[j]-T[i])*1000/dr,.2,1),.5,2.6)-sp)*Math.min(1,e.dt*11); return {x,y,v,sp}; }; }

  /* one runs at a time: W0 = {z: the field as it was, p, back: what to do once it is over} */
  let W0=null;
  async function roll(p,back,show){ if(!canPlay(p)) return false; const f=await filmOf(p); if(!f) return false; if(!W0&&GAME.filmPlaying()) return false;
    const q=reel(f.F), z=W0?W0.z:GAME.snap(), me={z,p,back}; W0=null; if(GAME.filmPlaying()) GAME.filmAbort(); W0=me; if(show) GAME.show(true);
    GAME.playFilm(q.F,{swap:f.swap,hold:.35,onEnd:()=>{ if(W0===me) rest(true); }}); GAME.filmFx({soft:true,eye:eyeFor(q),r:q.F.fr[q.from].r/1000}); return true; }
  /* back to exactly where the game was */
  function rest(own){ const w=W0; if(!w) return; W0=null; if(GAME.filmPlaying()) GAME.filmAbort(); GAME.restore(w.z);
    const F=GAME._feel, S=GAME.S; if(F){ F.pop=S.pops&&S.pops[S.pops.length-1]||null; F.fl=S.flashT; F.td=null; F.tr=0; F.until=0; } if(w.back) w.back(!!own); }

  /* ── INSTANT REPLAY ── a round arrow beside the result bar's Clip button, after a touchdown, a ball lost or won, or 25 yards */
  const ARROW='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.2 8.6A8 8 0 1 1 4 12.6" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M4.3 3.2v6.6h6.6z" fill="currentColor"/></svg>';
  const worth=p=>!!p&&(p.kind==='td'||p.kind==='to'||/^(gain|pass|run|ret|big)$/.test(p.kind)&&(p.yds||0)>=25);
  function btn(){ try{ const p=G.plays[G.plays.length-1]; return worth(p)&&canPlay(p)?'<button class="sty-rb" aria-label="Replay" onclick="event.stopPropagation();STORY.again()">'+ARROW+'</button>':''; }catch(e){ return ''; } }
  let AG=null;
  async function again(){ if(AG||W0) return; const p=G.plays[G.plays.length-1], fw=$s('#fw'); if(!fw||!worth(p)) return; AG=document.createElement('div'); AG.className='sty-rp'; AG.innerHTML='<i></i><i></i><button class="sty-x" aria-label="Back">✕</button>'; fw.appendChild(AG);
    AG.addEventListener('click',e=>{ e.stopPropagation(); rest(); }); const off=()=>{ if(AG) AG.remove(); AG=null; }; if(!await roll(p,off)) off(); }
  /* ═══ WHAT IT SHOWS ═══ names, numbers and the two colours */
  const ydT=n=>(n<0?'−'+(-n):n)+(Math.abs(n)===1?' yd':' yds'), pcT=v=>{ const n=Math.round(v*100); return (n>0?'+':n<0?'−':'')+Math.abs(n)+'%'; }, whatT=p=>p.what+(p.yds!=null?' · '+ydT(p.yds):'');
  const PL='<svg class="sty-pl" viewBox="0 0 8 9" shape-rendering="crispEdges" aria-hidden="true"><path d="M1 0h2v1h1v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1v1h-2z" fill="currentColor"/></svg>';
  const bigger=(a,b)=>Math.abs(b.dw)-Math.abs(a.dw), told=()=>G.plays.filter(p=>!p.quiet&&p.what&&p.dw!=null);
  /* the plays with a dot on the game line, and the three that moved it most. A gain that cost its own side (short of the sticks, or
     the clock ran out on it) is nobody's big play: no dot, and a row only when there is nothing better yet */
  const good=p=>p.kind==='fg'||(p.by?p.dw<0:p.dw>0);
  const dots=n=>told().filter(p=>good(p)&&(isBig(p)||Math.abs(p.dw)>=.05)).sort(bigger).slice(0,n).sort((a,b)=>a.n-b.n), top3=sel=>{ const L=told().sort((a,b)=>good(b)-good(a)||bigger(a,b)).slice(0,3); return sel&&!L.includes(sel)?[sel,...L.slice(0,2)]:L; };
  /* the picture on a play's row: his photo in his team's colour, a defense's logo (the set drawn for a dark ground: three of the others go under on it), the crest for everything else and where the photo does not come.
     The line under a play watched from a drive's card keeps the crest: no faces between plays */
  function face(p,plain){ const c=crest(p.by?CPU:ME), img=!FACEROW||plain&&!(WT&&WT.x.line)?'':p.df&&typeof nflImg==='function'?nflImg(p.df,'lg').replace(/\/i\/teamlogos\/nfl\/500\/(\w+)\.png/,'/combiner/i?img=/i/teamlogos/nfl/500-dark/$1.png&w=112&h=112'):p.id!=null&&typeof SHOT==='function'?`<img class="ph" src="${SHOT(p.id)}" alt="">`:''; return img?`<span class="cr sty-fc">${img.replace('<img ','<img onerror="this.parentNode.classList.add(\'no\')" ')}${c}</span>`:`<span class="cr${FACEROW?' sty-fc no':''}">${c}</span>`; }
  function row(p,sel,plain){ const can=!plain&&canPlay(p), t=can?'button':'div'; return `<${t} class="sty-r${sel===p?' on':''}" data-n="${p.n}" style="--c:${two()[p.by]}">${face(p,plain)}<span class="w"><b>${esc(p.who)}</b><i>${esc(whatT(p))}</i></span><em class="${p.dw>=0?'up':'dn'}">${pcT(p.dw)}</em>${can?`<span class="pl">${PL}</span>`:''}</${t}>`; }
  const byN=e=>{ const x=e.target&&e.target.closest&&e.target.closest('[data-n]'); return x?G.plays.find(p=>p.n===+x.dataset.n):null; };
  /* the line score: the first team named is on top */
  /* the first quarter that was played: a game of the second half only (M.half, Dynasty) starts at the third */
  const q0=()=>M()&&M().half?2:0;
  function board(first){ const m=M(), n=Math.max(4,m.otS||m.ot||G.qs.length>4?5:4), z=q0(), T=[[ME,0],[CPU,1]]; if(first===1) T.reverse(); const cell=(q,i)=>q<G.qs.length||(q===4&&G.qs[4])?(G.qs[q]||[0,0])[i]:'';
    return `<div class="sty-qs" style="--n:${n-z}"><div class="h"><span></span>${Array.from({length:n},(_,q)=>`<i>${q===4?'OT':q+1}</i>`).slice(z).join('')}<i></i></div>${T.map(([t,i])=>`<div><span class="tn"><u style="background:${two()[i]}"></u><b>${esc(teamN(t))}</b></span>${Array.from({length:n},(_,q)=>`<i>${cell(q,i)}</i>`).slice(z).join('')}<i class="t">${m.score[i]}</i></div>`).join('')}</div>`; }

  /* THE GAME LINE: your win chance from the kickoff on, in your colour above the middle and theirs below it, a dot on each big
     play. o: {t1: how far the line may run, list: the plays with dots, sel, now: show the number it stands at, fresh: draw it on} */
  let uid=0;
  function chart(el,o){ const w=el.clientWidth, h=el.clientHeight; if(!w||!h) return; const [ca,cb]=two(), Q=QL(), pts=G.pts.length?G.pts:[[0,.5]], L=32, Rg=o.now?50:16, T=13, B=o.slim?8:22, t1=Math.max(o.t1,1), z=q0(), T0=z*Q, X=t=>L+(w-L-Rg)*clamp((t-T0)/Math.max(1,t1-T0),0,1), Y=v=>T+(h-T-B)*(1-v), mid=Math.round(Y(.5)), id='sty'+(++uid), end=pts[pts.length-1], f=v=>v.toFixed(1);
    const d=pts.map(([t,v],i)=>(i?'L':'M')+f(X(t))+' '+f(Y(v))).join(''), area=d+`L${f(X(end[0]))} ${mid}L${f(X(pts[0][0]))} ${mid}Z`, nq=Math.max(1,Math.round(Math.min(t1,4*Q)/Q)), ot=t1>4*Q+1;
    const qs=Array.from({length:nq+(ot?1:0)},(_,k)=>{ const a=X(k*Q), b=k===4?X(t1):X((k+1)*Q); return k<z?'':`${k>z?`<path class="ql" d="M${Math.round(a)}.5 ${T}V${h-B}"/>`:''}${o.slim?'':`<text class="qt" x="${f((a+b)/2)}" y="${h-7}">${k===4?'OT':k+1}</text>`}`; }).join('');
    const now=o.now?`<text class="now" x="${f(X(end[0])+9)}" y="${f(clamp(Y(end[1])+5,T+8,h-B))}" fill="${lit(end[1]>=.5?ca:cb)}">${Math.round((end[1]>=.5?end[1]:1-end[1])*100)}%</text>`:'';
    const dt=(o.list||[]).map(p=>{ const x=f(X(p.t)), y=f(Y(p.w)), on=p===o.sel; return `<g class="d${on?' on':''}">${on?`<circle cx="${x}" cy="${y}" r="10.5" class="rg"/>`:''}<circle cx="${x}" cy="${y}" r="${on?7:6}" fill="${p.by?cb:ca}"/></g>`; }).join('');
    el.innerHTML=`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"${o.fresh&&!calm()?' class="fr"':''}><defs><clipPath id="${id}a"><rect width="${w}" height="${mid}"/></clipPath><clipPath id="${id}b"><rect y="${mid}" width="${w}" height="${h-mid}"/></clipPath></defs>${qs}<path class="ml" d="M${L} ${mid}.5H${w-Rg}"/>
      <path class="ar" d="${area}" fill="${ca}" clip-path="url(#${id}a)"/><path class="ar" d="${area}" fill="${cb}" clip-path="url(#${id}b)"/><path class="ln" pathLength="1" d="${d}" stroke="${ca}" clip-path="url(#${id}a)"/><path class="ln" pathLength="1" d="${d}" stroke="${cb}" clip-path="url(#${id}b)"/>${dt}${o.low?`<circle class="lw" cx="${f(X(o.low[0]))}" cy="${f(Y(o.low[1]))}" r="6"/>`:''}${now}</svg><span class="ca">${crest(ME)}</span><span class="cb">${crest(CPU)}</span>`;
    el._at=(o.list||[]).map(p=>[X(p.t),Y(p.w),p]); }
  /* the big play nearest the finger, within a thumb's width */
  function near(el,e){ const r=el.getBoundingClientRect(), x=(e.clientX-r.left)*(el.clientWidth/(r.width||1)), y=(e.clientY-r.top)*(el.clientHeight/(r.height||1)); let b=null, bd=34; (el._at||[]).forEach(([a,c,p])=>{ const d=Math.hypot(a-x,(c-y)*.7); if(d<bd){ bd=d; b=p; } }); return b; }

  /* THE DRIVE, DOWN A SMALL FIELD: every play a block from the yard it started on to the yard it ended on, the longer the taller, with its yards on it;
     yours go up the field to the right, theirs come the other way. (12-24) Orange is a run and blue is a pass, as on the play cards; a green edge is the touchdown. On the grass under them what gained nothing: a blue cross for a
     pass that fell, a peg for a run that went nowhere, red for yards lost. A red post is the ball lost; otherwise the ball lies where the drive left it. */
  const XX='<svg viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true"><path d="M0 0h2v1h1v1h1v-1h1v-1h2v2h-1v1h-1v1h1v1h1v2h-2v-1h-1v-1h-1v1h-1v1h-2v-2h1v-1h1v-1h-1v-1h-1z" fill="currentColor"/></svg>',
    BL='<svg class="fb" viewBox="0 0 14 8" shape-rendering="crispEdges" aria-hidden="true"><path d="M4 0h6v1h2v1h1v1h1v2h-1v1h-1v1h-2v1h-6v-1h-2v-1h-1v-1h-1v-2h1v-1h1v-1h2z" fill="#A85D2C"/><path d="M4 7h6v1h-6zM2 6h10v1h-10zM1 5h12v1h-12z" fill="#7A3E18"/><path d="M4 3h6v1h-6zM5 2h1v3h-1zM8 2h1v3h-1z" fill="#FDFEFC"/></svg>';
  function field(d,sel){ if(!d||!d.plays||!d.plays.length) return ''; const [ca,cb]=two(), c=d.me?ca:cb, X=y=>d.me?y:100-y, P=y=>(10+X(y))/1.2, mine=G.drv===d?G.plays.filter(p=>p.di===G.di):[], dir=d.me?1:-1, sg=$s('#scr-game'), px=Math.max(2.3,((sg&&sg.clientWidth||375)-32)/120), held=[], B=[], up=[]; let at=d.start, h='', lost=null;   /* px: screen pixels to a yard */
    const L=d.plays.map((p,i)=>{ const to=p.k==='td'?100:clamp(at+p.y,0,100), g=p.k==='td'?to-at:p.y, v=p.v||(p.k==='run'?'run':p.k==='pass'||p.k==='inc'?'pass':''), n=mine.find(q=>q.pi===i), q={p,i,at,to,g,b:v==='run'?'var(--orange)':v==='pass'?'var(--sky)':c,lo:Math.min(X(at),X(to)),hi:Math.max(X(at),X(to)),can:n&&canPlay(n),on:n&&sel===n?' on':''}; at=to;
      if(p.k==='to') lost={lo:X(q.at)-2/px,hi:X(q.at)+3/px}; else if(p.k==='inc'||!g) q.k=1; else if(g>0){ q.tall=Math.round(9+37*Math.pow(Math.min(1,g/45),.7)); B.push(q); } return q; });
    const stand=q=>{ const x=X(q.at)*px; let o=x, s=dir; for(let n=0;n<60;n++){ const p=held.find(v=>Math.abs(v-o)<8.9); if(p==null) break; o=p+s*9; if(s===dir&&(d.me?o>98*px:o<2*px)){ s=-dir; o=x; } } held.push(o); return Math.round(o-x); };
    for(const q of L){ const l=P(q.at).toFixed(2), w=`left:${P(d.me?Math.min(q.at,q.to):Math.max(q.at,q.to)).toFixed(2)}%;width:${((q.hi-q.lo)/1.2).toFixed(2)}%`, on=q.on, id=` data-i="${q.i}"`;
      /* one beside the other the way the drive goes, or back from the goal line when they would run over it */
      h+=q.p.k==='to'?`<u class="to${on}"${id} style="left:${l}%"></u>`:q.k!=null?`<u class="nil${q.p.k==='inc'?'':' pg'}${on}"${id} style="left:calc(${l}% + ${stand(q)}px);--b:${q.b}">${q.p.k==='inc'?XX:''}</u>`
        :q.g<0?`<u class="ls${on}"${id} style="${w}"></u>`:`<u class="${q.p.k==='td'?'td':''}${on}"${id} style="${w};height:${q.tall}px;--b:${q.b}"></u>`; }
    /* the yards, over every block: in the widest part of its own block that no later one hides, above it when it is too narrow, and nowhere when that place is taken */
    B.forEach((q,j)=>{ let S=[[q.lo,q.hi]]; for(const o of [...B.slice(j+1).filter(o=>o.tall>q.tall-14),...(lost?[lost]:[])]) S=S.flatMap(([a,b])=>o.hi<=a||o.lo>=b?[[a,b]]:[[a,o.lo],[o.hi,b]].filter(([s,e])=>e-s>.01));
      const n=String(q.g).length, s=S.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0], w=s?(s[1]-s[0])*px:0, td=q.p.k==='td'?4:0, put=(x,y,k,t)=>{ h+=`<s class="${k}" style="left:${((10+x)/1.2).toFixed(2)}%;bottom:${Math.round(y)}px;--b:${q.b}">${q.g}${t||''}</s>`; };
      if(w>=n*7+3) return put((s[0]+s[1])/2,Math.max((q.tall-td-11)/2,q.tall-18),w>=n*8.3+4?'':'sm',q.can&&w>=n*8.3+22?PL:'');
      let m=(q.lo+q.hi)/2; const r=n*(px<2.6?3.1:3.5)/px; if(lost&&q.tall<30&&m+r>lost.lo&&m-r<lost.hi) m=m<(lost.lo+lost.hi)/2?lost.lo-r:lost.hi+r; const a=m-r, b=m+r; if(q.lo-m>r||m-q.hi>r||q.g<3||B.some(o=>o!==q&&o.hi>a&&o.lo<b&&o.tall>q.tall)||up.some(o=>o.b+1.3/px>a&&o.a<b+1.3/px&&Math.abs(o.y-q.tall)<12)) return; up.push({a,b,y:q.tall}); put(m,q.tall+2,'sm up'+(px<2.6?' xs':'')); });
    /* the ball lies where the drive left it: on the ground, or on top of the play that stands there; in the end zone behind him after a safety, and only then */
    if(!lost){ const sf=d.plays[d.plays.length-1].sf; if(at<=0&&!sf) at=1; const e=at>=100?104:sf?-4:null, x=e!=null?X(e)-7/px:d.me?X(at)+.6:X(at)-.6-14/px, T=[0,...B.filter(q=>q.hi>x+.3&&q.lo<x+14/px-.3).map(q=>q.tall),...up.filter(o=>o.b>x&&o.a<x+14/px).map(o=>o.y+12)]; h+=`<em style="left:${((10+x)/1.2).toFixed(2)}%;bottom:${Math.max(...T)+1}px">${BL}</em>`; }
    return `<div class="sty-dv" onclick="STORY.tapDrive(event)"><div class="bs">${h}</div><div class="tf"><b style="left:0;background:${ca}"></b><b style="right:0;background:${cb}"></b>${[1,2,3,4,5,6,7,8,9].map(k=>`<i style="left:${((10+k*10)/1.2).toFixed(2)}%">${k>5?100-k*10:k*10}</i>`).join('')}</div></div>`; }
  /* the play under the finger: the very mark or block it is on, else on the grass the nearest mark, else the nearest yard */
  function driveNear(e,d){ const el=e.currentTarget&&e.currentTarget.classList?e.currentTarget:e.target.closest('.sty-dv'), r=el.getBoundingClientRect(), film=i=>{ const n=G.plays.find(q=>q.di===G.di&&q.pi===i); return n&&canPlay(n)?n:null; };
    let u=e.target&&e.target.closest?e.target.closest('u[data-i]'):null; if(!u&&e.clientY>r.bottom-26){ let m=14; el.querySelectorAll('u.nil,u.ls').forEach(o=>{ const q=o.getBoundingClientRect(), k=Math.max(q.left-e.clientX,e.clientX-q.right,0); if(k<m){ m=k; u=o; } }); } if(u) return film(+u.dataset.i);
    const y=(e.clientX-r.left)/r.width*120-10, yd=d.me?y:100-y; let at=d.start, b=null, bd=9; d.plays.forEach((p,i)=>{ const to=p.k==='td'?100:clamp(at+p.y,0,100), lo=Math.min(at,to), hi=Math.max(at,to), off=yd<lo?lo-yd:yd>hi?yd-hi:0, n=film(i); if(n&&(off<bd||(off===bd&&Math.abs(p.y)>Math.abs((b&&b.yds)||0)))){ bd=off; b=n; } at=to; }); return b; }
  function tapDrive(e){ const d=M().drv; if(!d||G.drv!==d) return; const p=driveNear(e,d); if(!p) return; e.stopPropagation(); watch(p,{dock:sel=>field(d,sel),pick:ev=>driveNear(ev,d),h:78}); }

  /* WATCHING ONE from a card, from halftime or from the final screen: whatever was up steps aside, the play runs on the field,
     and its line stays under it, so the next one is a tap away. A tap on the field, or the film's end, brings the screen back. */
  let WT=null;
  async function watch(p,x){ if(!canPlay(p)||AG) return; const g=$s('#scr-game'), fw=$s('#fw'); if(!g||!fw) return;
    if(!WT){ if(GAME.filmPlaying()) return; WT={x,dk:document.createElement('div'),ov:document.createElement('div')}; WT.dk.className='sty-dk'; WT.ov.className='sty-rp'; WT.ov.innerHTML='<i></i><i></i><button class="sty-x" aria-label="Back">✕</button>';
      WT.ov.addEventListener('click',e=>{ e.stopPropagation(); rest(true); }); if(x.out) x.out(); g.classList.add('sty-w'); g.appendChild(WT.dk); fw.appendChild(WT.ov);
      WT.dk.addEventListener('click',e=>{ e.stopPropagation(); const el=e.target.closest('.ln,.sty-dv'), q=el?(el.classList.contains('ln')?near(el,e):x.pick&&x.pick({clientX:e.clientX,clientY:e.clientY,currentTarget:el,target:e.target})):byN(e); if(q&&q!==WT.p) watch(q,x); }); }
    const w=WT; w.p=p; w.dk.innerHTML=(x.dock?x.dock(p):`<div class="ln"></div>`)+row(p,null,true); if(x.line) x.line($s('.sty-dk .ln'),p);
    if(!await roll(p,()=>{ if(WT===w) unwatch(); },true)&&WT===w&&!W0) unwatch(); }
  function unwatch(){ const w=WT; if(!w) return; WT=null; w.dk.remove(); w.ov.remove(); const g=$s('#scr-game'); if(g) g.classList.remove('sty-w'); if(w.x.back) w.x.back(); }

  /* the stadium this game is played in, as one picture */
  const place=()=>{ const h=GAME.S.home||{}, art=h.snow?'snow':h.event?'playoff':h.time||'day', t=h.k==='d'?CPU:ME; return typeof sceneImg==='function'?sceneImg(art,typeof teamCol==='function'?teamCol(t):(t.col||[])[0]||'',h.rain,h.snow&&art!=='snow'):''; };

  /* the two scores, big, each on a tile in its team's colour; lo: the second one lost */
  const score=(T,lo)=>`<div class="sc">${T.map(([t,n,i],k)=>`<div class="${k&&lo?'l':''}" style="--c:${two()[i]}"><span class="cr">${crest(t)}${t.yr?`<small>${t.yr}</small>`:''}</span><em>${n}</em></div>`).join('')}</div>`;

  /* (12-25) their drive stands still on its last picture when it ends a half or the game, and that is a film as well: while it was there no big play could be watched. It is over, so the field goes back */
  const theirsOff=()=>{ if(typeof REEL!=='undefined'&&REEL.on&&!(REEL._busy&&REEL._busy())) safe(()=>REEL.off()); };

  /* ── HALFTIME ── one screen: the score, the quarters, the line so far, its three biggest plays, and the way on.
     o, cb, cb2 as a card's: the second button is the onside kick or the touchback, as it was. o.turn: head to head, whose move is next */
  function half(o,cb,cb2){ const m=M(), g=$s('#scr-game'); if(!g||!m||m.simAll||m.drill) return false; let el=null; const was=G.turn; theirsOff();
    try{ if(m.pvp){ if(o.turn!=null) G.turn=o.turn; reread(); } else tally(1); safe(pull); const [a,b]=m.score, Q=QL(), w=MATCH.wpAt({poss:o.gets==='me'?'me':'cpu',yd:25,left:2*Q}); let sel=null; if(!G.pts.length) G.pts.push([0,.5]); G.pts.push([Math.max(2*Q,lastPt()[0]),w]);
      el=document.createElement('div'); el.className='sty-sh'; el.innerHTML=`<div class="sty-hr">${place()}<div class="tp"><span></span><b>Halftime</b><span></span></div>${score([[ME,a,0],[CPU,b,1]])}</div>${board(0)}${m.lgGame&&!m.pvp&&typeof leagueAtHalf==='function'?safe(leagueAtHalf)||'':''}<div class="sty-ln ln"></div><div class="sty-rs"></div><div class="sty-go"><button class="btn w">${o.btn}</button>${o.btn2?`<button class="btn b2">${o.btn2}</button>`:''}</div>`;
      g.appendChild(el); { const s=el.querySelectorAll('.tp>span'), mn=$s('#bug .menu'), lv=$s('#bug .lv'); if(mn) s[0].appendChild(mn.cloneNode(true)); if(lv) s[1].appendChild(lv.cloneNode(true)); }
      if(typeof paintArt==='function') paintArt(); const L=dots(7), ln=el.querySelector('.ln'), rs=el.querySelector('.sty-rs'), line=(n,p,o2)=>chart(n,Object.assign({t1:2*Q,list:p&&!L.includes(p)?[...L,p]:L,sel:p,now:true},o2));
      const paint=fr=>{ rs.innerHTML=top3(sel).map(p=>row(p,sel)).join(''); line(ln,sel,{fresh:fr}); }, x={line:(n,p)=>line(n,p,{slim:true}),out:()=>{ el.style.display='none'; },back:()=>{ el.style.display=''; paint(); }}, go=p=>{ if(!p) return; sel=p; paint(); if(canPlay(p)) watch(p,x); };
      paint(true); ln.addEventListener('click',e=>go(near(ln,e))); rs.addEventListener('click',e=>go(byN(e)));
      const close=f=>{ if(WT) return; el.remove(); g.classList.remove('ban'); ['#ctrl','#drive'].forEach(k=>{ const n=$s(k); if(n) n.classList.remove('lock'); }); G.turn=null; if(GAME.kickOff) GAME.kickOff(); f(); };
      const B=el.querySelectorAll('.sty-go button'); B[0].onclick=()=>close(cb); if(B[1]) B[1].onclick=()=>close(cb2);
      g.classList.add('ban'); ['#ctrl','#drive'].forEach(k=>{ const n=$s(k); if(n) n.classList.add('lock'); }); if(typeof SND!=='undefined'){ const at=GAME.S.home&&GAME.S.home.k==='d'; SND.news(o,at,CPU&&CPU.name); SND.half(at?CPU&&CPU.name:ME&&ME.name); } return true;
    }catch(e){ console.error(e); if(el) el.remove(); g.classList.remove('ban'); G.turn=was; return false; } }

  /* ── THE WAIT ── (12-30) the page where you wait for the other manager is the game so far: the quarters, the line and
     its three biggest plays, over the bench (art2/wait.webp; without the picture, and in snow, where its green grass is wrong, the field). Read back from the record in hand, so nothing is asked for, and
     the drive the other manager is playing is not in it. The score is on the board above and the way out in the bar below; nothing on it can be tapped,
     for nothing plays while the other manager has the move. show: false takes it down */
  function wait(show){ const m=M(), P=m&&m.pvp, fw=$s('#fw'), was=$s('.sty-wt'), n=P&&P.idx, id=n&&P.id+':'+n; if(was&&show&&was._id===id) return true; if(was) was.remove();
    if(!show||!fw||!n||P.over||!P.doc||n<(P.doc.drives||[]).length) return false; let el=null;
    try{ reread(); if(!G.plays.length) return false; const Q=QL(), end=lastPt()[0], t1=end>4*Q+1?end:Math.max(1,Math.ceil(end/Q-1e-3))*Q, adds=[0,1].every(i=>G.qs.reduce((s,q)=>s+q[i],0)===m.score[i]), rows=top3(null).filter(p=>!(Math.abs(p.dw)<.005)).map(p=>row(p,null,true)), snow=typeof GAME!=='undefined'&&!!((GAME.S||{}).home||{}).snow;   /* after a drive or two the third biggest can be nothing at all */
      el=document.createElement('div'); el.className='sty-sh sty-wt'; el._id=id; el.innerHTML=`<div class="wb">${snow?'':`<img src="art2/wait.webp" alt="" onload="this.closest('.sty-wt').classList.add('pic')" onerror="this.remove()">`}</div>${adds?board(0):''}<div class="sty-ln ln"></div><div class="sty-rs"></div>`; fw.appendChild(el);
      const ln=el.querySelector('.ln'), rs=el.querySelector('.sty-rs'), wb=el.querySelector('.wb'); let W=0, H=0;
      /* as many of the three as there is room for under the line; again when the bar below takes a second line or the phone is turned. --top: where the picture hangs: the bench
         on the panels' upper edge, or behind it with the helmets just under the name when there is no room for all of it (in the picture they begin at .621 of its width, the bench ends at .84) */
      const fit=()=>{ const w=el.clientWidth, h=el.clientHeight; if(!el.isConnected||!w||!h||w===W&&h===H) return; const first=!W; W=w; H=h; rs.innerHTML=rows.join(''); const low=el.getBoundingClientRect().bottom-8; while(rs.children.length&&rs.getBoundingClientRect().bottom>low+1) rs.lastElementChild.remove(); wb.style.setProperty('--top',Math.round(Math.max(50-w*.621,wb.clientHeight-w*.84))+'px'); chart(ln,{t1,list:dots(7),sel:null,fresh:first}); };
      fit(); if(typeof ResizeObserver==='function'){ const ro=new ResizeObserver(()=>{ if(el.isConnected) safe(fit); else ro.disconnect(); }); ro.observe(el); } return true;
    }catch(e){ console.error(e); if(el) el.remove(); return false; } }

  /* ── THE FINAL SCREEN ── the winner first, the quarters, the whole line, and the player of the game: whoever added the most win
     chance, from either team. It takes the place of the result line and the two score tiles; everything under them is as it was. */
  /* A COMEBACK (12-29): you won a game in which your chance had been one in five or less. The lowest it ever was, and where on the line */
  const lowest=()=>G.pts.reduce((m,p)=>!m||p[1]<m[1]?p:m,null), backFrom=()=>typeof window!=='undefined'&&window.LAB&&LAB.comeback!=null?+LAB.comeback:.2;
  function final(o){ try{ G.cb=0; const c=$s('#scr-final .champ'), m=M(); if(!c||!m) return; theirsOff(); const FF=!!o.FF; safe(pull); if(m.pvp) reread(); else tally(m.otS||m.ot?4:3);
      const [a,b]=m.score, Q=QL(), first=o.dn?1:0, T=[[ME,a,0],[CPU,b,1]]; if(first) T.reverse(); const sum=i=>G.qs.reduce((s,q)=>s+q[i],0), adds=sum(0)===a&&sum(1)===b, has=G.plays.length>0&&(adds||!m.pvp), lo=has&&!FF&&!o.EN&&o.up&&!(m.pvp&&m.pvp.spec)?lowest():null, low=lo&&lo[1]<=backFrom()?lo:null; if(low) G.cb=Math.max(1,Math.round(low[1]*100)); if(has&&!FF&&!o.EN) G.pts.push([Math.max(4*Q,lastPt()[0]),a>b?1:a<b?0:.5]);
      const t1=Math.max(4*Q,has?lastPt()[0]:0), L=dots(10); let sel=top3()[0]||null;
      ['.tag','h3','.fs'].forEach(k=>{ const n=c.querySelector(':scope>'+k); if(n) n.remove(); }); const box=document.createElement('div'); box.className='sty-fin';
      box.innerHTML=`<div class="sty-hr" style="--cc:${o.col}">${place()}${o.EN?'<div class="tp"><small>Ended early</small></div>':''}<h3>${o.res}</h3>${score(T,o.up||o.dn)}</div>${has?(adds?board(first):'')+(low?`<div class="sty-cb"><b>Comeback</b><i>${G.cb}%</i></div>`:'')+'<div class="sty-ln ln"></div><div class="sty-rs"></div>':''}<div class="sty-star"></div>`;
      c.insertBefore(box,c.firstChild?c.firstChild.nextSibling:null); if(typeof paintArt==='function') paintArt();
      if(has){ const ln=box.querySelector('.ln'), rs=box.querySelector('.sty-rs'), line=(n,p,o2)=>chart(n,Object.assign({t1,list:p&&!L.includes(p)?[...L,p]:L,sel:p,low},o2)), paint=fr=>{ line(ln,sel,{fresh:fr}); rs.innerHTML=sel?row(sel,null):''; }; let y=0;
        const sf=$s('#scr-final'), sg=$s('#scr-game'), x={line:(n,p)=>line(n,p,{slim:true}),out:()=>{ y=c.scrollTop; sf.classList.remove('on'); sg.classList.add('on'); },back:()=>{ sg.classList.remove('on'); sf.classList.add('on'); paint(); c.scrollTop=y; }}, go=p=>{ if(!p) return; sel=p; paint(); if(canPlay(p)) watch(p,x); };
        paint(true); ln.addEventListener('click',e=>go(near(ln,e))); rs.addEventListener('click',e=>go(byN(e))); }
      if(m.pvp){ clearTimeout(stT); try{ localStorage.removeItem(KEY+m.pvp.id); }catch(e){} }
      G.lt=null; G.grab=true; Promise.resolve().then(()=>{ G.grab=false; if(!FF&&has) safe(()=>star(box.querySelector('.sty-star'))); });
    }catch(e){ console.error(e); } }
  /* his card and his numbers: [value, unit] */
  function star(el){ const m=M(), c=Object.values(G.credit).filter(x=>x.v>.03).sort((x,y)=>y.v-x.v)[0]; if(!el||!c||typeof tcHTML!=='function') return; const p=c.p, me=c.side===0, key=q=>q&&(q.id!=null?q.id:q.n)+':'+(q.season||''); let L=[];
    if(p.pos==='D/ST'||p.n&&!p.pos){ const d=me?m.dst:{sk:m.st.sk,int:m.st.int,fum:m.ps.reduce((a,s)=>a+((s&&s.fum)||0),0)}, y=me?m.opp.yds:m.st.py+m.st.ry; L=[[m.score[me?1:0],'Points allowed'],[y,'Yards allowed'],[d.int+d.fum,'Takeaways'],[d.sk,'Sacks']]; }
    else { let s=null; if(me){ const r=MATCH.rows().find(r=>key(r[0])===key(p)); s=r&&r[1]; } else if(m.pvp){ const D=(m.pvp.doc.drives||[]).slice(0,m.pvp.idx).filter(d=>d.by===op(m.pvp.role)&&d.ps), l=D[D.length-1], i=(CPU.roster||[]).findIndex(q=>key(q)===key(p)); s=l&&i>=0?l.ps[i]:null; }
      else if(G.lt){ const i=G.lt.L.findIndex(q=>key(q)===key(p)); s=i>=0?G.lt.r[i]:null; } if(!s&&!me&&!m.pvp) s=p.pos==='QB'?{py:m.opp.py,ptd:m.opp.tdP,int:m.dst.int,sk:m.dst.sk}:{ry:m.opp.ry,rushtd:m.opp.tdR}; if(!s) return;
      const n=(v,l,must)=>v!=null&&(must||v)?L.push([v,l]):0;
      if(p.pos==='QB'){ n(s.py,'Pass yards',1); n(s.ptd,'Pass TD',1); if(s.att) n(s.comp+'/'+s.att,'Passes'); n(s.int,'INT',1); n(s.ry,'Rush yards'); n(s.rushtd,'Rush TD'); } else if(p.pos==='RB'){ n(s.ry,'Rush yards',1); n((s.rushtd||0)+(s.rtd||0),'TD',1); n(s.car,'Carries'); n(s.recy,'Catch yards'); n(s.rec,'Catches'); } else { n(s.recy,'Catch yards',1); n(s.rtd,'TD',1); n(s.rec,'Catches',1); n(s.long,'Long'); } }
    el.innerHTML=`<div class="tag">Player of the game</div><div class="pg"><div class="cd1">${tcHTML(typeof cardNow==='function'?cardNow(p):p,{pos:p.pos,noSta:true,noBye:true})}</div><div class="nb"><div class="wc"><span class="cr">${crest(me?ME:CPU)}</span><b>${pcT(Math.min(c.v,.99))}</b><i>Win chance</i></div>${L.slice(0,4).map(([v,l])=>`<div><b>${v}</b><i>${l}</i></div>`).join('')}</div></div>`; }
  /* ── THE ENTRANCE ── (12-24) the club whose house it is comes out of the smoke in the far end zone (v6-entry.js has the people, v6-show.js
     what makes one club's different). It is a film like any other, only drawn up instead of recorded: it runs on the frozen field, a tap
     ends it, and nothing of it is left behind. big: the ones that get the long one */
  const bigGame=o=>!!(o&&((o.event&&!o.pvp)||(o.pvp&&!o.pvp.spec&&o.pvp.doc&&o.pvp.doc.tour&&o.pvp.doc.tour.lab==='Final')));
  function runout(o,go){ const g=$s('#scr-game'), fw=$s('#fw'), id=o&&o.pvp&&o.pvp.id, EN=typeof ENTRY!=='undefined'?ENTRY:null, P=EN&&EN.plan(o); if(!P||!g||!fw||calm()||W0||GAME.filmPlaying()) return false;
    if(id){ try{ if(localStorage.getItem(KEY+'in')===id) return false; localStorage.setItem(KEY+'in',id); }catch(e){} }
    let ov=null, iv=0; const z=GAME.snap(), me={z,p:null,back:null}, clear=()=>{ clearInterval(iv); EN.off(); if(ov) ov.remove(); g.classList.remove('sty-w','sty-in'); }, end=()=>{ clear(); GAME.size(); go(); };
    /* whoever leaves the game in the middle of it leaves nothing behind, and the kickoff doesn't come after him */
    iv=setInterval(()=>{ if(W0!==me) return clearInterval(iv); if(g.classList.contains('on')) return; W0=null; if(GAME.filmPlaying()) GAME.filmAbort(); GAME.restore(z); clear(); },250);
    try{ g.classList.add('sty-w','sty-in'); GAME.show(true); GAME.size(); ov=document.createElement('div'); ov.className='sty-rp sty-ro'; ov.addEventListener('click',e=>{ e.stopPropagation(); if(typeof SND!=='undefined') SND.hush(.3); rest(true); }); fw.appendChild(ov); me.back=end; W0=me;
      GAME.playFilm(EN.film(P),{hold:0,onEnd:()=>{ if(W0===me) rest(true); }}); GAME.filmFx({soft:true,end:P.len}); if(!EN.on(P)) throw new Error('nobody there for the entrance'); if(typeof RITES!=='undefined'&&RITES.did) RITES.did('entrance'); return true;
    }catch(e){ console.error(e); clear(); if(W0===me){ W0=null; if(GAME.filmPlaying()) GAME.filmAbort(); GAME.restore(z); } return false; } }

  /* ── ITS LOOK ── all of it under sty-, put on the page once */
  /* the faces on the rows (12-29), and a final on a short phone that shows its player of the game and his first numbers without a scroll: everything over him a little lower */
  const FACES=`  .sty-r:has(.sty-fc){min-height:48px;padding-left:4px;box-shadow:none;} .sty-r .sty-fc{flex:none;position:relative;width:40px;height:40px;box-sizing:border-box;padding:3px;background:var(--c);clip-path:var(--notch2);} .sty-r .sty-fc::before{content:'';position:absolute;inset:3px;background:#2A303B;}
  .sty-r .sty-fc img,.sty-r .sty-fc .ini{position:relative;display:none;} .sty-r .sty-fc .ph{display:block;width:34px;height:34px;object-fit:cover;object-position:50% 0;} .sty-r .sty-fc .lg{display:block;width:28px;height:28px;margin:3px;}
  .sty-r .sty-fc.no .ph,.sty-r .sty-fc.no .lg{display:none;} .sty-r .sty-fc.no img:not(.ph):not(.lg),.sty-r .sty-fc.no .ini{display:block;margin:4px;}
  @media (max-height:699px){ .sty-fin .sty-ln{height:116px;} .sty-fin:has(.sty-cb){gap:6px;} .sty-fin:has(.sty-cb) .sty-ln{height:96px;min-height:0;} .sty-fin:has(.sty-cb) .sty-hr{min-height:0;} .sty-fin:has(.sty-cb) .sc>div{height:66px;} .sty-fin .sty-qs{padding:3px 12px 4px;} .sty-fin .sty-qs>div{min-height:24px;}
    .sty-fin .sty-hr{min-height:150px;} #scr-final .sty-fin h3{padding-top:15px;} .sty-fin .tp+h3{padding-top:0!important;} .sty-cb i{font-size:32px;} .sty-star>.tag{margin:4px 0 6px;} .sty-star .pg{grid-template-columns:minmax(0,148px) minmax(0,1fr);} }
`;
  const CSS=`
  .clipw{display:flex;align-items:center;gap:6px;}
  .sty-rb,.sty-x{position:relative;width:36px;height:36px;border:0;border-radius:50%;padding:0;display:grid;place-items:center;background:var(--p2,#1D2128);color:var(--text);cursor:pointer;}
  .sty-rb::after,.sty-x::after{content:'';position:absolute;inset:-5px;}
  .sty-rb svg{width:20px;height:20px;display:block;} .sty-rb:active,.sty-x:active{background:#2A303B;}
  .result:has(.sty-rb) b,.result:has(.sty-rb) small{padding-right:112px;}
  .sty-rp{position:absolute;inset:0;z-index:6;} .sty-rp>i{position:absolute;left:0;right:0;height:14px;background:#060606;} .sty-rp>i:first-child{top:0;} .sty-rp>i:nth-child(2){bottom:0;}
  .sty-rp .sty-x{position:absolute;top:20px;right:12px;font:700 15px/1 var(--sans);}
  /* halftime: one screen */
  .sty-sh{position:absolute;inset:0;z-index:5;background:var(--night);display:flex;flex-direction:column;gap:8px;padding:0 0 calc(12px + env(safe-area-inset-bottom,0px));overflow:hidden;}
  .sty-hr{position:relative;flex:1 1 150px;min-height:128px;max-height:214px;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;background:#0b0e14;}
  .sty-hr canvas.scn{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 45%;image-rendering:pixelated;image-rendering:crisp-edges;}
  .sty-hr::after{content:'';position:absolute;inset:0;background:rgba(8,9,11,.52);}
  .sty-hr>div,.sty-hr>h3{position:relative;z-index:1;}
  .sty-hr .tp{display:grid;grid-template-columns:36px 1fr 36px;align-items:center;padding:10px 12px 0;min-height:44px;} .sty-hr .tp>b{font:400 24px/1 var(--px);text-align:center;grid-column:2;}
  .sty-hr .tp>span{display:grid;} .sty-hr .tp .lv,.sty-hr .tp .menu{width:36px;height:36px;padding:0;border:0;background:rgba(14,16,19,.82);color:var(--text);clip-path:var(--notch);font:700 15px/1 var(--sans);cursor:pointer;} .sty-hr .tp .menu{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;} .sty-hr .tp .menu i{width:14px;height:2px;background:var(--text);}
  .sty-hr .sc{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 12px 12px;} .sty-hr .sc>div{display:flex;align-items:center;justify-content:space-between;height:76px;padding:4px 14px 0;box-sizing:border-box;background:rgba(14,16,19,.9);clip-path:var(--notch2);box-shadow:inset 0 4px 0 var(--c);} .sty-hr .sc>div:last-child{flex-direction:row-reverse;} .sty-hr .sc em{font:400 50px/1 var(--px);color:var(--text);} .sty-hr .sc .l em{color:rgba(253,254,252,.62);}
  .sty-hr .cr img,.sty-hr .cr .ini{width:52px;height:52px;object-fit:contain;display:grid;place-items:center;font:800 22px/1 var(--sans);}
  .sty-qs{display:grid;gap:1px;margin:0 12px;background:var(--p1);clip-path:var(--notch2);padding:5px 12px 6px;flex:none;} .sty-qs>div{display:grid;grid-template-columns:minmax(0,1fr) repeat(var(--n),25px) 40px;align-items:center;min-height:26px;}
  .sty-qs>div.h{min-height:16px;} .sty-qs i{font:600 14px/1 var(--sans);font-variant-numeric:tabular-nums;text-align:center;color:var(--text2);} .sty-qs .h i{font:600 10.5px/1 var(--sans);color:var(--text3);} .sty-qs i.t{font:800 17px/1 var(--sans);color:var(--text);text-align:right;}
  .sty-qs .tn{display:flex;align-items:center;gap:8px;min-width:0;} .sty-qs .tn u{flex:none;width:10px;height:10px;} .sty-qs .tn b{font:700 13px/1.1 var(--sans);min-width:0;text-align:left;max-height:29px;overflow:hidden;text-wrap:balance;}
  .sty-cb{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:2px 12px -2px;} .sty-cb b{font:800 18px/1 var(--sans);color:var(--text);} .sty-cb i{font:400 40px/1 var(--px);color:#F0CE26;} .sty-ln .lw{fill:#F0CE26;stroke:#0E1013;stroke-width:1.5;}
  /* the way on from a final stays under the thumb while the box score scrolls */
  #scr-final .champ .fin-go{position:sticky;bottom:-22px;z-index:4;align-self:stretch;display:flex;gap:8px;margin:4px -16px -22px;padding:10px 16px calc(12px + env(safe-area-inset-bottom,0px));background:#0E1013;box-shadow:0 -10px 18px rgba(0,0,0,.45);} #scr-final .champ .fin-go .btn{flex:1 1 0;min-width:0;min-height:52px;margin:0;padding:0 8px;align-self:auto;}
  /* the week's other games, as they stand: the visitors over the home side, whoever is behind a shade quieter */
  .arl{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:6px;margin:0 12px;flex:none;} .arl>div{display:grid;gap:3px;padding:6px 8px;background:var(--p1);clip-path:var(--notch2);} .arl span{display:flex;align-items:center;justify-content:space-between;max-width:84px;width:100%;margin:0 auto;} .arl img,.arl .ini{width:20px;height:20px;object-fit:contain;font:800 9px/20px var(--sans);text-align:center;} .arl b{font:800 15px/1 var(--sans);font-variant-numeric:tabular-nums;} .arl .l b{color:rgba(253,254,252,.62);} @media (max-height:600px){ .arl{display:none;} }
  .sty-ln{flex:1.5 1 150px;min-height:104px;max-height:300px;margin:0 12px;background:var(--p1);clip-path:var(--notch2);} .ln{position:relative;cursor:pointer;touch-action:manipulation;} .ln svg{position:absolute;inset:0;display:block;}
  .ln .ql{stroke:rgba(253,254,252,.08);fill:none;} .ln .ml{stroke:rgba(253,254,252,.26);fill:none;} .ln .qt{font:600 10.5px var(--sans);fill:var(--text3);text-anchor:middle;} .ln .ar{opacity:.17;} .ln .ln{fill:none;stroke-width:3.5;stroke-linejoin:round;stroke-linecap:round;} .ln .now{font:800 15px var(--sans);}
  .ln .d circle{stroke:#0E1013;stroke-width:2;} .ln .d .rg{fill:none;stroke:var(--text);stroke-width:2;}
  .ln .ca,.ln .cb{position:absolute;left:7px;} .ln .ca{top:8px;} .ln .cb{bottom:20px;} .ln .ca img,.ln .cb img,.ln .ca .ini,.ln .cb .ini{width:19px;height:19px;object-fit:contain;display:block;font:800 9px/19px var(--sans);text-align:center;}
  .sty-rs{display:grid;gap:3px;margin:0 12px;flex:none;}
  .sty-r{width:100%;display:flex;align-items:center;gap:10px;min-height:47px;padding:0 12px 0 13px;border:0;background:var(--p1);color:var(--text);text-align:left;clip-path:var(--notch2);box-shadow:inset 4px 0 0 var(--c);font-family:var(--sans);} button.sty-r{cursor:pointer;} button.sty-r:active,.sty-r.on{background:var(--p2);}
  .sty-r .cr img,.sty-r .cr .ini{width:26px;height:26px;object-fit:contain;display:block;font:800 11px/26px var(--sans);text-align:center;} .sty-r .w{flex:1;min-width:0;} .sty-r .w b,.sty-r .w i{display:block;font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;} .sty-r .w b{font:700 14px/1.25 var(--sans);} .sty-r .w i{font:500 12px/1.3 var(--sans);color:var(--text2);}
  .sty-r em{order:3;font:800 15px/1 var(--sans);font-variant-numeric:tabular-nums;min-width:46px;text-align:right;} .sty-r em.up{color:var(--green);} .sty-r em.dn{color:#F0567C;} .sty-r .pl{order:2;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#2A303B;} .sty-pl{display:block;width:11px;height:12px;margin-left:2px;}
  .sty-go{display:grid;grid-template-columns:1fr;gap:6px;margin:0 12px;flex:none;} .sty-go:has(.b2){grid-template-columns:1.7fr 1fr;} .sty-go .btn{padding:16px 10px;} .sty-go .btn.w{font-size:16px;}
  .sty-ro>i{display:none;} #scr-game.sty-in #ban{display:none;}
  /* one of them being watched: the field, and the line under it */
  #scr-game.sty-w #dd,#scr-game.sty-w #ctrl,#scr-game.sty-w #drive,#scr-game.sty-w #sim,#scr-game.sty-w #call,#scr-game.sty-w #hint{display:none!important;} #scr-game.sty-w #ban,#scr-game.sty-w #bug .lv{visibility:hidden;} #scr-game.sty-w #fld{display:block!important;transform:none!important;transition:none!important;}
  .sty-dk{position:relative;z-index:5;flex:none;order:9;background:var(--night);padding:8px 12px calc(12px + env(safe-area-inset-bottom,0px));display:grid;gap:6px;} .sty-dk>.ln{height:86px;background:var(--p1);clip-path:var(--notch2);} .sty-dk>.ln .cb{bottom:8px;} .sty-dk>.sty-dv{margin-top:2px;}
  /* the drive on a small field */
  .sty-dv{position:relative;width:100%;height:88px;cursor:pointer;touch-action:manipulation;} .sty-dv .bs{position:absolute;left:0;right:0;top:0;bottom:25px;} .sty-dv .tf{position:absolute;left:0;right:0;bottom:0;height:24px;background:repeating-linear-gradient(90deg,#2C6B3B 0 8.3333%,#317742 8.3333% 16.6667%);} .sty-dv .tf b{position:absolute;top:0;bottom:0;width:8.3333%;} .sty-dv .tf i{position:absolute;top:0;transform:translateX(-50%);font:700 10px/32px var(--sans);color:rgba(253,254,252,.86);}
  .sty-dv u{position:absolute;bottom:0;background:var(--b,var(--text3));text-decoration:none;min-width:3px;box-shadow:inset -1px 0 0 var(--night),-1px 0 0 var(--night);box-sizing:border-box;display:flex;} .sty-dv u.td{border-top:4px solid var(--green);} .sty-dv s{position:absolute;transform:translateX(-50%);z-index:3;display:flex;gap:6px;pointer-events:none;text-decoration:none;font:800 13px/11px var(--sans);font-variant-numeric:tabular-nums;color:#0E1013;} .sty-dv s .sty-pl{width:9px;height:10px;margin:0;} .sty-dv s.sm{font-size:11px;} .sty-dv s.up{color:var(--b);} .sty-dv s.xs{font-size:10px;}
  .sty-dv u.nil{bottom:auto;top:100%;width:9px;height:9px;min-width:0;margin:1px 0 0 -4.5px;padding:1px;background:var(--night);box-shadow:none;color:var(--b);z-index:2;} .sty-dv u.nil svg{width:7px;height:7px;display:block;} .sty-dv u.pg{width:5px;margin-left:-2.5px;} .sty-dv u.pg::after{content:"";flex:1;background:var(--b);} .sty-dv u.ls{bottom:auto;top:100%;height:9px;padding:0;margin-top:1px;background:var(--red);z-index:1;}
  .sty-dv em{position:absolute;width:14px;height:8px;z-index:2;pointer-events:none;} .sty-dv em svg{display:block;width:14px;height:8px;} .sty-dv u.to{width:5px;height:30px;margin-left:-2px;padding:0;background:var(--red);box-shadow:none;} .sty-dv u.on{box-shadow:0 0 0 2px var(--text);z-index:2;}
  .banner .ds .dg:has(.wn){grid-template-columns:repeat(5,1fr);} .banner .ds .sty-dv{margin-top:10px;}
  /* the final screen */
  .sty-fin{position:relative;width:100%;display:flex;flex-direction:column;gap:8px;} .sty-fin .sty-hr{--red:#FF5E7E;margin:-22px -16px 0;min-height:200px;max-height:none;flex:none;gap:10px;} .sty-fin h3{padding:26px 16px 0;color:var(--cc);overflow-wrap:anywhere;text-shadow:0 0 14px rgba(0,0,0,.75);} #scr-final .sty-fin h3{font:400 32px/1.1 var(--px);} .sty-fin .tp{display:block;min-height:0;} .sty-fin .tp small{font:600 11px/1 var(--sans);color:var(--text2);} .sty-fin .tp+h3{padding-top:0;}
  .sty-fin .sty-qs,.sty-fin .sty-ln,.sty-fin .sty-rs{margin:0;} .sty-fin .sty-ln{height:188px;flex:none;}
  .sty-star{text-align:left;} .sty-star:empty{display:none;} .sty-star>.tag{margin:8px 0 8px;} .sty-star .pg{display:grid;grid-template-columns:minmax(0,164px) minmax(0,1fr);gap:6px;} .sty-star .tc{height:100%;} .sty-star .nb{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:3px;}
  .sty-star .nb>div{background:var(--p1);padding:8px 10px;display:flex;flex-direction:column;justify-content:center;gap:4px;min-width:0;} .sty-star .nb b{font:800 21px/1 var(--sans);font-variant-numeric:tabular-nums;} .sty-star .nb i{font:600 11px/1.15 var(--sans);font-style:normal;color:var(--text2);} .sty-star .nb>div:last-child:nth-child(even){grid-column:1/-1;} .sty-star .nb .wc{grid-column:1/-1;display:grid;grid-template-columns:auto 1fr;column-gap:10px;align-content:center;} .sty-star .wc b{font:400 28px/1 var(--px);color:var(--green);} .sty-star .wc .cr{grid-row:1/3;align-self:center;} .sty-star .wc .cr img,.sty-star .wc .cr .ini{width:34px;height:34px;object-fit:contain;display:block;font:800 14px/34px var(--sans);text-align:center;}
  @media (prefers-reduced-motion:no-preference){ .fr .ln{stroke-dasharray:1;animation:styLn .9s .1s ease-out both;} .fr .ar{animation:styIn .5s .5s both;} .fr .d,.fr .now{animation:styIn .25s .85s both;} .sty-sh{animation:stySh .22s cubic-bezier(.2,.8,.3,1);} @keyframes styLn{from{stroke-dashoffset:1;}} @keyframes styIn{from{opacity:0;}} @keyframes stySh{from{transform:translateY(24px);}} }
${FACEROW?FACES:''}  @media (prefers-reduced-motion:no-preference){ .sty-rp>i{animation:styBar .18s ease-out both;} @keyframes styBar{from{transform:scaleY(0);}} .sty-rp>i:first-child{transform-origin:top;} .sty-rp>i:nth-child(2){transform-origin:bottom;} }
  `;

  /* THE PICTURE THAT IS SHARED (12-30) has the same line and the same quarters on it: the points, where they begin and end, the two colours, and
     the quarters in columns, your side on top, an overtime in a fifth. No quarters when they don't add up to the score (a head to head game from
     before 12-17 lacks its extra points); the final page then leaves the line out with them, the picture keeps it and only gives it its end. */
  function lineNow(){ const m=M(); if(!m||!G.plays.length||G.pts.length<2) return null; const Q=QL(), [a,b]=m.score, sum=i=>G.qs.reduce((s,q)=>s+q[i],0), adds=sum(0)===a&&sum(1)===b, k0=q0(), n=Math.max(4,m.otS||m.ot||G.qs.length>4?5:4), D=m.pvp&&m.pvp.doc||{}, L=lastPt(), pts=G.pts.map(p=>[p[0],p[1]]), t1=Math.max(4*Q,L[0]);
    if(m.pvp&&!adds&&!D.ff&&!D.end) pts.push([t1,a>b?1:a<b?0:.5]);
    return {pts,t0:k0*Q,t1,q:Q,cols:two(),qs:adds?Array.from({length:(D.ff||D.end?Math.max(k0+1,G.qs.length):n)-k0},(_,i)=>G.qs[i+k0]?G.qs[i+k0].slice():['','']):null}; }

  /* (12-24) the game so far without its films, for the season's save, and back again */
  const keepG=()=>JSON.parse(JSON.stringify({pts:G.pts,plays:G.plays.map(p=>Object.assign({},p,{fid:undefined})),qs:G.qs,credit:G.credit,n:G.n,ot:G.ot,di:G.di})), backG=o=>{ if(!o) return; Object.assign(G,JSON.parse(JSON.stringify(o))); G.drv=M().drv; };

  return { hook, keep:keepG, back:backG, ot, big:bigGame, film, btn, again, rest, half, wait, final, field, tapDrive, runout, get game(){ return G; }, get comeback(){ return G.cb||0; }, get line(){ return safe(lineNow)||null; }, _t:{after,otW,note,mine,auto,trim,pull,flush,tally,two,short,face,manIn,inFive,filmOf,canPlay,free,moment,reel,roll,reread,watch,chart,dots,top3,stash,unstash,drop} };
})();
