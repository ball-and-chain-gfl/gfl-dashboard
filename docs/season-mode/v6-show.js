/* ═══ GFL SEASONS: THE SHOW ═══ (12-24, user: "there is a lot of pregame pagentry to set the scene. I really enjoy it being immersive so
   anything to improve that would be great") What makes one club's entrance different from another's, and which game gets one.
   This file is the box of parts: THE TABLE of the twelve clubs, how big a game is, how often an entrance has been seen on this
   phone, the things that fly, the one short sound, the paper banner, and the knock on the matchup sheet. v6-entry.js puts them
   together on the field, v6-story.js runs it, v6-stage.js has what comes after the last whistle.
   Looks only: nothing here rolls the game's dice or stores anything on the game. No lamps, no fireworks, nothing that flickers. */
const SHOW=(()=>{
'use strict';
/* one switch for each thing: false takes it out and leaves the rest as it is */
const ON={large:true,medium:true,names:true,jets:true,knock:true,cup:true,rush:true};
const calmQ=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion:reduce)'), calm=()=>!!(calmQ&&calmQ.matches);
const H=(a,b)=>{ const v=Math.sin(a*12.9898+(b||0)*78.233)*43758.5453; return v-Math.floor(v); };

/* ═══ THE TABLE ═══ by the club's number (the owner's, so a new name or logo changes nothing).
   way   how they come out: lines (between two lines of the band), snake (one long line that winds), walk (three abreast, slow, and then a run), paper (the first man goes through a paper banner)
   lead  who goes first: flags (two big flags), cart (a cheerleader in a small cart between the flags), bikes (two motorcycles, a flag on each)
   smoke three greys, browns or whites of what they come out of
   fly   what is in the air: ivy, bubble, grit, flake, gold, strip, or null for the smoke alone; ink the colours of it (C is the club's own colour, W white)
   snd   one short sound as they come */
const TINT={white:['#f4f6f9','#e4e7ec','#c9ced6'],stone:['#dcd6ca','#c6beb0','#aaa193'],earth:['#b08e6a','#967350','#c9ab83'],mist:['#eef5f1','#d9e7e0','#c3d6cd'],tyre:['#a9afb7','#8b919a','#c4c9d0'],sand:['#e7d6a8','#d6bf88','#f1e6c4'],chalk:['#ffffff','#f8fafc','#e9edf2']};
const CLUBS={
  1: {way:'paper',lead:'flags',smoke:'white',fly:'strip', ink:['W','W','C'],                    snd:'bell'},     /* Marathon Men: through the finishing tape */
  2: {way:'lines',lead:'cart', smoke:'tyre', fly:null,                                          snd:'rev'},      /* Motor City Mulligans */
  3: {way:'lines',lead:'flags',smoke:'white',fly:'bubble',ink:['#dff3fb'],                      snd:'ship'},     /* Bikini Bottom Goobers */
  4: {way:'lines',lead:'flags',smoke:'white',fly:'flake', ink:['#dfe4ea','#aab3be','C'],        snd:'anvil'},    /* Bismuth */
  5: {way:'snake',lead:'flags',smoke:'mist', fly:null,                                          snd:'fan'},      /* Florida Man */
  6: {way:'paper',lead:'flags',smoke:'white',fly:'gold',  ink:['#e0a92c','#f6d977','#fbf3da'],  snd:'box',paper:['#e0a92c','#f6d977']},   /* Silly Willys */
  7: {way:'walk', lead:'flags',smoke:'chalk',fly:null,big:1,                                    snd:'claps'},    /* Lebron's 3rd Leg */
  8: {way:'lines',lead:'flags',smoke:'stone',fly:'grit',  ink:['#cfc7b7','#a79e8e'],            snd:'wood'},     /* Tuckasegee Tinglers */
  9: {way:'walk', lead:'flags',smoke:'earth',fly:'grit',  ink:['#9c7a55','#c4a57c'],            snd:'pick'},     /* Midwest Miners */
  10:{way:'lines',lead:'flags',smoke:'white',fly:'ivy',   ink:['#2f6e3a','#4f9446','#7fae4f'],  snd:'snare'},    /* The Bryan Football Team */
  11:{way:'walk', lead:'bikes',smoke:'tyre', fly:null,                                          snd:'bikes'},    /* Whittingham Sports */
  12:{way:'snake',lead:'flags',smoke:'sand', fly:'grit',  ink:['#efe2bd','#d8c28d'],            snd:'shaker'} }; /* West Coast Wigglers */
/* a club with no number in the table: its own way out all the same, always the same one */
const WAYS=['lines','snake','walk','paper'], other=nm=>{ let h=7; for(const c of String(nm||'')) h=(h*31+c.charCodeAt(0))%9973; return {way:WAYS[h%4],lead:'flags',smoke:'white',fly:'strip',ink:['W','C'],snd:'snare'}; };
const club=(id,nm)=>CLUBS[id]||other(nm);

/* ═══ WHOSE HOUSE IT IS ═══ k: 'o' it is yours, 'd' it is theirs */
function host(o){ const h=(typeof GAME!=='undefined'&&GAME.S&&GAME.S.home)||{}, k=h.k==='d'?'d':'o', p=o&&o.pvp, T=typeof TEAMS!=='undefined'?TEAMS:[]; let id=null;
  const bk=typeof BACK!=='undefined'?BACK.club(k==='o'):undefined;   /* (12-24) a team of years ago: the club its owner has today, never the one with that number or that name */
  if(bk!==undefined) id=bk; else if(k==='o') id=typeof pvpTid==='function'?pvpTid():(typeof ME!=='undefined'&&ME&&ME.teamId); else if(p&&p.doc) id=(p.doc[p.role==='a'?'b':'a']||{}).tid; else if(typeof CPU!=='undefined'&&CPU) id=CPU.teamId;
  if(bk===undefined&&!CLUBS[id]){ const t=T.filter(t=>t.name===h.name).sort((a,b)=>(b.first||0)-(a.first||0))[0]; if(t) id=t.teamId; }
  return {k,id:+id||0,name:h.name||'',logo:h.logo||null,club:club(+id||0,h.name)}; }

/* ═══ WHICH GAME GETS WHAT ═══ 0 nothing (you are on the field at once), 1 two and a half seconds, 2 five or six. A tap ends any of them.
   Large: the playoffs, the title game, a tournament's final. Medium: the first home game of a season, its last regular game when a place in the playoffs hangs on it, the club that
   put you out last time, and a head to head game when you first sit down to it. */
const been=p=>{ try{ return !!(p&&p.id)&&localStorage.getItem('gfl-story-in')===p.id; }catch(e){ return false; } };   /* sat down to this head to head game before, on this phone */
function size(o){ if(!o||calm()||typeof STORY==='undefined'||been(o.pvp)) return 0; if(STORY.big(o)) return ON.large?2:0; if(!ON.medium||o.drill||typeof o.lab==='function') return 0;
  if(o.pvp) return o.pvp.spec||!o.pvp.doc||(o.pvp.doc.drives||[]).length>1?0:1; if(!o.lg||typeof LG==='undefined'||!LG||!LG.rounds) return 0; const R=LG.rounds[LG.cur]; if(!R||R.kind==='po') return 0;
  if(o.home&&!LG.rounds.slice(0,LG.cur).some(r=>{ const g=myGame(r); return g&&g.h===0; })) return 1;
  if(LG.cur===LG.rounds.length-1&&stake(R)) return 1;
  const L=typeof trophies==='function'?trophies().find(t=>t&&t.kind!=='tour'):null; return L&&L.out&&L.out.opp&&typeof CPU!=='undefined'&&CPU&&L.out.opp===CPU.name?1:0; }
/* the last week: is there a way for the other games to end that lets you in with a win and keeps you out without one */
function stake(R){ const T=LG.teams, G=R.games.filter(g=>g.h!==0&&g.a!==0).slice(0,6), me=myGame(R); if(!me||!LG.po||LG.po>=T.length) return false; const foe=me.h===0?me.a:me.h;
  const inn=(mask,won)=>{ const w=T.map(t=>t.st.w+t.st.t*.5), g=T.map(t=>t.st.g), add=(a,b)=>{ w[a]++; g[a]++; g[b]++; }; G.forEach((q,i)=>mask>>i&1?add(q.h,q.a):add(q.a,q.h)); won?add(0,foe):add(foe,0);
    const p=T.map((t,i)=>[i,g[i]?w[i]/g[i]:0,t.st.pf-t.st.pa]).sort((a,b)=>b[1]-a[1]||b[2]-a[2]); return p.findIndex(x=>x[0]===0)<LG.po; };
  for(let m=0;m<1<<G.length;m++) if(inn(m,true)&&!inn(m,false)) return true; return false; }
/* the title game, or a tournament's final */
const fin=o=>!!(o&&((o.event&&o.event.big)||(o.pvp&&typeof STORY!=='undefined'&&STORY.big(o))));
/* ── seen often enough ── the same club's entrance twice in a day is left out: never in the playoffs. (12-30; LAB.runoutBack=0: after ten times never again, which was half way through a second season) After ten times it is left out of three
   games and comes back in the fourth. What is kept of a club: how often, the last day, how many games it has been left out of since, and the last of those (a game asks more than once: when the matchup comes up, and as it starts) */
const KEY='gfl-show-n', book=()=>{ try{ return JSON.parse(localStorage.getItem(KEY)||'{}')||{}; }catch(e){ return {}; } }, day=()=>{ const d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); };
const keep=B=>{ try{ localStorage.setItem(KEY,JSON.stringify(B)); }catch(e){} }, comesBack=()=>!(typeof window!=='undefined'&&window.LAB&&window.LAB.runoutBack===0), gameOf=o=>o&&o.pvp?String(o.pvp.id||''):typeof LG!=='undefined'&&LG?(LG.sid||'')+'|'+LG.cur:'';
function tired(id,o){ const B=book(), b=B[id]; if(!b) return false; if(b[1]===day()) return true; if(!(b[0]>=10)) return false; if(!comesBack()) return true;
  const g=gameOf(o); if(!g||b[3]!==g){ b[2]=(b[2]||0)+1; b[3]=g; keep(B); } return b[2]<4; }
function saw(id){ const B=book(), b=B[id]||[0,'']; B[id]=comesBack()?[b[0]+1,day(),0,b[3]||'']:[b[0]+1,day()]; keep(B); }

/* ═══ WHAT FLIES ═══ twenty-six pieces, each one's way worked out from its number and the clock: nothing to keep, nothing to clean up.
   g the end line's goal line, t since they came, K pixels to a yard, s an art pixel */
function fly(ctx,C,cols,toS,K,s,g,t,W,Hh){ if(!C.fly||t<0) return; const ink=C.ink.map(c=>c==='C'?cols[0]:c==='W'?'#FBFBF7':c), N=C.fly==='gold'||C.fly==='strip'?30:26, R=(x,y,w,h,c)=>{ ctx.fillStyle=c; ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s))); };
  for(let i=0;i<N;i++){ const a=H(i,1), b=H(i,2), c=H(i,3), t0=i/N*1.9, u=t-t0; if(u<0) continue; const sd=i&1?1:-1, col=ink[i%ink.length]; let x,y,z;
    if(C.fly==='bubble'){ const life=2.1+a; if(u>life) continue; x=sd*(1.6+b*5.4)+Math.sin(u*1.7+i)*.5; y=g+8-c*12-u*1.3; z=.4+u*(1.1+b*.7); const [X,Y]=toS(x,y), r=(2+Math.round(a*2.4))*s, yy=Y-z*K*.6; if(X<-9||X>W+9||yy<-9||yy>Hh+9) continue;
      ctx.strokeStyle='rgba(223,243,251,.85)'; ctx.lineWidth=Math.max(1,s*.8); ctx.beginPath(); ctx.arc(X,yy,r,0,6.284); ctx.stroke(); ctx.fillStyle='rgba(223,243,251,.16)'; ctx.fill(); R(X-r*.5,yy-r*.55,1.2,1.2,'#ffffff'); continue; }
    if(C.fly==='grit'){ if(u>1.1) continue; const v=2.4+b*3.4; x=sd*(.6+a*2)+sd*v*u*.75; y=g+9.4-c*7-u*2; z=Math.max(0,.3+(3+a*3)*u-7*u*u); const [X,Y]=toS(x,y); ctx.globalAlpha=1-u/1.1; R(X,Y-z*K*.6,1+(i%3===0?1:0),1,col); ctx.globalAlpha=1; continue; }
    /* the ones that come down: thrown up out of the tunnel first, then slowly to the grass, swaying, and there they lie */
    const top=3.4+a*3, up=.42, fall=C.fly==='flake'?2.1:C.fly==='ivy'?1.35:1.5; z=u<up?top*Math.sin(u/up*1.5708):Math.max(0,top-(u-up)*fall); const down=z<=0, q=down?up+top/fall:u, sw=down?0:Math.sin(u*(2.1+b)+i)*.55;
    x=sd*(.8+b*6.2)*Math.min(1,q/.7)+Math.sin(q*(2.1+b)+i)*.55*(down?1:0)+sw; y=g+9.6-c*13*Math.min(1,q/.9)-q*.5; const [X,Y]=toS(x,y), yy=Y-z*K*.6; if(X<-9||X>W+9||yy<-9||yy>Hh+9) continue; const tn=down?0:Math.floor(u*5+i)%3;
    if(C.fly==='ivy'){ if(tn===1) R(X-s,yy-s,2,3,col); else { R(X-2*s,yy-s,4,2,col); R(X-s,yy-2*s,2,4,col); R(X-s*.5,yy,1,1,ink[2]); } }
    else if(C.fly==='strip') tn===1?R(X,yy-2*s,1,4,col):tn?R(X-2*s,yy,4,1,col):(R(X-2*s,yy-s,2,1,col),R(X,yy,2,1,col));
    else tn===1?R(X-s*.5,yy-s,1,2.4,col):R(X-s,yy-s,2.4,2.4,col); } }
/* the smoke they come out of, as the film's own puffs: two plumes at the end line and what drifts across between them. LD: seconds in the dark first */
function smoke(C,y,LD,few){ const COL=TINT[C.smoke]||TINT.white, ev=[], big=C.big?1.35:1, P=(t,x,yy,n,o)=>ev.push([Math.round(t*1000),x,y(yy),n,Object.assign({cols:COL,sh:'puff',z:.1},o)]);
  if(LD) for(let t=.1;t<LD;t+=.08) [-1,1].forEach(sd=>P(t,sd*3.4,2.6,2,{sp:.5,vz:4.4,g:.5,life:1,s:4.5,gr:2.2}));
  for(let t=0;t<(few?1.2:1.9);t+=.07) [-1,1].forEach(sd=>P(LD+t,sd*2.7,9.6,t<1.1?4:2,{sp:.8*big,vx:-sd*1.2,vz:3.4,g:.4,life:1.3,s:6.5*big,gr:2.8*big})); for(let t=0;t<1.1;t+=.1) P(LD+t,0,9.9,4,{sp:1.7*big,vz:1.5,g:-.2,z:.3,life:1.2,s:8*big,gr:2.8*big});
  return ev.sort((a,b)=>a[0]-b[0]); }
/* ── THE PAPER BANNER ── held across the way out until the first man goes through it (k: seconds since he did, below nothing it is whole). x0, x1 its two ends, y the grass under it */
function paper(ctx,x0,x1,y,s,k,c,cr){ const top=y-40*s, h=27*s, w=x1-x0, mid=(x0+x1)/2, R=(x,yy,ww,hh,col)=>{ ctx.fillStyle=col; ctx.fillRect(Math.round(x),Math.round(yy),Math.max(1,Math.round(ww)),Math.max(1,Math.round(hh))); }, pole=x=>{ R(x-s,top-2*s,2*s,42*s,'#140e12'); R(x-s*.5,top-2*s,s,42*s,'#c9ced5'); };
  const piece=(a,b,dy,jag)=>{ if(b-a<2*s) return; R(a-s,top+dy-s,b-a+2*s,h+2*s,'#140e12'); R(a,top+dy,b-a,h,c[0]); R(a,top+dy+2*s,b-a,2*s,c[1]); R(a,top+dy+h-4*s,b-a,2*s,c[1]); if(jag) for(let j=0;j<9;j++){ const z=(j%2?3:1)*s; R(jag>0?b-z:a,top+dy+j*3*s,z,3*s,'#FBFBF7'); } };
  if(k<0){ const sag=Math.round(Math.sin(k*7))*.5*s; piece(x0,x1,sag,0); if(cr){ ctx.save(); ctx.imageSmoothingEnabled=false; const q=Math.min(1,(h/s-1)/cr.h); ctx.drawImage(cr.cv,Math.round(mid-cr.w*q*s/2),Math.round(top+sag+(h-cr.h*q*s)/2),Math.round(cr.w*q*s),Math.round(cr.h*q*s)); ctx.restore(); } }
  else { const e=Math.min(1,k/.42), q=w*.5*(1-e*e*.86); piece(x0,x0+q,e*9*s,1); piece(x1-q,x1,e*9*s,-1);
    /* what is left of it in the air */
    if(k<1.1) for(let i=0;i<16;i++){ const sd=i&1?1:-1, vx=sd*(14+H(i,4)*52)*s, z=(12+H(i,5)*22)*s+(38+H(i,6)*46)*s*k-92*s*k*k; if(z<=0) continue; ctx.globalAlpha=k>.8?(1.1-k)/.3:1; R(mid+vx*k,y-z,(2+(i%3))*s,(i%2?2:3)*s,i%3?c[0]:i%2?c[1]:'#FBFBF7'); } ctx.globalAlpha=1; }
  pole(x0); pole(x1); }

/* ═══ ONE SHORT SOUND ═══ made here, on the game's own switch and never longer than a second and a bit. Nothing low, nothing that goes on */
let NB=null; function sound(k,v){ try{ const S=typeof SND!=='undefined'?SND:null, ac=S&&S.on&&S.ac; if(!ac||ac.state!=='running') return; const out=ac.createGain(), T=ac.currentTime+.03; out.gain.value=.5*(v||1); out.connect(ac.destination);
    if(!NB||NB.sampleRate!==ac.sampleRate){ NB=ac.createBuffer(1,ac.sampleRate,ac.sampleRate); const d=NB.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=H(i,9)*2-1; }
    const env=(w,a,h,d,g)=>{ const e=ac.createGain(), t=T+w; e.gain.setValueAtTime(.0001,t); e.gain.linearRampToValueAtTime(g,t+a); e.gain.setValueAtTime(g,t+a+h); e.gain.exponentialRampToValueAtTime(.0001,t+a+h+d); e.connect(out); return e; };
    const tone=(f,w,d,g,o)=>{ o=o||{}; const x=ac.createOscillator(); x.type=o.y||'sine'; x.frequency.setValueAtTime(f,T+w); if(o.to) x.frequency.linearRampToValueAtTime(o.to,T+w+(o.h||0)+d*.8); x.connect(env(w,o.a||.004,o.h||0,d,g)); x.start(T+w); x.stop(T+w+(o.a||.004)+(o.h||0)+d+.05); };
    const hiss=(f,q,w,d,g,o)=>{ o=o||{}; const x=ac.createBufferSource(), b=ac.createBiquadFilter(); x.buffer=NB; x.loop=true; b.type='bandpass'; b.frequency.setValueAtTime(f,T+w); if(o.to) b.frequency.linearRampToValueAtTime(o.to,T+w+(o.h||0)+d*.8); b.Q.value=q; x.connect(b); b.connect(env(w,o.a||.003,o.h||0,d,g)); x.start(T+w,H(w*97,3)*.8); x.stop(T+w+(o.a||.003)+(o.h||0)+d+.05); };
    const chug=(w,n,f0,f1,g,ty)=>{ for(let i=0,t=w;i<n;i++){ const u=i/n, f=f0+(f1-f0)*Math.sin(u*Math.PI); hiss(f*4,1.1,t,.035,g); tone(f,t,.045,g*.7,{y:ty||'triangle'}); t+=.075-.045*Math.sin(u*Math.PI); } };
    const K={bell(){ [0,.3,.6].forEach(w=>{ tone(1318,w,.55,.2); tone(2637,w,.3,.08); tone(3520,w,.18,.05); }); },
      rev(){ chug(0,17,190,330,.3); }, bikes(){ chug(0,13,170,250,.26); chug(.42,13,185,290,.26); },
      ship(){ [277,349,415].forEach(f=>{ tone(f,0,.18,.1,{y:'sawtooth',a:.05,h:.42}); tone(f*1.004,0,.18,.08,{y:'triangle',a:.05,h:.42}); }); },
      anvil(){ [1180,1873,2710,3960].forEach((f,i)=>tone(f,0,.95-.18*i,.17/(1+i*.7))); hiss(4200,2,0,.03,.3); },
      fan(){ hiss(520,1.2,0,.35,.34,{a:.3,h:.35,to:760}); for(let i=0;i<16;i++) hiss(1500,1.5,.08+i*.055,.03,.1); },
      box(){ [1047,1319,1568,2093,1760,2093].forEach((f,i)=>{ tone(f,i*.13,.42,.13); tone(f*3,i*.13,.12,.03); }); },
      claps(){ [0,.42].forEach(w=>{ [0,.011,.023].forEach(q=>hiss(1500,1.3,w+q,.06,.55)); }); },
      wood(){ [0,.19,.29,.48].forEach((w,i)=>{ tone(i%2?640:780,w,.06,.3,{y:'triangle'}); hiss(1900,3,w,.02,.22); }); },
      pick(){ [0,.46].forEach(w=>{ tone(2350,w,.2,.1); tone(3170,w,.12,.07); hiss(3000,1.4,w,.05,.5); hiss(900,.9,w+.05,.13,.16); }); },
      snare(){ for(let i=0;i<9;i++) hiss(2500,.6,i*.052,.07,.12+.035*i); [.55,.72,.8].forEach((w,i)=>{ hiss(2300,.6,w,.1,.5); tone(262,w,.05,.12,{y:'triangle'}); }); },
      shaker(){ for(let i=0;i<10;i++) hiss(5200,1.2,i*.092,.05,i%4===0?.34:i%2?.12:.2); },
      paper(){ hiss(1300,.8,0,.2,.6,{to:4200}); hiss(5200,.8,.03,.13,.3); }, jet(){ hiss(700,.8,0,.6,.2,{a:.4,to:1500}); hiss(2400,.8,.1,.5,.1,{a:.35}); },
      knock(){ hiss(900,1.4,0,.05,.5); tone(330,0,.07,.24,{y:'triangle',to:220}); } }; if(K[k]) K[k](); setTimeout(()=>{ try{ out.disconnect(); }catch(e){} },2400); }catch(e){} }

/* ═══ FOUR SHADOWS OVER THE GRASS ═══ the title game by day: they are over the stadium, all you see of them is this. u from 0 to 1 */
function jets(ctx,W,Hh,s,u){ if(u<=0||u>=1) return; const span=Hh+260*s, cx=W*.2+u*W*.62, cy=Hh+120*s-u*span; ctx.save(); ctx.fillStyle='rgba(6,14,10,.34)'; [[0,0],[-34,46],[34,46],[0,92]].forEach(([a,b])=>{ const x=cx+a*s, y=cy+b*s, P=(X,Y)=>[x+X*s,y+Y*s]; ctx.beginPath(); [[0,-26],[3,-14],[4,-6],[20,8],[20,12],[5,9],[4,17],[9,22],[9,25],[-9,25],[-9,22],[-4,17],[-5,9],[-20,12],[-20,8],[-4,-6],[-3,-14]].forEach(([X,Y],i)=>{ const q=P(X,Y); i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]); }); ctx.closePath(); ctx.fill(); }); ctx.restore(); }

/* ═══ AFTER A TITLE ═══ the cup, the small stage and the paper (the scene is in v6-stage.js) */
const EDGE='#140e12';
function cup(ctx,x,y,s){ const D=typeof MATCH!=='undefined'&&MATCH.M&&MATCH.M.dyn, T=(D&&D.metal)||{},   /* (12-24) Run it back: the metal of the cup you won there */
  R=(i,j,w,h,c)=>{ ctx.fillStyle=T[c.toLowerCase()]||c; ctx.fillRect(Math.round(x+i*s),Math.round(y+j*s),Math.max(1,Math.round((i+w)*s)-Math.round(i*s)),Math.max(1,Math.round((j+h)*s)-Math.round(j*s))); };
  R(-6,-16,12,9,EDGE); R(-8,-15,16,6,EDGE); R(-4,-8,8,4,EDGE); R(-2.5,-6,5,4,EDGE); R(-5,-4,10,4.6,EDGE);
  R(-7,-14,2,4,'#e0b43a'); R(5,-14,2,4,'#c99a1e'); R(-5,-15,10,7,'#F0CE26'); R(-5,-15,10,1,'#fff4c2'); R(-4,-14,2,5,'#fff4c2'); R(3,-14,2,6,'#d9a514'); R(-3,-8,6,2,'#e0b43a'); R(-1,-6,2,3,'#d9a514'); R(-4,-3,8,1,'#e0b43a'); R(-4,-2,8,2,'#4a3618'); }
function deck(ctx,toS,y,hw,s,c){ const [x0,yb]=toS(-hw,y+1.1), [x1,yf]=toS(hw,y-.75), h=9*s, R=(x,yy,w,hh,q)=>{ ctx.fillStyle=q; ctx.fillRect(Math.round(x),Math.round(yy),Math.max(1,Math.round(w)),Math.max(1,Math.round(hh))); }, w=x1-x0;
  R(x0-1*s,yf,w+2*s,2.5*s,'rgba(4,8,6,.34)'); R(x0-s,yb-h-s,w+2*s,yf-yb+h+2*s,EDGE); R(x0,yb-h,w,yf-yb,'#3b414b'); R(x0,yb-h,w,s,'#565e6a'); R(x0,yf-h,w,h,c[0]); R(x0,yf-h,w,s,'rgba(255,255,255,.28)'); R(x0,yf-h+3*s,w,1.6*s,c[1]); for(let i=1;i*11*s<w;i++) R(x0+i*11*s,yf-h+s,s,h-s,'rgba(0,0,0,.2)'); }
/* who leads for two of the clubs: a small cart with a cheerleader in it, and two motorcycles under the men with the flags. Seen from the front, on the players' pixel, no lamps */
const RC=(ctx,x,y,s)=>(i,j,w,h,c)=>{ ctx.fillStyle=c; ctx.fillRect(Math.round(x+i*s),Math.round(y+j*s),Math.max(1,Math.round((i+w)*s)-Math.round(i*s)),Math.max(1,Math.round((j+h)*s)-Math.round(j*s))); };
function cart(ctx,x,y,s,c,back){ const R=RC(ctx,x,y,s); if(back){ R(-16,-2,32,4,'rgba(4,8,6,.34)'); R(-14,-58,2,44,EDGE); R(12,-58,2,44,EDGE); R(-13,-58,1,44,'#c9ced5'); R(12,-58,1,44,'#c9ced5'); R(-17,-64,34,7,EDGE); R(-16,-63,32,5,c[0]); R(-16,-63,32,1,'rgba(255,255,255,.3)'); R(-16,-60,32,1,c[1]); return; }
  R(-15,-8,6,10,EDGE); R(9,-8,6,10,EDGE); R(-14,-7,4,8,'#2a2d34'); R(10,-7,4,8,'#2a2d34'); R(-13,-20,26,17,EDGE); R(-12,-19,24,12,c[0]); R(-12,-19,24,2,'rgba(255,255,255,.3)'); R(-12,-13,24,2,c[1]); R(-12,-7,24,3,'#474c56'); R(-4,-10,8,3,'#1c1e22'); }
function bike(ctx,x,y,s,c,w){ const R=RC(ctx,x,y,s); if(w!=null){ R(-9,-1,18,3,'rgba(4,8,6,.34)'); R(10,-64,2,46,EDGE); R(10.5,-63,1,45,'#c9ced5'); for(let i=0;i<8;i++){ const o=Math.round(Math.sin(w*9-i*.8)*1.6*(i+1)/5), X=12+i*3; R(X,-64+o,3.4,17,EDGE); R(X,-63+o,3.4,15,c[0]); R(X,-61+o,3.4,2,c[1]); R(X,-52+o,3.4,2,c[1]); } R(36,-63+Math.round(Math.sin(w*9-5.6)*2.4),1,15,EDGE); return; }
  R(-3,-15,6,17,EDGE); R(-2,-14,4,15,'#2a2d34'); R(-1,-14,1,15,'#474c56'); R(-5,-20,2,14,EDGE); R(3,-20,2,14,EDGE); R(-4.6,-20,1,13,'#c9ced5'); R(3.6,-20,1,13,'#c9ced5'); R(-4,-17,8,3,c[1]); R(-12,-30,24,3,EDGE); R(-12,-29,5,1,'#474c56'); R(7,-29,5,1,'#474c56'); R(-7,-29,14,11,EDGE); R(-6,-28,12,9,c[0]); R(-6,-28,12,1,'rgba(255,255,255,.3)'); R(-6,-22,12,2,c[1]); }
/* the paper starts near the eye and falls away from it: big and wide apart first, small and still on the grass at the end */
function rain(ctx,W,Hh,toS,t,y0,c){ const cx=W/2, cy=Hh*.44, C=lum(c[1])<.12&&lum(c[0])<.12?[c[0],'#FBFBF7']:c; ctx.save(); for(let i=0;i<210;i++){ const b=.1+H(i,21)*3.3, T=1.9+H(i,22)*1.1, u=(t-b)/T; if(u<0) continue; const k=Math.min(1,u), z=1-k, f=1/(1-.76*z), sw=z?Math.sin(t*(2.2+H(i,23)*1.6)+i)*(.35+z*.5):0, [px,py]=toS((H(i,24)-.5)*28+sw,y0-14+H(i,25)*36), x=cx+(px-cx)*f, y=cy+(py-cy)*f; if(x<-20||x>W+20||y<-20||y>Hh+20) continue;
    const a=z?Math.abs(Math.cos(t*(5+H(i,26)*3)+i)):.55, w=Math.max(1.5,3*f), h=Math.max(1.5,w*(.35+.9*a)); ctx.fillStyle=C[i&1]; ctx.fillRect(Math.round(x-w/2),Math.round(y-h/2),Math.round(w),Math.round(h)); } ctx.restore(); }
const lum=q=>{ const n=parseInt(String(q).slice(1),16)||0; return ((n>>16)*.3+((n>>8)&255)*.59+(n&255)*.11)/255; };

/* ═══ YOUR THUMB IS THE LAST HAND ON THE SIGN ═══ the tap that starts the game knocks on the host's crest, a line of dust comes off
   it and the sheet drops away. The game has started under it already: nobody waits, and the sheet takes no taps on its way out */
function knock(el){ const F=el&&el.firstElementChild; if(!ON.knock||calm()||!F||!F.animate||!el.classList.contains('fof-on')) return false; const h=GAME.S&&GAME.S.home&&GAME.S.home.k==='d'?1:0, c=el.querySelector('.fof-t[data-i="'+h+'"] .hv-c'); if(!c) return false;
  el.className='subs tms fof-on fof-go'; sound('knock'); c.animate([{transform:'none'},{transform:'scale(.92)',offset:.3},{transform:'scale(1.03)',offset:.7},{transform:'none'}],{duration:170,easing:'ease-out'});
  const d=document.createElement('i'); d.className='fof-du'; for(let i=0;i<13;i++){ const u=document.createElement('u'); u.style.left=(4+i*7.4)+'%'; d.appendChild(u); u.animate([{transform:'none',opacity:0},{transform:'translateY('+(4+H(i,31)*6)+'px)',opacity:.9,offset:.25},{transform:'translate('+((H(i,32)-.5)*22).toFixed(1)+'px,'+(26+H(i,33)*34).toFixed(1)+'px)',opacity:0}],{duration:330,delay:30+H(i,34)*50,easing:'ease-in',fill:'both'}); } const t=c.parentNode; d.style.top=(c.offsetTop+c.offsetHeight)+'px'; t.appendChild(d);
  const a=el.animate([{transform:'none'},{transform:'none',offset:.36},{transform:'translateY(102%)'}],{duration:440,easing:'cubic-bezier(.5,0,.9,.6)',fill:'forwards'}), done=()=>{ a.cancel(); d.remove(); if(el.classList.contains('fof-go')) el.className='subs tms'; }; a.onfinish=done; setTimeout(done,700); return true; }

return {ON,CLUBS,TINT,club,host,size,fin,stake,tired,saw,fly,smoke,paper,sound,jets,cup,deck,rain,cart,bike,knock,calm,H};
})();
if(typeof window!=='undefined') window.SHOW=SHOW;
