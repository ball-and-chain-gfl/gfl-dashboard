/* ── WHO TO ROOT FOR ─────────────────────────────────────────────────────────
   A homepage section, every week there is something to root for. Two parts:

     your game   which players move your chance of winning, most to least. On a
                 playoff bye it is the game that decides who you play next, and
                 what each result does to next week's chance.
     your bets   every open ticket with something riding on this week: how close
                 each leg is, and who gets it there.

   League winner and loser picks are left out on purpose (user, 12-16): those
   follow what you think will happen, not what you want to happen.

   Same rules as playoffs.js, whose helpers it borrows (pomKit): it reads app.js's
   live state when it is called and asks for nothing of its own. No request, no
   Firestore read, no write. renderForecast calls it, so it repaints with the
   live poll; only a part that changed is replaced. Classes are rf-. */
(function(){
'use strict';
const {side,slate,put,crest,chip,sh,list,nm,ab,f1,pc,od,et,tm,day,photo}=window.pomKit;
const esc=s=>takesEsc(String(s==null?'':s)), $=(s,r)=>(r||document).querySelector(s);
const cdf=z=>sbNormCdf(z), clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const open={p:false,b:false};                     // "see all", for the players and for the bets
const shown=new Set();                            // the bets that are open: they all start shut (user, 12-16)

/* ── one fixture, seen from team a ── */
function duel(info,a,b,memo){
  const k=a+'-'+b; if(memo[k]) return memo[k];
  const m=(info.games||[]).find(q=>q&&q.home&&q.away&&[q.home.teamId,q.away.teamId].map(Number).sort().join()===[a,b].map(Number).sort().join()); if(!m) return null;
  const h=Number(m.home.teamId)===Number(a), L=fcLivePlayers(info,a,b), G=slate(info), w=Number(info.week);
  const get=t=>(side(info,t,L,G)||[]).filter(Boolean).map(x=>({...x,t,g:G.find(q=>x.nfl&&(q.ht===x.nfl||q.at===x.nfl)),rem:x.s==='done'?0:x.s==='on'?Math.max(0,x.nw-x.v):x.pr}));
  const A=get(a), B=get(b), sum=(l,f)=>l.reduce((n,x)=>n+f(x),0), fa=sum(A,x=>x.pr), fb=sum(B,x=>x.pr), ra=sum(A,x=>x.rem), rb=sum(B,x=>x.rem);
  const sa=Number((h?m.home:m.away).totalPoints)||0, sb=Number((h?m.away:m.home).totalPoints)||0, left=l=>l.filter(x=>x.s!=='done').length;
  const over=nflWeekDone(w,info.season)===true||weekOver(weeksOf(info.meta.schedule||[]),w), pts=fcCurveFor(info,a,b);
  const d={a:Number(a),b:Number(b),A,B,sa,sb,ra,rb,fa,fb,la:left(A),lb:left(B),p0:pts[0].p};
  d.st=over&&(sa||sb)?'post':sa||sb||A.concat(B).some(x=>x.s!=='pre')?'live':'pre';
  d.shut=d.st==='post'||(d.st==='live'&&!!A.length&&!!B.length&&!d.la&&!d.lb);   // nobody left on either side
  d.p=d.shut?(sa>sb?1:sa<sb?0:.5):pts[pts.length-1].p;
  d.sd=Math.max(.6,wpSd()*Math.sqrt(d.st==='pre'?1:clamp((ra+rb)/Math.max(1,fa+fb),0,1)));
  d.mu=d.sd*schedInvNorm(clamp(d.p,.002,.998));
  return memo[k]=d;
}

/* ── ON A BYE: THE GAME THAT DECIDES WHO YOU PLAY NEXT ──────────────────────
   Every way this round's games can go, who that leaves you with, and your chance
   of beating them. The game that moves that chance most is the one to watch. The
   losers' bracket sends you the team that lost, so there it is the other way
   round: root for the one you would rather not play. */
function nextUp(info,mine){
  const s=info.season, w=Number(info.week), al=poAlive(s,w); if(!al||w>=poFinalWeek(s)) return null;
  const kind=al.champ.includes(mine)?'w':al.loser.includes(mine)?'l':null; if(!kind) return null;
  const B=poProjBracket(s,kind), r=w-regEndOf(s); if(!B||!B.rounds[r]) return null;
  const now=B.rounds[r-1].games, nx=B.rounds[r].games.find(x=>x.a.id===mine||x.b.id===mine);
  if(!nx||now.some(x=>x.a.id===mine||x.b.id===mine)) return null;
  const R=sbBuild(), row=t=>R&&R.rows.find(x=>Number(x.tid)===Number(t)), memo={}, vs=o=>memo[o]??(memo[o]=poBookP(row(mine),row(o),w+1,s,info.meta));
  const rank={}; poSeedTable(s).slice().reverse().forEach((x,i)=>{ rank[x.id]=i; });      // the losers' seeds run from the bottom up
  const byes=al.loser.filter(t=>!now.some(x=>x.a.id===t||x.b.id===t)), o0=nx.a.id===mine?nx.b.id:nx.a.id, feed=now.findIndex(x=>x.a.id===o0||x.b.id===o0);
  const meet=advs=>{ if(kind==='w') return feed<0?o0:advs[feed]; const q=byes.concat(advs).sort((x,y)=>rank[x]-rank[y]), i=q.indexOf(mine); return q[q.length-1-i]; };
  let best=null;
  now.forEach((g,gi)=>{
    const out=[g.a.id,g.b.id].map(win=>{ let tot=0; const by={};
      for(let m=0;m<1<<now.length;m++){ let p=1; const advs=now.map((x,i)=>{ const aw=i===gi?x.a.id===win:!(m>>i&1); if(i!==gi) p*=aw?x.p:1-x.p; return aw===(kind==='w')?x.a.id:x.b.id; });
        if(m>>gi&1) continue; const o=meet(advs); if(o==null||o===mine||!p) continue; tot+=p; by[o]=(by[o]||0)+p; }
      const os=Object.keys(by).map(Number).sort((x,y)=>by[y]-by[x]); return {win,opp:os[0],ch:tot?os.reduce((n,o)=>n+by[o]*vs(o),0)/tot:.5}; });
    if(out.some(x=>x.opp==null)) return; out.sort((x,y)=>y.ch-x.ch); const d=out[0].ch-out[1].ch;
    if(!best||d>best.d) best={d,a:out[0].win,b:out[1].win,hi:out[0],lo:out[1],kind};
  });
  if(!best||best.hi.opp===best.lo.opp) return null;
  /* the other games on your side of things: the ones you could only meet in the final */
  best.also=kind==='w'?now.filter(g=>g.a.id!==best.a&&g.b.id!==best.a).map(g=>({a:g.a.id,b:g.b.id,pa:poBookP(row(mine),row(g.a.id),poFinalWeek(s),s,info.meta),pb:poBookP(row(mine),row(g.b.id),poFinalWeek(s),s,info.meta)})):[];
  return best;
}

/* ── the players ── */
const VAL=p=>p==='QB'?4:p==='K'?3:6;
const POS={0:'QB',2:'RB',4:'WR',6:'TE',16:'D/ST',17:'K'};
/* a flex starter is called what he plays, not where he is slotted */
const posOf=(info,x)=>{ if(x.d) return 'D/ST'; if(POS[x.slot]) return POS[x.slot]; const e=((sbRosters(info.season,Number(info.week))||{})[x.t]||[]).find(q=>String(q.pid)===String(x.id)); return {1:'QB',2:'RB',3:'WR',4:'TE',5:'K',16:'D/ST'}[e&&e.pos]||'FLEX'; };
const SLOT={QB:0,RB:2,WR:4,TE:6,'D/ST':16,K:17,FLEX:23};
const name=x=>{ const n=esc(String(x.n||'').replace(/ (Jr\.|Sr\.|II|III|IV)$/,'')); return n.replace(/ (\S+)$/,' <span class="rf-nw">$1')+' '+chip(SLOT[x.pos])+(/ /.test(n)?'</span>':''); };
const sgn=(n,k=1)=>(Number(n.toFixed(k))>0?'+':Number(n.toFixed(k))<0?'−':'')+Math.abs(n).toFixed(k);

/* HOW MUCH ONE MAN MOVES IT (user, 12-20: "does every player just have the same 6% swing"). Near enough, it was:
   the old swing read each man's projection and nothing else, so every starter projected around 20 came out the
   same, and once his game was on it was "one more touchdown", six points for everybody. Now it is his own spread:
   the league's team spread (wpSd, wpSd/√2 a side) shared out over a lineup by the points each man still has
   coming, so a full lineup adds back up to the team's spread and a man who is done has none left. His swing is your
   chance on his good day (one spread over) less your chance on his quiet one (one under), with everybody else still
   to play. Signed: + you want him big, − you want him quiet. */
const spread=(D,x)=>wpSd()/Math.SQRT2*Math.sqrt(Math.max(0,x.rem)/Math.max(1,x.t===D.a?D.fa:D.fb));
function swing(D,f,x){
  const s=spread(D,x); if(!(s>0)) return 0;
  const r=Math.sqrt(Math.max(.36,D.sd*D.sd-s*s)), g=x.t===D.a?1:-1;
  return (cdf((D.mu+g*s)/r)-cdf((D.mu-g*s)/r))*100*f;
}

/* WHO MOVES IT, IN PICTURES (user, 12-20: "a little more visual based, its very verbose rn"). The side you root for
   and the side you root against, each man a face, a bar and one signed number, biggest first. The men who have
   played sit under their side as chips with what they scored against their projection; once nobody is left, they
   are the rows. No key and no sentences: the side, the sign and the colour say it (user, 12-20: "purely visual"). */
function rows(info,M,D){
  const P=D.A.concat(D.B).map(x=>({...x,pos:posOf(info,x),w:x.s==='done'?0:swing(D,M.f,x),e:(x.t===D.a?1:-1)*(x.v-x.pr)}));
  const go=P.filter(x=>x.s!=='done'&&x.rem>0), dn=P.filter(x=>x.s==='done'), mw=Math.max(.1,...go.map(x=>Math.abs(x.w))), me=Math.max(.1,...dn.map(x=>Math.abs(x.e)));
  const tone=n=>n>0?'rf-up':n<0?'rf-dn':'', bar=(v,m)=>`<span class="rf-pb"><i class="${v>=0?'rf-g':'rf-r'}" style="width:${Math.max(2,Math.abs(v)/m*100).toFixed(1)}%"></i></span>`;
  const when=x=>x.s==='on'?`<span class="rf-lvc">${x.c==='Half'?'Half':esc(x.c)}</span>${f1(x.v)} pts`:x.k?tm(x.k):'Time TBD';
  const row=x=>`<div class="rf-pr">${photo(x)}<div class="rf-pm"><div class="rf-n">${name(x)}</div><div class="rf-y">${when(x)}</div>${bar(x.w,mw)}</div><b class="rf-pv ${tone(x.w)}">${sgn(x.w)}<small>%</small></b></div>`;
  const prow=x=>`<div class="rf-pr">${photo(x)}<div class="rf-pm"><div class="rf-n">${name(x)}</div><div class="rf-y">${f1(x.v)} pts · ${f1(x.pr)} proj</div>${bar(x.e,me)}</div><b class="rf-pv ${tone(x.e)}">${sgn(x.e)}</b></div>`;
  const played=x=>`<span class="rf-pc0">${photo(x)}<span class="rf-pn">${sh(x.d?String(x.n).replace(/ D\/ST$/,''):x.n)}</span><b class="${tone(x.e)}">${sgn(x.e)}</b></span>`;
  const by=(l,k)=>l.slice().sort((x,y)=>Math.abs(y[k])-Math.abs(x[k]));
  let hid=0;
  const grp=t=>{ const a=by(go.filter(x=>x.t===t),'w'), d=by(dn.filter(x=>x.t===t),'e'), g=t===D.a, n=open.p?99:3, pn=open.p?99:4;
    hid+=Math.max(0,(a.length?a.length:d.length)-n)+(a.length?Math.max(0,d.length-pn):0);
    return `<div class="rf-gp ${g?'rf-for':'rf-ag'}"><div class="rf-gh">${crest(t,24)}<span>${g?'Root for':'Against'}</span>${M.yours&&g?'your lineup':nm(t)}</div>${
      a.length?a.slice(0,n).map(row).join(''):d.slice(0,n).map(prow).join('')}${
      a.length&&d.length?`<div class="rf-pl">${d.slice(0,pn).map(played).join('')}</div>`:''}</div>`; };
  if(!go.length&&!dn.length) return '';
  const body=grp(D.a)+grp(D.b);
  return `${body}${hid||open.p?`<button type="button" class="rf-btn" data-o="p">${open.p?'Show fewer':`See all ${P.length} players`}</button>`:''}`;
}

/* ── the top: the two teams, who has played, your chance ── */
const left=l=>l.filter(x=>x.s!=='done').sort((a,b)=>b.rem-a.rem);
/* on a bye, one label says why you care (the sentence that sat here went, user 12-20) */
function label(M,D){
  if(M.yours) return '';
  if(D.shut) return `You play ${nm((D.p>=.5?M.hi:M.lo).opp)} next`;
  return `You play the ${M.kind==='w'?'winner':'loser'}`;
}
function numbers(info,M,D){
  const w=Number(info.week), pre=D.st==='pre', hi=M.yours?1:M.hi.ch, lo=M.yours?0:M.lo.ch, at=p=>lo+(hi-lo)*p, r=pc(at(D.p)), d=pre?0:r-pc(at(D.p0));
  /* a square a starter: filled when he is done, lit while he plays, empty until he does. No "7 left" or "Projected"
     beside them: the squares and a grey number already say it (user, 12-20: "it shoudl be obvious") */
  const team=(t,l,v,o,full)=>{
    return `<div class="rf-sc ${!pre&&v<o?'rf-lo':''}">${crest(t,34)}<span class="rf-nm">${M.yours&&t===D.a?'You':nm(t)}${!M.yours&&t===D.a&&!D.shut?'<em class="rf-rt">Root for</em>':''}</span><span class="rf-v${pre?' rf-pj':''}">${f1(pre?full:v)}</span><span class="rf-dt">${l.map(x=>`<i class="rf-${x.s}"></i>`).join('')}</span></div>`; };
  const bar=M.yours?`<div class="rf-tr"><i class="${r>=50?'rf-g':'rf-r'}" style="width:${r}%"></i></div>`
    :`<div class="rf-tr"><i class="rf-g" style="width:${(D.p*100).toFixed(1)}%"></i><u style="left:${(D.p*100).toFixed(1)}%"></u></div><div class="rf-en"><span>${pc(lo)}% vs ${ab(M.lo.opp)}</span><span>${pc(hi)}% vs ${ab(M.hi.opp)}</span></div>`;
  const tail=D.shut&&M.yours?'':`<div class="rf-ch"><div class="rf-tp"><b class="${M.yours?r>=50?'rf-up':'rf-dn':''}">${r}%</b><span>to win${M.yours?'':' week '+(w+1)}</span>${d?`<em class="${d>0?'rf-up':'rf-dn'}">${d>0?'+':'−'}${Math.abs(d)} since kickoff</em>`:''}</div>${bar}</div>`;
  const also=pre?(M.also||[]).map(x=>`<div class="rf-al"><span class="rf-lab">If you make the final</span><span>${crest(x.a,24)}<b>${pc(x.pa)}%</b></span><span>${crest(x.b,24)}<b>${pc(x.pb)}%</b></span></div>`).join(''):'';
  return `<div class="rf-now">${team(D.a,D.A,D.sa,D.sb,D.fa)}${team(D.b,D.B,D.sb,D.sa,D.fb)}${tail}</div>${also}${race(M,D)}${need(info,M,D)}`;
}
/* MORE THAN ROOT FOR OR AGAINST ONCE IT IS ON (user, 12-20): where each side is headed. What it has, and what its
   men still have coming on their projections, on one scale. */
function race(M,D){
  if(D.st!=='live'||D.shut) return '';
  const fa=D.sa+D.ra, fb=D.sb+D.rb, mx=Math.max(fa,fb,1), pct=v=>(Math.max(0,v)/mx*100).toFixed(1);
  const one=(t,v,rem,f,o)=>`<div class="rf-rc ${f<o?'rf-lo':''}">${crest(t,24)}<span class="rf-rb"><i style="width:${pct(v)}%"></i><u style="width:${pct(rem)}%"></u></span><b>${f1(f)}</b></div>`;
  return `<div class="rf-race"><div class="rf-lab">Projected finish</div>${one(D.a,D.sa,D.ra,fa,fb)}${one(D.b,D.sb,D.rb,fb,fa)}</div>`;
}
/* it comes down to one man of yours: say exactly what he has to do */
function need(info,M,D){
  if(!M.yours||D.shut||D.sa>=D.sb) return ''; const l=left(D.A); if(l.length!==1||l[0].s!=='on') return '';
  const x=l[0], g=D.sb-D.sa, p=posOf(info,x); if(x.d) return '';
  return `<div class="rf-nd"><div class="rf-im"><img src="https://a.espncdn.com/combiner/i?img=/i/headshots/nfl/players/full/${Number(x.id)||0}.png&w=350" alt="" onerror="this.remove()"></div><div class="rf-tx"><b>${f1(g)}</b><span>more points from ${esc(x.n)}</span><small>${x.c==='Half'?'Halftime.':x.c+'.'}${g<VAL(p)?` A ${p==='K'?'field goal':p==='QB'?'touchdown pass':'touchdown'} does it.`:''}</small></div></div>`;
}

/* ── YOUR BETS ──────────────────────────────────────────────────────────────
   A leg's chance is worked out here, from the same lineups and the same spread
   the win chance above it uses, so the two can never disagree; where there is no
   football in it yet (a player market before kickoff, an award) it is the price
   on the board now (betLegProb). A week that is over is graded by the grader
   that pays the ticket (betLegResult), and by nothing else. */
const N=1500; let Z=null;
/* the same draws every time, so a number only moves when the game does */
const draws=n=>{ if(!Z||Z.length<n*N){ const r=bkRand(20261217); Z=new Float32Array(Math.max(n,16)*N); for(let i=0;i<Z.length;i++) Z[i]=schedInvNorm(clamp(r(),1e-5,1-1e-5)); } return Z; };
/* how often each of xs ({m,sd}) comes out on top (or bottom), f a transform of the draw */
function contest(xs,low,f){ const z=draws(xs.length), win=xs.map(()=>0); for(let i=0;i<N;i++){ let b=-1,bv=0; for(let j=0;j<xs.length;j++){ let v=xs[j].m+xs[j].sd*z[j*N+i]; if(f) v=f(v); if(b<0||(low?v<bv:v>bv)){ b=j; bv=v; } } win[b]++; } return win.map(n=>n/N); }

function legs(info,memo){
  const meta=info.meta, own=meta.owners||{}, s=String(info.season), w=Number(info.week), mine=Number(_me&&_me.teamId)||0, tid=o=>Number(Object.keys(own).find(id=>own[id]===o))||0;
  const bye=byeTeams(s,w), G=(info.games||[]).filter(m=>m&&m.home&&m.away&&!bye.has(Number(m.home.teamId))&&!bye.has(Number(m.away.teamId))), opp=t=>{ const m=G.find(q=>Number(q.home.teamId)===t||Number(q.away.teamId)===t); return m?Number(m.home.teamId)===t?Number(m.away.teamId):Number(m.home.teamId):0; };
  const D=(a,b)=>duel(info,a,b,memo), all=()=>G.map(m=>D(Number(m.home.teamId),Number(m.away.teamId))).filter(Boolean);
  const teams=()=>all().flatMap(d=>[{t:d.a,v:d.sa,rem:d.st==='pre'?d.fa:d.ra,full:d.fa,l:d.A},{t:d.b,v:d.sb,rem:d.st==='pre'?d.fb:d.rb,full:d.fb,l:d.B}]).map(x=>({...x,m:x.v+x.rem,sd:wpSd()/Math.SQRT2*Math.sqrt(clamp(x.rem/Math.max(1,x.full),0,1))}));
  /* who to root for on a leg: players (or team ids) with +1 for and −1 against, drawn as face chips in bets() */
  const F=(l,n)=>l.slice(0,n), L=l=>left(l.filter(x=>!x.d)).filter(x=>x.rem>0), hp=(r,a)=>r.map(x=>[x,1]).concat(a.map(x=>[x,-1]));
  const po=w>regEndOf(s)&&poRegOver(s), BR={}, br=k=>BR[k]||(BR[k]=poProjBracket(s,k)), odds=k=>poTitleOdds(br(k)), oddsOf=(k,t)=>(odds(k).find(x=>x.id===t)||{p:0}).p, fin=k=>{ const q=poFinalOdds(br(k)); return q?q.pairs:((br(k)||{}).finals||[]).map(([a,b])=>({a,b,p:1})); };
  /* one leg: {t crest, nm, tx, p, st hit|out|push, hp who to watch, cu its cushion on the line, wk}. tx is no longer
     drawn (user, 12-20: "more compact and more visual"); cu says what tx said, as one signed number. */
  return function(l){
    const mk=String(l.mk), [ent,sd]=String(l.pick).split(':'), lw=betLegWeek(mk), t=tid(ent), me=nm(t), res=(()=>{ try{ return betLegResult(l,s); }catch(e){ return null; } })(), p0=()=>clamp(betLegProb(l),0,1);
    const o={t,nm:esc(l.pickLabel),tx:esc(l.mkLabel),p:null,st:res===true?'hit':res===false?'out':res==='push'?'push':'',hp:null,cu:null,wk:lw===w}; let m;
    const done=()=>{ if(o.p==null) o.p=p0(); if(!o.st&&o.wk&&o.p>=.995) o.st='hit'; if(o.st==='hit'||o.st==='push') o.p=1; if(o.st==='out') o.p=0; if(o.st){ o.hp=null; o.cu=null; } return o; };
    if(lw!=null&&lw!==w) return done();
    if((m=/^wk\d+-(\d+)-(\d+)-(ml|sp|tot)$/.exec(mk))){
      const a=Number(m[1]), b=Number(m[2]); if(!opp(a)||opp(a)!==b){ o.tx='This game was moved off the week.'; return done(); }
      if(m[3]==='tot'){ const d=D(a,b), n=parseFloat((/([\d.]+)/.exec(l.pickLabel||'')||[])[1]), ov=ent!=='under'&&sd!=='under', now=d.sa+d.sb, rem=d.st==='pre'?d.fa+d.fb:d.ra+d.rb, q=L(d.A.concat(d.B));
        o.t=0; o.two=[a,b]; o.nm=`${ab(a)} and ${ab(b)} ${ov?'over':'under'} ${n}`; o.p=cdf((now+rem-n)/d.sd*(ov?1:-1));
        o.tx=d.shut?`They finished with ${f1(now)}.`:d.st==='pre'?`Projected for ${f1(rem)} between them.`:`${f1(now)} so far, with about ${Math.round(rem)} still to come.`; if(d.shut&&!o.st) o.st=now===n?'push':(now>n)===ov?'hit':'out';
        if(d.st!=='pre'&&!d.shut) o.cu=(now-n)*(ov?1:-1); o.hp=ov?hp(F(q,2),[]):hp([],F(q,2)); return done(); }
      const x=t, y=x===a?b:a, d=D(x,y), q=/([+−-])\s*([\d.]+)\s*$/.exec(l.pickLabel||''), sp=m[3]==='sp'&&q?(q[1]==='+'?1:-1)*Number(q[2]):0, c=d.sa-d.sb+sp, lead=d.sa>=d.sb, gap=f1(Math.abs(d.sa-d.sb));
      o.nm=sp||m[3]==='sp'?`${me} ${sp>0?'+':sp<0?'−':''}${Math.abs(sp)}`:`${me} to win`; o.p=cdf((d.mu+sp)/d.sd);
      if(d.shut&&!o.st) o.st=c>0?'hit':c<0?'out':'push';
      if(d.shut) o.tx=c>0?`Hit with ${f1(c)} to spare.`:c<0?`Missed by ${f1(-c)}.`:'Landed right on the number.';
      else if(y===mine) o.tx=sp>0?(d.st==='pre'||c<=0?`Hits if you win by less than ${sp}. You can have both.`:lead?`Covered by ${f1(c)}. They’re ahead of you, though.`:`You’re up ${gap}. Win by less than ${sp} and you get both.`):`This one only hits if you lose${sp?' by more than '+-sp:''}.`;
      else if(d.st==='pre') o.tx=(x===mine?'You have':'Has')+` to beat ${nm(y)}${sp>0?` or lose by less than ${sp}`:sp<0?` by more than ${-sp}`:''}.`;
      else o.tx=c>0?`${d.sa===d.sb?'Level':lead?'Up '+gap:'Down '+gap}. ${o.p>=.995?'Locked in.':sp?f1(c)+' to spare.':''}`:`${lead&&d.sa!==d.sb?'Up '+gap:d.sa===d.sb?'Level':'Down '+gap}. Needs ${f1(-c+.1)} more.`;
      const A=L(d.A), E=L(d.B); if(y!==mine) o.hp=hp(F(A,2),F(E,1)); if(d.st!=='pre'&&!d.shut) o.cu=c;
      return done();
    }
    if((m=/^wk\d+-(high|low)$/.exec(mk))){
      const lo=m[1]==='low', T=teams(), i=T.findIndex(x=>x.t===t), live=T.some(x=>x.v); o.nm=`${me}, ${lo?'low':'top'} score of the week`; if(i<0){ o.tx='Off this week.'; return done(); }
      o.p=contest(T,lo)[i]; const x=T[i], R=T.filter(q=>q!==x).sort((p,q)=>(q.m-p.m)*(lo?-1:1)), v=R[0], rk=T.slice().sort((p,q)=>(q.m-p.m)*(lo?-1:1)).indexOf(x)+1;
      o.tx=live?`${f1(x.v)} now, on pace for ${f1(x.m)}. ${nm(v.t)} is on pace for ${f1(v.m)}.`:`Projected ${f1(x.m)}, ${rk===1?'the':od(rk)} ${lo?'lowest':'highest'} of the ${T.length} teams playing.`;
      o.hp=lo?hp(F(L(v.l),1),F(L(x.l),2)):hp(F(L(x.l),2),F(L(v.l),1)); return done();
    }
    if(/^wk\d+-donut$/.test(mk)){
      const no=sd==='no', b=opp(t); o.nm=`${me}, ${no?'nobody scores':'somebody scores'} zero`; if(!b){ o.tx='Off this week.'; return done(); }
      const d=D(t,b), P=d.A.filter(x=>!x.d), z=P.filter(x=>x.s==='done'&&x.v<=0), q=P.filter(x=>x.s==='on'&&x.v<=0), pre=P.filter(x=>x.s==='pre');
      if(d.st==='pre'){ o.tx='Any starter but the defense.'; const low=pre.slice().sort((x,y)=>x.pr-y.pr); o.hp=no?hp(F(low,2),[]):hp([],F(low,2)); return done(); }
      const prog=liveProProgress(_nflGames)||{}, base=1-Math.pow(1-clamp(no?1-p0():p0(),.02,.6),1/Math.max(1,P.length)); let safe=1; pre.forEach(()=>{ safe*=1-base; }); q.forEach(x=>{ safe*=1-Math.pow(base,1-clamp(prog[x.nfl]||0,0,.98)); });
      const yes=z.length?1:pre.length||q.length?1-safe:0; o.p=no?1-yes:yes; if(!o.st&&(z.length||(!pre.length&&!q.length))) o.st=(z.length>0)!==no?'hit':'out';
      o.tx=z.length?`${esc(z[0].n)} finished with zero.`:q.length?`${list(q.slice(0,2).map(x=>esc(x.n)))} ${q.length>1?'have':'has'} zero so far.`:pre.length?`Nobody yet. ${pre.length} still to play.`:'Everybody scored.';
      const l2=q.concat(pre.sort((x,y)=>x.pr-y.pr)); o.hp=no?hp(F(l2,2),[]):hp([],F(l2,2)); return done();
    }
    if((m=/^wk\d+-(close|blow)$/.exec(mk))){
      const g=/^g(\d+)-(\d+)$/.exec(ent), c=m[1]==='close', A=all(), i=g?A.findIndex(d=>[d.a,d.b].sort().join()===[Number(g[1]),Number(g[2])].sort().join()):-1; if(i<0) return done();
      const d=A[i]; o.t=0; o.two=[d.a,d.b]; o.nm=`${ab(d.a)} vs ${ab(d.b)}, ${c?'closest game':'biggest blowout'}`; o.p=contest(A.map(x=>({m:x.mu,sd:x.sd})),c,Math.abs)[i];
      o.tx=d.st==='pre'?`Out of ${A.length} games this week.`:`The gap is ${f1(Math.abs(d.sa-d.sb))}${d.shut?', and it’s over':' right now'}.`; return done();
    }
    /* the player markets: one man against a field of them */
    const pe=/^wk\d+-pe([\d_]+)$/.exec(mk), tt=/^tt(.+)-\d+$/.exec(mk), pid=(/^p(\d+)$/.exec(ent)||[])[1];
    if(pe||tt||/^wk\d+-player$/.test(mk)){
      let P=all().flatMap(d=>d.A.concat(d.B)); if(tt) P=P.filter(x=>x.t===tid(tt[1])); if(pe){ const k=pe[1].split('_'); P=P.filter(x=>k.includes(String(x.id))); }
      const x=P.find(q=>String(q.id)===pid), lead=P.filter(q=>q!==x&&q.s!=='pre').sort((a,b)=>b.v-a.v)[0], live=P.some(q=>q.s!=='pre'), S=q=>(2+.42*q.pr)*Math.sqrt(q.s==='pre'?1:clamp(q.rem/Math.max(1,q.pr),0,1));
      o.t=x?x.t:0; o.nm=`${x?esc(x.n):esc(l.pickLabel)}, ${pe?'best of '+pe[1].split('_').length:tt?'top scorer for '+nm(tid(tt[1])):'top player of the week'}`;
      if(x){ if(live){ const q=P.map(y=>({m:(y.s==='pre'?0:y.v)+y.rem,sd:S(y)})); o.p=contest(q)[P.indexOf(x)]; }
        o.tx=(x.s==='pre'?`Projected ${f1(x.pr)}${x.k?', '+tm(x.k):''}.`:`${f1(x.v)} ${x.s==='on'?'so far':'final'}.`)+(lead?` ${esc(lead.n)} has ${f1(lead.v)}.`:''); }
      else if(live&&lead) o.tx=`${esc(lead.n)} leads with ${f1(lead.v)}.`;
      return done();
    }
    /* the playoff markets, off the same odds the title race shows */
    if(po&&sbPoMk(mk)){
      const K=SB_PO[mk], lose=K==='l', has=q=>`${nm(q)} ${opp(q)?'plays '+(opp(q)===mine?'you':nm(opp(q))):'is off'} this week.`, alive=poAlive(s,w), inn=q=>!!alive&&(lose?alive.loser:alive.champ).includes(q); o.live=true;
      const win=(q,good)=>{ const b=opp(q); if(!b||!inn(q)) return 0; return good===!lose?q:b; };   // the team you want to win its game
      if(mk==='champ'||mk==='last'){ o.nm=`${me} ${lose?'finishes last':'wins it all'}`; o.p=oddsOf(lose?'l':'w',t); o.tx=inn(t)?has(t):lose?'Safe from last place.':'Knocked out.'; const r=win(t,true); if(r) o.hp=hp([r],[]); if(!inn(t)&&!o.st) o.st='out'; return done(); }
      if(mk==='mkfinal'||mk==='mklast'){ const no=sd==='no', q=fin(lose?'l':'w').filter(x=>x.a===t||x.b===t).reduce((n,x)=>n+x.p,0); o.nm=`${me} ${no?'misses':'makes'} the ${lose?'Losers Game':'final'}`; o.p=no?1-q:q; o.tx=inn(t)?has(t):'Already out of it.'; const r=win(t,!no); if(r) o.hp=hp([r],[]); return done(); }
      if(mk==='titlegame'||mk==='lastgame'){ const [a,b]=ent.split('-').map(Number), q=fin(lose?'l':'w').find(x=>(x.a===a&&x.b===b)||(x.a===b&&x.b===a)), r=[win(a,true),win(b,true)].filter(Boolean); o.t=0; o.two=[a,b]; o.nm=`${ab(a)} vs ${ab(b)} in the ${lose?'Losers Game':'final'}`; o.p=q?q.p:0; o.tx=[a,b].every(inn)?has(a)+' '+has(b):'One of them is already out.'; if(r.length) o.hp=hp(r,[]); if(![a,b].every(inn)&&!o.st) o.st='out'; return done(); }
      if(mk==='poconf'){ const of=q=>((meta.divisions||{})[((meta.teams||{})[q]||{}).div]||''), q=odds('w').filter(x=>of(x.id)===ent); o.t=0; o.nm=`${esc(ent)} team wins it all`; o.p=q.reduce((n,x)=>n+x.p,0); o.tx=q.length?`${list(q.map(x=>nm(x.id)))} ${q.length>1?'are':'is'} still in it.`:'Nobody left in it.'; return done(); }
      o.nm=`${me}, best week of the playoffs`; const T=teams().find(x=>x.t===t); o.tx=T?(T.v?`${f1(T.v)} so far this week.`:`Projected ${f1(T.m)} this week.`):'Off this week.'; if(T) o.hp=hp(F(L(T.l),2),[]); return done();
    }
    return done();
  };
}
function bets(info,memo){
  const B=betsMine().filter(b=>b.status==='open'&&(b.legs||[]).length&&String(b.season||info.season)===String(info.season)); if(!B.length) return '';
  const read=legs(info,memo), X=B.map(b=>{ const L=b.legs.map(l=>{ try{ return read(l); }catch(e){ console.error('root for, a leg',e); return {t:0,nm:esc(l.pickLabel),tx:esc(l.mkLabel),p:clamp(betLegProb(l),0,1),st:'',hp:'',wk:betLegWeek(l.mk)===Number(info.week)}; } });
    return {b,L,wk:L.some(l=>l.wk),on:L.some(l=>l.wk||l.live)}; }).filter(x=>x.on).sort((x,y)=>y.wk-x.wk||y.L.length-x.L.length); if(!X.length) return '';
  const show=open.b?X:X.slice(0,6), money=v=>bucksFmt(v).replace(/\.00$/,''), mine=Number(_me&&_me.teamId)||0;
  /* A BET AT A GLANCE (user, 12-20: "needs to be redesigned as well to be more compact and more visual"). Shut, a
     parlay is a strip of its legs, each a crest over its chance with a bar that fills; open, each leg is one line:
     its cushion on the line (+ ahead of it, − still needed) and face chips for the men who get it there, green to
     root for and red against. A hit is a tick and a miss a cross; no sentences. A single bet needs no opening. */
  const mark=(l,z)=>l.two?`<span class="rf-two" style="--z:${z}px">${crest(l.two[0],z)}${crest(l.two[1],z)}</span>`:l.t?crest(l.t,z):`<span class="rf-tk" style="--z:${z}px"><i class="fa fa-receipt"></i></span>`;
  const st=l=>l.st==='hit'?'<i class="fa fa-check"></i>':l.st==='out'?'<i class="fa fa-xmark"></i>':l.st==='push'?'<i class="fa fa-minus"></i>':l.p<.01?'&lt;1%':pc(l.p)+'%';
  const tone=l=>l.st==='hit'?'rf-up':l.st==='out'?'rf-dn':'', fill=l=>l.st?100:pc(l.p);
  const fc=([x,g])=>`<span class="rf-fc ${g>0?'rf-fy':'rf-fn'}">${typeof x==='object'?`${photo(x)}<span>${sh(x.d?String(x.n).replace(/ D\/ST$/,''):x.n)}</span>${x.s==='on'?`<b>${f1(x.v)}</b>`:''}`:`${crest(x,22)}<span>${x===mine?'You':ab(x)}</span>`}</span>`;
  const cu=l=>l.cu!=null?`<em class="rf-cu ${l.cu>0?'rf-up':l.cu<0?'rf-dn':''}">${sgn(l.cu)}</em>`:'';
  const chips=l=>l.hp&&l.hp.length?`<div class="rf-hp">${l.hp.map(fc).join('')}</div>`:'';
  const tile=l=>`<span class="rf-tl rf-${l.st||'op'}">${mark(l,24)}<b class="${tone(l)}">${st(l)}</b><i style="width:${fill(l)}%"></i></span>`;
  const leg=l=>`<div class="rf-lg">${mark(l,28)}<div class="rf-nm">${l.nm}</div>${cu(l)}<b class="rf-pc ${tone(l)}">${st(l)}</b>${chips(l)}</div>`;
  return `<div class="rf-lab rf-bh">Your bets</div>${show.map(({b,L})=>{
    const P=L.reduce((a,l)=>a*l.p,1), dead=L.some(l=>l.st==='out'), won=!dead&&L.every(l=>l.st==='hit'||l.st==='push'), n=L.length, on=shown.has(String(b.id));
    const big=`<b class="rf-bp ${dead?'rf-dn':won?'rf-up':''}">${dead?'<i class="fa fa-xmark"></i>':won?'<i class="fa fa-check"></i>':P<.01?'&lt;1%':pc(P)+'%'}</b>`;
    const pay=`<span class="rf-pay">${money(b.stake)}<i class="fa fa-arrow-right"></i>${money(b.payout)}</span>`;
    if(n===1){ const l=L[0];
      return `<div class="rf-bt rf-one"><div class="rf-hd">${mark(l,30)}<div class="rf-nm">${betIsPvp(b)?'Head to head':l.nm}${pay}</div>${cu(l)}${big}<span class="rf-ob"><i class="${dead?'rf-r':won?'rf-g':''}" style="width:${fill(l)}%"></i></span></div>${chips(l)}</div>`; }
    return `<div class="rf-bt ${on?'rf-on':''}"><button type="button" class="rf-hd" data-bet="${esc(b.id)}" aria-expanded="${on}"><div class="rf-l1"><span>${betIsPvp(b)?'Head to head':n+'-leg parlay'}${pay}</span>${big}</div><div class="rf-tls">${L.map(tile).join('')}</div><i class="fa fa-chevron-down rf-cv"></i></button>${on?L.map(leg).join(''):''}</div>`; }).join('')}${
    X.length>6?`<button type="button" class="rf-btn" data-o="b">${open.b?'Show fewer bets':`See all ${X.length} bets`}</button>`:''}`;
}

/* ── the section ── */
function model(info,memo){
  const mine=Number(_me&&_me.teamId)||0, s=info.season, w=Number(info.week), fill=poFillerOf(s,w), m=(info.games||[]).find(q=>q&&q.home&&q.away&&!fill(q)&&[q.home.teamId,q.away.teamId].map(Number).includes(mine));
  if(m){ const o=Number(m.home.teamId)===mine?Number(m.away.teamId):Number(m.home.teamId), D=duel(info,mine,o,memo); return D&&D.A.length&&D.B.length?{M:{yours:true,f:1,what:'chance this week'},D}:null; }
  const n=nextUp(info,mine), D=n&&duel(info,n.a,n.b,memo); return D&&D.A.length&&D.B.length?{M:{...n,yours:false,f:n.hi.ch-n.lo.ch,what:`week ${w+1} chance`},D}:null;
}
let last=null;
function render(info){
  const sec=document.getElementById('rf-sec'), el=document.getElementById('rf-body'); if(!sec||!el) return;
  info=info||last||(typeof _liveInfo!=='undefined'&&_liveInfo)||null; let X=null, bt=''; last=info;
  if(info&&info.meta&&_me&&_me.teamId&&fcOnLiveSeason()){ const memo={};
    try{ X=model(info,memo); }catch(e){ console.error('root for',e); }
    try{ bt=_bets?bets(info,memo):''; }catch(e){ console.error('root for, bets',e); } }
  const was=sec.hidden; sec.hidden=!X&&!bt;
  if(!sec.hidden){
    if(!el.firstElementChild) el.innerHTML='<div class="rf"><div data-r="say"></div><div data-r="num"></div><div data-r="list"></div><div data-r="bets"></div></div>';
    const at=k=>$(`[data-r=${k}]`,el), D=X&&X.D, M=X&&X.M;
    sec.classList.toggle('rf-live',!!D&&D.st==='live'&&!D.shut); sec.classList.toggle('rf-fin',!!D&&D.shut);
    put(at('say'),X&&label(M,D)?`<div class="rf-lab rf-top">${label(M,D)}</div>`:''); put(at('num'),X?numbers(info,M,D):''); put(at('list'),X?rows(info,M,D):''); put(at('bets'),bt);
  }
  if(was!==sec.hidden&&typeof homePack==='function') homePack();
}
document.addEventListener('click',e=>{ const h=e.target.closest&&e.target.closest('#rf-body [data-bet]'); if(!h) return; const id=h.dataset.bet; if(!shown.delete(id)) shown.add(id); render(); if(e.detail) return;      // by keyboard, the focus stays where it was
  const n=[...document.querySelectorAll('#rf-body [data-bet]')].find(x=>x.dataset.bet===id); if(n) n.focus({preventScroll:true}); });
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('#rf-body [data-o]'); if(!b) return; const k=b.dataset.o; open[k]=!open[k]; const y=b.getBoundingClientRect().top; render();
  const n=$(`#rf-body [data-o=${k}]`); if(n&&!open[k]) scrollBy({top:n.getBoundingClientRect().top-y,behavior:'instant'}); });
window.rfRender=info=>{ try{ render(info); }catch(e){ console.error('root for',e); } };
})();
